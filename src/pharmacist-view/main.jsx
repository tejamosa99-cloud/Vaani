import React from "react";
import ReactDOM from "react-dom/client";
import PharmacistView from "./PharmacistView.jsx";
import "../styles/tokens.css";
import "./view.css";

document.title = "Pharmacist view — Aarogya";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <PharmacistView />
  </React.StrictMode>,
);
