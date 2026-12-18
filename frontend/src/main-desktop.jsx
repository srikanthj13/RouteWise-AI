import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter } from "react-router-dom";

import App from "./App";
import { DesktopVaultGate } from "./platform/DesktopVaultGate";
import "./index.css";

if (typeof document !== "undefined") {
  document.documentElement.dataset.routewiseTarget = "desktop";
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <HashRouter>
      <DesktopVaultGate>
        <App />
      </DesktopVaultGate>
    </HashRouter>
  </React.StrictMode>
);
