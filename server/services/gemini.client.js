import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

let client;
function gemini() {
  if (!env.geminiApiKey) {
    console.error("[gemini] GEMINI_API_KEY is missing (set it in .env locally, or in Vercel → Settings → Environment Variables)");
    throw new AppError("The AI is not set up yet. Add GEMINI_API_KEY to the .env file and restart.", { code: "AI_NOT_CONFIGURED", status: 503 });
  }
  return (client ??= new GoogleGenAI({ apiKey: env.geminiApiKey }));
}

export const RATE_LIMIT_MESSAGE = "Too many requests right now – try a sample or type your request.";

// What went wrong, in words, for the server log (never the key itself).
function why(error) {
  const s = error?.status;
  const msg = String(error?.message ?? "").slice(0, 300);
  if (s === 429) return "429 rate limit / free quota used up";
  if (s === 404) return `404 model not found – check GEMINI_MODEL / GEMINI_FALLBACK_MODELS (${msg})`;
  if (s === 400 && /api key/i.test(msg)) return "400 API key not valid – check GEMINI_API_KEY";
  if (s === 403) return `403 permission denied – the key cannot use this model or API (${msg})`;
  if (s === 400) return `400 bad request (${msg})`;
  return `${s ?? error?.name ?? "error"}: ${msg}`;
}

function toAppError(error) {
  if (error instanceof AppError) return error;
  console.error("[gemini] failed:", why(error));
  if (error?.status === 429) {
    return new AppError(RATE_LIMIT_MESSAGE, { code: "AI_RATE_LIMITED", status: 429 });
  }
  if (error instanceof SyntaxError) {
    return new AppError("The AI answer could not be read. Please try again.", { code: "AI_BAD_JSON", status: 502, cause: error });
  }
  return new AppError("The AI service is not responding right now. Try a sample or type your request.", { code: "AI_FAILED", status: 502, cause: error });
}

const status = (e) => e?.status ?? (e?.name === "AbortError" || /aborted/i.test(e?.message ?? "") ? 504 : undefined);
const isBusy = (e) => [500, 503, 504].includes(status(e)); // overloaded or too slow: try the next model
const isQuota = (e) => status(e) === 429; // this model's free quota is used up: try the next model

// A model that just said "overloaded" is skipped for a minute, so customers don't wait on it again and again.
const coolingUntil = new Map();
const COOL_MS = 60_000;
const QUOTA_COOL_MS = 10 * 60_000; // free-tier per-minute/day limits
const RETRY_WAITS_MS = [1000, 2500];

async function callModel(model, { systemInstruction, parts, schema, maxOutputTokens, timeoutMs }) {
  const response = await gemini().models.generateContent({
    model,
    contents: [{ role: "user", parts }],
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseJsonSchema: schema,
      maxOutputTokens: maxOutputTokens ?? env.aiMaxOutputTokens,
      // Low thinking keeps answers fast and cheap.
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      abortSignal: AbortSignal.timeout(timeoutMs ?? env.aiTimeoutMs),
    },
  });
  if (!response.text) throw new AppError("The AI returned an empty answer. Please try again.", { code: "AI_EMPTY", status: 502 });
  return parseJson(response.text);
}

/** The answer as JSON. Light models sometimes write a broken "\u" escape inside Indian-language text: keep it as text. */
function parseJson(text) {
  try { return JSON.parse(text); } catch (error) {
    try { return JSON.parse(text.replace(/\\u(?![0-9a-fA-F]{4})/g, "\\\\u")); } catch { throw error; }
  }
}

/**
 * One Gemini call with JSON structured output. Server-side only: the key never reaches the browser.
 * Demo-proofing: models are tried in order (GEMINI_MODEL, then GEMINI_FALLBACK_MODELS). A model that is
 * overloaded (503), too slow (AI_TIMEOUT_MS) or out of free quota (429) hands over to the next one.
 * @param {{ systemInstruction: string, parts: object[], schema: object, maxOutputTokens?: number, models?: string[], timeoutMs?: number, keepTrying?: string[] }} args
 *   models: try these in order (a model may appear twice = a second try); timeoutMs: per try;
 *   keepTrying: models NOT skipped for a minute after a busy/slow answer
 */
export async function generateJson(args) {
  const all = args.models ?? [env.geminiModel, ...env.geminiFallbackModels.filter((m) => m !== env.geminiModel)];
  const now = Date.now();
  const ready = all.filter((m) => (coolingUntil.get(m) ?? 0) <= now);
  const models = ready.length ? ready : all;
  let last;
  for (const model of models) {
    const t = Date.now();
    try {
      const out = await callModel(model, args);
      if (model !== all[0]) console.log(`[gemini] answered by ${model} in ${Date.now() - t} ms`);
      return out;
    } catch (error) {
      last = error;
      if (isBusy(error) || isQuota(error)) {
        // Out of quota: skip it for a while. Busy/slow: skip it for a minute, unless the caller would rather
        // wait for this model than fall back to a weaker one (listening: see gemini-stt.js).
        if (isQuota(error) || !(args.keepTrying ?? []).includes(model)) coolingUntil.set(model, Date.now() + (isQuota(error) ? QUOTA_COOL_MS : COOL_MS));
        console.warn(`[gemini] ${model}: ${status(error)} after ${Date.now() - t} ms, trying the next model`);
        continue;
      }
      if (error instanceof SyntaxError && model !== models.at(-1)) {
        console.warn(`[gemini] ${model}: unreadable JSON (${error.message}), trying the next model`);
        continue;
      }
      throw toAppError(error);
    }
  }
  // Every model said "busy" (503 spikes usually last seconds): two more tries on the last, fastest one.
  const lastModel = models.at(-1);
  for (const wait of RETRY_WAITS_MS) {
    if (status(last) !== 503) break;
    await new Promise((r) => setTimeout(r, wait));
    const t = Date.now();
    try {
      const out = await callModel(lastModel, args);
      coolingUntil.delete(lastModel);
      console.log(`[gemini] answered by ${lastModel} on retry in ${Date.now() - t} ms`);
      return out;
    } catch (error) {
      last = error;
      console.warn(`[gemini] ${lastModel}: retry got ${status(error)}`);
    }
  }
  throw toAppError(last);
}
