import { createRoot } from "react-dom/client";
import "./styles/app.css";
import { NuvyuRoot } from "./nuvyuCore.jsx";
import { seedTokyo2026IfEmpty } from "./data/seedTokyo2026.js";

seedTokyo2026IfEmpty();

createRoot(document.getElementById("root")).render(NuvyuRoot());
