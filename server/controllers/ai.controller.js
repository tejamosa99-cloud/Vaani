import { AppError } from "../utils/app-error.js";
import { shortLang } from "../utils/lang.js";
import { understandAudio, understandRequest } from "../services/understand.service.js";
import { readPrescription } from "../services/prescription.service.js";
import { scanPhoto } from "../services/scan.service.js";
import { synthesize } from "../services/tts/server-tts.js";

const MIN_AUDIO_BYTES = 2000;
const MIN_BYTES_PER_SECOND = 1000;

// POST /api/voice-order   multipart: audio (max ~20 s), language?   -> checked order (same shape as /understand)
// Step 1: the STT provider (Gemini by default, or Sarvam) only LISTENS: words + language, no customer data.
// Step 2: Gemini understands those words against her history and the catalog; code re-checks everything.
export async function voiceOrder(req, res) {
  if (!req.file) throw new AppError("No audio was received.", { code: "AUDIO_MISSING", status: 400 });
  const language = shortLang(req.body?.language);
  // Too little audio data to hold speech (e.g. a silent Opus recording is ~250 bytes/s; speech is 3–4 KB/s).
  // Never send it to the AI: given near-silence it can "hear" the customer's usual order.
  const seconds = Math.max(0.5, Number(req.body?.durationMs) / 1000 || 0);
  if (req.file.size < MIN_AUDIO_BYTES || (req.body?.durationMs && req.file.size / seconds < MIN_BYTES_PER_SECOND)) {
    throw new AppError("We could not hear any words. Please try again, a little closer to the phone.", { code: "STT_EMPTY", status: 422 });
  }
  res.json(await understandAudio({ audio: req.file.buffer, mimeType: req.file.mimetype, language }));
}

// POST /api/understand   { text, language? }   -> checked order
export async function understand(req, res) {
  res.json(await understandRequest({ text: req.body?.text, language: req.body?.language }));
}

// POST /api/prescription-order   multipart: prescription (jpg/png/webp/heic/pdf), language?
export async function prescriptionOrder(req, res) {
  if (!req.file) throw new AppError("No prescription file was received.", { code: "DOCUMENT_MISSING", status: 400 });
  res.json(await readPrescription({ data: req.file.buffer, mimeType: req.file.mimetype, language: req.body?.language }));
}

// POST /api/scan   multipart: image (JPEG, ~1 MB, resized in the browser), language?, sample?
// "Show the strip": the photo is read in memory and dropped; it is never stored or logged.
export async function scan(req, res) {
  if (!req.file) throw new AppError("No photo was received.", { code: "IMAGE_MISSING", status: 400 });
  const sample = typeof req.body?.sample === "string" ? req.body.sample.slice(0, 20) : undefined;
  res.json(await scanPhoto({ data: req.file.buffer, mimeType: req.file.mimetype, language: shortLang(req.body?.language), sample }));
}

// POST /api/speak   { text, language }   (only when VITE_TTS_PROVIDER=server; stub for now)
export async function speak(req, res) {
  res.json(await synthesize(req.body?.text, req.body?.language));
}
