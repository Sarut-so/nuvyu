import { getAppStorage } from "./safeStorage.js";

/**
 * Minimal Editorial Avatar, Dynamic Traveler Tier & Interactive Trip Crew data layer for Nuvyu.
 */

export const AVATAR_PALETTES = [
  {
    id: "deep",
    th: "Dark Slate",
    en: "Dark Slate",
    bg: "linear-gradient(135deg, #1a2e35 0%, #2f4d57 100%)",
    solid: "#1a2e35",
    ring: "#E06D3B",
    text: "#fffaf0",
  },
  {
    id: "terracotta",
    th: "Terracotta",
    en: "Terracotta",
    bg: "linear-gradient(135deg, #E06D3B 0%, #c75625 100%)",
    solid: "#E06D3B",
    ring: "#1a2e35",
    text: "#fffaf0",
  },
  {
    id: "sage",
    th: "Sage",
    en: "Sage",
    bg: "linear-gradient(135deg, #4b6656 0%, #354d40 100%)",
    solid: "#4b6656",
    ring: "#d9a566",
    text: "#fffaf0",
  },
  {
    id: "sand",
    th: "Warm Sand",
    en: "Warm Sand",
    bg: "linear-gradient(135deg, #c28e54 0%, #996a37 100%)",
    solid: "#b8844c",
    ring: "#1a2e35",
    text: "#fffaf0",
  },
  {
    id: "slate",
    th: "Nordic Slate",
    en: "Nordic Slate",
    bg: "linear-gradient(135deg, #3b4d5c 0%, #24313c 100%)",
    solid: "#3b4d5c",
    ring: "#e6be8a",
    text: "#fffaf0",
  },
  {
    id: "plum",
    th: "Editorial Plum",
    en: "Editorial Plum",
    bg: "linear-gradient(135deg, #5e3d4c 0%, #402733 100%)",
    solid: "#5e3d4c",
    ring: "#E06D3B",
    text: "#fffaf0",
  },
];

export const PALETTE_MAP = Object.fromEntries(AVATAR_PALETTES.map((p) => [p.id, p]));

export function getPaletteById(id) {
  return PALETTE_MAP[id] || AVATAR_PALETTES[0];
}

export const DEFAULT_LOOK = {
  avatarMode: "monogram", // "monogram" | "preset" | "photo"
  avatarPalette: "deep",
  presetIcon: "",
  photoDataUrl: "",
  monogram: "",
};

export const TRAVELER_PARTS = {
  avatarPalette: AVATAR_PALETTES.map((p) => p.id),
};

export const TRAVELER_LABELS = {
  avatarPalette: { th: "โทนสีอวาตาร์", en: "Avatar Palette" },
};

export const PARTY_MODES = [
  { id: "solo", th: "เดี่ยว", en: "Solo", targetCount: 1 },
  { id: "duo", th: "คู่", en: "Duo", targetCount: 2 },
  { id: "group", th: "แก๊ง", en: "Group", targetCount: 3 },
];

export const TRAVELER_CLASSES = [
  { id: "explorer", th: "Explorer", en: "Explorer" },
  { id: "photographer", th: "Photography", en: "Photography" },
  { id: "foodie", th: "Cafes & Food", en: "Cafes & Food" },
  { id: "slow", th: "Slow Travel", en: "Slow Travel" },
];

const COMPANION_PALETTE_CYCLE = ["terracotta", "sage", "sand", "slate", "plum", "deep"];

export function getInitialFromName(name, fallback = "N") {
  const clean = String(name || "").trim();
  if (!clean) return fallback;
  const match = clean.match(/[\p{L}\p{N}]/u);
  if (match) return match[0].toUpperCase();
  return clean.charAt(0).toUpperCase() || fallback;
}

export function createDefaultCompanion(index = 0, locale = "th") {
  const paletteId = COMPANION_PALETTE_CYCLE[index % COMPANION_PALETTE_CYCLE.length];
  const isThai = locale === "th";
  const defaultNamesTh = ["พราว", "มิน", "กานต์", "บีม", "นนท์"];
  const defaultNamesEn = ["Praw", "Min", "Karn", "Beam", "Non"];
  const name = isThai
    ? defaultNamesTh[index % defaultNamesTh.length]
    : defaultNamesEn[index % defaultNamesEn.length];

  return {
    id: `comp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    role: isThai ? "ผู้ร่วมทริป" : "Co-Traveler",
    online: false,
    look: {
      avatarMode: "monogram",
      avatarPalette: paletteId,
      presetIcon: "",
      photoDataUrl: "",
      monogram: "",
    },
  };
}

export function getTodayDateIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getStorageKey(userOrId) {
  const uid = typeof userOrId === "string" ? userOrId : userOrId?.id;
  return uid ? `nuvyu.editorial.profile.${uid}` : "nuvyu.editorial.profile.guest";
}

function getLegacyStorageKey(userOrId) {
  const uid = typeof userOrId === "string" ? userOrId : userOrId?.id;
  return uid ? `nuvyu.rpg.${uid}` : "nuvyu.rpg.guest";
}

const listeners = new Set();

export function subscribeRpgState(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notifyRpgListeners() {
  for (const fn of listeners) {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  }
}

export function loadRpgState(userOrId) {
  try {
    const storage = getAppStorage();
    const raw =
      storage.getItem(getStorageKey(userOrId)) ||
      storage.getItem(getLegacyStorageKey(userOrId));
    if (!raw) {
      return {
        partyMode: "solo",
        companions: [],
      };
    }
    const parsed = JSON.parse(raw);
    const companions = Array.isArray(parsed.companions)
      ? parsed.companions.slice(0, 6).map((c, idx) => ({
          id: c?.id || `comp-${idx}`,
          name:
            typeof c?.name === "string" && c.name.trim()
              ? c.name.trim().slice(0, 40)
              : `เพื่อน #${idx + 2}`,
          role: typeof c?.role === "string" && c.role.trim() ? c.role.trim().slice(0, 28) : "",
          online: Boolean(c?.online),
          look: {
            avatarMode: ["monogram", "preset", "photo"].includes(c?.look?.avatarMode)
              ? c.look.avatarMode
              : "monogram",
            avatarPalette: PALETTE_MAP[c?.look?.avatarPalette]
              ? c.look.avatarPalette
              : COMPANION_PALETTE_CYCLE[idx % COMPANION_PALETTE_CYCLE.length],
            presetIcon: typeof c?.look?.presetIcon === "string" ? c.look.presetIcon : "",
            photoDataUrl: typeof c?.look?.photoDataUrl === "string" ? c.look.photoDataUrl : "",
            monogram: typeof c?.look?.monogram === "string" ? c.look.monogram.slice(0, 2) : "",
          },
        }))
      : [];

    const partyMode = ["solo", "duo", "group"].includes(parsed.partyMode)
      ? parsed.partyMode
      : companions.length >= 2
        ? "group"
        : companions.length === 1
          ? "duo"
          : "solo";

    return {
      partyMode,
      companions,
    };
  } catch {
    return {
      partyMode: "solo",
      companions: [],
    };
  }
}

export function saveRpgState(userOrId, nextState) {
  try {
    const storage = getAppStorage();
    storage.setItem(getStorageKey(userOrId), JSON.stringify(nextState));
  } catch {
    // ignore storage quota error
  }
  notifyRpgListeners();
  return nextState;
}

/**
 * Dynamic Traveler Tier computed automatically from user's real trip database stats:
 * - 15+ travel days -> Seasoned Traveler
 * - 3+ countries    -> Globetrotter
 * - 3-5 trips       -> Explorer
 * - 1-2 trips (or 0)-> First-Timer
 */
export function computeTravelerTier({ tripCount = 0, totalDays = 0, countryCount = 0 } = {}) {
  if (totalDays >= 15) {
    return {
      id: "seasoned",
      label: "Seasoned Traveler",
      th: "Seasoned Traveler",
      en: "Seasoned Traveler",
      criteriaTh: "15+ วันเดินทาง",
      criteriaEn: "15+ travel days",
      tone: "seasoned",
    };
  }
  if (countryCount >= 3) {
    return {
      id: "globetrotter",
      label: "Globetrotter",
      th: "Globetrotter",
      en: "Globetrotter",
      criteriaTh: "3+ ประเทศ",
      criteriaEn: "3+ countries",
      tone: "globetrotter",
    };
  }
  if (tripCount >= 3) {
    return {
      id: "explorer",
      label: "Explorer",
      th: "Explorer",
      en: "Explorer",
      criteriaTh: "3–5 ทริป",
      criteriaEn: "3–5 trips",
      tone: "explorer",
    };
  }
  return {
    id: "first-timer",
    label: "First-Timer",
    th: "First-Timer",
    en: "First-Timer",
    criteriaTh: tripCount >= 1 ? "1–2 ทริป" : "เริ่มต้นเดินทาง",
    criteriaEn: tripCount >= 1 ? "1–2 trips" : "Getting started",
    tone: "first-timer",
  };
}

/**
 * Returns editorial member bubbles with full name, role, and online status
 * for Interactive Avatar Stack on Trip Cards & Trip Detail Covers.
 */
export function getTripCrewMembers({
  userId = "",
  nickname = "",
  look = DEFAULT_LOOK,
  photoUrl = "",
  count = 1,
  locale = "th",
} = {}) {
  const state = loadRpgState(userId);
  const safeCount = Math.max(1, Number(count) || 1);
  const maxVisible = 4;
  const visibleCount = Math.min(safeCount, maxVisible);

  const primaryName = String(nickname || "").trim() || (locale === "th" ? "คุณ" : "You");
  const primaryPalette = PALETTE_MAP[look?.avatarPalette] ? look.avatarPalette : "deep";

  const members = [
    {
      id: "owner",
      name: primaryName,
      role: "Planner",
      online: true,
      initial: getInitialFromName(look?.monogram || primaryName, "N"),
      look: {
        avatarMode: look?.avatarMode || (look?.presetIcon ? "preset" : look?.photoDataUrl || photoUrl ? "photo" : "monogram"),
        avatarPalette: primaryPalette,
        presetIcon: look?.presetIcon || "",
        photoDataUrl: look?.photoDataUrl || photoUrl || "",
        monogram: look?.monogram || "",
      },
    },
  ];

  const savedCompanions = Array.isArray(state.companions) ? state.companions : [];
  for (let i = 1; i < visibleCount; i++) {
    const saved = savedCompanions[i - 1];
    if (saved) {
      members.push({
        id: saved.id || `comp-${i}`,
        name: saved.name,
        role: saved.role || (locale === "th" ? "Co-Traveler" : "Co-Traveler"),
        online: Boolean(saved.online),
        initial: getInitialFromName(saved.look?.monogram || saved.name, String(i + 1)),
        look: saved.look,
      });
    } else {
      const fallbackPalette = COMPANION_PALETTE_CYCLE[(i - 1) % COMPANION_PALETTE_CYCLE.length];
      const fallbackLetters = ["P", "M", "K", "B"];
      const fallbackName = locale === "th" ? `เพื่อน #${i + 1}` : `Guest #${i + 1}`;
      members.push({
        id: `guest-${i}`,
        name: fallbackName,
        role: "Co-Traveler",
        online: false,
        initial: fallbackLetters[(i - 1) % fallbackLetters.length],
        look: {
          avatarMode: "monogram",
          avatarPalette: fallbackPalette,
          presetIcon: "",
          photoDataUrl: "",
          monogram: fallbackLetters[(i - 1) % fallbackLetters.length],
        },
      });
    }
  }

  return {
    members,
    total: safeCount,
    overflow: Math.max(0, safeCount - maxVisible),
  };
}

/**
 * Lightweight traveler stats summary + Dynamic Traveler Tier.
 */
export function computeTravelerProgress({ trips = [], savedCount = 0 } = {}) {
  const safeTrips = Array.isArray(trips) ? trips : [];
  let totalDays = 0;
  const countries = new Set();

  for (const trip of safeTrips) {
    const dayBuckets = Array.isArray(trip?.days)
      ? trip.days
      : Object.values(trip?.days || {});
    totalDays += Number(trip?.duration) > 0 ? Number(trip.duration) : dayBuckets.length;
    if (trip?.country && String(trip.country).trim()) {
      countries.add(String(trip.country).trim().toLowerCase());
    }
  }

  const tripCount = safeTrips.length;
  const countryCount = countries.size;
  const tier = computeTravelerTier({ tripCount, totalDays, countryCount });

  return {
    level: Math.max(1, tripCount),
    tripCount,
    totalDays,
    countryCount,
    savedCount: Number(savedCount) || 0,
    tier,
  };
}
