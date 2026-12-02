import { randomBytes } from "node:crypto";
import { DEMO_PHARMACIST } from "../data/customer.js";
import { AppError } from "../utils/app-error.js";
import { getProduct } from "./catalog.service.js";
import { getCustomerProfile, historyEntry } from "./customer.service.js";
import { asUser, currentUserId } from "./demo-user.service.js";
import { addVerified, doseFor, markVerified, prescriptionFor, recordById, resetRecords, todayIso } from "./rx-records.service.js";

/**
 * Human in the loop: a registered pharmacist verifies a prescription before the order can be placed.
 *
 *   customer taps "Get it checked by a pharmacist"  ->  waiting
 *   pharmacist opens it on the pharmacist desk      ->  in_review   (customer sees who is checking)
 *   pharmacist taps Verify / Reject                 ->  verified | rejected
 *   customer taps Cancel                            ->  cancelled
 *
 * In memory for the demo. Uploaded prescription files are kept only until the pharmacist decides, then dropped.
 */
const requests = new Map();
const KEEP_MS = 2 * 60 * 60 * 1000;
const MAX_OPEN = 50;

export const REJECT_REASONS = ["unclear", "expired", "mismatch", "call"];

const notFound = () => new AppError("This request was not found. Please start again.", { code: "VERIFICATION_NOT_FOUND", status: 404 });
const now = () => new Date().toISOString();

function prune() {
  const cutoff = Date.now() - KEEP_MS;
  for (const [id, r] of requests) if (Date.parse(r.createdAt) < cutoff) requests.delete(id);
}

/** recheck: the customer asked a pharmacist to look again at prescriptions that are already verified. */
function parseLines(lines, source, recheck = false) {
  if (!Array.isArray(lines) || lines.length === 0 || lines.length > 10) {
    throw new AppError("There is nothing to check.", { code: "VERIFICATION_EMPTY", status: 400 });
  }
  return lines.map(({ id, qtyStrips, instructions }) => {
    const product = getProduct(id);
    if (!product) throw new AppError("A medicine in this request was not found.", { code: "ORDER_INVALID", status: 400 });
    if (product.controlled) throw new AppError(`${product.name} cannot be ordered here. A pharmacist will call you.`, { code: "ORDER_CONTROLLED", status: 400 });
    const fromUpload = source === "prescription";
    if (!fromUpload && product.rx && !historyEntry(id)) throw new AppError(`${product.name} is not in your past orders.`, { code: "ORDER_NOT_IN_HISTORY", status: 400 });
    const onFile = prescriptionFor(product);
    const needsCheck = product.rx && (fromUpload || onFile.status === "unverified" || (recheck && onFile.status === "verified"));
    return {
      id,
      name: product.name,
      strength: product.strength ?? null,
      rx: Boolean(product.rx),
      qtyStrips: Math.min(5, Math.max(1, Number.parseInt(qtyStrips, 10) || 1)),
      instructions: typeof instructions === "string" ? instructions.slice(0, 200) : null,
      needsCheck,
      onFile: product.rx && !fromUpload ? onFile : null,
    };
  });
}

/** Customer: send the order's prescription(s) to the pharmacist desk. */
export function createVerification({ lines, source, ai, file, recheck }) {
  prune();
  const open = [...requests.values()].filter((r) => r.status === "waiting" || r.status === "in_review");
  if (open.length >= MAX_OPEN) throw new AppError("The pharmacists are very busy. Please tap “Call me instead”.", { code: "VERIFICATION_BUSY", status: 429 });

  const parsed = parseLines(lines, source, recheck === true);
  if (!parsed.some((l) => l.needsCheck)) {
    throw new AppError("These medicines do not need a pharmacist check.", { code: "VERIFICATION_NOT_NEEDED", status: 400 });
  }
  if (source === "prescription" && !file) {
    throw new AppError("Please add the prescription photo again.", { code: "DOCUMENT_MISSING", status: 400 });
  }

  const request = {
    id: `V-${randomBytes(6).toString("hex")}`,
    userId: currentUserId(), // whose prescriptions the pharmacist is checking
    createdAt: now(),
    status: "waiting",
    source: source === "prescription" ? "prescription" : "on_file",
    recheck: recheck === true,
    lines: parsed,
    ai: {
      transcriptNative: String(ai?.transcriptNative ?? "").slice(0, 600),
      translationEnglish: String(ai?.translationEnglish ?? "").slice(0, 600),
      doctorName: ai?.doctorName ? String(ai.doctorName).slice(0, 120) : null,
      dateWritten: /^\d{4}-\d{2}-\d{2}$/.test(ai?.dateWritten ?? "") ? ai.dateWritten : null,
      checks: Array.isArray(ai?.checks) ? ai.checks.slice(0, 8).map((c) => String(c).slice(0, 200)) : [],
    },
    file: file ? { mimeType: file.mimetype, data: file.buffer } : null,
    pharmacist: null,
    claimedAt: null,
    decidedAt: null,
    decision: null,
  };
  requests.set(request.id, request);
  return customerView(request);
}

function get(id) {
  const r = requests.get(String(id));
  if (!r) throw notFound();
  return r;
}

/** What the customer's phone polls. Never includes the file or internal notes. */
export function customerView(r) {
  return {
    id: r.id,
    status: r.status,
    createdAt: r.createdAt,
    claimedAt: r.claimedAt,
    decidedAt: r.decidedAt,
    pharmacist: r.pharmacist ? { name: r.pharmacist.name } : null,
    checkingIds: r.lines.filter((l) => l.needsCheck).map((l) => l.id), // which medicines the pharmacist is checking
    validUntil: r.decision?.validUntil ?? null,
    reason: r.decision?.reason ?? null,
    note: r.decision?.note ?? null,
  };
}

export const getForCustomer = (id) => customerView(get(id));

export function cancel(id) {
  const r = get(id);
  if (r.status === "waiting" || r.status === "in_review") {
    r.status = "cancelled";
    r.file = null;
  }
  return customerView(r);
}

// ---------- Pharmacist desk ----------

const summary = (r) => ({
  id: r.id,
  status: r.status,
  createdAt: r.createdAt,
  claimedAt: r.claimedAt,
  decidedAt: r.decidedAt,
  source: r.source,
  recheck: r.recheck,
  customerName: asUser(r.userId, () => getCustomerProfile().customer.name),
  medicines: r.lines.map((l) => l.name),
  pharmacist: r.pharmacist?.name ?? null,
});

/** Open requests first (oldest first: fastest service for whoever has waited longest), then today's decisions. */
export function queue() {
  prune();
  const all = [...requests.values()].filter((r) => r.status !== "cancelled");
  const open = all.filter((r) => r.status === "waiting" || r.status === "in_review").sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const done = all.filter((r) => r.decidedAt).sort((a, b) => b.decidedAt.localeCompare(a.decidedAt)).slice(0, 10);
  return { open: open.map(summary), done: done.map(summary) };
}

/** Desk actions read and change the data of the customer who sent the request. */
export const detail = (id) => asUser(get(id).userId, () => detailFor(id));

function detailFor(id) {
  const r = get(id);
  const { customer, history } = getCustomerProfile();
  return {
    ...summary(r),
    customer: { name: customer.name, age: customer.age, city: customer.city, phone: customer.phone, language: customer.preferredLanguage, caregiver: customer.caregiver },
    lines: r.lines.map((l) => {
      const past = history.find((h) => h.productId === l.id);
      return {
        ...l,
        onFile: l.onFile ? { ...l.onFile, dose: doseFor(l.onFile.id, l.id) } : null,
        history: past ? { lastOrdered: past.lastOrdered, usualQtyStrips: past.usualQtyStrips } : null,
      };
    }),
    ai: r.ai,
    hasFile: Boolean(r.file),
    fileType: r.file?.mimeType ?? null,
    decision: r.decision,
    defaultValidUntil: defaultValidUntil(r),
  };
}

export function fileOf(id) {
  const r = get(id);
  if (!r.file) throw new AppError("No file for this request.", { code: "FILE_GONE", status: 404 });
  return r.file;
}

function defaultValidUntil(r) {
  const onFile = r.lines.find((l) => l.needsCheck && l.onFile)?.onFile;
  if (onFile?.validUntil) return onFile.validUntil;
  const d = new Date(`${r.ai.dateWritten ?? todayIso()}T12:00:00`);
  d.setMonth(d.getMonth() + 6); // common validity for a repeat prescription; the pharmacist confirms it
  return d.toISOString().slice(0, 10);
}

function assertOpen(r) {
  if (r.status === "cancelled") throw new AppError("The customer cancelled this request.", { code: "VERIFICATION_CANCELLED", status: 409 });
  if (r.decidedAt) throw new AppError("This request was already decided.", { code: "VERIFICATION_DONE", status: 409 });
}

export function claim(id) {
  const r = get(id);
  assertOpen(r);
  if (r.status === "waiting") {
    r.status = "in_review";
    r.claimedAt = now();
    r.pharmacist = { ...DEMO_PHARMACIST };
  }
  return detail(id);
}

export const approve = (id, body) => asUser(get(id).userId, () => approveFor(id, body));

function approveFor(id, { validUntil, note }) {
  const r = get(id);
  assertOpen(r);
  const max = new Date();
  max.setFullYear(max.getFullYear() + 1);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(validUntil ?? "") || validUntil < todayIso() || validUntil > max.toISOString().slice(0, 10)) {
    throw new AppError("Please choose a 'valid until' date between today and one year from now.", { code: "BAD_DATE", status: 400 });
  }
  const by = (r.pharmacist ?? DEMO_PHARMACIST).name;
  const toVerify = r.lines.filter((l) => l.needsCheck);
  if (r.source === "prescription") {
    addVerified({
      productIds: toVerify.map((l) => l.id),
      validUntil,
      by,
      doctor: r.ai.doctorName,
      dose: Object.fromEntries(toVerify.filter((l) => l.instructions).map((l) => [l.id, l.instructions])),
    });
  } else {
    for (const id of new Set(toVerify.map((l) => l.onFile?.id).filter(Boolean))) {
      if (recordById(id)) markVerified(id, { by, validUntil });
    }
  }
  r.pharmacist ??= { ...DEMO_PHARMACIST };
  r.status = "verified";
  r.decidedAt = now();
  r.decision = { validUntil, note: note ? String(note).slice(0, 200) : null, by };
  r.file = null; // health data: not kept after the decision
  return detail(id);
}

/** Demo only: clear the queue and restore the starting prescriptions. */
export function resetDemo() {
  requests.clear();
  resetRecords();
  return { ok: true };
}

export function reject(id, { reason, note }) {
  const r = get(id);
  assertOpen(r);
  if (!REJECT_REASONS.includes(reason)) throw new AppError("Please choose a reason.", { code: "BAD_REASON", status: 400 });
  r.pharmacist ??= { ...DEMO_PHARMACIST };
  r.status = "rejected";
  r.decidedAt = now();
  r.decision = { reason, note: note ? String(note).slice(0, 200) : null, by: r.pharmacist.name };
  r.file = null;
  return detail(id);
}
