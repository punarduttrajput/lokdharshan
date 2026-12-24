// Naturalistic worlds for the loka yatra (js/scene/lokaWorld.js uses this for every world whose theme has `real`).
// Terrain shape, water and architecture are made here; photographed skies (img/sky), photographed ground
// (img/terrain) and modelled plants and rocks (models/) are laid over them where they arrive. Five kinds:
//   earth   Bhurloka: a golden-hour valley, the Alakananda flowing from Meru (SB 5.17), trees, Meru on the horizon
//   heaven  the higher worlds: a sea of cloud under each world's own sky, a marble causeway, cloud banks,
//           golden trees (Svarloka's Nandana garden in bloom); Dhruvaloka under the stars
//   cavern  the bila-svargas: caverns lit by jewels (SB 5.24), crystals, stalagmites, an underground lake
//           (in Vitala the Hataki, a river of molten gold)
//   naraka  Pitriloka: black basalt with glowing cracks, rivers of fire, charred trees under a burning sky
//   ocean   Ananta and Garbhodaka: a causeway across the waters at dusk, lotus pads; Ananta's coils or a vast
//           golden lotus on the horizon
// Each kind returns the same interface: height, walkable, stone, gold, build, station, update, waterLevel, bloom.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { gfxLite, gfxLow } from './gfx.js';
import { SHADER_OUT, SKY_TEXEL } from './post.js';
import { archIn, stoneMaterial } from './arch.js';
import { waterSheetMaterial } from './waterfall.js';
import { installSoftShadows, horizonAO, contactAO, aoShader } from './shade.js';
import { addNandi } from './nandi.js';
import { caveSite, buildCave } from './cave.js';
import { bullockCart } from './draught.js';
import { createGrasses, plantGrasses } from './grasses.js';
import { kshira, MILK } from './kshira.js';
import { vaikuntha } from './vaikuntha.js';
import { cutout, keepCover, banner, creeper, goldenMountain } from './dressing.js';

const C = (h) => new THREE.Color(h);
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) { const X = Math.floor(x), Z = Math.floor(z), u = x - X, v = z - Z, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(X, Z) * (1 - a) + hash(X + 1, Z) * a) * (1 - b) + (hash(X, Z + 1) * (1 - a) + hash(X + 1, Z + 1) * a) * b; }
const fbm = (x, z, o = 5) => { let s = 0, amp = 0.5, f = 1; for (let i = 0; i < o; i++) { s += amp * vnoise(x * f + i * 7.3, z * f - i * 3.1); amp *= 0.5; f *= 2.07; } return s; };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
// a simpler copy of a mesh, by vertex clustering: every vertex in a cube of `cell` merged into their mean (its normal,
// uv and colour too), and the triangles that collapse dropped. (three.js's SimplifyModifier, r160, does not run as a
// module: it reaches for a global THREE)
// half the leaves of a mesh of separate leaves (or blades), each kept one a little larger: what a tree a few dozen steps
// off is drawn with. Null when it is not made of enough separate pieces
function thin(geo, grow = 1.38) {
  const idx = geo.index?.array, pos = geo.attributes.position; if (!idx) return null;
  const up = new Int32Array(pos.count).map((_, i) => i), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let t = 0; t < idx.length; t += 3) { const a = root(idx[t]); up[root(idx[t + 1])] = a; up[root(idx[t + 2])] = a; }
  const no = new Map(); for (let t = 0; t < idx.length; t += 3) { const r = root(idx[t]); if (!no.has(r)) no.set(r, no.size); }
  if (no.size < 12) return null;
  const mid = new Map(), P = pos.array.slice();
  for (let i = 0; i < pos.count; i++) { const r = root(i); if (!no.has(r)) continue; const m = mid.get(r) || [0, 0, 0, 0]; m[0] += pos.getX(i); m[1] += pos.getY(i); m[2] += pos.getZ(i); m[3]++; mid.set(r, m); }
  for (let i = 0; i < pos.count; i++) { const m = mid.get(root(i)); if (!m) continue; for (let j = 0; j < 3; j++) { const c = m[j] / m[3]; P[i * 3 + j] = c + (P[i * 3 + j] - c) * grow; } }
  const tri = []; for (let t = 0; t < idx.length; t += 3) if (no.get(root(idx[t])) % 2 === 0) tri.push(idx[t], idx[t + 1], idx[t + 2]);
  const g = new THREE.BufferGeometry(); for (const n in geo.attributes) g.setAttribute(n, n === 'position' ? new THREE.BufferAttribute(P, 3) : geo.attributes[n]);
  g.setIndex(tri); g.computeBoundingSphere(); return g;
}
function cluster(geo, cell) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv, col = geo.attributes.color, idx = geo.index?.array;
  const map = new Map(), rep = new Int32Array(pos.count), acc = [];
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) / cell)},${Math.round(pos.getY(i) / cell)},${Math.round(pos.getZ(i) / cell)}`;
    let c = map.get(key); if (c === undefined) { c = acc.length; map.set(key, c); acc.push(new Float32Array(12)); }
    const a = acc[c]; a[0]++; a[1] += pos.getX(i); a[2] += pos.getY(i); a[3] += pos.getZ(i);
    if (nor) { a[4] += nor.getX(i); a[5] += nor.getY(i); a[6] += nor.getZ(i); }
    if (uv) { a[7] += uv.getX(i); a[8] += uv.getY(i); }
    if (col) { a[9] += col.getX(i); a[10] += col.getY(i); a[11] += col.getZ(i); }
    rep[i] = c;
  }
  const tri = [], n = idx ? idx.length : pos.count;
  for (let t = 0; t < n; t += 3) { const a = rep[idx ? idx[t] : t], b = rep[idx ? idx[t + 1] : t + 1], c = rep[idx ? idx[t + 2] : t + 2]; if (a !== b && b !== c && a !== c) tri.push(a, b, c); }
  const N = acc.length, P = new Float32Array(N * 3), Nr = new Float32Array(N * 3), U = new Float32Array(N * 2), Co = new Float32Array(N * 3);
  acc.forEach((a, i) => { const k = a[0], l = Math.hypot(a[4], a[5], a[6]) || 1; P.set([a[1] / k, a[2] / k, a[3] / k], i * 3); Nr.set([a[4] / l, a[5] / l, a[6] / l], i * 3); U.set([a[7] / k, a[8] / k], i * 2); Co.set([a[9] / k, a[10] / k, a[11] / k], i * 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  if (nor) g.setAttribute('normal', new THREE.BufferAttribute(Nr, 3)); if (uv) g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); if (col) g.setAttribute('color', new THREE.BufferAttribute(Co, 3));
  g.setIndex(tri); g.computeBoundingSphere(); return g;
}
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const ridged = (x, z, f0, oct = 5) => { const wx = x + (fbm(x * 0.005 + 3, z * 0.005) - 0.5) * 160, wz = z + (fbm(x * 0.005, z * 0.005 + 7) - 0.5) * 160;
  let r = 0, a = 1, f = f0; for (let i = 0; i < oct; i++) { const n = 1 - Math.abs(vnoise(wx * f + i * 13.7, wz * f - i * 7.1) * 2 - 1); r += n * n * a; a *= 0.5; f *= 2.05; } return r; };

// ---- tileable noise textures: grain, bumps, veins and cracks ----
function tileHeight(size, period, octaves, seed) {
  const R = rng(seed), out = new Float32Array(size * size); let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++) {
    const P = period << o, grid = new Float32Array(P * P); for (let i = 0; i < grid.length; i++) grid[i] = R();
    for (let y = 0; y < size; y++) { const fy = (y / size) * P, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty), y1 = (y0 + 1) % P;
      for (let x = 0; x < size; x++) { const fx = (x / size) * P, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % P;
        const a = grid[y0 * P + x0], b = grid[y0 * P + x1], c = grid[y1 * P + x0], d = grid[y1 * P + x1];
        out[y * size + x] += ((a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy) * amp; } }
    total += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}
function canvasTexture(size, fill, srgb = false) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), img = g.createImageData(size, size);
  fill(img.data); g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
function detail(size, period, octaves, seed, strength, lo = 0.74) {
  const h = tileHeight(size, period, octaves, seed), at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  const map = canvasTexture(size, (d) => { for (let i = 0; i < h.length; i++) { const v = Math.round(255 * (lo + (1 - lo) * h[i])); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; } });
  const normal = canvasTexture(size, (d) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const nx = (at(x - 1, y) - at(x + 1, y)) * strength, ny = (at(x, y - 1) - at(x, y + 1)) * strength, l = Math.hypot(nx, ny, 1), i = (y * size + x) * 4;
    d[i] = (nx / l * 0.5 + 0.5) * 255; d[i + 1] = (ny / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255; } });
  return { map, normal, h };
}
// thin bright lines where tileable noise crosses its middle: marble veins, or the cracks in a lava field
function veins(size, seed, sharp, base, line) {
  const h = tileHeight(size, 4, 5, seed), B = C(base), L = C(line);
  return canvasTexture(size, (d) => { for (let i = 0; i < h.length; i++) { const v = Math.pow(1 - Math.abs(h[i] * 2 - 1), sharp), c = B.clone().lerp(L, v);
    d[i * 4] = c.r * 255; d[i * 4 + 1] = c.g * 255; d[i * 4 + 2] = c.b * 255; d[i * 4 + 3] = 255; } }, true);
}

// ---- geometry helpers ----
const tint = (geo, fn) => { const p = geo.attributes.position, a = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { fn(c, p.getX(i), p.getY(i), p.getZ(i)); a.set([c.r, c.g, c.b], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };
const plain = (geo) => { geo.deleteAttribute('uv'); geo.deleteAttribute('normal'); const m = mergeVertices(geo); m.computeVertexNormals(); return m; };
function lump(r, seed, squash = 0.85, rough = 0.5, detailLevel = 1) {
  const g = new THREE.IcosahedronGeometry(r, detailLevel), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + (vnoise(v.x * 1.3 + seed * 17, v.y * 1.3 + v.z * 1.1) - 0.5) * rough; p.setXYZ(i, v.x * k, v.y * k * squash, v.z * k); }
  return plain(g);
}
// one weathered rock, coloured dark below and pale above like the boulders of the land (the story game's cave uses it)
export const rockGeometry = (seed = 40, lo = '#5a554e', hi = '#8f887d') => tint(lump(1, seed, 0.7, 0.9, 2), (cc, x, y) => cc.copy(C(lo)).lerp(C(hi), smooth(-0.6, 0.7, y) * 0.8));

// per-world skies and colours (lit: where its light falls from when that is not its sun: Vaikuntha needs none,
// Gita 15.6, so it lights what is ahead on the way in; el is the sun's height in each world's photographed sky, img/sky/<id>.webp)
const HEAVEN = {
  satya: { el: 19, az: -1.15, turb: 3, ray: 0.9, exp: 0.55, fog: '#efdcb4', cloud: '#fff5e0', tree: '#f2c45a', trees: 60 },
  tapa: { el: 4, az: 1.2, turb: 9, ray: 2.6, exp: 0.6, fog: '#f0b78c', cloud: '#ffe2c8', tree: '#ff8a3a', trees: 40 },
  jana: { el: 12, az: -1.3, turb: 4, ray: 3.2, exp: 0.66, fog: '#cdb8dc', cloud: '#f3e6ff', tree: '#c9a2ef', trees: 50 },
  mahar: { el: 7, az: 1.35, turb: 2, ray: 1.4, exp: 0.56, fog: '#c2e2e8', cloud: '#eefbff', tree: '#8fd6de', trees: 50 },
  svar: { el: 48, az: -0.9, turb: 2.2, ray: 1, exp: 0.5, fog: '#d6e6f5', cloud: '#ffffff', tree: '#f4a9c4', trees: 300 },
  bhuvar: { el: 38, az: 1, turb: 3, ray: 1.7, exp: 0.5, fog: '#9fb9de', cloud: '#e3e9f8', tree: '#b3a0e2', trees: 46, sunI: 1.5, hemiI: 0.42, deep: '#5f78b4', tint: [0.3, 0.5, 1.0] },
  dhruvaloka: { el: -8, az: 0.4, turb: 1, ray: 0.4, exp: 0.95, fog: '#101a3a', cloud: '#8fa6d8', tree: '#9fb8ff', trees: 24, night: true },
  vaikuntha: { el: 43, az: 0.35, turb: 1.2, ray: 0.6, exp: 0.4, lit: 2.75, fog: '#dbe8ff', cloud: '#ffffff', tree: '#86b6ff', trees: 120 },
};

// where the story missions of Bhurloka that need open ground are set (level places, clear of the path and the stations)
export const GLADES = { gates: { x: 78, z: -187, r: 15 }, fire: { x: 67, z: -83, r: 15 }, dove: { x: -38, z: -112, r: 9 }, healer: { x: 14, z: 170, r: 7 }, lotus: { x: -71.4, z: -296.9, r: 7 } };

export function createReal(ctx) {
  const { renderer, scene, time, own, centre, span, T, world, camera } = ctx;
  const low = gfxLite(), noShadows = gfxLow(); // the Graphics setting (gfx.js)
  const kind = world.id === 'bhur' ? 'earth' : T.kind;
  const R = rng([...world.id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7));

  // ---- the path as a polyline (start, then each station): for keeping things off it, and for causeways ----
  // (a place that stands above the path has a foot on it: Shiva's, at the bottom of Kailasa)
  const ST = world.stations.map((s) => s.foot || s.pos);
  const line = [[0, ST[0][1] + 30], ...ST];
  const segD = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
  const pathD = (x, z) => { let m = 1e9; for (let i = 1; i < line.length; i++) m = Math.min(m, segD(x, z, line[i - 1], line[i])); return m; };
  // (a station that spreads wide keeps its ground clear further out: Bhurloka's Brahmapuri and its eight cities)
  const WIDE = world.id === 'bhur' ? { wonder2: 26 } : {};
  const stationD = (x, z) => { let m = 1e9; for (const st of world.stations) { m = Math.min(m, Math.hypot(x - st.pos[0], z - st.pos[1]) - (WIDE[st.id] || 0)); if (st.foot) m = Math.min(m, Math.hypot(x - st.foot[0], z - st.foot[1])); } return m; };
  // the village's yard: its houses, lanes and well stand on ground kept clear of the wild plants and rocks
  const YARD = world.id === 'bhur' ? 31 : 24, YARDS = world.stations.filter((s) => s.kind === 'beings').map((s) => s.pos);
  const inYard = (x, z) => YARDS.some(([sx, sz]) => Math.hypot(x - sx, z - sz) < YARD);
  // the cave in the western cliffs (cave.js, Bhurloka): its ground is cut level and kept clear like the yard's
  let inCave = () => false, cave = null;
  // the clearings of the story missions (js/life/quest*.js), kept free of trees, bushes and rocks
  const inGlade = (x, z) => world.id === 'bhur' && Object.values(GLADES).some((g) => Math.hypot(x - g.x, z - g.z) < g.r);
  const zMin = Math.min(...line.map((p) => p[1])) - 40, zMax = Math.max(...line.map((p) => p[1])) + 40;
  const dCentre = (x, z) => Math.hypot(x - centre.x, (z - centre.y) * 0.75);
  // where the world's ground, water and shadows are centred, and how far things are scattered (Bhurloka: Meru)
  const O = centre.clone(); let SPREAD = 620;
  const inBounds = (x, z) => dCentre(x, z) < span + 60;

  // ---- shared materials and textures ----
  const groundTex = detail(512, 8, 5, 7, 7); const stoneTex = detail(256, 6, 5, 3, 5, 0.7); const waveTex = detail(256, 6, 4, 21, 3);
  [groundTex, stoneTex, waveTex].forEach((t) => { own(t.map); own(t.normal); });
  stoneTex.map.repeat.setScalar(0.6); stoneTex.normal.repeat.setScalar(0.6);
  const gold = own(new THREE.MeshStandardMaterial({ color: C('#e9b65c'), metalness: 1, roughness: 0.26 }));
  const stoneOf = (color, rough = 0.86, extra = {}) => own(new THREE.MeshStandardMaterial({ color: C(color), roughness: rough, map: stoneTex.map, normalMap: stoneTex.normal, normalScale: new THREE.Vector2(0.9, 0.9), ...extra }));
  const flow = { value: new THREE.Vector2() };
  // moving water (or lava): two layers of the same ripples, sliding at different speeds
  const liquid = (opts, scale = 0.32) => {
    const m = own(new THREE.MeshStandardMaterial({ normalMap: waveTex.normal, normalScale: new THREE.Vector2(scale, scale), ...opts }));
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uFlow = flow;
      const chunk = THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;',
        'vec3 mapN = ( texture2D( normalMap, vNormalMapUv + uFlow ).xyz + texture2D( normalMap, vNormalMapUv * 1.63 - uFlow * vec2( -.6, 1.4 ) ).xyz ) - 1.0;');
      sh.fragmentShader = 'uniform vec2 uFlow;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', chunk);
    };
    return m;
  };
  const windMat = (opts, amount = 0.045, from = 2.4, cover = null) => {
    const m = new THREE.MeshStandardMaterial(opts);
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = time;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 ip = vec3(instanceMatrix[3]);
        #else
          vec3 ip = vec3(0.);
        #endif
        float sway = max(0., position.y - ${from.toFixed(2)}) * ${amount.toFixed(3)};
        transformed.x += sin(uTime * 1.3 + ip.x * .27 + ip.z * .19) * sway;
        transformed.z += cos(uTime * 1.07 + ip.z * .31) * sway * .6;`);
      if (cover) sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', keepCover(...cover));
    };
    // (the same code with other numbers is another program: without a key of its own every sway shared the first one's)
    m.customProgramCacheKey = () => 'wind' + amount.toFixed(3) + from.toFixed(2) + (cover || '');
    return own(m);
  };
  const glowTex = own(new THREE.CanvasTexture((() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const cx = cv.getContext('2d'), gr = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128); return cv; })()));
  const halo = (color, size, opacity = 0.8) => { const s = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glowTex, color: C(color), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity }))); s.scale.setScalar(size); return s; };

  // ---- shared builders ----
  // a physically based sky (sun given by elevation and azimuth in degrees/radians; azimuth 0 is due north)
  function sky({ el, az, turb, ray, mie = 0.005, g = 0.82 }) {
    const e = THREE.MathUtils.degToRad(el), dir = new THREE.Vector3(Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e)).normalize();
    const set = (s) => { const U = s.material.uniforms; U.turbidity.value = turb; U.rayleigh.value = ray; U.mieCoefficient.value = mie; U.mieDirectionalG.value = g; U.sunPosition.value.copy(dir); };
    const s = new Sky(); s.scale.setScalar(1900); set(s); scene.add(s); own(s.geometry); own(s.material); skyMesh = s;
    const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(), s2 = new Sky(); s2.scale.setScalar(100); set(s2); es.add(s2);
    const env = pm.fromScene(es, 0, 0.1, 300); scene.environment = env.texture; own(env); pm.dispose(); s2.geometry.dispose(); s2.material.dispose();
    return dir;
  }
  // a photographed sky (CC0 HDRI from Poly Haven, made into img/sky/<name>.webp to be seen and <name>_env.hdr to
  // light the world, already turned so its sun stands where the world's sun does). It takes over from the
  // painted sky once both have arrived; if they cannot be fetched the painted sky simply stays.
  let skyMesh = null, loading = 0; // loading: the photographed sky and the models still on their way (lokaWorld's adapt() waits for them)
  // gold: { dir, gold } warms the photograph toward the sun and along the horizon (Bhurloka's golden hour)
  // (the warmth fades as the day and night dim the sun: update() below)
  const goldU = { value: 0 }; let gold0 = 0;
  function photoSky(name, fog, gold = null, tint = [1, 1, 1]) {
    loading++; gold0 = gold?.gold || 0; goldU.value = gold0;
    Promise.all([
      new THREE.TextureLoader().loadAsync(`img/sky/${name}.webp`),
      import('three/addons/loaders/RGBELoader.js').then(({ RGBELoader }) => new RGBELoader().loadAsync(`img/sky/${name}_env.hdr`)),
    ]).then(([tex, hdr]) => {
      if (gone) { tex.dispose(); hdr.dispose(); return; }
      // mipmapped where the shader can take its own derivatives (WebGL2), so a small screen does not shimmer as it turns;
      // there is no smaller sky in img/sky to fetch for a phone or Graphics: Low, so every screen loads the same
      own(tex); tex.colorSpace = THREE.SRGBColorSpace; const mips = renderer.capabilities.isWebGL2;
      tex.generateMipmaps = mips; tex.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; tex.needsUpdate = true;
      // seen from the camera, as if infinitely far: the direction alone picks the texel. The image holds the
      // sky's light divided by 4 (to fit 8 bits); the world's tone mapping, applied last, treats it like everything else
      const dome = new THREE.Mesh(own(new THREE.SphereGeometry(1850, 48, 24)), own(new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { map: { value: tex }, uSun: { value: (gold?.dir || new THREE.Vector3(0, 1, 0)).clone() }, uGold: goldU, uTint: { value: new THREE.Vector3(...tint) } },
        // (pinned to the far plane: from the island's edge the dome's far side lies beyond the camera's reach)
        vertexShader: 'varying vec3 vD; void main(){ vD = (modelMatrix * vec4(position, 1.)).xyz - cameraPosition; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w; }',
        fragmentShader: `uniform sampler2D map; uniform vec3 uTint; uniform vec3 uSun; uniform float uGold; varying vec3 vD; ${SKY_TEXEL}
          void main(){ vec3 d = normalize(vD); gl_FragColor = skyTexel(map, d); gl_FragColor.rgb *= 4. * mix(uTint, vec3(1.), .3 * smoothstep(.35, 0., d.y));
            // the golden hour: warm low down and toward the sun, cooler high overhead; a glow round the sun itself
            float sd = max(dot(d, uSun), 0.), lo = 1. - smoothstep(-.05, .5, d.y);
            gl_FragColor.rgb *= mix(vec3(1.), mix(vec3(.94, .98, 1.06), vec3(1.24, 1.0, .72), lo * .7 + pow(sd, 3.) * .5), uGold);
            gl_FragColor.rgb += vec3(1., .6, .28) * (pow(sd, 6.) * .5 + pow(sd, 60.) * 2.5) * uGold;${SHADER_OUT}}` })));
      dome.renderOrder = 0.9; scene.add(dome); /* (last of what is solid: only where nothing hides it) */ if (skyMesh) skyMesh.visible = false;
      const pm = new THREE.PMREMGenerator(renderer), env = own(pm.fromEquirectangular(hdr)); pm.dispose(); hdr.dispose();
      scene.environment = env.texture;
      if (fog && scene.fog) scene.fog.color.set(fog);
    }).catch((err) => console.warn('The photographed sky did not load; the painted one stays.', err)).finally(() => { loading--; });
  }
  // a painted dome for worlds without a sun: a gradient from zenith to horizon, a glowing band, drifting cloud
  function dome(zen, hor, band, bandK = 0.4) {
    const mk = (r) => new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTime: time, uZ: { value: C(zen) }, uH: { value: C(hor) }, uB: { value: C(band) }, uK: { value: bandK } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uTime, uK; uniform vec3 uZ, uH, uB; varying vec3 vD;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){ float y = vD.y; vec3 c = mix(uH, uZ, pow(clamp(y, 0., 1.), .5));
          float cl = n(vD.xz / (abs(y) + .3) * 3. + uTime * .02) * .6 + n(vD.xz / (abs(y) + .3) * 7.) * .4;
          c = mix(c, uH * 1.3, smoothstep(.55, .9, cl) * .35 * (1. - clamp(y * 1.4, 0., 1.)));
          c += uB * exp(-y * y * 30.) * uK; if (y < 0.) c = uH; gl_FragColor = vec4(c, 1.);${SHADER_OUT}}` }));
    const d = mk(1800); scene.add(d); own(d.geometry); own(d.material); skyMesh = d; // a photographed sky, if one comes, takes its place
    const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(), d2 = mk(100); es.add(d2);
    const env = pm.fromScene(es, 0, 0.1, 300); scene.environment = env.texture; own(env); pm.dispose(); d2.geometry.dispose(); d2.material.dispose();
  }
  function lights({ sunDir, sun = '#ffd8a6', sunI = 2.7, sky: skyC = '#b9cdf0', gnd = '#4c5a2c', hemiI = 0.55, shadows = true, extent = 200, map = low ? 1024 : 2048 }) {
    scene.add(new THREE.HemisphereLight(C(skyC), C(gnd), hemiI));
    if (!sunDir) return;
    const s = new THREE.DirectionalLight(C(sun), sunI);
    s.target.position.set(O.x, 0, O.y); s.position.copy(s.target.position).addScaledVector(sunDir.clone().setY(Math.max(0.12, sunDir.y)).normalize(), extent * 2.1);
    if (shadows && !noShadows) {
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
      s.castShadow = true; s.shadow.mapSize.setScalar(map);
      Object.assign(s.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent, near: 10, far: extent * 5 }); s.shadow.camera.updateProjectionMatrix();
      s.shadow.bias = -0.0004; s.shadow.normalBias = 0.9;
      // (Graphics: High: soft shadows, sharp where they touch and blurred the further their caster stands: shade.js)
      if (!low) { installSoftShadows(); s.shadow.radius = 150; }
    }
    scene.add(s, s.target); return s;
  }
  // the ground: one large mesh, its height from the kind's shape and its colour from what lies there
  // `colour` may also fill w = [grass, earth, sand, rock] (what lies there, 0..1 each; what they leave is the
  // painted colour alone, e.g. snow); with `splat` set, those photographed surfaces are painted near the camera
  function ground(height, colour, mat = {}, SIZE = 1400, SEG = low ? 220 : 320, splat = null) {
    const g = own(new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG)); g.rotateX(-Math.PI / 2); g.translate(O.x, 0, O.y);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    { const h = new Float32Array(p.count); for (let i = 0; i < p.count; i++) h[i] = p.getY(i); grid = { x0: O.x - SIZE / 2, z0: O.y - SIZE / 2, cell: SIZE / SEG, n: SEG, h }; }
    // the sky the ground sees: less in its hollows (baked from its heights), and less under what stands on it (shade.js)
    g.setAttribute('ao', new THREE.BufferAttribute(horizonAO(grid), 1));
    aoMap = contactAO({ x0: O.x - SIZE / 2, z0: O.y - SIZE / 2, size: SIZE, res: low ? 512 : 1024 }); own(aoMap.tex);
    const nrm = g.attributes.normal, col = new Float32Array(p.count * 3), c = new THREE.Color(), sw = splat ? new Float32Array(p.count * 4) : null, w = [1, 0, 0, 0];
    for (let i = 0; i < p.count; i++) { w[0] = 1; w[1] = w[2] = w[3] = 0; colour(c, p.getX(i), p.getY(i), p.getZ(i), 1 - nrm.getY(i), w); col.set([c.r, c.g, c.b], i * 3); sw?.set(w, i * 4); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (sw) g.setAttribute('splat', new THREE.BufferAttribute(sw, 4));
    groundTex.map.repeat.setScalar(SIZE / 5); groundTex.normal.repeat.setScalar(SIZE / 5);
    const material = own(new THREE.MeshStandardMaterial({ vertexColors: true, map: groundTex.map, normalMap: groundTex.normal, normalScale: new THREE.Vector2(1.1, 1.1), roughness: 0.96, ...mat }));
    if (splat) splatShader(material, splat);
    aoShader(material, aoMap);
    // (drawn in squares that share its points, so the land behind the camera is not worked through)
    const m = new THREE.Group(), T = 8, I = g.index.array; m.name = 'ground'; scene.add(m);
    for (let tz = 0; tz < T; tz++) for (let tx = 0; tx < T; tx++) {
      const x0 = Math.round((tx * SEG) / T), x1 = Math.round(((tx + 1) * SEG) / T), z0 = Math.round((tz * SEG) / T), z1 = Math.round(((tz + 1) * SEG) / T), ix = new Uint32Array((x1 - x0) * (z1 - z0) * 6);
      const box = new THREE.Box3(), v = new THREE.Vector3(); let o = 0;
      for (let z = z0; z < z1; z++) { const s = (z * SEG + x0) * 6, e = (z * SEG + x1) * 6; for (let i = s; i < e; i++) { ix[o++] = I[i]; if (i % 3 !== 2) box.expandByPoint(v.fromBufferAttribute(p, I[i])); } }
      const q = own(new THREE.BufferGeometry()); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(new THREE.BufferAttribute(ix, 1)); q.boundingBox = box; q.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      const t = new THREE.Mesh(q, material); t.receiveShadow = true; t.matrixAutoUpdate = false; m.add(t);
    }
    // (after what stands on it, and the nearest first: a hill behind a hill is then not painted at all)
    const mid = m.children.map((t) => [t, t.geometry.boundingSphere.center]), at = new THREE.Vector3(1e9, 0, 0);
    anims.push(() => { const c = camera.position; if (Math.hypot(c.x - at.x, c.z - at.z) < 12) return; at.copy(c); mid.sort((a, b) => Math.hypot(a[1].x - c.x, a[1].z - c.z) - Math.hypot(b[1].x - c.x, b[1].z - c.z)).forEach(([t], i) => { t.renderOrder = 0.5 + i * 0.001; }); });
    // the cave's top (cave.js): a patch of the same hillside over its hall, painted as this ground is, with its material
    if (cave?.cap) {
      const q = cave.cap, qp = q.attributes.position; q.computeVertexNormals(); const qn = q.attributes.normal, n = qp.count;
      const qc = new Float32Array(n * 3), qs = sw ? new Float32Array(n * 4) : null, qu = new Float32Array(n * 2), x0 = O.x - SIZE / 2, z0 = O.y - SIZE / 2;
      for (let i = 0; i < n; i++) { w[0] = 1; w[1] = w[2] = w[3] = 0; colour(c, qp.getX(i), qp.getY(i), qp.getZ(i), 1 - qn.getY(i), w); qc.set([c.r, c.g, c.b], i * 3); qs?.set(w, i * 4);
        qu[i * 2] = (qp.getX(i) - x0) / SIZE; qu[i * 2 + 1] = 1 - (qp.getZ(i) - z0) / SIZE; }
      q.setAttribute('color', new THREE.BufferAttribute(qc, 3)); q.setAttribute('uv', new THREE.BufferAttribute(qu, 2)); q.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1)); if (qs) q.setAttribute('splat', new THREE.BufferAttribute(qs, 4));
      const top = new THREE.Mesh(own(q), material); top.castShadow = top.receiveShadow = true; scene.add(top); cave.cap = null;
    }
    return m;
  }
  // ---- photographed ground (CC0 textures from Poly Haven, in img/terrain): grass, forest earth, sand, rock ----
  // Each is laid in world space at its own scale and blended by the weights the ground's colour gave; the rock
  // is projected from three sides so cliffs do not stretch. Each is laid in patches of itself, shifted, so its
  // repeats are not seen, and
  // far away the painted colours take over again.
  // `match` (the other worlds): the photographs take the painted colour's brightness too, so a black basalt
  // field or a dim cavern floor stays dark close up instead of turning into sunlit earth
  function terrainTextures(match = false) {
    const L = new THREE.TextureLoader(), U = { on: { value: 0 }, uMatch: { value: match ? 1 : 0 } }, names = ['grass', 'ground', 'sand', 'rock'];
    // (lighter graphics or a phone: the colours alone, one scale, no relief maps fetched: splatShader's lite path)
    let left = low ? 4 : 8;
    const load = (n, srgb) => { const t = own(L.load(`img/terrain/${n}.webp`, () => { if (--left === 0) U.on.value = 1; }, undefined, () => { /* without it the painted ground stays */ }));
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(low ? 2 : 8, renderer.capabilities.getMaxAnisotropy()); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
    names.forEach((n) => { U['d_' + n] = { value: load(n + '_diff', true) }; U['n_' + n] = { value: low ? null : load(n + '_nor', false) }; });
    return U;
  }
  // earth, bark, stone and leaves are dull: what they mirror of the sky is a blur, as good as the light it casts on them,
  // which has been read already. So it is not read again (a third of what such a pixel costs)
  const DULL = THREE.ShaderChunk.lights_fragment_maps.replace('radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', 'radiance += iblIrradiance * RECIPROCAL_PI;');
  const dull = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', DULL); };
  // Auto, on a machine that cannot keep up: the ground read at one scale, without relief (simpler(), below)
  let lite = low; const liteMats = [];
  function simpler() { if (lite) return false; lite = true; liteMats.forEach((m) => { for (const t of m.tex) { t.anisotropy = 2; t.needsUpdate = true; } m.mat.needsUpdate = true; }); return true; }
  function splatShader(m, U) {
    liteMats.push({ mat: m, tex: Object.values(U).map((u) => u.value).filter((t) => t?.isTexture) }); m.customProgramCacheKey = () => (lite ? 'splat-lite' : 'splat');
    const peaks = kind === 'earth'; // (Bhurloka's snow and bare rock on its mountains, sharpened per pixel)
    m.onBeforeCompile = (sh) => {
      dull(sh);
      Object.assign(sh.uniforms, U, { uTexOn: U.on });
      sh.vertexShader = 'attribute vec4 splat; varying vec4 vSplat; varying vec3 vWP, vWN;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vSplat = splat; vWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);`);
      const S = (lite ? '#define SPLAT_LITE\n' : '') + (peaks ? '#define SPLAT_PEAKS\n' : '') + `uniform sampler2D d_grass, d_ground, d_sand, d_rock, n_grass, n_ground, n_sand, n_rock; uniform float uTexOn, uMatch;
        varying vec4 vSplat; varying vec3 vWP, vWN;
        float pkH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float pkN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(pkH(i), pkH(i + vec2(1, 0)), f.x), mix(pkH(i + vec2(0, 1)), pkH(i + vec2(1, 1)), f.x), f.y); }
        // a surface in patches, each the same picture shifted elsewhere, melting into the next: no repeat to be seen,
        // and as sharp as the picture is (two(): both reads are at its true size). Read with the gradients worked
        // out beforehand, so each surface can be read only where it lies (a read inside a branch cannot find its own)
        vec4 tg(sampler2D t, vec2 p, vec2 dx, vec2 dy){
        #if __VERSION__ >= 300
          return textureGrad(t, p, dx, dy);
        #else
          return texture2D(t, p);
        #endif
        }
        vec4 two(sampler2D t, vec2 p, vec2 dx, vec2 dy){
        #ifdef SPLAT_LITE
          return tg(t, p, dx, dy);
        #else
          float k = pkN(p * .27) * 7., i = floor(k), f = k - i;
          vec2 a = fract(sin(vec2(i, i + 40.) * 12.9898) * 43758.5453), b = fract(sin(vec2(i + 1., i + 41.) * 12.9898) * 43758.5453);
          return mix(tg(t, p + a, dx, dy), tg(t, p + b, dx, dy), smoothstep(.3, .7, f));
        #endif
        }
        vec3 sides(vec3 n){ vec3 b = max(pow(abs(n), vec3(4.)) - .04, 0.); return b / (b.x + b.y + b.z); }
        float pk3(vec3 b, vec3 p){ float s = 0.; if (b.x > 0.) s += b.x * pkN(p.zy + 3.1); if (b.y > 0.) s += b.y * pkN(p.xz); if (b.z > 0.) s += b.z * pkN(p.xy + 7.7); return s; }
        float near(){ return (1. - smoothstep(60., 210., distance(vWP, cameraPosition))) * uTexOn; }
        // the nearest two of a field of scattered points (cells): where they are equally near runs a crack
        vec2 vor(vec2 p){ vec2 i = floor(p), f = fract(p); float d1 = 8., d2 = 8.;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = vec2(pkH(i + g), pkH(i + g + 17.3)); float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
          return vec2(d1, d2); }
        `;
      const F = S + sh.fragmentShader
        // the colour: the photographed surfaces where they lie, toned a little toward the painted colour (dry
        // grass, wet banks), and the painted colour alone far off and where nothing is laid (snow, river beds).
        // Only the surfaces present are read (most of the ground is one or two), and none beyond where they show;
        // their relief is read alongside, for the normal below
        .replace('#include <map_fragment>', `
          vec2 gp = vec2(vWP.x, -vWP.z), gx = dFdx(gp), gy = dFdy(gp);
          vec2 pX = vWP.zy, pZ = vWP.xy, xX = dFdx(pX), yX = dFdy(pX), xZ = dFdx(pZ), yZ = dFdy(pZ);
          float wsum = min(1., vSplat.x + vSplat.y + vSplat.z + vSplat.w), NR = near(), wn = 0.;
          vec3 tex = vec3(0.), tnS = vec3(0.);
          if (NR > 0.) {
            if (vSplat.x > .01) { tex += two(d_grass, gp / 4.5, gx / 4.5, gy / 4.5).rgb * vSplat.x; tnS += two(n_grass, gp / 4.5, gx / 4.5, gy / 4.5).xyz * vSplat.x; wn += vSplat.x; }
            if (vSplat.y > .01) { tex += two(d_ground, gp / 4., gx / 4., gy / 4.).rgb * vSplat.y; tnS += two(n_ground, gp / 4., gx / 4., gy / 4.).xyz * vSplat.y; wn += vSplat.y; }
            if (vSplat.z > .01) { tex += two(d_sand, gp / 5., gx / 5., gy / 5.).rgb * vSplat.z; tnS += two(n_sand, gp / 5., gx / 5., gy / 5.).xyz * vSplat.z; wn += vSplat.z; }
            if (vSplat.w > .01) {
              // the rock projected from the three sides it faces most
              vec3 b = pow(abs(vWN), vec3(4.)); b /= b.x + b.y + b.z; b *= vSplat.w;
              if (b.x > .01) { tex += two(d_rock, pX / 9., xX / 9., yX / 9.).rgb * b.x; tnS += two(n_rock, pX / 9., xX / 9., yX / 9.).xyz * b.x; wn += b.x; }
              if (b.y > .01) { tex += two(d_rock, gp / 9., gx / 9., gy / 9.).rgb * b.y; tnS += two(n_rock, gp / 9., gx / 9., gy / 9.).xyz * b.y; wn += b.y; }
              if (b.z > .01) { tex += two(d_rock, pZ / 9., xZ / 9., yZ / 9.).rgb * b.z; tnS += two(n_rock, pZ / 9., xZ / 9., yZ / 9.).xyz * b.z; wn += b.z; }
            }
          }
          vec3 pc = vColor;
          #ifdef SPLAT_PEAKS
          // the snowfields (painted white, no surface laid): per pixel, the snow slides off where the face turns sheer,
          // its edge broken by noise, and dark banded rock shows through; the snow itself mottled a little, so a
          // mountain is not one flat white (the vertices alone are metres apart; they decide where snow lies)
          float snowW = (1. - wsum) * smoothstep(.42, .78, dot(vColor, vec3(.3, .59, .11)));
          if (snowW > .01) {
            vec3 sb = sides(normalize(vWN)); float nz = pk3(sb, vWP * .11);
            #ifndef SPLAT_LITE
            nz = nz * .55 + pk3(sb, vWP * .43 + 7.) * .3 + pk3(sb, vWP * 1.6 + 3.) * .15;
            #endif
            float keep = smoothstep(.14, .32, normalize(vWN).y + (nz - .5) * .3);
            vec3 rockP = mix(vec3(.085, .078, .07), vec3(.2, .185, .16), nz) * (.8 + .4 * smoothstep(-.5, .5, sin(vWP.y * .42 + nz * 5.)));
            pc = mix(vColor, mix(rockP, vColor * (.9 + .14 * nz), keep), snowW);
          }
          #endif
          // the cliffs carved (Graphics: High, Bhurloka, within some 140 steps): on a steep face, cracks running between
          // blocks of stone and level ledges where its beds were laid down, cut in shadow and given relief below (crackH:
          // how deep, in metres; its slope across the screen bends the light as a carved surface would)
          float crackH = 0.;
          // the mountains' own shape, finer than the points of the land can hold: ribs of rock running down the slope with
          // gullies between them, seen as far as they are wider than a pixel or two; shaded, and given relief
          #if defined(SPLAT_PEAKS) && !defined(SPLAT_LITE)
          { vec3 rn = normalize(vWN); float hill = smoothstep(.16, .5, 1. - abs(rn.y)) * smoothstep(5., 16., vWP.y);
            if (hill > .01) {
              vec3 rb = sides(rn), rp = vec3(1., .5, 1.) * vWP; float px = length(fwidth(vWP)), r1 = 0., r2 = 0., far1 = 1. - smoothstep(2.5, 7., px), far2 = 1. - smoothstep(.8, 2.4, px);
              if (far1 > 0.) { r1 = 1. - abs(2. * pk3(rb, rp * .085 + pkN(vWP.xz * .03) * 1.6) - 1.); r1 *= r1; }
              if (far2 > 0.) { r2 = 1. - abs(2. * pk3(rb, rp * .27 + 11.) - 1.); }
              crackH += hill * (r1 * 3.4 * far1 + r2 * .9 * far2);
              float dk = 1. + hill * ((r1 - .45) * .55 * far1 + (r2 - .5) * .28 * far2); pc *= dk; tex *= dk;
            }
          }
          { vec3 wn0 = normalize(vWN); float face = smoothstep(.42, .75, 1. - abs(wn0.y)) * (1. - smoothstep(35., 80., distance(vWP, cameraPosition))) * smoothstep(.35, .8, vSplat.w); // (bare rock only, not a face under snow)
            if (face > .01) {
              vec2 q = vec2(abs(wn0.x) > abs(wn0.z) ? vWP.z : vWP.x, vWP.y * 1.5);
              face *= step(length(fwidth(q)), 3. * length(fwidth(vWP)) + .02); // (where the side it is laid from changes, none)
              // (blocks taller than wide, as stone splits along its joints; a few finer cracks inside them)
              vec2 v1 = vor(q * vec2(.3, .11)), v2 = vor(q * vec2(.9, .45) + 5.3);
              // (each line at least a pixel and a half wide, and the finer ones gone before they would shimmer)
              float e1 = v1.y - v1.x, e2 = v2.y - v2.x, w1 = max(.045, fwidth(e1) * 1.5), w2 = max(.05, fwidth(e2) * 1.5);
              float cr = (1. - smoothstep(0., w1, e1)) * min(1., .045 / w1 * 1.5) * (.35 + .65 * smoothstep(.35, .65, pkN(q * .4 + 3.))), fine = (1. - smoothstep(0., w2, e2)) * .22 * (1. - smoothstep(.05, .12, w2)) * step(.55, pkH(floor(q * vec2(.9, .45) + 5.3)));
              float ly = vWP.y * .3 + pkN(q * .15) * .9, lw = max(.12, fwidth(ly) * 1.5);
              float led = smoothstep(1. - lw, 1. - lw * .35, fract(ly)) * (1. - smoothstep(1. - lw * .3, 1., fract(ly))) * min(1., .12 / lw);
              float cut = max(max(cr, fine), led * .8) * face;
              crackH += -cut * .35 - (1. - v1.x) * .12 * face; // (each block a little proud of the cracks round it)
              pc *= 1. - cut * .42; tex *= 1. - cut * .42;
            }
          }
          #endif
          vec3 hue = pc / max(.002, dot(pc, vec3(.3, .59, .11)));
          tex = mix(tex, hue * dot(tex, vec3(.3, .59, .11)) * 1.08, .55);
          tex *= mix(1., dot(pc, vec3(.3, .59, .11)) / .16, uMatch);
          vec3 bare = tex / max(wsum, .25);
          tex += pc * (1. - wsum);
          #ifdef SPLAT_PEAKS
          { float st = smoothstep(.12, .4, 1. - abs(normalize(vWN).y)) * smoothstep(9., 20., vWP.y), lum = dot(vColor, vec3(.3, .59, .11)) * (1. - .3 * wsum);
            float mid = st * smoothstep(.16, .3, lum);
            if (mid > .01) { vec3 sb = sides(normalize(vWN)); float nz = pk3(sb, vWP * .13) * .5 + pk3(sb, vWP * .5 + 7.) * .32 + pk3(sb, vWP * 1.7 + 3.) * .18;
              float s = smoothstep(.40, .50, lum + (nz - .5) * .8 + (normalize(vWN).y - .5) * .35);
              vec3 rk = mix(vec3(.085, .078, .07), vec3(.2, .185, .16), nz) * (.8 + .4 * smoothstep(-.5, .5, sin(vWP.y * .42 + nz * 5.)));
              rk = mix(rk, bare, NR * smoothstep(.15, .5, wsum)) * (.85 + clamp(crackH, -1., 3.) * .07);
              tex = mix(tex, mix(rk, vec3(.72, .77, .85) * (.86 + .22 * nz), s), mid); pc = mix(pc, tex, mid); } }
          #endif
          diffuseColor.rgb *= mix(pc, tex, NR);`)
        .replace('#include <color_fragment>', '');
      // the lite path reads no relief: the surfaces' normal maps are neither fetched nor read
      if (lite) { sh.fragmentShader = F.replace(/tnS \+= two\(n_\w+, [^;]*;/g, ''); return; }
      sh.fragmentShader = F
        // (the chunk written out here, so its lines can be changed: onBeforeCompile sees only its #include)
        .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps + '\n#include <normal_fragment_maps_carved>')
        // the surface relief: the same blend of the surfaces' normal maps (the painted grain far off)
        .replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', `
          vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
          { vec3 gb = sides(normalize(vWN)); if (gb.y < .8) mapN = mapN * gb.y + (texture2D( normalMap, vWP.zy * .2 ).xyz * 2. - 1.) * gb.x + (texture2D( normalMap, vWP.xy * .2 ).xyz * 2. - 1.) * gb.z; }
          if (NR > 0.) mapN = normalize(mix(mapN, tnS * 2. - wn + vec3(0., 0., 1. - min(1., wn)), NR * .9));`)
        .replace('#include <normal_fragment_maps_carved>', `
          #ifdef SPLAT_PEAKS
          { // the carved relief: the normal bent by crackH's slope across the screen (bump mapping)
            vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); float hx = dFdx(crackH), hy = dFdy(crackH); { float gl = length(vec2(hx, hy)) / max(length(sx) + length(sy), 1e-4); float gk = min(1., .9 / max(gl, 1e-4)); hx *= gk; hy *= gk; }
            vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection;
            vec3 bent = normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2));
            normal = (abs(det) > 1e-8) ? normalize(mix(normal, bent, smoothstep(.06, .3, abs(dot(normalize(vViewPosition), normal))))) : normal; } // (not on a face seen edge on, where a pixel spans metres)
          #endif`);
    };
    m.customProgramCacheKey = () => (low ? 'splat-lite' : 'splat') + (peaks ? '-peaks' : '');
  }
  function sheet(level, mat, repeat = 16, size = 1400) {
    const wg = own(new THREE.PlaneGeometry(size, size)); wg.rotateX(-Math.PI / 2); wg.translate(O.x, level, O.y);
    if (mat.normalMap) { mat.normalMap = mat.normalMap.clone(); own(mat.normalMap); mat.normalMap.repeat.setScalar(size / repeat); mat.normalMap.needsUpdate = true; }
    const m = new THREE.Mesh(wg, mat); m.receiveShadow = true; scene.add(m); return m;
  }
  // the ground's heights, kept once it is made (ground() fills `grid`): scattering the plants and rocks, their slopes, and
  // where the yatri stands read them, on the ground's very triangles, instead of working out the land's noise again
  // (the shape of Bhurloka costs a dozen octaves of noise a point, and a world scatters tens of thousands of points).
  // Off the ground, or before it is made, the shape itself.
  let grid = null, aoMap = null; // (aoMap: what stands on the ground, shading it: shade.js)
  // something standing on the ground at (x, y, z), r across: the ground round its foot shaded (not what floats or flies)
  const shadeUnder = (x, y, z, r, k) => { if (aoMap && r > 0.25 && Math.abs(y - field(x, z)) < Math.max(1.5, r)) aoMap.add(x, z, r, k); };
  const field = (x, z) => {
    if (!grid) return shape(x, z);
    const { x0, z0, cell, n, h } = grid, fx = (x - x0) / cell, fz = (z - z0) / cell, ix = Math.floor(fx), iz = Math.floor(fz);
    if (ix < 0 || iz < 0 || ix >= n || iz >= n) return shape(x, z);
    // (PlaneGeometry cuts each square from the corner at +z to the corner at +x)
    const u = fx - ix, v = fz - iz, a = iz * (n + 1) + ix, ha = h[a], hb = h[a + n + 1], hc = h[a + n + 2], hd = h[a + 1];
    return u + v <= 1 ? ha + (hd - ha) * u + (hb - ha) * v : hc + (hb - hc) * (1 - u) + (hd - hc) * (1 - v);
  };
  const scatter = (n, tries, ok, spread = SPREAD) => { const out = []; for (let k = 0; k < tries && out.length < n; k++) { const x = O.x + (R() - 0.5) * spread, z = O.y + (R() - 0.5) * spread, h = field(x, z); if (!inCave(x, z) && ok(x, z, h)) out.push([x, h, z]); } return out; };
  // lay a surface over what is there (w: grass, earth, sand, rock; -1 lays none, leaving the painted colour)
  const layW = (w, i, a) => { for (let k = 0; k < 4; k++) w[k] *= 1 - a; if (i >= 0) w[i] += a; };
  const LEAVES = /Leaves|Flowers|Grass/, OURS = /^Leaves_(NormalTree|Pine|Bush)$/;
  const steep = (x, z) => Math.hypot(field(x + 2, z) - field(x - 2, z), field(x, z + 2) - field(x, z - 2)) / 4;
  const dummy = new THREE.Object3D();
  const instanced = (geo, mat, pts, size, cast = true, colorFn) => {
    if (!pts.length) return null;
    const mesh = new THREE.InstancedMesh(geo, mat, pts.length); own(mesh);
    let half = 0; if (cast) { geo.computeBoundingBox(); const b = geo.boundingBox; half = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2; }
    pts.forEach(([x, y, z], i) => { const s = size(); if (half) shadeUnder(x, y, z, half * Math.max(s[0], s[2]), 0.55); dummy.position.set(x, y, z); dummy.rotation.set(0, R() * 6.283, 0); dummy.scale.set(s[0], s[1], s[2]); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); if (colorFn) mesh.setColorAt(i, colorFn()); });
    mesh.castShadow = cast; mesh.receiveShadow = true; scene.add(mesh); return mesh;
  };
  const tree = (trunkH, blobs, seed, leaf = ['#24401a', '#5d8a32'], bark = '#4f3b2a') => {
    const trunk = plain(new THREE.CylinderGeometry(0.2, 0.36, trunkH, 7)); trunk.translate(0, trunkH / 2, 0); tint(trunk, (cc) => cc.copy(C(bark)));
    const leaves = mergeGeometries(blobs.map(([r, x, y, z], k) => { const b = lump(r, seed + k); b.translate(x, y, z); return b; })); leaves.computeBoundingBox(); const b = leaves.boundingBox;
    tint(leaves, (cc, x, y) => cc.copy(C(leaf[0])).lerp(C(leaf[1]), smooth(b.min.y, b.max.y, y) * 0.9 + (hash(x * 3, y * 3) - 0.5) * 0.12));
    return own(mergeGeometries([trunk, leaves]));
  };
  const BROAD = [[2.2, 0, 4.6, 0], [1.8, 1.7, 4.2, 0.4], [1.7, -1.6, 4.3, -0.3], [1.6, 0.3, 4.1, 1.6], [1.6, -0.2, 4.2, -1.6], [1.5, 0.4, 5.9, 0.2]];
  const TALL = [[1.7, 0, 4.6, 0], [1.6, 0.4, 6, 0.2], [1.35, -0.3, 7.3, 0], [1.1, 0.1, 8.4, 0.1]];
  function forest(n, ok, leaf, bark, tintTo = ['#d8e6a0', '#a6c28a']) {
    if (!n) return;
    const mat = windMat({ vertexColors: true, roughness: 0.82 }), tt = () => C('#ffffff').lerp(C(R() < 0.5 ? tintTo[0] : tintTo[1]), R() * 0.5);
    instanced(tree(3.4, BROAD, 1, leaf, bark), mat, scatter(Math.round(n * 0.6), n * 8, ok), () => { const s = 0.85 + R() * 0.75; return [s, s * (0.9 + R() * 0.25), s]; }, true, tt);
    instanced(tree(3.8, TALL, 9, leaf, bark), mat, scatter(Math.round(n * 0.4), n * 8, ok), () => { const s = 0.8 + R() * 0.6; return [s, s * (0.95 + R() * 0.3), s]; }, true, tt);
  }
  // a rock's height, given the ground under its middle (y, less any sink): lowered to the lowest ground under its
  // footprint (radius r), so on a slope its downhill side meets the ground instead of hanging over it
  const seatY = (x, z, y, r) => { const g0 = field(x, z); let lo = g0; for (let a = 0; a < 8; a++) lo = Math.min(lo, field(x + Math.cos(a * 0.785) * r, z + Math.sin(a * 0.785) * r)); return y - (g0 - lo); };
  // rocks lie where the ground is no steeper than this (on a cliff a rock only hangs off the face)
  const ROCK_STEEP = 0.5;
  function boulders(n, ok, lo = '#6e6860', hi = '#9a948a', sink = 0.3) {
    const geo = own(tint(lump(1, 40, 0.65, 0.9, 2), (cc, x, y) => cc.copy(C(lo)).lerp(C(hi), smooth(-0.6, 0.7, y) * 0.8)));
    instanced(geo, own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })), scatter(n, n * 14, ok).map(([x, y, z]) => [x, seatY(x, z, y - sink, 3), z]),
      () => { const s = 0.4 + Math.pow(R(), 2.4) * 3.2; return [s * (0.8 + R() * 0.5), s * (0.6 + R() * 0.4), s * (0.8 + R() * 0.5)]; });
  }
  function grass(n, ok, hue = [78, 102], tintC = '#d9e4b0', lit = 24, unseen = false) {
    const blades = canvasTexture(128, (d) => d.fill(0), true), cx = blades.image.getContext('2d'); cx.clearRect(0, 0, 128, 128);
    for (let k = 0; k < 22; k++) { const x0 = 10 + R() * 108, w = 2 + R() * 3, top = 8 + R() * 60, bend = (R() - 0.5) * 26;
      cx.fillStyle = `hsl(${hue[0] + R() * (hue[1] - hue[0])}, ${38 + R() * 20}%, ${lit + R() * 22}%)`;
      cx.beginPath(); cx.moveTo(x0 - w, 128); cx.quadraticCurveTo(x0 + bend * 0.4, (128 + top) / 2, x0 + bend, top); cx.quadraticCurveTo(x0 + bend * 0.4 + w * 0.3, (128 + top) / 2, x0 + w, 128); cx.fill(); }
    blades.wrapS = blades.wrapT = THREE.ClampToEdgeWrapping; blades.needsUpdate = true; own(blades);
    const tuft = own(mergeGeometries([0, 1, 2].map((k) => { const q = new THREE.PlaneGeometry(1.2, 0.9); q.translate(0, 0.45, 0); q.rotateY((k * Math.PI) / 3); return q; })));
    { const nn = tuft.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0); }
    const im = instanced(tuft, windMat({ map: blades, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, color: C(tintC) }, 0.16, 0.1), scatter(n, n * 12, ok), () => { const s = 0.7 + R() * 0.8; return [s, s * (0.7 + R() * 0.6), s]; }, false);
    if (unseen && im) { scene.remove(im); im.dispose(); }
  }
  // ---- modelled plants and rocks (CC0, Quaternius "Stylized Nature MegaKit" via Poly Pizza, in models/) ----
  // `beds` = [{ names, pts: [[x, y, z]...], size: () => scale, cast, tint, far }]: every place gets one of the
  // bed's models. Places are chosen now (so the world is the same each visit); the models arrive a moment later.
  // What is behind the camera, or too far off to be seen, is not drawn. Materials of the same
  // name (bark, leaves, grass, rock) are shared between models; leaves are cut out, not blended, and sway.
  // A bed with `far` (the trees) is drawn in full only near the camera, and further off as a picture of itself on two
  // crossed cards and one lying level (models/tex/trees_far.webp): a full wood is millions of vertices.
  const FARPICS = { tree1: [0, 7.21, 0.62], tree2: [1, 10.06, 0.62], tree3: [2, 8.99, 0.62], tree4: [3, 8.83, 0.6], pine1: [4, 12.26, 0.3], pine2: [5, 7.02, 0.3], tree_banana: [6, 5.08, 0.62], tree_banana2: [6, 5.08, 0.62], tree_bamboo: [7, 10.3, 0.72], tree_bamboo2: [7, 10.3, 0.72] };
  const farGeo = {}; let farTex = null; // (each: its place in the picture, how many metres the picture is across, where the level card lies)
  const farCard = (n) => { const [i, S, up] = FARPICS[n], key = i; return farGeo[key] ??= (() => {
    const card = (v0, make) => { const q = new THREE.PlaneGeometry(S, S), u = q.attributes.uv; for (let k = 0; k < 4; k++) u.setXY(k, (i + 0.004 + u.getX(k) * 0.992) / 8, v0 + (0.004 + u.getY(k) * 0.992) / 2); make(q); return q; };
    const g = own(mergeGeometries([card(0.5, (q) => q.translate(0, S / 2 - 0.05, 0)), card(0.5, (q) => { q.rotateY(Math.PI / 2); q.translate(0, S / 2 - 0.05, 0); }), card(0, (q) => { q.rotateX(-Math.PI / 2); q.translate(0, S * up, 0); })]));
    const nn = g.attributes.normal; for (let k = 0; k < nn.count; k++) nn.setXYZ(k, 0, 1, 0); return g; })(); };
  // (a leaf's picture seen small loses its edges to the clear round it, and the crown would thin away: its cover is kept up)
  const COVER = (w, h) => `{ vec2 px = dFdx(vMapUv) * vec2(${w}., ${h}.), py = dFdy(vMapUv) * vec2(${w}., ${h}.); diffuseColor.a *= 1. + max(0., .5 * log2(max(dot(px, px), dot(py, py)))) * .13; }\n#include <alphatest_fragment>`;
  const GREY = '#include <map_fragment>\n          diffuseColor.rgb = vec3(dot(diffuseColor.rgb, vec3(.3, .59, .11))) * 2.2;', ONEFACE = '#include <normal_fragment_begin>\n          normal *= faceDirection;';
  const farMats = {}, farMatOf = (grey) => farMats[grey] ??= (() => {
    farTex ??= own(new THREE.TextureLoader().load('models/tex/trees_far.webp', (x) => { x.anisotropy = 2; })); farTex.colorSpace = THREE.SRGBColorSpace;
    const m = own(new THREE.MeshStandardMaterial({ map: farTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 }));
    m.onBeforeCompile = (sh) => { dull(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', COVER(2048, 512)).replace('#include <normal_fragment_begin>', ONEFACE); if (grey) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', GREY); };
    m.customProgramCacheKey = () => 'farpic' + (grey ? 'grey' : ''); return m; })();
  const WIND = { Bark_Banana: [0.04, 1.4], Leaves_Banana: [0.04, 1.4], Bark_Bamboo: [0.05, 1.6], Leaves_Bamboo: [0.05, 1.6], Bark_NormalTree: [0.045, 2.4], Leaves_NormalTree: [0.045, 2.4], Leaves_Pine: [0.03, 2.4], Bark_TwistedTree: [0.02, 4], Leaves_TwistedTree: [0.02, 4], Leaves: [0.1, 0.2], Flowers: [0.1, 0.2], Grass: [0.14, 0.1] };
  const NEAR = low ? 110 : 170, CLOSE = low ? 30 : 45;
  let gone = false; const lods = [], lod = (all) => lods.forEach((f) => f(all)); own({ dispose: () => { gone = true; } });
  // the ruins' platforms (standHeight) and the ruins themselves, with their relics (ruinSite below)
  const platforms = [], ruins = [];
  // the things to be found (Bhurloka): { id, set, x, y, z, night } (lokaWorld draws them; live.js keeps what is found)
  const finds = [];
  // where the vehicles wait (vehicles.js), what a boat may not sail through, the village's houses and its cows' places
  const sacred = []; // where no monster comes (skysea.js): the Ocean of Milk
  const moorings = [], reefs = [], houses = [], pens = [];
  // the ground as a creature, a cart or a wheel finds it: the land or a bridge, and whatever low thing is on it (a floor,
  // a step, a ruin's plinth); what stands higher than that is a wall to go round, never ground to be set on top of
  const footing = (x, z) => { const b = stand ? stand(x, z) : field(x, z); let h = b, wall = false;
    for (const p of platforms) { const dx = x - p.x, dz = z - p.z; if (Math.abs(dx * p.c - dz * p.s) < p.hw && Math.abs(dx * p.s + dz * p.c) < p.hd) { if (p.top <= b + 1.3) h = Math.max(h, p.top); else wall = true; } } return { h, wall }; };
  // the house a point is under the roof of: its room, or its veranda (z from 2.8, on the side of the door)
  const houseAt = (x, z, hw = 4.3) => houses.find((q) => { const dx = x - q.x, dz = z - q.z, w = dx * q.s + dz * q.c; return Math.abs(dx * q.c - dz * q.s) < hw && w > -3.2 && w < 5.4; });
  let lifted = null; // the house whose roof is off
  const ledgeAt = (x, z) => { let h = -Infinity; for (const p of platforms) { const dx = x - p.x, dz = z - p.z, u = dx * p.c - dz * p.s, v = dx * p.s + dz * p.c; if (Math.abs(u) < p.hw && Math.abs(v) < p.hd) h = Math.max(h, p.top); } return h; };
  // a ruin at (x, z), turned ry: the Sculta model, the platforms it gives (in its own frame: x, z, half-width,
  // half-depth, top) and where its relic lies (its own frame, and the height above its ground)
  function ruinSite(kind, x, z, ry, parts, tops, relic) {
    // seated on the lowest ground under it, so no side stands off a slope in the air
    let low = field(x, z); for (let a = 0; a < 8; a++) for (const d of [3.5, 7]) low = Math.min(low, field(x + Math.sin(a * 0.785) * d, z + Math.cos(a * 0.785) * d));
    const g = new THREE.Group(), y = low - 0.15; g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    parts.forEach(([name, part, px, pz, pry, s]) => arch(g, name, null, { part, places: [{ x: px, z: pz, ry: pry, sx: s, sy: s, sz: s }] }));
    const c = Math.cos(ry), s = Math.sin(ry), to = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    tops.forEach(([lx, lz, hw, hd, top]) => { const [wx, wz] = to(lx, lz); platforms.push({ x: wx, z: wz, c, s, hw, hd, top: y + top }); });
    const [rx, rz] = to(relic[0], relic[1]); ruins.push({ kind, x, z, relic: { x: rx, z: rz, y: y + relic[2] } });
  }
  // a Sculta model (arch.js) in a group, in place of the simple shapes drawn into `simple`; the world counts it as
  // still arriving until it stands, and draws its shadows again then
  const arch = (g, name, simple, opts = {}) => { loading++; return archIn(g, name, simple, { own, gone: () => gone, ...opts, done: () => { loading--; if (!gone) staticShadows(); } }); };
  // `grey`: materials (by name) drawn in grey, so each instance's tint gives their colour outright: the golden
  // and jewel-coloured leaves of the heavens and caverns, not green leaves tinted. `skip`: parts left off
  // (Pitriloka's trees stand bare and burnt).
  function modelBeds(beds, fallback, { grey = null, skip = null, rnd = R, moss = false, yard = false } = {}) {
    const names = [...new Set(beds.flatMap((b) => (b.unseen ? [] : b.names)))];
    // choose every instance's model, turn, scale and tint now, from the world's own random sequence
    const put = {}; names.forEach((n) => { put[n] = []; });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), white = C('#ffffff');
    const at = (p, s) => m4.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e.set(0, p.ry, 0)), sc.setScalar(s)).clone();
    beds.forEach((b) => { b.entries = []; b.pts.forEach(([x, y, z, turn]) => {
      const name = b.names[Math.floor(rnd() * b.names.length)], p = { name, x, y, z, s: b.size(), ry: rnd() * 6.283, c: b.tint ? b.tint() : null, cast: b.cast }; if (turn != null) p.ry = turn;
      if (b.unseen) return;
      if ((inYard(x, z) && !yard) || inCave(x, z) || inGlade(x, z)) return; // (the village's own ground is kept clear; dropped only after its draws, so nothing else moves)
      if (b.seat) p.y = seatY(x, z, y, b.seat * p.s);
      p.m = at(p, p.s);
      // how far off it is drawn at all: a tree always, a stone by its size, the undergrowth for a hundred steps or so
      p.reach = /tree|pine|twisted/.test(name) ? 1e9 : (/rock/.test(name) ? 90 + 190 * p.s : /bush|plant_big/.test(name) ? 150 : 95) * (low ? 0.75 : 1);
      put[name].push(p); b.entries.push(p);
    }); });
    loading++;
    return import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => {
      const L = new GLTFLoader();
      return Promise.all(names.map((n) => L.loadAsync(`models/${n}.glb`).then((g) => [n, g])));
    }).then((loaded) => {
      if (gone) return;
      const mats = {};
      const shared = (m) => {
        // (the kit's vertex colours are baked shading; a model without them must not share a material that reads them)
        const key = m.name + (m.vertexColors ? '+vc' : '');
        if (mats[key]) { m.dispose(); return mats[key]; }
        if (m.transparent) { m.transparent = false; m.alphaTest = 0.45; m.depthWrite = true; m.side = THREE.DoubleSide; }
        m.roughness = 0.88; m.metalness = 0;
        const w = WIND[m.name], gr = !!grey?.test(m.name), ms = moss && m.name === 'Rocks';
        m.onBeforeCompile = (sh) => {
          dull(sh);
          if (ms) mossy(sh);
          if (w) {
            sh.uniforms.uTime = time;
            sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
              #ifdef USE_INSTANCING
                vec3 ip = vec3(instanceMatrix[3]);
              #else
                vec3 ip = vec3(0.);
              #endif
              float sway = max(0., position.y - ${w[1].toFixed(2)}) * ${w[0].toFixed(3)};
              transformed.x += sin(uTime * 1.3 + ip.x * .27 + ip.z * .19) * sway;
              transformed.z += cos(uTime * 1.07 + ip.z * .31) * sway * .6;`);
          }
          // the texture's light and shade only; the instance colour, applied next, is the colour
          if (gr) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n          diffuseColor.rgb = vec3(dot(diffuseColor.rgb, vec3(.3, .59, .11))) * 2.2;');
          if (OURS.test(m.name)) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', ONEFACE).replace('#include <alphatest_fragment>', COVER(2048, 1024));
          // a tree's bark and leaves thin away, dithered, as the camera comes within a few steps of them: the walk's
          // close camera (over the shoulder) looks through a trunk or a canopy rather than into it
          if (/^(Bark_|Leaves_)/.test(m.name)) sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
          { float dc = length(vViewPosition); if (dc < 5.5) { float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); if (n > (dc - 2.2) / 3.3) discard; } }`);
        };
        // the same code with other numbers is another program
        m.customProgramCacheKey = () => 'dull' + (/^(Bark_|Leaves_)/.test(m.name) ? 'thin' : '') + (w ? 'sway' + w.join() : '') + (OURS.test(m.name) ? 'cover' : '') + (gr ? 'grey' : '') + (ms ? 'moss' : '');
        [m.map, m.normalMap].forEach((t) => t && own(t)); own(m);
        return (mats[key] = m);
      };
      // every plant and rock is drawn by one pass (lod, below), run again as the camera moves or turns: only what is in
      // the view (with a margin, so turning never shows a gap) and near enough to matter is drawn. Close up in full; a
      // little way off, bark and rock from a simplified copy and leaves with half their number, each a little larger;
      // a tree far off as its stand-in, and beyond that as a simpler one still
      const kinds = {};
      for (const [n, g] of loaded) {
        g.scene.updateMatrixWorld(true);
        const parts = []; g.scene.traverse((o) => { if (!o.isMesh) return;
          if (skip?.test(o.material.name)) { o.material.dispose(); return; }
          parts.push({ geo: own(o.geometry.clone().applyMatrix4(o.matrixWorld)), mat: shared(o.material) }); });
        g.scene.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
        { // the ground under each that casts a shadow, shaded (a tree's canopy lets more of the sky through than a rock)
          const b = new THREE.Box3(); parts.forEach(({ geo }) => { geo.computeBoundingBox(); b.union(geo.boundingBox); });
          const half = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2, k = /tree|pine|twisted/.test(n) ? 0.42 : /rock/.test(n) ? 0.6 : 0.3;
          if (put[n][0]?.cast || /bush|plant_big/.test(n)) for (const p of put[n]) shadeUnder(p.x, p.y, p.z, half * p.s, k);
        }
        const cast = !!put[n][0]?.cast, tinted = put[n].some((p) => p.c);
        const inst = (geo, mat) => { const im = own(new THREE.InstancedMesh(geo, mat, Math.max(1, put[n].length))); im.count = 0; im.frustumCulled = im.visible = false; im.castShadow = cast; im.receiveShadow = true; if (tinted) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(put[n].length * 3).fill(1), 3); scene.add(im); return im; };
        kinds[n] = parts.map(({ geo, mat }) => { const leaf = LEAVES.test(mat.name), few = /Banana/.test(mat.name) ? null : /Bark_Bamboo/.test(mat.name) ? thin(geo, 1) : leaf ? thin(geo) : /^Bark_|Rocks/.test(mat.name) ? cluster(geo, /Rocks/.test(mat.name) ? 0.3 : 0.25) : null; if (few) own(few); const from = leaf ? CLOSE * 1.4 : CLOSE; return { im: inst(geo, mat), mid: few ? inst(few, mat) : null, d2: from * from }; });
      }
      const farOf = {}; for (const b of beds) if (b.far) for (const p of b.entries) if (FARPICS[p.name]) (farOf[p.name] ??= []).push(p);
      for (const n in farOf) { const N = farOf[n].length, im = own(new THREE.InstancedMesh(farCard(n), farMatOf(!!grey), N)); im.count = 0; im.frustumCulled = im.visible = false; im.castShadow = false; im.receiveShadow = false; im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3); scene.add(im); farOf[n] = im; }
      const every = [...Object.values(kinds).flat().flatMap((p) => (p.mid ? [p.im, p.mid] : [p.im])), ...Object.values(farOf)];
      // one more of these, here (k: drawn smaller, as it comes to the edge of what is drawn)
      const set = (im, m, c, k = 1) => { const i = im.count++, A = im.instanceMatrix.array, o = i * 16; m.toArray(A, o); if (k < 1) for (let j = 0; j < 11; j++) A[o + j] *= k; if (im.instanceColor) { if (c) c.toArray(im.instanceColor.array, i * 3); else im.instanceColor.array.fill(1, i * 3, i * 3 + 3); } };
      const last = new THREE.Vector3(1e9, 0, 0), dir = new THREE.Vector3(); let full = false, yaw = 9, wide0 = false;
      lods.push((all = false) => {
        const cam = camera.position; camera.getWorldDirection(dir);
        const h = Math.atan2(dir.x, dir.z), wide = Math.abs(dir.y) > 0.55, turned = Math.abs(Math.atan2(Math.sin(h - yaw), Math.cos(h - yaw)));
        if (!all && !full && wide === wide0 && (wide || turned < 0.14) && Math.hypot(cam.x - last.x, cam.z - last.z) < 6) return;
        last.copy(cam); full = all; yaw = h; wide0 = wide;
        // (looking steeply up or down, the view reaches all round: nothing is left out by its direction)
        const half = Math.atan(Math.tan(camera.fov * 0.00873) * camera.aspect) + 0.3, cone = all || wide || half > 1.5 ? -2 : Math.cos(half), hx = Math.sin(h), hz = Math.cos(h), N2 = NEAR * NEAR;
        for (const im of every) im.count = 0;
        for (const b of beds) for (const p of b.entries) {
          const dx = p.x - cam.x, dz = p.z - cam.z, d2 = dx * dx + dz * dz;
          let k = 1;
          if (!all) {
            if (d2 > 900 && dx * hx + dz * hz < cone * Math.sqrt(d2)) continue;
            if (b.far && d2 > N2 && farOf[p.name]) { set(farOf[p.name], p.m, p.c); continue; }
            if (p.reach < 1e8) { const d = Math.sqrt(d2); if (d > p.reach) continue; k = Math.min(1, (p.reach - d) / (p.reach * 0.3) + 0.12); }
          }
          for (const q of kinds[p.name]) set(!all && q.mid && d2 > q.d2 ? q.mid : q.im, p.m, p.c, k);
        }
        for (const im of every) { im.visible = im.count > 0; if (!im.visible) continue; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
      });
      staticShadows(); // the trees and rocks now cast their shadows too (drawn with every tree in full)
    }).catch((err) => { console.warn('Models did not load; drawing simple ones instead.', err); if (!gone) { fallback(); staticShadows(); } }).finally(() => { loading--; });
  }
  // moss on the rocks (Bhurloka): over what faces the sky, in patches, thickest low down where the ground is damp
  function mossy(sh) {
    sh.vertexShader = 'varying vec3 vMossW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      #ifdef USE_INSTANCING
        vMossW = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
      #else
        vMossW = (modelMatrix * vec4(transformed, 1.)).xyz;
      #endif`);
    sh.fragmentShader = `varying vec3 vMossW;
      float mhH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float mhN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mhH(i), mhH(i + vec2(1, 0)), f.x), mix(mhH(i + vec2(0, 1)), mhH(i + vec2(1, 1)), f.x), f.y); }
` + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec3 nw = normalize((vec4(normal, 0.) * viewMatrix).xyz);
        float n1 = mhN(vMossW.xz * 1.3 + vMossW.y * .7) * .6 + mhN(vMossW.xz * 4.1 - vMossW.y * 2.) * .4;
        float m = smoothstep(.35, .8, nw.y + (n1 - .5) * .8) * smoothstep(.42, .62, n1);
        vec3 mc = mix(vec3(.13, .22, .06), vec3(.3, .38, .1), mhN(vMossW.xz * 9.));
        diffuseColor.rgb = mix(diffuseColor.rgb, mc, m * .88);
      }`);
  }
  // wildflowers (Bhurloka): little clumps of daisies, of purple and of yellow, each colour its own few thousand
  // crossed cards, swaying with the grass. Their places come from their own random sequence (rnd), so nothing
  // else in the world moves
  function wildflowers(n, ok, rnd) {
    const KINDS = [['#f6f3ea', '#f2c94c'], ['#9a6ad6', '#f4e3a0'], ['#f2c230', '#c06a1a']];
    const card = own(mergeGeometries([0, 1].map((k) => { const q = new THREE.PlaneGeometry(1.0, 0.65); q.translate(0, 0.32, 0); q.rotateY((k * Math.PI) / 2 + 0.4); return q; })));
    { const nn = card.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0); }
    const dummy = new THREE.Object3D();
    KINDS.forEach(([petal, eye], ki) => {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 352; const c = cv.getContext('2d'), q = rng(31 + ki); c.scale(4, 4); c.lineCap = 'round';
      for (let k = 0; k < 9; k++) {
        const x = 10 + q() * 108, top = 10 + q() * 44, bend = (q() - 0.5) * 14;
        c.strokeStyle = `hsl(${88 + q() * 22}, 42%, ${36 + q() * 14}%)`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, 88); c.quadraticCurveTo(x + bend * 0.3, (88 + top) / 2, x + bend, top); c.stroke();
        for (const [dx, dy, a] of [[4, 72, -0.5], [-4, 64, 3.6], [3, 80, -0.9]]) { c.fillStyle = `hsl(${92 + dx * 2}, 42%, ${36 + dy * 0.08}%)`; c.beginPath(); c.ellipse(x + bend * 0.2 + dx, dy, 5.5, 1.7, a, 0, 6.283); c.fill(); }
        const r = 4 + q() * 3, hx = x + bend, hy = top;
        for (let p = 0; p < 6; p++) { const a = p * 1.047 + q() * 0.3, px = hx + Math.cos(a) * r * 0.7, py = hy + Math.sin(a) * r * 0.5, gr = c.createRadialGradient(hx, hy, 0, hx, hy, r * 1.3); gr.addColorStop(0, eye); gr.addColorStop(0.45, petal); gr.addColorStop(1, petal); c.fillStyle = gr; c.beginPath(); c.ellipse(px, py, r * 0.58, r * 0.31, Math.atan2(py - hy, px - hx), 0, 6.283); c.fill(); c.strokeStyle = 'rgba(90,50,70,.22)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(hx, hy); c.lineTo(px, py); c.stroke(); }
        c.fillStyle = eye; c.beginPath(); c.arc(hx, hy, r * 0.32, 0, 6.283); c.fill();
      }
      const tex = own(cutout(cv));
      const mat = windMat({ map: tex, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.9 }, 0.2, 0.05, [512, 352]);
      const pts = []; for (let k = 0; k < n * 30 && pts.length < n; k++) { const x = O.x + (rnd() - 0.5) * SPREAD, z = O.y + (rnd() - 0.5) * SPREAD, h = field(x, z); if (!inCave(x, z) && ok(x, z, h, ki)) pts.push([x, h, z]); }
      if (!pts.length) return;
      const im = own(new THREE.InstancedMesh(card, mat, pts.length));
      pts.forEach(([x, y, z], i) => { const s = 0.7 + rnd() * 0.7; blooms.push([x, y + s * 0.42, z]); dummy.position.set(x, y - 0.02, z); dummy.rotation.set(0, rnd() * 6.283, 0); dummy.scale.set(s, s * (0.8 + rnd() * 0.5), s); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
      im.castShadow = false; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im);
    });
  }
  // glowing crystals: six-sided points growing out of one root, each its own length and lean; clear at the tips, dark at the
  // foot, a little light of their own within. In the caverns they are the jewels of the serpents' worlds: ruby, emerald,
  // sapphire, topaz, and the world's own colour (SB 5.24.9-12)
  const crystalGeo = (n, seed, spread = 1) => { const q = rng(seed), parts = []; for (let k = 0; k < n; k++) {
    const r = 0.16 + q() * 0.2, h = (k ? 0.8 + q() * 1.5 : 2.9), g = new THREE.CylinderGeometry(r * 0.86, r, h, 6, 3).toNonIndexed(), tip = new THREE.ConeGeometry(r * 0.86, r * (1.6 + q()), 6, 1).toNonIndexed(); tip.computeBoundingBox(); tip.translate(0, h - tip.boundingBox.min.y, 0); g.translate(0, h / 2, 0);
    const c = mergeGeometries([g, tip]); c.translate(0, -0.35, 0); const lean = k ? 0.25 + q() * 0.65 : 0.06, a = k * 2.4 + q(); c.rotateZ(-lean); c.rotateY(a); c.translate(Math.cos(a) * 0.26 * spread, 0, -Math.sin(a) * 0.26 * spread); parts.push(c); }
    const m = mergeGeometries(parts); parts.forEach((p) => p.dispose()); m.deleteAttribute('uv'); m.computeVertexNormals();
    const p = m.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 3) { const f = 0.82 + q() * 0.36; for (let j = i; j < i + 3; j++) c.fill((0.3 + 0.75 * smooth(-0.1, 2.6, p.getY(j))) * f, j * 3, j * 3 + 3); } m.setAttribute('color', new THREE.BufferAttribute(c, 3)); return m; };
  const crystalMat = (color, own1 = 0.35) => { const m = own(new THREE.MeshStandardMaterial({ color: C('#ffffff'), vertexColors: true, roughness: 0.14, metalness: 0.05, flatShading: true })); m.onBeforeCompile = (sh) => { sh.uniforms.uOwn = { value: own1 }; sh.fragmentShader = 'uniform float uOwn;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float fr = pow(clamp(1. - abs(dot(normalize(vViewPosition), normal)), 0., 1.), 2.); totalEmissiveRadiance += diffuseColor.rgb * (uOwn * (.35 + 1.1 * fr)) + vec3(fr * .10); }`); }; m.customProgramCacheKey = () => 'crystal'; return m; };
  const JEWELS = ['#e0364a', '#2fbf6a', '#3f7de8', '#f0a83a', '#a45ae6'];
  function crystals(n, ok, color, jewels = false) {
    instanced(own(crystalGeo(8, 41)), crystalMat(color), scatter(n, n * 14, ok), () => { const s = 0.4 + Math.pow(R(), 2) * 1.7; return [s, s, s]; }, false, () => { const k = R(); return jewels && k < 0.6 ? C(JEWELS[Math.floor(k / 0.12)]).lerp(C(color), 0.15) : C('#ffffff').lerp(C(color), 0.5 + 0.5 * k); });
  }
  // the way through a cavern: flagstones between kerbs of gold, small lamps on either hand, and jewels strewn beside it
  function paved(curve, glow) {
    const t = own(new THREE.TextureLoader().load('img/stone/flagstone.webp')), n = own(new THREE.TextureLoader().load('img/stone/flagstone_n.webp')); t.colorSpace = THREE.SRGBColorSpace; for (const q of [t, n]) { q.wrapS = q.wrapT = THREE.RepeatWrapping; q.anisotropy = 8; }
    causeway(curve, own(new THREE.MeshStandardMaterial({ color: C('#d8c6b4').lerp(C(glow), 0.12), map: t, normalMap: n, roughness: 0.75 })), 4.2, 0.07);
    causeway({ getPointAt: (k) => curve.getPointAt(k), getTangentAt: (k) => curve.getTangentAt(k), getLength: () => curve.getLength() }, own(new THREE.MeshStandardMaterial({ color: C('#d9a441'), metalness: 0.35, roughness: 0.4, emissive: C('#7a4a10'), emissiveIntensity: 0.35, normalMap: n })), 4.7, 0.045);
    const q = rng(515), L = curve.getLength(), places = [], strewn = [];
    for (let d = 7, k = 0; d < L - 4; d += 11, k++) { const p = curve.getPointAt(d / L), e = curve.getTangentAt(d / L), l = Math.hypot(e.x, e.z) || 1, s = k % 2 ? 1 : -1, x = p.x - (e.z / l) * s * 3.1, z = p.z + (e.x / l) * s * 3.1; if (stationD(x, z) > 6) places.push({ x, y: shape(x, z) - 0.03, z }); }
    const g = new THREE.Group(); scene.add(g); arch(g, 'vaikuntha_kit', null, { part: 'lamp', places: places.map((p) => ({ ...p, sx: 0.72, sy: 0.72, sz: 0.72 })) });
    const flames = places.map((p, k) => { const h = halo(k % 3 ? '#ffd08a' : glow, 1.7, 0.8); h.position.set(p.x, p.y + 2.05, p.z); g.add(h); return h; }); anims.push((tt) => flames.forEach((h, k) => h.scale.setScalar(1.7 * (1 + 0.06 * Math.sin(tt * 6 + k * 1.9)))));
    for (let k = 0; k < (low ? 160 : 420); k++) { const p = curve.getPointAt(q()), a = q() * 6.283, r = 2.7 + Math.pow(q(), 1.6) * 13, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, h = shape(x, z); if (h > waterLevel + 0.3 && pathD(x, z) > 2.6) strewn.push([x, h, z]); }
    const im = own(new THREE.InstancedMesh(own(new THREE.IcosahedronGeometry(1, 0)), crystalMatPlain(), strewn.length)); strewn.forEach(([x, y, z], i) => { const s = 0.05 + Math.pow(q(), 3) * 0.16; dummy.position.set(x, y + s * 0.5, z); dummy.rotation.set(q() * 6, q() * 6, 0); dummy.scale.set(s, s * 0.8, s); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); im.setColorAt(i, C(JEWELS[Math.floor(q() * 5)])); }); im.computeBoundingSphere(); scene.add(im);
  }
  const crystalMatPlain = () => { const m = crystalMat('#ffffff', 0.45); m.vertexColors = false; m.customProgramCacheKey = () => 'jewel'; return m; };
  // the gate, the crystal and the tree of the higher and the lower worlds, in place of the plain ones (lokaWorld.js)
  function wonder(s, g, where) {
    const wall = (x, z, hw, hd, top) => { const c = Math.cos(g.rotation.y), n = Math.sin(g.rotation.y); platforms.push({ x: g.position.x + x * c + z * n, z: g.position.z - x * n + z * c, c, s: n, hw, hd, top: g.position.y + top }); };
    if (s.kind === 'gate') {
      const up = where === 'heaven'; arch(g, up ? 'vaikuntha_kit' : 'torana', null, up ? { part: 'gate', tint: C(s.color).lerp(C('#ffffff'), 0.75) } : { age: 'temple' });
      for (const x of up ? [-6.4, 6.4] : [-5.9, 5.9]) { wall(x, 0, 1, 1, 9); const f = halo(s.color, 3, 0.7); f.position.set(x * 0.8, 3.4, 1.3); g.add(f); }
      const p = halo(s.color, 10, 0.3); p.position.y = 5; g.add(p); return { look: 6.5, dist: 27, height: 2 };
    }
    if (s.kind !== 'landmark') return null;
    if (s.variant % 3 === 0) {
      for (const [r, h, y] of [[4.6, 0.5, 0.25], [3.8, 0.5, 0.75]]) { const o = mesh(new THREE.CylinderGeometry(r - 0.15, r, h, 8), stone); o.position.y = y; g.add(o); }
      arch(g, 'story_kit', null, { part: 'lotus_seat', places: [{ y: 1.05, sx: 3.1, sy: 2.2, sz: 3.1 }] });
      const c = new THREE.Mesh(own(crystalGeo(11, 97, 1.6)), crystalMat(s.color, 0.55)); c.material.color.copy(C(s.color)).lerp(C('#ffffff'), 0.15); c.scale.set(2.3, 2.3, 2.3); c.position.y = 2.2; g.add(c);
      const h = halo(s.color, 11, 0.4); h.position.y = 6; g.add(h); anims.push((t) => { h.material.opacity = 0.36 + 0.08 * Math.sin(t * 1.3); }); wall(0, 0, 4, 4, 8);
      return { look: 5, dist: 19, height: 2, r: 5 };
    }
    // (a wish-granting tree, its flowers alight)
    arch(g, 'vaikuntha_garden', null, { part: 'kalpa', tint: C(s.color).lerp(C('#ffffff'), 0.6), places: [{ sx: 1.35, sy: 1.35, sz: 1.35 }] }); wall(0, 0, 0.9, 0.9, 6);
    const q = rng(s.pos[1] * 7 + 3), pos = [], n = 90; for (let k = 0; k < n; k++) { const u = q() * 2 - 1, a = q() * 6.283, r = 5 * Math.cbrt(q()), w = Math.sqrt(1 - u * u); pos.push(Math.cos(a) * w * r, 9.5 + u * r * 0.6, Math.sin(a) * w * r); }
    const pg = own(new THREE.BufferGeometry()); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const pts = new THREE.Points(pg, own(new THREE.PointsMaterial({ size: 0.55, map: glowTex, color: C(s.color).lerp(C('#fff0c0'), 0.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); g.add(pts); anims.push((t) => { pts.rotation.y = t * 0.03; pts.position.y = Math.sin(t * 0.5) * 0.15; });
    return { look: 6, dist: 19, height: 2, r: 3 };
  }
  // (soft at the edge, as cloud is: the fainter the more it is seen side on)
  const cloudMat = (color) => { const m = own(new THREE.MeshStandardMaterial({ color: C(color), roughness: 1, emissive: C(color), emissiveIntensity: 0.22, transparent: true, depthWrite: false })); m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '{ float nv = abs(dot(normalize(vViewPosition), normalize(vNormal))); diffuseColor.a *= smoothstep(.04, .62, nv) * .96; }\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'cloud'; return m; };
  const cloudLumps = (n, ok, color, size) => instanced(own(lump(1, 77, 0.6, 0.6, 3)), cloudMat(color),
    scatter(n, n * 16, ok, 1100), () => { const s = size(); return [s * (1 + R() * 0.6), s * (0.6 + R() * 0.4), s * (1 + R() * 0.6)]; }, true);

  // ---- architecture shared by all kinds ----
  const mesh = (geo, mat) => { const m = new THREE.Mesh(own(geo), mat); m.castShadow = m.receiveShadow = true; return m; };
  const kalasha = (g, y, s = 1, x = 0, z = 0) => { const pot = mesh(new THREE.SphereGeometry(0.55 * s, 20, 14), gold); pot.position.set(x, y, z); pot.scale.y = 0.85; g.add(pot);
    const tip = mesh(new THREE.ConeGeometry(0.22 * s, 0.9 * s, 14), gold); tip.position.set(x, y + 0.8 * s, z); g.add(tip); };
  function temple(g0, stone) {
    // (drawn simply first, then the Nagara temple modelled with Sculta stands in its place: tools/models/temple.sculta)
    const g = new THREE.Group(); g0.add(g); arch(g0, 'temple', g);
    const plinth = mesh(new THREE.BoxGeometry(11, 1.2, 14), stone); plinth.position.set(0, 0.6, 1.5); g.add(plinth);
    const cella = mesh(new THREE.BoxGeometry(6.4, 4.6, 6.4), stone); cella.position.y = 3.5; g.add(cella);
    const door = mesh(new THREE.BoxGeometry(1.6, 2.8, 0.2), gold); door.position.set(0, 2.6, 3.22); g.add(door);
    const pts = []; for (let k = 0; k <= 22; k++) { const t = k / 22; pts.push(new THREE.Vector2((4.4 * Math.pow(1 - t, 0.62) + 0.9) * (k % 2 ? 0.96 : 1.02), t * 12)); }
    const tg = new THREE.LatheGeometry(pts, 4).toNonIndexed(); tg.computeVertexNormals();
    const tower = mesh(tg, stone); tower.position.y = 5.8; tower.rotation.y = Math.PI / 4; g.add(tower);
    const amalaka = mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.7, 24), stone); amalaka.position.y = 18.1; g.add(amalaka);
    kalasha(g, 18.9, 1.1);
    for (const x of [-2.2, 2.2]) for (const z of [5.2, 7.6]) { const pl = mesh(new THREE.CylinderGeometry(0.28, 0.32, 3.4, 12), stone); pl.position.set(x, 2.9, z); g.add(pl); }
    const roof = mesh(new THREE.BoxGeometry(5.6, 0.5, 3.8), stone); roof.position.set(0, 4.85, 6.4); g.add(roof);
    const roofTop = mesh(new THREE.BoxGeometry(4.4, 0.4, 2.8), stone); roofTop.position.set(0, 5.3, 6.4); g.add(roofTop);
    return { look: 8, dist: 30, height: 2, r: 8.2 };
  }
  // a marble causeway laid along the path (the heavens): a ribbon that follows the ground
  function causeway(curve, mat, width = 4.4, lift = 0.14) {
    const N = 600, pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) { const t = i / N, p = curve.getPointAt(t), d = curve.getTangentAt(t), nx = -d.z, nz = d.x, l = Math.hypot(nx, nz) || 1;
      for (const s of [-1, 1]) { const x = p.x + (nx / l) * s * width / 2, z = p.z + (nz / l) * s * width / 2; pos.push(x, shape(x, z) + lift, z); uv.push(s < 0 ? 0 : 1, t * curve.getLength() / width); }
      if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    // the ribbon must face the sky: if its winding came out facing down, turn every triangle over
    if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m);
  }

  let lake = null, shape = () => 0, walkable = () => true, update = () => {}, bloom = null, waterLevel = -99, stone, build = () => {}, station = () => null, shadowsPending = false, stand = null;
  let air = null; // the sunlit air of a world that has one (post.js): its sun, and its mist
  let rishi = null; // his hill (Bhurloka): its middle, how far its top is level, its foot, and the way up it by shares
  const blooms = []; // where the wildflowers' heads are (butterflies.js)
  let grassWho = null; // where the yatri stands, for the grass to lean from (lokaWorld.js sets it)
  let waterFx = null; // its water's shallows, mirror and glitter (water.js; Bhurloka)
  let climate = null; // its climates' shares at a point (Bhurloka; weather.js's CLIMATES)
  let brahmapuri = null; // Brahmapuri's lecterns, where the four Vedas are found (collectibles.js)
  let mountain = null, meruR = null; // Kailasa's ground (Bhurloka), and Meru's girth at a height
  let bounds = null; // the land the map shows: a centre and a radius (Bhurloka; elsewhere the map fits the stations)
  const anims = []; // per-frame animations of station scenes (waterfalls, fire, the Earth rising)
  const staticShadows = () => { aoMap?.flush(); if (renderer.shadowMap.enabled) { renderer.shadowMap.autoUpdate = false; shadowsPending = true; } };
  scene.background = null;

  // =========================================================================================================
  if (kind === 'earth') {
    // Jambudvipa (SB 5.16–17): an island continent ringed by the salt ocean, Meru at its centre on four buttress
    // mountains, four rivers falling from it to the four quarters, mountain ranges between the places of the yatra
    O.set(0, 0); SPREAD = 1080;
    renderer.toneMappingExposure = 0.62;
    // late light: the sun 8° up, where it stands in the photographed sky (Kloppenheim 06). The golden hour: the
    // sky warmed toward the sun and along the horizon, the sun's light gold, the shade cooler and bluer for contrast,
    // the haze warm; and (with a composer: post.js) shafts of sun and mist low in the valleys (air, below)
    const sunDir = sky({ el: 8, az: -1.52, turb: 6, ray: 1.5 });
    scene.fog = new THREE.FogExp2(C('#cdb796'), 0.0014);
    photoSky('bhur', '#cdb796', { dir: sunDir, gold: 1 });
    const sunL = lights({ sunDir, sun: '#ffbc72', sunI: 3.3, sky: '#a3b9e2', hemiI: 0.5, extent: 400, map: low ? 2048 : 4096 });
    const WL = -0.9; waterLevel = WL; bounds = { x: 0, z: 0, r: 545 };
    air = { dir: sunDir, light: sunL, i0: sunL.intensity, mist: { y: WL + 0.9, h: 7, k: 0.002 } };
    // (the sea's sheet and the ground's heights are filled in by build: water.js reads them once the world is made)
    waterFx = { mat: null, mesh: null, level: WL, grid: () => grid, dir: sunDir, light: sunL, i0: sunL.intensity };
    // (the land reaches furthest east and west, where Bhadrashva and Ketumala lie; least north and south, where the
    // yatri lands and where Varaha stands in the sea)
    const coast = (x, z) => { const a = Math.atan2(z, x); return 352 + 150 * Math.pow(Math.abs(Math.cos(a)), 1.6) + Math.sin(a * 3 + 0.7) * 16 + Math.sin(a * 7) * 7 + (fbm(Math.cos(a) * 3 + 9, Math.sin(a) * 3) - 0.5) * 26; };
    // the Alakananda south, the Sita east, the Chakshu west and the Bhadra north (SB 5.17.5–9)
    const RIVERS = [
      (x, z) => (z > 70 ? Math.abs(x - (-0.13 * (z - 70) + Math.sin(z * 0.03) * 6)) : 1e9),
      (x, z) => (x > 70 ? Math.abs(z - (0.1 * (x - 70) + Math.sin(x * 0.03) * 8)) : 1e9),
      (x, z) => (x < -70 ? Math.abs(z - (0.12 * (x + 70) + Math.sin(x * 0.028) * 8)) : 1e9),
      (x, z) => (z < -70 ? Math.abs(x - (0.12 * (-z - 70) + Math.sin(z * 0.031) * 6)) : 1e9),
    ];
    // and a lake in the forest between the places, where a yaksha keeps the water and Gajendra came to bathe (the
    // story game's missions, js/life/sites.js): to the land it is one more river, a round one
    const LAKE = { x: -84, z: 94, r: 15 }; lake = LAKE;
    // the pools of the new stories: Kaliya's in the Yamuna at Vrindavana, and Gaurikund below Kailasa
    const KALIYA = { x: 238, z: 236, r: 9 }, GAURI = { x: -58, z: 140, r: 7 }; // (their banks shelve out some 14 m past r)
    // and the Sarasvati in the dry west: rising in the hills, flowing south-west, and sinking into the sands before
    // it reaches the sea (the bank where Bhrigu's sages sat)
    const SARASVATI = (x, z) => { if (x > -225) return 1e9; const cx = -300 + (z - 100) * 0.3 + Math.sin(z * 0.045) * 7; return Math.abs(x - cx) + Math.max(0, 40 - z, z - 172) * 1.4; };
    // Kailasa, Shiva's mountain, standing alone north of the Himalaya's range, four-faced and white in every season,
    // with Lake Manasa below it (worlds.js: Shiva's shrine is on the path between the two)
    // Its top is level, for the shrine, with white peaks round the back of it; and from the path at its foot a way winds
    // up to the shrine, once and a quarter round the mountain, with room for ten to walk abreast
    const KAIL = { x: 86, z: 96, h: 112, r: 64, flat: 26 }, MANASA = { x: 48, z: 160, r: 9 };
    const CL = (() => { const [fx, fz] = world.stations.find((q) => q.id === 'shiva')?.foot || [18, 140], a0 = Math.atan2(fz - KAIL.z, fx - KAIL.x); return { fx, fz, a0, turn: 7.7, r0: Math.hypot(fx - KAIL.x, fz - KAIL.z), r1: 24 }; })();
    const rise = (k) => 1 + (KAIL.h - 1) * (k - Math.sin(k * 6.2832) * 0.045); // (gentler where it begins and ends)
    // the way at a share k of itself: where, how high, and which way it goes
    const climbTo = (k) => { const a = CL.a0 + CL.turn * k, r = lerp(CL.r0, CL.r1, k); return { x: KAIL.x + Math.cos(a) * r, z: KAIL.z + Math.sin(a) * r, y: rise(k), h: Math.atan2(-Math.sin(a), Math.cos(a)) }; };
    // how far a point is from the way's middle (d), and the way's height there (h)
    const climbAt = (x, z) => { const dx = x - KAIL.x, dz = z - KAIL.z, dk = Math.hypot(dx, dz), out = { d: Math.hypot(x - CL.fx, z - CL.fz), h: 1, dk };
      if (dk < CL.r0 + 20) for (let q = (Math.atan2(dz, dx) - CL.a0 + 12.56637) % 6.28319; q <= CL.turn; q += 6.28319) { const k = q / CL.turn, d = Math.abs(dk - lerp(CL.r0, CL.r1, k)); if (d < out.d) { out.d = d; out.h = rise(k); } }
      return out; };
    const PEAKS = [[-1.1, 40, 34, 13], [-0.16, 38, 56, 14], [0.92, 36, 42, 12]].map(([a, r, up, w]) => ({ x: KAIL.x + Math.cos(a) * r, z: KAIL.z + Math.sin(a) * r, up, w }));
    // the rishi's hill, above the village and the sea: his fire burns on its level top (js/life/sites.js), and one way winds
    // up to it from beside the path, not quite once round (as Kailasa's does: climbTo, climbAt)
    const RISHI = (() => { const x = 105, z = -290, h = 50, r0 = 46, r1 = 19.5, flat = 17, turn = 5.5, a0 = Math.atan2(-257 - z, 56 - x);
      const up = (k) => 1.6 + (h - 1.6) * (k - Math.sin(k * 6.2832) * 0.045), to = (k) => { const a = a0 + turn * k, r = lerp(r0, r1, k); return { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, y: up(k), h: Math.atan2(-Math.sin(a), Math.cos(a)) }; }, foot = to(0);
      return { x, z, h, r0, r1, flat, turn, a0, up, to, foot, at(px, pz) { const dx = px - x, dz = pz - z, dk = Math.hypot(dx, dz), out = { d: Math.hypot(px - foot.x, pz - foot.z), h: 1.6, dk }; if (dk < r0 + 8) { const q = (Math.atan2(dz, dx) - a0 + 12.56637) % 6.28319; if (q <= turn) { const d = Math.abs(dk - lerp(r0, r1, q / turn)); if (d < out.d) { out.d = d; out.h = up(q / turn); } } } return out; } }; })();
    // the level ground at Varaha's shore: the station's frame, seaward along v, across along u; v0 is where the steps begin
    const GHAT = (() => { const i = world.stations.findIndex((q) => q.id === 'story1'), q = world.stations[i], p = world.stations[i - 1]; if (!q || !p) return null;
      const [x, z] = q.pos, r = Math.atan2(p.pos[0] - x, p.pos[1] - z), s = Math.sin(r), c = Math.cos(r); let v0 = 12; while (v0 < 120 && Math.hypot(x - s * v0, z - c * v0) < coast(x - s * v0, z - c * v0) - 5) v0++;
      return { x, z, v0, lev: 1.3, uv: (px, pz) => [(px - x) * c - (pz - z) * s, -((px - x) * s + (pz - z) * c)], to: (u, v) => [x + u * c - v * s, z - u * s - v * c] }; })();
    // three of the small islands the Bhagavata names round Jambudvipa (SB 5.19.29-30), out in the salt ocean
    const ISLES = [{ x: 112, z: 456, sa: 'सिंहल', name: 'Simhala' }, { x: -246, z: 418, sa: 'पाञ्चजन्य', name: 'Panchajanya' }, { x: -214, z: -424, sa: 'रमणक', name: 'Ramanaka' }];
    const VIL = world.stations.find((q) => q.id === 'dwellers')?.pos;
    const riverD = (x, z) => Math.min(RIVERS[0](x, z), RIVERS[1](x, z), RIVERS[2](x, z), RIVERS[3](x, z), Math.max(0, Math.hypot(x - LAKE.x, z - LAKE.z) - LAKE.r),
      Math.max(0, Math.hypot(x - MANASA.x, z - MANASA.z) - MANASA.r), Math.max(0, Math.hypot(x - KALIYA.x, z - KALIYA.z) - KALIYA.r),
      Math.max(0, Math.hypot(x - GAURI.x, z - GAURI.z) - GAURI.r), SARASVATI(x, z));
    // which way each river runs, and how fast (0..1), for the water's ripples and foam to follow (water.js): all four
    // run out from Meru, along their courses as RIVERS draws them; the lakes and the sea stand still
    waterFx.flow = (x, z) => {
      const run = (d, dx, dz) => { const w = 1 - smooth(5, 13, d), l = Math.hypot(dx, dz) || 1; return [dx / l * w, dz / l * w, w]; };
      const c = [run(RIVERS[0](x, z), -0.13 + 0.18 * Math.cos(z * 0.03), 1), run(RIVERS[1](x, z), 1, 0.1 + 0.24 * Math.cos(x * 0.03)),
        run(RIVERS[2](x, z), -1, -(0.12 + 0.224 * Math.cos(x * 0.028))), run(RIVERS[3](x, z), 0.12 - 0.186 * Math.cos(z * 0.031), -1)];
      let fx = 0, fz = 0; for (const [a, b] of c) { fx += a; fz += b; }
      const s = Math.hypot(fx, fz); return s > 1 ? [fx / s, fz / s] : [fx, fz];
    };
    // Himavan, the snow range that walls Bharata off from the lands round Meru, east to west from sea to sea
    // (SB 5.16.9): the line of its crest, and how near a place is to it (1 on the crest)
    const himaZ = (x) => 186 + Math.sin(x * 0.011) * 10 + (fbm(x * 0.008 + 31, 3.3, 3) - 0.5) * 24;
    const himaW = (x, z) => Math.exp(-((z - himaZ(x)) ** 2) / (2 * 24 * 24)) * smooth(coast(x, z) - 12, coast(x, z) - 70, Math.hypot(x, z));
    const kailasaW = (x, z) => smooth(KAIL.r + 45, KAIL.r, Math.hypot(x - KAIL.x, z - KAIL.z));
    // the climates (weather.js's CLIMATES): one to each quarter round Meru (the Sita's east wet, the Alakananda's south
    // under the monsoon, the Chakshu's west dry, the Bhadra's north cold) and Meru's own heights; their borders wander
    // with the land, and blend over a few hundred steps
    const QUARTER = { wet: 0, monsoon: Math.PI / 2, arid: Math.PI, cold: -Math.PI / 2 }; // east +x, south +z, west -x, north -z
    climate = (x, z) => {
      const r = Math.hypot(x, z), a = Math.atan2(z, x) + (fbm(x * 0.004 + 21, z * 0.004 - 7, 3) - 0.5) * 1.2;
      const alpine = smooth(150, 95, r + (fbm(x * 0.01 + 4, z * 0.01, 3) - 0.5) * 50), w = { alpine }; let s = 0;
      for (const [id, a0] of Object.entries(QUARTER)) { w[id] = Math.max(0, Math.cos(a - a0)) ** 4; s += w[id]; }
      for (const id in QUARTER) w[id] = (w[id] / s) * (1 - alpine);
      // and the Himalaya with Kailasa, under snow all year, over whatever lies round them
      const hima = Math.max(smooth(0.3, 0.75, himaW(x, z)), kailasaW(x, z));
      for (const id in w) w[id] *= 1 - hima; w.himavan = hima;
      return w;
    };
    const LAND = line[0]; // where the yatri steps ashore
    shape = (x, z) => land0(x, z); // (the land, then the cave cut into it: below)
    const land0 = (x, z) => {
      const r = Math.hypot(x, z), c = coast(x, z);
      let h = 1.2 + (fbm(x * 0.012, z * 0.012) - 0.5) * 5 + (fbm(x * 0.05 + 5, z * 0.05) - 0.5) * 1.1;
      // mountain ranges fill the land between the stations, leaving valleys for the path and gorges for the rivers
      const clear = Math.min(pathD(x, z) - 16, stationD(x, z) - 34, riverD(x, z) - 14);
      h += ridged(x, z, 0.0065) * 85 * smooth(0, 55, clear) * smooth(120, 170, r) * smooth(c - 25, c - 90, r);
      // the Himalaya: a high wall of peaks, cut through by the Ganga's gorge and the path's passes
      h += himaW(x, z) * (24 + ridged(x + 400, z, 0.011) * 52) * smooth(0, 55, clear);
      // Meru's foot, and its four buttress mountains: Mandara east, Merumandara south, Suparshva west, Kumuda north (SB 5.16.11)
      h += 26 * Math.exp(-(r * r) / (2 * 38 * 38));
      // (the path crosses Merumandara's shoulder on its way from Kailasa to Meru's foot, through a saddle)
      const saddle = 0.05 + 0.95 * smooth(8, 40, pathD(x, z));
      for (const [bx, bz] of [[78, 0], [0, 78], [-78, 0], [0, -78]]) { const d = Math.hypot(x - bx, z - bz); h += 30 * Math.exp(-(d * d) / (2 * 20 * 20)) * saddle; }
      // beaches falling away to the floor of the salt ocean, and a landing where the yatri comes ashore
      h = lerp(-14 + fbm(x * 0.01, z * 0.01) * 4, h, smooth(c + 22, c - 6, r));
      h = Math.max(h, lerp(0.6, -14, smooth(16, 34, Math.hypot(x - LAND[0], z - LAND[1]))));
      // the rivers' beds, sloping up to their banks
      if (VIL) h = lerp(1.35, h, smooth(YARD + 3, YARD + 20, Math.hypot(x - VIL[0], z - VIL[1]))); // (the village's level ground)
      const dr = riverD(x, z); h = lerp(Math.min(h, -3.4 + dr * 0.09), h, smooth(6, 24, dr));
      // Kailasa: steep faces of rock and snow rising with the way that is cut into them, its peaks, its level top
      const cl = climbAt(x, z), dk = cl.dk;
      if (dk < CL.r0 + 24) {
        const k = Math.max(0, Math.min(1, (CL.r0 - dk) / (CL.r0 - CL.r1))), face = smooth(5.5, 17, cl.d) * smooth(KAIL.flat, KAIL.flat + 9, dk);
        let m = rise(k) + (ridged(x, z, 0.05) * 11 - 3) * face * smooth(0, 0.2, k);
        for (const p of PEAKS) { const e = Math.exp(-((x - p.x) ** 2 + (z - p.z) ** 2) / (p.w * p.w)); if (e > 0.02) m = Math.max(m, lerp(m, KAIL.h * 0.6 + (KAIL.h * 0.4 + p.up) * e + ridged(x, z, 0.07) * 8 * e, face)); }
        if (dk < CL.r0) h = Math.max(h, lerp(h, m, smooth(6, 30, dr)));
        h = lerp(cl.h, h, smooth(5.5, 14, cl.d)); h = lerp(KAIL.h, h, smooth(KAIL.flat, KAIL.flat + 7, dk));
      }
      // the rishi's hill: what stood there gives way to it, and it falls away in rock below the way
      { const q = RISHI.at(x, z); if (q.dk < RISHI.r0 + 14) {
        const k = Math.max(0, Math.min(1, (RISHI.r0 - q.dk) / (RISHI.r0 - RISHI.r1))), face = smooth(5, 14, q.d) * smooth(RISHI.flat, RISHI.flat + 7, q.dk), m = RISHI.up(k) + (ridged(x, z, 0.06) * 9 - 3) * face * smooth(0, 0.2, k);
        h = lerp(m, h, smooth(RISHI.r0 - 4, RISHI.r0 + 14, q.dk)); h = lerp(q.h, h, smooth(4.6, 11, q.d)); h = lerp(RISHI.h, h, smooth(RISHI.flat, RISHI.flat + 6, q.dk)); } }
      // Varaha's shore: level to the water's edge, then shelving under the steps
      if (GHAT) { const [u, v] = GHAT.uv(x, z), w = smooth(27, 17, Math.abs(u)) * smooth(-16, -7, v); if (w > 0 && v < GHAT.v0 + 60) { const under = GHAT.lev - 0.35 * smooth(GHAT.v0 - 5, GHAT.v0 - 2, v) - Math.max(0, v - GHAT.v0) * 0.47; h = lerp(h, v > GHAT.v0 ? Math.min(h, under) : under, w); } }
      for (const q of ISLES) { const d = Math.hypot(x - q.x, z - q.z); if (d < 36) h = Math.max(h, lerp(1.5 + (fbm(x * 0.09, z * 0.09, 3) - 0.5) * 1.6 * smooth(4, 9, d), -14, smooth(12, 34, d))); }
      return h;
    };
    // the cave in the western cliffs (cave.js): its floor cut level into the foot of the cliff, the hill laid back
    // over it; the plants and rocks keep off its ground
    const cs = caveSite(land0, WL);
    if (cs) { shape = (x, z) => cs.cut(x, z, land0(x, z)); inCave = cs.inside; cave = buildCave({ scene, own, glowTex, site: cs, base: land0, platforms, anims, low }); }
    // bridges carry the path over the rivers: the yatri stands on their decks
    const bridges = [];
    stand = (x, z) => { let h = field(x, z); for (const b of bridges) { const t = Math.max(0, Math.min(1, ((x - b.a.x) * b.dx + (z - b.a.z) * b.dz) / b.l2)); if (Math.hypot(x - b.a.x - t * b.dx, z - b.a.z - t * b.dz) < 2.3) h = Math.max(h, b.y); } return h; };
    // (above the plains only Kailasa's way and its top, and the rishi's hill the same; and at Varaha's ghat the steps go on a little into the water)
    const high = (x, z, h) => { const c = climbAt(x, z); if ((c.dk < KAIL.flat + 1 && Math.abs(h - KAIL.h) < 5) || (c.d < 5 && Math.abs(h - c.h) < 5)) return true; const q = RISHI.at(x, z); return q.dk < RISHI.r0 + 4 && ((q.dk < RISHI.flat + 1 && Math.abs(h - RISHI.h) < 4) || (q.d < 4.8 && Math.abs(h - q.h) < 4)); };
    walkable = (x, z, h) => (h > WL + 0.35 && h < 7) || (h >= 7 && high(x, z, h)) || (h > WL - 0.5 && h <= WL + 0.35 && !!GHAT && (([u, v]) => Math.abs(u) < 7 && v > GHAT.v0 && v < GHAT.v0 + 9)(GHAT.uv(x, z)));
    rishi = { x: RISHI.x, z: RISHI.z, top: RISHI.flat, foot: { x: RISHI.foot.x, z: RISHI.foot.z }, way: RISHI.to };
    mountain = { at: (x, z) => Math.hypot(x - KAIL.x, z - KAIL.z) < CL.r0 - 4 || Math.hypot(x - RISHI.x, z - RISHI.z) < RISHI.r0 - 4, foot: { x: CL.fx, z: CL.fz },
      // the way up, from where one stands: its foot, or a point so many metres further along it (nearest in height too,
      // for it passes over itself)
      way(p, on) { let b = 0, bd = 1e9; if (Math.hypot(p.x - KAIL.x, p.z - KAIL.z) < CL.r0 + 6) for (let q = 0; q <= 160; q++) { const k = q / 160, c = climbTo(k), d = (c.x - p.x) ** 2 + (c.z - p.z) ** 2 + ((c.y - p.y) * 3) ** 2; if (d < bd) { bd = d; b = k; } }
        if (bd > 400) return { x: CL.fx, z: CL.fz }; let k = b, l = 0, a = climbTo(k); while (k < 1 && l < on) { k = Math.min(1, k + 0.004); const c = climbTo(k); l += Math.hypot(c.x - a.x, c.z - a.z); a = c; } return { x: a.x, z: a.z }; } };
    meruR = (y) => (y > 312 ? 0 : 37 + Math.max(0, y) * 0.18);
    // a jetty from the shore at (x, z) out along the heading h, its deck at the height top, as long as the water needs to
    // float a boat at its end; the boat waits on one side of it
    const jetty = (x, z, h, top, side = 1) => {
      const s = Math.sin(h), c = Math.cos(h), deep = (v, u) => shape(x + s * v + c * u, z + c * v - s * u) < WL - 1; let m = 6; while (m < 60 && ![-5, 0, 5.5].every((q) => deep(m + q, side * 4) && deep(m + q, side * 2))) m++;
      const n = Math.ceil((m + 4) / 4), g = new THREE.Group(); g.position.set(x, top, z); g.rotation.y = h; scene.add(g);
      arch(g, 'ghat_kit', null, { part: 'jetty', places: Array.from({ length: n }, (_, k) => ({ z: 2 + k * 4 })) });
      platforms.push({ x: x + s * n * 2, z: z + c * n * 2, c, s, hw: 1.3, hd: n * 2 + 0.3, top });
      const lamp = halo('#ffb05a', 1.6, 0.85); lamp.position.set(0, 1.6, n * 4 - 0.4); g.add(lamp);
      moorings.push({ kind: 'nauka', x: x + s * m + c * side * 3.6, z: z + c * m - s * side * 3.6, h });
    };
    stone = stoneOf('#cbb28c');
    const water = liquid({ color: C('#1d393d'), roughness: 0.05, metalness: 0.15 });
    const sea = liquid({ color: C('#123a4a'), roughness: 0.04, metalness: 0.2 }, 0.45);
    build = (curve) => {
      const GRASS = C('#46672a'), GRASS2 = C('#6f8231'), DRY = C('#9c9156'), DIRT = C('#7b6346'), SAND = C('#c8b287'), ROCK = C('#7a746b'), ROCK2 = C('#5b554e'), SNOW = C('#f2f5f8'), BED = C('#3a4a40');
      // each layer laid over the last, in colour and in what surface lies there (w: grass, earth, sand, rock)
      const lay = (w, i, a) => { for (let k = 0; k < 4; k++) w[k] *= 1 - a; if (i >= 0) w[i] += a; };
      const LUSH = C('#2f5a22'), STRAW = C('#b09a5c'), FROST = C('#9fae9c'), OCHRE = C('#8a7357'), TROD = C('#857a6c'), rockC = new THREE.Color();
      ground(shape, (c, x, y, z, slope, w) => { const m = fbm(x * 0.02, z * 0.02, 4), r = Math.hypot(x, z), co = coast(x, z), cz = climate(x, z);
        c.copy(GRASS).lerp(GRASS2, m).lerp(DRY, smooth(0.52, 0.78, fbm(x * 0.006 + 11, z * 0.006, 3)) * 0.6);
        lay(w, 1, smooth(0.6, 0.85, fbm(x * 0.03 + 3, z * 0.03, 3)) * 0.5); // patches of bare earth in the grass
        // the climate's own ground: the east deep green; the west's grass burnt to straw, with wide bare earth and sand;
        // the south between; the north's grass grey with frost
        c.lerp(LUSH, cz.wet * 0.65);
        const dryW = cz.arid * (0.55 + 0.45 * m); c.lerp(STRAW, dryW * 0.85);
        lay(w, 1, cz.arid * smooth(0.42, 0.62, fbm(x * 0.025 + 7, z * 0.025, 3)) * 0.7); lay(w, 2, cz.arid * smooth(0.6, 0.78, fbm(x * 0.018 - 3, z * 0.018 + 9, 3)) * 0.6);
        const icy = cz.cold + cz.alpine + cz.himavan; c.lerp(FROST, icy * 0.5);
        // bare rock on the steep faces and the heights: grey to brown by patches, an ochre stain here and there, and
        // level bands of lighter and darker stone (so a cliff reads as rock, not as one flat colour)
        const rn = fbm(x * 0.07 + 5, z * 0.07 - 2, 2);
        rockC.copy(ROCK2).lerp(ROCK, smooth(0.3, 0.7, m)).lerp(OCHRE, smooth(0.55, 0.72, rn) * 0.55)
          .multiplyScalar(0.78 + 0.34 * smooth(-0.6, 0.6, Math.sin(y * 0.42 + rn * 7)));
        const rq = RISHI.at(x, z), rh = smooth(RISHI.r0 + 12, RISHI.r0 - 2, rq.dk); // (the rishi's hill: green where it is level, however high, and clear of snow)
        const rk = Math.max(smooth(0.16, 0.36, slope), smooth(14, 40, y) * 0.85 * (1 - rh)) * (rq.dk < RISHI.flat - 1 ? 0.15 : 1), kw = kailasaW(x, z) * smooth(8, 30, y); c.lerp(rockC, rk); lay(w, 3, rk * (1 - 0.8 * kw)); // (his faces keep their snow and ice smooth)
        // the snow line: high in the south and west, lower in the north, and lowest on Meru's heights and in the
        // Himalaya; and in the north and round Meru, snow lying in drifts on the flat ground too. Snow lies on what is
        // level enough to hold it (the higher, the steeper it can cling), so the steep faces stand out in dark rock
        // under white tops and ledges (Kailasa's faces too, below its white dome)
        const snowLine = 55 - 42 * cz.cold - 38 * cz.alpine - 34 * cz.himavan;
        const drift = icy * smooth(0.46, 0.62, fbm(x * 0.035 + 13, z * 0.035 - 5, 4)) * smooth(0.3, 0.12, slope) * smooth(-0.5, 1.5, y);
        const cling = smooth(snowLine + 10, snowLine + 70, y) * 0.22;
        const sHi = 0.4 + 0.12 * cz.himavan + 0.3 * kw + cling, sLo = 0.2 + 0.08 * cz.himavan + 0.22 * kw + cling;
        let sn = Math.max(smooth(snowLine, snowLine + 13, y + m * 12) * smooth(sHi, sLo, slope + (rn - 0.5) * 0.12), drift * 0.9);
        // Kailasa's faces are banded: level strata of dark rock showing through the snow where the faces are steep
        if (kw > 0) sn *= 1 - kw * smooth(0.3, 0.55, slope) * smooth(0.55, 0.8, Math.sin(y * 0.33 + fbm(x * 0.04, z * 0.04, 2) * 2.4) * 0.5 + 0.5) * 0.85;
        if (kw > 0) sn = Math.max(sn, kw * 0.92 * smooth(98, 122, y) * smooth(0.3, 0.5, fbm(x * 0.09, y * 0.05 + z * 0.09, 3))); // the peaks round his shrine, white
        sn *= 1 - rh; c.lerp(SNOW, sn); lay(w, -1, sn);
        if (rh > 0) { c.lerp(LUSH, rh * (1 - rk) * 0.5); if (rq.d < 7 && rq.dk > RISHI.flat - 3) { const pd = smooth(3.8, 1.6, rq.d) * 0.9; c.lerp(DIRT, pd); lay(w, 1, pd); } const hearth = smooth(6.5, 3.5, rq.dk + (m - 0.5) * 3) * 0.8; c.lerp(DIRT, hearth); lay(w, 1, hearth); }
        const sd = Math.max(smooth(co - 40, co - 14, r), smooth(22, 7, riverD(x, z))) * smooth(3, 0.2, y); c.lerp(SAND, sd); lay(w, 2, sd);
        const bd = smooth(-1, -6, y); c.lerp(BED, bd); lay(w, -1, bd);
        if (pathD(x, z) < 7) { const pd = smooth(4.2, 1.3, pathD(x, z)) * 0.85; c.lerp(DIRT, pd); lay(w, 1, pd); }
        // the way up Kailasa, trodden out of the snow; the swept earth of the village's yard
        { const cl = climbAt(x, z); if (cl.d < 8 && cl.dk > KAIL.flat - 4) { const pd = smooth(5, 2.6, cl.d) * 0.85; c.lerp(TROD, pd * (0.75 + 0.25 * m)); lay(w, 1, pd * smooth(30, 8, y)); } }
        if (VIL) { const yd = smooth(27, 15, Math.hypot(x - VIL[0], z - VIL[1]) + (m - 0.5) * 10) * 0.92; if (yd > 0) { c.lerp(DIRT, yd); lay(w, 1, yd); } } }, {}, 1400, low ? 260 : 380, terrainTextures());
      waterFx.mesh = sheet(WL, sea, 22, 4000); waterFx.mat = sea; waterFx.tile = 1 / 4000;
      // the creepers' leaves: the hanging sprays of the trees' own atlas (tools/models/blender/forest.py)
      let ivyM = null;
      const ivyMat = () => ivyM ??= (() => { const t = own(new THREE.TextureLoader().load('models/tex/leaves_india.webp')); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return windMat({ map: t, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 }, 0, 0, [2048, 1024]); })();
      // what stands on a bridge (tools/models/blender/bridge_wood.py): each span carries the railing posts at its own end and
      // its middle, so the far end gets one more pair; lanterns hang out over the water from the posts at both ends and at
      // every other span between (their flames breathing); planks lead down to the bank; and creepers hang from the deck's
      // edge. Each bridge's own random sequence: nothing else in the world moves
      const bridgeFurnish = (br, near, len, n, step) => {
        const r = rng(Math.round(br.position.x * 7 + br.position.z * 13) + 999), top = 1.17, coping = -0.02;
        const lamps = [];
        for (let j = 0; j <= n; j++) for (const x of [-2.1, 2.1]) if (j === 0 || j === n || (j + (x > 0 ? 1 : 0)) % 2 === 0) lamps.push({ x, y: top, z: -len / 2 + j * step, ry: x < 0 ? Math.PI : 0 });
        arch(near, 'bridge_wood', null, { part: 'post', places: [{ x: -2.1, z: len / 2 }, { x: 2.1, z: len / 2 }] });
        arch(near, 'bridge_wood', null, { part: 'lamp', places: lamps });
        arch(near, 'bridge_wood', null, { part: 'ramp', places: [{ z: len / 2 }, { z: -len / 2, ry: Math.PI }] });
        const glows = lamps.map((p) => { const h = halo('#ffb05a', 1.4, 0.75); h.position.set(p.x + (p.x > 0 ? 0.46 : -0.46), p.y + 1.02, p.z); br.add(h); return { h, ph: r() * 6.283 }; });
        anims.push((t) => { for (const q of glows) q.h.scale.setScalar(1.5 * (1 + 0.06 * Math.sin(t * 7 + q.ph) + 0.03 * Math.sin(t * 17 + q.ph))); });
        const im = ivyMat();
        for (let k = 0; k < n; k++) for (const s of [-1, 1]) {
          if (r() < 0.62) continue;
          const w = 1.4 + r() * 1.8, h = 1.6 + r() * 0.8, iv = new THREE.Mesh(own(creeper(r, w, h)), im); iv.castShadow = !low;
          iv.position.set(s * 2.47, coping, -len / 2 + (k + 0.2 + r() * 0.6) * step); iv.rotation.y = s * Math.PI / 2; near.add(iv);
        }
      };
      // bridges wherever the path crosses a river
      const pts = curve.getSpacedPoints(3200); let run = null;
      const flush = () => {
        if (run && run.length > 1) {
          const a0 = run[0], b0 = run[run.length - 1], dir = new THREE.Vector3().subVectors(b0, a0).setY(0).normalize();
          const a = a0.clone().addScaledVector(dir, -5), b = b0.clone().addScaledVector(dir, 5), y = WL + 1.5, len = a.distanceTo(b);
          bridges.push({ a, dx: b.x - a.x, dz: b.z - a.z, l2: (b.x - a.x) ** 2 + (b.z - a.z) ** 2, y });
          const br = new THREE.Group(); br.position.set((a.x + b.x) / 2, y, (a.z + b.z) / 2); br.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); scene.add(br);
          // drawn simply first; then, near to, the timber spans (bridge_wood.py), one every 7 or so along the
          // crossing, stretched a little to fill it exactly
          const sb = new THREE.Group(); br.add(sb);
          const timber = own(new THREE.MeshStandardMaterial({ color: C('#7a5636'), roughness: 0.9 })), deck = mesh(new THREE.BoxGeometry(4.6, 0.1, len), timber); deck.position.y = -0.05; sb.add(deck);
          for (const sx of [-2.1, 2.1]) { const rail = mesh(new THREE.BoxGeometry(0.1, 0.1, len), timber); rail.position.set(sx, 0.98, 0); sb.add(rail);
            for (let k = -len / 2; k <= len / 2; k += 4) { const p = mesh(new THREE.BoxGeometry(0.16, 1.2, 0.16), timber); p.position.set(sx, 0.6, k); sb.add(p); } }
          for (let k = -len / 2 + 5; k <= len / 2 - 5; k += 7) { const pier = mesh(new THREE.BoxGeometry(3.6, 4, 0.3), timber); pier.position.set(0, -2.4, k); sb.add(pier); }
          const n = Math.max(1, Math.round(len / 7)), step = len / n;
          const near = new THREE.Group(); near.visible = false; br.add(near); arch(near, 'bridge_wood', null, { part: 'span', places: Array.from({ length: n }, (_, k) => ({ z: -len / 2 + (k + 0.5) * step, sz: step / 7 })) });
          bridgeFurnish(br, near, len, n, step);
          // (the simple one stands in until the timber has come, and wherever the bridge is far off)
          anims.push(() => { const on = near.children.length > 0 && Math.hypot(camera.position.x - br.position.x, camera.position.z - br.position.z) < len / 2 + (low ? 70 : 130); if (near.visible !== on) { near.visible = on; sb.visible = !on; } });
        }
        run = null;
      };
      for (const p of pts) { if (shape(p.x, p.z) < WL + 0.6) (run ??= []).push(p); else flush(); } flush();
      const land = (x, z) => Math.hypot(x, z) < coast(x, z) - 12;
      // broadleaf woods in the valleys, pines up the mountainsides, a few old twisted trees by the way, rocks,
      // and the undergrowth along the path: bushes, flowers, ferns by the rivers, long grass
      const paved = (x, z) => { if (!GHAT) return false; const [u, v] = GHAT.uv(x, z); return v > 0 && v < GHAT.v0 + 14 && Math.abs(u) < (v > GHAT.v0 - 10 ? 13 : 4.6); }; // (Varaha's way and his ghat)
      const offWay = (x, z) => climbAt(x, z).d > 7 && Math.hypot(x - RISHI.x, z - RISHI.z) > RISHI.r0 + 4 && Math.hypot(x - RISHI.foot.x, z - RISHI.foot.z) > 6 && Math.hypot(x - KAIL.x, z - KAIL.z) > KAIL.flat + 3 && !inYard(x, z) && !paved(x, z);
      const wild = (x, z, h) => land(x, z) && offWay(x, z) && pathD(x, z) > 9 && stationD(x, z) > 24 && riverD(x, z) > 10;
      const byPath = (lo, hi) => (x, z, h) => h < 30 && offWay(x, z) && pathD(x, z) > lo && pathD(x, z) < hi && stationD(x, z) > 10 && riverD(x, z) > 7 && h > WL + 0.5 && steep(x, z) < 0.4;
      const leafTint = () => C('#ffffff').lerp(C(R() < 0.5 ? '#d8e6a0' : '#a6c28a'), R() * 0.4);
      // the wood where a life begins is a deeper, wetter green
      const lushTint = () => C('#ffffff').lerp(C(R() < 0.5 ? '#9fd27a' : '#6fae5a'), 0.25 + R() * 0.35);
      const s0 = curve.getPointAt(0), nearStart = (x, z, r) => Math.hypot(x - s0.x, z - s0.z) < r;
      const rockOk = (x, z, h) => h > WL - 0.3 && land(x, z) && offWay(x, z) && pathD(x, z) > 4 && stationD(x, z) > 13 && steep(x, z) < ROCK_STEEP;
      modelBeds([
        { names: ['tree1', 'tree2', 'tree3', 'tree4'], pts: scatter(low ? 350 : 840, 14000, (x, z, h) => h > WL + 0.8 && h < 22 && steep(x, z) < 0.5 && wild(x, z, h)), size: () => 0.85 + R() * 0.5, cast: true, tint: leafTint,
          far: true },
        { names: ['pine1', 'pine2'], pts: scatter(low ? 160 : 380, 14000, (x, z, h) => h > 14 && h < 42 && steep(x, z) < 0.65 && wild(x, z, h)), size: () => 0.9 + R() * 0.5, cast: true, tint: leafTint,
          far: true },
        { names: ['tree_banyan'], pts: scatter(10, 6000, (x, z, h) => h > WL + 1 && h < 14 && steep(x, z) < 0.3 && pathD(x, z) > 14 && pathD(x, z) < 40 && stationD(x, z) > 30 && riverD(x, z) > 14), size: () => 0.75 + R() * 0.25, cast: true },
        { names: ['rock1', 'rock2', 'rock3', 'rock4'], pts: scatter(low ? 210 : 460, 8000, rockOk).map(([x, y, z]) => [x, y - 0.25, z]), size: () => 0.25 + Math.pow(R(), 2.4) * 1.7, cast: true, seat: 1.3 },
        { names: ['bush', 'bush2'],pts: scatter(low ? 130 : 280, 10000, byPath(5, 30)), size: () => 0.8 + R() * 0.6 },
        { names: ['flowers', 'plant_big'], pts: scatter(low ? 140 : 340, 13000, byPath(3, 18)), size: () => 0.42 + R() * 0.3 },
        { names: ['fern'], pts: scatter(low ? 50 : 120, 8000, (x, z, h) => riverD(x, z) > 8 && riverD(x, z) < 35 && h > WL + 0.5 && steep(x, z) < 0.45 && pathD(x, z) > 3.5 && stationD(x, z) > 10 && land(x, z)), size: () => 0.28 + R() * 0.12 },
        { names: ['grass_wispy', 'grass_tall'], pts: scatter(low ? 340 : 960, 13000, byPath(2.6, 40)), size: () => 0.6 + R() * 0.4, unseen: true }, // (the grass is grasses.js's now; its draws are still made, so nothing after it moves)
        // a life opens in a deep green wood: round where the way begins, the trees stand close, with flowers and
        // ferns thick along the first stretch of the path (the path, the stations and the rivers kept clear)
        { names: ['tree1', 'tree2', 'tree3', 'tree4'], pts: scatter(low ? 110 : 260, 9000, (x, z, h) => nearStart(x, z, 115) && h > WL + 0.8 && h < 24 && steep(x, z) < 0.55 && land(x, z) && pathD(x, z) > 6.5 && stationD(x, z) > 15 && riverD(x, z) > 8), size: () => 0.8 + R() * 0.6, cast: true, tint: lushTint },
        { names: ['bush', 'plant_big'], pts: scatter(low ? 70 : 170, 7000, (x, z, h) => nearStart(x, z, 90) && byPath(3.2, 22)(x, z, h)), size: () => 0.7 + R() * 0.6, tint: lushTint },
        { names: ['flowers'], pts: scatter(low ? 90 : 230, 7000, (x, z, h) => nearStart(x, z, 80) && byPath(2.6, 12)(x, z, h)), size: () => 0.45 + R() * 0.35 },
        { names: ['fern'], pts: scatter(low ? 60 : 160, 7000, (x, z, h) => nearStart(x, z, 100) && byPath(4, 26)(x, z, h)), size: () => 0.3 + R() * 0.16, tint: lushTint },
      ], () => { // if the models cannot be fetched, the simple trees and boulders stand in
        forest(low ? 420 : 1000, (x, z, h) => h > WL + 0.8 && h < 32 && steep(x, z) < 0.55 && wild(x, z, h));
        boulders(low ? 160 : 340, rockOk);
      }, { moss: true });
      grass(low ? 1000 : 2200, (x, z, h) => h < 24 && offWay(x, z) && pathD(x, z) < 60 && pathD(x, z) > 2.4 && stationD(x, z) > 9 && riverD(x, z) > 8 && h > WL + 0.5 && steep(x, z) < 0.4, undefined, undefined, undefined, true);
      // ruins in the forest, off the path but in sight of it (Sculta's models, tools/models): an old Nagara temple,
      // its tower broken and its plinth a ledge to climb; and a stepped plinth among fallen pillars. Each keeps a
      // palm-leaf manuscript for the one who climbs to it. Placed by a random sequence of their own: the same each
      // visit, and however long the search for level ground takes, nothing else in the world moves
      const sites = [], RR = rng(2718);
      for (let k = 0; k < 4000 && sites.length < 2; k++) {
        const x = (RR() - 0.5) * 520, z = (RR() - 0.5) * 520, h = field(x, z);
        if (!land(x, z) || h < WL + 1.5 || steep(x, z) > 0.16 || pathD(x, z) < 18 || pathD(x, z) > 40 || stationD(x, z) < 36 || riverD(x, z) < 15) continue;
        if (sites.some(([a, b]) => Math.hypot(a - x, b - z) < 90)) continue;
        sites.push([x, z, RR() * 6.283]);
      }
      if (sites[0]) ruinSite('temple', ...sites[0], [['temple_ruin', null, 0, 0, 0, 1]],
        [[0, 1.5, 5.5, 7, 1.2], [0, 0, 3.3, 3.3, 5.8]], [-4.3, -4.4, 1.5]);
      if (sites[1]) ruinSite('plinth', ...sites[1], [['ruins_kit', 'platform', 0, 0, 0, 1], ['ruins_kit', 'pillar_broken', -4.6, -3.8, 0.3, 1], ['ruins_kit', 'pillar_broken', 4.4, -4.2, 1.2, 1.1],
        ['ruins_kit', 'pillar_broken', 4.8, 3.6, 2.1, 0.9], ['ruins_kit', 'lintel_fallen', -5.2, 2.4, 0.7, 1]],
        [[0, 0, 3, 3, 1.6], [0, 3.4, 1.2, 0.4, 0.55], [0, 2.6, 1.2, 0.45, 1.1]], [0, -1, 1.9]);
      // the things to be found: shalagramas on the riverbanks (the Gandaki's, SB 5.7.10), palm-leaf manuscripts on
      // stone cairns to be climbed, Jambunada gold round the foot of Merumandara where the Jambu river runs (SB
      // 5.16.19–21; half of it seen only by night), and Sarama's lost cows in the western hills (Rig Veda 10.108). The
      // kadamba at Kaliya's pool and Brahmapuri's lecterns add their own (station below). A random sequence of their
      // own, so nothing else in the world moves
      {
        const FR = rng(9091), at = (id) => world.stations.find((q) => q.id === id)?.pos, walk = (h) => h > WL + 0.45 && h < 6;
        const pick = (set, n, ok, gap, cx = 0, cz = 0, rad = 520) => { const out = [];
          for (let k = 0; k < 20000 && out.length < n; k++) { const a = FR() * 6.283, d = Math.sqrt(FR()) * rad, x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d, h = field(x, z);
            if (!ok(x, z, h) || out.some((q) => Math.hypot(q.x - x, q.z - z) < gap) || finds.some((q) => Math.hypot(q.x - x, q.z - z) < 8)) continue;
            out.push({ id: `${set}:${out.length}`, set, x, y: h, z }); }
          finds.push(...out); return out; };
        pick('shalagrama', 12, (x, z, h) => land(x, z) && riverD(x, z) < 16 && h > WL + 0.45 && h < WL + 1.6 && pathD(x, z) > 6 && stationD(x, z) > 14 && steep(x, z) < 0.45, 45);
        // (a cairn: three rough stones, too high to step onto: a jump, or a climb)
        const cairnGeo = [[0.9, 0.55, 0.8, 0.45], [0.7, 0.5, 0.65, 1.0], [0.5, 0.35, 0.5, 1.45]];
        pick('leaf', 7, (x, z, h) => land(x, z) && walk(h) && steep(x, z) < 0.25 && pathD(x, z) > 16 && pathD(x, z) < 60 && stationD(x, z) > 30 && riverD(x, z) > 10 && !ruins.some((r) => Math.hypot(r.x - x, r.z - z) < 30), 70).forEach((q, k) => {
          let low = q.y; for (let a = 0; a < 6; a++) low = Math.min(low, field(q.x + Math.sin(a) * 1, q.z + Math.cos(a) * 1));
          cairnGeo.forEach(([sx, sy, sz, y]) => { const m = new THREE.Mesh(own(new THREE.DodecahedronGeometry(1, 0)), stone); m.scale.set(sx, sy, sz); m.rotation.set(0.3 * k, k * 1.7 + y, 0.2); m.position.set(q.x, low + y - 0.1, q.z); m.castShadow = m.receiveShadow = true; scene.add(m); });
          const top = low + 1.75; for (const r of [0, Math.PI / 4]) platforms.push({ x: q.x, z: q.z, c: Math.cos(r), s: Math.sin(r), hw: 0.62, hd: 0.62, top }); q.y = top; });
        pick('gold', 8, (x, z, h) => land(x, z) && walk(h) && steep(x, z) < 0.45 && pathD(x, z) > 5 && stationD(x, z) > 12 && Math.hypot(x, z - 78) > 34, 22, 0, 78, 95).forEach((q, k) => { q.night = k % 2 === 1; });
        const sar = at('story6'); if (sar) pick('cow', 7, (x, z, h) => land(x, z) && walk(h) && steep(x, z) < 0.35 && stationD(x, z) > 16 && riverD(x, z) > 6, 16, sar[0], sar[1], 95);
      }
      // meadows and riverbanks, from their own random sequence (so nothing placed above moves): wildflowers in
      // drifts along the way and thick on the banks; bushes crowding the water's edge; mossy boulders on the banks
      // and half in the shallows
      const mr = rng(4242), flat = (x, z, h) => land(x, z) && offWay(x, z) && stationD(x, z) > 9 && steep(x, z) < 0.35 && h > WL + 0.3 && h < 16;
      wildflowers(low ? 1700 : 5600, (x, z, h, k) => flat(x, z, h) && pathD(x, z) > 2.4 &&
        ((pathD(x, z) < 45 && fbm(x * 0.025 + k * 7, z * 0.025, 3) > 0.56) || (riverD(x, z) < 26 && h < WL + 3 && fbm(x * 0.04, z * 0.04 + k * 5, 2) > 0.42)), mr);
      const bank = (lo, hi, path) => (x, z, h) => h > WL + lo && h < WL + hi && riverD(x, z) < 26 && land(x, z) && pathD(x, z) > path && stationD(x, z) > 10;
      modelBeds([
        { names: ['bush', 'bush2'], pts: Array.from({ length: low ? 50 : 130 }, () => { for (let k = 0; k < 60; k++) { const x = O.x + (mr() - 0.5) * SPREAD, z = O.y + (mr() - 0.5) * SPREAD, h = field(x, z); if (bank(0.3, 1.6, 4)(x, z, h)) return [x, h, z]; } return null; }).filter(Boolean),
          size: () => 0.7 + mr() * 0.7, tint: () => C('#ffffff').lerp(C(mr() < 0.5 ? '#8fc46a' : '#6c9a4a'), 0.2 + mr() * 0.3) },
        { names: ['rock1', 'rock2', 'rock3', 'rock4'], pts: Array.from({ length: low ? 40 : 90 }, () => { for (let k = 0; k < 60; k++) { const x = O.x + (mr() - 0.5) * SPREAD, z = O.y + (mr() - 0.5) * SPREAD, h = field(x, z); if (bank(-0.7, 0.9, 5)(x, z, h) && steep(x, z) < ROCK_STEEP) return [x, h - 0.2, z]; } return null; }).filter(Boolean),
          size: () => 0.4 + Math.pow(mr(), 2) * 1.4, cast: true, seat: 1.3 },
      ], () => {}, { rnd: mr, moss: true });
      // bananas in groves on the low wet ground by the rivers and the way, bamboo in thickets along the banks and the feet
      // of the hills, some of both in the wood where a life begins (tools/models/blender/kadali_venu.py). A random
      // sequence of their own, so nothing else in the world moves
      {
        const kr = rng(1616), bare = (x, z, h) => land(x, z) && offWay(x, z) && RISHI.at(x, z).dk > RISHI.r0 + 20 && !inCave(x, z) && h > WL + 0.5 && steep(x, z) < 0.45 && !ruins.some((r) => Math.hypot(r.x - x, r.z - z) < 15) && !finds.some((q) => !q.sky && Math.hypot(q.x - x, q.z - z) < 4);
        const groves = (n, each, wide, gap, heart, cx, cz, rad) => { const mid = [], out = [];
          for (let k = 0; k < 12000 && mid.length < n; k++) { const a = kr() * 6.283, d = Math.sqrt(kr()) * rad, x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d, h = field(x, z); if (bare(x, z, h) && heart(x, z, h) && !mid.some((q) => Math.hypot(q[0] - x, q[1] - z) < gap)) mid.push([x, z]); }
          for (const [mx, mz] of mid) { const here = []; for (let k = 0; k < 40 && here.length < each; k++) { const a = kr() * 6.283, d = Math.sqrt(kr()) * wide, x = mx + Math.sin(a) * d, z = mz + Math.cos(a) * d, h = field(x, z); if (bare(x, z, h) && pathD(x, z) > 5 && stationD(x, z) > 12 && riverD(x, z) > 7 && !here.some((q) => Math.hypot(q[0] - x, q[2] - z) < 3)) here.push([x, h, z]); } out.push(...here); }
          return out; };
        const wet = (x, z, h) => h < WL + 9 && pathD(x, z) > 8 && pathD(x, z) < 55 && stationD(x, z) > 16 && riverD(x, z) > 9 && riverD(x, z) < 60, hill = (x, z, h) => h < 20 && pathD(x, z) > 11 && pathD(x, z) < 70 && stationD(x, z) > 20 && riverD(x, z) > 9;
        const first = (x, z, h) => h < 20 && pathD(x, z) > 7 && pathD(x, z) < 20 && stationD(x, z) > 13;
        const green = () => C('#ffffff').lerp(C(kr() < 0.5 ? '#e2edb0' : '#b4d694'), kr() * 0.45);
        modelBeds([
          { names: ['tree_banana', 'tree_banana2'], pts: [...groves(low ? 9 : 18, low ? 3 : 4, 6, 34, wet, 0, 0, 260), ...groves(low ? 2 : 4, 3, 5, 16, first, s0.x, s0.z, 80)], size: () => 0.95 + kr() * 0.4, cast: true, tint: green,
            far: true },
          { names: ['tree_bamboo', 'tree_bamboo', 'tree_bamboo2'], pts: [...groves(low ? 8 : 16, low ? 3 : 5, 9, 40, hill, 0, 0, 280), ...groves(low ? 2 : 4, 3, 6, 18, first, s0.x, s0.z, 90)], size: () => 0.85 + kr() * 0.4, cast: true, tint: green,
            far: true },
        ], () => {}, { rnd: kr });
      }
      // the grasses, each where it belongs (grasses.js)
      {
        const G = createGrasses({ scene, own, camera, low, time, dull }), off = [...ruins.map((q) => [q.x, q.z, 8]), ...finds.filter((q) => !q.sky).map((q) => [q.x, q.z, 1.6]), ...moorings.map((q) => [q.x, q.z, 10]), [32, -228, 7], [-19, -374, 9]]; // (the last two: where the little fish is found and let go)
        plantGrasses(G, { rng, curve, field, steep, land, offWay, pathD, stationD, riverD, climate, WL, noise: (x, z) => fbm(x, z, 3), rishi: RISHI, glades: GLADES, yards: YARDS, yard: YARD, lawns: world.stations.filter((q) => q.kind === 'devata').map((q) => q.foot || q.pos),
          clear: (x, z) => !inCave(x, z) && !inGlade(x, z) && !off.some(([a, b, d]) => (a - x) ** 2 + (b - z) ** 2 < d * d) }, { low });
        loading++; G.ready().finally(() => { loading--; }); lods.push(() => G.update()); grassWho = G.who;
      }
      // on the islands: a pavilion with a lamp kept burning, the island's name, a conch the sea has left, a few trees; and
      // in the sky, flowers fallen from Nandana, Indra's garden (for the viman)
      ISLES.forEach((q, k) => {
        const g = new THREE.Group(), y = field(q.x, q.z); g.position.set(q.x, y, q.z); g.rotation.y = Math.atan2(-q.x, -q.z); scene.add(g);
        arch(g, 'ghat_kit', null, { part: 'chhatri' }); arch(g, 'shrine_props', null, { part: 'lampstand', places: [{ y: 0.2 }] }); platforms.push({ x: q.x, z: q.z, c: Math.cos(g.rotation.y), s: Math.sin(g.rotation.y), hw: 1.4, hd: 1.4, top: y + 0.2 });
        const f = halo('#ffb050', 1.6, 0.9); f.position.set(0, 1.7, 0); g.add(f); const far = halo('#ffd08a', 7, 0.35); far.position.set(0, 5.6, 0); g.add(far); anims.push((t) => f.scale.setScalar(1.6 + 0.15 * Math.sin(t * 8 + k)));
        const pl = plaque(q.sa, q.name, '', 1.9); pl.position.set(0, 2.78, 1.42); g.add(pl);
        const a = 1.2 + k * 2, sx = q.x + Math.sin(a) * 9, sz = q.z + Math.cos(a) * 9; finds.push({ id: `shankha:${k}`, set: 'shankha', x: sx, y: field(sx, sz), z: sz });
      });
      const ring = (r0, n, ph) => ISLES.flatMap((q, i) => Array.from({ length: n }, (_, k) => { const a = ph + i + (k / n) * 6.283, x = q.x + Math.sin(a) * r0, z = q.z + Math.cos(a) * r0; return [x, field(x, z), z]; }));
      modelBeds([{ names: ['tree2', 'tree4'], pts: ring(8.5, 3, 0.2), size: () => 0.8, cast: true, tint: lushTint }, { names: ['bush', 'plant_big', 'fern'], pts: ring(7, 6, 0.6), size: () => 0.8, tint: lushTint }, { names: ['rock1', 'rock2', 'rock3', 'rock4'], pts: ring(15, 4, 0.9), size: () => 0.9, cast: true, seat: 1.3 }, { names: ['tree_banana'], pts: ring(11, 2, 1.2), size: () => 1, cast: true, tint: lushTint }], () => {}, { rnd: rng(515), moss: true });
      [[-40, 88, -160], [196, 118, 158], [-236, 104, 52], [246, 132, -176], [64, 78, 372]].forEach(([x, y, z], k) => finds.push({ id: `parijata:${k}`, set: 'parijata', sky: true, x, y, z }));
      // what lies on the ground where people live and walk: pebbles, dry leaves blown from the trees, and the ruts of carts
      // along the way through the village and up from the shore. Its own random sequence: nothing else in the world moves
      const litter = () => {
        const lr = rng(9091), beds = [];
        const heart = [VIL && { x: VIL[0], z: VIL[1], r: 34, n: 1 }, { x: LAND[0], z: LAND[1], r: 30, n: 0.8 }].filter(Boolean);
        const pebbles = [0, 1, 2].map((k) => { const g = own(lump(1, 300 + k, 0.55, 0.4, 0)); return g; }), stoneM = own(new THREE.MeshStandardMaterial({ roughness: 0.95 }));
        // (dry leaves: four of them drawn once, each quad takes one)
        const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const c = cv.getContext('2d');
        ['#8a5a26', '#a87a34', '#6e4a28', '#94823a'].forEach((col, k) => { c.save(); c.translate(64 + k * 128, 64); c.rotate(-0.5 + k * 0.3); const L = 52, w = [17, 22, 15, 26][k];
          c.fillStyle = col; c.beginPath(); c.moveTo(-L, 0); c.bezierCurveTo(-L * 0.4, -w * 1.3, L * 0.5, -w, L, 0); c.bezierCurveTo(L * 0.5, w, -L * 0.4, w * 1.3, -L, 0); c.fill();
          c.strokeStyle = 'rgba(40,22,8,.55)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-L - 6, 0); c.lineTo(L * 0.9, 0); c.stroke(); c.lineWidth = 1; for (let j = -3; j <= 3; j++) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(j * 13, 0); c.lineTo(j * 13 + 11, s * w * 0.7); c.stroke(); }
          for (let j = 0; j < 9; j++) { c.fillStyle = 'rgba(' + (j % 2 ? '60,32,10' : '220,170,90') + ',.22)'; c.beginPath(); c.arc((lr() - 0.5) * 80, (lr() - 0.5) * w, 2 + lr() * 5, 0, 6.283); c.fill(); } c.restore(); });
        const leafM = own(new THREE.MeshStandardMaterial({ map: own(cutout(cv)), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9 }));
        const leafG = [0, 1, 2, 3].map((k) => { const g = own(new THREE.PlaneGeometry(1, 1, 3, 1)); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { p.setZ(i, (p.getX(i) ** 2) * 0.7 + p.getY(i) * 0.12 * (k - 1.5)); uv.setX(i, (k + uv.getX(i)) / 4); } g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return g; });
        const d = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3(), tq = new THREE.Quaternion();
        const spread = (geo, mat, pts, size, sink, tint) => { if (!pts.length) return; const im = own(new THREE.InstancedMesh(geo, mat, pts.length)); pts.forEach(([x, z], i) => { const s = size(); d.position.set(x, field(x, z) + s * sink, z); d.rotation.set(0, lr() * 6.283, 0); nrm.set(field(x - 0.5, z) - field(x + 0.5, z), 1, field(x, z - 0.5) - field(x, z + 0.5)).normalize(); d.quaternion.premultiply(tq.setFromUnitVectors(up, nrm)); d.scale.set(s, s * (0.8 + lr() * 0.4), s * (0.7 + lr() * 0.5)); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, tint()); });
          im.castShadow = false; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); return im; };
        for (const H of heart) {
          const N = Math.round((low ? 700 : 3000) * H.n), spot = (n, bias) => { const out = []; for (let k = 0; k < n * 4 && out.length < n; k++) { const a = lr() * 6.283, r = H.r * Math.pow(lr(), bias), x = H.x + Math.cos(a) * r, z = H.z + Math.sin(a) * r, h = field(x, z); if (h > WL + 0.12 && !paved(x, z) && !platforms.some((p) => Math.abs((x - p.x) * p.c - (z - p.z) * p.s) < p.hw + 0.05 && Math.abs((x - p.x) * p.s + (z - p.z) * p.c) < p.hd + 0.05)) out.push([x, z]); } return out; };
          const set = pebbles.map((g) => spread(g, stoneM, spot(N / 3, 0.6), () => 0.02 + Math.pow(lr(), 5) * 0.12, 0.15, () => C(['#6d6456', '#7d715f', '#57514a', '#877b68'][Math.floor(lr() * 4)])));
          leafG.forEach((g) => set.push(spread(g, leafM, spot(N / (H.n < 1 ? 14 : 5), 0.6), () => 0.1 + lr() * 0.12, 0.06, () => C('#ffffff').lerp(C('#a08a60'), lr() * 0.6))));
          beds.push({ x: H.x, z: H.z, r: H.r + 45, set: set.filter(Boolean) });
        }
        lods.push((all = false) => { const p = camera.position; for (const b of beds) { const near = all !== true && Math.hypot(p.x - b.x, p.z - b.z) < b.r && p.y < 60; for (const m of b.set) m.visible = near; } });
        // the ruts: two worn wheel tracks a cart's width apart, the ground between them still rough
        if (!VIL) return;
        const rc = document.createElement('canvas'); rc.width = 128; rc.height = 512; const q = rc.getContext('2d');
        for (let y = 0; y < 512; y += 2) for (const [x0, w0] of [[32, 13], [96, 13]]) { const wob = Math.sin(y * 0.02454) * 2 + Math.sin(y * 0.04909 + x0) * 0.8, w = w0 + 2 + Math.sin(y * 0.03682 + x0) * 2, g = q.createLinearGradient(x0 + wob - w, 0, x0 + wob + w, 0); g.addColorStop(0, 'rgba(150,122,88,0)'); g.addColorStop(0.16, 'rgba(150,124,90,.3)'); g.addColorStop(0.32, 'rgba(84,64,44,.5)'); g.addColorStop(0.5, 'rgba(104,82,58,.55)'); g.addColorStop(0.7, 'rgba(116,92,64,.5)'); g.addColorStop(0.86, 'rgba(152,126,92,.28)'); g.addColorStop(1, 'rgba(150,122,88,0)'); q.fillStyle = g; q.fillRect(x0 + wob - w, y, w * 2, 2); }
        for (let k = 0; k < 900; k++) { q.fillStyle = k % 3 ? 'rgba(60,42,26,.3)' : 'rgba(200,172,130,.3)'; q.fillRect(Math.floor([32, 96][k % 2] + (lr() - 0.5) * 24), Math.floor(lr() * 510), 1 + lr() * 2.4, 1 + lr() * 2); }
        for (let k = 0; k < 26; k++) { const y = (k * 512) / 26, x = 64 + (k % 2 ? 7 : -7) + (lr() - 0.5) * 5; q.fillStyle = 'rgba(64,46,30,.42)'; for (const s of [-1, 1]) { q.beginPath(); q.ellipse(x + s * 2.4, y + 9, 2, 5, s * 0.12, 0, 6.283); q.fill(); } } // (the bullocks' hooves, cloven)
        const rt = own(new THREE.CanvasTexture(rc)); rt.colorSpace = THREE.SRGBColorSpace; rt.wrapT = THREE.RepeatWrapping; rt.anisotropy = 8;
        const way = curve.getSpacedPoints(3200), gap = way[0].distanceTo(way[1]), V = [], U = [], A = [], I = []; let n = 0, last = -9;
        way.forEach((p, i) => { const dv = Math.hypot(p.x - VIL[0], p.z - VIL[1]); if (dv > 85 || i % 2 || i < 1 || i > 3198) return; const y = field(p.x, p.z), a = way[i - 1], b = way[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, ox = -(b.z - a.z) / l, oz = (b.x - a.x) / l, fade = smooth(85, 65, dv) * smooth(7, 12, dv) * smooth(WL + 0.2, WL + 0.8, y);
          for (let j = 0; j <= 4; j++) { const o = (j / 4 - 0.5) * 2.5, x = p.x + ox * o, z = p.z + oz * o; V.push(x, field(x, z) + 0.035, z); U.push(j / 4, (i * gap) / 7); A.push(1, 1, 1, fade * (paved(x, z) ? 0 : 1)); }
          if (i - last === 2) for (let j = 0; j < 4; j++) { const t = n * 5 + j; I.push(t - 5, t, t - 4, t - 4, t, t + 1); } last = i; n++; });
        const geo = own(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(A, 4)); geo.setIndex(I); geo.computeVertexNormals();
        const ruts = new THREE.Mesh(geo, own(new THREE.MeshStandardMaterial({ map: rt, vertexColors: true, transparent: true, depthWrite: false, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }))); ruts.receiveShadow = true; scene.add(ruts);
      };
      // the way up a hill: a trodden band laid over whatever snow the season brings, fading out at its edges (to: where it
      // is at a share k of itself; out: which way is outward there)
      const trodden = (g, to, out, N) => {
          const V = [], K = [], I = [];
          for (let i = 0; i <= N; i++) { const k = i / N, q = to(k), a = out(k), end = smooth(0, 0.01, k) * smooth(1, 0.985, k);
            [-2.5, -1.5, 0, 1.5, 2.5].forEach((off, j) => { const o = off + Math.sin(i * 0.7) * 0.12 + Math.sin(i * 0.23 + 1) * 0.15, x = q.x + Math.cos(a) * o, z = q.z + Math.sin(a) * o, m = 0.75 + 0.4 * fbm(x * 0.4, z * 0.4, 2); V.push(x, field(x, z) + 0.12, z); K.push(0.36 * m, 0.3 * m, 0.235 * m, (j % 4 ? 0.85 : 0) * end); });
            if (i < N) for (let j = 0; j < 4; j++) { const p = i * 5 + j; I.push(p, p + 5, p + 1, p + 1, p + 5, p + 6); } }
          const geo = own(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(K, 4)); geo.setIndex(I); geo.computeVertexNormals();
          const way = new THREE.Mesh(geo, own(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }))); way.receiveShadow = true; g.add(way);
      };
      // the way up the rishi's hill: wooden lanterns along its outer edge; on the top, shade trees along the side away from
      // the way, and stones to sit on
      {
        const g = new THREE.Group(); scene.add(g); const edge = (k, off) => { const q = RISHI.to(k), a = RISHI.a0 + RISHI.turn * k, x = q.x + Math.cos(a) * off, z = q.z + Math.sin(a) * off; return { x, y: field(x, z) - 0.1, z, a }; };
        const posts = Array.from({ length: 13 }, (_, k) => edge(0.02 + k * 0.078, 3.9));
        arch(g, 'bridge_wood', null, { part: 'post', places: posts.map((q) => ({ x: q.x, y: q.y + 0.1, z: q.z })) }); arch(g, 'bridge_wood', null, { part: 'lamp', places: posts.map((q) => ({ x: q.x, y: q.y + 1.27, z: q.z, ry: -q.a + Math.PI })) });
        const glows = posts.map((q, k) => { const h = halo('#ffb05a', 1.7, 0.8); h.position.set(q.x - Math.cos(q.a) * 0.46, q.y + 2.29, q.z - Math.sin(q.a) * 0.46); g.add(h); return [h, k * 1.7]; });
        anims.push((t) => { for (const [h, ph] of glows) h.scale.setScalar(1.7 * (1 + 0.07 * Math.sin(t * 7 + ph) + 0.03 * Math.sin(t * 17 + ph))); });
        trodden(g, RISHI.to, (k) => RISHI.a0 + RISHI.turn * k, 220);
        const end = RISHI.a0 + RISHI.turn, rim = (a, d) => { const x = RISHI.x + Math.cos(end + a) * d, z = RISHI.z + Math.sin(end + a) * d; return [x, field(x, z), z]; };
        modelBeds([{ names: ['tree2', 'tree4'], pts: [1.6, 2.7, 3.9, 4.8].map((a, k) => rim(a, 13.6 + (k % 2))), size: () => 0.85, cast: true, tint: leafTint }, { names: ['bush', 'fern'], pts: [1.2, 2.1, 3.2, 4.3, 5.2].map((a) => rim(a, 15.4)), size: () => 0.75 }, { names: ['rock1', 'rock2', 'rock3', 'rock4'], pts: [2.4, 3.5].map((a) => rim(a, 11)), size: () => 0.5, cast: true, seat: 1.3 }], () => {}, { moss: true, rnd: rng(818) });
        // his altar and the posts of its shed (js/life/sites.js draws them) are walked round; his hut of leaves and thatch at the edge
        const ty = field(RISHI.x, RISHI.z), wall = (x, z, hw, hd, h, ry = 0) => platforms.push({ x, z, c: Math.cos(ry), s: Math.sin(ry), hw, hd, top: ty + h });
        wall(RISHI.x, RISHI.z, 1.75, 1.75, 1.5); wall(RISHI.x, RISHI.z + 3, 0.6, 0.45, 1.5); for (let k = 0; k < 6; k++) wall(RISHI.x + Math.cos(k * Math.PI / 3) * 3.55, RISHI.z + Math.sin(k * Math.PI / 3) * 3.55, 0.2, 0.2, 3);
        const [hx, hy, hz] = rim(0.85, 12.4), hry = Math.atan2(RISHI.x - hx, RISHI.z - hz); arch(g, 'story_kit', null, { part: 'kapila_hut', places: [{ x: hx, y: hy - 0.05, z: hz, ry: hry }] }); wall(hx, hz, 2.1, 1.9, 3, hry);
      }
      // the way up Kailasa: the gate at its foot, lamps along its outer edge, tridents at three turns of it
      {
        const g = new THREE.Group(); scene.add(g); const p = climbTo(0.022), gy = field(p.x, p.z);
        arch(g, 'ghat_kit', null, { part: 'giri_dvara', places: [{ x: p.x, y: gy, z: p.z, ry: p.h + Math.PI }] });
        for (const sx of [-3.2, 3.2]) platforms.push({ x: p.x + Math.cos(p.h) * sx, z: p.z - Math.sin(p.h) * sx, c: Math.cos(p.h), s: Math.sin(p.h), hw: 0.75, hd: 0.75, top: gy + 6 });
        const edge = (k, off) => { const q = climbTo(k), a = CL.a0 + CL.turn * k, x = q.x + Math.cos(a) * off, z = q.z + Math.sin(a) * off; return { x, y: field(x, z) - 0.05, z, ry: q.h }; };
        const posts = Array.from({ length: 17 }, (_, k) => edge(0.045 + k * 0.055, 4.6)); arch(g, 'bridge_props', null, { part: 'lamppost', places: posts });
        const glows = posts.map((q, k) => { const h = halo('#ffb05a', 2, 0.85); h.position.set(q.x, q.y + 2.08, q.z); g.add(h); return [h, k * 1.7]; });
        anims.push((t) => { for (const [h, ph] of glows) h.scale.setScalar(2 * (1 + 0.07 * Math.sin(t * 7 + ph) + 0.03 * Math.sin(t * 17 + ph))); });
        trodden(g, climbTo, (k) => CL.a0 + CL.turn * k, 380);
        arch(g, 'shrine_props', null, { part: 'trishul', places: [0.26, 0.52, 0.78].map((k) => edge(k, -4.4)) });
      }
      // the southern landing's jetty and rath, for a yatri who has just come ashore
      jetty(LAND[0] + 9, LAND[1] + 11, Math.atan2(0.5, 0.866), 0.35);
      moorings.push({ kind: 'rath', x: LAND[0] - 9, z: LAND[1] - 4, h: Math.PI });
      // Meru: golden, broader at the summit than at the foot (SB 5.16.7), Brahmapuri shining on top among the
      // eight cities of the dikpalas
      const meru = goldenMountain(own, { lite: low }); scene.add(meru);
      const crown = halo('#ffeec0', 150); crown.position.set(0, 318, 0); scene.add(crown);
      for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283, s = halo('#ffd27a', 26); s.position.set(Math.cos(a) * 70, 306, Math.sin(a) * 70); scene.add(s); }
      // Alaka, Kubera's city of the yakshas near Kailasa (SB 4.6.23): its lamps along the slopes beyond the mountain,
      // twinkling (its own random sequence: nothing else moves)
      const ar = rng(808), alaka = Array.from({ length: low ? 10 : 18 }, () => {
        const x = KAIL.x + 42 + ar() * 26, z = KAIL.z + 26 + ar() * 24, s0 = 1.8 + ar() * 1.8, s = halo(ar() < 0.3 ? '#fff0c0' : '#ffb060', s0, 0.9);
        s.position.set(x, field(x, z) + 1.2 + ar() * 2.5, z); scene.add(s); return { s, s0, ph: ar() * 6.283, f: 0.7 + ar() * 1.6 }; });
      anims.push((t) => { for (const q of alaka) q.s.scale.setScalar(q.s0 * (0.85 + 0.15 * Math.sin(t * q.f + q.ph))); });
      litter();
      staticShadows();
    };

    // ---- the stations of Bhurloka, built as real places ----
    const thatch = own(new THREE.MeshStandardMaterial({ color: C('#b0905a'), roughness: 1, map: groundTex.map }));
    const mud = stoneOf('#a87e58', 0.95), wood = own(new THREE.MeshStandardMaterial({ color: C('#5a3f28'), roughness: 0.9 }));
    const box = (g, w, h, d, m, x, y, z) => { const o = mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
    const cyl = (g, rt, rb, h, m, x, y, z, seg = 16) => { const o = mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); g.add(o); return o; };
    // ---- the village (the station of the beings of Bhurloka) ----
    const canvasTex = (w, h, draw, repeat = false) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = own(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
    const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };
    // pieces gathered by material and drawn as one mesh each; the stone, once its pictures are in, aged as `age`
    const binner = () => { const bins = new Map(); return {
      add: (m, geo) => { if (!bins.has(m)) bins.set(m, []); bins.get(m).push(geo); return geo; },
      flush: (g, age = 'temple', { noShadow = [] } = {}) => { for (const [m, geos] of bins) {
        const one = new THREE.Mesh(own(mergeGeometries(geos.map((q) => (q.index ? q.toNonIndexed() : q)))), m); geos.forEach((q) => q.dispose());
        one.castShadow = !noShadow.includes(m); one.receiveShadow = true; g.add(one);
        if (m === stone) stoneMaterial(stone, age).then((mm) => { if (!gone) one.material = mm; });
      } bins.clear(); } }; };
    const P = (geo, x, y, z, ry = 0) => geo.rotateY(ry).translate(x, y, z);
    // the true compass in a station's own frame (world east +x, south +z): the angle of a world direction there
    const compass = (g, worldAngle) => worldAngle - g.rotation.y;
    const pot = (r) => { const q = new THREE.SphereGeometry(r, 12, 8); q.scale(1, 0.85, 1); return q; };
    // a carved name plaque: the Devanagari name above, the English and a line under it
    const plaque = (dev, en, sub = '', w = 1.6) => {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 168; const c = cv.getContext('2d');
      c.fillStyle = '#8f7b5c'; c.fillRect(0, 0, 512, 168); c.fillStyle = '#b9a47f'; c.fillRect(8, 8, 496, 152);
      c.strokeStyle = '#6d5a3f'; c.lineWidth = 4; c.strokeRect(16, 16, 480, 136);
      c.fillStyle = '#3b2a18'; c.textAlign = 'center'; c.font = '600 58px Eczar, "Nirmala UI", serif'; c.fillText(dev, 256, 78);
      c.font = '600 34px Eczar, Georgia, serif'; c.fillText(sub ? `${en} · ${sub}` : en, 256, 132);
      const tex = own(new THREE.CanvasTexture(cv)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      return new THREE.Mesh(own(new THREE.PlaneGeometry(w, w * 168 / 512)), own(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })));
    };
    // something solid in a station's frame (x across, z toward the previous station): the yatri stands on its top,
    // or is stopped by it when it is higher than a step
    const solidG = (g, lx, lz, ry, hw, hd, top) => { const r = g.rotation.y, a = r + ry;
      platforms.push({ x: g.position.x + lx * Math.cos(r) + lz * Math.sin(r), z: g.position.z - lx * Math.sin(r) + lz * Math.cos(r), c: Math.cos(a), s: Math.sin(a), hw, hd, top: g.position.y + top }); };
    // (a round thing as two squares, one turned by an eighth)
    const solidRound = (g, R, top, x = 0, z = 0) => { solidG(g, x, z, 0, R * 0.92, R * 0.92, top); solidG(g, x, z, Math.PI / 4, R * 0.92, R * 0.92, top); };
    // the lowest ground under a ring round a station, below its own height
    const dropUnder = (g, R) => { let d = 0.3; for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.283; d = Math.max(d, g.position.y - field(g.position.x + Math.sin(a) * R, g.position.z + Math.cos(a) * R) + 0.3); } return Math.min(d, 3); };
    // running water laid on the ground as a ribbon: streaks flowing toward its lower end (v falling), whiter where
    // it runs steep
    const streamMat = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: time },
      vertexShader: 'attribute float aSteep; varying vec2 vU; varying float vS; void main(){ vU = uv; vS = aSteep; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uTime; varying vec2 vU; varying float vS;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){ float sp = 1.2 + vS * 3.;
          float s = n(vec2(vU.x * 5., vU.y * .7 + uTime * sp)) * .55 + n(vec2(vU.x * 13., vU.y * 1.9 + uTime * sp * 1.6)) * .45;
          vec3 col = mix(vec3(.3, .52, .6), vec3(.92, .96, 1.), clamp(smoothstep(.55, .9, s) + vS * .55, 0., 1.));
          float e = smoothstep(0., .2, vU.x) * smoothstep(1., .8, vU.x);
          gl_FragColor = vec4(col, e * (.72 + .28 * s));${SHADER_OUT}}` }));
    const ribbon = (gg, pts, w, H) => {
      const pos = [], uv = [], st = [], idx = []; let v = 0;
      pts.forEach(([x, y, z, air], i) => {
        const [nx, , nz] = pts[Math.min(i + 1, pts.length - 1)], [px, , pz] = pts[Math.max(i - 1, 0)];
        let tx = nx - px, tz = nz - pz; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        const q = pts[i - 1]; if (q) v += Math.hypot(x - q[0], y - q[1], z - q[2]);
        const steep = q ? Math.min(1, Math.abs(y - q[1]) / Math.max(0.5, Math.hypot(x - q[0], z - q[2]))) : 0;
        for (const side of [-1, 1]) { const vx = x + tz * side * w / 2, vz = z - tx * side * w / 2; pos.push(vx, air ? y : Math.max(y - 0.1, H(vx, vz) + 0.18), vz); uv.push(side < 0 ? 0 : 1, v); st.push(steep); }
        if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      });
      const geo = own(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('aSteep', new THREE.Float32BufferAttribute(st, 1)); geo.setIndex(idx);
      const m = new THREE.Mesh(geo, streamMat); m.frustumCulled = false; gg.add(m); return m;
    };
    // the Ganga coming down the mountain, in the ghat's turned frame (its -z toward the mountain): where the slope
    // rises the falls stand at its foot (waterfall.js draws them there: this returns where), a stream runs down from
    // the snows to their lip, and below them her water runs over the ground to the tank's head (`head`, its z)
    function mountainStream(gg, toW, poolY, head) {
      const gy = gg.parent.position.y, H = (lx, lz) => { const [x, z] = toW(lx, lz); return field(x, z) - gy; };
      let foot = 26; for (let d = 26; d <= 110; d++) { foot = d; if (H(0, -d) >= poolY + 6) { foot = Math.max(26, d - 5); break; } }
      // (the cliff stands on the lowest ground under it, so no edge of it floats; its back sinks into the slope)
      let baseY = Infinity; for (let x = -6; x <= 6; x += 2) for (let z = -2; z <= 3; z++) baseY = Math.min(baseY, H(x, -foot + z));
      const lipY = baseY + 15.4;
      // from the lip, back to where the slope reaches its height, then up the mountain, winding a little, to the snows
      const up = [[0, lipY + 0.3, -(foot + 1.4), true]];
      let d = foot + 2; while (d < foot + 80 && H(0, -d) < lipY - 0.5) d++;
      const d0 = d; up.push([0, lipY + 0.3, -d0 + 0.5, true]);
      for (; d < foot + 200; d += 2.5) { const k = Math.min(1, (d - d0) / 12), x = (Math.sin((d - d0) * 0.045) * 7 + Math.sin((d - d0) * 0.13) * 2.2) * k, h = H(x, -d); up.push([x, h + 0.25, -d, false]); if (h > lipY + 75) break; }
      ribbon(gg, up, 5, H);
      // her source in the snows: ice, a cold glow, mist
      const [sx, sy, sz] = up[up.length - 1];
      const ice = new THREE.Mesh(own(lump(2.4, 9, 0.55, 0.4, 1)), own(new THREE.MeshStandardMaterial({ color: C('#e8f2fa'), roughness: 0.35, emissive: C('#9fc4e0'), emissiveIntensity: 0.15 })));
      ice.position.set(sx, sy + 0.4, sz - 1.5); ice.scale.set(1.6, 1, 1.3); ice.castShadow = true; gg.add(ice);
      const glow = halo('#e6f4ff', 7, 0.35); glow.position.set(sx, sy + 3, sz - 1); gg.add(glow);
      const mist = [0, 1, 2].map((k) => { const m = halo('#f2f8ff', 4, 0.2); gg.add(m); return m; });
      anims.push((t) => { glow.material.opacity = 0.3 + Math.sin(t * 0.7) * 0.06; mist.forEach((m, k) => { const p = (t * 0.06 + k / 3) % 1; m.position.set(sx + Math.sin(k * 2.1) * 3, sy + 1 + p * 8, sz + Math.cos(k * 2.1) * 2); m.material.opacity = 0.25 * Math.sin(p * Math.PI); }); });
      // below the falls, over the ground to the tank
      if (foot - 7 > -head + 1) { const lo = []; for (let dd = -head - 0.5; dd <= foot - 6; dd += 2) lo.push([0, Math.max(poolY + 0.02, H(0, -dd) + 0.12), -dd, false]); ribbon(gg, lo, 4.2, H); }
      const [fx, fz] = toW(0, -foot);
      return { x: fx, z: fz, y: gy + baseY, facing: gg.parent.rotation.y + gg.rotation.y };
    }
    // the village of Bhurloka's people, on level ground: the well at its heart, six houses facing it, each a room to walk
    // into; the banyan on its platform by the way in, the granary, the cattle shed with its pen, a bullock cart, tulsi,
    // water pots, a kolam before each door (tools/models/house_kit, village_kit, cart_kit). In its frame the way from the
    // place before comes in along +z, and the way on leaves at about -2.6 radians.
    // What is solid is the walls, one by one, never the house whole: a house counted as one block as high as its roof
    // set the cows on the ridge. While the yatri is in a room its roof is lifted off (indoors, below)
    function village(g) {
      const put = (part, places, kit = 'village_kit', o = {}) => arch(g, kit, null, { part, places, ...o });
      const kolamTex = canvasTex(256, 256, (c, W) => {
        c.clearRect(0, 0, W, W); c.strokeStyle = '#f6f1e6'; c.fillStyle = '#f6f1e6'; c.lineWidth = 5; const m = W / 2;
        for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.abs(i) + Math.abs(j) <= 3) { c.beginPath(); c.arc(m + i * 36, m + j * 36, 4, 0, 6.283); c.fill(); }
        for (let k = 0; k < 8; k++) { c.save(); c.translate(m, m); c.rotate(k * Math.PI / 4); c.beginPath(); c.ellipse(0, -62, 20, 46, 0, 0, 6.283); c.stroke(); c.restore(); }
        c.beginPath(); c.arc(m, m, 110, 0, 6.283); c.stroke(); c.strokeStyle = '#e0562e'; c.lineWidth = 4; c.beginPath(); c.arc(m, m, 22, 0, 6.283); c.stroke();
      });
      const kolamM = own(new THREE.MeshStandardMaterial({ map: kolamTex, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 })), kolamG = own(new THREE.CircleGeometry(1.15, 32).rotateX(-Math.PI / 2));
      const at = (r, a) => ({ x: Math.sin(a) * r, z: Math.cos(a) * r });
      // the houses: [angle, thatched, wall tint]
      const HOUSES = [[1.0, 0, '#ffffff'], [1.63, 1, '#f3d9b8'], [2.26, 0, '#e6eef0'], [-0.74, 1, '#ffffff'], [-1.37, 0, '#f3d9b8'], [-2.0, 1, '#e6eef0']]
        .map(([a, th, tone]) => { const p = at(20.5, a), ry = a + Math.PI, c = Math.cos(ry), sn = Math.sin(ry);
          return { ...p, ry, th, tone, to: (x, z) => ({ x: p.x + x * c + z * sn, z: p.z - x * sn + z * c }) }; });
      for (const tone of new Set(HOUSES.map((h) => h.tone))) put('house_tiled', HOUSES.filter((h) => h.tone === tone), 'house_kit', tone === '#ffffff' ? {} : { tint: C(tone) });
      put('room', HOUSES, 'house_kit');
      // (the floor of each room and its veranda, plastered with clay)
      const clay = own(new THREE.MeshStandardMaterial({ color: '#a37a56', roughness: 0.95 })), floorG = own(new THREE.PlaneGeometry(7, 5).rotateX(-Math.PI / 2)), vG = own(new THREE.PlaneGeometry(8.3, 2).rotateX(-Math.PI / 2));
      for (const h of HOUSES) for (const [geo, z] of [[floorG, 0], [vG, 3.85]]) { const m = new THREE.Mesh(geo, clay), p = h.to(0, z); m.position.set(p.x, 0.515, p.z); m.rotation.y = h.ry; m.receiveShadow = true; g.add(m); }
      const fires = [];
      HOUSES.forEach((h, n) => {
        const roof = new THREE.Group(); roof.position.set(h.x, 0, h.z); roof.rotation.y = h.ry; g.add(roof); arch(roof, 'house_kit', null, { part: h.th ? 'roof_thatch' : 'roof_tiled' });
        const w = (x, z, hw, hd, top) => { const p = h.to(x, z); solidG(g, p.x, p.z, h.ry, hw, hd, top); };
        w(0, 0.9, 4.3, 4.1, 0.5); w(-1.2, 5.3, 1.2, 0.36, 0.25); // the plinth with its veranda, and the step up to it
        w(-3.65, 0, 0.3, 2.8, 3.5); w(3.65, 0, 0.3, 2.8, 3.5); w(0, -2.65, 3.8, 0.3, 3.5); // the walls, the front one either side of the door
        w(-2.95, 2.65, 0.85, 0.3, 3.5); w(1.75, 2.65, 2.05, 0.3, 3.5);
        w(-2.65, -1.15, 0.5, 1.05, 0.95); w(2.6, -1.95, 0.6, 0.5, 1.05); // the cot, the hearth
        const k = new THREE.Mesh(kolamG, kolamM), kp = h.to(-1.2, 7.1); k.position.set(kp.x, 0.05, kp.z); k.receiveShadow = true; g.add(k);
        const lp = h.to(-0.7, -2.3), lamp = halo('#ffb54d', 0.8, 0.85); lamp.position.set(lp.x, 1.95, lp.z); g.add(lamp); fires.push([lamp, 0.8, n]);
        const hp = h.to(2.6, -1.95), fire = halo('#ff9a42', 1.2, 0.7); fire.position.set(hp.x, 1.0, hp.z); g.add(fire); fires.push([fire, 1.2, n + 3]);
        const r = g.rotation.y, a = r + h.ry; houses.push({ x: g.position.x + h.x * Math.cos(r) + h.z * Math.sin(r), z: g.position.z - h.x * Math.sin(r) + h.z * Math.cos(r), c: Math.cos(a), s: Math.sin(a), y: g.position.y, roof });
      });
      // the well, its pots; the banyan on its platform, a lamp at its foot
      put('well', [{}]); solidRound(g, 2.7, 0.25); solidRound(g, 1.5, 1.27); put('matkas', [{ x: -2.1, y: 0.25, z: 1.3 }, { ...HOUSES[1].to(2.9, 3.6), y: 0.5 }, { ...HOUSES[4].to(2.9, 3.6), y: 0.5 }]);
      const ch = at(13.2, 0.52); put('chaupal', [{ ...ch, ry: 0.52 + Math.PI }]); solidRound(g, 3.05, 0.55, ch.x, ch.z); solidRound(g, 0.65, 4, ch.x, ch.z);
      const bw = { x: g.position.x + ch.x * Math.cos(g.rotation.y) + ch.z * Math.sin(g.rotation.y), z: g.position.z - ch.x * Math.sin(g.rotation.y) + ch.z * Math.cos(g.rotation.y) };
      modelBeds([{ names: ['tree_banyan'], pts: [[bw.x, g.position.y + 0.3, bw.z]], size: () => 1.25, cast: true }], () => {
        const banyan = new THREE.Mesh(tree(5, [[3.6, 0, 6.4, 0], [3.1, 3, 5.8, 1], [3, -3, 5.9, -0.8], [2.8, 0.6, 6, 3], [2.8, -0.4, 6.1, -3], [2.6, 0.5, 8.6, 0.4]], 31), own(windMat({ vertexColors: true, roughness: 0.82 }, 0.02)));
        banyan.position.set(ch.x, 0.4, ch.z); banyan.scale.setScalar(1.3); banyan.castShadow = banyan.receiveShadow = true; g.add(banyan);
      }, { rnd: rng(77), yard: true });
      // bananas behind the houses, as in every village yard, and a bamboo clump for the fences and roofs at its edge
      {
        const vr = rng(78), spot = (r, a) => { const p = at(r, a), c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), x = g.position.x + p.x * c + p.z * s, z = g.position.z - p.x * s + p.z * c; solidRound(g, 0.32, 3, p.x, p.z); return [x, field(x, z), z]; };
        modelBeds([{ names: ['tree_banana', 'tree_banana2'], pts: [[25.5, 1.31], [26, 1.95], [25.5, -1.05], [26, -1.69], [27, 0.84]].map(([r, a]) => spot(r, a)), size: () => 1 + vr() * 0.25, cast: true },
          { names: ['tree_bamboo', 'tree_bamboo2'], pts: [[29, 2.5], [28.5, -0.62]].map(([r, a]) => spot(r, a)), size: () => 0.8 + vr() * 0.1, cast: true }], () => {}, { rnd: vr, yard: true });
      }
      const lamp = halo('#ffb54d', 1, 0.85); lamp.position.set(ch.x - Math.sin(0.52) * 1.8, 0.8, ch.z - Math.cos(0.52) * 1.8); g.add(lamp); fires.push([lamp, 1, 9]);
      // the granary, the hay, the tulsi before the first house, the trough
      const gr = at(20, -0.3), hay = at(16.5, 2.72); put('granary', [{ ...gr, ry: -0.3 + Math.PI }]); solidRound(g, 1.75, 4, gr.x, gr.z);
      put('haystack', [{ ...hay }]); solidRound(g, 1.45, 2.6, hay.x, hay.z);
      const tu = HOUSES[0].to(2.4, 7); put('tulsi', [{ ...tu }]); solidG(g, tu.x, tu.z, 0, 0.5, 0.5, 1.4);
      // the cattle shed and its pen, open toward the well: a place for each of Sarama's cows (lokaWorld leads them in)
      const sa = -2.98, S = at(22, sa), sr = sa + Math.PI, inS = (x, z) => ({ x: S.x + x * Math.cos(sr) + z * Math.sin(sr), z: S.z - x * Math.sin(sr) + z * Math.cos(sr) });
      put('gaushala', [{ ...S, ry: sr }]); { const m = inS(0, -1.35); solidG(g, m.x, m.z, sr, 4, 0.4, 0.8); }
      const fence = [[-5.6, 3.8, 1], [5.6, 3.8, 1], [-5.6, 6.8, 1], [5.6, 6.8, 1], [-4.1, 8.3, 0], [4.1, 8.3, 0]].map(([x, z, side]) => ({ ...inS(x, z), ry: sr + (side ? Math.PI / 2 : 0) }));
      put('fence', fence); fence.forEach((f) => solidG(g, f.x, f.z, f.ry, 1.5, 0.12, 1.45));
      const tr = inS(3.6, 7); put('trough', [{ ...tr, ry: sr }]); solidG(g, tr.x, tr.z, sr, 1.2, 0.4, 0.65);
      const world_ = ({ x, z }) => { const r = g.rotation.y; return { x: g.position.x + x * Math.cos(r) + z * Math.sin(r), z: g.position.z - x * Math.sin(r) + z * Math.cos(r) }; };
      const gate = world_(inS(0, 10));
      [[-3.6, 0.6], [-1.2, 0.6], [1.2, 0.6], [3.6, 0.6], [-3.4, 5], [-0.4, 5.2], [1.9, 4.4]].forEach(([x, z], k) => pens.push({ ...world_(inS(x, z)), gate, h: g.rotation.y + sr + (k < 4 ? Math.PI : (k - 5) * 1.3) }));
      // the bullock cart, resting between journeys
      const ca = at(11.5, 2.75), cart = bullockCart({ laden: true, arch, gone: () => gone }); cart.root.position.set(ca.x, 0, ca.z); cart.root.rotation.y = 2.75 + 1.9; g.add(cart.root); solidG(g, ca.x, ca.z, 2.75 + 1.9, 1.35, 1.9, 1.8);
      // and the rath, waiting by the way in, outside the houses and clear of the path (Ekachakra's cart sets out along it)
      moorings.push({ kind: 'rath', ...world_(at(29, 0.62)), h: g.rotation.y });
      anims.push((t) => { for (const [f, s0, k] of fires) f.scale.setScalar(s0 * (1 + 0.1 * Math.sin(t * 11 + k * 2) + 0.06 * Math.sin(t * 6.3 + k))); });
      return { look: 3, dist: 30, height: 9, r: 3.2, yard: YARD, open: 27 };
    }
    // an open shrine: plinth and steps, pillars, a stepped roof with its kalasha; the devata stands within
    const shrine = (g, kit, s, accent) => {
      // the mandapa, drawn simply first, then the one modelled with Sculta in its place (tools/models/shrine.sculta)
      const sm = new THREE.Group(); g.add(sm); arch(g, 'shrine', sm);
      box(sm, 9, 1, 9, stone, 0, 0.5, 0);
      for (let k = 0; k < 3; k++) box(sm, 4.4, 0.33, 0.8, stone, 0, 0.17 + k * 0.33, 6.2 - k * 0.8);
      for (const [x, z] of [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6], [-1.7, 3.6], [1.7, 3.6]]) { cyl(sm, 0.3, 0.36, 5, stone, x, 3.5, z, 12); box(sm, 0.9, 0.35, 0.9, stone, x, 6.15, z); }
      box(sm, 8.8, 0.6, 8.8, stone, 0, 6.6, 0);
      [7.6, 6.2, 4.8, 3.4].forEach((w, k) => box(sm, w, 0.75, w, stone, 0, 7.3 + k * 0.75, 0));
      kalasha(sm, 10.3, 0.9);
      if (accent === 'trishula') {
        // Shiva's trident before the steps (tools/models/shrine_props.sculta), drawn simply until it comes
        const tg = new THREE.Group(); g.add(tg); arch(g, 'shrine_props', tg, { part: 'trishul', places: [{ z: 9.4 }] });
        cyl(tg, 0.12, 0.12, 6, gold, 0, 3, 9.4); for (const x of [-0.7, 0, 0.7]) { const p = mesh(new THREE.ConeGeometry(0.16, 1.4, 8), gold); p.position.set(x, 6.6 + (x ? -0.2 : 0.1), 9.4); tg.add(p); } box(tg, 1.6, 0.2, 0.2, gold, 0, 5.9, 9.4);
      }
      shrineFurnish(g, s);
      const holder = new THREE.Group(); holder.position.y = 1.05; g.add(holder);
      const stand = (id, x, y, z, H, delay, plinth) => { if (plinth) cyl(g, 0.75, 0.9, y, stone, x, y / 2, z, 20); const h = new THREE.Group(); h.position.set(x, y, z); g.add(h); kit.statue({ ...s, devata: id }, h, { H, delay }); };
      if (s.devata === 'shiva') {
        // on Kailasa Shiva sits with Parvati, their sons Ganesha and Kartikeya on either side of the steps
        holder.position.x = -1.15; kit.statue(s, holder, { H: 4.6 });
        stand('parvati', 1.15, 1.05, 0, 4.2, 0.4);
        stand('ganesha', -5.4, 0.8, 8.4, 2.8, 0.9, true); stand('kartikeya', 5.4, 0.8, 8.4, 3, 1.2, true);
        // and Nandi, the keeper of his door, on a low platform on the shrine's axis, facing him (nandi.js)
        const nb = box(g, 3.2, 0.5, 4.6, stone, 0, 0.25, 14.2); stoneMaterial(stone, 'temple').then((m) => { if (!gone) nb.material = m; }); const nh = new THREE.Group(); nh.position.set(0, 0.5, 14.2); g.add(nh);
        addNandi(nh, { own, anims, alive: () => !gone });
      } else kit.statue(s, holder, { H: 4.6 });
      if (s.devata === 'shiva' && s.foot) { const r = g.rotation.y; moorings.push({ kind: 'viman', x: g.position.x + 16.5 * Math.cos(r) + 5 * Math.sin(r), z: g.position.z - 16.5 * Math.sin(r) + 5 * Math.cos(r), h: r }); } // (Pushpaka, on the level top beside the shrine)
      // (the plinth's corners and the steps reach 7.3 from the middle: the yatri walks round outside them)
      return { look: 4.6, dist: 18, height: 1.2, r: 7.4 };
    };
    // what is kept at a shrine: brass lamp stands on the blocks beside the steps and clay diyas on the top step and
    // beside the deity, their flames flickering; two kalash set out as offerings; petals strewn on the steps; and
    // creepers in flower climbing three of the pillars. Each shrine's own random sequence (its id), not the world's,
    // so nothing else in the world moves
    const shrineFurnish = (g, s) => {
      const r = rng([...s.id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 11));
      const lamps = [[-3.35, 1.25, 6.15, 1.36, 0.95], [3.35, 1.25, 6.15, 1.36, 0.95]];
      const diyas = [[-2.4, 1.0, 5.5], [-1.2, 1.0, 5.5], [1.2, 1.0, 5.5], [2.4, 1.0, 5.5], [-1.15, 1.0, 1.4], [1.15, 1.0, 1.4]];
      arch(g, 'shrine_props', null, { part: 'lampstand', places: lamps.map(([x, y, z]) => ({ x, y, z })) });
      arch(g, 'shrine_props', null, { part: 'diya', places: diyas.map(([x, y, z]) => ({ x, y, z, ry: r() * 6.283 })) });
      arch(g, 'shrine_props', null, { part: 'kalash', places: [{ x: -2.0, y: 1.0, z: 2.2, ry: r() * 6.283 }, { x: 2.0, y: 1.0, z: 2.2, ry: r() * 6.283 }] });
      // the flames: a hot core in a wider glow, each breathing at its own pace
      const flames = [...lamps.map(([x, y, z, h, s0]) => [x, y + h + 0.12, z, s0]), ...diyas.map(([x, y, z]) => [x, y + 0.14, z, 0.5])].map(([x, y, z, s0], k) => {
        const outer = halo('#ff9a3a', s0, 0.85), core = halo('#fff0c0', s0 * 0.4, 0.95); outer.position.set(x, y, z); core.position.set(x, y + 0.02, z); g.add(outer, core);
        return { outer, core, s0, ph: r() * 6.283, f: 9 + r() * 6 };
      });
      anims.push((t) => { for (const q of flames) { const k = 1 + 0.12 * Math.sin(t * q.f + q.ph) + 0.06 * Math.sin(t * q.f * 2.3 + q.ph * 2); q.outer.scale.setScalar(q.s0 * k); q.core.scale.setScalar(q.s0 * 0.4 * (2 - k)); } });
      // petals: rose, marigold and jasmine, on the three steps and along the plinth's front
      const N = low ? 40 : 90, petal = new THREE.InstancedMesh(own(new THREE.CircleGeometry(0.055, 6).rotateX(-Math.PI / 2)), own(new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide })), N); own(petal);
      const PC = ['#e0457a', '#f07aa8', '#f5a623', '#ffb83d', '#fff4e2'].map((c) => C(c)), o = new THREE.Object3D();
      for (let k = 0; k < N; k++) {
        const step = Math.floor(r() * 4), x = (r() - 0.5) * (step < 3 ? 5.6 : 8.6), z = step < 3 ? 6.95 - step * 0.8 + (r() - 0.5) * 0.6 : 4.4 + r() * 0.5;
        o.position.set(x, (step < 3 ? 0.33 * (step + 1) : 1.0) + 0.012, z); o.rotation.set(0, r() * 6.283, 0); o.scale.setScalar(0.7 + r() * 0.7); o.updateMatrix();
        petal.setMatrixAt(k, o.matrix); petal.setColorAt(k, PC[Math.floor(r() * PC.length)]);
      }
      petal.receiveShadow = true; g.add(petal);
      // creepers: a flowering vine wrapped part-way round a pillar's shaft (its outward side), from the foot to the capital
      const vm = vineMat();
      for (const [x, z] of [[-3.95, 3.95], [3.95, 3.95], [-3.95, 0]]) {
        const a = Math.atan2(x, z), v = new THREE.Mesh(own(new THREE.CylinderGeometry(0.4, 0.42, 4.3, 12, 1, true, a - 1.2 + (r() - 0.5) * 0.6, 2.4)), vm);
        v.position.set(x, 1.5 + 2.15, z); v.rotation.y = 0; g.add(v);
      }
    };
    // the creeper's picture, drawn once: two stems winding up, leaves along them, and pink flowers in clusters,
    // thicker toward the top (transparent between)
    let vineM = null;
    const vineMat = () => vineM ??= (() => {
      const W = 256, H = 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
      const q = rng(4242), stems = [0, 1].map((k) => { const ph = q() * 6.283, pts = []; for (let y = H; y >= 0; y -= 8) pts.push([W / 2 + Math.sin(y * 0.011 + ph + k * 2.4) * 70 + Math.sin(y * 0.037 + ph) * 18, y]); return pts; });
      c.lineCap = 'round';
      for (const pts of stems) { c.strokeStyle = '#3a4a1c'; c.lineWidth = 5; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
      for (const pts of stems) for (let i = 2; i < pts.length; i += 3) {
        const [x, y] = pts[i], side = i % 2 ? 1 : -1, a = side * (0.6 + q() * 0.5), L = 16 + q() * 10;
        c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = ['#2f6b25', '#3f7d2a', '#4f8f30', '#2a5a22'][Math.floor(q() * 4)];
        c.beginPath(); c.ellipse(side * L * 0.6, 0, L, L * 0.42, 0, 0, 6.283); c.fill(); c.restore();
      }
      for (const pts of stems) for (let i = 4; i < pts.length; i += 2) {
        const [x, y] = pts[i]; if (q() > 0.25 + 0.5 * (1 - y / H)) continue;
        for (let j = 0; j < 3; j++) {
          const fx = x + (q() - 0.5) * 40, fy = y + (q() - 0.5) * 30, rr = 5 + q() * 4;
          c.fillStyle = ['#e0457a', '#f06aa4', '#d63384', '#f28ec0'][Math.floor(q() * 4)];
          for (let p = 0; p < 5; p++) { const pa = (p / 5) * 6.283 + q(); c.beginPath(); c.arc(fx + Math.cos(pa) * rr * 0.7, fy + Math.sin(pa) * rr * 0.7, rr * 0.62, 0, 6.283); c.fill(); }
          c.fillStyle = '#ffe07a'; c.beginPath(); c.arc(fx, fy, rr * 0.3, 0, 6.283); c.fill();
        }
      }
      const tex = own(new THREE.CanvasTexture(cv)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      return own(new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 }));
    })();
    station = (s, g, kit) => {
      // arrival: the open southern shore, with nothing built on it
      if (s.id === 'arrive') {
        return { look: 6, dist: 26, height: 2, r: 0 };
      }
      // the eight guardians at Meru's foot (SB 5.16.28–29): an octagonal court of three steps, a lotus of inlaid stone
      // whose eight spokes point to them, a fire altar at its heart, and round it eight small shrines, one for each,
      // set in the true direction he guards: Indra in the east, Agni the south-east, Yama the south, Nirriti the
      // south-west, Varuna the west, Vayu the north-west, Kubera the north, Ishana the north-east. Each shrine has a
      // stepped roof, a wall behind the guardian, his name cut in a plaque, a lamp, and a pennant in his own colour
      // (the colours are this game's). All the stone is one mesh, so it costs one draw however much there is
      if (s.kind === 'devata' && s.ring) {
        const n = s.ring.length, parts = [], R0 = 8.6;
        const P = (geo, x, y, z, ry = 0) => { geo.rotateY(ry); geo.translate(x, y, z); parts.push(geo); return geo; };
        // (an octagon whose flat sides face the guardians, as a cylinder of eight sides turned by half a side)
        const oct = (r, h, y) => P(new THREE.CylinderGeometry(r, r, h, 8), 0, y, 0, Math.PI / 8);
        oct(13.6, 0.24, 0.12); oct(13.0, 0.24, 0.36); oct(12.4, 0.24, 0.6);
        // (a foundation under the lowest step, down to the lowest ground beneath it, so no side of it floats on a slope)
        let drop = 0.3; for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.283; drop = Math.max(drop, g.position.y - shape(g.position.x + Math.sin(a) * 13.6, g.position.z + Math.cos(a) * 13.6) + 0.3); }
        drop = Math.min(drop, 3); oct(13.75, drop, -drop / 2); // (at most 3 m: by a river bank the ground falls away further)
        // the fire altar: three square steps and a hollow, open to the sky
        P(new THREE.BoxGeometry(3, 0.3, 3), 0, 0.87, 0); P(new THREE.BoxGeometry(2.4, 0.3, 2.4), 0, 1.17, 0);
        for (const [w, d, x, z] of [[2, 0.3, 0, 0.85], [2, 0.3, 0, -0.85], [0.3, 1.4, 0.85, 0], [0.3, 1.4, -0.85, 0]]) P(new THREE.BoxGeometry(w, 0.35, d), x, 1.5, z);
        const COL = { indra: '#e8b23a', agni: '#e0482a', yama: '#3b3f8f', nirriti: '#3f5a3a', varuna: '#2f8fd1', vayu: '#9fb7c4', kubera: '#3e9b5c', ishana: '#f2eee4' };
        const NAMES = { indra: ['इन्द्र', 'Indra', 'East'], agni: ['अग्नि', 'Agni', 'South-east'], yama: ['यम', 'Yama', 'South'], nirriti: ['निऋति', 'Nirriti', 'South-west'], varuna: ['वरुण', 'Varuna', 'West'], vayu: ['वायु', 'Vayu', 'North-west'], kubera: ['कुबेर', 'Kubera', 'North'], ishana: ['ईशान', 'Ishana', 'North-east'] };
        // the true compass: world east is +x, south +z (the south coast is the yatri's arrival); the group is turned by
        // g.rotation.y, so a direction's angle in the court is its world angle less that
        const angOf = (k) => Math.PI / 2 - (k * Math.PI * 2) / n - g.rotation.y;
        // the lotus inlay: drawn once, laid on the court
        const W = 1024, cv = document.createElement('canvas'); cv.width = cv.height = W; const c2 = cv.getContext('2d'), cx = W / 2;
        c2.fillStyle = '#b9a586'; c2.fillRect(0, 0, W, W);
        c2.strokeStyle = '#8a7457'; c2.lineWidth = 6; for (const r of [500, 470, 300]) { c2.beginPath(); c2.arc(cx, cx, r, 0, 6.283); c2.stroke(); }
        s.ring.forEach((id, k) => { // (canvas x is the court's x; canvas y is the court's z)
          const a = angOf(k), dx = Math.sin(a), dz = Math.cos(a);
          c2.save(); c2.translate(cx, cx); c2.rotate(Math.atan2(dz, dx));
          c2.fillStyle = COL[id]; c2.globalAlpha = 0.85; c2.beginPath(); c2.moveTo(150, 0); c2.lineTo(310, -26); c2.lineTo(470, 0); c2.lineTo(310, 26); c2.closePath(); c2.fill();
          c2.globalAlpha = 1; c2.fillStyle = '#d9c7a4'; c2.beginPath(); c2.ellipse(110, 0, 110, 46, 0, 0, 6.283); c2.fill(); c2.strokeStyle = '#8a7457'; c2.lineWidth = 5; c2.stroke();
          c2.rotate(Math.PI / n); c2.fillStyle = '#c8b38e'; c2.beginPath(); c2.ellipse(95, 0, 80, 30, 0, 0, 6.283); c2.fill(); c2.stroke(); c2.restore();
        });
        c2.fillStyle = '#7a6347'; c2.beginPath(); c2.arc(cx, cx, 34, 0, 6.283); c2.fill();
        const inlayTex = own(new THREE.CanvasTexture(cv)); inlayTex.colorSpace = THREE.SRGBColorSpace; inlayTex.anisotropy = 8;
        const inlay = new THREE.Mesh(own(new THREE.CircleGeometry(10.6, 64)), own(new THREE.MeshStandardMaterial({ map: inlayTex, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 })));
        inlay.rotation.x = -Math.PI / 2; inlay.position.y = 0.725; inlay.receiveShadow = true; g.add(inlay);
        // the fire on the altar
        const fires = [halo('#ffb24a', 2.6, 0.95), halo('#ff6a1e', 1.6, 0.9), halo('#ffd27a', 5.5, 0.35)];
        fires.forEach((f, k) => { f.position.set(0, 1.9 + k * 0.15, 0); g.add(f); });
        anims.push((t) => { fires[0].material.opacity = 0.75 + Math.sin(t * 11) * 0.12 + Math.sin(t * 6.7) * 0.08; fires[1].position.y = 2.05 + Math.sin(t * 9) * 0.12; fires[2].material.opacity = 0.3 + Math.sin(t * 3.1) * 0.06; });
        const flags = [];
        s.ring.forEach((id, k) => {
          const a = angOf(k), x = Math.sin(a) * R0, z = Math.cos(a) * R0, ry = a; // (each shrine faces out, toward his own direction, his back to the altar)
          const L = (lx, lz) => [x + Math.cos(ry) * lx + Math.sin(ry) * lz, z - Math.sin(ry) * lx + Math.cos(ry) * lz];
          const Q = (geo, lx, y, lz) => { const [wx, wz] = L(lx, lz); return P(geo, wx, y, wz, ry); };
          // the plinth with its moulding, the four pillars with bases and capitals, the wall behind, the stepped roof
          Q(new THREE.BoxGeometry(3.6, 0.3, 3.6), 0, 0.87, 0); Q(new THREE.BoxGeometry(3.3, 0.3, 3.3), 0, 1.17, 0);
          for (const [px, pz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) {
            Q(new THREE.BoxGeometry(0.5, 0.3, 0.5), px, 1.47, pz); Q(new THREE.CylinderGeometry(0.17, 0.2, 3.4, 8), px, 3.32, pz);
            Q(new THREE.BoxGeometry(0.5, 0.25, 0.5), px, 5.12, pz);
          }
          Q(new THREE.BoxGeometry(3, 2.4, 0.3), 0, 2.52, -1.45);
          [[3.7, 0.35, 5.42], [3.1, 0.35, 5.77], [2.5, 0.35, 6.12], [1.9, 0.35, 6.47], [1.2, 0.35, 6.82]].forEach(([w, h, y]) => Q(new THREE.BoxGeometry(w, h, w), 0, y, 0));
          kalasha(g, 7.3, 0.55, x, z);
          // the guardian, before the wall
          const holder = new THREE.Group(); holder.position.set(x, 1.32, z); g.add(holder); // (not turned: the figure turns itself to face the visitor)
          kit.statue({ ...s, devata: id }, holder, { H: 3.5, maxH: 200, delay: k * 0.45 });
          // his name, cut in a plaque on the plinth's face
          const pc = document.createElement('canvas'); pc.width = 512; pc.height = 128; const p2 = pc.getContext('2d');
          p2.fillStyle = '#5a4a38'; p2.fillRect(0, 0, 512, 128); p2.fillStyle = COL[id]; p2.fillRect(0, 0, 512, 10); p2.fillRect(0, 118, 512, 10);
          p2.fillStyle = '#f3e6c8'; p2.textAlign = 'center'; p2.font = '600 46px Eczar, "Nirmala UI", serif'; p2.fillText(NAMES[id][0], 256, 60);
          p2.font = '500 30px Eczar, Georgia, serif'; p2.fillText(`${NAMES[id][1]} · ${NAMES[id][2]}`, 256, 104);
          const pt = own(new THREE.CanvasTexture(pc)); pt.colorSpace = THREE.SRGBColorSpace;
          const plaque = new THREE.Mesh(own(new THREE.PlaneGeometry(2.4, 0.6)), own(new THREE.MeshStandardMaterial({ map: pt, roughness: 0.8 })));
          const [qx, qz] = L(0, 1.81); plaque.position.set(qx, 0.87, qz); plaque.rotation.y = ry; g.add(plaque);
          // a lamp on the plinth's edge, and a pennant on a pole at the back corner
          const [lx, lz] = L(1.25, 1.45); const lamp = halo('#ffb54d', 1.1, 0.85); lamp.position.set(lx, 1.55, lz); g.add(lamp);
          const [fx, fz] = L(-1.7, -1.6); const pole = cyl(g, 0.05, 0.06, 4.6, wood, fx, 3.6, fz, 6);
          const fg = new THREE.Group(); fg.position.set(fx, 5.4, fz); fg.rotation.y = ry; g.add(fg);
          const flag = banner(own, 1.4, 0.75, COL[id], { time, phase: k * 1.3 });
          fg.add(flag); flags.push({ fg, lamp, k }); void pole;
        });
        anims.push((t) => { for (const f of flags) { f.fg.rotation.z = Math.sin(t * 2.3 + f.k) * 0.06; f.fg.children[0].rotation.y = Math.sin(t * 1.7 + f.k * 1.3) * 0.35; f.lamp.material.opacity = 0.7 + Math.sin(t * 9 + f.k * 2) * 0.15; } });
        const court = new THREE.Mesh(own(mergeGeometries(parts)), stone); parts.forEach((p) => p.dispose());
        court.castShadow = court.receiveShadow = true; g.add(court);
        stoneMaterial(stone, 'temple').then((m) => { if (!gone) court.material = m; });
        return { look: 2.5, dist: 27, height: 8, r: 13.4 };
      }
      if (s.id === 'vishnu') {
        // Vishnu is out in the Ocean of Milk (kshira.js); on the path where his shrine stood, a Garuda pillar points to the sea
        const [fx, fz] = s.foot, m = new THREE.Group(); m.position.set(fx, field(fx, fz), fz); scene.add(m);
        cyl(m, 1.5, 1.8, 0.6, stone, 0, 0.3, 0, 24); cyl(m, 0.22, 0.3, 9, gold, 0, 5, 0); cyl(m, 0.7, 0.4, 0.5, gold, 0, 9.6, 0); platforms.push({ x: fx, z: fz, c: 1, s: 0, hw: 1.3, hd: 1.3, top: m.position.y + 9 });
        for (const q of [0, Math.PI]) { const p = plaque('क्षीरसागर', 'Kshirasagara', 'south, by the nauka', 2.6); p.position.set(0, 2.2, q ? -0.42 : 0.42); p.rotation.y = q; m.add(p); }
        sacred.push({ x: s.pos[0], z: s.pos[1], r: MILK + 12 });
        return kshira(g, kit, s, { WL, own, arch, halo, anims, liquid, platforms, moorings, reefs, low });
      }
      if (s.kind === 'devata') return shrine(g, kit, s, s.devata === 'shiva' ? 'trishula' : null);
      // the beings of Bhurloka: a village you walk into. Mud-plastered houses on raised plinths with a veranda,
      // whitewashed below a band of red ochre, under clay-tiled or thatched roofs, a kolam drawn before each door;
      // a stone well at the heart of it with its pulley and rope, a banyan on a round stone platform with a naga
      // stone at its foot, a tulsi in its pot, a cattle shed with hay, a bullock cart, a rope cot, clay pots, and a
      // cooking fire. The houses are solid (the yatri walks round them and up onto their plinths); the lanes to
      // the places before and after are kept open
      if (s.kind === 'beings') return village(g);
      // the descent of the Ganga: a waterfall over a cliff into a pool (SB 5.17.4–5)
      // A ghat on the Ganga where she comes down from the mountain: a paved terrace with a domed pavilion at either
      // front corner and a lamp pillar beside each, steps going down into a stone-walled pool that the falls
      // (waterfall.js, placed by lokaWorld where this says) pour into, Ganga on a lotus in the water before them,
      // and lamps floating on it. The stone is one mesh
      // ---- the stories told of places in Jambudvipa (worlds.js story2–8): a small scene for each, its figures in it ----
      if (s.kind === 'story' && /^story[2-8]$/.test(s.id)) {
        const r0 = g.rotation.y, gx = g.position.x, gz = g.position.z, gy = g.position.y;
        // a world point in the station's frame, and the ground's height there in that frame
        const toL = (wx, wz) => { const dx = wx - gx, dz = wz - gz; return [dx * Math.cos(r0) - dz * Math.sin(r0), dx * Math.sin(r0) + dz * Math.cos(r0)]; };
        const toW = (lx, lz) => [gx + lx * Math.cos(r0) + lz * Math.sin(r0), gz - lx * Math.sin(r0) + lz * Math.cos(r0)];
        const yAt = (lx, lz) => { const [wx, wz] = toW(lx, lz); return shape(wx, wz) - gy; };
        // a figure from the devata art (optional: it stays away until its picture has come), on a holder at x, y, z
        const fig = (img, x, y, z, H, delay = 0, color = s.color) => { const h = new THREE.Group(); h.position.set(x, y, z); g.add(h); kit.statue({ ...s, image: `img/devatas/art/${img}.webp`, optional: true, color }, h, { H, delay }); };
        // the stonework is modelled in Sculta (tools/models/story_kit.sculta and story_rocks.sculta) and laid with the
        // photographed, weathered stone (arch.js); `simple` is drawn meanwhile, and stays if the model never comes
        const sk = (part, simple, places, age) => arch(g, 'story_kit', simple, { part, places, age });
        // a round lotus seat of stone the yatri walks round (or climbs onto, when it is low)
        const ped = (x, z, rad, h) => { const sim = cyl(g, rad * 0.92, rad, h, stone, x, h / 2, z, 20); sk('lotus_seat', sim, [{ x, z, sx: rad / 0.9, sy: h / 0.5, sz: rad / 0.9 }]); solidG(g, x, z, 0, rad * 0.85, rad * 0.85, h); solidG(g, x, z, Math.PI / 4, rad * 0.85, rad * 0.85, h); };
        const fire = (x, y, z, size = 1) => { const fl = [0, 1, 2].map((k) => { const f = halo(k ? '#ffb04a' : '#ff5a14', (2.4 - k * 0.5) * size, 0.9); f.position.set(x, y + (0.5 + k * 0.45) * size, z); g.add(f); return f; });
          anims.push((t) => fl.forEach((f, k) => { f.scale.setScalar((2.4 - k * 0.5) * size * (1 + 0.12 * Math.sin(t * (9 + k * 3) + k))); })); };
        const leafMat = windMat({ vertexColors: true, roughness: 0.82 });
        const grove = [], leafy = (x, z, sc, seed, leaf) => { grove.push([x, z, sc, seed, leaf]); solidG(g, x, z, 0, 0.45 * sc, 0.45 * sc, 6 * sc); };
        // a rock: given `top` (the height the yatri stands on, in the station's frame), a boulder whose flat top is
        // there; without, a lumpier one only to be looked at
        // (or the lumpy one, given `part`, its highest point at `top`)
        const rock = (x, z, sx, sy, sz, ry = 0, top = null, part = top != null ? 'boulder' : 'boulder2') => {
          const m = mesh(new THREE.DodecahedronGeometry(1, 0), stone); m.scale.set(sx, sy, sz); m.rotation.set(0.2, ry, 0.1); m.position.set(x, yAt(x, z) + sy * 0.35, z); g.add(m);
          const y0 = yAt(x, z), h = top != null ? Math.max(0.4, top - y0) : sy * 1.3;
          arch(g, 'story_rocks', m, { part, places: [{ x, y: y0, z, ry, sx: sx * 0.95, sy: h / (part === 'boulder' ? 1 : 1.4), sz }] });
          return m; };

        if (s.id === 'story8') {
          // Gangasagar: a ghat of three wide steps where the river reaches the sea; the Ganga on her makara at its head,
          // and before her the ashes of Sagara's sons rising as sparks into light, freed by her water (SB 9.9)
          // (the steps, Ganga's pedestal and the arch of stone behind her: one model)
          const sg = new THREE.Group(); g.add(sg);
          for (let k = 0; k < 3; k++) box(sg, 16 - k * 3, 0.35, 10 - k * 2, stone, 0, 0.17 + k * 0.35, -k * 0.6); solidG(g, 0, 0, 0, 7.8, 4.8, 0.35); solidG(g, 0, -0.6, 0, 6.3, 3.8, 0.7); solidG(g, 0, -1.2, 0, 4.8, 2.8, 1.05);
          box(sg, 2.6, 1.1, 1.6, stone, 0, 1.6, -2.2); sk('sagar_ghat', sg, [{}]); fig('ganga', 0, 2.15, -2.2, 5.2, 0, '#9fd4ff');
          solidG(g, 0, -2.2, 0, 1.4, 0.9, 2.15); for (const x of [-2.55, 2.55]) solidG(g, x, -3.25, 0, 0.3, 0.3, 5.5);
          // the sage Kapila's hut a little way off, its door toward the ghat: a stone plinth, laterite walls, a thatch roof
          const hut = new THREE.Group(), hry = Math.atan2(10, 7); hut.position.set(-10, yAt(-10, -7), -7); hut.rotation.y = hry; g.add(hut);
          const hs = new THREE.Group(); hut.add(hs);
          box(hs, 4.2, 2.2, 3.4, stoneOf('#a88a62'), 0, 1.1, 0); const roof = mesh(new THREE.ConeGeometry(3.6, 2.2, 4), own(new THREE.MeshStandardMaterial({ color: C('#8a7442'), roughness: 1 }))); roof.position.y = 3.3; roof.rotation.y = Math.PI / 4; hs.add(roof);
          arch(hut, 'story_kit', hs, { part: 'kapila_hut' });
          solidG(g, -10, -7, hry, 2.45, 2.05, yAt(-10, -7) + 2.3);
          const sparks = Array.from({ length: low ? 12 : 26 }, (_, k) => { const sp = halo(k % 3 ? '#ffd27a' : '#bfe8ff', 0.35 + (k % 4) * 0.08, 0.85); g.add(sp); return { sp, a: k * 2.4, ph: k * 0.37 }; });
          anims.push((t) => { for (const q of sparks) { const u = (t * 0.12 + q.ph) % 1; q.sp.position.set(Math.sin(q.a) * (1.5 + u * 2.5), 1.2 + u * 9, 3.2 + Math.cos(q.a) * (1 + u * 2)); q.sp.material.opacity = 0.9 * Math.sin(u * Math.PI); } });
          const lg = new THREE.Group(); g.add(lg);
          for (const x of [-6.5, 6.5]) { cyl(lg, 0.22, 0.28, 3, stone, x, 1.5, 3.6, 10); const l = halo('#ffb54d', 1.4, 0.85); l.position.set(x, 3.2, 3.6); g.add(l); solidG(g, x, 3.6, 0, 0.4, 0.4, 3); }
          sk('lamp_pillar', lg, [{ x: -6.5, z: 3.6 }, { x: 6.5, z: 3.6 }]);
          return { look: 3, dist: 22, height: 3, r: 0, open: 15 };
        }
        if (s.id === 'story2') {
          // Madhuvana: a clearing in the honey-forest by the Yamuna, a ring of trees round a flat rock where the boy Dhruva
          // stands on one foot; Narada, who sent him there, on a stone at its edge; and above, the light of Vishnu coming
          for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283 + 0.3, rr = 13 + (k % 3) * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - Math.PI / 2) < 0.5) continue; leafy(Math.cos(a) * rr, Math.sin(a) * rr - 2, 1 + (k % 3) * 0.18, k + 3, ['#1f4a1c', '#6a9a3a']); }
          { let k = 0; modelBeds([{ names: ['tree1', 'tree3', 'tree4', 'tree2'], pts: grove.map(([x, z]) => { const [wx, wz] = toW(x, z); return [wx, gy + yAt(x, z) - 0.05, wz]; }), size: () => grove[k++][2], cast: true, far: true }], () => grove.forEach(([x, z, sc, seed, leaf]) => { const t = mesh(tree(3.6, BROAD, seed, leaf), leafMat); t.position.set(x, yAt(x, z) - 0.1, z); t.scale.setScalar(sc); t.rotation.y = seed; g.add(t); }), { rnd: rng(262), yard: true }); }
          rock(0, -2, 2.6, 1.3, 2.2, 0.4, 0.95); solidG(g, 0, -2, 0, 2.1, 1.8, 0.95); fig('dhruva', 0, 0.95, -2, 4.2, 0, '#ffe08a');
          ped(5.5, 2.5, 0.9, 0.7); fig('narada', 5.5, 0.7, 2.5, 3.4, 0.6, '#c9e0ff');
          const light = halo('#fff0b0', 9, 0.5); light.position.set(0, 10, -2); g.add(light);
          anims.push((t) => { light.material.opacity = 0.35 + 0.2 * Math.sin(t * 0.7); light.scale.setScalar(9 + Math.sin(t * 0.5) * 1.2); });
          return { look: 2.5, dist: 20, height: 2.5, r: 0, open: 17 };
        }
        if (s.id === 'story3') {
          // Kaliya's pool: the kadamba on its bank that the boy Krishna climbed to leap into the water (a boulder at its
          // foot, then a low branch: the yatri can climb up too), and Krishna dancing on the serpent's hoods in the pool
          const [px, pz] = toL(KALIYA.x, KALIYA.z), dx = px, dz = pz, dl = Math.hypot(dx, dz) || 1, ux = dx / dl, uz = dz / dl;
          const tx = ux * (dl - KALIYA.r - 17), tz = uz * (dl - KALIYA.r - 17), ty = yAt(tx, tz); // (on the dry bank, its branch over the shallows)
          const kad = new THREE.Group(); kad.position.set(tx, ty, tz); g.add(kad);
          // the kadamba (tree_kadamba): its two climbing boughs, wide enough to stand on, lie level out over the pool, their
          // top at 4.75; round golden flower-heads in its leaves. Without the model: simple shapes in its place
          { const [wx, wz] = toW(tx, tz); modelBeds([{ names: ['tree_kadamba'], pts: [[wx, gy + ty, wz, Math.atan2(ux, uz) + g.rotation.y]], size: () => 1, cast: true }], () => {
            const bark = own(new THREE.MeshStandardMaterial({ color: C('#5a4632'), roughness: 0.95 })); cyl(kad, 0.55, 0.85, 7, bark, 0, 3.5, 0, 10);
            for (const o of [-0.45, 0.45]) { const br = cyl(kad, 0.3, 0.4, 6, bark, ux * 2.6 + uz * o, 4.4, uz * 2.6 - ux * o, 8); br.rotation.order = 'YXZ'; br.rotation.set(Math.PI / 2, Math.atan2(ux, uz), 0); }
            kad.add(mesh(tree(0.1, [[3.2, 0, 7.6, 0], [2.6, 2.2, 7, 0.6], [2.6, -2, 7.1, -0.5], [2.3, 0.4, 6.9, 2.2], [2.3, -0.4, 7, -2.1], [2.1, 0.3, 9.1, 0.2]], 17, ['#1f4a1c', '#4f7f2c']), leafMat));
          }, { rnd: rng(263), yard: true }); }
          solidG(g, tx, tz, 0, 0.7, 0.7, 7); // (the trunk)
          // the way up: a boulder at the trunk's foot (top 2.2), then the branch (4.4), a hand's reach over the pool
          // (beside the branch, so a climb from its top reaches it: no more than 2.4 m below it, and its own top within reach
          // of the bank)
          const bx = tx + ux * 1.8 + uz * 2.1, bz = tz + uz * 1.8 - ux * 2.1, by = yAt(bx, bz), bTop = Math.max(by + 2.2, ty + 2.4);
          rock(bx, bz, 1.3, (bTop - by) / 1.28, 1.2, 0, bTop); solidG(g, bx, bz, 0, 0.95, 0.9, bTop);
          for (let k = 0; k < 4; k++) solidG(g, tx + ux * (1.2 + k * 1.2), tz + uz * (1.2 + k * 1.2), Math.atan2(ux, uz), 0.95, 0.65, ty + 4.75);
          { const [lx, lz] = toW(tx + ux * 4.4, tz + uz * 4.4); finds.push({ id: 'leaf:7', set: 'leaf', x: lx, y: gy + ty + 4.75, z: lz }); } // (a manuscript out on the branch)
          const wy = WL + 0.15 - gy; fig('kaliya-krishna', px, wy, pz, 5.6, 0, '#8fd0ff');
          const ring = halo('#9fe0ff', 7, 0.35); ring.position.set(px, wy + 0.3, pz); g.add(ring); anims.push((t) => { ring.scale.setScalar(7 + Math.sin(t * 1.6) * 0.8); });
          return { look: 3, dist: 22, height: 3, r: 0, open: 17 };
        }
        if (s.id === 'story4') {
          // Gaurikund: a warm pool below the snows, its steam rising, where Parvati kept her tapas through heat and snow;
          // she sits on a stone seat at its edge, a lamp before her
          const [px, pz] = toL(GAURI.x, GAURI.z), dl = Math.hypot(px, pz) || 1, ux = px / dl, uz = pz / dl;
          const sx = ux * (dl - GAURI.r - 17), sz = uz * (dl - GAURI.r - 17), sy = yAt(sx, sz); // (on the dry bank)
          const sry = Math.atan2(ux, uz), seat = box(g, 3, 0.8, 2.4, stone, sx, sy + 0.4, sz); seat.rotation.y = sry; solidG(g, sx, sz, sry, 1.5, 1.2, sy + 0.8);
          sk('gauri_seat', seat, [{ x: sx, y: sy, z: sz, ry: sry }]);
          fig('parvati', sx, sy + 0.8, sz, 4.4, 0, '#ffd0e0');
          const lx = sx - ux * 2.2, lz = sz - uz * 2.2, ly = yAt(lx, lz);
          sk('deepa', box(g, 0.5, 0.25, 0.5, stone, lx, ly + 0.12, lz), [{ x: lx, y: ly, z: lz }]); const lmp = halo('#ffb54d', 1, 0.9); lmp.position.set(lx, ly + 0.55, lz); g.add(lmp);
          const steam = Array.from({ length: low ? 6 : 14 }, (_, k) => { const st = halo('#f4f6ff', 3, 0.25); g.add(st); return { st, a: k * 2.1, ph: k / 14 }; });
          const wy = WL + 0.3 - gy; anims.push((t) => { lmp.scale.setScalar(1 + 0.12 * Math.sin(t * 11)); for (const q of steam) { const u = (t * 0.09 + q.ph) % 1; q.st.position.set(px + Math.sin(q.a) * (4 + q.ph * 9), wy + u * 7, pz + Math.cos(q.a) * (4 + q.ph * 9)); q.st.scale.setScalar(2.5 + u * 5); q.st.material.opacity = 0.28 * Math.sin(u * Math.PI); } });
          // (rocks round about, pushed clear of her seat)
          for (const [a, d] of [[0.6, 4.5], [2.3, 5.5], [4.1, 4.8], [5.2, 6]]) {
            let x = Math.cos(a) * d, z = Math.sin(a) * d; const ex = x - sx, ez = z - sz, e = Math.hypot(ex, ez) || 1;
            if (e < 3.6) { x = sx + ex / e * 3.6; z = sz + ez / e * 3.6; }
            rock(x, z, 1 + (a % 1), 0.8, 1.1, a);
          }
          return { look: 2.5, dist: 20, height: 2.5, r: 0, open: 15 };
        }
        if (s.id === 'story5') {
          // the race round the world: at Meru's eastern foot, a round terrace of three steps; on it the fruit of wisdom on a
          // pillar, Ganesha on one side, Kartikeya on the other, and a peacock-blue pennant (the race is run round Meru)
          // (the terrace and the pillar: one model; a lotus seat under each of the two brothers)
          const tg = new THREE.Group(); g.add(tg);
          for (let k = 0; k < 3; k++) cyl(tg, 9 - k * 1.6, 9.2 - k * 1.6, 0.3, stone, 0, 0.15 + k * 0.3, 0, 32);
          solidG(g, 0, 0, 0, 8.4, 8.4, 0.3); solidG(g, 0, 0, Math.PI / 4, 8.4, 8.4, 0.3); solidG(g, 0, 0, 0, 6.9, 6.9, 0.6); solidG(g, 0, 0, Math.PI / 4, 6.9, 6.9, 0.6); solidG(g, 0, 0, 0, 5.4, 5.4, 0.9); solidG(g, 0, 0, Math.PI / 4, 5.4, 5.4, 0.9);
          cyl(tg, 0.4, 0.5, 2.6, stone, 0, 2.2, 0, 16); solidG(g, 0, 0, 0, 0.55, 0.55, 3.5); sk('race_terrace', tg, [{}]);
          const seats = new THREE.Group(); g.add(seats);
          for (const x of [-4, 4]) { cyl(seats, 0.82, 0.9, 0.5, stone, x, 1.15, 1.5, 20); solidG(g, x, 1.5, 0, 0.78, 0.78, 1.4); solidG(g, x, 1.5, Math.PI / 4, 0.78, 0.78, 1.4); }
          sk('lotus_seat', seats, [{ x: -4, y: 0.9, z: 1.5 }, { x: 4, y: 0.9, z: 1.5 }]);
          const fruit = mesh(new THREE.SphereGeometry(0.55, 20, 14), own(new THREE.MeshStandardMaterial({ color: C('#ffb23a'), emissive: C('#ff8a1a'), emissiveIntensity: 0.6, roughness: 0.4 }))); fruit.scale.y = 1.2; fruit.position.y = 4.1; g.add(fruit);
          const fg = halo('#ffd27a', 3.2, 0.7); fg.position.y = 4.1; g.add(fg); anims.push((t) => { fruit.rotation.y = t * 0.6; fg.material.opacity = 0.55 + 0.2 * Math.sin(t * 2); });
          fig('ganesha', -4, 1.4, 1.5, 3.6, 0, '#ffcf8a'); fig('kartikeya', 4, 1.4, 1.5, 3.8, 0.5, '#9fd0ff');
          cyl(g, 0.1, 0.12, 7, gold, 6.5, 4.4, -3, 8); const flag = banner(own, 2.4, 1.2, '#1c6f8f', { time, emblem: 'feather' }); flag.position.set(6.5, 7.3, -3); g.add(flag);
          anims.push((t) => { flag.rotation.y = Math.sin(t * 1.7) * 0.35; });
          return { look: 3, dist: 22, height: 3, r: 0, open: 15 };
        }
        if (s.id === 'story6') {
          // Sarama's search: a cave in a rock outcrop of the dry western hills, where the Panis hid the cows; the hound of
          // the gods stands at its mouth (the cows are to be found in the hills round it)
          // the cave itself: a mass of rock with an arched mouth and black depth (the half-disc of dark meanwhile)
          const my = yAt(0, -4.2), mouth = new THREE.Mesh(own(new THREE.CircleGeometry(2.2, 24, 0, Math.PI)), own(new THREE.MeshBasicMaterial({ color: C('#0a0806') }))); mouth.position.set(0, my + 0.05, -4.2); g.add(mouth);
          arch(g, 'story_rocks', mouth, { part: 'cave_mouth', places: [{ x: 0, y: my, z: -4.2 }] });
          for (const x of [-3.1, 3.1]) solidG(g, x, -8.4, 0, 1.5, 3.6, my + 4); solidG(g, 0, -9.2, 0, 1.7, 3.0, my + 4);
          // and broken rock at its flanks
          const rocks = [[-6.6, -5.2, 2.4, 2.6, 2.2], [6.5, -4.8, 2.2, 2.3, 2], [-9, -2.6, 1.5, 1.4, 1.4], [8.9, -2.2, 1.3, 1.2, 1.2]];
          for (const [x, z, sx, sy, sz] of rocks) { const top = yAt(x, z) + sy * 1.1; rock(x, z, sx, sy, sz, x * 0.3, top, 'boulder2'); solidG(g, x, z, 0, sx * 0.75, sz * 0.7, top); }
          ped(0, 1.5, 0.9, 0.5); fig('sarama', 0, 0.5, 1.5, 3, 0, '#e8d2a0');
          return { look: 2, dist: 18, height: 2, r: 0, open: 14 };
        }
        if (s.id === 'story7') {
          // Bhrigu's test, on the bank of the Sarasvati: the sages' square fire altar, their grass mats in a half circle
          // round it, and Bhrigu standing, come back to tell them which god is greatest
          const vg = new THREE.Group(); g.add(vg); box(vg, 2.6, 0.4, 2.6, stone, 0, 0.2, 0); box(vg, 1.9, 0.4, 1.9, stone, 0, 0.6, 0); sk('yajna_vedi', vg, [{}]);
          solidG(g, 0, 0, 0, 1.4, 1.4, 0.8); fire(0, 0.8, 0, 1.1);
          const mat = own(new THREE.MeshStandardMaterial({ color: C('#b9a463'), roughness: 1 }));
          for (let k = 0; k < 7; k++) { const a = Math.PI * (0.15 + (k / 6) * 0.7), x = Math.cos(a) * 5, z = -Math.sin(a) * 5; const m = mesh(new THREE.BoxGeometry(1.4, 0.06, 1), mat); m.position.set(x, yAt(x, z) + 0.04, z); m.rotation.y = -a; g.add(m); }
          ped(0, 4.5, 0.8, 0.5); fig('bhrigu', 0, 0.5, 4.5, 3.8, 0, '#ffe3a0');
          return { look: 2.5, dist: 18, height: 2.5, r: 0, open: 13 };
        }
      }
      if (s.kind === 'story' && /ganga/i.test(s.title)) {
        // she comes down from the mountain: the ghat is turned to face the highest slope near it (away from the way
        // the yatri comes), the falls stand at the foot of that slope, and a stream runs down to their lip from the
        // snows above; below the falls her water runs over the ground into the ghat's tank
        const gH = (a, d) => { const r = g.rotation.y, lx = Math.sin(a) * d, lz = Math.cos(a) * d; return field(g.position.x + lx * Math.cos(r) + lz * Math.sin(r), g.position.z - lx * Math.sin(r) + lz * Math.cos(r)) - g.position.y; };
        let best = -Infinity, aM = Math.PI; for (let k = 10; k <= 30; k++) { const a = (k / 36) * Math.PI * 2, sc = gH(a, 45) + gH(a, 60) * 0.5; if (sc > best) { best = sc; aM = a; } }
        const th = aM - Math.PI, gg = new THREE.Group(); gg.rotation.y = th; g.add(gg);
        const B = binner(), FZ = -15, rot = g.rotation.y + th, c0 = Math.cos(rot), s0 = Math.sin(rot);
        const toW = (lx, lz) => [g.position.x + lx * c0 + lz * s0, g.position.z - lx * s0 + lz * c0];
        // (the ground here may fall away to one side: the pool is a stone tank whose water stands just above the highest
        // ground under it, the terrace above that, and every wall goes down to the lowest ground)
        const H0 = (lx, lz) => { const [wx, wz] = toW(lx, lz); return field(wx, wz) - g.position.y; };
        const span = (x0, x1, z0, z1) => { let lo = Infinity, hi = -Infinity; for (let x = x0; x <= x1; x += 2) for (let z = z0; z <= z1; z += 2) { const [wx, wz] = toW(x, z), h = field(wx, wz) - g.position.y; lo = Math.min(lo, h); hi = Math.max(hi, h); } return [lo, hi]; };
        const [tLo, tHi] = span(-8, 8, -3, 5), [pLo, pHi] = span(-7, 7, FZ - 5, -4);
        const poolY = pHi + 0.15, top = Math.max(tHi + 0.3, poolY + 0.6), deep = Math.min(tLo, pLo) - 0.6;
        const [fx, fz] = toW(0, FZ);
        // the terrace, on its foundation
        B.add(stone, P(new THREE.BoxGeometry(16, top - deep, 8), 0, (top + deep) / 2, 1));
        // (a parapet on the side away from the way the yatri comes; the near side is open, to walk onto)
        const comeX = -Math.sin(th);
        for (const sx of [-1, 1]) if (Math.abs(comeX) < 0.35 || Math.sign(comeX) !== sx) B.add(stone, P(new THREE.BoxGeometry(0.5, 0.7, 8), sx * 7.75, top + 0.35, 1));
        const solid = (lx, lz, hw, hd, y) => { const [wx, wz] = toW(lx, lz); platforms.push({ x: wx, z: wz, c: Math.cos(rot), s: Math.sin(rot), hw, hd, top: g.position.y + y }); };
        solid(0, 1, 8, 4, top);
        // steps up onto it from the open side, down to the ground there
        if (Math.abs(comeX) >= 0.35) { const sx = Math.sign(comeX), gy0 = Math.max(deep + 0.6, H0(sx * 10, 1)), rise = top - gy0;
          const m = Math.max(0, Math.ceil(rise / 0.4)), stepH = rise / Math.max(1, m);
          for (let k = 1; k < m + 1; k++) { const y = top - k * stepH, x = sx * (8 + k * 0.7 - 0.35); if (y <= gy0 - 0.05) break;
            B.add(stone, P(new THREE.BoxGeometry(0.7, y - deep, 6), x, (y + deep) / 2, 1)); solid(x, 1, 0.35, 3, y); } }
        // the steps, down to under the water
        const n = Math.max(2, Math.ceil((top - poolY + 0.3) / 0.3)), sh = (top - poolY + 0.3) / n;
        for (let k = 0; k < n; k++) { const y = top - (k + 1) * sh; B.add(stone, P(new THREE.BoxGeometry(14, y - deep, 0.62), 0, (y + deep) / 2, -3 - k * 0.6 - 0.3)); solid(0, -3 - k * 0.6 - 0.3, 7, 0.31, y); }
        const z1 = -3 - n * 0.6;
        // the tank: walled on both sides and at its head, from the last step to the foot of the falls
        const len = Math.abs(z1 - (FZ - 5)), pz = (z1 + FZ - 5) / 2, wallTop = poolY + 0.45;
        for (const sx of [-1, 1]) B.add(stone, P(new THREE.BoxGeometry(1, wallTop - deep, len), sx * 7.5, (wallTop + deep) / 2, pz));
        B.add(stone, P(new THREE.BoxGeometry(16, wallTop - deep, 1), 0, (wallTop + deep) / 2, FZ - 5.5));
        const sheet = new THREE.Mesh(own(new THREE.PlaneGeometry(14, len)), water); sheet.rotation.x = -Math.PI / 2; sheet.position.set(0, poolY, pz); sheet.receiveShadow = true; gg.add(sheet);
        // a domed pavilion at each front corner, and a lamp pillar beside it
        const lamps = [];
        for (const sx of [-1, 1]) {
          const cx = sx * 6, cz = 3.4;
          for (const [px, pz2] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.add(stone, P(new THREE.CylinderGeometry(0.14, 0.17, 2.6, 8), cx + px * 0.95, top + 1.3, cz + pz2 * 0.95));
          B.add(stone, P(new THREE.BoxGeometry(2.4, 0.3, 2.4), cx, top + 2.75, cz));
          B.add(stone, P(new THREE.SphereGeometry(1.05, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), cx, top + 2.9, cz));
          kalasha(gg, top + 4.15, 0.45, cx, cz);
          const lx = sx * 4, lz = -2.2;
          B.add(stone, P(new THREE.CylinderGeometry(0.28, 0.38, 3.2, 10), lx, top + 1.6, lz));
          for (let k = 0; k < 3; k++) B.add(stone, P(new THREE.CylinderGeometry(0.55 - k * 0.1, 0.55 - k * 0.1, 0.1, 12), lx, top + 1.4 + k * 0.75, lz));
          for (let k = 0; k < 3; k++) { const f = halo('#ffb54d', 0.9, 0.85); f.position.set(lx, top + 1.6 + k * 0.75, lz); gg.add(f); lamps.push(f); }
          const f = halo('#ffc56a', 1.3, 0.9); f.position.set(lx, top + 3.45, lz); gg.add(f); lamps.push(f);
        }
        // Ganga, on a lotus in the water before the falls
        const gz = z1 - 3.2;
        B.add(stone, P(new THREE.CylinderGeometry(1.3, 1.5, poolY + 1.1 - deep, 20), 0, (poolY + 1.1 + deep) / 2, gz));
        for (let k = 0; k < 10; k++) { const pet = new THREE.SphereGeometry(0.75, 10, 6); pet.scale(0.45, 0.25, 1); pet.translate(0, 0, 1.05); pet.rotateX(-0.35); B.add(gold, P(pet, 0, poolY + 1.15, gz, (k / 10) * Math.PI * 2)); }
        if (kit?.statue) { const holder = new THREE.Group(); holder.position.set(0, poolY + 1.2, gz); gg.add(holder); kit.statue({ ...s, image: 'img/devatas/art/ganga.webp', optional: true, color: '#9fd4ff' }, holder, { H: 7 }); }
        // lamps floating on the water, drifting slowly
        const floats = [], LR = rng(616);
        for (let k = 0; k < (low ? 8 : 16); k++) {
          const leaf = new THREE.Mesh(own(new THREE.CircleGeometry(0.22, 10)), own(new THREE.MeshStandardMaterial({ color: C('#4f7d2f'), roughness: 0.8 }))); leaf.rotation.x = -Math.PI / 2; gg.add(leaf);
          const f = halo('#ffb54d', 0.7, 0.9); gg.add(f); floats.push({ leaf, f, x: (LR() - 0.5) * 12, z: z1 - 1 - LR() * (len - 6), ph: LR() * 6.28, sp: 0.15 + LR() * 0.25 });
        }
        anims.push((t) => {
          for (const q of floats) { const x = q.x + Math.sin(t * q.sp + q.ph) * 0.8, z = q.z + Math.cos(t * q.sp * 0.7 + q.ph) * 0.6; q.leaf.position.set(x, poolY + 0.03, z); q.f.position.set(x, poolY + 0.16, z); q.f.material.opacity = 0.7 + Math.sin(t * 9 + q.ph) * 0.15; }
          lamps.forEach((f, k) => { f.material.opacity = 0.72 + Math.sin(t * 10 + k * 1.7) * 0.13; });
        });
        B.flush(gg, 'ghat');
        const fall = mountainStream(gg, toW, poolY, FZ - 5.5);
        return { look: 6, dist: 24, height: 2 + top, r: 7.5, fall };
      }
      // Varaha raises the Earth from the waters (SB 3.13): steps down into the ocean, and the Earth rising
      if (s.kind === 'story' && /varaha/i.test(s.title)) {
        // seaward is the station's own -z. The land is laid level from here to the shore and shelves away under the steps
        // (GHAT, in land0 above), so every stone below lies on the ground, and each has a floor at the height it is drawn:
        // a paved way, a terrace at the water's edge with a pavilion at each landward corner, and even steps from the
        // terrace down into the sea; and beside it the jetty of the nauka (tools/models/ghat_kit.sculta)
        const seaDir = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y);
        const V0 = GHAT.v0, TOP = 0.12, RISE = 0.3, RUN = 0.66, STEPS = 14;
        let deepD = V0 + 10; for (; deepD < 200; deepD++) if (shape(g.position.x + seaDir.x * deepD, g.position.z + seaDir.z * deepD) < WL - 5) break;
        const flags = Math.max(1, Math.round((V0 - 7 - 4.5) / 3.06)), fl = (V0 - 7 - 4.5) / flags;
        arch(g, 'ghat_kit', null, { part: 'sea_way', places: Array.from({ length: flags }, (_, k) => ({ y: 0.07, z: -4.5 - (k + 0.5) * fl, sz: fl / 3.06 })) });
        solidG(g, 0, -4.5 - flags * fl / 2, 0, 2.5, flags * fl / 2, 0.07);
        arch(g, 'ghat_kit', null, { part: 'sea_terrace', places: [{ y: TOP, z: -(V0 - 3.5) }] }); solidG(g, 0, -(V0 - 3.5), 0, 8.6, 3.6, TOP);
        arch(g, 'ghat_kit', null, { part: 'sea_step', age: 'ghat', places: Array.from({ length: STEPS }, (_, k) => ({ y: TOP - RISE * (k + 1), z: -(V0 + RUN * (k + 0.5)) })) });
        for (let k = 0; k < STEPS; k++) solidG(g, 0, -(V0 + RUN * (k + 0.5)), 0, 7, RUN / 2 + 0.01, TOP - RISE * (k + 1));
        arch(g, 'ghat_kit', null, { part: 'chhatri', places: [-6.9, 6.9].map((x) => ({ x, y: TOP, z: -(V0 - 5.3) })) }); for (const x of [-6.9, 6.9]) solidG(g, x, -(V0 - 5.3), 0, 1.4, 1.4, TOP + 0.2);
        // a lantern at each seaward corner of the terrace (tools/models/bridge_props.sculta), its flame breathing: a hot
        // core in a wider glow
        const LX = 7.9, LZ = -(V0 - 0.7);
        arch(g, 'bridge_props', null, { part: 'lamppost', places: [-LX, LX].map((x) => ({ x, y: TOP, z: LZ, sx: 1.3, sy: 1.3, sz: 1.3 })) });
        const lampGlows = [-LX, LX].map((x, k) => { const outer = halo('#ffa040', 3.4, 0.85), core = halo('#fff0c8', 1.1, 0.95);
          for (const h of [outer, core]) { h.position.set(x, TOP + 2.08 * 1.3, LZ); g.add(h); } return { outer, core, ph: k * 2.1 }; });
        anims.push((t) => { for (const q of lampGlows) { const k = 1 + 0.1 * Math.sin(t * 7.3 + q.ph) + 0.05 * Math.sin(t * 17.1 + q.ph * 2); q.outer.scale.setScalar(3.4 * k); q.core.scale.setScalar(1.1 * (2 - k)); q.outer.material.opacity = 0.75 + 0.12 * Math.sin(t * 11 + q.ph); } });
        { const [jx, jz] = GHAT.to(-9.85, V0 - 1.5); jetty(jx, jz, Math.atan2(seaDir.x, seaDir.z), 1.2, -1); }

        // Varaha, a colossus standing in the sea: the golden image (img/devatas/art/varaha.webp) as tall as a temple,
        // turned always toward the one who looks (about the upright), cut off at the water's surface so that he
        // stands in it to his lotus. Unlit, and drawn as the image was made: he is his own light, by day or by night
        const EZ = -(deepD + 9), seaY = WL - g.position.y;
        const V = new THREE.Group(); V.position.set(0, seaY, EZ); g.add(V);
        const VH = 30, PXH = VH / 768, VW = 464 * PXH, SEA_ROW = 640; // the image is 464 × 768; the sea meets him at row 640
        const vTex = own(new THREE.TextureLoader().load('img/devatas/art/varaha.webp')); vTex.colorSpace = THREE.SRGBColorSpace; vTex.anisotropy = 8;
        const vMat = own(new THREE.MeshBasicMaterial({ map: vTex, alphaTest: 0.4, toneMapped: false, side: THREE.DoubleSide }));
        vMat.onBeforeCompile = (sh) => {
          sh.uniforms.uSea = { value: WL + 0.03 };
          sh.vertexShader = 'varying float vWy;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWy = (modelMatrix * vec4(transformed, 1.)).y;');
          sh.fragmentShader = 'uniform float uSea; varying float vWy;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n if (vWy < uSea) discard;');
        };
        vMat.customProgramCacheKey = () => 'varaha-sea';
        const vGeo = own(new THREE.PlaneGeometry(VW, VH)); vGeo.translate(0, VH / 2 - (768 - SEA_ROW) * PXH, 0);
        const fig = new THREE.Mesh(vGeo, vMat); V.add(fig);
        const aura = halo('#ffcf7a', VH * 1.4, 0.3); aura.position.set(0, VH * 0.42, -1.5); V.add(aura);

        // the Earth, on his raised hand (where the image holds a small one: column 388, row 165) and a little before it,
        // larger: lands and seas, a layer of cloud, and the blue of her air at the rim
        const ER = VH * 0.115, EX = (388 - 232) * PXH, EY = (SEA_ROW - 165) * PXH, EZf = 1.6;
        const sphereTex = (fill) => { const t = canvasTexture(512, (d) => { for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x++) {
            const lon = (x / 512) * 6.283, lat = (y / 256 - 0.5) * 3.1416, cl = Math.cos(lat); fill(d, (y * 512 + x) * 4, cl * Math.cos(lon), Math.sin(lat), cl * Math.sin(lon)); }
          for (let i = 512 * 256 * 4; i < d.length; i += 4) d[i + 3] = 255; }, true);
          t.repeat.set(1, 0.5); t.offset.set(0, 0.5); return own(t); }; // the map fills the canvas's upper half
        const mixc = (a, b, k) => a.map((v, j) => v + (b[j] - v) * k);
        const landTex = sphereTex((d, i, px, py, pz) => {
          const n = fbm(px * 2.2 + 5, pz * 2.2 + py * 1.7, 5), al = Math.abs(py); let c;
          if (al > 0.9 + (n - 0.5) * 0.14) c = [236, 242, 248];
          else if (n > 0.52) {
            const dry = smooth(0.12, 0.4, al) * (1 - smooth(0.5, 0.68, al)) * smooth(0.48, 0.6, fbm(px * 4 + 1, pz * 4 + py * 3, 3));
            c = mixc(mixc([58, 102, 46], [184, 152, 98], dry), [118, 100, 80], smooth(0.62, 0.74, n));
          } else c = mixc([12, 38, 92], [36, 104, 156], smooth(0.44, 0.52, n));
          d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; });
        const cloudTex = sphereTex((d, i, px, py, pz) => { const a = smooth(0.6, 0.78, fbm(px * 3.4 + 11, pz * 3.4 + py * 3.4, 5)); d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(a * 235); });
        const E = new THREE.Group(); V.add(E);
        // (lit by her own light, like Varaha, day or night: only darkening a little toward her rim, so she is round)
        const selfLit = (opts) => { const m = own(new THREE.MeshBasicMaterial({ toneMapped: false, ...opts }));
          m.onBeforeCompile = (sh) => {
            sh.vertexShader = 'varying float vLimb;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vLimb = max(0., dot(normalize(normalMatrix * normal), normalize(-mvPosition.xyz)));');
            sh.fragmentShader = 'varying float vLimb;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= .42 + .58 * pow(vLimb, .55);');
          };
          m.customProgramCacheKey = () => 'self-lit'; return m; };
        const earth = new THREE.Mesh(own(new THREE.SphereGeometry(ER, 56, 36)), selfLit({ map: landTex, color: C('#f2f2f2') }));
        const clouds = new THREE.Mesh(own(new THREE.SphereGeometry(ER * 1.025, 48, 32)), selfLit({ map: cloudTex, transparent: true, depthWrite: false, opacity: 0.55 }));
        const air = new THREE.Mesh(own(new THREE.SphereGeometry(ER * 1.12, 48, 32)), own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
          vertexShader: 'varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
          fragmentShader: 'varying vec3 vN, vV; void main(){ float r = 1. - abs(dot(vN, vV)); gl_FragColor = vec4(vec3(.36, .64, 1.) * pow(r, 3.5) * .6, 1.); }' })));
        E.add(earth, clouds, air);
        // the photographed Earth (NASA's Blue Marble, img/earth) in place of the drawn one once it has come
        new THREE.TextureLoader().load('img/earth/blue_marble.webp', (bm) => {
          if (gone) { bm.dispose(); return; }
          own(bm); bm.colorSpace = THREE.SRGBColorSpace; bm.anisotropy = 8;
          earth.material.map = bm; earth.material.color.set('#ffffff'); earth.material.needsUpdate = true;
        });

        // the water still pouring off her as she comes up out of the sea: a curtain of streams from her lower half
        // down to the surface, spray where it lands, and the sea breaking white around it and round Varaha's legs
        const fall = waterSheetMaterial(own, { streams: 15 });
        const fallGeo = own(new THREE.CylinderGeometry(ER * 0.86, ER * 1.08, 1, 40, 1, true)); fallGeo.translate(0, -0.5, 0);
        const curtain = new THREE.Mesh(fallGeo, fall.mat); V.add(curtain);
        const foamMat = (inner, outer, speed) => { const U = { uTime: { value: 0 }, uA: { value: 1 } };
          return { U, mat: own(new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
            vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
            fragmentShader: `uniform float uTime, uA; varying vec2 vP;
              float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
              float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
              void main(){
                float r = length(vP), a = atan(vP.y, vP.x);
                float rings = smoothstep(.55, .95, fract(r * .32 - uTime * ${speed.toFixed(2)}));
                float br = n(vec2(a * 7., r * .9 - uTime * .7)) * .6 + n(vec2(a * 19., r * 2.3 + uTime * .4)) * .4;
                float f = clamp(rings * smoothstep(.35, .75, br) * 1.1 + smoothstep(.62, .9, br) * .5, 0., 1.) * smoothstep(${inner.toFixed(2)}, ${(inner + 1.2).toFixed(2)}, r) * (1. - smoothstep(${(outer * 0.55).toFixed(2)}, ${outer.toFixed(2)}, r));
                gl_FragColor = vec4(vec3(.92, .96, 1.), f * .55 * uA);
              }` })) }; };
        const surf = (inner, outer, speed, x, z) => { const fm = foamMat(inner, outer, speed), m = new THREE.Mesh(own(new THREE.RingGeometry(inner, outer, 64, 4)), fm.mat);
          m.rotation.x = -Math.PI / 2; m.position.set(x, 0.06, z); V.add(m); return fm; };
        const legFoam = surf(2.2, 11, 0.22, 0, 0), fallFoam = surf(ER * 0.9, ER * 4, 0.45, EX, EZf);
        const mistM = own(new THREE.SpriteMaterial({ map: glowTex, color: C('#eef6ff'), transparent: true, opacity: 0.25, depthWrite: false }));
        const mist = Array.from({ length: low ? 8 : 16 }, () => { const sp = new THREE.Sprite(mistM); sp.userData = { a: Math.random() * 6.283, r: ER * (0.9 + Math.random() * 1.1), sp: 0.4 + Math.random() * 0.6, s: 2.5 + Math.random() * 3 }; V.add(sp); return sp; });

        // she rises when the yatri comes near (and is under the sea again once they are far): up out of the water to
        // his hand over eight seconds, pouring; then held there, turning, the water thinning to a few streams
        const wp = new THREE.Vector3(); let t0 = -1;
        anims.push((t) => {
          V.getWorldPosition(wp);
          const cam = camera.position, dist = Math.hypot(cam.x - wp.x, cam.z - wp.z);
          V.rotation.y = Math.atan2(cam.x - wp.x, cam.z - wp.z) - g.rotation.y;
          if (t0 < 0 && dist < 120) t0 = t; else if (t0 >= 0 && dist > 220) t0 = -1;
          const k = t0 < 0 ? 0 : smooth(0, 8, t - t0), held = t0 < 0 ? 0 : smooth(8, 11, t - t0);
          const ey = -ER * 2.6 + (EY + ER * 2.6) * k + Math.sin(t * 0.8) * 0.12 * held;
          E.position.set(EX, ey, EZf); earth.rotation.y = t * 0.08; clouds.rotation.y = t * 0.11;
          const top = ey - ER * 0.45, len = Math.max(0, top), flow = len > 0.3 ? 1 - held * 0.2 : 0;
          curtain.visible = len > 0.3; curtain.position.set(EX, top, EZf); curtain.scale.y = Math.max(0.01, len);
          fall.U.uTime.value = t; fall.U.uFlow.value = flow;
          legFoam.U.uTime.value = fallFoam.U.uTime.value = t; fallFoam.U.uA.value = curtain.visible ? 0.6 + flow * 0.4 : 0;
          mistM.opacity = 0.22 * (curtain.visible ? flow : 0);
          for (const m of mist) { const d = m.userData, q = (t * d.sp * 0.25 + d.a) % 1; m.position.set(EX + Math.cos(d.a) * d.r, 0.4 + q * 3.5, EZf + Math.sin(d.a) * d.r); m.scale.setScalar(d.s * (0.6 + q)); }
        });
        // the yatri stands at the station and looks out to where the Earth rises
        const look = g.position.clone().addScaledVector(seaDir, -EZ); reefs.push({ x: look.x, z: look.z, r: 6 });
        return { look: 3, dist: 22, height: 3, r: 4, toward: [look.x, look.z], face: [look.x, look.z] };
      }
      // the fate of this world: a fire altar, for the burning at the end of each day of Brahma (SB 3.11.30)
      // The burning at the end of Brahma's day, when fire from Sankarshana's mouth consumes the three worlds
      // (SB 3.11.30): a court of scorched black stone, eight basalt pillars carrying iron braziers round it, and a
      // stepped altar whose dark stone is split by glowing cracks, the fire on it and embers and smoke going up
      if (s.kind === 'light') {
        const B = binner(), drop = dropUnder(g, 9.5);
        const crack = canvasTex(512, 512, (c, W, H) => {
          c.fillStyle = '#26211e'; c.fillRect(0, 0, W, H);
          for (let i = 0; i < 900; i++) { const v = 26 + Math.random() * 26; c.fillStyle = `rgb(${v},${v - 3},${v - 6})`; c.fillRect(Math.random() * W, Math.random() * H, 3 + Math.random() * 7, 3 + Math.random() * 7); }
          c.strokeStyle = '#0f0b09'; c.lineWidth = 3; for (let y = 0; y < H; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
          for (let y = 0; y < H; y += 64) for (let x = (y / 64) % 2 ? 0 : 48; x < W; x += 96) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 64); c.stroke(); }
        }, [2, 2]);
        const glowCr = canvasTex(512, 512, (c, W, H) => {
          c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.strokeStyle = '#ff7a24'; c.lineCap = 'round';
          for (let i = 0; i < 26; i++) { let x = Math.random() * W, y = Math.random() * H; c.lineWidth = 1.5 + Math.random() * 3; c.beginPath(); c.moveTo(x, y);
            for (let k = 0; k < 7; k++) { x += (Math.random() - 0.5) * 70; y += (Math.random() - 0.5) * 70; c.lineTo(x, y); } c.stroke(); }
        }, [2, 2]);
        const basalt = own(new THREE.MeshStandardMaterial({ map: crack, roughness: 0.92, color: C('#8d8783') }));
        const lava = own(new THREE.MeshStandardMaterial({ map: crack, color: C('#8d8783'), roughness: 0.85, emissive: C('#ff6a1e'), emissiveMap: glowCr, emissiveIntensity: 1.4 }));
        const iron = own(new THREE.MeshStandardMaterial({ color: C('#2b2826'), metalness: 0.7, roughness: 0.55 }));
        // the court: two round steps of black stone on a foundation, the ground round it scorched
        const scorch = new THREE.Mesh(own(new THREE.CircleGeometry(14, 48)), own(new THREE.MeshBasicMaterial({ color: C('#120b07'), transparent: true, opacity: 0.6, depthWrite: false })));
        scorch.rotation.x = -Math.PI / 2; scorch.position.y = 0.05; g.add(scorch);
        B.add(basalt, P(new THREE.CylinderGeometry(9.5, 9.7, 0.3 + drop, 40), 0, (0.3 - drop) / 2, 0));
        B.add(basalt, P(new THREE.CylinderGeometry(8.6, 8.6, 0.3, 40), 0, 0.45, 0));
        solidRound(g, 9.5, 0.3); solidRound(g, 8.6, 0.6);
        // the altar: three square tiers of the cracked stone, turned a sixteenth so a corner faces the way in
        [[6, 0.8], [4.4, 0.8], [2.8, 0.7]].reduce((y, [w, h]) => { B.add(lava, P(new THREE.BoxGeometry(w, h, w), 0, y + h / 2, 0, Math.PI / 4)); solidG(g, 0, 0, Math.PI / 4, w / 2, w / 2, y + h); return y + h; }, 0.6);
        // the eight pillars and their braziers, round the court's edge
        const fires = [];
        for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8, x = Math.sin(a) * 7.6, z = Math.cos(a) * 7.6;
          B.add(basalt, P(new THREE.BoxGeometry(0.9, 0.4, 0.9), x, 0.8, z, a)); B.add(basalt, P(new THREE.CylinderGeometry(0.32, 0.4, 3.6, 8), x, 2.8, z));
          B.add(basalt, P(new THREE.BoxGeometry(0.8, 0.3, 0.8), x, 4.75, z, a));
          B.add(iron, P(new THREE.CylinderGeometry(0.55, 0.25, 0.45, 12, 1, true), x, 5.12, z)); B.add(iron, P(new THREE.TorusGeometry(0.55, 0.05, 6, 16).rotateX(Math.PI / 2), x, 5.34, z));
          solidG(g, x, z, a, 0.45, 0.45, 5);
          const f = halo(k % 2 ? '#ffb04a' : '#ff7a24', 1.6, 0.9); f.position.set(x, 5.7, z); g.add(f); fires.push(f); }
        // the fire on the altar
        const flames = [0, 1, 2, 3, 4].map((k) => { const f = halo(k % 2 ? '#ffb04a' : '#ff5a14', 4.2 - k * 0.55, 0.9); f.position.set((k - 2) * 0.3, 3.6 + k * 0.8, 0); g.add(f); return f; });
        const heat = halo('#ff7a2a', 14, 0.28); heat.position.y = 4.5; g.add(heat);
        // embers going up, and smoke
        const embers = [], smokeM = own(new THREE.SpriteMaterial({ map: glowTex, color: C('#2a2420'), transparent: true, opacity: 0.35, depthWrite: false }));
        for (let k = 0; k < (low ? 10 : 24); k++) { const e = halo('#ffae4a', 0.25 + Math.random() * 0.2, 0.9); g.add(e); embers.push({ e, a: Math.random() * 6.28, r: 0.3 + Math.random() * 1.4, sp: 0.12 + Math.random() * 0.2, ph: Math.random() }); }
        const smoke = [0, 1, 2, 3, 4, 5].map((k) => { const sm = new THREE.Sprite(smokeM); g.add(sm); return { sm, ph: k / 6 }; });
        anims.push((t) => {
          flames.forEach((f, k) => { f.position.y = 3.6 + k * 0.8 + Math.sin(t * (6 + k) + k) * 0.3; f.material.opacity = 0.65 + Math.sin(t * (11 + k * 3)) * 0.2; });
          fires.forEach((f, k) => { f.material.opacity = 0.7 + Math.sin(t * (9 + k) + k * 2) * 0.18; });
          heat.material.opacity = 0.24 + Math.sin(t * 2.3) * 0.05; lava.emissiveIntensity = 1.2 + Math.sin(t * 1.7) * 0.35;
          for (const q of embers) { const p = (t * q.sp + q.ph) % 1; q.e.position.set(Math.cos(q.a + t * 0.6) * q.r * (1 + p), 4 + p * 12, Math.sin(q.a + t * 0.6) * q.r * (1 + p)); q.e.material.opacity = 0.9 * (1 - p); }
          for (const q of smoke) { const p = (t * 0.05 + q.ph) % 1; q.sm.position.set(Math.sin(q.ph * 9) * p * 3, 7 + p * 16, Math.cos(q.ph * 7) * p * 2); q.sm.scale.setScalar(3 + p * 9); }
          smokeM.opacity = 0.3;
        });
        B.flush(g);
        return { look: 3, dist: 22, height: 3, r: 10 };
      }
      if (s.kind !== 'landmark') return null;
      // A terrace to look out to Meru from, with Meru carved at its heart: golden, broader at its summit than at
      // its foot (SB 5.16.7), Brahmapuri on top, a lotus under it, and round it the four mountains that buttress
      // it, each with its great tree, and the four lakes (SB 5.16.11–14), set in their true directions, their names
      // cut in the terrace's railing
      if (/^mount meru/i.test(s.title)) {
        const B = binner(), drop = dropUnder(g, 8.4), leaf = own(new THREE.MeshStandardMaterial({ color: C('#3d7a34'), roughness: 0.85 }));
        const bark = own(new THREE.MeshStandardMaterial({ color: C('#5a3f2a'), roughness: 0.9 })), hill = own(new THREE.MeshStandardMaterial({ color: C('#8a7a5e'), roughness: 0.95 }));
        const oct = (r, h, y) => B.add(stone, P(new THREE.CylinderGeometry(r, r, h, 8), 0, y, 0, Math.PI / 8));
        oct(8.4, 0.5 + drop, (0.5 - drop) / 2); oct(7.6, 0.5, 0.75); solidRound(g, 8.4, 0.5); solidRound(g, 7.6, 1);
        // the railing round the top, open toward the way in (+z)
        for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; if (Math.cos(a) > 0.9) continue;
          const x = Math.sin(a) * 7.2, z = Math.cos(a) * 7.2; B.add(stone, P(new THREE.BoxGeometry(5.6, 0.7, 0.35), x, 1.35, z, a)); solidG(g, x, z, a, 2.8, 0.2, 1.7);
          B.add(stone, P(new THREE.BoxGeometry(5.8, 0.12, 0.5), x, 1.76, z, a)); }
        for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8; if (Math.cos(a) > 0.95) continue; const x = Math.sin(a) * 7.75, z = Math.cos(a) * 7.75;
          B.add(stone, P(new THREE.BoxGeometry(0.5, 1.2, 0.5), x, 1.6, z, a)); B.add(stone, P(new THREE.SphereGeometry(0.28, 10, 6), x, 2.35, z)); }
        // the pedestal and lotus
        B.add(stone, P(new THREE.CylinderGeometry(2.6, 2.9, 0.8, 24), 0, 1.4, 0)); B.add(stone, P(new THREE.CylinderGeometry(2.2, 2.4, 0.3, 24), 0, 1.95, 0));
        for (let k = 0; k < 16; k++) { const pet = new THREE.SphereGeometry(0.7, 10, 6); pet.scale(0.5, 0.22, 1); pet.translate(0, 0, 1.15); pet.rotateX(-0.45); B.add(gold, P(pet, 0, 2.15, 0, (k / 16) * Math.PI * 2)); }
        // Meru: an inverted cone of gold, ribbed, its summit a broad table with Brahmapuri at its centre
        const meru = new THREE.CylinderGeometry(1.5, 0.55, 3.6, 32, 6); const mp = meru.attributes.position;
        for (let i = 0; i < mp.count; i++) { const x = mp.getX(i), z = mp.getZ(i), a = Math.atan2(x, z), f = 1 + 0.05 * Math.sin(a * 16); mp.setXYZ(i, x * f, mp.getY(i), z * f); } meru.computeVertexNormals();
        B.add(gold, P(meru, 0, 4.0, 0)); B.add(gold, P(new THREE.CylinderGeometry(1.62, 1.55, 0.14, 32), 0, 5.85, 0));
        [[0.6, 0.25], [0.42, 0.22], [0.26, 0.2]].reduce((y, [w, h]) => { B.add(gold, P(new THREE.BoxGeometry(w, h, w), 0, y + h / 2, 0)); return y + h; }, 5.92);
        kalasha(g, 6.7, 0.22);
        const shine = halo('#ffe39a', 5, 0.35); shine.position.y = 5.5; g.add(shine);
        // the four mountains and their trees (Mandara's mango, Merumandara's jambu, Suparshva's kadamba, Kumuda's
        // banyan), and the four lakes between them (milk, honey, sugarcane juice, sweet water)
        const MTS = [['मन्दर', 'Mandara', 'East', Math.PI / 2], ['मेरुमन्दर', 'Merumandara', 'South', 0], ['सुपार्श्व', 'Suparshva', 'West', -Math.PI / 2], ['कुमुद', 'Kumuda', 'North', Math.PI]];
        const LAKES = ['#f4f1e8', '#c98a2a', '#b9c86c', '#5aa6d6'];
        MTS.forEach(([dev, en, dir, wa], k) => { const a = compass(g, wa), x = Math.sin(a), z = Math.cos(a);
          const m = new THREE.Mesh(own(lump(1, 70 + k, 0.5, 0.35, 1)), hill); m.position.set(x * 1.7, 2.3, z * 1.7); m.scale.set(0.58, 0.8, 0.58); m.castShadow = true; g.add(m);
          B.add(bark, P(new THREE.CylinderGeometry(0.05, 0.08, 0.5, 6), x * 1.7, 3.15, z * 1.7));
          const crown = new THREE.SphereGeometry(0.42, 10, 8); crown.scale(1, k === 3 ? 0.7 : 0.9, 1); B.add(leaf, P(crown, x * 1.7, 3.55, z * 1.7));
          const lk = new THREE.Mesh(own(new THREE.CircleGeometry(0.45, 20)), own(new THREE.MeshStandardMaterial({ color: C(LAKES[k]), roughness: 0.15, metalness: 0.1 })));
          const la = a + Math.PI / 4; lk.rotation.x = -Math.PI / 2; lk.position.set(Math.sin(la) * 1.55, 2.13, Math.cos(la) * 1.55); g.add(lk);
          // the plaque on the railing in this direction (or, if that side is the open way in, on the floor's edge)
          const pl = plaque(dev, en, dir, 1.7), open = Math.cos(a) > 0.9; pl.position.set(x * (open ? 6.9 : 7.02), open ? 1.25 : 1.4, z * (open ? 6.9 : 7.02)); pl.rotation.set(open ? -0.6 : 0, a + Math.PI, 0, 'YXZ'); g.add(pl); });
        // four lamps on the railing's corners
        const lamps = [];
        for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + Math.PI / 4 + Math.PI / 8, x = Math.sin(a) * 7.75, z = Math.cos(a) * 7.75; const f = halo('#ffc56a', 1.2, 0.85); f.position.set(x, 2.75, z); g.add(f); lamps.push(f); }
        anims.push((t) => { shine.material.opacity = 0.3 + Math.sin(t * 0.8) * 0.06; lamps.forEach((f, k) => { f.material.opacity = 0.72 + Math.sin(t * 10 + k * 2.1) * 0.14; }); });
        B.flush(g);
        return { look: 15, dist: 30, height: -8, toward: [0, 0], r: 9 };
      }
      // The seven islands and seven oceans (SB 5.20): a round stone basin with the world laid out in it, Jambudvipa
      // at the centre with Meru on it, then ring after ring outward, each ocean in its own liquid (salt water,
      // sugarcane juice, wine, ghee, milk, curd, sweet water) and each island green, wider as they go out, then the
      // golden land and the Lokaloka mountain at the rim
      if (/dvipa/i.test(s.title)) {
        const B = binner(), drop = dropUnder(g, 10.2), Y0 = 1.05;
        const OCEANS = ['#2f7f8f', '#b8c96a', '#a8472a', '#e0b448', '#f2efe4', '#e9dcb9', '#4fa3d8'];
        const ISLES = ['#5f9a45', '#6b9c48', '#7d9a4e', '#a3a55a', '#6f8e5a', '#4f7f3f', '#7fa36a'];
        // the basin: a drum of stone with a moulded lip
        B.add(stone, P(new THREE.CylinderGeometry(10.2, 10.4, Y0 + drop, 64), 0, (Y0 - drop) / 2, 0)); solidRound(g, 10.2, Y0 + 0.6);
        // the rings, as one mesh of islands (vertex coloured) and one of oceans (moving)
        // (each island a ring of land with its shores, hills and bare heights; the oceans run a little under them)
        const isl = [], oce = [], SHORE = C('#cdb685'), BARE = C('#8a7353'), ring = (r0, r1, col, y, list) => { const land = list === isl, q = new THREE.RingGeometry(r0 - (land ? 0.05 : 0.09), r1 + (land ? 0.05 : 0.09), land ? 220 : 96, land ? 8 : 1); q.rotateX(-Math.PI / 2); q.translate(0, y, 0);
          const p = q.attributes.position, cc = new Float32Array(p.count * 3), c = C(col), v = new THREE.Color();
          for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), rr = Math.hypot(x, z), t = Math.min(1, Math.max(0, (rr - r0 + 0.05) / (r1 - r0 + 0.1)));
            if (!land) v.copy(c); else { const n = fbm(x * 2.6 + r0 * 5, z * 2.6, 3), e = Math.pow(Math.sin(Math.PI * t), 0.75), up = e * (0.09 + Math.max(0, n - 0.42) * 0.95 * Math.min(1, (r1 - r0) * 1.6)) - (1 - e) * 0.05 + (n - 0.5) * 0.05; p.setY(i, y - 0.03 + up); v.copy(SHORE).lerp(c, smooth(0.045, 0.085, up)).lerp(BARE, smooth(0.17, 0.27, up)).multiplyScalar(0.82 + 0.36 * fbm(x * 9, z * 9, 2)); }
            cc[i * 3] = v.r; cc[i * 3 + 1] = v.g; cc[i * 3 + 2] = v.b; }
          q.setAttribute('color', new THREE.BufferAttribute(cc, 3)); if (land) q.computeVertexNormals(); list.push(q); };
        const landY = (x, z) => { let best = Y0 + 0.07, d = 1e9; for (const q of isl) { const p = q.attributes.position; for (let i = 0; i < p.count; i += 3) { const e = (p.getX(i) - x) ** 2 + (p.getZ(i) - z) ** 2; if (e < d) { d = e; best = p.getY(i); } } } return best; };
        let r = 1.25; ring(0.05, r, ISLES[0], Y0 + 0.07, isl);
        const trees = [];
        for (let k = 0; k < 13; k++) { const w = 0.4 * Math.pow(1.07, k), ocean = k % 2 === 0, j = k >> 1;
          if (ocean) ring(r, r + w, OCEANS[j], Y0 + 0.03, oce); else { ring(r, r + w, ISLES[j + 1], Y0 + 0.07, isl); for (let n = 0; n < 14 + j * 9; n++) { const a = Math.random() * 6.283, rr = r + w * (0.3 + Math.random() * 0.4); trees.push([Math.sin(a) * rr, Math.cos(a) * rr]); } }
          r += w; }
        ring(r, r + 0.4, '#d7b257', Y0 + 0.09, isl); r += 0.4; // (the golden land)
        const islands = new THREE.Mesh(own(mergeGeometries(isl.map((q) => q.index ? q.toNonIndexed() : q))), own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }))); islands.receiveShadow = true; g.add(islands);
        const oceans = new THREE.Mesh(own(mergeGeometries(oce.map((q) => q.index ? q.toNonIndexed() : q))), own(new THREE.ShaderMaterial({ uniforms: { uTime: time },
          vertexShader: 'attribute vec3 color; varying vec3 vC; varying vec3 vP; void main(){ vC = color; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          fragmentShader: `uniform float uTime; varying vec3 vC; varying vec3 vP;
            void main(){ float r = length(vP.xz), a = atan(vP.z, vP.x); float w = sin(r * 22. - uTime * 1.6 + sin(a * 5.) * .6) * .5 + .5; float g = pow(sin(a * 7. + r * 13. + uTime * .9) * sin(r * 31. - a * 3. - uTime * .7) * .5 + .5, 16.);
              gl_FragColor = vec4(vC * (.9 + .1 * w) + g * .07, 1.);${SHADER_OUT}}` })));
        g.add(oceans);
        // tiny trees on the islands (one draw)
        const paint = (q, col) => { q = q.index ? q.toNonIndexed() : q; q.deleteAttribute('uv'); q.computeVertexNormals(); const c = C(col), a = new Float32Array(q.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { const v = 0.75 + 0.4 * q.attributes.position.getY(i / 3) / 0.3; a[i] = c.r * v; a[i + 1] = c.g * v; a[i + 2] = c.b * v; } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; };
        const tg = mergeGeometries([paint(new THREE.CylinderGeometry(0.012, 0.018, 0.12, 5).translate(0, 0.06, 0), '#5a4028'), paint(lump(0.075, 5, 0.85, 0.5, 1).translate(0, 0.16, 0), '#ffffff'), paint(lump(0.055, 8, 0.85, 0.5, 1).translate(0.05, 0.13, 0.02), '#ffffff'), paint(lump(0.05, 9, 0.9, 0.5, 1).translate(-0.03, 0.22, -0.02), '#ffffff')]);
        const tm = new THREE.InstancedMesh(own(tg), own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })), trees.length), dm = new THREE.Object3D(), tc = ['#4c8a3a', '#3d7431', '#6a9440', '#2f6438'];
        trees.forEach(([x, z], i) => { dm.position.set(x, landY(x, z) - 0.01, z); dm.rotation.y = i; dm.scale.setScalar(0.6 + Math.random() * 0.6); dm.updateMatrix(); tm.setMatrixAt(i, dm.matrix); tm.setColorAt(i, C(tc[i % 4])); }); g.add(tm);
        // Lokaloka: the mountain wall at the rim, light inside it and dark beyond (SB 5.20.34–37)
        B.add(gold, P(new THREE.CylinderGeometry(r + 0.35, r + 0.45, 0.5, 96, 1, true), 0, Y0 + 0.25, 0));
        const peaks = new THREE.CylinderGeometry(r + 0.28, r + 0.55, 0.6, 180, 5, true); const pp = peaks.attributes.position;
        for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getZ(i), k = (pp.getY(i) + 0.3) / 0.6, n = fbm(x * 2.2 + 9, z * 2.2, 4), h = 0.16 + 0.95 * Math.pow(n, 1.6), l = Math.hypot(x, z), o = (fbm(x * 5, z * 5 + k * 7, 2) - 0.5) * 0.2; pp.setXYZ(i, x * (1 + o / l), -0.3 + k * h * 1.25, z * (1 + o / l)); } peaks.computeVertexNormals();
        B.add(stone, P(peaks, 0, Y0 + 0.55, 0)); B.add(stone, P(new THREE.TorusGeometry(10.15, 0.14, 6, 96).rotateX(Math.PI / 2), 0, Y0 + 0.06, 0));
        // Meru on Jambudvipa, and a lamp burning above it
        { const m = goldenMountain(own, { lite: true, tiers: 6 }); m.scale.setScalar(0.0115); m.position.y = Y0 + 0.05; g.add(m); }
        // the basin's side, carved: a round of niches
        { const t = own(new THREE.TextureLoader().load('img/stone/carving.webp')), n = own(new THREE.TextureLoader().load('img/stone/carving_n.webp')); t.colorSpace = THREE.SRGBColorSpace; for (const q of [t, n]) { q.wrapS = q.wrapT = THREE.RepeatWrapping; q.repeat.set(62, 1); }
          const f = new THREE.Mesh(own(new THREE.CylinderGeometry(10.28, 10.44, Y0, 96, 1, true)), own(new THREE.MeshStandardMaterial({ color: C('#c4a478'), map: t, normalMap: n, roughness: 0.9 }))); f.position.y = Y0 / 2; g.add(f); }
        const sun = halo('#ffe8a8', 2.2, 0.5); sun.position.y = Y0 + 2.6; g.add(sun);
        // the names, on a plaque at the way in
        const pl = plaque('सप्त द्वीप', 'The seven dvipas', 'Jambu to Pushkara', 2.6); pl.position.set(0, Y0 + 0.75, 10.42); g.add(pl);
        anims.push((t) => { sun.position.x = Math.sin(t * 0.25) * 3; sun.position.z = Math.cos(t * 0.25) * 3; });
        B.flush(g);
        return { look: 1.5, dist: 22, height: 11, r: 11.4 };
      }
      // Brahmapuri on Meru's summit (SB 5.16.28–29, 5.17.4–5): the square city of gold, walked into up a flight of
      // steps through a towered gate in each side. At its heart Brahma's sabha, where the Ganga, falling from the sky
      // onto its dome, pours from the roof into four channels that run out through the gates and down the steps (the
      // Sita east, the Alakananda south, the Chakshu west, the Bhadra north). Round it, each in its own direction, the
      // eight guardians' cities: walled courts walked through, the guardian's shrine against one wall. Laid out on the
      // true compass, in cg (+x east, +z south)
      if (/brahmapuri/i.test(s.title)) {
        const B = binner(), gx = g.position.x, gz = g.position.z, gy = g.position.y;
        const cg = new THREE.Group(); cg.rotation.y = -g.rotation.y; g.add(cg);
        const hAt = (x, z) => shape(gx + x, gz + z) - gy;
        // something solid, in cg's frame
        const sol = (x, z, ry, hw, hd, top) => platforms.push({ x: gx + x, z: gz + z, c: Math.cos(ry), s: Math.sin(ry), hw, hd, top: gy + top });
        // the point d out along the world angle a (its sine east, its cosine south), and o across it
        const at = (a, d, o = 0) => [Math.sin(a) * d + Math.cos(a) * o, Math.cos(a) * d - Math.sin(a) * o];
        const ird = own(new THREE.MeshStandardMaterial({ color: C('#d9a23e'), metalness: 0.9, roughness: 0.3, emissive: C('#4a2e06'), emissiveIntensity: 0.3 })), pole = own(new THREE.MeshStandardMaterial({ color: C('#5a3f2a'), roughness: 0.8 }));
        const fig = (img, x, y, z, H, delay = 0, color = s.color) => { if (!kit?.statue) return; const h = new THREE.Group(); h.position.set(x, y, z); cg.add(h); kit.statue({ ...s, image: `img/devatas/art/${img}.webp`, optional: true, color }, h, { H, delay }); };
        const H = 17, GW = 4.5; // the city's half-size, and a gate's half-width
        let lo = 9, hi = -9; for (let x = -H - 6; x <= H + 6; x += 2) for (let z = -H - 6; z <= H + 6; z += 2) { const h = hAt(x, z); lo = Math.min(lo, h); if (Math.abs(x) <= H && Math.abs(z) <= H) hi = Math.max(hi, h); }
        const T = Math.min(3.6, Math.max(1.6, hi + 0.5)), base = lo - 0.4;
        // the plateau, its cornice, and a flight of steps up to each gate
        B.add(stone, P(new THREE.BoxGeometry(2 * H, T - base, 2 * H), 0, (T + base) / 2, 0)); B.add(stone, P(new THREE.BoxGeometry(2 * H + 0.5, 0.3, 2 * H + 0.5), 0, T - 0.15, 0));
        sol(0, 0, 0, H, H, T);
        const SIDES = [Math.PI / 2, 0, -Math.PI / 2, Math.PI], foot = []; // east, south, west, north
        for (const a of SIDES) {
          const [fx, fz] = at(a, H + 5), g0 = Math.min(T - 0.5, hAt(fx, fz)), n = Math.max(2, Math.ceil((T - g0) / 0.42)), dh = (T - g0) / n;
          for (let k = 0; k < n - 1; k++) { const d = (k + 1) * 0.9 + 0.4, top = T - (k + 1) * dh, [cx, cz] = at(a, H - 0.4 + d / 2); // (reaching back under the plateau's edge: no gap between them)
            B.add(stone, P(new THREE.BoxGeometry(2 * GW, top - base, d), cx, (top + base) / 2, cz, a)); sol(cx, cz, a, GW, d / 2, top); }
          foot.push({ a, n, dh, g0 });
        }
        // the wall of gold with merlons along it, a round tower at each corner, and in each side a gateway: a tower
        // either side of it, a lintel, and a gopura of three tiers over it
        // (the walls, gates, towers, lamps, lecterns and guardians' courts are modelled in Sculta: tools/models/
        // brahmapuri_kit.sculta, golden sandstone laid with the photographed stone, trimmed with gold; Brahma's hall
        // in brahma_sabha.sculta. These simple shapes, at the same sizes, stand until they come, in S and S2)
        const S = binner(), S2 = binner(), simple = new THREE.Group(), simple2 = new THREE.Group(); cg.add(simple, simple2);
        const city = (part, places, sim = null) => arch(cg, 'brahmapuri_kit', sim, { part, places });
        const WH = 3.4, wd = H - 0.6, L = wd - GW - 1, walls = [], gates = [];
        for (const a of SIDES) {
          for (const sd of [-1, 1]) { const [cx, cz] = at(a, wd, sd * (GW + 1 + L / 2)); walls.push({ x: cx, y: T, z: cz, ry: a });
            S.add(ird, P(new THREE.BoxGeometry(L, WH, 0.8), cx, T + WH / 2, cz, a)); sol(cx, cz, a, L / 2, 0.45, T + WH);
            for (let m = 0; m < Math.floor(L / 1.4); m++) { const [mx, mz] = at(a, wd, sd * (GW + 1.7 + m * 1.4)); S.add(gold, P(new THREE.BoxGeometry(0.6, 0.5, 0.9), mx, T + WH + 0.25, mz, a)); } }
          for (const sd of [-1, 1]) { const [tx, tz] = at(a, wd, sd * (GW + 0.5)); S.add(ird, P(new THREE.BoxGeometry(1, 6, 1.6), tx, T + 3, tz, a)); sol(tx, tz, a, 0.65, 1.1, T + 6); }
          const [lx, lz] = at(a, wd); S.add(ird, P(new THREE.BoxGeometry(2 * GW + 2, 0.8, 1.6), lx, T + 6.4, lz, a)); gates.push({ x: lx, y: T, z: lz, ry: a });
          const gt = [[2 * GW + 1, 0.7], [2 * GW - 1, 0.7], [2 * GW - 3, 0.7]].reduce((y, [w, h]) => { S.add(gold, P(new THREE.BoxGeometry(w, h, 1.3), lx, y + h / 2, lz, a)); return y + h; }, T + 6.8);
          kalasha(simple, gt + 0.3, 0.45, lx, lz);
        }
        const towers = [[-wd, -wd], [wd, -wd], [-wd, wd], [wd, wd]];
        for (const [x, z] of towers) { S.add(ird, P(new THREE.CylinderGeometry(1.3, 1.5, 5, 12), x, T + 2.5, z)); S.add(gold, P(new THREE.ConeGeometry(1.5, 2, 12), x, T + 6, z)); sol(x, z, 0, 1.5, 1.5, T + 5); }
        city('bp_gate', gates, simple); city('bp_wall', walls); city('bp_tower', towers.map(([x, z]) => ({ x, y: T, z })));
        // Brahma's sabha: a pillared hall on a low dais, its roof rising in tiers to a golden dome
        const D = 6, PH = 5.6, top = T + 0.5;
        S2.add(stone, P(new THREE.BoxGeometry(2 * D, 0.5, 2 * D), 0, T + 0.25, 0)); sol(0, 0, 0, D, D, top);
        for (const x of [-5.4, -1.8, 1.8, 5.4]) for (const z of [-5.4, -1.8, 1.8, 5.4]) { if (Math.abs(x) < 5 && Math.abs(z) < 5) continue;
          S2.add(ird, P(new THREE.BoxGeometry(0.8, 0.4, 0.8), x, top + 0.2, z)); S2.add(ird, P(new THREE.CylinderGeometry(0.28, 0.32, PH - 0.8, 8), x, top + 0.4 + (PH - 0.8) / 2, z)); S2.add(gold, P(new THREE.BoxGeometry(0.8, 0.4, 0.8), x, top + PH - 0.2, z)); sol(x, z, 0, 0.4, 0.4, top + PH); }
        S2.add(ird, P(new THREE.BoxGeometry(2 * D + 0.6, 0.5, 2 * D + 0.6), 0, top + PH + 0.25, 0));
        const roofTop = [[9.4, 0.9], [7, 0.9], [4.6, 0.9]].reduce((y, [w, h]) => { S2.add(ird, P(new THREE.BoxGeometry(w, h, w), 0, y + h / 2, 0)); return y + h; }, top + PH + 0.5);
        S2.add(gold, P(new THREE.SphereGeometry(1.9, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0, roofTop, 0)); kalasha(cg, roofTop + 2.2, 0.6);
        // Brahma on his lotus at the hall's heart, Sarasvati beside him, the four Kumaras on his other side
        S2.add(gold, P(new THREE.CylinderGeometry(1.2, 0.9, 0.8, 16), 0, top + 0.4, -1.2)); sol(0, -1.2, 0, 1, 1, top + 0.8);
        fig('brahma', 0, top + 0.8, -1.2, 4.2, 0, '#ffd27a');
        for (const [x, img, Hh] of [[-3, 'sarasvati', 3.4], [3, 'kumaras', 3]]) { S2.add(stone, P(new THREE.CylinderGeometry(0.7, 0.8, 0.4, 14), x, top + 0.2, -0.4)); sol(x, -0.4, 0, 0.6, 0.6, top + 0.4); fig(img, x, top + 0.4, -0.4, Hh, 0.6, '#ffe3a8'); }
        arch(cg, 'brahma_sabha', simple2, { places: [{ y: T }] });
        // the Ganga, a thread of light from the sky onto the dome; from the roof's four sides she pours into the four
        // channels, which run out through the gates and down the steps (listed from the foot in: the water runs toward
        // the first point)
        const fall = waterSheetMaterial(own), thread = new THREE.Mesh(own(new THREE.CylinderGeometry(0.14, 0.4, 30, 12, 1, true)), fall.mat); thread.position.y = roofTop + 2.6 + 15; cg.add(thread);
        const sky = halo('#cfe9ff', 9, 0.45); sky.position.y = roofTop + 33; cg.add(sky);
        const splash = halo('#e8f6ff', 3.2, 0.5); splash.position.y = roofTop + 2.4; cg.add(splash);
        const spl = [];
        foot.forEach(({ a, n, dh, g0 }) => {
          const [sx, sz] = at(a, D + 0.5), sp = new THREE.Mesh(own(new THREE.CylinderGeometry(0.18, 0.3, PH, 8, 1, true)), fall.mat); sp.position.set(sx, top + PH / 2, sz); cg.add(sp);
          const [ex, ez] = at(a, H + n * 0.9 + 2.5), pts = [[ex, Math.max(g0, hAt(ex, ez)) + 0.06, ez, true]];
          for (let k = n - 2; k >= 0; k--) { const y = T - (k + 1) * dh + 0.05, [px, pz] = at(a, H + (k + 1) * 0.9 - 0.05), [qx, qz] = at(a, H + k * 0.9 + 0.05); pts.push([px, y, pz, true], [qx, y, qz, true]); }
          for (let d = H - 0.5; d >= D + 0.4; d -= 1.5) { const [px, pz] = at(a, d); pts.push([px, T + 0.05, pz, true]); }
          ribbon(cg, pts, 1, () => 0);
          const sp2 = halo('#e8f6ff', 2.2, 0.45); sp2.position.set(ex, pts[0][1] + 0.4, ez); cg.add(sp2); spl.push(sp2);
        });
        // a lamp pillar in each quarter, and a stone lectern by each side wall (where the four Vedas are found)
        const flames = [];
        const LAMPS = [[-11, -11], [11, -11], [-11, 11], [11, 11]];
        for (const [x, z] of LAMPS) {
          S.add(stone, P(new THREE.CylinderGeometry(0.5, 0.7, 0.5, 10), x, T + 0.25, z)); S.add(ird, P(new THREE.CylinderGeometry(0.18, 0.26, 4, 8), x, T + 2.5, z));
          for (let k = 0; k < 4; k++) S.add(gold, P(new THREE.CylinderGeometry(0.6 - k * 0.1, 0.5 - k * 0.1, 0.12, 12), x, T + 1.3 + k * 0.85, z));
          sol(x, z, 0, 0.6, 0.6, T + 4.5); const f = halo('#ffb04a', 1.4, 0.9); f.position.set(x, T + 4.8, z); cg.add(f); flames.push(f);
        }
        city('bp_lamp', LAMPS.map(([x, z]) => ({ x, y: T, z })));
        const VEDA = [[13.5, -8], [-8, 13.5], [-13.5, 8], [8, -13.5]].map(([x, z]) => { S.add(stone, P(new THREE.BoxGeometry(0.9, 0.9, 0.7), x, T + 0.45, z)); S.add(gold, P(new THREE.BoxGeometry(1, 0.08, 0.8), x, T + 0.94, z)); sol(x, z, 0, 0.5, 0.4, T + 0.98); return [x, T + 1, z]; });
        city('bp_lectern', VEDA.map(([x, , z]) => ({ x, y: T, z })));
        // the eight guardians' cities, each in its own direction: a walled court on a stone floor, walked through (a
        // gate on its outer side, an opening on its inner), the guardian's shrine against one wall, his pennant in a
        // corner, and the city's name on the wall by the gate
        const DIK = [['indra', 'अमरावती', 'Amaravati', 'Indra', '#e8b23a'], ['agni', 'तेजोवती', 'Tejovati', 'Agni', '#e0482a'], ['yama', 'संयमनी', 'Samyamani', 'Yama', '#3b3f8f'], ['nirriti', 'कृष्णाङ्गना', 'Krishnangana', 'Nirriti', '#3f5a3a'], ['varuna', 'श्रद्धावती', 'Shraddhavati', 'Varuna', '#2f8fd1'], ['vayu', 'गन्धवती', 'Gandhavati', 'Vayu', '#9fb7c4'], ['kubera', 'महोदया', 'Mahodaya', 'Kubera', '#3e9b5c'], ['ishana', 'यशोवती', 'Yashovati', 'Ishana', '#f2eee4']];
        const flags = [], courts = [];
        DIK.forEach(([id, dev, en, who, col], k) => {
          const a = Math.PI / 2 - (k * Math.PI) / 4, [cx, cz] = at(a, 30), rf = a + Math.PI, Hw = 3.2; // (its +z toward Brahmapuri)
          const L = (lx, lz) => [cx + lx * Math.cos(rf) + lz * Math.sin(rf), cz - lx * Math.sin(rf) + lz * Math.cos(rf)];
          let fl = 9, fh = -9; for (const [qx, qz] of [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4], [0, 0]]) { const h = hAt(...L(qx, qz)); fl = Math.min(fl, h); fh = Math.max(fh, h); }
          const F = fh + 0.3; courts.push({ x: cx, y: F, z: cz, ry: rf });
          B.add(stone, P(new THREE.BoxGeometry(2 * Hw + 0.4, F - fl + 0.4, 2 * Hw + 0.4), cx, (F + fl - 0.4) / 2, cz, rf)); sol(cx, cz, rf, Hw + 0.2, Hw + 0.2, F);
          for (const lz of [-(Hw + 0.6), Hw + 0.6]) { const [x, z] = L(0, lz), ge = hAt(x, z); if (F - ge > 0.6) { const t2 = (F + ge) / 2; B.add(stone, P(new THREE.BoxGeometry(2.6, t2 - fl + 0.4, 0.9), x, (t2 + fl - 0.4) / 2, z, rf)); sol(x, z, rf, 1.3, 0.45, t2); } }
          const wall = (lx, lz, w, d) => { const [x, z] = L(lx, lz); S.add(ird, P(new THREE.BoxGeometry(w, 1.6, d), x, F + 0.8, z, rf)); S.add(gold, P(new THREE.BoxGeometry(w + 0.1, 0.14, d + 0.1), x, F + 1.67, z, rf)); sol(x, z, rf, w / 2, d / 2, F + 1.6); };
          wall(-Hw, 0, 0.35, 2 * Hw); wall(Hw, 0, 0.35, 2 * Hw);
          for (const lz of [-Hw, Hw]) for (const sd of [-1, 1]) wall(sd * (1.2 + (Hw - 1.2) / 2), lz, Hw - 1.2, 0.35);
          for (const sd of [-1, 1]) { const [x, z] = L(sd * 1.35, -Hw); S.add(ird, P(new THREE.BoxGeometry(0.4, 2.9, 0.5), x, F + 1.45, z, rf)); }
          { const [x, z] = L(0, -Hw); S.add(ird, P(new THREE.BoxGeometry(3.3, 0.4, 0.6), x, F + 3.1, z, rf)); S.add(gold, P(new THREE.ConeGeometry(0.35, 0.6, 4).rotateY(Math.PI / 4), x, F + 3.6, z, rf)); }
          const pl = plaque(dev, en, who, 1.9), [px0, pz0] = L(-(1.2 + (Hw - 1.2) / 2), -Hw - 0.2); pl.position.set(px0, F + 0.95, pz0); pl.rotation.y = rf + Math.PI; cg.add(pl);
          // the shrine: a plinth against the wall, two pillars, a roof and its kalasha, and the guardian on it
          const [px, pz] = L(-2.2, 0); S.add(stone, P(new THREE.BoxGeometry(1.4, 0.5, 2.2), px, F + 0.25, pz, rf)); sol(px, pz, rf, 0.7, 1.1, F + 0.5);
          for (const lz of [-1, 1]) { const [qx, qz] = L(-1.6, lz); S.add(ird, P(new THREE.CylinderGeometry(0.14, 0.16, 2.6, 8), qx, F + 1.8, qz)); }
          const [rx, rz] = L(-2.35, 0); S.add(ird, P(new THREE.BoxGeometry(1.9, 0.25, 2.6), rx, F + 3.2, rz, rf)); S.add(gold, P(new THREE.BoxGeometry(1.3, 0.35, 1.9), rx, F + 3.5, rz, rf)); kalasha(cg, F + 3.95, 0.3, rx, rz);
          fig(id, px, F + 0.5, pz, 2.6, 0.3 + k * 0.15, col);
          const [fx, fz] = L(Hw - 0.45, Hw - 0.45); B.add(pole, P(new THREE.CylinderGeometry(0.04, 0.05, 3.2, 6), fx, F + 1.6, fz));
          const fl2 = banner(own, 1, 0.54, col, { time, phase: k * 1.7 }); fl2.position.set(fx, F + 2.9, fz); cg.add(fl2); flags.push(fl2);
        });
        anims.push((t) => { fall.U.uTime.value = t; sky.material.opacity = 0.4 + Math.sin(t * 0.9) * 0.06; splash.scale.setScalar(3.2 * (1 + 0.1 * Math.sin(t * 7)));
          flags.forEach((f, k) => { f.rotation.y = k + Math.sin(t * 2 + k) * 0.5; }); spl.forEach((q, k) => q.scale.setScalar(2.2 * (1 + 0.12 * Math.sin(t * 6 + k)))); flames.forEach((f, k) => f.scale.setScalar(1.4 * (1 + 0.12 * Math.sin(t * 9 + k * 2)))); });
        city('dik_court', courts);
        B.flush(cg); S.flush(simple); S2.flush(simple2);
        brahmapuri = { vedas: VEDA.map(([x, y, z]) => [gx + x, gy + y, gz + z]) };
        brahmapuri.vedas.forEach(([x, y, z], k) => finds.push({ id: `veda:${k}`, set: 'veda', x, y, z }));
        return { look: 4, dist: 34, height: 14, r: 0, open: 26 };
      }
      return temple(g, stone);
    };
    update = (t) => flow.value.set(Math.sin(t * 0.05) * 0.01, t * 0.012);
  }

  // =========================================================================================================
  else if (kind === 'heaven') {
    const H = HEAVEN[world.id] || HEAVEN.vaikuntha; let heavenSun = null;
    renderer.toneMappingExposure = H.exp;
    const sunDir = sky({ el: H.el, az: H.az, turb: H.turb, ray: H.ray });
    scene.fog = new THREE.FogExp2(C(H.fog), H.night ? 0.002 : 0.0009);
    photoSky(world.id, undefined, null, H.tint);
    if (H.night) {
      // Dhruvaloka: the stars over a moonlit cloud sea, the pole star bright in the north
      lights({ sunDir: new THREE.Vector3(0.4, 0.55, -0.5).normalize(), sun: '#b9c8ff', sunI: 0.9, sky: '#3a4a88', gnd: '#0a1020', hemiI: 0.7 });
      const pos = []; for (let i = 0; i < 3200; i++) { const u = R() * 0.95 + 0.05, a = R() * 6.283, r = Math.sqrt(1 - u * u); pos.push(Math.cos(a) * r * 1500, u * 1500, Math.sin(a) * r * 1500); }
      const sg = own(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const stars = new THREE.Points(sg, own(new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: C('#dfe8ff') })));
      scene.add(stars);
      const pole = halo('#ffffff', 60, 1); pole.position.set(centre.x, 700, centre.y - 1300); scene.add(pole);
      bloom = [0.8, 0.5, 0.72];
    } else heavenSun = lights({ sunDir: H.lit == null ? sunDir : new THREE.Vector3(Math.sin(H.lit) * 0.7, 0.72, -Math.cos(H.lit) * 0.7), sun: '#fff0d8', sunI: H.sunI || 2.6, sky: '#cfe0ff', gnd: H.cloud, hemiI: H.hemiI || 0.75 });
    // the way runs at walking level over a sea of cloud far below: a marble causeway, a terrace of cloud at
    // every station, and flat-topped cloud islands where the gardens grow; towering cloud banks far off
    shape = (x, z) => { const d = dCentre(x, z);
      let h = -8 + Math.pow(fbm(x * 0.018, z * 0.018), 1.3) * 8 + (fbm(x * 0.07, z * 0.07) - 0.5) * 1.4;
      h = Math.max(h, lerp(0, -10, smooth(2.4, 5.5, pathD(x, z))));
      const sd = stationD(x, z); h = Math.max(h, lerp(0.05 + (fbm(x * 0.08, z * 0.08) - 0.5) * 0.5 * smooth(8, 15, sd), -10, smooth(16, 23, sd)));
      h = Math.max(h, lerp(-10, 0.1, smooth(0.66, 0.7, fbm(x * 0.016 + 50, z * 0.016 - 20, 4))));
      return h + smooth(span + 40, span + 320, d) * Math.pow(fbm(x * 0.006 + 4, z * 0.006, 4), 1.6) * 150; };
    walkable = (x, z, h) => h > -0.6 && h < 6 && inBounds(x, z);
    const marbleMap = own(veins(256, 31, 28, '#f4f0e8', '#d9bf84')); marbleMap.repeat.setScalar(1.2);
    stone = own(new THREE.MeshStandardMaterial({ color: C('#ffffff'), map: marbleMap, roughness: 0.32, metalness: 0.05 }));
    build = (curve) => {
      // cloud tops catch the sun; the hollows between billows fall into a cool, sky-coloured shade
      const CL = C(H.cloud), SHADE = C(H.cloud).lerp(C(H.fog), 0.5).lerp(C('#8aa0c8'), 0.25).multiplyScalar(0.72); if (H.deep) SHADE.lerp(C(H.deep), 0.7);
      // (billows: where one cloud lies against the next it is in its shade)
      ground(shape, (c, x, y, z) => { c.copy(SHADE).lerp(CL, smooth(-9, 0.2, y) * 0.9 + smooth(8, 60, y) * 0.1); if (H.deep) c.lerp(SHADE, 0.75 * smooth(0.5, 0.2, Math.abs(fbm(x * 0.045, z * 0.045, 4) * 2 - 1))); },
        { emissive: C(H.cloud), emissiveIntensity: H.night ? 0.04 : 0.08, normalScale: new THREE.Vector2(0.35, 0.35).multiplyScalar(H.deep ? 0.25 : 1), roughness: 1 });
      // (wisps of the cloud drifting over the low places)
      if (H.deep) { const q = rng(612), wisps = Array.from({ length: low ? 10 : 24 }, () => { const a = q() * 6.283, r = 18 + q() * 95, x = centre.x + Math.cos(a) * r, z = centre.y + Math.sin(a) * r * 1.3, m = halo('#f2f5ff', 1, 0.16 + q() * 0.12); m.material.blending = THREE.NormalBlending; const w = 22 + q() * 26; m.scale.set(w, w * 0.3, 1); m.position.set(x, Math.max(-5, shape(x, z)) + 1.2 + q() * 2, z); scene.add(m); return { m, x, v: 0.3 + q() * 0.7, ph: q() * 90 }; }); anims.push((t) => { for (const c of wisps) c.m.position.x = c.x + ((t * c.v + c.ph) % 90) - 45; }); }
      // warm marble paving edged in gold, so the way reads clearly against the cloud
      const pathMat = own(new THREE.MeshStandardMaterial({ map: (() => { const m = own(veins(256, 47, 34, '#efe4cc', '#d6b886')); m.repeat.set(1, 1); return m; })(), roughness: 0.28, metalness: 0.05 }));
      causeway(curve, pathMat, 4.4, 0.16);
      causeway({ getPointAt: (t) => curve.getPointAt(t), getTangentAt: (t) => curve.getTangentAt(t), getLength: () => curve.getLength() }, gold, 5.2, 0.1);
      // cloud mounds beside the way, and great cloud towers far out
      cloudLumps(low ? 70 : 160, (x, z, h) => h < -3 && pathD(x, z) > 9 && stationD(x, z) > 24 && inBounds(x, z), H.cloud, () => 4 + R() * 8);
      cloudLumps(low ? 14 : 30, (x, z) => dCentre(x, z) > span + 120, H.cloud, () => 30 + R() * 40);
      // golden trees of the heavens (Svarloka's Nandana garden in full bloom): the modelled trees, their leaves
      // in each world's own colour; flowering bushes and flowers beside the causeway on the cloud
      const garden = (x, z, h) => h > -0.3 && h < 3 && pathD(x, z) > 7 && stationD(x, z) > 20 && inBounds(x, z);
      const flowerC = H.tree || H.cloud, bloomTint = () => C(flowerC).lerp(C('#ffffff'), R() * 0.45);
      const nTrees = H.tree ? (low ? Math.round(H.trees * 0.5) : H.trees) : 0;
      const beds = [
        { names: ['bush', 'flowers'], pts: scatter(low ? 60 : 150, 6000, (x, z, h) => h > -0.2 && h < 2 && pathD(x, z) > 3.4 && pathD(x, z) < 16 && stationD(x, z) > 11 && inBounds(x, z)), size: () => 0.6 + R() * 0.5, tint: bloomTint },
      ];
      if (nTrees) beds.unshift({ names: ['tree1', 'tree2', 'tree3', 'tree4'], pts: scatter(nTrees, nTrees * 10, garden), size: () => 0.8 + R() * 0.5, cast: true,
        tint: () => C(H.tree).lerp(C(R() < 0.5 ? '#fff4d8' : '#ffe0f0'), R() * 0.35),
        far: true });
      modelBeds(beds, () => { if (nTrees) forest(nTrees, garden, [C(H.tree).multiplyScalar(0.55).getStyle(), H.tree], '#6a5030', ['#fff4d8', '#ffe0f0']); }, { grey: LEAVES });
      staticShadows();
    };
    station = (s, g) => (s.kind === 'landmark' && s.variant % 3 === 1 ? temple(g, stone) : wonder(s, g, 'heaven'));
    // Vaikuntha is a land of its own (vaikuntha.js), under this same sky
    if (world.id === 'vaikuntha') ({ shape, walkable, build, station, update, waterLevel, waterFx, air, bloom } = vaikuntha({ world, scene, own, R, low, fbm, smooth, lerp, arch, halo, anims, platforms, liquid, ground, sheet, scatter, modelBeds, grass, forest, causeway, cloudLumps, pathD, stationD, inBounds, dCentre, span, gold, flow, lump, tree, windMat, BROAD, LEAVES, staticShadows, marble: marbleMap, shadeUnder, heights: () => grid, stoneTex, glowTex, time, surfaces: () => terrainTextures(true), light: heavenSun, sunDir }));
  }

  // =========================================================================================================
  else if (kind === 'cavern') {
    const glow = T.accent, deep = C(T.sky[0]).getStyle();
    renderer.toneMappingExposure = 1;
    // a vault of rock overhead, studded with jewels; the cavern's light comes from them (SB 5.24.9)
    dome(deep, C(T.fog).multiplyScalar(1.3).getStyle(), glow, 0.1);
    scene.fog = new THREE.FogExp2(C(T.fog), 0.0032);
    lights({ sunDir: new THREE.Vector3(0.3, 1, 0.2).normalize(), sun: '#fff1dc', sunI: 0.95, sky: C(glow).lerp(C('#ffffff'), 0.4).getStyle(), gnd: '#2a2028', hemiI: 0.85, shadows: false });
    // (what the gold and the crystals mirror: the vault's glow above, dark rock below, a few bright jewels)
    { const e = new THREE.Scene(), add = (geo, col, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: col })); m.position.set(x, y, z); e.add(m); };
      add(new THREE.SphereGeometry(50, 24, 12, 0, 6.2832, 0, 1.45), C(glow).multiplyScalar(0.32)); add(new THREE.SphereGeometry(50, 24, 12, 0, 6.2832, 1.45, 1.7), C('#1c1518'));
      ['#ffe2b0', glow, '#ffd0a0', '#c0d8ff', '#ffe2b0', glow].forEach((k, i) => add(new THREE.SphereGeometry(5, 8, 6), C(k).multiplyScalar(7), Math.cos(i * 1.05) * 36, 12 + (i % 3) * 8, Math.sin(i * 1.05) * 36));
      const pm = new THREE.PMREMGenerator(renderer), rt = own(pm.fromScene(e, 0.03)); scene.environment = rt.texture; pm.dispose(); e.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); }
    const gold = world.id === 'vitala';
    const riverX = (z) => -62 - Math.sin(z * 0.019 + 1.3) * 14 - Math.sin(z * 0.05) * 5;
    const WL = -1, RW = 7, RB = 18;
    waterLevel = WL;
    shape = (x, z) => { const d = dCentre(x, z);
      let h = (fbm(x * 0.03, z * 0.03) - 0.5) * 3 * smooth(12, 50, Math.abs(x)) + (fbm(x * 0.1, z * 0.1) - 0.5) * 0.7;
      h *= smooth(5, 13, pathD(x, z)); // (level where the paved way runs)
      h += ridged(x, z, 0.007, 4) * 150 * smooth(span + 10, span + 180, d);
      const dr = Math.abs(x - riverX(z)), bed = -3.6 + dr * 0.1;
      return lerp(Math.min(h, bed), h, smooth(RW, RB + 6, dr)); };
    walkable = (x, z, h) => h > WL + 0.35 && h < 7 && inBounds(x, z);
    stone = stoneOf('#7a6f80', 0.6, { emissive: C(glow), emissiveIntensity: 0.05 });
    const water = gold ? liquid({ color: C('#ffc24a'), emissive: C('#ff9a1a'), emissiveIntensity: 0.9, metalness: 0.9, roughness: 0.25 }, 0.5)
      : liquid({ color: C('#0d1420'), roughness: 0.06, metalness: 0.3 });
    build = (curve) => {
      const ROCK = C('#4a4250'), ROCK2 = C('#6e6672'), FLOOR = C('#6a5a50'), VEIN = C(glow), MOSS = C('#4f6b3a').lerp(C(glow), 0.25);
      // photographed earth on the cavern floor, rock up the walls, sand along the underground water
      ground(shape, (c, x, y, z, slope, w) => { const m = fbm(x * 0.03, z * 0.03, 4);
        layW(w, 1, 1);
        const rk = Math.min(1, smooth(0.15, 0.4, slope) + smooth(10, 40, y) * 0.5); c.copy(FLOOR).lerp(ROCK2, m).lerp(ROCK, rk); layW(w, 3, Math.max(rk, m * 0.35));
        const bank = smooth(RB + 4, RW, Math.abs(x - riverX(z))) * smooth(2, 0, y); layW(w, 2, bank * 0.8);
        // (the gardens' green: moss and short grass over the floor, thickest beside the way)
        const mo = smooth(0.42, 0.6, fbm(x * 0.045 + 21, z * 0.045 - 8, 4)) * (1 - rk) * (1 - bank) * smooth(60, 20, pathD(x, z)); c.lerp(MOSS, mo * 0.85); layW(w, 0, mo);
        const vn = Math.pow(1 - Math.abs(fbm(x * 0.05 + 9, z * 0.05) * 2 - 1), 26) * 0.9 * (1 - 0.92 * rk); c.lerp(VEIN, vn); layW(w, -1, vn); },
        { roughness: 0.9, emissive: C(glow), emissiveIntensity: 0.04 }, 1400, low ? 220 : 320, terrainTextures(true));
      sheet(WL, water);
      paved(curve, glow);
      // jewels in the vault: points of light high overhead
      const pos = [], col = [], cc = new THREE.Color();
      for (let i = 0; i < 2400; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 900; pos.push(centre.x + Math.cos(a) * r, 150 + R() * 60 + (r / 900) * -40, centre.y + Math.sin(a) * r); cc.set(R() < 0.6 ? glow : ['#ff5a7a', '#5ae0ff', '#9aff6a', '#ffd25a'][Math.floor(R() * 4)]); col.push(cc.r, cc.g, cc.b); }
      const jg = own(new THREE.BufferGeometry()); jg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); jg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      scene.add(new THREE.Points(jg, own(new THREE.PointsMaterial({ size: 3.2, sizeAttenuation: false, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))));
      crystals(low ? 100 : 220, (x, z, h) => pathD(x, z) > 9 && stationD(x, z) > 16 && h > WL + 0.2 && h < 40, glow, true);
      // stalagmites: tall ragged spires
      const spire = own((() => { const P = [], K = [], I = [], N = 13, M = 16, cc = new THREE.Color(); for (let j = 0; j <= M; j++) { const t = j / M, r0 = 1.05 * Math.pow(1 - t, 1.25) + 0.05 * (1 - t) + 0.16 * Math.pow(1 - t, 0.4) * Math.sin(t * 26 + Math.sin(t * 9)) * (1 - t) + 0.45 * Math.pow(1 - t, 7); for (let i = 0; i <= N; i++) { const a = ((i % N) / N) * 6.283, x = Math.cos(a), z = Math.sin(a), k = r0 * (0.78 + 0.5 * fbm(x * 1.7 + 5, z * 1.7 + t * 5, 3)); P.push(x * k + Math.sin(t * 3) * 0.12, t * 6.2 - 0.3, z * k); cc.copy(ROCK).lerp(ROCK2, fbm(x * 2 + t * 6, z * 2, 3)).lerp(C('#a89a8c'), 0.5 * smooth(0.4, 1, t)); K.push(cc.r, cc.g, cc.b); if (j < M && i < N) { const q = j * (N + 1) + i; I.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); } } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g; })());
      instanced(spire, own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })), scatter(low ? 90 : 200, 4000, (x, z, h) => pathD(x, z) > 8 && stationD(x, z) > 16 && h > WL), () => { const s = 0.6 + R() * 2.2; return [s * (0.7 + R() * 0.6), s * (1 + R() * 1.4), s * (0.7 + R() * 0.6)]; }, false);
      // modelled rocks, and the gardens of the bila-svargas (SB 5.24.9): trees, ferns and flowers lit in the
      // cavern's own jewel colour, thickest along the way
      const rockOk = (x, z, h) => h > WL - 0.3 && pathD(x, z) > 4 && stationD(x, z) > 12 && steep(x, z) < ROCK_STEEP;
      const jewel = () => { const k = R(); return C(k < 0.45 ? '#8fc06a' : k < 0.75 ? '#c9a0e0' : '#e8b070').lerp(C(glow), 0.25).lerp(C('#ffffff'), k * 0.25); };
      const nearWay = (lo, hi) => (x, z, h) => pathD(x, z) > lo && pathD(x, z) < hi && stationD(x, z) > 10 && h > WL + 0.5 && steep(x, z) < 0.4 && inBounds(x, z);
      modelBeds([
        { names: ['tree1', 'tree2', 'tree3', 'tree4'], pts: scatter(low ? 40 : 90, 5000, (x, z, h) => h > WL + 0.8 && h < 12 && steep(x, z) < 0.4 && pathD(x, z) > 9 && pathD(x, z) < 70 && stationD(x, z) > 22), size: () => 0.7 + R() * 0.4, cast: false, tint: jewel,
          far: true },
        { names: ['rock1', 'rock2', 'rock3', 'rock4'], pts: scatter(low ? 120 : 260, 5000, rockOk).map(([x, y, z]) => [x, y - 0.25, z]), size: () => 0.3 + Math.pow(R(), 2.4) * 2, cast: false, seat: 1.3, tint: () => C('#b0a4b4').lerp(C(glow), R() * 0.15) },
        { names: ['fern', 'plant_big'], pts: scatter(low ? 60 : 140, 6000, nearWay(3, 22)), size: () => 0.3 + R() * 0.2, tint: jewel },
        { names: ['flowers'], pts: scatter(low ? 50 : 120, 6000, nearWay(2.6, 14)), size: () => 0.4 + R() * 0.3, tint: jewel },
      ], () => boulders(low ? 100 : 220, rockOk, '#3a3340', '#6a6070'), { grey: LEAVES });
    };
    bloom = [0.6, 0.45, 0.82, 3];
    station = (s, g) => (s.kind === 'landmark' && s.variant % 3 === 1 ? temple(g, stone) : wonder(s, g, 'cavern'));
    update = (t) => flow.value.set(t * 0.004, t * (gold ? 0.01 : 0.006));
  }

  // =========================================================================================================
  else if (kind === 'naraka') {
    renderer.toneMappingExposure = 1;
    dome('#050102', '#3a0c08', '#ff4a14', 0.9);
    scene.fog = new THREE.FogExp2(C('#2a0b07'), 0.0052);
    photoSky('pitriloka'); // storm cloud graded to the colour of fire
    lights({ sunDir: new THREE.Vector3(-0.6, 0.25, -0.75).normalize(), sun: '#ff7a3a', sunI: 1.4, sky: '#ff5a2a', gnd: '#140404', hemiI: 0.6, shadows: false });
    const LV = -0.7, lavaX = (z) => 58 + Math.sin(z * 0.023) * 14, lavaX2 = (z) => -66 + Math.sin(z * 0.017 + 2) * 12;
    waterLevel = LV;
    shape = (x, z) => { const d = dCentre(x, z);
      let h = (ridged(x * 3, z * 3, 0.02, 3) - 0.6) * 2.2 * smooth(12, 50, Math.abs(x)) + (fbm(x * 0.08, z * 0.08) - 0.5) * 0.8;
      h += ridged(x, z, 0.006, 4) * 110 * smooth(span + 20, span + 200, d);
      for (const lx of [lavaX(z), lavaX2(z)]) { const dr = Math.abs(x - lx), bed = -3 + dr * 0.1; h = lerp(Math.min(h, bed), h, smooth(5, 20, dr)); }
      return h; };
    walkable = (x, z, h) => h > LV + 0.4 && h < 7 && inBounds(x, z);
    stone = stoneOf('#2e2320', 0.9);
    const cracks = own(veins(512, 13, 24, '#000000', '#ff5a1a')); cracks.repeat.setScalar(1400 / 26);
    const lava = liquid({ color: C('#ff5a14'), emissive: C('#ff3a00'), emissiveIntensity: 2, roughness: 0.7 }, 0.8);
    build = () => {
      const BAS = C('#1a1413'), ASH = C('#4a403c'), SCORCH = C('#2c1810');
      // photographed ash and earth underfoot, broken rock on the slopes, all burnt as dark as the basalt
      ground(shape, (c, x, y, z, slope, w) => { const m = fbm(x * 0.03, z * 0.03, 4), rk = Math.min(1, smooth(0.2, 0.45, slope) * 0.7 + smooth(20, 60, y) * 0.5);
        c.copy(BAS).lerp(SCORCH, m).lerp(ASH, rk); layW(w, 1, 1); layW(w, 3, Math.max(rk, smooth(0.55, 0.8, fbm(x * 0.05 + 4, z * 0.05, 3)) * 0.7)); },
        { emissive: C('#ffffff'), emissiveMap: cracks, emissiveIntensity: 1.3, roughness: 0.95 }, 1400, low ? 220 : 320, terrainTextures(true));
      sheet(LV, lava, 30);
      // charred trees: bare trunks with a few broken limbs
      const parts = [new THREE.CylinderGeometry(0.15, 0.32, 5, 6).translate(0, 2.5, 0)];
      for (let k = 0; k < 4; k++) { const b = new THREE.CylinderGeometry(0.05, 0.12, 2 + k * 0.4, 5); b.translate(0, (2 + k * 0.4) / 2, 0); b.rotateZ(0.7 + k * 0.15); b.rotateY(k * 1.7); b.translate(0, 2.4 + k * 0.6, 0); parts.push(b); }
      const deadOk = (x, z, h) => h > LV + 0.6 && h < 25 && pathD(x, z) > 8 && stationD(x, z) > 22;
      const rockOk = (x, z, h) => h > LV && pathD(x, z) > 4 && stationD(x, z) > 14 && steep(x, z) < ROCK_STEEP;
      // the modelled trees, leafless and burnt black; the same rocks as the earth's, charred
      const char = () => C('#2a1e1a').lerp(C('#4a2a1e'), R());
      modelBeds([
        { names: ['twisted', 'tree1', 'tree3'], pts: scatter(low ? 50 : 110, 3000, deadOk), size: () => 0.6 + R() * 0.45, cast: false, tint: char },
        { names: ['rock1', 'rock2', 'rock3', 'rock4'], pts: scatter(low ? 100 : 220, 4000, rockOk).map(([x, y, z]) => [x, y - 0.25, z]), size: () => 0.3 + Math.pow(R(), 2.4) * 2, cast: false, seat: 1.3, tint: () => C('#3a2c28').lerp(C('#5a3a2e'), R()) },
      ], () => {
        const dead = own(tint(plain(mergeGeometries(parts.map((p) => p.toNonIndexed()))), (c) => c.set('#1c1411')));
        instanced(dead, own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })), scatter(low ? 60 : 140, 3000, deadOk), () => { const s = 0.8 + R() * 0.8; return [s, s, s]; }, false);
        boulders(low ? 100 : 220, rockOk, '#1c1615', '#3a2e2a');
      }, { skip: /Leaves/ });
    };
    bloom = [0.95, 0.55, 0.65];
    update = (t) => flow.value.set(t * 0.003, t * 0.008);
  }

  // =========================================================================================================
  else { // ocean
    const garbha = world.id === 'garbhodaka';
    renderer.toneMappingExposure = 0.62;
    const sunDir = sky({ el: 3.5, az: garbha ? -1.25 : 1.25, turb: 7, ray: garbha ? 3.6 : 2.4 });
    scene.fog = new THREE.FogExp2(C(garbha ? '#c89a8a' : '#a9b6c4'), 0.0018);
    photoSky(world.id);
    lights({ sunDir, sun: '#ffb886', sunI: 2.4, sky: garbha ? '#9a8ac8' : '#9ab0d0', gnd: '#24404a', hemiI: 0.6 });
    waterLevel = 0;
    // the waters, with a causeway of sand and stone along the way and an island at every station
    shape = (x, z) => { const d = dCentre(x, z);
      let h = -5 + fbm(x * 0.01, z * 0.01) * 3;
      h = Math.max(h, lerp(0.55, -4, smooth(3.5, 9, pathD(x, z))) + (fbm(x * 0.2, z * 0.2) - 0.5) * 0.15);
      h = Math.max(h, lerp(0.7, -4, smooth(11, 20, stationD(x, z))));
      h = Math.max(h, (fbm(x * 0.02 + 30, z * 0.02) - 0.68) * 30); // sandbanks and islets
      return h + smooth(span + 200, span + 400, d) * 10; };
    walkable = (x, z, h) => h > 0.25 && inBounds(x, z);
    stone = stoneOf('#d6ccbb', 0.8);
    const sea = liquid({ color: C(garbha ? '#123048' : '#3c5866'), roughness: 0.04, metalness: 0.2 }, 0.45);
    build = () => {
      const SAND = C('#cdb88c'), WET = C('#8a7458'), BED = C('#2a3a3a');
      // photographed sand on the causeway and the islands, rock where the islets rise steeply
      ground(shape, (c, x, y, z, slope, w) => { c.copy(BED).lerp(WET, smooth(-3, 0, y)).lerp(SAND, smooth(0, 0.5, y));
        layW(w, 2, 1); layW(w, 3, smooth(0.25, 0.5, slope) * smooth(0.5, 2, y)); layW(w, -1, smooth(-0.5, -2.5, y)); },
        {}, 1400, low ? 220 : 320, terrainTextures(true));
      sheet(0, sea, 22);
      // rocks along the shores, and a little green on the islets: bushes and grass where the sand is high and dry
      const isle = (x, z, h) => h > 0.9 && pathD(x, z) > 4 && stationD(x, z) > 12 && steep(x, z) < 0.45 && inBounds(x, z);
      modelBeds([
        { names: ['rock1', 'rock2', 'rock3', 'rock4'], pts: scatter(low ? 70 : 160, 6000, (x, z, h) => h > -1.2 && h < 1.6 && pathD(x, z) > 5 && stationD(x, z) > 13 && inBounds(x, z)).map(([x, y, z]) => [x, y - 0.3, z]), size: () => 0.3 + Math.pow(R(), 2.2) * 1.8, cast: true, seat: 1.3, tint: () => C('#d8d0c4').lerp(C('#9a948a'), R()) },
        { names: ['bush', 'plant_big'], pts: scatter(low ? 40 : 90, 6000, isle), size: () => 0.6 + R() * 0.5 },
        { names: ['grass_wispy', 'grass_tall'], pts: scatter(low ? 120 : 300, 8000, isle), size: () => 0.55 + R() * 0.35 },
      ], () => {});
      // lotus pads on the water near the causeway, a few flowers among them
      const pad = own(new THREE.CylinderGeometry(1, 1, 0.05, 20, 1, false, 0.25, 6.0)); pad.translate(0, 0.04, 0);
      instanced(pad, own(new THREE.MeshStandardMaterial({ color: C('#3f7a3a'), roughness: 0.5 })), scatter(low ? 200 : 520, 9000, (x, z, h) => h < -0.3 && pathD(x, z) > 5 && pathD(x, z) < 40).map(([x, , z]) => [x, 0, z]),
        () => { const s = 0.6 + R() * 0.9; return [s, 1, s]; }, false, () => C('#ffffff').lerp(C('#b8d890'), R() * 0.5));
      const petals = []; for (let k = 0; k < 8; k++) { const p = new THREE.SphereGeometry(0.35, 8, 6); p.scale(0.45, 1, 0.25); p.translate(0, 0.32, 0.18); p.rotateX(-0.5); p.rotateY((k / 8) * 6.283); petals.push(p.toNonIndexed()); }
      const flower = own(mergeGeometries(petals)); flower.computeVertexNormals();
      instanced(flower, own(new THREE.MeshStandardMaterial({ color: C('#f4a8c6'), emissive: C('#ff7aa8'), emissiveIntensity: 0.25, roughness: 0.5 })), scatter(low ? 40 : 110, 9000, (x, z, h) => h < -0.3 && pathD(x, z) > 5 && pathD(x, z) < 30).map(([x, , z]) => [x, 0, z]),
        () => { const s = 0.8 + R() * 0.8; return [s, s, s]; }, false);
      if (garbha) {
        // the lotus that rises from the Lord's navel, on which Brahma is born (SB 3.8): vast and golden on the horizon
        const ring = (n, len, tilt, y0) => { for (let k = 0; k < n; k++) { const p = new THREE.Mesh(own(new THREE.SphereGeometry(1, 16, 12)), own(new THREE.MeshStandardMaterial({ color: C('#ffd27a'), emissive: C('#ff9a3a'), emissiveIntensity: 0.5, roughness: 0.4, fog: false })));
          p.scale.set(len * 0.32, len, len * 0.12); p.rotation.set(tilt, (k / n) * 6.283, 0, 'YXZ'); p.position.set(centre.x + Math.sin((k / n) * 6.283) * len * 0.45, y0, centre.y - 1150 + Math.cos((k / n) * 6.283) * len * 0.45); scene.add(p); } };
        ring(12, 110, 0.9, 40); ring(10, 90, 0.5, 70);
        const h = halo('#ffd890', 380); h.position.set(centre.x, 150, centre.y - 1150); scene.add(h);
      } else {
        // Ananta's coils rising from the sea, silver-white, far out
        const coilMat = own(new THREE.MeshStandardMaterial({ color: C('#e6ecf4'), roughness: 0.35, metalness: 0.2 }));
        [[-260, 0.9], [-40, 1.15], [210, 0.8]].forEach(([x, s]) => { const c = new THREE.Mesh(own(new THREE.TorusGeometry(60 * s, 12 * s, 16, 48, Math.PI)), coilMat); c.position.set(centre.x + x, -4, centre.y - 900 - Math.abs(x) * 0.4); c.rotation.y = x * 0.002; c.castShadow = false; scene.add(c); });
      }
      staticShadows();
    };
    station = (s, g) => (s.kind === 'landmark' && s.variant % 3 === 1 ? temple(g, stone) : null);
    update = (t) => flow.value.set(Math.sin(t * 0.04) * 0.02, t * 0.006);
  }

  return {
    // heightFast: the same land read off the ground's cached triangles (the shape itself off the ground): the map's picture
    kind, height: (x, z) => shape(x, z), heightFast: (x, z) => field(x, z), walkable: (x, z, h) => walkable(x, z, h), stone, gold, waterLevel, lake, get bloom() { return bloom; }, warm: world.id === 'vaikuntha' ? 0.15 : 1, air, get water() { return waterFx?.mesh ? waterFx : null; },
    // the climates' shares at a point (Bhurloka; null elsewhere): weather.js lets rain or snow fall by them
    climate, bounds, get brahmapuri() { return brahmapuri; },
    // where the yatri's feet are: the ground, or a bridge deck over a river
    // (or a ruin's platform the yatri stands over: its top, an oriented box; lokaWorld's walk asks a jump or a climb
    // for one higher than a step)
    standHeight: (x, z) => Math.max(stand ? stand(x, z) : field(x, z), ledgeAt(x, z)),
    // the top of a ruin's ledge at a point (or nothing): only these are walls to be jumped or climbed; the bridges'
    // decks and the ground's slopes are walked up however they rise
    ledgeAt,
    // the same for creatures, carts and wheels (footing, above): the height they stand at, and whether they may go there
    floorHeight: (x, z) => footing(x, z).h, open: (x, z) => { const f = footing(x, z); return !f.wall && walkable(x, z, f.h); },
    // a point inside the land, or inside Meru: what stands beyond it is not seen (cull.js)
    sight: (x, y, z) => (grid ? y < field(x, z) : false) || (!!meruR && Math.hypot(x, z) < meruR(y) - 2),
    // drawn more simply from now on (lokaWorld's Auto); false when it already is
    simpler, get simple() { return lite && !low; },
    moorings, reefs, sacred, pens, meru: meruR, mountain, get grassWho() { return grassWho; }, get rishi() { return rishi; }, blooms, climateAt: (x, z) => climate?.(x, z) || null,
    // the yatri in a house's room: its roof is lifted off, so the room is seen from above (true while inside)
    indoors(x, z) { const h = houseAt(x, z); if (h !== lifted) { if (lifted) lifted.roof.visible = true; if (h) h.roof.visible = false; lifted = h; } return !!h; },
    // the top of what would stand between the camera and the yatri: the land, or a house they are not in
    cover: (x, z) => { const h = houses.length ? houseAt(x, z, 4.8) : null; if (!h || h === lifted) return field(x, z); return h.y + ((x - h.x) * h.s + (z - h.z) * h.c > 3 ? 3.8 : 5.8); },
    // the ruins of the forest (Bhurloka): where each is, and where its relic lies (live.js counts them)
    ruins,
    // the things to be found (Bhurloka), the stations' own among them once they are built
    finds,
    // the cave in the western cliffs (Bhurloka): where its way down is (sites.js), and keeping the camera inside its
    // hall while the yatri is in it (lokaWorld's walk calls this each frame)
    cave: cave?.trigger || null,
    camClamp: (cam, tgt) => { if (!cave) return false; cave.update(tgt.x, tgt.z); return cave.clamp(cam, tgt); },
    // still arriving: the photographed sky, the models, or the one shadow render they wait for
    get settling() { return loading > 0 || shadowsPending; },
    build: (curve) => build(curve), station: (s, g, kit) => station(s, g, kit),
    update(t) {
      update(t); anims.forEach((a) => a(t));
      if (air && gold0) { const lit = Math.max(0, Math.min(1, air.light.intensity / air.i0)); goldU.value = gold0 * lit * lit; }
      // the shadows are drawn once, with every tree in full; after that the far ones are simple again
      if (shadowsPending) { shadowsPending = false; renderer.shadowMap.needsUpdate = true; lod(true); } else lod();
    },
  };
}
