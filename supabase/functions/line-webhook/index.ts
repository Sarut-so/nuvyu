// Nuvyu LINE OA Group Bot Webhook (Supabase Edge Function / Deno)
// Handles LINE Group join, follow, trip linking (`เชื่อมทริป <url>` or pasting a Nuvyu share link),
// and interactive Flex Message cards (`แผนทริป`, `ดูแผน 1`, `เตรียมเดินทาง`, `ค่าใช้จ่าย`)
// that open the full interactive Nuvyu web/LIFF trip page directly inside LINE.
//
// Required Secrets (set via `supabase secrets set`):
//   LINE_CHANNEL_SECRET        — Messaging API Channel Secret
//   LINE_CHANNEL_ACCESS_TOKEN  — Messaging API Channel Access Token (long-lived)
// Optional Secrets:
//   LINE_LIFF_ID               — LIFF ID (e.g. 2001234567-AbCdEfGh) for full-screen LIFF links
//   APP_BASE_URL               — Defaults to https://sarut-so.github.io/nuvyu/
//   SUPABASE_URL               — Provided automatically by Supabase Edge Functions
//   SUPABASE_SERVICE_ROLE_KEY  — Provided automatically by Supabase Edge Functions

import defaultTokyoTrip from "./tokyo2026.json" with { type: "json" };

const LINE_REPLY_ENDPOINT = "https://api.line.me/v2/bot/message/reply";
const DEFAULT_APP_BASE = "https://sarut-so.github.io/nuvyu/";
const TRUSTED_EXACT_ORIGINS = new Set([
  "https://sarut-so.github.io",
  "https://nuvyu.nuvyutravel.chatgpt.site",
  "https://liff.line.me",
]);
const TRUSTED_PREVIEW_ORIGIN_RE = /^https:\/\/nuvyu(?:-[a-z0-9-]+)*\.(?:vercel\.app|pages\.dev|netlify\.app)$/i;
const TRUSTED_LOCAL_ORIGIN_RE = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d{2,5})?$/i;

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = (req.headers.get("origin") || "").trim();
  const extra = getEnv("ALLOWED_ORIGINS")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  const trusted =
    TRUSTED_EXACT_ORIGINS.has(origin) ||
    TRUSTED_PREVIEW_ORIGIN_RE.test(origin) ||
    TRUSTED_LOCAL_ORIGIN_RE.test(origin) ||
    extra.includes(origin);
  return {
    "Access-Control-Allow-Origin": trusted ? origin : "https://nuvyu-cyan.vercel.app",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey, x-client-info",
    Vary: "Origin",
  };
}

const CLIENT_RATE_BUCKETS = new Map<string, number[]>();
function checkClientApiRateLimit(req: Request, maxPerMin = 60): boolean {
  const now = Date.now();
  const ip =
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "unknown";
  if (CLIENT_RATE_BUCKETS.size > 2000) CLIENT_RATE_BUCKETS.clear();
  const hits = (CLIENT_RATE_BUCKETS.get(ip) || []).filter((ts) => now - ts < 60_000);
  if (hits.length >= maxPerMin) {
    CLIENT_RATE_BUCKETS.set(ip, hits);
    return false;
  }
  hits.push(now);
  CLIENT_RATE_BUCKETS.set(ip, hits);
  return true;
}

let activeDefaultTripSig = "";

function constantTimeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function signLiveTripId(tripId: string, secret: string, role = ""): Promise<string> {
  if (!secret) return "";
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const message = role === "viewer" ? `live:${tripId}:viewer` : `live:${tripId}`;
  const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sigBuf))
    .slice(0, 10)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function verifyLiveTripSig(
  tripId: string,
  sig: string,
  secret: string,
  roleParam = ""
): Promise<{ valid: boolean; role: "editor" | "viewer" }> {
  const cleanRole = roleParam === "viewer" ? "viewer" : "editor";
  if (!secret || !sig) return { valid: false, role: cleanRole };
  if (cleanRole === "viewer") {
    const expectedViewer = await signLiveTripId(tripId, secret, "viewer");
    if (constantTimeEqual(sig, expectedViewer)) {
      return { valid: true, role: "viewer" };
    }
    return { valid: false, role: "viewer" };
  }
  const expectedEditor = await signLiveTripId(tripId, secret, "");
  if (constantTimeEqual(sig, expectedEditor)) {
    return { valid: true, role: "editor" };
  }
  return { valid: false, role: "editor" };
}

async function signLiveDocId(tripId: string, docId: string, secret: string): Promise<string> {
  if (!secret) return "";
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(`doc:${tripId}:${docId}`));
  return Array.from(new Uint8Array(sigBuf))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

interface CloudTripRecord {
  owner_id: string;
  id: string;
  payload: TripPayload;
  revision?: number;
}

async function fetchLiveTripRecord(tripId: string): Promise<CloudTripRecord | null> {
  const supabaseUrl = getEnv("SUPABASE_URL").replace(/\/$/, "");
  const serviceKey = getEnv("SUPABASE_SERVICE_ROLE_KEY");
  if (supabaseUrl && serviceKey && tripId) {
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/trips?id=eq.${encodeURIComponent(tripId)}&select=owner_id,id,payload,revision&order=revision.desc&limit=1`,
        {
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
          },
        }
      );
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows[0]?.payload && rows[0]?.owner_id) {
          return rows[0] as CloudTripRecord;
        }
      }
    } catch {}
  }
  return null;
}

async function fetchLiveTripById(tripId: string): Promise<TripPayload | null> {
  const record = await fetchLiveTripRecord(tripId);
  if (record?.payload) return record.payload;
  if (tripId === defaultTokyoTrip.id) {
    return defaultTokyoTrip as TripPayload;
  }
  return null;
}

async function fetchOwnerProfile(ownerId: string): Promise<{ email: string; name: string }> {
  const supabaseUrl = getEnv("SUPABASE_URL").replace(/\/$/, "");
  const serviceKey = getEnv("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey || !ownerId) return { email: "", name: "Nuvyu Traveler" };
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(ownerId)}`, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
    });
    if (res.ok) {
      const u = await res.json();
      const email = String(u?.email || "").trim().toLowerCase();
      const name = String(
        u?.user_metadata?.nickname ||
          u?.user_metadata?.full_name ||
          u?.user_metadata?.name ||
          email ||
          "Nuvyu Traveler"
      )
        .trim()
        .slice(0, 80);
      return { email, name };
    }
  } catch {}
  return { email: "", name: "Nuvyu Traveler" };
}

async function verifySupabaseAuthUser(
  authHeader: string
): Promise<{ id: string; email: string; name: string } | null> {
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  const supabaseUrl = getEnv("SUPABASE_URL").replace(/\/$/, "");
  const anonKey = getEnv("SUPABASE_ANON_KEY");
  const serviceKey = getEnv("SUPABASE_SERVICE_ROLE_KEY");
  const apiKeys = [anonKey, serviceKey].filter(Boolean);
  if (!token || !supabaseUrl || apiKeys.length === 0) return null;

  for (const key of apiKeys) {
    try {
      const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: {
          apikey: key,
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) continue;
      const u = await res.json();
      const id = String(u?.id || "").trim();
      const email = String(u?.email || "").trim().toLowerCase();
      if (!id || !email) continue;
      const name = String(
        u?.user_metadata?.nickname || u?.user_metadata?.full_name || u?.user_metadata?.name || email
      )
        .trim()
        .slice(0, 80);
      return { id, email, name };
    } catch {}
  }
  return null;
}

async function ensureCloudTripMember({
  ownerId,
  tripId,
  memberEmail,
  role,
  ownerEmail,
  ownerName,
}: {
  ownerId: string;
  tripId: string;
  memberEmail: string;
  role: "editor" | "viewer";
  ownerEmail: string;
  ownerName: string;
}): Promise<{ ok: boolean; role: "editor" | "viewer"; alreadyMember: boolean }> {
  const supabaseUrl = getEnv("SUPABASE_URL").replace(/\/$/, "");
  const serviceKey = getEnv("SUPABASE_SERVICE_ROLE_KEY");
  const normMember = memberEmail.trim().toLowerCase();
  if (!supabaseUrl || !serviceKey || !ownerId || !tripId || !normMember) {
    return { ok: false, role, alreadyMember: false };
  }

  // Check if member row already exists (so we preserve any role customized by owner)
  try {
    const checkRes = await fetch(
      `${supabaseUrl}/rest/v1/trip_members?owner_id=eq.${encodeURIComponent(ownerId)}&trip_id=eq.${encodeURIComponent(tripId)}&member_email=eq.${encodeURIComponent(normMember)}&select=role&limit=1`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      }
    );
    if (checkRes.ok) {
      const existing = await checkRes.json();
      if (Array.isArray(existing) && existing[0]?.role) {
        const existingRole = existing[0].role === "viewer" ? "viewer" : "editor";
        return { ok: true, role: existingRole, alreadyMember: true };
      }
    }
  } catch {}

  const insertRes = await fetch(
    `${supabaseUrl}/rest/v1/trip_members?on_conflict=owner_id,trip_id,member_email`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Prefer: "resolution=ignore-duplicates,return=representation",
      },
      body: JSON.stringify({
        owner_id: ownerId,
        trip_id: tripId,
        member_email: normMember,
        role,
        owner_email: ownerEmail,
        owner_name: ownerName,
        invited_by: ownerId,
      }),
    }
  );
  if (!insertRes.ok) {
    return { ok: false, role, alreadyMember: false };
  }
  return { ok: true, role, alreadyMember: false };
}

interface TripActivity {
  id: string;
  time?: string;
  name: string;
  location?: string;
  transport?: string;
  cost?: number | null;
  notes?: string;
}

interface TripChecklistItem {
  id: string;
  title: string;
  category?: string;
  status?: string;
  price?: number | null;
  currency?: string;
  serviceDate?: string;
  dueDate?: string;
  provider?: string;
  reference?: string;
  url?: string;
  notes?: string;
}

interface TripDocument {
  id: string;
  name: string;
  type: string;
  size: number;
  checklistItemId?: string;
  uploadedBy?: string;
}

interface TripPayload {
  id: string;
  name: string;
  country?: string;
  cities?: string[];
  start?: string;
  end?: string;
  duration?: number;
  currency?: string;
  days: Record<string, TripActivity[]>;
  checklist?: TripChecklistItem[];
  documents?: TripDocument[];
}

interface StoredGroupTrip {
  group_id: string;
  trip_id: string;
  trip_payload: TripPayload;
  share_url: string;
  linked_by?: string;
  updated_at?: string;
}

function getEnv(name: string, fallback = ""): string {
  try {
    return (Deno.env.get(name) || fallback).trim();
  } catch {
    return fallback;
  }
}

// ── LINE Signature Verification (HMAC-SHA256) ───────────────────────────────

async function verifyLineSignature(rawBody: string, signature: string, channelSecret: string): Promise<boolean> {
  if (!signature || !channelSecret) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(channelSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(rawBody));
  const expected = btoa(String.fromCharCode(...new Uint8Array(mac)));
  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  return diff === 0;
}

// ── Nuvyu Compressed Share Link Decoder (z.<deflate-raw> / u.<utf8>) ────────

function base64UrlToBytes(b64: string): Uint8Array {
  const padded = b64.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function decodeNuvyuShareToken(token: string): Promise<TripPayload | null> {
  try {
    if (!token) return null;
    let jsonText = "";
    if (token.startsWith("u.")) {
      jsonText = new TextDecoder().decode(base64UrlToBytes(token.slice(2)));
    } else {
      const payload = token.startsWith("z.") ? token.slice(2) : token;
      const bytes = base64UrlToBytes(payload);
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      const decompressed = new Uint8Array(await new Response(stream).arrayBuffer());
      jsonText = new TextDecoder().decode(decompressed);
    }
    const parsed = JSON.parse(jsonText);
    const trip = parsed?.v === 1 && parsed?.t ? parsed.t : parsed;
    if (!trip || !trip.id || !trip.name || !trip.days) return null;
    return trip as TripPayload;
  } catch {
    return null;
  }
}

function extractShareUrlAndToken(
  text: string
): { url: string; token: string; liveId?: string; liveSig?: string; role?: string } | null {
  const match = text.match(/https?:\/\/[^\s]+/i);
  if (!match) return null;
  const rawUrl = match[0].replace(/[),.;]+$/, "");
  try {
    const parsed = new URL(rawUrl);
    const directToken = parsed.searchParams.get("t");
    if (directToken) return { url: rawUrl, token: directToken };
    const directLive = parsed.searchParams.get("live");
    const directSig = parsed.searchParams.get("sig");
    if (directLive && directSig) {
      return {
        url: rawUrl,
        token: "",
        liveId: directLive,
        liveSig: directSig,
        role: parsed.searchParams.get("role") || "",
      };
    }
    const liffState = parsed.searchParams.get("liff.state");
    if (liffState) {
      const nested = new URL(liffState, "https://nuvyu.local");
      const nestedToken = nested.searchParams.get("t");
      if (nestedToken) return { url: rawUrl, token: nestedToken };
      const nestedLive = nested.searchParams.get("live");
      const nestedSig = nested.searchParams.get("sig");
      if (nestedLive && nestedSig) {
        return {
          url: rawUrl,
          token: "",
          liveId: nestedLive,
          liveSig: nestedSig,
          role: nested.searchParams.get("role") || "",
        };
      }
    }
  } catch {}
  return null;
}

// ── Supabase REST Persistence for Group-Linked Trips ────────────────────────

async function loadGroupTrip(groupId: string): Promise<StoredGroupTrip | null> {
  const supabaseUrl = getEnv("SUPABASE_URL");
  const serviceKey = getEnv("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey || !groupId) return null;
  try {
    const res = await fetch(
      `${supabaseUrl.replace(/\/$/, "")}/rest/v1/line_group_trips?group_id=eq.${encodeURIComponent(groupId)}&select=*`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    return Array.isArray(rows) && rows.length > 0 ? (rows[0] as StoredGroupTrip) : null;
  } catch {
    return null;
  }
}

async function saveGroupTrip(record: StoredGroupTrip): Promise<boolean> {
  const supabaseUrl = getEnv("SUPABASE_URL");
  const serviceKey = getEnv("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return false;
  try {
    const res = await fetch(`${supabaseUrl.replace(/\/$/, "")}/rest/v1/line_group_trips`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Prefer: "resolution=merge-duplicates",
      },
      body: JSON.stringify({
        ...record,
        updated_at: new Date().toISOString(),
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// ── URL Builder (prefers LINE LIFF URL when LINE_LIFF_ID is configured) ─────

function buildWebOrLiffUrl(baseTripUrl: string, extraParams: Record<string, string> = {}): string {
  const liffId = getEnv("LINE_LIFF_ID");
  const appBase = getEnv("APP_BASE_URL", DEFAULT_APP_BASE).replace(/\/?$/, "/");

  let relPath = "";
  try {
    if (baseTripUrl) {
      const u = new URL(baseTripUrl);
      const token = u.searchParams.get("t");
      if (token) {
        const sp = new URLSearchParams({ t: token, ...extraParams });
        relPath = `/shared?${sp.toString()}`;
      } else {
        const cleanPath = u.pathname.replace(/^\/nuvyu/, "") || "/";
        const sp = new URLSearchParams(u.search);
        for (const [k, v] of Object.entries(extraParams)) sp.set(k, v);
        relPath = `${cleanPath}${sp.toString() ? `?${sp.toString()}` : ""}`;
      }
    }
  } catch {}

  if (!relPath) {
    const sp = new URLSearchParams({
      live: defaultTokyoTrip.id,
      ...(activeDefaultTripSig ? { sig: activeDefaultTripSig } : {}),
      ...extraParams,
    });
    relPath = `/shared?${sp.toString()}`;
  }

  if (liffId && /^[0-9]+-[a-zA-Z0-9]+$/.test(liffId)) {
    return `https://liff.line.me/${encodeURIComponent(liffId)}${relPath}`;
  }
  return `${appBase.replace(/\/$/, "")}${relPath}`;
}

// ── Trip Metrics & Formatting Helpers ───────────────────────────────────────

function getOrderedDayKeys(trip: TripPayload): string[] {
  const keys = Object.keys(trip.days || {});
  return keys.sort((a, b) => {
    const am = a.match(/^day-(\d+)$/);
    const bm = b.match(/^day-(\d+)$/);
    if (am && bm) return Number(am[1]) - Number(bm[1]);
    return a.localeCompare(b);
  });
}

function formatMoney(amount: number, currency = "THB"): string {
  try {
    return new Intl.NumberFormat("th-TH", {
      style: "currency",
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${amount.toLocaleString()} ${currency}`;
  }
}

function computeStats(trip: TripPayload) {
  const dayKeys = getOrderedDayKeys(trip);
  const stopCount = dayKeys.reduce((sum, k) => sum + ((trip.days[k] || []).length), 0);
  const activeChecklist = (trip.checklist || []).filter((x) => x.status !== "cancelled");
  const readyCount = activeChecklist.filter((x) => x.status === "booked" || x.status === "completed").length;
  const totalBudget = activeChecklist.reduce((sum, x) => sum + (typeof x.price === "number" ? x.price : 0), 0);
  const currency =
    activeChecklist.find((x) => typeof x.price === "number" && x.currency)?.currency ||
    trip.currency ||
    "THB";
  return { dayKeys, dayCount: dayKeys.length, stopCount, activeChecklist, readyCount, totalBudget, currency };
}

function buildQuickReply(dayCount: number) {
  const items: Array<Record<string, unknown>> = [
    { type: "action", action: { type: "message", label: "🗺️ แผนทริป", text: "แผนทริป" } },
    { type: "action", action: { type: "message", label: "🎫 ตั๋ว/เอกสาร", text: "ตั๋วและเอกสาร" } },
    { type: "action", action: { type: "message", label: "✅ เตรียมตัว", text: "เตรียมตัว" } },
    { type: "action", action: { type: "message", label: "💰 ค่าใช้จ่าย", text: "ค่าใช้จ่าย" } },
    { type: "action", action: { type: "message", label: "📖 วิธีใช้", text: "วิธีใช้" } },
  ];
  const maxDayButtons = Math.min(dayCount, 8);
  for (let d = 1; d <= maxDayButtons; d += 1) {
    items.push({
      type: "action",
      action: { type: "message", label: `วันที่ ${d}`, text: `ดูแผน ${d}` },
    });
  }
  return { items };
}

function getDayHighlightTitle(stops: TripActivity[]): string {
  if (!stops || stops.length === 0) return "วันยืดหยุ่น";
  const highlight =
    stops.find(
      (s) =>
        s.transport !== "flight" &&
        !/airport|โรงแรม|พักผ่อน|ฝากของ|รายละเอียด/i.test(s.name || "")
    ) || stops[0];
  const label = highlight.name === "Tokyo" && highlight.location ? highlight.location : highlight.name;
  return label || "วันยืดหยุ่น";
}

function getPlacePhotoUrl(stops: TripActivity[], fallback = "fuji.jpg"): string {
  const appBase = getEnv("APP_BASE_URL", DEFAULT_APP_BASE).replace(/\/?$/, "/");
  const joined = stops.map((s) => `${s.name || ""} ${s.location || ""}`).join(" ").toLowerCase();
  let file = fallback;
  if (/disneysea|ดิสนีย์/.test(joined)) file = "disneysea.jpg";
  else if (/gala|yuzawa|กาล่า/.test(joined)) file = "gala.jpg";
  else if (/kamakura|enoshima|hase|คามาคุระ/.test(joined)) file = "kamakura.jpg";
  else if (/fuji|kawaguchiko|yamanakako|oshino|ฟูจิ/.test(joined)) file = "fuji.jpg";
  else if (/sensoji|asakusa|skytree|tsukiji|เซนโซจิ/.test(joined)) file = "sensoji.jpg";
  else if (/shibuya|ชิบูย่า/.test(joined)) file = "shibuya.jpg";
  else if (/harajuku|shinjuku|gotokuji|ฮาราจูกุ/.test(joined)) file = "harajuku.jpg";
  return `${appBase}images/places/${file}`;
}

// ── Rich Editorial Flex Message Builders (matching Nuvyu web design) ────────

function buildOverviewFlex(trip: TripPayload, baseShareUrl: string, bannerText = "") {
  const stats = computeStats(trip);
  const cities = (trip.cities && trip.cities.length ? trip.cities.join(" · ") : trip.country) || "Travel Plan";
  const budgetText = stats.totalBudget > 0 ? formatMoney(stats.totalBudget, stats.currency) : "ยังไม่ระบุ";
  const heroPhoto = getPlacePhotoUrl([], "fuji.jpg");

  const openWebUrl = buildWebOrLiffUrl(baseShareUrl, { tab: "overview" });
  const checklistUrl = buildWebOrLiffUrl(baseShareUrl, { tab: "checklist" });
  const budgetUrl = buildWebOrLiffUrl(baseShareUrl, { tab: "budget" });
  const mapUrl = buildWebOrLiffUrl(baseShareUrl, { tab: "map" });

  const dayPreviewRows = stats.dayKeys.slice(0, 14).map((key, idx) => {
    const stops = trip.days[key] || [];
    const title = getDayHighlightTitle(stops);
    return {
      type: "box",
      layout: "horizontal",
      alignItems: "center",
      spacing: "md",
      backgroundColor: "#FFFFFF",
      cornerRadius: "10px",
      borderWidth: "1px",
      borderColor: "#EFE8DA",
      paddingAll: "9px",
      action: {
        type: "message",
        label: `ดูวันที่ ${idx + 1}`,
        text: `ดูแผน ${idx + 1}`,
      },
      contents: [
        {
          type: "box",
          layout: "vertical",
          backgroundColor: "#FCEBE3",
          cornerRadius: "7px",
          paddingStart: "8px",
          paddingEnd: "8px",
          paddingTop: "3px",
          paddingBottom: "3px",
          flex: 0,
          contents: [
            {
              type: "text",
              text: `DAY ${idx + 1}`,
              size: "xxs",
              weight: "bold",
              color: "#C44E23",
              align: "center",
            },
          ],
        },
        {
          type: "text",
          text: title,
          size: "xs",
          weight: "bold",
          color: "#142B35",
          flex: 1,
          wrap: true,
        },
        {
          type: "text",
          text: `${stops.length} จุด ›`,
          size: "xxs",
          color: "#7A8C8E",
          flex: 0,
        },
      ],
    };
  });

  return {
    type: "flex",
    altText: `✈️ ${trip.name} (${stats.dayCount} วัน · ${stats.stopCount} จุดหมาย)`,
    quickReply: buildQuickReply(stats.dayCount),
    contents: {
      type: "bubble",
      size: "giga",
      header: {
        type: "box",
        layout: "vertical",
        paddingAll: "0px",
        backgroundColor: "#142B35",
        contents: [
          {
            type: "image",
            url: heroPhoto,
            size: "full",
            aspectRatio: "16:9",
            aspectMode: "cover",
          },
          {
            type: "box",
            layout: "vertical",
            position: "absolute",
            offsetTop: "0px",
            offsetBottom: "0px",
            offsetStart: "0px",
            offsetEnd: "0px",
            paddingAll: "18px",
            justifyContent: "space-between",
            background: {
              type: "linearGradient",
              angle: "0deg",
              startColor: "#10242EF2",
              centerColor: "#10242E85",
              endColor: "#10242E30",
              centerPosition: "48%",
            },
            contents: [
              {
                type: "box",
                layout: "horizontal",
                justifyContent: "space-between",
                alignItems: "center",
                contents: [
                  {
                    type: "box",
                    layout: "vertical",
                    backgroundColor: "#F37549",
                    cornerRadius: "99px",
                    paddingStart: "10px",
                    paddingEnd: "10px",
                    paddingTop: "4px",
                    paddingBottom: "4px",
                    flex: 0,
                    contents: [
                      {
                        type: "text",
                        text: bannerText || "✈ NUVYU TRAVEL CLUB",
                        size: "xxs",
                        weight: "bold",
                        color: "#FFFFFF",
                      },
                    ],
                  },
                  {
                    type: "box",
                    layout: "vertical",
                    backgroundColor: "#142B35CC",
                    borderWidth: "1px",
                    borderColor: "#FFFFFF44",
                    cornerRadius: "99px",
                    paddingStart: "10px",
                    paddingEnd: "10px",
                    paddingTop: "3px",
                    paddingBottom: "3px",
                    flex: 0,
                    contents: [
                      {
                        type: "text",
                        text: `${stats.dayCount} วัน`,
                        size: "xxs",
                        weight: "bold",
                        color: "#FFFDF9",
                      },
                    ],
                  },
                ],
              },
              {
                type: "box",
                layout: "vertical",
                spacing: "xs",
                contents: [
                  {
                    type: "text",
                    text: trip.name.slice(0, 60),
                    size: "xxl",
                    weight: "bold",
                    color: "#FFFFFF",
                    wrap: true,
                  },
                  {
                    type: "text",
                    text: `📍 ${cities.slice(0, 80)}`,
                    size: "xs",
                    color: "#DCE8EC",
                    wrap: true,
                  },
                ],
              },
            ],
          },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "md",
        backgroundColor: "#FBF8F1",
        paddingAll: "16px",
        contents: [
          // Boarding Pass Ticket Summary Strip
          {
            type: "box",
            layout: "horizontal",
            backgroundColor: "#F6ECD7",
            cornerRadius: "14px",
            borderWidth: "1px",
            borderColor: "#E7D7B9",
            paddingAll: "12px",
            spacing: "sm",
            contents: [
              {
                type: "box",
                layout: "vertical",
                flex: 1,
                alignItems: "center",
                contents: [
                  { type: "text", text: "จุดหมาย", size: "xxs", color: "#6D7C7E" },
                  { type: "text", text: `${stats.stopCount} จุด`, size: "sm", weight: "bold", color: "#142B35", margin: "xs" },
                ],
              },
              { type: "separator", color: "#DFCFAF" },
              {
                type: "box",
                layout: "vertical",
                flex: 1,
                alignItems: "center",
                contents: [
                  { type: "text", text: "เตรียมตัว", size: "xxs", color: "#6D7C7E" },
                  {
                    type: "text",
                    text: `${stats.readyCount}/${stats.activeChecklist.length}`,
                    size: "sm",
                    weight: "bold",
                    color: "#0A8742",
                    margin: "xs",
                  },
                ],
              },
              { type: "separator", color: "#DFCFAF" },
              {
                type: "box",
                layout: "vertical",
                flex: 2,
                alignItems: "center",
                contents: [
                  { type: "text", text: "งบตามแผน", size: "xxs", color: "#6D7C7E" },
                  {
                    type: "text",
                    text: budgetText,
                    size: "sm",
                    weight: "bold",
                    color: "#C84B20",
                    margin: "xs",
                    wrap: true,
                  },
                ],
              },
            ],
          },
          // Day-by-Day Interactive Mini Cards
          {
            type: "box",
            layout: "vertical",
            spacing: "xs",
            contents: [
              {
                type: "box",
                layout: "horizontal",
                justifyContent: "space-between",
                margin: "xs",
                contents: [
                  { type: "text", text: "ตารางเที่ยวทั้งหมด", size: "xs", weight: "bold", color: "#142B35" },
                  { type: "text", text: "แตะแต่ละวันเพื่อดูรายละเอียด", size: "xxs", color: "#809093" },
                ],
              },
              ...dayPreviewRows,
            ],
          },
        ],
      },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        backgroundColor: "#FBF8F1",
        paddingAll: "14px",
        paddingTop: "4px",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#F37549",
            height: "sm",
            action: {
              type: "uri",
              label: "🗺️ เปิดหน้าแผนแบบเว็บเต็มจอ",
              uri: openWebUrl,
            },
          },
          {
            type: "box",
            layout: "horizontal",
            spacing: "sm",
            contents: [
              {
                type: "button",
                style: "secondary",
                color: "#EFE9DC",
                height: "sm",
                action: { type: "uri", label: "✅ เตรียมเดินทาง", uri: checklistUrl },
              },
              {
                type: "button",
                style: "secondary",
                color: "#EFE9DC",
                height: "sm",
                action: { type: "uri", label: "💰 ค่าใช้จ่าย", uri: budgetUrl },
              },
            ],
          },
          {
            type: "box",
            layout: "horizontal",
            spacing: "sm",
            contents: [
              {
                type: "button",
                style: "secondary",
                color: "#EFE9DC",
                height: "sm",
                action: { type: "message", label: "🎫 ตั๋วและเอกสาร", text: "ตั๋วและเอกสาร" },
              },
              {
                type: "button",
                style: "secondary",
                color: "#EFE9DC",
                height: "sm",
                action: { type: "uri", label: "📍 แผนที่เส้นทาง", uri: mapUrl },
              },
            ],
          },
          {
            type: "button",
            style: "secondary",
            color: "#EFE9DC",
            height: "sm",
            action: { type: "message", label: "📖 คำแนะนำ / คำสั่งทั้งหมด", text: "วิธีใช้" },
          },
        ],
      },
    },
  };
}

function buildDayFlex(trip: TripPayload, dayNumber: number, baseShareUrl: string) {
  const stats = computeStats(trip);
  const idx = Math.max(0, Math.min(dayNumber - 1, stats.dayKeys.length - 1));
  const dayKey = stats.dayKeys[idx];
  const stops = trip.days[dayKey] || [];
  const openDayUrl = buildWebOrLiffUrl(baseShareUrl, { tab: "itinerary", day: dayKey });
  const dayPhoto = getPlacePhotoUrl(stops, "shibuya.jpg");
  const highlightTitle = getDayHighlightTitle(stops);

  const stopRows =
    stops.length > 0
      ? stops.slice(0, 20).map((st, i) => {
          const mapQuery = [st.name, st.location, trip.country].filter(Boolean).join(", ");
          const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
          return {
            type: "box",
            layout: "horizontal",
            spacing: "md",
            backgroundColor: "#FFFFFF",
            cornerRadius: "11px",
            borderWidth: "1px",
            borderColor: "#EFE8DA",
            paddingAll: "10px",
            alignItems: "flex-start",
            action: {
              type: "uri",
              label: "เปิดแผนที่",
              uri: mapsUrl,
            },
            contents: [
              {
                type: "box",
                layout: "vertical",
                backgroundColor: st.time ? "#142B35" : "#FCEBE3",
                cornerRadius: "8px",
                paddingStart: "8px",
                paddingEnd: "8px",
                paddingTop: "4px",
                paddingBottom: "4px",
                flex: 0,
                contents: [
                  {
                    type: "text",
                    text: st.time ? st.time : String(i + 1).padStart(2, "0"),
                    size: "xxs",
                    weight: "bold",
                    color: st.time ? "#FFFDF9" : "#C44E23",
                    align: "center",
                  },
                ],
              },
              {
                type: "box",
                layout: "vertical",
                flex: 1,
                spacing: "xs",
                contents: [
                  {
                    type: "text",
                    text: (st.name || "สถานที่").slice(0, 80),
                    size: "sm",
                    weight: "bold",
                    color: "#142B35",
                    wrap: true,
                  },
                  ...(st.location && st.location !== st.name
                    ? [{ type: "text", text: `📍 ${st.location.slice(0, 70)} · แตะนำทาง`, size: "xs", color: "#5C7175", wrap: true }]
                    : [{ type: "text", text: "📍 แตะเพื่อเปิด Google Maps", size: "xxs", color: "#7B8C8E" }]),
                  ...(st.notes
                    ? [
                        {
                          type: "box",
                          layout: "vertical",
                          backgroundColor: "#FFF7EC",
                          cornerRadius: "6px",
                          paddingAll: "6px",
                          contents: [
                            { type: "text", text: st.notes.slice(0, 120), size: "xxs", color: "#805A3B", wrap: true },
                          ],
                        },
                      ]
                    : []),
                ],
              },
            ],
          };
        })
      : [{ type: "text", text: "ยังไม่มีรายการกิจกรรมในวันนี้", size: "sm", color: "#6A7C7E" }];

  const navButtons: Array<Record<string, unknown>> = [];
  if (idx > 0) {
    navButtons.push({
      type: "button",
      style: "secondary",
      color: "#EFE9DC",
      height: "sm",
      action: { type: "message", label: `◀ วันที่ ${idx}`, text: `ดูแผน ${idx}` },
    });
  } else {
    navButtons.push({
      type: "button",
      style: "secondary",
      color: "#EFE9DC",
      height: "sm",
      action: { type: "message", label: "🗺️ ภาพรวมทริป", text: "แผนทริป" },
    });
  }
  if (idx < stats.dayKeys.length - 1) {
    navButtons.push({
      type: "button",
      style: "secondary",
      color: "#EFE9DC",
      height: "sm",
      action: { type: "message", label: `วันที่ ${idx + 2} ▶`, text: `ดูแผน ${idx + 2}` },
    });
  } else {
    navButtons.push({
      type: "button",
      style: "secondary",
      color: "#EFE9DC",
      height: "sm",
      action: { type: "message", label: "🗺️ ภาพรวมทริป", text: "แผนทริป" },
    });
  }

  return {
    type: "flex",
    altText: `📅 วันที่ ${idx + 1} · ${highlightTitle} (${stops.length} จุดหมาย)`,
    quickReply: buildQuickReply(stats.dayCount),
    contents: {
      type: "bubble",
      size: "giga",
      header: {
        type: "box",
        layout: "vertical",
        paddingAll: "0px",
        backgroundColor: "#142B35",
        contents: [
          {
            type: "image",
            url: dayPhoto,
            size: "full",
            aspectRatio: "20:9",
            aspectMode: "cover",
          },
          {
            type: "box",
            layout: "vertical",
            position: "absolute",
            offsetTop: "0px",
            offsetBottom: "0px",
            offsetStart: "0px",
            offsetEnd: "0px",
            paddingAll: "16px",
            justifyContent: "flex-end",
            background: {
              type: "linearGradient",
              angle: "0deg",
              startColor: "#10242EF2",
              centerColor: "#10242E80",
              endColor: "#10242E25",
              centerPosition: "50%",
            },
            contents: [
              {
                type: "text",
                text: `DAY ${String(idx + 1).padStart(2, "0")} / ${String(stats.dayCount).padStart(2, "0")} · ${trip.name}`,
                color: "#FF9F7A",
                size: "xs",
                weight: "bold",
              },
              {
                type: "text",
                text: `วันที่ ${idx + 1} · ${highlightTitle}`,
                color: "#FFFFFF",
                size: "xl",
                weight: "bold",
                wrap: true,
                margin: "xs",
              },
              {
                type: "text",
                text: `ทั้งหมด ${stops.length} จุดหมาย`,
                color: "#D3E2E7",
                size: "xs",
              },
            ],
          },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        backgroundColor: "#FBF8F1",
        paddingAll: "14px",
        contents: stopRows,
      },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        backgroundColor: "#FBF8F1",
        paddingAll: "14px",
        paddingTop: "4px",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#F37549",
            height: "sm",
            action: { type: "uri", label: `🗺️ เปิดวันที่ ${idx + 1} แบบเว็บเต็มจอ`, uri: openDayUrl },
          },
          {
            type: "box",
            layout: "horizontal",
            spacing: "sm",
            contents: navButtons,
          },
        ],
      },
    },
  };
}

function buildChecklistFlex(trip: TripPayload, baseShareUrl: string) {
  const stats = computeStats(trip);
  const checklistUrl = buildWebOrLiffUrl(baseShareUrl, { tab: "checklist" });
  const total = stats.activeChecklist.length;
  const pct = total > 0 ? Math.round((stats.readyCount / total) * 100) : 0;

  const rows =
    total > 0
      ? stats.activeChecklist.slice(0, 20).map((item) => {
          const isDone = item.status === "booked" || item.status === "completed";
          const isProg = item.status === "inProgress";
          const badgeBg = isDone ? "#E3F8EC" : isProg ? "#FEF3C7" : "#F1EEE6";
          const badgeColor = isDone ? "#097A3B" : isProg ? "#B45309" : "#68787B";
          const badgeText = isDone ? "พร้อมแล้ว" : isProg ? "กำลังทำ" : "รอจัดการ";
          const priceStr = typeof item.price === "number" ? formatMoney(item.price, item.currency || stats.currency) : "";

          return {
            type: "box",
            layout: "horizontal",
            alignItems: "center",
            spacing: "sm",
            backgroundColor: "#FFFFFF",
            cornerRadius: "10px",
            borderWidth: "1px",
            borderColor: "#EFE8DA",
            paddingAll: "9px",
            contents: [
              {
                type: "box",
                layout: "vertical",
                backgroundColor: badgeBg,
                cornerRadius: "6px",
                paddingStart: "7px",
                paddingEnd: "7px",
                paddingTop: "2px",
                paddingBottom: "2px",
                flex: 0,
                contents: [
                  { type: "text", text: badgeText, size: "xxs", weight: "bold", color: badgeColor },
                ],
              },
              {
                type: "text",
                text: item.title,
                size: "xs",
                weight: isDone ? "regular" : "bold",
                color: isDone ? "#5A6C70" : "#142B35",
                flex: 1,
                wrap: true,
              },
              ...(priceStr
                ? [{ type: "text", text: priceStr, size: "xs", weight: "bold", color: "#C84B20", flex: 0 }]
                : []),
            ],
          };
        })
      : [{ type: "text", text: "ยังไม่มีรายการเตรียมเดินทาง", size: "sm", color: "#6A7C7E" }];

  return {
    type: "flex",
    altText: `✅ เตรียมเดินทาง ${trip.name} (${stats.readyCount}/${total})`,
    quickReply: buildQuickReply(stats.dayCount),
    contents: {
      type: "bubble",
      size: "giga",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#142B35",
        paddingAll: "18px",
        spacing: "sm",
        contents: [
          { type: "text", text: `PREPARATION CHECKLIST · ${trip.name}`, color: "#FF9F7A", size: "xxs", weight: "bold" },
          {
            type: "box",
            layout: "horizontal",
            justifyContent: "space-between",
            alignItems: "flex-end",
            contents: [
              {
                type: "text",
                text: `เตรียมตัวแล้ว ${stats.readyCount} / ${total}`,
                color: "#FFFFFF",
                size: "xl",
                weight: "bold",
              },
              {
                type: "text",
                text: `${pct}%`,
                color: "#6EE7B7",
                size: "lg",
                weight: "bold",
                align: "end",
              },
            ],
          },
          // Visual Progress Bar
          {
            type: "box",
            layout: "vertical",
            backgroundColor: "#FFFFFF28",
            height: "8px",
            cornerRadius: "99px",
            contents:
              pct > 0
                ? [
                    {
                      type: "box",
                      layout: "vertical",
                      width: `${Math.max(6, pct)}%`,
                      height: "8px",
                      backgroundColor: "#06C755",
                      cornerRadius: "99px",
                      contents: [{ type: "filler" }],
                    },
                  ]
                : [{ type: "filler" }],
          },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "xs",
        backgroundColor: "#FBF8F1",
        paddingAll: "14px",
        contents: rows,
      },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        backgroundColor: "#FBF8F1",
        paddingAll: "14px",
        paddingTop: "4px",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#F37549",
            height: "sm",
            action: { type: "uri", label: "✅ เปิดอัปเดตรายการเตรียมตัว", uri: checklistUrl },
          },
          {
            type: "button",
            style: "secondary",
            color: "#EFE9DC",
            height: "sm",
            action: { type: "message", label: "🗺️ กลับไปภาพรวมทริป", text: "แผนทริป" },
          },
        ],
      },
    },
  };
}

function buildBudgetFlex(trip: TripPayload, baseShareUrl: string) {
  const stats = computeStats(trip);
  const budgetUrl = buildWebOrLiffUrl(baseShareUrl, { tab: "budget" });
  const priced = stats.activeChecklist.filter((x) => typeof x.price === "number" && x.price > 0);
  const confirmedTotal = priced
    .filter((x) => x.status === "booked" || x.status === "completed")
    .reduce((sum, x) => sum + (x.price || 0), 0);
  const estimateTotal = Math.max(0, stats.totalBudget - confirmedTotal);

  const rows =
    priced.length > 0
      ? priced.slice(0, 20).map((item) => {
          const isConfirmed = item.status === "booked" || item.status === "completed";
          return {
            type: "box",
            layout: "horizontal",
            alignItems: "center",
            spacing: "sm",
            backgroundColor: "#FFFFFF",
            cornerRadius: "10px",
            borderWidth: "1px",
            borderColor: "#EFE8DA",
            paddingAll: "10px",
            contents: [
              {
                type: "box",
                layout: "vertical",
                flex: 1,
                contents: [
                  { type: "text", text: item.title, size: "xs", weight: "bold", color: "#142B35", wrap: true },
                  {
                    type: "text",
                    text: isConfirmed ? "ราคายืนยันแล้ว" : "ราคาประมาณการ",
                    size: "xxs",
                    color: isConfirmed ? "#0A8742" : "#B45309",
                  },
                ],
              },
              {
                type: "text",
                text: formatMoney(item.price || 0, item.currency || stats.currency),
                size: "sm",
                weight: "bold",
                color: "#142B35",
                flex: 0,
              },
            ],
          };
        })
      : [{ type: "text", text: "ยังไม่มีรายการที่มีราคา", size: "sm", color: "#6A7C7E" }];

  return {
    type: "flex",
    altText: `💰 ค่าใช้จ่าย ${trip.name}: ${formatMoney(stats.totalBudget, stats.currency)}`,
    quickReply: buildQuickReply(stats.dayCount),
    contents: {
      type: "bubble",
      size: "giga",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#142B35",
        paddingAll: "18px",
        spacing: "sm",
        contents: [
          { type: "text", text: `TRIP BUDGET · ${trip.name}`, color: "#FF9F7A", size: "xxs", weight: "bold" },
          {
            type: "text",
            text: formatMoney(stats.totalBudget, stats.currency),
            color: "#FFFFFF",
            size: "xxl",
            weight: "bold",
          },
          {
            type: "box",
            layout: "horizontal",
            spacing: "sm",
            backgroundColor: "#FFFFFF18",
            cornerRadius: "10px",
            paddingAll: "10px",
            contents: [
              {
                type: "box",
                layout: "vertical",
                flex: 1,
                contents: [
                  { type: "text", text: "ราคายืนยัน", size: "xxs", color: "#B8CCD2" },
                  { type: "text", text: formatMoney(confirmedTotal, stats.currency), size: "xs", weight: "bold", color: "#6EE7B7" },
                ],
              },
              {
                type: "box",
                layout: "vertical",
                flex: 1,
                contents: [
                  { type: "text", text: "ประมาณการ", size: "xxs", color: "#B8CCD2" },
                  { type: "text", text: formatMoney(estimateTotal, stats.currency), size: "xs", weight: "bold", color: "#FDE68A" },
                ],
              },
            ],
          },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "xs",
        backgroundColor: "#FBF8F1",
        paddingAll: "14px",
        contents: rows,
      },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        backgroundColor: "#FBF8F1",
        paddingAll: "14px",
        paddingTop: "4px",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#F37549",
            height: "sm",
            action: { type: "uri", label: "💰 เปิดหน้าจัดการค่าใช้จ่าย", uri: budgetUrl },
          },
          {
            type: "button",
            style: "secondary",
            color: "#EFE9DC",
            height: "sm",
            action: { type: "message", label: "🗺️ กลับไปภาพรวมทริป", text: "แผนทริป" },
          },
        ],
      },
    },
  };
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function getCategoryEmoji(category = ""): string {
  const map: Record<string, string> = {
    flights: "✈️",
    hotel: "🏨",
    train: "🚆",
    tickets: "🎫",
    rentalCar: "🚗",
    insurance: "🛡️",
    sim: "📶",
    documents: "📄",
  };
  return map[category] || "🎫";
}

function buildDocumentsFlex(
  trip: TripPayload,
  baseShareUrl: string,
  docLinks: Record<string, string> = {}
) {
  const stats = computeStats(trip);
  const docsUrl = buildWebOrLiffUrl(baseShareUrl, { tab: "documents" });
  const docs = Array.isArray(trip.documents) ? trip.documents : [];
  const checklistById = new Map((trip.checklist || []).map((c) => [c.id, c]));

  const ticketItems = stats.activeChecklist.filter(
    (item) =>
      Boolean(item.reference?.trim()) ||
      Boolean(item.url?.trim()) ||
      ((item.status === "booked" || item.status === "completed") &&
        ["flights", "hotel", "train", "tickets", "insurance", "documents", "rentalCar"].includes(
          item.category || ""
        ))
  );

  const bodyContents: Array<Record<string, unknown>> = [];

  // Section 1: Attached PDF / Image files
  bodyContents.push({
    type: "box",
    layout: "horizontal",
    justifyContent: "space-between",
    margin: "xs",
    contents: [
      {
        type: "text",
        text: `📎 ไฟล์ตั๋วและเอกสารแนบ (${docs.length})`,
        size: "xs",
        weight: "bold",
        color: "#142B35",
        flex: 1,
      },
      ...(docs.length > 0
        ? [{ type: "text", text: "แตะเปิดไฟล์", size: "xxs", color: "#809093", flex: 0 }]
        : []),
    ],
  });

  if (docs.length > 0) {
    for (const doc of docs.slice(0, 12)) {
      const isPdf = doc.type === "application/pdf";
      const linked = doc.checklistItemId ? checklistById.get(doc.checklistItemId) : null;
      const metaParts = [
        linked?.title ? String(linked.title).trim() : "",
        formatFileSize(doc.size),
      ].filter(Boolean);
      const openUri = docLinks[doc.id] || docsUrl;
      const docDisplayName = String(doc.name || "Document").trim().slice(0, 80) || "Document";

      bodyContents.push({
        type: "box",
        layout: "horizontal",
        alignItems: "center",
        spacing: "sm",
        backgroundColor: "#FFFFFF",
        cornerRadius: "10px",
        borderWidth: "1px",
        borderColor: "#EFE8DA",
        paddingAll: "10px",
        action: {
          type: "uri",
          label: "เปิดไฟล์",
          uri: openUri,
        },
        contents: [
          {
            type: "box",
            layout: "vertical",
            backgroundColor: isPdf ? "#FCEBE3" : "#E6F4F1",
            cornerRadius: "8px",
            paddingStart: "8px",
            paddingEnd: "8px",
            paddingTop: "5px",
            paddingBottom: "5px",
            flex: 0,
            contents: [
              {
                type: "text",
                text: isPdf ? "PDF" : "IMG",
                size: "xxs",
                weight: "bold",
                color: isPdf ? "#C44E23" : "#0F6B5D",
              },
            ],
          },
          {
            type: "box",
            layout: "vertical",
            flex: 1,
            spacing: "xs",
            contents: [
              {
                type: "text",
                text: docDisplayName,
                size: "xs",
                weight: "bold",
                color: "#142B35",
                wrap: true,
                maxLines: 2,
              },
              ...(metaParts.length > 0
                ? [
                    {
                      type: "text",
                      text: metaParts.join(" · "),
                      size: "xxs",
                      color: "#6A7C7E",
                      wrap: true,
                      maxLines: 1,
                    },
                  ]
                : []),
            ],
          },
          {
            type: "text",
            text: "เปิด ›",
            size: "xs",
            weight: "bold",
            color: "#C44E23",
            flex: 0,
          },
        ],
      });
    }
  } else {
    bodyContents.push({
      type: "box",
      layout: "vertical",
      backgroundColor: "#FFFFFF",
      cornerRadius: "10px",
      borderWidth: "1px",
      borderColor: "#EFE8DA",
      paddingAll: "12px",
      contents: [
        {
          type: "text",
          text: "ยังไม่มีไฟล์ PDF หรือรูปตั๋วที่แนบไว้ในทริปนี้ — กดปุ่มด้านล่างเพื่ออัปโหลดตั๋วหรือใบจองโรงแรมได้เลย",
          size: "xs",
          color: "#6A7C7E",
          wrap: true,
        },
      ],
    });
  }

  // Section 2: Booked tickets / references / ticket links
  if (ticketItems.length > 0) {
    bodyContents.push({
      type: "text",
      text: `🎫 รายการตั๋วและการจอง (${ticketItems.length})`,
      size: "xs",
      weight: "bold",
      color: "#142B35",
      margin: "md",
    });

    for (const item of ticketItems.slice(0, 8)) {
      const isDone = item.status === "booked" || item.status === "completed";
      const subParts = [
        isDone ? "✅ จองแล้ว" : "⏳ ยังไม่จอง",
        item.provider ? String(item.provider).trim() : "",
        item.reference ? `Ref: ${String(item.reference).trim()}` : "",
        item.serviceDate ? String(item.serviceDate).trim() : "",
      ].filter(Boolean);
      const itemTitle = String(item.title || "รายการจอง").trim().slice(0, 80) || "รายการจอง";
      const cleanUrl = typeof item.url === "string" ? item.url.trim() : "";
      const hasValidUrl = /^https?:\/\/[^\s]+$/i.test(cleanUrl);

      const card: Record<string, unknown> = {
        type: "box",
        layout: "horizontal",
        alignItems: "center",
        spacing: "sm",
        backgroundColor: "#FFFFFF",
        cornerRadius: "10px",
        borderWidth: "1px",
        borderColor: "#EFE8DA",
        paddingAll: "9px",
        contents: [
          {
            type: "text",
            text: getCategoryEmoji(item.category),
            size: "sm",
            flex: 0,
          },
          {
            type: "box",
            layout: "vertical",
            flex: 1,
            spacing: "xs",
            contents: [
              {
                type: "text",
                text: itemTitle,
                size: "xs",
                weight: "bold",
                color: "#142B35",
                wrap: true,
                maxLines: 2,
              },
              {
                type: "text",
                text: subParts.join(" · ") || (isDone ? "✅ จองแล้ว" : "⏳ รอดำเนินการ"),
                size: "xxs",
                color: isDone ? "#0A8742" : "#6A7C7E",
                wrap: true,
                maxLines: 2,
              },
            ],
          },
          ...(hasValidUrl
            ? [
                {
                  type: "text",
                  text: "ลิงก์ ›",
                  size: "xxs",
                  weight: "bold",
                  color: "#2B5264",
                  flex: 0,
                },
              ]
            : []),
        ],
      };

      if (hasValidUrl) {
        card.action = {
          type: "uri",
          label: "เปิดลิงก์",
          uri: cleanUrl,
        };
      }

      bodyContents.push(card);
    }
  }

  return {
    type: "flex",
    altText: `🎫 ตั๋วและเอกสาร ${trip.name} (${docs.length} ไฟล์ · ${ticketItems.length} รายการจอง)`,
    quickReply: buildQuickReply(stats.dayCount),
    contents: {
      type: "bubble",
      size: "giga",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#142B35",
        paddingAll: "18px",
        spacing: "sm",
        contents: [
          { type: "text", text: `TICKETS & DOCS · ${trip.name}`, color: "#FF9F7A", size: "xxs", weight: "bold" },
          {
            type: "text",
            text: "ตั๋วและเอกสารเดินทาง",
            color: "#FFFFFF",
            size: "xl",
            weight: "bold",
          },
          {
            type: "box",
            layout: "horizontal",
            spacing: "sm",
            backgroundColor: "#FFFFFF18",
            cornerRadius: "10px",
            paddingAll: "10px",
            contents: [
              {
                type: "box",
                layout: "vertical",
                flex: 1,
                contents: [
                  { type: "text", text: "ไฟล์แนบ (PDF/รูป)", size: "xxs", color: "#B8CCD2" },
                  { type: "text", text: `${docs.length} ไฟล์`, size: "sm", weight: "bold", color: "#6EE7B7" },
                ],
              },
              {
                type: "box",
                layout: "vertical",
                flex: 1,
                contents: [
                  { type: "text", text: "รายการตั๋ว/การจอง", size: "xxs", color: "#B8CCD2" },
                  { type: "text", text: `${ticketItems.length} รายการ`, size: "sm", weight: "bold", color: "#FDE68A" },
                ],
              },
            ],
          },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "xs",
        backgroundColor: "#FBF8F1",
        paddingAll: "14px",
        contents: bodyContents,
      },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        backgroundColor: "#FBF8F1",
        paddingAll: "14px",
        paddingTop: "4px",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#F37549",
            height: "sm",
            action: { type: "uri", label: "📎 เปิดดู / อัปโหลดเอกสารทั้งหมด", uri: docsUrl },
          },
          {
            type: "button",
            style: "secondary",
            color: "#EFE9DC",
            height: "sm",
            action: { type: "message", label: "🗺️ กลับไปภาพรวมทริป", text: "แผนทริป" },
          },
        ],
      },
    },
  };
}

function buildPromoPosterFlex() {
  const appBase = getEnv("APP_BASE_URL", DEFAULT_APP_BASE).replace(/\/?$/, "/");
  const posterImageUrl = `${appBase}images/line-promo-poster.jpg`;
  const createTripUrl = buildWebOrLiffUrl(`${appBase}plan`);
  const myTripsUrl = buildWebOrLiffUrl(`${appBase}trips`);
  const loginUrl = buildWebOrLiffUrl(`${appBase}login`);

  return {
    type: "flex",
    altText: "✨ จบปัญหาวางแผนเที่ยวกระจัดกระจายด้วย NUVYU — เริ่มสร้างทริปฟรีได้เลย!",
    quickReply: {
      items: [
        { type: "action", action: { type: "message", label: "🗺️ ดูตัวอย่างทริป", text: "แผนทริป" } },
        { type: "action", action: { type: "message", label: "✅ เตรียมตัว", text: "เตรียมตัว" } },
        { type: "action", action: { type: "message", label: "💰 ค่าใช้จ่าย", text: "ค่าใช้จ่าย" } },
        { type: "action", action: { type: "message", label: "❓ วิธีใช้ในกลุ่ม", text: "วิธีใช้" } },
      ],
    },
    contents: {
      type: "bubble",
      size: "giga",
      hero: {
        type: "image",
        url: posterImageUrl,
        size: "full",
        aspectRatio: "4:5",
        aspectMode: "cover",
        action: {
          type: "uri",
          label: "เริ่มสร้างทริปบน Nuvyu",
          uri: createTripUrl,
        },
      },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        backgroundColor: "#102530",
        paddingAll: "14px",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#F37549",
            height: "sm",
            action: {
              type: "uri",
              label: "✨ สร้างทริปแรกบนเว็บ Nuvyu →",
              uri: createTripUrl,
            },
          },
          {
            type: "box",
            layout: "horizontal",
            spacing: "sm",
            contents: [
              {
                type: "button",
                style: "secondary",
                height: "sm",
                action: { type: "uri", label: "🧳 ทริปของฉัน", uri: myTripsUrl },
              },
              {
                type: "button",
                style: "secondary",
                height: "sm",
                action: { type: "uri", label: "📧 ล็อคอินเก็บทริป", uri: loginUrl },
              },
            ],
          },
        ],
      },
    },
  };
}

async function replyLine(replyToken: string, messages: unknown[], accessToken: string) {
  if (!replyToken || !accessToken) return;
  const res = await fetch(LINE_REPLY_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      replyToken,
      messages: messages.slice(0, 5),
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error("[Nuvyu LINE Reply Error]", res.status, errText);
  }
}

// ── Main Webhook HTTP Handler ───────────────────────────────────────────────

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const channelSecret = getEnv("LINE_CHANNEL_SECRET");
  if (!activeDefaultTripSig && channelSecret) {
    activeDefaultTripSig = await signLiveTripId(defaultTokyoTrip.id, channelSecret);
  }

  const url = new URL(req.url);
  const queryAction = (url.searchParams.get("action") || "").trim().toLowerCase();

  const jsonResponse = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });

  if (queryAction && !checkClientApiRateLimit(req, 60)) {
    return jsonResponse({ ok: false, error: "Too many requests" }, 429);
  }

  if (req.method === "GET") {
    if (queryAction === "live-trip") {
      const tripId = (url.searchParams.get("id") || "").trim();
      const sig = (url.searchParams.get("sig") || "").trim();
      const roleParam = (url.searchParams.get("role") || "").trim().toLowerCase();
      if (!tripId || !sig) {
        return jsonResponse({ ok: false, error: "Missing id or sig" }, 400);
      }
      const verified = await verifyLiveTripSig(tripId, sig, channelSecret, roleParam);
      if (!verified.valid) {
        return jsonResponse({ ok: false, error: "Invalid link signature" }, 403);
      }
      const record = await fetchLiveTripRecord(tripId);
      const trip = record?.payload || (tripId === defaultTokyoTrip.id ? (defaultTokyoTrip as TripPayload) : null);
      if (!trip) {
        return jsonResponse({ ok: false, error: "Trip not found" }, 404);
      }
      const ownerInfo = record?.owner_id
        ? await fetchOwnerProfile(record.owner_id)
        : { email: "", name: "Nuvyu LINE Group" };
      return jsonResponse({
        ok: true,
        trip,
        isLiveCloud: Boolean(record?.owner_id),
        permission: verified.role,
        sharedByName: ownerInfo.name || "Nuvyu LINE Group",
        sharedByEmail: ownerInfo.email || "",
        sharedAt: new Date().toISOString().slice(0, 10),
      });
    }

    if (queryAction === "live-doc") {
      const tripId = (url.searchParams.get("id") || "").trim();
      const docId = (url.searchParams.get("doc") || "").trim();
      const sig = (url.searchParams.get("sig") || "").trim();
      const roleParam = (url.searchParams.get("role") || "").trim().toLowerCase();
      const download = url.searchParams.get("dl") === "1";

      if (!tripId || !docId || !sig || !/^[a-zA-Z0-9_-]{1,200}$/.test(docId)) {
        return jsonResponse({ ok: false, error: "Invalid document request" }, 400);
      }

      // Accept either a per-document HMAC signature (from LINE Flex cards) or the trip's live link signature
      const expectedDocSig = await signLiveDocId(tripId, docId, channelSecret);
      const validDocSig = constantTimeEqual(sig, expectedDocSig);
      const validTripSig = validDocSig
        ? { valid: true }
        : await verifyLiveTripSig(tripId, sig, channelSecret, roleParam);

      if (!validDocSig && !validTripSig.valid) {
        return jsonResponse({ ok: false, error: "Invalid document signature" }, 403);
      }

      const record = await fetchLiveTripRecord(tripId);
      if (!record?.owner_id || !record?.payload) {
        return jsonResponse({ ok: false, error: "Trip not found" }, 404);
      }

      const docs = Array.isArray(record.payload.documents) ? record.payload.documents : [];
      const docMeta = docs.find((d) => d && d.id === docId);
      if (!docMeta) {
        return jsonResponse({ ok: false, error: "Document not found in trip" }, 404);
      }

      const supabaseUrl = getEnv("SUPABASE_URL").replace(/\/$/, "");
      const serviceKey = getEnv("SUPABASE_SERVICE_ROLE_KEY");
      if (!supabaseUrl || !serviceKey) {
        return jsonResponse({ ok: false, error: "Storage unavailable" }, 500);
      }

      const candidateOwners = Array.from(
        new Set([record.owner_id, docMeta.uploadedBy].filter(Boolean) as string[])
      );

      let fileRes: Response | null = null;
      for (const ownerFolder of candidateOwners) {
        const storageUrl = `${supabaseUrl}/storage/v1/object/trip-documents/${encodeURIComponent(ownerFolder)}/${encodeURIComponent(docId)}`;
        const res = await fetch(storageUrl, {
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
          },
        });
        if (res.ok) {
          fileRes = res;
          break;
        }
      }

      if (!fileRes) {
        return jsonResponse({ ok: false, error: "Document file missing in storage" }, 404);
      }

      const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);
      const contentType = allowedTypes.has(docMeta.type) ? docMeta.type : "application/octet-stream";
      const safeName = String(docMeta.name || "document").replace(/[\r\n"\\]/g, "_");
      const disposition = download ? "attachment" : "inline";

      return new Response(fileRes.body, {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": contentType,
          "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(safeName)}`,
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "sandbox",
          "Cache-Control": "private, max-age=300",
        },
      });
    }

    return jsonResponse({ ok: true, service: "nuvyu-line-webhook" });
  }

  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405, headers: corsHeaders });
  }

  // ── Client API actions authenticated via Supabase JWT (not LINE webhook) ──
  if (queryAction === "join-live-trip") {
    let payload: Record<string, unknown> = {};
    try {
      payload = await req.json();
    } catch {
      return jsonResponse({ ok: false, error: "Invalid JSON body" }, 400);
    }

    const tripId = String(payload.id || payload.tripId || "").trim();
    const sig = String(payload.sig || "").trim();
    const roleParam = String(payload.role || "").trim().toLowerCase();
    if (!tripId || !sig) {
      return jsonResponse({ ok: false, code: "missing_params", error: "Missing trip id or signature" }, 400);
    }

    const verified = await verifyLiveTripSig(tripId, sig, channelSecret, roleParam);
    if (!verified.valid) {
      return jsonResponse({ ok: false, code: "invalid_signature", error: "Invalid link signature" }, 403);
    }

    const authUser = await verifySupabaseAuthUser(req.headers.get("authorization") || "");
    if (!authUser) {
      return jsonResponse({ ok: false, code: "unauthorized", error: "Sign in required" }, 401);
    }

    const record = await fetchLiveTripRecord(tripId);
    if (!record) {
      return jsonResponse({ ok: false, code: "trip_not_found", error: "Cloud trip not found" }, 404);
    }

    if (record.owner_id === authUser.id) {
      return jsonResponse({
        ok: true,
        joined: true,
        alreadyMember: true,
        role: "owner",
        tripId: record.id,
        ownerId: record.owner_id,
      });
    }

    const ownerInfo = await fetchOwnerProfile(record.owner_id);
    const membership = await ensureCloudTripMember({
      ownerId: record.owner_id,
      tripId: record.id,
      memberEmail: authUser.email,
      role: verified.role,
      ownerEmail: ownerInfo.email,
      ownerName: ownerInfo.name,
    });

    if (!membership.ok) {
      return jsonResponse({ ok: false, code: "join_failed", error: "Could not join trip" }, 500);
    }

    return jsonResponse({
      ok: true,
      joined: true,
      alreadyMember: membership.alreadyMember,
      role: membership.role,
      tripId: record.id,
      ownerId: record.owner_id,
      memberEmail: authUser.email,
    });
  }

  if (queryAction === "sign-live-link") {
    let payload: Record<string, unknown> = {};
    try {
      payload = await req.json();
    } catch {
      return jsonResponse({ ok: false, error: "Invalid JSON body" }, 400);
    }
    const tripId = String(payload.id || payload.tripId || "").trim();
    const roleParam = String(payload.role || "editor").trim().toLowerCase() === "viewer" ? "viewer" : "editor";
    if (!tripId) {
      return jsonResponse({ ok: false, error: "Missing tripId" }, 400);
    }
    const authUser = await verifySupabaseAuthUser(req.headers.get("authorization") || "");
    if (!authUser) {
      return jsonResponse({ ok: false, error: "Sign in required" }, 401);
    }
    const record = await fetchLiveTripRecord(tripId);
    if (!record) {
      return jsonResponse({ ok: false, error: "Trip not found in cloud" }, 404);
    }
    // Allow owner or existing editor of this cloud trip to mint a live group link
    let allowed = record.owner_id === authUser.id;
    if (!allowed) {
      const supabaseUrl = getEnv("SUPABASE_URL").replace(/\/$/, "");
      const serviceKey = getEnv("SUPABASE_SERVICE_ROLE_KEY");
      try {
        const res = await fetch(
          `${supabaseUrl}/rest/v1/trip_members?owner_id=eq.${encodeURIComponent(record.owner_id)}&trip_id=eq.${encodeURIComponent(record.id)}&member_email=eq.${encodeURIComponent(authUser.email)}&select=role&limit=1`,
          { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
        );
        if (res.ok) {
          const rows = await res.json();
          if (Array.isArray(rows) && rows[0]?.role) allowed = true;
        }
      } catch {}
    }
    if (!allowed) {
      return jsonResponse({ ok: false, error: "Forbidden" }, 403);
    }
    const sig = await signLiveTripId(record.id, channelSecret, roleParam === "viewer" ? "viewer" : "");
    return jsonResponse({
      ok: true,
      tripId: record.id,
      sig,
      role: roleParam,
    });
  }

  const accessToken = getEnv("LINE_CHANNEL_ACCESS_TOKEN");
  if (!channelSecret) {
    return new Response("Webhook secret not configured", { status: 503 });
  }
  const rawBody = await req.text();
  if (rawBody.length > 256_000) {
    return new Response("Payload Too Large", { status: 413 });
  }
  const signature = req.headers.get("x-line-signature") || "";

  const valid = await verifyLineSignature(rawBody, signature, channelSecret);
  if (!valid) {
    return new Response("Invalid signature", { status: 401 });
  }

  let body: { events?: Array<Record<string, any>> };
  try {
    body = JSON.parse(rawBody);
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }

  const appBase = getEnv("APP_BASE_URL", DEFAULT_APP_BASE).replace(/\/?$/, "/");
  async function resolveGroupTripState(groupId: string): Promise<{ trip: TripPayload; url: string }> {
    const saved = await loadGroupTrip(groupId);
    const targetId = saved?.trip_id || defaultTokyoTrip.id;
    const liveRec = await fetchLiveTripRecord(targetId);
    if (liveRec?.payload) {
      const sig = await signLiveTripId(liveRec.id, channelSecret, "");
      const liveUrl = `${appBase}shared?live=${encodeURIComponent(liveRec.id)}&sig=${encodeURIComponent(sig)}`;
      return { trip: liveRec.payload, url: liveUrl };
    }
    return {
      trip: saved?.trip_payload || (defaultTokyoTrip as TripPayload),
      url: saved?.share_url || "",
    };
  }

  const events = Array.isArray(body?.events) ? body.events : [];

  for (const event of events) {
    const replyToken = event.replyToken as string | undefined;
    const source = event.source || {};
    const groupId: string = source.groupId || source.roomId || source.userId || "default";

    if (!replyToken) continue;

    // 1a. New 1:1 friend follow -> send full-bleed Nuvyu Promo Poster inviting them to create a trip!
    if (event.type === "follow") {
      await replyLine(replyToken, [buildPromoPosterFlex()], accessToken);
      continue;
    }

    // 1b. Invited to a LINE Group -> send trip overview card immediately!
    if (event.type === "join") {
      const { trip, url: baseUrl } = await resolveGroupTripState(groupId);
      const flex = buildOverviewFlex(
        trip,
        baseUrl,
        "NUVYU พร้อมวางแผนในกลุ่มนี้แล้ว ✈️"
      );
      await replyLine(replyToken, [flex], accessToken);
      continue;
    }

    // 2. Handle text messages in Group / Room / 1:1 Chat
    if (event.type === "message" && event.message?.type === "text") {
      const text = String(event.message.text || "").trim();
      const lower = text.toLowerCase();

      // 2a. Promo / Create trip poster trigger
      if (/^(แนะนำ\s*nuvyu|เริ่มใช้งาน|สร้างทริป|โปรโมท|promo|start)$/i.test(text)) {
        await replyLine(replyToken, [buildPromoPosterFlex()], accessToken);
        continue;
      }

      // 2b. Link a custom Nuvyu trip when someone pastes a share/live link or sends `เชื่อมทริป <url>`
      const extracted = extractShareUrlAndToken(text);
      if (
        extracted &&
        (lower.includes("เชื่อมทริป") ||
          lower.includes("/shared?t=") ||
          lower.includes("/shared?live=") ||
          lower.includes("nuvyu"))
      ) {
        let linkedTrip: TripPayload | null = null;
        let linkedUrl = extracted.url;

        if (extracted.liveId && extracted.liveSig) {
          const verified = await verifyLiveTripSig(
            extracted.liveId,
            extracted.liveSig,
            channelSecret,
            extracted.role || ""
          );
          if (verified.valid) {
            linkedTrip = await fetchLiveTripById(extracted.liveId);
          }
        } else if (extracted.token) {
          linkedTrip = await decodeNuvyuShareToken(extracted.token);
          if (linkedTrip?.id) {
            const liveRec = await fetchLiveTripRecord(linkedTrip.id);
            if (liveRec?.payload) {
              linkedTrip = liveRec.payload;
              const sig = await signLiveTripId(liveRec.id, channelSecret, "");
              linkedUrl = `${appBase}shared?live=${encodeURIComponent(liveRec.id)}&sig=${encodeURIComponent(sig)}`;
            }
          }
        }

        if (linkedTrip) {
          await saveGroupTrip({
            group_id: groupId,
            trip_id: linkedTrip.id,
            trip_payload: linkedTrip,
            share_url: linkedUrl,
            linked_by: source.userId || "",
          });
          const flex = buildOverviewFlex(
            linkedTrip,
            linkedUrl,
            "✅ เชื่อมทริปเข้ากลุ่ม LINE เรียบร้อย"
          );
          await replyLine(replyToken, [flex], accessToken);
          continue;
        }
      }

      const { trip: activeTrip, url: activeUrl } = await resolveGroupTripState(groupId);

      // 2b. Overview / Open full web plan
      if (/^(แผนทริป|เปิดแผน|ดูแผน|ทริป|nuvyu|menu|เมนู)$/i.test(text)) {
        const flex = buildOverviewFlex(activeTrip, activeUrl);
        await replyLine(replyToken, [flex], accessToken);
        continue;
      }

      // 2c. Specific day itinerary: `ดูแผน 1`, `วันที่ 3`, `day 2`
      const dayMatch = text.match(/^(?:ดูแผน|วันที่|แผนวัน|day)\s*(\d{1,2})$/i);
      if (dayMatch) {
        const dayNum = Number(dayMatch[1]);
        const flex = buildDayFlex(activeTrip, dayNum, activeUrl);
        await replyLine(replyToken, [flex], accessToken);
        continue;
      }

      // 2d. Preparation / Checklist
      if (/^(เตรียมตัว|เตรียมเดินทาง|เช็กลิสต์|checklist)$/i.test(text)) {
        const flex = buildChecklistFlex(activeTrip, activeUrl);
        await replyLine(replyToken, [flex], accessToken);
        continue;
      }

      // 2e. Budget / Expenses
      if (/^(ค่าใช้จ่าย|งบ|งบประมาณ|budget)$/i.test(text)) {
        const flex = buildBudgetFlex(activeTrip, activeUrl);
        await replyLine(replyToken, [flex], accessToken);
        continue;
      }

      // 2f. Tickets & Documents (PDFs, boarding passes, hotel confirmations, ticket links)
      if (/^(ตั๋ว|เอกสาร|ตั๋วและเอกสาร|ตั๋ว\/เอกสาร|ดูตั๋ว|ดูเอกสาร|ไฟล์|บอร์ดดิ้งพาส|ใบจอง|tickets?|docs?|documents?|files?)$/i.test(text)) {
        const supabaseUrl = getEnv("SUPABASE_URL").replace(/\/$/, "");
        const webhookBase = supabaseUrl ? `${supabaseUrl}/functions/v1/line-webhook` : "";
        const docLinks: Record<string, string> = {};
        if (webhookBase && Array.isArray(activeTrip.documents)) {
          for (const doc of activeTrip.documents) {
            if (!doc?.id) continue;
            const docSig = await signLiveDocId(activeTrip.id, doc.id, channelSecret);
            docLinks[doc.id] = `${webhookBase}?action=live-doc&id=${encodeURIComponent(activeTrip.id)}&doc=${encodeURIComponent(doc.id)}&sig=${encodeURIComponent(docSig)}`;
          }
        }
        const flex = buildDocumentsFlex(activeTrip, activeUrl, docLinks);
        await replyLine(replyToken, [flex], accessToken);
        continue;
      }

      // 2g. Help / Complete Guide & Commands Card
      if (/^(วิธีใช้|คำสั่ง|ช่วยเหลือ|คู่มือ|คำแนะนำ|แนะนำ|help|guide|วิธีเชื่อมทริป|วิธีแชร์)$/i.test(text)) {
        const appBase = getEnv("APP_BASE_URL", DEFAULT_APP_BASE).replace(/\/?$/, "/");
        const createUrl = buildWebOrLiffUrl(`${appBase}plan`);
        const loginUrl = buildWebOrLiffUrl(`${appBase}login`);
        const dayCount = getOrderedDayKeys(activeTrip).length;

        const cmdRow = (cmd: string, desc: string, sendText: string) => ({
          type: "box",
          layout: "horizontal",
          alignItems: "center",
          spacing: "sm",
          backgroundColor: "#FFFFFF",
          cornerRadius: "10px",
          borderWidth: "1px",
          borderColor: "#EFE8DA",
          paddingAll: "9px",
          action: { type: "message", label: cmd, text: sendText },
          contents: [
            {
              type: "box",
              layout: "vertical",
              backgroundColor: "#FCEBE3",
              cornerRadius: "7px",
              paddingStart: "8px",
              paddingEnd: "8px",
              paddingTop: "3px",
              paddingBottom: "3px",
              flex: 0,
              contents: [
                { type: "text", text: cmd, size: "xxs", weight: "bold", color: "#C44E23" },
              ],
            },
            { type: "text", text: desc, size: "xs", color: "#142B35", flex: 1, wrap: true },
            { type: "text", text: "›", size: "sm", color: "#9AA9AC", flex: 0 },
          ],
        });

        const helpFlex = {
          type: "flex",
          altText: "📖 คู่มือและคำสั่งใช้งาน Nuvyu ในกลุ่ม LINE",
          quickReply: buildQuickReply(dayCount),
          contents: {
            type: "bubble",
            size: "giga",
            header: {
              type: "box",
              layout: "vertical",
              backgroundColor: "#142B35",
              paddingAll: "18px",
              spacing: "xs",
              contents: [
                { type: "text", text: "NUVYU GUIDE · คู่มือใช้งานในกลุ่ม LINE", color: "#FF9F7A", size: "xxs", weight: "bold" },
                { type: "text", text: "คำสั่งทั้งหมด & วิธีเริ่มวางแผน", color: "#FFFFFF", size: "lg", weight: "bold" },
                { type: "text", text: "แตะคำสั่งด้านล่างเพื่อลองใช้งานได้ทันที", color: "#C4D3D8", size: "xs" },
              ],
            },
            body: {
              type: "box",
              layout: "vertical",
              spacing: "md",
              backgroundColor: "#FBF8F1",
              paddingAll: "14px",
              contents: [
                {
                  type: "box",
                  layout: "vertical",
                  spacing: "xs",
                  contents: [
                    { type: "text", text: "1. คำสั่งที่ใช้ได้ในแชทนี้ (แตะลองได้เลย)", size: "xs", weight: "bold", color: "#142B35" },
                    cmdRow("แผนทริป", "ดูภาพรวมทั้งทริป ทุกวัน และปุ่มเปิดหน้าเว็บเต็มจอ", "แผนทริป"),
                    cmdRow(`ดูแผน 1-${dayCount}`, "ดูตารางเที่ยวรายวัน แตะแต่ละสถานที่เพื่อเปิด Google Maps", "ดูแผน 1"),
                    cmdRow("ตั๋วและเอกสาร", "ดูและเปิดไฟล์ตั๋ว PDF ใบจองโรงแรม และลิงก์ตั๋วทันที", "ตั๋วและเอกสาร"),
                    cmdRow("เตรียมตัว", "ดูเช็กลิสต์การจอง สถานะ และความคืบหน้าทั้งทริป", "เตรียมตัว"),
                    cmdRow("ค่าใช้จ่าย", "ดูสรุปงบประมาณแยกยอดราคายืนยันและประมาณการ", "ค่าใช้จ่าย"),
                    cmdRow("แนะนำ Nuvyu", "ดูโปสเตอร์แนะนำฟีเจอร์และลิงก์ชวนเพื่อนสร้างทริป", "แนะนำ Nuvyu"),
                  ],
                },
                {
                  type: "box",
                  layout: "vertical",
                  spacing: "xs",
                  backgroundColor: "#F6ECD7",
                  cornerRadius: "12px",
                  borderWidth: "1px",
                  borderColor: "#E7D7B9",
                  paddingAll: "12px",
                  contents: [
                    { type: "text", text: "2. วิธีเปลี่ยน/เชื่อมทริปใหม่เข้ากลุ่มนี้", size: "xs", weight: "bold", color: "#142B35" },
                    { type: "text", text: "• เปิดทริปบนเว็บ Nuvyu → กดปุ่ม 'ใช้บน LINE' มุมขวาบน", size: "xs", color: "#364B50", wrap: true },
                    { type: "text", text: "• กด 'คัดลอกคำสั่งเชื่อมกลุ่ม LINE OA' แล้ววางส่งในกลุ่มนี้", size: "xs", color: "#364B50", wrap: true },
                    { type: "text", text: "• บอทจะจำทริปใหม่ให้ทั้งกลุ่มโดยอัตโนมัติ", size: "xs", color: "#364B50", wrap: true },
                  ],
                },
                {
                  type: "box",
                  layout: "vertical",
                  spacing: "xs",
                  backgroundColor: "#FFFFFF",
                  cornerRadius: "12px",
                  borderWidth: "1px",
                  borderColor: "#EFE8DA",
                  paddingAll: "12px",
                  contents: [
                    { type: "text", text: "3. เคล็ดลับวางแผนร่วมกับเพื่อนบนเว็บ", size: "xs", weight: "bold", color: "#142B35" },
                    { type: "text", text: "• ล็อคอินด้วยอีเมลเพื่อแยกเก็บทริปส่วนตัวไม่ให้ข้อมูลหาย", size: "xs", color: "#4D6266", wrap: true },
                    { type: "text", text: "• กด 'แชร์แผน' เพื่อเชิญอีเมลเพื่อนหรือส่งลิงก์ให้ช่วยกันแก้แผน", size: "xs", color: "#4D6266", wrap: true },
                    { type: "text", text: "• บนมือถือใน LINE หากต้องการพิมพ์ PDF กด 'เปิดนอก LINE' ด้านบน", size: "xs", color: "#4D6266", wrap: true },
                  ],
                },
              ],
            },
            footer: {
              type: "box",
              layout: "vertical",
              spacing: "sm",
              backgroundColor: "#FBF8F1",
              paddingAll: "14px",
              paddingTop: "4px",
              contents: [
                {
                  type: "button",
                  style: "primary",
                  color: "#F37549",
                  height: "sm",
                  action: { type: "uri", label: "✨ สร้างทริปใหม่บนเว็บ Nuvyu", uri: createUrl },
                },
                {
                  type: "box",
                  layout: "horizontal",
                  spacing: "sm",
                  contents: [
                    {
                      type: "button",
                      style: "secondary",
                      color: "#EFE9DC",
                      height: "sm",
                      action: { type: "message", label: "🗺️ ดูแผนทริปนี้", text: "แผนทริป" },
                    },
                    {
                      type: "button",
                      style: "secondary",
                      color: "#EFE9DC",
                      height: "sm",
                      action: { type: "uri", label: "📧 ล็อคอินเก็บทริป", uri: loginUrl },
                    },
                  ],
                },
              ],
            },
          },
        };

        await replyLine(replyToken, [helpFlex], accessToken);
        continue;
      }
    }
  }

  return new Response(JSON.stringify({ ok: true }), {
    headers: { "Content-Type": "application/json" },
  });
});
