import { getAppStorage } from "./safeStorage.js";

// ── Unlockable Wardrobe & Gear Catalog ───────────────────────────────────────
// Index layout: [value, thLabel, enLabel, unlockLevel]
export const TRAVELER_PARTS = {
  character: [
    ["coat-guide", "สายถ่ายรูปโค้ทยาว", "Coat Photographer", 1],
    ["parka-cafe", "สายชิลพาร์กา", "Cozy Parka", 1],
    ["explorer-pack", "นักสำรวจแบคแพค", "Trek Explorer", 1],
    ["camp-nature", "สายแคมป์ลุยป่า", "Camp Nature", 1],
    ["cafe-tote", "สายคาเฟ่ชิล", "Cafe Tote", 1],
    ["culture-knit", "สายวัฒนธรรม", "Culture Knit", 1],
    ["city-shopper", "สายซิตี้ช้อปปิ้ง", "City Shopper", 1],
    ["hoodie-backpacker", "สายลุยฮู้ดดี้", "Backpacker Hoodie", 1],
    ["custom", "แต่งเอง (SVG)", "Custom SVG", 1],
  ],
  skin: [
    ["#fde0c8", "ขาวอมชมพู", "Porcelain", 1],
    ["#f4c5a4", "ผิวสว่าง", "Light", 1],
    ["#e3a882", "ผิวน้ำผึ้ง", "Honey", 1],
    ["#c88558", "ผิวกลาง", "Medium", 1],
    ["#9b5d3a", "ผิวแทน", "Tan", 1],
    ["#6f3e26", "ผิวเข้ม", "Deep", 1],
  ],
  hair: [
    ["crop", "สั้นเรียบ", "Short", 1],
    ["wave", "ลอนธรรมชาติ", "Wavy", 1],
    ["bob", "บ๊อบ", "Bob", 1],
    ["parted", "แสกข้าง", "Side Part", 1],
    ["long", "ผมยาวสลวย", "Long", 1],
    ["ponytail", "หางม้า", "Ponytail", 1],
    ["curly", "หยิกฟู", "Curly", 1],
    ["spiky", "ตั้งสายลุย", "Spiky", 2],
    ["bun", "มวยผมชิค", "Top Bun", 3],
  ],
  hairColor: [
    ["#26333d", "ดำเข้ม", "Midnight Black", 1],
    ["#4a3228", "ช็อกโกแลต", "Espresso", 1],
    ["#8b5a3c", "คาราเมล", "Caramel", 1],
    ["#d4a259", "บลอนด์ทอง", "Honey Blonde", 1],
    ["#b44c38", "คอปเปอร์", "Copper", 1],
    ["#64748b", "เทาแอช", "Ash Grey", 1],
    ["#d97d96", "ชมพูพาสเทล", "Rose Pink", 1],
  ],
  top: [
    ["#d27447", "ส้มอิฐ", "Terracotta", 1],
    ["#334e47", "เขียวป่า", "Forest Pine", 1],
    ["#315464", "กรมท่า", "Navy", 1],
    ["#f2e4cc", "ครีมโอ๊ต", "Cream", 1],
    ["#657c65", "เขียวใบไม้", "Sage", 1],
    ["#f37549", "คอรัลสดใส", "Coral", 1],
    ["#3c3f46", "ชาร์โคล", "Charcoal", 1],
    ["#8b2635", "เบอร์กันดี", "Burgundy", 5],
    ["#c99a3a", "ทองนักสำรวจ", "Explorer Gold", 8],
  ],
  outfitStyle: [
    ["coat", "โค้ทยาวคาเฟ่", "Cafe Coat", 1],
    ["parka", "แจ็กเก็ตพาร์กา", "Travel Parka", 1],
    ["hoodie", "ฮู้ดดี้แบคแพค", "Hoodie", 1],
    ["cardigan", "คาร์ดิแกนอุ่นๆ", "Cardigan", 1],
    ["safari", "เสื้อกั๊กแคมป์ปิ้ง", "Camp Vest", 1],
  ],
  bagStyle: [
    ["backpack", "เป้สะพายหลัง", "Backpack", 1],
    ["crossbody", "กระเป๋าสะพายข้าง", "Crossbody", 1],
    ["suitcase", "กระเป๋าล้อลาก", "Suitcase", 1],
  ],
  bag: [
    ["#d27447", "ส้มอิฐ", "Terracotta", 1],
    ["#334e47", "เขียวป่า", "Forest Pine", 1],
    ["#315464", "กรม", "Navy", 1],
    ["#c2a269", "ทราย", "Sand", 1],
    ["#d97d96", "ชมพูซากุระ", "Sakura", 1],
    ["#1f2937", "ดำโปร", "Obsidian", 4],
    ["#8f4f32", "หนังวินเทจ", "Vintage Leather", 6],
  ],
  hat: [
    ["none", "ไม่ใส่หมวก", "No hat", 1],
    ["cap", "หมวกแก๊ป", "Cap", 1],
    ["bucket", "หมวกบักเก็ต", "Bucket hat", 1],
    ["beanie", "ไหมพรมหน้าหนาว", "Winter Beanie", 1],
    ["sunhat", "หมวกปีกกว้าง", "Sun Hat", 1],
    ["hijab", "ผ้าคลุมฮิญาบ", "Hijab", 1],
    ["beret", "เบเรต์ศิลปิน", "Artist Beret", 4],
    ["crown", "มงกุฎนักเดินทาง", "Traveler Crown", 9],
  ],
  accessory: [
    ["none", "ไม่ใส่", "None", 1],
    ["glasses", "แว่นกลม", "Round Glasses", 1],
    ["scarf", "ผ้าพันคอ", "Cozy Scarf", 1],
    ["camera", "กล้องคล้องคอ", "Neck Camera", 1],
    ["earrings", "ต่างหูห่วงทอง", "Hoop Earrings", 1],
    ["sunglasses", "แว่นกันแดด", "Sunglasses", 2],
    ["headphones", "หูฟังเดินทาง", "Headphones", 5],
  ],
  handheld: [
    ["none", "มือเปล่า", "None", 1],
    ["coffee", "แก้วกาแฟร้อน", "Hot Coffee", 1],
    ["map", "แผนที่ท่องเที่ยว", "Travel Map", 1],
    ["passport", "พาสปอร์ต", "Passport", 1],
    ["book", "สมุดไกด์บุ๊ก", "Guidebook", 1],
    ["shopping", "ถุงช้อปปิ้ง", "Shopping Bags", 1],
    ["ticket", "ตั๋วเครื่องบิน", "Boarding Pass", 1],
  ],
  pet: [
    ["none", "ไม่มีสัตว์เลี้ยง", "No Pet", 1],
    ["corgi", "น้องคอร์กี้", "Corgi Pup", 1],
    ["cat", "น้องแมวส้ม", "Travel Cat", 1],
  ],
  pose: [
    ["stride", "ก้าวเดินเท่", "Explorer Stride", 1],
    ["peace", "ชูสองนิ้ว", "Peace Sign", 1],
    ["wave", "โบกมือทักทาย", "Friendly Wave", 1],
    ["camera", "ยกกล้องถ่ายรูป", "Camera Snap", 1],
    ["default", "ยืนสบาย", "Relaxed", 1],
  ],
  aura: [
    ["warm", "แสงอบอุ่น", "Warm Glow", 1],
    ["snow", "เกล็ดหิมะ", "Winter Snow", 1],
    ["sakura", "กลีบซากุระ", "Sakura Breeze", 3],
    ["aurora", "แสงเหนือ", "Aurora Sky", 6],
    ["gold", "ประกายตำนาน", "Legend Gold", 10],
  ],
};

export const TRAVELER_LABELS = {
  character: ["สไตล์ตัวละครภาพวาด", "Illustrated Character"],
  skin: ["โทนผิว", "Skin tone"],
  hair: ["ทรงผม", "Hairstyle"],
  hairColor: ["สีผม", "Hair color"],
  outfitStyle: ["ทรงชุด", "Outfit style"],
  top: ["สีเสื้อ", "Outfit color"],
  bagStyle: ["ทรงกระเป๋า", "Bag / Gear"],
  bag: ["สีกระเป๋า", "Bag color"],
  hat: ["หมวก / ผ้าคลุม", "Hat / Headwear"],
  accessory: ["เครื่องประดับ", "Accessory"],
  handheld: ["ไอเทมถือในมือ", "Handheld item"],
  pet: ["เพื่อนขาสี่ขา", "Travel Pet"],
  pose: ["ท่าทาง", "Pose"],
  aura: ["ฉากออร่า", "Aura"],
};

export const DEFAULT_LOOK = {
  character: "coat-guide",
  skin: "#f4c5a4",
  hair: "wave",
  hairColor: "#4a3228",
  outfitStyle: "coat",
  top: "#d27447",
  bagStyle: "backpack",
  bag: "#334e47",
  hat: "none",
  accessory: "scarf",
  handheld: "coffee",
  pet: "none",
  pose: "stride",
  aura: "warm",
};

export function getItemUnlockLevel(partKey, value) {
  const list = TRAVELER_PARTS[partKey] || [];
  const hit = list.find((item) => item[0] === value);
  return hit ? Number(hit[3] || 1) : 1;
}

export function isLookItemUnlocked(partKey, value, level = 1) {
  return level >= getItemUnlockLevel(partKey, value);
}

export function sanitizeLookForLevel(look = {}, level = 1) {
  const next = { ...DEFAULT_LOOK };
  for (const partKey of Object.keys(TRAVELER_PARTS)) {
    const val = look?.[partKey];
    const valid = (TRAVELER_PARTS[partKey] || []).some((x) => x[0] === val);
    if (valid && isLookItemUnlocked(partKey, val, level)) {
      next[partKey] = val;
    }
  }
  return next;
}

// ── 4 Traveler RPG Classes (Real In-App Perks) ───────────────────────────────
export const TRAVELER_CLASSES = [
  {
    id: "planner",
    icon: "🧭",
    nameTh: "กัปตันสายเป๊ะ",
    nameEn: "Master Planner",
    taglineTh: "จัดการเวลา รูทรถไฟ และเช็กลิสต์ไม่มีพลาด",
    taglineEn: "Laser-sharp transit timing & booking checklists",
    perkTh: "+15% EXP จากรายการเตรียมตัว/เช็กลิสต์ + พรีเซ็ต AI เน้นจัดเส้นทางและ Pass คุ้มสุด",
    perkEn: "+15% EXP from checklists & prep + AI preset optimized for transit passes",
    defaultPace: "balanced",
    boostStat: "planning",
    bonusStats: { planning: 22, foodie: 5, explorer: 10, budget: 15 },
    aiPromptTh:
      "ช่วยจัดทริปญี่ปุ่น 5 วัน เดินทางด้วยรถไฟเป็นหลัก เน้นจัดลำดับโซนไม่ย้อนไปมา พร้อมแนะนำ Pass รถไฟที่คุ้มที่สุดและรายการจองล่วงหน้าที่ต้องไม่พลาด",
    aiPromptEn:
      "Plan a 5-day structured trip organized cleanly by neighborhood with smart transit passes and essential advance bookings.",
  },
  {
    id: "foodie",
    icon: "🍜",
    nameTh: "สายกินตัวจริง",
    nameEn: "Gourmet Hunter",
    taglineTh: "ตะลุยตลาดเช้า คาเฟ่ลับ และมื้อเด็ดประจำเมือง",
    taglineEn: "Food markets, hidden cafes & iconic local eats",
    perkTh: "+15% EXP จากการวางจุดแวะร้านอาหาร/คาเฟ่ + พรีเซ็ต AI เน้นตลาดของกินและร้านเด็ด",
    perkEn: "+15% EXP from food & cafe stops + AI preset for food markets & top eats",
    defaultPace: "balanced",
    boostStat: "foodie",
    bonusStats: { planning: 8, foodie: 26, explorer: 10, budget: 8 },
    aiPromptTh:
      "จัดทริปสายกิน 4 วัน เน้นตลาดปลา มัทฉะ คาเฟ่ดัง และร้านอาหารท้องถิ่นตัวท็อปตามเส้นทางรถไฟ เผื่อเวลาต่อคิวและกินของอร่อยครบทุกมื้อ",
    aiPromptEn:
      "Plan a 4-day culinary-first itinerary featuring local food markets, specialty coffee/matcha, and must-try neighborhood restaurants.",
  },
  {
    id: "photo",
    icon: "📸",
    nameTh: "นักล่ามุมถ่ายรูป",
    nameEn: "Lens Explorer",
    taglineTh: "เก็บแสงเช้า–เย็น จุดชมวิว และปักหมุดพิกัดเป๊ะ",
    taglineEn: "Golden-hour viewpoints, alleys & map pins",
    perkTh: "+15% EXP จากการปักหมุดพิกัดแผนที่ + พรีเซ็ต AI เน้นจุดชมวิวและแสงเย็น",
    perkEn: "+15% EXP from mapped pins + AI preset for scenic viewpoints & golden hour",
    defaultPace: "balanced",
    boostStat: "explorer",
    bonusStats: { planning: 10, foodie: 8, explorer: 26, budget: 8 },
    aiPromptTh:
      "จัดทริปถ่ายรูป 5 วัน เน้นจุดชมวิวแสงเช้า มุมเมืองเก่า และจุดชมวิวกลางคืนยอดนิยม พร้อมลำดับเวลาตามแสงสวยและพิกัดปักหมุด",
    aiPromptEn:
      "Plan a 5-day photography itinerary timed around golden-hour spots, historic streets, and scenic night viewpoints.",
  },
  {
    id: "chill",
    icon: "🌿",
    nameTh: "สายชิลสโลว์ไลฟ์",
    nameEn: "Slow Wanderer",
    taglineTh: "ไม่รีบ ไม่เร่ง เดินชมย่านน่ารัก พักผ่อนสบาย",
    taglineEn: "Unhurried neighborhoods, parks & cozy pacing",
    perkTh: "+15% EXP จากสถานที่ที่บันทึกไว้ + พรีเซ็ต AI เน้นเดินสบายไม่เร่งรีบ",
    perkEn: "+15% EXP from saved places + AI preset with relaxed, unhurried pacing",
    defaultPace: "relaxed",
    boostStat: "budget",
    bonusStats: { planning: 10, foodie: 12, explorer: 14, budget: 16 },
    aiPromptTh:
      "จัดทริปสโลว์ไลฟ์ 4 วัน แบบชิลล์ๆ วันละ 2–3 จุดไม่แน่นเกินไป เน้นสวนสวย เดินเล่นย่านคาเฟ่ แช่ออนเซ็น และพักผ่อนคุ้มงบ",
    aiPromptEn:
      "Plan a relaxed 4-day slow-travel itinerary with 2–3 unhurried stops per day, parks, cozy cafes, and restorative breaks.",
  },
];

export function getTravelerClass(classId) {
  return TRAVELER_CLASSES.find((c) => c.id === classId) || TRAVELER_CLASSES[0];
}

// ── Leveling Curve & Rank Titles ─────────────────────────────────────────────
export const LEVEL_THRESHOLDS = [0, 150, 350, 600, 900, 1300, 1800, 2400, 3100, 3900];

export const LEVEL_RANKS = [
  { level: 1, th: "นักเดินทางฝึกหัด", en: "Rookie Traveler" },
  { level: 2, th: "ผู้บุกเบิกแผนที่", en: "Route Pioneer" },
  { level: 3, th: "นักจัดแผนตัวยง", en: "Trail Strategist" },
  { level: 4, th: "สายลุยข้ามเขต", en: "District Explorer" },
  { level: 5, th: "กัปตันทริป", en: "Trip Captain" },
  { level: 6, th: "นักสะสมแสตมป์", en: "Passport Collector" },
  { level: 7, th: "เซียนวางแผนต่างแดน", en: "Overseas Pathfinder" },
  { level: 8, th: "จอมยุทธ์แห่งการเดินทาง", en: "Voyager Master" },
  { level: 9, th: "ทูตแห่งการผจญภัย", en: "Horizon Envoy" },
  { level: 10, th: "ตำนานนักเดินทางโลก", en: "World Legend" },
];

export function getExpForLevel(level) {
  const lv = Math.max(1, Math.floor(level));
  if (lv <= LEVEL_THRESHOLDS.length) {
    return LEVEL_THRESHOLDS[lv - 1];
  }
  const extraLevels = lv - LEVEL_THRESHOLDS.length;
  return LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1] + extraLevels * 900;
}

export function getLevelFromExp(totalExp) {
  const exp = Math.max(0, Math.floor(Number(totalExp) || 0));
  let level = 1;
  while (exp >= getExpForLevel(level + 1)) {
    level += 1;
  }
  const currentLevelExp = getExpForLevel(level);
  const nextLevelExp = getExpForLevel(level + 1);
  const span = Math.max(1, nextLevelExp - currentLevelExp);
  const progressPct = Math.min(100, Math.max(0, Math.round(((exp - currentLevelExp) / span) * 100)));
  const expToNext = Math.max(0, nextLevelExp - exp);
  const rankMeta = LEVEL_RANKS[Math.min(level - 1, LEVEL_RANKS.length - 1)];

  return {
    level,
    rankTh: rankMeta.th,
    rankEn: rankMeta.en,
    currentLevelExp,
    nextLevelExp,
    progressPct,
    expToNext,
  };
}

export function getUnlocksByLevel() {
  const map = new Map();
  for (let lv = 1; lv <= 10; lv += 1) {
    map.set(lv, []);
  }
  for (const [partKey, items] of Object.entries(TRAVELER_PARTS)) {
    const labelPair = TRAVELER_LABELS[partKey] || [partKey, partKey];
    for (const [val, thLabel, enLabel, unlockLv = 1] of items) {
      if (unlockLv <= 1) continue;
      if (!map.has(unlockLv)) map.set(unlockLv, []);
      map.get(unlockLv).push({
        partKey,
        value: val,
        categoryTh: labelPair[0],
        categoryEn: labelPair[1],
        thLabel,
        enLabel,
      });
    }
  }
  return LEVEL_RANKS.map((rank) => ({
    ...rank,
    expRequired: getExpForLevel(rank.level),
    items: map.get(rank.level) || [],
  }));
}

// ── Travel Party Modes (Solo / Duo / Squad) ──────────────────────────────────
export const PARTY_MODES = [
  { id: "solo", th: "เดี่ยว", en: "Solo", defaultCount: 1, maxCount: 1 },
  { id: "duo", th: "คู่", en: "Duo", defaultCount: 2, maxCount: 2 },
  { id: "squad", th: "แก๊ง", en: "Squad", defaultCount: 3, maxCount: 4 },
];

const COMPANION_PRESETS = [
  {
    name: "คู่หู #2",
    look: {
      character: "parka-cafe",
      skin: "#f4c5a4",
      hair: "bob",
      top: "#334e47",
      bag: "#d27447",
      hat: "bucket",
      accessory: "glasses",
      aura: "warm",
    },
  },
  {
    name: "เพื่อน #3",
    look: {
      character: "explorer-pack",
      skin: "#c88558",
      hair: "crop",
      top: "#657c65",
      bag: "#c2a269",
      hat: "cap",
      accessory: "none",
      aura: "warm",
    },
  },
  {
    name: "เพื่อน #4",
    look: {
      character: "city-shopper",
      skin: "#f4c5a4",
      hair: "wave",
      top: "#315464",
      bag: "#d27447",
      hat: "none",
      accessory: "sunglasses",
      aura: "warm",
    },
  },
];

export function createDefaultCompanion(index = 0) {
  const preset = COMPANION_PRESETS[index % COMPANION_PRESETS.length];
  return {
    id: `comp-${Date.now().toString(36)}-${index}`,
    name: preset.name,
    look: { ...DEFAULT_LOOK, ...preset.look },
  };
}

function sanitizeCompanions(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((c) => c && typeof c === "object")
    .slice(0, 3)
    .map((c, idx) => {
      const fallback = { ...DEFAULT_LOOK, ...COMPANION_PRESETS[idx % COMPANION_PRESETS.length].look };
      const cleanLook = { ...fallback };
      if (c.look && typeof c.look === "object") {
        for (const partKey of Object.keys(TRAVELER_PARTS)) {
          const val = c.look[partKey];
          if ((TRAVELER_PARTS[partKey] || []).some((x) => x[0] === val)) {
            cleanLook[partKey] = val;
          }
        }
      }
      return {
        id: typeof c.id === "string" && c.id ? c.id : `comp-${idx + 2}`,
        name: String(c.name || COMPANION_PRESETS[idx % COMPANION_PRESETS.length].name).trim().slice(0, 24),
        look: cleanLook,
      };
    });
}

// ── RPG State Storage & Live Sync ────────────────────────────────────────────
const DEFAULT_RPG_STATE = {
  classId: "planner",
  partyMode: "solo",
  companions: [],
  claimedQuests: [],
  checkInDates: [],
  updatedAt: "",
};

const rpgListeners = new Set();

export function subscribeRpgState(listener) {
  rpgListeners.add(listener);
  return () => rpgListeners.delete(listener);
}

function notifyRpgChange() {
  rpgListeners.forEach((fn) => {
    try {
      fn();
    } catch {}
  });
}

function getRpgStorageKey(userId) {
  return `nuvyu.rpg.${userId || "guest"}`;
}

function normalizeDateIso(d = new Date()) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getTodayDateIso() {
  return normalizeDateIso(new Date());
}

export function computeCheckInStreak(dates = []) {
  if (!Array.isArray(dates) || dates.length === 0) return 0;
  const set = new Set(dates.filter((d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)));
  if (set.size === 0) return 0;

  const cursor = new Date();
  const todayStr = normalizeDateIso(cursor);
  if (!set.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1);
    if (!set.has(normalizeDateIso(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (set.has(normalizeDateIso(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function loadRpgState(user) {
  const validClassIds = new Set(TRAVELER_CLASSES.map((c) => c.id));
  const validPartyModes = new Set(["solo", "duo", "squad"]);
  const cloudMeta =
    user?.user_metadata?.nuvyu_rpg && typeof user.user_metadata.nuvyu_rpg === "object"
      ? user.user_metadata.nuvyu_rpg
      : null;

  let localMeta = null;
  try {
    const raw = getAppStorage().getItem(getRpgStorageKey(user?.id));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") localMeta = parsed;
    }
  } catch {}

  const mergedQuests = Array.from(
    new Set([
      ...(Array.isArray(cloudMeta?.claimedQuests) ? cloudMeta.claimedQuests : []),
      ...(Array.isArray(localMeta?.claimedQuests) ? localMeta.claimedQuests : []),
    ])
  ).filter((q) => typeof q === "string");

  const mergedDates = Array.from(
    new Set([
      ...(Array.isArray(cloudMeta?.checkInDates) ? cloudMeta.checkInDates : []),
      ...(Array.isArray(localMeta?.checkInDates) ? localMeta.checkInDates : []),
    ])
  )
    .filter((d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort()
    .slice(-120);

  const cloudTs = String(cloudMeta?.updatedAt || "");
  const localTs = String(localMeta?.updatedAt || "");
  const newer = localTs >= cloudTs ? localMeta : cloudMeta;
  const older = localTs >= cloudTs ? cloudMeta : localMeta;
  const preferredClass = newer?.classId || older?.classId;
  const preferredParty = newer?.partyMode || older?.partyMode;
  const preferredCompanions =
    Array.isArray(newer?.companions) && newer.companions.length > 0
      ? newer.companions
      : Array.isArray(older?.companions)
        ? older.companions
        : [];

  return {
    classId: validClassIds.has(preferredClass) ? preferredClass : DEFAULT_RPG_STATE.classId,
    partyMode: validPartyModes.has(preferredParty) ? preferredParty : "solo",
    companions: sanitizeCompanions(preferredCompanions),
    claimedQuests: mergedQuests,
    checkInDates: mergedDates,
    updatedAt: localTs >= cloudTs ? localTs : cloudTs,
  };
}

export async function saveRpgState({ user, supabase, nextState, updateLocalUserMeta }) {
  const validPartyModes = new Set(["solo", "duo", "squad"]);
  const clean = {
    classId: TRAVELER_CLASSES.some((c) => c.id === nextState?.classId) ? nextState.classId : "planner",
    partyMode: validPartyModes.has(nextState?.partyMode) ? nextState.partyMode : "solo",
    companions: sanitizeCompanions(nextState?.companions),
    claimedQuests: Array.from(new Set(Array.isArray(nextState?.claimedQuests) ? nextState.claimedQuests : [])),
    checkInDates: Array.from(new Set(Array.isArray(nextState?.checkInDates) ? nextState.checkInDates : []))
      .sort()
      .slice(-120),
    updatedAt: new Date().toISOString(),
  };

  try {
    getAppStorage().setItem(getRpgStorageKey(user?.id), JSON.stringify(clean));
  } catch {}
  notifyRpgChange();

  if (user?.isLocalAuth && typeof updateLocalUserMeta === "function") {
    try {
      updateLocalUserMeta({ nuvyu_rpg: clean });
    } catch {}
  } else if (supabase && user && !user.isLocalAuth) {
    try {
      await supabase.auth.updateUser({ data: { nuvyu_rpg: clean } });
    } catch {}
  }

  return clean;
}

// ── Live Activity Metrics, Quests & Total EXP Calculator ────────────────────
const FOOD_STOP_REGEX = /ramen|sushi|cafe|coffee|market|eat|food|dinner|lunch|izakaya|wagyu|matcha|bakery|ราเม็ง|ซูชิ|คาเฟ่|กาแฟ|ตลาด|อาหาร|กิน|ปิ้งย่าง|มัทฉะ|ร้าน|ขนม/i;

export function buildQuests({
  tripCount,
  checklistDone,
  totalStops,
  savedCount,
  sharedTripsCount,
  countriesCount,
  nickname,
  partyMode = "solo",
  claimedIds = [],
}) {
  const claimedSet = new Set(claimedIds);
  const defs = [
    {
      id: "quest_identity",
      titleTh: "เปิดตัวนักเดินทาง",
      titleEn: "Set Traveler Identity",
      descTh: "ตั้งชื่อเล่นในพาสปอร์ตของคุณ",
      descEn: "Set your traveler nickname in your passport",
      exp: 80,
      progress: nickname?.trim() ? 1 : 0,
      target: 1,
    },
    {
      id: "quest_first_trip",
      titleTh: "เปิดทริปแรกของฉัน",
      titleEn: "First Itinerary Ready",
      descTh: "สร้างแผนทริปแรกด้วยตัวเองหรือผู้ช่วย AI",
      descEn: "Create your first trip manually or with AI",
      exp: 100,
      progress: Math.min(1, tripCount),
      target: 1,
    },
    {
      id: "quest_crew_setup",
      titleTh: "จัดทีมเที่ยวคู่ใจ",
      titleEn: "Assemble Your Travel Crew",
      descTh: "เลือกโหมดตัวละครแบบคู่/แก๊ง หรือแชร์ทริปให้เพื่อน",
      descEn: "Switch to Duo/Squad crew mode or share a trip",
      exp: 100,
      progress: partyMode !== "solo" || sharedTripsCount >= 1 ? 1 : 0,
      target: 1,
    },
    {
      id: "quest_checklist_5",
      titleTh: "เตรียมจองพร้อมออกเดินทาง",
      titleEn: "Booking Ready (3 items)",
      descTh: "จองหรือเช็กรายการเตรียมเดินทางครบ 3 รายการขึ้นไป",
      descEn: "Complete or book at least 3 preparation items",
      exp: 120,
      progress: Math.min(3, checklistDone),
      target: 3,
    },
    {
      id: "quest_stops_15",
      titleTh: "นักวางเส้นทางมือโปร",
      titleEn: "Route Architect (10 stops)",
      descTh: "วางจุดแวะในแผนทริปรวม 10 จุดขึ้นไป",
      descEn: "Plan 10+ total itinerary stops across trips",
      exp: 150,
      progress: Math.min(10, totalStops),
      target: 10,
    },
    {
      id: "quest_multi_country",
      titleTh: "นักสะสมจุดหมาย & ตราประทับ",
      titleEn: "Destination Collector",
      descTh: "บันทึกจุดหมายที่ชอบ 3 แห่ง หรือมีแผนทริป 2 ประเทศขึ้นไป",
      descEn: "Save 3 favorite destinations or plan trips in 2+ countries",
      exp: 180,
      progress: countriesCount >= 2 ? 3 : Math.min(3, savedCount),
      target: 3,
    },
  ];

  return defs.map((q) => {
    const completed = q.progress >= q.target;
    const claimed = claimedSet.has(q.id);
    return {
      ...q,
      completed,
      claimed,
      claimable: completed && !claimed,
    };
  });
}

export function computeTravelerProgress({
  trips = [],
  savedCount = 0,
  nickname = "",
  sharedTripsCount = 0,
  rpgState = DEFAULT_RPG_STATE,
}) {
  const safeTrips = Array.isArray(trips) ? trips : [];
  const activeClass = getTravelerClass(rpgState?.classId);

  let totalDays = 0;
  let totalStops = 0;
  let checklistTotal = 0;
  let checklistDone = 0;
  let pinnedStops = 0;
  let foodStops = 0;
  let completedTrips = 0;
  let budgetCount = 0;
  const countries = new Set();

  for (const trip of safeTrips) {
    if (!trip) continue;
    if (trip.country) countries.add(String(trip.country).trim().toLowerCase());
    if (trip.status === "completed") completedTrips += 1;
    if (Number(trip.budget) > 0) budgetCount += 1;

    const dayBuckets = Array.isArray(trip.days) ? trip.days : Object.values(trip.days || {});
    const dayLen = Number(trip.duration) > 0 ? Number(trip.duration) : dayBuckets.length;
    totalDays += dayLen;

    for (const bucket of dayBuckets) {
      const items = Array.isArray(bucket)
        ? bucket
        : Array.isArray(bucket?.items)
          ? bucket.items
          : [];
      totalStops += items.length;
      for (const stop of items) {
        if (!stop) continue;
        if (stop.pin && Number.isFinite(stop.pin.lat) && Number.isFinite(stop.pin.lng)) {
          pinnedStops += 1;
        }
        const hay = `${stop.name || ""} ${stop.notes || ""}`;
        if (FOOD_STOP_REGEX.test(hay)) {
          foodStops += 1;
        }
      }
    }

    const cl = Array.isArray(trip.checklist) ? trip.checklist : [];
    checklistTotal += cl.length;
    checklistDone += cl.filter(
      (item) => item?.status === "booked" || item?.status === "completed" || item?.done === true
    ).length;
  }

  const tripCount = safeTrips.length;
  const countriesCount = countries.size;

  const tripsExp = tripCount * 120;
  const daysExp = totalDays * 25;
  const stopsExp = totalStops * 20;
  const checklistExp = checklistDone * 35 + Math.max(0, checklistTotal - checklistDone) * 10;
  const savedExp = savedCount * 30;
  const pinsExp = pinnedStops * 15;
  const sharedExp = sharedTripsCount * 80;
  const completedExp = completedTrips * 250;
  const profileExp = nickname?.trim() ? 60 : 0;

  let classBonusExp = 0;
  if (activeClass.id === "planner") {
    classBonusExp = Math.round(checklistExp * 0.15);
  } else if (activeClass.id === "foodie") {
    classBonusExp = Math.round(foodStops * 25 * 0.15 + stopsExp * 0.08);
  } else if (activeClass.id === "photo") {
    classBonusExp = Math.round((pinsExp + stopsExp * 0.5) * 0.15);
  } else if (activeClass.id === "chill") {
    classBonusExp = Math.round((savedExp + daysExp * 0.5) * 0.15);
  }

  const quests = buildQuests({
    tripCount,
    checklistDone,
    totalStops,
    savedCount,
    sharedTripsCount,
    countriesCount,
    nickname,
    partyMode: rpgState?.partyMode || "solo",
    claimedIds: rpgState?.claimedQuests || [],
  });

  const questExp = quests.filter((q) => q.claimed).reduce((acc, q) => acc + q.exp, 0);
  const checkInDates = Array.isArray(rpgState?.checkInDates) ? rpgState.checkInDates : [];
  const streak = computeCheckInStreak(checkInDates);
  const todayCheckedIn = checkInDates.includes(getTodayDateIso());
  const checkInExp = checkInDates.length * 40 + Math.floor(streak / 3) * 25;

  const totalExp =
    tripsExp +
    daysExp +
    stopsExp +
    checklistExp +
    savedExp +
    pinsExp +
    sharedExp +
    completedExp +
    profileExp +
    classBonusExp +
    questExp +
    checkInExp;

  const levelInfo = getLevelFromExp(totalExp);

  // 4 RPG Attributes (0..100 scale) combining real activity + class affinity
  const clampStat = (n) => Math.max(8, Math.min(100, Math.round(n)));
  const stats4 = {
    planning: clampStat(
      14 + checklistDone * 6 + tripCount * 10 + activeClass.bonusStats.planning
    ),
    foodie: clampStat(
      12 + foodStops * 7 + totalDays * 2 + activeClass.bonusStats.foodie
    ),
    explorer: clampStat(
      12 + totalStops * 2 + pinnedStops * 2 + savedCount * 5 + activeClass.bonusStats.explorer
    ),
    budget: clampStat(
      14 + checklistTotal * 3 + budgetCount * 15 + checkInDates.length * 4 + activeClass.bonusStats.budget
    ),
  };

  return {
    totalExp,
    ...levelInfo,
    activeClass,
    streak,
    checkInCount: checkInDates.length,
    todayCheckedIn,
    quests,
    claimableCount: quests.filter((q) => q.claimable).length,
    stats4,
    metrics: {
      tripCount,
      totalDays,
      totalStops,
      checklistTotal,
      checklistDone,
      pinnedStops,
      foodStops,
      countriesCount,
      savedCount,
    },
    breakdown: [
      { id: "trips", th: `แผนทริป (${tripCount} ทริป · ${totalDays} วัน)`, en: `Trips (${tripCount} · ${totalDays} days)`, exp: tripsExp + daysExp },
      { id: "stops", th: `จุดหมายในแผน (${totalStops} จุด · หมุด ${pinnedStops})`, en: `Stops (${totalStops} stops · ${pinnedStops} pins)`, exp: stopsExp + pinsExp },
      { id: "prep", th: `เตรียมตัว & จอง (${checklistDone}/${checklistTotal})`, en: `Prep & bookings (${checklistDone}/${checklistTotal})`, exp: checklistExp },
      { id: "saved", th: `สถานที่บันทึกไว้ & แชร์ทริป`, en: `Saved spots & sharing`, exp: savedExp + sharedExp + completedExp + profileExp },
      { id: "classBonus", th: `โบนัสสายอาชีพ (${activeClass.icon} ${activeClass.nameTh})`, en: `Class perk (${activeClass.nameEn})`, exp: classBonusExp },
      { id: "quests", th: `ภารกิจ & เช็กอินรายวัน (${checkInDates.length} วัน)`, en: `Quests & daily check-in (${checkInDates.length}d)`, exp: questExp + checkInExp },
    ],
  };
}

export const TRIP_COVER_POSES = ["stride", "peace", "wave", "camera"];

export function getTripCrewMembers({
  userId,
  nickname = "",
  look = DEFAULT_LOOK,
  count = 1,
  locale = "th",
} = {}) {
  const total = Math.max(1, Math.min(99, Number(count) || 1));
  const shown = Math.min(4, total);
  const overflow = Math.max(0, total - shown);
  const rpg = loadRpgState(userId);
  const savedCompanions = Array.isArray(rpg.companions) ? rpg.companions : [];

  const members = [
    {
      id: "main",
      name: String(nickname || (locale === "th" ? "คุณ" : "You")).trim().slice(0, 18),
      look: { ...DEFAULT_LOOK, ...(look || {}) },
      pose: look?.pose || TRIP_COVER_POSES[0],
      isMain: true,
    },
  ];

  for (let i = 1; i < shown; i++) {
    const saved = savedCompanions[i - 1];
    const preset = COMPANION_PRESETS[(i - 1) % COMPANION_PRESETS.length];
    const memberLook = { ...DEFAULT_LOOK, ...(saved?.look || preset.look) };
    members.push({
      id: saved?.id || `auto-comp-${i + 1}`,
      name: String(saved?.name || preset.name).trim().slice(0, 18),
      look: memberLook,
      pose: saved?.look?.pose || TRIP_COVER_POSES[i % TRIP_COVER_POSES.length],
      isMain: false,
    });
  }

  return { members, total, overflow };
}

// ── Modular Avatar Data Schema (headId, outfitId, gearId, itemId, skinTone) ─
export function toModularAvatarSchema(look = DEFAULT_LOOK) {
  const merged = { ...DEFAULT_LOOK, ...(look || {}) };
  return {
    headId: merged.hat && merged.hat !== "none" ? `${merged.hair}:${merged.hat}` : merged.hair,
    outfitId: merged.outfitStyle || "coat",
    gearId: merged.bagStyle || "backpack",
    itemId: merged.handheld || "none",
    skinTone: merged.skin || DEFAULT_LOOK.skin,
    hairColor: merged.hairColor || DEFAULT_LOOK.hairColor,
    topColor: merged.top || DEFAULT_LOOK.top,
    bagColor: merged.bag || DEFAULT_LOOK.bag,
    accessoryId: merged.accessory || "none",
    petId: merged.pet || "none",
    poseId: merged.pose || "stride",
    characterPreset: merged.character || "coat-guide",
  };
}

export function fromModularAvatarSchema(schema = {}) {
  const [hairPart, hatPart] = String(schema.headId || DEFAULT_LOOK.hair).split(":");
  return {
    ...DEFAULT_LOOK,
    character: schema.characterPreset || DEFAULT_LOOK.character,
    skin: schema.skinTone || DEFAULT_LOOK.skin,
    hair: hairPart || DEFAULT_LOOK.hair,
    hat: hatPart || "none",
    hairColor: schema.hairColor || DEFAULT_LOOK.hairColor,
    outfitStyle: schema.outfitId || DEFAULT_LOOK.outfitStyle,
    top: schema.topColor || DEFAULT_LOOK.top,
    bagStyle: schema.gearId || DEFAULT_LOOK.bagStyle,
    bag: schema.bagColor || DEFAULT_LOOK.bag,
    accessory: schema.accessoryId || DEFAULT_LOOK.accessory,
    handheld: schema.itemId || DEFAULT_LOOK.handheld,
    pet: schema.petId || DEFAULT_LOOK.pet,
    pose: schema.poseId || DEFAULT_LOOK.pose,
  };
}

// ── Seasonal & Travel-Style Auto-Suggest / Auto-Equip Engine ────────────────
export function suggestAvatarForTrips(trips = [], styles = [], locale = "th") {
  const safeTrips = Array.isArray(trips) ? trips.filter(Boolean) : [];
  const safeStyles = Array.isArray(styles) ? styles : [];

  // Pick nearest upcoming or most recent trip
  const todayIso = getTodayDateIso();
  const upcoming = safeTrips
    .filter((tr) => tr.start && tr.start >= todayIso)
    .sort((a, b) => a.start.localeCompare(b.start))[0];
  const targetTrip = upcoming || safeTrips[0] || null;

  const destText = targetTrip
    ? `${targetTrip.name || ""} ${targetTrip.country || ""} ${(targetTrip.cities || []).join(" ")}`.toLowerCase()
    : "";
  const month = targetTrip?.start
    ? Number(targetTrip.start.slice(5, 7))
    : new Date().getMonth() + 1;

  const isTropical = /thailand|ไทย|phuket|ภูเก็ต|krabi|กระบี่|bali|บาหลี|singapore|สิงคโปร์|vietnam|เวียดนาม|beach|เกาะ|ทะเล/.test(destText);
  const isColdDest = /japan|ญี่ปุ่น|tokyo|โตเกียว|hokkaido|ฮอกไกโด|yuzawa|ยูซาวะ|korea|เกาหลี|seoul|europe|ยุโรป|swiss|สวิส|paris|london/.test(destText);

  let seasonPatch = {};
  let seasonLabelTh = "";
  let seasonLabelEn = "";

  if (!isTropical && (month === 12 || month === 1 || month === 2 || (isColdDest && month === 11))) {
    seasonPatch = {
      character: "custom",
      outfitStyle: "coat",
      top: "#d27447",
      accessory: "scarf",
      hat: "beanie",
      handheld: "coffee",
      bagStyle: "backpack",
      bag: "#334e47",
      aura: "snow",
      pose: "stride",
    };
    seasonLabelTh = targetTrip
      ? `ทริปหน้าหนาว (${targetTrip.name}) → โค้ทยาว + ผ้าพันคอ + กาแฟร้อน`
      : "ฤดูหนาว → โค้ทยาวส้มอิฐ + ผ้าพันคอ + กาแฟร้อน";
    seasonLabelEn = targetTrip
      ? `Winter trip (${targetTrip.name}) → Long coat + cozy scarf + hot coffee`
      : "Winter season → Terracotta coat + scarf + hot coffee";
  } else if (!isTropical && (month === 3 || month === 4 || month === 5)) {
    seasonPatch = {
      character: "custom",
      outfitStyle: "cardigan",
      top: "#d27447",
      hat: "beret",
      handheld: "map",
      bagStyle: "crossbody",
      bag: "#334e47",
      aura: "sakura",
      pose: "peace",
    };
    seasonLabelTh = targetTrip
      ? `ทริปฤดูใบไม้ผลิ (${targetTrip.name}) → คาร์ดิแกนอุ่นๆ + ออร่าซากุระ`
      : "ฤดูใบไม้ผลิ → คาร์ดิแกนอุ่นๆ + แผนที่ + ออร่าซากุระ";
    seasonLabelEn = targetTrip
      ? `Spring trip (${targetTrip.name}) → Warm cardigan + sakura breeze`
      : "Spring season → Cardigan + travel map + sakura aura";
  } else if (isTropical || (month >= 6 && month <= 8)) {
    seasonPatch = {
      character: "custom",
      outfitStyle: "safari",
      top: "#657c65",
      hat: "sunhat",
      accessory: "sunglasses",
      handheld: "map",
      bagStyle: "backpack",
      bag: "#c2a269",
      aura: "warm",
      pose: "wave",
    };
    seasonLabelTh = targetTrip
      ? `ทริปอากาศอบอุ่น (${targetTrip.name}) → เสื้อกั๊กสายลุย + หมวกปีกกว้าง + แว่นกันแดด`
      : "อากาศอบอุ่น/ซัมเมอร์ → เสื้อกั๊กสายลุย + หมวกปีกกว้าง + แว่นกันแดด";
    seasonLabelEn = targetTrip
      ? `Warm weather (${targetTrip.name}) → Camp vest + sun hat + sunglasses`
      : "Summer / warm trip → Camp vest + sun hat + sunglasses";
  } else {
    seasonPatch = {
      character: "custom",
      outfitStyle: "parka",
      top: "#334e47",
      hat: "bucket",
      handheld: "coffee",
      bagStyle: "crossbody",
      bag: "#d27447",
      aura: "warm",
      pose: "stride",
    };
    seasonLabelTh = targetTrip
      ? `ทริปอากาศเย็นสบาย (${targetTrip.name}) → แจ็กเก็ตพาร์กา + หมวกบักเก็ต`
      : "อากาศเย็นสบาย → แจ็กเก็ตพาร์กาเขียวเข้ม + หมวกบักเก็ต";
    seasonLabelEn = targetTrip
      ? `Autumn trip (${targetTrip.name}) → Forest parka + bucket hat`
      : "Autumn season → Forest parka + bucket hat";
  }

  // Layer Travel Style Tag recommendations on top
  const styleNotesTh = [];
  const styleNotesEn = [];

  if (safeStyles.includes("photo")) {
    seasonPatch.accessory = "camera";
    seasonPatch.pose = "camera";
    styleNotesTh.push("สไตล์ถ่ายรูป → กล้องฟิล์ม");
    styleNotesEn.push("Photography tag → Film camera");
  } else if (safeStyles.includes("shopping")) {
    seasonPatch.handheld = "shopping";
    seasonPatch.accessory = "sunglasses";
    styleNotesTh.push("สไตล์ช้อปปิ้ง → ถุงช้อปปิ้ง + แว่นกันแดด");
    styleNotesEn.push("Shopping tag → Shopping bags + sunglasses");
  } else if (safeStyles.includes("nature")) {
    seasonPatch.outfitStyle = "safari";
    seasonPatch.bagStyle = "backpack";
    seasonPatch.handheld = "map";
    styleNotesTh.push("สไตล์ธรรมชาติ → เสื้อกั๊กแคมป์ + เป้ + แผนที่");
    styleNotesEn.push("Nature tag → Camp vest + backpack + map");
  } else if (safeStyles.includes("culture")) {
    seasonPatch.handheld = "book";
    styleNotesTh.push("สไตล์วัฒนธรรม → สมุดไกด์บุ๊ก");
    styleNotesEn.push("Culture tag → Travel guidebook");
  } else if (safeStyles.includes("cafe")) {
    seasonPatch.handheld = "coffee";
    styleNotesTh.push("สไตล์คาเฟ่ → แก้วกาแฟร้อน");
    styleNotesEn.push("Cafe tag → Hot coffee");
  }

  return {
    tripName: targetTrip?.name || "",
    titleTh: styleNotesTh.length
      ? `${seasonLabelTh} · ${styleNotesTh[0]}`
      : seasonLabelTh,
    titleEn: styleNotesEn.length
      ? `${seasonLabelEn} · ${styleNotesEn[0]}`
      : seasonLabelEn,
    patch: seasonPatch,
    schema: toModularAvatarSchema(seasonPatch),
  };
}
