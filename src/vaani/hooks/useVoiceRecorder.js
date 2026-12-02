import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_RECORDING_MS } from "../constants/languages.js";

// Loudness (RMS, 0..1) that counts as someone speaking, and how long they must speak. Below this the
// recording is NOT sent: an AI given near-silence can "hear" an order that nobody said.
const VOICE_RMS = 0.012;

/**
 * Thin wrapper over MediaRecorder. `stop()` resolves with { blob, durationMs, voicedMs }:
 * voicedMs = how long the sound was loud enough to be speech.
 */
export function useVoiceRecorder() {
  const [elapsedMs, setElapsedMs] = useState(0);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const startedAtRef = useRef(0);
  const resolveRef = useRef(null);
  const onAutoStopRef = useRef(null);
  const meterRef = useRef(null); // { ctx, analyser, buf, voicedMs, last }

  const release = useCallback(() => {
    clearInterval(timerRef.current);
    meterRef.current?.ctx.close().catch(() => {});
    meterRef.current = null;
    recorderRef.current?.stream.getTracks().forEach((t) => t.stop());
    recorderRef.current = null;
  }, []);

  const stop = useCallback(() => {
    const rec = recorderRef.current;
    if (!rec || rec.state === "inactive") return Promise.resolve(null);
    return new Promise((resolve) => {
      resolveRef.current = resolve;
      rec.stop();
    });
  }, []);

  /** @param {() => void} [onAutoStop] called if the time limit stops the recording */
  const start = useCallback(async (onAutoStop) => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream);
    chunksRef.current = [];
    onAutoStopRef.current = onAutoStop;
    rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
      const durationMs = Date.now() - startedAtRef.current;
      const voicedMs = meterRef.current ? meterRef.current.voicedMs : durationMs; // no meter: let the server decide
      release();
      resolveRef.current?.({ blob, durationMs, voicedMs });
      resolveRef.current = null;
    };
    recorderRef.current = rec;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(analyser);
      meterRef.current = { ctx, analyser, buf: new Float32Array(analyser.fftSize), voicedMs: 0, last: Date.now() };
    } catch { meterRef.current = null; }
    rec.start();
    startedAtRef.current = Date.now();
    setElapsedMs(0);
    timerRef.current = setInterval(() => {
      const ms = Date.now() - startedAtRef.current;
      setElapsedMs(ms);
      const m = meterRef.current;
      if (m) {
        m.analyser.getFloatTimeDomainData(m.buf);
        const rms = Math.sqrt(m.buf.reduce((s, v) => s + v * v, 0) / m.buf.length);
        const now = Date.now();
        if (rms >= VOICE_RMS) m.voicedMs += now - m.last;
        m.last = now;
      }
      if (ms >= MAX_RECORDING_MS) onAutoStopRef.current?.();
    }, 100);
  }, [release]);

  useEffect(() => release, [release]);

  return { elapsedMs, start, stop };
}
