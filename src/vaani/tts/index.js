import { browserTts } from "./browserTts.js";
import { serverTts } from "./serverTts.js";

/** Read-aloud provider, picked by VITE_TTS_PROVIDER ("browser" default, or "server"). Screens only use this. */
export const tts = import.meta.env.VITE_TTS_PROVIDER === "server" ? serverTts : browserTts;
