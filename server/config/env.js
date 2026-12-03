import "dotenv/config";

function num(value, fallback) {
  if (value == null || value === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function originList(value) {
  if (!value) return ["http://localhost:5173"];
  return value.split(",").map((o) => o.trim()).filter(Boolean);
}

const geminiApiKey = process.env.GEMINI_API_KEY || "";

export const env = Object.freeze({
  port: num(process.env.PORT, 8788),
  allowedOrigins: originList(process.env.ALLOWED_ORIGINS),

  // --- AI ---
  geminiApiKey,
  // Current stable free-tier Flash model per ai.google.dev (Dec 2026). Override per environment.
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.8-flash",
  // Tried in order when the main model is overloaded (503) or out of free quota (429).
  // Listening (speech -> words + language) has its own order: in tests on 2 Dec 2026, gemini-3.1-flash-lite
  // identified Telugu, Bengali, Kannada and Hindi reliably where gemini-3.5-flash-lite often mixed them up.
  // gemini-3.7-flash adds a separate free daily quota. gemini-3.5-flash-lite is the LAST resort (3 Dec 2026: the
  // other models were out of daily quota or overloaded, so every voice order failed). It sometimes mishears a
  // medicine or the language, so its result goes through the same Check and see-and-hear Confirm steps.
  geminiListenModels: (process.env.GEMINI_LISTEN_MODELS ?? "gemini-3.8-flash,gemini-3.1-flash-lite,gemini-3.7-flash,gemini-3.5-flash-lite").split(",").map((m) => m.trim()).filter(Boolean),
  geminiFallbackModels: (process.env.GEMINI_FALLBACK_MODELS ?? "gemini-3.7-flash,gemini-3.5-flash-lite").split(",").map((m) => m.trim()).filter(Boolean),
  // Gemini does the listening, translating and understanding. Without a key the app shows a setup message.
  aiReady: Boolean(geminiApiKey),
  // Thinking tokens count against this cap, so it is not set too low.
  aiMaxOutputTokens: num(process.env.AI_MAX_OUTPUT_TOKENS, 2048),
  // Give up on one model after this long and try the next (an older customer should not wait).
  aiTimeoutMs: num(process.env.AI_TIMEOUT_MS, 15_000),
  maxRequestChars: 300,

  // --- Speech (swappable providers) ---
  sttProvider: (process.env.STT_PROVIDER || "gemini").toLowerCase(), // "gemini" | "sarvam"
  sarvamApiKey: process.env.SARVAM_API_KEY || "", // not used yet

  // --- Uploads ---
  maxAudioBytes: num(process.env.MAX_AUDIO_BYTES, 2 * 1024 * 1024), // ~20 s of speech is far below this
  maxDocumentBytes: num(process.env.MAX_DOCUMENT_BYTES, 4 * 1024 * 1024), // Vercel accepts at most 4.5 MB per request
  // "Show the strip" photos are shrunk in the browser to about 1 MB; this is a safety cap.
  maxImageBytes: num(process.env.MAX_IMAGE_BYTES, 4 * 1024 * 1024),

  // --- Demo-proofing --- true: /api/scan answers the 4 sample photos with fixed results (no Gemini call).
  useMockAi: process.env.USE_MOCK_AI === "true",

  // --- Login --- No SMS provider yet: demo mode shows the one-time code on screen.
  authDemoMode: (process.env.AUTH_DEMO_MODE ?? "true") !== "false",

  // --- Public link: limits so strangers cannot use up the Gemini quota (server/middleware/rate-limit.js) ---
  // Number of proxies in front of the server (Render = 1; Vercel rewrite -> Render = 2). Needed for the real visitor IP.
  trustProxy: num(process.env.TRUST_PROXY, 1),
  aiLimitPerMinute: num(process.env.AI_LIMIT_PER_MINUTE, 10), // per visitor
  aiLimitPerDay: num(process.env.AI_LIMIT_PER_DAY, 150), // per visitor
  aiLimitServerPerDay: num(process.env.AI_LIMIT_SERVER_PER_DAY, 1500), // everyone together

  // --- Pharmacist desk (human in the loop) --- Demo PIN; a real build uses staff accounts.
  pharmacistPin: process.env.PHARMACIST_PIN || "2468",
});
