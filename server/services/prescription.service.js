import { shortLang } from "../utils/lang.js";
import { prescriptionPrompt } from "../ai/prompts.js";
import { prescriptionSchema } from "../ai/schemas.js";
import { generateJson } from "./gemini.client.js";
import { allProducts, getProduct } from "./catalog.service.js";
import { customerContext } from "./customer.service.js";

/** Photo/PDF -> medicines on it -> catalog lines. A pharmacist checks every prescription order. */
export async function readPrescription({ data, mimeType, language }) {
  const catalog = allProducts();
  const raw = await generateJson({
    systemInstruction: "You read doctors' prescriptions and list the medicines. Output only the JSON.",
    parts: [{ inlineData: { mimeType, data: data.toString("base64") } }, { text: prescriptionPrompt(shortLang(language) ?? "auto-detect", catalog) }],
    schema: prescriptionSchema(catalog.map((p) => p.id)),
  });

  const checks = [];
  const lines = [];
  const problems = [];
  const unreadable = [...(raw.unreadable ?? [])];
  for (const item of raw.items ?? []) {
    // The AI picks the catalog id; code checks it exists. Unsure matches are marked for the customer to check.
    const product = item.catalog_id && item.catalog_id !== "none" ? getProduct(item.catalog_id) : null;
    const hit = product ? { product, score: Number(item.match_confidence) >= 0.8 ? 1 : 0.7 } : null;
    if (!hit) { unreadable.push(item.name_as_written || item.english_name); checks.push(`"${item.english_name}" is not in the catalog.`); continue; }
    if (hit.product.controlled) { problems.push({ product: hit.product, reason: "controlled" }); continue; }
    if (lines.some((l) => l.product.id === hit.product.id)) continue;
    lines.push({
      product: hit.product,
      qtyStrips: Math.min(5, Math.max(1, item.qty_strips || 1)),
      instructions: item.instructions_english || null,
      spokenText: item.name_as_written,
      needsCheck: hit.score < 1,
      // A new prescription is never trusted on the AI's reading alone: a pharmacist verifies it first.
      prescription: hit.product.rx ? { required: true, status: "unverified", source: "upload" } : { required: false, status: "not_needed" },
    });
    if (hit.score < 1) checks.push(`"${item.english_name}" matched ${hit.product.name}, but the AI was not sure (handwriting or strength). Please check.`);
  }

  const intent = problems.length ? "new_medicine" : lines.length ? "reorder" : "unclear";
  return {
    source: "gemini",
    fromPrescription: true,
    language: shortLang(raw.detected_language) ?? customerContext().customer.preferredLanguage,
    transcriptNative: raw.text_native,
    translationEnglish: raw.translation_english,
    order: { intent, matched_items: lines.map((l) => ({ id: l.product.id, qty_strips: l.qtyStrips })), confidence: null },
    modelOrder: raw,
    checks,
    lines,
    problems,
    unreadable: unreadable.slice(0, 5),
    doctorName: raw.doctor_name ?? null,
    dateWritten: raw.date_written ?? null,
  };
}
