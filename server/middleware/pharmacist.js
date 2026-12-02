import { createHash, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

const digest = (s) => createHash("sha256").update(String(s)).digest();

/** Pharmacist desk routes need the pharmacist PIN in "X-Pharmacist-Pin" (demo; real staff accounts later). */
export function requirePharmacist(req, res, next) {
  const given = req.get("x-pharmacist-pin") ?? "";
  if (!given || !timingSafeEqual(digest(given), digest(env.pharmacistPin))) {
    return next(new AppError("Wrong pharmacist PIN.", { code: "PHARMACIST_UNAUTHORIZED", status: 401 }));
  }
  next();
}
