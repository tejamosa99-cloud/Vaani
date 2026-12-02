import { AppError } from "../utils/app-error.js";
import { getTexts } from "../services/texts.service.js";

// POST /api/texts   { lang, keys: string[] }  ->  { lang, texts: { key: text } }  (English is the fallback)
export async function texts(req, res) {
  const { lang, keys } = req.body ?? {};
  if (!Array.isArray(keys) || keys.length > 400 || keys.some((k) => typeof k !== "string" || k.length > 40)) {
    throw new AppError("Bad request.", { code: "BAD_REQUEST", status: 400 });
  }
  res.json({ lang, texts: await getTexts(lang, keys) });
}
