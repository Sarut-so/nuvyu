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
  dueDate?: string;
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

function extractShareUrlAndToken(text: string): { url: string; token: string } | null {
  const match = text.match(/https?:\/\/[^\s]+/i);
  if (!match) return null;
  const rawUrl = match[0].replace(/[),.;]+$/, "");
  try {
    const parsed = new URL(rawUrl);
    const directToken = parsed.searchParams.get("t");
    if (directToken) return { url: rawUrl, token: directToken };
    const liffState = parsed.searchParams.get("liff.state");
    if (liffState) {
      const nested = new URL(liffState, "https://nuvyu.local");
      const nestedToken = nested.searchParams.get("t");
      if (nestedToken) return { url: rawUrl, token: nestedToken };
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
    const sp = new URLSearchParams(extraParams);
    relPath = `/trips/${encodeURIComponent(defaultTokyoTrip.id)}${sp.toString() ? `?${sp.toString()}` : ""}`;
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
    { type: "action", action: { type: "message", label: "✅ เตรียมตัว", text: "เตรียมตัว" } },
    { type: "action", action: { type: "message", label: "💰 ค่าใช้จ่าย", text: "ค่าใช้จ่าย" } },
  ];
  const maxDayButtons = Math.min(dayCount, 10);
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

// ── Rich Flex Message Builders (matching Nuvyu web design) ──────────────────

function buildOverviewFlex(trip: TripPayload, baseShareUrl: string, bannerText = "") {
  const stats = computeStats(trip);
  const cities = (trip.cities && trip.cities.length ? trip.cities.join(" · ") : trip.country) || "Travel Plan";
  const budgetText = stats.totalBudget > 0 ? formatMoney(stats.totalBudget, stats.currency) : "ยังไม่ระบุ";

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
      spacing: "sm",
      paddingTop: "4px",
      paddingBottom: "4px",
      action: {
        type: "message",
        label: `ดูวันที่ ${idx + 1}`,
        text: `ดูแผน ${idx + 1}`,
      },
      contents: [
        {
          type: "text",
          text: `D${idx + 1}`,
          size: "xs",
          weight: "bold",
          color: "#F37549",
          flex: 0,
        },
        {
          type: "text",
          text: `${title}${stops.length > 1 ? ` (${stops.length} จุด)` : ""}`,
          size: "xs",
          color: "#142B35",
          flex: 1,
          wrap: true,
        },
        {
          type: "text",
          text: "›",
          size: "sm",
          color: "#9AA9AC",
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
        backgroundColor: "#142B35",
        paddingAll: "18px",
        contents: [
          {
            type: "text",
            text: bannerText || "NUVYU · TRAVEL CLUB",
            color: "#F37549",
            size: "xs",
            weight: "bold",
            wrap: true,
          },
          {
            type: "text",
            text: trip.name.slice(0, 60),
            color: "#FFFDF9",
            size: "xl",
            weight: "bold",
            wrap: true,
            margin: "sm",
          },
          {
            type: "text",
            text: cities.slice(0, 80),
            color: "#C4D3D8",
            size: "xs",
            wrap: true,
            margin: "xs",
          },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "md",
        backgroundColor: "#FFFCF6",
        paddingAll: "16px",
        contents: [
          {
            type: "box",
            layout: "horizontal",
            contents: [
              {
                type: "box",
                layout: "vertical",
                flex: 1,
                contents: [
                  { type: "text", text: "ระยะเวลา / จุดหมาย", size: "xxs", color: "#6A7C7E" },
                  {
                    type: "text",
                    text: `${stats.dayCount} วัน · ${stats.stopCount} จุด`,
                    size: "sm",
                    weight: "bold",
                    color: "#142B35",
                    margin: "xs",
                  },
                ],
              },
              {
                type: "box",
                layout: "vertical",
                flex: 1,
                contents: [
                  { type: "text", text: "เตรียมตัว / งบตามแผน", size: "xxs", color: "#6A7C7E" },
                  {
                    type: "text",
                    text: `${stats.readyCount}/${stats.activeChecklist.length} · ${budgetText}`,
                    size: "sm",
                    weight: "bold",
                    color: "#D4582E",
                    margin: "xs",
                    wrap: true,
                  },
                ],
              },
            ],
          },
          { type: "separator", color: "#EAE4D7" },
          {
            type: "box",
            layout: "vertical",
            spacing: "xs",
            contents: [
              {
                type: "text",
                text: "แตะแต่ละวันเพื่อดูรายละเอียดในแชท",
                size: "xxs",
                color: "#7B8C8E",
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
        backgroundColor: "#FFFCF6",
        paddingAll: "14px",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#06C755",
            height: "sm",
            action: {
              type: "uri",
              label: "🗺️ เปิดหน้าแผนแบบเว็บ (เต็มจอ)",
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
                height: "sm",
                action: { type: "uri", label: "✅ เตรียมเดินทาง", uri: checklistUrl },
              },
              {
                type: "button",
                style: "secondary",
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
                height: "sm",
                action: { type: "uri", label: "📍 แผนที่เส้นทาง", uri: mapUrl },
              },
              {
                type: "button",
                style: "secondary",
                height: "sm",
                action: { type: "message", label: "📅 ดูรายวัน (วันที่ 1)", text: "ดูแผน 1" },
              },
            ],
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

  const stopRows =
    stops.length > 0
      ? stops.slice(0, 20).map((st, i) => ({
          type: "box",
          layout: "horizontal",
          spacing: "sm",
          contents: [
            {
              type: "text",
              text: st.time ? st.time : `#${i + 1}`,
              size: "xs",
              weight: "bold",
              color: "#F37549",
              flex: 0,
            },
            {
              type: "box",
              layout: "vertical",
              flex: 1,
              contents: [
                { type: "text", text: st.name.slice(0, 80), size: "sm", weight: "bold", color: "#142B35", wrap: true },
                ...(st.location && st.location !== st.name
                  ? [{ type: "text", text: `📍 ${st.location.slice(0, 70)}`, size: "xs", color: "#5E7275", wrap: true }]
                  : []),
                ...(st.notes
                  ? [{ type: "text", text: st.notes.slice(0, 120), size: "xxs", color: "#7C5B3F", wrap: true }]
                  : []),
              ],
            },
          ],
        }))
      : [{ type: "text", text: "ยังไม่มีรายการกิจกรรมในวันนี้", size: "sm", color: "#6A7C7E" }];

  const navButtons: Array<Record<string, unknown>> = [];
  if (idx > 0) {
    navButtons.push({
      type: "button",
      style: "secondary",
      height: "sm",
      action: { type: "message", label: `◀ วันที่ ${idx}`, text: `ดูแผน ${idx}` },
    });
  } else {
    navButtons.push({
      type: "button",
      style: "secondary",
      height: "sm",
      action: { type: "message", label: "🗺️ ภาพรวมทริป", text: "แผนทริป" },
    });
  }
  if (idx < stats.dayKeys.length - 1) {
    navButtons.push({
      type: "button",
      style: "secondary",
      height: "sm",
      action: { type: "message", label: `วันที่ ${idx + 2} ▶`, text: `ดูแผน ${idx + 2}` },
    });
  } else {
    navButtons.push({
      type: "button",
      style: "secondary",
      height: "sm",
      action: { type: "message", label: "🗺️ ภาพรวมทริป", text: "แผนทริป" },
    });
  }

  return {
    type: "flex",
    altText: `📅 วันที่ ${idx + 1} · ${trip.name} (${stops.length} จุดหมาย)`,
    quickReply: buildQuickReply(stats.dayCount),
    contents: {
      type: "bubble",
      size: "giga",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#142B35",
        paddingAll: "16px",
        contents: [
          { type: "text", text: `DAY ${String(idx + 1).padStart(2, "0")} / ${String(stats.dayCount).padStart(2, "0")} · ${trip.name}`, color: "#F37549", size: "xs", weight: "bold" },
          { type: "text", text: `วันที่ ${idx + 1} (${stops.length} จุดหมาย)`, color: "#FFFDF9", size: "lg", weight: "bold", margin: "xs" },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        backgroundColor: "#FFFCF6",
        paddingAll: "16px",
        contents: stopRows,
      },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        backgroundColor: "#FFFCF6",
        paddingAll: "14px",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#06C755",
            height: "sm",
            action: { type: "uri", label: `เปิดวันที่ ${idx + 1} แบบเว็บ (เต็มจอ)`, uri: openDayUrl },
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

  const rows =
    stats.activeChecklist.length > 0
      ? stats.activeChecklist.slice(0, 20).map((item) => {
          const icon =
            item.status === "booked" || item.status === "completed"
              ? "✅"
              : item.status === "inProgress"
                ? "⏳"
                : "⬜";
          const priceStr = typeof item.price === "number" ? formatMoney(item.price, item.currency || stats.currency) : "";
          return {
            type: "box",
            layout: "horizontal",
            spacing: "sm",
            contents: [
              { type: "text", text: `${icon} ${item.title}`, size: "xs", color: "#142B35", flex: 1, wrap: true },
              ...(priceStr
                ? [{ type: "text", text: priceStr, size: "xs", weight: "bold", color: "#D4582E", flex: 0 }]
                : []),
            ],
          };
        })
      : [{ type: "text", text: "ยังไม่มีรายการเตรียมเดินทาง", size: "sm", color: "#6A7C7E" }];

  return {
    type: "flex",
    altText: `✅ เตรียมเดินทาง ${trip.name} (${stats.readyCount}/${stats.activeChecklist.length})`,
    quickReply: buildQuickReply(stats.dayCount),
    contents: {
      type: "bubble",
      size: "giga",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#142B35",
        paddingAll: "16px",
        contents: [
          { type: "text", text: `PREPARATION · ${trip.name}`, color: "#F37549", size: "xs", weight: "bold" },
          {
            type: "text",
            text: `เตรียมเดินทาง ${stats.readyCount}/${stats.activeChecklist.length} รายการ`,
            color: "#FFFDF9",
            size: "lg",
            weight: "bold",
            margin: "xs",
          },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "xs",
        backgroundColor: "#FFFCF6",
        paddingAll: "16px",
        contents: rows,
      },
      footer: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#FFFCF6",
        paddingAll: "14px",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#06C755",
            height: "sm",
            action: { type: "uri", label: "✅ เปิดอัปเดตรายการเตรียมตัว", uri: checklistUrl },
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

  const rows =
    priced.length > 0
      ? priced.slice(0, 20).map((item) => ({
          type: "box",
          layout: "horizontal",
          spacing: "sm",
          contents: [
            { type: "text", text: item.title, size: "xs", color: "#142B35", flex: 1, wrap: true },
            {
              type: "text",
              text: formatMoney(item.price || 0, item.currency || stats.currency),
              size: "xs",
              weight: "bold",
              color: "#142B35",
              flex: 0,
            },
          ],
        }))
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
        paddingAll: "16px",
        contents: [
          { type: "text", text: `BUDGET · ${trip.name}`, color: "#F37549", size: "xs", weight: "bold" },
          {
            type: "text",
            text: `ยอดตามแผน ${formatMoney(stats.totalBudget, stats.currency)}`,
            color: "#FFFDF9",
            size: "lg",
            weight: "bold",
            margin: "xs",
          },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "xs",
        backgroundColor: "#FFFCF6",
        paddingAll: "16px",
        contents: rows,
      },
      footer: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#FFFCF6",
        paddingAll: "14px",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#06C755",
            height: "sm",
            action: { type: "uri", label: "💰 เปิดหน้าจัดการค่าใช้จ่าย", uri: budgetUrl },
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
  await fetch(LINE_REPLY_ENDPOINT, {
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
}

// ── Main Webhook HTTP Handler ───────────────────────────────────────────────

Deno.serve(async (req: Request) => {
  if (req.method === "GET") {
    return new Response(JSON.stringify({ ok: true, service: "nuvyu-line-webhook" }), {
      headers: { "Content-Type": "application/json" },
    });
  }

  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  const channelSecret = getEnv("LINE_CHANNEL_SECRET");
  const accessToken = getEnv("LINE_CHANNEL_ACCESS_TOKEN");
  const rawBody = await req.text();
  const signature = req.headers.get("x-line-signature") || "";

  if (channelSecret) {
    const valid = await verifyLineSignature(rawBody, signature, channelSecret);
    if (!valid) {
      return new Response("Invalid signature", { status: 401 });
    }
  }

  let body: { events?: Array<Record<string, any>> };
  try {
    body = JSON.parse(rawBody);
  } catch {
    return new Response("Bad JSON", { status: 400 });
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
      const saved = await loadGroupTrip(groupId);
      const trip = saved?.trip_payload || (defaultTokyoTrip as TripPayload);
      const baseUrl = saved?.share_url || "";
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

      // 2b. Link a custom Nuvyu trip when someone pastes a share link or sends `เชื่อมทริป <url>`
      const extracted = extractShareUrlAndToken(text);
      if (extracted && (lower.includes("เชื่อมทริป") || lower.includes("/shared?t=") || lower.includes("nuvyu"))) {
        const decodedTrip = await decodeNuvyuShareToken(extracted.token);
        if (decodedTrip) {
          await saveGroupTrip({
            group_id: groupId,
            trip_id: decodedTrip.id,
            trip_payload: decodedTrip,
            share_url: extracted.url,
            linked_by: source.userId || "",
          });
          const flex = buildOverviewFlex(
            decodedTrip,
            extracted.url,
            "✅ เชื่อมทริปเข้ากลุ่ม LINE เรียบร้อย"
          );
          await replyLine(replyToken, [flex], accessToken);
          continue;
        }
      }

      const saved = await loadGroupTrip(groupId);
      const activeTrip = saved?.trip_payload || (defaultTokyoTrip as TripPayload);
      const activeUrl = saved?.share_url || "";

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

      // 2f. Help / Commands
      if (/^(วิธีใช้|คำสั่ง|help|วิธีเชื่อมทริป)$/i.test(text)) {
        await replyLine(
          replyToken,
          [
            {
              type: "text",
              text: [
                "✈️ คำสั่ง Nuvyu ในกลุ่ม LINE:",
                "• แผนทริป — เปิดการ์ดสรุป + ปุ่มเปิดหน้าเว็บเต็มจอ",
                "• ดูแผน 1 (หรือ วันที่ 1..8) — ดูตารางเที่ยวรายวัน",
                "• เตรียมตัว — ดูรายการจองและสิ่งที่ต้องเตรียม",
                "• ค่าใช้จ่าย — ดูสรุปงบและรายการที่มียอดเงิน",
                "• เชื่อมทริป <ลิงก์แชร์ Nuvyu> — เปลี่ยนทริปประจำกลุ่มนี้",
              ].join("\n"),
              quickReply: buildQuickReply(getOrderedDayKeys(activeTrip).length),
            },
          ],
          accessToken
        );
        continue;
      }
    }
  }

  return new Response(JSON.stringify({ ok: true }), {
    headers: { "Content-Type": "application/json" },
  });
});
