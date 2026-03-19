import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/reset.css"; // ✅ KEEP THIS
import "./styles/design-system.css"; // Modern design system

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
