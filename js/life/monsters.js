// The monsters of Bhurloka: rakshasas that hunt the forest edges and bhutas that drift between the places.
// Built like the six inner enemies (smoke and embers, no downloaded model) and, like them, they dissolve into
// light when overcome: no blood, fit for every age (GAME_PLAN.md 3.7).
// Each one waits near its home, hunts the yatri when they come near, winds up (its aura flares and a ring
// marks where it will strike), lunges, and is open for a moment after. The yatri strikes (F) and dodges (Q).
import * as THREE from 'three';
import { sample, VERT, SMOKE_FRAG, EMBER_FRAG } from '../scene/smokeBody.js';
import { loadRakshasa, makeRakshasa } from './rakshasaFigure.js';

const C = (h) => new THREE.Color(h), GOLD = C('#ffd77a'), CALM = C('#f4f0ff'), SQUASH = 0.18;
// (the table of kinds is in kinds.js, which imports nothing, so tests/balance.test.mjs can check its numbers)
import { KINDS } from './kinds.js';
export { KINDS };

export function createMonsters({ scene, own, time, renderer, camera, glowTex, Y, ground, walkable, sfx, onHit, onSlay, onHunt, spare }) {
  const px = { value: 1 }, geos = {}, list = []; let gone = false; // (gone: this world has been left)
  const ringTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.strokeStyle = 'rgba(255,80,40,.9)'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 56, 0, 6.283); g.stroke(); return own(new THREE.CanvasTexture(c)); })();
  const ringGeo = own(new THREE.PlaneGeometry(1, 1)), dbs = new THREE.Vector2(); // (dbs: the drawing buffer's size, read each frame)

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
    // the figure, when it has come: the smoke and the glowing eyes give way to it (the smoke returns as it dissolves)
    if (K.figure) loadRakshasa().then((S) => {
      if (gone || f.freed) return;
      f.model = makeRakshasa(S, typeof K.figure === 'string' ? K.figure : null); group.add(f.model.object);
      smoke.visible = ember.visible = false; eyes.forEach((e) => { e.visible = false; });
    }).catch((err) => console.warn('The rakshasa figure did not load; the smoke figure stays.', err));
    return f;
  }

  // ---- adding one: at its home, waiting ----
  function add(kind, x, z, extra = {}) {
    const K = KINDS[kind], f = figure(kind), y = ground(x, z);
    const m = { kind, K, f, hp: K.hp, home: new THREE.Vector3(x, y, z), pos: new THREE.Vector3(x, y, z), state: 'idle', t: 0, hitT: -9, aim: new THREE.Vector3(), dormant: !!K.friend, ...extra };
    f.group.position.copy(m.pos); list.push(m); return m;
  }

  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // what a blow or an astra can reach: not the dead, not the dissolving, and never a friend
  const foe = (m) => m.state !== 'gone' && m.state !== 'dying' && !m.K.friend;
  function glide(m, tx, tz, speed, dt) {
    const dx = tx - m.pos.x, dz = tz - m.pos.z, l = Math.hypot(dx, dz); if (l < 0.05) return;
    const s = Math.min(l, speed * dt), nx = m.pos.x + (dx / l) * s, nz = m.pos.z + (dz / l) * s;
    if (walkable(nx, nz)) { m.pos.x = nx; m.pos.z = nz; }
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
    if (m.state === 'wind') { m.state = 'hunt'; m.t = 0; }
    if (m.hp <= 0) { m.state = 'dying'; m.t = 0; sfx('dissolve', 0.8); onSlay?.(m); }
  }
  const active = () => list.filter((m) => foe(m) && m.state !== 'idle');
  // one gone (dissolved, or calmed and walked away): out of the scene, its own materials and figure freed
  function release(m) { const f = m.f; f.freed = true; scene.remove(f.group, f.ring); f.mats.forEach((x) => x.dispose()); f.model?.dispose(); }

  // (realDt: the frame's own time, which a hit-stop or a slow moment does not hold back: the squash of a blow uses it)
  function update(dt, t, dodging, realDt = dt) {
    // (at sea or in the air the yatri is out of their reach, and lost to them)
    const hidden = lostTo || !!(Y.ride && Y.ride.kind !== 'rath');
    px.value = renderer.getDrawingBufferSize(dbs).y * camera.projectionMatrix.elements[5] / 2;
    for (const m of list) {
      const f = m.f, K = m.K, d = flat(m.pos, Y.pos); m.t += dt;
      f.U.uFlash.value = Math.max(0, f.U.uFlash.value - dt * 2.5);
      if (m.state === 'gone') continue;
      if (m.state === 'dying' && m.calm) {
        // calmed by vashitva: no blow, no dissolving; its rage gone, it turns and walks away and fades from sight
        const dx = m.pos.x - Y.pos.x, dz = m.pos.z - Y.pos.z, l = Math.hypot(dx, dz) || 1; glide(m, m.pos.x + (dx / l) * 5, m.pos.z + (dz / l) * 5, 3, dt);
        f.U.uAlpha.value = Math.max(0, 1 - Math.max(0, m.t - 2.5) / 2.5); f.eyes.forEach((e) => { e.material.opacity = Math.max(0, 1 - m.t); }); f.aura.material.color.lerp(CALM, 0.05); f.ring.material.opacity = 0;
        if (m.t > 5) { m.state = 'gone'; f.group.visible = false; continue; } // (and is not shown again below)
      } else if (m.state === 'dying') { f.U.uDiss.value = Math.min(1, m.t / 2.2); f.eyes.forEach((e) => { e.material.opacity = Math.max(0, 1 - m.t * 2); }); f.aura.material.color.lerp(GOLD, 0.1); f.ring.material.opacity = 0;
        if (m.t > 2.3) { m.state = 'gone'; f.group.visible = false; continue; } }
      else if (Y.dead) { m.state = 'idle'; }
      else if (m.state === 'idle') {
        glide(m, m.home.x + Math.sin(t * 0.3 + m.home.x) * 3, m.home.z + Math.cos(t * 0.27 + m.home.z) * 3, 2, dt);
        // they see further in the dark
        if (d < K.aggro * (1 + nightK * 0.5) && !m.dormant && !hidden && !spare?.()) { m.state = 'hunt'; m.t = 0; onHunt?.(m); }
      } else if ((hidden || spare?.()) && (m.state === 'hunt' || m.state === 'wind')) {
        // anima: the yatri is as small as an atom, and the monster has lost them
        m.state = 'home'; m.t = 0; f.ring.material.opacity = 0; f.aura.material.opacity = 0.25;
      } else if (m.state === 'hunt') {
        glide(m, Y.pos.x, Y.pos.z, K.speed, dt);
        if (flat(m.pos, m.home) > 70 || d > 55) { m.state = 'home'; m.t = 0; }
        else if (d < 7 && m.t > 0.6) { m.state = 'wind'; m.t = 0; m.aim.copy(Y.pos); }
      } else if (m.state === 'wind') {
        m.aim.lerp(Y.pos, Math.min(1, dt * 3)); // it tracks you while it winds up; a dodge at the last moment beats it
        f.aura.material.opacity = 0.25 + (m.t / K.wind) * 0.6; f.ring.position.set(m.aim.x, ground(m.aim.x, m.aim.z) + 0.12, m.aim.z);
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
      // hover, turn to the yatri, and keep out of their body (the figure walks on the ground instead)
      const gy = ground(m.pos.x, m.pos.z), speed = m.last ? flat(m.pos, m.last) / Math.max(dt, 1e-3) : 0; (m.last ??= new THREE.Vector3()).copy(m.pos);
      f.group.position.set(m.pos.x, f.model ? gy : gy + 0.25 + Math.sin(t * 1.4 + m.home.x) * 0.15, m.pos.z);
      if (f.model) {
        const dur = { wind: K.wind, lunge: 0.5, open: m.stun || 1.3, dying: 2.2 }[m.state] || 1;
        // dissolving: it sinks to its knees and fades as the sparks of the smoke figure rise from it
        const fade = m.state === 'dying' && !m.calm ? 1 - THREE.MathUtils.smoothstep(m.t, 0.7, 2) : 1;
        if (m.state === 'dying' && !m.calm) f.ember.visible = true;
        f.model.pose(m.calm && m.state === 'dying' ? 'home' : m.state, Math.min(1, m.t / dur), Math.min(speed, 30), dt, t, f.U.uFlash.value, f.U.uAlpha.value * fade);
      }
      f.group.rotation.y = Math.atan2(Y.pos.x - m.pos.x, Y.pos.z - m.pos.z);
      // struck: squashed wide and short, then back with a little overshoot (an ease-out-back over SQUASH seconds);
      // it runs on real time, so it settles even while the hit-stop holds the monster
      const sc = K.scale * (m.state === 'open' ? 0.92 : 1);
      if (m.sq > 0) { m.sq = Math.max(0, m.sq - (realDt || dt)); const k = 1 - m.sq / SQUASH, b = 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2, w = 1.22 - 0.22 * b;
        f.group.scale.set(sc * w, sc * (2 - w) * 0.92 + sc * 0.08, sc * w); }
      else f.group.scale.setScalar(sc);
      f.group.visible = !m.hide && flat(m.pos, camera.position) < 240;
    }
    // the gone are let go: off the list (whoever still holds one sees it 'gone'), out of the scene, freed
    for (let i = list.length - 1; i >= 0; i--) if (list[i].state === 'gone') { release(list[i]); list.splice(i, 1); }
  }
  // mahima's shockwave: every monster within r is struck and thrown back; returns how many it reached
  function blast(x, z, r, dmg) {
    let n = 0;
    for (const m of list) {
      if (!foe(m)) continue;
      const dx = m.pos.x - x, dz = m.pos.z - z, d = Math.hypot(dx, dz); if (d > r) continue;
      n++; m.hp -= dmg; m.f.U.uFlash.value = 1; m.state = 'open'; m.t = 0; m.stun = 2;
      for (let k = 0; k < 8; k++) glide(m, m.pos.x + (dx / (d || 1)) * 9, m.pos.z + (dz / (d || 1)) * 9, 100, 0.12);
      if (m.hp <= 0) { m.state = 'dying'; m.t = 0; sfx('dissolve', 0.8); onSlay?.(m); }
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
      n++; m.hp -= dmg; m.f.U.uFlash.value = 1; m.state = 'open'; m.t = 0; m.stun = 1.5;
      if (m.hp <= 0) { m.state = 'dying'; m.t = 0; sfx('dissolve', 0.8); onSlay?.(m); }
    }
    return n;
  }
  // any foe within r of a point (a siddhi or an astra used where there is need)
  const near = (x, z, r) => list.some((m) => foe(m) && Math.hypot(m.pos.x - x, m.pos.z - z) < r);
  // the nearest foe within r, and vashitva's calming of it: it counts as overcome, but nothing is slain
  const nearest = (x, z, r) => { let b = null, bd = r; for (const m of list) { if (!foe(m)) continue; const d = Math.hypot(m.pos.x - x, m.pos.z - z); if (d < bd) { bd = d; b = m; } } return b; };
  const calm = (m) => { if (!foe(m)) return false; m.state = 'dying'; m.calm = true; m.t = 0; return true; };
  // garima: a monster that strikes a yatri as heavy as a mountain is left reeling
  const stun = (m, s = 2.6) => { if (m && m.state !== 'dying' && m.state !== 'gone') { m.state = 'open'; m.t = 0; m.stun = s; } };
  let nightK = 0, lostTo = false;
  return { add, strike, wound, hits, update, list, active, blast, cone, near, nearest, calm, stun, setHidden(h) { lostTo = h; }, setNight(n) { nightK = n; }, dispose() { gone = true; list.forEach(release); list.length = 0; } };
}
