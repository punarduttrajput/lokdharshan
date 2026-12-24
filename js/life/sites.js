// The places of the story missions in Bhurloka (GAME_PLAN.md 3.2, Phase D), built into the world for a life:
//   the rishi's fire  a sacrificial altar on the hilltop above the village (realWorlds.js: rishi); rakshasas of
//                     Tataka's kind come for it by night (Ramayana, Bala Kanda)
//   the lake          a yaksha keeps it (Mahabharata, the Yaksha Prashna); Gajendra is seized in it (Bhagavata 8.2)
//   Ekachakra's cart  rolls from the village along the path to the grove where Baka waits (Mahabharata, Adi Parva)
//   the cave          (Phase E) at a cliff's foot in the west: with anima or prakamya, the way down to the bila-svargas
// What the missions mean (the choices, the karma, the words) is decided in live.js; this file is the world's side.
import * as THREE from 'three';
import { rockGeometry } from '../scene/realWorlds.js';
import { archIn } from '../scene/arch.js';
import { bullockCart } from '../scene/draught.js';
import { person } from './folk.js';

const CAVE = { x: -214, z: -92 }; // near where the cliffs of the west rise from the plain

export function createSites({ scene, own, glowTex, Y, real, ground, walkable, stations, trail }, L, M, A, { onAmbush, onDeliver, onFireBroken, onFireSaved } = {}) {
  const C = (h) => new THREE.Color(h), g0 = new THREE.Group(); scene.add(g0);
  const YAJNA = real.rishi || { x: 178, z: -44, top: 16 }; // the rishi's fire, on his hilltop (realWorlds.js)
  const mat = (color, o = {}) => own(new THREE.MeshStandardMaterial({ color: C(color), roughness: 0.85, ...o }));
  const box = (w, h, d, m) => new THREE.Mesh(own(new THREE.BoxGeometry(w, h, d)), m);
  const glow = (color, s, op = 1) => { const sp = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glowTex, color: C(color), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }))); sp.scale.setScalar(s); return sp; };
  const stone = real.stone || mat('#a89070'), wood = mat('#6b4a2a');
  const nearestOnTrail = (x, z) => { let bi = 0, bd = 1e9; for (let i = 0; i < trail.length; i++) { const d = Math.hypot(x - trail[i][0], z - trail[i][1]); if (d < bd) { bd = d; bi = i; } } return bi; };

  // ---- the rishi's fire: a stepped altar of brick under a shed of thatch (tools/models/blender/yajna_kit.py), the things of
  // the rite about it, and the rishi on his seat of kusha before it ----
  const fire = new THREE.Group(); fire.position.set(YAJNA.x, ground(YAJNA.x, YAJNA.z), YAJNA.z); g0.add(fire);
  const plain = new THREE.Group(); fire.add(plain); // (simple shapes, till the model comes)
  const vedi = box(3.4, 0.7, 3.4, stone); vedi.position.y = 0.35; plain.add(vedi);
  const pit = box(2.2, 0.1, 2.2, mat('#2a1a10')); pit.position.y = 0.72; plain.add(pit);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = box(0.22, 1.6, 0.22, wood); p.position.set(x * 2.6, 0.8, z * 2.6); plain.add(p); }
  const mat0 = box(1.6, 0.06, 1.2, mat('#8a6a3a')); mat0.position.set(0, 0.03, 3); plain.add(mat0);
  archIn(fire, 'yajna_kit', plain, { part: 'vedi' }); for (const part of ['things', 'shala']) archIn(fire, 'yajna_kit', null, { part });
  const rishi = person(own, 'man', { cloth: ['#c0702c', '#7a3416'], skin: '#8a5636', beard: true, sage: true }); rishi.root.position.set(0, 0.08, 3); rishi.root.rotation.y = Math.PI; rishi.act('sit'); fire.add(rishi.root);
  const flames = [glow('#ff9a2a', 3.2), glow('#ffd27a', 1.8), glow('#ff6a1a', 2.4, 0.7)]; flames.forEach((f, k) => { f.position.y = 1.1 + k * 0.25; fire.add(f); });
  const fireLight = new THREE.PointLight(C('#ff9a3a'), 40, 30, 1.6); fireLight.position.y = 2.2; fire.add(fireLight);
  let fireLevel = 1; // 1 burning, 0 broken (smoke only)

  // ---- the lake: where the path comes nearest, a dry place on the shore; the yaksha stands beside it ----
  const LK = real.lake, lake = LK ? (() => {
    let best = null, bd = 1e9;
    for (let a = 0; a < 48; a++) for (const r of [LK.r + 10, LK.r + 13, LK.r + 16]) {
      const x = LK.x + Math.sin((a / 48) * 6.283) * r, z = LK.z + Math.cos((a / 48) * 6.283) * r;
      if (!walkable(x, z)) continue; const d = Math.hypot(x - trail[nearestOnTrail(x, z)][0], z - trail[nearestOnTrail(x, z)][1]); if (d < bd) { bd = d; best = { x, z, a: (a / 48) * 6.283 }; }
    }
    return best && { ...LK, shore: best };
  })() : null;
  const yaksha = lake ? M.add('yaksha', LK.x + Math.sin(lake.shore.a + 0.35) * (LK.r + 9), LK.z + Math.cos(lake.shore.a + 0.35) * (LK.r + 9)) : null;
  // Gajendra in the shallows, and the ripples of the struggle round him; a disc of light when he is freed
  const ripple = new THREE.Mesh(own(new THREE.RingGeometry(0.8, 1, 48)), own(new THREE.MeshBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })));
  ripple.rotation.x = -Math.PI / 2; g0.add(ripple);
  const chakra = glow('#ffe7a0', 10, 0); g0.add(chakra);
  let gaj = null, chakraT = 9;

  // ---- Ekachakra's cart: along the path from the village, away toward the next place, to Baka's grove ----
  const vil = stations.find((s) => s.s.id === 'dwellers');
  const route = (() => {
    if (!vil) return null;
    const others = stations.filter((s) => s !== vil).map((s) => s.at);
    const gap = (dir) => Math.min(...others.map((a) => ((a - vil.at) * dir > 0 ? Math.abs(a - vil.at) : 1e9)), dir > 0 ? trail.length - 1 - vil.at : vil.at);
    const dir = gap(1) >= gap(-1) ? 1 : -1, n = Math.min(170, gap(dir) - 40), pts = [];
    for (let k = 14; k <= n; k += 2) pts.push(trail[vil.at + dir * k]);
    return pts.length > 10 ? pts : null;
  })();
  // (the village's own cart, laden, drawn by two bullocks: scene/draught.js)
  let left = false; const wagon = route ? bullockCart({ laden: true, oxen: true, gone: () => left }) : null, cart = wagon?.root || new THREE.Group(); cart.visible = false; cart.rotation.order = 'YXZ'; g0.add(cart);
  const baka = route ? (() => { const [x, z] = route[route.length - 1], [px, pz] = route[route.length - 3]; const dx = x - px, dz = z - pz, l = Math.hypot(dx, dz) || 1;
    return M.add('baka', x + (dx / l) * 16, z + (dz / l) * 16, { hide: true }); })() : null;
  const C_ = { on: false, s: 0, ambush: [0.22, 0.52, 0.8], raiders: [], done: false };

  // ---- Phase E: the cave at a cliff's foot in the west, the way down to the bila-svargas (SB 5.24.7) ----
  // Bhurloka cuts it into its own cliffs, a hall to walk into with the way down at its back (scene/cave.js): its
  // place is the landing before that door. Otherwise, the walkable spot near the anchor with the steepest rock
  // behind it, and a mouth set into that rock
  const cave = real.cave ? null : (() => {
    let best = null;
    for (const r of [0, 4, 8, 12, 16]) for (let a = 0; a < 16; a++) {
      const x = CAVE.x + Math.sin(a * 0.3927) * r, z = CAVE.z + Math.cos(a * 0.3927) * r; if (!walkable(x, z)) continue;
      const h = ground(x, z); let rise = 0, dir = 0;
      for (let b = 0; b < 16; b++) { const d = ground(x + Math.sin(b * 0.3927) * 9, z + Math.cos(b * 0.3927) * 9) - h; if (d > rise) { rise = d; dir = b * 0.3927; } }
      if (rise > 5 && (!best || rise > best.rise)) best = { x, z, rise, dir };
    }
    return best;
  })();
  if (cave) {
    // (right at the foot: the slope behind is steep, and a mouth set further in would be buried in it)
    const mouth = new THREE.Group(), mx = cave.x + Math.sin(cave.dir) * 1.2, mz = cave.z + Math.cos(cave.dir) * 1.2;
    mouth.position.set(mx, ground(cave.x, cave.z) - 0.3, mz); mouth.rotation.y = cave.dir + Math.PI; g0.add(mouth);
    // the jambs and lintel: weathered rocks like the land's own boulders, set into the slope
    const rockMat = own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    // (drawn simply first; then the rock-cut front modelled with Sculta, Ajanta's manner, stands in their place:
    // tools/models/cave_facade.sculta. Its doorway is cut deep, so the dark of the way down moves in behind it)
    const simple = new THREE.Group(); mouth.add(simple);
    archIn(mouth, 'cave_facade', simple, { own }).then(() => { if (!simple.parent) { dark.position.set(0, 1.8, -2.3); dark.scale.set(1.25, 1.25, 1); breath.position.set(0, 1.4, -1.6); } });
    const rock = (seed, sx, sy, sz, x, y, z, ry) => { const m = new THREE.Mesh(own(rockGeometry(seed)), rockMat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; simple.add(m); };
    rock(11, 1.7, 3.4, 2.2, -3.9, 1.7, -0.4, 0.4); rock(12, 1.6, 3.2, 2.1, 3.9, 1.6, -0.3, 1.1); rock(13, 4.6, 1.5, 2.4, 0, 5.0, -0.8, 0.2);
    rock(14, 1.3, 1.0, 1.2, -5.8, 0.4, 0.8, 2); rock(15, 1.1, 0.9, 1.0, 5.6, 0.3, 0.9, 0.7);
    const dark = new THREE.Mesh(own(new THREE.CircleGeometry(2.1, 24)), own(new THREE.MeshBasicMaterial({ color: '#030408' })));
    dark.scale.y = 1.3; dark.position.set(0, 2.5, 0.7); mouth.add(dark); // in front of the slope, which rises fast behind the foot
    const breath = glow('#7fd8ff', 4, 0.18); breath.position.set(0, 1.6, 0.2); mouth.add(breath); // jewel-light from below
  }
  function cartAt(s) { // a point along the route, and the way it faces
    const i = Math.min(route.length - 2, Math.floor(s)), f = Math.min(1, s - i), [x0, z0] = route[i], [x1, z1] = route[i + 1];
    return { x: x0 + (x1 - x0) * f, z: z0 + (z1 - z0) * f, h: Math.atan2(x1 - x0, z1 - z0) };
  }

  // ---- the rishi's fire by night: rakshasas come for it; if none is left standing, the fire burns till dawn ----
  const G = { on: false, raiders: [], night: false };
  const live = (ms) => ms.filter((m) => m.state !== 'gone' && m.state !== 'dying');
  function nightfall() {
    if (!G.on) return;
    G.night = true;
    if (Math.hypot(Y.pos.x - YAJNA.x, Y.pos.z - YAJNA.z) > 70) { G.on = false; fireLevel = 0; onFireBroken?.('away'); return; }
    G.raiders = [0, 1, 2].map((k) => { const a = k * 2.1 + 0.6, d = YAJNA.top - 1.5; return M.add('rakshasa', YAJNA.x + Math.sin(a) * d, YAJNA.z + Math.cos(a) * d, /* (over the edge of the hilltop) */ { tag: 'yajna', toward: YAJNA }); });
  }

  const at = (id) => {
    if (id === 'yajna') return { x: YAJNA.x, z: YAJNA.z + 5.4, r: 12 };
    if (id === 'lake') return lake && { x: lake.shore.x, z: lake.shore.z, r: 14 };
    if (id === 'cart') return C_.on && { ...cartAt(C_.s), r: 18 };
    if (id === 'cave') return real.cave || (cave && { x: cave.x, z: cave.z, r: 9 });
    return null;
  };

  function update(dt, t) {
    // the fire: flames flicker; broken, only a smoulder
    flames.forEach((f, k) => { f.material.opacity = fireLevel * (0.65 + Math.sin(t * (9 + k * 3) + k) * 0.25) + (1 - fireLevel) * 0.08; f.scale.setScalar((2 + k * 0.6) * (0.4 + fireLevel * 0.6) * (1 + Math.sin(t * 7 + k * 2) * 0.08)); });
    fireLight.intensity = 10 + fireLevel * (30 + Math.sin(t * 11) * 6);
    if (Math.hypot(Y.pos.x - YAJNA.x, Y.pos.z - YAJNA.z) < 90) { rishi.act(fireLevel < 0.5 ? 'idle' : 'sit'); rishi.update(dt); } // (he rises only when his fire is fouled)
    if (fireLevel < 1 && !G.on) fireLevel = Math.min(1, fireLevel + dt * 0.02); // the rishi lights it again, in time
    // the raiders creep toward the fire while they are not hunting the yatri; one that reaches it breaks it
    if (G.on && G.raiders.length) {
      for (const m of live(G.raiders)) {
        if (m.state === 'idle') { const dx = YAJNA.x - m.home.x, dz = YAJNA.z - m.home.z, l = Math.hypot(dx, dz); if (l > 1) { m.home.x += (dx / l) * dt * 3; m.home.z += (dz / l) * dt * 3; } }
        // (one fighting the yatri beside the fire is held off; one that creeps up unopposed fouls it)
        if ((m.state === 'idle' || m.state === 'home') && Math.hypot(m.pos.x - YAJNA.x, m.pos.z - YAJNA.z) < 4.5) { G.on = false; fireLevel = 0; live(G.raiders).forEach((r) => { r.state = 'dying'; r.t = 0; }); G.raiders = []; onFireBroken?.('reached'); break; }
      }
      if (G.on && !live(G.raiders).length) { G.on = false; G.raiders = []; onFireSaved?.(); }
    }
    // the cart rolls only with the yatri beside it, and stops while Baka's servants are on the road
    if (C_.on && route) {
      const p = cartAt(C_.s), d = Math.hypot(Y.pos.x - p.x, Y.pos.z - p.z), blocked = live(C_.raiders).length > 0;
      const go = !blocked && d < 18; if (go) C_.s = Math.min(route.length - 1.001, C_.s + dt * 1.6);
      const q = cartAt(C_.s), e = Math.min(1, dt * 4), sx = Math.sin(q.h) * 2, sz = Math.cos(q.h) * 2, hf = ground(q.x + sx, q.z + sz), hb = ground(q.x - sx, q.z - sz);
      cart.position.set(q.x, (hf + hb) / 2, q.z); cart.rotation.y += Math.atan2(Math.sin(q.h - cart.rotation.y), Math.cos(q.h - cart.rotation.y)) * e; cart.rotation.x += (-Math.atan2(hf - hb, 4) - cart.rotation.x) * e;
      if (go) wagon.roll(dt * 1.6 * 1.5); wagon.update(dt, go);
      const frac = C_.s / (route.length - 1);
      if (C_.ambush.length && frac >= C_.ambush[0]) {
        C_.ambush.shift();
        // they step out onto the road a little ahead (on the road itself: a monster walks straight, and the land
        // beside the path may be river or rock between it and the cart)
        C_.raiders = [5, 7].map((k) => { const a = cartAt(Math.min(route.length - 1.001, C_.s + k)); return M.add('rakshasa', a.x, a.z, { tag: 'cart' }); });
        onAmbush?.();
      }
      if (frac > 0.995 && !blocked) { C_.on = false; C_.done = true; if (baka) baka.hide = false; onDeliver?.(); C_.left = 9; }
    }
    // nine seconds of the game's own time after the delivery (none pass while the world waits, or after it is left),
    // the cart and Baka are gone from the grove
    if (C_.left > 0 && (C_.left -= dt) <= 0) { cart.visible = false; if (baka) baka.hide = true; }
    // Gajendra's struggle: ripples while he is held; the disc of light when he is freed
    if (gaj) { ripple.material.opacity = 0.5 + Math.sin(t * 6) * 0.2; ripple.scale.setScalar(4 + Math.sin(t * 3) * 0.8); }
    chakraT += dt; chakra.material.opacity = Math.max(0, 1 - chakraT * 0.5); chakra.scale.setScalar(6 + chakraT * 10); chakra.material.rotation = chakraT * 6;
  }

  return {
    at, lake, route, update, nightfall,
    // dawn: rakshasas cannot bear the light; a fire still burning has been guarded through the night
    daybreak() { G.night = false; if (G.on && G.raiders.length) { live(G.raiders).forEach((r) => { r.state = 'dying'; r.t = 0; }); G.on = false; G.raiders = []; onFireSaved?.(); } },
    // the rishi's fire is guarded from this night on
    guard(on) { G.on = on; },
    get guarding() { return G.on; },
    get cartOn() { return C_.on; },
    startCart() { if (!route || C_.on || C_.done) return false; C_.on = true; C_.s = 0; cart.visible = true; return true; },
    // the elephant is led into the shallows, held fast; freed, he walks out and the light shines over the water
    gajendra() {
      const el = A.list.find((a) => a.kind === 'elephant'); if (!lake || !el) return false;
      const x = LK.x + Math.sin(lake.shore.a - 0.3) * (LK.r + 4), z = LK.z + Math.cos(lake.shore.a - 0.3) * (LK.r + 4);
      el.home.set(x, z); el.pos.set(x, z); el.heading = lake.shore.a + Math.PI; gaj = el; el.held = true; ripple.position.set(x, real.waterLevel + 0.05, z); return true;
    },
    freeGajendra() {
      if (!gaj) return; chakra.position.set(gaj.pos.x, real.waterLevel + 6, gaj.pos.y); chakraT = 0; ripple.material.opacity = 0;
      const x = lake.shore.x + Math.sin(lake.shore.a + 1.2) * 8, z = lake.shore.z + Math.cos(lake.shore.a + 1.2) * 8; gaj.home.set(x, z); gaj.pos.set(x, z); gaj.held = false; gaj.state = 'rest'; gaj.t = 0; gaj.wait = 8; gaj = null;
    },
    get yaksha() { return yaksha; },
    dispose() { left = true; wagon?.dispose(); scene.remove(g0); },
  };
}
