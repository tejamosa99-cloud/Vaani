import { useState } from "react";
import RxSlip from "./RxSlip.jsx";
import {
  FIELD_LABELS, FIRST_REASONS, HOLD_REASONS, MED_LABELS, LANG_NAMES,
  addDays, durationDays, fmtDate, suggestFirstReason, todayIso,
} from "./logic.js";
import { approveFirst, hold } from "./actions.js";

const REQUIRED = ["doctorName", "regNo", "rxDate", "patientName"];
const norm = (s) => String(s ?? "").toLowerCase().replace(/\s+/g, " ").trim();
const clone = (x) => JSON.parse(JSON.stringify(x));

/**
 * Full check of a first order: the prescription on the left, what the AI read on the right (editable, with
 * its confidence), the customer's order against the prescription, then Approve or Put on hold.
 */
export default function FullCheck({ order }) {
  const decided = order.status !== "pending";
  const original = order.rx;
  const [fields, setFields] = useState(() => clone(order.checked?.fields ?? original.fields));
  const [medicines, setMedicines] = useState(() => clone(order.checked?.medicines ?? original.medicines));
  const [ticked, setTicked] = useState(() => new Set());
  const [validEdited, setValidEdited] = useState(null);
  const [holding, setHolding] = useState(false);
  const [reason, setReason] = useState(null);

  // Low confidence is what the AI said about the ORIGINAL reading; ticking or editing marks it checked.
  const lowKeys = [
    ...Object.entries(original.fields).filter(([, f]) => f.conf === "low").map(([k]) => `f:${k}`),
    ...original.medicines.flatMap((m, i) => Object.entries(m).filter(([, f]) => f.conf === "low").map(([k]) => `m:${i}:${k}`)),
  ];
  const unchecked = lowKeys.filter((k) => !ticked.has(k));
  const tick = (key, on = true) => setTicked((t) => { const n = new Set(t); if (on) n.add(key); else n.delete(key); return n; });
  const setField = (k, value) => { setFields((f) => ({ ...f, [k]: { ...f[k], value } })); tick(`f:${k}`); };
  const setMed = (i, k, value) => { setMedicines((ms) => ms.map((m, j) => (j === i ? { ...m, [k]: { ...m[k], value } } : m))); tick(`m:${i}:${k}`); };

  const onRx = new Set(medicines.map((m) => norm(m.name.value)));
  const notOnRx = order.order.filter((item) => !onRx.has(norm(item.name)));
  const longest = Math.max(0, ...medicines.map((m) => durationDays(m.duration.value) ?? 0)) || 30;
  const validUntil = order.validUntil ?? validEdited ?? addDays(fields.rxDate.value || todayIso(), longest);
  const expired = validUntil < todayIso();

  const blockers = [
    ...REQUIRED.filter((k) => !fields[k].value.trim()).map((k) => `${FIELD_LABELS[k]} is missing`),
    ...medicines.flatMap((m, i) => Object.entries(m).filter(([, f]) => !String(f.value).trim()).map(([k]) => `Medicine ${i + 1}: ${MED_LABELS[k].toLowerCase()} is missing`)),
    ...(unchecked.length ? [`${unchecked.length} low-confidence field${unchecked.length > 1 ? "s are" : " is"} not checked yet (tick or correct each one)`] : []),
    ...notOnRx.map((i) => `${i.name} was ordered but is not on the prescription`),
    ...(expired ? ["The prescription has run out (valid-until date is in the past)"] : []),
  ];
  const suggested = suggestFirstReason({ fields, medicines, notOnRx, expired });
  const chosen = reason ?? suggested;
  const holdVars = chosen === "notOnRx" ? { name: notOnRx.map((i) => i.name).join(", ") || order.order[0]?.name }
    : chosen === "expired" ? { name: medicines[0]?.name.value } : {};

  const translation = original.native?.lines ?? (original.translation ? [original.translation] : null);
  const lowCount = lowKeys.length;

  return (
    <div className="fc">
      <div className="fc-cols">
        <div className="fc-left">
          <h2 className="pv-h2">Prescription</h2>
          <RxSlip rx={original} />
          {translation && (
            <div className="pv-panel fc-translation">
              <h3 className="pv-h3">AI translation – {LANG_NAMES[original.lang] ?? original.lang} to English</h3>
              <table className="pv-table">
                <thead><tr><th>Original</th><th>English (AI)</th></tr></thead>
                <tbody>{translation.map((l) => <tr key={l.native}><td lang={original.lang}>{l.native}</td><td>{l.english}</td></tr>)}</tbody>
              </table>
              <p className="pv-muted pv-small">Check the translation against the original before you approve.</p>
            </div>
          )}
        </div>

        <div className="fc-right">
          <section className="pv-panel">
            <div className="fc-ai-head">
              <h2 className="pv-h2">What the AI read</h2>
              {lowCount > 0 && decided
                ? <span className="pv-chip moved">The AI was unsure of {lowCount} field{lowCount > 1 ? "s" : ""}</span>
                : lowCount > 0
                ? <span className="pv-chip hold">{unchecked.length} of {lowCount} low-confidence field{lowCount > 1 ? "s" : ""} to check first</span>
                : <span className="pv-chip ready">All fields read with high confidence</span>}
            </div>
            <table className="pv-table fc-fields">
              <tbody>
                {Object.keys(FIELD_LABELS).map((k) => (
                  <FieldRow key={k} label={FIELD_LABELS[k]} field={fields[k]} low={original.fields[k].conf === "low"} checked={ticked.has(`f:${k}`)}
                    type={k === "rxDate" ? "date" : "text"} disabled={decided} onChange={(v) => setField(k, v)} onTick={(on) => tick(`f:${k}`, on)} />
                ))}
              </tbody>
            </table>
            {medicines.map((m, i) => (
              <div key={i} className="fc-med">
                <h3 className="pv-h3">Medicine {i + 1}</h3>
                <table className="pv-table fc-fields">
                  <tbody>
                    {Object.keys(MED_LABELS).map((k) => {
                      const key = `m:${i}:${k}`;
                      return (
                        <FieldRow key={k} label={MED_LABELS[k]} field={m[k]} low={original.medicines[i]?.[k]?.conf === "low"} checked={ticked.has(key)}
                          type="text" disabled={decided} onChange={(v) => setMed(i, k, v)} onTick={(on) => tick(key, on)} />
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ))}
          </section>

          <section className="pv-panel">
            <h2 className="pv-h2">Customer's order vs prescription</h2>
            <table className="pv-table">
              <thead><tr><th>Ordered</th><th>Strength</th><th>Qty</th><th>On the prescription?</th></tr></thead>
              <tbody>
                {order.order.map((item) => {
                  const ok = onRx.has(norm(item.name));
                  return (
                    <tr key={item.name} className={ok ? "" : "row-flag"}>
                      <td><b>{item.name}</b></td><td>{item.strength}</td><td>{item.qty}</td>
                      <td>{ok ? <span className="ok">✓ Yes</span> : <span className="flag">⚑ Not on the prescription</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          {!decided && (
            <section className="pv-panel fc-decide">
              <h2 className="pv-h2">Your decision</h2>
              <label className="fc-valid">
                Valid until
                <input type="date" value={validUntil} onChange={(e) => setValidEdited(e.target.value)} />
                <span className="pv-muted pv-small">Prescription date + longest duration ({longest} days). Change it if the doctor wrote otherwise.</span>
              </label>
              {blockers.length > 0 && (
                <ul className="fc-blockers" aria-label="Why Approve is off">
                  {blockers.map((b) => <li key={b}>{b}</li>)}
                </ul>
              )}
              {!holding ? (
                <div className="pv-actions">
                  <button type="button" className="pv-btn pv-btn-big" disabled={blockers.length > 0}
                    onClick={() => approveFirst(order, { fields, medicines, validUntil })}>
                    Approve and save prescription
                  </button>
                  <button type="button" className="pv-btn pv-btn-ghost pv-btn-big" onClick={() => setHolding(true)}>Put on hold…</button>
                </div>
              ) : (
                <ReasonPicker reasons={FIRST_REASONS} suggested={suggested} chosen={chosen} onChoose={setReason}
                  onCancel={() => setHolding(false)} onHold={() => hold(order, chosen, holdVars)} />
              )}
              <p className="pv-muted pv-small">The AI never approves. Only your button does.</p>
            </section>
          )}

          {order.status === "approved" && (
            <section className="pv-panel fc-saved">
              <h2 className="pv-h2">✓ Prescription saved</h2>
              <p>Saved as <b>{order.savedRecords.join(", ")}</b> · valid until <b>{fmtDate(order.validUntil)}</b> · verified by {order.activity.at(-1)?.by}</p>
              <p><b>Reorders will be checked against this record.</b></p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function Conf({ low, checked }) {
  if (!low) return <span className="conf high">AI: high</span>;
  return checked ? <span className="conf checked">Checked ✓</span> : <span className="conf low">AI: low – check</span>;
}

function FieldRow({ label, field, low, checked, type, disabled, onChange, onTick }) {
  return (
    <tr className={low ? (checked ? "low checked" : "low") : ""}>
      <th scope="row">{label}</th>
      <td><input type={type} value={field.value} placeholder={low ? "Not read – check the photo" : ""} disabled={disabled} onChange={(e) => onChange(e.target.value)} /></td>
      <td><Conf low={low} checked={checked} /></td>
      <td>{low && !disabled && <label className="fc-tick"><input type="checkbox" checked={checked} onChange={(e) => onTick(e.target.checked)} /> Checked</label>}</td>
    </tr>
  );
}

/** One reason from a fixed list. The customer gets the fixed message for it, in their language. */
export function ReasonPicker({ reasons, suggested, chosen, onChoose, onHold, onCancel }) {
  return (
    <fieldset className="pv-reasons">
      <legend>Why put it on hold? Pick one reason. The customer gets a fixed message for it, in their language.</legend>
      {reasons.map((r) => (
        <label key={r} className={`pv-reason ${chosen === r ? "on" : ""}`}>
          <input type="radio" name="reason" checked={chosen === r} onChange={() => onChoose(r)} />
          {HOLD_REASONS[r]}
          {r === suggested && <span className="pv-suggest">Suggested by the checks</span>}
        </label>
      ))}
      <div className="pv-actions">
        <button type="button" className="pv-btn pv-btn-warn" disabled={!chosen} onClick={onHold}>Put on hold</button>
        {onCancel && <button type="button" className="pv-btn pv-btn-ghost" onClick={onCancel}>Back</button>}
      </div>
    </fieldset>
  );
}
