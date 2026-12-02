import { useVaani } from "../../vaani/index.js";
import { SAMPLES } from "../../vaani/constants/samples.js";
import { useHomeText } from "../homeTexts.js";

/** Demo-proofing: try the flow without a microphone or knowing Telugu. Sent as text. */
export default function SampleRequests() {
  const { open } = useVaani();
  const h = useHomeText();
  return (
    <section className="sec">
      <h2 lang={h.lang}>{h("samplesTitle")}</h2>
      <p className="muted sec-sub" lang={h.lang}>{h("samplesSub")}</p>
      <div className="samples">
        {SAMPLES.map((s) => (
          <button key={s.text} className="sample card" onClick={() => open({ sample: s })}>
            <span className="sample-tag" lang={h.lang}>{h.u(`smp.${s.id}.tag`)}</span>
            {/* The sample itself stays in its own language: that is what is sent to the AI. */}
            <span className="sample-text" lang={s.lang}>{s.text}</span>
            {s.lang !== h.lang && <span className="muted sample-en" lang={h.lang}>“{h.u(`smp.${s.id}.mean`)}”</span>}
          </button>
        ))}
      </div>
    </section>
  );
}
