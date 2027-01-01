const CACHE_NAME = 'pholabs-pwa-v4';
const STATIC_ASSETS = [
  '/offline.html',
  '/favicon.svg',
  '/manifest.webmanifest',
  '/manifest-admin.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // NEVER cache API, auth, download, or dynamic feeds
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname === '/source.json' ||
    url.pathname === '/sitemap.xml'
  ) {
    return;
  }

  // Cache-First for immutable hashed assets, fonts, and PWA icons
  if (
    url.pathname.startsWith('/_astro/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/favicon.svg' ||
    url.pathname.endsWith('.webmanifest')
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return res;
        });
      })
    );
    return;
  }

  // Network-First for HTML navigations (both User & Admin routes) with offline fallback
  if (request.mode === 'navigate') {
    const isAdminRoute = url.pathname.startsWith('/admin');
    event.respondWith(
      fetch(request)
        .then((res) => {
          // Only cache public user pages; never cache private admin HTML
          if (!isAdminRoute && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          if (!isAdminRoute) {
            const cachedPage = await caches.match(request);
            if (cachedPage) return cachedPage;
          }
          const offline = await caches.match('/offline.html');
          return (
            offline ||
            new Response('Không có kết nối mạng. Vui lòng thử lại sau.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' },
            })
          );
        })
    );
  }
});
