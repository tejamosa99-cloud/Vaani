import { env } from "../../config/env.js";
import { AppError } from "../../utils/app-error.js";
import { geminiStt } from "./gemini-stt.js";
import { sarvamStt } from "./sarvam-stt.js";

const PROVIDERS = { gemini: geminiStt, sarvam: sarvamStt };

/** The speech-to-text provider chosen by STT_PROVIDER ("gemini" by default). */
export function speechToText() {
  const provider = PROVIDERS[env.sttProvider];
  if (!provider) throw new AppError(`Unknown STT_PROVIDER "${env.sttProvider}".`, { code: "STT_NOT_CONFIGURED", status: 500 });
  return provider;
}
