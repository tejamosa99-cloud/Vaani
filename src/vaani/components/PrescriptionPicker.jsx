import { createContext, useContext, useRef } from "react";
import { CameraIcon, PrescriptionIcon } from "../../ui/icons.jsx";
import { ACCEPTED_DOCUMENTS } from "../constants/uploads.js";
import { liveCameraSupported } from "../scan/resizeImage.js";
import { getAppLang, t } from "../i18n.js";

/** Opens the in-app live camera (set by the ordering sheet). Camera buttons use it when the browser allows. */
export const LiveCameraContext = createContext(null);

/**
 * Button that opens the phone's "take photo / choose file" picker.
 * variant: "hero" (big circle), "tile" (inside the sheet), "pill" (bottom bar), "wide" (full-width button),
 *          "link" (small text link).
 * camera: "Show the strip" mode.
 *   - Where the browser allows a camera (https or localhost): the live camera inside the app (`onLive`, or
 *     the sheet's LiveCameraContext). `live={false}` turns this off (e.g. "Choose a photo instead").
 *   - Otherwise a photo input: phones open the BACK camera directly (capture="environment"), laptops a file picker.
 * Without `camera`: photo or PDF of a prescription.
 */
export default function PrescriptionPicker({ variant = "tile", onPick, label, sub, camera = false, primary = false, live = true, onLive }) {
  const inputRef = useRef(null);
  const fromSheet = useContext(LiveCameraContext);
  const openLive = camera && live ? onLive ?? fromSheet : null;
  const choose = () => (openLive && liveCameraSupported() ? openLive() : inputRef.current?.click());
  const picked = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow picking the same file again
    if (file) onPick(file);
  };
  const input = camera
    ? <input ref={inputRef} type="file" accept="image/*" capture="environment" hidden onChange={picked} />
    : <input ref={inputRef} type="file" accept={ACCEPTED_DOCUMENTS} hidden onChange={picked} />;
  const Icon = camera ? CameraIcon : PrescriptionIcon;
  const u = (k) => t(k, getAppLang()); // default labels in the app language

  if (variant === "hero") {
    return (
      <div className="vaani-hero-action">
        {input}
        <button className={`vaani-bigbtn vaani-bigbtn-doc ${camera ? "vaani-bigbtn-cam" : ""}`} onClick={choose}
          aria-label={label ?? u(camera ? "home.showStrip" : "ui.uploadRx")}>
          <Icon size={88} />
        </button>
        <div className="vaani-hero-label">{label ?? u(camera ? "home.showStrip" : "ui.uploadRx")}</div>
        <div className="vaani-hero-sub">{sub ?? u(camera ? "home.showStripSub" : "ui.uploadRxSub")}</div>
      </div>
    );
  }

  if (variant === "pill") {
    return (
      <>
        {input}
        <button className="vaani-pill vaani-pill-doc" onClick={choose}>
          <Icon size={30} /> {label ?? u(camera ? "home.showStripShort" : "ui.uploadRx")}
        </button>
      </>
    );
  }

  if (variant === "wide") {
    return (
      <>
        {input}
        <button className={`btn ${primary ? "btn-primary" : "btn-outline"} btn-lg btn-block`} onClick={choose}>
          <Icon size={28} /> {label ?? u(camera ? "ui.showStripInstead" : "ui.uploadRx")}
        </button>
      </>
    );
  }

  if (variant === "link") {
    return (
      <>
        {input}
        <button className="btn btn-link" onClick={choose}><Icon size={22} /> {label ?? u("ui.uploadRxLink")}</button>
      </>
    );
  }

  return (
    <>
      {input}
      <button className="vaani-choice" onClick={choose}>
        <span className="vaani-choice-icon vaani-choice-icon-doc"><Icon size={70} /></span>
        <b>{label ?? u(camera ? "home.showStrip" : "ui.uploadRx")}</b>
        <span className="muted">{sub ?? u(camera ? "ui.showStripSub" : "ui.uploadRxSub")}</span>
      </button>
    </>
  );
}
