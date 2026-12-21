import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./Marketplace.jsx";

if (location.hash.startsWith("#incoming?")) {
  sessionStorage.setItem("jetgo-incoming", location.hash.slice(10));
  history.replaceState({}, "", "/#explore");
}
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
  navigator.serviceWorker
    .register("/sw.js")
    .then(() => navigator.serviceWorker.ready)
    .then((r) => r.active?.postMessage("warm-shell"))
    .catch(() => {});

import "./portal.css";
import "./discover.css";
