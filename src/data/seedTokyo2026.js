import tokyo2026 from "./tokyo2026.json";

const TRIPS_KEY = "nuvyu.trips.v1";
const SEED_FLAG = "nuvyu.tokyo2026.seeded";

export function seedTokyo2026IfEmpty() {
  try {
    if (!localStorage.getItem("tp.language")) {
      localStorage.setItem("tp.language", "th");
    }
    if (!localStorage.getItem("tp.onboarded")) {
      localStorage.setItem("tp.onboarded", "true");
    }
    if (localStorage.getItem(SEED_FLAG)) return;

    const existing = JSON.parse(localStorage.getItem(TRIPS_KEY) || "[]");
    const list = Array.isArray(existing) ? existing : [];
    if (!list.some((t) => t && t.id === tokyo2026.id)) {
      list.unshift(tokyo2026);
      localStorage.setItem(TRIPS_KEY, JSON.stringify(list));
    }
    localStorage.setItem(SEED_FLAG, "1");
  } catch {
    // Ignore storage errors in restricted environments
  }
}
