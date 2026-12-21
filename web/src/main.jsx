import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./Marketplace.jsx";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

import "./atlas.css";
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  window.jetInstall = e;
});
if ("serviceWorker" in navigator && import.meta.env.PROD)
  navigator.serviceWorker.register("/sw.js").catch(() => {});

import "./portal.css";
