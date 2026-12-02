import { randomBytes } from "node:crypto";
import { AppError } from "../utils/app-error.js";
import { getProduct } from "./catalog.service.js";
import { getCustomerProfile, historyEntry } from "./customer.service.js";
import { prescriptionFor } from "./rx-records.service.js";

const DELIVERY_DAYS = 2;

/**
 * Final server-side check before an order is placed (demo: nothing is stored or charged).
 * Voice/typed orders may only contain the customer's past medicines with a valid prescription.
 * Prescription orders may contain new medicines.
 * Every prescription medicine needs a prescription that a pharmacist has VERIFIED and that has not expired.
 * Controlled medicines are never accepted.
 * Prescription PHOTOS ("Show the strip", source "scan_prescription"): the AI never approves a prescription, so
 * the order is accepted but held until a pharmacist checks the prescription ("Pharmacist check pending").
 */
export function placeOrder({ lines, source }) {
  if (!Array.isArray(lines) || lines.length === 0 || lines.length > 10) {
    throw new AppError("The order is empty.", { code: "ORDER_EMPTY", status: 400 });
  }
  const checkedBy = new Set();
  const fromRxPhoto = source === "scan_prescription";
  const items = lines.map(({ id, qtyStrips }) => {
    const product = getProduct(id);
    if (!product) throw new AppError("A medicine in this order was not found.", { code: "ORDER_INVALID", status: 400 });
    if (product.controlled) throw new AppError(`${product.name} cannot be ordered here. A pharmacist will call you.`, { code: "ORDER_CONTROLLED", status: 400 });
    if (source !== "prescription" && !fromRxPhoto) {
      const past = historyEntry(id);
      // New medicines are fine by voice only when they need no prescription.
      if (!past && product.rx) throw new AppError(`${product.name} is not in your past orders.`, { code: "ORDER_NOT_IN_HISTORY", status: 400 });
      if (past?.prescription.status === "expired") throw new AppError(`Your prescription for ${product.name} has expired.`, { code: "ORDER_RX_EXPIRED", status: 400 });
    }
    if (product.rx && !fromRxPhoto) {
      const rx = prescriptionFor(product);
      if (rx.status === "expired") throw new AppError(`Your prescription for ${product.name} has expired.`, { code: "ORDER_RX_EXPIRED", status: 400 });
      if (rx.status !== "verified") throw new AppError(`A pharmacist must check the prescription for ${product.name} first.`, { code: "ORDER_RX_UNVERIFIED", status: 400 });
      checkedBy.add(rx.verifiedBy);
    }
    const qty = Math.min(5, Math.max(1, Number.parseInt(qtyStrips, 10) || 1));
    return { id, name: product.name, qtyStrips: qty, lineTotal: Math.round(product.price * qty * 100) / 100 };
  });

  const total = Math.round(items.reduce((s, i) => s + i.lineTotal, 0));
  const delivery = new Date();
  delivery.setDate(delivery.getDate() + DELIVERY_DAYS);
  const deliveryDate = delivery.toISOString().slice(0, 10);
  const { customer } = getCustomerProfile();
  const weekday = delivery.toLocaleDateString("en-IN", { weekday: "long" });
  const names = items.map((i) => i.name.replace(/ (Tablet|mcg Tablet)$/, "")).join(" and ");

  return {
    orderId: `AG-${randomBytes(3).toString("hex").toUpperCase()}`,
    items,
    total,
    deliveryDate,
    payment: "pay_on_delivery",
    // Human in the loop: who verified the prescription(s) in this order (null if none were needed).
    pharmacistCheck: checkedBy.size ? { by: [...checkedBy] } : null,
    // Prescription photo: nothing ships until a pharmacist has checked it.
    pharmacistPending: fromRxPhoto,
    // Simulated message to the caregiver (nothing is actually sent).
    familyNotification: {
      to: customer.caregiver.name,
      relation: customer.caregiver.relation,
      message: `${customer.caregiver.callsHer} ordered ${names} – ₹${total.toLocaleString("en-IN")} – arriving ${weekday}`,
    },
  };
}
