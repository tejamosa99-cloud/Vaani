// Prescription photo / PDF rules (the server enforces the same limits).
export const ACCEPTED_DOCUMENTS = "image/*,application/pdf";
export const ACCEPTED_DOCUMENT_TYPES = /^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/;
export const PREVIEWABLE_IMAGE = /^image\/(jpeg|png|webp)$/;
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
