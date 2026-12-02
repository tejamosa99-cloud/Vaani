import { t, tr } from "../i18n.js";

/**
 * A fixed message in the app's language ONLY (one language on screen; picked in the header).
 * `vars` fills {placeholders}; `varsEn` is used if this language has no translation yet and English is shown.
 * (The name is kept from when every message also showed English underneath.)
 */
export default function Bilingual({ k, lang, as: Tag = "p", className = "", vars, varsEn = vars }) {
  const native = lang !== "en" ? tr(k, lang, vars) : null;
  return (
    <Tag className={`vaani-bi ${className}`}>
      <span className="vaani-bi-native" lang={native ? lang : "en"}>{native ?? t(k, "en", varsEn)}</span>
    </Tag>
  );
}
