import { useState } from "react";
import { PhoneIcon, CheckIcon } from "../../ui/icons.jsx";
import Bilingual from "./Bilingual.jsx";
import { t } from "../i18n.js";

/** On every screen: the customer can always choose a human instead. */
export default function CallMeInstead({ lang, label }) {
  const [asked, setAsked] = useState(false);
  if (asked) {
    return (
      <div className="vaani-callme-done" role="status">
        <CheckIcon size={22} />
        <Bilingual k="pharmacistCall" lang={lang} as="div" />
      </div>
    );
  }
  return (
    <button className="vaani-callme" onClick={() => setAsked(true)}>
      <PhoneIcon size={22} /> {label ?? t("ui.callMe", lang)}
    </button>
  );
}
