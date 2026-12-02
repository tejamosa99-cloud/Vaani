import { useState } from "react";
import { CheckIcon, MicIcon } from "../../ui/icons.jsx";
import { formatDay, productName, rupees, t } from "../i18n.js";
import Bilingual from "./Bilingual.jsx";
import CaregiverView from "./CaregiverView.jsx";
import { HOST_BRAND } from "../../host/config.js";

/** Order placed + a simulated notification on the family member's phone. */
export default function OrderSuccess({ placed, lang, profile, onDone, onOrderMore }) {
  const [showList, setShowList] = useState(false);
  const caregiver = profile?.customer?.caregiver;
  // The family message, built here in the app's language from the order facts (the server's copy is English).
  const familyPhone = caregiver && t("ui.familyPhone", lang, { name: caregiver.name, relation: caregiver.relation, city: caregiver.city });
  const names = placed.items.map((i) => productName(i, lang)).join(", ");
  const familyMsg = caregiver && (lang === "en" ? placed.familyNotification.message
    : t("ui.familyMsg", lang, { callsHer: caregiver.callsHer, names, total: rupees(placed.total), day: formatDay(placed.deliveryDate, lang) }));

  if (showList && caregiver) return <CaregiverView profile={profile} placed={placed} lang={lang} onBack={() => setShowList(false)} />;

  return (
    <div className="vaani-center vaani-success" aria-live="polite">
      <div className="vaani-done-icon"><CheckIcon size={60} /></div>
      <Bilingual k="orderPlaced" lang={lang} className="vaani-say" />
      {placed.pharmacistPending && (
        <span className="vaani-badge pending"><Bilingual k="rxPending" lang={lang} as="span" /> · {t("ui.shipsAfterCheck", lang)}</span>
      )}
      {!placed.pharmacistPending && placed.pharmacistCheck && (
        <span className="vaani-badge"><CheckIcon size={18} /> {t("ui.rxCheckedBy", lang, { names: placed.pharmacistCheck.by.join(", ") })}</span>
      )}
      <p className="muted">{t("ui.orderLine", lang, { id: placed.orderId, total: rupees(placed.total), day: formatDay(placed.deliveryDate, lang) })}</p>

      {caregiver && (
        <div className="vaani-phone" aria-label={familyPhone}>
          <div className="vaani-phone-top">{familyPhone}</div>
          <div className="vaani-notif">
            <div className="vaani-notif-head"><b>{HOST_BRAND.name}</b><span className="muted">{t("ui.now", lang)}</span></div>
            <p lang={lang}>{familyMsg}</p>
            <button className="btn btn-link" onClick={() => setShowList(true)}>{t("ui.viewList", lang)}</button>
          </div>
        </div>
      )}

      <div className="vaani-actions">
        <button className="btn btn-primary btn-lg btn-block" onClick={onDone}>{t("ui.done", lang)}</button>
        <button className="btn btn-outline btn-lg btn-block" onClick={onOrderMore}><MicIcon /> {t("ui.orderElse", lang)}</button>
      </div>
    </div>
  );
}
