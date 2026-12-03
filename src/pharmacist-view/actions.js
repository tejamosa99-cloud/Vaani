/**
 * The pharmacist's actions. These are the ONLY ways an order is approved, held or confirmed:
 * the AI pre-checks never change an order by themselves. Each action writes a line to the order's activity log.
 */
import { PHARMACIST } from "./scenarios.js";
import { HOLD_REASONS, todayIso } from "./logic.js";
import { update, updateOrder } from "./store.js";

const log = (action, reason) => ({ at: Date.now(), by: PHARMACIST.name, action, ...(reason ? { reason } : {}) });

/**
 * First order: save the checked prescription (one record per medicine) with its "valid until" date.
 * `checked` = the fields and medicines as the pharmacist left them (edited where needed).
 */
export function approveFirst(order, { fields, medicines, validUntil }) {
  const issuedOn = fields.rxDate.value || todayIso();
  const days = Math.max(1, Math.round((Date.parse(validUntil) - Date.parse(issuedOn)) / 86_400_000));
  const records = medicines.map((m, i) => ({
    id: `RX-${order.id}${medicines.length > 1 ? `-${i + 1}` : ""}`,
    patientName: fields.patientName.value || order.patient.name,
    medicine: m.name.value,
    strength: m.strength.value,
    dose: [m.dose.value, m.frequency.value].filter(Boolean).join(", "),
    doctor: [fields.doctorName.value, fields.regNo.value && `Reg. ${fields.regNo.value}`].filter(Boolean).join(" · "),
    issuedOn,
    durationDays: days,
    validUntil,
    verifiedBy: PHARMACIST.name,
    verifiedOn: todayIso(),
    source: order.id,
  }));
  update((s) => ({
    ...s,
    records: [...s.records.filter((r) => r.source !== order.id), ...records],
    orders: s.orders.map((o) => (o.id === order.id ? {
      ...o,
      status: "approved",
      checked: { fields, medicines },
      savedRecords: records.map((r) => r.id),
      validUntil,
      outcome: { key: "approved", vars: {} },
      activity: [...o.activity, log(`Approved and saved prescription ${records.map((r) => r.id).join(", ")} (valid until ${validUntil})`)],
    } : o)),
  }));
  return records;
}

/** Put an order on hold for ONE fixed reason. The customer gets the fixed message for that reason. */
export function hold(order, reason, vars = {}) {
  updateOrder(order.id, (o) => ({
    ...o,
    status: "hold",
    hold: { reason },
    outcome: { key: reason, vars },
    activity: [...o.activity, log("Put on hold", HOLD_REASONS[reason])],
  }));
}

/** Reorder: every pre-check is green and the pharmacist confirms. */
export function confirmReorder(order, recordId) {
  updateOrder(order.id, (o) => ({
    ...o,
    status: "confirmed",
    outcome: { key: "confirmed", vars: {} },
    activity: [...o.activity, log(`Confirmed reorder against ${recordId}`)],
  }));
}

/** Reorder that cannot be a quick check (new or controlled medicine): it moves to the full-check tab. */
export function sendToFullCheck(order) {
  updateOrder(order.id, (o) => ({
    ...o,
    status: "hold",
    movedToFull: true,
    hold: { reason: "needRx" },
    outcome: { key: "needRx", vars: { name: o.request.name } },
    activity: [...o.activity, log("Sent to full check – waiting for the prescription photo", HOLD_REASONS.needRx)],
  }));
}

/** Opening a live order clears its "New" tag. */
export function markSeen(order) {
  if (order.isNew) updateOrder(order.id, (o) => ({ ...o, isNew: false }));
}
