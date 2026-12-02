import React from "react";
import ReactDOM from "react-dom/client";
import PharmacistDesk from "./PharmacistDesk.jsx";
import "../styles/global.css";
import "./desk.css";
import { HOST_BRAND } from "../host/config.js";

document.title = `Pharmacist desk — ${HOST_BRAND.name}`;

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <PharmacistDesk />
  </React.StrictMode>,
);
