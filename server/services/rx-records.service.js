import { randomBytes } from "node:crypto";
import { DEMO_USERS } from "../data/customer.js";
import { currentUserId } from "./demo-user.service.js";

/**
 * Prescriptions on file and their pharmacist verification.
 * In memory for the demo (resets when the server restarts); a real build keeps these in a database.
 */
const fresh = () => Object.entries(DEMO_USERS).flatMap(([userId, u]) =>
  u.prescriptions.map((r) => ({ ...r, userId, productIds: [...r.productIds], verification: r.verification && { ...r.verification } })));
const records = fresh();

/** Demo only: put the prescriptions back to how they started (so the demo can be shown again). */
export function resetRecords() {
  records.splice(0, records.length, ...fresh());
}

export const todayIso = () => new Date().toISOString().slice(0, 10);

/**
 * The one shape used everywhere (customer profile, order lines, orders):
 * { required, status: "not_needed" | "verified" | "unverified" | "expired" | "missing",
 *   id, doctor, issuedOn, validUntil, verifiedBy, verifiedOn }
 */
function view(record) {
  const expired = record.validUntil < todayIso();
  return {
    required: true,
    status: expired ? "expired" : record.verification ? "verified" : "unverified",
    id: record.id,
    doctor: record.doctor,
    issuedOn: record.issuedOn,
    validUntil: record.validUntil,
    verifiedBy: record.verification?.by ?? null,
    verifiedOn: record.verification?.on ?? null,
  };
}

const RANK = { verified: 3, unverified: 2, expired: 1 };

/** The best prescription on file for a product: verified beats unverified beats expired, then the latest. */
export function prescriptionFor(product) {
  if (!product?.rx) return { required: false, status: "not_needed" };
  const views = records.filter((r) => r.userId === currentUserId() && r.productIds.includes(product.id)).map(view);
  if (!views.length) return { required: true, status: "missing" };
  views.sort((a, b) => RANK[b.status] - RANK[a.status] || b.validUntil.localeCompare(a.validUntil));
  return views[0];
}

export const recordById = (id) => records.find((r) => r.id === id) ?? null;
export const doseFor = (recordId, productId) => recordById(recordId)?.dose?.[productId] ?? null;

/** A pharmacist approved a prescription already on file. */
export function markVerified(recordId, { by, validUntil }) {
  const record = recordById(recordId);
  if (!record) return;
  record.verification = { by, on: todayIso() };
  if (validUntil) record.validUntil = validUntil;
}

/** A pharmacist approved an uploaded prescription: it now goes on file. */
export function addVerified({ productIds, validUntil, by, doctor, dose }) {
  const record = {
    userId: currentUserId(),
    id: `RX-${randomBytes(2).toString("hex").toUpperCase()}`,
    doctor: doctor || "Uploaded prescription",
    issuedOn: todayIso(),
    validUntil,
    productIds,
    dose: dose ?? {},
    verification: { by, on: todayIso() },
  };
  records.push(record);
  return record;
}
