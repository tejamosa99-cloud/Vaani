import { AppError } from "../../utils/app-error.js";

/**
 * STUB – server-side voice for the confirm screen (used when VITE_TTS_PROVIDER=server).
 * Later: Sarvam Bulbul or Gemini TTS. Return { audioBase64, mimeType } for the given text + language.
 * Until then the app uses the phone's own voice (browser speechSynthesis).
 */
export async function synthesize(/* text, lang */) {
  throw new AppError("Server voice is not set up yet.", { code: "TTS_NOT_CONFIGURED", status: 501 });
}
