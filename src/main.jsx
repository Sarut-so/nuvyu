import React from "react";
import { createRoot } from "react-dom/client";
import "./styles/app.css";
import "./styles/auth-collab.css";
import { NuvyuRoot } from "./nuvyuCore.jsx";
import { seedTokyo2026IfEmpty } from "./data/seedTokyo2026.js";

seedTokyo2026IfEmpty();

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
