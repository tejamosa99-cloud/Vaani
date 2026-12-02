import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { REVIEWED, SOURCE, placeholders } from "../../shared/texts.js";
import { languageInfo, normalizeLang } from "../../shared/languages.js";
import { translationPrompt } from "../ai/prompts.js";
import { translationSchema } from "../ai/schemas.js";
import { AppError } from "../utils/app-error.js";
import { generateJson } from "./gemini.client.js";
import { getProduct } from "./catalog.service.js";

/**
 * Fixed texts in any of the 23 languages.
 * Order of trust: hand-written (shared/texts.js REVIEWED + catalog nameNative/usedFor) > cached translation
 * file (server/data/translations/<lang>.json, reviewable) > a new Gemini translation of the English text,
 * made ONCE, checked in code, then saved to that file. Never generated per request or per customer.
 */
const DIR = join(dirname(fileURLToPath(import.meta.url)), "../data/translations");
const BATCH = 60;
const cache = new Map(); // lang -> { key: text }
const queues = new Map(); // lang -> promise chain (one translation job per language at a time)

const shortName = (p) => p.name.replace(/ (Tablet|mcg Tablet|Capsule)$/, "");
const PRODUCT_KEY = /^p:(p\d{3}):(name|usedFor)$/;

export function englishFor(key) {
  if (Object.hasOwn(SOURCE, key)) return SOURCE[key];
  const m = PRODUCT_KEY.exec(key);
  const product = m && getProduct(m[1]);
  if (!product) return null;
  return m[2] === "name" ? shortName(product) : product.usedFor?.en ?? null;
}

function reviewedFor(lang, key) {
  if (REVIEWED[lang]?.[key]) return REVIEWED[lang][key];
  const m = PRODUCT_KEY.exec(key);
  const product = m && getProduct(m[1]);
  if (!product) return null;
  return m[2] === "name" ? product.nameNative?.[lang] ?? null : product.usedFor?.[lang] ?? null;
}

async function loadFile(lang) {
  if (cache.has(lang)) return cache.get(lang);
  let data = {};
  try { data = JSON.parse(await readFile(join(DIR, `${lang}.json`), "utf8")); } catch { /* not translated yet */ }
  cache.set(lang, data);
  return data;
}

let diskReadOnly = false;
async function saveFile(lang, data) {
  cache.set(lang, data);
  if (diskReadOnly) return;
  try {
    await mkdir(DIR, { recursive: true });
    const sorted = Object.fromEntries(Object.entries(data).sort(([a], [b]) => a.localeCompare(b)));
    await writeFile(join(DIR, `${lang}.json`), `${JSON.stringify(sorted, null, 2)}\n`);
  } catch (e) {
    // Vercel (serverless) has a read-only disk: keep new translations in memory only. Commit the files from
    // `npm run translate` instead, so the deployed app has them all.
    diskReadOnly = true;
    console.warn(`[texts] cannot save translations to disk (${e.code ?? e.message}); keeping them in memory`);
  }
}

/** Translate missing keys with Gemini, keep only answers whose {placeholders} survived. */
async function translate(lang, missing) {
  const info = languageInfo(lang);
  const data = await loadFile(lang);
  for (let i = 0; i < missing.length; i += BATCH) {
    const batch = missing.slice(i, i + BATCH);
    const out = await generateJson({
      systemInstruction: translationPrompt(info),
      parts: [{ text: JSON.stringify(Object.fromEntries(batch.map((k) => [k, englishFor(k)]))) }],
      schema: translationSchema,
      maxOutputTokens: 8192,
    });
    for (const { key, text } of out.items ?? []) {
      if (!batch.includes(key) || !text?.trim()) continue;
      if (placeholders(text).join() !== placeholders(englishFor(key)).join()) {
        console.warn(`[texts] ${lang} ${key}: placeholders changed, kept English`);
        continue;
      }
      data[key] = text.trim();
    }
    await saveFile(lang, data); // after every batch: a later rate limit does not lose this one
  }
}

/** { key: text } for the requested keys in `lang`. Keys without a translation are left out (the app shows English). */
export async function getTexts(lang, keys) {
  const code = normalizeLang(lang);
  if (!code) throw new AppError("Unknown language.", { code: "BAD_LANGUAGE", status: 400 });
  const wanted = [...new Set(keys)].filter((k) => englishFor(k) != null);
  if (code === "en") return {};

  const pick = async () => {
    const data = await loadFile(code);
    const texts = {};
    const missing = [];
    for (const k of wanted) {
      const t = reviewedFor(code, k) ?? data[k];
      if (t) texts[k] = t;
      else missing.push(k);
    }
    return { texts, missing };
  };

  let { texts, missing } = await pick();
  if (missing.length) {
    // One job per language at a time, so two phones asking for Tamil at once translate it only once.
    const job = (queues.get(code) ?? Promise.resolve()).then(async () => {
      const again = await pick();
      if (again.missing.length) await translate(code, again.missing);
    });
    queues.set(code, job.catch(() => {}));
    try {
      await job;
      ({ texts } = await pick());
    } catch (e) {
      console.warn(`[texts] ${code}: translation failed (${e.code ?? e.message}); showing English`);
    }
  }
  return texts;
}
