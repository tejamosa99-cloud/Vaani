import { isRtl, langName, langNative, t } from "../i18n.js";
import { PrescriptionIcon } from "../../ui/icons.jsx";

/** "What we understood": the customer's own words (or the prescription text) and the English meaning. */
export default function TranscriptCard({ result, upload, lang = "en" }) {
  if (!result?.transcriptNative) return null;
  const fromPrescription = Boolean(result.fromPrescription || result.fromScan); // a photo: show it next to the words
  const kind = result.scan?.kind;
  const what = result.fromScan && kind && kind !== "prescription" ? t(`ui.kind.${kind}`, lang) : t("ui.writtenOnRx", lang);
  const name = langName(result.language);
  const native = langNative(result.language);
  const langLabel = lang === "en" ? name ?? "" : native || name || ""; // one language on screen
  // One language on screen: the English meaning only when the app itself is in English.
  const showEnglish = lang === "en" && result.translationEnglish && result.translationEnglish !== result.transcriptNative;

  return (
    <div className={`vaani-transcript ${fromPrescription ? "with-doc" : ""}`}>
      {fromPrescription && (
        <div className="vaani-doc-thumb">
          {upload?.previewUrl ? <img src={upload.previewUrl} alt={t("ui.yourPhoto", lang)} /> : <PrescriptionIcon size={56} />}
        </div>
      )}
      <div className="vaani-transcript-text">
        <span className="vaani-transcript-label">{t("ui.whatWeUnderstood", lang)}</span>
        <div className="vaani-transcript-row">
          <span className="vaani-transcript-label">{fromPrescription ? what : t("ui.youSaid", lang)}{langLabel && !result.fromScan ? ` (${langLabel})` : ""}</span>
          <p className="vaani-transcript-original" lang={result.language} dir={isRtl(result.language) ? "rtl" : undefined}>“{result.transcriptNative}”</p>
        </div>
        {showEnglish && (
          <div className="vaani-transcript-row">
            <span className="vaani-transcript-label">{t("ui.inEnglish", lang)}</span>
            <p>{result.translationEnglish}</p>
          </div>
        )}
      </div>
    </div>
  );
}
