/**
 * Translate the app's fixed texts (and, with --products, every product name and "used for" line) into all
 * scheduled languages ahead of time, so no customer waits for a first-time translation.
 * Saved in server/data/translations/<lang>.json, where native speakers can review and correct them.
 * Hand-written Telugu and Hindi texts (shared/texts.js, shared/uiTexts.js) are kept; only the missing ones are translated.
 *
 *   node server/scripts/prefill-texts.mjs              fixed texts only (1 Gemini call per language)
 *   node server/scripts/prefill-texts.mjs --products   also all product names (about 6 calls per language)
 *   node server/scripts/prefill-texts.mjs ta bn         only these languages
 */
import { SOURCE } from "../../shared/texts.js";
import { LANGUAGE_CODES } from "../../shared/languages.js";
import { allProducts } from "../services/catalog.service.js";
import { getTexts } from "../services/texts.service.js";

const args = process.argv.slice(2);
const withProducts = args.includes("--products");
const only = args.filter((a) => !a.startsWith("--"));
const langs = (only.length ? only : LANGUAGE_CODES).filter((l) => l !== "en");
const keys = [...Object.keys(SOURCE), ...(withProducts ? allProducts().flatMap((p) => [`p:${p.id}:name`, `p:${p.id}:usedFor`]) : [])];
const PAUSE_MS = 5000; // stay under the free tier's requests-per-minute limit

for (const lang of langs) {
  const t = Date.now();
  const texts = await getTexts(lang, keys);
  const got = Object.keys(texts).length;
  console.log(`${lang}: ${got}/${keys.length} texts${got < keys.length ? " (rest shown in English; run again later)" : ""} · ${Date.now() - t} ms`);
  await new Promise((r) => setTimeout(r, PAUSE_MS));
}
