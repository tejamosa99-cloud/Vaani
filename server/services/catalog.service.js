import { readFileSync } from "node:fs";

const catalog = JSON.parse(readFileSync(new URL("../data/catalog.json", import.meta.url), "utf8"));
const byId = new Map(catalog.map((p) => [p.id, p]));

/** Products shown in the shop. Controlled medicines are never listed. */
export const listProducts = () => catalog.filter((p) => p.listed !== false);
/** Everything, including unlisted items (the AI needs these to recognise requests). */
export const allProducts = () => catalog;
export const getProduct = (id) => byId.get(id);
