import { HOST_BRAND } from "../config.js";
import { resetLanguageChoice, useUi } from "../../vaani/i18n.js";
import { resetPharmacistDemo } from "../../pharmacist-view/store.js";

export default function AppFooter() {
  const u = useUi();
  // For showing the demo again (e.g. in an interview): first-launch flow AND the pharmacist queue start over.
  const restart = () => { resetPharmacistDemo(); resetLanguageChoice(); window.scrollTo(0, 0); };
  return (
    <footer className="app-footer">
      <div className="container app-footer-row">
        <span><b>{HOST_BRAND.name}</b> · {HOST_BRAND.footer}</span>
        <span className="app-footer-links">
          {/* Demo control for the presenter, so it stays in English. */}
          <a className="btn-link app-restart" href="/pharmacist" lang="en">Pharmacist view</a>
          <button type="button" className="btn-link app-restart" lang={u.lang} onClick={restart}>
            {u("first.restart")}
          </button>
        </span>
      </div>
    </footer>
  );
}
