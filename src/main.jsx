import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./styles/global.css";
import { HOST_BRAND } from "./host/config.js";

document.title = `${HOST_BRAND.name} — ${HOST_BRAND.tagline}`; // the name lives only in host/config.js

// Installable app: the service worker runs in the built app only (in dev it would serve stale files).
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
