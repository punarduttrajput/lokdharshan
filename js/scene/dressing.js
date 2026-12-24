// Things that dress the worlds, made by code and shared by the places that need them: leaf and flower pictures cut out
// clean (cutout), flags of cloth that wave (banner), creepers that hang in strands (creeper), golden Meru in carved
// tiers (goldenMountain), and the devatas' pictures given a body (embody). Nothing here downloads but the pictures named.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const C = (h) => new THREE.Color(h);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// a picture drawn on a clear canvas, made fit to be cut out: the clear round a petal carries the petal's own colour,
// not black, so its edge is not dark however small it is seen
export function cutout(cv) {
  const w = cv.width, h = cv.height, out = document.createElement('canvas'); out.width = w; out.height = h;
  const c = out.getContext('2d', { willReadFrequently: true });
  // (its own copies, smaller and smaller, laid under it: the colour spreads outward from every edge)
  for (const k of [32, 16, 8, 4, 2]) {
    const s = document.createElement('canvas'); s.width = Math.max(1, Math.ceil(w / k)); s.height = Math.max(1, Math.ceil(h / k));
    s.getContext('2d').drawImage(cv, 0, 0, s.width, s.height); for (let i = 0; i < 6; i++) c.drawImage(s, 0, 0, w, h);
  }
  c.drawImage(cv, 0, 0);
  const rgb = c.getImageData(0, 0, w, h).data, a = cv.getContext('2d').getImageData(0, 0, w, h).data, px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, j = ((h - 1 - y) * w + x) * 4; px[j] = rgb[i]; px[j + 1] = rgb[i + 1]; px[j + 2] = rgb[i + 2]; px[j + 3] = a[i + 3]; }
  const t = new THREE.DataTexture(px, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
// a cut-out seen small loses its thin parts to the clear round them: its cover is kept up (as the trees' leaves are)
export const keepCover = (w, h, k = 0.25) => `{ vec2 px = dFdx(vMapUv) * vec2(${w}., ${h}.), py = dFdy(vMapUv) * vec2(${w}., ${h}.); diffuseColor.a *= 1. + max(0., .5 * log2(max(dot(px, px), dot(py, py)))) * ${k}; }\n#include <alphatest_fragment>`;

// ---- a flag of cloth: hemmed in gold, an emblem worked on it, its fly cut to two points; it waves from the pole ----
const EMBLEM = {
  lotus(c, s) { for (let k = 0; k < 8; k++) { c.save(); c.rotate((k * Math.PI) / 4); c.beginPath(); c.ellipse(0, -s * 0.55, s * 0.2, s * 0.45, 0, 0, 6.283); c.fill(); c.restore(); } c.beginPath(); c.arc(0, 0, s * 0.24, 0, 6.283); c.fill(); },
  feather(c, s) { c.save(); c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(0, s); c.quadraticCurveTo(-s * 0.1, 0, 0, -s * 0.7); c.stroke(); for (let k = -7; k <= 7; k++) { c.lineWidth = s * 0.035; c.beginPath(); c.moveTo(0, -s * 0.1 + Math.abs(k) * 0.02 * s); c.quadraticCurveTo(k * s * 0.05, -s * 0.5, k * s * 0.085, -s * (0.95 - Math.abs(k) * 0.055)); c.stroke(); } c.beginPath(); c.ellipse(0, -s * 0.5, s * 0.27, s * 0.36, 0, 0, 6.283); c.fill(); c.fillStyle = '#0d5d7c'; c.beginPath(); c.ellipse(0, -s * 0.46, s * 0.18, s * 0.25, 0, 0, 6.283); c.fill(); c.fillStyle = '#132050'; c.beginPath(); c.ellipse(0, -s * 0.42, s * 0.1, s * 0.13, 0, 0, 6.283); c.fill(); c.restore(); },
};
export function banner(own, w, h, colour, { emblem = 'lotus', anims, time = null, phase = 0 } = {}) {
  const cv = document.createElement('canvas'); cv.width = 384; cv.height = 192; const c = cv.getContext('2d'), W = 384, H = 192;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W * 0.8, H / 2); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.save(); c.clip();
  c.fillStyle = colour; c.fillRect(0, 0, W, H);
  // (the weave: threads across and down, each a little lighter or darker; dyed unevenly, faded at the fly)
  for (let y = 0; y < H; y += 2) { c.fillStyle = `rgba(${y % 4 ? '255,240,210' : '0,0,0'},${0.03 + Math.random() * 0.05})`; c.fillRect(0, y, W, 1); }
  for (let x = 0; x < W; x += 2) { c.fillStyle = `rgba(${x % 4 ? '255,240,210' : '0,0,0'},${0.03 + Math.random() * 0.05})`; c.fillRect(x, 0, 1, H); }
  for (let k = 0; k < 14; k++) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 70); g.addColorStop(0, `rgba(${k % 2 ? '255,235,200' : '20,8,0'},.10)`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(Math.random() * W, Math.random() * H); c.fillStyle = g; c.fillRect(-70, -70, 140, 140); c.restore(); }
  c.strokeStyle = '#d9a941'; c.lineWidth = 16; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W * 0.8, H / 2); c.lineTo(W, H); c.lineTo(0, H); c.stroke();
  c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 18); c.lineTo(W * 0.87, 18); c.lineTo(W * 0.715, H / 2); c.lineTo(W * 0.87, H - 18); c.lineTo(0, H - 18); c.stroke();
  c.fillStyle = c.strokeStyle = '#e8bd58'; c.translate(W * 0.33, H * 0.5); EMBLEM[emblem](c, 52); c.restore();
  const map = own(cutout(cv)), geo = own(new THREE.PlaneGeometry(w, h, 20, 8)); geo.translate(w / 2, 0, 0);
  const uT = time || { value: 0 }; if (!time) anims?.push((t) => { uT.value = t; });
  const mat = own(new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 }));
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uFlagT = uT; sh.uniforms.uFlagP = { value: phase };
    // (fast to the pole, freer toward the fly; the waves run out along it and it droops a little)
    sh.vertexShader = 'uniform float uFlagT, uFlagP;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', `
      float fu = position.x / ${w.toFixed(3)}, fa = fu * 7.5 - uFlagT * 5.2 + position.y * ${(1.1 / h).toFixed(3)} + uFlagP, fb = fu * 13. - uFlagT * 7.9 + uFlagP * 2.;
      float fdz = (cos(fa) * 7.5 * .11 + cos(fb) * 13. * .025) * sqrt(fu + .001) * ${(h / w).toFixed(3)};
      vec3 objectNormal = normalize(vec3(-fdz, .15 * fu, 1.));
      #ifdef USE_TANGENT
      vec3 objectTangent = vec3(tangent.xyz);
      #endif`)
      .replace('#include <begin_vertex>', `vec3 transformed = position; transformed.z += (sin(fa) * .11 + sin(fb) * .025) * sqrt(fu) * ${h.toFixed(3)}; transformed.y -= fu * fu * ${(h * 0.12).toFixed(3)}; transformed.x *= 1. - .06 * fu;`);
  };
  mat.customProgramCacheKey = () => `banner${w}x${h}`;
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m;
}

// ---- a creeper hanging from an edge: strands at their own depths and turns, bowed out and gathered in again, thinning
// downward. w across, h long; it hangs from y = 0 along x, its strands standing out toward +z ----
export function creeper(rnd, w, h) {
  const parts = [], n = Math.max(5, Math.round(w * 3.4));
  for (let k = 0; k < n; k++) {
    const u = (k + 0.2 + rnd() * 0.6) / n, len = h * (0.45 + 0.55 * rnd()) * (0.75 + 0.25 * Math.sin(u * Math.PI)), wd = 0.34 + rnd() * 0.24, out = 0.04 + rnd() * 0.16, ry = (rnd() - 0.5) * 1.7, x0 = (u - 0.5) * w, a = 0.02 + rnd() * 0.72;
    const g = new THREE.PlaneGeometry(wd, len, 2, 6); g.translate(0, -len / 2, 0); const p = g.attributes.position, uv = g.attributes.uv, N = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const d = -p.getY(i) / len, side = p.getX(i) / wd;
      p.setZ(i, out * Math.sin(Math.min(1, d * 1.6) * 1.57) + (0.25 - side * side) * 0.14 + Math.sin(d * 9 + k) * 0.025); p.setX(i, p.getX(i) * (1 - d * 0.35) + Math.sin(d * 5 + k * 2) * 0.04);
      N.setXYZ(i, side * 0.9, 0.55, 0.8);
      // (the atlas's cell of hanging leaves: models/tex/leaves_india.webp, the right end of its upper row)
      uv.setXY(i, 0.75 + (a + uv.getX(i) * 0.24) * 0.25, 0.505 + uv.getY(i) * 0.49);
    }
    g.rotateY(ry); g.translate(x0, 0.05, 0.03); parts.push(g);
  }
  const g = mergeGeometries(parts); parts.forEach((q) => q.dispose()); return g;
}

// ---- Meru: gold, broader at the summit than at the foot (Bhagavata 5.16.7), its storeys each a carved wall of niches
// between a base moulding and a hood; on the top Brahmapuri among the cities of the eight guardians (5.16.28-29) ----
const TIER = [[0, 2.1, 0.01], [0.05, 2.7, 0.012], [0.09, 2.5, 0.015], [0.12, 1.0, 0.02], [0.15, 0.5, 0.05], [0.2, 0.5, 0.1], [0.74, 0.8, 0.9], [0.78, 1.0, 0.95], [0.82, 2.4, 0.97], [0.85, 3.7, 0.975], [0.89, 3.6, 0.98], [0.93, 2.2, 0.985], [0.97, 2.4, 0.99]];
export function goldenMountain(own, { foot = 33, step = 3.7, from = 4, tall = 21, tiers = 14, lite = false } = {}) {
  const parts = [];
  for (let k = 0; k < tiers; k++) {
    const r = foot + k * step, y0 = from + k * tall, bays = Math.round((r * 6.283) / 13), sub = lite ? 2 : 6, seg = bays * sub, P = [], U = [], I = [], rows = [...TIER, [1, k === tiers - 1 ? 2.4 : step + 2.1, 1]];
    rows.forEach(([dy, dr, v]) => { for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * 6.2832, b = (i / sub) % 1, mid = Math.abs(b - 0.5);
      // (the middle of each bay stands forward, and its hood further still)
      const rr = r + dr + (mid < 0.34 ? 0.75 : 0) + (dy > 0.8 && dy < 0.95 && mid < 0.2 ? 0.7 : 0);
      P.push(Math.sin(a) * rr, y0 + dy * tall, Math.cos(a) * rr); U.push(i / sub, v); } });
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < seg; i++) { const q = j * (seg + 1) + i; I.push(q, q + 1, q + seg + 2, q, q + seg + 2, q + seg + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    // (one round ends where it began: their normals made one)
    const N = g.attributes.normal; for (let j = 0; j < rows.length; j++) { const a = j * (seg + 1), b = a + seg, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
    parts.push(g);
  }
  const top = from + tiers * tall, R = foot + (tiers - 1) * step + 2.4;
  const spire = (r, h, x, z, y = top, seg = lite ? 16 : 28) => {
    const prof = [[1.15, 0], [1.2, 0.05], [1, 0.07], [0.98, 0.26], [1.12, 0.28], [1.12, 0.31], [0.9, 0.33]]; for (let k = 0; k <= 9; k++) { const t = k / 9; prof.push([0.88 * Math.pow(1 - t, 0.6) + 0.14 + (k % 2 ? 0.04 : 0), 0.34 + t * 0.46]); }
    prof.push([0.26, 0.82], [0.28, 0.85], [0.1, 0.87], [0.15, 0.91], [0.03, 0.96], [0, 1]);
    const g = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a * r, b * h)), seg), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(4, Math.round(r)), uv.getY(i) * 3); g.translate(x, y, z); return g; };
  { const g = new THREE.LatheGeometry([[R, 0], [R - 4, 1.6], [R * 0.55, 3], [0, 3.4]].map(([a, b]) => new THREE.Vector2(a, top + b)), 96), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 30, 0.02 + uv.getY(i) * 0.02); parts.push(g); }
  parts.push(spire(17, 27, 0, 0, top + 2.5)); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; parts.push(spire(8, 16, Math.sin(a) * 58, Math.cos(a) * 58, top + 1)); }
  const geo = own(mergeGeometries(parts)); parts.forEach((g) => g.dispose());
  const L = new THREE.TextureLoader(), tex = (n, srgb) => { const t = own(L.load(`img/stone/${n}.webp`)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const map = tex('carving', true), mat = own(new THREE.MeshStandardMaterial({ color: C('#eebc5e'), map, metalness: 0.72, roughness: 0.42, emissive: C('#6a3c08'), emissiveMap: map, emissiveIntensity: 0.32, ...(lite ? {} : { normalMap: tex('carving_n'), normalScale: new THREE.Vector2(1.2, 1.2) }) }));
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m;
}

// ---- a picture given a body: the figure's outline swelled toward its middle, before and behind, so it has a side to be
// seen from. The front carries the picture, lit as something round; the back its colours alone, blurred and in shade ----
export function embody(img, w, h, { depth = 0.2, across = 88 } = {}) {
  const nx = across, ny = Math.round((across * h) / w), cv = document.createElement('canvas'); cv.width = nx; cv.height = ny;
  const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0, nx, ny); const px = c.getImageData(0, 0, nx, ny).data;
  const W = nx + 2, H = ny + 2, D = new Float32Array(W * H); // (a clear border round it)
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) D[(y + 1) * W + x + 1] = px[(y * nx + x) * 4 + 3] > 110 ? 1e6 : 0;
  // how far each point is from the outline (two passes, straight and across)
  const s2 = Math.SQRT2; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; D[i] = Math.min(D[i], D[i - 1] + 1, D[i - W] + 1, D[i - W - 1] + s2, D[i - W + 1] + s2); }
  let far = 1; for (let y = H - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; D[i] = Math.min(D[i], D[i + 1] + 1, D[i + W] + 1, D[i + W + 1] + s2, D[i + W - 1] + s2); far = Math.max(far, D[i]); }
  const R = Math.min(far, across * 0.2); let Z = new Float32Array(W * H); for (let i = 0; i < Z.length; i++) { const d = Math.min(Math.max(0, D[i] - 1.3), R); Z[i] = Math.sqrt(d * (2 * R - d)) / R; }
  for (let k = 0; k < 3; k++) { const q = new Float32Array(Z); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (D[i] > 1.3) q[i] = (Z[i] * 2 + Z[i - 1] + Z[i + 1] + Z[i - W] + Z[i + W]) / 6; } Z = q; }
  const side = (s) => {
    const P = new Float32Array(W * H * 3), U = new Float32Array(W * H * 2), I = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, u = (x - 0.5) / nx, v = 1 - (y - 0.5) / ny; P.set([(u - 0.5) * w, (v - 0.5) * h, s * Z[i] * depth * w * 0.5], i * 3); U.set([u, v], i * 2); }
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) { const a = y * W + x, b = a + 1, e = a + W, f = e + 1; if (D[a] + D[b] + D[e] + D[f] === 0) continue; if (s > 0) I.push(a, e, b, b, e, f); else I.push(a, b, e, b, f, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
  return { front: side(1), back: side(-1), at: (x, y) => { const i = Math.round((0.5 - y / h) * ny + 0.5) * W + Math.round((x / w + 0.5) * nx + 0.5); return (Z[i] || 0) * depth * w * 0.5; } }; // (at: how far the front stands out there)
}
// the light on such a body: from above and before, the more the rounder (the picture brings its own shading)
export function bodyMaterial(map, back) {
  const m = new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, alphaTest: back ? 0.3 : 0.2 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vBN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBN = normal;');
    sh.fragmentShader = 'varying vec3 vBN;\n' + sh.fragmentShader.replace('#include <map_fragment>', back
      ? 'vec4 bc = texture2D(map, vMapUv, 3.); diffuseColor.a *= texture2D(map, vMapUv).a; diffuseColor.rgb = bc.rgb / max(bc.a, .3) * (.42 + .3 * normalize(vBN).y + .12 * normalize(vBN).x);'
      : '#include <map_fragment>\nfloat bz = abs(normalize(vBN).z); diffuseColor.rgb *= mix(.62, 1.03, smoothstep(.0, .85, bz)) + .10 * normalize(vBN).y * (1. - bz);');
  };
  m.customProgramCacheKey = () => 'body' + (back ? 'back' : 'front'); return m;
}
export { smooth };
