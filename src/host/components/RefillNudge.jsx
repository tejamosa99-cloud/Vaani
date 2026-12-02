import { useState } from "react";
import { useVaani } from "../../vaani/index.js";
import { productName } from "../../vaani/i18n.js";
import { MedicinePack } from "../../ui/PillArt.jsx";
import { storage } from "../../services/storage.js";
import { getDemoUser } from "../demoUser.js";
import { useHomeText } from "../homeTexts.js";

const DAY = 86_400_000;
const SHOW_WITHIN_DAYS = 7;
const todayIso = () => new Date().toISOString().slice(0, 10);

/**
 * When does each regular medicine run out? last order date + (packs × tablets per pack ÷ tablets per day).
 * Only medicines she can order straight away (prescription verified, or none needed) are suggested.
 */
export function nextRefill(history = []) {
  const now = Date.now();
  return history
    .filter((h) => h.tabletsPerDay && h.product?.tabletsPerPack && ["verified", "not_needed"].includes(h.prescription?.status))
    .map((h) => {
      const days = (h.usualQtyStrips * h.product.tabletsPerPack) / h.tabletsPerDay;
      const runsOut = Date.parse(`${h.lastOrdered}T12:00:00`) + days * DAY;
      return { ...h, daysLeft: Math.max(0, Math.round((runsOut - now) / DAY)) };
    })
    .filter((h) => h.daysLeft <= SHOW_WITHIN_DAYS)
    .sort((a, b) => a.daysLeft - b.daysLeft)[0] ?? null;
}

/** v2 preview on the home page: one refill reminder, "Yes, send" goes straight to the Confirm step. */
export default function RefillNudge() {
  const { profile, open } = useVaani();
  const h = useHomeText();
  const dismissKey = `aarogya.refillDismissed.${getDemoUser()}`;
  const [dismissed, setDismissed] = useState(() => storage.get(dismissKey) === todayIso());
  const next = nextRefill(profile?.history);
  if (!next || dismissed) return null;

  const name = productName(next.product, h.lang);
  const notNow = () => { storage.set(dismissKey, todayIso()); setDismissed(true); };
  return (
    <section className="sec">
      <article className="refill card" aria-label="Refill reminder">
        <span className="refill-tag">{h("preview")}</span>
        <div className="refill-row">
          <div className="refill-art"><MedicinePack product={next.product} width={150} /></div>
          <p className="refill-text" lang={h.lang}>
            {next.daysLeft > 0 ? h("refill", { name, n: next.daysLeft }) : h("refillToday", { name })}
          </p>
        </div>
        <div className="refill-actions">
          <button className="btn btn-primary btn-lg" onClick={() => open({ reorder: [{ productId: next.productId, qtyStrips: next.usualQtyStrips }], toConfirm: true })}>
            {h("yesSend")}
          </button>
          <button className="btn btn-outline btn-lg" onClick={notNow}>{h("notNow")}</button>
        </div>
      </article>
    </section>
  );
}
