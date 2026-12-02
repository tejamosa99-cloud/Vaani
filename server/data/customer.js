/** FAKE demo customers, prescriptions and order history. No real personal data. */

/** The (fake) pharmacist on duty at the pharmacist desk. */
export const DEMO_PHARMACIST = { name: "Sunita R.", regNo: "AP-PH-20417 (demo)" };

/**
 * Prescriptions on file. `verification` is the human-in-the-loop step: a registered pharmacist
 * has checked the prescription (doctor, date, medicine, strength). Unverified prescriptions cannot be ordered
 * until a pharmacist checks them.
 *
 * Order history: `lastOrderedDaysAgo` keeps the demo current (the refill nudge needs recent dates);
 * `tabletsPerDay` is the dose, used only to estimate when a strip runs out.
 */
export const DEMO_USERS = {
  lakshmi: {
    customer: {
      id: "demo-lakshmi",
      name: "Lakshmi garu",
      nameNative: "లక్ష్మి గారు",
      age: 64,
      city: "Visakhapatnam",
      phone: "+91 90000 00000",
      preferredLanguage: "te",
      caregiver: { name: "Ravi", relation: "son", city: "Hyderabad", callsHer: "Amma" },
    },
    prescriptions: [
      {
        id: "RX-1042", doctor: "Dr. K. Srinivas, General Physician", issuedOn: "2026-06-01", validUntil: "2027-05-31",
        productIds: ["p016"], dose: { p016: "1 tablet in the morning" },
        verification: { by: "Sunita R.", on: "2026-06-02" },
      },
      {
        // New sugar prescription from her last doctor visit: uploaded by Ravi, not yet checked by a pharmacist.
        id: "RX-1187", doctor: "Dr. K. Srinivas, General Physician", issuedOn: "2026-11-28", validUntil: "2027-05-31",
        productIds: ["p011"], dose: { p011: "1 tablet after breakfast and 1 after dinner" },
        verification: null,
      },
      {
        id: "RX-0911", doctor: "Dr. P. Anuradha, Endocrinologist", issuedOn: "2026-03-30", validUntil: "2026-09-30",
        productIds: ["p018"], dose: { p018: "1 tablet before breakfast" },
        verification: { by: "Sunita R.", on: "2026-03-31" },
      },
    ],
    history: [
      { productId: "p016", lastOrderedDaysAgo: 25, usualQtyStrips: 2, tabletsPerDay: 1 }, // Telma 40: ~5 days left
      { productId: "p011", lastOrderedDaysAgo: 20, usualQtyStrips: 3, tabletsPerDay: 2 },
      { productId: "p001", lastOrderedDaysAgo: 51, usualQtyStrips: 1, tabletsPerDay: null }, // Dolo 650: only when needed
      { productId: "p018", lastOrderedDaysAgo: 104, usualQtyStrips: 1, tabletsPerDay: 1 },
    ],
  },
  kamla: {
    customer: {
      id: "demo-kamla",
      name: "Kamla ji",
      nameNative: "कमला जी",
      age: 67,
      city: "Lucknow",
      phone: "+91 90000 00001",
      preferredLanguage: "hi",
      caregiver: { name: "Amit", relation: "son", city: "Delhi", callsHer: "Amma" },
    },
    prescriptions: [
      {
        id: "RX-2051", doctor: "Dr. S. K. Mishra, Physician", issuedOn: "2026-08-10", validUntil: "2027-02-28",
        productIds: ["p058"], dose: { p058: "1 tablet in the morning" },
        verification: { by: "Sunita R.", on: "2026-08-11" },
      },
      {
        id: "RX-2058", doctor: "Dr. S. K. Mishra, Physician", issuedOn: "2026-08-10", validUntil: "2027-02-28",
        productIds: ["p011"], dose: { p011: "1 tablet after breakfast and 1 after dinner" },
        verification: { by: "Sunita R.", on: "2026-08-11" },
      },
    ],
    history: [
      { productId: "p058", lastOrderedDaysAgo: 24, usualQtyStrips: 2, tabletsPerDay: 1 }, // Amlong 5 (amlodipine): ~6 days left
      { productId: "p011", lastOrderedDaysAgo: 18, usualQtyStrips: 3, tabletsPerDay: 2 },
      { productId: "p009", lastOrderedDaysAgo: 16, usualQtyStrips: 2, tabletsPerDay: 1 }, // Shelcal 500: calcium, no prescription
    ],
  },
};

export const DEFAULT_DEMO_USER = "lakshmi";
