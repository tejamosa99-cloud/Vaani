import { api } from "../../services/apiClient.js";

const hint = (language) => (language && language !== "auto" ? language : undefined);

export const getCustomer = () => api("/customer");
export const health = () => api("/health");

/** Voice: ONE Gemini call listens, writes down the words, translates them and picks the products. */
export function voiceOrder(blob, language, durationMs) {
  const form = new FormData();
  if (durationMs) form.append("durationMs", String(Math.round(durationMs)));
  form.append("audio", blob, `request.${blob.type.includes("mp4") ? "m4a" : "webm"}`);
  if (hint(language)) form.append("language", hint(language));
  return api("/voice-order", { method: "POST", body: form });
}

/** Typed text and samples: text -> checked order (same shape as voiceOrder). */
export const understand = (text, language) =>
  api("/understand", { method: "POST", json: { text, language: hint(language) } });

export function readPrescription(file, language) {
  const form = new FormData();
  form.append("prescription", file, file.name || "prescription");
  if (hint(language)) form.append("language", hint(language));
  return api("/prescription-order", { method: "POST", body: form });
}

/** "Show the strip": a resized JPEG -> what is on it, matched to her medicines (decided in code). */
export function scan(blob, { language, sample } = {}) {
  const form = new FormData();
  form.append("image", blob, "photo.jpg");
  if (hint(language)) form.append("language", hint(language));
  if (sample) form.append("sample", sample);
  return api("/scan", { method: "POST", body: form });
}

export const placeOrder = (lines, source) =>
  api("/orders", { method: "POST", json: { source, lines: lines.map((l) => ({ id: l.product.id, qtyStrips: l.qtyStrips })) } });

// ---- Human in the loop: a pharmacist verifies the prescription ----

/** Sends the order (and, for uploads, the prescription file) to the pharmacist desk. */
export function requestVerification({ lines, source, file, ai, recheck = false }) {
  const form = new FormData();
  form.append("payload", JSON.stringify({
    source,
    recheck,
    ai: ai ?? null,
    lines: lines.map((l) => ({ id: l.product.id, qtyStrips: l.qtyStrips, instructions: l.instructions ?? null })),
  }));
  if (file) form.append("prescription", file, file.name || "prescription");
  return api("/verifications", { method: "POST", body: form });
}

export const getVerification = (id) => api(`/verifications/${encodeURIComponent(id)}`);
export const cancelVerification = (id) => api(`/verifications/${encodeURIComponent(id)}/cancel`, { method: "POST" });
