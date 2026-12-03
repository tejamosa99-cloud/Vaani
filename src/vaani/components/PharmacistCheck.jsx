import { useEffect, useState } from "react";
import HealthIllustration from "../../ui/illustrations.jsx";
import { AlertIcon, ArrowRightIcon, CheckIcon, MicIcon, PhoneIcon } from "../../ui/icons.jsx";
import { fullDate, productName, t } from "../i18n.js";
import { needsPharmacist } from "./RxStatus.jsx";
import Bilingual from "./Bilingual.jsx";
import PrescriptionPicker from "./PrescriptionPicker.jsx";

const PHARMACIST_DESK = "/pharmacist-desk.html";
const REASON_TEXT = { unclear: "rejectUnclear", expired: "rejectExpired", mismatch: "rejectMismatch", call: "rejectCall" };

function useSecondsSince(iso) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return iso ? Math.max(0, Math.floor((now - Date.parse(iso)) / 1000)) : 0;
}
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** While a pharmacist checks the prescription. Updates live as soon as the pharmacist opens it. */
export function PharmacistWaiting({ verification, lines, lang, onCancel }) {
  const seconds = useSecondsSince(verification?.createdAt);
  const reviewing = verification?.status === "in_review";
  const name = verification?.pharmacist?.name;

  return (
    <div className="vaani-center vaani-rxwait" aria-live="polite">
      <div className={`vaani-rxwait-art ${reviewing ? "on" : ""}`}><HealthIllustration scene="pharmacist" size={132} animate /></div>
      {reviewing
        ? <Bilingual k="rxReviewing" lang={lang} vars={{ name }} className="vaani-say" />
        : <Bilingual k="rxWaiting" lang={lang} className="vaani-say" />}

      <ol className="vaani-rxsteps">
        <li className="done"><span><CheckIcon size={18} /></span> {t("ui.sentToPharmacist", lang)}</li>
        <li className={reviewing ? "done" : "now"}><span>{reviewing ? <CheckIcon size={18} /> : 2}</span> {reviewing ? t("ui.openedRx", lang, { name }) : t("ui.waitingOpen", lang)}</li>
        <li className={reviewing ? "now" : ""}><span>3</span> {t("ui.checkedApproved", lang)}</li>
      </ol>

      <p className="vaani-rxwait-for">{t("ui.checkingList", lang, { names: lines.filter((l) => verification?.checkingIds?.includes(l.product.id) ?? needsPharmacist(l)).map((l) => productName(l.product, lang)).join(", ") })}</p>
      <p className="vaani-timer">{mmss(seconds)} <span className="muted">· {t("ui.usuallyUnder2", lang)}</span></p>

      <div className="vaani-actions">
        <button className="btn btn-outline btn-lg btn-block" onClick={onCancel}>{t("ui.cancel", lang)}</button>
      </div>
      <a className="vaani-demo-link" href={PHARMACIST_DESK} target="_blank" rel="noreferrer">
        {t("ui.demoDesk", lang)}
      </a>
    </div>
  );
}

/** The pharmacist approved: show till when the prescription is verified, then go on to Confirm. */
export function PharmacistApproved({ verification, lang, onContinue }) {
  const by = verification?.pharmacist?.name;
  return (
    <div className="vaani-center" aria-live="polite">
      <div className="vaani-done-icon"><CheckIcon size={60} /></div>
      <Bilingual k="rxApproved" lang={lang} className="vaani-say" />
      {verification?.validUntil && (
        <Bilingual k="rxVerifiedTill" lang={lang} className="vaani-rx-big"
          vars={{ date: fullDate(verification.validUntil, lang) }} varsEn={{ date: fullDate(verification.validUntil, "en") }} />
      )}
      {by && <span className="vaani-badge"><CheckIcon size={18} /> {t("ui.checkedBy", lang, { name: by })}</span>}
      {verification?.note && <p className="vaani-rx-note">{t("ui.noteFromPharmacist", lang, { note: verification.note })}</p>}
      <div className="vaani-actions">
        <button className="btn btn-primary btn-lg btn-block" onClick={onContinue} autoFocus>{t("ui.continue", lang)} <ArrowRightIcon /></button>
      </div>
    </div>
  );
}

/** The pharmacist could not approve. The reason is a fixed text; the pharmacist's own note is shown as written. */
export function PharmacistRejected({ verification, lines = [], lang, onPrescription, onOrderOthers, onStartOver }) {
  const [called, setCalled] = useState(false);
  const checked = new Set(verification?.checkingIds ?? []);
  const others = lines.filter((l) => !checked.has(l.product.id) && !needsPharmacist(l)); // e.g. an already verified medicine
  const reason = REASON_TEXT[verification?.reason] ?? "rejectCall";
  return (
    <div className="vaani-special" role="alert">
      <div className="vaani-special-icon warn"><AlertIcon size={56} /></div>
      <Bilingual k="rxRejected" lang={lang} as="h3" className="vaani-special-title" />
      <Bilingual k={reason} lang={lang} />
      {verification?.note && <p className="vaani-rx-note">{t("ui.noteFromPharmacist", lang, { note: verification.note })}</p>}
      <div className="vaani-actions">
        {others.length > 0 && (
          <button className="btn btn-outline btn-lg btn-block" onClick={() => onOrderOthers(others)}>
            {t("ui.orderJust", lang, { names: others.map((l) => productName(l.product, lang)).join(" + ") })}
          </button>
        )}
        {verification?.reason === "unclear" && <PrescriptionPicker variant="wide" label={t("ui.sendClearer", lang)} onPick={onPrescription} />}
        {called
          ? <p className="vaani-demo-done" role="status">{t("pharmacistCall", lang)}</p>
          : <button className="btn btn-primary btn-lg btn-block" onClick={() => setCalled(true)}><PhoneIcon /> {t("ui.askThePharmacist", lang)}</button>}
        <button className="btn btn-outline btn-lg btn-block" onClick={onStartOver}><MicIcon /> {t("ui.startAgain", lang)}</button>
      </div>
    </div>
  );
}
