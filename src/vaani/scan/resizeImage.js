/**
 * "Show the strip": shrink a photo in the browser before it is sent (long side max 1280 px, JPEG 0.8),
 * so it stays under about 1 MB even on a slow phone connection. Works for camera photos (File) and for the
 * demo sample drawings (a URL to an SVG), which are turned into the same kind of JPEG.
 */
const MAX_SIDE = 1280;
const QUALITY = 0.8;
const TARGET_BYTES = 1_000_000;

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("IMAGE_DECODE"));
    img.src = url;
  });
}

const toBlob = (canvas, quality) => new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));

/** File or URL -> JPEG Blob. Browsers apply the phone's EXIF rotation when drawing. */
export async function toJpeg(source, { maxSide = MAX_SIDE, quality = QUALITY } = {}) {
  const url = typeof source === "string" ? source : URL.createObjectURL(source);
  try {
    const img = await loadImage(url);
    const w = img.naturalWidth || 1200;
    const h = img.naturalHeight || 800;
    const scale = Math.min(1, maxSide / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; // transparent PNG/SVG areas become white, not black
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    let blob = await toBlob(canvas, quality);
    if (blob && blob.size > TARGET_BYTES) blob = await toBlob(canvas, 0.6);
    if (!blob) throw new Error("IMAGE_ENCODE");
    return blob;
  } catch (e) {
    // Some browsers cannot draw HEIC (iPhone) photos: send those as they are if small enough (Gemini reads HEIC).
    if (typeof source !== "string" && /heic|heif/i.test(source.type) && source.size <= 5 * 1024 * 1024) return source;
    throw e;
  } finally {
    if (typeof source !== "string") URL.revokeObjectURL(url);
  }
}

/** The live camera's current frame -> JPEG Blob (same size and quality rules as a photo). */
export async function frameToJpeg(video, { maxSide = MAX_SIDE, quality = QUALITY } = {}) {
  const w = video.videoWidth;
  const h = video.videoHeight;
  if (!w || !h) throw new Error("NO_FRAME");
  const scale = Math.min(1, maxSide / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
  let blob = await toBlob(canvas, quality);
  if (blob && blob.size > TARGET_BYTES) blob = await toBlob(canvas, 0.6);
  if (!blob) throw new Error("IMAGE_ENCODE");
  return blob;
}

/** The in-app camera needs https (or localhost) and a browser that can open a camera. */
export const liveCameraSupported = () =>
  typeof window !== "undefined" && window.isSecureContext && Boolean(navigator.mediaDevices?.getUserMedia);
