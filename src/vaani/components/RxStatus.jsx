import { CheckIcon, PharmacistIcon, ShieldCheckIcon } from "../../ui/icons.jsx";
import { fullDate, t, tr } from "../i18n.js";

/** Needs a pharmacist before it can be ordered. */
export const needsPharmacist = (line) => line.prescription?.status === "unverified";

/**
 * Prescription status of one medicine on the Check step:
 *   verified   -> "Prescription verified till 31 May 2027 · checked by pharmacist Sunita R."
 *   unverified -> "Not checked by a pharmacist yet" (or "New prescription" for uploads)
 *   not_needed -> "No prescription needed"
 *   pending_check -> "Pharmacist check pending" (read from a prescription photo; checked before it ships)
 */
export default function RxStatus({ rx, lang }) {
  // The customer's language in bold, English underneath. Dates are formatted per language.
  const both = (key, iso) => {
    const vars = (l) => (iso ? { date: fullDate(iso, l) } : undefined);
    const native = lang !== "en" ? tr(key, lang, vars(lang)) : null;
    return <span className="vaani-rx-text"><b lang={native ? lang : "en"}>{native ?? t(key, "en", vars("en"))}</b></span>;
  };

  if (!rx || rx.status === "not_needed") {
    return <div className="vaani-rx none"><CheckIcon size={18} />{both("rxNotNeeded")}</div>;
  }
  if (rx.status === "verified") {
    return (
      <div className="vaani-rx ok">
        <ShieldCheckIcon size={26} />
        <span>
          {both("rxVerifiedTill", rx.validUntil)}
          {rx.verifiedBy && <span className="vaani-rx-by">{t("ui.checkedBy", lang, { name: rx.verifiedBy })}</span>}
        </span>
      </div>
    );
  }
  if (rx.status === "pending_check") {
    return <div className="vaani-rx todo"><PharmacistIcon size={26} />{both("rxPending")}</div>;
  }
  return (
    <div className="vaani-rx todo">
      <PharmacistIcon size={26} />
      {both(rx.source === "upload" ? "rxNewUpload" : "rxNotVerified")}
    </div>
  );
}
