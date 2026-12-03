import { useVaani } from "../../vaani/index.js";
import { MedicinePack } from "../../ui/PillArt.jsx";
import { productName, unitWord, usedFor, useTexts } from "../../vaani/i18n.js";
import { ClockIcon, DocIcon, PharmacistIcon, ShieldCheckIcon } from "../../ui/icons.jsx";
import { useHomeText } from "../homeTexts.js";
import { daysLeft, daysLeftLevel } from "../refill.js";

/** The customer's regular medicines, each with one big "Order again" button. */
export default function RegularMedicines() {
  const { profile, open } = useVaani();
  useTexts(); // re-render when her language's texts arrive
  const h = useHomeText();
  if (!profile) return null;
  const lang = h.lang; // one language: the app's
  const shortDate = (iso) => h.date(iso, { day: "numeric", month: "short" });

  return (
    <section className="sec">
      <h2 lang={h.lang}>{h("regularTitle")}</h2>
      <p className="muted sec-sub" lang={h.lang}>{h("regularSub", { who: `${profile.customer.name}, ${profile.customer.age}, ${profile.customer.city}` })}</p>
      <div className="regular-grid">
        {profile.history.map((entry) => {
          const { product, usualQtyStrips, lastOrdered, prescription } = entry;
          const left = daysLeft(entry);
          return (
          <article key={product.id} className="regular card">
            <div className="regular-art"><MedicinePack product={product} width={200} /></div>
            <h3 className="regular-name" lang={lang}>{productName(product, lang)}</h3>
            <p className="regular-used" lang={lang}>{usedFor(product, lang)}</p>
            {left !== null && (
              <p className={`regular-left ${daysLeftLevel(left)}`} lang={h.lang}>
                <ClockIcon size={22} />
                {left === 0 ? h("runsOutToday") : left === 1 ? h("dayLeft") : h("daysLeft", { n: left })}
              </p>
            )}
            <p className="muted regular-meta" lang={h.lang}>{h("usually", { qty: usualQtyStrips, unit: unitWord(product.packType, usualQtyStrips, h.lang), date: shortDate(lastOrdered) })}</p>
            {prescription.status === "expired" && <p className="regular-rx expired" lang={h.lang}><DocIcon size={20} /> {h("rxExpired")}</p>}
            {prescription.status === "verified" && <p className="regular-rx ok" lang={h.lang}><ShieldCheckIcon size={20} /> {h("rxVerified", { date: h.date(prescription.validUntil) })}</p>}
            {prescription.status === "unverified" && <p className="regular-rx todo" lang={h.lang}><PharmacistIcon size={20} /> {h("rxTodo")}</p>}
            <button className="btn btn-primary btn-lg btn-block" onClick={() => open({ reorder: [{ productId: product.id, qtyStrips: usualQtyStrips }] })}>
              {h("orderAgain")}
            </button>
          </article>
          );
        })}
        <article className="regular card regular-soon" aria-disabled="true">
          <h3 className="regular-name" lang={h.lang}>{h("checkup")}</h3>
          <p className="muted" lang={h.lang}>{h("comingV2")}</p>
        </article>
      </div>
    </section>
  );
}
