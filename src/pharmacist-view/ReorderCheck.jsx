import { useState } from "react";
import { LANG_NAMES, REORDER_REASONS, fmtDate, needsFullCheck, reorderChecks, suggestReorderReason } from "./logic.js";
import { confirmReorder, hold, sendToFullCheck } from "./actions.js";
import { ReasonPicker } from "./FullCheck.jsx";

const VIA = {
  voice: "Voice request",
  text: "Typed request",
  sample: "Sample request (demo)",
  reorder: "Tapped “Order again” on her regular medicines",
  scan: "Showed the medicine strip to the camera",
};

/**
 * Quick check of a reorder: her request, the AI pre-checks against the saved prescription, then one-tap
 * Confirm when everything is green. Anything red: no Confirm, only Needs review (hold) or a full check.
 */
export default function ReorderCheck({ order, state, now }) {
  const { checks, record, allOk } = reorderChecks(order, state.records, now);
  const full = needsFullCheck(order);
  const decided = order.status !== "pending";
  const suggested = suggestReorderReason(order, checks);
  const [reason, setReason] = useState(null);
  const [holding, setHolding] = useState(false);
  const chosen = reason ?? (suggested === "needRx" ? null : suggested);
  const early = checks.find((c) => c.id === "early");
  const holdVars = { name: order.request.name, ...(chosen === "early" ? { n: Math.max(1, early.left ?? 1) } : {}) };
  const red = checks.filter((c) => !c.ok);
  const lang = order.patient.lang;

  return (
    <div className="rc">
      <section className="pv-panel rc-request">
        <div className="rc-request-head">
          <h2 className="pv-h2">Customer's request</h2>
          <span className="pv-muted pv-small">{VIA[order.via ?? "voice"]} · {LANG_NAMES[lang] ?? lang}</span>
        </div>
        {order.voice ? (
          <div className="rc-voice">
            <p className="rc-native" lang={order.voiceLang ?? lang}>“{order.voice.native}”</p>
            {order.voice.english && order.voice.english !== order.voice.native && <p className="rc-english"><span>English (AI):</span> {order.voice.english}</p>}
          </div>
        ) : <p className="pv-muted">No words to show: she tapped a button.</p>}
        <p className="rc-match">
          <span>Aarogya matched:</span> <b>{order.request.name}</b> · {order.request.strength} · {order.request.qty}
          {order.inPastOrders
            ? <span className="ok"> – from her past orders{order.lastOrderedOn ? ` (last ordered ${fmtDate(order.lastOrderedOn)})` : ""}</span>
            : <span className="flag"> – ⚑ not in her past orders</span>}
        </p>
      </section>

      <div className="rc-cols">
        <section className="pv-panel">
          <h2 className="pv-h2">AI pre-check</h2>
          <ul className="rc-checks">
            {checks.map((c) => (
              <li key={c.id} className={c.ok ? "ok" : "bad"}>
                <span className="rc-icon" aria-hidden="true">{c.ok ? "✓" : "⚑"}</span>
                <span><b>{c.label}</b><br /><span className="rc-detail">{c.detail}</span></span>
                <span className="sr-only">{c.ok ? "passed" : "flagged"}</span>
              </li>
            ))}
          </ul>
          <p className="pv-muted pv-small">The pre-check only advises. Nothing is confirmed until you press the button.</p>
        </section>

        <div className="rc-side">
          <section className="pv-panel">
            <h2 className="pv-h2">Saved prescription</h2>
            {record ? (
              <details className="rc-record">
                <summary><b>{record.id}</b> · {record.medicine} {record.strength} · valid until {fmtDate(record.validUntil)}</summary>
                <dl>
                  <dt>Verified by</dt><dd>{record.verifiedBy}, on {fmtDate(record.verifiedOn)}</dd>
                  <dt>Doctor</dt><dd>{record.doctor}</dd>
                  <dt>Dose</dt><dd>{record.dose}</dd>
                  <dt>Written on</dt><dd>{fmtDate(record.issuedOn)} · for {record.durationDays} days</dd>
                  <dt>Valid until</dt><dd>{fmtDate(record.validUntil)}</dd>
                </dl>
              </details>
            ) : <p className="flag">No saved prescription for {order.request.name}.</p>}
          </section>

          {!decided && (
            <section className="pv-panel rc-decide">
              {allOk && !full ? (
                <>
                  <h2 className="pv-h2">All checks are green</h2>
                  {!holding ? (
                    <>
                      <button type="button" className="pv-btn pv-btn-huge" onClick={() => confirmReorder(order, record.id)}>Confirm reorder</button>
                      <button type="button" className="pv-link" onClick={() => setHolding(true)}>Something looks wrong? Put on hold</button>
                    </>
                  ) : (
                    <ReasonPicker reasons={REORDER_REASONS} suggested={null} chosen={chosen} onChoose={setReason}
                      onCancel={() => setHolding(false)} onHold={() => hold(order, chosen, holdVars)} />
                  )}
                </>
              ) : (
                <>
                  <h2 className="pv-h2 rc-review">Needs review</h2>
                  <ul className="rc-reasons">{red.map((c) => <li key={c.id}>{c.detail}</li>)}</ul>
                  {full ? (
                    <>
                      <p>{order.controlled ? "Controlled or habit-forming medicine" : "This medicine is new for her"}: it cannot be a quick check. It goes to a full check with her prescription.</p>
                      <button type="button" className="pv-btn pv-btn-big" onClick={() => sendToFullCheck(order)}>Send to full check</button>
                    </>
                  ) : (
                    <>
                      <ReasonPicker reasons={REORDER_REASONS} suggested={suggested} chosen={chosen} onChoose={setReason}
                        onCancel={null} onHold={() => hold(order, chosen, holdVars)} />
                      <button type="button" className="pv-link" onClick={() => sendToFullCheck(order)}>Send to a full check instead</button>
                    </>
                  )}
                </>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
