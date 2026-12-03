import { fmtDate } from "./logic.js";

/**
 * The prescription "photo": a demo slip drawn in HTML, from the order's data. Fictional clinics and doctors,
 * DEMO- registration numbers and a SAMPLE watermark, so it can never pass as a real prescription.
 * Live orders from the customer app show the uploaded photo instead.
 */
export default function RxSlip({ rx }) {
  if (rx.image) return <figure className="slip-photo"><img src={rx.image} alt="Prescription photo sent by the customer" /></figure>;
  if (rx.style === "photo") return <div className="slip-none">The customer sent a PDF or a photo that is not kept in this demo.</div>;
  return rx.style === "handwritten" ? <Handwritten rx={rx} /> : <Printed rx={rx} />;
}

// "Tab. Telma 40 — 1 tablet, once a day, morning — 90 days" (the strength is not repeated when the name has it)
const line = (m) => {
  const n = m.strength.value.match(/\d+(\.\d+)?/)?.[0];
  const name = n && m.name.value.includes(n) ? m.name.value : `${m.name.value} ${m.strength.value}`;
  return `Tab. ${name} — ${m.dose.value}, ${m.frequency.value.toLowerCase()} — ${m.duration.value}`;
};

function Printed({ rx }) {
  const f = rx.fields;
  const lines = rx.slip?.lines ?? rx.medicines.map(line);
  return (
    <div className={`slip slip-printed ${rx.blur ? "slip-blurry" : ""}`} aria-label="Demo prescription">
      <header className="slip-head">
        <div>
          <div className="slip-clinic">{rx.clinic.name}</div>
          <div className="slip-tag">{rx.clinic.tagline}</div>
        </div>
        <div className="slip-doc">
          <b>{f.doctorName.value}</b>
          <span>{f.qualification.value}</span>
          {!rx.noRegNo && <span>Reg. No. {f.regNo.value}</span>}
        </div>
      </header>
      <div className="slip-addr">{f.clinicAddress.value} · Ph. 00000 00000 (demo)</div>
      <div className="slip-row">
        <span>Patient: <b>{f.patientName.value}</b> &nbsp; Age: <b>{rx.slip?.age ?? f.patientAge.value}</b></span>
        <span>Date: <b>{fmtDate(f.rxDate.value)}</b></span>
      </div>
      <div className="slip-rx">
        <span className="slip-symbol">℞</span>
        <ol className={rx.blur ? "slip-blur-zone" : ""}>{lines.map((l) => <li key={l}>{l}</li>)}</ol>
      </div>
      <footer className="slip-foot">
        <span className="slip-sign">{f.doctorName.value}</span>
        <span>Signature</span>
      </footer>
      <div className="slip-mark" aria-hidden="true">SAMPLE – NOT A REAL PRESCRIPTION</div>
    </div>
  );
}

function Handwritten({ rx }) {
  const n = rx.native;
  const [y, m, d] = rx.fields.rxDate.value.split("-");
  return (
    <div className="slip slip-hand" lang="te" aria-label="Demo handwritten prescription in Telugu">
      <div className="slip-hand-clinic">{rx.clinic.name}</div>
      <div className="slip-hand-sub">{n.doctor} · రిజి. నం. {rx.fields.regNo.value}</div>
      <div className="slip-hand-sub">{n.address}</div>
      <div className="slip-hand-row"><span>{n.patient}</span><span className="slip-hand-date">{d}/{m}/{y?.slice(2)}</span></div>
      <div className="slip-hand-rx">℞</div>
      <ol className="slip-hand-lines">{n.lines.map((l) => <li key={l.native}>{l.native}</li>)}</ol>
      <div className="slip-hand-sign">K. Srinivas</div>
      <div className="slip-mark" aria-hidden="true">SAMPLE – NOT A REAL PRESCRIPTION</div>
    </div>
  );
}
