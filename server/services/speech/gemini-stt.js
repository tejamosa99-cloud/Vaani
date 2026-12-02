import { env } from "../../config/env.js";
import { transcribePrompt } from "../../ai/prompts.js";
import { transcriptSchema } from "../../ai/schemas.js";
import { generateJson } from "../gemini.client.js";

/** @type {import("./types.js").SpeechToTextProvider} */
export const geminiStt = {
  name: "gemini",
  async transcribe(audio, mimeType, lang) {
    const out = await generateJson({
      systemInstruction: "You transcribe and translate short voice messages. Output only the JSON.",
      parts: [
        { inlineData: { mimeType: mimeType.split(";")[0], data: audio.toString("base64") } },
        { text: transcribePrompt(lang ?? "auto-detect") },
      ],
      schema: transcriptSchema,
      models: env.geminiListenModels,
      timeoutMs: 12_000, // usually 2–4 s; past 12 s the model is busy, so try again
      keepTrying: ["gemini-3.1-flash-lite"], // one slow moment must not send the NEXT customer to the weaker model
    });
    return {
      transcriptNative: String(out.transcript_native ?? "").slice(0, env.maxRequestChars),
      translationEnglish: String(out.translation_english ?? "").slice(0, env.maxRequestChars),
      detectedLanguage: out.detected_language ?? "other",
    };
  },
};
