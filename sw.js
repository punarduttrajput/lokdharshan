// Lokdharshan service worker: after one visit, the 3D worlds and games work offline and load fast.
// - Three.js comes from a pinned, versioned CDN URL, so it is served cache-first.
// - The site's own files are served from cache and refreshed in the background (stale-while-revalidate),
//   so a new deploy shows on the next visit.
const VERSION = 'lokdharshan-v1';
const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(['./', 'index.html', 'css/styles.css', 'js/main.js'])).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.href.startsWith(THREE_CDN)) {
    e.respondWith(caches.open(VERSION).then(async (c) => (await c.match(req)) || fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; })));
    return;
  }
  if (url.origin !== self.location.origin) return; // fonts and everything else go straight to the network
  e.respondWith(caches.open(VERSION).then(async (c) => {
    const hit = await c.match(req, { ignoreSearch: true });
    const fresh = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || fresh;
  }));
});
