import { randomBytes, randomInt } from "node:crypto";
import { env } from "../config/env.js";
import { AppError, notImplemented } from "../utils/app-error.js";

/**
 * Phone + one-time-code login. No passwords: easier for older users.
 * Storage is in memory for now (resets when the server restarts).
 * TODO: move users/sessions to a database and send the code by SMS.
 */
const OTP_TTL_MS = 5 * 60_000;
const MAX_ATTEMPTS = 5;
const otps = new Map();     // phone -> { code, expiresAt, attempts }
const users = new Map();    // phone -> user
const sessions = new Map(); // token -> phone

const publicUser = (u) => ({ id: u.id, name: u.name, phone: u.phone, createdAt: u.createdAt });

export function normalisePhone(raw) {
  const digits = String(raw ?? "").replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  if (!/^[6-9]\d{9}$/.test(digits)) {
    throw new AppError("Please enter a valid 10-digit mobile number.", { code: "PHONE_INVALID", status: 400 });
  }
  return digits;
}

export function requestOtp(rawPhone) {
  const phone = normalisePhone(rawPhone);
  if (!env.authDemoMode) throw notImplemented("Sending login codes by SMS");
  const code = String(randomInt(0, 10_000)).padStart(4, "0");
  otps.set(phone, { code, expiresAt: Date.now() + OTP_TTL_MS, attempts: 0 });
  return { phone, expiresInSec: OTP_TTL_MS / 1000, demoCode: code };
}

export function verifyOtp(rawPhone, rawCode) {
  const phone = normalisePhone(rawPhone);
  const entry = otps.get(phone);
  if (!entry || entry.expiresAt < Date.now()) {
    otps.delete(phone);
    throw new AppError("This code has expired. Please ask for a new one.", { code: "OTP_EXPIRED", status: 400 });
  }
  if (entry.attempts >= MAX_ATTEMPTS) {
    otps.delete(phone);
    throw new AppError("Too many wrong tries. Please ask for a new code.", { code: "OTP_LOCKED", status: 429 });
  }
  if (String(rawCode ?? "").trim() !== entry.code) {
    entry.attempts += 1;
    throw new AppError("That code is not correct. Please check and try again.", { code: "OTP_WRONG", status: 400 });
  }
  otps.delete(phone);

  let user = users.get(phone);
  if (!user) {
    user = { id: randomBytes(8).toString("hex"), phone, name: "", createdAt: new Date().toISOString() };
    users.set(phone, user);
  }
  const token = randomBytes(24).toString("hex");
  sessions.set(token, phone);
  return { token, user: publicUser(user), isNewUser: !user.name };
}

export function userForToken(token) {
  const phone = sessions.get(token);
  return phone ? users.get(phone) : undefined;
}

export function updateName(user, rawName) {
  const name = String(rawName ?? "").trim().replace(/\s+/g, " ");
  if (!name || name.length > 40) {
    throw new AppError("Please enter a name (up to 40 letters).", { code: "NAME_INVALID", status: 400 });
  }
  user.name = name;
  return publicUser(user);
}

export const getPublicUser = publicUser;
export const endSession = (token) => sessions.delete(token);
