import { useEffect, useRef, useState } from "react";
import { CameraIcon } from "../../ui/icons.jsx";
import { frameToJpeg } from "../scan/resizeImage.js";
import PrescriptionPicker from "./PrescriptionPicker.jsx";
import { t } from "../i18n.js";

/**
 * "Show the strip" with the camera inside the app: a live view (back camera on phones, webcam on laptops),
 * a box to put the name in, and one big "Take photo" button. The frame goes through the same steps as a photo
 * (preview, then /api/scan). Nothing is recorded: the camera stops as soon as the photo is taken.
 */
export default function LiveCamera({ lang = "en", onCapture, onFile, onCancel }) {
  const u = (k) => t(k, lang);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [state, setState] = useState("starting"); // starting | live | denied | error
  const stop = () => streamRef.current?.getTracks().forEach((t) => t.stop());

  useEffect(() => {
    let off = false;
    navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false,
    }).then((stream) => {
      if (off) { stream.getTracks().forEach((t) => t.stop()); return; }
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(() => {});
      setState("live");
    }).catch((e) => !off && setState(e?.name === "NotAllowedError" ? "denied" : "error"));
    return () => { off = true; stop(); };
  }, []);

  const capture = async () => {
    try {
      const blob = await frameToJpeg(videoRef.current);
      stop();
      onCapture(blob);
    } catch { /* no frame yet: the button just does nothing this time */ }
  };

  if (state === "denied" || state === "error") {
    return (
      <div className="vaani-special">
        <div className="vaani-special-icon warn"><CameraIcon size={52} /></div>
        <h3 className="vaani-special-title">{u(state === "denied" ? "ui.cameraDenied" : "ui.cameraError")}</h3>
        <p className="muted">{u(state === "denied" ? "ui.cameraDeniedSub" : "ui.cameraErrorSub")}</p>
        <div className="vaani-actions">
          <PrescriptionPicker variant="wide" camera live={false} primary label={u("ui.choosePhoto")} onPick={onFile} />
          <button className="btn btn-outline btn-lg btn-block" onClick={onCancel}>{u("ui.back")}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="vaani-live">
      <p className="vaani-say">{u("ui.showName")}</p>
      <div className="vaani-live-view">
        <video ref={videoRef} playsInline muted autoPlay aria-label={u("ui.showName")} />
        <div className="vaani-live-box" aria-hidden><span>{u("ui.keepInBox")}</span></div>
        {state === "starting" && <div className="vaani-live-wait">{u("ui.openingCamera")}</div>}
      </div>
      <button className="btn btn-primary btn-lg btn-block vaani-live-shoot" onClick={capture} disabled={state !== "live"}>
        <CameraIcon size={30} /> {u("ui.takePhoto")}
      </button>
      <p className="muted vaani-live-tip">{u("ui.cameraTip")}</p>
      <div className="vaani-live-more">
        <PrescriptionPicker variant="link" camera live={false} label={u("ui.choosePhotoInstead")} onPick={(f) => { stop(); onFile(f); }} />
        <button className="btn btn-link" onClick={() => { stop(); onCancel(); }}>{u("ui.cancel")}</button>
      </div>
    </div>
  );
}
