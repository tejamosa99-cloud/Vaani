import { useVaani } from "../../vaani/index.js";
import { SAMPLE_PHOTOS } from "../../vaani/constants/samplePhotos.js";
import { useHomeText } from "../homeTexts.js";

/** Demo-proofing for a laptop without a camera: 4 drawings sent through the same /api/scan route. */
export default function SamplePhotos() {
  const { open } = useVaani();
  const h = useHomeText();
  return (
    <div className="sample-photos">
      <div className="sample-photos-label" lang={h.lang}>{h("samplePhotos")}</div>
      <div className="sample-photos-row">
        {SAMPLE_PHOTOS.map((s) => (
          <button key={s.id} className="sample-photo" onClick={() => open({ scanSample: s })} title={`${s.label} → ${s.expect}`}>
            <img src={s.src} alt="" loading="lazy" />
            <span lang={h.lang}>{h(`sp.${s.id}`)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
