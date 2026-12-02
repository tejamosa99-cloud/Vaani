import { LANGUAGES as ALL, languageInfo, normalizeLang } from "../../../shared/languages.js";

/**
 * The language picker: "Any language" (Gemini detects it) + India's 22 scheduled languages + English.
 * `code` is the short ISO code sent to the server; `bcp` is used only if the phone has to listen itself.
 */
const AUTO = { code: "auto", label: "Any language", native: "", bcp: null };
export const LANGUAGES = [AUTO, ...ALL.map((l) => ({ code: l.code, label: l.name, native: l.native, bcp: l.bcp, rtl: Boolean(l.rtl) }))];

/** Accepts "te", "te-IN" (older saved settings) or "auto". */
export const languageByCode = (code) => {
  const info = languageInfo(normalizeLang(code));
  return info ? LANGUAGES.find((l) => l.code === info.code) : AUTO;
};

// "Speak" in a few scripts, shown under the big mic so people see their language is welcome.
export const SPEAK_WORDS = ["बोलिए", "మాట్లాడండి", "பேசுங்கள்", "বলুন", "ಮಾತನಾಡಿ"];

export const MAX_RECORDING_MS = 20_000; // keeps requests short and cheap
export const MIN_RECORDING_MS = 800;
