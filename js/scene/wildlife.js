// The birds and the fish of the walking worlds (models/arch/birds_fish.glb, made by tools/models/blender/birds_fish.py):
// parrots over the trees, hamsas afloat and in a line across the sky, sarus cranes in the shallows, doves by the shrines,
// peacocks that dance as the rain comes, an eagle on the wind; fish in the clear shallows, and dolphins out at sea.
// They live round the yatri: a flock left far behind is met again further on, out of sight, so the whole land has them
// for the cost of a few. Each kind is one drawing for all of it, its wings, necks and tails moved by the shader.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadArch } from './arch.js';

const { sin, cos, PI, hypot, atan2, max, min, random } = Math, TAU = PI * 2;
const rnd = (a, b) => a + random() * (b - a), clamp = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (k) => k * k * (3 - 2 * k);
const turn = (a, b, k) => a + (((b - a) % TAU + TAU * 1.5) % TAU - PI) * k;

// what moves, for each shape: [shoulder (its distance from the middle, and height), the neck's foot (height, forward), how far it bows, top of the legs]
const SHAPE = {
  shuka: { hinge: [0.07, 0.06] }, hamsa: { hinge: [0.2, 0.1] }, sarasa: { hinge: [0.16, 0.09] }, kapota: { hinge: [0.07, 0.05] }, shyena: { hinge: [0.14, 0.07] },
  hamsa_rest: { neck: [0.18, 0.5], bow: 1.9 }, sarasa_rest: { neck: [1.6, 0.4], bow: 2.3, legs: 1.36 }, kapota_rest: { neck: [0.26, 0.16], bow: 1.5, legs: 0.16 },
  mayura_rest: { neck: [1, 0.32], bow: 2, legs: 0.76 }, mayura_dance: { neck: [1, 0.32], bow: 0.6, legs: 0.76, fan: 0.92 },
};
// the fish: how long each is, and (the dolphin) whether it beats its tail up and down
const FISH = { rohita: { L: 1.05 }, suvarna: { L: 0.8 }, nila: { L: 0.78 }, shishumara: { L: 3.9, up: true } };
// who lives in each kind of world: how many flocks or schools of each
const WHERE = {
  earth: { shuka: 2, hamsa: 1, shyena: 1, float: 2, sarasa: 2, kapota: 2, mayura: 2, rohita: 3, suvarna: 1, nila: 2, shishumara: 1 },
  heaven: { shuka: 1, hamsa: 2, float: 2, kapota: 1, mayura: 3, suvarna: 4 },
  ocean: { hamsa: 1, nila: 4, suvarna: 1, shishumara: 2 },
  cavern: { suvarna: 3 },
};

// ground: the land's height; open(x, z): may one stand there; stations [{ x, z }]; centre(): where the yatri is;
// night(): 0..1, rain(): 0..1; onSight(kind): a kind seen close by for the first time; milk: water no fish live in
export function createWildlife({ scene, own, camera, kind, ground, open, level = -99, stations = [], centre, night = () => 0, rain = () => 0, lite = false, milk = null, onSight }) {
  const have = WHERE[kind]; if (!have) return null;
  const wet = level > -90, few = lite ? 0.5 : 1, U = { uLevel: { value: level }, uDeepC: { value: new THREE.Color(kind === 'earth' ? '#1d4a50' : '#12465c') } };
  const depth = (x, z) => level - ground(x, z);
  const M = {}, groups = []; // M: the drawings; groups: the flocks and schools
  let dead = false, T = 0, age = 0; // (age: how long they have been there; the first are placed behind the veil, in plain sight)

  // ---------------------------------------- the drawings ----------------------------------------
  const PLACE = '#include <begin_vertex>', PROJ = '#include <project_vertex>';
  function birdMaterial(S) {
    const m = own(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 }));
    const [hx, hy] = S.hinge || [0, 0], [ny, nz] = S.neck || [0, 0], f = (v) => v.toFixed(3);
    // aMove: a place in the wing's beat, how far it beats (or how far the fan is open), how low the neck bows, the step
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = 'attribute vec4 aMove; attribute float aPart;\n' + sh.vertexShader.replace(PLACE, `${PLACE}
  ${S.hinge ? `if (aPart > .5 && aPart < 1.5) { float o = max(0., abs(transformed.x) - ${f(hx)}), a = aMove.y * sin(aMove.x - o * .55) + .06; transformed.x = sign(transformed.x) * (${f(hx)} + o * cos(a)); transformed.y = ${f(hy)} + (transformed.y - ${f(hy)}) + o * sin(a); }` : ''}
  ${S.fan ? `if (aPart > .5 && aPart < 1.5) { vec2 q = transformed.xy - vec2(0., ${S.fan}); float r = length(q), a = atan(q.x, q.y) * aMove.y + sin(aMove.x * 6. + r * 9.) * .012; float lean = (1. - aMove.y) * 1.5; transformed = vec3(sin(a) * r, ${S.fan} + cos(a) * r * cos(lean), transformed.z - cos(a) * r * sin(lean)); }` : ''}
  ${S.neck ? `if (aPart > 1.5) { vec2 q = transformed.yz - vec2(${f(ny)}, ${f(nz)}); float a = aMove.z * ${f(S.bow)} * smoothstep(0., .45, length(q) / ${f(max(0.2, ny * 0.7))}); transformed.y = ${f(ny)} + q.x * cos(a) - q.y * sin(a); transformed.z = ${f(nz)} + q.x * sin(a) + q.y * cos(a); }` : ''}
  ${S.legs ? `if (aPart < .5 && transformed.y < ${f(S.legs)} && abs(transformed.z) < ${f(S.legs * 0.45)}) transformed.z += sign(transformed.x) * sin(aMove.w) * (${f(S.legs)} - transformed.y) * .38;` : ''}`);
    };
    m.customProgramCacheKey = () => 'bird' + JSON.stringify(S); return m;
  }
  // A fish is drawn over the water's sheet, not under it: each point is brought up its line of sight to just above the
  // surface, and takes the water's colour, fainter the deeper it lies; so it is seen in every water, clear or dark.
  function fishMaterial(S) {
    const m = own(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, roughness: 0.35 }));
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'attribute vec4 aMove; uniform float uLevel; varying float vDeep, vSlant;\n' + sh.vertexShader.replace(PLACE, `${PLACE}
  { float b = clamp(.35 - transformed.z / ${S.L.toFixed(2)}, 0., 1.); transformed.${S.up ? 'y' : 'x'} += sin(aMove.x - b * 3.4) * b * b * aMove.y * ${(S.L * 0.16).toFixed(3)}; }`).replace(PROJ, `${PROJ}
  { mat4 mi = modelMatrix * instanceMatrix; vec3 P = (mi * vec4(transformed, 1.)).xyz, d = P - cameraPosition; float D = length(d), up = cameraPosition.y - uLevel; vDeep = uLevel - P.y; vSlant = 1.;
    if (up > .02 && vDeep > 0.) { vSlant = up / (up + vDeep) * D; vSlant = up / max(vSlant, .01); float s = up / (up + vDeep), near = (D * s - .2 + (D - distance(mi[3].xyz, cameraPosition)) * .06) / D; vec4 c = projectionMatrix * viewMatrix * vec4(cameraPosition + d * max(near, .02), 1.); gl_Position.z = c.z / c.w * gl_Position.w; } }`);
      sh.fragmentShader = 'uniform vec3 uDeepC; varying float vDeep, vSlant;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `{ float d = max(0., vDeep); outgoingLight = mix(outgoingLight, uDeepC * (.15 + .5 * length(outgoingLight)), 1. - exp(-d * .8)); diffuseColor.a = d > 0. ? exp(-d * .55) * smoothstep(.02, .3, vSlant) * .92 : 1.; }
#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'fish' + JSON.stringify(S); return m;
  }
  const PART = { wing: 1, neck: 2 };
  function drawing(gltf, name, cap) {
    const node = gltf.scene.getObjectByName(name), gs = [];
    node.traverse((o) => { if (!o.isMesh) return; const g = new THREE.BufferGeometry(), q = o.geometry, n = q.attributes.position.count;
      for (const k of ['position', 'normal', 'color']) g.setAttribute(k, q.attributes[k].clone()); g.setIndex(q.index.clone());
      g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n).fill(PART[o.material.name] || 0), 1)); gs.push(g); });
    const geo = own(mergeGeometries(gs)), move = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); move.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aMove', move);
    const mesh = own(new THREE.InstancedMesh(geo, FISH[name] ? fishMaterial(FISH[name]) : birdMaterial(SHAPE[name]), cap)); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.name = 'wild:' + name; mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; scene.add(mesh); return (M[name] = { mesh, move, n: 0, cap });
  }
  const o = new THREE.Object3D(); o.rotation.order = 'YXZ';
  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere();
  // one creature: where, which way it faces, its nose down, its lean, its size, and its movement
  function put(name, x, y, z, h, pitch, bank, s, a, b, c, d) {
    const m = M[name]; if (!m || m.n >= m.cap || s <= 0.01) return; ball.center.set(x, y + s, z); ball.radius = 3 * s; if (!frustum.intersectsSphere(ball)) return;
    o.position.set(x, y, z); o.rotation.set(pitch, h, bank); o.scale.setScalar(s); o.updateMatrix(); m.mesh.setMatrixAt(m.n, o.matrix); m.move.setXYZW(m.n++, a, b, c, d);
  }

  // ---------------------------------------- the rings where the water is broken ----------------------------------------
  const rings = [], RN = 8;
  function ring(x, z, size) { const r = rings.find((q) => q.k >= 1); if (r) { r.k = 0; r.size = size; r.m.position.set(x, level + 0.04, z); } }
  if (wet) { const g = own(new THREE.RingGeometry(0.72, 1, 28)); g.rotateX(-PI / 2);
    for (let i = 0; i < RN; i++) { const m = new THREE.Mesh(g, own(new THREE.MeshBasicMaterial({ color: '#eef6f4', transparent: true, opacity: 0, depthWrite: false }))); m.visible = false; m.frustumCulled = false; scene.add(m); rings.push({ m, k: 1, size: 1 }); } }

  // ---------------------------------------- where each kind may be ----------------------------------------
  const inMilk = (x, z) => milk && hypot(x - milk.x, z - milk.z) < milk.r;
  const flat = (x, z, r) => abs(ground(x + r, z) - ground(x - r, z)) + abs(ground(x, z + r) - ground(x, z - r)) < r * 0.7, abs = Math.abs;
  const OK = {
    float: (x, z) => { if (!wet) return false; const d = depth(x, z); return d > 0.5 && [0, 1, 2, 3].some((k) => depth(x + cos(k * PI / 2) * 14, z + sin(k * PI / 2) * 14) < 0.3); },
    sarasa: (x, z) => { const d = depth(x, z); return wet && d > -0.35 && d < 0.55; },
    kapota: (x, z) => open(x, z) && flat(x, z, 2) && depth(x, z) < -0.3 && stations.some((s) => { const d = hypot(s.x - x, s.z - z); return d > 6 && d < 26; }),
    mayura: (x, z) => open(x, z) && flat(x, z, 3) && depth(x, z) < -0.5,
    shallow: (x, z) => { if (!wet || inMilk(x, z)) return false; const d = depth(x, z); return d > 0.7 && d < 2.6; },
    shishumara: (x, z) => wet && !inMilk(x, z) && depth(x, z) > (kind === 'ocean' ? 3 : 4.5),
  };
  const at = new THREE.Vector3(), fwd = new THREE.Vector3();
  const seen = (x, z) => { if (age < 2) return false; const dx = x - camera.position.x, dz = z - camera.position.z, d = hypot(dx, dz); return d < 62 && (dx * fwd.x + dz * fwd.z) / (d || 1) > 0.35; };
  // a place for a flock, r0 to r1 from the yatri; hide: not where one would see them come
  function place(ok, r0, r1, tries, hide) { for (let k = 0; k < tries; k++) { const a = random() * TAU, r = r0 + (r1 - r0) * Math.sqrt(random()), x = at.x + cos(a) * r, z = at.z + sin(a) * r; if (ok(x, z) && !(hide && seen(x, z))) return { x, z }; } return null; }

  // ======================================== those that stand, walk or float, and fly up when one comes near ========================================
  const PERCH = {
    float: { rest: 'hamsa_rest', fly: 'hamsa', lore: 'hamsa', n: [3, 5], spread: 5, scare: 0, step: 0.55, s: 0.95, beat: 7, amp: 0.55, speed: 13, home: [14, 80], far: 130 },
    sarasa: { rest: 'sarasa_rest', fly: 'sarasa', lore: 'sarasa', n: [2, 2], spread: 3.5, scare: 9, step: 0.8, s: 0.95, beat: 6, amp: 0.55, speed: 12, home: [14, 75], far: 120 },
    kapota: { rest: 'kapota_rest', fly: 'kapota', lore: 'kapota', n: [7, 11], spread: 3.8, scare: 5, step: 0.7, s: 1.05, beat: 24, amp: 0.85, speed: 11, home: [12, 60], far: 100 },
    mayura: { rest: 'mayura_rest', dance: 'mayura_dance', lore: 'mayura', n: [1, 3], spread: 5, scare: 0, step: 0.9, s: 0.95, home: [14, 60], far: 105 },
  };
  function perch(id) {
    const K = PERCH[id], n = max(1, Math.round(rnd(K.n[0], K.n[1] + 0.49) * (K.n[1] > 5 ? few : 1))), ok = OK[id], G = { home: null, away: random() * 0.5, birds: [] };
    const floor = (x, z) => (id === 'float' ? level : id === 'sarasa' ? max(ground(x, z), level - 0.6) : ground(x, z));
    const near = (h, r) => { for (let k = 0; k < 12; k++) { const a = random() * TAU, q = rnd(0.2, 1) * r, x = h.x + cos(a) * q, z = h.z + sin(a) * q; if (ok(x, z) || id === 'kapota' && open(x, z)) return { x, z }; } return { x: h.x, z: h.z }; };
    const rest = (b) => { b.air = null; b.go = null; b.wait = rnd(0.5, 5); b.dip = 0; };
    for (let i = 0; i < n; i++) G.birds.push({ x: 0, z: 0, y: 0, h: random() * TAU, ph: random() * TAU, dip: 0, bow: 0, stepA: 0, s: K.s * rnd(0.92, 1.07), wait: 1, go: null, air: null, open: 0, show: 0 });
    const settle = (h) => { G.home = h; for (const b of G.birds) { const p = near(h, K.spread); b.x = p.x; b.z = p.z; b.y = floor(b.x, b.z); b.show = 0; rest(b); } };
    const flush = () => { // up, all of them, one a moment after another, to a new place
      const h = place((x, z) => ok(x, z) && hypot(x - at.x, z - at.z) > K.scare + 12, K.home[0] + 12, 80, 50, false) || G.home; G.home = h;
      for (const b of G.birds) { const p = near(h, K.spread), d = hypot(p.x - b.x, p.z - b.z); b.air = { x0: b.x, y0: b.y, z0: b.z, x1: p.x, y1: floor(p.x, p.z), z1: p.z, k: -random() * 0.5 / max(1.5, d / K.speed), T: max(1.6, d / K.speed), up: clamp(d * 0.16, 2.5, 11), side: rnd(-0.18, 0.18) }; }
    };
    return (dt) => {
      if (!G.home || hypot(G.home.x - at.x, G.home.z - at.z) > K.far) { if ((G.away -= dt) > 0) return; G.away = 0.35; const h = place(ok, K.home[0], K.home[1], 14, true); if (h) settle(h); else { G.home = null; return; } }
      const dy = hypot(G.home.x - at.x, G.home.z - at.z); if (dy < 16) onSight?.(K.lore);
      if (K.scare && !G.birds[0].air && G.birds.some((b) => !b.air && hypot(b.x - at.x, b.z - at.z) < K.scare)) flush();
      const wetness = rain();
      G.birds.forEach((b, i) => {
        b.show = min(1, b.show + dt * 1.5); const s = b.s * b.show;
        if (b.air) {
          const A = b.air; A.k += dt / A.T; if (A.k >= 1) { b.x = A.x1; b.z = A.z1; b.y = A.y1; rest(b); }
          else if (A.k > 0) {
            const k = A.k, dx = A.x1 - A.x0, dz = A.z1 - A.z0, sw = sin(k * PI) * A.side, x = A.x0 + dx * k - dz * sw, z = A.z0 + dz * k + dx * sw, lift = A.up * sin(PI * Math.pow(k, 0.75)), y = max(A.y0 + (A.y1 - A.y0) * ease(k) + lift, ground(x, z) + min(lift, 3));
            const vx = x - b.x, vy = y - b.y, vz = z - b.z; if (hypot(vx, vz) > 1e-4) b.h = turn(b.h, atan2(vx, vz), min(1, dt * 7)); b.x = x; b.y = y; b.z = z; b.ph += dt * K.beat * (k < 0.3 ? 1.35 : 1);
            put(K.fly, x, y + 0.2, z, b.h, clamp(-atan2(vy, hypot(vx, vz) || 1), -0.6, 0.5), 0, s, b.ph, K.amp * (k > 0.55 && k < 0.85 ? 0.35 : 1), 0, 0); return;
          }
        }
        // at rest: a few steps (or strokes), a bow of the neck to feed, a look about
        b.wait -= dt;
        if (b.go) {
          const dx = b.go.x - b.x, dz = b.go.z - b.z, d = hypot(dx, dz), v = K.step * (id === 'float' && hypot(b.x - at.x, b.z - at.z) < 7 ? 2.6 : 1), nx = b.x + sin(b.h) * v * dt, nz = b.z + cos(b.h) * v * dt;
          b.h = turn(b.h, atan2(dx, dz), min(1, dt * 2.2)); if (d < 0.4 || b.wait < -14 || !(id === 'kapota' ? open(nx, nz) : ok(nx, nz))) { b.go = null; b.wait = rnd(1.5, 6); } else { b.x = nx; b.z = nz; b.stepA += dt * v * (id === 'kapota' ? 22 : 5); }
        } else if (b.wait < 0) { const q = random(); if (q < 0.5) { b.go = near(G.home, K.spread); b.dip = 0; b.wait = 0; } else if (q < 0.85) { b.dip = 1; b.wait = rnd(0.8, 2.6); if (b.dipped) { b.dip = 0; b.wait = rnd(0.8, 3); } b.dipped = !b.dipped; } else { b.dip = 0; b.wait = rnd(1, 4); } }
        // (a peacock, tail and all, steps out from between the eye and the yatri)
        if (K.dance) {
          const c = camera.position, lx = at.x - c.x, lz = at.z - c.z, k = clamp(((b.x - c.x) * lx + (b.z - c.z) * lz) / (lx * lx + lz * lz || 1), 0, 1), ox = b.x - c.x - lx * k, oz = b.z - c.z - lz * k, o = hypot(ox, oz);
          if (o < 5) { const v = min(3.2, (5 - o) * 3) * dt / (o || 1), nx = b.x + ox * v, nz = b.z + oz * v; if (ok(nx, nz)) { b.x = nx; b.z = nz; b.stepA += dt * 8; b.go = null; } }
        }
        const y = floor(b.x, b.z); b.y += (y - b.y) * min(1, dt * 8); b.bow += ((b.go ? 0 : b.dip) - b.bow) * min(1, dt * 3.5);
        // the peacock opens his fan when the rain comes, or now and then for whoever stands near
        let name = K.rest, open_ = 0;
        if (K.dance && i === 0) { const want = wetness > 0.12 || sin(T * 0.21 + b.ph) > 0.25 && hypot(b.x - at.x, b.z - at.z) < 26; b.open += ((want ? 1 : 0) - b.open) * min(1, dt * 1.3); if (b.open > 0.04) { name = K.dance; open_ = 0.06 + 0.94 * b.open; if (b.open > 0.4) { b.go = null; b.h += sin(T * 0.5 + b.ph) * dt * 0.35; b.stepA += dt * 3; b.bow *= 0.9; } } }
        const bob = id === 'float' ? sin(T * 1.3 + b.ph) * 0.03 : 0;
        put(name, b.x, b.y + bob, b.z, b.h, 0, bob, s, T + b.ph, open_, b.bow, b.go || open_ > 0.4 ? b.stepA : 0);
      });
    };
  }

  // ======================================== those of the air: they go over, turn, and roost at night and in hard rain ========================================
  const AIR = {
    shuka: { n: [11, 16], speed: 12, high: [9, 17], beat: 19, amp: 0.8, s: 1, r: 60, loose: 4.5, day: true },
    hamsa: { n: [7, 9], speed: 11, high: [26, 40], beat: 6.2, amp: 0.55, s: 0.95, r: 110, vee: true, day: true },
    shyena: { n: [1, 1], speed: 8, high: [24, 38], beat: 5, amp: 0.4, s: 1.05, r: 45, soar: true, day: true },
  };
  function flock(id) {
    const K = AIR[id], n = max(1, Math.round(rnd(K.n[0], K.n[1]) * (K.vee ? 1 : few === 1 ? 1 : K.n[1] > 5 ? few : 1))), G = { x: 0, y: 0, z: 0, h: random() * TAU, bank: 0, tx: 0, tz: 0, hi: rnd(...K.high), on: false, wait: rnd(0, 3), seen: 0 };
    const B = Array.from({ length: n }, (_, i) => ({ x: 0, y: 0, z: 0, h: 0, ph: random() * TAU, a: random() * TAU, q: rnd(0.35, 1), v: rnd(-1, 1), s: K.s * rnd(0.94, 1.06), side: (i % 2 ? 1 : -1) * Math.ceil(i / 2) }));
    const aim = () => { const a = random() * TAU, r = rnd(0.25, 1) * K.r; G.tx = at.x + cos(a) * r; G.tz = at.z + sin(a) * r; G.hi = rnd(...K.high); };
    const slot = (b, i) => { const f = [sin(G.h), cos(G.h)]; let sx, up, bk; if (K.vee) { sx = b.side * 2.7; bk = abs(b.side) * 2.3; up = sin(T * 0.6 + b.ph) * 0.35; } else if (K.soar) { sx = bk = up = 0; } else { const w = K.loose * b.q; sx = cos(b.a + T * 0.7 * b.v) * w; bk = sin(b.a + T * 0.55 * b.v) * w * 1.5; up = sin(b.a * 3 + T * 0.9) * w * 0.4; } return [G.x + f[1] * sx - f[0] * bk, G.y + up, G.z - f[0] * sx - f[1] * bk]; };
    return (dt) => {
      const roost = night() > 0.55 || rain() > 0.6;
      if (!G.on) { if (roost || (G.wait -= dt) > 0) return; G.on = true; const a = random() * TAU; G.x = at.x + cos(a) * 170; G.z = at.z + sin(a) * 170; aim(); G.y = max(ground(G.x, G.z), level) + G.hi; G.h = atan2(G.tx - G.x, G.tz - G.z); B.forEach((b, i) => { [b.x, b.y, b.z] = slot(b, i); b.h = G.h; }); }
      const d = hypot(G.x - at.x, G.z - at.z); if (d > 230) { G.on = false; G.wait = roost ? 4 : rnd(2, 10); return; }
      if (roost) { G.tx = G.x + (G.x - at.x) * 2 + 1; G.tz = G.z + (G.z - at.z) * 2; } else if (hypot(G.tx - G.x, G.tz - G.z) < (K.soar ? 12 : 16) || d > 190) aim();
      const want = atan2(G.tx - G.x, G.tz - G.z), h0 = G.h; G.h = turn(G.h, want, min(1, dt * (K.soar ? 0.5 : 0.75))); let w = (((G.h - h0) % TAU + TAU * 1.5) % TAU - PI) / max(dt, 1e-3);
      G.bank += (clamp(-w * 0.8, -0.65, 0.65) - G.bank) * min(1, dt * 2);
      G.x += sin(G.h) * K.speed * dt; G.z += cos(G.h) * K.speed * dt;
      const land = max(ground(G.x, G.z), ground(G.x + sin(G.h) * 22, G.z + cos(G.h) * 22), level) + G.hi; G.y += clamp((land - G.y) * 0.7, -4, 7) * dt;
      if (d < 34) onSight?.(id);
      B.forEach((b, i) => {
        const [x, y, z] = slot(b, i), k = K.soar ? 1 : min(1, dt * 2.4), px = b.x, py = b.y, pz = b.z; b.x += (x - b.x) * k; b.y += (y - b.y) * k; b.z += (z - b.z) * k; b.y = max(b.y, ground(b.x, b.z) + 3);
        const vx = b.x - px, vz = b.z - pz; if (hypot(vx, vz) > 1e-4) b.h = turn(b.h, atan2(vx, vz), min(1, dt * 5));
        const glide = K.soar ? clamp(sin(T * 0.35 + b.ph) * 4 - 2.6) : K.vee ? 0.55 + 0.45 * clamp(sin(T * 0.5 + b.ph) * 3 + 2) : 0.45 + 0.55 * clamp(sin(T * 1.7 + b.ph) * 3 + 1.5); b.ph += dt * K.beat;
        put(id, b.x, b.y, b.z, b.h, clamp(-(b.y - py) / max(dt, 1e-3) / K.speed, -0.5, 0.5), G.bank, b.s, b.ph, K.amp * glide + 0.03, 0, 0);
      });
    };
  }

  // ======================================== the fish: a school going round and round its own water ========================================
  function school(id) {
    const n = Math.round(rnd(9, 14) * few), G = { home: null, away: random() * 0.5, leap: rnd(3, 9), fear: 0, show: 0, hx: 0, hz: 0 }, F = Array.from({ length: n }, (_, i) => ({ a: random() * 2.6, r: rnd(0.3, 1), k: 1, y: rnd(0.35, 0.95), ph: random() * TAU, s: rnd(0.62, 1), x: 0, z: 0, h: 0, jump: null }));
    const dir = random() < 0.5 ? 1 : -1; let R = rnd(2.2, 4.2);
    return (dt) => {
      if (!G.home || hypot(G.home.x - at.x, G.home.z - at.z) > 85) { if ((G.away -= dt) > 0) return; G.away = 0.4; const h = place(OK.shallow, 7, 55, 40, true); if (!h) { G.home = null; return; } G.home = h; G.show = 0; G.hx = h.x; G.hz = h.z; F.forEach((f) => { f.k = 0.1; f.x = h.x; f.z = h.z; }); }
      const dy = hypot(G.hx - at.x, G.hz - at.z); if (dy < 13) onSight?.('matsya'); G.show = min(1, G.show + dt);
      // one who comes to the water's edge sends them darting off, a little way out
      G.fear = max(dy < R + 2.5 ? 1 : 0, G.fear - dt * 0.6);
      if (G.fear > 0.5) { const nx = G.hx + (G.hx - at.x) / (dy || 1) * dt * 2.4, nz = G.hz + (G.hz - at.z) / (dy || 1) * dt * 2.4; if (OK.shallow(nx, nz)) { G.hx = nx; G.hz = nz; } }
      if ((G.leap -= dt) < 0) { G.leap = rnd(4, 13); const f = F[Math.floor(random() * n)]; if (dy < 60 && !f.jump && depth(f.x, f.z) > 0.5) { f.jump = { t: 0, x: f.x, z: f.z, h: f.h }; ring(f.x, f.z, 0.9); } }
      for (const f of F) {
        f.ph += dt * (7 + G.fear * 12);
        if (f.jump) { const J = f.jump, T1 = 0.85; J.t += dt; const k = J.t / T1, len = 1.5 * k, x = J.x + sin(J.h) * len, z = J.z + cos(J.h) * len; if (k >= 1) { ring(x, z, 1.2); f.jump = null; f.x = x; f.z = z; continue; }
          put(id, x, level - 0.15 + 4 * k * (1 - k) * 1.05, z, J.h, -atan2(4 * (1 - 2 * k) * 1.05, 1.5) * 0.8, sin(k * PI) * 0.5, f.s, J.t * 30, 1.2, 0, 0); continue; }
        f.a += dir * dt * (0.42 + G.fear * 1.1) * (0.85 + f.r * 0.25);
        const r = (R * f.r + sin(T * 0.4 + f.ph * 0.01) * 0.3) * f.k, x = G.hx + cos(f.a) * r * 1.35, z = G.hz + sin(f.a) * r, d = depth(x, z);
        f.k = d < 0.62 ? max(0.05, f.k - dt * 0.9) : min(1, f.k + dt * 0.25); // (round a shoal, not over it)
        const vx = x - f.x, vz = z - f.z; if (hypot(vx, vz) > 1e-4) f.h = turn(f.h, atan2(vx, vz), min(1, dt * 6)); f.x = x; f.z = z;
        put(id, x, max(level - 0.75, level - max(0.16, d - 0.12) * f.y) - 0.05, z, f.h, 0, 0, f.s * G.show, f.ph, 0.8 + G.fear * 0.5, 0, 0);
      }
    };
  }
  // the dolphins: three or four abreast, up through the water and down again, along the deep
  function pod() {
    const n = lite ? 2 : 4, G = { home: null, away: random(), h: 0, show: 0 }, D = Array.from({ length: n }, (_, i) => ({ sx: (i - (n - 1) / 2) * 2.8 + rnd(-0.5, 0.5), bk: rnd(-2, 2), ph: i * 0.17 + rnd(0, 0.1), up: false }));
    return (dt) => {
      if (!G.home || hypot(G.home.x - at.x, G.home.z - at.z) > 170) { if ((G.away -= dt) > 0) return; G.away = 0.6; const h = place(OK.shishumara, 28, 120, 18, true); if (!h) { G.home = null; return; } G.home = h; G.h = random() * TAU; G.show = 0; }
      G.show = min(1, G.show + dt); const V = 6.5, H = G.home, free = (a, r) => OK.shishumara(H.x + sin(a) * r, H.z + cos(a) * r);
      const toYat = atan2(at.x - H.x, at.z - H.z), dy = hypot(at.x - H.x, at.z - H.z); if (dy < 45) onSight?.('shishumara');
      if (!free(G.h, 16)) G.h += dt * (free(G.h + 0.9, 14) ? 1.1 : -1.1); else if (dy > 60) G.h = turn(G.h, toYat, min(1, dt * 0.25)); else G.h += sin(T * 0.13) * dt * 0.2;
      if (free(G.h, 3)) { H.x += sin(G.h) * V * dt; H.z += cos(G.h) * V * dt; } else if (!OK.shishumara(H.x, H.z)) { G.home = null; return; }
      const rate = 0.34; for (const q of D) { q.ph += dt * rate; const p = q.ph * TAU, s = sin(p), y = level - 0.9 + s * 2.3, vy = cos(p) * 2.3 * TAU * rate, x = H.x + cos(G.h) * q.sx - sin(G.h) * q.bk, z = H.z - sin(G.h) * q.sx - cos(G.h) * q.bk, up = y > level - 0.1;
        if (up !== q.up) { q.up = up; ring(x + sin(G.h) * (up ? 1 : 0.6), z + cos(G.h) * (up ? 1 : 0.6), up ? 2 : 2.8); }
        put('shishumara', x, y, z, G.h, -atan2(vy, V) * 0.95, 0, 0.95 * G.show, p * 2.4, 0.7, 0, 0); }
    };
  }

  // ======================================== they come once their shapes have ========================================
  loadArch('birds_fish').then((gltf) => {
    if (dead) return; const cap = {}, add = (name, k) => { cap[name] = (cap[name] || 0) + k; };
    for (const [id, m] of Object.entries(have)) for (let i = 0; i < (lite && m > 1 ? Math.ceil(m / 2) : m); i++) {
      if (PERCH[id]) { if (!wet && (id === 'float' || id === 'sarasa')) continue; const K = PERCH[id]; add(K.rest, K.n[1] + 1); if (K.fly) add(K.fly, K.n[1] + 1); if (K.dance) add(K.dance, 1); groups.push(perch(id)); }
      else if (AIR[id]) { add(id, AIR[id].n[1] + 1); groups.push(flock(id)); }
      else if (wet) { add(id, 15); groups.push(id === 'shishumara' ? pod() : school(id)); }
    }
    for (const [name, n] of Object.entries(cap)) drawing(gltf, name, n);
  }).catch((err) => console.warn('birds and fish', err));

  return {
    update(dt, t) {
      if (!groups.length) return; T = t; age += dt; const c = centre(); at.set(c.x, c.y, c.z); camera.getWorldDirection(fwd); { const l = hypot(fwd.x, fwd.z) || 1; fwd.x /= l; fwd.z /= l; }
      camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const k in M) M[k].n = 0;
      for (const g of groups) g(dt);
      for (const k in M) { const m = M[k]; m.mesh.count = m.n; m.mesh.visible = m.n > 0; if (m.n) { m.mesh.instanceMatrix.needsUpdate = true; m.move.needsUpdate = true; } }
      for (const r of rings) { if (r.k >= 1) { r.m.visible = false; continue; } r.k += dt / 1.5; r.m.visible = true; r.m.scale.setScalar(r.size * (0.25 + ease(min(1, r.k)) * 1.3)); r.m.material.opacity = 0.65 * (1 - min(1, r.k)) ** 1.5; }
    },
    dispose() { dead = true; groups.length = 0; },
  };
}