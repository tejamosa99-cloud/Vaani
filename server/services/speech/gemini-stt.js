import { env } from "../../config/env.js";
import { transcribePrompt } from "../../ai/prompts.js";
import { transcriptSchema } from "../../ai/schemas.js";
import { generateJson } from "../gemini.client.js";

// Some models put invisible control characters (e.g. \u0000) in the text: drop them.
const clean = (s) => String(s ?? "").replace(/[\u0000-\u001F\u007F\u200B\uFEFF]/g, " ").replace(/\s+/g, " ").trim().slice(0, env.maxRequestChars);

// The weakest listening model now and then returns junk in an unrelated script (e.g. "\u0490\u0503\u0503 \u0503\u0503\u0503\u0503").
// Text that is mostly not in English or an Indian script is treated as "nothing heard", so she is asked to try again.
const LETTER = /[\p{L}\p{M}]/gu;
const KNOWN = /[\p{Script=Latin}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Oriya}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Arabic}\p{Script=Ol_Chiki}\p{Script=Meetei_Mayek}]/gu;
const readable = (s) => {
  const letters = s.match(LETTER)?.length ?? 0;
  return letters === 0 || (s.match(KNOWN)?.length ?? 0) / letters >= 0.6;
};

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
      keepTrying: ["gemini-3.1-flash-lite"], // one slow moment must not send the NEXT customer to a weaker model
    });
    const transcript = clean(out.transcript_native);
    if (!readable(transcript)) {
      console.warn(`[voice] unreadable transcript dropped: "${transcript.slice(0, 40)}"`);
      return { transcriptNative: "", translationEnglish: "", detectedLanguage: "other" };
    }
    return {
      transcriptNative: transcript,
      translationEnglish: clean(out.translation_english),
      detectedLanguage: out.detected_language ?? "other",
    };
  },
};
