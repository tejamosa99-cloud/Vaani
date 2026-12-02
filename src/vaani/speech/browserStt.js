/**
 * Fallback when /api/voice-order fails: the browser's own speech recognition (Chrome / Android).
 * It listens live, so the customer speaks once more.
 */
const Recognition = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

export const browserStt = {
  supported: () => Boolean(Recognition),
  listen(lang, { timeoutMs = 20_000 } = {}) {
    return new Promise((resolve, reject) => {
      const rec = new Recognition();
      rec.lang = lang.includes("-") ? lang : `${lang}-IN`;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      let settled = false;
      const finish = (fn, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        fn(value);
      };
      const timer = setTimeout(() => rec.stop(), timeoutMs);
      rec.onresult = (e) => finish(resolve, e.results[0][0].transcript);
      rec.onerror = (e) => finish(reject, new Error(e.error));
      rec.onend = () => finish(reject, new Error("no-speech"));
      rec.start();
    });
  },
};
