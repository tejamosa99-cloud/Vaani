import { useState } from "react";
import { ArrowRightIcon, CheckIcon, MicIcon, PharmacistIcon } from "../../ui/icons.jsx";
import QtyStepper from "../../ui/QtyStepper.jsx";
import { MedicinePack } from "../../ui/PillArt.jsx";
import { productName, rupees, t, tr, unitWord, usedFor } from "../i18n.js";
import RxStatus, { needsPharmacist } from "./RxStatus.jsx";

/** A fixed text in the app's language (English only if there is no translation yet). */
function Two({ k, lang, vars, varsEn = vars, small = false }) {
  const native = lang !== "en" ? tr(k, lang, vars) : null;
  return <p className={`vaani-rxpanel-text ${small ? "small" : ""}`} lang={native ? lang : "en"}>{native ?? t(k, "en", varsEn)}</p>;
}

function BtnText({ k, lang }) {
  return <span>{t(k, lang)}</span>;
}

/**
 * Check step: the matched medicines as big cards, each with its prescription status.
 * Customer can untick or change the number of strips. If a ticked medicine's prescription has not been
 * checked by a pharmacist, the main button sends it to one (human in the loop) instead of continuing.
 */
export default function CheckList({ lines, lang, onContinue, onVerify, onStartOver }) {
  const [rows, setRows] = useState(() => lines.map((l) => ({ ...l, selected: true })));
  const update = (i, patch) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const chosen = rows.filter((r) => r.selected);
  const strip = (list) => list.map(({ selected, ...l }) => l);
  const toCheck = chosen.filter(needsPharmacist);
  const ready = chosen.filter((r) => !needsPharmacist(r));
  // "pending": read from a prescription PHOTO; a pharmacist checks it before the order ships (never the AI).
  const rxState = toCheck.length ? "needs"
    : chosen.some((r) => r.prescription?.status === "pending_check") ? "pending"
    : chosen.some((r) => r.prescription?.status === "verified") ? "ok" : "none";

  return (
    <>
      <ul className="vaani-items">
        {rows.map((r, i) => (
          <li key={r.product.id} className={`vaani-item ${r.selected ? "on" : ""} ${r.scanNote?.kind && r.scanNote.kind !== "prescription" ? "scanned" : ""}`}>
            <button className="vaani-tick" aria-pressed={r.selected} aria-label={productName(r.product, lang)}
              onClick={() => update(i, { selected: !r.selected })}>
              {r.selected && <CheckIcon size={28} />}
            </button>
            <div className="vaani-item-body">
              {r.scanNote && r.scanNote.kind !== "prescription" && (
                <div className="vaani-scan-read">
                  <Two k="weRead" lang={lang} vars={{ text: r.scanNote.read, kind: t(`unit.${r.scanNote.kind === "bottle" ? "bottle" : r.scanNote.kind === "box" ? "box" : "strip"}.one`, lang) }}
                    varsEn={{ text: r.scanNote.read, kind: r.scanNote.kind }} />
                  {r.scanNote.packText && r.scanNote.packText.toUpperCase() !== r.scanNote.read && <small>“{r.scanNote.packText}”</small>}
                </div>
              )}
              <div className="vaani-item-art"><MedicinePack product={r.product} width={150} /></div>
              {r.scanNote?.strengthChanged && (
                <div className="vaani-note warn vaani-note-wrap">
                  <Two k="strengthChanged" lang={lang} vars={{ from: r.scanNote.strengthChanged.from }} small />
                </div>
              )}
              <div className="vaani-item-name" lang={lang}>{productName(r.product, lang)}</div>
              {r.product.usedFor && <div className="vaani-item-used" lang={lang}>{usedFor(r.product, lang)}</div>}
              {r.instructions && <div className="vaani-item-dose">{t("ui.doctorsNote", lang, { note: r.instructions })}</div>}
              {r.needsCheck && <div className="vaani-note warn">{t("ui.checkRight", lang)}</div>}
              {r.scanNote?.kind === "prescription" && <div className="vaani-note rx vaani-note-wrap">{t("fromYourRx", lang)}</div>}
              {r.isNew && !r.scanNote && <div className="vaani-note rx">{t("rxNewForYou", lang)}</div>}
              <RxStatus rx={r.prescription} lang={lang} />
              <div className="muted">{t("ui.perUnit", lang, { price: rupees(r.product.price), unit: unitWord(r.product.packType, 1, lang) })}</div>
            </div>
            <div className="vaani-item-qty">
              <QtyStepper value={r.qtyStrips} min={1} onChange={(q) => update(i, { qtyStrips: Math.min(5, q), selected: true })} label={`${productName(r.product, lang)}: ${unitWord(r.product.packType, 2, lang)}`} />
              <span className="muted">{unitWord(r.product.packType, r.qtyStrips, lang)}</span>
            </div>
          </li>
        ))}
      </ul>
      {/* Pharmacist check (human in the loop): always shown, with a choice in every case. */}
      <section className={`vaani-rxpanel ${rxState}`} aria-label={t("ui.pharmacistCheck", lang)}>
        <h4><PharmacistIcon size={24} /> {t("ui.pharmacistCheck", lang)}</h4>
        {rxState === "needs" && (
          <>
            <Two k="rxPanelNeeds" lang={lang} vars={{ names: toCheck.map((r) => productName(r.product, lang)).join(", ") }} varsEn={{ names: toCheck.map((r) => productName(r.product, "en")).join(", ") }} />
            <Two k="getCheckedHint" lang={lang} small />
            {ready.length > 0 && (
              <button className="btn btn-outline btn-lg btn-block" onClick={() => onContinue(strip(ready))}>
                {t("ui.orderOnly", lang, { names: ready.map((r) => productName(r.product, lang)).join(" + ") })}
              </button>
            )}
          </>
        )}
        {rxState === "ok" && (
          <>
            <Two k="rxPanelOk" lang={lang} />
            <button className="btn btn-outline btn-lg btn-block" onClick={() => onVerify(strip(chosen), { recheck: true })}>
              <PharmacistIcon /> <BtnText k="askRecheck" lang={lang} />
            </button>
          </>
        )}
        {rxState === "pending" && <Two k="rxPanelPending" lang={lang} />}
        {rxState === "none" && <Two k="rxNotNeeded" lang={lang} />}
      </section>
      <button className="btn btn-link vaani-startover" onClick={onStartOver}><MicIcon /> {t("ui.startAgain", lang)}</button>

      <div className="vaani-footer">
        {!chosen.length ? (
          <button className="btn btn-primary btn-lg btn-block" disabled>{t("ui.tickToContinue", lang)}</button>
        ) : rxState === "needs" ? (
          <button className="btn btn-primary btn-lg btn-block vaani-verify-btn" onClick={() => onVerify(strip(chosen))}>
            <PharmacistIcon size={28} /> <BtnText k="getChecked" lang={lang} />
          </button>
        ) : (
          <button className="btn btn-primary btn-lg btn-block vaani-verify-btn" onClick={() => onContinue(strip(chosen))}>
            <BtnText k="continueConfirm" lang={lang} /> <ArrowRightIcon />
          </button>
        )}
      </div>
    </>
  );
}
