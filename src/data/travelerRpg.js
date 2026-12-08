import { getAppStorage } from "./safeStorage.js";
import { findDestinationByPlace } from "./destinations.js";
import { COUNTRY_MATCHERS, detectTripCountryKey } from "../components/PresetAvatarIcons.jsx";

/**
 * Minimal Editorial Avatar, Dynamic Traveler Tier, Visited Countries & Interactive Trip Crew data layer.
 */

export const AVATAR_PALETTES = [
  {
    id: "deep",
    th: "Deep Slate",
    en: "Deep Slate",
    bg: "#1D3036",
    solid: "#1D3036",
    ring: "#E06D3B",
    text: "#FDFBF7",
  },
  {
    id: "terracotta",
    th: "Terracotta",
    en: "Terracotta",
    bg: "#E06D3B",
    solid: "#E06D3B",
    ring: "#1D3036",
    text: "#FDFBF7",
  },
  {
    id: "sage",
    th: "Sage Green",
    en: "Sage Green",
    bg: "#526658",
    solid: "#526658",
    ring: "#E06D3B",
    text: "#FDFBF7",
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
  avatarPalette: { th: "สีพื้นหลัง", en: "Background Color" },
};

export const PARTY_MODES = [
  { id: "solo", th: "เดี่ยว", en: "Solo", targetCount: 1 },
  { id: "duo", th: "คู่", en: "Duo", targetCount: 2 },
  { id: "group", th: "แก๊ง", en: "Group", targetCount: 3 },
];

export const TRAVELER_CLASSES = [
  { id: "explorer", th: "Explorer", en: "Explorer" },
];

const COMPANION_PALETTE_CYCLE = ["terracotta", "sage", "deep"];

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
    role: "Co-traveler",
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

function getPhotoStorageKey(userOrId) {
  const uid = typeof userOrId === "string" ? userOrId : userOrId?.id;
  return uid ? `nuvyu.avatar.photo.${uid}` : "nuvyu.avatar.photo.guest";
}

export function loadLocalAvatarPhoto(userOrId) {
  try {
    const val = getAppStorage().getItem(getPhotoStorageKey(userOrId));
    return typeof val === "string" && val.startsWith("data:image/") ? val : "";
  } catch {
    return "";
  }
}

export function saveLocalAvatarPhoto(userOrId, dataUrl) {
  try {
    const storage = getAppStorage();
    const key = getPhotoStorageKey(userOrId);
    if (typeof dataUrl === "string" && dataUrl.startsWith("data:image/")) {
      storage.setItem(key, dataUrl);
    } else {
      storage.removeItem(key);
    }
  } catch {
    // ignore quota errors
  }
  notifyRpgListeners();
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
      // ignore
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
          role: typeof c?.role === "string" && c.role.trim() ? c.role.trim().slice(0, 28) : "Co-traveler",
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
    // ignore
  }
  notifyRpgListeners();
  return nextState;
}

/**
 * Dynamic Traveler Tier computed automatically from user's real trip database stats:
 * - 3+ countries    -> Globetrotter
 * - 15+ travel days -> Seasoned Traveler
 * - 3-5 trips       -> Explorer
 * - 1-2 trips (or 0)-> First-Timer
 */
export function computeTravelerTier({ tripCount = 0, totalDays = 0, countryCount = 0 } = {}) {
  if (totalDays >= 15) {
    return {
      id: "seasoned",
      label: "Seasoned Traveler",
      level: 3,
      criteriaTh: `${totalDays} วันเดินทาง`,
      criteriaEn: `${totalDays} travel days`,
      tone: "seasoned",
    };
  }
  if (countryCount >= 3) {
    return {
      id: "globetrotter",
      label: "Globetrotter",
      level: 3,
      criteriaTh: `${countryCount} ประเทศ`,
      criteriaEn: `${countryCount} countries`,
      tone: "globetrotter",
    };
  }
  if (tripCount >= 3) {
    return {
      id: "explorer",
      label: "Explorer",
      level: 2,
      criteriaTh: `${tripCount} ทริป`,
      criteriaEn: `${tripCount} trips`,
      tone: "explorer",
    };
  }
  return {
    id: "first-timer",
    label: "First-Timer",
    level: 1,
    criteriaTh: tripCount >= 1 ? `${tripCount} ทริป` : "เริ่มต้นเดินทาง",
    criteriaEn: tripCount >= 1 ? `${tripCount} trip(s)` : "Getting started",
    tone: "first-timer",
  };
}

const EXTRA_COUNTRY_CODE_MATCHERS = [
  ["vn", ["vietnam", "เวียดนาม", "hanoi", "ฮานอย", "ho chi minh", "โฮจิมินห์", "da nang", "ดานัง", "sapa", "ซาปา", "phu quoc", "ฟูก๊วก"]],
  ["tw", ["taiwan", "ไต้หวัน", "taipei", "ไทเป", "taichung", "kaohsiung", "jiufen"]],
  ["hk", ["hong kong", "hongkong", "ฮ่องกง"]],
  ["cn", ["china", "จีน", "beijing", "ปักกิ่ง", "shanghai", "เซี่ยงไฮ้", "chengdu", "เฉิงตู", "guangzhou", "shenzhen", "harbin", "chongqing"]],
  ["gb", ["united kingdom", "britain", "england", "scotland", "อังกฤษ", "สหราชอาณาจักร", "london", "ลอนดอน", "edinburgh", "manchester"]],
  ["de", ["germany", "เยอรมนี", "เยอรมัน", "berlin", "เบอร์ลิน", "munich", "มิวนิก", "frankfurt"]],
  ["es", ["spain", "สเปน", "barcelona", "บาร์เซโลนา", "madrid", "มาดริด", "seville"]],
  ["pt", ["portugal", "โปรตุเกส", "lisbon", "ลิสบอน", "porto"]],
  ["id", ["indonesia", "อินโดนีเซีย", "bali", "บาหลี", "jakarta", "ubud"]],
  ["my", ["malaysia", "มาเลเซีย", "kuala lumpur", "กัวลาลัมเปอร์", "penang", "ปีนัง"]],
  ["la", ["laos", "ลาว", "vientiane", "เวียงจันทน์", "luang prabang", "หลวงพระบาง"]],
  ["au", ["australia", "ออสเตรเลีย", "sydney", "ซิดนีย์", "melbourne", "เมลเบิร์น"]],
  ["nz", ["new zealand", "นิวซีแลนด์", "auckland", "โอ๊คแลนด์", "queenstown"]],
  ["ca", ["canada", "แคนาดา", "toronto", "vancouver", "banff", "แบนฟ์"]],
  ["nl", ["netherlands", "holland", "เนเธอร์แลนด์", "amsterdam", "อัมสเตอร์ดัม"]],
  ["gr", ["greece", "กรีซ", "santorini", "ซานโตรินี", "athens", "เอเธนส์"]],
  ["no", ["norway", "นอร์เวย์", "oslo", "tromso", "geiranger"]],
  ["is", ["iceland", "ไอซ์แลนด์", "reykjavik"]],
  ["cz", ["czech", "czechia", "เช็ก", "prague", "ปราก"]],
  ["tr", ["turkey", "türkiye", "ตุรกี", "istanbul", "อิสตันบูล", "cappadocia", "คัปปาโดเกีย"]],
  ["ae", ["united arab emirates", "uae", "อาหรับเอมิเรตส์", "dubai", "ดูไบ", "abu dhabi"]],
  ["in", ["india", "อินเดีย", "delhi", "mumbai", "agra", "jaipur"]],
  ["mv", ["maldives", "มัลดีฟส์", "male"]],
  ["eg", ["egypt", "อียิปต์", "cairo", "ไคโร", "giza"]],
  ["ma", ["morocco", "โมร็อกโก", "marrakech", "มาร์ราเกช", "casablanca"]],
  ["jo", ["jordan", "จอร์แดน", "petra", "เพตรา", "amman"]],
  ["pe", ["peru", "เปรู", "cusco", "machu picchu", "มาชูปิกชู", "lima"]],
  ["br", ["brazil", "บราซิล", "rio", "ริโอ", "sao paulo"]],
  ["at", ["austria", "ออสเตรีย", "vienna", "เวียนนา", "hallstatt", "salzburg"]],
  ["be", ["belgium", "เบลเยียม", "brussels", "bruges"]],
  ["se", ["sweden", "สวีเดน", "stockholm"]],
  ["dk", ["denmark", "เดนมาร์ก", "copenhagen"]],
  ["fi", ["finland", "ฟินแลนด์", "helsinki", "rovaniemi"]],
];

export function resolveTripCountryCode(trip) {
  if (!trip) return null;
  const key = detectTripCountryKey(trip);
  if (key && COUNTRY_MATCHERS[key]?.code) {
    return COUNTRY_MATCHERS[key].code;
  }

  const rawCountry = String(trip.country || "").trim();
  if (/^[a-zA-Z]{2}$/.test(rawCountry)) {
    const lower = rawCountry.toLowerCase();
    return lower === "uk" ? "gb" : lower;
  }

  const cities = Array.isArray(trip.cities) ? trip.cities : [];
  for (const city of cities) {
    const hit = findDestinationByPlace(city);
    if (hit?.country) return hit.country.toLowerCase();
  }
  const nameHit = findDestinationByPlace(trip.name);
  if (nameHit?.country) return nameHit.country.toLowerCase();

  const haystack = [rawCountry, trip.name || "", ...cities].join(" ").toLowerCase();
  if (!haystack.trim()) return null;

  for (const [code, keywords] of EXTRA_COUNTRY_CODE_MATCHERS) {
    if (keywords.some((kw) => haystack.includes(kw))) {
      return code;
    }
  }
  return null;
}

/**
 * Computes visited countries breakdown for the interactive Countries Popover.
 */
export function getVisitedCountriesBreakdown(trips = [], locale = "th") {
  const safeTrips = Array.isArray(trips) ? trips : [];
  const counts = new Map();

  for (const trip of safeTrips) {
    const key = detectTripCountryKey(trip);
    if (key && COUNTRY_MATCHERS[key]) {
      const info = COUNTRY_MATCHERS[key];
      const existing = counts.get(key) || {
        key,
        countryCode: info.code || null,
        flag: info.flag,
        label: locale === "th" ? info.th : info.en,
        count: 0,
      };
      existing.count += 1;
      counts.set(key, existing);
    } else if (trip?.country && String(trip.country).trim()) {
      const raw = String(trip.country).trim();
      const norm = raw.toLowerCase();
      const existing = counts.get(norm) || {
        key: norm,
        countryCode: resolveTripCountryCode(trip),
        flag: "🌍",
        label: raw,
        count: 0,
      };
      existing.count += 1;
      counts.set(norm, existing);
    }
  }

  return Array.from(counts.values()).sort((a, b) => b.count - a.count);
}

/**
 * Derives next destination flag, short city tag, countdown days & GPS coordinates
 * for the 3D Flip Peek back face, Tier/Countdown pill toggle, and Active Trip Card.
 */
export function getNextTripInfo(trips = []) {
  const safeTrips = Array.isArray(trips) ? trips : [];
  if (safeTrips.length === 0) {
    return {
      hasTrip: false,
      countryCode: null,
      flag: "✈️",
      tag: "NUVYU",
      cityLabel: "Next Trip",
      daysUntil: null,
      duration: 0,
      coords: "13.7563° N, 100.5018° E",
      trip: null,
    };
  }

  const todayMs = new Date().setHours(0, 0, 0, 0);
  // Prefer nearest upcoming trip, otherwise latest trip
  let chosen = safeTrips[0];
  let bestDiff = Infinity;
  for (const tr of safeTrips) {
    if (tr?.start) {
      const ms = new Date(tr.start).setHours(0, 0, 0, 0);
      if (Number.isFinite(ms)) {
        const diff = Math.round((ms - todayMs) / 86400000);
        if (diff >= 0 && diff < bestDiff) {
          bestDiff = diff;
          chosen = tr;
        }
      }
    }
  }

  const countryKey = detectTripCountryKey(chosen);
  const matcher = countryKey ? COUNTRY_MATCHERS[countryKey] : null;
  const countryCode = matcher?.code || resolveTripCountryCode(chosen);
  const firstCity =
    (Array.isArray(chosen?.cities) && chosen.cities[0]) ||
    chosen?.country ||
    chosen?.name ||
    "TRIP";

  const dayBuckets = Array.isArray(chosen?.days)
    ? chosen.days
    : Object.values(chosen?.days || {});
  const duration = Number(chosen?.duration) > 0 ? Number(chosen.duration) : dayBuckets.length;

  return {
    hasTrip: true,
    countryCode,
    flag: matcher?.flag || "🌍",
    tag: String(firstCity).trim().slice(0, 10).toUpperCase(),
    cityLabel: String(firstCity).trim(),
    daysUntil: Number.isFinite(bestDiff) ? bestDiff : null,
    duration,
    coords: matcher?.coords || "35.6762° N, 139.6503° E",
    trip: chosen,
  };
}

/**
 * Returns editorial member bubbles with full name, role, and online status.
 */
export function getTripCrewMembers({
  userId = "",
  nickname = "",
  look = DEFAULT_LOOK,
  photoUrl = "",
  count = 1,
  locale = "th",
  selfOnline,
  onlineKeys,
} = {}) {
  const state = loadRpgState(userId);
  const safeCount = Math.max(1, Number(count) || 1);
  const maxVisible = 4;
  const visibleCount = Math.min(safeCount, maxVisible);

  const resolvedSelfOnline =
    typeof selfOnline === "boolean"
      ? selfOnline
      : typeof navigator !== "undefined"
        ? navigator.onLine !== false
        : true;

  const presenceSet =
    onlineKeys instanceof Set
      ? onlineKeys
      : Array.isArray(onlineKeys)
        ? new Set(onlineKeys.map((k) => String(k || "").trim().toLowerCase()).filter(Boolean))
        : new Set();

  const isPresent = (candidate) => {
    if (!resolvedSelfOnline || presenceSet.size === 0 || !candidate) return false;
    const checks = [candidate.id, candidate.userId, candidate.email, candidate.name];
    return checks.some((val) => {
      const k = String(val || "").trim().toLowerCase();
      return Boolean(k && presenceSet.has(k));
    });
  };

  const primaryName = String(nickname || "").trim() || (locale === "th" ? "คุณ" : "You");
  const primaryPalette = PALETTE_MAP[look?.avatarPalette] ? look.avatarPalette : "terracotta";

  const members = [
    {
      id: "owner",
      name: primaryName,
      role: "Planner",
      online: resolvedSelfOnline,
      initial: getInitialFromName(look?.monogram || primaryName, "N"),
      look: {
        avatarMode:
          look?.avatarMode ||
          (look?.presetIcon ? "preset" : look?.photoDataUrl || photoUrl ? "photo" : "monogram"),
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
        role: saved.role || "Co-traveler",
        online: isPresent(saved),
        initial: getInitialFromName(saved.look?.monogram || saved.name, String(i + 1)),
        look: saved.look,
      });
    } else {
      const fallbackPalette = COMPANION_PALETTE_CYCLE[i % COMPANION_PALETTE_CYCLE.length];
      const fallbackLetters = ["P", "M", "K", "B"];
      const fallbackName = locale === "th" ? `เพื่อน #${i + 1}` : `Guest #${i + 1}`;
      members.push({
        id: `guest-${i}`,
        name: fallbackName,
        role: "Co-traveler",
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

export function computeTravelerProgress({ trips = [], savedCount = 0 } = {}) {
  const safeTrips = Array.isArray(trips) ? trips : [];
  let totalDays = 0;
  const countries = new Set();

  for (const trip of safeTrips) {
    const dayBuckets = Array.isArray(trip?.days)
      ? trip.days
      : Object.values(trip?.days || {});
    totalDays += Number(trip?.duration) > 0 ? Number(trip.duration) : dayBuckets.length;
    const detected = detectTripCountryKey(trip);
    if (detected) {
      countries.add(detected);
    } else if (trip?.country && String(trip.country).trim()) {
      countries.add(String(trip.country).trim().toLowerCase());
    }
  }

  const tripCount = safeTrips.length;
  const countryCount = countries.size;
  const tier = computeTravelerTier({ tripCount, totalDays, countryCount });

  return {
    level: tier.level,
    tripCount,
    totalDays,
    countryCount,
    savedCount: Number(savedCount) || 0,
    tier,
  };
}
