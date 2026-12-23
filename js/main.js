import { lokasView, lokaView, grahasView, grahaView, devatasView, devataView, bhumandalaView, dvipaInfo, varshaInfo, kalaView, yugaInfo, aboutView, notFound, searchIndex, esc } from './views/pages.js';
import { cosmosOverlay, focusCard } from './views/cosmosView.js';
import { YUGAS } from './data/kala.js';
import { emblem } from './art/emblems.js';
import { devataById } from './data/devatas.js';
import { exploreView, stationCard, stationStrip, stationSentences, narakaCard } from './views/worldView.js';
import { worldFor } from './data/worlds.js';
import { DEVATAS } from './data/devatas.js';
import { lokaById } from './data/lokas.js';
import { grahaById } from './data/grahas.js';
import * as yatra from './game/yatra.js';
import { prashnaView, mountPrashna } from './game/prashna.js';
import { titleView, mountTitle, setInstallPrompt } from './views/titleView.js';
import { createCosmicSound } from './scene/cosmicSound.js';
import { worldSelectView } from './views/worldSelect.js';
import { cardsView, mountCards } from './views/cardsView.js';
import { startTutorial, tutorialDone } from './game/tutorial.js';
import { soundOn } from './scene/sound.js';
import { lilaView, mountLila, closeLila } from './game/lila.js';
import { janmaView, mountJanma } from './game/janma.js';
import { lifeView, mountLife, closeLife } from './life/live.js';
import { t, tx, applyLang, watchText, lang, speechLang, voiceFor } from './i18n/index.js';
import { titleCard } from './views/titleCard.js';
import * as cloud from './life/cloud.js';
import { createWardrobe } from './scene/wardrobe.js';
// the yatri's figures, as the pilgrim button names them
const PILGRIM_NAME = { hero: 'Hero', sage: 'Sage', man: 'Man', woman: 'Woman' }, pilgrimName = (k) => t(PILGRIM_NAME[k]);

const view = document.getElementById('view');
const cosmosEl = document.getElementById('cosmos');
let cosmos = null, cosmosLoading = null, particles = null, world = null, darshanT, nextT;

// ---- a walkable world (#/explore/:id), loaded only when entered ----
// Reaching a place shows a slim strip (name + first line); Read opens the full text in a side panel (a sheet on
// a phone); Narrate reads each place aloud as it is reached, its sentences shown as subtitles in the strip.
let worldUI = null;
const NARRATE_KEY = 'lokdharshan.narrate';
const narrateOn = () => { try { return localStorage.getItem(NARRATE_KEY) === '1'; } catch { return false; } };
const englishVoice = () => { const v = speechSynthesis.getVoices(); return v.find((x) => /^en-IN/i.test(x.lang)) || v.find((x) => /^en-GB/i.test(x.lang)) || v.find((x) => /^en/i.test(x.lang)); };
function narrate(id, i) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const line = () => document.getElementById('wsLine'), sentences = stationSentences(id, i), first = line()?.textContent;
  sentences.forEach((text, k) => {
    const u = new SpeechSynthesisUtterance(text); u.voice = englishVoice() || null; u.rate = 0.95;
    u.onstart = () => { const l = line(); if (l && worldUI?.at === i) { l.textContent = text; l.classList.add('sub'); } };
    if (k === sentences.length - 1) u.onend = () => { const l = line(); if (l && worldUI?.at === i) { l.textContent = first; l.classList.remove('sub'); } };
    speechSynthesis.speak(u);
  });
}
function stopNarration() { if ('speechSynthesis' in window) speechSynthesis.cancel(); }
function setNarrate(on) {
  try { localStorage.setItem(NARRATE_KEY, on ? '1' : '0'); } catch { /* private mode: the choice lasts this visit */ }
  const b = document.querySelector('[data-narrate]'); if (b) { b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); }
  if (on && worldUI?.at >= 0 && document.getElementById('worldStrip')?.classList.contains('show')) narrate(worldUI.id, worldUI.at);
  if (!on) { stopNarration(); const l = document.getElementById('wsLine'); if (l && worldUI?.at >= 0) document.getElementById('worldStrip').innerHTML = stationStrip(worldUI.id, worldUI.at); }
}

const panelX = '<button class="world-card-x" data-wpanelx aria-label="Close and keep walking">×</button>';
function openPanel() {
  const card = document.getElementById('worldCard'); if (!card || !worldUI || worldUI.at < 0) return;
  card.innerHTML = panelX + stationCard(worldUI.id, worldUI.at); card.classList.add('show'); card.scrollTop = 0;
}

// Narada's lines in the first-walk guide are spoken aloud when sound is on
let coach = null, wardrobe = null;
function speakCoach(text) {
  if (!soundOn() || !('speechSynthesis' in window)) return;
  // in Hindi or Tamil only where the device has a voice for it; an English voice cannot read those scripts
  const v = voiceFor(); if (lang() !== 'en' && !v) return;
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = speechLang(); if (v) u.voice = v; u.rate = 0.95; speechSynthesis.speak(u);
}
function mountWorld(id) {
  const stage = document.getElementById('worldStage'), card = document.getElementById('worldCard'), strip = document.getElementById('worldStrip'), W = worldFor(id); if (!stage || !W) return;
  // places found on an earlier yatra count from the start
  const walked = new Set(yatra.walkedIn(id));
  const found = () => { const f = document.getElementById('worldFound'); if (f) f.textContent = t('{k} of {n} found', { k: W.stations.filter((s) => walked.has(s.id)).length, n: W.stations.length }) + (yatra.papa() ? ` · ${t('papa {n}', { n: yatra.papa() })}` : ''); };
  found();
  worldUI = { id, at: -1 };
  // once every place is found, "What next?" stays in the toolbar; it opens by itself the moment the path is completed
  const nextBtn = document.querySelector('[data-wnext]');
  const showNext = (open) => { if (nextBtn) nextBtn.hidden = false; if (open) { strip.classList.remove('show'); card.innerHTML = panelX + yatra.nextCard(id); card.classList.add('show'); card.scrollTop = 0; } };
  if (yatra.isWalked(id)) showNext(false);
  const nb = document.querySelector('[data-narrate]'); if (nb) { if (!('speechSynthesis' in window)) nb.hidden = true; nb.setAttribute('aria-pressed', String(narrateOn())); nb.classList.toggle('on', narrateOn()); }
  Promise.all([import('./scene/lokaWorld.js'), import('./scene/loadProgress.js')]).then(([{ mountLokaWorld }, { veil }]) => {
    if (!stage.isConnected) return;
    const worldVeil = veil(document.getElementById('worldLoading'));
    // coming back to a world part-walked starts at the furthest place reached; the guide points to the first place not yet found
    const reached = W.stations.reduce((m, s, i) => (walked.has(s.id) ? i : m), 0);
    const allFound = () => W.stations.every((s) => walked.has(s.id));
    const w = mountLokaWorld(stage, W, {
      startAt: allFound() ? 0 : reached,
      nextPlace: () => W.stations.findIndex((s) => !walked.has(s.id)),
      onStation: (i) => {
        worldUI.at = i;
        strip.innerHTML = stationStrip(id, i); strip.classList.add('show');
        // the panel, if open, follows to the new place
        if (card.classList.contains('show')) { card.innerHTML = panelX + stationCard(id, i); card.scrollTop = 0; }
        const s = W.stations[i]; const isNew = !walked.has(s.id); walked.add(s.id); found();
        if (isNew) world?.sound?.play('found', 0.5, { dur: 9 });
        if (isNew) document.getElementById('worldFound')?.animate([{ transform: 'scale(1.25)', color: '#ffd77a' }, { transform: 'none' }], { duration: 900, easing: 'ease-out' });
        if (narrateOn()) narrate(id, i);
        const wasWalked = yatra.isWalked(id);
        yatra.walkStation(id, i);
        if (!wasWalked && yatra.isWalked(id)) { clearTimeout(nextT); nextT = setTimeout(() => { if (world === w) showNext(true); }, 4500); } // after the place itself has been seen
        if (i > 0) coach?.event('arrived');
        // darshan is counted once the devata has gathered into form, if the yatri is still standing before them
        clearTimeout(darshanT);
        if (s.kind === 'devata' && s.devata) darshanT = setTimeout(() => { if (world === w && w.current === i && !document.hidden) { const where = `On the walk through ${W.name}`; yatra.darshan(s.devata, where, true); (s.ring || []).forEach((d) => yatra.darshan(d, where)); } }, 3500); // a ring of guardians is one darshan in full; each guardian is recorded at the smaller measure
      },
      onPit: (i) => { if (yatra.purify(2)) found(); card.innerHTML = panelX + narakaCard(i); card.classList.add('show'); card.scrollTop = 0; },
      // walking away closes the strip and the panel; the next place opens them again
      onLeave: () => { worldUI.at = -1; strip.classList.remove('show'); card.classList.remove('show'); stopNarration(); clearTimeout(darshanT); },
      onReady: () => worldVeil.ready(),
    });
    if (!stage.isConnected) { w.dispose(); return; }
    world = w;
    // a first walk through Bhurloka is guided by Narada (once; it can be skipped)
    if (id === 'bhur' && !tutorialDone()) coach = startTutorial(document.querySelector('.world-ui') || stage, { moved: () => w.moved, speak: speakCoach });
    const sb = document.querySelector('[data-sound]');
    if (sb && w.sound) { sb.hidden = false; sb.setAttribute('aria-pressed', String(w.sound.on)); sb.classList.toggle('on', w.sound.on); }
    const pb = document.querySelector('[data-pilgrim]');
    if (pb && w.pilgrim) { pb.hidden = false; pb.textContent = pilgrimName(w.pilgrim.choice()); wardrobe = createWardrobe(document.querySelector('.world-ui') || stage, w.pilgrim, { camera: w.camera, onKind: (k) => { pb.textContent = pilgrimName(k); } }); }
    if (w.free) {
      const hint = document.querySelector('.world-hint'); if (hint) hint.textContent = t(matchMedia('(pointer: coarse)').matches ? 'Use the stick to walk · drag to look around' : 'W A S D or arrows to walk · Shift to run · drag to look around');
      document.body.classList.add('free-walk');
    }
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

// leaving a focused world for the whole egg: the address forgets the focus, so a reload does not fly back to it
const unfocusHash = () => { if (atHome() && parse().q.get('focus')) history.replaceState(null, '', '#/?explore'); };
// ---- the 3D Brahmanda loads on first visit to the home route, so other pages work even offline ----
function ensureCosmos() {
  if (cosmos) return Promise.resolve(cosmos);
  cosmosLoading ??= import('./scene/cosmos.js').then(({ mountCosmos }) => {
    cosmos = mountCosmos(cosmosEl, { onFocus: (id) => { if (!id) unfocusHash(); const c = document.getElementById('focusCard'); if (!c) return; c.innerHTML = focusCard(id); yatra.decorate(c); c.classList.toggle('show', !!id); document.body.classList.toggle('cosmos-focused', !!id); } });
    // the player may have left home while it loaded: then it waits, still, until they come back
    if (!atHome()) cosmos.setActive(false);
    return cosmos;
  }).catch((err) => {
    console.error(err);
    view.querySelector('.intro')?.insertAdjacentHTML('beforeend', '<p class="note" style="margin-top:14px">The 3D view needs a WebGL browser and an internet connection to load Three.js. Every other page still works.</p>');
  });
  return cosmosLoading;
}

// ---- router ----
// only '#/…' is a route: a plain fragment ('#view', from the skip link) is a place on the page, not a page
const isRoute = (h = location.hash) => !h || h === '#' || h.startsWith('#/');
function parse() {
  const raw = isRoute() ? location.hash.replace(/^#/, '') || '/' : '/';
  const [path, qs] = raw.split('?');
  return { parts: path.split('/').filter(Boolean), q: new URLSearchParams(qs || '') };
}
const atHome = () => !parse().parts[0];
let cosmic = null, titleOff = null;
function render() {
  const { parts, q } = parse();
  const [a, b] = parts;
  const isHome = !a;
  // the bare home route is the game's title screen; #/?explore (or a focused world) is the free Brahmanda
  const titled = isHome && !q.has('explore') && !q.get('focus');
  document.body.classList.toggle('title-on', titled);
  document.body.classList.toggle('select-on', a === 'worlds' || a === 'cards'); // the world select is a game screen too: no site menu
  view.classList.toggle('over-cosmos', isHome);
  cosmosEl.classList.toggle('off', !isHome);
  cosmos?.setActive(isHome);
  // the last view is let go before the next is built, so a page that fails to build cannot leave a world running
  timers.forEach(clearTimeout); timers = []; clearTimeout(darshanT);
  closeLila(true); closeLife();
  // the hum of the Brahmanda plays on the title screen and the free egg, and fades as soon as you leave them
  if (isHome) cosmic ??= createCosmicSound(); else { cosmic?.dispose(); cosmic = null; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  particles?.dispose(); particles = null;
  coach?.dispose(); coach = null; wardrobe?.dispose(); wardrobe = null;
  titleOff?.(); titleOff = null;
  world?.dispose(); world = null; worldUI = null; document.body.classList.remove('free-walk');
  let html;
  try { switch (a) {
    case undefined: html = (titled ? titleView() : '') + cosmosOverlay(); break;
    case 'lokas': html = lokasView(); break;
    case 'loka': html = lokaView(b); break;
    case 'grahas': html = grahasView(); break;
    case 'graha': html = grahaView(b); break;
    case 'devatas': html = devatasView(q.get('group') || 'all'); break;
    case 'devata': html = devataView(b); break;
    case 'bhumandala': html = bhumandalaView(q.get('tab') || 'dvipas'); break;
    case 'kala': html = kalaView(q.get('yuga') || 'kali'); break;
    case 'about': html = aboutView(); break;
    case 'explore': html = worldFor(b) && !yatra.isOpen(b) ? yatra.lockedView(b) : exploreView(b); break;
    case 'yatra': html = yatra.yatraView(); break;
    case 'worlds': html = worldSelectView(); break;
    case 'cards': html = cardsView(); break;
    case 'prashna': html = prashnaView(); break;
    case 'lila': html = lilaView(); break;
    case 'janma': html = janmaView(); break;
    case 'life': html = lifeView(b); break;
    default: html = notFound();
  } } catch (err) { console.error(err); html = notFound(); } // a bad address (an unknown id in it) shows Not found
  const inWorld = (a === 'explore' && !!worldFor(b) && yatra.isOpen(b)) || (a === 'life' && (b === 'live' || b === 'beyond'));
  view.classList.toggle('over-world', inWorld); document.body.classList.toggle('in-world', inWorld);
  // hook for scene/cosmos.js: a world is opening, so the paused Brahmanda may let go of what it holds (a no-op until it offers release)
  if (inWorld) cosmos?.release?.();
  view.innerHTML = html;
  showSpeakButtons();
  if (a === 'devata') mountParticles(b);
  if (inWorld && a === 'explore') mountWorld(b);
  if (a === 'life') mountLife(view, b, q);
  if (a === 'prashna') mountPrashna(view.querySelector('.prashna-page'));
  if (a === 'lila') mountLila(view.querySelector('.lila-page'));
  if (a === 'janma') mountJanma(view.querySelector('.janma-page'));
  if (a === 'cards') mountCards(view.querySelector('.cards-page'));
  if (a === 'yatra') yatra.mountYatra(view.querySelector('.yatra-page'), render);
  if (isHome && !titled) view.querySelector('.cosmos-ui')?.insertAdjacentHTML('beforeend', yatra.welcome());
  if (titled) titleOff = mountTitle(view.querySelector('.title-screen'), { onLang: render, onSound: (on) => cosmic?.setOn(on), onMove: () => cosmic?.tick(), onExplore: () => {
    // lift the title off the Brahmanda already turning behind it, without reloading anything
    titleOff?.(); titleOff = null; // its keyboard menu goes with it
    history.replaceState(null, '', '#/?explore');
    const ts = view.querySelector('.title-screen'); ts?.classList.add('leaving');
    document.body.classList.remove('title-on');
    setTimeout(() => ts?.remove(), 500);
    document.querySelectorAll('[data-nav]').forEach((n) => n.classList.toggle('on', n.dataset.nav === 'cosmos'));
    // the same title card as the Lila journeys: the Brahmanda is the first of the diagram scenes
    titleCard(document.body, { kicker: t('Explore'), title: t('Brahmanda'), sa: 'ब्रह्माण्ड', line: t('The cosmic egg of the Puranas: fourteen worlds strung on the axis of Meru.'), hold: 2800 });
  } });
  trackVisit(a, b);
  yatra.decorate(view);
  document.querySelectorAll('[data-nav]').forEach((n) => n.classList.toggle('on', n.dataset.nav === ({ undefined: 'cosmos', loka: 'lokas', explore: 'lokas', graha: 'grahas', devata: 'devatas', prashna: 'yatra', lila: 'yatra', janma: 'yatra', life: 'life', worlds: 'yatra', cards: 'yatra' }[a] ?? a)));
  // (the page's own heading is still English here: the text watcher translates it a moment later, so it is looked up now)
  document.title = tx((a && b && a !== 'life' ? view.querySelector('h1')?.firstChild?.textContent.trim() : t(titleFor(a, b))) || '') + ' — Lokdharshan';
  if (isHome) {
    // (the route may have changed while the Brahmanda loaded: it starts turning only if home is still the page)
    ensureCosmos().then((c) => { if (!c || !atHome()) return; c.setActive(true); setTimeout(() => yatra.decorate(cosmosEl), 300); /* labels join the DOM on the first rendered frame */ const f = q.get('focus'); if (f) c.focus(f); else if (c.focused) c.reset(); });
  } else {
    scrollTo(0, 0);
    view.focus({ preventScroll: true });
  }
  // on a short screen the world to continue in may sit below the heavens: bring it into view
  if (a === 'worlds') requestAnimationFrame(() => { const n = view.querySelector('.wsel.next'); if (n && n.getBoundingClientRect().bottom > innerHeight) n.scrollIntoView({ block: 'center' }); });
  if (a === 'bhumandala') {
    if (q.get('ring')) selectRing(q.get('ring'), 'land');
    if (q.get('varsha')) selectVarsha(q.get('varsha'));
  }
  closeMenu();
}
// ---- yatra: a few moments on a devata's page records their darshan; staying a while on a world or graha page counts as reading it ----
let timers = [];
function trackVisit(a, b) {
  const d = a === 'devata' ? DEVATAS.find((x) => x.id === b) : a === 'graha' ? DEVATAS.find((x) => x.link === '#/graha/' + b) : null;
  if (d) timers.push(setTimeout(() => yatra.darshan(d.id, 'On their own page'), 3000));
  if ((a === 'loka' && lokaById(b)) || (a === 'graha' && grahaById(b))) timers.push(setTimeout(() => yatra.read(`${a}:${b}`), 8000));
}
const titleFor = (a, b) => ({ undefined: 'Brahmanda', lokas: 'The fourteen lokas', grahas: 'Grahas', devatas: 'Devatas', bhumandala: 'Bhu-mandala', kala: 'Cosmic time', about: 'About', yatra: 'Yatra', worlds: 'Choose a world', cards: 'Darshan cards', prashna: 'Prashna', lila: 'Lila', janma: 'Janma', life: 'Your life' }[a] || (b ? b[0].toUpperCase() + b.slice(1) : a ? 'Not found' : 'Lokdharshan'));
addEventListener('hashchange', () => { if (isRoute()) render(); });
// the skip link moves focus to the page without changing the route (its href stays for a page without script)
document.querySelector('.skip')?.addEventListener('click', (e) => { e.preventDefault(); view.focus(); view.scrollIntoView(); });
// the account (Phase C): a no-op unless js/config.js names a Supabase project; a soul taken up from the account is shown
cloud.init();
addEventListener('soul-adopted', render);
// the browser refused to keep the save (storage full, or private mode): say so once, to guests too
addEventListener('soul-save-failed', () => {
  if (document.querySelector('.save-warn')) return;
  const n = document.createElement('p'); n.className = 'save-warn'; n.setAttribute('role', 'alert');
  n.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:99;max-width:min(92vw,520px);margin:0;padding:10px 14px;border-radius:10px;background:#3a1410;color:#ffd9cf;border:1px solid #a0442f;font:500 14px/1.4 Inter,sans-serif;text-align:center';
  n.textContent = t('This browser could not save your progress. Free some storage or leave private browsing, or it will be lost when the page closes.');
  n.addEventListener('click', () => n.remove()); document.body.appendChild(n);
});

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
  if (e.target.closest('[data-welcomed]')) yatra.dismissWelcome(); // the links still navigate
  if (e.target.closest('[data-wclose]')) { document.getElementById('worldStrip')?.classList.remove('show'); document.getElementById('worldCard')?.classList.remove('show'); stopNarration(); return; }
  if (e.target.closest('[data-wnext]') && worldUI) { const c = document.getElementById('worldCard'); if (c) { c.innerHTML = panelX + yatra.nextCard(worldUI.id); c.classList.add('show'); c.scrollTop = 0; } return; }
  if (e.target.closest('[data-wpanelx]')) { document.getElementById('worldCard')?.classList.remove('show'); return; }
  if (e.target.closest('[data-narrate]')) { setNarrate(!narrateOn()); return; }
  const sb = e.target.closest('[data-sound]');
  if (sb && world?.sound) { const on = !world.sound.on; world.sound.setOn(on); sb.setAttribute('aria-pressed', String(on)); sb.classList.toggle('on', on); return; }
  if (e.target.closest('[data-pilgrim]')) { wardrobe?.open(); return; }
  if (e.target.closest('[data-wread]')) { openPanel(); coach?.event('read'); return; }
  const t = e.target.closest('[data-focus],[data-reset],[data-zoom],[data-filter],[data-tab],[data-ring],[data-varsha],[data-yuga],[data-iast],[data-speak],[data-reform],[data-naraka],[data-pitstep],[data-wpits]');
  if (!t) return;
  if (t.dataset.naraka) world?.pickPit(+t.dataset.naraka);
  else if (t.dataset.pitstep) world?.nextPit(+t.dataset.pitstep);
  else if (t.hasAttribute('data-wpits')) openPanel();
  else if (t.hasAttribute('data-reform')) particles?.reform();
  else if (t.dataset.iast) {
    const p = document.getElementById(t.dataset.iast).querySelector('.iast'), open = p.hidden;
    p.hidden = !open; t.setAttribute('aria-expanded', String(open)); t.classList.toggle('on', open);
  } else if (t.dataset.speak) speak(t);
  else if (t.dataset.focus) ensureCosmos().then((c) => c?.focus(t.dataset.focus));
  else if (t.hasAttribute('data-reset')) { cosmos?.reset(); unfocusHash(); }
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
// the maps' rings, varshas and yugas are role="button" shapes, not <button>s: Enter and Space press them too
view.addEventListener('keydown', (e) => {
  const b = e.target.closest?.('[role="button"]');
  if (!b || b instanceof HTMLButtonElement || b instanceof HTMLAnchorElement || (e.key !== 'Enter' && e.key !== ' ')) return;
  e.preventDefault(); b.dispatchEvent(new MouseEvent('click', { bubbles: true }));
});

// ---- recitation: read the Devanagari aloud with a Sanskrit or Hindi voice when the device has one ----
const voice = () => speechSynthesis.getVoices().find((v) => /^sa/i.test(v.lang)) || speechSynthesis.getVoices().find((v) => /^(hi|mr|ne)/i.test(v.lang));
function showSpeakButtons() { if ('speechSynthesis' in window && voice()) document.querySelectorAll('[data-speak]').forEach((b) => { b.hidden = false; }); }
if ('speechSynthesis' in window) speechSynthesis.addEventListener?.('voiceschanged', showSpeakButtons);
function speak(btn) {
  if (speechSynthesis.speaking) { speechSynthesis.cancel(); if (btn.classList.contains('on')) { btn.classList.remove('on'); btn.textContent = 'Listen'; return; } }
  document.querySelectorAll('[data-speak].on').forEach((b) => { b.classList.remove('on'); b.textContent = 'Listen'; });
  const text = document.getElementById(btn.dataset.speak).querySelector('.dev').textContent.replace(/[॥।०-९]/g, ' ');
  const v = voice(); if (!v) { btn.hidden = true; return; } // the voice went away (voices can change while a page is open)
  const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = 0.78;
  u.onend = () => { btn.classList.remove('on'); btn.textContent = 'Listen'; };
  btn.classList.add('on'); btn.textContent = 'Stop'; speechSynthesis.speak(u);
}

// ---- mobile menu ----
const menuBtn = document.getElementById('menuBtn'), nav = document.querySelector('.nav');
function closeMenu() { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
menuBtn.addEventListener('click', () => { const open = nav.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', String(open)); });

// ---- search (Ctrl/Cmd+K) ----
const dlg = document.getElementById('search'), input = document.getElementById('searchInput'), results = document.getElementById('searchResults');
// the yatra's own pages and games are findable too ("quiz", "game", "progress" and so on)
const INDEX = [...searchIndex(),
  { t: 'Yatra', sa: 'यात्रा', sub: 'Your pilgrimage: punya, ranks, walks and darshans', href: '#/yatra', em: 'lotusFull', k: 'yatra pilgrimage progress punya rank journey save restore' },
  { t: 'Prashna', sa: 'प्रश्न', sub: 'Questions and ordering challenges', href: '#/prashna', em: 'lotusFull', k: 'prashna quiz questions test knowledge order krama' },
  { t: 'Lila', sa: 'लीला', sub: 'Three short journeys in 3D', href: '#/lila', em: 'lotusFull', k: 'lila games play 3d meru dhruva brahmanda' },
  { t: 'Janma', sa: 'जन्म', sub: 'Live one life: karma, Yama’s verdict, rebirth', href: '#/janma', em: 'lotusFull', k: 'janma life karma rebirth samsara yama chitragupta naraka svarga moksha vaikuntha papa punya' },
  { t: 'Meru pradakshina', sa: 'प्रदक्षिणा', sub: 'Lila · circle Mount Meru', href: '#/lila', em: 'lotusFull', k: 'meru pradakshina circle game lamps' },
  { t: 'Dhruva darshan', sa: 'ध्रुव', sub: 'Lila · find the pole star', href: '#/lila', em: 'lotusFull', k: 'dhruva pole star sky game find' },
  { t: 'Build the Brahmanda', sa: 'ब्रह्माण्ड', sub: 'Lila · set the worlds in order', href: '#/lila', em: 'lotusFull', k: 'brahmanda build order worlds game egg' }];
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
  if (document.getElementById('searchBtn').hidden) return; // the library search is off while the game is one story (GAME_PLAN.md 3.9)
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
// a click on the backdrop closes it; one on the dialog's own padding does not (both have the dialog as their target)
dlg.addEventListener('click', (e) => { const r = dlg.getBoundingClientRect(); if (e.target === dlg && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dlg.close(); });

applyLang();
watchText();
render();

// installable as an app: the browser's own offer is held back and given to the title screen's "Install app" button.
// (Never offered once installed: the browser does not fire the event then, and a page opened as the app ignores it.)
const asApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
addEventListener('beforeinstallprompt', (e) => { if (asApp()) return; e.preventDefault(); setInstallPrompt(e); });
addEventListener('appinstalled', () => setInstallPrompt(null));

// offline and faster repeat visits (see sw.js); left off on a local preview so edits always show at once
if ('serviceWorker' in navigator && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch((err) => console.warn('service worker', err)));
}
