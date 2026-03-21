// Netcracker Recruit v3.0 — Service Worker (Email OTP Build)
const CACHE_NAME = 'nc-recruit-v3-otp';
const CDN_CACHE  = 'nc-recruit-cdn-v3-otp';

const APP_FILES = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

const CDN_FILES = [
  'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap',
  'https://cdn.jsdelivr.net/npm/react@17.0.2/umd/react.production.min.js',
  'https://cdn.jsdelivr.net/npm/react-dom@17.0.2/umd/react-dom.production.min.js',
  'https://cdn.jsdelivr.net/npm/prop-types@15.8.1/prop-types.min.js',
  'https://cdn.jsdelivr.net/npm/recharts@2.1.16/umd/Recharts.js'
];

self.addEventListener('install', function(event) {
  event.waitUntil(
    Promise.all([
      caches.open(CACHE_NAME).then(c => c.addAll(APP_FILES)),
      caches.open(CDN_CACHE).then(c => c.addAll(CDN_FILES).catch(() => {}))
    ]).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME && k !== CDN_CACHE)
            .map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', function(event) {
  var url = event.request.url;
  if (url.includes('cdn.jsdelivr.net') || url.includes('fonts.google')) {
    event.respondWith(
      caches.match(event.request).then(cached =>
        cached || fetch(event.request).then(res => {
          var clone = res.clone();
          caches.open(CDN_CACHE).then(c => c.put(event.request, clone));
          return res;
        })
      )
    );
    return;
  }
  event.respondWith(
    fetch(event.request).then(res => {
      var clone = res.clone();
      caches.open(CACHE_NAME).then(c => c.put(event.request, clone));
      return res;
    }).catch(() => caches.match(event.request))
  );
});
