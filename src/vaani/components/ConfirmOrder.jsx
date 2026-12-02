import { useEffect, useMemo, useState } from "react";
import { CheckIcon } from "../../ui/icons.jsx";
import { MedicinePack, PillCount } from "../../ui/PillArt.jsx";
import { tts } from "../tts/index.js";
import { t, useTexts, hasLanguage, deliveryDate, formatDay, packLabel, productName, rupees, spokenSummary, unitWord, usedFor } from "../i18n.js";

const SpeakerIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
  </svg>
);

/** "See it and hear it before you order." Everything shown and spoken comes from the catalog, not the AI. */
export default function ConfirmOrder({ lines, lang, onConfirm, onBack }) {
  useTexts();
  const total = lines.reduce((s, l) => s + l.product.price * l.qtyStrips, 0);
  const date = useMemo(() => deliveryDate(), []);
  const [voiceLang, setVoiceLang] = useState(lang);
  const [speaking, setSpeaking] = useState(false);
  const [voiceNote, setVoiceNote] = useState("");

  const shown = spokenSummary(lines, { lang, total, date });

  const play = async (rate = 1) => {
    setSpeaking(true);
    try {
      await tts.speak(spokenSummary(lines, { lang: voiceLang, total, date }), { lang: voiceLang, rate });
    } catch (e) {
      setVoiceNote(t("ui.cannotRead", lang));
    } finally {
      setSpeaking(false);
    }
  };

  // Pick a voice for the customer's language; if the device has none, read the English version.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const ok = hasLanguage(lang) && await tts.canSpeak(lang);
      if (cancelled) return;
      if (!ok && lang !== "en") {
        setVoiceLang("en");
        setVoiceNote(t("ui.noVoice", lang));
      }
    })();
    return () => { cancelled = true; tts.stop(); };
  }, [lang]);

  // Read aloud once when the screen opens (the customer just tapped "Continue").
  useEffect(() => {
    const id = setTimeout(() => play(1), 400);
    return () => clearTimeout(id);
  }, [voiceLang]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="vaani-confirm">
      <h3 className="vaani-q">{t("ui.seeAndHear", lang)}</h3>

      {lines.map(({ product, qtyStrips }) => (
        <section key={product.id} className="vaani-confirm-item">
          <MedicinePack product={product} width={260} />
          <div className="vaani-confirm-names">
            <div className="vaani-item-name" lang={lang}>{productName(product, lang)}</div>
          </div>
          {product.usedFor && (
            <p className="vaani-confirm-used" lang={lang}>{usedFor(product, lang)}</p>
          )}
          <div className="vaani-confirm-pack">
            <b lang={lang}>{packLabel(product, lang)}</b>
            {product.pill && <PillCount product={product} />}
          </div>
          <div className="vaani-confirm-line">
            <span>{qtyStrips} {unitWord(product.packType, qtyStrips, lang)} × {rupees(product.price)}</span>
            <b>{rupees(product.price * qtyStrips)}</b>
          </div>
        </section>
      ))}

      <div className="vaani-summary">
        <div className="vaani-summary-row"><span>{t("ui.total", lang)}</span><b className="vaani-total">{rupees(total)}</b></div>
        <div className="vaani-summary-row"><span>{t("ui.arrives", lang)}</span><b>{formatDay(date, lang)}</b></div>
        <fieldset className="vaani-pay">
          <legend>{t("ui.payment", lang)}</legend>
          <label className="vaani-pay-option on"><input type="radio" name="pay" defaultChecked /> {t("ui.payOnDelivery", lang)}</label>
          <label className="vaani-pay-option off"><input type="radio" name="pay" disabled /> {t("ui.payOnlineSoon", lang)}</label>
        </fieldset>
      </div>

      <div className="vaani-listen">
        <div className="vaani-listen-head"><SpeakerIcon /> <b>{t("ui.youWillHear", lang)}</b></div>
        {/* On screen always in the app's language; if the phone has no voice for it, it is READ in English (noted below). */}
        <p lang={lang}>{shown}</p>
        {voiceNote && <p className="muted vaani-listen-note">{voiceNote}</p>}
        <div className="vaani-listen-buttons">
          <button className="btn btn-outline" onClick={() => play(1)} disabled={speaking}>{speaking ? t("ui.reading", lang) : t("ui.replay", lang)}</button>
          <button className="btn btn-outline" onClick={() => play(0.7)} disabled={speaking}>{t("ui.slow", lang)}</button>
        </div>
      </div>

      <div className="vaani-footer">
        <button className="btn btn-primary btn-lg btn-block" onClick={() => { tts.stop(); onConfirm(); }}>
          <CheckIcon /> {t("ui.confirmOrder", lang, { total: rupees(total) })}
        </button>
        <button className="btn btn-outline btn-lg btn-block" onClick={() => { tts.stop(); onBack(); }}>{t("ui.changeSomething", lang)}</button>
      </div>
    </div>
  );
}
