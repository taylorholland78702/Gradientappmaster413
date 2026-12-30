// WĀV service worker: lets the app open with no connection once it has been loaded, and makes repeat visits quick.
//  - Pages: network first (so a new deploy shows up at once), falling back to the last copy when offline.
//  - /assets/*: the build's files are named by content, so a cached copy is always right; they are served from cache first.
//  - /listen/*: what Listen downloads once (3.4 MB), also cache first, so a changed file there needs a new name.
//  - Everything else on this site (icons, manifest): cache, refreshed in the background.
// Never touched: other sites (fonts, Firebase, share previews), /api, and anything that is not a GET.
const CACHE = 'wav-v1';
const SHELL = ['/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (req.headers.has('range')) return; // media seeking: let the network answer

  if (req.mode === 'navigate') {
    // A shared look (?preset=...) is rendered by the server for link previews, so it always goes to the network first.
    event.respondWith(
      fetch(req).then((res) => {
        if (res.ok && !url.search) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('/', copy)); }
        return res;
      }).catch(() => caches.match('/').then((r) => r || Response.error())),
    );
    return;
  }

  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/listen/')) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })),
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => {
      const refresh = fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => hit || Response.error());
      return hit || refresh;
    }),
  );
});
