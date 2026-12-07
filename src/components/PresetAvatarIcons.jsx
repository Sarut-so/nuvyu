import React from "react";

/**
 * Clean Minimal Editorial Vector SVG Preset Icons for Nuvyu.
 * Color system: Cream (#fffaf0), Deep Ink (#142228), Terracotta (#E06D3B), Warm Sand (#e8c49a).
 * Designed on a unified 64x64 viewBox so every icon looks crisp on Dark Slate, Terracotta, or Sage circles.
 */

export const PRESET_AVATAR_ICONS = [
  // ================= CUTE & COOL ANIMALS (6 — Always Unlocked) =================
  {
    id: "shiba-scarf",
    category: "animals",
    th: "ชิบะใส่ผ้าพันคอ",
    en: "Shiba with Scarf",
    countryKey: null,
  },
  {
    id: "black-cat-shades",
    category: "animals",
    th: "แมวดำใส่แว่นกันแดด",
    en: "Cool Black Cat",
    countryKey: null,
  },
  {
    id: "orange-cat-coffee",
    category: "animals",
    th: "แมวส้มกับแก้วกาแฟ",
    en: "Orange Cat & Coffee",
    countryKey: null,
  },
  {
    id: "corgi-backpack",
    category: "animals",
    th: "คอร์กี้สะพายเป้",
    en: "Backpack Corgi",
    countryKey: null,
  },
  {
    id: "capybara-yuzu",
    category: "animals",
    th: "คาปิบาร่ามีส้มบนหัว",
    en: "Capybara & Yuzu",
    countryKey: null,
  },
  {
    id: "bear-aviator",
    category: "animals",
    th: "หมีหมวกนักบิน",
    en: "Aviator Bear",
    countryKey: null,
  },

  // ================= WORLD LANDMARKS (9 — Unlocked by Trip Country) =================
  {
    id: "fuji",
    category: "landmarks",
    th: "ภูเขาไฟฟูจิ",
    en: "Mt. Fuji",
    countryKey: "japan",
    countryTh: "ญี่ปุ่น",
    countryEn: "Japan",
  },
  {
    id: "tokyo-tower",
    category: "landmarks",
    th: "โตเกียวทาวเวอร์",
    en: "Tokyo Tower",
    countryKey: "japan",
    countryTh: "ญี่ปุ่น",
    countryEn: "Japan",
  },
  {
    id: "eiffel",
    category: "landmarks",
    th: "หอไอเฟล",
    en: "Eiffel Tower",
    countryKey: "france",
    countryTh: "ฝรั่งเศส",
    countryEn: "France",
  },
  {
    id: "colosseum",
    category: "landmarks",
    th: "โคลอสเซียม",
    en: "Colosseum",
    countryKey: "italy",
    countryTh: "อิตาลี",
    countryEn: "Italy",
  },
  {
    id: "swiss-alps",
    category: "landmarks",
    th: "เทือกเขาแอลป์",
    en: "Swiss Alps",
    countryKey: "switzerland",
    countryTh: "สวิตเซอร์แลนด์",
    countryEn: "Switzerland",
  },
  {
    id: "wat-arun",
    category: "landmarks",
    th: "วัดอรุณฯ",
    en: "Wat Arun",
    countryKey: "thailand",
    countryTh: "ไทย",
    countryEn: "Thailand",
  },
  {
    id: "n-seoul-tower",
    category: "landmarks",
    th: "N Seoul Tower",
    en: "N Seoul Tower",
    countryKey: "korea",
    countryTh: "เกาหลีใต้",
    countryEn: "South Korea",
  },
  {
    id: "liberty-torch",
    category: "landmarks",
    th: "คบเพลิงเทพีเสรีภาพ",
    en: "Liberty Torch",
    countryKey: "usa",
    countryTh: "สหรัฐอเมริกา",
    countryEn: "USA",
  },
  {
    id: "marina-bay",
    category: "landmarks",
    th: "Marina Bay Sands",
    en: "Marina Bay Sands",
    countryKey: "singapore",
    countryTh: "สิงคโปร์",
    countryEn: "Singapore",
  },
];

export const PRESET_ICON_MAP = Object.fromEntries(
  PRESET_AVATAR_ICONS.map((item) => [item.id, item])
);

const COUNTRY_MATCHERS = {
  japan: [
    "japan",
    "ญี่ปุ่น",
    "tokyo",
    "โตเกียว",
    "osaka",
    "โอซาก้า",
    "kyoto",
    "เกียวโต",
    "hokkaido",
    "ฮอกไกโด",
    "sapporo",
    "fukuoka",
    "fuji",
    "ฟูจิ",
    "yuzawa",
    "nagoya",
    "okinawa",
    "jp",
  ],
  france: ["france", "ฝรั่งเศส", "paris", "ปารีส", "lyon", "nice", "marseille", "fr"],
  italy: ["italy", "อิตาลี", "rome", "โรม", "milan", "มิลาน", "venice", "เวนิส", "florence", "naples", "it"],
  switzerland: [
    "switzerland",
    "swiss",
    "สวิตเซอร์แลนด์",
    "สวิส",
    "zurich",
    "ซูริค",
    "interlaken",
    "zermatt",
    "lucerne",
    "geneva",
    "grindelwald",
    "ch",
  ],
  thailand: [
    "thailand",
    "ไทย",
    "ประเทศไทย",
    "bangkok",
    "กรุงเทพ",
    "chiang mai",
    "เชียงใหม่",
    "phuket",
    "ภูเก็ต",
    "krabi",
    "samui",
    "pattaya",
    "hua hin",
    "th",
  ],
  korea: [
    "korea",
    "south korea",
    "เกาหลี",
    "เกาหลีใต้",
    "seoul",
    "โซล",
    "busan",
    "ปูซาน",
    "jeju",
    "เชจู",
    "incheon",
    "kr",
  ],
  usa: [
    "usa",
    "u.s.a",
    "united states",
    "america",
    "อเมริกา",
    "สหรัฐ",
    "new york",
    "นิวยอร์ก",
    "los angeles",
    "san francisco",
    "chicago",
    "las vegas",
    "seattle",
    "hawaii",
  ],
  singapore: ["singapore", "สิงคโปร์", "sentosa", "marina bay", "sg"],
};

/**
 * Returns a Set of unlocked countryKeys (e.g., "japan", "france")
 * derived from the user's trips (country, cities, and trip name).
 */
export function getUnlockedCountryKeys(trips = []) {
  const unlocked = new Set();
  const safeTrips = Array.isArray(trips) ? trips : [];

  for (const trip of safeTrips) {
    const haystack = [
      trip?.country || "",
      trip?.name || "",
      ...(Array.isArray(trip?.cities) ? trip.cities : []),
    ]
      .join(" ")
      .toLowerCase();

    if (!haystack.trim()) continue;

    for (const [countryKey, keywords] of Object.entries(COUNTRY_MATCHERS)) {
      if (unlocked.has(countryKey)) continue;
      for (const kw of keywords) {
        if (kw.length <= 2) {
          // Exact token match for 2-letter codes like "jp", "fr"
          if (new RegExp(`(^|[^a-z])${kw}([^a-z]|$)`, "i").test(haystack)) {
            unlocked.add(countryKey);
            break;
          }
        } else if (haystack.includes(kw)) {
          unlocked.add(countryKey);
          break;
        }
      }
    }
  }

  return unlocked;
}

export function isPresetIconUnlocked(iconId, unlockedCountries) {
  const item = PRESET_ICON_MAP[iconId];
  if (!item) return false;
  if (!item.countryKey) return true;
  if (!unlockedCountries) return false;
  return unlockedCountries.has(item.countryKey);
}

/**
 * Renders the crisp minimal editorial vector SVG for any of the 15 preset icons.
 */
export default function PresetAvatarIcon({ id, className = "", style = {} }) {
  const common = {
    viewBox: "0 0 64 64",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    className: `nv-preset-svg ${className}`.trim(),
    style: { width: "78%", height: "78%", display: "block", ...style },
    "aria-hidden": "true",
  };

  switch (id) {
    // 1. Shiba with Scarf
    case "shiba-scarf":
      return (
        <svg {...common}>
          {/* Ears */}
          <path d="M18 26 L15 12 L27 19 Z" fill="#e8b878" stroke="#142228" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M46 26 L49 12 L37 19 Z" fill="#e8b878" stroke="#142228" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M18.5 22 L17.5 15.5 L23.5 19.5 Z" fill="#fffaf0" />
          <path d="M45.5 22 L46.5 15.5 L40.5 19.5 Z" fill="#fffaf0" />
          {/* Head */}
          <ellipse cx="32" cy="31" rx="16.5" ry="14" fill="#e8b878" stroke="#142228" strokeWidth="2.2" />
          {/* Cream cheeks */}
          <path d="M17.5 34 C19 29 25 28 32 30 C39 28 45 29 46.5 34 C45 41 39 45 32 45 C25 45 19 41 17.5 34 Z" fill="#fffaf0" />
          {/* Brows & Eyes */}
          <circle cx="25.5" cy="26" r="1.4" fill="#fffaf0" />
          <circle cx="38.5" cy="26" r="1.4" fill="#fffaf0" />
          <circle cx="25.5" cy="30.5" r="2" fill="#142228" />
          <circle cx="38.5" cy="30.5" r="2" fill="#142228" />
          {/* Nose & smile */}
          <ellipse cx="32" cy="34.5" rx="2.5" ry="1.8" fill="#142228" />
          <path d="M29 38 Q32 40.5 35 38" stroke="#142228" strokeWidth="1.9" strokeLinecap="round" />
          {/* Terracotta Scarf */}
          <path d="M18 44 Q32 49 46 44 L44 51 Q32 55 20 51 Z" fill="#E06D3B" stroke="#142228" strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M36 48 L43 47 L45 57 L38 56 Z" fill="#E06D3B" stroke="#142228" strokeWidth="2" strokeLinejoin="round" />
          <line x1="25" y1="48" x2="34" y2="49" stroke="#fffaf0" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
        </svg>
      );

    // 2. Black Cat with Sunglasses
    case "black-cat-shades":
      return (
        <svg {...common}>
          {/* Ears */}
          <path d="M18 28 L16 12 L29 20 Z" fill="#142228" stroke="#fffaf0" strokeWidth="2" strokeLinejoin="round" />
          <path d="M46 28 L48 12 L35 20 Z" fill="#142228" stroke="#fffaf0" strokeWidth="2" strokeLinejoin="round" />
          {/* Head */}
          <ellipse cx="32" cy="35" rx="16.5" ry="14.5" fill="#142228" stroke="#fffaf0" strokeWidth="2" />
          {/* Cool Sunglasses */}
          <rect x="17" y="29" width="12.5" height="8" rx="3" fill="#E06D3B" stroke="#fffaf0" strokeWidth="2" />
          <rect x="34.5" y="29" width="12.5" height="8" rx="3" fill="#E06D3B" stroke="#fffaf0" strokeWidth="2" />
          <line x1="29.5" y1="32" x2="34.5" y2="32" stroke="#fffaf0" strokeWidth="2" />
          <line x1="20" y1="32" x2="23" y2="35" stroke="#fffaf0" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
          <line x1="37.5" y1="32" x2="40.5" y2="35" stroke="#fffaf0" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
          {/* Whiskers & Nose */}
          <path d="M30.5 40 L33.5 40 L32 42 Z" fill="#fffaf0" />
          <path d="M29.5 44 Q32 46 34.5 44" stroke="#fffaf0" strokeWidth="1.7" strokeLinecap="round" />
          <line x1="12" y1="39" x2="19" y2="40" stroke="#fffaf0" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
          <line x1="13" y1="43" x2="19.5" y2="42.5" stroke="#fffaf0" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
          <line x1="52" y1="39" x2="45" y2="40" stroke="#fffaf0" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
          <line x1="51" y1="43" x2="44.5" y2="42.5" stroke="#fffaf0" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
        </svg>
      );

    // 3. Orange Cat with Coffee Cup
    case "orange-cat-coffee":
      return (
        <svg {...common}>
          {/* Cat Ears & Head (shifted slightly left) */}
          <path d="M14 26 L13 13 L24 19 Z" fill="#f0a25a" stroke="#142228" strokeWidth="2" strokeLinejoin="round" />
          <path d="M38 26 L39 13 L28 19 Z" fill="#f0a25a" stroke="#142228" strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="26" cy="31" rx="14" ry="12.5" fill="#f0a25a" stroke="#142228" strokeWidth="2" />
          {/* Tabby stripes */}
          <line x1="26" y1="19" x2="26" y2="23" stroke="#E06D3B" strokeWidth="2" strokeLinecap="round" />
          <line x1="22" y1="20" x2="23" y2="23" stroke="#E06D3B" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="30" y1="20" x2="29" y2="23" stroke="#E06D3B" strokeWidth="1.8" strokeLinecap="round" />
          {/* Happy eyes & muzzle */}
          <path d="M19.5 30 Q21.5 28 23.5 30" stroke="#142228" strokeWidth="2" strokeLinecap="round" />
          <path d="M28.5 30 Q30.5 28 32.5 30" stroke="#142228" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="26" cy="35" rx="5.5" ry="3.8" fill="#fffaf0" />
          <circle cx="26" cy="33.5" r="1.4" fill="#142228" />
          {/* Coffee Cup (right foreground) */}
          <path d="M39 36 H53 L51 54 H41 Z" fill="#fffaf0" stroke="#142228" strokeWidth="2" strokeLinejoin="round" />
          <rect x="37.5" y="32.5" width="17" height="4" rx="1.8" fill="#142228" />
          <path d="M40.3 42 H51.7 L51.1 48 H40.9 Z" fill="#E06D3B" />
          {/* Steam */}
          <path d="M43.5 29 Q42.5 26 44 24" stroke="#fffaf0" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M48.5 29 Q47.5 26 49 24" stroke="#fffaf0" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    // 4. Corgi with Backpack
    case "corgi-backpack":
      return (
        <svg {...common}>
          {/* Backpack behind */}
          <rect x="14" y="36" width="36" height="17" rx="7" fill="#E06D3B" stroke="#142228" strokeWidth="2.1" />
          <line x1="20" y1="43" x2="44" y2="43" stroke="#fffaf0" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
          {/* Big Corgi Ears */}
          <path d="M18 26 C12 16 14 10 21 12 C25 14 27 19 27 23 Z" fill="#e89d58" stroke="#142228" strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M46 26 C52 16 50 10 43 12 C39 14 37 19 37 23 Z" fill="#e89d58" stroke="#142228" strokeWidth="2.1" strokeLinejoin="round" />
          {/* Head */}
          <ellipse cx="32" cy="32" rx="15" ry="13" fill="#e89d58" stroke="#142228" strokeWidth="2.1" />
          {/* White blaze & chest */}
          <path d="M32 21 C34 26 35 30 42 33 C43 40 38 45 32 45 C26 45 21 40 22 33 C29 30 30 26 32 21 Z" fill="#fffaf0" />
          {/* Eyes & big smile */}
          <circle cx="25.5" cy="30" r="2" fill="#142228" />
          <circle cx="38.5" cy="30" r="2" fill="#142228" />
          <ellipse cx="32" cy="34.5" rx="2.4" ry="1.7" fill="#142228" />
          <path d="M28.5 38 Q32 41.5 35.5 38" stroke="#142228" strokeWidth="1.9" strokeLinecap="round" />
          {/* Backpack straps on chest */}
          <path d="M22 44 L23 53" stroke="#142228" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M42 44 L41 53" stroke="#142228" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );

    // 5. Capybara with Yuzu/Orange on Head
    case "capybara-yuzu":
      return (
        <svg {...common}>
          {/* Yuzu Orange on top */}
          <circle cx="32" cy="16" r="6" fill="#E06D3B" stroke="#142228" strokeWidth="2" />
          <path d="M32 10 Q36 6 39 9 Q36 12 32 10 Z" fill="#6ca372" stroke="#142228" strokeWidth="1.6" strokeLinejoin="round" />
          {/* Small round ears */}
          <circle cx="19" cy="24" r="3.6" fill="#a87c54" stroke="#142228" strokeWidth="2" />
          <circle cx="45" cy="24" r="3.6" fill="#a87c54" stroke="#142228" strokeWidth="2" />
          {/* Chill square-rounded Capybara Head */}
          <rect x="14" y="22" width="36" height="27" rx="12.5" fill="#c2946a" stroke="#142228" strokeWidth="2.2" />
          {/* Snout patch */}
          <rect x="21" y="32" width="22" height="14" rx="7" fill="#a87c54" />
          {/* Zen closed eyes */}
          <line x1="21" y1="30" x2="26" y2="30" stroke="#142228" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="38" y1="30" x2="43" y2="30" stroke="#142228" strokeWidth="2.2" strokeLinecap="round" />
          {/* Nostrils & tiny calm mouth */}
          <circle cx="28" cy="36" r="1.4" fill="#142228" />
          <circle cx="36" cy="36" r="1.4" fill="#142228" />
          <path d="M32 37.5 V41 M29.5 41.5 Q32 43 34.5 41.5" stroke="#142228" strokeWidth="1.8" strokeLinecap="round" />
          {/* Hot spring steam / water line */}
          <path d="M16 53 Q24 50.5 32 53 Q40 55.5 48 53" stroke="#fffaf0" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
        </svg>
      );

    // 6. Bear with Aviator Cap & Goggles
    case "bear-aviator":
      return (
        <svg {...common}>
          {/* Round bear ears */}
          <circle cx="18" cy="22" r="6" fill="#b37f54" stroke="#142228" strokeWidth="2.1" />
          <circle cx="46" cy="22" r="6" fill="#b37f54" stroke="#142228" strokeWidth="2.1" />
          {/* Bear head */}
          <circle cx="32" cy="35" r="15.5" fill="#b37f54" stroke="#142228" strokeWidth="2.1" />
          {/* Aviator cap dome */}
          <path d="M16.5 31 C16.5 21 23 16 32 16 C41 16 47.5 21 47.5 31 Z" fill="#142228" stroke="#fffaf0" strokeWidth="1.6" />
          {/* Vintage Goggles */}
          <circle cx="25.5" cy="24.5" r="5" fill="#fffaf0" stroke="#E06D3B" strokeWidth="2.2" />
          <circle cx="38.5" cy="24.5" r="5" fill="#fffaf0" stroke="#E06D3B" strokeWidth="2.2" />
          <line x1="30.5" y1="24.5" x2="33.5" y2="24.5" stroke="#E06D3B" strokeWidth="2.2" />
          {/* Eyes & cream snout */}
          <circle cx="25.5" cy="35" r="1.9" fill="#142228" />
          <circle cx="38.5" cy="35" r="1.9" fill="#142228" />
          <ellipse cx="32" cy="41.5" rx="7" ry="5.2" fill="#fffaf0" />
          <ellipse cx="32" cy="39.5" rx="2.6" ry="1.8" fill="#142228" />
          <path d="M29.5 43.5 Q32 45.5 34.5 43.5" stroke="#142228" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    // 7. Mt. Fuji (Japan)
    case "fuji":
      return (
        <svg {...common}>
          {/* Rising Sun */}
          <circle cx="45" cy="20" r="6.5" fill="#E06D3B" />
          {/* Mountain body */}
          <path d="M9 48 L25.5 23 H38.5 L55 48 Z" fill="#fffaf0" stroke="#142228" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Mountain lower dark slope */}
          <path d="M18.5 33.5 L24 36 L28.5 32.5 L32 36 L36 32.5 L40.5 36 L45.5 33.5 L55 48 H9 Z" fill="#142228" opacity="0.22" />
          {/* Snow cap outline */}
          <path d="M20.5 31 L25 34.5 L29 31.5 L32 34.5 L35.5 31.5 L39.5 34.5 L43.5 31" stroke="#142228" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Minimal mist line */}
          <line x1="13" y1="53" x2="51" y2="53" stroke="#fffaf0" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
        </svg>
      );

    // 8. Tokyo Tower (Japan)
    case "tokyo-tower":
      return (
        <svg {...common}>
          {/* Spire */}
          <line x1="32" y1="8" x2="32" y2="18" stroke="#fffaf0" strokeWidth="2.2" strokeLinecap="round" />
          {/* Main tower silhouette */}
          <path d="M32 14 L22 52 H27 L29.5 43 H34.5 L37 52 H42 L32 14 Z" fill="#E06D3B" stroke="#fffaf0" strokeWidth="2" strokeLinejoin="round" />
          {/* White bands */}
          <rect x="27" y="25" width="10" height="4" rx="1" fill="#fffaf0" />
          <rect x="24" y="36" width="16" height="4.5" rx="1.2" fill="#fffaf0" />
          {/* Base arch */}
          <path d="M28 52 Q32 45 36 52" stroke="#fffaf0" strokeWidth="2" fill="none" />
          <line x1="16" y1="52" x2="48" y2="52" stroke="#fffaf0" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    // 9. Eiffel Tower (France)
    case "eiffel":
      return (
        <svg {...common}>
          <line x1="32" y1="8" x2="32" y2="15" stroke="#fffaf0" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M32 14 C31 27 28 39 18 52 H24.5 C26.5 46 28.5 43.5 32 43.5 C35.5 43.5 37.5 46 39.5 52 H46 C36 39 33 27 32 14 Z" fill="#fffaf0" stroke="#142228" strokeWidth="2" strokeLinejoin="round" />
          {/* Decks */}
          <rect x="26" y="28" width="12" height="3" rx="1" fill="#E06D3B" />
          <rect x="22" y="38" width="20" height="3.5" rx="1" fill="#E06D3B" />
          <line x1="14" y1="52" x2="50" y2="52" stroke="#fffaf0" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    // 10. Colosseum (Italy)
    case "colosseum":
      return (
        <svg {...common}>
          {/* Stepped amphitheater silhouette */}
          <path d="M12 49 V26 H25 V21 H42 V28 H52 V49 Z" fill="#fffaf0" stroke="#142228" strokeWidth="2.1" strokeLinejoin="round" />
          {/* Terracotta horizontal cornice */}
          <line x1="12" y1="36" x2="52" y2="36" stroke="#E06D3B" strokeWidth="2.4" />
          {/* Arches Row 1 */}
          <path d="M17 49 V42 A2.5 2.5 0 0 1 22 42 V49" fill="#142228" />
          <path d="M29.5 49 V42 A2.5 2.5 0 0 1 34.5 42 V49" fill="#142228" />
          <path d="M42 49 V42 A2.5 2.5 0 0 1 47 42 V49" fill="#142228" />
          {/* Arches Row 2 */}
          <path d="M17 34 V30 A2 2 0 0 1 21 30 V34" fill="#142228" />
          <path d="M30 34 V28 A2 2 0 0 1 34 28 V34" fill="#142228" />
          <path d="M43 34 V31 A2 2 0 0 1 47 31 V34" fill="#142228" />
          <line x1="10" y1="49" x2="54" y2="49" stroke="#fffaf0" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    // 11. Swiss Alps (Switzerland)
    case "swiss-alps":
      return (
        <svg {...common}>
          {/* Back peak */}
          <path d="M8 49 L22 25 L34 49 Z" fill="#fffaf0" opacity="0.72" stroke="#142228" strokeWidth="2" strokeLinejoin="round" />
          {/* Main sharp Matterhorn-style peak */}
          <path d="M21 49 L38 15 L55 49 Z" fill="#fffaf0" stroke="#142228" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Shadow ridge */}
          <path d="M38 15 L36 33 L42 49 H55 Z" fill="#142228" opacity="0.2" />
          {/* Little Swiss Cross badge */}
          <circle cx="17" cy="18" r="6" fill="#E06D3B" />
          <path d="M17 14.8 V21.2 M13.8 18 H20.2" stroke="#fffaf0" strokeWidth="2.1" strokeLinecap="round" />
          <line x1="10" y1="49" x2="54" y2="49" stroke="#fffaf0" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    // 12. Wat Arun (Thailand)
    case "wat-arun":
      return (
        <svg {...common}>
          {/* Central Prang */}
          <path d="M32 10 L35.5 22 L38 35 L42 49 H22 L26 35 L28.5 22 Z" fill="#fffaf0" stroke="#142228" strokeWidth="2.1" strokeLinejoin="round" />
          {/* Side Prangs */}
          <path d="M16 28 L19.5 38 L22 49 H11 L13 38 Z" fill="#fffaf0" stroke="#142228" strokeWidth="2" strokeLinejoin="round" />
          <path d="M48 28 L51 38 L53 49 H42 L44.5 38 Z" fill="#fffaf0" stroke="#142228" strokeWidth="2" strokeLinejoin="round" />
          {/* Terracotta ornamental tiers */}
          <line x1="27" y1="27" x2="37" y2="27" stroke="#E06D3B" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="25" y1="35" x2="39" y2="35" stroke="#E06D3B" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="23" y1="43" x2="41" y2="43" stroke="#E06D3B" strokeWidth="2.2" strokeLinecap="round" />
          {/* Chao Phraya ripple */}
          <path d="M12 53 Q22 50.5 32 53 Q42 55.5 52 53" stroke="#fffaf0" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
        </svg>
      );

    // 13. N Seoul Tower (South Korea)
    case "n-seoul-tower":
      return (
        <svg {...common}>
          {/* Antenna */}
          <line x1="32" y1="8" x2="32" y2="19" stroke="#fffaf0" strokeWidth="2.2" strokeLinecap="round" />
          {/* Observation Pod */}
          <rect x="21" y="19" width="22" height="10" rx="3" fill="#fffaf0" stroke="#142228" strokeWidth="2.1" />
          <rect x="21" y="23" width="22" height="3.2" fill="#E06D3B" />
          {/* Column */}
          <rect x="29.5" y="29" width="5" height="19" fill="#fffaf0" stroke="#142228" strokeWidth="2" />
          {/* Namsan Hill */}
          <path d="M12 52 Q32 42 52 52" fill="#fffaf0" opacity="0.28" stroke="#fffaf0" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    // 14. Statue of Liberty Torch (USA)
    case "liberty-torch":
      return (
        <svg {...common}>
          {/* Flame */}
          <path d="M32 10 C37 15 39 20 36 25 C34.5 27 33 27.5 32 27.5 C28 27.5 26 23.5 28 19 C29.5 16 31.5 13.5 32 10 Z" fill="#E06D3B" stroke="#fffaf0" strokeWidth="2" strokeLinejoin="round" />
          {/* Torch Balcony */}
          <rect x="23" y="28" width="18" height="4.5" rx="2" fill="#fffaf0" stroke="#142228" strokeWidth="2" />
          <path d="M25.5 32.5 H38.5 L36.5 39 H27.5 Z" fill="#fffaf0" stroke="#142228" strokeWidth="2" strokeLinejoin="round" />
          {/* Handle */}
          <path d="M29 39 H35 L34 54 H30 Z" fill="#fffaf0" stroke="#142228" strokeWidth="2" strokeLinejoin="round" />
          {/* Light rays */}
          <line x1="20" y1="16" x2="23" y2="18" stroke="#fffaf0" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="44" y1="16" x2="41" y2="18" stroke="#fffaf0" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    // 15. Marina Bay Sands (Singapore)
    case "marina-bay":
      return (
        <svg {...common}>
          {/* SkyPark Boat Deck */}
          <path d="M10 24 C20 20 44 20 55 22 C52 27 45 28 32 28 H13 Z" fill="#E06D3B" stroke="#fffaf0" strokeWidth="2" strokeLinejoin="round" />
          {/* Three Iconic Towers */}
          <path d="M16 28 H22 L20.5 49 H14.5 Z" fill="#fffaf0" stroke="#142228" strokeWidth="2" strokeLinejoin="round" />
          <path d="M29 28 H35 L34 49 H28 Z" fill="#fffaf0" stroke="#142228" strokeWidth="2" strokeLinejoin="round" />
          <path d="M42 28 H48 L47.5 49 H41.5 Z" fill="#fffaf0" stroke="#142228" strokeWidth="2" strokeLinejoin="round" />
          {/* Bay Waterline */}
          <line x1="11" y1="53" x2="53" y2="53" stroke="#fffaf0" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
        </svg>
      );

    default:
      return null;
  }
}
