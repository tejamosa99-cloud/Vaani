import { MicIcon } from "../../ui/icons.jsx";
import { t } from "../i18n.js";
import PrescriptionPicker from "./PrescriptionPicker.jsx";

/** Unclear request: ONE question, at most two big answer buttons. */
export default function ClarifyScreen({ result, lang, onChoose, onStartOver, onScan }) {
  // The AI asks in the language she spoke; if that is not the app's language, ask our own (translated) question.
  const own = result.language === lang ? result.order?.clarification_question : null;
  const question = own || t("whichMedicine", lang);
  const options = (result.order?.clarification_options ?? []).slice(0, 2);
  return (
    <div className="vaani-special">
      <h3 className="vaani-special-title" lang={lang}>{question}</h3>
      <div className="vaani-options">
        {options.map((o) => <button key={o} className="btn btn-primary btn-lg btn-block" onClick={() => onChoose(o)}>{o}</button>)}
      </div>
      <button className="btn btn-outline btn-lg btn-block" onClick={onStartOver}><MicIcon /> {t("ui.sayAgain", lang)}</button>
      {/* Not sure what she means: she can show the strip instead of saying the name again. */}
      {onScan && <PrescriptionPicker variant="wide" camera label={t("ui.showStripInstead", lang)} onPick={onScan} />}
    </div>
  );
}
