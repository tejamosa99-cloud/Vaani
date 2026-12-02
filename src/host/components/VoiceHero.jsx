import { VaaniMicButton, VaaniUploadButton, useVaani } from "../../vaani/index.js";
import { useAuth, firstName } from "../../auth/AuthContext.jsx";
import { useHomeText } from "../homeTexts.js";
import SamplePhotos from "./SamplePhotos.jsx";

export default function VoiceHero() {
  const { user } = useAuth();
  const { profile } = useVaani();
  const h = useHomeText();
  const customer = profile?.customer;
  // Her name in her own script when the app is in her language.
  const name = user?.name ? firstName(user) : h.lang === customer?.preferredLanguage ? customer?.nameNative ?? customer?.name : customer?.name;
  return (
    <section className="hero">
      <div className="container hero-inner">
        <div className="hero-text">
          <p className="hero-hello" lang={h.lang}>{h("hello")}{name ? `, ${name}` : ""}</p>
          <h1 lang={h.lang}>{h("h1")}</h1>
          <p className="hero-sub" lang={h.lang}>{h("sub")}</p>
          <ol className="hero-steps" aria-label="How it works" lang={h.lang}>
            <li><span>1</span>{h("step1")}</li>
            <li><span>2</span>{h("step2")}</li>
            <li><span>3</span>{h("step3")}</li>
          </ol>
        </div>
        <div className="hero-right">
          <div className="hero-actions">
            <VaaniMicButton variant="hero" label={h("tapToSpeak")} sub={h("speakSub")} />
            {/* The prescription upload button, extended: strip, box, bottle or prescription, straight from the camera. */}
            <VaaniUploadButton variant="hero" scan label={h("showStrip")} sub={h("showStripSub")} />
          </div>
          <p className="hero-privacy" lang={h.lang}>{h("photoPrivacy")}</p>
          <SamplePhotos />
        </div>
      </div>
    </section>
  );
}
