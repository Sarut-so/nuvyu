import { getAppStorage } from "./safeStorage.js";

const LIFF_ID_STORAGE_KEY = "nuvyu.liff.id";
const LIFF_SDK_URL = "https://static.line-scdn.net/liff/edge/2/sdk.js";

const listeners = new Set();

let lineState = {
  inLineBrowser: false,
  inLiffClient: false,
  liffReady: false,
  liffLoggedIn: false,
  liffId: "",
  profile: null,
  email: "",
  canShareTargetPicker: false,
  canSendMessages: false,
  error: "",
};

let sdkLoadPromise = null;
let initPromise = null;

function notify() {
  const snapshot = { ...lineState };
  listeners.forEach((fn) => {
    try {
      fn(snapshot);
    } catch {}
  });
}

export function subscribeLineState(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getLineState() {
  return { ...lineState };
}

export function isLineInAppBrowser() {
  if (typeof window === "undefined") return false;
  try {
    const ua = navigator.userAgent || "";
    const params = new URLSearchParams(window.location.search);
    if (params.get("line") === "1" || params.has("liff.state") || params.has("liffClientId")) {
      return true;
    }
    return /\bLine\//i.test(ua);
  } catch {
    return false;
  }
}

export function getStoredLiffId() {
  try {
    if (typeof window !== "undefined") {
      const fromQuery = new URLSearchParams(window.location.search).get("liffId");
      if (fromQuery && /^[0-9]+-[a-zA-Z0-9]+$/.test(fromQuery.trim())) {
        getAppStorage().setItem(LIFF_ID_STORAGE_KEY, fromQuery.trim());
        return fromQuery.trim();
      }
    }
    const envId = (import.meta.env.VITE_LIFF_ID || "").trim();
    const savedId = (getAppStorage().getItem(LIFF_ID_STORAGE_KEY) || "").trim();
    return savedId || envId;
  } catch {
    return (import.meta.env.VITE_LIFF_ID || "").trim();
  }
}

export function setStoredLiffId(liffId) {
  const clean = String(liffId || "").trim();
  try {
    if (!clean) {
      getAppStorage().removeItem(LIFF_ID_STORAGE_KEY);
    } else {
      getAppStorage().setItem(LIFF_ID_STORAGE_KEY, clean);
    }
  } catch {}
  lineState = { ...lineState, liffId: clean };
  notify();
  return clean;
}

export function getEndpointUrl() {
  if (typeof window === "undefined") return "https://sarut-so.github.io/nuvyu/";
  const base = (import.meta.env.BASE_URL || "/").replace(/\/?$/, "/");
  return `${window.location.origin}${base}`;
}

export function buildLiffOrWebUrl(relativePath = "", liffIdOverride = "") {
  const cleanRel = relativePath.startsWith("/") ? relativePath : `/${relativePath}`;
  const liffId = (liffIdOverride || getStoredLiffId()).trim();
  if (liffId && /^[0-9]+-[a-zA-Z0-9]+$/.test(liffId)) {
    return `https://liff.line.me/${encodeURIComponent(liffId)}${cleanRel}`;
  }
  const base = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
  const origin = typeof window !== "undefined" ? window.location.origin : "https://sarut-so.github.io";
  return `${origin}${base}${cleanRel}`;
}

/**
 * If opened via LINE LIFF deep link (?liff.state=/shared?t=...) without an active LIFF SDK redirect,
 * rewrite the browser URL before React Router mounts so deep links land on the exact trip page.
 */
export function resolveLiffStateRedirect() {
  if (typeof window === "undefined") return;
  try {
    const params = new URLSearchParams(window.location.search);
    const liffState = params.get("liff.state");
    if (!liffState || !liffState.startsWith("/")) return;
    const base = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
    const target = `${base}${liffState}`;
    if (window.location.pathname + window.location.search !== target) {
      window.history.replaceState(null, "", target);
    }
  } catch {}
}

function loadLiffSdk() {
  if (typeof window === "undefined") return Promise.reject(new Error("No window"));
  if (window.liff) return Promise.resolve(window.liff);
  if (sdkLoadPromise) return sdkLoadPromise;

  sdkLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${LIFF_SDK_URL}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(window.liff));
      existing.addEventListener("error", () => reject(new Error("Failed to load LINE LIFF SDK")));
      return;
    }
    const script = document.createElement("script");
    script.src = LIFF_SDK_URL;
    script.async = true;
    script.onload = () => {
      if (window.liff) resolve(window.liff);
      else reject(new Error("LINE LIFF SDK did not register"));
    };
    script.onerror = () => reject(new Error("Failed to load LINE LIFF SDK"));
    document.head.appendChild(script);
  });
  return sdkLoadPromise;
}

export async function initLineLiff(liffIdOverride = "") {
  const inLine = isLineInAppBrowser();
  const liffId = (liffIdOverride || getStoredLiffId()).trim();

  if (typeof document !== "undefined" && inLine) {
    document.body.classList.add("is-line-webview");
  }

  lineState = {
    ...lineState,
    inLineBrowser: inLine,
    liffId,
    error: "",
  };
  notify();

  if (!liffId) {
    return getLineState();
  }

  if (initPromise && !liffIdOverride) return initPromise;

  initPromise = (async () => {
    try {
      const liff = await loadLiffSdk();
      await liff.init({ liffId });
      const inClient = Boolean(liff.isInClient && liff.isInClient());
      const loggedIn = Boolean(liff.isLoggedIn && liff.isLoggedIn());
      let profile = null;
      let email = "";

      if (loggedIn) {
        try {
          profile = await liff.getProfile();
        } catch {}
        try {
          const decoded = liff.getDecodedIDToken ? liff.getDecodedIDToken() : null;
          email = decoded?.email || "";
        } catch {}
      }

      if (typeof document !== "undefined" && (inClient || inLine)) {
        document.body.classList.add("is-line-webview");
      }

      lineState = {
        inLineBrowser: inLine || inClient,
        inLiffClient: inClient,
        liffReady: true,
        liffLoggedIn: loggedIn,
        liffId,
        profile,
        email,
        canShareTargetPicker: Boolean(liff.isApiAvailable && liff.isApiAvailable("shareTargetPicker")),
        canSendMessages: Boolean(inClient && liff.isApiAvailable && liff.isApiAvailable("sendMessages")),
        error: "",
      };
      notify();
      return getLineState();
    } catch (err) {
      lineState = {
        ...lineState,
        inLineBrowser: inLine,
        liffReady: false,
        liffId,
        error: err?.message || "LIFF init failed",
      };
      notify();
      return getLineState();
    }
  })();

  return initPromise;
}

export async function copyTextSafe(text) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function openExternalFromLine(url) {
  const targetUrl = url || window.location.href;
  try {
    if (window.liff && lineState.liffReady && typeof window.liff.openWindow === "function") {
      window.liff.openWindow({ url: targetUrl, external: true });
      return;
    }
  } catch {}
  try {
    const u = new URL(targetUrl, window.location.origin);
    u.searchParams.set("openExternalBrowser", "1");
    window.location.href = u.toString();
  } catch {
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  }
}

export function computeTripLineStats(trip) {
  const days = Object.values(trip?.days || {});
  const dayCount = days.length || trip?.duration || 0;
  const stopCount = days.reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0);
  const checklist = Array.isArray(trip?.checklist) ? trip.checklist.filter((x) => x.status !== "cancelled") : [];
  const readyCount = checklist.filter((x) => x.status === "booked" || x.status === "completed").length;
  const totalBudget = checklist.reduce((sum, x) => sum + (typeof x.price === "number" ? x.price : 0), 0);
  const budgetCurrency =
    checklist.find((x) => typeof x.price === "number" && x.currency)?.currency ||
    trip?.currency ||
    "THB";

  return {
    dayCount,
    stopCount,
    checklistTotal: checklist.length,
    checklistReady: readyCount,
    totalBudget,
    budgetCurrency,
  };
}

function formatMoneySimple(amount, currency) {
  try {
    return new Intl.NumberFormat("th-TH", {
      style: "currency",
      currency: currency || "THB",
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${amount.toLocaleString()} ${currency || "THB"}`;
  }
}

export function buildLineTripTextMessage({ trip, shareUrl, locale = "th" }) {
  const isThai = locale === "th";
  const stats = computeTripLineStats(trip);
  const cities = Array.isArray(trip?.cities) && trip.cities.length ? trip.cities.join(" · ") : trip?.country || "";
  const lines = [
    `✈️ ${trip?.name || "Nuvyu Trip"}`,
    cities ? `📍 ${cities}` : "",
    isThai
      ? `🗓️ ${stats.dayCount} วัน · ${stats.stopCount} จุดหมาย`
      : `🗓️ ${stats.dayCount} days · ${stats.stopCount} stops`,
  ];

  if (stats.checklistTotal > 0) {
    lines.push(
      isThai
        ? `✅ เตรียมตัวแล้ว ${stats.checklistReady}/${stats.checklistTotal} รายการ`
        : `✅ Prepared ${stats.checklistReady}/${stats.checklistTotal} items`
    );
  }

  if (stats.totalBudget > 0) {
    const formatted = formatMoneySimple(stats.totalBudget, stats.budgetCurrency);
    lines.push(
      isThai ? `💰 ค่าใช้จ่ายตามแผน ${formatted}` : `💰 Planned budget ${formatted}`
    );
  }

  if (shareUrl) {
    lines.push("");
    lines.push(
      isThai
        ? `เปิดดูแผนเที่ยวครบทุกวันและร่วมวางแผนใน LINE ได้ที่นี่ 👇\n${shareUrl}`
        : `Open the interactive trip plan in LINE 👇\n${shareUrl}`
    );
  }

  return lines.filter((line, idx) => line !== "" || idx > 0).join("\n");
}

export function buildLineTripFlexMessage({ trip, shareUrl, locale = "th" }) {
  const isThai = locale === "th";
  const stats = computeTripLineStats(trip);
  const cities = Array.isArray(trip?.cities) && trip.cities.length ? trip.cities.join(" · ") : trip?.country || "Travel Plan";
  const budgetText = stats.totalBudget > 0 ? formatMoneySimple(stats.totalBudget, stats.budgetCurrency) : isThai ? "ยังไม่ระบุ" : "TBD";

  return {
    type: "flex",
    altText: `✈️ ${trip?.name || "Nuvyu Trip"} (${stats.dayCount} ${isThai ? "วัน" : "days"})`,
    contents: {
      type: "bubble",
      size: "mega",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#142B35",
        paddingAll: "18px",
        contents: [
          {
            type: "text",
            text: "NUVYU · TRAVEL CLUB",
            color: "#F37549",
            size: "xs",
            weight: "bold",
          },
          {
            type: "text",
            text: String(trip?.name || "Nuvyu Trip").slice(0, 60),
            color: "#FFFDF9",
            size: "xl",
            weight: "bold",
            wrap: true,
            margin: "sm",
          },
          {
            type: "text",
            text: String(cities).slice(0, 80),
            color: "#C4D3D8",
            size: "sm",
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
        paddingAll: "18px",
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
                  { type: "text", text: isThai ? "ระยะเวลา" : "Duration", size: "xs", color: "#6A7C7E" },
                  {
                    type: "text",
                    text: isThai ? `${stats.dayCount} วัน` : `${stats.dayCount} days`,
                    size: "md",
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
                  { type: "text", text: isThai ? "จุดหมาย" : "Stops", size: "xs", color: "#6A7C7E" },
                  {
                    type: "text",
                    text: isThai ? `${stats.stopCount} จุด` : `${stats.stopCount} stops`,
                    size: "md",
                    weight: "bold",
                    color: "#142B35",
                    margin: "xs",
                  },
                ],
              },
            ],
          },
          { type: "separator", color: "#EAE4D7" },
          {
            type: "box",
            layout: "horizontal",
            contents: [
              {
                type: "box",
                layout: "vertical",
                flex: 1,
                contents: [
                  { type: "text", text: isThai ? "เตรียมตัว" : "Prepared", size: "xs", color: "#6A7C7E" },
                  {
                    type: "text",
                    text: `${stats.checklistReady}/${stats.checklistTotal}`,
                    size: "md",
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
                  { type: "text", text: isThai ? "ค่าใช้จ่าย" : "Budget", size: "xs", color: "#6A7C7E" },
                  {
                    type: "text",
                    text: budgetText,
                    size: "md",
                    weight: "bold",
                    color: "#D4582E",
                    margin: "xs",
                  },
                ],
              },
            ],
          },
        ],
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
            action: {
              type: "uri",
              label: isThai ? "เปิดดูแผนทริปใน LINE" : "Open Trip in LINE",
              uri: shareUrl,
            },
          },
        ],
      },
    },
  };
}

export async function shareTripToLine({ trip, shareUrl, locale = "th" }) {
  const textMessage = buildLineTripTextMessage({ trip, shareUrl, locale });

  // 1. Inside LINE LIFF with Share Target Picker -> send rich Flex Message card
  try {
    if (window.liff && lineState.liffReady && lineState.canShareTargetPicker) {
      const flexMsg = buildLineTripFlexMessage({ trip, shareUrl, locale });
      const res = await window.liff.shareTargetPicker([flexMsg]);
      return { ok: Boolean(res), method: "liff-picker" };
    }
  } catch {}

  // 2. Inside LINE LIFF in-chat -> send directly to current chat
  try {
    if (window.liff && lineState.liffReady && lineState.canSendMessages) {
      const flexMsg = buildLineTripFlexMessage({ trip, shareUrl, locale });
      await window.liff.sendMessages([flexMsg]);
      return { ok: true, method: "liff-chat" };
    }
  } catch {}

  // 3. Universal LINE Share URL (guard against OpenResty 414 Request-URI Too Large on line.me)
  const MAX_LINE_SHARE_URI = 1800;
  let lineHref = `https://line.me/R/share?text=${encodeURIComponent(textMessage)}`;
  if (lineHref.length > MAX_LINE_SHARE_URI && shareUrl) {
    const shortMsg = `✈️ ${trip?.name || "Nuvyu Trip"}\n${shareUrl}`;
    lineHref = `https://line.me/R/share?text=${encodeURIComponent(shortMsg)}`;
  }
  if (lineHref.length > MAX_LINE_SHARE_URI) {
    const copied = await copyTextSafe(textMessage);
    return { ok: copied, method: "clipboard-fallback" };
  }

  window.open(lineHref, "_blank", "noopener,noreferrer");
  return { ok: true, method: "line-url", href: lineHref };
}
