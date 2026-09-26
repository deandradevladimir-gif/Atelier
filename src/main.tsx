import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import "./i18n"; // If using i18n

const theme = localStorage.getItem("gvault_theme") || "P33R";
if (theme !== "P33R") {
  document.documentElement.setAttribute("data-theme", theme);
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
