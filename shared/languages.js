/**
 * India's 22 scheduled languages + English. Used by the server (prompt + validation) and the app
 * (language picker, fonts, read-aloud). Gemini understands all of them; quality is best for the widely
 * spoken ones and lower for low-resource languages (e.g. Bodo, Santali, Dogri), so the customer
 * always sees the English meaning too and can correct it.
 *
 * code: ISO 639 code (used for lang="", Intl dates and speech voices)   bcp: tag for speech recognition
 */
export const LANGUAGES = [
  { code: "hi", bcp: "hi-IN", name: "Hindi", native: "हिन्दी", script: "Devanagari" },
  { code: "bn", bcp: "bn-IN", name: "Bengali", native: "বাংলা", script: "Bengali" },
  { code: "te", bcp: "te-IN", name: "Telugu", native: "తెలుగు", script: "Telugu" },
  { code: "mr", bcp: "mr-IN", name: "Marathi", native: "मराठी", script: "Devanagari" },
  { code: "ta", bcp: "ta-IN", name: "Tamil", native: "தமிழ்", script: "Tamil" },
  { code: "ur", bcp: "ur-IN", name: "Urdu", native: "اردو", script: "Arabic", rtl: true },
  { code: "gu", bcp: "gu-IN", name: "Gujarati", native: "ગુજરાતી", script: "Gujarati" },
  { code: "kn", bcp: "kn-IN", name: "Kannada", native: "ಕನ್ನಡ", script: "Kannada" },
  { code: "or", bcp: "or-IN", name: "Odia", native: "ଓଡ଼ିଆ", script: "Oriya" },
  { code: "ml", bcp: "ml-IN", name: "Malayalam", native: "മലയാളം", script: "Malayalam" },
  { code: "pa", bcp: "pa-IN", name: "Punjabi", native: "ਪੰਜਾਬੀ", script: "Gurmukhi" },
  { code: "as", bcp: "as-IN", name: "Assamese", native: "অসমীয়া", script: "Bengali" },
  { code: "mai", bcp: "mai-IN", name: "Maithili", native: "मैथिली", script: "Devanagari" },
  { code: "sat", bcp: "sat-IN", name: "Santali", native: "ᱥᱟᱱᱛᱟᱲᱤ", script: "Ol Chiki" },
  { code: "ks", bcp: "ks-IN", name: "Kashmiri", native: "کٲشُر", script: "Arabic", rtl: true },
  { code: "ne", bcp: "ne-IN", name: "Nepali", native: "नेपाली", script: "Devanagari" },
  { code: "kok", bcp: "kok-IN", name: "Konkani", native: "कोंकणी", script: "Devanagari" },
  { code: "sd", bcp: "sd-IN", name: "Sindhi", native: "سنڌي", script: "Arabic", rtl: true },
  { code: "doi", bcp: "doi-IN", name: "Dogri", native: "डोगरी", script: "Devanagari" },
  { code: "mni", bcp: "mni-IN", name: "Manipuri", native: "ꯃꯤꯇꯩꯂꯣꯟ", script: "Meetei Mayek" },
  { code: "brx", bcp: "brx-IN", name: "Bodo", native: "बड़ो", script: "Devanagari" },
  { code: "sa", bcp: "sa-IN", name: "Sanskrit", native: "संस्कृतम्", script: "Devanagari" },
  { code: "en", bcp: "en-IN", name: "English", native: "English", script: "Latin" },
];

export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code);
const BY_CODE = new Map(LANGUAGES.map((l) => [l.code, l]));

/** "te-IN" / "TE" / "te" -> "te"; anything we don't support -> null. */
export function normalizeLang(code) {
  const base = String(code ?? "").trim().toLowerCase().split(/[-_]/)[0];
  return BY_CODE.has(base) ? base : null;
}

export const languageInfo = (code) => BY_CODE.get(normalizeLang(code)) ?? null;
export const languageName = (code) => languageInfo(code)?.name ?? "your language";

// ---------- Which script a piece of text is written in ----------
const SCRIPT_RANGES = [
  ["Devanagari", 0x0900, 0x097f], ["Bengali", 0x0980, 0x09ff], ["Gurmukhi", 0x0a00, 0x0a7f],
  ["Gujarati", 0x0a80, 0x0aff], ["Oriya", 0x0b00, 0x0b7f], ["Tamil", 0x0b80, 0x0bff],
  ["Telugu", 0x0c00, 0x0c7f], ["Kannada", 0x0c80, 0x0cff], ["Malayalam", 0x0d00, 0x0d7f],
  ["Arabic", 0x0600, 0x06ff], ["Arabic", 0x0750, 0x077f], ["Arabic", 0xfb50, 0xfdff], ["Arabic", 0xfe70, 0xfeff],
  ["Ol Chiki", 0x1c50, 0x1c7f], ["Meetei Mayek", 0xabc0, 0xabff],
];

/** The main non-Latin script of `text` ("Telugu", "Arabic"...), "Latin" if only Latin letters, else null. */
export function scriptOf(text) {
  const counts = new Map();
  let latin = 0;
  for (const ch of String(text ?? "")) {
    const c = ch.codePointAt(0);
    if ((c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a)) { latin += 1; continue; }
    const hit = SCRIPT_RANGES.find(([, lo, hi]) => c >= lo && c <= hi);
    if (hit) counts.set(hit[0], (counts.get(hit[0]) ?? 0) + 1);
  }
  // English brand names ("BP", "Dolo 650") are common inside any language, so any Indian script wins.
  const best = [...counts].sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : latin ? "Latin" : null;
}

/**
 * Make the language agree with the script the words are written in. A model can label Telugu words
 * "Urdu"; the script is a fact we can check. Scripts used by one language (Telugu, Tamil...) decide it;
 * shared scripts (Devanagari, Bengali, Arabic) keep the model's choice if it fits, else the preferred one.
 * preferred[0] is the language chosen in the app (if any).
 */
export function languageForScript(text, detected, preferred = []) {
  const script = scriptOf(text);
  const said = normalizeLang(detected);
  if (!script || script === "Latin") return said;
  if (said && languageInfo(said)?.script === script) return said;
  // The model's label matches the language chosen in the app, only the script is off: trust the label.
  if (said && said === normalizeLang(preferred[0])) return said;
  const fits = LANGUAGES.filter((l) => l.script === script).map((l) => l.code);
  return preferred.map(normalizeLang).find((p) => fits.includes(p)) ?? fits[0] ?? said;
}
