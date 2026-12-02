import { api } from "../../services/apiClient.js";

/** Server voice via /api/speak (STUB on the server for now: later Sarvam Bulbul or Gemini TTS). */
let current;

/** @type {import("./types.js").TtsProvider} */
export const serverTts = {
  name: "server",
  async canSpeak() {
    return true;
  },
  async speak(text, { lang, rate = 1 }) {
    const { audioBase64, mimeType } = await api("/speak", { method: "POST", json: { text, language: lang } });
    current?.pause();
    current = new Audio(`data:${mimeType};base64,${audioBase64}`);
    current.playbackRate = rate;
    await current.play();
  },
  stop() {
    current?.pause();
  },
};
