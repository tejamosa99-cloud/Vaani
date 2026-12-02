// Prescription photo / PDF rules (the server enforces the same limits).
export const ACCEPTED_DOCUMENTS = "image/*,application/pdf";
export const ACCEPTED_DOCUMENT_TYPES = /^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/;
export const PREVIEWABLE_IMAGE = /^image\/(jpeg|png|webp)$/;
// Vercel accepts at most 4.5 MB per request. Big photos are shrunk on the phone first (useVaaniOrder), so this
// limit mostly matters for PDFs.
export const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024;
export const SHRINK_PHOTO_OVER_BYTES = 1.5 * 1024 * 1024;
