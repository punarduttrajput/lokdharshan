// Lokdharshan service worker: after one visit, the 3D worlds and games work offline and load fast.
// - On install the page, the stylesheet and the module graph the first screen needs (main.js and every module it
//   imports, plus the Brahmanda's) are fetched together into this version's cache, so offline the game starts from
//   one consistent set of modules. Modules loaded later (the walks, the lilas) join the cache on first use.
// - Three.js comes from a pinned, versioned CDN URL, so it is served cache-first, from a cache kept across versions.
// - The site's code (HTML, JS, CSS, JSON) is served network-first, falling back to the cache offline. The network is
//   asked with no-cache, so the browser's own HTTP cache cannot hand back an old module either.
// - Pictures, models and sound are served from cache and refreshed in the background (stale-while-revalidate),
//   from a cache capped at MAX_RUNTIME entries, the oldest dropped first.
// - A URL carrying a sign-in code (?code=…, the account's email link) is never stored: it is one-time and private.
// - No skipWaiting: a new worker waits until every tab of the old version is closed. Tabs already open keep the
//   worker (and the cache) their page began with, so a page never gets half its modules from one deploy and half
//   from the next; the next visit starts wholly on the new version.
// Bump VERSION on each deploy that changes the precached files or these rules; old caches are cleared on activate.
const VERSION = 'lokdharshan-v22';
const CORE = `${VERSION}-core`, RUNTIME = `${VERSION}-media`, THREE = 'lokdharshan-three-0.160.0-min'; // (renamed with the switch to three.module.min.js, so the old build's cache is cleared)
const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/';
const CODE = /\.(?:html|js|mjs|css|json|webmanifest)$|\/$/;
const MAX_RUNTIME = 320;
const PRECACHE = ['./', 'index.html', 'css/styles.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', ...[
  ['', 'config main'],
  ['art/', 'celestial emblems lokaScenes'],
  ['data/', 'bhumandala devatas grahas janma kala lokas ripus sources verses worlds'],
  ['game/', 'janma lila panchanga prashna shareCard tutorial yatra'],
  ['i18n/', 'hi index life.hi life.ta ta'],
  ['life/', 'animals astra cloud daynight fireBreath folk fx judge karma kinds live merit monsterFigure monsters questDove questFire questFish questHerbs questLotus questSavitri quests siddhi sites skysea soul system tithi'],
  ['scene/', 'air arch birth butterflies cave coats cosmicSound cosmos cull draught dressing gfx grasses hero icons kshira lila loadProgress lokaWorld nandi particles post realWorlds smokeBody sound tapasFx vaikuntha vehicles verdure warm water wardrobe waterfall weather wildlife worldMap yatri'],
  ['views/', 'accountView cardsView cosmosView pages titleCard titleView worldSelect worldView'],
].flatMap(([d, names]) => names.split(' ').map((n) => `js/${d}${n}.js`))];

self.addEventListener('install', (e) => {
  // each file on its own: one missing file (a renamed module) costs only that file, not the whole install
  e.waitUntil(caches.open(CORE).then((c) => Promise.allSettled(PRECACHE.map((u) => c.add(new Request(u, { cache: 'reload' }))))));
});
self.addEventListener('activate', (e) => {
  const keep = [CORE, RUNTIME, THREE];
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => !keep.includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// the oldest entries go first (a cache lists its keys in the order they were put)
async function trim(c) { const keys = await c.keys(); for (const k of keys.slice(0, Math.max(0, keys.length - MAX_RUNTIME))) await c.delete(k); }
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.href.startsWith(THREE_CDN)) {
    e.respondWith(caches.open(THREE).then(async (c) => (await c.match(req)) || fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; })));
    return;
  }
  if (url.origin !== self.location.origin) return; // fonts and everything else go straight to the network
  if (req.headers.has('range')) return; // partial requests (audio seeking) are not cached
  const keepable = !url.searchParams.has('code');
  if (CODE.test(url.pathname)) {
    e.respondWith(caches.open(CORE).then((c) => fetch(req, { cache: 'no-cache' }).then((res) => { if (res.ok && keepable) c.put(req, res.clone()); return res; })
      .catch(async () => (await c.match(req)) || (await c.match(req, { ignoreSearch: true })) || Response.error())));
    return;
  }
  if (!keepable) return;
  e.respondWith(caches.open(RUNTIME).then(async (c) => {
    const hit = (await c.match(req)) || (await caches.match(req)); // (the app's icons are precached with the core)
    const fresh = fetch(req).then((res) => { if (res.ok) e.waitUntil(c.put(req, res.clone()).then(() => trim(c))); return res; }).catch(() => hit || Response.error());
    if (hit) e.waitUntil(fresh.catch(() => {}));
    return hit || fresh;
  }));
});
