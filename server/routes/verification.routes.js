import { Router } from "express";
import { uploadPrescription } from "../middleware/uploads.js";
import { requirePharmacist } from "../middleware/pharmacist.js";
import { demoUser } from "../services/demo-user.service.js";
import * as c from "../controllers/verification.controller.js";

/** Customer side: /api/verifications */
export const customerVerification = Router();
customerVerification.post("/", uploadPrescription.single("prescription"), demoUser, c.create);
customerVerification.get("/:id", c.status);
customerVerification.post("/:id/cancel", c.cancel);

/** Pharmacist desk: /api/pharmacist */
export const pharmacistDesk = Router();
pharmacistDesk.use(requirePharmacist);
pharmacistDesk.get("/me", c.me);
pharmacistDesk.get("/queue", c.queue);
pharmacistDesk.get("/requests/:id", c.detail);
pharmacistDesk.get("/requests/:id/file", c.file);
pharmacistDesk.post("/requests/:id/claim", c.claim);
pharmacistDesk.post("/requests/:id/approve", c.approve);
pharmacistDesk.post("/requests/:id/reject", c.reject);
pharmacistDesk.post("/demo-reset", c.demoReset); // demo mode only
