import { useVaani } from "../../vaani/index.js";
import { tr } from "../../vaani/i18n.js";
import { SAMPLES, sampleText } from "../../vaani/constants/samples.js";
import { useHomeText } from "../homeTexts.js";

/**
 * Demo-proofing: try the flow without a microphone. Sent as text.
 * She can read only her own language: every card is in the app's language, and a sample that is not
 * translated yet is left out (the whole section too, if none is ready).
 */
export default function SampleRequests() {
  const { open } = useVaani();
  const h = useHomeText();
  const cards = SAMPLES
    .map((s) => ({ id: s.id, text: sampleText(s, h.lang, tr), label: tr(`smp.${s.id}.label`, h.lang) }))
    .filter((c) => c.text);
  if (!cards.length) return null;
  return (
    <section className="sec" lang={h.lang}>
      <h2>{h("samplesTitle")}</h2>
      <p className="muted sec-sub">{h("samplesSub")}</p>
      <div className="samples">
        {cards.map((c) => (
          <button key={c.id} className="sample card" onClick={() => open({ sample: { id: c.id, text: c.text, lang: h.lang } })}>
            {c.label && <span className="sample-tag">{c.label}</span>}
            <span className="sample-text">{c.text}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
