// The butterflies of Bhurloka (tools/models/blender/butterflies.py): eight Indian kinds, a few of them always about the
// yatri. They go from flower to flower on an uneven way, settle, open and close their wings, and are off again when
// someone comes near; at night and in rain they are not seen. Each kind is one drawing, its wings beaten by the shader.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadArch } from './arch.js';

// how broad each is, tip to tip, in metres; how quickly it beats; where it lives (dry: it is met in the arid west too)
const KINDS = {
  jezebel: { span: 0.075, beat: 21 }, mormon: { span: 0.135, beat: 14 }, tiger: { span: 0.075, beat: 17, dry: 1 }, rose: { span: 0.1, beat: 18 },
  pansy: { span: 0.058, beat: 22, dry: 1 }, emigrant: { span: 0.068, beat: 25, dry: 1 }, peacock: { span: 0.105, beat: 18 }, bluetiger: { span: 0.095, beat: 14 },
};
const BIG = 1.45; // drawn larger than life, or they would not be made out from where the camera is
const HINGE = [0.04, 0.045], CELL = 10, { sin, cos, hypot, random, PI } = Math, rnd = (a, b) => a + random() * (b - a);

export function createButterflies({ scene, own, real, centre, lite = false, night = () => 0, rain = () => 0 }) {
  const N = lite ? 7 : 18, NEAR = 19, all = [], draw = {}; let gone = false, T = 0; own({ dispose: () => { gone = true; } });
  const cells = new Map(); for (const b of real.blooms) { const k = `${Math.floor(b[0] / CELL)},${Math.floor(b[2] / CELL)}`; let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(b); }
  // a flower within r of (x, z), or none
  function bloom(x, z, r) { for (let k = 0; k < 10; k++) { const a = random() * 6.283, d = Math.sqrt(random()) * r, c = cells.get(`${Math.floor((x + sin(a) * d) / CELL)},${Math.floor((z + cos(a) * d) / CELL)}`); if (!c) continue; const f = c[Math.floor(random() * c.length)]; if (!all.some((b) => b.on && ((b.to && b.to[0] === f[0]) || hypot(b.p.x - f[0], b.p.z - f[2]) < 0.5))) return f; } return null; } // (one to a flower)

  // aBeat: how far the wings are lifted, and how much the hind pair trails
  function material(map) {
    const m = own(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.6, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.10 })); // (light comes through a wing)
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = `attribute float aWing; attribute vec2 aBeat;
        vec3 beat(vec3 p, vec2 h) { float s = sign(position.x), a = aBeat.x - (aWing > 1.5 ? aBeat.y : 0.); vec2 q = vec2(abs(p.x) - h.x, p.y - h.y); return vec3(s * (h.x + q.x * cos(a) - q.y * sin(a)), h.y + q.x * sin(a) + q.y * cos(a), p.z); }
` + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  if (aWing > .5) objectNormal = beat(objectNormal, vec2(0.));').replace('#include <begin_vertex>', `#include <begin_vertex>\n  if (aWing > .5) transformed = beat(transformed, vec2(${HINGE[0].toFixed(3)}, ${HINGE[1].toFixed(3)}));`);
    };
    return m;
  }
  // the body, and the right-hand wings with their mirrored fellows, as one shape
  function shape(gl, kind) {
    const parts = []; const take = (name, wing, dx, dy, dz, flip) => { const o = gl.scene.getObjectByName(name); if (!o) return; let mesh = null; o.traverse((c) => { if (c.isMesh) mesh ??= c; });
      const s = mesh.geometry, n = s.attributes.position.count, P = new Float32Array(n * 3), Nn = new Float32Array(n * 3), K = new Float32Array(n * 3), uv = new Float32Array(n * 2), W = new Float32Array(n).fill(wing), k = flip ? -1 : 1, { position: p, normal: q, color: c, uv: u } = s.attributes;
      for (let i = 0; i < n; i++) { P.set([(p.getX(i) + dx) * k, p.getY(i) + dy, p.getZ(i) + dz], i * 3); Nn.set([q.getX(i) * k, q.getY(i), q.getZ(i)], i * 3); K.set([c.getX(i), c.getY(i), c.getZ(i)], i * 3); if (u) uv.set([u.getX(i), u.getY(i)], i * 2); else uv.set([0.0003, 0.9995], i * 2); }
      const ix = Array.from(s.index.array); if (flip) for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aWing', new THREE.BufferAttribute(W, 1)); g.setIndex(ix); parts.push(g); };
    take(`${kind}_body`, 0, 0, 0, 0); for (const f of [false, true]) { take(`${kind}_fore`, 1, HINGE[0], HINGE[1], 0.045, f); take(`${kind}_hind`, 2, HINGE[0], HINGE[1] - 0.008, -0.045, f); }
    return own(mergeGeometries(parts));
  }
  Promise.all([loadArch('butterflies'), new THREE.TextureLoader().loadAsync('models/tex/butterflies.webp')]).then(([gl, map]) => {
    if (gone) { map.dispose(); return; } map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4; own(map); const mat = material(map);
    for (const k in KINDS) { const g = shape(gl, k), im = own(new THREE.InstancedMesh(g, mat, N)), beat = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); g.setAttribute('aBeat', beat); beat.setUsage(THREE.DynamicDrawUsage); im.count = 0; im.visible = im.frustumCulled = false; im.castShadow = !lite; scene.add(im); draw[k] = { im, beat, n: 0 }; }
    for (let i = 0; i < N; i++) all.push({ on: false, wait: random() * 2, p: new THREE.Vector3(), v: new THREE.Vector3(), to: null, h: 0, tilt: 0, lift: 0.4, ph: random() * 9, rest: 0, size: 1, show: 0 });
  }).catch((e) => console.warn('The butterflies did not come', e));

  // one comes into the yatri's neighbourhood: at a flower, or on the wing where there are none
  function begin(b, c, first) {
    const f = bloom(c.x, c.z, NEAR), a = random() * 6.283, d = first ? rnd(5, 18) : rnd(11, NEAR); let x = f ? f[0] : c.x + sin(a) * d, z = f ? f[2] : c.z + cos(a) * d; const y = real.heightFast(x, z);
    const K = real.climateAt(x, z); if (y < real.waterLevel + 0.2 || y > 34 || (K && K.himavan + K.alpine * 0.6 > 0.45) || (!f && random() < 0.6) || (!first && hypot(x - c.x, z - c.z) < 7)) { b.wait = rnd(0.5, 2); return; }
    const pick = Object.keys(KINDS).filter((k) => !K || K.arid < 0.45 || KINDS[k].dry); b.kind = pick[Math.floor(random() * pick.length)]; b.size = (KINDS[b.kind].span / 2.05) * 1.5 * BIG * rnd(0.88, 1.12);
    b.p.set(x, f ? f[1] : y + rnd(0.8, 2), z); b.v.set(0, 0, 0); b.h = random() * 6.283; b.on = true; b.show = 0; b.to = null; b.rest = f && random() < 0.6 ? rnd(2, 9) : 0; b.turns = 0;
  }
  function leave(b) { b.rest = 0; b.v.y = 1.1; aim(b); }
  function aim(b) { const f = random() < 0.72 ? bloom(b.p.x, b.p.z, 13) : null; if (f) { b.to = [f[0], f[1], f[2], 1]; return; } const a = random() * 6.283, d = rnd(3, 9), x = b.p.x + sin(a) * d, z = b.p.z + cos(a) * d; b.to = [x, Math.max(real.waterLevel, real.heightFast(x, z)) + rnd(0.7, 2.8), z, 0]; }

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), sc = new THREE.Vector3(); let started = false;
  function update(dt, t) {
    if (!all.length) return; T = t; const c = centre(), away = night() > 0.45 || rain() > 0.35; for (const k in draw) draw[k].n = 0;
    for (const b of all) {
      if (!b.on) { if (!away && (b.wait -= dt) <= 0) begin(b, c, !started); if (!b.on) continue; }
      const K = KINDS[b.kind], far = hypot(b.p.x - c.x, b.p.z - c.z); b.show += ((away || far > NEAR + 12 ? 0 : 1) - b.show) * Math.min(1, dt * 1.6); if (b.show < 0.03 && (away || far > NEAR + 12)) { b.on = false; b.wait = rnd(0.2, 3); continue; }
      let lift, trail = 0.05, pitch = -0.1;
      if (b.rest > 0) { // settled: the wings held up, opened to the sun now and then
        b.rest -= dt; b.v.set(0, 0, 0); const slow = 0.5 + 0.5 * sin(t * (0.9 + (b.ph % 1) * 0.7) + b.ph); lift = 0.25 + 1.12 * slow * slow; pitch = 0; if (b.rest <= 0 || far < 2.3) leave(b);
      } else {
        if (!b.to || (b.turns -= dt) < -9) { b.turns = 0; aim(b); }
        const dx = b.to[0] - b.p.x, dy = b.to[1] - b.p.y, dz = b.to[2] - b.p.z, l = hypot(dx, dz), near = Math.min(1, l / 1.6), sp = 1.7 * (0.35 + 0.65 * near), w = near * 1.9; b.ph += dt * K.beat * (0.8 + 0.35 * sin(t * 1.7 + b.size * 900));
        // (blown about: it never flies straight, and drops and rises with its beats)
        const wx = sin(t * 2.3 + b.size * 4000) + 0.7 * sin(t * 5.1 + b.size * 9100), wz = cos(t * 2.7 + b.size * 6100) + 0.7 * sin(t * 4.3 + b.size * 2300), wy = sin(t * 3.4 + b.size * 7000), g = 1 - Math.exp(-3.2 * dt);
        b.v.x += ((dx / (l || 1)) * sp + wx * w * 0.55 - b.v.x) * g; b.v.z += ((dz / (l || 1)) * sp + wz * w * 0.55 - b.v.z) * g; b.v.y += (Math.max(-1.3, Math.min(1.5, dy * 1.4)) + near * wy * 1.1 - b.v.y) * g;
        b.p.addScaledVector(b.v, dt); const floor = Math.max(real.waterLevel, real.heightFast(b.p.x, b.p.z)) + (l < 1 ? 0.12 : 0.45); if (b.p.y < floor) b.p.y += (floor - b.p.y) * Math.min(1, dt * 6);
        if (hypot(b.v.x, b.v.z) > 0.15) { let d = Math.atan2(b.v.x, b.v.z) - b.h; d = Math.atan2(sin(d), cos(d)); b.h += d * Math.min(1, dt * 5); b.tilt += (d * -0.5 - b.tilt) * Math.min(1, dt * 4); }
        lift = 0.42 + 0.92 * sin(b.ph); trail = 0.16 * cos(b.ph); pitch = -0.28 - 0.12 * b.v.y;
        if (l < 0.16 && Math.abs(dy) < 0.35) { if (b.to[3] && far > 2.6) { b.rest = rnd(3, 11); b.p.set(b.to[0], b.to[1], b.to[2]); b.to = null; } else aim(b); }
        if (far < 1.1) { b.v.x += (b.p.x - c.x) * dt * 14; b.v.z += (b.p.z - c.z) * dt * 14; }
      }
      b.lift += (lift - b.lift) * (b.rest > 0 ? Math.min(1, dt * 5) : 1); if (b.rest > 0) b.tilt *= 1 - Math.min(1, dt * 4);
      const D = draw[b.kind], i = D.n++; e.set(pitch, b.h, b.tilt); D.im.setMatrixAt(i, m.compose(b.p, q.setFromEuler(e), sc.setScalar(b.size * b.show))); D.beat.array[i * 2] = b.lift; D.beat.array[i * 2 + 1] = trail;
    }
    started = true;
    for (const k in draw) { const D = draw[k]; D.im.count = D.n; D.im.visible = D.n > 0; if (D.n) D.im.instanceMatrix.needsUpdate = D.beat.needsUpdate = true; }
  }
  return { update, list: all };
}
