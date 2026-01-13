const CACHE_NAME = 'radio-activa-usa-v1';
const APP_SHELL = [
  './',
  './RADIO_ACTIVA_USA_PWA.html',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.map(k => (k !== CACHE_NAME) ? caches.delete(k) : Promise.resolve())
    )).then(() => self.clients.claim())
  );
});

// Network-first for streaming/metadata, cache-first for app shell
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Always try network for audio stream and metadata endpoints
  if (req.url.includes('/stream') || req.url.includes('get_info.php')) {
    event.respondWith(fetch(req).catch(() => caches.match('./RADIO_ACTIVA_USA_PWA.html')));
    return;
  }

  // App shell: cache-first
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((resp) => {
      // cache same-origin GETs
      try{
        const url = new URL(req.url);
        if (req.method === 'GET' && url.origin === self.location.origin) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        }
      }catch(e){}
      return resp;
    }).catch(() => caches.match('./RADIO_ACTIVA_USA_PWA.html')))
  );
});