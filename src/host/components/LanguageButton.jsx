import { useEffect, useState } from "react";
import { GlobeIcon, CloseIcon, CheckIcon } from "../../ui/icons.jsx";
import { LANGUAGES } from "../../../shared/languages.js";
import { setAppLang, useUi } from "../../vaani/i18n.js";

/** Every language as a tile in its own script (English name below). Also used on the first-launch screen. */
export function LanguageGrid({ list, value, onPick, labelledBy }) {
  return (
    <div className="lang-grid" role="radiogroup" aria-labelledby={labelledBy}>
      {list.map((l) => (
        <button key={l.code} type="button" role="radio" aria-checked={l.code === value} className={`lang-opt ${l.code === value ? "on" : ""}`}
          dir={l.rtl ? "rtl" : undefined} onClick={() => onPick(l.code)}>
          <b lang={l.code}>{l.native}</b>
          <small lang="en">{l.name}</small>
          {l.code === value && <span className="lang-tick"><CheckIcon size={18} /></span>}
        </button>
      ))}
    </div>
  );
}

/** Header button: the whole app's language. Every scheduled Indian language + English, each in its own script. */
export default function LanguageButton() {
  const u = useUi();
  const [open, setOpen] = useState(false);
  const current = LANGUAGES.find((l) => l.code === u.lang) ?? LANGUAGES.find((l) => l.code === "en");
  const list = [...LANGUAGES.filter((l) => l.code === "en"), ...LANGUAGES.filter((l) => l.code !== "en")];

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button className="hd-btn hd-lang" onClick={() => setOpen(true)} aria-label={`${u("ui.language")}: ${current.name}`}>
        <GlobeIcon size={26} />
        <span lang={current.code}>{current.native}</span>
      </button>
      {open && (
        <div className="lang-backdrop" onClick={() => setOpen(false)}>
          <div className="lang-sheet" role="dialog" aria-modal="true" aria-label={u("ui.chooseLanguage")} onClick={(e) => e.stopPropagation()}>
            <div className="lang-head">
              <div>
                <h2>{u("ui.chooseLanguage")}</h2>
                <p className="muted">{u("ui.chooseLanguageSub")}</p>
              </div>
              <button className="btn btn-outline" onClick={() => setOpen(false)}><CloseIcon /> {u("ui.close")}</button>
            </div>
            <LanguageGrid list={list} value={u.lang} onPick={(code) => { setAppLang(code); setOpen(false); }} />
          </div>
        </div>
      )}
    </>
  );
}
