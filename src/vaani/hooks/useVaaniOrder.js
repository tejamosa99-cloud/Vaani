import { useCallback, useEffect, useRef, useState } from "react";
import { useVoiceRecorder } from "./useVoiceRecorder.js";
import { useBrowserListener } from "./useBrowserListener.js";
import * as vaaniApi from "../services/vaaniApi.js";
import { MIN_RECORDING_MS, languageByCode } from "../constants/languages.js";
import { ACCEPTED_DOCUMENT_TYPES, MAX_DOCUMENT_BYTES, PREVIEWABLE_IMAGE, SHRINK_PHOTO_OVER_BYTES } from "../constants/uploads.js";
import { storage } from "../../services/storage.js";
import { browserStt } from "../speech/browserStt.js";
import { getAppLang, loadTexts, shortLang, useAppLang } from "../i18n.js";
import { toJpeg } from "../scan/resizeImage.js";

// v2: older saved choices are dropped, so everyone starts on the customer's own language.
const LANG_KEY = "vaani.language.v2";
// Errors are stored as text keys (shared/uiTexts.js "err.*"), so they show in the app's language.
const NOT_UNDERSTOOD = { title: "err.notUnderstood", detail: "err.notUnderstoodSub" };
const NOT_READ = { title: "err.notRead", detail: "err.notReadSub" };

/**
 * The whole ordering flow as a small state machine.
 *
 *   idle ─┬─ recording ── (voice-order) ─┐            ┌─ check ─┬──────────────────────────── confirm ── (place) ── success
 *         │                              │            │         └─ verifying ─┬─ verified ──┘
 *         │                              │            │            (pharmacist)└─ rejected
 *         ├─ typed / sample ─────────────┼─ (understand) ┤
 *         ├─ prescription photo ── (read) ┘            ├─ clarify (one question, 2 options)
 *         ├─ "Order again" ───────────────────────────►├─ special (red flag, expired, new/controlled, off-topic)
 *         │                                             └─ error
 *         └─ "Show the strip" photo ── scanPreview ── (scan) ─┬─ check (one clear match / prescription)
 *                                                            ├─ scanChoose ("Which one is yours?") ── check
 *                                                            ├─ scanRetake (tips) ── 2nd unreadable photo ── scanHelp
 *                                                            └─ scanNotFound
 * Voice: Gemini listens, writes down the words, translates and picks products in ONE call (/api/voice-order).
 * If that fails, "browserListen" lets the phone's own speech recognition try instead.
 * "verifying" is the human in the loop: a pharmacist checks a prescription that nobody has verified yet.
 */
const POLL_MS = 1500;
/** Orders made of her own words: their screens follow the language she spoke. */
const SPOKEN_SOURCES = new Set(["voice", "text", "sample"]);
const MIN_VOICED_MS = 300; // at least this much sound loud enough to be speech
export function useVaaniOrder(profile) {
  const recorder = useVoiceRecorder();
  const listener = useBrowserListener();
  const { start, stop } = recorder;
  const [engine, setEngine] = useState(null); // "server" (record, then AI transcribes) | "browser" (phone listens live)
  const engineRef = useRef(null);
  const healthRef = useRef(null);
  const elapsedMs = engine === "browser" ? listener.elapsedMs : recorder.elapsedMs;
  const [status, setStatus] = useState("idle");
  const [phase, setPhase] = useState(null); // transcribing | understanding | reading | placing
  const [source, setSource] = useState(null); // voice | text | sample | reorder | prescription
  const [upload, setUpload] = useState(null);
  // The language chip starts on the customer's own language (Telugu for Lakshmi): the AI hears mixed
  // Telugu-English far better with that hint. "Any language" and 22 others are one tap away.
  const [chosenLanguage, setChosenLanguage] = useState(() => storage.get(LANG_KEY));
  // The whole sheet is in the app's language (header). She is expected to SPEAK that language too, unless she
  // picks another one on the "I will speak in" chip; with the app in English, her own language is the hint.
  const appLang = useAppLang();
  const language = chosenLanguage || (appLang !== "en" ? appLang : profile?.customer?.preferredLanguage) || "auto";
  const [result, setResult] = useState(null);
  const [lines, setLines] = useState([]);
  const [placed, setPlaced] = useState(null);
  const [error, setError] = useState(null);
  const [verification, setVerification] = useState(null);
  const languageRef = useRef(language);
  languageRef.current = language;
  const fileRef = useRef(null); // the uploaded prescription, sent again to the pharmacist if needed
  const shotRef = useRef(null); // "Show the strip": the resized photo, in memory only (for "Try again")
  const unreadableRef = useRef(0); // unreadable photos so far: one retake, then a pharmacist calls
  const openVerification = useRef(null);

  useEffect(() => () => upload?.previewUrl && URL.revokeObjectURL(upload.previewUrl), [upload]);

  // Ask the server once whether Gemini is set up (it can't hear audio without a key).
  useEffect(() => {
    vaaniApi.health().then((h) => { healthRef.current = h; }).catch(() => { healthRef.current = {}; });
  }, []);

  /** Which engine to listen with, decided BEFORE listening so the first try always works. */
  const pickEngine = useCallback(async () => {
    if (!healthRef.current) healthRef.current = await vaaniApi.health().catch(() => ({}));
    if (healthRef.current.sttReady) return "server";
    return listener.supported ? "browser" : null;
  }, [listener.supported]);

  /** The phone's recogniser needs one language: the chosen one, else the customer's own. */
  const listenLang = () => {
    const chosen = languageRef.current;
    return (chosen && chosen !== "auto" ? languageByCode(chosen) : languageByCode(profile?.customer?.preferredLanguage ?? "te")).bcp ?? "te-IN";
  };

  const setLanguage = useCallback((code) => {
    if (code !== "auto") loadTexts(code); // fixed texts in that language, ready before they are needed
    languageRef.current = code;
    setChosenLanguage(code);
    storage.set(LANG_KEY, code);
  }, []);

  const fail = useCallback((title, detail, code) => {
    setError({ title, detail, code });
    setStatus("error");
  }, []);

  const failFrom = useCallback((e, fallback) => {
    if (e?.code === "AI_RATE_LIMITED") fail("err.tooMany", "err.tooManySub", e.code);
    else if (e?.status === 413 || /TOO_LARGE$/.test(e?.code ?? "")) fail("err.tooLarge", "err.tooLargeSub", e.code);
    else fail(fallback.title, fallback.detail, e?.code);
  }, [fail]);

  /** Fixed texts and these products' names in the language the customer used, then the next screen. */
  const showResult = useCallback(async (res) => {
    const ids = [...(res.lines ?? []), ...(res.problems ?? [])].map((x) => x.product?.id).filter(Boolean);
    // The app's language, and the language she spoke (the result screens follow it, see displayLang).
    const spoken = shortLang(res.language);
    const langs = [...new Set([getAppLang(), ...(spoken ? [spoken] : [])])];
    await Promise.race([Promise.all(langs.map((l) => loadTexts(l, ids))), new Promise((r) => setTimeout(r, 8000))]); // English meanwhile if slow
    setResult(res);
    setLines(res.lines ?? []);
    const intent = res.order?.intent;
    if (intent === "reorder" && res.lines?.length) setStatus("check");
    else if (intent === "unclear" && !res.fromPrescription) setStatus("clarify");
    else setStatus("special");
  }, []);

  const understandText = useCallback(async (text, { language } = {}) => {
    setStatus("processing");
    setPhase("understanding");
    setError(null);
    try {
      await showResult(await vaaniApi.understand(text, language ?? languageRef.current));
      return true;
    } catch (e) {
      failFrom(e, NOT_UNDERSTOOD);
      return false;
    }
  }, [showResult, failFrom]);

  const stopRecording = useCallback(async () => {
    if (engineRef.current === "browser") {
      const got = await listener.stop();
      if (!got) return; // already stopped
      if (got.error === "not-allowed" || got.error === "service-not-allowed") {
        return fail("err.noMic", "err.noMicSub");
      }
      if (got.error === "network") return fail("err.needNet", "err.needNetSub");
      if (!got.text) return fail("err.heardNothing", "err.heardNothingSub");
      const lang = listenLang();
      await understandText(got.text, { language: lang });
      return;
    }
    const rec = await stop();
    if (!rec) return;
    // Nobody spoke (or far too quietly): never send silence to the AI, it may "hear" an order nobody said.
    if (rec.durationMs < MIN_RECORDING_MS || rec.blob.size === 0 || rec.voicedMs < MIN_VOICED_MS) {
      fail("err.heardNothing", "err.heardNothingSub");
      return;
    }
    setStatus("processing");
    setPhase("transcribing");
    let res;
    try {
      res = await vaaniApi.voiceOrder(rec.blob, languageRef.current, rec.durationMs);
    } catch (e) {
      if (e?.code === "AI_RATE_LIMITED") return failFrom(e, NOT_UNDERSTOOD);
      if (e?.code === "STT_EMPTY") return fail("err.noWords", "err.noWordsSub");
      if (browserStt.supported()) return setStatus("browserListen");
      return fail("err.notClear", "err.notClearSub");
    }
    setPhase("understanding");
    await showResult(res);
  }, [stop, fail, failFrom, understandText, showResult, listener.stop, profile]); // eslint-disable-line react-hooks/exhaustive-deps

  const startRecording = useCallback(async () => {
    setError(null);
    setSource("voice");
    setResult(null);
    const picked = await pickEngine();
    engineRef.current = picked;
    setEngine(picked);
    if (!picked) {
      fail("err.noVoiceBrowser", "err.noVoiceBrowserSub");
      return;
    }
    try {
      if (picked === "browser") await listener.start(listenLang(), () => stopRecording());
      else await start(() => stopRecording());
      setStatus("recording");
    } catch (e) {
      if (e?.message === "network") fail("err.needNet", "err.needNetSub");
      else fail("err.noMic", "err.noMicSub");
    }
  }, [start, stopRecording, fail, pickEngine, listener]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Fallback: the phone's own speech recognition, then the same understand step. */
  const listenWithBrowser = useCallback(async () => {
    setStatus("browserRecording");
    const lang = shortLang(languageRef.current) ?? profile?.customer?.preferredLanguage ?? "te";
    try {
      const text = await browserStt.listen(languageByCode(lang).bcp ?? `${lang}-IN`);
      await understandText(text, { language: lang });
    } catch {
      fail("err.notClear", "err.notClearSub");
    }
  }, [understandText, fail, profile]);

  const submitText = useCallback((text, opts = {}) => {
    setSource(opts.source ?? "text");
    setResult(null);
    return understandText(text, opts);
  }, [understandText]);

  const submitPrescription = useCallback(async (picked) => {
    setSource("prescription");
    setResult(null);
    if (!ACCEPTED_DOCUMENT_TYPES.test(picked.type)) return fail("err.notPhotoOrPdf", "err.notPhotoOrPdfSub");
    // A phone photo is often 3–8 MB: shrink it (long side 2000 px, still sharp enough to read) so it fits Vercel's limit.
    let file = picked;
    if (PREVIEWABLE_IMAGE.test(picked.type) && picked.size > SHRINK_PHOTO_OVER_BYTES) {
      try { file = new File([await toJpeg(picked, { maxSide: 2000, quality: 0.85 })], "prescription.jpg", { type: "image/jpeg" }); } catch { /* keep the original */ }
    }
    if (file.size > MAX_DOCUMENT_BYTES) return fail("err.tooLarge", "err.tooLargeSub");
    fileRef.current = file;
    setUpload({ name: file.name, previewUrl: PREVIEWABLE_IMAGE.test(file.type) ? URL.createObjectURL(file) : null });
    setStatus("processing");
    setPhase("reading");
    try {
      await showResult(await vaaniApi.readPrescription(file, languageRef.current));
    } catch (e) {
      failFrom(e, NOT_READ);
    }
  }, [fail, failFrom, showResult]);

  // ---------- "Show the strip" ----------
  const SCAN_BUSY = { title: "err.scanBusy", detail: "err.scanBusySub" };

  /** Decide the screen from the server's (code-side) decision. */
  const showScan = useCallback(async (res) => {
    const ids = [...(res.lines ?? []), ...(res.problems ?? []), ...(res.scan?.choices ?? []), ...(res.scan?.otherStrengths ?? [])].map((x) => x.product?.id).filter(Boolean);
    await Promise.race([loadTexts(getAppLang(), ids), new Promise((r) => setTimeout(r, 8000))]);
    setResult(res);
    const outcome = res.scan?.outcome;
    if (outcome === "retake") {
      unreadableRef.current += 1;
      return setStatus(unreadableRef.current >= 2 ? "scanHelp" : "scanRetake");
    }
    if (outcome === "not_found") return setStatus("scanNotFound");
    if (outcome === "choose") return setStatus("scanChoose");
    setSource(outcome === "prescription" ? "scan_prescription" : "scan");
    setLines(res.lines ?? []);
    setStatus(res.order?.intent === "reorder" && res.lines?.length ? "check" : "special");
  }, []);

  const sendScan = useCallback(async () => {
    const shot = shotRef.current;
    if (!shot) return;
    setSource("scan");
    setStatus("processing");
    setPhase("scanning");
    setError(null);
    try {
      await showScan(await vaaniApi.scan(shot.blob, { language: languageRef.current, sample: shot.sample }));
    } catch (e) {
      fail(SCAN_BUSY.title, SCAN_BUSY.detail, e?.code ?? "SCAN_FAILED");
    }
  }, [showScan, fail]); // eslint-disable-line react-hooks/exhaustive-deps

  /** The live camera inside the app (where the browser allows it). */
  const openCamera = useCallback(() => {
    setSource("scan");
    setResult(null);
    setError(null);
    setStatus("camera");
  }, []);

  /** A frame from the live camera (already a ~1280 px JPEG): show it with "Use this photo" / "Retake". */
  const takeScanBlob = useCallback((blob) => {
    shotRef.current = { blob, sample: null };
    setUpload({ name: "photo", previewUrl: URL.createObjectURL(blob) });
    setStatus("scanPreview");
  }, []);

  /** A photo from the camera: shrink it (max 1280 px, JPEG), then show it with "Use this photo" / "Retake". */
  const takeScanPhoto = useCallback(async (file) => {
    setSource("scan");
    setResult(null);
    setError(null);
    if (!/^image\//.test(file.type) && !/\.(heic|heif)$/i.test(file.name ?? "")) return fail("err.notPhoto", "err.notPhotoSub");
    setStatus("processing");
    setPhase("preparing");
    try {
      const blob = await toJpeg(file);
      shotRef.current = { blob, sample: null };
      setUpload({ name: "photo", previewUrl: URL.createObjectURL(blob) });
      setStatus("scanPreview");
    } catch {
      fail("err.photoOpen", "err.photoOpenSub");
    }
  }, [fail]);

  /** Demo: a sample drawing goes through the same resize and the same /api/scan route. */
  const scanSample = useCallback(async (sample) => {
    setResult(null);
    setError(null);
    setStatus("processing");
    setPhase("preparing");
    try {
      const blob = await toJpeg(sample.src);
      shotRef.current = { blob, sample: sample.id };
      setUpload({ name: sample.label, previewUrl: URL.createObjectURL(blob) });
    } catch {
      return fail("err.sampleOpen", "err.sampleOpenSub");
    }
    await sendScan();
  }, [fail, sendScan]);

  /** "This one" on "Which one is yours?": the server already checked what happens for each choice. */
  const chooseScan = useCallback((choice) => {
    showScan({ ...result, ...choice.result, scan: { ...result.scan, outcome: "match", chosen: choice.product.id } });
  }, [result, showScan]);

  /** "Order again" from a medicine card: no AI needed, the same rules apply. */
  /** toConfirm: go straight to Confirm when nothing needs a pharmacist (the refill nudge's "Yes, send"). */
  const startReorder = useCallback((items, { toConfirm = false } = {}) => {
    setSource("reorder");
    setError(null);
    const history = profile?.history ?? [];
    const picked = items.map((i) => ({ entry: history.find((h) => h.productId === i.productId), qtyStrips: i.qtyStrips })).filter((x) => x.entry);
    const isExpired = (x) => ["expired", "missing"].includes(x.entry.prescription.status);
    const ok = picked.filter((x) => !isExpired(x)).map((x) => ({ product: x.entry.product, qtyStrips: x.qtyStrips, prescription: x.entry.prescription }));
    const expired = picked.filter(isExpired);
    setLines(ok);
    if (expired.length) {
      setResult({ source: "reorder", order: { intent: "expired_prescription" }, lines: ok, checks: [],
        problems: expired.map((x) => ({ product: x.entry.product, reason: "expired", prescription: x.entry.prescription })) });
      setStatus("special");
    } else {
      setResult(null);
      const needsCheck = ok.some((l) => l.prescription?.status === "unverified");
      setStatus(toConfirm && ok.length && !needsCheck ? "confirm" : "check");
    }
  }, [profile]);

  const goToCheck = useCallback((selected) => { setLines(selected); setStatus("check"); }, []);

  /** Human in the loop: send the order's unverified prescription(s) to a pharmacist. */
  const requestVerification = useCallback(async (selected, { recheck = false } = {}) => {
    setLines(selected);
    setStatus("processing");
    setPhase("sending");
    try {
      const v = await vaaniApi.requestVerification({
        lines: selected,
        source,
        file: source === "prescription" ? fileRef.current : null,
        recheck,
        ai: result && {
          transcriptNative: result.transcriptNative, translationEnglish: result.translationEnglish,
          doctorName: result.doctorName, dateWritten: result.dateWritten, checks: result.checks,
        },
      });
      openVerification.current = v.id;
      setVerification(v);
      setStatus("verifying");
    } catch (e) {
      failFrom(e, { title: "err.noPharmacist", detail: "err.tryOrCall" });
    }
  }, [source, result, failFrom]);

  // While waiting, ask every 1.5 s whether the pharmacist has opened or decided it.
  const verificationId = verification?.id;
  useEffect(() => {
    if (status !== "verifying" || !verificationId) return undefined;
    let live = true;
    const tick = async () => {
      try {
        const v = await vaaniApi.getVerification(verificationId);
        if (!live) return;
        setVerification(v);
        if (v.status === "verified") {
          openVerification.current = null;
          const checked = new Set(v.checkingIds ?? []);
          setLines((ls) => ls.map((l) => (checked.has(l.product.id)
            ? { ...l, prescription: { ...l.prescription, status: "verified", validUntil: v.validUntil, verifiedBy: v.pharmacist?.name } }
            : l)));
          setStatus("verified");
        } else if (v.status === "rejected") {
          openVerification.current = null;
          setStatus("rejected");
        } else if (v.status === "cancelled") {
          setStatus("check");
        }
      } catch { /* network blip: try again on the next tick */ }
    };
    const id = setInterval(tick, POLL_MS);
    return () => { live = false; clearInterval(id); };
  }, [status, verificationId]);

  const cancelVerification = useCallback(() => {
    const id = openVerification.current;
    openVerification.current = null;
    if (id) vaaniApi.cancelVerification(id).catch(() => {});
    setVerification(null);
    setStatus("check");
  }, []);

  // Closing the sheet while waiting takes the request off the pharmacist's queue.
  useEffect(() => () => {
    if (openVerification.current) vaaniApi.cancelVerification(openVerification.current).catch(() => {});
  }, []);
  const goToConfirm = useCallback((selected) => { setLines(selected); setStatus("confirm"); }, []);

  const placeOrder = useCallback(async () => {
    setStatus("processing");
    setPhase("placing");
    try {
      setPlaced(await vaaniApi.placeOrder(lines, source));
      setStatus("success");
      // Demo: the order also lands in the pharmacist view's queue (same browser). Never blocks or breaks ordering.
      import("../../pharmacist-view/live.js")
        .then(({ sendToPharmacist }) => sendToPharmacist({ lines, source, result, upload, profile, appLang: getAppLang() }))
        .catch(() => {});
    } catch (e) {
      failFrom(e, { title: "err.notPlaced", detail: "err.tryOrCall" });
    }
  }, [lines, source, failFrom, result, upload, profile]);

  const reset = useCallback(() => {
    setStatus("idle");
    setPhase(null);
    setSource(null);
    setUpload(null);
    setResult(null);
    setLines([]);
    setPlaced(null);
    setError(null);
    setVerification(null);
    fileRef.current = null;
    shotRef.current = null;
    unreadableRef.current = 0;
    if (openVerification.current) vaaniApi.cancelVerification(openVerification.current).catch(() => {});
    openVerification.current = null;
  }, []);

  /**
   * Everything shown and read aloud is in ONE language at a time:
   *  - after she has spoken (voice, typed words, samples): the language she SPOKE, so Tamil speech gets Tamil
   *    Check / Confirm / read-aloud screens even when the app is in Telugu;
   *  - before that: the language picked on "I will speak in", else the app's language (header).
   * Prescriptions, strip photos and "Order again" have no spoken language: the picked one, else the app's.
   */
  const spokenLang = result && SPOKEN_SOURCES.has(source) ? shortLang(result.language) : null;
  const pickedLang = chosenLanguage && chosenLanguage !== "auto" ? shortLang(chosenLanguage) : null;
  const displayLang = spokenLang ?? pickedLang ?? appLang;
  useEffect(() => { if (displayLang !== appLang) loadTexts(displayLang); }, [displayLang, appLang]); // its screens' texts

  return {
    status, phase, source, upload, language, setLanguage, displayLang, result, lines, placed, error,
    elapsedMs, verification, engine, heard: listener.heard,
    startRecording, stopRecording, listenWithBrowser, submitText, submitPrescription, startReorder,
    takeScanPhoto, takeScanBlob, openCamera, sendScan, scanSample, chooseScan,
    goToCheck, goToConfirm, requestVerification, cancelVerification, placeOrder, reset,
  };
}
