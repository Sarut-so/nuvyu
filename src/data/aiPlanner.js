const AI_ENDPOINT =
  (import.meta.env.VITE_AI_ENDPOINT || "").trim() ||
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
  const orderedKeys = Object.keys(rawDays).sort((a, b) => {
    const am = a.match(/^day-(\d+)$/);
    const bm = b.match(/^day-(\d+)$/);
    if (am && bm) return Number(am[1]) - Number(bm[1]);
    return a.localeCompare(b);
  });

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
  const res = await fetch(AI_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "generate", ...params }),
  });
  const data = await res.json();
  if (!res.ok || !data?.ok || !data?.trip) {
    throw new Error(data?.error || "AI trip generation failed");
  }
  return {
    provider: data.provider || "smart-engine",
    model: data.model || "nuvyu-smart-planner",
    needsKey: Boolean(data.needsKey),
    strategy: data.strategy || data.trip?.strategy || null,
    trip: sanitizeGeneratedTrip(data.trip, params.currency || "THB"),
  };
}

export async function refineTripWithAi({ trip, instruction, currency }) {
  const res = await fetch(AI_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "refine", trip, instruction }),
  });
  const data = await res.json();
  if (!res.ok || !data?.ok || !data?.trip) {
    throw new Error(data?.error || "AI trip refine failed");
  }
  return {
    provider: data.provider || "smart-engine",
    model: data.model || "nuvyu-smart-planner",
    strategy: data.strategy || data.trip?.strategy || null,
    changeSummary: String(data.changeSummary || ""),
    trip: sanitizeGeneratedTrip(data.trip, currency || trip?.currency || "THB"),
  };
}

export async function chatWithAi({ message, trip, history }) {
  const res = await fetch(AI_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "chat", message, trip, history }),
  });
  const data = await res.json();
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || "AI chat failed");
  }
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
