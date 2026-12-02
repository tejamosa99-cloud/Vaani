import { listProducts } from "../services/catalog.service.js";

export function getCatalog(req, res) {
  res.json({ products: listProducts() });
}
