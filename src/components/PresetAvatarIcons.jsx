import React from "react";

/**
 * Clean Minimal Editorial Vector SVG Preset Icons for Nuvyu.
 * Crafted to match the user's Minimal Editorial Interactive prototype:
 * - 7 Cute & Cool Animals (Golden Retriever, Shiba, Cool Black Cat, Sleepy Orange Cat, Corgi, Capybara, Aviator Bear)
 * - 9 World Landmarks (Mt. Fuji, Tokyo Tower, Wat Arun, Eiffel Tower, Colosseum, N Seoul Tower, Swiss Alps, Liberty Torch, Marina Bay Sands)
 */

export const PRESET_AVATAR_ICONS = [
  // ================= CUTE & COOL ANIMALS (7) =================
  {
    id: "golden",
    category: "animals",
    th: "Golden Retriever · โกลเด้นรีทรีฟเวอร์ใจดี",
    en: "Golden Retriever",
    shortTh: "โกลเด้น",
    shortEn: "Golden",
    countryKey: null,
  },
  {
    id: "shiba-scarf",
    category: "animals",
    th: "Shiba Traveler · ชิบะใส่ผ้าพันคอ",
    en: "Shiba Traveler",
    shortTh: "ชิบะ",
    shortEn: "Shiba",
    countryKey: null,
  },
  {
    id: "black-cat-shades",
    category: "animals",
    th: "Cool Black Cat · แมวดำแว่นกันแดด",
    en: "Cool Black Cat",
    shortTh: "แมวดำ",
    shortEn: "Cool Cat",
    countryKey: null,
  },
  {
    id: "orange-cat-coffee",
    category: "animals",
    th: "Sleepy Orange Cat · แมวส้มกับแก้วกาแฟ",
    en: "Sleepy Orange Cat",
    shortTh: "แมวส้ม",
    shortEn: "Cat & Coffee",
    countryKey: null,
  },
  {
    id: "bunny",
    category: "animals",
    th: "Travel Bunny · กระต่ายน้อยนักเดินทาง",
    en: "Travel Bunny",
    shortTh: "กระต่าย",
    shortEn: "Bunny",
    countryKey: null,
  },
  {
    id: "capybara-yuzu",
    category: "animals",
    th: "Capybara Onsen · คาปิบาร่าส้มยูซุ",
    en: "Capybara Onsen",
    shortTh: "คาปิบาร่า",
    shortEn: "Capybara",
    countryKey: null,
  },
  {
    id: "bear-aviator",
    category: "animals",
    th: "Aviator Bear · หมีนักบินรอบโลก",
    en: "Aviator Bear",
    shortTh: "หมีนักบิน",
    shortEn: "Aviator Bear",
    countryKey: null,
  },

  // ================= WORLD LANDMARKS (9 — Unlocked by Trip Country) =================
  {
    id: "fuji",
    category: "landmarks",
    th: "Mt. Fuji · ญี่ปุ่น",
    en: "Mt. Fuji · Japan",
    countryKey: "japan",
    countryTh: "ญี่ปุ่น",
    countryEn: "Japan",
  },
  {
    id: "tokyo-tower",
    category: "landmarks",
    th: "Tokyo Tower · ญี่ปุ่น",
    en: "Tokyo Tower · Japan",
    countryKey: "japan",
    countryTh: "ญี่ปุ่น",
    countryEn: "Japan",
  },
  {
    id: "wat-arun",
    category: "landmarks",
    th: "Wat Arun · ไทย",
    en: "Wat Arun · Thailand",
    countryKey: "thailand",
    countryTh: "ไทย",
    countryEn: "Thailand",
  },
  {
    id: "eiffel",
    category: "landmarks",
    th: "Eiffel Tower · ฝรั่งเศส",
    en: "Eiffel Tower · France",
    countryKey: "france",
    countryTh: "ฝรั่งเศส",
    countryEn: "France",
  },
  {
    id: "colosseum",
    category: "landmarks",
    th: "Colosseum · อิตาลี",
    en: "Colosseum · Italy",
    countryKey: "italy",
    countryTh: "อิตาลี",
    countryEn: "Italy",
  },
  {
    id: "n-seoul-tower",
    category: "landmarks",
    th: "N Seoul Tower · เกาหลีใต้",
    en: "N Seoul Tower · South Korea",
    countryKey: "korea",
    countryTh: "เกาหลีใต้",
    countryEn: "South Korea",
  },
  {
    id: "swiss-alps",
    category: "landmarks",
    th: "Swiss Alps · สวิตเซอร์แลนด์",
    en: "Swiss Alps · Switzerland",
    countryKey: "switzerland",
    countryTh: "สวิตเซอร์แลนด์",
    countryEn: "Switzerland",
  },
  {
    id: "liberty-torch",
    category: "landmarks",
    th: "Liberty Torch · สหรัฐอเมริกา",
    en: "Liberty Torch · USA",
    countryKey: "usa",
    countryTh: "สหรัฐอเมริกา",
    countryEn: "USA",
  },
  {
    id: "marina-bay",
    category: "landmarks",
    th: "Marina Bay Sands · สิงคโปร์",
    en: "Marina Bay Sands · Singapore",
    countryKey: "singapore",
    countryTh: "สิงคโปร์",
    countryEn: "Singapore",
  },
];

export const PRESET_ICON_MAP = Object.fromEntries(
  PRESET_AVATAR_ICONS.map((item) => [item.id, item])
);

export const COUNTRY_MATCHERS = {
  japan: {
    code: "jp",
    flag: "🇯🇵",
    th: "ญี่ปุ่น (Japan)",
    en: "Japan",
    coords: "35.6762° N, 139.6503° E",
    keywords: [
      "japan", "ญี่ปุ่น", "tokyo", "โตเกียว", "osaka", "โอซาก้า", "kyoto", "เกียวโต",
      "hokkaido", "ฮอกไกโด", "sapporo", "fukuoka", "fuji", "ฟูจิ", "yuzawa", "nagoya", "okinawa", "jp",
    ],
  },
  thailand: {
    code: "th",
    flag: "🇹🇭",
    th: "ไทย (Thailand)",
    en: "Thailand",
    coords: "13.7563° N, 100.5018° E",
    keywords: [
      "thailand", "ไทย", "ประเทศไทย", "bangkok", "กรุงเทพ", "chiang mai", "เชียงใหม่",
      "phuket", "ภูเก็ต", "krabi", "samui", "pattaya", "hua hin", "th",
    ],
  },
  france: {
    code: "fr",
    flag: "🇫🇷",
    th: "ฝรั่งเศส (France)",
    en: "France",
    coords: "48.8566° N, 2.3522° E",
    keywords: ["france", "ฝรั่งเศส", "paris", "ปารีส", "lyon", "nice", "marseille", "fr"],
  },
  italy: {
    code: "it",
    flag: "🇮🇹",
    th: "อิตาลี (Italy)",
    en: "Italy",
    coords: "41.9028° N, 12.4964° E",
    keywords: ["italy", "อิตาลี", "rome", "โรม", "milan", "มิลาน", "venice", "เวนิส", "florence", "naples", "it"],
  },
  switzerland: {
    code: "ch",
    flag: "🇨🇭",
    th: "สวิตเซอร์แลนด์ (Switzerland)",
    en: "Switzerland",
    coords: "46.8182° N, 8.2275° E",
    keywords: ["switzerland", "swiss", "สวิตเซอร์แลนด์", "สวิส", "zurich", "ซูริค", "interlaken", "zermatt", "lucerne", "geneva", "grindelwald", "ch"],
  },
  korea: {
    code: "kr",
    flag: "🇰🇷",
    th: "เกาหลีใต้ (South Korea)",
    en: "South Korea",
    coords: "37.5665° N, 126.9780° E",
    keywords: ["korea", "south korea", "เกาหลี", "เกาหลีใต้", "seoul", "โซล", "busan", "ปูซาน", "jeju", "เชจู", "incheon", "kr"],
  },
  usa: {
    code: "us",
    flag: "🇺🇸",
    th: "สหรัฐอเมริกา (USA)",
    en: "United States",
    coords: "40.7128° N, 74.0060° W",
    keywords: ["usa", "u.s.a", "united states", "america", "อเมริกา", "สหรัฐ", "new york", "นิวยอร์ก", "los angeles", "san francisco", "chicago", "las vegas", "seattle", "hawaii"],
  },
  singapore: {
    code: "sg",
    flag: "🇸🇬",
    th: "สิงคโปร์ (Singapore)",
    en: "Singapore",
    coords: "1.3521° N, 103.8198° E",
    keywords: ["singapore", "สิงคโปร์", "sentosa", "marina bay", "sg"],
  },
};

export function detectTripCountryKey(trip) {
  const haystack = [
    trip?.country || "",
    trip?.name || "",
    ...(Array.isArray(trip?.cities) ? trip.cities : []),
  ]
    .join(" ")
    .toLowerCase();

  if (!haystack.trim()) return null;

  for (const [countryKey, info] of Object.entries(COUNTRY_MATCHERS)) {
    for (const kw of info.keywords) {
      if (kw.length <= 2) {
        if (new RegExp(`(^|[^a-z])${kw}([^a-z]|$)`, "i").test(haystack)) {
          return countryKey;
        }
      } else if (haystack.includes(kw)) {
        return countryKey;
      }
    }
  }
  return null;
}

export function getUnlockedCountryKeys(trips = []) {
  const unlocked = new Set();
  const safeTrips = Array.isArray(trips) ? trips : [];
  for (const trip of safeTrips) {
    const key = detectTripCountryKey(trip);
    if (key) unlocked.add(key);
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
    // 0. Golden Retriever (Upgraded fluffy editorial style)
    case "golden":
      return (
        <svg {...common}>
          {/* Fluffy Golden Floppy Ears */}
          <path d="M19 20 C11 22 9 33 13 42 C15.5 46 21 44 22 37 Z" fill="#D5923A" stroke="#FDFBF7" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M45 20 C53 22 55 33 51 42 C48.5 46 43 44 42 37 Z" fill="#D5923A" stroke="#FDFBF7" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Fluffy Top Tuft & Head */}
          <path d="M27 14 Q32 10 37 14" stroke="#F4C77B" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="32" cy="29.5" rx="15.5" ry="14.5" fill="#F4C77B" stroke="#FDFBF7" strokeWidth="1.7" />
          {/* Warm Cream Muzzle */}
          <ellipse cx="32" cy="35.5" rx="9.5" ry="7.2" fill="#FDF5E4" />
          {/* Rosy Cheeks */}
          <ellipse cx="21.5" cy="32.5" rx="2.4" ry="1.4" fill="#E06D3B" opacity="0.35" />
          <ellipse cx="42.5" cy="32.5" rx="2.4" ry="1.4" fill="#E06D3B" opacity="0.35" />
          {/* Sparkling Happy Eyes */}
          <circle cx="25.5" cy="26.5" r="2.3" fill="#1D3036" />
          <circle cx="38.5" cy="26.5" r="2.3" fill="#1D3036" />
          <circle cx="26.3" cy="25.7" r="0.8" fill="#FDFBF7" />
          <circle cx="39.3" cy="25.7" r="0.8" fill="#FDFBF7" />
          {/* Cute Nose, Smile & Pink Tongue */}
          <ellipse cx="32" cy="32" rx="3.4" ry="2.3" fill="#1D3036" />
          <path d="M27.5 36.2 Q30 39 32 36.8 Q34 39 36.5 36.2" stroke="#1D3036" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M30 38.2 V41.5 C30 43.2 34 43.2 34 41.5 V38.2 Z" fill="#EB7B7B" />
          {/* Terracotta Explorer Bandana + Gold Tag */}
          <path d="M19.5 43.5 Q32 48.5 44.5 43.5 L32 55.5 Z" fill="#E06D3B" stroke="#FDFBF7" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="32" cy="48.5" r="2.1" fill="#F6D38C" stroke="#1D3036" strokeWidth="1.1" />
        </svg>
      );

    // 1. Shiba with Scarf
    case "shiba-scarf":
      return (
        <svg {...common}>
          <path d="M17 24L14 11L26 18" fill="#F5E6D3" stroke="#FDFBF7" strokeWidth="2" strokeLinejoin="round" />
          <path d="M47 24L50 11L38 18" fill="#F5E6D3" stroke="#FDFBF7" strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="32" cy="31" rx="17" ry="15" fill="#E8B87D" />
          <path d="M16 32C16 40 23 45 32 45C41 45 48 40 48 32C43 33 38 30 32 30C26 30 21 33 16 32Z" fill="#FDFBF7" />
          <circle cx="25" cy="28" r="2" fill="#1D3036" />
          <circle cx="39" cy="28" r="2" fill="#1D3036" />
          <ellipse cx="32" cy="33" rx="2.8" ry="2" fill="#1D3036" />
          <path d="M29 36.5Q32 39 35 36.5" stroke="#1D3036" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M18 44Q32 49 46 44L44 51Q32 55 20 51Z" fill="#E06D3B" stroke="#FDFBF7" strokeWidth="1.5" />
          <path d="M38 48L41 56L35 56L34 49" fill="#E06D3B" stroke="#FDFBF7" strokeWidth="1.3" />
        </svg>
      );

    // 2. Cool Black Cat with Sunglasses
    case "black-cat-shades":
      return (
        <svg {...common}>
          <path d="M17 25L15 11L27 19" fill="#182226" stroke="#FDFBF7" strokeWidth="2" strokeLinejoin="round" />
          <path d="M47 25L49 11L37 19" fill="#182226" stroke="#FDFBF7" strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="32" cy="33" rx="17" ry="15" fill="#182226" stroke="#FDFBF7" strokeWidth="1.8" />
          <rect x="17" y="26" width="13" height="8" rx="2" fill="#E06D3B" stroke="#FDFBF7" strokeWidth="1.8" />
          <rect x="34" y="26" width="13" height="8" rx="2" fill="#E06D3B" stroke="#FDFBF7" strokeWidth="1.8" />
          <line x1="30" y1="29" x2="34" y2="29" stroke="#FDFBF7" strokeWidth="2" />
          <line x1="20" y1="28" x2="23" y2="31" stroke="#FDFBF7" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="37" y1="28" x2="40" y2="31" stroke="#FDFBF7" strokeWidth="1.5" strokeLinecap="round" />
          <polygon points="32,37 30,35 34,35" fill="#F5E6D3" />
          <line x1="12" y1="36" x2="18" y2="37" stroke="#FDFBF7" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="46" y1="37" x2="52" y2="36" stroke="#FDFBF7" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    // 3. Sleepy Orange Cat with Coffee
    case "orange-cat-coffee":
      return (
        <svg {...common}>
          <path d="M18 24L16 12L27 19" fill="#E59858" stroke="#FDFBF7" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M46 24L48 12L37 19" fill="#E59858" stroke="#FDFBF7" strokeWidth="1.8" strokeLinejoin="round" />
          <ellipse cx="32" cy="31" rx="16" ry="14" fill="#E59858" />
          <line x1="32" y1="17" x2="32" y2="22" stroke="#B86B2B" strokeWidth="2" strokeLinecap="round" />
          <path d="M22 29Q25 32 28 29" stroke="#1D3036" strokeWidth="2" strokeLinecap="round" />
          <path d="M36 29Q39 32 42 29" stroke="#1D3036" strokeWidth="2" strokeLinecap="round" />
          <rect x="23" y="41" width="18" height="13" rx="2.5" fill="#FDFBF7" stroke="#1D3036" strokeWidth="1.5" />
          <path d="M41 44H44C45.5 44 45.5 50 44 50H41" stroke="#FDFBF7" strokeWidth="2" />
          <rect x="23" y="45" width="18" height="4" fill="#E06D3B" />
        </svg>
      );

    // 4. Travel Bunny (replaces Corgi, with fallback for saved corgi-backpack)
    case "bunny":
    case "corgi-backpack":
      return (
        <svg {...common}>
          {/* Tall Bunny Ears */}
          <ellipse cx="24" cy="17" rx="4.6" ry="11.5" transform="rotate(-10 24 17)" fill="#FDFBF7" stroke="#1D3036" strokeWidth="1.7" />
          <ellipse cx="40" cy="17" rx="4.6" ry="11.5" transform="rotate(10 40 17)" fill="#FDFBF7" stroke="#1D3036" strokeWidth="1.7" />
          {/* Soft Peach Inner Ears */}
          <ellipse cx="24.2" cy="17.5" rx="2.1" ry="7.2" transform="rotate(-10 24.2 17.5)" fill="#F0B39A" />
          <ellipse cx="39.8" cy="17.5" rx="2.1" ry="7.2" transform="rotate(10 39.8 17.5)" fill="#F0B39A" />
          {/* Fluffy Round Head */}
          <ellipse cx="32" cy="36" rx="15.5" ry="13" fill="#FDFBF7" stroke="#1D3036" strokeWidth="1.7" />
          {/* Cute Rosy Cheeks */}
          <ellipse cx="21.5" cy="38.5" rx="2.8" ry="1.6" fill="#E06D3B" opacity="0.35" />
          <ellipse cx="42.5" cy="38.5" rx="2.8" ry="1.6" fill="#E06D3B" opacity="0.35" />
          {/* Sparkling Eyes */}
          <circle cx="26" cy="34.5" r="2.1" fill="#1D3036" />
          <circle cx="38" cy="34.5" r="2.1" fill="#1D3036" />
          <circle cx="26.7" cy="33.8" r="0.7" fill="#FDFBF7" />
          <circle cx="38.7" cy="33.8" r="0.7" fill="#FDFBF7" />
          {/* Tiny Terracotta Nose & w-mouth */}
          <ellipse cx="32" cy="38" rx="2" ry="1.4" fill="#E06D3B" />
          <path d="M29 40.8 Q30.5 42.5 32 40.8 Q33.5 42.5 35 40.8" stroke="#1D3036" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          {/* Terracotta Bowtie Scarf */}
          <path d="M24 48.5 L32 51.5 L24 54.5 Z" fill="#E06D3B" stroke="#1D3036" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M40 48.5 L32 51.5 L40 54.5 Z" fill="#E06D3B" stroke="#1D3036" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="32" cy="51.5" r="2.1" fill="#FDFBF7" stroke="#1D3036" strokeWidth="1.2" />
        </svg>
      );

    // 5. Capybara Onsen
    case "capybara-yuzu":
      return (
        <svg {...common}>
          <rect x="17" y="23" width="30" height="22" rx="11" fill="#A67B5B" stroke="#FDFBF7" strokeWidth="1.8" />
          <circle cx="21" cy="23" r="3.5" fill="#7A563C" />
          <circle cx="43" cy="23" r="3.5" fill="#7A563C" />
          <line x1="23" y1="31" x2="28" y2="31" stroke="#1D3036" strokeWidth="2" strokeLinecap="round" />
          <line x1="36" y1="31" x2="41" y2="31" stroke="#1D3036" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="32" cy="36" rx="4" ry="2.5" fill="#5C3D28" />
          <circle cx="32" cy="18" r="5.5" fill="#E06D3B" stroke="#FDFBF7" strokeWidth="1.5" />
          <path d="M32 12.5C34 10 37 11 36 13" stroke="#76A87E" strokeWidth="2" strokeLinecap="round" />
          <path d="M13 48Q22 45 32 48T51 48" stroke="#FDFBF7" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    // 6. Aviator Bear
    case "bear-aviator":
      return (
        <svg {...common}>
          <circle cx="32" cy="33" r="15" fill="#8D6346" />
          <path d="M17 32C17 21 23 16 32 16C41 16 47 21 47 32V40L42 37V31H22V37L17 40V32Z" fill="#4A3525" stroke="#FDFBF7" strokeWidth="1.6" />
          <rect x="20" y="20" width="10" height="6" rx="2.5" fill="#FDFBF7" stroke="#E06D3B" strokeWidth="2" />
          <rect x="34" y="20" width="10" height="6" rx="2.5" fill="#FDFBF7" stroke="#E06D3B" strokeWidth="2" />
          <ellipse cx="32" cy="37" rx="6.5" ry="5" fill="#F5E6D3" />
          <circle cx="32" cy="35.5" r="2" fill="#1D3036" />
          <circle cx="26" cy="31" r="1.6" fill="#1D3036" />
          <circle cx="38" cy="31" r="1.6" fill="#1D3036" />
        </svg>
      );

    // 7. Mt. Fuji
    case "fuji":
      return (
        <svg {...common}>
          <circle cx="44" cy="20" r="5" fill="#E06D3B" />
          <path d="M10 47L26 23H38L54 47H10Z" fill="#526658" stroke="#FDFBF7" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M26 23H38L42 29L37 27L32 30L27 27L22 29L26 23Z" fill="#FDFBF7" />
          <path d="M15 38H29" stroke="#FDFBF7" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    // 8. Tokyo Tower
    case "tokyo-tower":
      return (
        <svg {...common}>
          <path d="M21 51L29 22H35L43 51" stroke="#E06D3B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M26 51Q32 43 38 51" stroke="#FDFBF7" strokeWidth="2.2" fill="none" />
          <rect x="24" y="34" width="16" height="4" rx="1" fill="#FDFBF7" />
          <rect x="27" y="21" width="10" height="3.5" rx="1" fill="#FDFBF7" />
          <line x1="32" y1="10" x2="32" y2="21" stroke="#E06D3B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    // 9. Wat Arun
    case "wat-arun":
      return (
        <svg {...common}>
          <path d="M32 11L37 27L41 48H23L27 27L32 11Z" fill="#FDFBF7" stroke="#E06D3B" strokeWidth="1.6" strokeLinejoin="round" />
          <line x1="26" y1="32" x2="38" y2="32" stroke="#E06D3B" strokeWidth="1.8" />
          <line x1="25" y1="39" x2="39" y2="39" stroke="#E06D3B" strokeWidth="1.8" />
          <path d="M18 33L21 48H14L18 33Z" fill="#F5E6D3" />
          <path d="M46 33L50 48H43L46 33Z" fill="#F5E6D3" />
        </svg>
      );

    // 10. Eiffel Tower
    case "eiffel":
      return (
        <svg {...common}>
          <path d="M22 50C26 39 29 27 32 12C35 27 38 39 42 50" stroke="#FDFBF7" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M26 50Q32 42 38 50" stroke="#FDFBF7" strokeWidth="2" />
          <line x1="24" y1="38" x2="40" y2="38" stroke="#E06D3B" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="28" y1="26" x2="36" y2="26" stroke="#E06D3B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    // 11. Colosseum
    case "colosseum":
      return (
        <svg {...common}>
          <path d="M15 46V24H35L49 32V46H15Z" fill="#F5E6D3" stroke="#FDFBF7" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="20" y="37" width="4" height="9" rx="2" fill="#1D3036" />
          <rect x="28" y="37" width="4" height="9" rx="2" fill="#1D3036" />
          <rect x="36" y="37" width="4" height="9" rx="2" fill="#1D3036" />
          <rect x="20" y="27" width="4" height="6" rx="2" fill="#E06D3B" />
          <rect x="28" y="27" width="4" height="6" rx="2" fill="#E06D3B" />
        </svg>
      );

    // 12. N Seoul Tower
    case "n-seoul-tower":
      return (
        <svg {...common}>
          <path d="M16 49Q32 41 48 49" stroke="#526658" strokeWidth="4" strokeLinecap="round" />
          <rect x="30" y="26" width="4" height="19" fill="#FDFBF7" />
          <rect x="24" y="20" width="16" height="6" rx="2" fill="#E06D3B" stroke="#FDFBF7" strokeWidth="1.5" />
          <line x1="32" y1="10" x2="32" y2="20" stroke="#FDFBF7" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    // 13. Swiss Alps
    case "swiss-alps":
      return (
        <svg {...common}>
          <path d="M8 49 L22 25 L34 49 Z" fill="#FDFBF7" opacity="0.72" stroke="#1D3036" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M21 49 L38 15 L55 49 Z" fill="#FDFBF7" stroke="#1D3036" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="17" cy="18" r="6" fill="#E06D3B" />
          <path d="M17 14.8 V21.2 M13.8 18 H20.2" stroke="#FDFBF7" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );

    // 14. Statue of Liberty Torch
    case "liberty-torch":
      return (
        <svg {...common}>
          <path d="M32 10 C37 15 39 20 36 25 C34.5 27 33 27.5 32 27.5 C28 27.5 26 23.5 28 19 C29.5 16 31.5 13.5 32 10 Z" fill="#E06D3B" stroke="#FDFBF7" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="23" y="28" width="18" height="4.5" rx="2" fill="#FDFBF7" />
          <path d="M25.5 32.5 H38.5 L36.5 39 H27.5 Z" fill="#F5E6D3" />
          <path d="M29 39 H35 L34 54 H30 Z" fill="#FDFBF7" />
        </svg>
      );

    // 15. Marina Bay Sands
    case "marina-bay":
      return (
        <svg {...common}>
          <path d="M10 24 C20 20 44 20 55 22 C52 27 45 28 32 28 H13 Z" fill="#E06D3B" stroke="#FDFBF7" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M16 28 H22 L20.5 49 H14.5 Z" fill="#FDFBF7" />
          <path d="M29 28 H35 L34 49 H28 Z" fill="#FDFBF7" />
          <path d="M42 28 H48 L47.5 49 H41.5 Z" fill="#FDFBF7" />
          <line x1="11" y1="53" x2="53" y2="53" stroke="#FDFBF7" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
        </svg>
      );

    default:
      return null;
  }
}
