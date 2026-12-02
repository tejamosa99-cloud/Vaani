import { useEffect, useMemo, useState } from "react";
import { HOST_BRAND } from "../host/config.js";
import { LogoMark } from "../ui/icons.jsx";
import { LanguageGrid } from "../host/components/LanguageButton.jsx";
import { t, tr, loadTexts, useTexts, chooseFirstLanguage, deviceLang, firstLaunchOrder } from "../vaani/i18n.js";
import "../host/components/host.css";
import "./onboarding.css";

/**
 * The very first screen, before login, when no language is saved yet. Every language the app speaks
 * (22 scheduled Indian languages + English), each in its own script. The phone's language comes first
 * and is pre-selected; she can change it, then tap Continue (always visible at the bottom).
 */
export default function FirstLaunch() {
  useTexts(); // re-render when a language's texts arrive
  const phone = useMemo(deviceLang, []);
  const list = useMemo(firstLaunchOrder, []);
  const [picked, setPicked] = useState(phone);

  // Telugu/Hindi texts are built in; other languages' texts come from the server (saved translations).
  useEffect(() => { loadTexts(phone); }, [phone]);
  useEffect(() => { loadTexts(picked); }, [picked]);

  // The title in English, Telugu and Hindi, plus the phone's language when it is another one.
  const titles = [...new Set(["en", "te", "hi", phone])]
    .map((l) => ({ l, text: tr("first.title", l) }))
    .filter((x) => x.text);

  return (
    <main className="ob">
      <div className="ob-page">
        <div className="ob-brand"><LogoMark /> <span>{HOST_BRAND.name}</span></div>
        <h1 className="ob-title" id="ob-title">
          {titles.map(({ l, text }) => <span key={l} lang={l}>{text}</span>)}
        </h1>
        <LanguageGrid list={list} value={picked} onPick={setPicked} labelledBy="ob-title" />
      </div>

      <div className="ob-bar">
        <button type="button" className="btn btn-primary btn-lg btn-block ob-continue" lang={picked}
          onClick={() => chooseFirstLanguage(picked)}>
          {t("first.continue", picked)}
        </button>
      </div>
    </main>
  );
}
