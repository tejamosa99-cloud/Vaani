/** Phone/computer's own voice (window.speechSynthesis). Free, offline, voice quality varies by device. */
const supported = () => typeof window !== "undefined" && "speechSynthesis" in window;

let voicesPromise;
function loadVoices() {
  if (!supported()) return Promise.resolve([]);
  const now = window.speechSynthesis.getVoices();
  if (now.length) return Promise.resolve(now);
  voicesPromise ??= new Promise((resolve) => {
    const done = () => resolve(window.speechSynthesis.getVoices());
    window.speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1500);
  });
  return voicesPromise;
}

function pickVoice(voices, lang) {
  const norm = (v) => v.lang.toLowerCase().replace("_", "-");
  return voices.find((v) => norm(v) === `${lang}-in`) ?? voices.find((v) => norm(v).startsWith(lang)) ?? null;
}

/** @type {import("./types.js").TtsProvider} */
export const browserTts = {
  name: "browser",
  async canSpeak(lang) {
    return supported() && Boolean(pickVoice(await loadVoices(), lang));
  },
  async speak(text, { lang, rate = 1 }) {
    if (!supported()) throw new Error("This device cannot read aloud.");
    window.speechSynthesis.cancel();
    const voice = pickVoice(await loadVoices(), lang);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voice?.lang ?? `${lang}-IN`;
    if (voice) utterance.voice = voice;
    utterance.rate = rate;
    await new Promise((resolve, reject) => {
      utterance.onend = resolve;
      utterance.onerror = (e) => (["canceled", "interrupted"].includes(e.error) ? resolve() : reject(new Error(e.error)));
      window.speechSynthesis.speak(utterance);
    });
  },
  stop() {
    if (supported()) window.speechSynthesis.cancel();
  },
};
