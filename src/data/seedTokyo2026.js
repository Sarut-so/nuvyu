import tokyo2026 from "./tokyo2026.json";
import { getAppStorage } from "./safeStorage.js";

const TRIPS_KEY = "nuvyu.trips.v1";
const SEED_FLAG = "nuvyu.tokyo2026.seeded";

export function seedTokyo2026IfEmpty() {
  try {
    const storage = getAppStorage();
    if (!storage.getItem("tp.language")) {
      storage.setItem("tp.language", "th");
    }
    if (!storage.getItem("tp.onboarded")) {
      storage.setItem("tp.onboarded", "true");
    }
    if (storage.getItem(SEED_FLAG)) return;

    const existing = JSON.parse(storage.getItem(TRIPS_KEY) || "[]");
    const list = Array.isArray(existing) ? existing : [];
    if (!list.some((t) => t && t.id === tokyo2026.id)) {
      list.unshift(tokyo2026);
      storage.setItem(TRIPS_KEY, JSON.stringify(list));
    }
    storage.setItem(SEED_FLAG, "1");
  } catch {
    // Ignore storage errors in restricted environments
  }
}
