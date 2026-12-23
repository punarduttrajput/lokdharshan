// A living garden made wholly in code (vaikuntha.js): no model and no picture is fetched for any of it.
// - Procedural textures: bark, rock and moss, each worked out from noise as heights, and their relief from the heights.
// - Alpha masking: leaf sprays, blossoms, fern fronds and vines, painted on one sheet and cut out of flat cards.
// - Fractal trees: a trunk that splits into boughs, and each bough again, by one rule, with leaves at the last twigs.
// - Displacement: rock carved out of a smooth shape: ledges where its beds were laid, cracks between its blocks.
// - Falling water, the spray and mist at its foot (all moved on the graphics card), and shafts of light in the haze.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { waterSheetMaterial } from './waterfall.js';

const C = (h) => new THREE.Color(h), V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(X, Y) * (1 - a) + hash(X + 1, Y) * a) * (1 - b) + (hash(X, Y + 1) * (1 - a) + hash(X + 1, Y + 1) * a) * b; };
const fbm = (x, y, o = 4) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x + i * 7.3, y - i * 3.1); a *= 0.5; x *= 2.07; y *= 2.07; } return s; };
// a field of scattered points: how far the nearest is, and how nearly a second is as near (0: on a crack between two)
const cells = (x, y) => { const X = Math.floor(x), Y = Math.floor(y); let a = 9, b = 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const d = Math.hypot(X + i + hash(X + i, Y + j) - x, Y + j + hash(X + i + 17, Y + j + 31) - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return [a, b - a]; };

// ---- how deep the rock is carved at (u, v) metres along its face, 0 at the surface, and how shut in the point is ----
export function carve(u, v) {
  const [d, e] = cells(u * 0.16 + fbm(u * 0.1, v * 0.1) * 0.6, v * 0.24), [, f] = cells(u * 0.5 + 9, v * 0.62 + 4);
  const block = 1 - sm(0, 0.16, e), fine = (1 - sm(0, 0.12, f)) * 0.4, bed = v * 0.34 + fbm(u * 0.07, v * 0.05) * 2.2, ledge = sm(0.72, 0.98, bed - Math.floor(bed));
  return { out: (fbm(u * 0.09 + 4, v * 0.09, 4) - 0.47) * 5.2 + (0.6 - d) * 0.9 - block * 1.05 - fine * 0.5 - ledge * 0.8 + (fbm(u * 0.7, v * 0.7, 3) - 0.45) * 0.55, shut: Math.min(1, block * 0.75 + fine * 0.6 + ledge * 0.45) };
}

export function createVerdure({ scene, own, R, low, windMat, stoneTex, glowTex, time }) {
  // ---- procedural textures: a picture and its relief from one field of heights h(x, y), tiling in x ----
  const relief = (w, h, height, colour, deep) => {
    const H = new Float32Array(w * h), a = new Uint8Array(w * h * 4), n = new Uint8Array(w * h * 4), c = C('#fff'); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) H[y * w + x] = height(x / w, y / h);
    const at = (x, y) => H[((y + h) % h) * w + ((x + w) % w)];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; colour(c, H[i / 4], x / w, y / h); a[i] = c.r * 255; a[i + 1] = c.g * 255; a[i + 2] = c.b * 255; a[i + 3] = 255;
      const nx = (at(x - 1, y) - at(x + 1, y)) * deep, ny = (at(x, y - 1) - at(x, y + 1)) * deep, l = Math.hypot(nx, ny, 1); n[i] = (nx / l * 0.5 + 0.5) * 255; n[i + 1] = (ny / l * 0.5 + 0.5) * 255; n[i + 2] = (1 / l * 0.5 + 0.5) * 255; n[i + 3] = 255; }
    return [a, n].map((d) => { const t = own(new THREE.DataTexture(d, w, h)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; });
  };
  const loop1 = (f) => (x, y) => { const k = sm(0.8, 1, x); return f(x, y) * (1 - k) + f(x - 1, y) * k; }, loop = (f) => { const g = loop1((y, x) => loop1(f)(x, y)); return (x, y) => g(y, x); }; // (the last fifth turned into the first, across and down)
  const bark = relief(128, 256, loop((x, y) => { const w = fbm(x * 5, y * 4) * 0.35, r = Math.abs(((x * 7 + w * 3 + noise(x * 9, y * 3) * 0.5) % 1 + 1) % 1 - 0.5) * 2; return Math.pow(r, 0.6) * 0.7 + fbm(x * 22, y * 9, 3) * 0.45; }), (c, h) => c.setRGB(0.30, 0.20, 0.13).lerp(C('#d9bb93'), Math.min(1, h * 0.85)), 3.2);
  const rock = relief(256, 256, loop((x, y) => { const [, e] = cells(x * 7, y * 7), [, f] = cells(x * 19 + 3, y * 19); return sm(0, 0.2, e) * 0.5 + sm(0, 0.25, f) * 0.18 + fbm(x * 14, y * 14, 5) * 0.55; }), (c, h) => c.setScalar(0.42 + h * 0.52), 4);
  rock[0].repeat.set(1, 1);

  // ---- the sheet of leaves, four pictures: a spray of leaves, a fern's frond, a hanging vine, a spray in blossom ----
  const S = 512, sheet = (() => {
    const mk = () => { const q = document.createElement('canvas'); q.width = q.height = S * 2; return q.getContext('2d', { willReadFrequently: true }); }, col = mk(), cut = mk();
    col.fillStyle = '#2e5a1c'; col.fillRect(0, 0, S * 2, S * 2); cut.fillStyle = '#000'; cut.fillRect(0, 0, S * 2, S * 2);
    const both = (f) => { f(col, true); f(cut, false); };
    const leaf = (x, y, a, l, w, h, s, b) => both((g, paint) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.25, -w, l * 0.7, -w * 0.8, l, 0); g.bezierCurveTo(l * 0.7, w * 0.8, l * 0.25, w, 0, 0);
      if (paint) { const q = g.createLinearGradient(0, -w, 0, w); q.addColorStop(0, `hsl(${h},${s}%,${b + 9}%)`); q.addColorStop(0.49, `hsl(${h},${s}%,${b}%)`); q.addColorStop(0.51, `hsl(${h},${s}%,${b - 9}%)`); q.addColorStop(1, `hsl(${h},${s}%,${b - 3}%)`); g.fillStyle = q; } else g.fillStyle = '#fff';
      g.fill(); if (paint) { g.strokeStyle = `hsla(${h - 12},${s}%,${b + 18}%,.7)`; g.lineWidth = Math.max(1, w * 0.09); g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.92, 0); g.stroke(); } g.restore(); });
    const stem = (pts, w, h = 60) => both((g, paint) => { g.strokeStyle = paint ? `hsl(${h},34%,24%)` : '#fff'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); });
    const hue = () => 84 + R() * 26, lit = () => 26 + R() * 17;
    // (each picture stands with its root at the bottom middle of its quarter)
    const spray = (ox, oy, flowers) => { const cx = ox + S / 2; stem([[cx, oy + S - 6], [cx + 8, oy + S * 0.5], [cx, oy + 60]], 7);
      for (let k = 0; k < 9; k++) for (const s of [-1, 1]) { const t = k / 9, y = oy + S - 60 - t * (S - 130), x = cx + Math.sin(t * 3) * 8, L = 70 + Math.sin(t * 2.6 + 0.4) * 78; stem([[x, y], [x + s * L * 0.8, y - L * 0.45]], 3);
        for (let j = 1; j < 4; j++) leaf(x + s * L * 0.26 * j, y - L * 0.15 * j, -Math.PI / 2 + s * (0.5 + j * 0.28 + R() * 0.5), 56 + R() * 22, 15 + R() * 5, hue(), 48 + R() * 14, lit()); }
      leaf(cx, oy + 90, -Math.PI / 2, 78, 18, 92, 52, 38);
      if (flowers) for (let k = 0; k < 26; k++) { const a = R() * 6.283, r = Math.sqrt(R()) * S * 0.36, x = cx + Math.cos(a) * r, y = oy + S * 0.46 + Math.sin(a) * r; for (let j = 0; j < 5; j++) leaf(x, y, a + j * 1.2566, 27, 13, 338 + R() * 14, 78, 80 + R() * 6); both((g, p) => { g.fillStyle = p ? '#ffd35a' : '#fff'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }); } };
    spray(0, 0, false); spray(S, S, true);
    { const cx = S * 1.5; stem([[cx, S - 4], [cx, 24]], 6, 80); for (let k = 0; k < 24; k++) for (const s of [-1, 1]) { const t = k / 24, L = (1 - t) * 190 * sm(-0.12, 0.16, t) + 16, y = S - 30 - t * (S - 60), a = s > 0 ? -0.42 : Math.PI + 0.42; for (let j = 1; j < 8; j++) { const q = (j / 8) * L; for (const e of [-1, 1]) leaf(cx + Math.cos(a) * q, y + Math.sin(a) * q, a + e * 0.95, 9 + (1 - j / 8) * 15 * (1 - t * 0.5), 4.6, 92 + R() * 14, 54, 27 + t * 14 + R() * 6); } stem([[cx, y], [cx + Math.cos(a) * L, y + Math.sin(a) * L]], 2.6, 84); } }
    for (const x0 of [90, 210, 320, 425]) { const len = S * (0.55 + R() * 0.42), pts = []; for (let k = 0; k <= 14; k++) pts.push([x0 + Math.sin(k * 0.9 + x0) * 14, S + S - 2 - (k / 14) * len]); stem(pts, 4, 72); pts.forEach(([x, y], k) => { for (const s of [-1, 1]) leaf(x, y, (s > 0 ? 0 : Math.PI) + s * (0.7 + R() * 0.5) * -1, 34 + R() * 22 - k, 14, hue(), 46, lit()); }); }
    const a = col.getImageData(0, 0, S * 2, S * 2).data, b = cut.getImageData(0, 0, S * 2, S * 2).data, d = new Uint8Array(S * S * 16);
    for (let y = 0; y < S * 2; y++) for (let x = 0; x < S * 2; x++) { const i = (y * S * 2 + x) * 4, j = ((S * 2 - 1 - y) * S * 2 + x) * 4; d[j] = a[i]; d[j + 1] = a[i + 1]; d[j + 2] = a[i + 2]; d[j + 3] = b[i]; }
    const t = own(new THREE.DataTexture(d, S * 2, S * 2)); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  })();
  const CELL = { leaf: [0, 0.5], fern: [0.5, 0.5], vine: [0, 0], bloom: [0.5, 0] };
  // (what stands within a few steps of the eye thins away, dithered: the walk's camera looks through it, not into it)
  const FADE = '{ float dc = length(vViewPosition); if (dc < 5.5) { float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); if (n > (dc - 2.2) / 3.3) discard; } }';
  // leaves: lit alike from either side (their normals look out of the canopy, not off the card), letting a little light
  // through, and drawn a shade fuller far off, where the small pictures would thin away
  const leafMat = (sway, from) => { const m = windMat({ map: sheet, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.86 }, sway, from), was = m.onBeforeCompile, key = m.customProgramCacheKey;
    m.onBeforeCompile = (sh, r) => { was(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
      .replace('#include <alphatest_fragment>', 'diffuseColor.a *= 1. + clamp(length(vViewPosition) * .012, 0., .8);\n#include <alphatest_fragment>\n' + FADE).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * vec3(.07, .1, .02);'); };
    m.customProgramCacheKey = () => key() + '|leaf'; return m; };

  // one card: root, the way it grows, across, its size, its picture; n: the normal its light is worked out from
  class Cards { constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
    strip(at, w, cell, nor, shade) { const [cu, cv] = CELL[cell], b = this.p.length / 3; at.forEach(([o, side], k) => { const t = k / (at.length - 1), n = nor(o, t), s = shade(t); for (const e of [-1, 1]) { this.p.push(o.x + side.x * e * w / 2, o.y + side.y * e * w / 2, o.z + side.z * e * w / 2); this.n.push(n.x, n.y, n.z); this.u.push(cu + (e * 0.5 + 0.5) * 0.496 + 0.002, cv + t * 0.496 + 0.002); this.c.push(s, s, s); } if (k) { const q = b + k * 2; this.i.push(q - 2, q - 1, q, q, q - 1, q + 1); } }); }
    geo() { const g = own(new THREE.BufferGeometry()); [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]].forEach(([k, a, s]) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s))); g.setIndex(this.i); g.computeBoundingSphere(); return g; } }

  // ---- a fractal tree: grow(where, which way, how long, how thick, how many more times it splits) ----
  function tree({ depth = 3, splits = [4, 3, 3, 3], spread = 0.62, len = 2.7, bloom = 0 } = {}) {
    const wood = [], cards = new Cards(), tips = [];
    const tube = (a, b, m, r0, r1, sides, k0 = false) => /* (one frame for all its rings, so it does not wring; k0: the trunk, wide at its foot) */ { const pos = [], uv = [], nor = [], idx = [], P = [a, m, b], len = a.distanceTo(b), d = b.clone().sub(a).normalize(), x = V(1, 0.05, 0.3).cross(d).normalize(), z = d.clone().cross(x); P.forEach((q, k) => { const r = (k === 0 && k0 ? 1.45 : 1) * r0 + (r1 - r0) * (k / 2);
        for (let s = 0; s <= sides; s++) { const t = (s / sides) * 6.2832, n = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(z, Math.sin(t)); pos.push(q.x + n.x * r, q.y + n.y * r, q.z + n.z * r); nor.push(n.x, n.y, n.z); uv.push((s / sides) * Math.max(1, Math.round(r0 * 7)), (a.y + (k / 2) * len) * 0.55); if (k && s) { const w = sides + 1, i = k * w + s; idx.push(i - w - 1, i - w, i - 1, i - 1, i - w, i); } } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); wood.push(g); };
    const grow = (o, d, l, r, k) => {
      const end = o.clone().addScaledVector(d, l), mid = o.clone().lerp(end, 0.5).add(V((R() - 0.5) * l * 0.16, l * 0.05, (R() - 0.5) * l * 0.16)); tube(o, end, mid, r, r * 0.68, [3, 4, 6, 9][Math.min(3, k)], k === depth);
      if (k <= 1) tips.push([end, d]); if (!k) return;
      const n = splits[depth - k], a0 = R() * 6.283, x = V(d.z, 0.02, -d.x).cross(d).normalize(), z = d.clone().cross(x);
      for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.283 + (R() - 0.5) * 0.6, s = spread * (0.75 + R() * 0.5), q = d.clone().multiplyScalar(Math.cos(s)).addScaledVector(x, Math.sin(s) * Math.cos(a)).addScaledVector(z, Math.sin(s) * Math.sin(a)); q.y += 0.12; q.normalize(); grow(end, q, l * (0.66 + R() * 0.16), r * 0.62, k - 1); } };
    grow(V(0, -0.3, 0), V((R() - 0.5) * 0.12, 1, (R() - 0.5) * 0.12).normalize(), len, len * 0.115, depth);
    const mid = tips.reduce((s, [p]) => s.add(p), V(0, 0, 0)).multiplyScalar(1 / tips.length); mid.y -= 1.1;
    for (const [p, d] of tips) for (let j = 0; j < 4; j++) { const out = p.clone().sub(mid).normalize(), q = d.clone().multiplyScalar(0.7).addScaledVector(out, 0.5).add(V((R() - 0.5) * 1.5, (R() - 0.35) * 1.1, (R() - 0.5) * 1.5)).normalize(), side = q.clone().cross(V(R() - 0.5, R() - 0.5, R() - 0.5)).normalize(), l = 1.25 + R() * 0.65, o = p.clone().addScaledVector(q, -0.25);
      cards.strip([[o, side], [o.clone().addScaledVector(q, l).add(V(0, -0.16, 0)), side]], l * 0.95, R() < bloom ? 'bloom' : 'leaf', (v) => v.clone().sub(mid).normalize(), (t) => 0.5 + 0.5 * Math.min(1, p.distanceTo(mid) / 2.6) * (0.65 + 0.35 * t)); }
    const w = own(mergeGeometries(wood)); wood.forEach((g) => g.dispose()); return { wood: w, leaves: cards.geo() };
  }
  // a fern: fronds arching out of one root; a vine: two strips crossed, hanging from the top
  const fern = (() => { const c = new Cards(); for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283 + R() * 0.4, l = 0.95 + R() * 0.5, up = 0.62 + R() * 0.5, d = V(Math.cos(a), 0, Math.sin(a)), side = V(-d.z, 0.15, d.x); c.strip([0, 0.36, 0.7, 1].map((t) => [d.clone().multiplyScalar(t * l).add(V(0, up * t * 1.5 - up * 1.35 * t * t, 0)), side]), 0.52, 'fern', () => V(d.x * 0.35, 1, d.z * 0.35).normalize(), (t) => 0.42 + 0.58 * t); } return c.geo(); })();
  const vine = (() => { const c = new Cards(); for (const a of [0.5, 2.1]) c.strip([1, 0.66, 0.33, 0].map((t) => [V(0, t - 1, 0.05 + Math.sin(t * 3) * 0.05), V(Math.cos(a), 0, Math.sin(a) * 0.35)]).reverse(), 0.62, 'vine', () => V(0, 0.45, 0.9), (t) => 0.55 + 0.45 * t); const g = c.geo(), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 0.5 - u.getY(i)); return g; })();
  const barkMat = own(new THREE.MeshStandardMaterial({ map: bark[0], normalMap: bark[1], normalScale: new THREE.Vector2(1.3, 1.3), roughness: 0.92 })); barkMat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n' + FADE); }; barkMat.customProgramCacheKey = () => 'bark-fade';
  const mats = { canopy: leafMat(0.05, 2), fern: leafMat(0.12, 0.15), vine: leafMat(0, 9) };

  // ---- many of one thing, in bands along z, so what is behind the eye is not drawn. at: [Matrix4, Color?] ----
  const many = (geo, mat, at, cast) => { if (!at.length) return; const bands = {}; const p = V(0, 0, 0); at.forEach((e) => { p.setFromMatrixPosition(e[0]); (bands[Math.floor(p.z / 60)] ??= []).push(e); });
    for (const l of Object.values(bands)) { const m = own(new THREE.InstancedMesh(geo, mat, l.length)); l.forEach(([q, c], i) => { m.setMatrixAt(i, q); if (c) m.setColorAt(i, c); }); m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); } };
  const M = (x, y, z, ry, s, sy = s, n = null) => { const q = new THREE.Quaternion().setFromAxisAngle(UP, ry); if (n) q.premultiply(new THREE.Quaternion().setFromUnitVectors(UP, n)); return new THREE.Matrix4().compose(V(x, y, z), q, V(s, sy, s)); };
  let kinds = null;
  // at: [x, y, z, size]; tints: the leaves' colours over the painted green
  const trees = (at, tints = ['#d8e4c4', '#c8d99a', '#a9cf9c', '#e6d79a']) => { kinds ??= [tree(), tree({ spread: 0.5, len: 3.1 }), tree({ bloom: 0.55 }), tree({ spread: 0.74, len: 2.3, bloom: 0.12 })]; const by = kinds.map(() => []);
    at.forEach(([x, y, z, s]) => by[Math.floor(R() * by.length)].push([M(x, y, z, R() * 6.283, s, s * (0.92 + R() * 0.22)), C(tints[Math.floor(R() * tints.length)]).lerp(C('#e8f0dc'), R() * 0.5)]));
    kinds.forEach((k, i) => { many(k.wood, barkMat, by[i].map(([m]) => [m]), true); many(k.leaves, mats.canopy, by[i], true); }); };
  const ferns = (at) => many(fern, mats.fern, at.map(([x, y, z, s, n]) => [M(x, y, z, R() * 6.283, s, s, n), C('#ffffff').lerp(C(R() < 0.5 ? '#d8efa0' : '#a8d8a0'), R())]), false);
  const vines = (at) => many(vine, mats.vine, at.flatMap(([x, y, z, len, ry]) => { const n = Math.max(1, Math.round(len / 2.5)), c = C('#b9cf9c').lerp(C('#dfeec0'), R()), w = 1.5 + R() * 0.8; return Array.from({ length: n }, (_, k) => [M(x, y - k * 2.35, z, ry + k * 0.5, w * (1 - k * 0.07), 2.8), c]); }), false);

  // the carved rock's skin: the rock's own picture and relief, moss where the faces look up; its colour from the vertices
  const rockMat = own(new THREE.MeshStandardMaterial({ vertexColors: true, map: rock[0], normalMap: rock[1], normalScale: new THREE.Vector2(1.5, 1.5), roughness: 0.86 }));
  // (laid on from the three sides, each where the face looks that way, so it stretches nowhere)
  rockMat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vOP, vON;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vOP = position * .2; vON = normal;');
    sh.fragmentShader = 'varying vec3 vOP, vON; uniform mat3 normalMatrix;\nvec3 triW() { vec3 b = pow(abs(normalize(vON)), vec3(4.)); return b / (b.x + b.y + b.z); }\n' + sh.fragmentShader
      .replace('#include <map_fragment>', '{ vec3 b = triW(); diffuseColor.rgb *= texture2D(map, vOP.zy).rgb * b.x + texture2D(map, vOP.xz).rgb * b.y + texture2D(map, vOP.xy).rgb * b.z; }')
      .replace('#include <normal_fragment_maps>', '{ vec3 b = triW(), x = texture2D(normalMap, vOP.zy).xyz * 2. - 1., y = texture2D(normalMap, vOP.xz).xyz * 2. - 1., z = texture2D(normalMap, vOP.xy).xyz * 2. - 1.; normal = normalize(normalMatrix * (normalize(vON) + normalScale.x * (vec3(0., x.y, x.x) * b.x + vec3(y.x, 0., y.y) * b.y + vec3(z.x, z.y, 0.) * b.z))); }');
  };
  rockMat.customProgramCacheKey = () => 'rock-three-sides';
  const STONE = [C('#4d4236'), C('#a08a6c'), C('#6f6a58')], MOSS = [C('#2f5a18'), C('#7da636')];
  const paintRock = (c, up, shut, u, v, wet = 0) => { const t = fbm(u * 0.2 + 3, v * 0.35, 3); c.copy(STONE[0]).lerp(STONE[1], sm(0.25, 0.7, t)).lerp(STONE[2], sm(0.45, 0.7, fbm(u * 0.05, v * 0.4 + 9, 3)) * 0.6); const m = sm(0.18, 0.62, up + (fbm(u * 0.45, v * 0.45 + 5, 3) - 0.42) * 1.5) * (1 - shut * 0.6); c.lerp(C('#ffffff').copy(MOSS[0]).lerp(MOSS[1], fbm(u * 0.9, v * 0.9, 3) * 1.25), m * 0.95); return c.multiplyScalar((1 - shut * 0.72) * (1 - wet * 0.45)); };

  // ---- the head of the river: a horseshoe of cliff round a pool, water falling down its middle. It opens toward -x ----
  function grotto({ x: cx, z: cz, r: R0 = 17, h: H = 25, level, wide = 8.5 }) {
    const A = low ? 110 : 210, B = low ? 46 : 84, half = 1.95, pos = new Float32Array((A + 1) * (B + 1) * 3), col = new Float32Array(pos.length), uv = new Float32Array((A + 1) * (B + 1) * 2), idx = [];
    // the shape before it is carved: up the inner wall, over the top, and down the hill behind
    const top = (a) => H * (0.24 + 0.76 * sm(half, 0.75, Math.abs(a))) + (fbm(a * 3 + 5, 2) - 0.5) * 5 * sm(0.3, 0.8, Math.abs(a));
    const base = (a, v) => { const T = sm(half, half - 0.5, Math.abs(a)), h = -6 + (top(a) + 6) * T, th = (9 + 6 * sm(half, 0.4, Math.abs(a))) * T; let r, y; /* (its two ends run down into the ground, closed) */ if (v < 0.5) { const t = v / 0.5; r = R0 + 1.5 * t * t; y = -7 + (h + 7) * t; } else if (v < 0.68) { const t = (v - 0.5) / 0.18; r = R0 + 1.5 + th * t; y = h + Math.sin(t * 3.14) * 0.8; } else { const t = (v - 0.68) / 0.32; r = R0 + 1.5 + th + 13 * t * T; y = h - (h + 7) * (t * t * 0.55 + t * 0.45); } return V(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r); };
    const shut = new Float32Array((A + 1) * (B + 1)); const e = 1e-3;
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const a = -half + (i / A) * half * 2, v = j / B, p = base(a, v), n = base(a + e, v).sub(p).cross(base(a, v + e * 0.3).sub(p)).normalize(); if (v < 0.5 ? n.x * (cx - p.x) + n.z * (cz - p.z) < 0 : n.y < 0) n.negate();
      const u = a * R0 + (Math.hypot(p.x - cx, p.z - cz) - R0) * 0.85, w = v < 0.5 ? p.y + 7 : v < 0.68 ? H + 7 + (v - 0.5) * 80 : H + 22 + (top(a) - p.y), k = carve(u, w), gap = sm(wide * 0.75, wide * 0.42, Math.abs(a * R0)) * (v < 0.7 ? 1 : 0), ends = sm(half, half - 0.25, Math.abs(a)); p.addScaledVector(n, (k.out * (1 - gap * 0.8) - gap * 1.6) * (0.4 + 0.6 * ends)); if (gap && v >= 0.47) p.y -= gap * 1.1;
      const q = (j * (A + 1) + i); pos.set([p.x, p.y, p.z], q * 3); uv.set([u / 5, w / 5], q * 2); shut[q] = k.shut; if (i && j) idx.push(q - A - 2, q - 1, q - A - 1, q - A - 1, q - 1, q); }
    const g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    let nm = g.attributes.normal; { const m = Math.round(B * 0.6) * (A + 1) + (A >> 1); if (nm.getY(m) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); nm = g.attributes.normal; } }
    const c = C('#fff'), ledges = [], rims = [], tops = [];
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const q = j * (A + 1) + i, a = -half + (i / A) * half * 2, y = pos[q * 3 + 1], up = nm.getY(q), u = a * R0, wet = sm(wide * 0.95, wide * 0.5, Math.abs(u)) * (j < B * 0.55 ? 1 : 0) + (1 - sm(level, level + 1.6, y)); paintRock(c, up, shut[q], u, uv[q * 2 + 1] * 5, Math.min(1, wet)); col.set([c.r, c.g, c.b], q * 3);
      if (y > level + 0.6 && Math.abs(u) > wide * 0.62) { const at = [pos[q * 3], y, pos[q * 3 + 2]]; if (up > 0.45 && j < B * 0.52) ledges.push(at); else if (up > 0.6 && j < B * 0.72) tops.push(at); else if (j < B * 0.45 && hash(i, j) < 0.09) ledges.push([...at, V(nm.getX(q), Math.max(0.35, up) + 0.4, nm.getZ(q)).normalize()]); if (j === Math.round(B * 0.49)) rims.push([...at, Math.atan2(cx - at[0], cz - at[2])]); } }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(g, rockMat); m.castShadow = m.receiveShadow = true; scene.add(m);
    const some = (l, n) => { const o = []; for (let k = 0; k < n && l.length; k++) o.push(l[Math.floor(R() * l.length)]); return o; };
    ferns([...some(ledges, low ? 90 : 210).map(([x, y, z, n]) => [x, y - 0.05, z, 0.7 + R() * 1.1, n]), ...some(tops, low ? 30 : 80).map(([x, y, z]) => [x, y - 0.05, z, 0.9 + R() * 1.2])]);
    vines(some(rims, low ? 26 : 60).map(([x, y, z, ry]) => [x + (cx - x) * 0.05, y + 0.4, z + (cz - z) * 0.05, 3 + R() * 7, ry + (R() - 0.5) * 0.5]));
    const crowns = []; for (const p of some(tops, 160)) if (crowns.length < (low ? 6 : 11) && Math.abs(p[2] - cz) > wide * 0.6 && crowns.every((q) => Math.hypot(q[0] - p[0], q[2] - p[2]) > 4.6)) crowns.push([p[0], p[1] - 0.3, p[2], 0.85 + R() * 0.6]); trees(crowns);
    // ---- the falls: three sheets of water, one behind another, pouring over the lip and bending out as they drop ----
    const lip = top(0) - 1.1, x0 = cx + R0 + 1.4, sheets = [0, 1, 2].map((k) => { const { U, mat } = waterSheetMaterial(own, { gain: 2.6 }), w = wide * [0.98, 0.82, 0.5][k], q = own(new THREE.PlaneGeometry(w, 1, 14, 26)), p = q.attributes.position;
      for (let i = 0; i < p.count; i++) { const s = p.getX(i), t = 0.5 - p.getY(i), d = Math.max(0, t - 0.12) / 0.88, wob = Math.sin(s * 1.7 + k * 2) * 0.22; p.setXYZ(i, t < 0.12 ? x0 + 3.4 * (1 - t / 0.12) - 0.2 * k : x0 - 0.5 * k - Math.sqrt(d) * 2.7 + wob * d, t < 0.12 ? lip + 0.15 + (1 - t / 0.12) * 0.25 : lip + 0.15 - (lip - level + 0.1) * d, cz + s * (1 + 0.12 * d)); } q.computeBoundingSphere();
      const s = new THREE.Mesh(q, mat); s.renderOrder = 1; scene.add(s); return U; });
    const foot = V(x0 - 3.6, level, cz);
    // the pool where it lands: rings of foam running outward and breaking up
    const FU = { uTime: time }, pool = new THREE.Mesh(own(new THREE.PlaneGeometry(26, 26)), own(new THREE.ShaderMaterial({ uniforms: FU, transparent: true, depthWrite: false, vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uTime; varying vec2 vP; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { vec2 q = vP * vec2(1., .62); float r = length(q), a = atan(q.y, q.x), k = n(vec2(a * 5., r * 1.3 - uTime * 1.5)) * .55 + n(vP * 2.4 + vec2(uTime * .4, -uTime * .3)) * .45; float f = smoothstep(.34 + r * .055, .72, k + (1. - smoothstep(0., 3.4, r)) * .5) * (1. - smoothstep(4., 11.5, r)); gl_FragColor = vec4(vec3(.95, .98, 1.) * 2.4, f * .85);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` })));
    pool.rotation.set(-Math.PI / 2, 0, Math.PI / 2); pool.position.copy(foot).add(V(0, 0.05, 0)); pool.renderOrder = 1; scene.add(pool);
    spray(foot, wide); return { foot, lip, tick: (t) => sheets.forEach((U) => { U.uTime.value = t; }) };
  }

  // ---- a particle system: droplets thrown up and falling back, and slow soft puffs of mist drifting out over the pool.
  // Each works out its own place from the time and four chances of its own, on the graphics card ----
  function spray(foot, wide) {
    const lots = (n, size, vert, a, map) => { const g = own(new THREE.BufferGeometry()), s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = R(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 4)); g.boundingSphere = new THREE.Sphere(V(-3, 4, 0), 22);
      const m = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: time, uMap: { value: glowTex }, uPx: { value: 900 * Math.min(2, window.devicePixelRatio || 1) } }, vertexShader: `attribute vec4 seed; uniform float uTime, uPx; varying float vA; void main() { vec3 p; float sz; ${vert} vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = min(300., sz * uPx / max(.5, -mv.z)); vA *= smoothstep(1., 6., -mv.z); }`,
        fragmentShader: `uniform sampler2D uMap; varying float vA; void main() { float a = ${map ? 'texture2D(uMap, gl_PointCoord).a' : 'max(0., 1. - length(gl_PointCoord - .5) * 2.)'}; gl_FragColor = vec4(vec3(.94, .98, 1.) * 2.5, a * vA * ${a});\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); const p = new THREE.Points(g, m); p.position.copy(foot); p.renderOrder = 3; scene.add(p); };
    lots(low ? 120 : 420, 1, `float life = 1. + seed.w * 1.2, t = mod(uTime * (.8 + seed.z * .35) + seed.x * 17.3, life), k = t / life; p = vec3(0., .2, (seed.x - .5) * ${wide.toFixed(1)}) + vec3(-1. - seed.w * 3.4, 2.2 + seed.z * 4.4, (seed.y - .5) * 3.4) * t; p.y = max(.03, p.y - 4.9 * t * t); vA = (1. - k) * smoothstep(0., .06, k); sz = .1 + seed.y * .15 + k * .22;`, 0.8, false);
    lots(low ? 14 : 34, 1, `float k = fract(uTime * (.045 + seed.z * .04) + seed.x); p = vec3(1. - k * (5. + seed.w * 7.), .4 + k * (2. + seed.y * 5.5), (seed.y - .5) * ${(wide * 1.5).toFixed(1)} + sin(uTime * .2 + seed.x * 9.) * 1.2); vA = smoothstep(0., .18, k) * (1. - k); sz = 3.4 + k * 6.5;`, 0.2, true);
  }

  // ---- shafts of light: the haze lit where the sun comes through. Long soft quads laid along the light, each turned
  // about its own length to face the eye; beams: [x, y, z (its foot), length, width, strength] ----
  function shafts(beams, dir, colour = '#fff2c8') {
    const n = beams.length, g = own(new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); g.instanceCount = n;
    g.setAttribute('foot', new THREE.InstancedBufferAttribute(new Float32Array(beams.flatMap((b) => b.slice(0, 3))), 3)); g.setAttribute('beam', new THREE.InstancedBufferAttribute(new Float32Array(beams.flatMap((b) => [b[3], b[4], b[5], R() * 9])), 4));
    const m = new THREE.Mesh(g, own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: time, uDir: { value: dir.clone().normalize() }, uCol: { value: C(colour) } },
      vertexShader: `attribute vec3 foot; attribute vec4 beam; uniform vec3 uDir; varying vec2 vP; varying vec2 vB; void main() { vec3 c = foot + uDir * position.y * beam.x, e = cameraPosition - c, s = normalize(cross(uDir, e)); vP = vec2(position.x, position.y); float near = smoothstep(3., 12., length(e)); vB = vec2(beam.z * near, beam.w); gl_Position = projectionMatrix * viewMatrix * vec4(c + s * position.x * beam.y * (1. - .35 * position.y), 1.); }`,
      fragmentShader: `uniform float uTime; uniform vec3 uCol; varying vec2 vP; varying vec2 vB; void main() { float a = pow(max(0., 1. - vP.x * vP.x), 2.) * smoothstep(0., .3, vP.y) * smoothstep(1., .55, vP.y); a *= .62 + .38 * sin(vP.x * 5. + vB.y * 3. + sin(uTime * .23 + vB.y) * 1.6) * sin(uTime * .31 + vB.y * 2.); \n#ifdef TONE_MAPPING\n a *= .3; /* (drawn straight to the screen, light adds up far quicker than in the composer) */\n#endif\n gl_FragColor = vec4(uCol * 2.6, a * vB.x);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })));
    m.frustumCulled = false; m.renderOrder = 4; scene.add(m);
  }
  return { trees, ferns, vines, grotto, shafts, rockMat, paintRock };
}
