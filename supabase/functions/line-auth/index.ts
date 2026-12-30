// Nuvyu LINE Login OAuth 2.0 -> Supabase Auth Edge Function
// Supports:
//   - GET  (or POST { action: "config" })   -> returns { ok, configured, channelId, callbackUrl }
//   - POST { action: "exchange", code, redirectUri, nonce }
//       1) Exchanges LINE authorization code at https://api.line.me/oauth2/v2.1/token
//       2) Verifies id_token at https://api.line.me/oauth2/v2.1/verify (with client_id + nonce)
//       3) Finds or creates a real Supabase Auth user (links existing email if LINE email matches!)
//       4) Returns a one-time magiclink tokenHash for client `supabase.auth.verifyOtp({ token_hash, type: "magiclink" })`
//
// Required Supabase Secrets:
//   LINE_LOGIN_CHANNEL_ID
//   LINE_LOGIN_CHANNEL_SECRET
// (Auto-provided by Supabase: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const TRUSTED_EXACT_ORIGINS = new Set([
  "https://sarut-so.github.io",
  "https://nuvyu.nuvyutravel.chatgpt.site",
  "https://liff.line.me",
]);
const TRUSTED_PREVIEW_ORIGIN_RE = /^https:\/\/nuvyu(?:-[a-z0-9-]+)*\.(?:vercel\.app|pages\.dev|netlify\.app)$/i;
const TRUSTED_LOCAL_ORIGIN_RE = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d{2,5})?$/i;

const DEFAULT_CALLBACK_URL = "https://sarut-so.github.io/nuvyu/login";

const ALLOWED_REDIRECT_HOSTS = new Set([
  "sarut-so.github.io",
  "nuvyu.nuvyutravel.chatgpt.site",
  "localhost",
  "127.0.0.1",
]);

const NUVYU_PREVIEW_HOST_RE = /^nuvyu(?:-[a-z0-9-]+)*\.(?:vercel\.app|pages\.dev|netlify\.app)$/i;

const AUTH_RATE_BUCKETS = new Map<string, number[]>();

function getEnv(name: string, fallback = ""): string {
  try {
    return (Deno.env.get(name) || fallback).trim();
  } catch {
    return fallback;
  }
}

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

let activeCorsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "https://nuvyu-cyan.vercel.app",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey, x-client-info",
  Vary: "Origin",
};

function checkAuthRateLimit(req: Request, maxPerMin = 15): boolean {
  const now = Date.now();
  const ip =
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "unknown";
  if (AUTH_RATE_BUCKETS.size > 2000) AUTH_RATE_BUCKETS.clear();
  const hits = (AUTH_RATE_BUCKETS.get(ip) || []).filter((ts) => now - ts < 60_000);
  if (hits.length >= maxPerMin) {
    AUTH_RATE_BUCKETS.set(ip, hits);
    return false;
  }
  hits.push(now);
  AUTH_RATE_BUCKETS.set(ip, hits);
  return true;
}

function jsonResp(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...activeCorsHeaders,
      "Content-Type": "application/json",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}

function isAllowedRedirectUri(uri: string): boolean {
  try {
    const parsed = new URL(uri);
    const host = parsed.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1") {
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    }
    if (parsed.protocol !== "https:") return false;
    if (ALLOWED_REDIRECT_HOSTS.has(host) || NUVYU_PREVIEW_HOST_RE.test(host)) {
      return true;
    }
    const extraHosts = getEnv("LINE_ALLOWED_HOSTS")
      .split(",")
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean);
    return extraHosts.includes(host);
  } catch {
    return false;
  }
}

function sanitizeLineSub(sub: string): string {
  return String(sub || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");
}

Deno.serve(async (req) => {
  activeCorsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: activeCorsHeaders });
  }

  const rawChannelId = getEnv("LINE_LOGIN_CHANNEL_ID");
  const channelId = /^[0-9]{6,20}$/.test(rawChannelId) ? rawChannelId : "";
  const channelSecret = getEnv("LINE_LOGIN_CHANNEL_SECRET");
  const configured = Boolean(channelId && channelSecret);

  if (req.method === "GET") {
    return jsonResp({
      ok: true,
      configured,
      channelId: configured ? channelId : null,
      callbackUrl: DEFAULT_CALLBACK_URL,
    });
  }

  if (req.method !== "POST") {
    return jsonResp({ ok: false, error: "Method not allowed" }, 405);
  }

  const rawText = await req.text();
  if (rawText.length > 16_000) {
    return jsonResp({ ok: false, error: "Payload too large" }, 413);
  }

  let body: Record<string, unknown> = {};
  try {
    body = JSON.parse(rawText || "{}");
  } catch {
    return jsonResp({ ok: false, error: "Invalid JSON body" }, 400);
  }

  const action = String(body.action || "config").trim().toLowerCase();

  if (action === "config" || action === "status") {
    return jsonResp({
      ok: true,
      configured,
      channelId: configured ? channelId : null,
      callbackUrl: DEFAULT_CALLBACK_URL,
    });
  }

  if (action !== "exchange") {
    return jsonResp({ ok: false, error: `Unknown action: ${action}` }, 400);
  }

  if (!checkAuthRateLimit(req, 15)) {
    return jsonResp(
      { ok: false, code: "rate_limited", error: "Too many sign-in attempts. Please wait a minute." },
      429
    );
  }

  if (!configured) {
    return jsonResp(
      {
        ok: false,
        code: "line_not_configured",
        error: "LINE_LOGIN_CHANNEL_ID and LINE_LOGIN_CHANNEL_SECRET are not configured yet.",
      },
      503
    );
  }

  const code = String(body.code || "").trim();
  const redirectUri = String(body.redirectUri || DEFAULT_CALLBACK_URL).trim();
  const nonce = String(body.nonce || "").trim();

  if (!code) {
    return jsonResp({ ok: false, code: "missing_code", error: "Missing authorization code" }, 400);
  }
  if (!isAllowedRedirectUri(redirectUri)) {
    return jsonResp({ ok: false, code: "invalid_redirect", error: "Redirect URI is not allowed" }, 400);
  }

  try {
    // 1. Exchange authorization code for LINE tokens
    const tokenParams = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      client_id: channelId,
      client_secret: channelSecret,
    });

    const tokenRes = await fetch("https://api.line.me/oauth2/v2.1/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: tokenParams.toString(),
    });

    const tokenJson = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenJson?.access_token) {
      return jsonResp(
        {
          ok: false,
          code: "line_token_failed",
          error: String(tokenJson?.error_description || tokenJson?.error || "Failed to exchange LINE code"),
        },
        401
      );
    }

    // 2. Verify LINE ID token (returns sub, name, picture, email if granted)
    let lineSub = "";
    let displayName = "";
    let pictureUrl = "";
    let verifiedEmail = "";

    if (tokenJson.id_token) {
      const verifyParams = new URLSearchParams({
        id_token: String(tokenJson.id_token),
        client_id: channelId,
      });
      if (nonce) verifyParams.set("nonce", nonce);

      const verifyRes = await fetch("https://api.line.me/oauth2/v2.1/verify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: verifyParams.toString(),
      });
      const verifyJson = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok || !verifyJson?.sub) {
        return jsonResp(
          {
            ok: false,
            code: "line_verify_failed",
            error: String(verifyJson?.error_description || verifyJson?.error || "LINE ID token verification failed"),
          },
          401
        );
      }

      lineSub = String(verifyJson.sub || "").trim();
      displayName = String(verifyJson.name || "").trim();
      pictureUrl = String(verifyJson.picture || "").trim();
      const rawEmail = String(verifyJson.email || "").trim().toLowerCase();
      if (rawEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
        verifiedEmail = rawEmail;
      }
    }

    // Fallback to /v2/profile if name or userId missing
    if (!lineSub || !displayName) {
      const profRes = await fetch("https://api.line.me/v2/profile", {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      });
      if (profRes.ok) {
        const prof = await profRes.json().catch(() => ({}));
        if (!lineSub) lineSub = String(prof?.userId || "").trim();
        if (!displayName) displayName = String(prof?.displayName || "").trim();
        if (!pictureUrl) pictureUrl = String(prof?.pictureUrl || "").trim();
      }
    }

    const safeSub = sanitizeLineSub(lineSub);
    if (!safeSub) {
      return jsonResp({ ok: false, code: "line_profile_failed", error: "Could not resolve LINE user ID" }, 401);
    }

    // 3. Find or create Supabase Auth user
    const supabaseUrl = getEnv("SUPABASE_URL");
    const serviceRoleKey = getEnv("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResp({ ok: false, code: "server_misconfigured", error: "Supabase admin env missing" }, 500);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const targetEmail = verifiedEmail || `line.${safeSub}@line.nuvyu.app`;
    const cleanName = (displayName || "LINE Traveler").slice(0, 40);

    // Ensure user exists (create if new; if already exists, keep existing account & trips intact!)
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email: targetEmail,
      email_confirm: true,
      user_metadata: {
        nickname: cleanName,
        full_name: cleanName,
        avatar_url: pictureUrl || undefined,
        line_user_id: lineSub,
        auth_provider: "line",
      },
    });

    if (createErr) {
      const msg = String(createErr.message || "").toLowerCase();
      const alreadyExists =
        msg.includes("already") ||
        msg.includes("exists") ||
        msg.includes("registered") ||
        createErr.status === 422;
      if (!alreadyExists) {
        throw createErr;
      }
    }

    // 4. Generate a one-time magiclink token_hash so the client establishes a real Supabase session
    const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email: targetEmail,
    });

    if (linkErr || !linkData?.properties?.hashed_token) {
      throw linkErr || new Error("Failed to generate Supabase login token");
    }

    // Update existing user's LINE metadata non-destructively (preserve existing nickname/traveler avatar!)
    const existingUser = linkData.user || created?.user;
    if (existingUser?.id) {
      const prevMeta = (existingUser.user_metadata || {}) as Record<string, unknown>;
      await admin.auth.admin
        .updateUserById(existingUser.id, {
          user_metadata: {
            ...prevMeta,
            nickname: prevMeta.nickname || cleanName,
            line_user_id: lineSub,
            line_display_name: cleanName,
            line_picture_url: pictureUrl || prevMeta.line_picture_url,
          },
        })
        .catch(() => {});
    }

    return jsonResp({
      ok: true,
      tokenHash: linkData.properties.hashed_token,
      email: targetEmail,
      hasVerifiedEmail: Boolean(verifiedEmail),
      profile: {
        lineUserId: lineSub,
        name: cleanName,
        picture: pictureUrl || null,
      },
    });
  } catch (err) {
    console.error("line-auth error:", err);
    return jsonResp(
      {
        ok: false,
        code: "exchange_error",
        error: err instanceof Error ? err.message : "LINE login failed",
      },
      500
    );
  }
});
