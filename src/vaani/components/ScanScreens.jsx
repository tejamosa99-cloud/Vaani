/**
 * "Show the strip" screens. Every message is a fixed text (never AI output); what to show was decided by
 * code on the server (see server/services/scan.service.js).
 */
import { useEffect, useState } from "react";
import { AlertIcon, CameraIcon, DocIcon, PharmacistIcon } from "../../ui/icons.jsx";
import { MedicinePack } from "../../ui/PillArt.jsx";
import { tts } from "../tts/index.js";
import { hasLanguage, productName, t, usedFor } from "../i18n.js";
import Bilingual from "./Bilingual.jsx";
import CallMeInstead from "./CallMeInstead.jsx";
import PrescriptionPicker from "./PrescriptionPicker.jsx";
import { DemoAction } from "./SpecialScreen.jsx";

/** The small privacy line shown under every camera button. */
export function PhotoPrivacy({ lang }) {
  return <Bilingual k="photoPrivacy" lang={lang} className="vaani-photo-privacy" />;
}

/** Camera button that is also "Retake". */
export function CameraButton({ onPick, label, primary = true, lang = "en" }) {
  return <PrescriptionPicker variant="wide" camera primary={primary} label={label ?? t("ui.retake", lang)} onPick={onPick} />;
}

/** Photo taken: look at it first, then send or retake. */
export function ScanPreview({ upload, lang, onUse, onRetake }) {
  return (
    <div className="vaani-special">
      <h3 className="vaani-special-title">{t("ui.nameEasyToSee", lang)}</h3>
      {upload?.previewUrl && <img className="vaani-scan-photo" src={upload.previewUrl} alt={t("ui.yourPhoto", lang)} />}
      <div className="vaani-actions">
        <button className="btn btn-primary btn-lg btn-block" onClick={onUse}>{t("ui.useThisPhoto", lang)}</button>
        <CameraButton onPick={onRetake} primary={false} lang={lang} />
      </div>
      <PhotoPrivacy lang={lang} />
    </div>
  );
}

// Three picture tips (simple drawings).
const TipLight = () => (
  <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
    <circle cx="32" cy="26" r="11" fill="#f5c542" />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <line key={a} x1="32" y1="26" x2={32 + 20 * Math.cos((a * Math.PI) / 180)} y2={26 + 20 * Math.sin((a * Math.PI) / 180)} stroke="#f5c542" strokeWidth="3" strokeLinecap="round" />)}
    <circle cx="32" cy="26" r="11" fill="#f5c542" />
    <rect x="14" y="48" width="36" height="12" rx="3" fill="#cfd6dd" stroke="#8f9aa3" strokeWidth="2" />
  </svg>
);
const TipFlat = () => (
  <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
    <rect x="8" y="22" width="48" height="22" rx="4" fill="#cfd6dd" stroke="#8f9aa3" strokeWidth="2" />
    {[18, 32, 46].map((x) => <ellipse key={x} cx={x} cy="33" rx="5" ry="3.5" fill="#fff" stroke="#8f9aa3" />)}
    <path d="M6 52h52" stroke="#1f5f8b" strokeWidth="3" strokeLinecap="round" />
    <path d="M10 14l6 4M54 14l-6 4" stroke="#1f5f8b" strokeWidth="3" strokeLinecap="round" />
  </svg>
);
const TipName = () => (
  <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
    <rect x="6" y="18" width="52" height="30" rx="4" fill="#cfd6dd" stroke="#8f9aa3" strokeWidth="2" />
    <rect x="6" y="18" width="52" height="11" rx="4" fill="#1f5f8b" />
    <text x="12" y="27" fontSize="8" fontWeight="700" fill="#fff" fontFamily="Arial, sans-serif">NAME 40</text>
    <path d="M32 58V52M28 55l4-4 4 4" stroke="#1f5f8b" strokeWidth="2.5" fill="none" strokeLinecap="round" />
  </svg>
);

const PROBLEMS = ["blurry", "glare", "cut_off", "too_dark"]; // texts: ui.problem.<name>

/** Not readable: three picture tips and ONE retake. */
export function ScanRetake({ result, lang, onRetake }) {
  return (
    <div className="vaani-special">
      <div className="vaani-special-icon warn"><CameraIcon size={52} /></div>
      <Bilingual k="scanUnclear" lang={lang} as="h3" className="vaani-special-title" />
      {PROBLEMS.includes(result?.scan?.problem) && <p className="muted">{t(`ui.problem.${result.scan.problem}`, lang)}</p>}
      <ul className="vaani-scan-tips">
        <li><TipLight /><Bilingual k="scanTipLight" lang={lang} as="span" /></li>
        <li><TipFlat /><Bilingual k="scanTipFlat" lang={lang} as="span" /></li>
        <li><TipName /><Bilingual k="scanTipName" lang={lang} as="span" /></li>
      </ul>
      <div className="vaani-actions"><CameraButton onPick={onRetake} lang={lang} /></div>
      <PhotoPrivacy lang={lang} />
    </div>
  );
}

/** Second unreadable photo: a person helps instead. */
export function ScanHelp({ lang, onStartOver }) {
  return (
    <div className="vaani-special">
      <div className="vaani-special-icon"><PharmacistIcon size={52} /></div>
      <Bilingual k="scanHelp" lang={lang} as="h3" className="vaani-special-title" />
      <p className="muted">{t("ui.hardTwice", lang)}</p>
      <div className="vaani-actions vaani-callme-big"><CallMeInstead lang={lang} /></div>
      <button className="btn btn-link" onClick={onStartOver}>{t("ui.startAgain", lang)}</button>
    </div>
  );
}

/** Two possible matches (or not sure enough): she picks with big pictures. The question is read aloud. */
export function ScanChoose({ result, lang, onChoose }) {
  const choices = result.scan?.choices ?? [];
  const [speakLang, setSpeakLang] = useState(null);

  useEffect(() => {
    let off = false;
    (async () => {
      const ok = lang !== "en" && hasLanguage(lang) && await tts.canSpeak(lang);
      if (off) return;
      const l = ok ? lang : "en";
      setSpeakLang(l);
      const names = choices.map((c) => `${productName(c.product, l)}${c.strength && !productName(c.product, "en").includes(c.strength.split(" ")[0]) ? ` ${c.strength}` : ""}`);
      tts.speak(`${t("whichIsYours", l)} ${names.join(l === "en" ? " or " : ", ")}`, { lang: l, rate: 0.9 }).catch(() => {});
    })();
    return () => { off = true; tts.stop(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="vaani-special">
      <Bilingual k="whichIsYours" lang={lang} as="h3" className="vaani-special-title" />
      {result.scan?.readText && (
        <p className="vaani-scan-read-line">
          <Bilingual k="weRead" lang={lang} as="span" vars={{ text: result.scan.readText, kind: t(`unit.${result.scan.kind === "bottle" ? "bottle" : result.scan.kind === "box" ? "box" : "strip"}.one`, lang) }}
            varsEn={{ text: result.scan.readText, kind: result.scan.kind }} />
        </p>
      )}
      <div className={`vaani-scan-choices n${choices.length}`}>
        {choices.map((c) => (
          <div key={c.product.id} className="vaani-scan-choice">
            <MedicinePack product={c.product} width={190} />
            <div className="vaani-item-name" lang={lang}>{productName(c.product, lang)}</div>
            {c.strength && <div className="vaani-scan-strength">{c.strength}</div>}
            {c.product.usedFor && <div className="muted" lang={lang}>{usedFor(c.product, lang)}</div>}
            {c.mine && <div className="vaani-note ok">{t("ui.orderedBefore", lang)}</div>}
            <button className="btn btn-primary btn-lg btn-block" onClick={() => { tts.stop(); onChoose(c); }}>
              {t("thisOne", lang)}
            </button>
          </div>
        ))}
      </div>
      <div className="vaani-actions vaani-callme-big"><CallMeInstead lang={lang} label={t("ui.neitherCall", lang)} /></div>
      {speakLang && speakLang !== lang && <p className="muted">{t("ui.noVoiceRead", lang)}</p>}
    </div>
  );
}

const kindWord = (kind, lang) => t(`unit.${kind === "bottle" ? "bottle" : kind === "box" ? "box" : "strip"}.one`, lang);

/**
 * Nothing matched well enough: never guess.
 * Same brand but a strength we don't sell (a "DOLO 500" strip, we sell Dolo 650): she sees what we have, with a
 * caution. Whether she may order it was decided by code (server: strengthChangeRisk):
 *   low risk  (no prescription, not BP/sugar/heart/thyroid/antibiotic/child/sleep) -> "Order this strength"
 *   high risk -> only "Ask a pharmacist to call me". Another brand is never offered.
 */
export function ScanNotFound({ result, lang, onRetake, onPrescription, onChoose }) {
  const scan = result?.scan ?? {};
  const read = scan.read?.filter(Boolean) ?? [];
  const other = scan.otherStrengths ?? [];
  return (
    <div className="vaani-special">
      <div className="vaani-special-icon warn"><AlertIcon size={52} /></div>
      <Bilingual k={other.length ? "scanOtherStrength" : "scanNotFound"} lang={lang} as="h3" className="vaani-special-title" />
      {scan.readText && (
        <Bilingual k="weRead" lang={lang} className="vaani-scan-read-line"
          vars={{ text: scan.readText, kind: kindWord(scan.kind, lang) }} varsEn={{ text: scan.readText, kind: scan.kind ?? "strip" }} />
      )}
      {other.length > 0 ? (
        <>
          <p className="muted">{t("ui.weHave", lang)}</p>
          <div className={`vaani-scan-choices n${other.length}`}>
            {other.map((o) => (
              <div key={o.product.id} className="vaani-scan-choice other">
                <MedicinePack product={o.product} width={170} />
                <div className="vaani-item-name" lang={lang}>{productName(o.product, lang)}</div>
                {o.strength && <div className="vaani-scan-strength">{o.strength}</div>}
                {o.mine && <div className="vaani-note ok">{t("ui.orderedBefore", lang)}</div>}
                <Bilingual k={o.risk === "low" ? "strengthCautionLow" : "strengthCautionHigh"} lang={lang}
                  className={`vaani-scan-other-note ${o.risk}`} vars={{ from: o.from ?? "?" }} />
                {o.risk === "low" && o.result && onChoose && (
                  <button className="btn btn-primary btn-lg btn-block" onClick={() => onChoose(o)}>
                    {t("orderThisStrength", lang)}
                  </button>
                )}
              </div>
            ))}
          </div>
        </>
      ) : (
        !scan.readText && read.length > 0 && <p className="muted">{t("ui.readNoMatch", lang, { text: read.join(", ") })}</p>
      )}
      <div className="vaani-actions">
        <div className="vaani-callme-big"><CallMeInstead lang={lang} label={t(other.length ? "ui.askPharmacistCall" : "ui.callMe", lang)} /></div>
        <CameraButton onPick={onRetake} primary={false} lang={lang} />
        <PrescriptionPicker variant="wide" label={t("ui.uploadRx", lang)} onPick={onPrescription} />
      </div>
    </div>
  );
}

// The server's doctor-check reasons (fixed English strings) -> text keys.
const RX_REASON = { "No doctor's registration number": "ui.rx.noReg", "No date we could read": "ui.rx.noDate", "Older than 6 months": "ui.rx.old" };

/** Prescription photo, on the Check screen: lines we could not read, and whether a doctor should look again. */
export function ScanPrescriptionNotes({ result, lang }) {
  const unreadable = result?.scan?.unreadable ?? [];
  const dr = result?.scan?.doctorCheck;
  if (!unreadable.length && !dr?.needed) return null;
  return (
    <div className="vaani-scan-notes">
      {unreadable.map((u) => (
        <div key={u.text} className="vaani-scan-unread">
          <DocIcon size={30} />
          <div>
            <div className="vaani-scan-unread-text">“{u.text}{u.strength ? ` ${u.strength}` : ""}”</div>
            {u.weHave?.length ? <p>{t("ui.weHaveOnly", lang, { names: u.weHave.join(", ") })}</p> : <Bilingual k="couldntReadOne" lang={lang} />}
          </div>
        </div>
      ))}
      {dr?.needed && (
        <div className="vaani-scan-doctor">
          <Bilingual k="doctorCheck" lang={lang} as="h4" />
          <ul>{dr.reasons.map((r) => <li key={r}>{RX_REASON[r] ? t(RX_REASON[r], lang) : r}</li>)}</ul>
          <DemoAction label={t("ui.bookDoctor", lang)} done={t("ui.bookedCheck", lang)} />
        </div>
      )}
    </div>
  );
}
