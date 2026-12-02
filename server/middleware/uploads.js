import multer from "multer";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

// Formats the Gemini API accepts for audio (incl. webm from Chrome and mp4/aac from Safari).
const AUDIO = /^audio\/(webm|ogg|wav|x-wav|mpeg|mp3|mp4|aac|m4a|x-m4a|flac|opus)/;
const IMAGE = /^image\/(jpeg|png|webp|heic|heif)$/;
const DOCUMENT = /^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/;

// Files are kept in memory only: sent to the model, never written to disk.
// Prescriptions are health data, so this matters.
function memoryUpload({ accepted, maxBytes, code, what }) {
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxBytes, files: 1 },
    fileFilter: (req, file, cb) =>
      accepted.test(file.mimetype)
        ? cb(null, true)
        : cb(new AppError(`Unsupported ${what} format: ${file.mimetype}`, { code, status: 415 })),
  });
}

export const uploadAudio = memoryUpload({ accepted: AUDIO, maxBytes: env.maxAudioBytes, code: "AUDIO_UNSUPPORTED", what: "audio" });
export const uploadPrescription = memoryUpload({ accepted: DOCUMENT, maxBytes: env.maxDocumentBytes, code: "DOCUMENT_UNSUPPORTED", what: "file" });
export const uploadImage = memoryUpload({ accepted: IMAGE, maxBytes: env.maxImageBytes, code: "IMAGE_UNSUPPORTED", what: "photo" });
