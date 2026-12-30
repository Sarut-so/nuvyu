import { getEffectiveTripStatus, getLocalIsoDate } from "./tripStatus.js";

const AI_ENDPOINT =
  (import.meta.env?.VITE_AI_ENDPOINT || "").trim() ||
  "https://xaelhvyxoawbibfloiue.supabase.co/functions/v1/ai-planner";

const VALID_CURRENCIES = [
  "USD",
  "THB",
  "JPY",
  "EUR",
  "GBP",
  "CNY",
  "TWD",
  "KRW",
  "SGD",
  "AUD",
  "CAD",
  "HKD",
];
const VALID_INTERESTS = [
  "sightseeing",
  "food",
  "shopping",
  "nature",
  "relaxation",
  "adventure",
  "culture",
  "photography",
];
const VALID_TRANSPORTS = ["walk", "transit", "car", "flight", "other"];
const VALID_CATEGORIES = [
  "flights",
  "hotel",
  "train",
  "tickets",
  "rentalCar",
  "rentalGear",
  "rentalClothes",
  "insurance",
  "sim",
  "documents",
  "other",
];

function makeId(prefix = "ai") {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function getOrderedDayKeys(daysObj) {
  const raw = daysObj && typeof daysObj === "object" && !Array.isArray(daysObj) ? daysObj : {};
  return Object.keys(raw).sort((a, b) => {
    const am = a.match(/^day-(\d+)$/);
    const bm = b.match(/^day-(\d+)$/);
    if (am && bm) return Number(am[1]) - Number(bm[1]);
    return a.localeCompare(b);
  });
}

const GENERIC_VENUE_STOPWORDS = new Set([
  "the", "and", "for", "with", "from", "near", "city", "area", "trip", "day",
  "market", "station", "line", "metro", "train", "bus", "express", "airport",
  "hotel", "hostel", "resort", "inn", "temple", "shrine", "park", "tower",
  "museum", "mall", "street", "road", "bridge", "beach", "lake", "mount",
  "check", "detail", "details", "walk", "lunch", "dinner", "breakfast", "cafe",
  "coffee", "ramen", "sushi", "shop", "shopping",
  "รายละเอียด", "เดินทาง", "โรงแรม", "ที่พัก", "พักผ่อน", "ฝากของ", "ฝากกระเป๋า",
  "สนามบิน", "สถานี", "รถไฟ", "ตลาด", "ตลาดปลา", "ร้านอาหาร", "คาเฟ่", "วัด", "ศาลเจ้า",
]);

function extractVenueTokens(str, cityStopwords) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !GENERIC_VENUE_STOPWORDS.has(w) && !cityStopwords.has(w));
}

function getStopPrimaryVenue(stop, cityStopwords) {
  const name = String(stop?.name || "").trim();
  const loc = String(stop?.location || "").trim();
  if (!name) return loc;
  const normName = name.toLowerCase();
  if (cityStopwords.has(normName) && loc) return loc;
  return name;
}

/**
 * Analyze a trip locally to produce instant, high-value diagnostics
 * (overcrowded days, potential duplicates, missing times, unbooked/unpaid items, spend).
 */
export function analyzeTripInsights(trip, now = new Date()) {
  if (!trip) return null;
  const statusInfo = getEffectiveTripStatus(trip, now);
  const dayKeys = getOrderedDayKeys(trip.days);
  const cityStopwords = new Set(
    [trip.country, ...(Array.isArray(trip.cities) ? trip.cities : [])]
      .map((s) => String(s || "").trim().toLowerCase())
      .filter(Boolean)
  );
  const overcrowdedDays = [];
  const emptyDays = [];
  const duplicateAlerts = [];
  let totalStops = 0;
  let missingTimeCount = 0;

  dayKeys.forEach((dk, idx) => {
    const stops = Array.isArray(trip.days?.[dk]) ? trip.days[dk] : [];
    const dayNum = idx + 1;
    totalStops += stops.length;
    if (stops.length === 0) emptyDays.push({ dayNum, dayKey: dk });
    if (stops.length >= 7) overcrowdedDays.push({ dayNum, dayKey: dk, count: stops.length });

    const seenVenues = [];
    for (const s of stops) {
      if (!String(s?.time || "").trim()) missingTimeCount += 1;
      const primary = getStopPrimaryVenue(s, cityStopwords);
      const tokens = extractVenueTokens(primary, cityStopwords);
      if (tokens.length > 0) {
        const displayName = primary !== s?.name && s?.name ? `${s.name} (${primary})` : primary;
        for (const prev of seenVenues) {
          const overlap = tokens.filter((t) => prev.tokens.includes(t));
          const minLen = Math.min(tokens.length, prev.tokens.length);
          const strongOverlap =
            overlap.length > 0 &&
            (overlap.length / minLen >= 0.5 || overlap.some((t) => t.length >= 6));
          if (strongOverlap) {
            duplicateAlerts.push({
              dayNum,
              dayKey: dk,
              first: prev.displayName,
              second: displayName,
              keyword: overlap[0],
            });
            break;
          }
        }
        seenVenues.push({ displayName, tokens });
      }
    }
  });

  const checklist = Array.isArray(trip.checklist) ? trip.checklist : [];
  const activeChecklist = checklist.filter((c) => c && c.status !== "cancelled");
  const readyChecklist = activeChecklist.filter((c) => c.status === "booked" || c.status === "completed");
  const pendingChecklist = activeChecklist.filter((c) => c.status !== "booked" && c.status !== "completed");
  const today = getLocalIsoDate(now);
  const overdueChecklist = activeChecklist.filter((c) => {
    if (!c.dueDate) return false;
    const hasPrice = c.price !== null && c.price > 0;
    const unpaid = hasPrice ? c.payment !== "paid" : c.status !== "booked" && c.status !== "completed";
    return unpaid && c.dueDate < today;
  });

  const spendByCurrency = {};
  for (const c of activeChecklist) {
    if (typeof c.price === "number" && Number.isFinite(c.price)) {
      const cur = c.currency || trip.currency || "THB";
      spendByCurrency[cur] = (spendByCurrency[cur] || 0) + c.price;
    }
  }

  return {
    today,
    statusInfo,
    dayCount: dayKeys.length,
    totalStops,
    missingTimeCount,
    overcrowdedDays,
    emptyDays,
    duplicateAlerts: duplicateAlerts.slice(0, 6),
    checklistTotal: activeChecklist.length,
    checklistReady: readyChecklist.length,
    pendingChecklistCount: pendingChecklist.length,
    overdueChecklistCount: overdueChecklist.length,
    spendByCurrency,
    documentsCount: Array.isArray(trip.documents) ? trip.documents.length : 0,
  };
}

/**
 * Build a compact, non-truncating representation of a trip for AI chat/refine
 * so even large 8-14 day trips + full checklists fit cleanly inside LLM context.
 */
export function buildCompactTripForAi(trip) {
  if (!trip) return null;
  const dayKeys = getOrderedDayKeys(trip.days);
  const compactDays = {};
  for (const dk of dayKeys) {
    const list = Array.isArray(trip.days?.[dk]) ? trip.days[dk] : [];
    compactDays[dk] = list.map((act) => {
      const out = {
        name: String(act?.name || "").trim().slice(0, 90),
      };
      if (act?.time) out.time = String(act.time).trim();
      if (act?.location && act.location !== act.name) {
        out.location = String(act.location).trim().slice(0, 90);
      }
      if (act?.transport && act.transport !== "other") out.transport = act.transport;
      if (act?.cost !== null && act?.cost !== undefined) out.cost = act.cost;
      if (act?.notes) out.notes = String(act.notes).trim().slice(0, 140);
      return out;
    });
  }

  const compactChecklist = (Array.isArray(trip.checklist) ? trip.checklist : [])
    .filter((c) => c && c.status !== "cancelled")
    .slice(0, 30)
    .map((c) => {
      const out = {
        title: String(c.title || "").trim().slice(0, 80),
        category: c.category,
        status: c.status,
      };
      if (c.payment && c.payment !== "unknown") out.payment = c.payment;
      if (c.price !== null && c.price !== undefined) {
        out.price = c.price;
        if (c.currency && c.currency !== trip.currency) out.currency = c.currency;
      }
      if (c.dueDate) out.dueDate = c.dueDate;
      return out;
    });

  return {
    name: trip.name,
    country: trip.country,
    cities: trip.cities,
    start: trip.start || "",
    end: trip.end || "",
    duration: trip.duration,
    travelers: trip.travelers,
    currency: trip.currency,
    budget: trip.budget,
    pace: trip.pace,
    status: getEffectiveTripStatus(trip).effective,
    days: compactDays,
    checklist: compactChecklist,
  };
}

function buildDiagnosticHintText(trip, activeDayKey = "") {
  const ins = analyzeTripInsights(trip);
  if (!ins) return "";
  const lines = [
    `[Live Context: Today=${ins.today}, TripStatus=${ins.statusInfo.effective} (${ins.statusInfo.labelTh}${ins.statusInfo.subLabelTh ? ` · ${ins.statusInfo.subLabelTh}` : ""}), Days=${ins.dayCount}, TotalStops=${ins.totalStops}, ChecklistReady=${ins.checklistReady}/${ins.checklistTotal}, PendingBookings=${ins.pendingChecklistCount}, Overdue=${ins.overdueChecklistCount}, Docs=${ins.documentsCount}]`,
  ];
  if (activeDayKey && trip?.days?.[activeDayKey]) {
    const dayKeys = getOrderedDayKeys(trip.days);
    const idx = dayKeys.indexOf(activeDayKey);
    lines.push(`[User is currently viewing Day ${idx + 1} (${activeDayKey})]`);
  }
  if (ins.overcrowdedDays.length > 0) {
    lines.push(
      `[Overcrowded days: ${ins.overcrowdedDays.map((d) => `Day ${d.dayNum} (${d.dayKey}: ${d.count} stops)`).join(", ")}]`
    );
  }
  if (ins.duplicateAlerts.length > 0) {
    lines.push(
      `[Possible duplicate stops: ${ins.duplicateAlerts.map((d) => `Day ${d.dayNum}: "${d.first}" & "${d.second}"`).join("; ")}]`
    );
  }
  if (ins.missingTimeCount > 0) {
    lines.push(`[Stops missing HH:MM time: ${ins.missingTimeCount}]`);
  }
  return lines.join("\n");
}

/**
 * Insert a new activity chronologically by HH:MM time (falls back to end if untimed).
 */
export function insertActivityChronologically(dayStops, newActivity) {
  const list = Array.isArray(dayStops) ? [...dayStops] : [];
  const t = String(newActivity?.time || "").trim();
  if (!/^\d{2}:\d{2}$/.test(t)) {
    return [...list, newActivity];
  }
  const idx = list.findIndex((item) => {
    const it = String(item?.time || "").trim();
    return /^\d{2}:\d{2}$/.test(it) && it > t;
  });
  if (idx === -1) {
    return [...list, newActivity];
  }
  list.splice(idx, 0, newActivity);
  return list;
}

/**
 * Strictly sanitize any AI-generated trip object so it ALWAYS passes Nuvyu's Gi() schema validator.
 */
export function sanitizeGeneratedTrip(raw, fallbackCurrency = "THB") {
  const currency = VALID_CURRENCIES.includes(raw?.currency) ? raw.currency : fallbackCurrency;
  const pace = ["relaxed", "balanced", "packed"].includes(raw?.pace) ? raw.pace : "balanced";
  const name = String(raw?.name || "AI Planned Trip").trim().slice(0, 100) || "AI Planned Trip";
  const country = String(raw?.country || "Japan").trim().slice(0, 80) || "Japan";
  const cities = Array.isArray(raw?.cities)
    ? raw.cities.map((c) => String(c || "").trim()).filter(Boolean).slice(0, 10)
    : [];
  const interests = Array.isArray(raw?.interests)
    ? raw.interests.filter((x) => VALID_INTERESTS.includes(x))
    : ["sightseeing", "food"];

  const rawDays = raw?.days && typeof raw.days === "object" && !Array.isArray(raw.days) ? raw.days : {};
  const orderedKeys = getOrderedDayKeys(rawDays);

  const duration = Math.max(
    1,
    Math.min(30, Number.isInteger(raw?.duration) ? raw.duration : orderedKeys.length || 3)
  );

  const days = {};
  for (let i = 1; i <= duration; i += 1) {
    const srcKey = orderedKeys[i - 1] || `day-${i}`;
    const list = Array.isArray(rawDays[srcKey]) ? rawDays[srcKey] : [];
    days[`day-${i}`] = list
      .filter((act) => act && String(act.name || "").trim())
      .slice(0, 15)
      .map((act) => {
        const rawCost = act.cost === "" || act.cost === undefined ? null : Number(act.cost);
        const safeCost =
          rawCost !== null && Number.isFinite(rawCost) && rawCost >= 0 && rawCost <= 1e12
            ? rawCost
            : null;
        return {
          id: makeId("act"),
          time: /^\d{2}:\d{2}$/.test(String(act.time || "").trim()) ? String(act.time).trim() : "",
          name: String(act.name).trim().slice(0, 150),
          location: String(act.location || act.name).trim().slice(0, 200),
          notes: String(act.notes || "").trim().slice(0, 1500),
          image: "",
          cost: safeCost,
          transport: VALID_TRANSPORTS.includes(act.transport) ? act.transport : "transit",
        };
      });
  }

  const rawChecklist = Array.isArray(raw?.checklist) ? raw.checklist : [];
  const checklist = rawChecklist
    .filter((item) => item && String(item.title || "").trim())
    .slice(0, 20)
    .map((item) => {
      const rawPrice = item.price === "" || item.price === undefined ? null : Number(item.price);
      const safePrice =
        rawPrice !== null && Number.isFinite(rawPrice) && rawPrice >= 0 && rawPrice <= 1e12
          ? rawPrice
          : null;
      return {
        id: makeId("chk"),
        title: String(item.title).trim().slice(0, 150),
        category: VALID_CATEGORIES.includes(item.category) ? item.category : "other",
        status: "notBooked",
        price: safePrice,
        currency: VALID_CURRENCIES.includes(item.currency) ? item.currency : currency,
        priceType: "estimate",
        payment: "unknown",
        serviceDate: "",
        endDate: "",
        bookingDate: "",
        dueDate: "",
        provider: "",
        reference: "",
        url: "",
        notes: String(item.notes || "").trim().slice(0, 1000),
      };
    });

  const rawTravelers = Number(raw?.travelers);
  const travelers =
    Number.isInteger(rawTravelers) && rawTravelers >= 1 && rawTravelers <= 100
      ? rawTravelers
      : 2;

  const rawBudget = raw?.budget === null || raw?.budget === undefined ? null : Number(raw.budget);
  const budget =
    rawBudget !== null && Number.isFinite(rawBudget) && rawBudget >= 0 && rawBudget <= 1e12
      ? rawBudget
      : null;

  return {
    id: makeId("trip"),
    name,
    country,
    cities: cities.length ? cities : [country],
    created: new Date().toISOString(),
    start: "",
    end: "",
    duration,
    travelers,
    budget,
    currency,
    status: "planning",
    pace,
    interests: interests.length ? interests : ["sightseeing", "food"],
    days,
    checklist,
  };
}

/**
 * Safely merge an AI-refined trip back into an EXISTING saved trip without losing
 * trip ID, calendar dates, bookings, documents, lists, pins, images, or actual costs.
 */
export function mergeRefinedExistingTrip(originalTrip, refinedRaw) {
  const origDayKeys = getOrderedDayKeys(originalTrip?.days);
  const rawDays =
    refinedRaw?.days && typeof refinedRaw.days === "object" && !Array.isArray(refinedRaw.days)
      ? refinedRaw.days
      : {};
  const refinedKeys = getOrderedDayKeys(rawDays);

  // Index original activities by lowercase name so we can preserve pin, image, actualCost, checklistItemId
  const origStopMeta = new Map();
  for (const dk of origDayKeys) {
    for (const act of originalTrip.days[dk] || []) {
      const k = String(act?.name || "").trim().toLowerCase();
      if (k && !origStopMeta.has(k)) {
        origStopMeta.set(k, act);
      }
    }
  }

  const mergedDays = {};
  origDayKeys.forEach((origKey, idx) => {
    const candidateList = Array.isArray(rawDays[origKey])
      ? rawDays[origKey]
      : Array.isArray(rawDays[`day-${idx + 1}`])
        ? rawDays[`day-${idx + 1}`]
        : Array.isArray(rawDays[refinedKeys[idx]])
          ? rawDays[refinedKeys[idx]]
          : originalTrip.days[origKey] || [];

    mergedDays[origKey] = candidateList
      .filter((act) => act && String(act.name || "").trim())
      .slice(0, 15)
      .map((act) => {
        const cleanName = String(act.name).trim().slice(0, 150);
        const prev = origStopMeta.get(cleanName.toLowerCase()) || null;
        const rawCost = act.cost === "" || act.cost === undefined ? null : Number(act.cost);
        const safeCost =
          rawCost !== null && Number.isFinite(rawCost) && rawCost >= 0 && rawCost <= 1e12
            ? rawCost
            : prev?.cost ?? null;
        const nextAct = {
          id: prev?.id || makeId("act"),
          time: /^\d{2}:\d{2}$/.test(String(act.time || "").trim()) ? String(act.time).trim() : "",
          name: cleanName,
          location: String(act.location || prev?.location || cleanName).trim().slice(0, 200),
          notes: String(act.notes || prev?.notes || "").trim().slice(0, 1500),
          image: prev?.image && String(prev.image).startsWith("https://") ? prev.image : "",
          cost: safeCost,
          transport: VALID_TRANSPORTS.includes(act.transport)
            ? act.transport
            : prev?.transport || "transit",
        };
        if (prev?.pin) nextAct.pin = prev.pin;
        if (prev?.checklistItemId) nextAct.checklistItemId = prev.checklistItemId;
        if (prev?.actualCost !== undefined) nextAct.actualCost = prev.actualCost;
        return nextAct;
      });
  });

  // Preserve ALL existing checklist items (bookings, payments, due dates, references)
  // and append only genuinely new checklist suggestions from AI
  const existingChecklist = Array.isArray(originalTrip?.checklist) ? [...originalTrip.checklist] : [];
  const existingTitles = new Set(existingChecklist.map((c) => String(c?.title || "").trim().toLowerCase()));
  const aiChecklist = Array.isArray(refinedRaw?.checklist) ? refinedRaw.checklist : [];
  for (const item of aiChecklist) {
    const t = String(item?.title || "").trim();
    if (!t || existingTitles.has(t.toLowerCase())) continue;
    if (existingChecklist.length >= 40) break;
    existingChecklist.push(createSanitizedChecklistItem(item, originalTrip.currency || "THB"));
    existingTitles.add(t.toLowerCase());
  }

  return {
    ...originalTrip,
    days: mergedDays,
    checklist: existingChecklist,
  };
}

const AI_QUOTA_KEY = "nuvyu.ai.quota.v1";
const CLIENT_COOLDOWN_MS = 3000;
const CLIENT_MAX_PER_MIN = 8;
const CLIENT_MAX_DAY_UNITS = 40;

function readQuotaState() {
  const now = Date.now();
  const empty = { lastTs: 0, minuteHits: [], dayUnits: [] };
  try {
    if (typeof window === "undefined" || !window.localStorage) return empty;
    const raw = window.localStorage.getItem(AI_QUOTA_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return {
      lastTs: Number(parsed?.lastTs || 0),
      minuteHits: Array.isArray(parsed?.minuteHits)
        ? parsed.minuteHits.filter((ts) => typeof ts === "number" && now - ts < 60_000)
        : [],
      dayUnits: Array.isArray(parsed?.dayUnits)
        ? parsed.dayUnits.filter((e) => e && typeof e.ts === "number" && now - e.ts < 86_400_000)
        : [],
    };
  } catch {
    return empty;
  }
}

function writeQuotaState(state) {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(AI_QUOTA_KEY, JSON.stringify(state));
    }
  } catch {}
}

export function getAiQuotaStatus() {
  const st = readQuotaState();
  const usedDay = st.dayUnits.reduce((sum, e) => sum + (Number(e.cost) || 1), 0);
  return {
    usedDay,
    limitDay: CLIENT_MAX_DAY_UNITS,
    remainingDay: Math.max(0, CLIENT_MAX_DAY_UNITS - usedDay),
    minuteHits: st.minuteHits.length,
    limitPerMin: CLIENT_MAX_PER_MIN,
  };
}

function makeRateLimitError(message, retryAfterSec = 10) {
  const err = new Error(message);
  err.rateLimited = true;
  err.retryAfterSec = retryAfterSec;
  return err;
}

function consumeClientAiQuota(action) {
  const now = Date.now();
  const unitCost = action === "generate" || action === "refine" ? 2 : 1;
  const st = readQuotaState();

  if (st.lastTs && now - st.lastTs < CLIENT_COOLDOWN_MS) {
    const waitSec = Math.max(1, Math.ceil((CLIENT_COOLDOWN_MS - (now - st.lastTs)) / 1000));
    throw makeRateLimitError(
      `กรุณารอสักครู่ (${waitSec} วินาที) ก่อนส่งคำขอถัดไปครับ`,
      waitSec
    );
  }

  if (st.minuteHits.length >= CLIENT_MAX_PER_MIN) {
    const oldest = st.minuteHits[0] || now;
    const waitSec = Math.max(5, Math.ceil((oldest + 60_000 - now) / 1000));
    throw makeRateLimitError(
      `ส่งคำขอถึงผู้ช่วย AI ถี่เกินไป กรุณารออีก ${waitSec} วินาทีแล้วลองใหม่ครับ`,
      waitSec
    );
  }

  const usedDay = st.dayUnits.reduce((sum, e) => sum + (Number(e.cost) || 1), 0);
  if (usedDay + unitCost > CLIENT_MAX_DAY_UNITS) {
    throw makeRateLimitError(
      "ใช้งานผู้ช่วย AI ครบโควต้าประจำวันแล้ว (40 เครดิต/วัน) กรุณากลับมาลองใหม่ในวันถัดไปครับ",
      3600
    );
  }

  st.lastTs = now;
  st.minuteHits.push(now);
  st.dayUnits.push({ ts: now, cost: unitCost });
  writeQuotaState(st);
}

function throwIfAiResponseError(res, data, fallbackMsg) {
  if (res.status === 429 || data?.rateLimited) {
    const retryAfter = Number(data?.retryAfterSec || res.headers?.get?.("Retry-After") || 30);
    throw makeRateLimitError(
      data?.error || `ส่งคำขอถี่เกินไป กรุณารออีก ${retryAfter} วินาทีแล้วลองใหม่อีกครั้ง`,
      retryAfter
    );
  }
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || fallbackMsg);
  }
}

export async function getAiStatus() {
  try {
    const res = await fetch(AI_ENDPOINT, { method: "GET" });
    if (!res.ok) throw new Error("Status unavailable");
    return await res.json();
  } catch {
    return { ok: true, provider: "smart-engine", model: "nuvyu-smart-planner" };
  }
}

export async function generateTripWithAi(params) {
  consumeClientAiQuota("generate");
  const res = await fetch(AI_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "generate", ...params }),
  });
  const data = await res.json().catch(() => ({}));
  throwIfAiResponseError(res, data, "AI trip generation failed");
  if (!data?.trip) throw new Error(data?.error || "AI trip generation failed");
  return {
    provider: data.provider || "smart-engine",
    model: data.model || "nuvyu-smart-planner",
    needsKey: Boolean(data.needsKey),
    strategy: data.strategy || data.trip?.strategy || null,
    trip: sanitizeGeneratedTrip(data.trip, params.currency || "THB"),
  };
}

export async function refineTripWithAi({ trip, instruction, currency }) {
  consumeClientAiQuota("refine");
  const res = await fetch(AI_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "refine", trip: buildCompactTripForAi(trip) || trip, instruction }),
  });
  const data = await res.json().catch(() => ({}));
  throwIfAiResponseError(res, data, "AI trip refine failed");
  if (!data?.trip) throw new Error(data?.error || "AI trip refine failed");
  return {
    provider: data.provider || "smart-engine",
    model: data.model || "nuvyu-smart-planner",
    strategy: data.strategy || data.trip?.strategy || null,
    changeSummary: String(data.changeSummary || ""),
    trip: sanitizeGeneratedTrip(data.trip, currency || trip?.currency || "THB"),
  };
}

/**
 * Directly optimize/edit an EXISTING saved trip with AI while keeping its exact ID, dates,
 * bookings, documents, pins, and costs intact.
 */
export async function refineExistingTripWithAi({ trip, instruction }) {
  consumeClientAiQuota("refine");
  const compact = buildCompactTripForAi(trip);
  const diag = buildDiagnosticHintText(trip);
  const fullInstruction = `${instruction}\n\nIMPORTANT: Keep the exact same number of days and the exact same day keys (${getOrderedDayKeys(trip.days).join(", ")}). Return all days with improved, non-duplicate, logically ordered stops, realistic HH:MM times, and concise local transit/food tips.\n${diag}`;

  const res = await fetch(AI_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "refine",
      trip: compact,
      instruction: fullInstruction,
    }),
  });
  const data = await res.json().catch(() => ({}));
  throwIfAiResponseError(res, data, "AI trip optimization failed");
  if (!data?.trip) throw new Error(data?.error || "AI trip optimization failed");

  const mergedTrip = mergeRefinedExistingTrip(trip, data.trip);
  return {
    provider: data.provider || "smart-engine",
    model: data.model || "nuvyu-smart-planner",
    changeSummary: String(data.changeSummary || ""),
    trip: mergedTrip,
  };
}

export async function chatWithAi({ message, trip, history, activeDayKey = "" }) {
  consumeClientAiQuota("chat");
  const compactTrip = buildCompactTripForAi(trip);
  const diagText = trip ? buildDiagnosticHintText(trip, activeDayKey) : "";
  const enrichedMessage = diagText ? `${message}\n\n${diagText}` : message;

  const res = await fetch(AI_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "chat",
      message: enrichedMessage,
      trip: compactTrip,
      history,
      activeDayKey,
      today: getLocalIsoDate(),
    }),
  });
  const data = await res.json().catch(() => ({}));
  throwIfAiResponseError(res, data, "AI chat failed");
  return {
    provider: data.provider || "smart-engine",
    model: data.model || "nuvyu-smart-planner",
    needsKey: Boolean(data.needsKey),
    reply: String(data.reply || ""),
    suggestedStops: Array.isArray(data.suggestedStops) ? data.suggestedStops : [],
    suggestedChecklist: Array.isArray(data.suggestedChecklist) ? data.suggestedChecklist : [],
  };
}

export function createSanitizedActivity(stop) {
  const rawCost = stop?.cost === "" || stop?.cost === undefined ? null : Number(stop.cost);
  return {
    id: makeId("act"),
    time: /^\d{2}:\d{2}$/.test(String(stop?.time || "").trim()) ? String(stop.time).trim() : "",
    name: String(stop?.name || "สถานที่ใหม่").trim().slice(0, 150),
    location: String(stop?.location || stop?.name || "").trim().slice(0, 200),
    notes: String(stop?.notes || "").trim().slice(0, 1500),
    image: "",
    cost: rawCost !== null && Number.isFinite(rawCost) && rawCost >= 0 ? rawCost : null,
    transport: VALID_TRANSPORTS.includes(stop?.transport) ? stop.transport : "transit",
  };
}

export function createSanitizedChecklistItem(item, currency = "THB") {
  const rawPrice = item?.price === "" || item?.price === undefined ? null : Number(item.price);
  return {
    id: makeId("chk"),
    title: String(item?.title || "รายการเตรียมตัว").trim().slice(0, 150),
    category: VALID_CATEGORIES.includes(item?.category) ? item.category : "other",
    status: "notBooked",
    price: rawPrice !== null && Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : null,
    currency: VALID_CURRENCIES.includes(item?.currency) ? item.currency : currency,
    priceType: "estimate",
    payment: "unknown",
    serviceDate: "",
    endDate: "",
    bookingDate: "",
    dueDate: "",
    provider: "",
    reference: "",
    url: "",
    notes: String(item?.notes || "").trim().slice(0, 1000),
  };
}
