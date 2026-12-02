import { useCallback, useEffect, useRef, useState } from "react";
import { LogoMark, CheckIcon, AlertIcon, PhoneIcon, LogoutIcon, DocIcon } from "../ui/icons.jsx";
import { HOST_BRAND } from "../host/config.js";
import { desk, deskPin, health } from "./deskApi.js";

/**
 * Pharmacist desk: the human in the loop.
 * A registered pharmacist sees each prescription the customer sent, next to what the AI understood and the
 * customer's history, ticks four checks, and verifies (with a "valid until" date) or rejects with a reason.
 * The customer's phone updates within ~1.5 s of every step.
 */
const POLL_MS = 1500;
const CHECKS = [
  "Doctor’s name and signature / registration are on the prescription",
  "Prescription date is valid (not too old)",
  "Medicine and strength match what is being ordered",
  "Dose and quantity are reasonable for this patient",
];
const REASONS = {
  unclear: "Photo not clear – ask for a clearer photo",
  expired: "Prescription is too old / expired",
  mismatch: "Medicine or dose does not match",
  call: "I need to talk to the customer",
};
const LANG = { te: "Telugu", hi: "Hindi", en: "English" };

const fmt = (iso) => (iso ? new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "–");
const short = (name) => name.replace(/ (Tablet|mcg Tablet)$/, "");
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function useNow() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  return now;
}

/** A short two-tone chime for new requests (Web Audio; works after the PIN was typed). */
function chime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [880, 1175].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.16);
      g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + i * 0.16 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.16 + 0.3);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.16);
      o.stop(ctx.currentTime + i * 0.16 + 0.32);
    });
  } catch { /* no audio: the list still highlights */ }
}

export default function PharmacistDesk() {
  const [me, setMe] = useState(null);
  const [checking, setChecking] = useState(Boolean(deskPin.get()));

  useEffect(() => {
    if (!deskPin.get()) return;
    desk.me().then(setMe).catch(() => deskPin.set(null)).finally(() => setChecking(false));
  }, []);

  if (checking) return null;
  if (!me) return <PinScreen onOk={setMe} />;
  return <Desk me={me} onLogout={() => { deskPin.set(null); setMe(null); }} />;
}

function PinScreen({ onOk }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(null);
  const [demoPin, setDemoPin] = useState(false);
  useEffect(() => { health().then((h) => setDemoPin(Boolean(h.pharmacistDemoPin))); }, []);

  const submit = async (e) => {
    e.preventDefault();
    deskPin.set(pin.trim());
    try { onOk(await desk.me()); } catch (err) { deskPin.set(null); setError(err.message); }
  };

  return (
    <main className="desk-pin">
      <form className="desk-pin-card" onSubmit={submit}>
        <div className="desk-brand"><LogoMark size={40} /> <span>{HOST_BRAND.name} · Pharmacist desk</span></div>
        <h1>Sign in to check prescriptions</h1>
        <label htmlFor="pin">Pharmacist PIN</label>
        <input id="pin" type="password" inputMode="numeric" autoComplete="one-time-code" autoFocus value={pin} onChange={(e) => setPin(e.target.value)} />
        {error && <p className="desk-error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={!pin.trim()}>Sign in</button>
        {demoPin && <p className="desk-muted">Demo PIN: <b>2468</b> (change it with PHARMACIST_PIN in .env)</p>}
      </form>
    </main>
  );
}

function Desk({ me, onLogout }) {
  const [queue, setQueue] = useState({ open: [], done: [] });
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState(null);
  const seen = useRef(null);
  const now = useNow();

  const loadQueue = useCallback(async () => {
    try {
      const q = await desk.queue();
      setQueue(q);
      setError(null);
      const ids = new Set(q.open.map((r) => r.id));
      if (seen.current && [...ids].some((id) => !seen.current.has(id))) chime();
      seen.current = ids;
    } catch (e) {
      setError(e.status === 401 ? "Your PIN is no longer valid. Please sign in again." : "Connection lost – retrying…");
      if (e.status === 401) onLogout();
    }
  }, [onLogout]);

  useEffect(() => {
    loadQueue();
    const id = setInterval(loadQueue, POLL_MS);
    return () => clearInterval(id);
  }, [loadQueue]);

  // Keep the open request fresh (e.g. the customer cancelled).
  useEffect(() => {
    if (!selected || detail?.decidedAt) return undefined;
    const id = setInterval(() => desk.detail(selected).then(setDetail).catch(() => {}), POLL_MS);
    return () => clearInterval(id);
  }, [selected, detail?.decidedAt]);

  const waiting = queue.open.filter((r) => r.status === "waiting").length;
  useEffect(() => { document.title = `${waiting ? `(${waiting}) ` : ""}Pharmacist desk — ${HOST_BRAND.name}`; }, [waiting]);

  // Opening a request is the human action the customer sees ("Sunita R. is checking").
  const open = async (item) => {
    setSelected(item.id);
    setDetail(null);
    try {
      setDetail(item.status === "waiting" ? await desk.claim(item.id) : await desk.detail(item.id));
      loadQueue();
    } catch (e) {
      setError(e.message);
    }
  };

  const decided = (d) => { setDetail(d); loadQueue(); };
  const resetDemo = async () => {
    if (!window.confirm("Reset the demo? Prescriptions go back to how they started and the queue is cleared.")) return;
    await desk.reset().catch((e) => setError(e.message));
    setSelected(null);
    setDetail(null);
    loadQueue();
  };
  const nextWaiting = queue.open.find((r) => r.status === "waiting" && r.id !== selected);

  return (
    <div className="desk">
      <header className="desk-top">
        <div className="desk-brand"><LogoMark size={34} /> <span>{HOST_BRAND.name} · Pharmacist desk</span></div>
        <span className="desk-live"><i /> Live</span>
        <span className="desk-me">{me.pharmacist.name} · Reg. {me.pharmacist.regNo}</span>
        <button className="btn btn-link" onClick={resetDemo} title="Puts the demo prescriptions back to how they started">Reset demo</button>
        <button className="btn btn-outline" onClick={onLogout}><LogoutIcon /> Sign out</button>
      </header>
      {error && <p className="desk-banner" role="status">{error}</p>}

      <div className="desk-main">
        <aside className="desk-queue" aria-label="Requests">
          <h2>Waiting <span className="desk-count">{queue.open.length}</span></h2>
          {queue.open.length === 0 && <p className="desk-muted desk-empty">No prescriptions to check. New ones appear here instantly.</p>}
          <ul>
            {queue.open.map((r) => (
              <QueueItem key={r.id} r={r} now={now} active={r.id === selected} onOpen={() => open(r)} />
            ))}
          </ul>
          {queue.done.length > 0 && (
            <>
              <h2 className="desk-done-h">Done today</h2>
              <ul>{queue.done.map((r) => <QueueItem key={r.id} r={r} now={now} active={r.id === selected} onOpen={() => open(r)} />)}</ul>
            </>
          )}
        </aside>

        <section className="desk-detail">
          {!selected && <div className="desk-placeholder"><DocIcon size={48} /><p>Open a request on the left to check it.<br />The customer sees that you have opened it.</p></div>}
          {selected && !detail && <p className="desk-muted">Opening…</p>}
          {detail && <Review key={detail.id} d={detail} now={now} onDecided={decided} onNext={nextWaiting ? () => open(nextWaiting) : null} />}
        </section>
      </div>
    </div>
  );
}

function QueueItem({ r, now, active, onOpen }) {
  const waited = Math.floor((Date.parse(r.decidedAt ?? "") || now) / 1000 - Date.parse(r.createdAt) / 1000);
  const label = { waiting: "New", in_review: "Checking", verified: "Verified", rejected: "Rejected" }[r.status];
  return (
    <li>
      <button className={`desk-item ${active ? "active" : ""} ${r.status}`} onClick={onOpen}>
        <span className="desk-item-top"><b>{r.customerName}</b><span className={`desk-chip ${r.status}`}>{label}</span></span>
        <span className="desk-item-meds">{r.medicines.map(short).join(", ")}</span>
        <span className="desk-item-meta">{r.source === "prescription" ? "New upload" : r.recheck ? "Asked for a re-check" : "Prescription on file"} · {r.decidedAt ? `done in ${clock(Math.max(0, waited))}` : `waiting ${clock(Math.max(0, waited))}`}</span>
      </button>
    </li>
  );
}

function Review({ d, now, onDecided, onNext }) {
  const [ticks, setTicks] = useState(CHECKS.map(() => false));
  const [validUntil, setValidUntil] = useState(d.defaultValidUntil);
  const [note, setNote] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fileUrl, setFileUrl] = useState(null);

  useEffect(() => {
    if (!d.hasFile) return undefined;
    let url;
    desk.file(d.id).then((u) => { url = u; setFileUrl(u); }).catch(() => setFileUrl(null));
    return () => url && URL.revokeObjectURL(url);
  }, [d.id, d.hasFile]);

  const act = async (fn) => {
    setBusy(true);
    setError(null);
    try { onDecided(await fn()); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const open = d.status === "waiting" || d.status === "in_review";
  const allTicked = ticks.every(Boolean);
  const seconds = Math.max(0, Math.floor(((Date.parse(d.decidedAt ?? "") || now) - Date.parse(d.createdAt)) / 1000));
  const onFile = [...new Map(d.lines.filter((l) => l.onFile && l.needsCheck).map((l) => [l.onFile.id, l])).values()];

  return (
    <div className="desk-review">
      <div className="desk-review-head">
        <div>
          <h1>{d.customer.name} <span className="desk-muted">· {d.customer.age} · {d.customer.city} · speaks {LANG[d.customer.language] ?? d.customer.language}</span></h1>
          <p className="desk-muted">Request {d.id} · {d.source === "prescription" ? "new prescription uploaded" : d.recheck ? "customer asked for a re-check of a verified prescription" : "prescription on file"} · {open ? "waiting" : "took"} <b className="desk-clock">{clock(seconds)}</b></p>
        </div>
        <a className="btn btn-outline" href={`tel:${d.customer.phone.replace(/\s/g, "")}`}><PhoneIcon /> Call customer</a>
      </div>

      {d.status === "cancelled" && <p className="desk-banner">The customer cancelled this request.</p>}
      {d.decision && (
        <p className={`desk-result ${d.status}`}>
          {d.status === "verified" ? <CheckIcon /> : <AlertIcon />}
          <span className="desk-result-text">
            {d.status === "verified" ? `Verified by ${d.decision.by} · valid until ${fmt(d.decision.validUntil)}` : `Rejected by ${d.decision.by}: ${REASONS[d.decision.reason]}`}
            {d.decision.note && ` · “${d.decision.note}”`}
          </span>
          {onNext && <button className="btn btn-primary" onClick={onNext}>Next request →</button>}
        </p>
      )}

      <div className="desk-cols">
        <div className="desk-col">
          <h2>Prescription</h2>
          {d.hasFile ? (
            fileUrl ? (
              d.fileType === "application/pdf"
                ? <iframe className="desk-file" src={fileUrl} title="Uploaded prescription" />
                : <a href={fileUrl} target="_blank" rel="noreferrer"><img className="desk-file" src={fileUrl} alt="Uploaded prescription" /></a>
            ) : <p className="desk-muted">Loading the photo…</p>
          ) : d.source === "prescription" ? (
            <p className="desk-muted">The photo was removed after the decision (health data is not kept).</p>
          ) : (
            onFile.map((l) => (
              <article key={l.onFile.id} className="desk-paper">
                <header><b>{l.onFile.doctor}</b><span>{l.onFile.id}</span></header>
                <p>Patient: {d.customer.name}, {d.customer.age} · Date: {fmt(l.onFile.issuedOn)} · Valid until: {fmt(l.onFile.validUntil)}</p>
                <p className="desk-paper-rx">℞ {d.lines.filter((x) => x.onFile?.id === l.onFile.id).map((x) => `${short(x.name)} – ${x.onFile.dose ?? "as directed"}`).join("; ")}</p>
                <footer>Scanned copy on file · uploaded by family</footer>
              </article>
            ))
          )}
          {(d.ai.doctorName || d.ai.dateWritten) && (
            <p className="desk-muted">AI read: doctor “{d.ai.doctorName ?? "?"}”, date {d.ai.dateWritten ? fmt(d.ai.dateWritten) : "?"}</p>
          )}

          {(d.ai.transcriptNative || d.ai.translationEnglish) && (
            <div className="desk-ai">
              <h3>What the customer asked (AI transcript – check it)</h3>
              {d.ai.transcriptNative && <p lang={d.customer.language}>“{d.ai.transcriptNative}”</p>}
              {d.ai.translationEnglish && <p className="desk-muted">{d.ai.translationEnglish}</p>}
              {d.ai.checks.length > 0 && <ul>{d.ai.checks.map((c) => <li key={c}>{c}</li>)}</ul>}
            </div>
          )}
        </div>

        <div className="desk-col">
          <h2>Medicines in this order</h2>
          <table className="desk-table">
            <thead><tr><th>Medicine</th><th>Qty</th><th>Dose</th><th>History</th><th>Status</th></tr></thead>
            <tbody>
              {d.lines.map((l) => {
                const more = l.history && l.qtyStrips > l.history.usualQtyStrips;
                return (
                  <tr key={l.id} className={l.needsCheck ? "check" : ""}>
                    <td><b>{short(l.name)}</b></td>
                    <td>{l.qtyStrips}{more && <span className="desk-flag">more than usual</span>}</td>
                    <td>{l.instructions ?? l.onFile?.dose ?? "–"}</td>
                    <td>{l.history ? `usually ${l.history.usualQtyStrips}, last ${fmt(l.history.lastOrdered)}` : "new medicine"}</td>
                    <td>{l.needsCheck && d.status === "verified" ? <span className="desk-chip verified">Verified now</span>
                      : l.needsCheck && d.status === "rejected" ? <span className="desk-chip rejected">Rejected</span>
                      : l.needsCheck ? <span className="desk-chip in_review">Check this</span> : l.rx ? <span className="desk-chip verified">Verified till {fmt(l.onFile?.validUntil)}</span> : <span className="desk-muted">No Rx needed</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {open && !rejecting && (
            <div className="desk-decide">
              <h3>Your checks</h3>
              {CHECKS.map((c, i) => (
                <label key={c} className="desk-tick">
                  <input type="checkbox" checked={ticks[i]} onChange={() => setTicks((t) => t.map((v, j) => (j === i ? !v : v)))} />
                  {c}
                </label>
              ))}
              <button type="button" className="btn btn-link" onClick={() => setTicks(CHECKS.map(() => true))}>Tick all (I have checked everything)</button>
              <div className="desk-row">
                <label>Prescription valid until <input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} /></label>
                <label className="desk-grow">Note to the customer (optional) <input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Take after food, as before." /></label>
              </div>
              {error && <p className="desk-error" role="alert">{error}</p>}
              <div className="desk-row">
                <button className="btn btn-primary btn-lg" disabled={!allTicked || busy} onClick={() => act(() => desk.approve(d.id, { validUntil, note }))}>
                  <CheckIcon /> Verify prescription
                </button>
                <button className="btn btn-outline btn-lg" disabled={busy} onClick={() => setRejecting(true)}>Reject…</button>
              </div>
            </div>
          )}

          {open && rejecting && (
            <div className="desk-decide">
              <h3>Why can’t you approve it? The customer sees a fixed message in their language.</h3>
              {Object.entries(REASONS).map(([k, label]) => (
                <label key={k} className="desk-tick"><input type="radio" name="reason" checked={reason === k} onChange={() => setReason(k)} /> {label}</label>
              ))}
              <label className="desk-grow">Note to the customer (optional) <input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} /></label>
              {error && <p className="desk-error" role="alert">{error}</p>}
              <div className="desk-row">
                <button className="btn btn-danger btn-lg" disabled={!reason || busy} onClick={() => act(() => desk.reject(d.id, { reason, note }))}>Send rejection</button>
                <button className="btn btn-outline btn-lg" onClick={() => setRejecting(false)}>Back</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
