import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";
import { DEMO_PHARMACIST } from "../data/customer.js";
import * as verification from "../services/verification.service.js";

const parsePayload = (raw) => {
  if (raw && typeof raw === "object") return raw;
  try { return JSON.parse(raw ?? "{}"); } catch { throw new AppError("Bad request.", { code: "BAD_REQUEST", status: 400 }); }
};

// ---------- Customer ----------

// POST /api/verifications   multipart: payload (JSON: { lines, source, ai }), prescription? (photo/PDF, uploads only)
export function create(req, res) {
  const { lines, source, ai, recheck } = parsePayload(req.body?.payload);
  res.status(201).json(verification.createVerification({ lines, source, ai, recheck, file: req.file }));
}

// GET /api/verifications/:id   (the customer's phone polls this)
export const status = (req, res) => res.json(verification.getForCustomer(req.params.id));

// POST /api/verifications/:id/cancel
export const cancel = (req, res) => res.json(verification.cancel(req.params.id));

// ---------- Pharmacist desk (PIN required) ----------

export const me = (req, res) => res.json({ pharmacist: DEMO_PHARMACIST, rejectReasons: verification.REJECT_REASONS });
export const queue = (req, res) => res.json(verification.queue());
export const detail = (req, res) => res.json(verification.detail(req.params.id));
export const claim = (req, res) => res.json(verification.claim(req.params.id));
export const approve = (req, res) => res.json(verification.approve(req.params.id, req.body ?? {}));
export const reject = (req, res) => res.json(verification.reject(req.params.id, req.body ?? {}));

export function demoReset(req, res) {
  if (!env.authDemoMode) throw new AppError("Not available.", { code: "NOT_FOUND", status: 404 });
  res.json(verification.resetDemo());
}

export function file(req, res) {
  const f = verification.fileOf(req.params.id);
  res.set({ "Content-Type": f.mimeType, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.send(f.data);
}
