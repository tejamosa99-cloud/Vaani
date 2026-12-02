import { placeOrder } from "../services/orders.service.js";

// POST /api/orders   { lines: [{ id, qtyStrips }], source: "voice" | "text" | "sample" | "reorder" | "prescription" }
export const createOrder = (req, res) => res.status(201).json(placeOrder({ lines: req.body?.lines, source: req.body?.source }));
