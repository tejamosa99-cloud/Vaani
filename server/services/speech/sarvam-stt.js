import { AppError } from "../../utils/app-error.js";

/**
 * STUB – Sarvam AI speech-to-text (not called yet).
 * To implement later:
 *  1. Call Sarvam's speech-to-text-translate API with the audio (multipart) and the language code
 *     (te-IN / hi-IN / en-IN). Auth header with SARVAM_API_KEY (env.sarvamApiKey).
 *  2. Map its response to { transcriptNative, translationEnglish, detectedLanguage }.
 *     If the translate endpoint returns only English, call plain speech-to-text for the native transcript.
 *  3. Set STT_PROVIDER=sarvam. Screens and the /api/transcribe route stay the same.
 *
 * @type {import("./types.js").SpeechToTextProvider}
 */
export const sarvamStt = {
  name: "sarvam",
  async transcribe() {
    throw new AppError("Sarvam not configured", { code: "STT_NOT_CONFIGURED", status: 501 });
  },
};
