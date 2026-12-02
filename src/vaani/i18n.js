/**
 * Fixed texts shown and spoken by the app, in any of India's 22 scheduled languages + English.
 * English sources and the hand-written Telugu/Hindi live in shared/texts.js. Other languages are fetched
 * from /api/texts (translated once by Gemini, cached on the server, reviewable). Until a language has
 * loaded, or if a text has no translation, the English text is shown, never a guess.
 */
import { useSyncExternalStore } from "react";
import { REVIEWED, SOURCE, fill } from "../../shared/texts.js";
import { LANGUAGES, languageInfo, normalizeLang } from "../../shared/languages.js";
import { api } from "../services/apiClient.js";
import { storage } from "../services/storage.js";

export const shortLang = normalizeLang;
export const langName = (code) => languageInfo(code)?.name ?? "";
export const langNative = (code) => languageInfo(code)?.native ?? "";
export const isRtl = (code) => Boolean(languageInfo(code)?.rtl);

// ---------- Text store (per language), shared by every component ----------
const store = new Map(Object.entries(REVIEWED).map(([lang, texts]) => [lang, { ...texts }]));
const asked = new Set(); // "lang|key" already requested (some keys may have no translation)
const listeners = new Set();
let version = 0;
const emit = () => { version += 1; listeners.forEach((l) => l()); };

/** Re-render when new texts arrive. */
export const useTexts = () => useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, () => version);

const productKeys = (ids) => ids.flatMap((id) => [`p:${id}:name`, `p:${id}:usedFor`]);

/** Make sure the fixed texts (and these products' names / "used for" lines) are loaded for `lang`. */
export async function loadTexts(lang, productIds = []) {
  const code = normalizeLang(lang);
  if (!code || code === "en") return;
  const have = store.get(code) ?? {};
  const keys = [...Object.keys(SOURCE), ...productKeys(productIds)].filter((k) => !(k in have) && !asked.has(`${code}|${k}`));
  if (!keys.length) return;
  keys.forEach((k) => asked.add(`${code}|${k}`));
  const CHUNK = 350; // the server takes up to 400 keys per request
  await Promise.all(Array.from({ length: Math.ceil(keys.length / CHUNK) }, async (_, i) => {
    const part = keys.slice(i * CHUNK, (i + 1) * CHUNK);
    try {
      const { texts } = await api("/texts", { method: "POST", json: { lang: code, keys: part } });
      store.set(code, { ...(store.get(code) ?? {}), ...texts });
      emit();
    } catch {
      part.forEach((k) => asked.delete(`${code}|${k}`)); // try again next time; English is shown meanwhile
    }
  }));
}

// ---------- The app's language (picked in the header) ----------
// The WHOLE customer app shows this one language. English until she picks one.
const APP_LANG_KEY = "aarogya.appLanguage";
let appLang = normalizeLang(storage.get(APP_LANG_KEY)) ?? "en";
const langListeners = new Set();
if (typeof document !== "undefined") document.documentElement.lang = appLang;
if (appLang !== "en") loadTexts(appLang);

export const getAppLang = () => appLang;

/** Change the whole app's language (also what she is expected to speak, until she changes that). */
export function setAppLang(code) {
  const next = normalizeLang(code) ?? "en";
  appLang = next;
  storage.set(APP_LANG_KEY, next);
  storage.set("vaani.language.v2", null); // the "I will speak in" choice follows the app language again
  document.documentElement.lang = next;
  loadTexts(next);
  langListeners.forEach((l) => l());
}

export const useAppLang = () => useSyncExternalStore((cb) => { langListeners.add(cb); return () => langListeners.delete(cb); }, () => appLang);

// ---------- First launch: has she chosen a language yet, and how? ----------
// Saved on the device; if storage is blocked, it is still kept here for this session.
const VOICE_KEY = "aarogya.chosenByVoice";
let langChoice = { chosen: storage.get(APP_LANG_KEY) != null, byVoice: storage.get(VOICE_KEY) === "1" };

/** The phone/browser language if the app has it (any of the 23), else English. */
export function deviceLang() {
  return normalizeLang(typeof navigator !== "undefined" ? navigator.language : "") ?? "en";
}

/** First-launch order: the phone's language, then Telugu, Hindi, English, then the rest. */
export function firstLaunchOrder() {
  const first = [...new Set([deviceLang(), "te", "hi", "en"])];
  return [...first.map(languageInfo), ...LANGUAGES.filter((l) => !first.includes(l.code))];
}

/** The first-launch choice (by tap, or by voice after she confirmed it). */
export function chooseFirstLanguage(code, { byVoice = false } = {}) {
  langChoice = { chosen: true, byVoice };
  storage.set(VOICE_KEY, byVoice ? "1" : null);
  setAppLang(code); // saves the language and notifies every screen
}

/** "Restart demo": forget the language choice, so the first-launch screen shows again. */
export function resetLanguageChoice() {
  langChoice = { chosen: false, byVoice: false };
  storage.set(VOICE_KEY, null);
  setAppLang("en");
  storage.set(APP_LANG_KEY, null);
}

export const useLangChoice = () => useSyncExternalStore((cb) => { langListeners.add(cb); return () => langListeners.delete(cb); }, () => langChoice);

/** u("key", vars) in the app's language (English until a translation arrives). Re-renders on change. */
export function useUi() {
  const lang = useAppLang();
  useTexts();
  const u = (key, vars) => t(key, lang, vars);
  u.lang = lang;
  return u;
}

/** The text in `lang` if we have it, else null (callers then show English only). */
export function tr(key, lang, vars) {
  const code = normalizeLang(lang);
  const text = code === "en" ? SOURCE[key] : store.get(code)?.[key];
  return text == null ? null : fill(text, vars);
}

/** The text in `lang`, falling back to English. */
export const t = (key, lang, vars) => tr(key, lang, vars) ?? fill(SOURCE[key] ?? "", vars);

/** True when this language has its own texts (not just English fallbacks). */
export const hasLanguage = (lang) => normalizeLang(lang) === "en" || Boolean(tr("orderPlaced", lang));

// ---------- Products ----------
const shortName = (product) => product.name.replace(/ (Tablet|mcg Tablet|Capsule)$/, "");

export const productName = (product, lang) => {
  const code = normalizeLang(lang);
  if (!code || code === "en") return shortName(product);
  return store.get(code)?.[`p:${product.id}:name`] ?? product.nameNative?.[code] ?? shortName(product);
};

export const usedFor = (product, lang) => {
  const code = normalizeLang(lang);
  if (!code || code === "en") return product.usedFor?.en ?? "";
  return store.get(code)?.[`p:${product.id}:usedFor`] ?? product.usedFor?.[code] ?? product.usedFor?.en ?? "";
};

/** Pack words. Syrups, drops and lotions come in bottles. */
const UNIT = { strip: "strip", bottle: "bottle", syrup: "bottle", drops: "bottle", lotion: "bottle", jar: "jar", tube: "tube", spray: "spray", sachet: "sachet", box: "box", pack: "pack" };
export const unitWord = (packType, qty, lang) => t(`unit.${UNIT[packType] ?? "pack"}.${qty === 1 ? "one" : "many"}`, lang);

/** Tablets (strip or bottle of tablets) vs. everything else. */
export const isTablets = (product) => Boolean(product.tabletsPerPack);

/** "1 strip = 15 tablets" or "1 jar = 50 ml" in the chosen language. */
export const packLabel = (product, lang) =>
  isTablets(product)
    ? t("packTablets", lang, { unit: unitWord(product.packType, 1, lang), n: product.tabletsPerPack })
    : t("packAmount", lang, { unit: unitWord(product.packType, 1, lang), amount: product.packAmount ?? product.packSize });

// ---------- Money and dates ----------
export const rupees = (n) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export function deliveryDate(daysAhead = 2) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

const dateIn = (isoDate, lang, options) => {
  const d = new Date(`${isoDate}T12:00:00`);
  try { return d.toLocaleDateString(`${normalizeLang(lang) ?? "en"}-IN`, options); } catch { return d.toLocaleDateString("en-IN", options); }
};
export const formatDay = (isoDate, lang) => dateIn(isoDate, lang, { weekday: "long", day: "numeric", month: "long" });
export const fullDate = (isoDate, lang) => dateIn(isoDate, lang, { day: "numeric", month: "long", year: "numeric" });

/** What the confirm screen reads aloud. Built only from catalog facts and fixed templates. */
export function spokenSummary(lines, { lang, total, date }) {
  const items = lines.map(({ product, qtyStrips: qty }) => t(isTablets(product) ? "speakTablets" : "speakOther", lang, {
    name: productName(product, lang),
    usedFor: usedFor(product, lang),
    qty,
    unit: unitWord(product.packType, qty, lang),
    n: product.tabletsPerPack,
  }));
  return [...items, t("speakEnd", lang, { total: Math.round(total), day: formatDay(date, lang) })].join(" ");
}
