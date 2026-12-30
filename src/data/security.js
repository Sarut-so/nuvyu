/**
 * Frontend security helpers:
 * - Strict internal path sanitizer (blocks Open Redirects like `//evil.com`, `/\evil.com`, `javascript:`)
 * - Strict external URL sanitizer (allows only safe http/https URLs without credentials)
 */

export function sanitizeInternalPath(raw, fallback = "/profile") {
  const safeFallback =
    typeof fallback === "string" && /^\/(?!\/|\\)/.test(fallback) ? fallback : "/profile";
  if (typeof raw !== "string") return safeFallback;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 600) return safeFallback;
  // Block control chars, backslashes, protocol-relative //, and scheme prefixes
  if (/[\r\n\t\0\\]/.test(trimmed)) return safeFallback;
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return safeFallback;
  try {
    const parsed = new URL(trimmed, "https://nuvyu.local");
    if (parsed.origin !== "https://nuvyu.local") return safeFallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return safeFallback;
  }
}

export function sanitizeExternalUrl(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2000 || /[\r\n\0]/.test(trimmed)) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
    if (parsed.username || parsed.password) return "";
    return parsed.href;
  } catch {
    return "";
  }
}
