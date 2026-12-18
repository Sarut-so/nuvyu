/* Nuvyu Offline-First Service Worker (supports root "/" and GitHub Pages "/nuvyu/") */
const CACHE_NAME = "nuvyu-shell-v7";
const RUNTIME_CACHE = "nuvyu-runtime-v7";

function getScopeBase() {
  return (self.registration?.scope || self.location.origin + "/").replace(/\/?$/, "/");
}

function shellUrls() {
  const base = getScopeBase();
  return [
    base,
    `${base}index.html`,
    `${base}favicon.svg`,
    `${base}favicon-32x32.png`,
    `${base}apple-touch-icon.png`,
  ];
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          shellUrls().map((url) =>
            cache.add(new Request(url, { cache: "reload" })).catch(() => null)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_NAME && k !== RUNTIME_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isBypassHost(url) {
  const host = url.hostname.toLowerCase();
  if (host.endsWith(".supabase.co") || host.endsWith(".supabase.in")) return true;
  if (host.includes("googleapis.com") && !host.startsWith("fonts.")) return true;
  if (host.includes("line.me") || host.includes("line-scdn.net")) return true;
  return false;
}

function isImmutableHashedAsset(url) {
  // Vite emits content-hashed bundles under /assets/<name>-<hash>.(js|css|woff2)
  return /\/assets\/[^/]+-[A-Za-z0-9_-]{6,}\.(js|css|woff2?)$/i.test(url.pathname);
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.protocol !== "http:" && url.protocol !== "https:") return;
  if (isBypassHost(url)) return;

  const base = getScopeBase();

  // 1. Navigation requests (HTML pages / SPA routes): Network-first, fallback to cached index.html
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(`${base}index.html`, copy).catch(() => {});
            });
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return (
            (await cache.match(`${base}index.html`)) ||
            (await cache.match(base)) ||
            new Response("Offline", { status: 503, statusText: "Offline" })
          );
        })
    );
    return;
  }

  // 2. Same-origin static assets (JS, CSS, SVG, PNG, JSON, fonts):
  // Content-hashed Vite bundles are immutable -> pure cache-first (zero wasted network requests).
  // Other static files -> cache-first + background refresh.
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached && isImmutableHashedAsset(url)) {
          return cached;
        }
        const fetchPromise = fetch(req)
          .then((res) => {
            if (res && res.ok) {
              cache.put(req, res.clone()).catch(() => {});
            }
            return res;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(fetchPromise);
          return cached;
        }
        const net = await fetchPromise;
        return net || (await caches.match(req)) || new Response("", { status: 504 });
      })
    );
    return;
  }

  // 3. Google Fonts: Cache-first so Thai/editorial typography works offline
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
          return res;
        } catch {
          return new Response("", { status: 504 });
        }
      })
    );
  }
});
