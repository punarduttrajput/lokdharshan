// Lokdharshan service worker: after one visit, the 3D worlds and games work offline and load fast.
// - Three.js comes from a pinned, versioned CDN URL, so it is served cache-first.
// - The site's code (HTML, JS, CSS, JSON) is served network-first, falling back to the cache offline. Code modules
//   import each other, so serving some from a stale cache and some fresh after a deploy would mix two versions; the
//   network is asked with no-cache, so the browser's own HTTP cache cannot hand back an old module either.
// - Pictures, models and sound are served from cache and refreshed in the background (stale-while-revalidate).
// Bump VERSION when the caching rules change; old caches are cleared on activate.
const VERSION = 'lokdharshan-v3';
const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/';
const CODE = /\.(?:html|js|mjs|css|json)$|\/$/;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(['./', 'index.html', 'css/styles.css', 'js/main.js'].map((u) => new Request(u, { cache: 'reload' })))).catch(() => {}));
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
  if (req.headers.has('range')) return; // partial requests (audio seeking) are not cached
  if (CODE.test(url.pathname)) {
    e.respondWith(caches.open(VERSION).then((c) => fetch(req, { cache: 'no-cache' }).then((res) => { if (res.ok) c.put(req, res.clone()); return res; })
      .catch(async () => (await c.match(req)) || (await c.match(req, { ignoreSearch: true })) || Response.error())));
    return;
  }
  e.respondWith(caches.open(VERSION).then(async (c) => {
    const hit = await c.match(req);
    const fresh = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit || Response.error());
    if (hit) e.waitUntil(fresh.catch(() => {}));
    return hit || fresh;
  }));
});
