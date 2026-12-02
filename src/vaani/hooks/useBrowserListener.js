import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_RECORDING_MS } from "../constants/languages.js";

const Recognition = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

/**
 * Live speech recognition with the phone's / browser's own engine (Chrome, Android, Safari).
 * Used from the FIRST tap whenever the server cannot transcribe audio (e.g. no Gemini key), so the
 * customer never has to speak twice. Same shape as useVoiceRecorder: start(), stop(), elapsedMs,
 * plus `heard`, the words recognised so far (shown live on screen).
 */
export function useBrowserListener() {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [heard, setHeard] = useState("");
  const recRef = useRef(null);
  const textRef = useRef({ final: "", interim: "" });
  const errorRef = useRef(null);
  const timerRef = useRef(null);
  const startedAtRef = useRef(0);
  const endedRef = useRef(true);
  const stoppingRef = useRef(false);
  const waitersRef = useRef([]);

  const text = () => `${textRef.current.final} ${textRef.current.interim}`.replace(/\s+/g, " ").trim();

  /** @param {string} lang e.g. "te-IN" @param {() => void} [onAutoStop] called when listening ends by itself */
  const start = useCallback((lang, onAutoStop) => new Promise((resolve, reject) => {
    if (!Recognition) { reject(new Error("unsupported")); return; }
    const rec = new Recognition();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    textRef.current = { final: "", interim: "" };
    errorRef.current = null;
    endedRef.current = false;
    stoppingRef.current = false;
    let started = false;
    setHeard("");
    setElapsedMs(0);

    rec.onstart = () => {
      started = true;
      startedAtRef.current = Date.now();
      timerRef.current = setInterval(() => {
        const ms = Date.now() - startedAtRef.current;
        setElapsedMs(ms);
        if (ms >= MAX_RECORDING_MS && !stoppingRef.current) onAutoStop?.();
      }, 250);
      resolve();
    };
    rec.onresult = (e) => {
      let final = "";
      let interim = "";
      for (let i = 0; i < e.results.length; i++) {
        if (e.results[i].isFinal) final += `${e.results[i][0].transcript} `;
        else interim += e.results[i][0].transcript;
      }
      textRef.current = { final, interim };
      setHeard(text());
    };
    rec.onerror = (e) => {
      errorRef.current = e.error;
      if (!started) reject(new Error(e.error));
    };
    rec.onend = () => {
      endedRef.current = true;
      clearInterval(timerRef.current);
      recRef.current = null;
      const waiters = waitersRef.current;
      waitersRef.current = [];
      waiters.forEach((w) => w());
      // Ended on its own (long silence, or the phone stopped it): carry on with what was heard.
      if (started && !stoppingRef.current) onAutoStop?.();
      if (!started) reject(new Error(errorRef.current || "no-speech"));
    };
    recRef.current = rec;
    rec.start();
  }), []);

  /** Resolves with { text, error, durationMs } once listening has fully ended (null if already stopped). */
  const stop = useCallback(() => {
    if (stoppingRef.current) return Promise.resolve(null);
    stoppingRef.current = true;
    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        resolve({ text: text(), error: errorRef.current, durationMs: Date.now() - startedAtRef.current });
      };
      if (endedRef.current || !recRef.current) { finish(); return; }
      waitersRef.current.push(finish);
      recRef.current.stop(); // final results arrive before "end"
      setTimeout(() => { recRef.current?.abort(); finish(); }, 2500); // safety net
    });
  }, []);

  useEffect(() => () => { clearInterval(timerRef.current); recRef.current?.abort(); }, []);

  return { supported: Boolean(Recognition), elapsedMs, heard, start, stop };
}
