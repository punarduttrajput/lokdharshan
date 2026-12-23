// The life as it runs inside Bhurloka, each frame: the years passing, prana (health), the monsters and the
// yatri's strike (F) and dodge (Q), with buttons for touch. It is handed to mountLokaWorld as its `life` hook
// and reports to the page through callbacks; the karma of what happens is written by the page (live.js).
import * as THREE from 'three';
import { createMonsters } from './monsters.js';
import { createSkySea } from './skysea.js';
import { YEARS_PER_MINUTE, soul } from './soul.js';
import { dayNight } from './daynight.js';
import { createAnimals, WILD } from './animals.js';
import { createSiddhis } from './siddhi.js';
import { createSites } from './sites.js';
import { createQuests } from './quests.js';
import { createAstras } from './astra.js';
import { ICON } from '../scene/icons.js';

// realm: the world the life is in for now (Phase E): Bhurloka, or Bhuvarloka above, or a bila-svarga below
// a child is let be: until the age of the sacred thread (upanayana, at eight) no monster hunts the yatri
export const SAFE_AGE = 8;

// perks: what the seeker's rank brings (merit.js); fight: the hooks of how a fight feels (fx.js, through live.js)
const PERKS = { strikeCd: 0.55, dodgeCd: 1.1, perfect: 0.45, regen: 2.5 };
export function lifeSystem(L, { onHUD, onDeath, onSlay, onHurt, onHunt, onHour, onSight, onHarm, onTend, onSpare, onBitten, onHungry, siddhi, astra, sites: siteHooks, quest = null, fast = 1, realm = 'bhur', perks = PERKS, fight = {} }) {
  return (api) => {
    const { Y, container, stations, trail, ground, walkable } = api;
    // only Bhurloka has its creatures and its story places; rakshasas and pishachas haunt the middle air too
    // (SB 5.24.5); the bila-svargas below are lit by jewels, with no day or night and no monsters (SB 5.24.11)
    const earth = realm === 'bhur', below = api.real?.kind === 'cavern', haunted = !below;
    // a blow: garima takes it (and the monster reels), or it lands
    const told = { onHit: (m, dmg) => { if (Sd.state.takes(m)) siddhi?.onAbsorb?.(m); else if (m.tag === 'teach') lesson(m, dmg); else if (t0 - hitAt > GRACE) { hitAt = t0; hurt(m, dmg); } }, onSlay: (m) => onSlay?.(m), onHunt: (m) => onHunt?.(m) };
    const land = createMonsters({ ...api, ...told, spare: () => L.age < SAFE_AGE, turns: () => (L.age < 24 ? 1 : 2) });
    // the monsters of the ocean and the sky, where there is a nauka or a viman to meet them from; joined with the land's,
    // so that the astras, the siddhis, the HUD and the stories need not ask which is which
    const B = earth && api.real?.moorings?.length ? createSkySea({ ...api, ...told }) : null;
    const M = !B ? land : { ...land, beasts: B, get list() { return B.list.length ? [...land.list, ...B.list] : land.list; }, active: () => [...land.active(), ...B.active()],
      blast: (...a) => land.blast(...a) + B.blast(...a), cone: (...a) => land.cone(...a) + B.cone(...a), near: (x, z, r) => land.near(x, z, r) || !!B.nearest(r), nearest: (x, z, r) => B.nearest(r) || land.nearest(x, z, r),
      calm: (m) => (m.beast ? B : land).calm(m), stun: (m, s) => (m?.beast ? B : land).stun(m, s), setHidden(h) { land.setHidden(h); B.setHidden(h); }, dispose() { land.dispose(); B.dispose(); } };
    // a walk set going by a click pauses while something hunts the yatri, and goes on once it is over (lokaWorld.js)
    Y.busy = () => M.active().length > 0;

    // ---- where the monsters wait: beside the path between places, clear of every place's ground ----
    const clearOf = (x, z, r) => stations.every((s) => Math.hypot(x - s.x, z - s.z) > (s.r || 3) + r) && Math.hypot(x - Y.pos.x, z - Y.pos.z) > 45;
    const spots = [];
    for (let k = 1; k <= 10 && spots.length < 6; k++) {
      const i = Math.floor((k / 11) * trail.length), [x0, z0] = trail[i], [x1, z1] = trail[Math.min(trail.length - 1, i + 3)];
      const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1;
      for (const side of [1, -1]) { const off = 16 + (k % 3) * 5, x = x0 + (-dz / l) * off * side, z = z0 + (dx / l) * off * side;
        if (walkable(x, z) && clearOf(x, z, 14)) { spots.push([x, z]); break; } }
    }
    // (in Bhurloka they wait, not hunting, until the first fight of the soul has been taught: stir() below)
    // (taught once for the soul, whichever life it is; a soul of three lives has met its monsters)
    const S = soul(), taught = () => !earth || !!S.taught || (S.lives || 0) >= 3;
    if (haunted) spots.forEach(([x, z], k) => M.add(k % 3 === 2 ? 'bhuta' : 'rakshasa', x, z, { dormant: !taught() }));

    // ---- the yatri's actions ----
    let strikeCd = 0, dodgeT = 0, dodgeCd = 0, swing = 0;
    // the feel of a fight: a blow that lands holds the world still for a heartbeat (stopT); a perfect dodge slows the
    // monsters for a moment (slowT) and readies a strike that lands as on an open monster (critT); strikes landed
    // one after another make a combo
    let stopT = 0, slowT = 0, critT = 0, combo = 0, comboAt = -9;
    const slash = new THREE.Sprite(api.own(new THREE.SpriteMaterial({ map: api.glowTex, color: new THREE.Color('#ffd77a'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })));
    slash.scale.set(5, 2.2, 1); api.scene.add(slash);
    // where a point of the world is on the screen (the numbers that rise from a blow)
    const v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
    function screenOf(p, up = 3.5) {
      const r = api.renderer.domElement.getBoundingClientRect(); v3.set(p.x, p.y + up, p.z).project(api.camera);
      return { x: r.left + (v3.x + 1) / 2 * r.width, y: r.top + (1 - v3.y) / 2 * r.height, behind: v3.z > 1 };
    }
    function strike() {
      if (Y.dead || Y.frozen || Y.mapOpen || strikeCd > 0) return; if (Y.ride) { loose(); return; }
      const crit = critT > 0;
      // the hero's bow and chakra reach far: a mark within 18 is struck when the arrow or the disc comes to it
      if (Y.y?.ranged?.() && (L.age || 0) >= SAFE_AGE) {
        const m = land.nearest(Y.pos.x, Y.pos.z, 18); strikeCd = perks.strikeCd * 2.1;
        if (m) { Y.heading = Math.atan2(m.pos.x - Y.pos.x, m.pos.z - Y.pos.z); critT = 0; } else A.struck();
        const live = () => m && m.state !== 'gone' && m.state !== 'dying';
        Y.y.blow({ target: m ? () => (live() ? v4.set(m.pos.x, m.pos.y + 2.4 * m.K.scale, m.pos.z) : null) : null, hit: m && (() => { if (!live()) return; M.hits.length = 0; land.wound(m, m.state === 'open' || crit ? 2 : 1); landed(crit); }) });
        return;
      }
      strikeCd = perks.strikeCd; swing = 0.25; Y.y?.blow?.();
      const n = M.strike(crit);
      if (!n) { A.struck(); return; }
      critT = 0; landed(crit);
    }
    // riding, the yatri has a bow: an arrow of light, which counts double on a monster left open, as the sword does
    function loose() {
      if (!B || Y.mapOpen) return; strikeCd = perks.strikeCd * 1.45; Y.y?.blow?.({ bow: true }); const crit = critT > 0;
      const m = B.shoot(crit, land.list, (h, c) => { M.hits.length = 0; if (h.beast) { const dmg = B.pierce(h, c); if (!dmg) return 0; M.hits.push({ m: h, dmg, crit: dmg > 1 }); } else land.wound(h, h.state === 'open' || c ? 2 : 1); landed(c); return 1; });
      if (m && !m.under) critT = 0;
    }
    function landed(crit) {
      slash.material.color.set(crit ? '#ffffff' : '#ffd77a');
      combo = t0 - comboAt < 2.2 ? combo + 1 : 1; comboAt = t0; fight.onCombo?.(combo);
      // the tier of the blow (fx.js TIERS): large when it lands hard or ends the monster, medium otherwise. One hit-stop
      // for the strike, however many it reached: the longest asked for, never added up
      for (const h of M.hits) {
        const tier = h.crit || h.m.hp <= 0 ? 'large' : 'medium'; stopT = Math.max(stopT, tier === 'large' ? 0.12 : 0.05);
        const s = screenOf(h.m.pos, h.m.mv ? h.m.mv.mid : 3.5); if (!s.behind) fight.onHit?.({ ...s, n: h.dmg, crit: h.crit, tier, m: h.m, combo });
      }
    }
    function tend() { if (Y.dead || Y.frozen || Y.ride) return; A.tend(t0); }
    function dodge() {
      if (Y.dead || Y.frozen || (Y.ride && !B) || dodgeCd > 0) return; dodgeCd = perks.dodgeCd; dodgeT = Y.ride ? 0.8 : 0.45;
      // at the last moment of a monster's wind-up, near enough to have struck: a perfect dodge
      const close = M.list.find((m) => m.state === 'wind' && !m.calm && m.t > (m.wind || m.K.wind) - perks.perfect && Math.hypot(m.pos.x - Y.pos.x, m.pos.z - Y.pos.z) < (m.beast ? 60 : m.breath ? 14 : 9));
      if (close) { close.dodged = true; slowT = 0.6; critT = 1.8; const s = screenOf(Y.pos, 2.5); fight.onPerfect?.(s); }
      fight.onDodge?.(!!close || M.list.some((m) => m.state === 'wind' && Math.hypot(m.pos.x - Y.pos.x, m.pos.z - Y.pos.z) < 9));
      // riding, it is the vehicle that leaps ahead
      if (Y.ride) { Y.ride.surge = 0.45; api.sfx('wind', 0.4, { rate: 1.8, dur: 0.8 }); return; }
      const k = Y.keys, back = !(k.has('f') || k.has('b') || k.has('l') || k.has('r')) && Math.hypot(Y.joy.x, Y.joy.y) < 0.2;
      const a = Y.heading + (back ? Math.PI : 0); Y.dash = { x: Math.sin(a), z: Math.cos(a), t: 0.25 }; Y.y?.react?.('guard');
    }
    const onKey = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test(document.activeElement?.tagName)) return;
      const k = e.key.toLowerCase(); if (k === 'f') strike(); else if (k === 'q') dodge(); else if (k === 'g') tend();
    };
    addEventListener('keydown', onKey);
    const pad = document.createElement('div'); pad.className = 'life-pad';
    // a shield to dodge with and a sword to strike with (the names are in the labels, which are translated)
    const SHIELD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 4 5.5v5.8c0 5 3.4 9.2 8 10.7 4.6-1.5 8-5.7 8-10.7V5.5z" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 6.5v12M8 10.5h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
    const SWORD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 3.5 10 14l-1-1 9.5-10.5z" fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M6.5 13.5l4 4M8.5 15.5 4.5 19.5M3.5 18.5l2 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
    // (riding, a bow in the sword's place: styles.css shows the one or the other)
    const BOW = '<svg class="lp-bow" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3c9 1 13 5 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M7 3l14 14M4 20 16.5 7.5M4 20l.6-3.6M4 20l3.6-.6M17 11V7h-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    pad.innerHTML = `<button type="button" class="lp-dodge lp-icon" aria-label="Dodge (Q)" title="Dodge (Q)">${SHIELD}<kbd>Q</kbd></button><button type="button" class="lp-strike lp-icon" aria-label="Strike (F)" title="Strike (F)">${SWORD}${BOW}<kbd>F</kbd></button>`;
    pad.querySelector('.lp-strike').addEventListener('pointerdown', (e) => { e.preventDefault(); strike(); });
    pad.querySelector('.lp-dodge').addEventListener('pointerdown', (e) => { e.preventDefault(); dodge(); });
    container.appendChild(pad);
    // the creatures of the land, and the button to feed a cow when one is near
    const A = earth ? createAnimals(api, { onSight, onHarm, onTend, onSpare, onBite: (a) => bite(a), sfx: api.sfx })
      : { list: [], update() {}, tend() {}, struck() {}, bindPrompt() {}, dispose() {} };
    const feed = document.createElement('button'); feed.type = 'button'; feed.className = 'lp-feed lp-icon'; feed.hidden = true;
    feed.setAttribute('aria-label', 'Feed the cow'); feed.title = 'Feed the cow'; feed.innerHTML = `${ICON.feed}<kbd>G</kbd>`;
    feed.addEventListener('pointerdown', (e) => { e.preventDefault(); tend(); }); pad.prepend(feed);
    A.bindPrompt({ get on() { return !feed.hidden; }, set(on) { feed.hidden = !on; } });
    let t0 = 0;
    // tapas and the siddhis; tapas is kept at Shiva's shrine, the lord of yogis
    const Sd = createSiddhis(api, L, M, siddhi || {});
    const shrine = stations.find((s) => s.s.id === 'shiva');
    const nearShrine = () => !!shrine && Math.hypot(Y.pos.x - shrine.x, Y.pos.z - shrine.z) < (shrine.r || 8) + 9;
    // Phase D: the places of the story missions, and the astras
    // (the raiders of the fire and the cart wait too, until the soul's first fight has been taught: stir())
    const St = earth ? createSites(api, L, { ...M, add: (...a) => { const m = M.add(...a); if (!taught()) m.dormant = true; return m; } }, A, siteHooks || {})
      : { at: () => null, update() {}, nightfall() {}, daybreak() {}, guard() {}, startCart: () => false, gajendra: () => false, freeGajendra() {}, dispose() {}, route: null, lake: null, guarding: false, cartOn: false };
    // the five missions of the lotus (quests.js)
    const Qs = earth && quest ? createQuests(api, L, M, quest) : null;
    // prakamya has need at the cave's mouth, where the way down is through the rock
    Sd.state.rock = () => { const c = St.at('cave'); return !!c && Math.hypot(Y.pos.x - c.x, Y.pos.z - c.z) < c.r + 6; };
    const As = createAstras(api, L, M, { ...(astra || {}), onVaruna: () => { venom = 0; astra?.onVaruna?.(); } });

    // a blow taken gives a breath in which no second one lands: two at once cannot be read, or dodged
    let hitAt = -9; const GRACE = 1.1;
    // the bhuta that teaches: its blow stings, but never takes the prana below two fifths; and after every second one
    // it draws off for a while, and the lesson is told again
    function lesson(m, dmg) {
      hurt(m, Math.max(0, Math.min(dmg, L.prana - L.pranaMax * 0.4))); m.stun = 2.4;
      if (!Y.dead && (m.blows = (m.blows || 0) + 1) % 2 === 0) { m.rest = 5; fight.onLesson?.(); }
    }
    // prana lost: to a monster's blow (the default cause), a naga's venom, or hunger
    function hurt(m, dmg, cause = { kind: 'slain', by: m?.K.name }, flash = true) {
      if (Y.dead) return;
      // (a blow taken is a medium moment: the monsters hold for it too; with flashing reduced, the red is a faint tint)
      L.prana = Math.max(0, L.prana - dmg); calmT = 0; if (flash) { Y.y?.react?.('hit'); combo = 0; fight.onCombo?.(0); stopT = Math.max(stopT, 0.05); onHurt?.(m, dmg); const a = fight.flash?.() === false ? 0.25 : 0.7; container.animate([{ boxShadow: `inset 0 0 120px rgba(255,40,20,${a})` }, { boxShadow: 'inset 0 0 0 rgba(255,40,20,0)' }], { duration: 600 }); }
      if (L.prana <= 0) { Y.dead = true; Y.frozen = true; Y.y?.react?.('kneel'); onDeath?.(cause); }
    }
    // a naga's bite: a blow, then venom that burns for a while (Parikshit died of Takshaka's bite, Bhagavata 12.6)
    let venom = 0;
    function bite(a) { if (Y.dead) return; venom = L.nagaGift ? 0 : 7; /* (Karkotaka's gift: questFire.js) */ onBitten?.(a); hurt(null, 18, { kind: 'snakebite' }); }
    // hunger: it grows with the years; eat at home in the village or take prasad at a shrine. Starving, prana fails
    L.hunger ??= 0; let hungerWarned = false;
    const HUNGER_PER_YEAR = 14; // about seven years from fed to starving
    // the soul's first life is learned in: hunger grows a third slower, and is told sooner (a play-test's new player
    // starved while still looking round)
    const FIRST = L.n === 1, HUNGER_EASE = FIRST ? 0.65 : 1, HUNGER_WARN = FIRST ? 55 : 70;

    // ---- the hours: day, dusk, night, Brahma muhurta; bhutas roam the night and fade at dawn ----
    const DN = dayNight(api, { speed: Math.min(fast, 10), still: below });
    let nightOnes = [];
    function nightfall() {
      if (!haunted) return;
      const out = [];
      for (let k = 0; k < 14 && out.length < 3; k++) {
        const a = Math.random() * 6.283, r = 38 + Math.random() * 22, x = Y.pos.x + Math.sin(a) * r, z = Y.pos.z + Math.cos(a) * r;
        // (the night's creatures wait too, while the soul's first fight is still being taught: stir())
        if (walkable(x, z) && stations.every((s) => Math.hypot(x - s.x, z - s.z) > (s.r || 3) + 8)) out.push(M.add(!out.length && dark() ? 'vetala' : 'bhuta', x, z, { tag: 'night', dormant: !taught() }));
      }
      nightOnes = out; St.nightfall();
    }
    // the dark half of the lunar month (krishna paksha): a vetala wakes among the night's creatures
    const dark = () => (((L.tithi0 || 0) + DN.day) % 30) >= 15;
    function daybreak() { St.daybreak(); Qs?.daybreak(); nightOnes.forEach((m) => { if (m.state !== 'gone' && m.state !== 'dying') { m.state = 'dying'; m.t = 0; } }); nightOnes = []; }

    // ---- the land stirs: in Bhurloka, monsters keep coming out of the forest as the life goes on (more of them, and
    // more often, as it grows older), at the edge of sight and never at a place's own ground ----
    // The pacing is a sawtooth (the level-design skill): a quiet stretch after every fight is won, before the next
    // comes; the nights are the spikes (more of them, sooner), the days are calmer.
    // And a mechanic is taught where failing costs little: the first monster of the soul's play is one bhuta (the
    // weakest, its blow the lightest), coming straight for the yatri at eight; until it is overcome, no other monster
    // hunts. Overcome, the others wake (fight.onTaught)
    let stirT = 20, teacher = null, fighting = false;
    const spot = (r0, r1) => { for (let k = 0; k < 14; k++) { const a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), x = Y.pos.x + Math.sin(a) * r, z = Y.pos.z + Math.cos(a) * r;
      if (walkable(x, z) && stations.every((s) => Math.hypot(x - s.x, z - s.z) > (s.r || 3) + 12)) return [x, z]; } return null; };
    function stir(dt) {
      if (!earth || L.age < SAFE_AGE || (Y.ride && Y.ride.kind !== 'rath')) return; // (at sea and in the air: skysea.js)
      if (!taught()) {
        // (left behind, it does not wait in the forest: another comes)
        if (teacher && (teacher.state === 'idle' || teacher.state === 'home') && !Y.dead && Math.hypot(teacher.pos.x - Y.pos.x, teacher.pos.z - Y.pos.z) > 40) { teacher.state = 'gone'; teacher.f.group.visible = false; teacher = null; }
        if (teacher && (teacher.state === 'gone' || teacher.state === 'dying')) {
          S.taught = true; teacher = null; M.list.forEach((m) => { if (!m.K.friend) m.dormant = false; }); fight.onTaught?.(); stirT = 30; return;
        }
        if (!teacher && !Sd.state.sitting && !M.active().length) { const p = spot(20, 30); if (p) { teacher = M.add('bhuta', p[0], p[1], { tag: 'teach' }); teacher.state = 'hunt'; teacher.t = 0; onHunt?.(teacher); } }
        return;
      }
      // a fight just won: the land is quiet for a while
      const now = M.active().length; if (fighting && !now) stirT = Math.max(stirT, 25); fighting = now > 0;
      stirT -= dt; if (stirT > 0) return;
      const night = DN.night() > 0.5;
      stirT = (Math.max(16, 34 - L.age * 0.25) + Math.random() * 10) * (night ? 0.6 : 1.15);
      const cap = Math.min(7, 3 + Math.floor(L.age / 18) + (night ? 1 : 0)), alive = M.list.filter((m) => !m.K.friend && m.state !== 'gone' && m.state !== 'dying').length;
      if (alive >= cap || Sd.state.sitting) return;
      const p = spot(52, 76); if (p) M.add(Math.random() < 0.6 ? 'rakshasa' : 'bhuta', p[0], p[1]);
    }

    let calmT = 0, hudT = 0; const met = new Set(); let metT = 0;
    return {
      // the nearest monster on the hunt (for the HUD): its name, and how many blows it can still take
      foe() { let b = null, bd = 1e9; for (const m of M.active()) { if (m.state === 'dying' || m.state === 'gone') continue; const d = Math.hypot(m.pos.x - Y.pos.x, m.pos.z - Y.pos.z); if (d < bd) { bd = d; b = m; } } return b && { name: b.K.name, hp: Math.max(0, b.hp), max: b.K.hp }; },
      // a bird or a fish met close by (scene/wildlife.js): its line of lore, as for the creatures
      // (one at a time: the next waits its turn)
      sighted: (kind) => { if (WILD[kind] && !met.has(kind) && t0 > metT) { met.add(kind); if (!L.seen['a:' + kind]) metT = t0 + 40; onSight?.({ kind, K: WILD[kind] }); } },
      monsters: M, hours: DN, animals: A, siddhis: Sd, sites: St, quests: Qs, astras: As, nearShrine, realm, screenOf,
      // a naga's bite from a story (Bhogavati's jewel), as from a naga met on the way
      bite() { bite(null); },
      get tithi() { return ((L.tithi0 || 0) + DN.day) % 30; },
      update(dt, t) {
        strikeCd -= dt; dodgeCd -= dt; dodgeT -= dt; t0 = t;
        // a life event, or the full map (worldMap.js Y.mapOpen): the world waits, so no one starves while reading it
        const held = (Y.frozen || Y.mapOpen) && !Y.dead;
        A.update(dt, t, held);
        // the dash of a dodge
        if (Y.dash && Y.dash.t > 0) { const s = 22 * dt, x = Y.pos.x + Y.dash.x * s, z = Y.pos.z + Y.dash.z * s; if (api.stands(x, z) && api.real.ledgeAt(x, z) - (Y.foot ?? 0) < 0.8) { Y.pos.x = x; Y.pos.z = z; } Y.dash.t -= dt; }
        // the strike: a flash of gold in front of the yatri
        swing = Math.max(0, swing - dt);
        slash.material.opacity = swing * 3.2; slash.position.set(Y.pos.x + Math.sin(Y.heading) * 2.6, Y.pos.y + 2, Y.pos.z + Math.cos(Y.heading) * 2.6);
        if (held) { M.talk(dt, t); Qs?.update(dt, t, true); return; }
        // the monsters hold still for the heartbeat of a landed blow, and move slowly after a perfect dodge
        stopT -= dt; slowT -= dt; critT -= dt;
        if (combo && t - comboAt > 2.2) { combo = 0; fight.onCombo?.(0); }
        M.update(stopT > 0 ? 0 : slowT > 0 ? dt * 0.35 : dt, t, dodgeT > 0 || Sd.state.dodging, dt);
        B?.update(stopT > 0 ? 0 : slowT > 0 ? dt * 0.35 : dt, t, dodgeT > 0 || Sd.state.dodging, dt, { ok: L.age >= SAFE_AGE && taught() && !Y.dead, age: L.age, night: DN.night() > 0.5 });
        pad.classList.toggle('crit', critT > 0);
        stir(dt);
        // the rhythm of a fight, on the buttons: dodge as the red ring closes in, strike while a monster reels within reach
        pad.classList.toggle('warn', M.list.some((m) => m.state === 'wind' && !m.calm && m.t > (m.wind || m.K.wind) - 0.45)); // (the last moment, when a dodge works)
        pad.classList.toggle('open', M.list.some((m) => m.state === 'open' && Math.hypot(m.pos.x - Y.pos.x, m.pos.z - Y.pos.z) < (m.beast ? 80 : Y.ride ? 34 : 5.2)));
        // a child of five is drawn about two thirds grown, with a child's proportions (hero.js shape), and is full grown by sixteen (yatri.js grow)
        { const a = Math.max(0, Math.min(1, ((L.age || 0) - 5) / 11)); Y.y?.grow?.(0.66 + 0.34 * a * a * (3 - 2 * a)); Y.y?.look?.({ age: L.age || 0, lean: L.lean }); }
        if (!Y.dead) { Sd.update(dt, t, nearShrine()); As.update(dt); }
        St.update(dt, t); Qs?.update(dt, t);
        if (Y.dead) return;
        // the years pass while the life is lived; prana returns slowly when nothing is hunting
        L.played += dt; L.age = (L.age0 || 0) + (L.played / 60) * YEARS_PER_MINUTE * fast;
        const part = DN.update(L.played, t); M.setNight(DN.night());
        if (part) { if (part.id === 'night') nightfall(); else if (part.id === 'dawn') daybreak(); onHour?.(part); }
        const years = (dt / 60) * YEARS_PER_MINUTE * fast;
        L.hunger = Math.min(100, L.hunger + years * HUNGER_PER_YEAR * HUNGER_EASE * (L.setBoons?.cow ? 0.75 : 1)); // (Sarama's cows all home: slower)
        if (L.hunger > HUNGER_WARN && !hungerWarned) { hungerWarned = true; onHungry?.(); } else if (L.hunger < HUNGER_WARN - 20) hungerWarned = false;
        if (venom > 0) { venom -= dt; hurt(null, dt * 4, { kind: 'snakebite' }, false); }
        if (L.hunger >= 100) hurt(null, dt * 1.6, { kind: 'starvation' }, false);
        calmT += dt; if (calmT > 5 && !M.active().length && venom <= 0 && L.hunger < 100) L.prana = Math.min(L.pranaMax, L.prana + dt * perks.regen);
        if (L.age >= L.span) { Y.y?.react?.('kneel'); Y.dead = true; Y.frozen = true; onDeath?.({ kind: 'age' }); }
        if (t - hudT > 0.2) { hudT = t; onHUD?.({ near: M.active().length }); }
      },
      // a mission can wake monsters at a place: they come for the yatri from there
      raid(x, z, n = 2, tag, kinds = ['rakshasa']) { const made = []; for (let k = 0; k < n; k++) { const a = (k / n) * 6.283; let px = x + Math.sin(a) * 14, pz = z + Math.cos(a) * 14; if (!walkable(px, pz)) { px = x + Math.sin(a) * 7; pz = z + Math.cos(a) * 7; } made.push(M.add(kinds[k % kinds.length], px, pz, { tag, dormant: !taught() })); } return made; },
      revive() { Y.dead = false; Y.frozen = false; Y.y?.react?.('rise'); },
      // the yaksha's water drunk unasked: the yatri falls senseless at the shore (never to death)
      scorch() { const a = fight.flash?.() === false ? 0.2 : 0.55; container.animate([{ boxShadow: `inset 0 0 110px rgba(255,130,20,${a})` }, { boxShadow: 'inset 0 0 0 rgba(255,130,20,0)' }], { duration: 500 }); Y.y?.react?.('hit'); },
      faint(n) { L.prana = Math.max(8, L.prana - n); calmT = 0; },
      // a meal: hunger gone, and some strength back
      eat(n = 20) { L.hunger = 0; hungerWarned = false; L.prana = Math.min(L.pranaMax, L.prana + n); },
      get venom() { return venom > 0; },
      dispose() { removeEventListener('keydown', onKey); pad.remove(); M.dispose(); DN.dispose(); A.dispose(); Sd.dispose(); St.dispose(); Qs?.dispose(); As.dispose(); },
    };
  };
}
