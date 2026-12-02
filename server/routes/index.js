import { Router } from "express";
import { env } from "../config/env.js";
import { getCustomer } from "../controllers/customer.controller.js";
import { createOrder } from "../controllers/orders.controller.js";
import aiRoutes from "./ai.routes.js";
import authRoutes from "./auth.routes.js";
import catalogRoutes from "./catalog.routes.js";
import prescriptionOrderRoutes from "./prescription-order.routes.js";
import { customerVerification, pharmacistDesk } from "./verification.routes.js";

const router = Router();
router.get("/health", (req, res) => res.json({ ok: true, hasKey: env.aiReady, mock: env.useMockAi, ai: env.aiReady ? "gemini" : "missing_key", model: env.aiReady ? env.geminiModel : null, stt: env.sttProvider,
  // Can the server turn audio into text? (Gemini needs a key; the Sarvam provider is still a stub.) If not, the phone listens itself.
  sttReady: env.aiReady && env.sttProvider === "gemini",
  pharmacistDemoPin: env.pharmacistPin === "2468" }));
router.use("/auth", authRoutes);
router.use("/catalog", catalogRoutes);
router.get("/customer", getCustomer);
router.use("/prescription-order", prescriptionOrderRoutes);
router.post("/orders", createOrder);
router.use("/verifications", customerVerification); // human in the loop: customer side
router.use("/pharmacist", pharmacistDesk); // human in the loop: pharmacist desk (PIN)
router.use("/", aiRoutes); // /voice-order, /understand, /texts, /speak
export default router;
