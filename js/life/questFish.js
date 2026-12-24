// The little fish (Bhagavata Purana 8.24): from the river to a pot, to the village's well, down the old channels to the
// tank, and at last to the ocean, growing all the way; it is Matsya. The puzzle is the water: four gate stones on the
// channels north of the village, each moving more than one gate, turned until the water reaches the tank and none of
// it runs out into the fields. The short way always spills (the tank's stone is roped to the western field's gate).
import { GLADES } from '../scene/realWorlds.js';
import { archIn } from '../scene/arch.js';
import { channelWater, channelUV } from '../scene/water.js';

const BANK = { x: 32, z: -228 }, WELL = { x: 70, z: -235 }, SEA = { x: -19, z: -374 }, F = GLADES.gates;
// the channels, in the field's own frame (z grows to the north): corners, then the reaches between them
const P = { src: [0, -12.5], fork: [0, -7.5], west: [-7, -2], east: [7, -2], fieldW: [-12.6, -2], fieldE: [12.6, -2], meet: [0, 4.5], tank: [0, 7.6] };
const RUN = [['src', 'fork', -1], ['fork', 'west', 0], ['fork', 'east', 1], ['west', 'fieldW', 2], ['west', 'meet', 3], ['east', 'fieldE', 4], ['east', 'meet', 5], ['meet', 'tank', 6]];
const STONES = [{ at: [2.6, -9], turns: [0, 1] }, { at: [-8.8, 1.6], turns: [2, 3] }, { at: [8.8, 1.6], turns: [4, 5] }, { at: [2.8, 5.6], turns: [6, 2] }];
const START = [1, 0, 1, 0, 1, 0, 0], SOLVED = [0, 1, 0, 0, 0, 1, 1], TANK = [0, 11];

export function flow(open) { // which corners the water reaches
  const wet = new Set(['src']); let more = true;
  while (more) { more = false; for (const [a, b, g] of RUN) if ((g < 0 || open[g]) && wet.has(a) !== wet.has(b) && !/^field|^tank/.test(wet.has(a) ? a : b)) { wet.add(a); wet.add(b); more = true; } }
  return wet;
}
export const spills = (open) => { const w = flow(open); return w.has('fieldW') || w.has('fieldE'); };
export const solved = (open) => flow(open).has('tank') && !spills(open);
export const puzzle = { START, SOLVED, STONES };

export default function fish(Q) {
  const { THREE, g0, mat, mesh, h, Y, L, tell, sfx } = Q, S = Q.S('fish'), g = new THREE.Group(); g0.add(g);
  const at = ([x, z]) => [F.x + x, F.z + z], WL = Q.real.waterLevel, sea = Q.real.water;
  const golden = (s, flat) => Q.part('birds_fish', 'suvarna', s, flat);

  // ---- the fish at the river's edge, before it is taken up ----
  const first = new THREE.Group(), little = golden(0.55), shine = Q.glow('#ffd36a', 1.5, 0.7); first.add(little, shine); first.position.set(BANK.x - 2.4, WL + 0.1, BANK.z); g.add(first);
  const ripple = new THREE.Mesh(Q.own(new THREE.RingGeometry(0.8, 1, 32)), Q.own(new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0.5, depthWrite: false }))); ripple.rotation.x = -Math.PI / 2; ripple.position.set(BANK.x - 2.4, WL + 0.06, BANK.z); g.add(ripple);
  // ---- the pot of water it is carried in, and the great fish carried in the arms ----
  const clay = mat('#a4552c', { side: THREE.DoubleSide }), water = mat('#4fa9c0', { transparent: true, opacity: 0.88, roughness: 0.15, emissive: new THREE.Color('#0d3a4a') });
  const pot = new THREE.Group(); { const p = [[0.02, 0], [0.24, 0.04], [0.36, 0.2], [0.34, 0.36], [0.22, 0.46], [0.27, 0.52]].map(([x, y]) => new THREE.Vector2(x, y)); pot.add(mesh(new THREE.LatheGeometry(p, 20), clay)); const w = mesh(new THREE.CircleGeometry(0.23, 20), water, 0, 0.45, 0); w.rotation.x = -Math.PI / 2; pot.add(w); const f = golden(0.36, true); f.position.y = 0.5; pot.add(f, Q.glow('#ffd36a', 0.8, 0.22)); }
  const arms = new THREE.Group(); { const f = golden(1.9, true); f.rotation.y = Math.PI / 2; arms.add(f, Q.glow('#ffd36a', 2.4, 0.14)); }

  // ---- the channels: beds of trodden earth with raised banks, the water in each its own sheet ----
  const earth = mat('#5a4128'), bank = mat('#8a6a42'), kit = (to, part, places, age = 'gate') => archIn(to, 'gates_kit', null, { part, places, age }); // (models/arch/gates_kit.glb)
  const strip = (a, b, w, lift, m) => { // a ribbon over the ground from a to b
    const [x0, z0] = at(a), [x1, z1] = at(b), n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, z1 - z0))), l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l * w / 2, nz = (x1 - x0) / l * w / 2, v = [], ix = [];
    for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n, y = Math.max(h(x, z), h(x + nx, z + nz), h(x - nx, z - nz)) + lift; v.push(x + nx, y, z + nz, x - nx, y, z - nz); if (k < n) { const i = k * 2; ix.push(i, i + 2, i + 1, i + 1, i + 2, i + 3); } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.setAttribute('aSide', new THREE.Float32BufferAttribute(v.slice(0, v.length / 3).map((_, i) => (i % 2 ? 1 : -1)), 1)); q.setIndex(ix); q.computeVertexNormals();
    if (q.attributes.normal.getY(0) < 0) { q.setIndex(ix.map((_, i) => ix[i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i])); q.computeVertexNormals(); } channelUV(sea, q); const o = mesh(q, m); o.userData.ends = [v[1], v[v.length - 2]]; o.castShadow = false; g.add(o); return o; };
  earth.side = bank.side = water.side = THREE.DoubleSide;
  // the water in them is the sea's own (scene/water.js), running from the source
  const fill = (m, v) => { m.opacity = v; m.userData.own.w = v / 0.9; };
  const sheets = RUN.map(([a, b, gate], i) => { strip(P[a], P[b], 2.5, 0.07, bank); strip(P[a], P[b], 1.5, 0.13, earth); const dx = P[b][0] - P[a][0], dz = P[b][1] - P[a][1], l = Math.hypot(dx, dz), m = Q.own(channelWater(sea, (dx / l) * 0.8, (dz / l) * 0.8, 1.9)); fill(m, 0); const o = strip(P[a], P[b], 1.36, 0.2 + i * 0.004, m); o.receiveShadow = false; o.visible = false; return { o, m, a, b, gate }; });
  // where they meet and turn, a round of water a hair lower, so that no corner is left dry
  const bends = ['fork', 'west', 'east', 'meet'].map((c) => { const [x, z] = at(P[c]), y = Math.min(...sheets.flatMap((s) => (s.a === c ? [s.o.userData.ends[0]] : s.b === c ? [s.o.userData.ends[1]] : []))) - 0.012, q = new THREE.CircleGeometry(0.72, 28).rotateX(-Math.PI / 2);
    q.setAttribute('aSide', new THREE.Float32BufferAttribute(Array.from({ length: q.attributes.position.count }, (_, i) => (i ? 0.95 : 0)), 1)); const m = Q.own(channelWater(sea, 0, 0, 1.9)), o = mesh(channelUV(sea, q, x, z), m, x, y, z); fill(m, 0); o.castShadow = o.receiveShadow = o.visible = false; o.renderOrder = 1; g.add(o); return { c, m, o }; });
  // the gates across them (each leaf stands up when it is open), and stones along the edges of the channels between
  const doors = RUN.filter(([, , k]) => k >= 0).map(([a, b]) => { const [ax, az] = at(P[a]), [bx, bz] = at(P[b]), x = (ax + bx) / 2, z = (az + bz) / 2; return { x, y: h(x, z), z, ry: Math.atan2(bx - ax, bz - az) }; }); kit(g, 'gate_frame', doors);
  const gates = doors.map((d) => { const o = new THREE.Group(), slab = Q.part('gates_kit', 'gate_leaf'); o.position.set(d.x, d.y, d.z); o.rotation.y = d.ry; slab.position.y = 0.5; o.add(slab); g.add(o); return { slab, y: 0.5 }; });
  { const edge = []; for (const [a, b, k] of RUN) { const [ax, az] = at(P[a]), [bx, bz] = at(P[b]), l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, ry = Math.atan2(ux, uz);
    for (let d = a === 'src' ? 0.5 : 1.9; d < l - (/^(field|tank)/.test(b) ? 0.5 : 1.9); d += 0.98) if (k < 0 || Math.abs(d - l / 2) > 2.4) for (const s of [-1, 1]) { const x = ax + ux * d + uz * s * 0.92, z = az + uz * d - ux * s * 0.92; edge.push({ x, y: h(x, z) + 0.06, z, ry }); } } kit(g, 'curb', edge); }
  // the gate stones, a wheel on a post; the tank with its rim; the two fields
  const posts = STONES.map(({ at: p }) => { const [x, z] = at(p); return { x, y: h(x, z), z }; }); kit(g, 'wheel_post', posts);
  const wheels = posts.map((p) => { const wheel = new THREE.Group(), lamp = Q.glow('#ffcf70', 1.6, 0.5); wheel.position.set(p.x, p.y + 1.35, p.z); lamp.position.set(p.x, p.y + 1.85, p.z); kit(wheel, 'wheel', [{}]); g.add(wheel, lamp); return { wheel, turn: 0, lamp }; });
  const [tx, tz] = at(TANK), ty = h(tx, tz); kit(g, 'tank', [{ x: tx, y: ty, z: tz }]); const bed = mesh(new THREE.CircleGeometry(3.6, 32), earth, tx, ty + 0.12, tz); bed.rotation.x = -Math.PI / 2;
  const round = new THREE.CircleGeometry(3.5, 40).rotateX(-Math.PI / 2); round.setAttribute('aSide', new THREE.Float32BufferAttribute(Array.from({ length: round.attributes.position.count }, (_, i) => (i ? 1 : 0)), 1));
  const pool = mesh(channelUV(sea, round, tx, tz), Q.own(channelWater(sea, 0, 0, 5)), tx, ty + 0.16, tz); fill(pool.material, 0); pool.castShadow = pool.receiveShadow = false; g.add(bed, pool);
  { const crop = []; for (const [x, z] of [P.fieldW, P.fieldE]) { const [fx, fz] = at([x + Math.sign(x) * 2.1, z]); for (let k = 0; k < 35; k++) { const px = fx + (k % 5 - 2) * 0.72 + Math.sin(k * 7.3) * 0.14, pz = fz + (Math.floor(k / 5) - 3) * 0.86 + Math.cos(k * 5.1) * 0.14; crop.push({ x: px, y: h(px, pz) - 0.03, z: pz, ry: k * 2.4, sx: 1, sy: 0.92 + 0.16 * ((k * 0.618) % 1), sz: 1 }); } } kit(g, 'crop', crop, null); }
  // the rope from the tank's stone to the western field's gate: what it moves can be seen
  { const [ax, az] = at(STONES[3].at), [bx, bz] = at([(P.west[0] + P.fieldW[0]) / 2, P.west[1]]), a = new THREE.Vector3(ax, h(ax, az) + 1.12, az), b = new THREE.Vector3(bx, h(bx, bz) + 2.3, bz + 1.62), m = a.clone().lerp(b, 0.5); m.y -= 0.7; g.add(mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 16, 0.05, 5), mat('#c9a868'))); }

  S.open ??= [...START]; let swim = -1, big = null, bigT = 0;
  const swimmer = golden(1), swimGlow = Q.glow('#ffd36a', 2, 0.6); swimmer.add(swimGlow); swimmer.visible = false; g.add(swimmer);
  const spill = () => spills(S.open);
  const HINT = 'The western way always spills: the tank’s stone is roped to that field’s gate. Send the water round by the east';
  function through() { S.open = [...SOLVED]; S.stage = 'swim'; swim = 0; tell.coach(); tell.toast('The water finds its way', 'The little fish comes down with it'); sfx('river', 0.5, { dur: 5 }); tell.save(); }
  function turn(k) {
    for (const i of STONES[k].turns) S.open[i] = S.open[i] ? 0 : 1; wheels[k].turn += 1.047; sfx('river', 0.35, { dur: 2 }); tell.save();
    if (solved(S.open)) { through(); return; }
    if (spill()) tell.toast('The water runs out into the field', 'Shut that way, and open another');
    // (three pulls are enough, and the water spills until the last of them: only pulls past those count as wrong)
    S.pulls = (S.pulls || 0) + 1; if (S.pulls >= 4 && S.pulls % 2 === 0) Q.wrong('fish', HINT, through);
  }

  // ---- the makaras that lie at the sea steps, and snap ----
  const jaws = [-1, 1].map((s) => { const o = new THREE.Group(), m = Q.part('sea_monsters', 'makara', 0.85), j = Q.part('sea_monsters', 'makara_jaw', 0.85); j.position.set(0, -0.1, 1.45); o.add(m, j); o.position.set(SEA.x + s * 4, WL + 0.1, SEA.z - 7); o.rotation.y = -s * 0.22; o.visible = false; g.add(o);
    const r = new THREE.Mesh(Q.own(new THREE.RingGeometry(2.3, 2.6, 40)), Q.own(new THREE.MeshBasicMaterial({ color: '#ff4a2a', transparent: true, opacity: 0, depthWrite: false, depthTest: false }))); r.rotation.x = -Math.PI / 2; r.position.set(SEA.x + s * 1.6, h(SEA.x, SEA.z + 3.4) + 0.3, SEA.z + 3.4); r.renderOrder = 4; g.add(r); return { o, r, s, j }; });
  let snap = 0, bit = false, told = false;

  function takeUp() { L.missions.fish = 'active'; S.stage = 'pot'; tell.record('errand', { name: 'the little fish' }); tell.save(); hold(); tell.toast('The fish swims round in your pot', 'Carry it to the village well: follow the tall light'); }
  function hold() { if (Q.active('fish') && S.stage === 'pot') Q.carry(pot, 0.85); else if (Q.active('fish') && S.stage === 'carry') Q.carry(arms, 0.6); }
  function rise() { // the ocean: it grows past all measure
    Q.carry(null); S.stage = 'sea'; tell.coach(); bigT = 0; big = new THREE.Group(); const f = golden(30), horn = mesh(new THREE.ConeGeometry(0.55, 7, 14), mat('#ffe3a0', { emissive: new THREE.Color('#a86a10') }), 0, 8, 6.4), l = Q.glow('#ffd98a', 52, 0.4); horn.rotation.x = 0.4; big.add(f, horn, l); big.position.set(SEA.x, WL - 20, SEA.z - 30); g.add(big); sfx('waves', 0.7, { dur: 6 }); }
  function reveal() {
    tell.say({ pic: 'vishnu', kicker: 'Matsya', title: 'The fish is the Lord himself', text: '“You kept me when I was small enough to die in your hand. When the waters cover the three worlds I will come for the seers, the seeds and the Vedas, and draw their boat by my horn.” The great fish turns, and the sea closes over it like a gate of gold.', src: 'Bhagavata Purana 8.24', face: { x: SEA.x, z: SEA.z - 30 },
      buttons: [['Bow to Matsya', () => { Q.finish('fish', 'the little fish', 'the water gates'); bigT = 100; }]] });
  }
  hold();

  return {
    at() { if (Q.done('fish')) return null; const s = Q.active('fish') ? S.stage : null; if (!s) return BANK; if (s === 'pot') return WELL; if (s === 'well' || s === 'swim') return { x: F.x, z: F.z - 4 }; if (s === 'lake') return { x: tx, z: tz }; return SEA; },
    goal: () => ({ pot: 'Carry the fish to the village well', well: 'Turn the gate stones north of the village, so that the water reaches the tank', swim: 'The fish is coming down the channel', lake: 'It has outgrown the tank: lift it out', carry: 'Carry it to the ocean, at Varaha’s shore' }[S.stage]),
    update(dt) {
      if (L.age < 12 || Q.done('fish')) return;
      if (!Q.active('fish')) { if (Q.enters('fish', BANK.x, BANK.z, 5)) Q.ask('fish', null, { kicker: 'The river', title: 'The little fish is here again', text: '“They are hunting me still,” says the fish, at the very edge of the water. “Will you take me now?”', yes: 'Take it up' }, takeUp); return; }
      const s = S.stage;
      if (s === 'pot') Q.offer('Let the fish into the well', WELL.x, WELL.z, 6.5, () => { Q.carry(null); S.stage = 'well'; tell.save(); sfx('river', 0.4, { dur: 2 });
        tell.say({ kicker: 'The village well', title: 'By nightfall it has filled the well', text: '“This is too small for me, friend,” says the fish. The well feeds the old channels north of the village, and they feed the tank. But the gates are set wrong, and the water runs out into the fields.', src: 'The channels and their gates are this game’s own', buttons: [['Go to the gates', () => tell.toast('The gate stones are north of the village', 'Turn them until the water reaches the tank, and none runs into the fields')]] }); });
      if (s === 'well') { if (Q.enters('gates', F.x, F.z, 14)) tell.coach('The water gates', 'Each stone moves more than one gate. Bring the water to the tank, and none to the fields'); else if (Q.dist(F.x, F.z) > 19) tell.coach(); }
      if (s === 'lake') Q.offer('Lift the great fish out', tx, tz, 6.4, () => { S.stage = 'carry'; tell.save(); hold(); tell.toast('It is as long as you can reach', 'It is heavy. Carry it to the ocean, at Varaha’s shore'); });
      if (s === 'carry') {
        const d = Q.dist(SEA.x, SEA.z);
        if (!S.raid && d < 125) { S.raid = 1; const [x, z] = [Y.pos.x + Math.sin(Y.heading) * 16, Y.pos.z + Math.cos(Y.heading) * 16]; tell.raid(x, z, 2, 'fish'); tell.toast('Rakshasas smell the fish!', 'Strike with F, dodge with Q'); }
        // the makaras: a ring closes, then the jaws; between two snaps there is time to go through
        if (d < 26) {
          if (!told) { told = true; tell.toast('Makaras lie at the sea steps', 'Wait for them to snap, then go between them'); }
          snap += dt; const u = snap % 4.8, warn = u > 3 && u < 4.4; if (u < 3) bit = false;
          if (u >= 4.4 && !bit) { bit = true; sfx('waves', 0.4, { dur: 1 }); if (jaws.some((j) => Math.hypot(Y.pos.x - j.r.position.x, Y.pos.z - j.r.position.z) < 2.7)) { tell.faint(14); tell.toast('The makara’s jaws close on you', 'You hold the fish fast. Go back a step, and wait'); } }
          jaws.forEach((j) => { j.r.material.opacity = warn ? 0.4 + (u - 3) * 0.35 : 0; j.r.scale.setScalar(warn ? 1.5 - (u - 3) * 0.36 : 1); });
        } else jaws.forEach((j) => { j.r.material.opacity = 0; });
        Q.offer('Let the fish into the ocean', SEA.x, SEA.z, 3.6, rise);
      }
      if (s !== 'carry') jaws.forEach((j) => { j.r.material.opacity = 0; });
      if (s === 'sea') { if (!big) { bigT = 2.6; S.stage = 'sea'; rise(); } bigT += dt; if (bigT > 3.4 && bigT < 90) { bigT = 50; reveal(); } }
      if (S.stage === 'well') STONES.forEach((q, k) => { const [x, z] = at(q.at); Q.offer('Turn the gate stone', x, z, 2.6, () => turn(k)); });
    },
    look(dt, t) {
      const close = Q.dist(F.x, F.z) < 170; g.visible = close || Q.dist(SEA.x, SEA.z) < 170 || Q.dist(BANK.x, BANK.z) < 170 || !!big; if (!g.visible) return;
      first.visible = ripple.visible = L.age >= 12 && !Q.active('fish') && !Q.done('fish');
      if (first.visible) { const u = (t * 0.45) % 1, j = Math.max(0, Math.sin(u * 6.283)); first.position.y = WL - 0.1 + j * 1.1; first.rotation.set(-Math.cos(u * 6.283) * 0.9 * (j > 0 ? 1 : 0), t * 0.4, 0); shine.material.opacity = 0.4 + j * 0.5; ripple.scale.setScalar(0.6 + ((u + 0.5) % 1) * 2); ripple.material.opacity = 0.6 * (1 - ((u + 0.5) % 1)); }
      if (close) {
        // (once the fish has gone down, the water stays where the player sent it)
        const run = Q.done('fish') || (S.stage && S.stage !== 'pot'), wet = run ? flow(S.open) : new Set();
        sheets.forEach((s) => { const on = wet.has(s.a) && wet.has(s.b) && (s.gate < 0 || S.open[s.gate]); fill(s.m, s.m.opacity + ((on ? 0.9 : 0) - s.m.opacity) * Math.min(1, dt * 2.5)); s.o.visible = s.m.opacity > 0.02; });
        bends.forEach((s) => { fill(s.m, s.m.opacity + ((wet.has(s.c) ? 0.9 : 0) - s.m.opacity) * Math.min(1, dt * 2.5)); s.o.visible = s.m.opacity > 0.02; });
        gates.forEach((q, k) => { const want = S.open[k] ? 1.85 : 0.5; q.y += (want - q.y) * Math.min(1, dt * 4); q.slab.position.y = q.y; });
        wheels.forEach((q) => { q.wheel.rotation.y += (q.turn - q.wheel.rotation.y) * Math.min(1, dt * 5); q.lamp.material.opacity = S.stage === 'well' ? 0.45 + 0.15 * Math.sin(t * 3) : 0.12; });
        const full = Q.done('fish') || ['swim', 'lake', 'carry', 'sea'].includes(S.stage) ? 0.9 : 0; fill(pool.material, pool.material.opacity + (full - pool.material.opacity) * Math.min(1, dt)); pool.position.y = ty + 0.14 + 0.2 * (pool.material.opacity / 0.9); pool.visible = pool.material.opacity > 0.02;
        // the fish comes down the eastern way, growing
        if (S.stage === 'swim' && swim < 0) swim = 0;
        if (swim >= 0 && S.stage === 'swim') { swim += dt / 8; const way = ['src', 'fork', 'east', 'meet', 'tank'].map((k) => P[k]).concat([TANK]), u = Math.min(0.9999, swim) * (way.length - 1), i = Math.floor(u), f = u - i, x = F.x + way[i][0] + (way[i + 1][0] - way[i][0]) * f, z = F.z + way[i][1] + (way[i + 1][1] - way[i][1]) * f;
          swimmer.position.set(x, h(x, z) + 0.4, z); swimmer.rotation.y = Math.atan2(way[i + 1][0] - way[i][0], way[i + 1][1] - way[i][1]) + Math.sin(t * 9) * 0.2; swimmer.scale.setScalar(0.7 + swim * 1.5);
          if (swim >= 1) { S.stage = 'lake'; tell.save(); tell.toast('It fills the tank from side to side', '“There is no room for me here either,” says the fish'); } }
        swimmer.visible = S.stage === 'swim' || S.stage === 'lake';
        if (S.stage === 'lake') { swimmer.position.set(tx + Math.sin(t * 0.7) * 1.5, ty + 0.45, tz + Math.cos(t * 0.7) * 1.5); swimmer.rotation.y = t * 0.7 + Math.PI / 2; swimmer.scale.setScalar(2.2); }
      }
      const sea = Q.active('fish') && S.stage === 'carry'; jaws.forEach((j) => { j.o.visible = sea; if (sea) { const u = snap % 4.8; const out = u > 4.35 ? 1 : u > 3 ? -0.25 : 0; j.lunge = (j.lunge || 0) + (out - (j.lunge || 0)) * Math.min(1, dt * (out === 1 ? 14 : 3)); j.o.position.z = SEA.z - 7 + j.lunge * 5; j.o.position.y = WL + 0.1 + Math.sin(t * 1.4 + j.s) * 0.15 + Math.max(0, j.lunge) * 0.9; j.j.rotation.x = u > 3 && u < 4.5 ? 0.55 : 0.08; } });
      if (big) { const k = Math.min(1, bigT / 3); big.position.y = WL - 20 + k * 20.6 - (bigT >= 100 ? Math.min(26, (bigT - 100) * 4) : 0) + Math.sin(t) * 0.3; big.rotation.y = 0.45 + Math.sin(t * 0.5) * 0.15; if (bigT >= 100) { bigT += dt; if (bigT > 108) { g.remove(big); big = null; } } }
    },
  };
}
