import { useState } from "react";
import { AlertIcon, DocIcon, MicIcon, PhoneIcon } from "../../ui/icons.jsx";
import { fullDate, productName, t } from "../i18n.js";
import Bilingual from "./Bilingual.jsx";
import PrescriptionPicker from "./PrescriptionPicker.jsx";


/** A demo button that shows what would happen next. */
export function DemoAction({ label, done, icon }) {
  const [clicked, setClicked] = useState(false);
  return clicked
    ? <p className="vaani-demo-done" role="status">{done}</p>
    : <button className="btn btn-primary btn-lg btn-block" onClick={() => setClicked(true)}>{icon}{label}</button>;
}

/** Screens where the order must NOT simply go ahead. Messages are fixed texts, not AI output. */
export default function SpecialScreen({ result, lang, onStartOver, onOrderOthers, onPrescription }) {
  const intent = result.order?.intent;
  const problems = result.problems ?? [];
  const others = result.lines ?? [];
  const OrderOthers = others.length ? (
    <button className="btn btn-outline btn-lg btn-block" onClick={() => onOrderOthers(others)}>
      {t("ui.orderJust", lang, { names: others.map((l) => productName(l.product, lang)).join(" + ") })}
    </button>
  ) : null;

  if (intent === "red_flag") {
    return (
      <div className="vaani-special danger" role="alert">
        <div className="vaani-special-icon"><AlertIcon size={56} /></div>
        <Bilingual k="redFlagTitle" lang={lang} as="h3" className="vaani-special-title" />
        <Bilingual k="redFlagBody" lang={lang} />
        <div className="vaani-actions">
          <DemoAction icon={<PhoneIcon />} label={t("ui.callDoctor", lang)} done={t("ui.connectingDoctor", lang)} />
          <a className="btn btn-lg btn-block vaani-emergency" href="tel:112"><PhoneIcon /> {t("ui.emergency", lang)}</a>
        </div>
      </div>
    );
  }

  if (intent === "expired_prescription") {
    return (
      <div className="vaani-special">
        <div className="vaani-special-icon warn"><DocIcon size={52} /></div>
        <Bilingual k="expired" lang={lang} as="h3" className="vaani-special-title" />
        <ul className="vaani-problem-list">
          {problems.map((p) => (
            <li key={p.product.id} lang={lang}>{t("ui.expiredOn", lang, { name: productName(p.product, lang), date: fullDate(p.prescription.validUntil, lang) })}</li>
          ))}
        </ul>
        <div className="vaani-actions">
          <DemoAction label={t("ui.bookRenew", lang)} done={t("ui.bookedRenew", lang)} />
          {OrderOthers}
        </div>
      </div>
    );
  }

  if (intent === "new_medicine") {
    const controlled = problems.some((p) => p.reason === "controlled");
    return (
      <div className="vaani-special">
        <div className="vaani-special-icon warn"><PhoneIcon size={52} /></div>
        <Bilingual k={controlled ? "controlled" : "newMedicine"} lang={lang} as="h3" className="vaani-special-title" />
        {problems.length > 0 && (
          <ul className="vaani-problem-list">
            {problems.map((p) => (
              <li key={p.product.id} lang={lang}>{t(p.reason === "controlled" ? "ui.onlyAfterCall" : "ui.notInPast", lang, { name: productName(p.product, lang) })}</li>
            ))}
          </ul>
        )}
        <div className="vaani-actions">
          <DemoAction icon={<PhoneIcon />} label={t("ui.askPharmacistCall", lang)} done={t("ui.pharmacistIn10", lang)} />
          {!controlled && <PrescriptionPicker variant="wide" label={t("ui.uploadRx", lang)} onPick={onPrescription} />}
          {OrderOthers}
        </div>
      </div>
    );
  }

  if (intent === "unclear" && result.fromPrescription) {
    return (
      <div className="vaani-special">
        <div className="vaani-special-icon warn"><DocIcon size={52} /></div>
        <h3 className="vaani-special-title">{t("ui.noMedsOnRx", lang)}</h3>
        {result.unreadable?.length > 0 && <p className="muted">{t("ui.hardToRead", lang, { list: result.unreadable.join(", ") })}</p>}
        <div className="vaani-actions">
          <PrescriptionPicker variant="wide" label={t("ui.clearerPhoto", lang)} onPick={onPrescription} />
          <button className="btn btn-outline btn-lg btn-block" onClick={onStartOver}><MicIcon /> {t("ui.speakInstead", lang)}</button>
        </div>
      </div>
    );
  }

  // out_of_scope (and anything unexpected): a fixed reply, never generated text.
  return (
    <div className="vaani-special">
      <div className="vaani-special-icon"><MicIcon size={52} /></div>
      <Bilingual k="outOfScope" lang={lang} as="h3" className="vaani-special-title" />
      <div className="vaani-actions">
        <button className="btn btn-primary btn-lg btn-block" onClick={onStartOver}><MicIcon /> {t("ui.tryAgain", lang)}</button>
      </div>
    </div>
  );
}
