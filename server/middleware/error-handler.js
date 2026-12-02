import multer from "multer";
import { AppError } from "../utils/app-error.js";

export function notFound(req, res) {
  res.status(404).json({ error: "NOT_FOUND", message: `No endpoint at ${req.method} ${req.originalUrl}.` });
}

function fromMulter(error) {
  if (error.code === "LIMIT_FILE_SIZE") {
    return error.field === "prescription"
      ? new AppError("That file is too large. Please take a new photo (under 10 MB).", { code: "DOCUMENT_TOO_LARGE", status: 413 })
      : new AppError("That recording is too long. Please keep it under 20 seconds.", { code: "AUDIO_TOO_LARGE", status: 413 });
  }
  return new AppError("The upload could not be read.", { code: "UPLOAD_INVALID", status: 400 });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const appError =
    error instanceof AppError ? error
    : error instanceof multer.MulterError ? fromMulter(error)
    : new AppError("An unexpected server error occurred.");

  if (appError.status >= 500) console.error(`[${req.method} ${req.originalUrl}] ${appError.code}:`, error.message);
  res.status(appError.status).json({ error: appError.code, message: appError.message });
}
