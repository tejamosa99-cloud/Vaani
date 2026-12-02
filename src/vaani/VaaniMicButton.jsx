import { useVaani } from "./VaaniProvider.jsx";
import { MicIcon } from "../ui/icons.jsx";
import { SPEAK_WORDS } from "./constants/languages.js";
import { useUi } from "./i18n.js";

/** One tap opens Vaani and starts listening straight away: no menus first. */
export default function VaaniMicButton({ variant = "hero", label, sub, children }) {
  const { open } = useVaani();
  const u = useUi();
  const start = () => open({ autoStart: true });

  if (variant === "hero") {
    return (
      <div className="vaani-hero-action">
        <button className="vaani-bigbtn vaani-bigbtn-mic" onClick={start} aria-label={label ?? u("home.tapToSpeak")}>
          <MicIcon size={72} />
        </button>
        <div className="vaani-hero-label">{label ?? u("home.tapToSpeak")}</div>
        <div className="vaani-hero-sub">{sub ?? SPEAK_WORDS.slice(0, 3).join(" · ")}</div>
        {children}
      </div>
    );
  }

  return (
    <button className="vaani-pill" onClick={start}>
      <MicIcon size={28} /> {label ?? u("home.speak")}
    </button>
  );
}
