import { useState } from "react";
import { LANGUAGES, languageByCode } from "../constants/languages.js";
import { GlobeIcon } from "../../ui/icons.jsx";
import { t } from "../i18n.js";

/** Collapsed by default: most people just speak, and "Any language" works. */
/** Only the language she SPEAKS in; the app's own language is chosen in the header. */
export default function LanguagePicker({ value, onChange, lang = "en" }) {
  const [open, setOpen] = useState(false);
  const current = languageByCode(value);

  if (!open) {
    return (
      <button className="vaani-langchip" onClick={() => setOpen(true)}>
        <GlobeIcon />
        <span>{t("ui.speakLanguage", lang, { lang: "" })}<b>{current.code === "auto" ? t("ui.anyLanguage", lang) : lang === "en" ? current.label : current.native}</b></span>
        <span className="vaani-langchip-change">{t("ui.change", lang)}</span>
      </button>
    );
  }

  return (
    <div className="vaani-langs" role="radiogroup" aria-label={t("ui.speakLanguage", lang, { lang: "" })}>
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          role="radio"
          aria-checked={value === l.code}
          className={`vaani-lang ${value === l.code ? "active" : ""}`}
          onClick={() => { onChange(l.code); setOpen(false); }}
        >
          {l.code === "auto" ? <GlobeIcon size={26} /> : <b>{l.native}</b>}
          <small>{l.code === "auto" ? t("ui.anyLanguage", lang) : l.label}</small>
        </button>
      ))}
    </div>
  );
}
