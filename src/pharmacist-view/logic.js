/**
 * The AI pre-checks and the queue status, worked out from the order data. These only ADVISE:
 * nothing is approved or confirmed until the pharmacist presses the button.
 */
const DAY = 86_400_000;
/** "Not too early": her last order should have at most this many days of tablets left. */
export const EARLY_REFILL_DAYS = 7;

const dayStart = (isoDate) => Date.parse(`${isoDate}T00:00:00`);
/** The LOCAL calendar date (not UTC: in India, UTC is still "yesterday" until 5:30 am). */
export const localIso = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const daysBetween = (fromIso, now) => Math.floor((now - dayStart(fromIso)) / DAY);

export const FIELD_LABELS = {
  doctorName: "Doctor name",
  qualification: "Qualification",
  regNo: "Registration number",
  clinicAddress: "Clinic address",
  rxDate: "Prescription date",
  patientName: "Patient name",
  patientAge: "Patient age",
};
export const MED_LABELS = { name: "Medicine", strength: "Strength", dose: "Dose", frequency: "Frequency", duration: "Duration" };

/** Hold reasons. The pharmacist picks ONE; the customer gets the fixed message for it (never typed text). */
export const HOLD_REASONS = {
  photo: "Photo not clear",
  dose: "Dose not readable",
  regNo: "Registration number missing",
  date: "Date missing",
  expired: "Prescription expired",
  notOnRx: "Medicine not on prescription",
  strength: "Different strength from the prescription",
  early: "Too early – early refill",
  needRx: "New medicine – full check needed",
};
export const FIRST_REASONS = ["photo", "dose", "regNo", "date", "expired", "notOnRx"];
export const REORDER_REASONS = ["expired", "strength", "early", "notOnRx"];

export const LANG_NAMES = { te: "Telugu", hi: "Hindi", en: "English" };

const norm = (s) => String(s ?? "").toLowerCase().replace(/\s+/g, " ").trim();

/** First order: which fields the AI was unsure of, and which ordered medicines are not on the prescription. */
export function firstOrderFlags(order) {
  const low = Object.entries(order.rx.fields).filter(([, f]) => f.conf === "low").map(([k]) => FIELD_LABELS[k]);
  order.rx.medicines.forEach((m, i) => {
    Object.entries(m).forEach(([k, f]) => { if (f.conf === "low") low.push(`Medicine ${i + 1}: ${MED_LABELS[k].toLowerCase()}`); });
  });
  const onRx = new Set(order.rx.medicines.map((m) => norm(m.name.value)));
  const notOnRx = order.order.filter((item) => !onRx.has(norm(item.name)));
  return { low, notOnRx };
}

/** Reorder: the five pre-checks, each { id, ok, label, detail }. */
export function reorderChecks(order, records, now = Date.now()) {
  const rec = records.find((r) => (r.key ?? r.id) === order.recordId) ?? null;
  const req = order.request;
  const checks = [];

  checks.push({
    id: "same",
    label: "Same medicine and strength as the saved prescription",
    ok: Boolean(rec && norm(rec.medicine) === norm(req.name) && norm(rec.strength) === norm(req.strength)),
    detail: !rec
      ? order.inPastOrders ? "No saved prescription for this medicine" : "Not in her past orders – no saved prescription"
      : norm(rec.medicine) !== norm(req.name) || norm(rec.strength) !== norm(req.strength)
        ? `Asked for ${req.name} (${req.strength}); prescription says ${rec.medicine} (${rec.strength})`
        : `${rec.medicine} · ${rec.strength}, as on ${rec.id}`,
  });

  const day = rec ? daysBetween(rec.issuedOn, now) + 1 : null;
  checks.push({
    id: "duration",
    label: "Still within the duration the doctor wrote",
    ok: Boolean(rec && day <= rec.durationDays),
    detail: rec ? `Day ${day} of ${rec.durationDays}${day > rec.durationDays ? " – the prescription has run out" : ""}` : "No saved prescription",
  });

  const since = order.lastOrderedOn ? daysBetween(order.lastOrderedOn, now) : null;
  const left = since !== null && order.supplyDays ? order.supplyDays - since : null;
  const asNeeded = since !== null && !order.supplyDays; // no daily dose: cannot be "too early"
  checks.push({
    id: "early",
    label: "Not too early (her last order is nearly used up)",
    ok: asNeeded || (left !== null && left <= EARLY_REFILL_DAYS),
    left,
    detail: asNeeded
      ? `Last order ${since} days ago · taken only when needed`
      : left === null
      ? "No earlier order of this medicine"
      : left <= EARLY_REFILL_DAYS
        ? `Last order ${since} days ago · ${order.supplyDays}-day supply · about ${Math.max(0, left)} days left`
        : `Early refill: last order ${since} days ago, ${order.supplyDays}-day supply (${left} days left)`,
  });

  checks.push({
    id: "controlled",
    label: "Not a controlled or habit-forming medicine",
    ok: !order.controlled,
    detail: order.controlled ? "Controlled medicine – always a full check" : "Not on the controlled list",
  });

  checks.push({
    id: "confirmed",
    label: "Customer confirmed after seeing and hearing the order",
    ok: Boolean(order.confirmedSeenHeard),
    detail: order.confirmedSeenHeard ? "Saw the order and heard it read aloud, then tapped Confirm" : "Not confirmed by the customer",
  });

  return { checks, record: rec, allOk: checks.every((c) => c.ok) };
}

/** A reorder that must go to a full check (not a quick check): new medicine, or controlled. */
export const needsFullCheck = (order) => order.kind === "reorder" && (!order.inPastOrders || order.controlled);

/**
 * The status chip in the queue:
 *  ready | review | hold | approved | confirmed | moved
 */
export function triage(order, records, now = Date.now()) {
  if (order.status === "hold") return "hold";
  if (order.status === "approved") return "approved";
  if (order.status === "confirmed") return "confirmed";
  if (order.status === "moved") return "moved";
  if (order.kind === "first") {
    const { low, notOnRx } = firstOrderFlags(order);
    return low.length === 0 && notOnRx.length === 0 ? "ready" : "review";
  }
  return reorderChecks(order, records, now).allOk ? "ready" : "review";
}

export const STATUS_LABELS = {
  ready: "Ready to confirm",
  review: "Needs review",
  hold: "On hold – waiting for customer",
  approved: "Approved",
  confirmed: "Confirmed",
  moved: "Moved to full check",
};

/** "4 min", "1 h 5 min" */
export function waitingFor(createdAt, now = Date.now()) {
  const min = Math.max(0, Math.floor((now - createdAt) / 60_000));
  if (min < 1) return "just now";
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${min % 60} min`;
}

/** One line of medicines for the queue card. */
export const orderSummary = (order) =>
  order.kind === "reorder" ? `${order.request.name} · ${order.request.qty}` : order.order.map((i) => i.name).join(", ");

// ---------- Dates ----------
export const todayIso = (now = Date.now()) => localIso(now);
export const addDays = (isoDate, days) => localIso(dayStart(isoDate) + days * DAY + 12 * 3_600_000);
export const fmtDate = (isoDate) => {
  if (!isoDate || Number.isNaN(Date.parse(isoDate))) return "–";
  return new Date(`${isoDate.slice(0, 10)}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};
export const fmtTime = (ms) => new Date(ms).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

/** "90 days", "3 months", "2 weeks" -> days (null if it cannot be read). */
export function durationDays(text) {
  const m = String(text ?? "").match(/(\d+)\s*(day|week|month|year)/i);
  if (!m) return null;
  const n = Number(m[1]);
  return n * { day: 1, week: 7, month: 30, year: 365 }[m[2].toLowerCase()];
}

// ---------- Suggestions (the pharmacist decides) ----------
/** The hold reason the flags point to, for a first order (pre-selected, never applied by itself). */
export function suggestFirstReason({ fields, medicines, notOnRx, expired }) {
  if (notOnRx.length) return "notOnRx";
  if (!fields.regNo.value.trim()) return "regNo";
  if (!fields.rxDate.value.trim()) return "date";
  if (expired) return "expired";
  if (medicines.some((m) => m.dose.conf === "low" || m.frequency.conf === "low")) return "dose";
  if (Object.values(fields).some((f) => f.conf === "low")) return "photo";
  return null;
}

/** The hold reason (or full check) the red pre-checks point to, for a reorder. */
export function suggestReorderReason(order, checks) {
  const red = new Set(checks.filter((c) => !c.ok).map((c) => c.id));
  if (needsFullCheck(order)) return "needRx";
  if (red.has("same") && order.recordId) return "strength";
  if (red.has("duration")) return "expired";
  if (red.has("early")) return "early";
  if (red.has("same")) return "notOnRx";
  return null;
}

/** What the customer is told, as { key, vars }: texts live in shared/uiTexts.js ("pv.*", en/te/hi). */
export const OUTCOME_TEXT = {
  approved: { text: "pv.msg.approved", button: "pv.btn.track" },
  confirmed: { text: "pv.msg.confirmed", button: "pv.btn.track" },
  photo: { text: "pv.msg.photo", button: "pv.btn.retake" },
  dose: { text: "pv.msg.dose", button: "pv.btn.retake" },
  regNo: { text: "pv.msg.regNo", button: "pv.btn.doctor" },
  date: { text: "pv.msg.date", button: "pv.btn.doctor" },
  expired: { text: "pv.msg.expired", button: "pv.btn.doctor" },
  notOnRx: { text: "pv.msg.notOnRx", button: "pv.btn.doctor" },
  strength: { text: "pv.msg.strength", button: "pv.btn.doctor" },
  early: { text: "pv.msg.early", button: "pv.btn.ok" },
  needRx: { text: "pv.msg.needRx", button: "pv.btn.sendRx" },
};
