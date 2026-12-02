/**
 * USE_MOCK_AI=true: fixed "AI answers" for the 4 sample photos in /public/samples, so the demo works with no
 * Gemini key or quota. The same code-side checks run on these as on real answers.
 */
const noChecks = { has_doctor_name: false, has_registration_number: false, has_date: false, date_text: "", looks_handwritten: false, legible: false };

export const MOCK_SCANS = {
  telma: {
    kind: "strip",
    photo_quality: { readable: true, problem: "none" },
    items: [{ text_on_pack: "TELMA 40 / Telmisartan Tablets IP 40 mg", strength: "40 mg", salt: "Telmisartan", candidate_ids: ["p016"], confidence: 0.95 }],
    prescription_checks: noChecks,
    reply_in_user_language: "Telma 40",
  },
  glycomet: {
    kind: "strip",
    photo_quality: { readable: true, problem: "none" },
    items: [{ text_on_pack: "GLYCOMET", strength: null, salt: "Metformin Hydrochloride", candidate_ids: ["p011", "p017"], confidence: 0.6 }],
    prescription_checks: noChecks,
    reply_in_user_language: "Glycomet",
  },
  blurry: {
    kind: "strip",
    photo_quality: { readable: false, problem: "glare" },
    items: [],
    prescription_checks: noChecks,
    reply_in_user_language: "",
  },
  prescription: {
    kind: "prescription",
    photo_quality: { readable: true, problem: "none" },
    items: [
      { text_on_pack: "Tab. Telma 40", strength: "40 mg", salt: "Telmisartan", candidate_ids: ["p016"], confidence: 0.95 },
      { text_on_pack: "Tab. Dolo 650", strength: "650 mg", salt: "Paracetamol", candidate_ids: ["p001"], confidence: 0.95 },
    ],
    prescription_checks: { has_doctor_name: true, has_registration_number: true, has_date: true, date_text: "28/11/2026", looks_handwritten: false, legible: true },
    reply_in_user_language: "Telma 40, Dolo 650",
  },
  // Any other photo in mock mode.
  unknown: {
    kind: "unclear",
    photo_quality: { readable: false, problem: "blurry" },
    items: [],
    prescription_checks: noChecks,
    reply_in_user_language: "",
  },
};
