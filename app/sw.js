const CACHE_NAME = 'alraseem-sudani-v2';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './i18n.js',
  './seed-data.js',
  './supabase-config.js',
  './supabase-adapter.js',
  './data-service.js',
  './manifest.json',
  './assets/brand-logo.jpg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/favicon.png',
  './assets/art-nubian-queen.jpg',
  './assets/art-calligraphy-gold.jpg',
  './assets/art-khartoum-nile.jpg',
  './assets/art-meroe-pyramids.jpg',
  './assets/art-coffee-jebena.jpg',
  './assets/art-nubian-abstract.jpg',
  './assets/art-kush-geometry.jpg',
  './assets/avatar-admin.jpg',
  './assets/avatar-amina.jpg',
  './assets/avatar-tariq.jpg',
  './assets/avatar-salma.jpg',
  './assets/avatar-omer.jpg',
  './assets/avatar-hala.jpg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || e.request.url.includes('/api/')) return;
  e.respondWith(
    caches.match(e.request).then((cached) => {
      const fetchPromise = fetch(e.request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
