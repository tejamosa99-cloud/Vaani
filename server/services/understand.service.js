import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";
import { languageForScript, normalizeLang } from "../../shared/languages.js";
import { buildOrderPrompt, orderUserMessage } from "../ai/prompts.js";
import { orderSchema } from "../ai/schemas.js";
import { applyGuardrails } from "../ai/guardrails.js";
import { generateJson } from "./gemini.client.js";
import { customerContext } from "./customer.service.js";
import { speechToText } from "./speech/index.js";

/** Same shape for voice and text: what was said, the English meaning, and the checked order. */
function finish({ modelOrder, transcript, languageHint, context }) {
  const checked = applyGuardrails(modelOrder, { text: transcript, englishText: modelOrder.english_translation });
  // The script of the words decides when the model's language label disagrees with it.
  const language = languageForScript(transcript, checked.order.detected_language, [languageHint, context.customer.preferredLanguage]);
  return {
    source: "gemini",
    language: language ?? normalizeLang(languageHint) ?? context.customer.preferredLanguage,
    transcriptNative: transcript,
    translationEnglish: checked.order.english_translation,
    order: checked.order,
    modelOrder,
    checks: checked.checks,
    lines: checked.lines,
    problems: checked.problems,
  };
}

/** Typed text or a sample -> checked order. */
export async function understandRequest({ text, language }) {
  const clean = String(text ?? "").trim().slice(0, env.maxRequestChars);
  if (!clean) throw new AppError("Please say or type what you need.", { code: "TEXT_MISSING", status: 400 });
  const context = customerContext();
  const modelOrder = await generateJson({
    systemInstruction: buildOrderPrompt(context),
    parts: [{ text: orderUserMessage(clean, normalizeLang(language) ?? "auto-detect") }],
    schema: orderSchema(context.catalogIds),
  });
  return finish({ modelOrder, transcript: clean, languageHint: language, context });
}

/**
 * Voice -> checked order in TWO steps:
 *   1. Listen: Gemini (or STT_PROVIDER) writes down what was said, in its own script, and the language.
 *      It sees ONLY the audio. (When it also saw past orders, near-silent audio came back as her usual order.)
 *   2. Understand: the words (text) -> order, exactly like typed text. Code then checks everything.
 */
export async function understandAudio({ audio, mimeType, language }) {
  const chosen = normalizeLang(language);
  const usual = customerContext().customer.preferredLanguage;
  const heard = await speechToText().transcribe(audio, mimeType, chosen);
  const transcript = heard.transcriptNative.trim();
  if (!transcript) throw new AppError("We could not hear any words. Please try again, a little closer to the phone.", { code: "STT_EMPTY", status: 422 });
  // The script of the words is a fact; the model's language label is a guess. Make them agree.
  const spoken = languageForScript(transcript, heard.detectedLanguage, [chosen, usual]) ?? chosen ?? usual;
  console.log(`[voice] heard ${spoken}${spoken !== normalizeLang(heard.detectedLanguage) ? ` (model said ${heard.detectedLanguage})` : ""}: "${transcript}"`);
  const result = await understandRequest({ text: transcript, language: spoken });
  return { ...result, language: spoken, heardLanguage: normalizeLang(heard.detectedLanguage), translationEnglish: result.translationEnglish || heard.translationEnglish };
}
