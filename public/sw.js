const CACHE = 'fcta-cbt-2025-cache-v1';
const CORE_ASSETS = [
  '/',
  '/manifest.webmanifest',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE_ASSETS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => (k !== CACHE ? caches.delete(k) : Promise.resolve())));
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Navigation: network-first to avoid stale HTML; assets: cache-first
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Avoid dev/HMR and RSC payloads; and skip API calls
  const skipHMR = url.pathname.startsWith('/_next/')
    || url.pathname.includes('webpack')
    || url.pathname.includes('hot-update')
    || url.search.includes('_rsc=');
  if (skipHMR || url.pathname.startsWith('/api/')) return;

  const isNav = req.mode === 'navigate' || req.destination === 'document';

  if (isNav) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE).then((c) => {
            if (res.ok && res.type === 'basic') c.put(req, clone);
          });
          return res;
        })
        .catch(() => caches.match(req).then((m) => m || caches.match('/')))
    );
    return;
  }

  // Static assets: cache-first
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE).then((c) => {
            if (res.ok && res.type === 'basic') c.put(req, clone);
          });
          return res;
        })
        .catch(() => cached);
    })
  );
});
