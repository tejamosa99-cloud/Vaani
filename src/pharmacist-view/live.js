/**
 * Live orders: when the customer app places an order in this browser, it also lands in the pharmacist view's
 * demo queue (top of the right tab, tagged "New"). Only prescription medicines need a pharmacist.
 *  - Prescription photo orders -> "New prescriptions – full check", with what the AI read.
 *  - Everything else (voice, typed, "Order again", strip photo) -> "Reorders – quick check", one per medicine.
 * Demo only: a real build sends the order to the pharmacy's server.
 */
import { update } from "./store.js";

const DAY = 86_400_000;
// "Telma 40 Tablet" -> "Telma 40", "Thyronorm 50 mcg Tablet" -> "Thyronorm 50"
const shortName = (p) => p.name.replace(/\s*(mcg\s+)?(Tablet|Capsule|Syrup|Suspension)s?$/i, "").trim();
const strengthOf = (p) => {
  const m = String(p.generic ?? p.name).match(/(\d+(?:\.\d+)?)\s*(mg|mcg|g|ml)\b/i);
  return m ? `${m[1]} ${m[2].toLowerCase()}` : "";
};
const qtyText = (p, n) => {
  const unit = { bottle: "bottle", tube: "tube", box: "box" }[p.packType] ?? "strip";
  return `${n} ${unit}${n > 1 ? (unit === "box" ? "es" : "s") : ""}`;
};
const hi = (value) => ({ value: value ?? "", conf: value ? "high" : "low" });
const lo = (value) => ({ value: value ?? "", conf: "low" });
const id = () => `L-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 4).toUpperCase()}`;
const FIRST_SOURCES = new Set(["prescription", "scan_prescription"]);

/** A small JPEG copy of the prescription photo (the demo store has little room). */
async function smallPhoto(previewUrl) {
  if (!previewUrl) return null;
  try {
    const { toJpeg } = await import("../vaani/scan/resizeImage.js");
    const blob = await toJpeg(previewUrl, { maxSide: 1000, quality: 0.6 });
    return await new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => resolve(null); r.readAsDataURL(blob); });
  } catch { return null; }
}

export async function sendToPharmacist({ lines, source, result, upload, profile, appLang }) {
  if (!profile?.customer || !lines?.length) return;
  const now = Date.now();
  const lang = ["te", "hi", "en"].includes(appLang) ? appLang : profile.customer.preferredLanguage ?? "en";
  const patient = { name: profile.customer.name, age: profile.customer.age, lang };
  const received = (action) => [{ at: now, by: "Customer", action }];
  const base = { live: true, isNew: true, createdAt: now, patient, status: "pending", hold: null, outcome: null, scenario: null, expected: null };

  if (FIRST_SOURCES.has(source)) {
    const image = await smallPhoto(upload?.previewUrl);
    const order = {
      ...base, id: id(), kind: "first",
      activity: received("Sent a prescription photo and placed the order"),
      rx: {
        lang: result?.language ?? "en", style: "photo", image,
        // The AI reads the doctor's name and the date; the other fields are left for the pharmacist.
        fields: {
          doctorName: hi(result?.doctorName), qualification: lo(""), regNo: lo(""), clinicAddress: lo(""),
          rxDate: hi(result?.dateWritten), patientName: lo(profile.customer.name), patientAge: lo(String(profile.customer.age ?? "")),
        },
        medicines: lines.filter((l) => l.product.rx).map((l) => ({
          name: { value: shortName(l.product), conf: l.needsCheck ? "low" : "high" },
          strength: { value: strengthOf(l.product), conf: l.needsCheck ? "low" : "high" },
          dose: hi(l.instructions), frequency: lo(""), duration: lo(""),
        })),
        translation: result?.language && result.language !== "en" && result.transcriptNative
          ? { native: result.transcriptNative, english: result.translationEnglish ?? "" } : null,
      },
      order: lines.map((l) => ({ name: shortName(l.product), strength: strengthOf(l.product), qty: qtyText(l.product, l.qtyStrips) })),
    };
    update((s) => ({ ...s, orders: [order, ...s.orders] }));
    return;
  }

  const history = profile.history ?? [];
  const newOrders = [];
  const newRecords = [];
  for (const line of lines) {
    const p = line.product;
    if (!p.rx) continue; // no prescription needed: nothing for the pharmacist to check
    const h = history.find((x) => x.productId === p.id || x.product?.id === p.id);
    const rx = h?.prescription;
    const recordKey = rx?.id ? `${rx.id}:${p.id}` : null;
    if (recordKey && rx.issuedOn && rx.validUntil) {
      newRecords.push({
        key: recordKey, id: rx.id, patientName: patient.name, medicine: shortName(p), strength: strengthOf(p),
        dose: line.instructions ?? "As on the prescription", doctor: rx.doctor ?? "On file",
        issuedOn: rx.issuedOn, validUntil: rx.validUntil,
        durationDays: Math.round((Date.parse(rx.validUntil) - Date.parse(rx.issuedOn)) / DAY),
        verifiedBy: rx.verifiedBy ?? "Pharmacist", verifiedOn: rx.verifiedOn ?? rx.issuedOn, source: "customer app",
      });
    }
    const perPack = p.tabletsPerPack;
    newOrders.push({
      ...base, id: id(), kind: "reorder", via: source,
      activity: received("Saw and heard the order, tapped Confirm"),
      voice: result?.transcriptNative ? { native: result.transcriptNative, english: result.translationEnglish ?? "" } : null,
      voiceLang: result?.language ?? lang,
      request: { name: shortName(p), strength: strengthOf(p), qty: qtyText(p, line.qtyStrips) },
      inPastOrders: Boolean(h),
      recordId: recordKey,
      lastOrderedOn: h?.lastOrdered ?? null,
      supplyDays: h && perPack && h.tabletsPerDay ? Math.round((h.usualQtyStrips * perPack) / h.tabletsPerDay) : null,
      controlled: Boolean(p.controlled),
      // The Confirm screen shows the order and reads it aloud before she taps Confirm.
      confirmedSeenHeard: true,
    });
  }
  if (!newOrders.length) return;
  update((s) => ({
    ...s,
    records: [...s.records.filter((r) => !newRecords.some((n) => n.key === r.key)), ...newRecords],
    orders: [...newOrders, ...s.orders],
  }));
}
