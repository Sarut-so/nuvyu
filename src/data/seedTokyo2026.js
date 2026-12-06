import { getAppStorage } from "./safeStorage.js";

const TRIPS_KEY = "nuvyu.trips.v1";
const SHARE_REGISTRY_KEY = "nuvyu.shared.registry.v1";
const GUEST_CLEANED_FLAG = "nuvyu.guest-tokyo-cleaned.v2";
const PRIVATE_SEED_IDS = new Set([
  "4265494b-5de0-475c-8564-e48a8218fd13",
  "japan-dec-2026",
]);

/**
 * Initialize default guest preferences and ensure private TOKYO 2026 trips
 * are never exposed to unauthenticated guests.
 *
 * The canonical TOKYO 2026 trip lives exclusively in Supabase (`public.trips`)
 * owned by nookersarut@gmail.com and shared only with invited emails in
 * `public.trip_members`.
 */
export function seedTokyo2026IfEmpty() {
  try {
    const storage = getAppStorage();
    if (!storage.getItem("tp.language")) {
      storage.setItem("tp.language", "th");
    }
    if (!storage.getItem("tp.onboarded")) {
      storage.setItem("tp.onboarded", "true");
    }

    if (!storage.getItem(GUEST_CLEANED_FLAG)) {
      const rawTrips = storage.getItem(TRIPS_KEY);
      if (rawTrips) {
        try {
          const parsed = JSON.parse(rawTrips);
          if (Array.isArray(parsed)) {
            const filtered = parsed.filter((t) => t && !PRIVATE_SEED_IDS.has(t.id));
            if (filtered.length !== parsed.length) {
              storage.setItem(TRIPS_KEY, JSON.stringify(filtered));
            }
          }
        } catch {}
      }

      const rawReg = storage.getItem(SHARE_REGISTRY_KEY);
      if (rawReg) {
        try {
          const reg = JSON.parse(rawReg);
          if (reg && typeof reg === "object" && !Array.isArray(reg)) {
            let changed = false;
            for (const id of PRIVATE_SEED_IDS) {
              if (id in reg) {
                delete reg[id];
                changed = true;
              }
            }
            if (changed) {
              storage.setItem(SHARE_REGISTRY_KEY, JSON.stringify(reg));
            }
          }
        } catch {}
      }

      storage.setItem(GUEST_CLEANED_FLAG, "1");
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}
