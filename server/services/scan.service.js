/**
 * "Show the strip": a photo of a strip, box, bottle or prescription -> her medicine.
 *
 * Gemini only READS the photo (what is written, how sure it is). Everything after that is decided here, in
 * code: candidate ids must exist, her own past orders are matched first (exact, then fuzzy on normalised
 * names, so "TELMA-40" = "Telma 40"), then the catalogue, and fixed thresholds decide what she sees:
 *   not readable          -> retake (tips)            one clear match >= 0.85 -> Check screen
 *   two matches / 0.5-0.85 -> "Which one is yours?"   < 0.5 or nothing        -> "We couldn't find this medicine"
 *   prescription          -> cards (pharmacist checks before shipping), unreadable lines greyed out
 * The photo is processed in memory only and never stored or logged.
 */
import { env } from "../config/env.js";
import { normalizeLang } from "../../shared/languages.js";
import { scanPrompt } from "../ai/prompts.js";
import { PHOTO_PROBLEMS, SCAN_KINDS, scanSchema } from "../ai/schemas.js";
import { applyGuardrails } from "../ai/guardrails.js";
import { generateJson } from "./gemini.client.js";
import { allProducts, getProduct } from "./catalog.service.js";
import { customerContext, historyEntry } from "./customer.service.js";
import { MOCK_SCANS } from "../data/mock-scans.js";

export const CLEAR_MATCH = 0.85;
export const MAYBE_MATCH = 0.5;
const RX_MAX_AGE_DAYS = 183; // about 6 months
const SCAN_TIMEOUT_MS = 25_000; // reading a photo takes longer than reading text

// ---------- Name matching (code, not AI) ----------
const norm = (s) => String(s ?? "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
const shortName = (p) => p.name.replace(/ (Tablet|mcg Tablet|Capsule)$/, "");
const brandOf = (p) => norm(shortName(p).split(/\s+/)[0]); // "Telma 40" -> "telma", "Telma-H" -> "telmah"
const numbers = (s) => String(s ?? "").match(/\d+(?:\.\d+)?/g) ?? [];
const strengthsOf = (p) => new Set(numbers(`${shortName(p)} ${p.generic}`));
const tokens = (s) => String(s ?? "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

function editDistance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cur = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
  }
  return row[b.length];
}

/** "500 mg" -> "500 mg"; used to show strength in large text. */
export function strengthLabel(p) {
  const m = `${p.generic} ${shortName(p)}`.match(/(\d+(?:\.\d+)?)\s*(mg|mcg|ml|g|%|iu)\b/i);
  if (m) return `${m[1]} ${m[2].toLowerCase()}`;
  const n = numbers(shortName(p))[0];
  return n ?? null;
}

/** How the name and strength on the pack compare with one product. */
function compare(p, item) {
  const text = `${item.text_on_pack ?? ""} ${item.strength ?? ""}`;
  const seen = new Set(numbers(text));
  const strength = seen.size === 0 ? "unknown" : [...strengthsOf(p)].some((n) => seen.has(n)) ? "same" : "different";
  const full = norm(shortName(p));
  const fullName = full.length >= 5 && norm(text).includes(full);
  const brand = brandOf(p);
  const words = tokens(text);
  const exactBrand = fullName || words.some((w) => w === brand || (w.startsWith(brand) && /^\d/.test(w.slice(brand.length))));
  const nearBrand = !exactBrand && brand.length >= 4 && words.some((w) => {
    const word = w.replace(/\d+$/, "");
    return word.length >= 4 && editDistance(word, brand) <= (brand.length >= 7 ? 2 : 1);
  });
  const salt = norm(item.salt);
  const sameSalt = salt.length >= 5 && norm(p.generic).startsWith(salt.slice(0, 8));
  return { strength, fullName, exactBrand, nearBrand, sameSalt };
}

/**
 * How well one product matches what is written on the pack (0-1).
 *   1.0  full name incl. strength ("TELMA 40", "TELMA-40", "Glycomet 500")
 *   0.95 brand + the same strength written elsewhere on the pack
 *   0.75 brand one letter off (glare, print) + same strength
 *   0.6  brand only, strength not visible (could be 500 or 1000)
 *   0.6  generic name + same strength, no brand: ONLY for her own medicines (a different brand with the same
 *        salt would be a substitution, e.g. Calpol 500 for a "DOLO 500" strip)
 *   0    strength on the pack differs, or no match
 */
function nameScore(p, item, { mine = false } = {}) {
  const c = compare(p, item);
  if (c.strength === "different") return 0;
  if (c.fullName) return 1;
  if (c.exactBrand) return c.strength === "same" ? 0.95 : 0.6;
  if (c.nearBrand) return c.strength === "same" ? 0.75 : 0.5;
  if (mine && c.sameSalt && c.strength === "same") return 0.6;
  return 0;
}

const ranked = (products, item, mine, allowSalt = mine) =>
  products.map((product) => ({ product, score: nameScore(product, item, { mine: allowSalt }), mine }))
    .filter((c) => c.score >= MAYBE_MATCH)
    .sort((a, b) => b.score - a.score);

/**
 * Candidates for one item: her medicines first, then the catalogue.
 * The AI's ids are never offered on their own: a product is offered only if the name on the pack supports it.
 * Also returns `otherStrengths`: same brand, but a strength we don't sell (a "DOLO 500" strip, we sell Dolo 650).
 */
function matchItem(item, context, notes) {
  const mineIds = new Set(context.history.map((h) => h.product.id));
  // The generic name only counts when the pack shows no brand we know ("Telmisartan Tablets IP 40 mg").
  // A "CALPOL 650" strip must never become her Dolo 650 just because both are paracetamol 650.
  const brandOnPack = allProducts().some((p) => compare(p, item).exactBrand);
  const mine = ranked(context.history.map((h) => h.product), item, true, !brandOnPack);
  const others = ranked(allProducts().filter((p) => !mineIds.has(p.id)), item, false);
  const label = item.text_on_pack || "(nothing)";

  const aiIds = (Array.isArray(item.candidate_ids) ? item.candidate_ids : []).filter((id) => {
    if (getProduct(id)) return true;
    notes.push(`AI suggested unknown id "${id}": removed.`);
    return false;
  });
  const aiConfidence = Math.min(1, Math.max(0, Number(item.confidence) || 0));

  // Her medicines first: one exact match among them wins over the catalogue. Otherwise both lists together,
  // hers ahead on equal scores.
  const herExact = mine[0]?.score >= 0.95 && !(mine[1]?.score >= 0.95);
  const pool = herExact ? [mine[0]] : [...mine, ...others].sort((a, b) => b.score - a.score || Number(b.mine) - Number(a.mine));
  const unsupported = aiIds.filter((id) => !pool.some((c) => c.product.id === id));
  if (unsupported.length) notes.push(`AI suggested ${unsupported.map((id) => getProduct(id).name).join(", ")}, but the name on the pack does not match: not offered.`);

  let candidates = [];
  let confidence = 0;
  if (!pool.length) {
    notes.push(`"${label}" matched no product we sell.`);
  } else {
    const best = pool[0];
    notes.push(`"${label}" matched in code: ${pool.slice(0, 2).map((c) => `${c.product.name} (${c.score}${c.mine ? ", her medicine" : ""})`).join(", ")}.`);
    if (best.score >= 0.95 && !(pool[1]?.score >= 0.95)) {
      // One clear name match (a generic-name or brand-only match does not compete with a full printed name).
      // The AI must agree; its confidence says how sure it was of what it read.
      candidates = [best];
      const aiId = aiIds[0];
      confidence = !aiId ? 0.9 : aiId === best.product.id ? aiConfidence : Math.min(aiConfidence, 0.7);
      if (aiId && aiId !== best.product.id) notes.push(`AI suggested ${getProduct(aiId).name}, the pack says ${best.product.name}: asking her to confirm.`);
    } else {
      // Brand without a visible strength, a near-miss spelling, or the salt of her own medicine: never clear.
      candidates = pool.slice(0, 2);
      confidence = Math.min(best.score, aiConfidence || best.score, 0.8);
    }
  }

  // Same brand, strength we don't sell: shown to her, never swapped in (a strength change needs a pharmacist).
  const otherStrengths = candidates.length ? [] : allProducts()
    .filter((p) => !p.controlled && compare(p, item).exactBrand && compare(p, item).strength === "different")
    .slice(0, 2)
    .map((p) => ({ product: p, strength: strengthLabel(p), mine: mineIds.has(p.id) }));
  if (otherStrengths.length) notes.push(`Same brand, different strength: we sell ${otherStrengths.map((o) => o.product.name).join(", ")}. Not offered as a choice.`);

  return { candidates: candidates.slice(0, 2), confidence: Math.round(confidence * 100) / 100, otherStrengths };
}

// ---------- Strength we don't sell: can she order the strength we have? (code, not AI) ----------
// The dose matters for these, so a pharmacist must agree before the strength changes.
const DOSE_SENSITIVE_CATEGORIES = new Set(["Blood Pressure", "Diabetes", "Thyroid", "Heart & Cholesterol", "Antibiotics", "Child Care", "Sleep"]);

/**
 * "low": no prescription needed and not in a dose-sensitive area (e.g. Dolo 500 -> Dolo 650): she is cautioned
 *        and may order the other strength, or ask a pharmacist.
 * "high": a prescription medicine (the doctor set the dose) or a dose-sensitive area (BP, sugar, thyroid,
 *        heart, antibiotics, children, sleep): only a pharmacist can change the strength.
 */
export function strengthChangeRisk(product) {
  if (product.controlled) return { level: "high", reason: "controlled" };
  if (product.rx) return { level: "high", reason: "prescription" };
  if (DOSE_SENSITIVE_CATEGORIES.has(product.category)) return { level: "high", reason: "dose_sensitive" };
  return { level: "low", reason: null };
}

/** "500 mg" from what was printed on her pack, for the caution line. */
const shownStrength = (item) => {
  const m = `${item.strength ?? ""} ${item.text_on_pack ?? ""}`.match(/(\d+(?:\.\d+)?)\s*(mg|mcg|ml|g|%|iu)?/i);
  return m ? `${m[1]}${m[2] ? ` ${m[2].toLowerCase()}` : ""}` : null;
};

// ---------- Prescription date (code, not AI) ----------
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export function parseWrittenDate(text) {
  const s = String(text ?? "").trim().toLowerCase();
  if (!s) return null;
  const year = (y) => (y.length === 2 ? 2000 + Number(y) : Number(y));
  let m = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  let d = m ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) : null;
  if (!d && (m = s.match(/(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{2,4})/))) d = new Date(Date.UTC(year(m[3]), Number(m[2]) - 1, Number(m[1])));
  if (!d && (m = s.match(/(\d{1,2})(?:st|nd|rd|th)?[\s-]+([a-z]{3})[a-z]*[\s,-]+(\d{2,4})/))) {
    const mo = MONTHS.indexOf(m[2]);
    if (mo >= 0) d = new Date(Date.UTC(year(m[3]), mo, Number(m[1])));
  }
  if (!d && (m = s.match(/([a-z]{3})[a-z]*\s+(\d{1,2}),?\s+(\d{2,4})/))) {
    const mo = MONTHS.indexOf(m[1]);
    if (mo >= 0) d = new Date(Date.UTC(year(m[3]), mo, Number(m[2])));
  }
  return d && !Number.isNaN(d.getTime()) ? d : null;
}

function doctorCheck(checks) {
  const reasons = [];
  if (!checks?.has_registration_number) reasons.push("No doctor's registration number");
  const date = parseWrittenDate(checks?.date_text);
  if (!checks?.has_date || !date) reasons.push("No date we could read");
  else if ((Date.now() - date.getTime()) / 86_400_000 > RX_MAX_AGE_DAYS) reasons.push("Older than 6 months");
  return { needed: reasons.length > 0, reasons, date: date ? date.toISOString().slice(0, 10) : null };
}

// ---------- Building the order (reuses the voice order rules) ----------
const headline = (text) => String(text ?? "").split(/\s*[/\n|]\s*/)[0].replace(/^(tab|cap|syp)\.?\s+/i, "").trim().toUpperCase();

/** One product she showed (or chose) -> the same checked order as a voice request for it. */
function orderFor(product, { kind, item, language, confidence, strengthChanged = null }) {
  const checked = applyGuardrails({
    intent: "reorder", detected_language: language, english_translation: "", confidence,
    matched_items: [{ id: product.id, qty_strips: 0 }], // 0 = her usual quantity
    clarification_question: null, clarification_options: [], reply_in_user_language: "",
  }, { text: "", englishText: "" });
  const scanNote = { kind, read: headline(item.text_on_pack), packText: item.text_on_pack, strengthChanged };
  return { order: checked.order, lines: checked.lines.map((l) => ({ ...l, scanNote })), problems: checked.problems, checks: checked.checks };
}

function clean(raw) {
  const quality = raw?.photo_quality ?? {};
  return {
    kind: SCAN_KINDS.includes(raw?.kind) ? raw.kind : "unclear",
    readable: quality.readable === true,
    problem: PHOTO_PROBLEMS.includes(quality.problem) && quality.problem !== "none" ? quality.problem : null,
    items: (Array.isArray(raw?.items) ? raw.items : []).slice(0, 8).filter((i) => String(i?.text_on_pack ?? "").trim()),
  };
}

/** The code-side decision on what the AI read. Exported for tests. */
export function decideScan(raw, { language, source = "gemini" } = {}) {
  const context = customerContext();
  const lang = normalizeLang(language) ?? context.customer.preferredLanguage;
  const notes = [];
  const scan = clean(raw);
  const base = {
    source,
    fromScan: true,
    language: lang,
    // What was read, e.g. "Telma 40 · Dolo 650" (the strength only when the name does not already show it).
    transcriptNative: scan.items.map((i) => (i.strength && !numbers(i.text_on_pack).some((n) => numbers(i.strength).includes(n)) ? `${i.text_on_pack} ${i.strength}` : i.text_on_pack)).join(" · ") || null,
    translationEnglish: null,
    modelOrder: raw,
  };
  const out = (outcome, rest) => ({
    ...base,
    order: { intent: "unclear", matched_items: [], confidence: null, reply_in_user_language: "" },
    lines: [],
    problems: [],
    ...rest,
    checks: [...notes, ...(rest.checks ?? [])],
    scan: { kind: scan.kind, outcome, problem: scan.problem, read: scan.items.map((i) => i.text_on_pack), ...(rest.scan ?? {}) },
  });

  if (!scan.readable) {
    notes.push(`Photo not readable (${scan.problem ?? "unclear"}): asking for a new photo.`);
    return out("retake", { scan: { problem: scan.problem ?? "blurry" } });
  }

  if (scan.kind === "prescription") {
    const lines = [];
    const problems = [];
    const unreadable = [];
    for (const item of scan.items) {
      const { candidates, confidence, otherStrengths } = matchItem(item, context, notes);
      const product = candidates.length === 1 && confidence >= CLEAR_MATCH ? candidates[0].product : null;
      if (!product) {
        unreadable.push({ text: item.text_on_pack, strength: item.strength, weHave: otherStrengths.map((o) => shortName(o.product)) });
        continue;
      }
      if (lines.some((l) => l.product.id === product.id)) continue;
      // Never added from a photo: a pharmacist calls her.
      if (product.controlled) { problems.push({ product, reason: "controlled" }); notes.push(`${product.name} is a controlled medicine: not added.`); continue; }
      const past = historyEntry(product.id);
      lines.push({
        product,
        qtyStrips: past?.usualQtyStrips ?? 1,
        // The AI never approves a prescription: a pharmacist checks it before the order ships.
        prescription: product.rx ? { required: true, status: "pending_check", source: "scan" } : { required: false, status: "not_needed" },
        scanNote: { kind: "prescription", read: headline(item.text_on_pack), packText: item.text_on_pack },
      });
    }
    if (!lines.length && !problems.length) {
      notes.push("No medicine on the prescription could be matched clearly.");
      return out("not_found", { scan: { unreadable } });
    }
    const intent = problems.length ? "new_medicine" : "reorder";
    return out("prescription", {
      fromPrescription: true,
      order: { intent, matched_items: [...lines, ...problems].map((l) => ({ id: l.product.id, qty_strips: l.qtyStrips ?? 1 })), confidence: null, reply_in_user_language: "" },
      lines,
      problems,
      scan: { unreadable, doctorCheck: doctorCheck(raw?.prescription_checks) },
    });
  }

  // Strip, box or bottle: one medicine.
  const item = scan.items[0];
  if (!item) {
    notes.push("No medicine name on the photo.");
    return out("not_found", {});
  }
  if (scan.items.length > 1) notes.push(`More than one medicine on the photo: using the first ("${item.text_on_pack}").`);
  const { candidates, confidence, otherStrengths } = matchItem(item, context, notes);
  const kind = scan.kind === "unclear" ? "strip" : scan.kind;
  const read = headline(item.text_on_pack);

  if (!candidates.length || confidence < MAYBE_MATCH) {
    if (candidates.length) notes.push(`Confidence ${confidence} is below ${MAYBE_MATCH}: not guessing.`);
    const from = shownStrength(item);
    const others = otherStrengths.map((o) => {
      const risk = strengthChangeRisk(o.product);
      notes.push(`${o.product.name}: strength change is ${risk.level} risk${risk.reason ? ` (${risk.reason})` : ""}: ${risk.level === "low" ? "she may order it after a caution" : "pharmacist only"}.`);
      return {
        ...o,
        risk: risk.level,
        riskReason: risk.reason,
        from,
        // Low risk: what "Order this strength" leads to, checked by the same rules as a voice order.
        result: risk.level === "low"
          ? orderFor(o.product, { kind, item, language: lang, confidence: 1, strengthChanged: { from, to: o.strength } })
          : null,
      };
    });
    return out("not_found", { scan: { kind, readText: read, otherStrengths: others } });
  }
  if (candidates.length === 1 && confidence >= CLEAR_MATCH) {
    notes.push(`One clear match (confidence ${confidence} >= ${CLEAR_MATCH}).`);
    const checked = orderFor(candidates[0].product, { kind, item, language: lang, confidence });
    return out("match", { ...checked, checks: checked.checks, scan: { kind, readText: read } });
  }
  notes.push(`${candidates.length === 2 ? "Two possible matches" : `Confidence ${confidence} is below ${CLEAR_MATCH}`}: asking "Which one is yours?".`);
  return out("choose", {
    scan: {
      kind,
      readText: read,
      // What happens for each choice is decided now, by the same rules ("This one" just shows it).
      choices: candidates.map((c) => ({
        product: c.product,
        strength: strengthLabel(c.product),
        mine: c.mine,
        result: orderFor(c.product, { kind, item, language: lang, confidence: 1 }),
      })),
    },
  });
}

/** POST /api/scan. `sample` names a demo photo (used only when USE_MOCK_AI=true). */
export async function scanPhoto({ data, mimeType, language, sample }) {
  if (env.useMockAi) return decideScan((Object.hasOwn(MOCK_SCANS, sample ?? "") ? MOCK_SCANS[sample] : MOCK_SCANS.unknown), { language, source: "mock" });
  const context = customerContext();
  const lang = normalizeLang(language) ?? context.customer.preferredLanguage;
  const raw = await generateJson({
    systemInstruction: "You read medicine packs and prescriptions from photos. Output only the JSON.",
    parts: [{ inlineData: { mimeType, data: data.toString("base64") } }, { text: scanPrompt({ ...context, catalog: allProducts(), lang }) }],
    schema: scanSchema(context.catalogIds),
    timeoutMs: SCAN_TIMEOUT_MS,
  });
  return decideScan(raw, { language: lang });
}
