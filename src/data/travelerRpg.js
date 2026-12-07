import { getAppStorage } from "./safeStorage.js";

/**
 * Minimal Editorial Avatar & Trip Crew data layer for Nuvyu.
 * Replaces the legacy cartoon/RPG wardrobe system with clean monogram palettes,
 * real profile photo support, and editorial trip member bubbles.
 */

export const AVATAR_PALETTES = [
  {
    id: "deep",
    th: "เขียวเข้ม · ส้มอิฐ",
    en: "Deep Teal · Terracotta",
    bg: "linear-gradient(135deg, #1a2e35 0%, #2f4d57 100%)",
    solid: "#1a2e35",
    ring: "#e86f3a",
    text: "#fffaf0",
  },
  {
    id: "terracotta",
    th: "ส้มอิฐ · เขียวเข้ม",
    en: "Terracotta · Deep Teal",
    bg: "linear-gradient(135deg, #e86f3a 0%, #c75625 100%)",
    solid: "#e86f3a",
    ring: "#1a2e35",
    text: "#fffaf0",
  },
  {
    id: "sage",
    th: "เขียวใบไม้ · ทองทราย",
    en: "Forest Sage · Warm Gold",
    bg: "linear-gradient(135deg, #4b6656 0%, #354d40 100%)",
    solid: "#4b6656",
    ring: "#d9a566",
    text: "#fffaf0",
  },
  {
    id: "sand",
    th: "ทรายอุ่น · เขียวเข้ม",
    en: "Warm Sand · Deep Teal",
    bg: "linear-gradient(135deg, #c28e54 0%, #996a37 100%)",
    solid: "#b8844c",
    ring: "#1a2e35",
    text: "#fffaf0",
  },
  {
    id: "slate",
    th: "เทานอร์ดิก · แชมเปญ",
    en: "Nordic Slate · Champagne",
    bg: "linear-gradient(135deg, #3b4d5c 0%, #24313c 100%)",
    solid: "#3b4d5c",
    ring: "#e6be8a",
    text: "#fffaf0",
  },
  {
    id: "plum",
    th: "พลัมหม่น · ส้มอิฐ",
    en: "Editorial Plum · Terracotta",
    bg: "linear-gradient(135deg, #5e3d4c 0%, #402733 100%)",
    solid: "#5e3d4c",
    ring: "#e86f3a",
    text: "#fffaf0",
  },
];

export const PALETTE_MAP = Object.fromEntries(AVATAR_PALETTES.map((p) => [p.id, p]));

export function getPaletteById(id) {
  return PALETTE_MAP[id] || AVATAR_PALETTES[0];
}

export const DEFAULT_LOOK = {
  avatarPalette: "deep",
  photoDataUrl: "",
  monogram: "",
};

// Kept for backward compatibility with nuvyuCore props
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
  // Strip leading emoji or punctuation if any, grab first grapheme/letter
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
    look: {
      avatarPalette: paletteId,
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
    const raw = storage.getItem(getStorageKey(userOrId)) || storage.getItem(getLegacyStorageKey(userOrId));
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
          name: typeof c?.name === "string" && c.name.trim() ? c.name.trim().slice(0, 40) : `เพื่อน #${idx + 2}`,
          look: {
            avatarPalette: PALETTE_MAP[c?.look?.avatarPalette]
              ? c.look.avatarPalette
              : COMPANION_PALETTE_CYCLE[idx % COMPANION_PALETTE_CYCLE.length],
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
 * Returns editorial member bubbles for trip cards & trip detail covers.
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
      initial: getInitialFromName(look?.monogram || primaryName, "N"),
      look: {
        avatarPalette: primaryPalette,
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
        initial: fallbackLetters[(i - 1) % fallbackLetters.length],
        look: {
          avatarPalette: fallbackPalette,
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
 * Lightweight traveler stats summary (kept for backward compatibility with nuvyuCore & AiAssistantPage).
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

  return {
    level: Math.max(1, safeTrips.length),
    tripCount: safeTrips.length,
    totalDays,
    countryCount: countries.size,
    savedCount: Number(savedCount) || 0,
  };
}
