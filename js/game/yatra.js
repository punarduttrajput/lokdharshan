// Yatra: the visitor's pilgrimage through the worlds. It remembers which stations they have walked,
// which devatas they have had darshan of, and which pages they have sat with, and gathers punya for each.
// Pages are never locked; the 3D walks open as punya grows (see gate()). Everything lives in this
// browser's localStorage (with a file to save and restore it), and the site works the same when storage is blocked.
import { ALL_REALMS, lokaById } from '../data/lokas.js';
import { DEVATAS, GROUPS, devataById } from '../data/devatas.js';
import { worldFor } from '../data/worlds.js';
import { RIPUS, RIPU_WORLDS, ripuById } from '../data/ripus.js';
import { emblem } from '../art/emblems.js';
import { esc } from '../views/pages.js';
import { featured } from './panchanga.js';
import { t, t as translate } from '../i18n/index.js'; // translate: for toast(), whose argument is named t

const KEY = 'lokdharshan.yatra.v1';
// A darshan met on a walk is worth the full measure; opening a devata's page records the darshan but
// gives little, so the walks cannot be opened by clicking through the Devatas page.
const PUNYA = { station: 5, world: 25, darshan: 10, darshanPage: 2, read: 3, ripu: 8, daily: 10 };
// The narakas are a place of purification, not a sight to collect: their station and pits earn nothing
// and a walk through Pitriloka is complete without them.
const counts = (s) => s.kind !== 'narakas';

// ---- the ascent: punya carries the yatri up through the seven upper worlds ----
export const ASCENT = [
  { id: 'bhur', at: 0, line: 'Every yatra begins on the earth, at the foot of Meru.' },
  { id: 'bhuvar', at: 100, line: 'Between earth and sun, among the siddhas and the winds.' },
  { id: 'svar', at: 250, line: 'In Indra’s heaven, where merit is enjoyed.' },
  { id: 'mahar', at: 450, line: 'Among the great sages, beyond the reach of the fire of dissolution.' },
  { id: 'jana', at: 700, line: 'With the mind-born sons of Brahma.' },
  { id: 'tapa', at: 1000, line: 'In the realm of austerity, home of the Vairajas whom no fire can burn.' },
  { id: 'satya', at: 1300, line: 'At the crown of the egg, in the abode of truth.' },
].map((r) => ({ ...r, loka: lokaById(r.id) }));
export const rankFor = (p) => ASCENT.reduce((r, x) => (p >= x.at ? x : r), ASCENT[0]);

// ---- which walks are open: the higher worlds by punya, the lower ones by descending in order ----
// Only the 3D walks are closed; every page stays readable, since reading is itself how punya is gathered.
const DESCENT = ['bhur', 'atala', 'vitala', 'sutala', 'talatala', 'mahatala', 'rasatala', 'patala', 'ananta', 'garbhodaka'];
export function gate(id) {
  if (id === 'bhur') return null;
  const up = ASCENT.find((x) => x.id === id);
  if (up) return { punya: up.at, why: `${up.loka.name} is reached by merit. It opens when your punya reaches ${up.at}.` };
  const at = (x) => ASCENT.find((r) => r.id === x).at;
  if (id === 'dhruvaloka') return { punya: at('svar'), why: `Dhruva’s star crowns Svarloka. It opens when you rise to Svarloka, at ${at('svar')} punya.` };
  // Vaikuntha is not earned with punya: every world up to Brahma's is a place of return (Gita 8.16). It opens by
  // bhakti: darshan, on the walks, of Vishnu in his forms and of his devotee Dhruva, and the six enemies overcome.
  if (id === 'vaikuntha') return { bhakti: BHAKTI, ripus: true, why: 'Vaikuntha lies beyond the shell of the egg, and no amount of punya reaches it: “From the world of Brahma down, all worlds are places of return; one who reaches Me is not born again” (Gita 8.16). It opens by bhakti: meet Vishnu in his forms and his devotee Dhruva on the walks, and overcome the six inner enemies.' };
  if (id === 'pitriloka') return { walk: 'bhur', why: 'The southern road to Yama’s city begins on the earth. Walk all of Bhurloka first.' };
  const i = DESCENT.indexOf(id);
  if (i > 0) { const above = lokaById(DESCENT[i - 1]); return { walk: above.id, why: `The way down to ${lokaById(id).name} passes through ${above.name}. Walk all of ${above.name} first.` }; }
  return null;
}
const BHAKTI = ['vishnu', 'vamana', 'ananta', 'dhruva'];
const metOnWalk = (id) => !!S.darshan[id]?.walk;
const sixOvercome = () => new Set(Object.keys(S.overcome).map((k) => k.split(':')[1])).size >= RIPUS.length;
// a way once walked stays open, whatever its gate later asks
export const isOpen = (id) => { const g = gate(id); return !g || walkedIn(id).length > 0 || ((g.punya == null || S.punya >= g.punya) && (!g.walk || isWalked(g.walk)) && (!g.bhakti || g.bhakti.every(metOnWalk)) && (!g.ripus || sixOvercome())); };
const openSet = () => new Set(WORLDS.filter((w) => isOpen(w.id)).map((w) => w.id));

// ---- the realms you can walk, and the stations that count in each ----
const WORLDS = ALL_REALMS.map((L) => worldFor(L.id)).filter(Boolean);
const need = (w) => w.stations.filter(counts).map((s) => s.id);
const DARSHAN = DEVATAS; // every being on the Devatas page can be met

// ---- storage ----
const blank = () => ({ walked: {}, darshan: {}, read: {}, known: {}, overcome: {}, punya: 0, papa: 0, yielded: {}, since: new Date().toISOString(), days: { last: null, streak: 0, best: 0 }, daily: {} });
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') return { ...blank(), ...s }; } catch { /* storage blocked or corrupt */ }
  return blank();
}
let S = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* keep going in memory */ } }

// `apply` records the deed; punya is added after it, so a world just completed counts toward what it opens
function gain(n, toasts, apply = () => {}) {
  const before = rankFor(S.punya), was = openSet();
  apply();
  S.punya += n;
  if (n > 0) markDay();
  const after = rankFor(S.punya);
  save();
  toasts.forEach(toast);
  if (after !== before) toast({ rise: true, title: t('You rise to {name}', { name: after.loka.name }), sa: after.loka.sa, text: t(after.line), share: () => riseCard(after) });
  WORLDS.filter((w) => !was.has(w.id) && isOpen(w.id)).forEach((w) => toast({ rise: true, open: w.id, title: t('The way to {name} opens', { name: w.name }), sa: w.sa, text: t('Its path can now be walked in 3D.') }));
}

// ---- events from the app ----
export function walkStation(worldId, i) {
  const W = worldFor(worldId), s = W?.stations[i]; if (!s || !counts(s)) return;
  const done = S.walked[worldId] || [];
  if (done.includes(s.id)) return;
  const now = [...done, s.id], toasts = [], all = need(W).every((id) => now.includes(id));
  let n = PUNYA.station;
  // each station is marked by its lit dot on the path; only a completed path is announced
  if (all) { n += PUNYA.world; toasts.push({ title: t('Yatra of {name} complete', { name: W.name }), sa: W.sa, text: t('Every station on the path walked.'), punya: PUNYA.station + PUNYA.world,
    share: () => ({ kicker: 'I walked all of', title: W.name, sa: W.sa, line: `Every station on the path of ${W.name}, walked in 3D.`, colors: lokaById(worldId)?.colors, stats: cardStats() }) }); }
  gain(n, toasts, () => { S.walked[worldId] = now; });
}
// ---- the days: a streak of days with some punya gathered, and the devata whose day it is ----
// The streak is only ever shown going up: a day missed starts it again quietly, with no message.
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d); };
function markDay() {
  const D = S.days ||= { last: null, streak: 0, best: 0 }, today = dayKey();
  if (D.last === today) return;
  D.streak = D.last === yesterday() ? D.streak + 1 : 1; D.best = Math.max(D.best || 0, D.streak); D.last = today;
}
export const streak = () => { const D = S.days || {}; return D.last === dayKey() || D.last === yesterday() ? D.streak : 0; };
export const today = () => { const f = featured(new Date(), DEVATAS.filter((d) => d.id !== 'dikpalas').map((d) => d.id)); return { ...f, devata: devataById(f.id), done: (S.daily || {})[dayKey()] === f.id }; };
// the devata whose day it is, met on a walk or on their page: once a day, a bonus on top of any darshan
function dailyDarshan(id) {
  const T = today(); if (T.id !== id || T.done) return;
  gain(PUNYA.daily, [{ title: t('Today’s darshan: {name}', { name: T.devata.name }), sa: T.devata.sa, text: t(T.whyKey, T.whyVars), punya: PUNYA.daily, em: T.devata.emblem }], () => { (S.daily ||= {})[dayKey()] = id; });
}

export function darshan(id, where, onWalk = false) {
  const d = devataById(id); if (!d) return;
  dailyDarshan(id);
  const had = S.darshan[id];
  if (had && (had.walk || !onWalk)) return;
  // meeting on a walk someone first seen on their page tops the darshan up to its full measure
  const n = onWalk ? PUNYA.darshan - (had ? PUNYA.darshanPage : 0) : PUNYA.darshanPage;
  gain(n, [{ quiet: !onWalk, title: t('Darshan of {name}', { name: d.name }), sa: d.sa, text: onWalk ? d.role : '', punya: n, em: d.emblem }],
    () => { S.darshan[id] = { at: had?.at || new Date().toISOString(), where: onWalk ? where : had?.where || where, walk: onWalk }; });
}
// an inner enemy dissolved on a walk: punya the first time in each world, and its virtue kept in the album
// (the enemies wait again on every walk: they return, as they do)
export function overcome(worldId, ripuId) {
  const r = ripuById(ripuId), key = `${worldId}:${ripuId}`; if (!r) return;
  if (S.overcome[key]) { toast({ quiet: true, title: t('{name} dissolved again', { name: r.name }), sa: r.sa, text: `${r.virtue}: ${t(r.virtueMeaning)}` }); return; }
  const firstHere = !Object.keys(S.overcome).some((k) => k.endsWith(':' + ripuId));
  gain(PUNYA.ripu, [{ title: t('{name} dissolved · {virtue}', { name: r.name, virtue: r.virtue }), sa: r.virtueSa, text: t('{meaning} overcome by {virtue}.', { meaning: r.meaning, virtue: r.virtueMeaning }), punya: PUNYA.ripu }],
    () => { S.overcome[key] = new Date().toISOString(); });
  // the last of the six, met for the first time anywhere: a moment worth sharing
  if (firstHere && summary().enemies === RIPUS.length) toast({ rise: true, title: t('All six enemies dissolved'), sa: 'षड्रिपु', text: t('Each one overcome by its own virtue.'), share: enemiesCard });
}
// ---- papa: Chitragupta's book keeps both columns ----
// Giving way to an enemy on a walk (struck by anger, walking into a false form, pushing against pride, turning away
// from one undissolved) writes a little papa. It never takes punya or rank away. The narakas of Pitriloka purify it:
// each pit stood beside clears some (they are a place of purification, not of punishment).
export const papa = () => S.papa || 0;
export const yieldedTo = () => ({ ...(S.yielded || {}) });
export function yieldTo(ripuId) {
  S.papa = (S.papa || 0) + 1; (S.yielded ||= {})[ripuId] = (S.yielded[ripuId] || 0) + 1; save();
}
export function purify(n = 2) {
  const had = S.papa || 0; if (!had) return 0;
  S.papa = Math.max(0, had - n); save();
  toast({ quiet: !!S.papa, title: S.papa ? t('Papa purified: {n} left', { n: S.papa }) : t('All papa purified'), sa: 'पाप', text: S.papa ? t('Each naraka you stand beside clears a little more.') : t('Chitragupta’s book holds only punya now.') });
  return had - S.papa;
}
// ---- cards to share: drawn by shareCard.js from these few words and numbers ----
const cardStats = () => { const s = summary(); return [[S.punya, t('punya')], [`${s.worlds}/${s.worldsTotal}`, t('worlds walked')], [`${s.met}/${s.metTotal}`, t('darshans')]]; };
const riseCard = (r) => ({ kicker: t('I rose to'), title: r.loka.name, sa: r.loka.sa, line: t(r.line), colors: r.loka.colors, stats: cardStats() });
const enemiesCard = () => ({ kicker: t('I dissolved'), title: t('All six enemies'), sa: 'षड्रिपु', line: t('{list}: each overcome by its own virtue.', { list: RIPUS.map((x) => x.name).join(', ') }), colors: ['#FFE7A8', '#C0662A'], stats: cardStats() });
export const yatraCard = () => ({ ...riseCard(rankFor(S.punya)), kicker: t('On my yatra I dwell in') });
async function share(card, btn) {
  const { shareCard } = await import('./shareCard.js');
  if (btn) { btn.disabled = true; btn.textContent = t('Drawing…'); }
  const how = await shareCard(card).catch(() => 'failed');
  if (btn) { btn.disabled = false; btn.textContent = t(how === 'saved' ? 'Saved ✓' : how === 'failed' ? 'Could not draw' : 'Share ›'); }
  return how;
}
export const darshanOf = (id) => S.darshan[id] || null;
export const overcomeIn =(worldId) => Object.keys(S.overcome).filter((k) => k.startsWith(worldId + ':')).map((k) => k.slice(worldId.length + 1));
// sitting with a page adds a little punya quietly; no announcement interrupts the reading
export function read(key) {
  if (S.read[key]) return;
  gain(PUNYA.read, [], () => { S.read[key] = new Date().toISOString(); });
}
export const started = () => Object.keys(S.overcome || {}).length + Object.keys(S.walked).length + Object.keys(S.darshan).length + Object.keys(S.read).length + Object.keys(S.known).length > 0;
// Prashna answers and orderings: punya the first time only, shown inside the quiz rather than as a toast
export const knows = (key) => !!S.known[key];
export function learn(key, n) {
  if (S.known[key]) return false;
  gain(n, [], () => { S.known[key] = new Date().toISOString(); });
  return true;
}
export const tabs = (on) => `<nav class="ytabs" aria-label="Yatra">${[['yatra', 'Your yatra'], ['prashna', 'Prashna'], ['lila', 'Lila'], ['janma', 'Janma']].map(([id, t]) => `<a href="#/${id}" class="${id === on ? 'on' : ''}"${id === on ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
export const walkedIn = (worldId) => S.walked[worldId] || [];
export const isWalked = (worldId) => { const W = worldFor(worldId); return !!W && need(W).every((id) => walkedIn(worldId).includes(id)); };

// ---- toasts: a small lamp in the corner, gone in a few seconds ----
let tray;
function toast(t) {
  const tr = (s) => translate(s);
  if (!tray) { tray = document.createElement('div'); tray.className = 'yatra-toasts'; tray.setAttribute('aria-live', 'polite'); document.body.appendChild(tray); }
  // a notice, not a link: a stray tap must never pull the reader away; only a newly opened way offers a button
  const el = document.createElement('div');
  el.className = 'yatra-toast' + (t.quiet ? ' quiet' : '') + (t.rise ? ' rise' : '');
  el.innerHTML = `<span class="yt-icon">${t.em ? emblem(t.em) : diya}</span><span class="yt-body"><b>${esc(t.title)}${t.sa ? ` <span class="sa">${t.sa}</span>` : ''}</b>${t.text ? `<small>${esc(t.text)}</small>` : ''}${t.open ? `<a class="yt-go" href="#/explore/${t.open}">${tr('Walk now ›')}</a>` : ''}${t.share ? `<button class="yt-go yt-share" type="button">${tr('Share ›')}</button>` : ''}</span>${t.punya ? `<span class="yt-punya">+${t.punya}<small>${tr('punya')}</small></span>` : ''}`;
  if (t.share) el.querySelector('.yt-share').onclick = (e) => { clearTimeout(el._gone); share(t.share(), e.currentTarget).then(() => { el._gone = setTimeout(leave, 2500); }); };
  tray.appendChild(el);
  while (tray.children.length > 3) tray.firstChild.remove();
  requestAnimationFrame(() => el.classList.add('in'));
  const leave = () => { el.classList.remove('in'); setTimeout(() => el.remove(), 500); };
  el._gone = setTimeout(leave, t.quiet ? 2400 : t.open || t.share ? 9000 : 4800);
}
const diya = `<svg viewBox="0 0 64 64" aria-hidden="true"><path class="flame" d="M32 8c6 9 8 14 8 19a8 8 0 0 1-16 0c0-5 2-10 8-19z"/><path class="bowl" d="M8 38h48c-2 10-11 16-24 16S10 48 8 38z"/></svg>`;

// ---- marks on the existing pages: a lit lamp where you have walked, a seal where you have had darshan ----
export function decorate(root = document) {
  root.querySelectorAll('.tier[href^="#/loka/"]').forEach((a) => {
    const id = a.getAttribute('href').slice(7), W = worldFor(id); if (!W) return;
    const n = need(W).length, k = walkedIn(id).length;
    a.querySelector('.yatra-mark')?.remove();
    if (!isOpen(id)) a.insertAdjacentHTML('beforeend', `<span class="yatra-mark closed" title="Walk not yet open">${lockIcon}</span>`);
    else if (k) a.insertAdjacentHTML('beforeend', `<span class="yatra-mark ${k === n ? 'lit' : ''}" title="${k === n ? 'Yatra complete' : `${k} of ${n} stations walked`}">${diya}${k === n ? '' : `<small>${k}/${n}</small>`}</span>`);
  });
  root.querySelectorAll('.cosmos-label[data-id]').forEach((b) => b.classList.toggle('walked', isWalked(b.dataset.id)));
  // buttons into a closed walk still lead to it (it explains itself), but say they are closed
  root.querySelectorAll('a.btn[href^="#/explore/"]').forEach((a) => {
    const shut = !isOpen(a.getAttribute('href').slice(10));
    a.classList.toggle('locked', shut);
    if (shut && !a.querySelector('.lk')) a.insertAdjacentHTML('afterbegin', `<span class="lk">${lockIcon}</span>`);
    if (!shut) a.querySelector('.lk')?.remove();
  });
  // a first visit to the list of worlds explains the locks before the reader meets them
  const tower = root.querySelector('.tower');
  if (tower && !started() && !root.querySelector('.yatra-nudge')) tower.insertAdjacentHTML('beforebegin', `<aside class="yatra-nudge"><span class="yt-icon">${diya}</span><div><b>Every page is open to read.</b> The 3D walks open as you go: begin on our own Bhurloka, then descend through the lower worlds, while punya lifts you toward the higher ones.</div><a class="btn gold" href="#/explore/bhur">Walk through Bhurloka</a></aside>`);
  root.querySelectorAll('a.devata-card').forEach((a) => {
    const d = DEVATAS.find((x) => (x.link || '#/devata/' + x.id) === a.getAttribute('href'));
    a.classList.toggle('met', !!(d && S.darshan[d.id]));
  });
}

// ---- where the yatri stands, for the title screen: rank, progress, and the walk to continue ----
export function summary() {
  const r = rankFor(S.punya), i = ASCENT.indexOf(r), next = ASCENT[i + 1];
  const count = (w) => walkedIn(w.id).filter((id) => need(w).includes(id)).length;
  // continue: a walk begun but not finished, else the first open world not yet walked, else Bhurloka
  const open = WORLDS.filter((w) => isOpen(w.id) && !isWalked(w.id));
  const go = open.find((w) => count(w) > 0) || open[0];
  // every open walk done: point to the nearest closed world and what opens it
  const shut = go ? null : WORLDS.find((w) => !isOpen(w.id));
  return {
    started: started(), punya: S.punya, rank: r.loka, line: r.line, next: next?.loka || null, toNext: next ? next.at - S.punya : 0,
    pct: next ? Math.round(((S.punya - r.at) / (next.at - r.at)) * 100) : 100,
    worlds: WORLDS.filter((w) => isWalked(w.id)).length, worldsTotal: WORLDS.length,
    met: DARSHAN.filter((d) => S.darshan[d.id]).length, metTotal: DARSHAN.length,
    enemies: new Set(Object.keys(S.overcome).map((k) => k.split(':')[1])).size, enemiesTotal: RIPUS.length,
    go: go && { id: go.id, name: go.name, sa: go.sa, k: count(go), n: need(go).length, color: lokaById(go.id)?.colors[0] },
    shut: shut && { id: shut.id, name: shut.name, sa: shut.sa, why: gate(shut.id).why },
  };
}

// ---- one world's standing, for the world select: stations walked, open or closed, and what opens it ----
export function worldState(id) {
  const W = worldFor(id); if (!W) return null;
  const n = need(W).length, k = walkedIn(id).filter((s) => need(W).includes(s)).length, open = isOpen(id), g = gate(id);
  const state = !open ? (g.bhakti ? t('Opens by bhakti') : g.walk && !isWalked(g.walk) ? t('Walk {name} first', { name: worldFor(g.walk).name }) : t('Opens at {n} punya', { n: g.punya })) : t(k === n ? 'Complete' : k ? '{k} of {n} found' : 'Open', { k, n });
  return { id, name: W.name, sa: W.sa, n, k, open, done: open && k === n, state, enemies: overcomeIn(id).length };
}

// ---- the Yatra page (#/yatra) ----
export function yatraView() {
  const r = rankFor(S.punya), i = ASCENT.indexOf(r), next = ASCENT[i + 1];
  const pct = next ? Math.round(((S.punya - r.at) / (next.at - r.at)) * 100) : 100;
  const stations = WORLDS.reduce((n, w) => n + need(w).length, 0), walked = WORLDS.reduce((n, w) => n + walkedIn(w.id).filter((id) => need(w).includes(id)).length, 0);
  const complete = WORLDS.filter((w) => isWalked(w.id)).length, met = DARSHAN.filter((d) => S.darshan[d.id]).length;

  const ladder = [...ASCENT].reverse().map((x) => `<li class="${x === r ? 'here' : S.punya >= x.at ? 'past' : ''}" style="--c:${x.loka.colors[0]}"><i></i><span><b>${esc(x.loka.name)}</b> <span class="sa">${x.loka.sa}</span></span><small>${x.at} punya</small></li>`).join('');
  const world = (w) => { const n = need(w).length, k = walkedIn(w.id).filter((id) => need(w).includes(id)).length, L = lokaById(w.id), open = isOpen(w.id), g = gate(w.id);
    const state = !open ? (g.bhakti ? 'Opens by bhakti' : g.walk && !isWalked(g.walk) ? `Opens after ${worldFor(g.walk).name}` : `Opens at ${g.punya} punya`) : k === n ? 'Complete' : k ? `${k} of ${n} stations` : 'Open · not yet walked';
    return `<a class="yw ${k === n ? 'lit' : ''} ${open ? '' : 'closed'}" href="#/explore/${w.id}" style="--c:${L.colors[0]}"><span class="yw-name">${open ? '' : `<span class="lk">${lockIcon}</span>`}${esc(w.name)} <span class="sa">${w.sa}</span></span><span class="yw-bar"><i style="width:${(k / n) * 100}%"></i></span><small>${state}</small></a>`; };
  const seal = (d) => { const m = S.darshan[d.id], home = d.abode.map(lokaById).find(Boolean);
    return `<a class="seal-card ${m ? 'met' : ''}" href="${d.link || '#/devata/' + d.id}" title="${m ? `Darshan on ${new Date(m.at).toLocaleDateString()}` : `Not yet met${home ? ` · dwells in ${home.name}` : ''}`}">${emblem(d.emblem)}<b>${esc(d.name)}</b><span class="sa">${d.sa}</span><small>${m ? esc(m.where) : home ? `In ${esc(home.name)}` : 'Not yet met'}</small></a>`; };
  const groups = Object.entries(GROUPS).map(([g, name]) => { const ds = DARSHAN.filter((d) => d.group === g); return ds.length ? `<h3 class="album-h">${esc(name)} <small>${ds.filter((d) => S.darshan[d.id]).length} / ${ds.length}</small></h3><div class="album">${ds.map(seal).join('')}</div>` : ''; }).join('');

  return `<div class="page fade-in yatra-page">
    ${tabs('yatra')}
    <header class="page-head"><p class="kicker">Loka yatra · your pilgrimage</p><h1>Yatra</h1>
      <p>Each station you walk, each devata you meet and each world you sit with adds to your punya. As the Puranas say, the higher worlds are reached by merit: their paths open as your punya grows. The lower worlds are reached by descending, one beneath another. Every page can still be read at any time.</p>
      <p class="yatra-store">Your yatra is kept in this browser only. <button class="linkish" data-ysave>Save a copy</button> to keep it safe or carry it to another device, and <button class="linkish" data-yload>restore</button> it there.<input type="file" accept="application/json,.json" data-yfile hidden></p></header>
    <div class="yatra-top">
      <section class="yatra-rank" style="--c:${r.loka.colors[0]}">
        <p class="kicker">You dwell in</p><div class="sa">${r.loka.sa}</div><h2>${esc(r.loka.name)}</h2><p class="muted">${esc(r.line)}</p>
        <div class="yr-punya"><b>${S.punya}</b> punya</div>
        ${next ? `<div class="yr-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Toward ${esc(next.loka.name)}"><i style="width:${pct}%"></i></div><small class="muted">${next.at - S.punya} more to rise to ${esc(next.loka.name)}</small>` : '<small class="muted">You have reached the summit of the egg.</small>'}
        <div class="yr-stats"><div><b>${complete}<small>/${WORLDS.length}</small></b>worlds walked</div><div><b>${walked}<small>/${stations}</small></b>stations</div><div><b>${met}<small>/${DARSHAN.length}</small></b>darshans</div></div>
        ${started() ? `<button class="btn yr-share" data-yshare type="button">Share your yatra</button>` : ''}
      </section>
      <ol class="ascent" aria-label="The seven upper worlds">${ladder}</ol>
    </div>
    ${started() ? '' : `<div class="yatra-begin"><p>Your yatra has not begun. Start where the Puranas start, on the earth, and walk upward.</p><div class="row"><a class="btn gold" href="#/explore/bhur">Walk through Bhurloka</a><a class="btn" href="#/?explore">Open the Brahmanda</a></div></div>`}
    <section><h2>The worlds</h2><p class="muted">Walk every station of a world in 3D to light its lamp on the Brahmanda.</p><div class="yatra-worlds">${WORLDS.map(world).join('')}</div></section>
    <section><h2>The six enemies</h2><p class="muted">Met on the walks, between the places of a world. Each is dissolved by its own virtue, as Narada teaches in the Bhagavata (7.15).</p>
      <div class="ripu-album">${RIPUS.map((r) => { const won = Object.keys(S.overcome).find((k) => k.endsWith(':' + r.id));
        return `<div class="ripu-card ${won ? 'won' : ''}" style="--rc:${r.color}"><b>${esc(r.name)} <span class="sa">${r.sa}</span></b><small>${esc(r.meaning)}</small>
          <span class="rv">${won ? `${esc(r.virtue)} <span class="sa">${r.virtueSa}</span>` : 'Not yet met'}</span><small>${won ? `${esc(r.virtueMeaning)} · in ${esc(worldFor(won.split(':')[0])?.name || '')}` : esc(r.source)}</small></div>`; }).join('')}</div></section>
    <section class="chitragupta"><h2>Chitragupta’s book <span class="sa">चित्रगुप्त</span></h2>
      <p class="muted">Yama’s scribe keeps both columns. Giving way to an enemy on a walk writes a little papa; it never takes punya away. The narakas of Pitriloka purify it: each pit you stand beside clears some.</p>
      <div class="cg-cols"><div><b>${S.punya}</b>punya</div><div class="${S.papa ? 'owed' : ''}"><b>${S.papa || 0}</b>papa</div></div>
      ${S.papa ? `<p class="muted">Given way to: ${Object.entries(S.yielded || {}).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${esc(ripuById(id)?.name || id)} (${n})`).join(', ')}.</p>${isOpen('pitriloka') ? '<div class="row"><a class="btn gold" href="#/explore/pitriloka">Walk to the narakas</a></div>' : '<p class="muted">Pitriloka opens once all of Bhurloka is walked.</p>'}` : ''}
      <p class="muted"><a href="#/janma">Janma</a>: live one life, and see where the book sends you.</p></section>
    <section><h2>Darshan</h2><p class="muted">Each devata you meet, on a walk or on their own page, is remembered here.</p>${groups}</section>
    <section class="yatra-reset"><p class="muted">Your yatra is kept only in this browser${S.since ? `, since ${new Date(S.since).toLocaleDateString()}` : ''}.</p>
      <div class="row" data-yreset-row><button class="btn" data-ysave>Save a copy</button><button class="btn" data-yload>Restore from a copy</button><button class="btn" data-yreset>Begin again</button></div>
      <div class="row yreset-confirm" hidden><span>Clear all punya, walks and darshans in this browser?</span><button class="btn gold" data-yreset-yes>Yes, begin again</button><button class="btn" data-yreset-no>Keep my yatra</button></div>
      <p class="yatra-msg muted" aria-live="polite"></p></section>
  </div>`;
}
// ---- a closed walk (#/explore/:id before it opens): why it is closed, how near you are, and where to go instead ----
export function lockedView(id) {
  const W = worldFor(id), L = lokaById(id), g = gate(id);
  const reqs = [];
  if (g.punya != null) reqs.push({ done: S.punya >= g.punya, label: `${g.punya} punya`, have: `${Math.min(S.punya, g.punya)} / ${g.punya}`, pct: Math.min(100, (S.punya / g.punya) * 100) });
  if (g.walk) { const R = worldFor(g.walk), n = need(R).length, k = walkedIn(g.walk).filter((x) => need(R).includes(x)).length;
    reqs.push({ done: k === n, label: `Walk all of ${R.name}`, have: `${k} / ${n} stations`, pct: (k / n) * 100, go: isOpen(g.walk) && k < n ? g.walk : null }); }
  // bhakti: each devata met on a walk, with the world where they are met
  if (g.bhakti) g.bhakti.forEach((d) => { const D = devataById(d), w = D.abode.find((a) => worldFor(a)?.stations.some((s) => s.devata === d)) || D.abode[0];
    reqs.push({ done: metOnWalk(d), label: `Darshan of ${D.name} on a walk`, have: metOnWalk(d) ? 'Met' : `In ${worldFor(w)?.name || lokaById(w)?.name}`, pct: metOnWalk(d) ? 100 : 0, go: !metOnWalk(d) && isOpen(w) && worldFor(w) ? w : null }); });
  if (g.ripus) { const k = new Set(Object.keys(S.overcome).map((x) => x.split(':')[1])).size;
    reqs.push({ done: k >= RIPUS.length, label: 'Overcome the six inner enemies', have: `${k} / ${RIPUS.length}`, pct: (k / RIPUS.length) * 100 }); }
  const next = WORLDS.filter((w) => isOpen(w.id) && !isWalked(w.id)).slice(0, 3);
  return `<div class="page fade-in locked-page" style="--c:${L.colors[0]}">
    <div class="crumbs"><a href="#/lokas">Lokas</a> / <a href="#/loka/${id}">${esc(L.name)}</a></div>
    <div class="locked-hero"><span class="lock-seal">${lockIcon}</span>
      <div><p class="kicker">Loka yatra · the path is not yet open</p><div class="sa">${W.sa}</div><h1>${esc(W.name)}</h1><p class="lead">${esc(g.why)}</p></div></div>
    <ul class="lock-reqs">${reqs.map((r) => `<li class="${r.done ? 'done' : ''}"><b>${r.done ? '✦' : '○'} ${esc(r.label)}</b><span class="yr-bar"><i style="width:${r.pct}%"></i></span><small>${esc(r.have)}</small>${r.go ? `<a class="btn gold" href="#/explore/${r.go}">Walk through ${esc(worldFor(r.go).name)}</a>` : ''}</li>`).join('')}</ul>
    <section><h2>Gathering punya</h2><ul class="list">
      <li>Walk a station in an open world: ${PUNYA.station}, and ${PUNYA.world} more for completing its path.</li>
      <li>Have darshan of a devata on a walk: ${PUNYA.darshan} (opening their page records the darshan: ${PUNYA.darshanPage}).</li>
      <li>Sit with a world or graha page for a few moments: ${PUNYA.read}.</li>
      <li>Dissolve one of the six inner enemies met on a walk: ${PUNYA.ripu}.</li>
      <li>Answer questions in <a href="#/prashna">Prashna</a>, or put the worlds and grahas in order.</li>
      <li>Complete a journey in <a href="#/lila">Lila</a>: circle Meru, find Dhruva, rebuild the Brahmanda.</li></ul>
      ${next.length ? `<div class="row">${next.map((w) => `<a class="btn" href="#/explore/${w.id}">Walk through ${esc(w.name)}</a>`).join('')}</div>` : ''}</section>
    <div class="row"><a class="btn gold" href="#/loka/${id}">Read about ${esc(L.name)}</a><a class="btn" href="#/yatra">Your yatra</a></div>
  </div>`;
}
// ---- inside a world whose path is fully walked: where the yatra goes from here ----
// The worlds this walk has just opened come first, then any other open world not yet walked; then how far
// the next rise is, and the ways punya can be gathered toward it.
export function nextCard(id) {
  const W = worldFor(id), opened = (w) => gate(w.id)?.walk === id;
  const go = WORLDS.filter((w) => w.id !== id && isOpen(w.id) && !isWalked(w.id)).sort((a, b) => opened(b) - opened(a)).slice(0, 3);
  const up = ASCENT.find((r) => r.at > S.punya), shut = !go.length && WORLDS.find((w) => !isOpen(w.id));
  const left = (RIPU_WORLDS[id]?.length || 0) - overcomeIn(id).length, T = today();
  const ways = [
    left > 0 && `<li>${t('{n} inner enemies still wait along this path: walk it again to meet them', { n: left })} (+${PUNYA.ripu} ${t('each')})</li>`,
    !T.done && `<li><a href="#/devata/${T.id}">${t('Today’s devata')}: ${esc(t(T.devata.name))}</a> (+${PUNYA.daily})</li>`,
    `<li><a href="#/lila">${t('Lila')}</a>: ${t('circle Meru, find Dhruva, rebuild the Brahmanda')}</li>`,
    `<li><a href="#/prashna">${t('Prashna')}</a>: ${t('answer questions on the worlds')}</li>`,
  ].filter(Boolean);
  return `<div class="world-next" style="--c:${lokaById(id)?.colors[0] || 'var(--gold)'}">
    <p class="kicker">${t('Yatra of {name} complete', { name: W.name })}</p>
    <h2>${t('What next?')}</h2>
    ${go.length ? `<ul class="wn-go">${go.map((w) => `<li><a href="#/explore/${w.id}" style="--c:${lokaById(w.id)?.colors[0]}"><span class="sa">${w.sa}</span><b>${t('Walk through {name}', { name: w.name })} ›</b><small>${opened(w) ? t('Opened by your walk here') : t('Open, not yet walked')}</small></a></li>`).join('')}</ul>`
      : shut ? `<p>${esc(t(gate(shut.id).why))}</p>` : `<p>${t('Every world of the Brahmanda has been walked. Return for each day’s devata, and for the enemies still waiting on the paths.')}</p>`}
    ${up ? `<div class="wn-rise"><span>${t('Rise to {name}', { name: up.loka.name })}</span><span class="yr-bar"><i style="width:${Math.min(100, (S.punya / up.at) * 100)}%"></i></span><small>${t('{k} / {n} punya', { k: S.punya, n: up.at })}</small></div>` : ''}
    <p class="wn-sub">${t('Ways to gather punya')}</p><ul class="wn-ways">${ways.join('')}</ul>
    <div class="row"><a class="btn" href="#/worlds">${t('All worlds')}</a><a class="btn" href="#/yatra">${t('Your yatra')}</a></div>
  </div>`;
}
const lockIcon = `<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><rect x="14" y="28" width="36" height="26" rx="5"/><path d="M22 28v-7a10 10 0 0 1 20 0v7"/><circle cx="32" cy="40" r="3"/><path d="M32 43v5"/></svg>`;

// ---- the Yatra page's own buttons: save a copy, restore one, begin again (asked inline, not with a browser dialog) ----
export function mountYatra(root, rerender) {
  if (!root) return;
  const $ = (s) => root.querySelector(s), msg = (t) => { const m = $('.yatra-msg'); if (m) m.textContent = t; };
  const file = $('[data-yfile]');
  root.addEventListener('click', (e) => {
    const sh = e.target.closest('[data-yshare]');
    if (sh) { msg(t('Drawing…')); share(yatraCard()).then((how) => msg(t({ shared: 'Your yatra card was shared.', saved: 'Your yatra card was saved to your downloads.', cancelled: '', failed: 'The card could not be drawn in this browser.' }[how]))); return; }
    const t = e.target.closest('[data-ysave],[data-yload],[data-yreset],[data-yreset-yes],[data-yreset-no]'); if (!t) return;
    if (t.hasAttribute('data-ysave')) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'lokdharshan', kind: 'yatra', version: 1, saved: new Date().toISOString(), yatra: S }, null, 1)], { type: 'application/json' }));
      a.download = `lokdharshan-yatra-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      msg('A copy of your yatra has been saved to your downloads.');
    } else if (t.hasAttribute('data-yload')) file.click();
    else if (t.hasAttribute('data-yreset')) { $('[data-yreset-row]').hidden = true; $('.yreset-confirm').hidden = false; $('[data-yreset-no]').focus(); }
    else if (t.hasAttribute('data-yreset-no')) { $('[data-yreset-row]').hidden = false; $('.yreset-confirm').hidden = true; }
    else if (t.hasAttribute('data-yreset-yes')) { S = blank(); save(); rerender(); }
  });
  file.addEventListener('change', async () => {
    const f = file.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text()), y = j?.yatra;
      const obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
      if (j?.app !== 'lokdharshan' || !obj(y) || typeof y.punya !== 'number' || y.punya < 0 || !obj(y.walked) || !obj(y.darshan)) throw new Error('not a yatra');
      S = { ...blank(), ...y, read: obj(y.read) ? y.read : {}, known: obj(y.known) ? y.known : {}, overcome: obj(y.overcome) ? y.overcome : {} }; save(); rerender();
    } catch { msg('That file is not a saved Lokdharshan yatra.'); }
    file.value = '';
  });
}

// ---- a first visit to the Brahmanda: what the yatra is and where to begin ----
const WELCOMED = 'lokdharshan.welcomed';
export function welcome() {
  try { if (localStorage.getItem(WELCOMED) || started()) return ''; } catch { return ''; }
  return `<aside class="yatra-welcome" aria-label="Welcome">
    <p class="kicker">Welcome, yatri</p><h2>Begin a pilgrimage through the worlds</h2>
    <p>Read any page freely. Or walk the worlds in 3D: start on our own Bhurloka, descend through the lower worlds, and gather punya to rise toward Satyaloka.</p>
    <div class="row"><a class="btn gold" href="#/explore/bhur" data-welcomed>Walk through Bhurloka</a><a class="btn" href="#/yatra" data-welcomed>How the yatra works</a><button class="btn" data-welcomed>Just look around</button></div></aside>`;
}
export function dismissWelcome() { try { localStorage.setItem(WELCOMED, '1'); } catch { /* fine */ } document.querySelector('.yatra-welcome')?.remove(); }
