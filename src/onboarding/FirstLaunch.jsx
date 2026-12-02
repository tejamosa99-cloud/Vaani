import { useState } from "react";
import { HOST_BRAND } from "../host/config.js";
import { CheckIcon, LogoMark } from "../ui/icons.jsx";
import { langNative, t, chooseFirstLanguage, deviceLang, FIRST_LAUNCH_LANGS } from "../vaani/i18n.js";
import "./onboarding.css";

/**
 * The very first screen, before login, when no language is saved yet.
 * The title is shown in all three languages; each button is written in its own script.
 * The phone's language is pre-selected; she can change it, then tap Continue.
 */
export default function FirstLaunch() {
  const [picked, setPicked] = useState(deviceLang);

  return (
    <main className="ob">
      <div className="ob-card">
        <div className="ob-brand"><LogoMark /> <span>{HOST_BRAND.name}</span></div>

        <h1 className="ob-title" id="ob-title">
          {["en", "te", "hi"].map((l) => <span key={l} lang={l}>{t("first.title", l)}</span>)}
        </h1>

        <div className="ob-langs" role="radiogroup" aria-labelledby="ob-title">
          {FIRST_LAUNCH_LANGS.map((l) => (
            <button key={l} type="button" role="radio" aria-checked={picked === l} lang={l}
              className={`ob-lang ${picked === l ? "on" : ""}`} onClick={() => setPicked(l)}>
              <span>{langNative(l)}</span>
              {picked === l && <span className="ob-tick" aria-hidden><CheckIcon size={26} /></span>}
            </button>
          ))}
        </div>

        <button type="button" className="btn btn-primary btn-lg btn-block ob-continue" lang={picked}
          onClick={() => chooseFirstLanguage(picked)}>
          {t("first.continue", picked)}
        </button>
      </div>
    </main>
  );
}
