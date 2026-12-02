import { useEffect, useRef, useState } from "react";
import { useVaaniOrder } from "../hooks/useVaaniOrder.js";
import { AlertIcon, CheckIcon, CloseIcon, KeyboardIcon, MicIcon, PrescriptionIcon, StopIcon } from "../../ui/icons.jsx";
import { languageByCode } from "../constants/languages.js";
import { t, useTexts } from "../i18n.js";
import StepBar from "./StepBar.jsx";
import LanguagePicker from "./LanguagePicker.jsx";
import PrescriptionPicker, { LiveCameraContext } from "./PrescriptionPicker.jsx";
import LiveCamera from "./LiveCamera.jsx";
import TranscriptCard from "./TranscriptCard.jsx";
import CheckList from "./CheckList.jsx";
import ConfirmOrder from "./ConfirmOrder.jsx";
import OrderSuccess from "./OrderSuccess.jsx";
import SpecialScreen from "./SpecialScreen.jsx";
import ClarifyScreen from "./ClarifyScreen.jsx";
import CallMeInstead from "./CallMeInstead.jsx";
import AiReasoning from "./AiReasoning.jsx";
import { PharmacistApproved, PharmacistRejected, PharmacistWaiting } from "./PharmacistCheck.jsx";
import { CameraButton, PhotoPrivacy, ScanChoose, ScanHelp, ScanNotFound, ScanPreview, ScanPrescriptionNotes, ScanRetake } from "./ScanScreens.jsx";

const STEP = { camera: 1, scanPreview: 1, scanRetake: 1, scanHelp: 1, scanNotFound: 1, scanChoose: 2, idle: 1, recording: 1, browserListen: 1, browserRecording: 1, error: 1, processing: 2, check: 2, clarify: 2, special: 2, verifying: 2, verified: 2, rejected: 2, confirm: 3, success: 4 };
const clock = (ms) => { const s = Math.floor(ms / 1000); return `0:${String(s).padStart(2, "0")}`; };

export default function VaaniSheet({ start, profile, onClose, onOrderPlaced }) {
  const order = useVaaniOrder(profile);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const started = useRef(false);
  const { startRecording, submitPrescription, submitText, startReorder, takeScanPhoto, scanSample, openCamera } = order;
  const lang = order.displayLang;
  // The language the phone listens in (when it listens itself): the chosen one, else the customer's own.
  const listenLanguage = languageByCode(order.language !== "auto" ? order.language : profile?.customer?.preferredLanguage ?? "te");
  useTexts(); // re-render when translated texts arrive
  const u = (key, vars) => t(key, lang, vars); // ONE language on screen: the app's

  // How the sheet was opened decides the first step (guarded for React StrictMode double-mount).
  useEffect(() => {
    if (started.current) return;
    if (start?.file) { started.current = true; submitPrescription(start.file); }
    else if (start?.sample) { started.current = true; submitText(start.sample.text, { source: "sample", language: "auto" }); } // samples: the AI detects the language
    else if (start?.reorder) { if (!profile) return; started.current = true; startReorder(start.reorder, { toConfirm: start.toConfirm }); }
    else if (start?.autoStart) { started.current = true; startRecording(); }
    else if (start?.scanFile) { started.current = true; takeScanPhoto(start.scanFile); }
    else if (start?.scanSample) { started.current = true; scanSample(start.scanSample); }
    else if (start?.liveCamera) { started.current = true; openCamera(); }
  }, [start, profile, startRecording, submitPrescription, submitText, startReorder, takeScanPhoto, scanSample, openCamera]);

  // Esc closes; the page behind does not scroll.
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  useEffect(() => {
    if (order.status === "success") onOrderPlaced?.(order.placed);
  }, [order.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const typeInstead = () => { order.reset(); setTyping(true); };
  const step = order.status === "processing" && order.phase === "placing" ? 3 : STEP[order.status] ?? 1;

  const TypeBox = typing ? (
    <form className="vaani-typed" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) order.submitText(typed.trim()); }}>
      <input autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="తెలుగు / हिन्दी / தமிழ் / বাংলা / English…" aria-label={u("ui.typeAny")} />
      <button className="btn btn-primary" disabled={!typed.trim()}>{u("ui.send")}</button>
    </form>
  ) : (
    <button className="btn btn-link" onClick={() => setTyping(true)}><KeyboardIcon /> {u("ui.typeInstead")}</button>
  );

  return (
    <div className="vaani-backdrop" onClick={onClose}>
      <div className="vaani-sheet" role="dialog" aria-modal="true" aria-label={u("ui.orderMedicines")} lang={lang} onClick={(e) => e.stopPropagation()}>
        <div className="vaani-head">
          <h2>{u("ui.orderMedicines")}</h2>
          <button className="btn btn-outline" onClick={onClose}><CloseIcon /> {u("ui.close")}</button>
        </div>

        <LiveCameraContext.Provider value={order.openCamera}>
        <div className="vaani-body">
          <StepBar step={step} lang={lang} />
          {/* These screens show "Call me instead" as their main button. */}
          {!["scanHelp", "scanNotFound", "scanChoose"].includes(order.status) && <CallMeInstead lang={lang} />}

          {order.status === "idle" && (
            <div className="vaani-speak">
              <p className="vaani-say">{u("ui.speakOrShow")}</p>
              <div className="vaani-choices">
                <button className="vaani-choice" onClick={order.startRecording}>
                  <span className="vaani-choice-icon vaani-choice-icon-mic"><MicIcon size={60} /></span>
                  <b>{u("home.tapToSpeak")}</b>
                  <span className="muted">{u("ui.upTo20")}</span>
                </button>
                <PrescriptionPicker variant="tile" camera onPick={order.takeScanPhoto} label={u("home.showStrip")} sub={u("ui.showStripSub")} />
              </div>
              <PhotoPrivacy lang={lang} />
              <PrescriptionPicker variant="link" onPick={order.submitPrescription} label={u("ui.uploadRxLink")} />
              <div className="vaani-example">
                <div className="vaani-example-label">{u("ui.forExample")}</div>
                <p>“{u("ui.exampleSay")}”</p>
              </div>
              <LanguagePicker value={order.language} onChange={order.setLanguage} lang={lang} />
              {TypeBox}
            </div>
          )}

          {order.status === "recording" && (
            <div className="vaani-speak">
              <button className="vaani-mic live" onClick={order.stopRecording} aria-label={u("ui.stopSpeaking")}><StopIcon size={52} /></button>
              <p className="vaani-say" aria-live="polite">{u("ui.speakNow")}</p>
              <div className="vaani-waves" aria-hidden><i /><i /><i /><i /><i /><i /><i /></div>
              <div className="vaani-timer">{clock(order.elapsedMs)} / 0:20</div>
              {order.engine === "browser" && (
                <div className="vaani-heard" aria-live="polite">
                  <span className="vaani-heard-label">{u("ui.listeningIn", { lang: lang === "en" ? listenLanguage.label : listenLanguage.native || listenLanguage.label })}</span>
                  {order.heard
                    ? <p lang={listenLanguage.code}>“{order.heard}”</p>
                    : <p className="muted">{u("ui.wordsAppear")}</p>}
                </div>
              )}
              <button className="btn btn-primary btn-lg vaani-done-btn" onClick={order.stopRecording}><CheckIcon /> {u("ui.finishedSpeaking")}</button>
            </div>
          )}

          {(order.status === "browserListen" || order.status === "browserRecording") && (
            <div className="vaani-speak">
              <p className="vaani-say">{u("ui.tryOnceMore")}</p>
              <p className="muted">{u("ui.voiceBusy")}</p>
              <button className={`vaani-mic ${order.status === "browserRecording" ? "live" : "ready"}`} onClick={order.listenWithBrowser}
                disabled={order.status === "browserRecording"} aria-label={u("ui.speakAgain")}>
                <MicIcon size={60} />
              </button>
              {order.status === "browserRecording" && <p className="vaani-say" aria-live="polite">{u("ui.listening")}</p>}
              {TypeBox}
            </div>
          )}

          {order.status === "processing" && (
            <div className="vaani-center" aria-live="polite">
              {order.phase === "reading" || order.phase === "scanning" ? (
                <div className="vaani-doc-preview">
                  {order.upload?.previewUrl ? <img src={order.upload.previewUrl} alt={u("ui.yourPhoto")} /> : <PrescriptionIcon size={72} />}
                  <span className="vaani-scanline" aria-hidden />
                </div>
              ) : <div className="vaani-spinner" aria-hidden />}
              <p className="vaani-say">{order.phase ? u(`ui.ph.${order.phase}`) : u("ui.oneMoment")}</p>
              <p className="muted">{u("ui.fewSeconds")}</p>
            </div>
          )}

          {order.status === "camera" && (
            <LiveCamera lang={lang} onCapture={order.takeScanBlob} onFile={order.takeScanPhoto} onCancel={order.reset} />
          )}
          {order.status === "scanPreview" && (
            <ScanPreview upload={order.upload} lang={lang} onUse={order.sendScan} onRetake={order.takeScanPhoto} />
          )}
          {order.status === "scanRetake" && <ScanRetake result={order.result} lang={lang} onRetake={order.takeScanPhoto} />}
          {order.status === "scanHelp" && <ScanHelp lang={lang} onStartOver={order.reset} />}
          {order.status === "scanNotFound" && (
            <>
              <TranscriptCard lang={lang} result={order.result} upload={order.upload} />
              <ScanNotFound result={order.result} lang={lang} onRetake={order.takeScanPhoto} onPrescription={order.submitPrescription} onChoose={order.chooseScan} />
              <AiReasoning lang={lang} result={order.result} />
            </>
          )}
          {order.status === "scanChoose" && order.result && (
            <>
              <ScanChoose result={order.result} lang={lang} onChoose={order.chooseScan} />
              <AiReasoning lang={lang} result={order.result} />
            </>
          )}

          {order.status === "check" && (
            <>
              <h3 className="vaani-q">{u("ui.isThisCorrect")}</h3>
              <TranscriptCard lang={lang} result={order.result} upload={order.upload} />
              <ScanPrescriptionNotes result={order.result} lang={lang} />
              {/* The AI's own sentence only when it is in the app language (one language on screen). */}
              {order.result?.order?.reply_in_user_language && order.result.language === lang && (
                <p className="vaani-reply" lang={lang}>{order.result.order.reply_in_user_language}</p>
              )}
              <CheckList lines={order.lines} lang={lang} onContinue={order.goToConfirm} onVerify={order.requestVerification} onStartOver={order.reset} />
              <AiReasoning lang={lang} result={order.result} />
            </>
          )}

          {order.status === "verifying" && (
            <PharmacistWaiting verification={order.verification} lines={order.lines} lang={lang} onCancel={order.cancelVerification} />
          )}

          {order.status === "verified" && (
            <PharmacistApproved verification={order.verification} lang={lang} onContinue={() => order.goToConfirm(order.lines)} />
          )}

          {order.status === "rejected" && (
            <PharmacistRejected verification={order.verification} lines={order.lines} lang={lang} onPrescription={order.submitPrescription}
              onOrderOthers={order.goToConfirm} onStartOver={order.reset} />
          )}

          {order.status === "clarify" && order.result && (
            <>
              <TranscriptCard lang={lang} result={order.result} />
              <ClarifyScreen result={order.result} lang={lang} onStartOver={order.reset} onScan={order.takeScanPhoto}
                onChoose={(option) => order.submitText(option, { source: order.source, language: lang })} />
              <AiReasoning lang={lang} result={order.result} />
            </>
          )}

          {order.status === "special" && order.result && (
            <>
              <TranscriptCard lang={lang} result={order.result} upload={order.upload} />
              <SpecialScreen result={order.result} lang={lang} onStartOver={order.reset}
                onOrderOthers={order.goToCheck} onPrescription={order.submitPrescription} />
              <AiReasoning lang={lang} result={order.result} />
            </>
          )}

          {order.status === "confirm" && (
            <ConfirmOrder lines={order.lines} lang={lang} onConfirm={order.placeOrder} onBack={() => order.goToCheck(order.lines)} />
          )}

          {order.status === "success" && order.placed && (
            <OrderSuccess placed={order.placed} lang={lang} profile={profile} onDone={onClose} onOrderMore={order.reset} />
          )}

          {order.status === "error" && order.error && (
            <div className="vaani-center" role="alert">
              <div className="vaani-error-icon"><AlertIcon size={52} /></div>
              <p className="vaani-say">{u(order.error.title)}</p>
              <p className="muted">{u(order.error.detail)}</p>
              {order.source === "scan" ? (
                <div className="vaani-actions">
                  <button className="btn btn-primary btn-lg btn-block" onClick={order.error.code ? order.sendScan : order.reset}>{u("ui.tryAgain")}</button>
                  <CameraButton onPick={order.takeScanPhoto} primary={false} label={u("ui.takeNewPhoto")} />
                </div>
              ) : (
                <div className="vaani-actions">
                  <button className="btn btn-primary btn-lg btn-block" onClick={order.reset}>{u("ui.tryAgain")}</button>
                  <button className="btn btn-outline btn-lg btn-block" onClick={typeInstead}><KeyboardIcon /> {u("ui.typeInsteadShort")}</button>
                  {["voice", "text"].includes(order.source) && <CameraButton onPick={order.takeScanPhoto} primary={false} label={u("ui.showStripInstead")} />}
                </div>
              )}
            </div>
          )}
        </div>
        </LiveCameraContext.Provider>
      </div>
    </div>
  );
}
