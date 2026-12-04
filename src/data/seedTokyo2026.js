import tokyo2026 from "./tokyo2026.json";
import { getAppStorage } from "./safeStorage.js";

const TRIPS_KEY = "nuvyu.trips.v1";
const SEED_FLAG = "nuvyu.tokyo2026.seeded";
const CHECKLIST_HYDRATED_FLAG = "nuvyu.tokyo2026.checklist.v1";
const ACCOUNT_TRIPS_PREFIX = "nuvyu.trips.account.";
const SHARE_REGISTRY_KEY = "nuvyu.shared.registry.v1";

function hydrateTripList(raw) {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    let changed = false;
    const next = parsed.map((tr) => {
      if (
        tr &&
        tr.id === tokyo2026.id &&
        (!Array.isArray(tr.checklist) || tr.checklist.length === 0)
      ) {
        changed = true;
        return {
          ...tr,
          currency: tr.budget === null && tr.currency === "JPY" ? "THB" : tr.currency,
          checklist: JSON.parse(JSON.stringify(tokyo2026.checklist)),
        };
      }
      return tr;
    });
    return changed ? JSON.stringify(next) : null;
  } catch {
    return null;
  }
}

export function seedTokyo2026IfEmpty() {
  try {
    const storage = getAppStorage();
    if (!storage.getItem("tp.language")) {
      storage.setItem("tp.language", "th");
    }
    if (!storage.getItem("tp.onboarded")) {
      storage.setItem("tp.onboarded", "true");
    }

    if (!storage.getItem(SEED_FLAG)) {
      const existing = JSON.parse(storage.getItem(TRIPS_KEY) || "[]");
      const list = Array.isArray(existing) ? existing : [];
      if (!list.some((t) => t && t.id === tokyo2026.id)) {
        list.unshift(tokyo2026);
        storage.setItem(TRIPS_KEY, JSON.stringify(list));
      }
      storage.setItem(SEED_FLAG, "1");
    }

    // One-time safe hydration: if an already-cached TOKYO 2026 trip has an empty checklist,
    // restore the 12 Tokyo preparation & expense items without overwriting any user-entered items.
    if (!storage.getItem(CHECKLIST_HYDRATED_FLAG)) {
      const guestUpdated = hydrateTripList(storage.getItem(TRIPS_KEY));
      if (guestUpdated) {
        storage.setItem(TRIPS_KEY, guestUpdated);
      }

      // Also hydrate any per-email account trip lists in localStorage
      if (typeof window !== "undefined" && window.localStorage === storage) {
        const keys = [];
        for (let i = 0; i < storage.length; i += 1) {
          const k = storage.key(i);
          if (k && k.startsWith(ACCOUNT_TRIPS_PREFIX)) {
            keys.push(k);
          }
        }
        for (const key of keys) {
          const updated = hydrateTripList(storage.getItem(key));
          if (updated) {
            storage.setItem(key, updated);
          }
        }
      }

      // Also hydrate cached shared registry copy if TOKYO 2026 was shared with empty checklist
      const regRaw = storage.getItem(SHARE_REGISTRY_KEY);
      if (regRaw) {
        try {
          const reg = JSON.parse(regRaw);
          const rec = reg && reg[tokyo2026.id];
          if (
            rec &&
            rec.payload &&
            (!Array.isArray(rec.payload.checklist) || rec.payload.checklist.length === 0)
          ) {
            rec.payload = {
              ...rec.payload,
              currency:
                rec.payload.budget === null && rec.payload.currency === "JPY"
                  ? "THB"
                  : rec.payload.currency,
              checklist: JSON.parse(JSON.stringify(tokyo2026.checklist)),
            };
            storage.setItem(SHARE_REGISTRY_KEY, JSON.stringify(reg));
          }
        } catch {}
      }

      storage.setItem(CHECKLIST_HYDRATED_FLAG, "1");
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}
