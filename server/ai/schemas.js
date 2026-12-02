/** JSON Schemas for Gemini structured output (the supported subset: type, enum, min/max, maxItems, required). */
import { LANGUAGE_CODES } from "../../shared/languages.js";

export const INTENTS = ["reorder", "out_of_scope", "new_medicine", "red_flag", "unclear", "expired_prescription"];
const LANGS = [...LANGUAGE_CODES, "other"];

const orderProperties = (catalogIds) => ({
  intent: { type: "string", enum: INTENTS },
  detected_language: { type: "string", enum: LANGS, description: "Language code of what the customer said." },
  english_translation: { type: "string", description: "Faithful English translation of the customer's words." },
  matched_items: {
    type: "array",
    maxItems: 8,
    items: {
      type: "object",
      properties: {
        id: { type: "string", enum: catalogIds },
        qty_strips: { type: "integer", minimum: 1, maximum: 5, description: "Number of packs (strips, bottles, tubes...)." },
      },
      required: ["id", "qty_strips"],
    },
  },
  confidence: { type: "number", minimum: 0, maximum: 1 },
  clarification_question: { type: ["string", "null"] },
  clarification_options: { type: "array", maxItems: 2, items: { type: "string" } },
  reply_in_user_language: { type: "string" },
});
const ORDER_REQUIRED = ["intent", "detected_language", "english_translation", "matched_items", "confidence",
  "clarification_question", "clarification_options", "reply_in_user_language"];

/** /api/understand: typed text -> order. */
export const orderSchema = (catalogIds) => ({ type: "object", properties: orderProperties(catalogIds), required: ORDER_REQUIRED });

/** Voice step 1 (listening): what was said, nothing else. Language first, so the words follow its script. */
export const transcriptSchema = {
  type: "object",
  properties: {
    detected_language: { type: "string", enum: LANGS },
    transcript_native: { type: "string", description: "Exactly what was said, in the native script of detected_language." },
    translation_english: { type: "string" },
  },
  required: ["transcript_native", "translation_english", "detected_language"],
};

/** /api/prescription-order: photo/PDF -> medicines written on it, matched to the catalog. */
export const prescriptionSchema = (catalogIds) => ({
  type: "object",
  properties: {
    text_native: { type: "string", description: "The medicine lines as written, in the original language/script." },
    translation_english: { type: "string" },
    detected_language: { type: "string", enum: LANGS },
    items: {
      type: "array",
      maxItems: 10,
      items: {
        type: "object",
        properties: {
          name_as_written: { type: "string" },
          english_name: { type: "string" },
          strength: { type: ["string", "null"] },
          catalog_id: { type: "string", enum: [...catalogIds, "none"], description: "Catalog id with the SAME medicine and strength, else none." },
          match_confidence: { type: "number", minimum: 0, maximum: 1 },
          instructions_english: { type: ["string", "null"] },
          qty_strips: { type: "integer", minimum: 1, maximum: 5 },
        },
        required: ["name_as_written", "english_name", "strength", "catalog_id", "match_confidence", "instructions_english", "qty_strips"],
      },
    },
    unreadable: { type: "array", maxItems: 5, items: { type: "string" } },
    doctor_name: { type: ["string", "null"] },
    date_written: { type: ["string", "null"], description: "YYYY-MM-DD" },
  },
  required: ["text_native", "translation_english", "detected_language", "items", "unreadable", "doctor_name", "date_written"],
});

/** /api/texts: fixed English UI texts -> one language (done once per language, then cached). */
export const translationSchema = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: { key: { type: "string" }, text: { type: "string" } },
        required: ["key", "text"],
      },
    },
  },
  required: ["items"],
};

/** /api/scan: a photo of a strip, box, bottle or prescription -> what is written on it. Code decides the rest. */
export const SCAN_KINDS = ["strip", "box", "bottle", "prescription", "unclear"];
export const PHOTO_PROBLEMS = ["none", "blurry", "glare", "cut_off", "too_dark"];
export const scanSchema = (catalogIds) => ({
  type: "object",
  properties: {
    kind: { type: "string", enum: SCAN_KINDS },
    photo_quality: {
      type: "object",
      properties: {
        readable: { type: "boolean", description: "true only if the medicine name(s) can be read for certain." },
        problem: { type: "string", enum: PHOTO_PROBLEMS },
      },
      required: ["readable", "problem"],
    },
    items: {
      type: "array",
      maxItems: 8,
      items: {
        type: "object",
        properties: {
          text_on_pack: { type: "string", description: "The medicine name exactly as printed or written." },
          strength: { type: ["string", "null"], description: "Strength as printed, or null if not visible." },
          salt: { type: ["string", "null"] },
          candidate_ids: { type: "array", maxItems: 2, items: { type: "string", enum: catalogIds } },
          confidence: { type: "number", minimum: 0, maximum: 1 },
        },
        required: ["text_on_pack", "strength", "salt", "candidate_ids", "confidence"],
      },
    },
    prescription_checks: {
      type: "object",
      properties: {
        has_doctor_name: { type: "boolean" },
        has_registration_number: { type: "boolean" },
        has_date: { type: "boolean" },
        date_text: { type: "string", description: "The date as written, or empty." },
        looks_handwritten: { type: "boolean" },
        legible: { type: "boolean" },
      },
      required: ["has_doctor_name", "has_registration_number", "has_date", "date_text", "looks_handwritten", "legible"],
    },
    reply_in_user_language: { type: "string" },
  },
  required: ["kind", "photo_quality", "items", "prescription_checks", "reply_in_user_language"],
});
