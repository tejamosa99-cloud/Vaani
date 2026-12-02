/**
 * Labels on the home screen, in the language picked in the header (LanguageButton). The texts live in
 * shared/uiTexts.js ("home.*" and "cat.*" keys), so they are translated like the rest of the app.
 */
import { useUi } from "../vaani/i18n.js";
import { labelFor } from "./config.js";

/** h("key", vars) in the app's language. h.u is the general useUi() function. */
export function useHomeText() {
  const u = useUi();
  const h = (key, vars) => u(`home.${key}`, vars);
  h.lang = u.lang;
  h.u = u;
  h.category = (category) => u(`cat.${category}`) || labelFor(category);
  h.date = (iso, opts = { day: "numeric", month: "short", year: "numeric" }) => {
    const d = new Date(`${iso}T12:00:00`);
    try { return d.toLocaleDateString(`${u.lang}-IN`, opts); } catch { return d.toLocaleDateString("en-IN", opts); }
  };
  return h;
}
