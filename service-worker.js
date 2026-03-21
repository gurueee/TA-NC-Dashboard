// Netcracker Recruit v3.1 — Optimised Service Worker
// Caches EVERYTHING so second load is instant (offline too)

const CACHE_APP = 'nc-app-v3';
const CACHE_CDN = 'nc-cdn-v3';

// App files - cache immediately on install
const APP_FILES = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './service-worker.js'
];

// CDN libraries - cache on first load
const CDN_ORIGINS = [
  'cdn.jsdelivr.net',
  'fonts.googleapis.com',
  'fonts.gstatic.com'
];

// ── Install: cache app shell immediately ─────────────────────
self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_APP)
      .then(cache => cache.addAll(APP_FILES))
      .catch(() => {})
  );
});

// ── Activate: delete old caches ──────────────────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_APP && k !== CACHE_CDN)
            .map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// ── Fetch: smart caching strategy ────────────────────────────
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  const isCDN = CDN_ORIGINS.some(o => url.hostname.includes(o));
  const isApp = url.pathname.includes('NC-Talent-Recruit') || url.hostname.includes('github.io');
  const isSupabase = url.hostname.includes('supabase.co');

  // Supabase API calls: always network (real-time data)
  if (isSupabase) return;

  // CDN files: cache-first (they never change)
  if (isCDN) {
    event.respondWith(
      caches.match(event.request).then(cached => {
        if (cached) return cached;
        return fetch(event.request).then(res => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE_CDN).then(c => c.put(event.request, clone));
          }
          return res;
        }).catch(() => cached);
      })
    );
    return;
  }

  // App files: stale-while-revalidate (fast + fresh)
  if (isApp) {
    event.respondWith(
      caches.open(CACHE_APP).then(cache =>
        cache.match(event.request).then(cached => {
          const fetchPromise = fetch(event.request).then(res => {
            if (res.ok) cache.put(event.request, res.clone());
            return res;
          }).catch(() => cached);
          return cached || fetchPromise;
        })
      )
    );
  }
});
