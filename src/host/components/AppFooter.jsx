import { HOST_BRAND } from "../config.js";
import { resetLanguageChoice, useUi } from "../../vaani/i18n.js";

export default function AppFooter() {
  const u = useUi();
  return (
    <footer className="app-footer">
      <div className="container app-footer-row">
        <span><b>{HOST_BRAND.name}</b> · {HOST_BRAND.footer}</span>
        {/* For showing the first-launch flow again (e.g. in an interview). */}
        <button type="button" className="btn-link app-restart" lang={u.lang} onClick={() => { resetLanguageChoice(); window.scrollTo(0, 0); }}>
          {u("first.restart")}
        </button>
      </div>
    </footer>
  );
}
