import { Router } from "express";
import { uploadAudio, uploadImage } from "../middleware/uploads.js";
import { demoUser } from "../services/demo-user.service.js";
import { scan, speak, understand, voiceOrder } from "../controllers/ai.controller.js";
import { texts } from "../controllers/texts.controller.js";
import { aiLimit, textsLimit } from "../middleware/rate-limit.js";

const router = Router();
router.post("/voice-order", aiLimit, uploadAudio.single("audio"), demoUser, voiceOrder); // the AI listens, translates, understands
router.post("/scan", aiLimit, uploadImage.single("image"), demoUser, scan); // "Show the strip": photo -> her medicine
router.post("/understand", aiLimit, understand); // typed text and samples
router.post("/texts", textsLimit, texts); // fixed texts in the customer's language
router.post("/speak", aiLimit, speak);
export default router;
