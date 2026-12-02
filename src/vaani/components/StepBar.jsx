import { CheckIcon } from "../../ui/icons.jsx";
import { t, useTexts } from "../i18n.js";

const STEPS = ["home.step1", "home.step2", "home.step3"];

export default function StepBar({ step, lang = "en" }) {
  useTexts();
  return (
    <ol className="vaani-steps" aria-label={t(STEPS[Math.min(step, 3) - 1], lang)}>
      {STEPS.map((label, i) => {
        const n = i + 1;
        const state = n < step ? "done" : n === step ? "current" : "";
        return (
          <li key={label} className={state} aria-current={n === step ? "step" : undefined}>
            <span>{n < step ? <CheckIcon size={20} /> : n}</span>
            {t(label, lang)}
          </li>
        );
      })}
    </ol>
  );
}
