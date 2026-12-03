/**
 * Seeded demo orders for the pharmacist view: first orders A1–A5 (full check) and reorders B1–B5 (quick check).
 * Everything here is made up: fictional clinics and doctors, "DEMO-" registration numbers, demo patients.
 * Dates are relative to the moment the demo is seeded, so "Day 62 of 90" stays true whenever it is shown.
 *
 * A field the AI read is { value, conf: "high" | "low" }. Low-confidence fields are highlighted for the pharmacist.
 */
import { localIso as iso } from "./logic.js";

export const PHARMACIST = { name: "Sunita R.", role: "Pharmacist (demo)", regNo: "DEMO-PH-20417" };

const DAY = 86_400_000;
const MIN = 60_000;
const hi = (value) => ({ value, conf: "high" });
const lo = (value) => ({ value, conf: "low" });
const med = (name, strength, dose, frequency, duration, low = []) => {
  const f = (k, v) => (low.includes(k) ? lo(v) : hi(v));
  return { name: f("name", name), strength: f("strength", strength), dose: f("dose", dose), frequency: f("frequency", frequency), duration: f("duration", duration) };
};

const PATIENTS = {
  lakshmi: { name: "Lakshmi garu", age: 64, lang: "te" },
  kamla: { name: "Kamla ji", age: 67, lang: "hi" },
  ramesh: { name: "Ramesh K.", age: 66, lang: "hi" },
  fatima: { name: "Fatima S.", age: 61, lang: "en" },
  joseph: { name: "Joseph D.", age: 70, lang: "en" },
};

/** Saved prescription records (already verified by a pharmacist) that the reorders are checked against. */
function seedRecords(now) {
  const rec = (id, patient, medicine, strength, dose, issuedDaysAgo, durationDays, verifiedDaysAgo) => ({
    id, patientName: PATIENTS[patient].name, medicine, strength, dose,
    doctor: "Dr. K. Srinivas (demo)", issuedOn: iso(now - issuedDaysAgo * DAY), durationDays,
    validUntil: iso(now + (durationDays - issuedDaysAgo) * DAY),
    verifiedBy: PHARMACIST.name, verifiedOn: iso(now - verifiedDaysAgo * DAY), source: "seed",
  });
  return [
    rec("RX-DEMO-1042", "lakshmi", "Telma 40", "40 mg", "1 tablet in the morning", 61, 90, 60),
    rec("RX-DEMO-0911", "lakshmi", "Thyronorm 50", "50 mcg", "1 tablet before breakfast", 200, 180, 199),
    rec("RX-DEMO-3307", "ramesh", "Telma 40", "40 mg", "1 tablet in the morning", 45, 180, 44),
    rec("RX-DEMO-2058", "kamla", "Amlong 5", "5 mg", "1 tablet in the morning", 40, 180, 39),
    rec("RX-DEMO-4120", "joseph", "Glycomet 500", "500 mg", "1 tablet after breakfast and 1 after dinner", 40, 180, 39),
  ];
}

function seedOrders(now) {
  const ago = (minutes) => now - minutes * MIN;
  const base = (id, kind, patient, minutesAgo, expected) => ({
    id, kind, scenario: id, live: false, isNew: false, createdAt: ago(minutesAgo),
    patient: { ...PATIENTS[patient] }, status: "pending", hold: null, outcome: null, expected,
    activity: [{ at: ago(minutesAgo), by: "Customer", action: kind === "first" ? "Sent a prescription photo and placed the order" : "Asked by voice, saw and heard the order, tapped Confirm" }],
  });

  return [
    // ---------- First orders: full check ----------
    {
      ...base("A1", "first", "ramesh", 4, "Clear printed prescription, everything read with high confidence: approve."),
      rx: {
        lang: "en", style: "printed", blur: false,
        clinic: { name: "Sunrise Family Clinic", tagline: "General medicine · Fictional clinic for demo" },
        fields: {
          doctorName: hi("Dr. A. Rao"), qualification: hi("MBBS, MD (General Medicine)"), regNo: hi("DEMO-12345"),
          clinicAddress: hi("12 Lake View Road, Visakhapatnam"), rxDate: hi(iso(now - 3 * DAY)),
          patientName: hi("Ramesh K."), patientAge: hi("66"),
        },
        medicines: [
          med("Telma 40", "40 mg", "1 tablet", "Once a day, morning", "90 days"),
          med("Glycomet 500", "500 mg", "1 tablet", "Twice a day, after food", "90 days"),
        ],
      },
      order: [{ name: "Telma 40", strength: "40 mg", qty: "2 strips" }, { name: "Glycomet 500", strength: "500 mg", qty: "3 strips" }],
    },
    {
      ...base("A2", "first", "kamla", 9, "Blurry photo, the dose cannot be read: put on hold, \"Dose not readable\"."),
      rx: {
        lang: "en", style: "printed", blur: true,
        // What is really written (the AI could not read the blurred part).
        slip: { age: "67", lines: ["Tab. Amlong 5 mg — 1 tablet once a day, morning — 30 days"] },
        clinic: { name: "Gomti Health Centre", tagline: "Physician & diabetologist · Fictional clinic for demo" },
        fields: {
          doctorName: hi("Dr. S. Mishra"), qualification: hi("MBBS, MD"), regNo: hi("DEMO-24680"),
          clinicAddress: hi("7 Station Road, Lucknow"), rxDate: hi(iso(now - 5 * DAY)),
          patientName: hi("Kamla"), patientAge: lo("67?"),
        },
        medicines: [med("Amlong 5", "5 mg", "? tablet", "Not readable", "30 days?", ["dose", "frequency", "duration"])],
      },
      order: [{ name: "Amlong 5", strength: "5 mg", qty: "2 strips" }],
    },
    {
      ...base("A3", "first", "fatima", 15, "No registration number on the prescription: put on hold, \"Registration number missing\"."),
      rx: {
        lang: "en", style: "printed", blur: false, noRegNo: true,
        clinic: { name: "Green Park Clinic", tagline: "Family physician · Fictional clinic for demo" },
        fields: {
          doctorName: hi("Dr. P. Nair"), qualification: hi("MBBS"), regNo: lo(""),
          clinicAddress: hi("4 Church Street, Kochi"), rxDate: hi(iso(now - 2 * DAY)),
          patientName: hi("Fatima S."), patientAge: hi("61"),
        },
        medicines: [med("Thyronorm 50", "50 mcg", "1 tablet", "Once a day, before breakfast", "180 days")],
      },
      order: [{ name: "Thyronorm 50", strength: "50 mcg", qty: "1 bottle" }],
    },
    {
      ...base("A4", "first", "joseph", 22, "The customer also ordered a medicine that is not on the prescription: flagged."),
      rx: {
        lang: "en", style: "printed", blur: false,
        clinic: { name: "St. Anne's Polyclinic", tagline: "Internal medicine · Fictional clinic for demo" },
        fields: {
          doctorName: hi("Dr. M. D'Souza"), qualification: hi("MBBS, DNB (Medicine)"), regNo: hi("DEMO-13579"),
          clinicAddress: hi("22 Beach Road, Panaji"), rxDate: hi(iso(now - 6 * DAY)),
          patientName: hi("Joseph D."), patientAge: hi("70"),
        },
        medicines: [med("Glycomet 500", "500 mg", "1 tablet", "Twice a day, after food", "180 days")],
      },
      order: [{ name: "Glycomet 500", strength: "500 mg", qty: "3 strips" }, { name: "Glycomet 1000", strength: "1000 mg", qty: "2 strips" }],
    },
    {
      ...base("A5", "first", "lakshmi", 31, "Handwritten prescription in Telugu: the AI's English translation is shown beside it."),
      rx: {
        lang: "te", style: "handwritten", blur: false,
        clinic: { name: "శ్రీ సాయి క్లినిక్", tagline: "Sri Sai Clinic · Fictional clinic for demo" },
        native: {
          doctor: "డా. కె. శ్రీనివాస్, ఎం.బి.బి.ఎస్.",
          address: "ద్వారకా నగర్, విశాఖపట్నం",
          patient: "లక్ష్మి, 64 సం.",
          lines: [
            { native: "టెల్మా 40 — రోజూ ఉదయం 1 మాత్ర — 3 నెలలు", english: "Telma 40 – 1 tablet every morning – 3 months" },
            { native: "గ్లైకోమెట్ 500 — ఉదయం 1, రాత్రి 1, భోజనం తర్వాత — 3 నెలలు", english: "Glycomet 500 – 1 in the morning, 1 at night, after food – 3 months" },
            { native: "ఉప్పు తగ్గించండి, రోజూ నడవండి", english: "Eat less salt, walk every day (advice, not a medicine)" },
          ],
        },
        fields: {
          doctorName: hi("Dr. K. Srinivas"), qualification: hi("MBBS"), regNo: hi("DEMO-67890"),
          clinicAddress: hi("Dwaraka Nagar, Visakhapatnam"), rxDate: lo(iso(now - 4 * DAY)),
          patientName: hi("Lakshmi"), patientAge: hi("64"),
        },
        medicines: [
          med("Telma 40", "40 mg", "1 tablet", "Once a day, morning", "90 days"),
          med("Glycomet 500", "500 mg", "1 tablet", "Twice a day, after food", "90 days", ["frequency"]),
        ],
      },
      order: [{ name: "Telma 40", strength: "40 mg", qty: "2 strips" }, { name: "Glycomet 500", strength: "500 mg", qty: "3 strips" }],
    },

    // ---------- Reorders: quick check ----------
    {
      ...base("B1", "reorder", "lakshmi", 2, "Same medicine and strength, day 62 of 90: all green, one-tap confirm."),
      voice: { native: "నా బీపీ మాత్రలు టెల్మా 40 మళ్ళీ పంపండి", english: "Send my BP tablets, Telma 40, again." },
      request: { name: "Telma 40", strength: "40 mg", qty: "2 strips" },
      inPastOrders: true, recordId: "RX-DEMO-1042", lastOrderedOn: iso(now - 26 * DAY), supplyDays: 30, controlled: false, confirmedSeenHeard: true,
    },
    {
      ...base("B2", "reorder", "lakshmi", 6, "The prescription's duration is over: red, she is asked to see her doctor."),
      voice: { native: "థైరాయిడ్ మాత్రలు థైరోనార్మ్ పంపండి", english: "Send my thyroid tablets, Thyronorm." },
      request: { name: "Thyronorm 50", strength: "50 mcg", qty: "1 bottle" },
      inPastOrders: true, recordId: "RX-DEMO-0911", lastOrderedOn: iso(now - 118 * DAY), supplyDays: 120, controlled: false, confirmedSeenHeard: true,
    },
    {
      ...base("B3", "reorder", "ramesh", 11, "Asked for 80 mg; the prescription says 40 mg: red, needs review."),
      voice: { native: "मुझे टेल्मा 80 की दो पत्ती भेज दो", english: "Send me two strips of Telma 80." },
      request: { name: "Telma 80", strength: "80 mg", qty: "2 strips" },
      inPastOrders: true, recordId: "RX-DEMO-3307", lastOrderedOn: iso(now - 27 * DAY), supplyDays: 30, controlled: false, confirmedSeenHeard: true,
    },
    {
      ...base("B4", "reorder", "kamla", 18, "A medicine that is not in her past orders: moved to a full check."),
      voice: { native: "थायरोनॉर्म 50 भी भेज देना", english: "Also send Thyronorm 50." },
      request: { name: "Thyronorm 50", strength: "50 mcg", qty: "1 bottle" },
      inPastOrders: false, recordId: null, lastOrderedOn: null, supplyDays: null, controlled: false, confirmedSeenHeard: true,
    },
    {
      ...base("B5", "reorder", "joseph", 27, "Last order 10 days ago with a 30-day supply: red, early refill."),
      voice: { native: "Please send my sugar tablets, Glycomet 500.", english: "Please send my sugar tablets, Glycomet 500." },
      request: { name: "Glycomet 500", strength: "500 mg", qty: "3 strips" },
      inPastOrders: true, recordId: "RX-DEMO-4120", lastOrderedOn: iso(now - 10 * DAY), supplyDays: 30, controlled: false, confirmedSeenHeard: true,
    },
  ];
}

/** A fresh demo: the seeded queue and records. */
export function seedState(now = Date.now()) {
  return { version: 1, seededAt: now, orders: seedOrders(now), records: seedRecords(now) };
}
