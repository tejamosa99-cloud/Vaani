import { findRedFlag } from "./red-flags.js";
import { INTENTS } from "./schemas.js";
import { allProducts, getProduct } from "../services/catalog.service.js";
import { historyEntry } from "../services/customer.service.js";
import { normalizeLang } from "../../shared/languages.js";

const MAX_LINES = 8;
const clampQty = (n, fallback = 1) => Math.min(5, Math.max(1, Number.isInteger(n) && n >= 1 ? n : fallback));
const PRIORITY = { red_flag: 5, new_medicine: 4, expired_prescription: 3, reorder: 2, unclear: 1, out_of_scope: 0 };
const shortName = (p) => p.name.replace(/ (Tablet|mcg Tablet|Capsule)$/, "");

/** A clarification option must be a real product, otherwise it is dropped. */
function productForOption(option) {
  const o = String(option).toLowerCase().trim();
  return allProducts().find((p) => p.name.toLowerCase() === o || shortName(p).toLowerCase() === o || p.name.toLowerCase().startsWith(o)) ?? null;
}

/**
 * Code-side re-check of every AI answer. The AI is never trusted on its own:
 * whatever it says, these rules decide what the customer can order.
 * Returns the final order plus `checks` (plain-English notes on what the code changed).
 */
export function applyGuardrails(raw, { text, englishText }) {
  const checks = [];
  const order = {
    intent: INTENTS.includes(raw?.intent) ? raw.intent : "unclear",
    detected_language: normalizeLang(raw?.detected_language) ?? "other",
    english_translation: String(raw?.english_translation ?? "").slice(0, 400),
    matched_items: Array.isArray(raw?.matched_items) ? raw.matched_items : [],
    confidence: Math.min(1, Math.max(0, Number(raw?.confidence) || 0)),
    clarification_question: raw?.clarification_question ? String(raw.clarification_question).slice(0, 160) : null,
    clarification_options: [],
    reply_in_user_language: String(raw?.reply_in_user_language ?? "").slice(0, 200),
  };
  if (!INTENTS.includes(raw?.intent)) checks.push(`AI intent "${raw?.intent}" is not allowed: treated as unclear.`);

  // Answer buttons must be real products, and NEVER controlled ones: if the AI offers a controlled medicine
  // (e.g. "sleeping pills" -> two sleeping tablets), the request is about a controlled medicine.
  const optionProducts = (Array.isArray(raw?.clarification_options) ? raw.clarification_options : []).slice(0, 2).map(productForOption).filter(Boolean);
  const controlledOption = optionProducts.find((p) => p.controlled);
  if (controlledOption && !order.matched_items.length) {
    checks.push(`AI offered a controlled medicine (${controlledOption.name}) as a choice: treated as a controlled request.`);
    order.intent = "new_medicine";
    order.matched_items = [{ id: controlledOption.id, qty_strips: 1 }];
  }
  order.clarification_options = optionProducts.filter((p) => !p.controlled).map(shortName);

  const stop = (intent, note) => {
    if (note) checks.push(note);
    return { order: { ...order, intent, matched_items: [], clarification_question: null, clarification_options: [], reply_in_user_language: "" }, lines: [], problems: [], checks };
  };

  // 1. Red flags: checked in code on the customer's own words AND the English translation (covers all languages).
  const flag = findRedFlag(text, englishText, order.english_translation);
  if (flag || order.intent === "red_flag") {
    return stop("red_flag", flag && order.intent !== "red_flag" ? `Emergency words found ("${flag}"): order stopped by code.` : null);
  }
  // 2. Off-topic: the AI's words are never shown; the app uses a fixed reply.
  if (order.intent === "out_of_scope") return stop("out_of_scope", null);

  // 3. Every item is checked against the catalog and THIS customer's history.
  const seen = new Set();
  const lines = [];
  const problems = [];
  for (const item of order.matched_items) {
    const product = getProduct(item?.id);
    if (!product) { checks.push(`Unknown id "${item?.id}" removed.`); continue; }
    if (seen.has(product.id)) continue;
    seen.add(product.id);
    const past = historyEntry(product.id);
    if (product.controlled) problems.push({ product, reason: "controlled" });
    else if (past && ["expired", "missing"].includes(past.prescription.status)) problems.push({ product, reason: "expired", prescription: past.prescription });
    // Her regular medicine: verified ones go ahead; unverified ones go to a pharmacist on the Check step.
    else if (past) lines.push({ product, qtyStrips: clampQty(item.qty_strips, past.usualQtyStrips), prescription: past.prescription });
    // New product that needs NO prescription (Vicks, ORS, a BP machine...): fine to order.
    else if (!product.rx) lines.push({ product, qtyStrips: clampQty(item.qty_strips, 1), isNew: true, prescription: { required: false, status: "not_needed" } });
    // New PRESCRIPTION medicine: needs a prescription upload and a pharmacist, never a voice order.
    else problems.push({ product, reason: "not_in_history" });
  }
  if (lines.length > MAX_LINES) {
    checks.push(`More than ${MAX_LINES} items: kept the first ${MAX_LINES}.`);
    lines.length = MAX_LINES;
  }

  // 4. The intent follows from the checked items, not from the AI.
  let intent = order.intent;
  const worst = problems.some((p) => p.reason !== "expired") ? "new_medicine"
    : problems.length ? "expired_prescription"
    : lines.length ? "reorder" : null;
  if (worst && (intent !== "unclear" || problems.length) && PRIORITY[worst] !== PRIORITY[intent]) {
    checks.push(`AI said "${intent}", code checks say "${worst}".`);
    intent = worst;
  }
  if (intent === "reorder" && lines.length === 0) {
    checks.push("AI said reorder but no orderable product matched: asking a question instead.");
    intent = "unclear";
  }
  if (intent === "reorder" && order.confidence < 0.5) {
    checks.push(`Low confidence (${order.confidence}): asking the customer to choose.`);
    intent = "unclear";
    order.clarification_options = lines.slice(0, 2).map((l) => shortName(l.product));
    order.clarification_question = null;
  }

  return {
    order: { ...order, intent, matched_items: [...lines.map((l) => ({ id: l.product.id, qty_strips: l.qtyStrips })), ...problems.map((p) => ({ id: p.product.id, qty_strips: 1 }))] },
    lines: intent === "unclear" ? [] : lines,
    problems,
    checks,
  };
}
