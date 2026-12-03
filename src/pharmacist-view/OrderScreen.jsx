import { useEffect } from "react";
import { HOLD_REASONS, LANG_NAMES, STATUS_LABELS, triage, waitingFor } from "./logic.js";
import { markSeen } from "./actions.js";
import FullCheck from "./FullCheck.jsx";
import ReorderCheck from "./ReorderCheck.jsx";
import CustomerSees from "./CustomerSees.jsx";
import ActivityLog from "./ActivityLog.jsx";
import { tabKind } from "./Queue.jsx";

/** One order: the full check (first orders) or the quick check (reorders), then what the customer sees and the log. */
export default function OrderScreen({ order, state, now }) {
  const status = triage(order, state.records, now);
  useEffect(() => { markSeen(order); }, [order]);
  const backTab = tabKind(order) === "reorder" ? "reorders" : "first";
  const isFirst = order.kind === "first";

  return (
    <section className="pv-order">
      <a className="pv-back" href={`#/queue/${backTab}`}>← Back to the queue</a>
      <div className="pv-order-head">
        <div>
          <h1 className="pv-h1">{order.patient.name} <span className="pv-muted">· {order.patient.age} yrs · speaks {LANG_NAMES[order.patient.lang] ?? order.patient.lang}</span></h1>
          <p className="pv-muted pv-small">
            {isFirst ? "First order – full check" : "Reorder – quick check"} · Order {order.id}{order.live ? " (live, from the customer app)" : ` · scenario ${order.scenario}`} · waiting {waitingFor(order.createdAt, now)}
          </p>
        </div>
        <span className={`pv-chip big ${status}`}>{STATUS_LABELS[status]}</span>
      </div>
      {order.expected && <p className="pv-scenario"><b>Demo scenario {order.scenario}:</b> {order.expected}</p>}

      {order.status === "hold" && (
        <p className="pv-banner hold">
          On hold – waiting for the customer · Reason: <b>{HOLD_REASONS[order.hold.reason]}</b>
          {order.movedToFull && " · moved from the reorder queue to a full check"}
        </p>
      )}
      {order.status === "confirmed" && <p className="pv-banner done">✓ Reorder confirmed by {order.activity.at(-1)?.by} · it goes for packing.</p>}

      {isFirst ? <FullCheck key={order.id} order={order} /> : <ReorderCheck key={order.id} order={order} state={state} now={now} />}

      <div className="pv-after">
        {order.outcome ? <CustomerSees outcome={order.outcome} patient={order.patient} /> : (
          <section className="pv-panel cs-wait"><h2 className="pv-h2">What the customer sees</h2><p className="pv-muted">After your decision, the customer's message appears here, in their language.</p></section>
        )}
        <ActivityLog activity={order.activity} />
      </div>
    </section>
  );
}
