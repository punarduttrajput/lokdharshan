// The monsters of Bhurloka: rakshasas that hunt the forest edges and bhutas that drift between the places.
// Built like the six inner enemies (smoke and embers, until their own bodies have loaded: monsterFigure.js) and, like them, they dissolve into
// light when overcome: no blood, fit for every age (GAME_PLAN.md 3.7).
// Each one waits near its home, hunts the yatri when they come near, winds up (its aura flares and a ring
// marks where it will strike), lunges, and is open for a moment after. The yatri strikes (F) and dodges (Q).
import * as THREE from 'three';
import { sample, VERT, SMOKE_FRAG, EMBER_FRAG } from '../scene/smokeBody.js';
import { loadFigure, makeFigure } from './monsterFigure.js';
import { loadArch, archCopy } from '../scene/arch.js';
import { createFire, REACH, HALF } from './fireBreath.js';

const C = (h) => new THREE.Color(h), GOLD = C('#ffd77a'), CALM = C('#f4f0ff'), SQUASH = 0.18;
// (the table of kinds is in kinds.js, which imports nothing, so tests/balance.test.mjs can check its numbers)
import { KINDS } from './kinds.js';
export { KINDS };

export function createMonsters({ scene, own, time, renderer, camera, glowTex, Y, ground, walkable, sfx, onHit, onSlay, onHunt, spare, turns = () => 2 }) {
  const px = { value: 1 }, geos = {}, list = []; let gone = false; // (gone: this world has been left)
  const ringTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.strokeStyle = 'rgba(255,80,40,.9)'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 56, 0, 6.283); g.stroke(); return own(new THREE.CanvasTexture(c)); })();
  const ringGeo = own(new THREE.PlaneGeometry(1, 1)), dbs = new THREE.Vector2(); // (dbs: the drawing buffer's size, read each frame)

  const fire = createFire({ scene, own, renderer, camera, ground }), mouthV = new THREE.Vector3(), dirV = new THREE.Vector3();
  // the figure, when it has come: the smoke and the glowing eyes give way to it (the smoke returns as it dissolves)
  function embody(f, K) {
    f.asked = true; if (K.figure) loadFigure(K.figure).then((S) => {
      if (gone || f.freed) return;
      f.model = makeFigure(S, K.figure, K.tint); f.group.add(f.model.object);
      f.smoke.visible = f.ember.visible = false; f.eyes.forEach((e) => { e.visible = false; }); if (K.still) f.aura.material.opacity = 0.1;
    }).catch((err) => console.warn('A monster\'s figure did not load; the smoke figure stays.', err));
  }
  // each monster's own materials are its own to free when it is gone (release); the shapes, textures and the ring's
  // plane are shared by all of them and freed with the world
  function figure(kind) {
    const K = KINDS[kind], mats = [], mine = (m) => { mats.push(m); return m; };
    geos[kind] ??= { smoke: own(sample(2400, kind)), ember: own(sample(320, kind)) };
    const U = { uTime: time, uPx: px, uS: { value: K.scale }, uDiss: { value: 0 }, uAlpha: { value: 1 }, uFlash: { value: 0 }, uColor: { value: C(K.color) }, uGold: { value: GOLD } };
    const group = new THREE.Group();
    const smoke = new THREE.Points(geos[kind].smoke, mine(new THREE.ShaderMaterial({ uniforms: { ...U, uSize: { value: 0.85 }, uOut: { value: 0 } }, vertexShader: VERT, fragmentShader: SMOKE_FRAG, transparent: true, depthWrite: false })));
    const ember = new THREE.Points(geos[kind].ember, mine(new THREE.ShaderMaterial({ uniforms: { ...U, uSize: { value: 0.18 }, uOut: { value: 0.5 } }, vertexShader: VERT, fragmentShader: EMBER_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    smoke.frustumCulled = ember.frustumCulled = false; smoke.renderOrder = 2; ember.renderOrder = 3; group.add(smoke, ember);
    const eyes = [-0.24, 0.24].map((x) => { const s = new THREE.Sprite(mine(new THREE.SpriteMaterial({ map: glowTex, color: C(K.color).lerp(C('#ffffff'), 0.3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
      s.scale.setScalar(0.6); s.position.set(x, 5.08, 0.52); group.add(s); return s; });
    const aura = new THREE.Sprite(mine(new THREE.SpriteMaterial({ map: glowTex, color: C(K.color), transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })));
    aura.scale.set(7, 8.5, 1); aura.position.y = 3.6; group.add(aura);
    const ring = new THREE.Mesh(ringGeo, mine(new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, opacity: 0 })));
    ring.rotation.x = -Math.PI / 2; scene.add(ring);
    scene.add(group);
    const f = { group, U, eyes, aura, ring, smoke, ember, model: null, mats };
    if (!K.still) embody(f, K); // (one who keeps his place gets his body as the yatri comes his way: update)
    // the dead tree it hangs in, standing at its home
    if (K.hangs) loadArch('tomb_tree').then((gl) => { if (gone || f.freed) return; const t = archCopy(gl, { part: 'tomb_tree' }); if (!t) return; f.tree = new THREE.Group(); f.tree.add(t); f.tree.rotation.order = 'YXZ'; f.tree.visible = false; scene.add(f.tree); }).catch(() => {});
    return f;
  }

  // ---- adding one: at its home, waiting ----
  function add(kind, x, z, extra = {}) {
    const K = KINDS[kind], f = figure(kind), y = ground(x, z);
    const m = { kind, K, f, hp: K.hp, home: new THREE.Vector3(x, y, z), pos: new THREE.Vector3(x, y, z), state: 'idle', t: 0, hitT: -9, aim: new THREE.Vector3(), dormant: !!K.friend, turn: Math.random() * 6.283, ...extra };
    f.group.position.copy(m.pos); list.push(m); return m;
  }

  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // what a blow or an astra can reach: not the dead, not the dissolving, and never a friend
  const foe = (m) => m.state !== 'gone' && m.state !== 'dying' && !m.K.friend;
  function glide(m, tx, tz, speed, dt) {
    const dx = tx - m.pos.x, dz = tz - m.pos.z, l = Math.hypot(dx, dz); if (l < 0.05) return;
    const s = Math.min(l, speed * dt), a = Math.atan2(dx, dz), free = (b) => { const x = m.pos.x + Math.sin(b) * s, z = m.pos.z + Math.cos(b) * s; if (!walkable(x, z)) return false; m.pos.x = x; m.pos.z = z; return true; };
    if (free(a) || !s) return;
    // something in the way (a cart, a wall): round it, keeping to the side it began on until that is shut too
    m.round ??= Math.random() < 0.5 ? 1 : -1;
    for (let k = 0; k < 2; k++) { for (const b of [0.5, 1, 1.5, 2, 2.5]) if (free(a + b * m.round)) return; m.round = -m.round; }
    m.pos.x += Math.sin(a) * s; m.pos.z += Math.cos(a) * s; // (shut in on every side: straight out)
  }

  // ---- the yatri's strike: everything close and in front is hit ----
  // crit: a strike right after a perfect dodge lands as hard as one on a monster left open. The monsters it reached
  // are kept in `hits` (with the damage each took), for the numbers that rise from them (fx.js)
  const hits = [];
  function strike(crit = false) {
    hits.length = 0;
    // the blow turns toward the nearest monster within reach, so a strike is never wasted on the camera's angle
    let near = null, nd = 5.2;
    for (const m of list) { if (!foe(m)) continue; const d = flat(m.pos, Y.pos); if (d < nd) { nd = d; near = m; } }
    if (near) Y.heading = Math.atan2(near.pos.x - Y.pos.x, near.pos.z - Y.pos.z);
    const fx = Math.sin(Y.heading), fz = Math.cos(Y.heading); let hit = 0;
    for (const m of list) {
      if (!foe(m)) continue;
      const dx = m.pos.x - Y.pos.x, dz = m.pos.z - Y.pos.z, d = Math.hypot(dx, dz);
      // (a monster at the yatri's side, or right on them after its lunge, is in reach whichever way they face)
      if (d > 5.2 || (d > 1.6 && (dx * fx + dz * fz) / d < 0.2)) continue;
      hit++; wound(m, m.state === 'open' || crit ? 2 : 1);
    }
    return hit;
  }
  // a blow landed on one of them: by the sword (above), or by an arrow from the rath (system.js)
  function wound(m, dmg) {
    const dx = m.pos.x - Y.pos.x, dz = m.pos.z - Y.pos.z, d = Math.hypot(dx, dz) || 1;
    m.hp -= dmg; m.f.U.uFlash.value = 1; m.sq = SQUASH; hits.push({ m, dmg, crit: dmg > 1 });
    // pushed back a step (not out of reach of the next blow), and its wind-up broken
    glide(m, m.pos.x + (dx / d) * 1.6, m.pos.z + (dz / d) * 1.6, 100, 1);
    if (m.state === 'wind') { m.state = 'hunt'; m.t = 0; if (m.breath) { m.breath = false; m.fireCd = m.K.fire.rest * 0.6; } }
    if (m.hp <= 0) { m.state = 'dying'; m.t = 0; m.breath = false; sfx('dissolve', 0.8); onSlay?.(m); }
  }
  // they do not all strike at once: so many may be winding up or striking (turns: one while the yatri is young), and
  // no two begin within the same breath; the others wait their turn, circling
  let begunAt = -9; const striking = (o) => o.state === 'wind' || o.state === 'lunge' || o.state === 'fire';
  const myTurn = (m, t) => { if (t - begunAt < 0.7) return false; let n = 0; for (const o of list) if (o !== m && striking(o)) n++; return n < turns(); };
  const active = () => list.filter((m) => foe(m) && m.state !== 'idle');
  // one gone (dissolved, or calmed and walked away): out of the scene, its own materials and figure freed
  function release(m) { const f = m.f; f.freed = true; scene.remove(f.group, f.ring); if (f.tree) scene.remove(f.tree); if (f.mark) { scene.remove(f.mark); f.mark.material.dispose(); } f.mats.forEach((x) => x.dispose()); f.model?.dispose(); }

  // while a question is open the world waits, but the one who asks it goes on speaking and moving (the yaksha)
  function talk(dt, t) {
    for (const { K, f, pos } of list) {
      if (!K.still || !f.model) continue; f.model.pose('idle', 0, 0, dt, t, 0, 1); if (flat(pos, Y.pos) > 45) continue;
      const da = Math.atan2(Y.pos.x - pos.x, Y.pos.z - pos.z) - f.group.rotation.y; f.group.rotation.y += Math.atan2(Math.sin(da), Math.cos(da)) * (1 - Math.exp(-2.5 * dt));
    }
  }
  // (realDt: the frame's own time, which a hit-stop or a slow moment does not hold back: the squash of a blow uses it)
  function update(dt, t, dodging, realDt = dt) {
    // (at sea or in the air the yatri is out of their reach, and lost to them)
    const hidden = lostTo || !!(Y.ride && Y.ride.kind !== 'rath');
    px.value = renderer.getDrawingBufferSize(dbs).y * camera.projectionMatrix.elements[5] / 2;
    for (const m of list) {
      const f = m.f, K = m.K, d = flat(m.pos, Y.pos); m.t += dt;
      f.U.uFlash.value = Math.max(0, f.U.uFlash.value - dt * 2.5);
      if (m.state === 'gone') continue;
      if (f.mark && !(m.breath && m.state === 'wind')) f.mark.visible = false;
      if (m.fireCd > 0) m.fireCd -= dt;
      if (K.still && !f.asked && d < 130) embody(f, K);
      if (m.state === 'dying' && m.calm) {
        // calmed by vashitva: no blow, no dissolving; its rage gone, it turns and walks away and fades from sight
        const dx = m.pos.x - Y.pos.x, dz = m.pos.z - Y.pos.z, l = Math.hypot(dx, dz) || 1; glide(m, m.pos.x + (dx / l) * 5, m.pos.z + (dz / l) * 5, 3, dt);
        f.U.uAlpha.value = Math.max(0, 1 - Math.max(0, m.t - 2.5) / 2.5); f.eyes.forEach((e) => { e.material.opacity = Math.max(0, 1 - m.t); }); f.aura.material.color.lerp(CALM, 0.05); f.ring.material.opacity = 0;
        if (m.t > 5) { m.state = 'gone'; f.group.visible = false; continue; } // (and is not shown again below)
      } else if (m.state === 'dying') { f.U.uDiss.value = Math.min(1, m.t / 2.2); f.eyes.forEach((e) => { e.material.opacity = Math.max(0, 1 - m.t * 2); }); f.aura.material.color.lerp(GOLD, 0.1); f.ring.material.opacity = 0;
        if (m.t > 2.3) { m.state = 'gone'; f.group.visible = false; continue; } }
      else if (Y.dead) { m.state = 'idle'; m.breath = false; }
      else if (m.state === 'idle') {
        if (K.hangs) m.pos.lerp(m.home, Math.min(1, dt * 4)); else if (!K.still) glide(m, m.home.x + Math.sin(t * 0.3 + m.home.x) * 3, m.home.z + Math.cos(t * 0.27 + m.home.z) * 3, 2, dt);
        // they see further in the dark
        if (d < K.aggro * (1 + nightK * 0.5) && !m.dormant && !hidden && !spare?.()) { m.state = 'hunt'; m.t = 0; m.roar = !!K.fire || !!K.hangs; m.fireCd = Math.max(m.fireCd || 0, 1.5 + Math.random() * 3); onHunt?.(m); }
      } else if ((hidden || spare?.()) && (m.state === 'hunt' || m.state === 'wind' || m.state === 'fire')) {
        // anima: the yatri is as small as an atom, and the monster has lost them
        m.state = 'home'; m.t = 0; m.breath = false; f.ring.material.opacity = 0; f.aura.material.opacity = 0.25;
      } else if (m.state === 'hunt') {
        // its fire ready and the yatri close, it first steps back to have room for it; followed or cornered, it strikes
        const hot = !!K.fire && f.model && !m.roar && !(m.fireCd > 0) && !list.some((o) => o.breath), back = hot && d < 7.5 && m.t < 1.5;
        const wait = m.rest > 0 || (d < 9 && !myTurn(m, t)); if (m.rest > 0) m.rest -= dt;
        if (wait) { // (round the yatri at a few metres off; one that has drawn off, further)
          m.side ??= Math.random() < 0.5 ? 1 : -1; const r = m.rest > 0 ? 13 : 8, l = d || 1, ux = (m.pos.x - Y.pos.x) / l, uz = (m.pos.z - Y.pos.z) / l, a = Math.atan2(ux, uz) + m.side * 0.35;
          glide(m, Y.pos.x + Math.sin(a) * r, Y.pos.z + Math.cos(a) * r, K.speed * (m.rest > 0 ? 0.8 : 0.45), dt); }
        else if (back) { const l = d || 1; glide(m, m.pos.x + (m.pos.x - Y.pos.x) / l * 9, m.pos.z + (m.pos.z - Y.pos.z) / l * 9, K.speed * 1.15, dt); }
        else glide(m, Y.pos.x, Y.pos.z, f.model && m.t < Math.min(1, f.model.first) && m.roar ? 0 : K.speed, dt); if (m.t > 1) m.roar = false; // (it stands to roar)
        if (flat(m.pos, m.home) > 70 || d > 55) { m.state = 'home'; m.t = 0; }
        // from further off, and not too often, it breathes fire (only one of them at a time: two fires cannot be read)
        else if (wait) { /* (not its turn) */ }
        else if (hot && d > 6 && d < REACH - 2 && m.t > (back ? 0.4 : 1.2)) { m.state = 'wind'; m.t = 0; begunAt = t; m.breath = true; m.wind = K.fire.wind; m.face = Math.atan2(Y.pos.x - m.pos.x, Y.pos.z - m.pos.z); m.burnt = m.dodged = false; sfx('wind', 0.35, { rate: 0.7, dur: 1.4 }); }
        else if (d < 7 && m.t > (K.hangs && m.roar ? 0.95 : 0.6) && !back) { if (hot) m.fireCd = 2.5; m.roar = false; m.state = 'wind'; m.t = 0; begunAt = t; m.breath = false; m.wind = K.wind; m.aim.copy(Y.pos); }
      } else if (m.breath && m.state === 'wind') {
        // the breath drawn in: it turns with the yatri, and a red fan on the ground shows where the fire will go
        f.mark ??= fire.mark(); turn(m, 1.8 * dt); const k = Math.min(1, m.t / m.wind); f.aura.material.opacity = 0.25 + k * 0.5; f.mark.visible = true; f.mark.material.opacity = 0.10 + 0.20 * k; f.mark.position.set(m.pos.x, ground(m.pos.x, m.pos.z) + 0.2, m.pos.z); f.mark.rotation.y = m.face;
        if (m.t > m.wind) { m.state = 'fire'; m.t = 0; sfx('dissolve', 0.7, { rate: 0.55, dur: 1.9 }); }
      } else if (m.state === 'fire') {
        // the fire: it follows the yatri slowly, so one who dodges aside or runs round it is clear of it
        turn(m, 0.55 * dt); if (f.model) f.model.mouth(mouthV); else mouthV.set(m.pos.x, m.pos.y + 5, m.pos.z); const rx = Math.sin(m.face), rz = Math.cos(m.face), reach = Math.min(REACH, 3 + m.t * 17);
        const far = Math.min(REACH * 0.75, Math.max(4.5, flat(m.pos, Y.pos))); // (down to the ground where the yatri is)
        dirV.set(m.pos.x + rx * far - mouthV.x, ground(m.pos.x + rx * far, m.pos.z + rz * far) + 0.9 - mouthV.y, m.pos.z + rz * far - mouthV.z).normalize(); if (m.t < K.fire.pour - 0.15) fire.pour(mouthV, dirV, dt);
        const dx = Y.pos.x - m.pos.x, dz = Y.pos.z - m.pos.z, l = Math.hypot(dx, dz) || 1;
        if (dodging) m.safe = 0.35; else m.safe = (m.safe || 0) - dt;
        if (!m.burnt && !m.dodged && !(m.safe > 0) && m.t > 0.1 && l < reach && (dx * rx + dz * rz) / l > Math.cos(HALF) && !hidden && Y.pos.y - m.pos.y < 5) { m.burnt = true; onHit?.(m, K.fire.dmg); }
        if (m.t > K.fire.pour) { m.state = 'open'; m.t = 0; m.stun = 1.7; m.breath = false; m.fireCd = K.fire.rest + Math.random() * 4; f.aura.material.opacity = 0.25; }
      } else if (m.state === 'wind') {
        m.aim.lerp(Y.pos, Math.min(1, dt * 3)); // it tracks you while it winds up; a dodge at the last moment beats it
        f.aura.material.opacity = 0.25 + (m.t / K.wind) * (K.hangs ? 0.12 : 0.6); f.ring.position.set(m.aim.x, ground(m.aim.x, m.aim.z) + 0.12, m.aim.z);
        f.ring.scale.setScalar(3.2 + (1 - m.t / K.wind) * 3); f.ring.material.opacity = 0.9;
        if (m.t > K.wind) { m.state = 'lunge'; m.t = 0; }
      } else if (m.state === 'lunge') {
        glide(m, m.aim.x, m.aim.z, K.lunge, dt);
        if (flat(m.pos, m.aim) < 0.6 || m.t > 0.5) {
          f.ring.material.opacity = 0; f.aura.material.opacity = 0.25;
          if (flat(m.pos, Y.pos) < 3.4 && !dodging) onHit?.(m, K.dmg);
          m.state = 'open'; m.t = 0;
        }
      } else if (m.state === 'open') { if (m.t > (m.stun || 1.3)) { m.state = 'hunt'; m.t = 0; m.stun = 0; } }
      else if (m.state === 'home') { glide(m, m.home.x, m.home.z, K.speed, dt); if (flat(m.pos, m.home) < 2) m.state = 'idle'; }
      // (never standing on the yatri: it is pushed back to arm's length, still well within its own blow)
      if (f.model && m.state !== 'dying' && !hidden) { const dx = m.pos.x - Y.pos.x, dz = m.pos.z - Y.pos.z, l = Math.hypot(dx, dz), r = K.scale * 1.9; if (l < r && K.still) { const s = Math.min(r - l, 14 * dt) / (l || 1), x = Y.pos.x - dx * s, z = Y.pos.z - dz * s; if (walkable(x, z) || !walkable(Y.pos.x, Y.pos.z)) { Y.pos.x = x; Y.pos.z = z; } } // (he does not give way: the yatri does)
        else if (l < r) { const a = l > 0.05 ? Math.atan2(dx, dz) : f.group.rotation.y + Math.PI, s = Math.min(r - l, 14 * dt), x = m.pos.x + Math.sin(a) * s, z = m.pos.z + Math.cos(a) * s; if (walkable(x, z)) { m.pos.x = x; m.pos.z = z; } } }
      // hover, turn to the yatri, and keep out of their body (the figure walks on the ground instead)
      const gy = ground(m.pos.x, m.pos.z), speed = m.last ? flat(m.pos, m.last) / Math.max(dt, 1e-3) : 0; (m.last ??= new THREE.Vector3()).copy(m.pos);
      f.group.position.set(m.pos.x, f.model ? gy : gy + 0.25 + Math.sin(t * 1.4 + m.home.x) * 0.15, m.pos.z);
      if (f.tree) { // (its tree goes down into the earth with it)
        const g0 = f.model ? f.model.scale * K.scale : 0; f.tree.visible = !!f.model && !m.hide && flat(m.home, camera.position) < 240; f.tree.scale.setScalar(g0 || 1); f.tree.rotation.y = m.turn;
        f.tree.position.set(m.home.x, ground(m.home.x, m.home.z) - (m.state === 'dying' ? Math.min(1, m.t / 2.2) ** 2 * 5 * g0 : 0), m.home.z); }
      if (f.model) {
        const dur = { wind: m.wind || K.wind, fire: K.fire?.pour, lunge: 0.5, open: m.stun || 1.3, dying: 2.2 }[m.state] || 1;
        // dissolving: it sinks to its knees and fades as the sparks of the smoke figure rise from it
        const fade = m.state === 'dying' && !m.calm ? 1 - THREE.MathUtils.smoothstep(m.t, 0.7, 2) : 1;
        if (m.state === 'dying' && !m.calm) f.ember.visible = true;
        f.model.pose(m.calm && m.state === 'dying' ? 'home' : m.breath && m.state === 'wind' ? 'inhale' : m.state, Math.min(1, m.t / dur), Math.min(speed, 30) / K.scale, dt, t, f.U.uFlash.value, f.U.uAlpha.value * fade);
      }
      // (breathing fire it faces its flame; one walking away, home or calmed, faces the way it goes)
      { const ax = m.pos.x - (m.was?.x ?? m.pos.x), az = m.pos.z - (m.was?.z ?? m.pos.z), away = f.model && speed > 0.3 && (m.state === 'idle' || m.state === 'home' || (m.calm && m.state === 'dying'));
        const to = K.hangs && m.state === 'idle' ? m.turn : m.breath ? m.face : away ? Math.atan2(ax, az) : f.model && (m.state === 'idle' || m.state === 'dying') && !(K.still && d < 45) ? f.group.rotation.y : Math.atan2(Y.pos.x - m.pos.x, Y.pos.z - m.pos.z);
        let da = to - f.group.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); f.group.rotation.y += da * (f.model ? 1 - Math.exp((K.still ? -2.5 : -9) * dt) : 1); (m.was ??= new THREE.Vector3()).copy(m.pos); }
      // struck: squashed wide and short, then back with a little overshoot (an ease-out-back over SQUASH seconds);
      // it runs on real time, so it settles even while the hit-stop holds the monster
      const sc = K.scale * (m.state === 'open' ? 0.92 : 1);
      if (m.sq > 0) { m.sq = Math.max(0, m.sq - (realDt || dt)); const k = 1 - m.sq / SQUASH, b = 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2, w = 1.22 - 0.22 * b;
        f.group.scale.set(sc * w, sc * (2 - w) * 0.92 + sc * 0.08, sc * w); }
      else f.group.scale.setScalar(sc);
      f.group.visible = !m.hide && flat(m.pos, camera.position) < 240;
    }
    fire.update(dt);
    // the gone are let go: off the list (whoever still holds one sees it 'gone'), out of the scene, freed
    for (let i = list.length - 1; i >= 0; i--) if (list[i].state === 'gone') { release(list[i]); list.splice(i, 1); }
  }
  // it turns toward the yatri, by no more than max
  function turn(m, max) { let d = Math.atan2(Y.pos.x - m.pos.x, Y.pos.z - m.pos.z) - m.face; d = Math.atan2(Math.sin(d), Math.cos(d)); m.face += Math.max(-max, Math.min(max, d)); }
  // mahima's shockwave: every monster within r is struck and thrown back; returns how many it reached
  function blast(x, z, r, dmg) {
    let n = 0;
    for (const m of list) {
      if (!foe(m)) continue;
      const dx = m.pos.x - x, dz = m.pos.z - z, d = Math.hypot(dx, dz); if (d > r) continue;
      n++; m.hp -= dmg; m.f.U.uFlash.value = 1; m.state = 'open'; m.t = 0; m.stun = 2; m.breath = false;
      for (let k = 0; k < 8; k++) glide(m, m.pos.x + (dx / (d || 1)) * 9, m.pos.z + (dz / (d || 1)) * 9, 100, 0.12);
      if (m.hp <= 0) { m.state = 'dying'; m.t = 0; m.breath = false; sfx('dissolve', 0.8); onSlay?.(m); }
    }
    return n;
  }
  // the Agneya astra: fire in a cone ahead (fx, fz: the way the yatri faces); returns how many it reached
  function cone(x, z, fx, fz, r, dmg) {
    let n = 0;
    for (const m of list) {
      if (!foe(m)) continue;
      const dx = m.pos.x - x, dz = m.pos.z - z, d = Math.hypot(dx, dz);
      if (d > r || (dx * fx + dz * fz) / (d || 1) < 0.55) continue;
      n++; m.hp -= dmg; m.f.U.uFlash.value = 1; m.state = 'open'; m.t = 0; m.stun = 1.5; m.breath = false;
      if (m.hp <= 0) { m.state = 'dying'; m.t = 0; m.breath = false; sfx('dissolve', 0.8); onSlay?.(m); }
    }
    return n;
  }
  // any foe within r of a point (a siddhi or an astra used where there is need)
  const near = (x, z, r) => list.some((m) => foe(m) && Math.hypot(m.pos.x - x, m.pos.z - z) < r);
  // the nearest foe within r, and vashitva's calming of it: it counts as overcome, but nothing is slain
  const nearest = (x, z, r) => { let b = null, bd = r; for (const m of list) { if (!foe(m)) continue; const d = Math.hypot(m.pos.x - x, m.pos.z - z); if (d < bd) { bd = d; b = m; } } return b; };
  const calm = (m) => { if (!foe(m)) return false; m.state = 'dying'; m.calm = true; m.t = 0; m.breath = false; return true; };
  // garima: a monster that strikes a yatri as heavy as a mountain is left reeling
  const stun = (m, s = 2.6) => { if (m && m.state !== 'dying' && m.state !== 'gone') { m.state = 'open'; m.t = 0; m.stun = s; m.breath = false; } };
  let nightK = 0, lostTo = false;
  return { add, strike, wound, hits, update, talk, list, active, blast, cone, near, nearest, calm, stun, setHidden(h) { lostTo = h; }, setNight(n) { nightK = n; }, dispose() { gone = true; fire.dispose(); list.forEach(release); list.length = 0; } };
}
