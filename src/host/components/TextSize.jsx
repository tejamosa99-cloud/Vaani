import { useEffect, useState } from "react";
import { storage } from "../../services/storage.js";

/** "A– / A+": scales the whole page in 3 steps. Saved on this device. */
const STEPS = [1, 1.15, 1.3];
const KEY = "aarogya.textSize";

const saved = () => {
  const n = Number(storage.get(KEY));
  return STEPS.includes(n) ? STEPS.indexOf(n) : 0;
};

export default function TextSize({ smallerLabel, biggerLabel }) {
  const [step, setStep] = useState(saved);
  useEffect(() => {
    document.body.style.zoom = String(STEPS[step]);
    storage.set(KEY, String(STEPS[step]));
  }, [step]);
  return (
    <div className="hd-textsize" role="group" aria-label="Text size">
      <button className="hd-btn hd-btn-sm" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} aria-label={smallerLabel} title={smallerLabel}>A–</button>
      <button className="hd-btn hd-btn-sm" onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))} disabled={step === STEPS.length - 1} aria-label={biggerLabel} title={biggerLabel}>A+</button>
    </div>
  );
}
