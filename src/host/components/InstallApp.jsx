import { useEffect, useState } from "react";
import { storage } from "../../services/storage.js";
import { LogoMark } from "../../ui/icons.jsx";
import { useHomeText } from "../homeTexts.js";

const KEY = "aarogya.installHidden";
const installed = () => window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);

/**
 * "Put Aarogya on your home screen": one big button on Android/Chrome (the browser's own install prompt),
 * a short how-to on iPhone (Safari has no prompt). Hidden once installed, or after "Not now".
 */
export default function InstallApp() {
  const h = useHomeText();
  const [prompt, setPrompt] = useState(null);
  const [hidden, setHidden] = useState(() => installed() || storage.get(KEY) === "yes");

  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); setPrompt(e); };
    const onInstalled = () => setHidden(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  if (hidden || (!prompt && !isIos())) return null;
  const later = () => { storage.set(KEY, "yes"); setHidden(true); };
  const install = async () => {
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    setPrompt(null);
    if (outcome === "accepted") setHidden(true);
  };

  return (
    <section className="install card" lang={h.lang}>
      <LogoMark size={56} />
      <div className="install-text">
        <b>{h("installTitle")}</b>
        <span className="muted">{prompt ? h("installSub") : h("installIos")}</span>
      </div>
      <div className="install-actions">
        {prompt && <button className="btn btn-primary btn-lg" onClick={install}>{h("installBtn")}</button>}
        <button className="btn btn-outline" onClick={later}>{h("notNow")}</button>
      </div>
    </section>
  );
}
