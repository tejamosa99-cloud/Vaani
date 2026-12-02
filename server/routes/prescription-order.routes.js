import { Router } from "express";
import { uploadPrescription } from "../middleware/uploads.js";
import { prescriptionOrder } from "../controllers/ai.controller.js";
import { demoUser } from "../services/demo-user.service.js";
import { aiLimit } from "../middleware/rate-limit.js";

const router = Router();
router.post("/", aiLimit, uploadPrescription.single("prescription"), demoUser, prescriptionOrder);
export default router;
