// Minimal, conservative service worker.
//
// This app is entirely data-driven (stock, invoices, money) — caching
// anything dynamic here would risk showing stale financial data, so this
// worker intentionally does almost nothing:
//   - it precaches only the tiny static app shell (manifest, icons, the
//     offline fallback page) needed for install prompts and a friendly
//     offline screen;
//   - every other request (pages, /api/*) always goes to the network;
//   - navigation requests fall back to offline.html only when the network
//     genuinely fails.

const CACHE_NAME = "udb-shell-v1";
const SHELL_ASSETS = ["/manifest.webmanifest", "/offline.html", "/api/icon/192", "/api/icon/512"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  // Only ever serve from cache as a last-resort fallback for navigations.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match("/offline.html").then((res) => res ?? Response.error()))
    );
    return;
  }

  // Everything else (assets, API calls) always goes to the network — no
  // interception, so data is never served stale.
});
