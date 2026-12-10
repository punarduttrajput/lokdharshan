// The story game (GAME_PLAN.md, Phase A): one soul, born again and again into Bhurloka.
//   #/life        the janma: who you were, where you are born now
//   #/life/live   the life itself, in Bhurloka: missions, life events, monsters, the inner enemies, prana and age
//   #/life/court  after death: Yama's messengers, the Vaitarani, Chitragupta reading the real ledger, the verdict,
//                 then Svarga (spend punya on boons until it runs out), a naraka (purify), or an ending of no return
import { esc } from '../views/pages.js';
import { worldFor, NARAKAS } from '../data/worlds.js';
import { devataById } from '../data/devatas.js';
import { ripuById } from '../data/ripus.js';
import { SITUATIONS, LAST, ENDINGS } from '../data/janma.js';
import { stationCard, stationStrip } from '../views/worldView.js';
import * as soul from './soul.js';
import { verdict, worstWrong, samskaraOf, BOONS } from './karma.js';
import * as cloud from './cloud.js';
import { lifeSystem } from './system.js';
import { LORE } from './animals.js';
import { SIDDHIS, siddhiById, TEJAS_MAX } from './siddhi.js';

const art = (id) => `img/devatas/art/${id}.webp`;
const sky = (id) => `url("${new URL(`img/sky/${id}.webp`, document.baseURI)}")`;
const HOUR_TOAST = {
  dusk: ['Sandhya: the sun is setting', 'The hour for the evening lamp and prayer'],
  night: ['Night falls', 'Bhutas roam in the dark, and see further. Keep your flame close'],
  dawn: ['Brahma muhurta', 'The bhutas fade. Darshan in this hour bears more fruit'],
  day: ['The sun rises', 'A new day in Bhurloka'],
};
const STAGE_SIT ={ balya: 'child', yauvana: 'youth', grihastha: 'house', vanaprastha: 'elder' };

// ---- the missions of a life in Bhurloka (Phase A): each is checked against the life's own record ----
const seen = (L, k) => !!L.seen[k];
export const MISSIONS = [
  { id: 'earth', title: 'Bow to the Earth', text: 'Have darshan of Bhumi Devi, who carries every life.', station: 'bhumi', done: (L) => seen(L, 'd:bhumi') },
  { id: 'lords', title: 'Vishnu and Shiva', text: 'Have darshan of the preserver and of the lord of yoga.', station: 'vishnu', done: (L) => seen(L, 'd:vishnu') && seen(L, 'd:shiva') },
  { id: 'village', title: 'The raid on the village', text: 'Rakshasas raid the village of huts. Go there and protect its people.', station: 'dwellers', done: (L) => L.missions.village === 'done' },
  { id: 'guest', title: 'A guest at the door', text: 'Once the village is safe, a stranger will come to your door, starving.', station: 'dwellers', done: (L) => seen(L, 's:guest') },
  { id: 'guardians', title: 'The eight guardians', text: 'Stand before the Ashta Dikpalas, the guardians of the directions.', station: 'dikpalas', done: (L) => seen(L, 'd:dikpalas') },
  { id: 'enemies', title: 'The enemies within', text: 'Overcome three of the six inner enemies that wait on the path.', done: (L) => L.ledger.filter((e) => e.type === 'overcome').length >= 3 },
  // Phase B: tapas, and each siddhi put to its use
  { id: 'tapas', title: 'Tapas', text: 'Sit in tapas at Shiva’s shrine, undisturbed, until the first siddhi comes.', station: 'shiva', done: (L) => (L.tapas || 0) >= SIDDHIS[0].need },
  { id: 'water', title: 'Light as air', text: 'With laghima, walk upon the waters of a river.', after: 'laghima', done: (L) => L.missions.water === 'done' },
  { id: 'garima', title: 'The mountain does not move', text: 'With garima, take a monster’s blow and stand unmoved.', after: 'garima', done: (L) => L.missions.garima === 'done' },
  { id: 'anima', title: 'Unseen', text: 'With anima, slip away from a monster that hunts you.', after: 'anima', done: (L) => L.missions.anima === 'done' },
  { id: 'mahima', title: 'Scatter the host', text: 'With mahima, throw back two monsters or more at once.', after: 'mahima', done: (L) => L.missions.mahima === 'done' },
];
// a mission that waits on a siddhi is shown once the siddhi has come
const shownMission = (m, L) => !m.after || (L.tapas || 0) >= siddhiById(m.after).need;

let open = null; // the life being lived: its world, timers and listeners
export function closeLife() { if (!open) return; open.world?.dispose(); open.timers.forEach(clearTimeout); open.off?.(); document.body.classList.remove('free-walk', 'ripu-on', 'life-on'); open = null; }

// ======================================================================================================
export function lifeView(b) {
  if (b === 'live') return `<div class="world-stage" id="worldStage" aria-hidden="true"></div>
    <div class="world-ui life-ui">
      <div class="world-head"><a class="world-back" href="#/life">‹ Pause your life</a>
        <p class="kicker" id="lifeKicker"></p><h1>Bhurloka <span class="sa">भूर्लोक</span></h1>
        <div class="life-hud"><div class="lh-prana" title="Prana"><span>Prana</span><i><b id="lifePrana"></b></i></div>
          <span class="lh-hunger" id="lifeHunger" aria-label="Hunger"><span>Hunger</span><i></i></span><span class="lh-age" id="lifeAge"></span><span class="lh-hour" id="lifeHour"></span><span class="lh-karma" id="lifeKarma"></span>
          <div class="lh-tejas" id="lifeTejasWrap" hidden><span>Tejas</span><i><b id="lifeTejas"></b></i></div>
          <button class="world-narrate" data-lmissions>Missions</button></div></div>
      <section class="world-card" id="worldCard" aria-label="About this place"></section>
      <section class="world-strip" id="worldStrip" aria-live="polite"></section>
      <p class="world-hint">W A S D to walk · Shift to run · F to strike · Q to dodge · G to feed a cow · 1–4 siddhis · drag to look</p>
      <div class="life-event" id="lifeEvent" hidden></div>
      <div class="world-loading" id="worldLoading"><span class="spin"></span>Opening your eyes in Bhurloka…</div>
    </div>`;
  return `<div class="page fade-in life-page"><div class="janma-stage" id="lifeStage"></div></div>`;
}

export function mountLife(root, b, q) {
  closeLife();
  open = { world: null, timers: [], off: null };
  if (b === 'live') return live(q);
  const stage = root.querySelector('#lifeStage'); if (!stage) return;
  if (b === 'court') return court(stage);
  return landing(stage);
}

// ---- how a life ended, in words: for the death, the court and the next birth ----
export function howDied(c) {
  if (!c) return '';
  if (c.kind === 'age') return 'in old age';
  if (c.kind === 'snakebite') return 'of a naga’s bite';
  if (c.kind === 'starvation') return 'of hunger';
  return `${c.protecting ? 'defending others from' : 'at the hands of'} a ${String(c.by || 'monster').toLowerCase()}`;
}
const LAST_WORDS = {
  age: 'Your years are complete.',
  snakebite: 'The naga’s venom reaches the heart.',
  starvation: 'There has been no food for too long. The body can go no further.',
};

// ---- small helpers for the full-page scenes ----
function show(stage, html, bg, cls = '') {
  stage.className = `janma-stage ${cls}`; stage.style.setProperty('--sky', bg || sky('bhur'));
  stage.innerHTML = html; requestAnimationFrame(() => stage.querySelector('.jm-card')?.classList.add('in'));
  stage.querySelector('button, a.btn')?.focus({ preventScroll: true });
}
const bars = (g) => `<div class="jm-gunas">${[['s', 'Sattva', 'सत्त्व'], ['r', 'Rajas', 'रजस्'], ['t', 'Tamas', 'तमस्']].map(([k, n, sa]) => { const tot = Math.max(1, g.s + g.r + g.t);
  return `<div class="jg jg-${k}"><span>${n} <span class="sa">${sa}</span></span><i><b style="width:${(Math.max(0, g[k]) / tot) * 100}%"></b></i></div>`; }).join('')}</div>`;

// ======================================================================================================
// the janma: the landing page of the story
function landing(stage) {
  const S = soul.soul(), L = S.life;
  if (L && !L.cause) {
    show(stage, `<div class="jm-card"><p class="kicker">Life ${L.n} · ${esc(L.place)}</p><div class="sa">जीवन</div><h1>Your life goes on</h1>
      <p class="jm-text">You are ${Math.floor(L.age)} years old. Punya ${L.punya}, papa ${L.papa}. ${MISSIONS.filter((m) => m.done(L)).length} of ${MISSIONS.filter((m) => shownMission(m, L)).length} missions done.</p>
      <div class="row"><a class="btn gold" href="#/life/live">Return to Bhurloka</a></div></div>`, sky('bhur'));
    return;
  }
  if (L && L.cause) {
    show(stage, `<div class="jm-card"><p class="kicker">Life ${L.n}</p><h1>Your life has ended</h1><p class="jm-text">Yama’s messengers are waiting.</p>
      <div class="row"><a class="btn gold" href="#/life/court">Go with them</a></div></div>`, sky('pitriloka'), 'dusk');
    return;
  }
  const last = S.last, E = last && ENDINGS[last.end];
  const intro = last ? `<p class="kicker">After life ${last.n} · ${esc(E?.title || '')}</p><div class="sa">पुनर्जन्म</div><h1>${E && !E.returns ? 'The cycle is ended' : 'Born again'}</h1>
      <p class="jm-text">${E && !E.returns ? 'Your last life ended beyond return. The soul may take up the play again from the beginning, if it wishes.' : `In your last life you died ${esc(howDied(last.cause))}, at ${last.age}, with ${last.punya} punya and ${last.papa} papa.`}</p>
      ${S.samskara ? `<p class="jm-samskara">You carry: ${esc(S.samskara.why)}.</p>` : ''}${S.boons.length ? `<p class="jm-samskara">Boons from Svarga: ${S.boons.map((x) => BOONS.find((b) => b.id === x)?.name).join(', ')}.</p>` : ''}`
    : `<p class="kicker">Lokdharshan</p><div class="sa">जन्म</div><h1>You are a soul, about to be born</h1>
      <p class="jm-text">You will be born into Bhurloka, the world of action, the only world where karma is made. Live as you choose. Every act is written in Chitragupta’s book. When this life ends, by a rakshasa’s blow, a naga’s bite, hunger or old age, Yama will read it, and you will go where your deeds lead: up to Svarga, down to a naraka, or back to the earth. Two ways lead out of the cycle for good.</p>`;
  show(stage, `<div class="jm-card">${intro}<div class="row"><button class="btn gold" data-lborn>${last ? 'Be born again' : 'Be born'}</button>${S.lives ? `<span class="muted">${S.lives} ${S.lives === 1 ? 'life' : 'lives'} lived</span>` : ''}</div></div>`, sky('bhur'));
  stage.querySelector('[data-lborn]').addEventListener('click', () => {
    const firstEver = !S.lives && !S.last, N = soul.birth();
    // signed in, the server chooses the birth (it replaces this browser's choice when it answers in time)
    const asked = cloud.birth(N).then((b) => { if (b?.server && soul.life() === N) soul.reborn(b); });
    // the very first birth: darkness, then a lamp, then light (GAME_PLAN 3.1)
    if (firstEver && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      stage.className = 'janma-stage jm-first'; stage.innerHTML = '<div class="jf-lamp" aria-hidden="true"><i></i></div><p class="jf-line">In the dark, a lamp is lit.</p>';
      open?.timers.push(setTimeout(() => stage.classList.add('lit'), 1400), setTimeout(() => asked.then(() => born(N)), 4200));
    } else {
      if (cloud.status().uid) stage.querySelector('[data-lborn]').disabled = true;
      asked.then(() => born(N));
    }
  });
  function born(N) {
    if (!stage.isConnected) return;
    show(stage, `<div class="jm-card"><p class="kicker">Life ${N.n} · janma</p><div class="sa">जन्म</div><h1>${esc(N.place)}</h1><p class="jm-text">${esc(N.line)}</p>
      <p class="muted">Your life will last about ${N.span} years, if nothing ends it sooner. A year passes in less than a minute.</p>
      <div class="row"><a class="btn gold" href="#/life/live">Open your eyes</a></div></div>`, sky('bhur'));
  }
}

// ======================================================================================================
// the life, in Bhurloka
function live(q) {
  const L = soul.life(); if (!L || L.cause) { location.hash = '#/life'; return; }
  const W = worldFor('bhur'), stage = document.getElementById('worldStage'), strip = document.getElementById('worldStrip'), card = document.getElementById('worldCard'), ev = document.getElementById('lifeEvent');
  document.body.classList.add('life-on');
  const $ = (id) => document.getElementById(id);
  let at = -1, raid = [], lastEvent = -40, yields = 0, darshanT = 0, sys = null, w = null, hours = 0;
  const fast = q?.has('fast') ? 25 : 1;

  function hud() {
    const st = soul.stageOf(L.age);
    $('lifeKicker').textContent = `Life ${L.n} · ${L.place}`;
    $('lifePrana').style.width = `${(L.prana / L.pranaMax) * 100}%`; $('lifePrana').parentElement.classList.toggle('low', L.prana < 30);
    $('lifeAge').innerHTML = `<span class="sa">${st.sa}</span> ${st.name} · ${Math.floor(L.age)} yrs`;
    const h = sys?.hours.part; if (h) { $('lifeHour').innerHTML = `<i class="lh-sun" style="--n:${sys.hours.night().toFixed(2)}"></i>${h.name}`; $('lifeHour').title = h.sa; }
    $('lifeKarma').innerHTML = `<b>${L.punya}</b> punya · <b class="pp">${L.papa}</b> papa`;
    const hg = $('lifeHunger'); hg.style.setProperty('--h', `${L.hunger || 0}%`); hg.classList.toggle('low', (L.hunger || 0) > 70); hg.title = `Hunger ${Math.round(L.hunger || 0)}%`;
    $('lifePrana').parentElement.classList.toggle('venom', !!sys?.venom);
    // tejas shows once tapas has begun; pride dims it
    const tw = $('lifeTejasWrap'); tw.hidden = !(L.tapas > 0); tw.classList.toggle('proud', (L.pride || 0) >= 3);
    $('lifeTejas').style.width = `${((L.tejas || 0) / TEJAS_MAX) * 100}%`;
    const nx = SIDDHIS.find((s) => (L.tapas || 0) < s.need);
    tw.title = `Tejas ${Math.round(L.tejas || 0)} · tapas ${Math.floor(L.tapas || 0)}${nx ? ` (${nx.name} at ${nx.need})` : ''}${L.pride ? ` · pride ${L.pride}` : ''}`;
  }
  const saveSoon = (() => { let k = 0; return () => { if (++k % 25 === 0) soul.save(); }; })();

  // ---- the journal of missions ----
  function missions() {
    card.innerHTML = `<button class="world-card-x" data-lx aria-label="Close">×</button><p class="kicker">Life ${L.n}</p><h2>Missions</h2>
      <ul class="life-missions">${MISSIONS.filter((m) => shownMission(m, L)).map((m) => `<li class="${m.done(L) ? 'done' : L.missions[m.id] === 'active' ? 'active' : ''}"><b>${m.done(L) ? '✦' : '○'} ${esc(m.title)}</b><span>${esc(m.text)}</span>${!m.done(L) && m.station ? `<button class="btn" data-lgo="${m.station}">Walk there</button>` : ''}</li>`).join('')}</ul>
      <h3>Chitragupta’s book so far</h3><ul class="life-ledger">${L.ledger.slice(-8).reverse().map((e) => `<li>${esc(e.note || e.type)}${e.punya ? ` <b>+${e.punya}</b>` : ''}${e.papa ? ` <b class="pp">+${e.papa} papa</b>` : ''}</li>`).join('') || '<li class="muted">Nothing yet.</li>'}</ul>`;
    card.classList.add('show'); card.scrollTop = 0;
  }

  // ---- a life event: a situation from the Puranas, met at a place, answered with a choice ----
  function event(S) {
    setFrozen(true); L.seen['s:' + S.id] = 1;
    ev.innerHTML = `<div class="le-card"><p class="kicker">${esc(S.story)}</p><p class="jm-text">${esc(S.text)}</p>
      <div class="jm-opts">${S.options.map((o, k) => `<button class="jm-opt" data-lo="${k}">${esc(o.text)}${o.ripu && o.ripu === soul.soul().samskara?.ripu ? '<small class="jm-pull">An old habit pulls this way</small>' : ''}</button>`).join('')}</div><p class="jm-src">${esc(S.source)}</p></div>`;
    ev.hidden = false; ev.querySelector('.jm-opt').focus({ preventScroll: true });
    ev.onclick = (e) => { const b = e.target.closest('[data-lo]'); if (!b) return; const o = S.options[+b.dataset.lo];
      const r = soul.record('choice', { id: S.id, k: +b.dataset.lo, option: o }); if (S.id === 'guest' && o.tags?.includes('dana')) L.hunger = Math.min(95, (L.hunger || 0) + 40); // you gave your own food
      ev.innerHTML = `<div class="le-card"><p class="jm-text">${esc(o.note)}.</p><p class="le-res">${r.punya ? `+${r.punya} punya` : ''}${r.punya && r.papa ? ' · ' : ''}${r.papa ? `+${r.papa} papa` : ''}</p><div class="row"><button class="btn gold" data-lgo-on>Go on</button></div></div>`;
      ev.querySelector('[data-lgo-on]').onclick = () => { ev.hidden = true; setFrozen(false); hud(); };
      ev.querySelector('[data-lgo-on]').focus({ preventScroll: true });
    };
    lastEvent = L.played;
  }
  const setFrozen = (on) => { if (open?.Y) open.Y.frozen = on; };
  function maybeEvent(s) {
    if (L.played - lastEvent < 40) return;
    const stg = STAGE_SIT[soul.stageOf(L.age).id];
    const pool = SITUATIONS.filter((x) => x.stage === stg && !L.seen['s:' + x.id] && x.id !== 'guest');
    if (pool.length) event(pool[Math.floor(Math.random() * pool.length)]);
  }

  // ---- arriving at a place ----
  function onStation(i) {
    at = i; const s = W.stations[i];
    strip.innerHTML = stationStrip('bhur', i).replace('<button class="btn gold" data-wread>', `${s.id === 'shiva' ? '<button class="btn" data-ltapas>Sit in tapas</button>' : ''}${s.kind === 'devata' && L.punya >= 10 ? '<button class="btn" data-loffer>Offer punya</button>' : ''}${s.id === 'dwellers' ? '<button class="btn" data-leat>Eat at home</button>' : s.kind === 'devata' ? '<button class="btn" data-leat>Take prasad</button>' : ''}<button class="btn gold" data-lread>`).replace('data-wclose', 'data-lclose');
    strip.classList.add('show');
    if (s.kind === 'devata') {
      clearTimeout(darshanT);
      darshanT = setTimeout(() => { if (at !== i || seen(L, 'd:' + s.id)) return; L.seen['d:' + s.id] = 1; const dawn = sys?.hours.part?.id === 'dawn'; const e = soul.record('darshan', { name: s.title, dawn }); hud(); toast(`Darshan of ${s.title}`, `+${e.punya} punya${dawn ? ' · in Brahma muhurta' : ''}`); }, 3500);
    } else if (!seen(L, 'p:' + s.id)) { L.seen['p:' + s.id] = 1; soul.record('place', { name: s.title }); }
    // the village: the raid, then the guest
    if (s.id === 'dwellers') {
      if (!L.missions.village) { L.missions.village = 'active'; raid = sys.raid(open.Y.pos.x + 6, open.Y.pos.z + 6, 2, 'village'); toast('Rakshasas raid the village!', 'Strike with F, dodge with Q'); }
      else if (L.missions.village === 'done' && !seen(L, 's:guest')) event(SITUATIONS.find((x) => x.id === 'guest'));
    } else if (s.kind !== 'devata') maybeEvent(s);
    hud();
  }

  // ---- a toast inside the world ----
  function toast(title, sub) {
    const el = document.createElement('div'); el.className = 'life-toast'; el.innerHTML = `<b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`;
    document.querySelector('.life-ui')?.appendChild(el); setTimeout(() => el.classList.add('out'), 3200); setTimeout(() => el.remove(), 3800);
  }

  // ---- death ----
  function death(cause) {
    if (raid.some((m) => m.state !== 'gone' && m.state !== 'dying')) cause.protecting = true;
    soul.die(cause); strip.classList.remove('show'); card.classList.remove('show');
    const why = LAST_WORDS[cause.kind] || `The ${cause.by}’s blow is the last. ${cause.protecting ? 'You fall defending the village.' : 'Your prana leaves the body.'}`;
    ev.innerHTML = `<div class="le-card le-death"><p class="kicker">The end of life ${L.n}, at ${Math.floor(L.age)}</p><h2>${esc(why)}</h2><p class="jm-text">${esc(LAST.text)}</p>
      <div class="jm-opts">${LAST.options.map((o, k) => `<button class="jm-opt" data-ll="${k}">${esc(o.text)}</button>`).join('')}</div><p class="jm-src">${esc(LAST.source)}</p></div>`;
    ev.hidden = false; document.body.classList.add('life-dying');
    ev.onclick = (e) => { const b = e.target.closest('[data-ll]'); if (!b) return; const o = LAST.options[+b.dataset.ll]; soul.setLast(o.id); if (o.ripu) L.yields[o.ripu] = (L.yields[o.ripu] || 0) + 1; soul.save(); document.body.classList.remove('life-dying'); location.hash = '#/life/court'; };
  }

  // ---- the world, with the life running in it ----
  import('../scene/lokaWorld.js').then(({ mountLokaWorld }) => {
    if (!stage.isConnected) return;
    w = mountLokaWorld(stage, W, {
      startAt: 0,
      nextPlace: () => { const m = MISSIONS.find((x) => !x.done(L) && x.station); return m ? W.stations.findIndex((s) => s.id === m.station) : -1; },
      onStation, onReady: () => $('worldLoading')?.classList.add('done'),
      onLeave: () => { at = -1; strip.classList.remove('show'); card.classList.remove('show'); clearTimeout(darshanT); },
      onOvercome: (r) => { const R = ripuById(r); soul.record('overcome', { name: R.name, virtue: R.virtue }); toast(`${R.name} overcome by ${R.virtue}`, '+5 punya'); hud(); },
      onEncounter: (r) => { document.body.classList.toggle('ripu-on', !!r); if (r) yields = 0; },
      onYield: (r) => { if (yields++ >= 2) return; soul.record('give_way', { ripu: r, name: ripuById(r).name }); hud(); },
      life: (api) => { open.Y = api.Y; open.ground = api.ground; sys = lifeSystem(L, { fast,
        // life comes to you as well: a situation every minute or so, when nothing is attacking and no enemy is near
        onHUD: ({ near }) => { hud(); saveSoon(); if (!near && L.played - lastEvent > 75 && ev.hidden && !document.body.classList.contains('ripu-on') && !sys?.siddhis.state.sitting) maybeEvent(); },
        onSlay: (m) => { soul.record('slay', { what: m.K.name.toLowerCase(), protecting: m.tag === 'village', whom: 'the village' }); toast(`The ${m.K.name.toLowerCase()} dissolves into light`, m.tag ? '+8 punya: you protect the village' : '+2 punya');
          if (m.tag === 'village' && raid.every((x) => x === m || x.state === 'gone' || x.state === 'dying')) { L.missions.village = 'done'; soul.save(); open.timers.push(setTimeout(() => toast('The village is safe', 'Mission complete'), 1500)); } hud(); },
        onHurt: () => hud(),
        // the creatures: a line of lore at the first sight of each kind in a life, and the karma of what is done to them
        onSight: (a) => { if (seen(L, 'a:' + a.kind)) return; L.seen['a:' + a.kind] = 1; toast(`${a.K.name} · ${a.K.sa}`, LORE[a.kind]); },
        onTend: (a) => { soul.record('tend', { what: a.K.name.toLowerCase() }); toast('You feed the cow', '+3 punya · seva'); hud(); },
        onHarm: (a) => { if (a.harmed) return; a.harmed = true; soul.record('harm', { what: a.K.name.toLowerCase() }); toast(`You struck a ${a.K.name.toLowerCase()}`, '+4 papa · it did you no harm'); hud(); },
        onBitten: () => { toast('A naga bites you!', 'Venom burns: get away, and let it be'); hud(); },
        onHungry: () => toast('You are hungry', 'Eat at home in the village, or take prasad at a shrine'),
        onSpare: (a) => { soul.record('spare', { what: 'naga' }); toast('The naga goes its way', '+2 punya · you stood still'); hud(); },
        // the turning of the hours (the first call only says where the life begins, and is not announced)
        onHour: (p) => { if (!hours++) return; const H = HOUR_TOAST[p.id]; if (H) toast(H[0], H[1]); hud(); },
        // tapas and the siddhis (Phase B)
        siddhi: {
          onGain: (s) => { soul.record('siddhi', { name: s.name }); soul.save(); toast(`${s.name} comes to you · ${s.sa}`, `${s.text} Press ${s.key}.`); hud(); },
          onUse: (s, { low, forShow } = {}) => {
            if (low) { toast('Too little tejas', `${s.name} needs ${s.cost}; sit in tapas to gather it`); return; }
            if (s.id === 'anima' && !forShow && sys.monsters.active().length && !L.missions.anima) { L.missions.anima = 'done'; toast('The monster loses sight of you', 'Mission complete: Unseen'); }
            hud();
          },
          onShow: (s) => { soul.record('siddhi_show', { name: s.name }); toast(`${s.name}, for show`, `+2 papa · pride grows${L.pride >= 3 ? ': your tapas weakens' : ''}`); hud(); },
          onBroken: () => toast('Your tapas is broken', 'A monster comes: deal with it, then sit again'),
          onBlast: (n) => { if (n >= 2 && !L.missions.mahima) { L.missions.mahima = 'done'; toast(`Mahima throws back ${n} monsters`, 'Mission complete: Scatter the host'); } },
          onWater: () => { L.missions.water = 'done'; soul.save(); toast('You walk upon the waters', 'Mission complete: Light as air'); },
          onAbsorb: () => { if (L.missions.garima) return; L.missions.garima = 'done'; soul.save(); toast('The blow breaks on you like a wave on rock', 'Mission complete: The mountain does not move'); },
        },
        onDeath: (c) => { soul.save(); open.timers.push(setTimeout(() => death(c), 900)); },
      })(api); return sys; },
    });
    if (!stage.isConnected) { w.dispose(); return; }
    open.world = w; document.body.classList.add('free-walk'); hud();
    if (fast > 1) window.__life = { w, sys, L, onStation, Y: open.Y, ground: open.ground }; // ?fast is for testing: years pass 25× faster
  });

  // ---- the buttons of the life ----
  const onClick = (e) => {
    const t = e.target;
    if (t.closest('[data-lmissions]')) missions();
    else if (t.closest('[data-lx]')) card.classList.remove('show');
    else if (t.closest('[data-lread]') && at >= 0) { card.innerHTML = '<button class="world-card-x" data-lx aria-label="Close">×</button>' + stationCard('bhur', at); card.classList.add('show'); card.scrollTop = 0; }
    else if (t.closest('[data-lclose]')) strip.classList.remove('show');
    else if (t.closest('[data-leat]') && at >= 0) { if ((L.hunger || 0) < 15) toast('You are not hungry'); else { sys?.eat(W.stations[at].kind === 'devata' ? 12 : 25); toast(W.stations[at].kind === 'devata' ? 'You take prasad' : 'You eat at home', 'Hunger eased · prana returns'); hud(); } }
    else if (t.closest('[data-ltapas]')) { const Sd = sys?.siddhis; if (!Sd) return; if (Sd.state.sitting) { Sd.stopSitting(); return; }
      if (sys.monsters.active().length) { toast('Not now', 'A monster hunts you: tapas needs stillness'); return; }
      Sd.sit(); if (!L.missions.tapas) L.missions.tapas = 'active';
      const nx = SIDDHIS.find((s) => (L.tapas || 0) < s.need); toast('You sit in tapas', nx ? `Be still. ${nx.name} comes at ${nx.need} tapas; you have ${Math.floor(L.tapas || 0)}` : 'Be still, and tejas gathers'); }
    else if (t.closest('[data-loffer]') && at >= 0) { const n = L.punya; soul.record('offer', { amount: n, where: W.stations[at].title }); toast('You offer the fruit of your deeds', `${n} punya given up · bhakti grows`); t.closest('[data-loffer]').remove(); hud(); }
    else if (t.closest('[data-lgo]')) { const i = W.stations.findIndex((s) => s.id === t.closest('[data-lgo]').dataset.lgo); card.classList.remove('show'); if (i >= 0) w?.go(i); }
  };
  document.addEventListener('click', onClick);
  const onHide = () => soul.save();
  addEventListener('pagehide', onHide);
  open.off = () => { document.removeEventListener('click', onClick); removeEventListener('pagehide', onHide); soul.save(); };
}

// ======================================================================================================
// after death: the court of Yama, read from the life's own ledger. Signed in, the verdict is the server's, read from
// the book kept there (cloud.js); offline, this browser reads its own copy by the same rules (judge.js).
function court(stage) {
  const L = soul.life(); if (!L || !L.cause) { location.hash = '#/life'; return; }
  if (!L.judged && cloud.status().uid) {
    show(stage, `<div class="jm-card"><p class="kicker">The court of Yama</p><div class="sa">चित्रगुप्त</div><h2>Chitragupta opens his book…</h2></div>`, sky('pitriloka'), 'after');
    cloud.judge(L).then((v) => { if (v?.end) soul.judged(v); if (stage.isConnected && soul.life() === L) courtOf(stage, L); });
    return;
  }
  courtOf(stage, L);
}
function courtOf(stage, L) {
  const J = L.judged, end = J?.end || verdict(L), E = ENDINGS[end], dana = L.tags.dana || 0, list = [];
  const notable = L.ledger.filter((e) => e.type !== 'place' && e.note).slice(-14).map((e) => `<li>${esc(e.note)}${e.punya > 0 ? ` <b>+${e.punya}</b>` : ''}${e.papa ? ` <b class="pp">+${e.papa} papa</b>` : ''}</li>`).join('');
  if (end === 'vaikuntha' || end === 'grace') {
    list.push({ art: 'yama', bg: 'pitriloka', kicker: 'At the moment of death', title: 'Yama’s messengers come', text: 'Dark figures with nooses stand at your side, sent to lead you south.' });
    list.push({ art: 'vishnu', bg: 'vaikuntha', kicker: 'The name of Narayana', title: 'Vishnu’s messengers stop them', text: end === 'vaikuntha' ? '“This one has offered every deed to the Lord,” they say. “You have no claim here.”' : '“Even once, the name of Narayana spoken at the end undoes the record,” they say, as they said for Ajamila.' });
  } else if (end === 'brahmaloka') {
    list.push({ art: null, bg: 'satya', kicker: 'At the moment of death', title: 'No messenger comes south for you', text: 'You have lived in sattva and known the Self. The soul leaves by the crown, toward the light.' });
  } else if (L.cause.protecting) {
    list.push({ art: 'indra', bg: 'svar', kicker: 'Slain protecting others', title: 'Indra’s chariot comes', text: '“Slain, you will attain heaven” (Gita 2.37). One who falls defending the helpless is carried to Svarga, and the southern road is not walked.' });
  } else {
    list.push({ art: 'yama', bg: 'pitriloka', kicker: 'The southern road', title: 'Yama’s messengers lead you south', text: `You die ${howDied(L.cause)}, and walk the long road to Samyamani, Yama’s city.` });
    list.push({ art: null, bg: 'pitriloka', kicker: 'The border of Yama’s realm', title: 'The river Vaitarani', text: dana >= 2 ? 'A boat is waiting. The gifts you gave in life carry you across.' : dana ? 'A small raft comes, for the little you gave. The crossing is slow, but safe.' : 'No boat comes. You wade the dark river slowly, for you gave nothing away.' });
    list.push({ art: 'chitragupta', bg: 'pitriloka', kicker: 'Keeper of the record', title: 'Chitragupta reads your life', record: true });
    list.push({ art: 'yama', bg: 'pitriloka', kicker: 'Lord of dharma', title: 'Yama’s verdict', text: { svarga: '“Your punya is great. Go and enjoy its fruit in heaven, until it is spent.”', naraka: '“Your deeds lead downward. Go where they lead, and be purified.”', bhur: '“You lived by action and desire. Return to the world of action, and act again.”' }[end] });
  }
  if (E.path === 'devayana') list.push({ art: 'surya-deva', bg: 'satya', kicker: 'Devayana · the bright path', title: 'By fire, day and the sun', text: 'The soul rises through the light of fire, the day and the northern course of the sun, to Brahma’s world (Gita 8.24).' });
  if (E.path === 'pitriyana' && !L.cause.protecting) list.push({ art: 'chandra-deva', bg: 'svar', kicker: 'Pitriyana · the smoky path', title: 'By smoke, night and the moon', text: 'The soul rises through smoke, the night and the southern course of the sun, and reaches the light of the moon (Gita 8.25).' });

  const scene = (k) => {
    const s = list[k]; if (!s) return ending();
    show(stage, `<div class="jm-card jm-scene">${s.art ? `<img class="jm-art" src="${art(s.art)}" alt="" onerror="this.remove()">` : ''}<div><p class="kicker">${esc(s.kicker)}</p><h2>${esc(s.title)}</h2>
      ${s.text ? `<p class="jm-text">${esc(s.text)}</p>` : ''}${s.record ? `<ul class="jm-record">${notable || '<li>Little was done in this life.</li>'}</ul><p class="jm-text">Punya <b>${L.punya}</b> · papa <b class="pp">${L.papa}</b></p>${bars(L.g)}${J ? '<p class="jm-src">Read from the book kept safe for your account.</p>' : ''}` : ''}
      <div class="row"><button class="btn gold" data-lnext>Go on ›</button></div></div></div>`, sky(s.bg), 'after');
    stage.querySelector('[data-lnext]').onclick = () => scene(k + 1);
  };
  // (the ashram boon's birth is chosen by birthOf in karma.js, here and on the server)
  const finish = () => { soul.close(end, E.returns ? (J?.samskara || samskaraOf(L, end)) : null); location.hash = '#/life'; };

  function ending() {
    const nk = end === 'naraka' ? NARAKAS[J?.naraka ?? worstWrong(L)] : null;
    show(stage, `<div class="jm-card jm-end ${E.returns ? 'returns' : 'final'}"><img class="jm-art" src="${art(E.art)}" alt="" onerror="this.remove()"><div>
      <p class="kicker">${esc(E.kicker)}</p><div class="sa">${E.sa}</div><h2>${esc(E.title)}</h2><p class="jm-text">${esc(E.line)}</p>
      ${nk ? `<div class="jm-naraka"><b>${esc(nk.name)} <span class="sa">${nk.sa}</span></b><small>${esc(nk.meaning)}</small><p>${esc(nk.deed)}</p></div>` : ''}
      <div class="life-after" id="lifeAfter"></div><p class="jm-src">${esc(E.source)}</p></div></div>`, sky(E.sky), E.returns ? 'after' : 'after light');
    const box = stage.querySelector('#lifeAfter');
    if (end === 'svarga') svarga(box); else if (end === 'naraka') naraka(box);
    else box.innerHTML = `${E.returns ? '' : '<p class="jm-samskara">The cycle ends here.</p>'}<div class="row"><button class="btn gold" data-lfin>${E.returns ? 'Be born again' : 'Begin a new cycle'}</button></div>`;
    box.querySelector('[data-lfin]')?.addEventListener('click', finish);
  }
  // Svarga: punya is enjoyed, and spent; what it buys is carried into the next birth (Gita 9.21)
  function svarga(box) {
    const draw = () => {
      box.innerHTML = `<p class="jm-text">You have <b>${L.punya}</b> punya to enjoy. Spend it on boons for your next life; when it is spent, you fall to earth.</p>
        <ul class="life-boons">${BOONS.map((b) => { const have = soul.soul().boons.includes(b.id); return `<li><b>${b.name}</b><span>${b.text}</span><button class="btn" data-lboon="${b.id}" ${have || L.punya < b.cost ? 'disabled' : ''}>${have ? 'Yours' : `${b.cost} punya`}</button></li>`; }).join('')}</ul>
        <div class="row"><button class="btn gold" data-lfin>${L.punya ? 'Let the rest be spent, and fall' : 'Your punya is spent: fall to earth'}</button></div>`;
      box.querySelectorAll('[data-lboon]').forEach((b) => b.addEventListener('click', () => { const B = BOONS.find((x) => x.id === b.dataset.lboon); soul.spend(B.cost); soul.addBoon(B.id); draw(); }));
      box.querySelector('[data-lfin]').addEventListener('click', () => { soul.spend(L.punya); finish(); });
    };
    draw();
  }
  // a naraka: the stay lasts until the papa is purified; hold to endure it
  function naraka(box) {
    box.innerHTML = `<p class="jm-text">Papa <b class="pp" id="lifePapa">${L.papa}</b>. Endure, and it is purified. Hold the button.</p><div class="row"><button class="btn gold" data-lendure>Endure (hold)</button></div>`;
    const b = box.querySelector('[data-lendure]'); let timer = null;
    const stop = () => { clearInterval(timer); timer = null; };
    b.addEventListener('pointerdown', () => { if (timer) return; timer = setInterval(() => { soul.purify(1); box.querySelector('#lifePapa').textContent = L.papa;
      if (!L.papa) { stop(); box.innerHTML = '<p class="jm-samskara">The papa is purified. The soul goes on to be born again.</p><div class="row"><button class="btn gold" data-lfin>Be born again</button></div>'; box.querySelector('[data-lfin]').addEventListener('click', finish); } }, 160); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((k) => b.addEventListener(k, stop));
  }
  scene(0);
}
