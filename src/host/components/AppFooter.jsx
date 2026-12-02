import { HOST_BRAND } from "../config.js";

export default function AppFooter() {
  return (
    <footer className="app-footer">
      <div className="container">
        <b>{HOST_BRAND.name}</b> · {HOST_BRAND.footer}
      </div>
    </footer>
  );
}
