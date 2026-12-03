import { fmtTime } from "./logic.js";

/** Audit trail: who did what and when, so a named pharmacist is responsible for every order. */
export default function ActivityLog({ activity }) {
  return (
    <section className="pv-panel" aria-label="Activity">
      <h2 className="pv-h2">Activity</h2>
      <ol className="pv-log">
        {[...activity].reverse().map((a, i) => (
          <li key={`${a.at}-${i}`}>
            <time>{fmtTime(a.at)}</time>
            <b>{a.by}</b>
            <span>{a.action}{a.reason && <> · <i>Reason: {a.reason}</i></>}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
