// The monsters of the ocean and the sky (SKY_SEA_MONSTERS_PLAN.md), met by a yatri in the nauka or in Pushpaka: the
// makara, the timingila, the khechara, the whirlwind demon and the seizer of shadows. They keep the rhythm of the
// land's monsters (monsters.js): hunt, wind-up (a red ring that closes), lunge, and open for a moment after; and the
// same names for it, so the HUD, the astras and the siddhis treat them alike (system.js joins the two).
// The yatri looses arrows of light (F) and surges out of the way (Q). The bow serves on the rath as well.
// The makara and the timingila are made in Blender (tools/models/blender/sea_monsters.py), and bend as they swim (SWIM); the
// seizer of shadows, the khechara and the demon in the whirlwind have skeletons (monsterFigure.js). The funnel, the spray
// and the arrows are drawn here.
import * as THREE from 'three';
import { loadArch, archCopy } from '../scene/arch.js';
import { KINDS } from './kinds.js';
import { loadFigure, makeFigure } from './monsterFigure.js';

const GOLD = new THREE.Color('#ffd77a'), SQUASH = 0.18, RANGE = 80, ARROW = 105;
// the bodies with skeletons: how far over the monster's place each stands (its hips there, or its waist at the water)
const BODY = { khechara: -2.5, chhayagraha: -5.1, chakravata: -6.2 }, FIG = { khechara: 'khechara', chhayagraha: 'chhaya', chakravata: 'chakravata' };
// the swimmer's bend: a wave that runs down the body, nothing at the head and most at the tail (z0: where it begins, len: to its end)
const SWIM = { makara: { z0: 1.6, len: 8, amp: 1.5, k: 0.62 }, timingila: { z0: 1, len: 12, amp: 2.3, k: 0.36 } };
// how each one moves. reach: how near its blow must fall; lt: seconds of the lunge, hit: the part of it when it strikes;
// rest: seconds between its attacks; near: how close it comes before it winds up; open: how long it reels;
// mid: the height of its body's middle over its place; sea: it keeps to the water
const MOVE = {
  makara: { sea: true, reach: 5.5, lt: 0.6, hit: 0.8, rest: 2.4, near: 17, open: 1.9, mid: 0.4, scale: 1.3, from: 60 },
  timingila: { sea: true, reach: 7, lt: 0.9, hit: 0.5, rest: 3.2, near: 26, open: 2.6, mid: 0.6, scale: 1.35, from: 70 },
  khechara: { reach: 6, lt: 0.7, hit: 0.75, rest: 2.6, near: 24, open: 1.9, mid: 0.2, scale: 1.5, from: 75 },
  chakravata: { reach: 8.5, lt: 0.8, hit: 0.9, rest: 3.4, near: 34, open: 2.4, mid: -2, scale: 1.7, from: 85 },
  chhayagraha: { sea: true, reach: 26, lt: 0.5, hit: 0.7, rest: 1.6, near: 18, open: 2.6, mid: 5, scale: 2.6, from: 55 },
};
const ease = (k, dt) => 1 - Math.exp(-k * dt), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export function createSkySea({ scene, own, time, camera, renderer, container, glowTex, Y, real, sfx, onHit, onSlay, onHunt }) {
  const WL = real.waterLevel, BOUND = (real.bounds?.r || 540) - 8, list = []; let gone = false, lostTo = false, quiet = 14, fighting = false;
  const deep = (x, z, d = 1.8) => real.heightFast(x, z) < WL - d && Math.hypot(x, z) < BOUND && !real.reefs.some((q) => Math.hypot(x - q.x, z - q.z) < q.r + 3);
  const aloft = (x, y, z) => Math.hypot(x, z) < BOUND && !(real.meru && Math.hypot(x, z) < real.meru(y) + 8);
  const holy = () => !!real.sacred?.some((q) => Math.hypot(Y.pos.x - q.x, Y.pos.z - q.z) < q.r); // (the Ocean of Milk: none comes there, and one in chase turns back)
  const v3 = new THREE.Vector3(), T = new THREE.Vector3(), RV = new THREE.Vector3(), foe = (m) => m.state !== 'gone' && m.state !== 'dying';
  const far = (m) => Math.hypot(m.pos.x - Y.pos.x, (m.pos.y + m.mv.mid - Y.pos.y) * 0.8, m.pos.z - Y.pos.z);

  // ---- the ring that marks where the blow will fall: on the water, or in the air facing the eye ----
  const ringTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = 'rgba(255,80,40,.95)'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 58, 0, 6.283); g.stroke(); return own(new THREE.CanvasTexture(c)); })();
  const plane = own(new THREE.PlaneGeometry(1, 1));

  // ---- spray, sparks and dust: one pool of points for them all ----
  const N = 640, P = { p: new Float32Array(N * 3), c: new Float32Array(N * 4), s: new Float32Array(N), v: new Float32Array(N * 3), l: new Float32Array(N), m: new Float32Array(N), g: new Float32Array(N) }; let next = 0, awake = 0;
  const pg = own(new THREE.BufferGeometry()); pg.setAttribute('position', new THREE.BufferAttribute(P.p, 3)); pg.setAttribute('aC', new THREE.BufferAttribute(P.c, 4)); pg.setAttribute('aS', new THREE.BufferAttribute(P.s, 1));
  const px = { value: 1 }, dbs = new THREE.Vector2();
  const bits = new THREE.Points(pg, own(new THREE.ShaderMaterial({ uniforms: { uPx: px }, transparent: true, depthWrite: false,
    vertexShader: 'attribute vec4 aC; attribute float aS; varying vec4 vC; uniform float uPx; void main(){ vC = aC; vec4 q = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; gl_PointSize = min(aS * uPx / max(.1, -q.z), uPx * .022); }',
    fragmentShader: 'varying vec4 vC; void main(){ float d = length(gl_PointCoord - .5); if (d > .5 || vC.a < .01) discard; gl_FragColor = vec4(vC.rgb, vC.a * smoothstep(.5, .15, d)); }' })));
  bits.frustumCulled = false; bits.visible = false; bits.renderOrder = 4; scene.add(bits);
  function burst(x, y, z, n, { r = 1, up = 6, out = 4, life = 1, size = 0.5, color = [0.9, 0.96, 1], g = 14 } = {}) {
    for (let k = 0; k < n; k++) { const i = next; next = (next + 1) % N; const a = Math.random() * 6.283, q = Math.random(), o = out * (0.4 + q);
      P.p.set([x + Math.sin(a) * r * q, y, z + Math.cos(a) * r * q], i * 3); P.v.set([Math.sin(a) * o, up * (0.4 + Math.random()), Math.cos(a) * o], i * 3); P.c.set([...color, 0.9], i * 4); P.s[i] = size * (0.5 + Math.random()); P.l[i] = P.m[i] = life * (0.6 + Math.random() * 0.6); P.g[i] = g; }
    awake = 3; bits.visible = true;
  }
  function flyBits(dt) {
    if ((awake -= dt) <= 0) { bits.visible = false; return; }
    for (let i = 0; i < N; i++) { if (P.l[i] <= 0) { P.c[i * 4 + 3] = 0; continue; } P.l[i] -= dt; P.v[i * 3 + 1] -= P.g[i] * dt; for (let j = 0; j < 3; j++) P.p[i * 3 + j] += P.v[i * 3 + j] * dt; P.c[i * 4 + 3] = Math.max(0, P.l[i] / P.m[i]) * 0.9; }
    for (const k in pg.attributes) pg.attributes[k].needsUpdate = true;
  }
  const splash = (m, n = 40, k = 1) => { burst(m.pos.x, WL + 0.2, m.pos.z, n, { r: 2.5 * k, up: 7 * k, out: 5 * k, size: 0.4 * k, life: 1 }); sfx('waves', 0.5, { rate: 1.5, dur: 1.4 }); };

  // ---- the bodies ----
  const add3 = (parent, x, y, z, rx = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.x = rx; parent.add(g); return g; };
  function funnel() { // the whirlwind: dust racing round and up a funnel, and two veils of streaked air
    const g = new THREE.Group(), n = 900, a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = Math.random();
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const U = { uTime: time, uPx: px, uA: { value: 1 }, uK: { value: 1 } };
    const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
      vertexShader: 'uniform float uTime, uPx, uK; varying float vH; varying float vB; void main(){ float h = fract(position.x + uTime * (.12 + .1 * position.y)); float r = (.5 + 4.2 * pow(h, 1.5)) * (.75 + .45 * position.z) * uK; float a = position.y * 6.283 + uTime * (7. - 4. * h) + h * 5.; vec3 q = vec3(sin(a) * r, -13. + h * 12.5, cos(a) * r); q.x += sin(uTime * 1.7 + h * 4.) * (1. - h) * 1.6; vH = h; vB = position.z; vec4 v = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * v; gl_PointSize = (1. + 1.5 * h) * uPx / max(.1, -v.z); }',
      fragmentShader: 'uniform float uA; varying float vH; varying float vB; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(mix(vec3(.3, .23, .17), vec3(.72, .6, .46), vB), smoothstep(.5, .1, d) * .5 * uA * smoothstep(0., .1, vH) * smoothstep(1., .85, vH)); }' });
    const dust = new THREE.Points(geo, mat); dust.frustumCulled = false; g.add(dust);
    const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 70; i++) { const y = Math.random() * 128, l = 30 + Math.random() * 90, s = Math.random() * 128; x.fillStyle = `rgba(${150 + Math.random() * 60 | 0},${125 + Math.random() * 45 | 0},100,${0.12 + Math.random() * 0.3})`; for (const o of [0, -128]) x.fillRect(s + o, y, l, 1 + Math.random() * 4); }
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 1);
    const veils = [1, 0.72].map((k) => { const pts = Array.from({ length: 11 }, (_, i) => new THREE.Vector2((0.4 + 4 * (i / 10) ** 1.5) * k, -13 + i * 1.25)), m = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })); g.add(m); return m; });
    return { g, U, veils, free() { geo.dispose(); mat.dispose(); tex.dispose(); veils.forEach((v) => { v.geometry.dispose(); v.material.dispose(); }); } };
  }
  function figure(kind) {
    const mv = MOVE[kind], group = new THREE.Group(), body = new THREE.Group(), mats = [], seen = new Map(); group.rotation.order = 'YXZ'; group.add(body); body.scale.setScalar(mv.scale); scene.add(group);
    const f = { group, body, mats, U: { uFlash: { value: 0 }, uSwim: { value: new THREE.Vector2(0, 1) } } };
    // (each has its own copies of the model's materials: a blow's flash and a fading are its alone)
    const put = (at, part, bend) => loadArch('sea_monsters').then((gl) => {
      if (gone || f.freed) return; const m = archCopy(gl, { part }); if (!m) return;
      m.traverse((o) => { if (!o.isMesh) return; let q = seen.get(o.material); if (!q) { q = o.material.clone(); const was = o.material.onBeforeCompile, key = o.material.customProgramCacheKey;
        q.onBeforeCompile = (sh, r) => { was?.call(o.material, sh, r); if (!bend) return; const W = SWIM[kind]; sh.uniforms.uSwim = f.U.uSwim; sh.vertexShader = 'uniform vec2 uSwim;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { float d = clamp((${W.z0.toFixed(1)} - position.z) / ${W.len.toFixed(1)}, 0., 1.2); transformed.x += sin(position.z * ${W.k.toFixed(2)} + uSwim.x) * d * d * ${W.amp.toFixed(2)} * uSwim.y; }`); };
        q.customProgramCacheKey = () => (key ? key.call(o.material) : '') + (bend ? 'swim-' + kind : 'beast'); q.userData.e = q.emissive.clone(); q.userData.i = /^bloom/.test(q.name) ? 2 : 1; q.emissiveIntensity = q.userData.i; seen.set(o.material, q); mats.push(q); } o.material = q; });
      at.add(m);
    }).catch((err) => console.warn('A monster did not load.', err));
    if (kind === 'makara' || kind === 'timingila') {
      const T_ = kind === 'timingila'; put(body, kind, true); f.jaw = add3(body, 0, T_ ? -0.7 : -0.1, T_ ? 2.2 : 1.7); put(f.jaw, `${kind}_jaw`);
    } else {
      f.head = add3(body, 0, BODY[kind], 0); loadFigure(FIG[kind]).then((S) => { if (gone || f.freed) return; f.model = makeFigure(S, FIG[kind]); f.head.add(f.model.object); }).catch((err) => console.warn('A monster did not load.', err));
      if (kind === 'chakravata') { f.fun = funnel(); body.add(f.fun.g); }
    }
    if (kind === 'chhayagraha') {
      // the grip: a rope of shadow from its hands to the viman
      f.grip = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 0.35, 1, 10, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: '#2a1244', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); f.grip.visible = false; scene.add(f.grip);
    }
    const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(KINDS[kind].color), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
    aura.scale.setScalar(kind === 'timingila' ? 16 : 10); aura.position.y = mv.mid; group.add(aura); f.aura = aura;
    f.ring = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, depthTest: kind === 'makara' || kind === 'timingila', opacity: 0, side: THREE.DoubleSide })); f.ring.renderOrder = 5; scene.add(f.ring);
    return f;
  }
  function release(m) { const f = m.f; f.freed = true; scene.remove(f.group, f.ring); f.mats.forEach((q) => q.dispose()); f.aura.material.dispose(); f.ring.material.dispose(); f.model?.dispose(); f.fun?.free(); if (f.grip) { scene.remove(f.grip); f.grip.geometry.dispose(); f.grip.material.dispose(); } }
  const fade = (m, a) => { m.alpha = a; for (const q of m.f.mats) { q.transparent = a < 1; q.opacity = a; } m.f.aura.material.opacity = 0.22 * a; if (m.f.fun) { m.f.fun.U.uA.value = a; m.f.fun.veils.forEach((v) => { v.material.opacity = 0.6 * a; }); } };

  function add(kind, x, z, extra = {}) {
    const K = KINDS[kind], mv = MOVE[kind], y = mv.sea ? WL - 12 : Y.pos.y + 10;
    const m = { kind, K, mv, beast: true, f: figure(kind), hp: K.hp, pos: new THREE.Vector3(x, y, z), last: new THREE.Vector3(x, y, z), aim: new THREE.Vector3(), from: new THREE.Vector3(), state: 'hunt', t: 0, side: Math.random() < 0.5 ? 1 : -1, a: Math.random() * 6.283, yaw: 0, tilt: 0, roll: 0, lost: 0, grip: 0, took: 9, under: !!mv.sea, ...extra };
    m.f.group.position.copy(m.pos); list.push(m); onHunt?.(m); sfx(mv.sea ? 'waves' : 'wind', 0.5, { rate: 0.7, dur: 3 }); return m;
  }

  // ---- moving: toward a place, no faster than it can; the sea's keep to deep water, the sky's off Meru ----
  function go(m, x, y, z, speed, dt, lift = 9) {
    const dx = x - m.pos.x, dz = z - m.pos.z, l = Math.hypot(dx, dz), s = Math.min(l * ease(3, dt), speed * dt);
    if (l > 0.01) for (const a of [0, 0.7, -0.7, 1.4, -1.4]) { const c = Math.cos(a), q = Math.sin(a), nx = m.pos.x + ((dx * c - dz * q) / l) * s, nz = m.pos.z + ((dz * c + dx * q) / l) * s; if (m.mv.sea ? deep(nx, nz, 1.2) : aloft(nx, m.pos.y, nz)) { m.pos.x = nx; m.pos.z = nz; break; } }
    m.pos.y += clamp((y - m.pos.y) * ease(3, dt), -lift * dt, lift * dt); if (!m.mv.sea) m.pos.y = Math.max(m.pos.y, real.heightFast(m.pos.x, m.pos.z) + 5); // (over the hills, not through them)
  }
  const state = (m, s) => { m.state = s; m.t = 0; if (s !== 'wind') { m.f.ring.material.opacity = 0; if (m.f.grip) m.f.grip.visible = false; } };

  // ---- a blow taken. The one that holds a shadow lets go at the second; no arrow breaks another's wind-up ----
  function wound(m, dmg) {
    if (!foe(m)) return; m.hp -= dmg; m.f.U.uFlash.value = 1; m.sq = SQUASH; burst(m.pos.x, m.pos.y + m.mv.mid, m.pos.z, 14, { up: 4, out: 6, size: 0.4, color: [1, 0.82, 0.45], g: 5, life: 0.6 });
    if (m.hp <= 0) { slain(m); return; }
    if (m.kind === 'chhayagraha' && m.state === 'wind' && (m.grip -= 1) <= 0) state(m, 'open');
  }
  // an arrow come home: two on one left open. But between one wind-up and the next it takes only so much before it is off
  // again, under the waves or out of the way, and until its first wind-up none finds it (so it is a fight, not a volley); returns the damage, or 0 when it slipped by
  const most = (m) => (m.K.role === 'heavy' ? 3 : 2);
  function pierce(m, crit) {
    const dmg = Math.min(m.state === 'open' || crit ? 2 : 1, most(m) - m.took); if (dmg <= 0) return 0;
    m.took += dmg; wound(m, dmg); if (foe(m) && m.state === 'open' && m.took >= most(m)) { state(m, 'hunt'); if (m.mv.sea) splash(m, 24); } return dmg;
  }
  function slain(m) { state(m, 'dying'); sfx('dissolve', 0.8); onSlay?.(m); }

  // ---- one frame of one of them ----
  const place = (f, s, y = 0) => { const h = Y.ride.heading; return v3.set(T.x + Math.sin(h) * f + Math.cos(h) * s, T.y + y, T.z + Math.cos(h) * f - Math.sin(h) * s); };
  function live(m, dt, t, dodging) {
    const A = clamp(camera.aspect, 0.4, 1); // (on a tall, narrow screen they keep nearer the middle of the view)
    const { mv, K, kind } = m, ride = Y.ride, d = Math.hypot(m.pos.x - T.x, m.pos.z - T.z), whirl = kind === 'chakravata', chh = kind === 'chhayagraha', big = kind === 'timingila';
    // lost: too far, come down or into the shallows, over the land (the shadow's), or gone from sight with anima
    const away = d > 120 || (mv.sea ? !deep(T.x, T.z, 1.4) : (ride.high || 0) < 4); m.lost = away ? m.lost + dt : 0;
    if (lostTo || m.lost > 2.5) { state(m, 'home'); return; }
    if (m.state === 'hunt') {
      m.dodged = false;
      if (kind === 'makara') { const p = place(9, m.side * 9); go(m, p.x, WL - 1.3, p.z, K.speed, dt); m.under = true; }
      else if (big) { m.a += dt * 0.35; const p = place(6, m.side * 17); go(m, p.x + Math.sin(m.a) * 5, WL - 2.9, p.z + Math.cos(m.a) * 5, K.speed, dt); m.under = true; }
      else if (kind === 'khechara') { m.a += dt * 0.9; const p = place(12 + Math.sin(m.a) * 9, Math.cos(m.a) * 15, 3 + Math.sin(m.a * 1.7) * 2.5); go(m, p.x, p.y, p.z, K.speed, dt, 22); }
      else if (whirl) { const p = place(28, m.side * 14 * A, 11 - 6 * A); go(m, p.x, p.y, p.z, K.speed, dt, 18); if (d < 42) pull(m, 3); }
      else { const p = place(13, m.side * 4); go(m, p.x, d < 45 ? WL - 1.6 : WL - 17, p.z, K.speed, dt, 14); m.under = m.pos.y < WL - 5; }
      if (d < mv.near && m.t > mv.rest && (!chh || !m.under)) { state(m, 'wind'); m.took = 0; if (chh) m.grip = 2; if (big) splash(m, 30); sfx(mv.sea && !chh ? 'waves' : 'wind', 0.6, { rate: 1.2, dur: 2 }); }
    } else if (m.state === 'wind') {
      const k = clamp(m.t / K.wind), lead = mv.lt * mv.hit;
      m.aim.lerp(v3.copy(T).addScaledVector(RV, lead + (1 - k) * 0.15), m.t < dt * 1.5 ? 1 : ease(9, dt));
      if (kind === 'makara') { const p = place(8 + 5 * (1 - A), m.side * 9.5 * (0.4 + 0.6 * A)); go(m, p.x, WL + 0.5, p.z, K.speed * 1.4, dt); m.under = false; }
      else if (big) { m.under = true; const x = m.aim.x, z = m.aim.z; go(m, x, WL - 9, z, K.speed * 2.6, dt, 12); if (Math.random() < dt * 14) burst(x, WL + 0.2, z, 3, { r: 4, up: 2, out: 1, size: 0.5, life: 0.8, g: 5 }); }
      else if (kind === 'khechara') { const p = place(16, m.side * 5, 6); go(m, p.x, p.y, p.z, K.speed * 1.4, dt, 26); }
      else if (whirl) { const p = place(25 + 16 * (1 - A), m.side * 15 * A, 13 - 6 * A); go(m, p.x, p.y, p.z, K.speed * 1.3, dt, 22); pull(m, 8); }
      else { const p = place(12, m.side * 3); go(m, p.x, WL - 0.8, p.z, K.speed, dt); m.under = false; ride.hold = 0.12; ride.pull = [0, -clamp((T.y - (WL + 17)) * 0.8, -2, 16), 0]; if (d > 48) { state(m, 'open'); return; } }
      const r = m.f.ring, q = 7 + (1 - k) * 9; r.material.opacity = 0.95; r.scale.setScalar(big ? q * 1.35 : q);
      if (kind === 'makara' || big) { r.position.set(m.aim.x, WL + 0.35, m.aim.z); r.rotation.set(-Math.PI / 2, 0, 0); } else { r.position.copy(T); r.quaternion.copy(camera.quaternion); }
      if (dodging && m.t > K.wind - 0.6) m.dodged = true;
      if (m.t > K.wind) { state(m, 'lunge'); m.from.copy(m.pos); m.struck = false; if (big) { m.from.set(m.aim.x, WL - 9, m.aim.z); m.pos.copy(m.from); } }
    } else if (m.state === 'lunge') {
      const u = clamp(m.t / mv.lt); m.under = false; if (dodging) m.dodged = true;
      if (kind === 'makara') { m.pos.lerpVectors(m.from, m.aim, u / mv.hit); m.pos.y = WL + 0.5 + Math.sin(u * Math.PI) * 4.2; m.lean = -Math.cos(u * Math.PI) * 0.9; if (!m.struck && u > 0.05 && !m.leapt) { m.leapt = true; splash(m, 36); } }
      else if (big) { m.pos.y = WL - 9 + Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.62) * 13; m.lean = -1.25 + u * 1.1; if (!m.leapt && u > 0.25) { m.leapt = true; splash(m, 170, 1.7); } }
      else if (kind === 'khechara' || whirl) m.pos.lerpVectors(m.from, m.aim, u / mv.hit);
      if (!m.struck && u >= mv.hit) { m.struck = true;
        const hit = chh ? d < mv.reach : Math.hypot(T.x - m.aim.x, (T.y - m.aim.y) * 0.6, T.z - m.aim.z) < mv.reach;
        if (hit && !m.dodged) { ride.speed *= 0.4; onHit?.(m, K.dmg); if (m.state !== 'lunge') return; } }
      if (u >= 1) { m.side *= -1; m.leapt = false; m.lean = 0; state(m, 'open'); if (mv.sea && !chh) splash(m, big ? 70 : 30, big ? 1.5 : 1); }
    } else if (m.state === 'open') {
      if (kind === 'makara') { const p = place(9 + 5 * (1 - A), m.side * 8 * (0.4 + 0.6 * A)); go(m, p.x, WL + 0.35, p.z, K.speed, dt); }
      else if (big) { const p = place(13, m.side * 11); go(m, p.x, WL + 0.3, p.z, K.speed * 1.5, dt); }
      else if (kind === 'khechara') { const p = place(14, m.side * 7, -1); go(m, p.x, p.y, p.z, K.speed, dt, 16); }
      else if (whirl) { const p = place(25, m.side * 14 * A, 11 - 7 * A); go(m, p.x, p.y, p.z, K.speed * 1.3, dt, 14); }
      else { const p = place(15, m.side * 4); go(m, p.x, WL - 1.2, p.z, K.speed, dt); }
      if (m.t > (m.stun || mv.open)) { m.stun = 0; state(m, 'hunt'); }
    }
  }
  const pull = (m, s) => { const l = Math.hypot(m.pos.x - T.x, m.pos.z - T.z) || 1, p = (Y.ride.pull ??= [0, 0, 0]); if (l > 20) { p[0] += ((m.pos.x - T.x) / l) * s; p[2] += ((m.pos.z - T.z) / l) * s; } };

  function leaveIt(m, dt) { // lost, or calmed: under the waves again, or off into the sky
    const h = Math.atan2(m.pos.x - Y.pos.x, m.pos.z - Y.pos.z);
    go(m, m.pos.x + Math.sin(h) * 20, m.mv.sea ? WL - 20 : m.pos.y + 20, m.pos.z + Math.cos(h) * 20, m.K.speed * 0.8, dt, m.calm ? 4 : 8);
    fade(m, clamp(1 - (m.t - 1.5) / 2)); if (m.t > 3.6) m.state = 'gone';
  }

  // ---- how it is drawn: where it faces, its tail and jaws, wings and arms ----
  function pose(m, dt, t, real_) {
    const f = m.f, sp = Math.hypot(m.pos.x - m.last.x, m.pos.z - m.last.z) / Math.max(dt, 1e-3), k = clamp(m.t / m.K.wind), wind = m.state === 'wind', open = m.state === 'open', dying = m.state === 'dying';
    const toYou = Math.atan2(Y.pos.x - m.pos.x, Y.pos.z - m.pos.z), along = sp > 3 ? Math.atan2(m.pos.x - m.last.x, m.pos.z - m.last.z) : m.yaw;
    if (dt > 0) { if (m.state !== 'lunge' || m.kind === 'khechara') m.yaw = turnTo(m.yaw, m.state === 'hunt' && m.mv.sea && m.kind !== 'chhayagraha' || m.state === 'home' ? along : toYou, ease(6, dt)); m.last.copy(m.pos); }
    const want = m.lean || (wind && m.kind === 'makara' ? -0.45 * k : 0); m.tilt += (want - m.tilt) * ease(14, dt); m.roll += ((open ? Math.sin(t * 5 + m.a) * 0.4 : 0) - m.roll) * ease(5, dt);
    const g = f.group; g.position.copy(m.pos); g.rotation.set(m.tilt, m.yaw, m.roll); g.visible = !m.mv.sea || m.pos.y > WL - 11;
    if (f.jaw) { const w = 2.6 + Math.min(6, sp * 0.3); f.U.uSwim.value.x += dt * w; f.U.uSwim.value.y += ((m.state === 'lunge' ? 1.5 : wind ? 0.5 : 1) - f.U.uSwim.value.y) * ease(5, dt); f.jaw.rotation.x += ((m.state === 'lunge' ? 0.75 : wind ? 0.6 * k : open ? 0.3 : 0.06) - f.jaw.rotation.x) * ease(10, dt);
      if (m.pos.y > WL - 2.8 && sp > 5 && Math.random() < dt * 16) burst(m.pos.x + Math.sin(m.yaw) * 4, WL + 0.15, m.pos.z + Math.cos(m.yaw) * 4, 2, { r: 1.2, up: 2.4, out: 2, size: 0.45, life: 0.7, g: 8 }); }
    // (the clips say the rest: a wind-up, a blow, a reel, a fall)
    if (f.model) { const dur = { wind: m.K.wind, lunge: m.mv.lt, open: m.stun || m.mv.open, dying: 2.2 }[m.state] || 1; f.model.pose(m.calm ? 'home' : m.state, clamp(m.t / dur), Math.min(sp, 30) / m.mv.scale, dt, t, f.U.uFlash.value, m.alpha ?? 1); }
    if (f.fun) { f.head.position.y = BODY.chakravata + Math.sin(t * 2.2) * 0.3 - (open ? 1.2 : 0); f.fun.veils.forEach((v, i) => { v.rotation.y -= dt * (i ? 6 : 4) * (wind ? 1.8 : 1); }); f.fun.U.uK.value += ((open ? 0.6 : wind ? 1.5 : 1) - f.fun.U.uK.value) * ease(4, dt); }
    if (f.grip) { // from her two hands, held up before her
      const grip = wind && Y.ride; f.grip.visible = !!grip;
      if (grip) { const y = m.pos.y + 13, fx = m.pos.x + Math.sin(m.yaw) * 4.6, fz = m.pos.z + Math.cos(m.yaw) * 4.6; f.grip.position.set(fx, y, fz); v3.set(T.x - fx, T.y - 1 - y, T.z - fz); const l = v3.length(); f.grip.quaternion.setFromUnitVectors(UP, v3.normalize()); f.grip.scale.set(1 + Math.sin(t * 9) * 0.12, l, 1 + Math.cos(t * 8) * 0.12); f.grip.material.opacity = 0.35 + 0.3 * k; }
    }
    const fl = f.U.uFlash; fl.value = Math.max(0, fl.value - real_ * 2.5); const hot = fl.value * 0.9 + (dying ? 0.7 : 0);
    for (const q of f.mats) { q.emissive.copy(q.userData.e).lerp(GOLD, Math.min(1, hot)); q.emissiveIntensity = q.userData.i + hot * 0.4; }
    if (wind) f.aura.material.opacity = 0.22 + k * 0.5; else if (foe(m) && m.state !== 'home') f.aura.material.opacity = 0.22;
    if (m.sq > 0) { m.sq = Math.max(0, m.sq - real_); const e = 1 - m.sq / SQUASH, b = 1 + 2.70158 * (e - 1) ** 3 + 1.70158 * (e - 1) ** 2, w = 1.18 - 0.18 * b; g.scale.set(w, 2 - w, w); } else g.scale.setScalar(1);
  }
  const UP = new THREE.Vector3(0, 1, 0);

  // ---- the bow: arrows of light, which find their mark ----
  const arrows = [], shaft = own(new THREE.CylinderGeometry(0.05, 0.1, 3.4, 6).rotateX(Math.PI / 2)), light = own(new THREE.MeshBasicMaterial({ color: '#fff0b8', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), haze = own(new THREE.SpriteMaterial({ map: glowTex, color: '#ffcf6a', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  const bow = new THREE.Group(); { const a = new THREE.Mesh(own(new THREE.TorusGeometry(1.05, 0.045, 6, 20, 2.5).rotateZ(-1.25)), own(new THREE.MeshStandardMaterial({ color: '#e8b24a', emissive: '#a86a10', metalness: 0.7, roughness: 0.35 }))), s = new THREE.Mesh(own(new THREE.CylinderGeometry(0.012, 0.012, 2, 4)), light); s.position.x = 0.34; bow.add(a, s); bow.visible = false; scene.add(bow); } let bowT = 0;
  // land: the land's own monsters, which a yatri on the rath shoots at. Returns the one aimed at, or null
  function shoot(crit, land, onArrive) {
    let best = null, bs = 1e9; camera.getWorldDirection(v3); const fx = v3.x, fz = v3.z;
    const weigh = (m, r, y) => { const dx = m.pos.x - Y.pos.x, dz = m.pos.z - Y.pos.z, d = Math.hypot(dx, dz, (m.pos.y + y - Y.pos.y) * 0.8); if (d > r) return; const s = d * ((dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1) > 0.3 ? 1 : 1.8) + (m.under ? 500 : m.beast && m.took >= most(m) ? 60 : 0); if (s < bs) { bs = s; best = m; } };
    list.forEach((m) => foe(m) && m.state !== 'home' && weigh(m, RANGE, m.mv.mid)); land.forEach((m) => m.state !== 'gone' && m.state !== 'dying' && !m.K.friend && weigh(m, 34, 2));
    const g = new THREE.Group(), s = new THREE.Sprite(haze); s.scale.setScalar(1.7); s.position.z = 1.5; g.add(new THREE.Mesh(shaft, light), s); scene.add(g); g.position.set(Y.pos.x, Y.pos.y + 1.5, Y.pos.z);
    const a = { g, m: best, crit, t: 0, onArrive, dir: new THREE.Vector3(Math.sin(Y.heading), 0.05, Math.cos(Y.heading)), under: !!best?.under }; if (best) mark(a, a.dir).sub(g.position).normalize(); arrows.push(a);
    bowT = 0.55; bow.visible = !Y.y?.hero?.(); /* (the hero draws his own) */ bow.position.copy(g.position).addScaledVector(a.dir, 0.7); bow.lookAt(v3.copy(bow.position).add(a.dir)); bow.rotateY(Math.PI / 2); sfx('found', 0.16, { rate: 2.6, dur: 0.6 }); return best;
  }
  const mark = (a, out) => out.set(a.m.pos.x, a.under ? WL : a.m.pos.y + (a.m.mv ? a.m.mv.mid : 2), a.m.pos.z);
  function flyArrows(dt) {
    if (bowT > 0 && (bowT -= dt) <= 0) bow.visible = false;
    for (let i = arrows.length - 1; i >= 0; i--) {
      const a = arrows[i], step = ARROW * dt; a.t += dt; let end = a.t > 1.3;
      if (a.m && (a.m.state === 'gone' || a.m.state === 'dying')) a.m = null; // (another arrow ended it: this one flies on)
      if (a.m) { mark(a, v3).sub(a.g.position); const d = v3.length(); a.dir.copy(v3).normalize(); if (d < step + 1.5) { end = true; if (a.under) { burst(a.m.pos.x, WL + 0.2, a.m.pos.z, 10, { up: 4, out: 1.5, size: 0.4 }); } else if (a.onArrive(a.m, a.crit) === 0) { a.m = null; end = false; } } }
      a.g.position.addScaledVector(a.dir, step); a.g.lookAt(v3.copy(a.g.position).add(a.dir));
      if (end) { scene.remove(a.g); arrows.splice(i, 1); }
    }
  }

  // ---- a mark at the edge of the screen toward one that is out of sight ----
  const tip = document.createElement('div'); tip.className = 'beast-mark'; tip.hidden = true; tip.setAttribute('aria-hidden', 'true'); tip.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 4l15 8-15 8 4-8z" fill="currentColor"/></svg>'; container.appendChild(tip);
  function point() {
    let b = null, bd = 1e9; for (const m of list) if (foe(m) && m.state !== 'home') { const d = far(m); if (d < bd) { bd = d; b = m; } }
    if (!b) { tip.hidden = true; return; }
    v3.copy(b.pos); v3.y += b.mv.mid; v3.applyMatrix4(camera.matrixWorldInverse); const behind = v3.z > -0.1, tx = behind ? v3.x : 0, ty = behind ? v3.y : 0; let x, y;
    if (behind) { const l = Math.hypot(tx, ty) || 1; x = tx / l; y = ty / l - 0.4; } else { v3.applyMatrix4(camera.projectionMatrix); x = v3.x; y = v3.y; if (Math.abs(x) < 0.94 && Math.abs(y) < 0.94) { tip.hidden = true; return; } }
    const a = Math.atan2(y, x), w = container.clientWidth, h = container.clientHeight; tip.hidden = false; tip.classList.toggle('hot', b.state === 'wind'); tip.style.transform = `translate(${w / 2 + Math.cos(a) * w * 0.42}px, ${h / 2 - Math.sin(a) * h * 0.3}px) rotate(${-a}rad)`;
  }

  // ---- when they come: a quiet stretch, then one (or two, later in life), and quiet again ----
  const zone = () => { const r = Y.ride; return !r || holy() ? null : r.kind === 'nauka' ? (deep(r.pos.x, r.pos.z, 1.8) ? 'sea' : null) : r.kind === 'viman' ? ((r.high || 0) > 12 && !r.landing ? 'sky' : null) : null; };
  const wake = new Set();
  function spawn(kind) {
    const mv = MOVE[kind]; for (let k = 0; k < 16; k++) { const a = Y.ride.heading + (Math.random() - 0.5) * (1.6 + k * 0.3), r = mv.from * (1 - k * 0.03), x = Y.pos.x + Math.sin(a) * r, z = Y.pos.z + Math.cos(a) * r; if (mv.sea ? deep(x, z, 2) : aloft(x, Y.pos.y + 10, z)) return add(kind, x, z); } return null;
  }
  function stir(dt, { ok, age, night }) {
    const on = list.some((m) => foe(m) && m.state !== 'home'); if (fighting && !on) quiet = Math.max(quiet, 26 + Math.random() * 14); fighting = on;
    const z = zone(); if (z) for (const w of ['sea', 'sky']) if (!wake.has(w) && (w === z || z === 'sky')) { wake.add(w); (w === 'sea' ? Promise.all([loadArch('sea_monsters'), loadFigure('chhaya')]) : Promise.all([loadFigure('khechara'), loadFigure('chakravata')])).catch(() => {}); }
    if (!ok || !z) { quiet = Math.max(quiet, 9); return; } if (on || (quiet -= dt * (night ? 1.6 : 1)) > 0) return;
    if (z === 'sea' && real.moorings.some((q) => Math.hypot(q.x - Y.pos.x, q.z - Y.pos.z) < 45)) { quiet = 3; return; } // (never at a jetty)
    quiet = Math.max(18, 40 - age * 0.35) + Math.random() * 12; const q = Math.random(), over = z === 'sky' && deep(Y.pos.x, Y.pos.z, 2.5) && Y.pos.y < 100;
    const kind = z === 'sea' ? (age > 13 && q < (night ? 0.45 : 0.28) ? 'timingila' : 'makara') : over && q < 0.45 ? 'chhayagraha' : age > 11 && q > 0.7 ? 'chakravata' : 'khechara';
    if (!spawn(kind)) { quiet = 4; return; } if (age > 20 && (kind === 'makara' || kind === 'khechara') && Math.random() < 0.35 + (night ? 0.2 : 0)) { const m = spawn(kind); if (m) m.t = -2.2; } // (the second attacks after the first)
  }

  function update(dt, t, dodging, realDt, ctx) {
    stir(realDt, ctx); flyArrows(realDt); flyBits(realDt); if (!list.length) { if (!tip.hidden) tip.hidden = true; return; }
    px.value = renderer.getDrawingBufferSize(dbs).y * camera.projectionMatrix.elements[5] / 2;
    const r = Y.ride, up = r && r.kind !== 'rath' && !Y.dead ? r : null;
    if (up) { T.copy(up.pos); T.y += up.kind === 'viman' ? 2 : 1; RV.set(Math.sin(up.heading) * up.speed, up.kind === 'viman' ? up.vy : 0, Math.cos(up.heading) * up.speed); }
    for (const m of list) {
      m.t += dt;
      if (m.state === 'dying') { if (m.calm) leaveIt(m, dt); else { m.pos.y -= dt * (m.mv.sea ? 1 : 3); fade(m, clamp(1 - (m.t - 0.6) / 1.6)); if (Math.random() < dt * 30) burst(m.pos.x, m.pos.y + m.mv.mid, m.pos.z, 4, { r: 3, up: 5, out: 2, size: 0.5, color: [1, 0.85, 0.5], g: -2, life: 1.2 }); if (m.t > 2.3) m.state = 'gone'; } }
      else if (m.state === 'home') leaveIt(m, dt);
      else if (!up || holy() || (up.kind === 'nauka') !== (m.K.where === 'sea' && m.kind !== 'chhayagraha')) state(m, 'home');
      else live(m, dt, t, dodging);
      if (m.state !== 'gone') pose(m, dt, t, realDt);
    }
    for (let i = list.length - 1; i >= 0; i--) if (list[i].state === 'gone') { release(list[i]); list.splice(i, 1); }
    point();
  }

  // ---- the astras and the siddhis reach them as they do the land's, over the wider distances of sea and sky ----
  const WIDE = 2.4;
  function sweep(r, dmg, stun, test = () => true) { let n = 0; for (const m of [...list]) { if (!foe(m) || m.state === 'home' || far(m) > r * WIDE || !test(m)) continue; n++; wound(m, dmg); if (foe(m)) { m.lean = 0; m.stun = stun; m.under = false; state(m, 'open'); } } return n; }
  return {
    list, add, spawn, update, shoot, pierce, far,
    blast: (x, z, r, dmg) => sweep(r, dmg, 2.6),
    cone: (x, z, fx, fz, r, dmg) => sweep(r, dmg, 2.2, (m) => ((m.pos.x - x) * fx + (m.pos.z - z) * fz) / (Math.hypot(m.pos.x - x, m.pos.z - z) || 1) > 0.4),
    active: () => list.filter((m) => foe(m) && m.state !== 'home'),
    nearest: (r) => { let b = null, bd = r * WIDE; for (const m of list) if (foe(m) && m.state !== 'home') { const d = far(m); if (d < bd) { bd = d; b = m; } } return b; },
    calm: (m) => { if (!foe(m)) return false; m.lean = 0; m.calm = true; state(m, 'dying'); return true; },
    stun: (m, s = 2.6) => { if (foe(m)) { m.lean = 0; m.stun = s; state(m, 'open'); } },
    setHidden(h) { lostTo = h; },
    dispose() { gone = true; list.forEach(release); list.length = 0; arrows.forEach((a) => scene.remove(a.g)); tip.remove(); },
  };
}
