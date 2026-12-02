import { useEffect, useState } from "react";
import { GlobeIcon, CloseIcon, CheckIcon } from "../../ui/icons.jsx";
import { LANGUAGES } from "../../../shared/languages.js";
import { setAppLang, useUi } from "../../vaani/i18n.js";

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
            <div className="lang-grid" role="radiogroup">
              {list.map((l) => (
                <button key={l.code} role="radio" aria-checked={l.code === u.lang} className={`lang-opt ${l.code === u.lang ? "on" : ""}`}
                  onClick={() => { setAppLang(l.code); setOpen(false); }}>
                  <b lang={l.code}>{l.native}</b>
                  <small>{l.name}</small>
                  {l.code === u.lang && <span className="lang-tick"><CheckIcon size={18} /></span>}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
