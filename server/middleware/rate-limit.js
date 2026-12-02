import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

/**
 * Small in-memory limits so a public link cannot use up the Gemini quota (no extra library).
 * Counted per visitor IP (behind Render/Vercel the real IP comes from X-Forwarded-For: see TRUST_PROXY),
 * plus one cap for the whole server per day. Restarting the server resets the counts.
 * Over a limit: 429 AI_RATE_LIMITED, which the app already shows as "Too many requests right now".
 */
const windows = new Map(); // "name:ip" -> { start, count }
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
let day = { start: Date.now(), count: 0 };

function hit(key, max, ms, now) {
  const w = windows.get(key);
  if (!w || now - w.start >= ms) { windows.set(key, { start: now, count: 1 }); return true; }
  w.count += 1;
  return w.count <= max;
}

// Forget old visitors now and then, so the map stays small.
setInterval(() => {
  const now = Date.now();
  for (const [k, w] of windows) if (now - w.start >= DAY) windows.delete(k);
}, 10 * MINUTE).unref();

const tooMany = () => new AppError("Too many requests right now – try a sample or type your request.", { code: "AI_RATE_LIMITED", status: 429 });

/** Every request that may call Gemini (voice, photo, prescription, typed text, first-time translations). */
export function aiLimit(req, res, next) {
  const now = Date.now();
  const ip = req.ip || "unknown";
  if (now - day.start >= DAY) day = { start: now, count: 0 };
  const ok = hit(`ai-min:${ip}`, env.aiLimitPerMinute, MINUTE, now) && hit(`ai-day:${ip}`, env.aiLimitPerDay, DAY, now);
  if (!ok) return next(tooMany());
  day.count += 1;
  if (day.count > env.aiLimitServerPerDay) return next(tooMany());
  next();
}

/** /api/texts: called a few times on every language switch, and mostly answered from saved files. */
export function textsLimit(req, res, next) {
  if (!hit(`texts:${req.ip || "unknown"}`, 60, MINUTE, Date.now())) return next(tooMany());
  next();
}

/** Login codes (demo mode shows the code on screen, but keep the endpoint from being hammered). */
export function authLimit(req, res, next) {
  if (!hit(`auth:${req.ip || "unknown"}`, 10, MINUTE, Date.now())) {
    return next(new AppError("Too many tries. Please wait a minute.", { code: "RATE_LIMITED", status: 429 }));
  }
  next();
}

/** Basic browser security headers (what helmet would add for a JSON API). */
export function securityHeaders(req, res, next) {
  res.set({ "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer" });
  next();
}
