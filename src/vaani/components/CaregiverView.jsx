import { useEffect, useState } from "react";
import { ArrowRightIcon, CheckIcon, DocIcon, PharmacistIcon, ShieldCheckIcon } from "../../ui/icons.jsx";
import { MedicinePack } from "../../ui/PillArt.jsx";
import { storage } from "../../services/storage.js";
import { getCustomer } from "../services/vaaniApi.js";
import { formatDay, fullDate, productName, rupees, t, usedFor } from "../i18n.js";

function RxLine({ rx, lang }) {
  const date = (iso) => fullDate(iso, lang);
  if (rx.status === "verified") return <span className="cg-rx ok"><ShieldCheckIcon size={18} /> {t("ui.cgVerified", lang, { date: date(rx.validUntil) })}</span>;
  if (rx.status === "expired") return <span className="cg-rx expired"><DocIcon size={18} /> {t("ui.cgExpired", lang, { date: date(rx.validUntil) })}</span>;
  if (rx.status === "unverified") return <span className="cg-rx todo"><PharmacistIcon size={18} /> {t("ui.cgWaiting", lang)}</span>;
  if (rx.status === "missing") return <span className="cg-rx expired"><DocIcon size={18} /> {t("ui.cgNoRx", lang)}</span>;
  return <span className="cg-rx muted">{t("rxNotNeeded", lang)}</span>;
}

/**
 * The family member's view (e.g. Ravi for "Amma"), opened from "View list" on his notification:
 * her regular medicines with last ordered dates and prescription status, the order just placed,
 * and whether he is told about every order. Simulated: in a real build this is Ravi's own app/login.
 */
export default function CaregiverView({ profile, placed, lang = "en", onBack }) {
  const date = (iso) => fullDate(iso, lang);
  const caregiver = profile.customer.caregiver;
  const [fresh, setFresh] = useState(null);
  const notifyKey = `aarogya.caregiverNotify.${profile.customer.id}`;
  const [notify, setNotify] = useState(() => storage.get(notifyKey) !== "off");

  // Re-read her profile: a pharmacist may have just verified a prescription in this order.
  useEffect(() => { getCustomer().then(setFresh).catch(() => {}); }, []);
  const history = (fresh ?? profile).history;
  const justOrdered = new Set(placed.items.map((i) => i.id));
  const today = new Date().toISOString().slice(0, 10);

  const toggle = () => {
    const next = !notify;
    setNotify(next);
    storage.set(notifyKey, next ? "on" : "off");
  };

  return (
    <div className="cg">
      <div className="cg-head">
        <h3>{t("ui.cgTitle", lang, { callsHer: caregiver.callsHer })}</h3>
        <span className="muted">{t("ui.cgView", lang, { name: caregiver.name })} · {profile.customer.name}, {profile.customer.age}, {profile.customer.city}</span>
      </div>

      <section className="cg-card cg-order" aria-label={t("ui.cgJustPlaced", lang, { id: placed.orderId })}>
        <h4><CheckIcon size={20} /> {t("ui.cgJustPlaced", lang, { id: placed.orderId })}</h4>
        <ul>
          {placed.items.map((i) => <li key={i.id}><span lang={lang}>{productName(i, lang)} × {i.qtyStrips}</span><b>{rupees(i.lineTotal)}</b></li>)}
        </ul>
        <p className="muted">{t("ui.cgTotal", lang, { total: rupees(placed.total), day: formatDay(placed.deliveryDate, lang) })}</p>
      </section>

      <section className="cg-card" aria-label={t("ui.cgRegular", lang)}>
        <h4>{t("ui.cgRegular", lang)}</h4>
        <ul className="cg-meds">
          {history.map((h) => (
            <li key={h.productId}>
              <div className="cg-art"><MedicinePack product={h.product} width={92} /></div>
              <div>
                <b lang={lang}>{productName(h.product, lang)}</b>
                <div className="muted" lang={lang}>{usedFor(h.product, lang)}</div>
                <div className="muted">
                  {justOrdered.has(h.productId)
                    ? <b className="cg-today">{t("ui.cgLast", lang, { date: t("ui.cgToday", lang, { date: date(today) }), qty: h.usualQtyStrips })}</b>
                    : t("ui.cgLast", lang, { date: date(h.lastOrdered), qty: h.usualQtyStrips })}
                </div>
                <RxLine rx={h.prescription} lang={lang} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <label className="cg-card cg-toggle">
        <span>
          <b>{t("ui.cgNotify", lang)}</b>
          <span className="muted">{t("ui.cgNotifySub", lang, { name: caregiver.name, callsHer: caregiver.callsHer })}</span>
        </span>
        <input type="checkbox" role="switch" checked={notify} onChange={toggle} aria-checked={notify} />
        <span className="cg-switch" aria-hidden />
      </label>

      <button className="btn btn-outline btn-lg btn-block" onClick={onBack}><span className="cg-back-icon" aria-hidden><ArrowRightIcon /></span> {t("ui.back", lang)}</button>
    </div>
  );
}
