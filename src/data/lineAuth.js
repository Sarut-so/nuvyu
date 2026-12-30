import { sanitizeInternalPath } from "./security.js";

const DEFAULT_LINE_AUTH_URL =
  "https://xaelhvyxoawbibfloiue.supabase.co/functions/v1/line-auth";

const OAUTH_STATE_KEY = "nuvyu.line.oauth.v1";

function getLineAuthEndpoint() {
  const supaUrl = (import.meta.env.VITE_SUPABASE_URL || "").trim().replace(/\/+$/, "");
  if (supaUrl) {
    return `${supaUrl}/functions/v1/line-auth`;
  }
  return DEFAULT_LINE_AUTH_URL;
}

function randomToken(bytesLen = 20) {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const arr = new Uint8Array(bytesLen);
    crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
}

export function getLineRedirectUri() {
  if (typeof window === "undefined") {
    return "https://sarut-so.github.io/nuvyu/login";
  }
  const base = (import.meta.env.BASE_URL || "/").replace(/\/?$/, "/");
  return new URL(base + "login", window.location.origin).href;
}

/**
 * Check whether LINE Login is configured on the Supabase Edge Function.
 * Returns { ok, configured, channelId, callbackUrl }.
 */
export async function getLineLoginConfig() {
  try {
    const res = await fetch(getLineAuthEndpoint(), {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      return {
        ok: false,
        configured: false,
        channelId: null,
        callbackUrl: getLineRedirectUri(),
        networkError: res.status >= 500,
      };
    }
    const data = await res.json();
    return {
      ok: Boolean(data?.ok),
      configured: Boolean(data?.configured && data?.channelId),
      channelId: data?.channelId || null,
      callbackUrl: data?.callbackUrl || getLineRedirectUri(),
      networkError: false,
    };
  } catch {
    return {
      ok: false,
      configured: false,
      channelId: null,
      callbackUrl: getLineRedirectUri(),
      networkError: true,
    };
  }
}

/**
 * Start official LINE Login OAuth 2.0 redirect flow.
 */
export function startLineLogin({ channelId, nextPath = "/profile" }) {
  if (!channelId) {
    throw Object.assign(new Error("LINE Login not configured"), { code: "line_not_configured" });
  }
  const state = randomToken(16);
  const nonce = randomToken(16);
  const redirectUri = getLineRedirectUri();

  try {
    sessionStorage.setItem(
      OAUTH_STATE_KEY,
      JSON.stringify({
        state,
        nonce,
        nextPath: sanitizeInternalPath(nextPath, "/profile"),
        redirectUri,
        ts: Date.now(),
      })
    );
  } catch {}

  const authUrl = new URL("https://access.line.me/oauth2/v2.1/authorize");
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", String(channelId));
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("scope", "profile openid email");
  authUrl.searchParams.set("nonce", nonce);
  authUrl.searchParams.set("bot_prompt", "normal");

  window.location.assign(authUrl.toString());
}

/**
 * Inspect URL query parameters on `/login` for a LINE OAuth callback.
 * Validates CSRF `state` against sessionStorage and removes OAuth params from URL.
 */
export function consumeLineOAuthCallback() {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const state = params.get("state");
  const error = params.get("error");
  const errorDesc = params.get("error_description");

  if (!code && !error) return null;

  let stored = null;
  try {
    const raw = sessionStorage.getItem(OAUTH_STATE_KEY);
    if (raw) stored = JSON.parse(raw);
    sessionStorage.removeItem(OAUTH_STATE_KEY);
  } catch {}

  // Only consume if this looks like our LINE OAuth redirect (state matches or stored exists)
  if (!stored) {
    return null;
  }

  // Clean OAuth params from address bar without reload
  try {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete("code");
    cleanUrl.searchParams.delete("state");
    cleanUrl.searchParams.delete("error");
    cleanUrl.searchParams.delete("error_description");
    cleanUrl.searchParams.delete("friendship_status_changed");
    window.history.replaceState(null, "", cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
  } catch {}

  const safeNext = sanitizeInternalPath(stored.nextPath, "/profile");

  if (error) {
    return {
      error,
      errorDescription: errorDesc || "",
      nextPath: safeNext,
    };
  }

  if (stored.ts && Date.now() - Number(stored.ts) > 10 * 60 * 1000) {
    return {
      error: "state_expired",
      errorDescription: "OAuth session expired. Please sign in again.",
      nextPath: safeNext,
    };
  }

  if (!state || state !== stored.state) {
    return {
      error: "state_mismatch",
      errorDescription: "OAuth state mismatch",
      nextPath: safeNext,
    };
  }

  return {
    code,
    nonce: stored.nonce || "",
    redirectUri: stored.redirectUri || getLineRedirectUri(),
    nextPath: safeNext,
  };
}

/**
 * Exchange LINE OAuth authorization code via Supabase `line-auth` Edge Function
 * and complete sign-in via `supabase.auth.verifyOtp({ token_hash, type: "magiclink" })`.
 */
export async function exchangeLineCodeForSession({
  supabase,
  code,
  nonce,
  redirectUri,
}) {
  if (!supabase) {
    throw Object.assign(new Error("Cloud auth unavailable"), { code: "cloud_unavailable" });
  }

  const res = await fetch(getLineAuthEndpoint(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "exchange",
      code,
      nonce,
      redirectUri: redirectUri || getLineRedirectUri(),
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.ok || !data?.tokenHash) {
    throw Object.assign(new Error(data?.error || "LINE login failed"), {
      code: data?.code || "line_exchange_failed",
    });
  }

  const { data: verifyData, error: verifyErr } = await supabase.auth.verifyOtp({
    token_hash: data.tokenHash,
    type: "magiclink",
  });

  if (verifyErr) {
    throw verifyErr;
  }

  return {
    session: verifyData?.session || null,
    user: verifyData?.user || null,
    profile: data.profile || null,
  };
}
