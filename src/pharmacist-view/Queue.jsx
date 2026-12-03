import { LANG_NAMES, STATUS_LABELS, orderSummary, triage, waitingFor } from "./logic.js";

const TABS = [
  { id: "first", kind: "first", label: "New prescriptions – full check", hint: "First orders: check the prescription against what the AI read." },
  { id: "reorders", kind: "reorder", label: "Reorders – quick check", hint: "Repeat orders: check the AI pre-checks against the saved prescription." },
];
const OPEN = new Set(["ready", "review", "hold"]);

/** A reorder sent to a full check moves to the full-check tab. */
export const tabKind = (o) => (o.movedToFull ? "first" : o.kind);

/** Live orders marked "New" first, then the longest-waiting first. */
const byPriority = (a, b) => Number(b.isNew) - Number(a.isNew) || a.createdAt - b.createdAt;

export default function Queue({ state, tab, now }) {
  const withStatus = state.orders.map((o) => ({ o, status: triage(o, state.records, now) }));
  const current = TABS.find((t) => t.id === tab) ?? TABS[0];
  const inTab = withStatus.filter(({ o }) => tabKind(o) === current.kind).sort((a, b) => byPriority(a.o, b.o));
  const open = inTab.filter(({ status }) => OPEN.has(status));
  const done = inTab.filter(({ status }) => !OPEN.has(status));
  const openCount = (kind) => withStatus.filter(({ o, status }) => tabKind(o) === kind && OPEN.has(status)).length;

  return (
    <section className="pv-queue" aria-labelledby="pv-queue-h">
      <h1 id="pv-queue-h" className="pv-h1">Order queue</h1>
      <div className="pv-tabs" role="tablist">
        {TABS.map((t) => (
          <a key={t.id} role="tab" aria-selected={t.id === current.id} className={`pv-tab ${t.id === current.id ? "on" : ""}`} href={`#/queue/${t.id}`}>
            {t.label} <span className="pv-count">{openCount(t.kind)}</span>
          </a>
        ))}
      </div>
      <p className="pv-muted pv-tab-hint">{current.hint}</p>

      {open.length === 0 && <p className="pv-empty">Nothing waiting here.</p>}
      <ul className="pv-cards">
        {open.map(({ o, status }) => <OrderCard key={o.id} order={o} status={status} now={now} />)}
      </ul>

      {done.length > 0 && (
        <>
          <h2 className="pv-h2 pv-done-h">Done</h2>
          <ul className="pv-cards">
            {done.map(({ o, status }) => <OrderCard key={o.id} order={o} status={status} now={now} />)}
          </ul>
        </>
      )}
    </section>
  );
}

function OrderCard({ order, status, now }) {
  return (
    <li>
      <a className={`pv-card ${order.isNew ? "is-new" : ""}`} href={`#/order/${encodeURIComponent(order.id)}`}>
        <span className="pv-card-who">
          <b>{order.patient.name}</b>
          <span className="pv-muted">{order.patient.age} yrs</span>
          {order.isNew && <span className="pv-new">New</span>}
        </span>
        <span className="pv-card-meds">{orderSummary(order)}{order.movedToFull && <span className="pv-muted"> · from a reorder</span>}</span>
        <span className="pv-lang" title="The customer's language">{LANG_NAMES[order.patient.lang] ?? order.patient.lang}</span>
        <span className="pv-card-wait" title="Waiting since the order came in">{waitingFor(order.createdAt, now)}</span>
        <span className={`pv-chip ${status}`}>{STATUS_LABELS[status]}</span>
        <span className="pv-card-id" title={order.live ? "Placed from the customer app" : order.expected}>{order.live ? "Live" : order.scenario}</span>
      </a>
    </li>
  );
}
