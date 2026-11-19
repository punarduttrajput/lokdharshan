import { lokasView, lokaView, grahasView, grahaView, devatasView, devataView, bhumandalaView, dvipaInfo, varshaInfo, kalaView, yugaInfo, aboutView, notFound, searchIndex, esc } from './views/pages.js';
import { cosmosOverlay, focusCard } from './views/cosmosView.js';
import { YUGAS } from './data/kala.js';
import { emblem } from './art/emblems.js';
import { devataById } from './data/devatas.js';
import { exploreView, stationCard, narakaCard } from './views/worldView.js';
import { worldFor } from './data/worlds.js';

const view = document.getElementById('view');
const cosmosEl = document.getElementById('cosmos');
let cosmos = null, cosmosLoading = null, particles = null, world = null;

// ---- a walkable world (#/explore/:id), loaded only when entered ----
function mountWorld(id) {
  const stage = document.getElementById('worldStage'), card = document.getElementById('worldCard'), W = worldFor(id); if (!stage || !W) return;
  const dots = () => document.querySelectorAll('.world-dots button');
  let furthest = 0;
  import('./scene/lokaWorld.js').then(({ mountLokaWorld }) => {
    if (!stage.isConnected) return;
    const w = mountLokaWorld(stage, W, {
      onStation: (i) => { furthest = Math.max(furthest, i); card.innerHTML = stationCard(id, i); card.classList.add('show'); card.scrollTop = 0; dots().forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('seen', k <= furthest); }); },
      onPit: (i) => { card.innerHTML = narakaCard(i); card.scrollTop = 0; },
      onReady: () => { document.getElementById('worldLoading')?.classList.add('done'); setTimeout(() => { if (world === w && w.current < 0) w.go(0); }, 500); },
    });
    if (!stage.isConnected) { w.dispose(); return; }
    world = w;
  }).catch((err) => {
    console.error(err);
    const l = document.getElementById('worldLoading'); if (l) l.innerHTML = 'This world needs a WebGL browser and an internet connection to load Three.js.';
  });
}

// ---- particle figures on devata pages: the seal stays underneath if WebGL or Three.js is unavailable ----
function mountParticles(id) {
  const stage = document.getElementById('particleStage'), d = devataById(id); if (!stage || !d) return;
  import('./scene/particles.js').then(async ({ mountParticleDevata }) => {
    if (!stage.isConnected) return;
    const holder = document.createElement('div'); holder.className = 'particle-canvas'; stage.appendChild(holder);
    const p = await mountParticleDevata(holder, { src: d.image, emblemSvg: emblem(d.emblem), color: d.glow || '#F2B544' });
    if (!stage.isConnected) { p.dispose(); return; }
    particles = p; stage.classList.add('has-particles');
    stage.querySelector('[data-reform]').hidden = false;
  }).catch((err) => console.error(err));
}

// ---- the 3D Brahmanda loads on first visit to the home route, so other pages work even offline ----
function ensureCosmos() {
  if (cosmos) return Promise.resolve(cosmos);
  cosmosLoading ??= import('./scene/cosmos.js').then(({ mountCosmos }) => {
    cosmos = mountCosmos(cosmosEl, { onFocus: (id) => { const c = document.getElementById('focusCard'); if (!c) return; c.innerHTML = focusCard(id); c.classList.toggle('show', !!id); document.body.classList.toggle('cosmos-focused', !!id); document.querySelectorAll('.ladder button').forEach((b) => b.classList.toggle('on', b.dataset.focus === id)); } });
    return cosmos;
  }).catch((err) => {
    console.error(err);
    view.querySelector('.intro')?.insertAdjacentHTML('beforeend', '<p class="note" style="margin-top:14px">The 3D view needs a WebGL browser and an internet connection to load Three.js. Every other page still works.</p>');
  });
  return cosmosLoading;
}

// ---- router ----
function parse() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = raw.split('?');
  return { parts: path.split('/').filter(Boolean), q: new URLSearchParams(qs || '') };
}
function render() {
  const { parts, q } = parse();
  const [a, b] = parts;
  const isHome = !a;
  view.classList.toggle('over-cosmos', isHome);
  cosmosEl.classList.toggle('off', !isHome);
  cosmos?.setActive(isHome);
  let html;
  switch (a) {
    case undefined: html = cosmosOverlay(); break;
    case 'lokas': html = lokasView(); break;
    case 'loka': html = lokaView(b); break;
    case 'grahas': html = grahasView(); break;
    case 'graha': html = grahaView(b); break;
    case 'devatas': html = devatasView(q.get('group') || 'all'); break;
    case 'devata': html = devataView(b); break;
    case 'bhumandala': html = bhumandalaView(q.get('tab') || 'dvipas'); break;
    case 'kala': html = kalaView(q.get('yuga') || 'kali'); break;
    case 'about': html = aboutView(); break;
    case 'explore': html = exploreView(b); break;
    default: html = notFound();
  }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  particles?.dispose(); particles = null;
  world?.dispose(); world = null;
  const inWorld = a === 'explore' && !!worldFor(b);
  view.classList.toggle('over-world', inWorld); document.body.classList.toggle('in-world', inWorld);
  view.innerHTML = html;
  showSpeakButtons();
  if (a === 'devata') mountParticles(b);
  if (inWorld) mountWorld(b);
  document.querySelectorAll('[data-nav]').forEach((n) => n.classList.toggle('on', n.dataset.nav === ({ undefined: 'cosmos', loka: 'lokas', explore: 'lokas', graha: 'grahas', devata: 'devatas' }[a] ?? a)));
  document.title = (a && b ? view.querySelector('h1')?.firstChild?.textContent.trim() : titleFor(a, b)) + ' — Lokdharshan';
  if (isHome) {
    ensureCosmos().then((c) => { if (!c) return; c.setActive(true); const f = q.get('focus'); if (f) c.focus(f); else if (c.focused) c.reset(); });
  } else {
    scrollTo(0, 0);
    view.focus({ preventScroll: true });
  }
  if (a === 'bhumandala') {
    if (q.get('ring')) selectRing(q.get('ring'), 'land');
    if (q.get('varsha')) selectVarsha(q.get('varsha'));
  }
  closeMenu();
}
const titleFor = (a, b) => ({ undefined: 'Brahmanda', lokas: 'The fourteen lokas', grahas: 'Grahas', devatas: 'Devatas', bhumandala: 'Bhu-mandala', kala: 'Cosmic time', about: 'About' }[a] || (b ? b[0].toUpperCase() + b.slice(1) : 'Lokdharshan'));
addEventListener('hashchange', render);

// ---- interactions inside views (event delegation) ----
function selectRing(id, kind) {
  const p = document.getElementById('bmPanel'); if (!p) return;
  p.innerHTML = dvipaInfo(id, kind);
  document.querySelectorAll('.bm-map .ring').forEach((r) => r.classList.toggle('on', r.dataset.ring === id && r.dataset.kind === kind));
}
function selectVarsha(id) {
  const p = document.getElementById('bmPanel'); if (!p) return;
  p.innerHTML = varshaInfo(id);
  document.querySelectorAll('.bm-map .ring').forEach((r) => r.classList.toggle('on', r.dataset.varsha === id));
}
view.addEventListener('click', (e) => {
  const t = e.target.closest('[data-focus],[data-reset],[data-zoom],[data-filter],[data-tab],[data-ring],[data-varsha],[data-yuga],[data-iast],[data-speak],[data-reform],[data-wstep],[data-wgo],[data-naraka],[data-pitstep],[data-wpits]');
  if (!t) return;
  if (t.dataset.wstep) world?.go(world.current + +t.dataset.wstep);
  else if (t.dataset.wgo) world?.go(+t.dataset.wgo);
  else if (t.dataset.naraka) world?.pickPit(+t.dataset.naraka);
  else if (t.dataset.pitstep) world?.nextPit(+t.dataset.pitstep);
  else if (t.hasAttribute('data-wpits')) world?.go(world.current);
  else if (t.hasAttribute('data-reform')) particles?.reform();
  else if (t.dataset.iast) {
    const p = document.getElementById(t.dataset.iast).querySelector('.iast'), open = p.hidden;
    p.hidden = !open; t.setAttribute('aria-expanded', String(open)); t.classList.toggle('on', open);
  } else if (t.dataset.speak) speak(t);
  else if (t.dataset.focus) ensureCosmos().then((c) => c?.focus(t.dataset.focus));
  else if (t.hasAttribute('data-reset')) cosmos?.reset();
  else if (t.dataset.zoom) cosmos?.zoom(+t.dataset.zoom);
  else if (t.dataset.filter) location.hash = '#/devatas' + (t.dataset.filter === 'all' ? '' : '?group=' + t.dataset.filter);
  else if (t.dataset.tab) location.hash = '#/bhumandala?tab=' + t.dataset.tab;
  else if (t.dataset.ring) selectRing(t.dataset.ring, t.dataset.kind);
  else if (t.dataset.varsha) selectVarsha(t.dataset.varsha);
  else if (t.dataset.yuga) {
    document.getElementById('yugaInfo').innerHTML = yugaInfo(YUGAS.find((y) => y.id === t.dataset.yuga));
    document.querySelectorAll('.yuga-wheel .seg').forEach((s) => s.classList.toggle('on', s === t));
  }
});

// ---- recitation: read the Devanagari aloud with a Sanskrit or Hindi voice when the device has one ----
const voice = () => speechSynthesis.getVoices().find((v) => /^sa/i.test(v.lang)) || speechSynthesis.getVoices().find((v) => /^(hi|mr|ne)/i.test(v.lang));
function showSpeakButtons() { if ('speechSynthesis' in window && voice()) document.querySelectorAll('[data-speak]').forEach((b) => { b.hidden = false; }); }
if ('speechSynthesis' in window) speechSynthesis.addEventListener?.('voiceschanged', showSpeakButtons);
function speak(btn) {
  if (speechSynthesis.speaking) { speechSynthesis.cancel(); if (btn.classList.contains('on')) { btn.classList.remove('on'); btn.textContent = 'Listen'; return; } }
  document.querySelectorAll('[data-speak].on').forEach((b) => { b.classList.remove('on'); b.textContent = 'Listen'; });
  const text = document.getElementById(btn.dataset.speak).querySelector('.dev').textContent.replace(/[॥।०-९]/g, ' ');
  const u = new SpeechSynthesisUtterance(text); u.voice = voice(); u.lang = u.voice.lang; u.rate = 0.78;
  u.onend = () => { btn.classList.remove('on'); btn.textContent = 'Listen'; };
  btn.classList.add('on'); btn.textContent = 'Stop'; speechSynthesis.speak(u);
}

// ---- mobile menu ----
const menuBtn = document.getElementById('menuBtn'), nav = document.querySelector('.nav');
function closeMenu() { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
menuBtn.addEventListener('click', () => { const open = nav.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', String(open)); });

// ---- search (Ctrl/Cmd+K) ----
const dlg = document.getElementById('search'), input = document.getElementById('searchInput'), results = document.getElementById('searchResults');
const INDEX = searchIndex();
let sel = 0, hits = [];
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function runSearch() {
  const q = norm(input.value.trim());
  hits = q ? INDEX.map((it) => { const k = norm(it.k), tt = norm(it.t); const s = tt.startsWith(q) ? 3 : tt.includes(q) ? 2 : k.includes(q) ? 1 : 0; return [s, it]; }).filter(([s]) => s).sort((a, b) => b[0] - a[0]).slice(0, 12).map(([, it]) => it) : INDEX.slice(0, 8);
  sel = 0;
  results.innerHTML = hits.length ? hits.map((h, i) => `<li><a href="${h.href}" class="${i === sel ? 'sel' : ''}">${emblem(h.em)}<span>${esc(h.t)} ${h.sa ? `<span class="sa" style="color:var(--gold)">${h.sa}</span>` : ''}<small>${esc(h.sub)}</small></span></a></li>`).join('') : '<li class="empty">Nothing found in the fourteen worlds.</li>';
}
function openSearch() { dlg.showModal(); input.value = ''; runSearch(); input.focus(); }
document.getElementById('searchBtn').addEventListener('click', openSearch);
addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); dlg.open ? dlg.close() : openSearch(); }
  else if (e.key === '/' && !dlg.open && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); }
});
input.addEventListener('input', runSearch);
input.addEventListener('keydown', (e) => {
  const links = results.querySelectorAll('a'); if (!links.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length; links.forEach((l, i) => l.classList.toggle('sel', i === sel)); links[sel].scrollIntoView({ block: 'nearest' }); }
  else if (e.key === 'Enter') { e.preventDefault(); location.hash = links[sel].getAttribute('href'); dlg.close(); }
});
results.addEventListener('click', (e) => { if (e.target.closest('a')) dlg.close(); });
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

render();
