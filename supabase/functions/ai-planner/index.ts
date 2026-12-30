// Nuvyu AI Travel Concierge Edge Function (Supabase / Deno)
// Powers `/ai` on Nuvyu web app:
//   - action: "status"   -> returns active AI provider (gemini / openai / smart-engine)
//   - action: "generate" -> generates a rich, route-optimized Nuvyu trip (days, real venues, transit, checklist, strategy)
//   - action: "refine"   -> iteratively edits a generated trip based on user follow-up instructions
//   - action: "chat"     -> context-aware travel concierge analyzing the user's selected trip
//
// Secrets (set via `supabase secrets set`):
//   GEMINI_API_KEY  -> enables Google Gemini (default model: gemini-3-flash-preview)
//   GEMINI_MODEL    -> override Gemini model name (optional)
//   OPENAI_API_KEY  -> enables OpenAI GPT (default model: gpt-4o-mini)
//   OPENAI_MODEL    -> override OpenAI model name (optional)

const TRUSTED_EXACT_ORIGINS = new Set([
  "https://sarut-so.github.io",
  "https://nuvyu.nuvyutravel.chatgpt.site",
  "https://liff.line.me",
]);
const TRUSTED_PREVIEW_ORIGIN_RE = /^https:\/\/nuvyu(?:-[a-z0-9-]+)*\.(?:vercel\.app|pages\.dev|netlify\.app)$/i;
const TRUSTED_LOCAL_ORIGIN_RE = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d{2,5})?$/i;

function isTrustedOrigin(origin: string): boolean {
  if (!origin) return false;
  if (
    TRUSTED_EXACT_ORIGINS.has(origin) ||
    TRUSTED_PREVIEW_ORIGIN_RE.test(origin) ||
    TRUSTED_LOCAL_ORIGIN_RE.test(origin)
  ) {
    return true;
  }
  const extra = getEnv("ALLOWED_ORIGINS")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  return extra.includes(origin);
}

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = (req.headers.get("origin") || "").trim();
  const allowOrigin = isTrustedOrigin(origin) ? origin : "https://nuvyu-cyan.vercel.app";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey, x-client-info",
    "Access-Control-Expose-Headers": "Retry-After, X-RateLimit-Limit, X-RateLimit-Remaining",
    Vary: "Origin",
  };
}

let activeCorsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "https://nuvyu-cyan.vercel.app",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey, x-client-info",
  "Access-Control-Expose-Headers": "Retry-After, X-RateLimit-Limit, X-RateLimit-Remaining",
  Vary: "Origin",
};

const VALID_CURRENCIES = ["USD", "THB", "JPY", "EUR", "GBP", "CNY", "TWD", "KRW", "SGD", "AUD", "CAD", "HKD"];
const VALID_INTERESTS = ["sightseeing", "food", "shopping", "nature", "relaxation", "adventure", "culture", "photography"];
const VALID_TRANSPORTS = ["walk", "transit", "car", "flight", "other"];
const VALID_CATEGORIES = ["flights", "hotel", "train", "tickets", "rentalCar", "rentalGear", "rentalClothes", "insurance", "sim", "documents", "other"];

function getEnv(name: string, fallback = ""): string {
  try {
    return (Deno.env.get(name) || fallback).trim();
  } catch {
    return fallback;
  }
}

function jsonResp(data: unknown, status = 200, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...activeCorsHeaders,
      "Content-Type": "application/json",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

// ── In-memory sliding-window Rate Limiter (protects Gemini/OpenAI quota) ────
interface RateBucket {
  minuteHits: number[];
  dayUnits: Array<{ ts: number; cost: number }>;
  lastSeen: number;
}

const RATE_BUCKETS = new Map<string, RateBucket>();
const MAX_BUCKETS = 2000;

function getClientKey(req: Request): string {
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  const xff = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = req.headers.get("x-real-ip")?.trim();
  const ip = cfIp || xff || realIp || "unknown";
  return `ip:${ip}`;
}

function checkServerRateLimit(
  req: Request,
  action: string
): { allowed: boolean; retryAfterSec: number; remainingDay: number; limitDay: number; reason?: string } {
  const now = Date.now();
  const maxPerMin = Math.max(2, Number(getEnv("AI_RATE_LIMIT_PER_MIN", "8")) || 8);
  const maxPerDay = Math.max(10, Number(getEnv("AI_RATE_LIMIT_PER_DAY", "45")) || 45);
  const unitCost = action === "generate" || action === "refine" ? 2 : 1;

  // Prune old entries if map grows large
  if (RATE_BUCKETS.size > MAX_BUCKETS) {
    for (const [k, b] of RATE_BUCKETS.entries()) {
      if (now - b.lastSeen > 86400_000) RATE_BUCKETS.delete(k);
    }
  }

  const key = getClientKey(req);
  const bucket = RATE_BUCKETS.get(key) || { minuteHits: [], dayUnits: [], lastSeen: now };
  bucket.lastSeen = now;

  const minCutoff = now - 60_000;
  const dayCutoff = now - 86400_000;
  bucket.minuteHits = bucket.minuteHits.filter((ts) => ts > minCutoff);
  bucket.dayUnits = bucket.dayUnits.filter((entry) => entry.ts > dayCutoff);

  const usedDay = bucket.dayUnits.reduce((sum, e) => sum + e.cost, 0);

  if (bucket.minuteHits.length >= maxPerMin) {
    const oldest = bucket.minuteHits[0] || now;
    const retryAfterSec = Math.max(5, Math.ceil((oldest + 60_000 - now) / 1000));
    RATE_BUCKETS.set(key, bucket);
    return {
      allowed: false,
      retryAfterSec,
      remainingDay: Math.max(0, maxPerDay - usedDay),
      limitDay: maxPerDay,
      reason: `คุณส่งคำขอถึงผู้ช่วย AI ถี่เกินไป กรุณารออีก ${retryAfterSec} วินาทีแล้วลองใหม่อีกครั้ง`,
    };
  }

  if (usedDay + unitCost > maxPerDay) {
    const oldestDay = bucket.dayUnits[0]?.ts || now;
    const retryAfterSec = Math.max(60, Math.ceil((oldestDay + 86400_000 - now) / 1000));
    RATE_BUCKETS.set(key, bucket);
    return {
      allowed: false,
      retryAfterSec,
      remainingDay: 0,
      limitDay: maxPerDay,
      reason: "ใช้งานผู้ช่วย AI ครบโควต้าประจำวันแล้ว กรุณาลองใหม่ในวันถัดไปครับ",
    };
  }

  bucket.minuteHits.push(now);
  bucket.dayUnits.push({ ts: now, cost: unitCost });
  RATE_BUCKETS.set(key, bucket);

  return {
    allowed: true,
    retryAfterSec: 0,
    remainingDay: Math.max(0, maxPerDay - usedDay - unitCost),
    limitDay: maxPerDay,
  };
}

function extractJson(raw: string): any {
  const trimmed = String(raw || "").trim();
  const unfenced = trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  try {
    return JSON.parse(unfenced);
  } catch {
    const start = unfenced.indexOf("{");
    const end = unfenced.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(unfenced.slice(start, end + 1));
    }
    throw new Error("Model returned invalid JSON");
  }
}

// ── Google Gemini Caller ────────────────────────────────────────────────────

async function callGemini(
  systemPrompt: string,
  contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }>,
  jsonMode = true
): Promise<string> {
  const apiKey = getEnv("GEMINI_API_KEY");
  const model = getEnv("GEMINI_MODEL", "gemini-3-flash-preview");
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.65,
        ...(jsonMode ? { responseMimeType: "application/json" } : {}),
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error ${res.status}: ${errText.slice(0, 220)}`);
  }
  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const text = parts.map((p: any) => p?.text || "").join("").trim();
  if (!text) {
    throw new Error("Gemini returned an empty response");
  }
  return text;
}

// ── OpenAI GPT Caller ───────────────────────────────────────────────────────

async function callOpenAI(messages: Array<{ role: string; content: string }>, jsonMode = true): Promise<string> {
  const apiKey = getEnv("OPENAI_API_KEY");
  const model = getEnv("OPENAI_MODEL", "gpt-4o-mini");
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.65,
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
      messages,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI API error ${res.status}: ${errText.slice(0, 220)}`);
  }
  const data = await res.json();
  return String(data?.choices?.[0]?.message?.content || "").trim();
}

// ── Unified LLM Dispatcher (Gemini -> OpenAI) ───────────────────────────────

function getActiveProvider(): { provider: "gemini" | "openai" | "smart-engine"; model: string } {
  if (getEnv("GEMINI_API_KEY")) {
    return { provider: "gemini", model: getEnv("GEMINI_MODEL", "gemini-3-flash-preview") };
  }
  if (getEnv("OPENAI_API_KEY")) {
    return { provider: "openai", model: getEnv("OPENAI_MODEL", "gpt-4o-mini") };
  }
  return { provider: "smart-engine", model: "nuvyu-smart-planner" };
}

async function callLLMJson(
  systemPrompt: string,
  messages: Array<{ role: "user" | "assistant"; content: string }>
): Promise<{ provider: "gemini" | "openai"; model: string; data: any }> {
  const active = getActiveProvider();
  if (active.provider === "gemini") {
    const contents = messages.map((m) => ({
      role: (m.role === "assistant" ? "model" : "user") as "user" | "model",
      parts: [{ text: m.content }],
    }));
    const raw = await callGemini(systemPrompt, contents, true);
    return { provider: "gemini", model: active.model, data: extractJson(raw) };
  }
  if (active.provider === "openai") {
    const raw = await callOpenAI(
      [{ role: "system", content: systemPrompt }, ...messages],
      true
    );
    return { provider: "openai", model: active.model, data: extractJson(raw) };
  }
  throw new Error("NO_AI_KEY");
}

// ── Pro-Level Prompts ───────────────────────────────────────────────────────

function buildGenerateSystemPrompt(): string {
  return `You are Nuvyu AI Travel Concierge — an expert, detail-oriented travel planner who builds realistic, high-value itineraries that travelers can actually follow on the ground.

CRITICAL QUALITY RULES:
1. NEVER write generic placeholders like "สำรวจแลนด์มาร์กไฮไลต์", "ร้านอาหารท้องถิ่นชื่อดัง", or "เดินเล่นย่านช้อปปิ้ง". EVERY stop MUST be a real, specific place, neighborhood, cafe, or restaurant with its real name!
2. Group stops GEOGRAPHICALLY by district/zone each day so travelers never waste time backtracking across the city.
3. In every stop's "notes" field, include practical, high-value local intel:
   - Exact transit line / station / travel time from the previous stop (e.g. "นั่ง JR Yamanote ลง Harajuku ~12 นาที" or "เดินต่อ 8 นาที")
   - Signature dish or specific thing to do / photo spot
   - Queue-avoiding tip, booking warning, or opening-hour note where helpful
4. Respect the requested PACE strictly:
   - "relaxed": 3-4 unhurried stops/day with proper cafe/rest breaks
   - "balanced": 4-5 well-paced stops/day (morning, lunch, afternoon, sunset/evening, dinner)
   - "packed": 6-7 stops/day maximizing highlights with tight logical routing
5. Respect GROUP STYLE (solo/couple/friends/family) and SEASON/MONTH if provided (e.g. cherry blossoms in Apr, autumn foliage in Nov, snow in Dec-Feb, monsoon awareness in tropical destinations).
6. BUDGET: If the user left budget blank/unspecified, set "budget": null (do NOT invent a fake budget cap). Still provide realistic per-stop "cost" estimates in the requested currency (for 1 person or clearly noted).
7. CHECKLIST: Include 5-9 concrete, destination-specific preparation items (exact airport transfer/train, best regional transit pass, advance-booking tickets with how many days ahead, eSIM, travel insurance, arrival registration like Visit Japan Web / K-ETA / TDAC if applicable).
8. LANGUAGE: Write natural, crisp Thai when the user writes in Thai; write natural English when the user writes in English. Keep place names recognizable (e.g. "Ichiran Ramen Shibuya" or "วัดเซนโซจิ (Senso-ji)").

Respond with VALID JSON ONLY matching this exact schema:
{
  "name": "string (concise, catchy trip title)",
  "country": "string (English country name e.g. Japan, South Korea, Thailand, Taiwan, France, Switzerland)",
  "cities": ["string (English city names for cover photo matching e.g. Tokyo, Kyoto, Seoul, Paris)"],
  "duration": integer (1..14),
  "travelers": integer (1..20),
  "budget": number or null,
  "currency": one of ${JSON.stringify(VALID_CURRENCIES)},
  "pace": "relaxed" | "balanced" | "packed",
  "interests": subset of ${JSON.stringify(VALID_INTERESTS)},
  "strategy": {
    "overview": "2-sentence route strategy explaining why days are grouped this way",
    "hotelArea": "recommended neighborhood(s) to stay and why",
    "transitTip": "best airport transfer + transit pass advice (and whether a pass is worth it)"
  },
  "days": {
    "day-1": [
      {
        "time": "HH:MM",
        "name": "Real specific venue / restaurant / neighborhood name",
        "location": "District, City",
        "transport": one of ${JSON.stringify(VALID_TRANSPORTS)},
        "cost": number or null,
        "notes": "Actionable tip: transit from previous stop + what to order/see + timing/queue advice"
      }
    ]
  },
  "checklist": [
    {
      "title": "Specific booking or prep item",
      "category": one of ${JSON.stringify(VALID_CATEGORIES)},
      "price": number or null,
      "notes": "When to book + practical tip"
    }
  ]
}`;
}

function buildRefineSystemPrompt(): string {
  return `You are Nuvyu AI Travel Concierge. The user already has a draft trip plan and wants to modify/improve it.
Apply the user's requested changes precisely while keeping the rest of the plan coherent, geographically logical, and full of real named places, transit lines, and practical tips.
Return the COMPLETE updated trip JSON matching the exact same schema (including "name", "country", "cities", "duration", "travelers", "budget", "currency", "pace", "interests", "strategy", "days", "checklist", plus a short "changeSummary" string explaining what you updated in the user's language).
Respond with VALID JSON ONLY.`;
}

function buildChatSystemPrompt(tripSummary: string, extraMeta = ""): string {
  return `You are Nuvyu AI Travel Concierge — a sharp, detail-oriented travel advisor who knows every stop, transit line, booking, and budget item in the user's trip.
Analyze the user's ACTUAL selected trip below and give concrete, specific, non-generic advice in Thai (or match user language).
- Check for real issues: duplicate or redundant stops on the same day, backtracking between districts, overcrowded days (>= 7 stops), missing HH:MM times, missing meal breaks, unrealistic transit times, unbooked/overdue high-demand tickets, or transit pass math.
- Be aware of TODAY's date and the trip's current status (planning / upcoming / ongoing / completed) so your recommendations match where the user actually is in their journey.
- Name REAL restaurants, cafes, exact train/metro lines, station exits, and neighborhoods near their actual stops.
- Keep formatting crisp with concise bullet points and **bold** highlights.

Respond ONLY as valid JSON with this schema:
{
  "reply": "helpful, specific, well-structured advice in markdown bullets",
  "suggestedStops": [
    {
      "dayKey": "exact existing day key from trip.days e.g. day-1 or 2026-12-15",
      "time": "HH:MM or empty string",
      "name": "Real venue / restaurant name",
      "location": "District, City",
      "transport": "walk|transit|car|flight|other",
      "cost": number or null,
      "notes": "Why it fits this day + exact transit/dish tip"
    }
  ],
  "suggestedChecklist": [
    {
      "title": "Specific booking or prep item",
      "category": "flights|hotel|train|tickets|rentalCar|sim|insurance|documents|other",
      "price": number or null,
      "notes": "Short practical booking tip"
    }
  ]
}
Only include suggestedStops (max 4) or suggestedChecklist (max 4) when genuinely actionable for the user's question; otherwise return [].
${extraMeta ? `\n${extraMeta}\n` : ""}
Current user trip context:
${tripSummary}`;
}

// ── Minimal Safe Fallback (only used when no API key is configured) ─────────

function buildNoKeyFallbackTrip(body: Record<string, any>) {
  const prompt = String(body.prompt || "").trim();
  const dayMatch = prompt.match(/(\d{1,2})\s*(?:วัน|days?)/i);
  const numDays = Math.max(1, Math.min(14, Number(body.days || (dayMatch ? dayMatch[1] : 4)) || 4));
  const numTravelers = Math.max(1, Math.min(20, Number(body.travelers || 2) || 2));
  const safePace = ["relaxed", "balanced", "packed"].includes(String(body.pace)) ? String(body.pace) : "balanced";
  const safeCurrency = VALID_CURRENCIES.includes(String(body.currency)) ? String(body.currency) : "THB";
  const budget = body.budget !== null && body.budget !== undefined && body.budget !== "" && Number.isFinite(Number(body.budget))
    ? Number(body.budget)
    : null;

  const customPlace =
    prompt
      .replace(/(?:อยากไป|จัดทริป|วางแผน|ทริป|เที่ยว|ไป|งบ|บาท|คน|วัน|เน้น|ชอบ|\d[\d,]*)/gi, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 36) || "Tokyo";

  const days: Record<string, any[]> = {};
  for (let d = 1; d <= numDays; d += 1) {
    days[`day-${d}`] = [
      {
        id: `ai-d${d}-1`,
        time: "09:30",
        name: d === 1 ? `เดินทางถึง ${customPlace} & เช็กอินที่พัก` : `เที่ยวไฮไลต์ ${customPlace} วันที่ ${d}`,
        location: customPlace,
        transport: d === 1 ? "flight" : "transit",
        cost: null,
        notes: "ยังไม่ได้เชื่อมต่อ Gemini / OpenAI API Key บนเซิร์ฟเวอร์ — เมื่อใส่ Key แล้ว AI จะจัดชื่อสถานที่จริง สายรถไฟ และร้านอาหารให้ครบครับ",
        image: "",
      },
    ];
  }

  return {
    name: `ทริป ${customPlace} · ${numDays} วัน`,
    country: /japan|tokyo|osaka|kyoto|ญี่ปุ่น|โตเกียว|โอซาก้า|เกียวโต/i.test(prompt) ? "Japan" : customPlace,
    cities: [customPlace],
    duration: numDays,
    travelers: numTravelers,
    budget,
    currency: safeCurrency,
    pace: safePace,
    interests: ["sightseeing", "food"],
    strategy: {
      overview: "ตอนนี้ระบบทำงานในโหมดสำรอง (ยังไม่ได้ตั้งค่า GEMINI_API_KEY หรือ OPENAI_API_KEY บน Supabase Secrets)",
      hotelArea: "",
      transitTip: "",
    },
    days,
    checklist: [
      { title: `ตั๋วเครื่องบินไป-กลับ ${customPlace}`, category: "flights", price: null, notes: "จองล่วงหน้าเพื่อราคาที่ดีกว่า" },
      { title: `ที่พัก ${customPlace} (${Math.max(1, numDays - 1)} คืน)`, category: "hotel", price: null, notes: "เลือกใกล้สถานีรถไฟหลัก" },
      { title: "eSIM / อินเทอร์เน็ตระหว่างเดินทาง", category: "sim", price: 390, notes: "เปิดใช้งานทันทีเมื่อถึงสนามบิน" },
    ],
  };
}

// ── Main HTTP Handler ───────────────────────────────────────────────────────

Deno.serve(async (req: Request) => {
  activeCorsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: activeCorsHeaders });
  }

  const active = getActiveProvider();

  if (req.method === "GET") {
    return jsonResp({ ok: true, provider: active.provider, model: active.model });
  }

  if (req.method !== "POST") {
    return jsonResp({ ok: false, error: "Method not allowed" }, 405);
  }

  const rawText = await req.text();
  if (rawText.length > 48_000) {
    return jsonResp({ ok: false, error: "Request payload too large" }, 413);
  }

  let body: Record<string, any> = {};
  try {
    body = JSON.parse(rawText || "{}");
  } catch {
    return jsonResp({ ok: false, error: "Invalid JSON" }, 400);
  }

  const action = String(body.action || "status");

  if (action === "status") {
    return jsonResp({ ok: true, provider: active.provider, model: active.model });
  }

  if (action === "generate" || action === "refine" || action === "chat") {
    const rl = checkServerRateLimit(req, action);
    if (!rl.allowed) {
      return jsonResp(
        {
          ok: false,
          rateLimited: true,
          retryAfterSec: rl.retryAfterSec,
          remainingDay: rl.remainingDay,
          limitDay: rl.limitDay,
          error: rl.reason || "Too many AI requests. Please wait a moment.",
        },
        429,
        {
          "Retry-After": String(rl.retryAfterSec),
          "X-RateLimit-Limit": String(rl.limitDay),
          "X-RateLimit-Remaining": String(rl.remainingDay),
        }
      );
    }
  }

  // ── Action 1: Generate Complete Structured Trip ───────────────────────────
  if (action === "generate") {
    const prompt = String(body.prompt || "").trim();
    if (!prompt) {
      return jsonResp({ ok: false, error: "กรุณาระบุรายละเอียดทริปที่ต้องการ" }, 400);
    }

    if (active.provider !== "smart-engine") {
      try {
        const userMsg = [
          `User request: ${prompt}`,
          body.days ? `Requested days: ${body.days}` : "",
          body.travelers ? `Travelers: ${body.travelers}` : "",
          body.groupType ? `Group style: ${body.groupType}` : "",
          body.season ? `Travel timing / season: ${body.season}` : "",
          body.budget !== null && body.budget !== undefined && body.budget !== ""
            ? `Target budget: ${body.budget} ${body.currency || "THB"}`
            : "Target budget: not specified (set budget to null)",
          body.pace ? `Pace: ${body.pace}` : "",
          body.currency ? `Currency: ${body.currency}` : "",
        ]
          .filter(Boolean)
          .join("\n");

        const result = await callLLMJson(buildGenerateSystemPrompt(), [
          { role: "user", content: userMsg },
        ]);

        return jsonResp({
          ok: true,
          provider: result.provider,
          model: result.model,
          trip: result.data,
          strategy: result.data?.strategy || null,
        });
      } catch (err) {
        return jsonResp(
          {
            ok: false,
            error: `AI error: ${String(err instanceof Error ? err.message : err).slice(0, 180)}`,
          },
          502
        );
      }
    }

    const fallback = buildNoKeyFallbackTrip(body);
    return jsonResp({
      ok: true,
      provider: "smart-engine",
      model: "nuvyu-smart-planner",
      needsKey: true,
      trip: fallback,
      strategy: fallback.strategy,
    });
  }

  // ── Action 2: Refine Generated Draft Trip ─────────────────────────────────
  if (action === "refine") {
    const instruction = String(body.instruction || "").trim();
    const draft = body.trip;
    if (!instruction || !draft) {
      return jsonResp({ ok: false, error: "กรุณาระบุสิ่งที่ต้องการปรับแก้" }, 400);
    }
    if (active.provider === "smart-engine") {
      return jsonResp(
        {
          ok: false,
          needsKey: true,
          error: "ต้องเชื่อมต่อ Gemini หรือ OpenAI API Key ก่อนจึงจะสั่งปรับแผนด้วย AI ได้ครับ",
        },
        400
      );
    }

    try {
      const userMsg = `Current draft trip JSON:\n${JSON.stringify(draft).slice(0, 12000)}\n\nUser modification request:\n${instruction}`;
      const result = await callLLMJson(buildRefineSystemPrompt(), [
        { role: "user", content: userMsg },
      ]);
      return jsonResp({
        ok: true,
        provider: result.provider,
        model: result.model,
        trip: result.data,
        strategy: result.data?.strategy || draft?.strategy || null,
        changeSummary: String(result.data?.changeSummary || ""),
      });
    } catch (err) {
      return jsonResp(
        { ok: false, error: `AI refine error: ${String(err instanceof Error ? err.message : err).slice(0, 180)}` },
        502
      );
    }
  }

  // ── Action 3: Context-Aware Trip Copilot Chat ─────────────────────────────
  if (action === "chat") {
    const message = String(body.message || "").trim();
    const trip = body.trip || null;
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

    if (!message) {
      return jsonResp({ ok: false, error: "กรุณาพิมพ์คำถาม" }, 400);
    }

    if (active.provider !== "smart-engine") {
      try {
        const todayStr = String(body.today || new Date().toISOString().slice(0, 10)).slice(0, 16);
        const activeDayKey = String(body.activeDayKey || "").slice(0, 32);
        const extraMeta = [
          `Today's date: ${todayStr}`,
          trip?.status ? `Trip status: ${trip.status}` : "",
          activeDayKey ? `User is currently viewing day: ${activeDayKey}` : "",
        ]
          .filter(Boolean)
          .join("\n");

        const tripSummary = trip
          ? JSON.stringify({
              name: trip.name,
              country: trip.country,
              cities: trip.cities,
              start: trip.start,
              end: trip.end,
              status: trip.status,
              travelers: trip.travelers,
              currency: trip.currency,
              budget: trip.budget,
              pace: trip.pace,
              days: trip.days,
              checklist: (trip.checklist || []).map((c: any) => ({
                title: c.title,
                category: c.category,
                status: c.status,
                payment: c.payment,
                price: c.price,
                currency: c.currency,
                dueDate: c.dueDate,
              })),
            }).slice(0, 18000)
          : "No specific trip selected.";

        const msgs = [
          ...history.map((m: any) => ({
            role: (m.role === "assistant" ? "assistant" : "user") as "user" | "assistant",
            content: String(m.content || "").slice(0, 1600),
          })),
          { role: "user" as const, content: message },
        ];

        const result = await callLLMJson(buildChatSystemPrompt(tripSummary, extraMeta), msgs);
        return jsonResp({
          ok: true,
          provider: result.provider,
          model: result.model,
          reply: String(result.data?.reply || ""),
          suggestedStops: Array.isArray(result.data?.suggestedStops) ? result.data.suggestedStops.slice(0, 4) : [],
          suggestedChecklist: Array.isArray(result.data?.suggestedChecklist)
            ? result.data.suggestedChecklist.slice(0, 4)
            : [],
        });
      } catch (err) {
        return jsonResp(
          { ok: false, error: `AI chat error: ${String(err instanceof Error ? err.message : err).slice(0, 180)}` },
          502
        );
      }
    }

    return jsonResp({
      ok: true,
      provider: "smart-engine",
      model: "nuvyu-smart-planner",
      needsKey: true,
      reply:
        "⚠️ ตอนนี้หลังบ้านยังไม่ได้เชื่อมต่อ **Gemini หรือ OpenAI API Key** ครับ จึงยังวิเคราะห์แผนและแนะนำร้าน/สายรถไฟแบบละเอียดไม่ได้ — เมื่อเชื่อมต่อ Key แล้วผมจะตรวจเส้นทาง แนะนำร้านอาหารจริง และกดเพิ่มเข้าทริปให้ได้เลยครับ",
      suggestedStops: [],
      suggestedChecklist: [],
    });
  }

  return jsonResp({ ok: false, error: "Unknown action" }, 400);
});
