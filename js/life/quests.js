// The five missions of the lotus in Bhurloka, and the lotus itself. Each is a file of its own (questFish.js, questFire.js,
// questDove.js, questHerbs.js, questSavitri.js, questLotus.js): its place in the world, its story and its puzzle. This
// file holds what they share: the button that acts on what stands before the yatri (T), the light over the place to go
// to, what the yatri carries, the count of wrong tries (a hint after two, a way past after four), and the end of each.
// tell: the page's side (live.js): say, event, sit, toast, coach, hud, record, save, faint, raid, free, teaching.
import * as THREE from 'three';
import { loadArch } from '../scene/arch.js';
import { person, serpent, yamaRides } from './folk.js';
import fish from './questFish.js';
import fire from './questFire.js';
import dove from './questDove.js';
import herbs from './questHerbs.js';
import savitri from './questSavitri.js';
import lotus from './questLotus.js';

const MAKE = { fish, naga: fire, dove, herbs, savitri, lotus };
export const PETALS = ['fish', 'naga', 'dove', 'herbs', 'savitri'];

export function createQuests(api, L, M, tell) {
  const { scene, own, glowTex, Y, real, container, sfx } = api, C = (h) => new THREE.Color(h);
  const g0 = new THREE.Group(); scene.add(g0); L.quest ??= {};
  let t0 = 0, offers = [], gone = false, held = false; const soon = [];
  const near = {};

  // ---- the button: what can be done here, on a leaf above the walk's own buttons; T, or a tap ----
  const ui = document.createElement('div'); ui.className = 'quest-ui';
  ui.innerHTML = '<button type="button" class="ride-btn quest-btn" hidden><kbd>T</kbd><span></span></button>';
  container.appendChild(ui); const btn = ui.firstChild, txt = btn.lastChild; let now = null, actAt = -9;
  const act = () => { if (!now || held || Y.dead || t0 - actAt < 0.35) return; actAt = t0; now.fn(); };
  btn.addEventListener('click', (e) => { e.stopPropagation(); act(); btn.blur(); });
  const onKey = (e) => { if (e.code !== 'KeyT' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test(document.activeElement?.tagName)) return; act(); };
  addEventListener('keydown', onKey);
  function button() {
    const best = Y.ride || Y.dead || held ? null : offers.sort((a, b) => a.d - b.d)[0] || null; now = best;
    if (btn.hidden !== !best) btn.hidden = !best; if (best && txt.dataset.k !== best.label) { txt.dataset.k = best.label; txt.textContent = best.label; }
  }

  // ---- what the yatri carries, held before the chest: it goes where they go, and slows them ----
  let load = null;
  const Q = {
    THREE, ...api, L, M, tell, g0, C, person: (kind, o) => person(own, kind, o), serpent: (tall, flat) => serpent(own, tall, flat), yamaRides: (k) => yamaRides(own, k), loadArch,
    mat: (color, o = {}) => own(new THREE.MeshStandardMaterial({ color: C(color), roughness: 0.85, ...o })),
    mesh: (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(own(geo), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; },
    // (brighter than white: the picture's tone holds it down again)
    glow: (color, s, op = 1) => { const sp = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glowTex, color: C(color).multiplyScalar(2.4), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); sp.scale.setScalar(s); return sp; },
    // one part of a model file, in a group of its own (a bird, a fish, a makara); it comes a moment later
    // flat: drawn in its own colours, unlit (what is carried stands right by the yatri's lamp, that would burn it white)
    part(file, name, s = 1, flat = false) { const g = new THREE.Group(); g.scale.setScalar(s); loadArch(file).then((gl) => { const n = gl.scene.getObjectByName(name); if (gone || !n) return; const c = n.clone(true); c.position.set(0, 0, 0); c.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; if (flat) o.material = own(new THREE.MeshBasicMaterial({ vertexColors: true, color: C('#d8d0c0'), side: THREE.DoubleSide })); }); g.add(c); }).catch(() => {}); return g; },
    h: (x, z) => real.standHeight(x, z),
    dist: (x, z) => Math.hypot(Y.pos.x - x, Y.pos.z - z),
    S: (id) => (L.quest[id] ??= {}),
    // true once each time the yatri comes within r (and stands free to be spoken to)
    enters(id, x, z, r) { const d = Q.dist(x, z), was = near[id]; if (d > r + 4) near[id] = false; if (d < r && !was && !Y.ride && !M.active().length && tell.free()) { near[id] = true; return true; } return false; },
    offer(label, x, z, r, fn) { const d = Q.dist(x, z); if (d < r) offers.push({ label, d, fn }); },
    carry(obj, burden = 1) { if (load) g0.remove(load); load = obj; Y.burden = burden; if (obj) g0.add(obj); },
    get carrying() { return load; },
    // done once the card on the screen has been put away
    later(fn) { soon.push(fn); },
    active: (id) => L.missions[id] === 'active', done: (id) => L.missions[id] === 'done',
    // a story's first card, or its asking again; take(): the errand taken up
    ask(id, art, again, take, onNo) {
      if (L.missions[id] !== 'declined') { tell.event(tell.sit(id), { art, after: (k) => { if (k === 0) take(); else { L.missions[id] = 'declined'; onNo?.(k); tell.save(); } } }); return; }
      tell.say({ ...again, pic: art, buttons: [[again.yes, take], ['Not now', null]] });
    },
    // a wrong try: after two a hint, after four (and every two more) the way past is offered
    wrong(id, hint, skip) {
      const S = Q.S(id), n = S.tries = (S.tries || 0) + 1; tell.save();
      if (n === 2 || n === 3) tell.toast('A hint', hint);
      else if (n >= 4 && n % 2 === 0) tell.say({ kicker: 'A hint', title: 'Shall it be done for you?', text: hint, buttons: [['I will go on trying', null], ['Let it be done (3 punya less)', () => { S.skipped = true; tell.save(); skip(); }]] });
    },
    // the end of a mission: who was kept safe, the puzzle worked out (unless it was passed by)
    finish(id, who, puzzle) {
      if (Q.done(id)) return; L.missions[id] = 'done'; if (who) tell.record('protect', { name: who });
      if (puzzle && !Q.S(id).skipped) tell.record('solve', { name: puzzle }); tell.coach(); tell.save(); tell.hud();
    },
  };

  // ---- a tall soft light over the place each open mission leads to ----
  const beams = {}, beam = (id) => (beams[id] ??= (() => { const s = Q.glow('#ffd98a', 1, 0); s.scale.set(2.6, 26, 1); g0.add(s); return s; })());
  const list = Object.entries(MAKE).map(([id, make]) => [id, make(Q)]), by = Object.fromEntries(list);

  return {
    Q, by,
    // where a mission leads now (the map's mark), and what is to be done there, in a line
    at: (id) => { const p = by[id]?.at?.(); return p ? { r: 10, ...p } : null; },
    goal: (id) => (Q.active(id) ? by[id]?.goal?.() || '' : ''),
    daybreak() { list.forEach(([, q]) => q.daybreak?.()); },
    // dt: 0 while the world waits; the figures go on breathing while a card is read
    update(dt, t, wait = false) {
      t0 = t; held = wait; offers = []; if (!wait && soon.length && tell.free()) { soon.shift()(); return; }
      for (const [id, q] of list) {
        q.look?.(dt, t, wait); if (!wait && !Y.dead) q.update?.(dt, t);
        const p = Q.active(id) && !wait ? q.at?.() : null, b = p || beams[id] ? beam(id) : null; if (!b) continue;
        const d = p ? Q.dist(p.x, p.z) : 0, want = p && d > 9 ? Math.min(0.42, 0.12 + d * 0.003) : 0; b.material.opacity += (want - b.material.opacity) * Math.min(1, dt * 3);
        if (p) b.position.set(p.x, Q.h(p.x, p.z) + 13, p.z); b.visible = b.material.opacity > 0.01;
      }
      if (load) { const s = Y.y?.grown || 1, f = 0.62 * s; load.position.set(Y.pos.x + Math.sin(Y.heading) * f, (Y.y?.root.position.y ?? Y.pos.y) + 1.35 * s, Y.pos.z + Math.cos(Y.heading) * f); load.rotation.y = Y.heading; load.visible = !Y.dead; }
      button();
    },
    dispose() { gone = true; removeEventListener('keydown', onKey); ui.remove(); scene.remove(g0); Y.burden = 1; },
  };
}
