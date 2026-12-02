import { Router } from "express";
import { requireUser } from "../middleware/auth.js";
import { authLimit } from "../middleware/rate-limit.js";
import { logout, me, saveName, sendCode, verifyCode } from "../controllers/auth.controller.js";

const router = Router();
router.post("/otp", authLimit, sendCode);
router.post("/verify", authLimit, verifyCode);
router.get("/me", requireUser, me);
router.patch("/me", requireUser, saveName);
router.post("/logout", logout);
export default router;
