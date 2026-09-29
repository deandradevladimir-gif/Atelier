import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { ConfirmProvider } from "./contexts/ConfirmContext";
import "./index.css";
import "./i18n"; // If using i18n

const theme = localStorage.getItem("gvault_theme") || "P33R";
if (theme === "CUSTOM") {
  document.documentElement.setAttribute("data-theme", "CUSTOM");
  try {
    const savedColors = localStorage.getItem("gvault_custom_theme_colors");
    if (savedColors) {
      const colors = JSON.parse(savedColors);
      document.documentElement.style.setProperty("--theme-dark", colors.dark);
      document.documentElement.style.setProperty("--theme-card", colors.card);
      document.documentElement.style.setProperty("--theme-header", colors.header || colors.dark);
      document.documentElement.style.setProperty("--theme-accent", colors.accent);
      document.documentElement.style.setProperty("--theme-button", colors.button || colors.accent);
      document.documentElement.style.setProperty("--theme-ornate", colors.ornate);
      document.documentElement.style.setProperty("--theme-text-on-accent", colors.textOnAccent);
      document.documentElement.style.setProperty("--logo-filter", colors.filter);
    }
  } catch (e) { console.error("Error loading custom theme", e); }
} else if (theme !== "P33R" && theme !== "POGR" && theme !== "P2077R") {
  document.documentElement.setAttribute("data-theme", "CUSTOM");
  try {
    const savedThemes = JSON.parse(localStorage.getItem("gvault_saved_themes") || "[]");
    const userTheme = savedThemes.find((t: any) => t.id === theme);
    if (userTheme) {
      document.documentElement.style.setProperty("--theme-dark", userTheme.colors.dark);
      document.documentElement.style.setProperty("--theme-card", userTheme.colors.card);
      document.documentElement.style.setProperty("--theme-header", userTheme.colors.header || userTheme.colors.dark);
      document.documentElement.style.setProperty("--theme-accent", userTheme.colors.accent);
      document.documentElement.style.setProperty("--theme-button", userTheme.colors.button || userTheme.colors.accent);
      document.documentElement.style.setProperty("--theme-ornate", userTheme.colors.ornate);
      document.documentElement.style.setProperty("--theme-text-on-accent", userTheme.colors.textOnAccent);
      document.documentElement.style.setProperty("--logo-filter", userTheme.colors.filter);
    }
  } catch (e) { console.error("Error loading user theme", e); }
} else if (theme !== "P33R") {
  document.documentElement.setAttribute("data-theme", theme);
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ConfirmProvider>
      <App />
    </ConfirmProvider>
  </React.StrictMode>
);
