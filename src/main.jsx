import React from "react";
import { createRoot } from "react-dom/client";
import "./styles/app.css";
import "./styles/auth-collab.css";
import "./styles/line.css";
import "./styles/ai-assistant.css";
import "./styles/profile.css";
import "./styles/travel-club-theme.css";
import { NuvyuRoot, registerServiceWorker } from "./nuvyuCore.jsx";
import { seedTokyo2026IfEmpty } from "./data/seedTokyo2026.js";
import { initLineLiff, resolveLiffStateRedirect } from "./data/lineLiff.js";

resolveLiffStateRedirect();
seedTokyo2026IfEmpty();
initLineLiff();
registerServiceWorker();

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return React.createElement(
        "main",
        { style: { padding: 24, fontFamily: "sans-serif" } },
        React.createElement("h2", null, "เกิดข้อผิดพลาดในการแสดงผล"),
        React.createElement("pre", { style: { whiteSpace: "pre-wrap" } }, String(this.state.error?.stack || this.state.error))
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById("root")).render(
  React.createElement(AppErrorBoundary, null, NuvyuRoot())
);
