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
import { addNandi } from './nandi.js';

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

// per-world skies and colours (el is the sun's height in each world's photographed sky, img/sky/<id>.webp)
const HEAVEN = {
  satya: { el: 19, az: -1.15, turb: 3, ray: 0.9, exp: 0.55, fog: '#efdcb4', cloud: '#fff5e0', tree: '#f2c45a', trees: 60 },
  tapa: { el: 4, az: 1.2, turb: 9, ray: 2.6, exp: 0.6, fog: '#f0b78c', cloud: '#ffe2c8', tree: '#ff8a3a', trees: 40 },
  jana: { el: 12, az: -1.3, turb: 4, ray: 3.2, exp: 0.66, fog: '#cdb8dc', cloud: '#f3e6ff', tree: '#c9a2ef', trees: 50 },
  mahar: { el: 7, az: 1.35, turb: 2, ray: 1.4, exp: 0.56, fog: '#c2e2e8', cloud: '#eefbff', tree: '#8fd6de', trees: 50 },
  svar: { el: 48, az: -0.9, turb: 2.2, ray: 1, exp: 0.5, fog: '#d6e6f5', cloud: '#ffffff', tree: '#f4a9c4', trees: 300 },
  bhuvar: { el: 38, az: 1, turb: 3, ray: 1.7, exp: 0.52, fog: '#c9dcf1', cloud: '#f4f8ff', tree: null, trees: 0 },
  dhruvaloka: { el: -8, az: 0.4, turb: 1, ray: 0.4, exp: 0.95, fog: '#101a3a', cloud: '#8fa6d8', tree: '#9fb8ff', trees: 24, night: true },
  vaikuntha: { el: 43, az: 0.35, turb: 1.2, ray: 0.6, exp: 0.5, fog: '#dbe8ff', cloud: '#ffffff', tree: '#86b6ff', trees: 120 },
};

export function createReal(ctx) {
  const { renderer, scene, time, own, centre, span, T, world, camera } = ctx;
  const low = gfxLite(), noShadows = gfxLow(); // the Graphics setting (gfx.js)
  const kind = world.id === 'bhur' ? 'earth' : T.kind;
  const R = rng([...world.id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7));

  // ---- the path as a polyline (start, then each station): for keeping things off it, and for causeways ----
  const ST = world.stations.map((s) => s.pos);
  const line = [[0, ST[0][1] + 30], ...ST];
  const segD = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
  const pathD = (x, z) => { let m = 1e9; for (let i = 1; i < line.length; i++) m = Math.min(m, segD(x, z, line[i - 1], line[i])); return m; };
  const stationD = (x, z) => { let m = 1e9; for (const [sx, sz] of ST) m = Math.min(m, Math.hypot(x - sx, z - sz)); return m; };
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
  const windMat = (opts, amount = 0.045, from = 2.4) => {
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
    };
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
  function photoSky(name, fog, gold = null) {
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
        uniforms: { map: { value: tex }, uSun: { value: (gold?.dir || new THREE.Vector3(0, 1, 0)).clone() }, uGold: goldU },
        // (pinned to the far plane: from the island's edge the dome's far side lies beyond the camera's reach)
        vertexShader: 'varying vec3 vD; void main(){ vD = (modelMatrix * vec4(position, 1.)).xyz - cameraPosition; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w; }',
        fragmentShader: `uniform sampler2D map; uniform vec3 uSun; uniform float uGold; varying vec3 vD; ${SKY_TEXEL}
          void main(){ vec3 d = normalize(vD); gl_FragColor = skyTexel(map, d); gl_FragColor.rgb *= 4.;
            // the golden hour: warm low down and toward the sun, cooler high overhead; a glow round the sun itself
            float sd = max(dot(d, uSun), 0.), lo = 1. - smoothstep(-.05, .5, d.y);
            gl_FragColor.rgb *= mix(vec3(1.), mix(vec3(.94, .98, 1.06), vec3(1.24, 1.0, .72), lo * .7 + pow(sd, 3.) * .5), uGold);
            gl_FragColor.rgb += vec3(1., .6, .28) * (pow(sd, 6.) * .5 + pow(sd, 60.) * 2.5) * uGold;${SHADER_OUT}}` })));
      scene.add(dome); if (skyMesh) skyMesh.visible = false;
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
    const nrm = g.attributes.normal, col = new Float32Array(p.count * 3), c = new THREE.Color(), sw = splat ? new Float32Array(p.count * 4) : null, w = [1, 0, 0, 0];
    for (let i = 0; i < p.count; i++) { w[0] = 1; w[1] = w[2] = w[3] = 0; colour(c, p.getX(i), p.getY(i), p.getZ(i), 1 - nrm.getY(i), w); col.set([c.r, c.g, c.b], i * 3); sw?.set(w, i * 4); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (sw) g.setAttribute('splat', new THREE.BufferAttribute(sw, 4));
    groundTex.map.repeat.setScalar(SIZE / 5); groundTex.normal.repeat.setScalar(SIZE / 5);
    const material = own(new THREE.MeshStandardMaterial({ vertexColors: true, map: groundTex.map, normalMap: groundTex.normal, normalScale: new THREE.Vector2(1.1, 1.1), roughness: 0.96, ...mat }));
    if (splat) splatShader(material, splat);
    const m = new THREE.Mesh(g, material);
    m.receiveShadow = true; scene.add(m); return m;
  }
  // ---- photographed ground (CC0 textures from Poly Haven, in img/terrain): grass, forest earth, sand, rock ----
  // Each is laid in world space at its own scale and blended by the weights the ground's colour gave; the rock
  // is projected from three sides so cliffs do not stretch. Two scales of each break up visible repeats, and
  // far away the painted colours take over again.
  // `match` (the other worlds): the photographs take the painted colour's brightness too, so a black basalt
  // field or a dim cavern floor stays dark close up instead of turning into sunlit earth
  function terrainTextures(match = false) {
    const L = new THREE.TextureLoader(), U = { on: { value: 0 }, uMatch: { value: match ? 1 : 0 } }, names = ['grass', 'ground', 'sand', 'rock'];
    let left = 8;
    const load = (n, srgb) => { const t = own(L.load(`img/terrain/${n}.webp`, () => { if (--left === 0) U.on.value = 1; }, undefined, () => { /* without it the painted ground stays */ }));
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
    names.forEach((n) => { U['d_' + n] = { value: load(n + '_diff', true) }; U['n_' + n] = { value: load(n + '_nor', false) }; });
    return U;
  }
  function splatShader(m, U) {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U, { uTexOn: U.on });
      sh.vertexShader = 'attribute vec4 splat; varying vec4 vSplat; varying vec3 vWP, vWN;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vSplat = splat; vWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);`);
      const S = `uniform sampler2D d_grass, d_ground, d_sand, d_rock, n_grass, n_ground, n_sand, n_rock; uniform float uTexOn, uMatch;
        varying vec4 vSplat; varying vec3 vWP, vWN;
        // two scales of a surface, the larger turned, so its repeats do not line up. Read with the gradients worked
        // out beforehand, so each surface can be read only where it lies (a read inside a branch cannot find its own)
        vec4 tg(sampler2D t, vec2 p, vec2 dx, vec2 dy){
        #if __VERSION__ >= 300
          return textureGrad(t, p, dx, dy);
        #else
          return texture2D(t, p);
        #endif
        }
        vec4 two(sampler2D t, vec2 p, vec2 dx, vec2 dy){ mat2 r = mat2(.8, -.6, .6, .8); return mix(tg(t, p, dx, dy), tg(t, r * p * .29 + .37, r * dx * .29, r * dy * .29), .38); }
        float near(){ return (1. - smoothstep(60., 210., distance(vWP, cameraPosition))) * uTexOn; }
        `;
      sh.fragmentShader = S + sh.fragmentShader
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
          vec3 hue = vColor / max(.002, dot(vColor, vec3(.3, .59, .11)));
          tex = mix(tex, hue * dot(tex, vec3(.3, .59, .11)) * 1.08, .55);
          tex *= mix(1., dot(vColor, vec3(.3, .59, .11)) / .16, uMatch);
          tex += vColor * (1. - wsum);
          diffuseColor.rgb *= mix(vColor, tex, NR);`)
        .replace('#include <color_fragment>', '')
        // the surface relief: the same blend of the surfaces' normal maps (the painted grain far off)
        .replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', `
          vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
          if (NR > 0.) mapN = normalize(mix(mapN, tnS * 2. - wn + vec3(0., 0., 1. - min(1., wn)), NR * .9));`);
    };
    m.customProgramCacheKey = () => 'splat';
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
  let grid = null;
  const field = (x, z) => {
    if (!grid) return shape(x, z);
    const { x0, z0, cell, n, h } = grid, fx = (x - x0) / cell, fz = (z - z0) / cell, ix = Math.floor(fx), iz = Math.floor(fz);
    if (ix < 0 || iz < 0 || ix >= n || iz >= n) return shape(x, z);
    // (PlaneGeometry cuts each square from the corner at +z to the corner at +x)
    const u = fx - ix, v = fz - iz, a = iz * (n + 1) + ix, ha = h[a], hb = h[a + n + 1], hc = h[a + n + 2], hd = h[a + 1];
    return u + v <= 1 ? ha + (hd - ha) * u + (hb - ha) * v : hc + (hb - hc) * (1 - u) + (hd - hc) * (1 - v);
  };
  const scatter = (n, tries, ok, spread = SPREAD) => { const out = []; for (let k = 0; k < tries && out.length < n; k++) { const x = O.x + (R() - 0.5) * spread, z = O.y + (R() - 0.5) * spread, h = field(x, z); if (ok(x, z, h)) out.push([x, h, z]); } return out; };
  // lay a surface over what is there (w: grass, earth, sand, rock; -1 lays none, leaving the painted colour)
  const layW = (w, i, a) => { for (let k = 0; k < 4; k++) w[k] *= 1 - a; if (i >= 0) w[i] += a; };
  const LEAVES = /Leaves|Flowers|Grass/;
  const steep = (x, z) => Math.hypot(field(x + 2, z) - field(x - 2, z), field(x, z + 2) - field(x, z - 2)) / 4;
  const dummy = new THREE.Object3D();
  const instanced = (geo, mat, pts, size, cast = true, colorFn) => {
    if (!pts.length) return null;
    const mesh = new THREE.InstancedMesh(geo, mat, pts.length); own(mesh);
    pts.forEach(([x, y, z], i) => { const s = size(); dummy.position.set(x, y, z); dummy.rotation.set(0, R() * 6.283, 0); dummy.scale.set(s[0], s[1], s[2]); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); if (colorFn) mesh.setColorAt(i, colorFn()); });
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
  function boulders(n, ok, lo = '#6e6860', hi = '#9a948a', sink = 0.3) {
    const geo = own(tint(lump(1, 40, 0.65, 0.9, 2), (cc, x, y) => cc.copy(C(lo)).lerp(C(hi), smooth(-0.6, 0.7, y) * 0.8)));
    instanced(geo, own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })), scatter(n, n * 14, ok).map(([x, y, z]) => [x, y - sink, z]),
      () => { const s = 0.4 + Math.pow(R(), 2.4) * 3.2; return [s * (0.8 + R() * 0.5), s * (0.6 + R() * 0.4), s * (0.8 + R() * 0.5)]; });
  }
  function grass(n, ok, hue = [78, 102], tintC = '#d9e4b0') {
    const blades = canvasTexture(128, (d) => d.fill(0), true), cx = blades.image.getContext('2d'); cx.clearRect(0, 0, 128, 128);
    for (let k = 0; k < 22; k++) { const x0 = 10 + R() * 108, w = 2 + R() * 3, top = 8 + R() * 60, bend = (R() - 0.5) * 26;
      cx.fillStyle = `hsl(${hue[0] + R() * (hue[1] - hue[0])}, ${38 + R() * 20}%, ${24 + R() * 22}%)`;
      cx.beginPath(); cx.moveTo(x0 - w, 128); cx.quadraticCurveTo(x0 + bend * 0.4, (128 + top) / 2, x0 + bend, top); cx.quadraticCurveTo(x0 + bend * 0.4 + w * 0.3, (128 + top) / 2, x0 + w, 128); cx.fill(); }
    blades.wrapS = blades.wrapT = THREE.ClampToEdgeWrapping; blades.needsUpdate = true; own(blades);
    const tuft = own(mergeGeometries([0, 1, 2].map((k) => { const q = new THREE.PlaneGeometry(1.2, 0.9); q.translate(0, 0.45, 0); q.rotateY((k * Math.PI) / 3); return q; })));
    { const nn = tuft.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0); }
    instanced(tuft, windMat({ map: blades, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, color: C(tintC) }, 0.16, 0.1), scatter(n, n * 12, ok), () => { const s = 0.7 + R() * 0.8; return [s, s * (0.7 + R() * 0.6), s]; }, false);
  }
  // ---- modelled plants and rocks (CC0, Quaternius "Stylized Nature MegaKit" via Poly Pizza, in models/) ----
  // `beds` = [{ names, pts: [[x, y, z]...], size: () => scale, cast, tint, far }]: every place gets one of the
  // bed's models. Places are chosen now (so the world is the same each visit); the models arrive a moment later.
  // Instances are grouped into large cells, so what is behind the camera is not drawn. Materials of the same
  // name (bark, leaves, grass, rock) are shared between models; leaves are cut out, not blended, and sway.
  // A bed with `far: { geo, mat, scale }` (the trees) is drawn in full only near the camera, and as that
  // simple stand-in further off: a full wood is millions of vertices.
  const WIND = { Bark_NormalTree: [0.045, 2.4], Leaves_NormalTree: [0.045, 2.4], Leaves_Pine: [0.03, 2.4], Bark_TwistedTree: [0.02, 4], Leaves_TwistedTree: [0.02, 4], Leaves: [0.1, 0.2], Flowers: [0.1, 0.2], Grass: [0.14, 0.1] };
  const NEAR = low ? 110 : 170, CLOSE = low ? 30 : 45;
  let gone = false, lod = null; own({ dispose: () => { gone = true; } });
  // the ruins' platforms (standHeight) and the ruins themselves, with their relics (ruinSite below)
  const platforms = [], ruins = [];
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
  function modelBeds(beds, fallback, { grey = null, skip = null, rnd = R, moss = false } = {}) {
    const CELL = 230, names = [...new Set(beds.flatMap((b) => b.names))];
    // choose every instance's model, turn, scale and tint now, from the world's own random sequence
    const put = {}; names.forEach((n) => { put[n] = []; });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), white = C('#ffffff');
    const at = (p, s) => m4.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e.set(0, p.ry, 0)), sc.setScalar(s)).clone();
    beds.forEach((b) => { b.entries = []; b.pts.forEach(([x, y, z]) => {
      const name = b.names[Math.floor(rnd() * b.names.length)], p = { name, x, y, z, s: b.size(), ry: rnd() * 6.283, c: b.tint ? b.tint() : null, cast: b.cast };
      p.m = at(p, p.s); if (b.far) p.fm = at(p, p.s * b.far.scale);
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
        if (w || gr || ms || /^(Bark_|Leaves_)/.test(m.name)) m.onBeforeCompile = (sh) => {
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
          // a tree's bark and leaves thin away, dithered, as the camera comes within a few steps of them: the walk's
          // close camera (over the shoulder) looks through a trunk or a canopy rather than into it
          if (/^(Bark_|Leaves_)/.test(m.name)) sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
          { float dc = length(vViewPosition); if (dc < 5.5) { float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); if (n > (dc - 2.2) / 3.3) discard; } }`);
        };
        // the same code with other numbers is another program
        if (w || gr || ms) m.customProgramCacheKey = () => (w ? 'sway' + w.join() : '') + (gr ? 'grey' : '') + (ms ? 'moss' : '');
        [m.map, m.normalMap].forEach((t) => t && own(t)); own(m);
        return (mats[key] = m);
      };
      const near = {}; // model name -> its full meshes, refilled with whichever of its places are close
      const lodBeds = new Set(beds.filter((b) => b.far).flatMap((b) => b.names));
      for (const [n, g] of loaded) {
        g.scene.updateMatrixWorld(true);
        const parts = []; g.scene.traverse((o) => { if (!o.isMesh) return;
          if (skip?.test(o.material.name)) { o.material.dispose(); return; }
          parts.push({ geo: own(o.geometry.clone().applyMatrix4(o.matrixWorld)), mat: shared(o.material) }); });
        g.scene.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
        if (lodBeds.has(n)) {
          // (a tree's bark is most of its triangles: beyond a few dozen steps it is drawn from a simplified copy)
          const inst = (geo, mat) => { const im = own(new THREE.InstancedMesh(geo, mat, put[n].length)); im.count = 0; im.frustumCulled = false; im.castShadow = im.receiveShadow = true; scene.add(im); return im; };
          near[n] = parts.map(({ geo, mat }) => ({ im: inst(geo, mat), mid: /^Bark_/.test(mat.name) ? inst(own(cluster(geo, 0.25)), mat) : null }));
          continue;
        }
        const cells = {}; for (const p of put[n]) (cells[`${Math.floor(p.x / CELL)},${Math.floor(p.z / CELL)}`] ??= []).push(p);
        for (const list of Object.values(cells)) for (const { geo, mat } of parts) {
          const im = own(new THREE.InstancedMesh(geo, mat, list.length));
          const tinted = list.some((o) => o.c);
          list.forEach((p, i) => { im.setMatrixAt(i, p.m); if (tinted) im.setColorAt(i, p.c || white); });
          im.castShadow = list[0].cast; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im);
        }
      }
      // the stand-ins for far trees; each pass sorts every tree into near (full) or far (stand-in)
      const farOf = beds.filter((b) => b.far).map((b) => { const im = own(new THREE.InstancedMesh(b.far.geo, b.far.mat, b.entries.length));
        im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; scene.add(im); return [b, im]; });
      const last = new THREE.Vector3(1e9, 0, 0); let full = false;
      if (farOf.length) lod = (all = false) => {
        const cam = camera.position;
        if (!all && !full && Math.hypot(cam.x - last.x, cam.z - last.z) < 8) return;
        last.copy(cam); full = all;
        // near: in full (the bark simplified past CLOSE); beyond: the stand-in
        const r2 = all ? Infinity : NEAR * NEAR, c2 = all ? Infinity : CLOSE * CLOSE, k = {}, kc = {}, km = {};
        const upd = (im, c) => { im.count = c; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
        for (const [b, far] of farOf) {
          let f = 0;
          for (const p of b.entries) {
            const d2 = (p.x - cam.x) ** 2 + (p.z - cam.z) ** 2;
            if (d2 < r2) {
              const i = (k[p.name] = (k[p.name] ?? -1) + 1), close = d2 < c2;
              const j = close ? (kc[p.name] = (kc[p.name] ?? -1) + 1) : (km[p.name] = (km[p.name] ?? -1) + 1);
              for (const { im, mid } of near[p.name]) {
                const [to, at] = mid ? (close ? [im, j] : [mid, j]) : [im, i];
                to.setMatrixAt(at, p.m); if (p.c) to.setColorAt(at, p.c);
              }
            } else { far.setMatrixAt(f, p.fm); far.setColorAt(f, p.c || white); f++; }
          }
          far.count = f; far.instanceMatrix.needsUpdate = true; if (far.instanceColor) far.instanceColor.needsUpdate = true;
          for (const n of b.names) for (const { im, mid } of near[n]) { if (mid) { upd(im, (kc[n] ?? -1) + 1); upd(mid, (km[n] ?? -1) + 1); } else upd(im, (k[n] ?? -1) + 1); }
        }
      };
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
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 88; const c = cv.getContext('2d'), q = rng(31 + ki);
      for (let k = 0; k < 9; k++) {
        const x = 10 + q() * 108, top = 10 + q() * 44, bend = (q() - 0.5) * 14;
        c.strokeStyle = `hsl(${90 + q() * 25}, 40%, ${26 + q() * 14}%)`; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, 88); c.quadraticCurveTo(x + bend * 0.3, (88 + top) / 2, x + bend, top); c.stroke();
        c.fillStyle = '#3d6a28'; c.beginPath(); c.ellipse(x + bend * 0.2 + 4, 72, 5, 2, -0.5, 0, 6.283); c.fill();
        const r = 4 + q() * 3, hx = x + bend, hy = top;
        c.fillStyle = petal; for (let p = 0; p < 6; p++) { const a = p * 1.047 + q() * 0.3; c.beginPath(); c.ellipse(hx + Math.cos(a) * r * 0.7, hy + Math.sin(a) * r * 0.45, r * 0.55, r * 0.3, a, 0, 6.283); c.fill(); }
        c.fillStyle = eye; c.beginPath(); c.arc(hx, hy, r * 0.32, 0, 6.283); c.fill();
      }
      const tex = own(new THREE.CanvasTexture(cv)); tex.colorSpace = THREE.SRGBColorSpace;
      const mat = windMat({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }, 0.2, 0.05);
      const pts = []; for (let k = 0; k < n * 30 && pts.length < n; k++) { const x = O.x + (rnd() - 0.5) * SPREAD, z = O.y + (rnd() - 0.5) * SPREAD, h = field(x, z); if (ok(x, z, h, ki)) pts.push([x, h, z]); }
      if (!pts.length) return;
      const im = own(new THREE.InstancedMesh(card, mat, pts.length));
      pts.forEach(([x, y, z], i) => { const s = 0.7 + rnd() * 0.7; dummy.position.set(x, y - 0.02, z); dummy.rotation.set(0, rnd() * 6.283, 0); dummy.scale.set(s, s * (0.8 + rnd() * 0.5), s); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
      im.castShadow = false; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im);
    });
  }
  // glowing crystals: clusters of long faceted points
  function crystals(n, ok, color) {
    const parts = []; for (let k = 0; k < 5; k++) { const c = new THREE.OctahedronGeometry(0.5, 0); c.scale(0.5, 2.2 + k * 0.4, 0.5); c.rotateZ((k - 2) * 0.32); c.rotateX((k % 2 ? 1 : -1) * 0.25); c.translate((k - 2) * 0.35, 0.9 + k * 0.1, (k % 3 - 1) * 0.3); parts.push(c.toNonIndexed()); }
    const geo = own(mergeGeometries(parts)); geo.computeVertexNormals();
    const mat = own(new THREE.MeshStandardMaterial({ color: C(color), emissive: C(color), emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.1, flatShading: true }));
    instanced(geo, mat, scatter(n, n * 14, ok), () => { const s = 0.6 + Math.pow(R(), 2) * 2.4; return [s, s, s]; }, false, () => C('#ffffff').lerp(C(color), R() * 0.6));
  }
  const cloudLumps = (n, ok, color, size) => instanced(own(lump(1, 77, 0.6, 0.6, 2)), own(new THREE.MeshStandardMaterial({ color: C(color), roughness: 1, emissive: C(color), emissiveIntensity: 0.22 })),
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
  let waterFx = null; // its water's shallows, mirror and glitter (water.js; Bhurloka)
  let climate = null; // its climates' shares at a point (Bhurloka; weather.js's CLIMATES)
  const anims = []; // per-frame animations of station scenes (waterfalls, fire, the Earth rising)
  const staticShadows = () => { if (renderer.shadowMap.enabled) { renderer.shadowMap.autoUpdate = false; shadowsPending = true; } };
  scene.background = null;

  // =========================================================================================================
  if (kind === 'earth') {
    // Jambudvipa (SB 5.16–17): an island continent ringed by the salt ocean, Meru at its centre on four buttress
    // mountains, four rivers falling from it to the four quarters, mountain ranges between the places of the yatra
    O.set(0, 0); SPREAD = 780;
    renderer.toneMappingExposure = 0.62;
    // late light: the sun 8° up, where it stands in the photographed sky (Kloppenheim 06). The golden hour: the
    // sky warmed toward the sun and along the horizon, the sun's light gold, the shade cooler and bluer for contrast,
    // the haze warm; and (with a composer: post.js) shafts of sun and mist low in the valleys (air, below)
    const sunDir = sky({ el: 8, az: -1.52, turb: 6, ray: 1.5 });
    scene.fog = new THREE.FogExp2(C('#cdb796'), 0.0014);
    photoSky('bhur', '#cdb796', { dir: sunDir, gold: 1 });
    const sunL = lights({ sunDir, sun: '#ffbc72', sunI: 3.3, sky: '#a3b9e2', hemiI: 0.5, extent: 400, map: low ? 2048 : 4096 });
    const WL = -0.9; waterLevel = WL;
    air = { dir: sunDir, light: sunL, i0: sunL.intensity, mist: { y: WL + 0.9, h: 7, k: 0.002 } };
    // (the sea's sheet and the ground's heights are filled in by build: water.js reads them once the world is made)
    waterFx = { mat: null, mesh: null, level: WL, grid: () => grid, dir: sunDir, light: sunL, i0: sunL.intensity };
    const coast = (x, z) => { const a = Math.atan2(z, x); return 352 + Math.sin(a * 3 + 0.7) * 16 + Math.sin(a * 7) * 7 + (fbm(Math.cos(a) * 3 + 9, Math.sin(a) * 3) - 0.5) * 26; };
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
    // Kailasa, Shiva's mountain, standing alone north of the Himalaya's range, four-faced and white in every season,
    // with Lake Manasa below it (worlds.js: Shiva's shrine is on the path between the two)
    const KAIL = { x: 86, z: 96, h: 165, r: 58 }, MANASA = { x: 48, z: 160, r: 9 };
    const riverD = (x, z) => Math.min(RIVERS[0](x, z), RIVERS[1](x, z), RIVERS[2](x, z), RIVERS[3](x, z), Math.max(0, Math.hypot(x - LAKE.x, z - LAKE.z) - LAKE.r),
      Math.max(0, Math.hypot(x - MANASA.x, z - MANASA.z) - MANASA.r));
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
    shape = (x, z) => {
      const r = Math.hypot(x, z), c = coast(x, z);
      let h = 1.2 + (fbm(x * 0.012, z * 0.012) - 0.5) * 5 + (fbm(x * 0.05 + 5, z * 0.05) - 0.5) * 1.1;
      // mountain ranges fill the land between the stations, leaving valleys for the path and gorges for the rivers
      const clear = Math.min(pathD(x, z) - 16, stationD(x, z) - 34, riverD(x, z) - 14);
      h += ridged(x, z, 0.0065) * 85 * smooth(0, 55, clear) * smooth(120, 170, r) * smooth(c - 25, c - 90, r);
      // the Himalaya: a high wall of peaks, cut through by the Ganga's gorge and the path's passes
      h += himaW(x, z) * (24 + ridged(x + 400, z, 0.011) * 52) * smooth(0, 55, clear);
      // Kailasa: a rounded square in plan, its four faces to the four quarters, steep-sided under a domed top, on a
      // broad skirt of moraine; only the path and the shrine cut into its foot
      { const dx = Math.abs(x - KAIL.x), dz = Math.abs(z - KAIL.z), q = Math.pow(dx ** 3.2 + dz ** 3.2, 1 / 3.2) / KAIL.r, dk = Math.hypot(x - KAIL.x, z - KAIL.z);
        const clearK = Math.min(pathD(x, z) - 8, stationD(x, z) - 16, riverD(x, z) - 8);
        h += (KAIL.h * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, q), 2.4)), 0.85) + 22 * Math.exp(-(dk * dk) / (2 * 44 * 44)) + ridged(x, z, 0.05) * 5 * smooth(1, 0.2, q)) * smooth(0, 30, clearK); }
      // Meru's foot, and its four buttress mountains: Mandara east, Merumandara south, Suparshva west, Kumuda north (SB 5.16.11)
      h += 26 * Math.exp(-(r * r) / (2 * 38 * 38));
      // (the path crosses Merumandara's shoulder on its way from Kailasa to Meru's foot, through a saddle)
      const saddle = 0.05 + 0.95 * smooth(8, 40, pathD(x, z));
      for (const [bx, bz] of [[78, 0], [0, 78], [-78, 0], [0, -78]]) { const d = Math.hypot(x - bx, z - bz); h += 30 * Math.exp(-(d * d) / (2 * 20 * 20)) * saddle; }
      // beaches falling away to the floor of the salt ocean, and a landing where the yatri comes ashore
      h = lerp(-14 + fbm(x * 0.01, z * 0.01) * 4, h, smooth(c + 22, c - 6, r));
      h = Math.max(h, lerp(0.6, -14, smooth(16, 34, Math.hypot(x - LAND[0], z - LAND[1]))));
      // the rivers' beds, sloping up to their banks
      const dr = riverD(x, z); return lerp(Math.min(h, -3.4 + dr * 0.09), h, smooth(6, 24, dr));
    };
    // bridges carry the path over the rivers: the yatri stands on their decks
    const bridges = [];
    stand = (x, z) => { let h = field(x, z); for (const b of bridges) { const t = Math.max(0, Math.min(1, ((x - b.a.x) * b.dx + (z - b.a.z) * b.dz) / b.l2)); if (Math.hypot(x - b.a.x - t * b.dx, z - b.a.z - t * b.dz) < 2.3) h = Math.max(h, b.y); } return h; };
    walkable = (x, z, h) => h > WL + 0.35 && h < 7;
    stone = stoneOf('#cbb28c');
    const water = liquid({ color: C('#1d393d'), roughness: 0.05, metalness: 0.15 });
    const sea = liquid({ color: C('#123a4a'), roughness: 0.04, metalness: 0.2 }, 0.45);
    build = (curve) => {
      const GRASS = C('#46672a'), GRASS2 = C('#6f8231'), DRY = C('#9c9156'), DIRT = C('#7b6346'), SAND = C('#c8b287'), ROCK = C('#7a746b'), ROCK2 = C('#5b554e'), SNOW = C('#f2f5f8'), BED = C('#3a4a40');
      // each layer laid over the last, in colour and in what surface lies there (w: grass, earth, sand, rock)
      const lay = (w, i, a) => { for (let k = 0; k < 4; k++) w[k] *= 1 - a; if (i >= 0) w[i] += a; };
      const LUSH = C('#2f5a22'), STRAW = C('#b09a5c'), FROST = C('#9fae9c');
      ground(shape, (c, x, y, z, slope, w) => { const m = fbm(x * 0.02, z * 0.02, 4), r = Math.hypot(x, z), co = coast(x, z), cz = climate(x, z);
        c.copy(GRASS).lerp(GRASS2, m).lerp(DRY, smooth(0.52, 0.78, fbm(x * 0.006 + 11, z * 0.006, 3)) * 0.6);
        lay(w, 1, smooth(0.6, 0.85, fbm(x * 0.03 + 3, z * 0.03, 3)) * 0.5); // patches of bare earth in the grass
        // the climate's own ground: the east deep green; the west's grass burnt to straw, with wide bare earth and sand;
        // the south between; the north's grass grey with frost
        c.lerp(LUSH, cz.wet * 0.65);
        const dryW = cz.arid * (0.55 + 0.45 * m); c.lerp(STRAW, dryW * 0.85);
        lay(w, 1, cz.arid * smooth(0.42, 0.62, fbm(x * 0.025 + 7, z * 0.025, 3)) * 0.7); lay(w, 2, cz.arid * smooth(0.6, 0.78, fbm(x * 0.018 - 3, z * 0.018 + 9, 3)) * 0.6);
        const icy = cz.cold + cz.alpine + cz.himavan; c.lerp(FROST, icy * 0.5);
        const rk = Math.max(smooth(0.16, 0.36, slope), smooth(14, 40, y) * 0.85); c.lerp(m > 0.5 ? ROCK : ROCK2, rk); lay(w, 3, rk);
        // the snow line: high in the south and west, lower in the north, and lowest on Meru's heights; and in the
        // north and round Meru, snow lying in drifts on the flat ground too
        // (and the Himalaya and Kailasa white from low down, the snow holding even on their steep faces, with only
        // the sheerest rock showing through)
        const snowLine = 55 - 42 * cz.cold - 38 * cz.alpine - 49 * cz.himavan;
        const drift = icy * smooth(0.46, 0.62, fbm(x * 0.035 + 13, z * 0.035 - 5, 4)) * smooth(0.3, 0.12, slope) * smooth(-0.5, 1.5, y);
        const kw = kailasaW(x, z) * smooth(8, 30, y), sHi = 0.42 + 0.46 * cz.himavan + 0.2 * kw, sLo = 0.18 + 0.42 * cz.himavan + 0.2 * kw;
        let sn = Math.max(smooth(snowLine, snowLine + 13, y + m * 12) * smooth(sHi, sLo, slope), drift * 0.9);
        // Kailasa's faces are banded: level strata of dark rock showing through the snow where the faces are steep
        if (kw > 0) sn *= 1 - kw * smooth(0.3, 0.55, slope) * smooth(0.55, 0.8, Math.sin(y * 0.33 + fbm(x * 0.04, z * 0.04, 2) * 2.4) * 0.5 + 0.5) * 0.85;
        c.lerp(SNOW, sn); lay(w, -1, sn);
        const sd = Math.max(smooth(co - 40, co - 14, r), smooth(22, 7, riverD(x, z))) * smooth(3, 0.2, y); c.lerp(SAND, sd); lay(w, 2, sd);
        const bd = smooth(-1, -6, y); c.lerp(BED, bd); lay(w, -1, bd);
        if (pathD(x, z) < 7) { const pd = smooth(4.2, 1.3, pathD(x, z)) * 0.85; c.lerp(DIRT, pd); lay(w, 1, pd); } }, {}, 1400, low ? 260 : 380, terrainTextures());
      waterFx.mesh = sheet(WL, sea, 22, 4000); waterFx.mat = sea;
      // ivy's picture, drawn once: strands hanging from the top edge, of every length, thick with small dark leaves of
      // three and five lobes, a few pale flowers (transparent between)
      let ivyM = null;
      const ivyMat = () => ivyM ??= (() => {
        const W = 256, H = 384, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), q = rng(777);
        const leaf = (x, y, s, a) => { c.save(); c.translate(x, y); c.rotate(a); for (const [lx, ly, lr] of [[0, -s * 0.5, s * 0.55], [-s * 0.45, -s * 0.1, s * 0.45], [s * 0.45, -s * 0.1, s * 0.45]]) { c.beginPath(); c.arc(lx, ly, lr, 0, 6.283); c.fill(); } c.restore(); };
        for (let k = 0; k < 26; k++) {
          const x0 = 6 + q() * (W - 12), L = H * (0.35 + q() * 0.62), ph = q() * 6.283;
          c.strokeStyle = '#2d3a18'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, 0);
          for (let y = 0; y <= L; y += 6) c.lineTo(x0 + Math.sin(y * 0.03 + ph) * 8, y); c.stroke();
          for (let y = 4; y <= L; y += 7 + q() * 6) {
            const x = x0 + Math.sin(y * 0.03 + ph) * 8 + (q() - 0.5) * 10, s = 7 + q() * 5 * (1 - y / H * 0.5);
            c.fillStyle = ['#1f4a1a', '#2a5c20', '#356b26', '#24521c', '#3f7a2c'][Math.floor(q() * 5)]; leaf(x, y, s, (q() - 0.5) * 1.2);
            if (q() < 0.04) { c.fillStyle = '#f4f0dc'; c.beginPath(); c.arc(x + 4, y + 3, 3, 0, 6.283); c.fill(); }
          }
        }
        const tex = own(new THREE.CanvasTexture(cv)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
        return own(new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 }));
      })();
      // what stands on a bridge (tools/models/bridge_props.sculta): each span carries the pillar at its own end, so the
      // far end gets one more; on the pillars, lamps at both ends and on every other one between (their flames
      // breathing), ball finials on the rest; a pot of flowers midway along each parapet; and ivy hanging from the
      // coping down the outer faces to the water. Each bridge's own random sequence: nothing else in the world moves
      const bridgeFurnish = (br, len, n, step) => {
        const r = rng(Math.round(br.position.x * 7 + br.position.z * 13) + 999), top = 1.24, coping = 0.87;
        const lamps = [], finials = [];
        for (let j = 0; j <= n; j++) for (const x of [-2.1, 2.1]) (j === 0 || j === n || j % 2 === 0 ? lamps : finials).push({ x, y: top, z: -len / 2 + j * step });
        arch(br, 'bridge_props', null, { part: 'newel', age: 'bridge', places: [{ x: -2.1, z: len / 2 }, { x: 2.1, z: len / 2 }] });
        arch(br, 'bridge_props', null, { part: 'finial', age: 'bridge', places: finials });
        arch(br, 'bridge_props', null, { part: 'lamppost', places: lamps });
        arch(br, 'bridge_props', null, { part: 'flowerpot', places: Array.from({ length: n * 2 }, (_, k) => ({ x: k % 2 ? 2.1 : -2.1, y: coping, z: -len / 2 + (Math.floor(k / 2) + 0.5) * step + (r() - 0.5) * 1.2, ry: r() * 6.283 })) });
        const glows = lamps.map((p) => { const h = halo('#ffb05a', 1.5, 0.75); h.position.set(p.x, p.y + 2.08, p.z); br.add(h); return { h, ph: r() * 6.283 }; });
        anims.push((t) => { for (const q of glows) q.h.scale.setScalar(1.5 * (1 + 0.06 * Math.sin(t * 7 + q.ph) + 0.03 * Math.sin(t * 17 + q.ph))); });
        const im = ivyMat();
        for (let k = 0; k < n; k++) for (const s of [-1, 1]) {
          if (r() < 0.3) continue;
          const w = 1.4 + r() * 1.8, h = 1.6 + r() * 0.8, iv = new THREE.Mesh(own(new THREE.PlaneGeometry(w, h)), im);
          iv.position.set(s * 2.47, coping - h / 2 + 0.05, -len / 2 + (k + 0.2 + r() * 0.6) * step); iv.rotation.y = s * Math.PI / 2; br.add(iv);
        }
      };
      // bridges wherever the path crosses a river
      const pts = curve.getSpacedPoints(1800); let run = null;
      const flush = () => {
        if (run && run.length > 1) {
          const a0 = run[0], b0 = run[run.length - 1], dir = new THREE.Vector3().subVectors(b0, a0).setY(0).normalize();
          const a = a0.clone().addScaledVector(dir, -5), b = b0.clone().addScaledVector(dir, 5), y = WL + 1.5, len = a.distanceTo(b);
          bridges.push({ a, dx: b.x - a.x, dz: b.z - a.z, l2: (b.x - a.x) ** 2 + (b.z - a.z) ** 2, y });
          const br = new THREE.Group(); br.position.set((a.x + b.x) / 2, y, (a.z + b.z) / 2); br.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); scene.add(br);
          // drawn simply first; then the arched stone spans modelled with Sculta (tools/models/bridge_span.sculta),
          // one every 7 or so along the crossing, stretched a little to fill it exactly
          const sb = new THREE.Group(); br.add(sb);
          const deck = mesh(new THREE.BoxGeometry(4.6, 0.6, len), stone); deck.position.y = -0.3; sb.add(deck);
          for (const sx of [-2.1, 2.1]) { const rail = mesh(new THREE.BoxGeometry(0.3, 0.6, len), stone); rail.position.set(sx, 0.3, 0); sb.add(rail);
            for (let k = -len / 2; k <= len / 2; k += 4) { const p = mesh(new THREE.BoxGeometry(0.42, 1.1, 0.42), stone); p.position.set(sx, 0.55, k); sb.add(p); } }
          for (let k = -len / 2 + 5; k <= len / 2 - 5; k += 7) { const pier = mesh(new THREE.BoxGeometry(3.6, 4, 1.4), stone); pier.position.set(0, -2.6, k); sb.add(pier); }
          const n = Math.max(1, Math.round(len / 7)), step = len / n;
          arch(br, 'bridge_span', sb, { places: Array.from({ length: n }, (_, k) => ({ z: -len / 2 + (k + 0.5) * step, sz: step / 7 })) });
          bridgeFurnish(br, len, n, step);
        }
        run = null;
      };
      for (const p of pts) { if (shape(p.x, p.z) < WL + 0.6) (run ??= []).push(p); else flush(); } flush();
      const land = (x, z) => Math.hypot(x, z) < coast(x, z) - 12;
      // broadleaf woods in the valleys, pines up the mountainsides, a few old twisted trees by the way, rocks,
      // and the undergrowth along the path: bushes, flowers, ferns by the rivers, long grass
      const wild = (x, z, h) => land(x, z) && pathD(x, z) > 9 && stationD(x, z) > 24 && riverD(x, z) > 10;
      const byPath = (lo, hi) => (x, z, h) => pathD(x, z) > lo && pathD(x, z) < hi && stationD(x, z) > 10 && riverD(x, z) > 7 && h > WL + 0.5 && steep(x, z) < 0.4;
      const leafTint = () => C('#ffffff').lerp(C(R() < 0.5 ? '#d8e6a0' : '#a6c28a'), R() * 0.4);
      // the wood where a life begins is a deeper, wetter green
      const lushTint = () => C('#ffffff').lerp(C(R() < 0.5 ? '#9fd27a' : '#6fae5a'), 0.25 + R() * 0.35);
      const s0 = curve.getPointAt(0), nearStart = (x, z, r) => Math.hypot(x - s0.x, z - s0.z) < r;
      const rockOk = (x, z, h) => h > WL - 0.3 && land(x, z) && pathD(x, z) > 4 && stationD(x, z) > 13;
      const farMat = windMat({ vertexColors: true, roughness: 0.85 });
      modelBeds([
        { names: ['tree1', 'tree2', 'tree3', 'tree4'], pts: scatter(low ? 260 : 620, 9000, (x, z, h) => h > WL + 0.8 && h < 22 && steep(x, z) < 0.5 && wild(x, z, h)), size: () => 0.85 + R() * 0.5, cast: true, tint: leafTint,
          far: { geo: tree(3.6, BROAD, 1, ['#2f4f1e', '#66913a'], '#5a4330'), mat: farMat, scale: 1.05 } },
        { names: ['pine1', 'pine2'], pts: scatter(low ? 120 : 280, 9000, (x, z, h) => h > 14 && h < 42 && steep(x, z) < 0.65 && wild(x, z, h)), size: () => 0.9 + R() * 0.5, cast: true, tint: leafTint,
          far: { geo: tree(2.6, TALL, 9, ['#1f3a22', '#40683a'], '#4a3626'), mat: farMat, scale: 0.8 } },
        { names: ['twisted'], pts: scatter(10, 6000, (x, z, h) => h > WL + 1 && h < 14 && steep(x, z) < 0.3 && pathD(x, z) > 14 && pathD(x, z) < 40 && stationD(x, z) > 30 && riverD(x, z) > 14), size: () => 0.55 + R() * 0.2, cast: true },
        { names: ['rock1', 'rock2'], pts: scatter(low ? 160 : 340, 5000, rockOk).map(([x, y, z]) => [x, y - 0.25, z]), size: () => 0.25 + Math.pow(R(), 2.4) * 1.7, cast: true },
        { names: ['bush'],pts: scatter(low ? 90 : 200, 6000, byPath(5, 30)), size: () => 0.8 + R() * 0.6 },
        { names: ['flowers', 'plant_big'], pts: scatter(low ? 100 : 240, 8000, byPath(3, 18)), size: () => 0.42 + R() * 0.3 },
        { names: ['fern'], pts: scatter(low ? 50 : 120, 8000, (x, z, h) => riverD(x, z) > 8 && riverD(x, z) < 35 && h > WL + 0.5 && steep(x, z) < 0.45 && pathD(x, z) > 3.5 && stationD(x, z) > 10 && land(x, z)), size: () => 0.28 + R() * 0.12 },
        { names: ['grass_wispy', 'grass_tall'], pts: scatter(low ? 250 : 700, 8000, byPath(2.6, 40)), size: () => 0.6 + R() * 0.4 },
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
      grass(low ? 1000 : 2200, (x, z, h) => pathD(x, z) < 60 && pathD(x, z) > 2.4 && stationD(x, z) > 9 && riverD(x, z) > 8 && h > WL + 0.5 && steep(x, z) < 0.4);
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
      // meadows and riverbanks, from their own random sequence (so nothing placed above moves): wildflowers in
      // drifts along the way and thick on the banks; bushes crowding the water's edge; mossy boulders on the banks
      // and half in the shallows
      const mr = rng(4242), flat = (x, z, h) => land(x, z) && stationD(x, z) > 9 && steep(x, z) < 0.35 && h > WL + 0.3 && h < 16;
      wildflowers(low ? 1300 : 4200, (x, z, h, k) => flat(x, z, h) && pathD(x, z) > 2.4 &&
        ((pathD(x, z) < 45 && fbm(x * 0.025 + k * 7, z * 0.025, 3) > 0.56) || (riverD(x, z) < 26 && h < WL + 3 && fbm(x * 0.04, z * 0.04 + k * 5, 2) > 0.42)), mr);
      const bank = (lo, hi, path) => (x, z, h) => h > WL + lo && h < WL + hi && riverD(x, z) < 26 && land(x, z) && pathD(x, z) > path && stationD(x, z) > 10;
      modelBeds([
        { names: ['bush'], pts: Array.from({ length: low ? 50 : 130 }, () => { for (let k = 0; k < 60; k++) { const x = O.x + (mr() - 0.5) * SPREAD, z = O.y + (mr() - 0.5) * SPREAD, h = field(x, z); if (bank(0.3, 1.6, 4)(x, z, h)) return [x, h, z]; } return null; }).filter(Boolean),
          size: () => 0.7 + mr() * 0.7, tint: () => C('#ffffff').lerp(C(mr() < 0.5 ? '#8fc46a' : '#6c9a4a'), 0.2 + mr() * 0.3) },
        { names: ['rock1', 'rock2'], pts: Array.from({ length: low ? 40 : 90 }, () => { for (let k = 0; k < 60; k++) { const x = O.x + (mr() - 0.5) * SPREAD, z = O.y + (mr() - 0.5) * SPREAD, h = field(x, z); if (bank(-0.7, 0.9, 5)(x, z, h)) return [x, h - 0.2, z]; } return null; }).filter(Boolean),
          size: () => 0.4 + Math.pow(mr(), 2) * 1.4, cast: true },
      ], () => {}, { rnd: mr, moss: true });
      // Meru: golden, broader at the summit than at the foot (SB 5.16.7), Brahmapuri shining on top among the
      // eight cities of the dikpalas
      const prof = []; for (let k = 0; k <= 14; k++) prof.push(new THREE.Vector2(32 + (k / 14) * 52 + (k % 2) * 3.5, 4 + k * 21)); prof.push(new THREE.Vector2(0, 310));
      const meru = new THREE.Mesh(own(new THREE.LatheGeometry(prof, 72)), own(new THREE.MeshStandardMaterial({ color: C('#e8b45a'), metalness: 0.85, roughness: 0.32, emissive: C('#6a3c08'), emissiveIntensity: 0.25 })));
      meru.castShadow = meru.receiveShadow = true; scene.add(meru);
      const crown = halo('#ffeec0', 150); crown.position.set(0, 318, 0); scene.add(crown);
      for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283, s = halo('#ffd27a', 26); s.position.set(Math.cos(a) * 70, 306, Math.sin(a) * 70); scene.add(s); }
      // Alaka, Kubera's city of the yakshas near Kailasa (SB 4.6.23): its lamps along the slopes beyond the mountain,
      // twinkling (its own random sequence: nothing else moves)
      const ar = rng(808), alaka = Array.from({ length: low ? 10 : 18 }, () => {
        const x = KAIL.x + 42 + ar() * 26, z = KAIL.z + 26 + ar() * 24, s0 = 1.8 + ar() * 1.8, s = halo(ar() < 0.3 ? '#fff0c0' : '#ffb060', s0, 0.9);
        s.position.set(x, field(x, z) + 1.2 + ar() * 2.5, z); scene.add(s); return { s, s0, ph: ar() * 6.283, f: 0.7 + ar() * 1.6 }; });
      anims.push((t) => { for (const q of alaka) q.s.scale.setScalar(q.s0 * (0.85 + 0.15 * Math.sin(t * q.f + q.ph))); });
      staticShadows();
    };

    // ---- the stations of Bhurloka, built as real places ----
    const thatch = own(new THREE.MeshStandardMaterial({ color: C('#b0905a'), roughness: 1, map: groundTex.map }));
    const mud = stoneOf('#a87e58', 0.95), wood = own(new THREE.MeshStandardMaterial({ color: C('#5a3f28'), roughness: 0.9 }));
    const box = (g, w, h, d, m, x, y, z) => { const o = mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
    const cyl = (g, rt, rb, h, m, x, y, z, seg = 16) => { const o = mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); g.add(o); return o; };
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
      if (accent === 'stambha') { cyl(g, 0.22, 0.3, 9, gold, 0, 4.5, 9.4); cyl(g, 0.7, 0.4, 0.5, gold, 0, 9.2, 9.4); }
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
        box(g, 3.2, 0.5, 4.6, stone, 0, 0.25, 14.2); const nh = new THREE.Group(); nh.position.set(0, 0.5, 14.2); g.add(nh);
        addNandi(nh, { own, anims, alive: () => !gone });
      } else kit.statue(s, holder, { H: 4.6 });
      // at Badarikashrama Narada worships the Lord as Nara-Narayana (SB 5.19.10)
      if (s.devata === 'vishnu') stand('narada', 5.4, 0.8, 8.4, 3.4, 0.8, true);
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
      // arrival: a stone torana (Sanchi style) at the landing ghat on the southern shore
      if (s.id === 'arrive') {
        // the torana, drawn simply first, then the one modelled with Sculta in its place (tools/models/torana.sculta)
        const tg = new THREE.Group(); g.add(tg); arch(g, 'torana', tg);
        for (const x of [-4.2, 4.2]) { box(tg, 1.1, 9, 1.1, stone, x, 4.5, 0); box(tg, 1.8, 1.2, 1.8, stone, x, 9.6, 0); }
        [10.6, 12.4, 14.2].forEach((y, k) => { box(tg, 13 - k * 0.6, 0.7, 0.9, stone, 0, y, 0);
          for (const sx of [-1, 1]) { const v = cyl(tg, 0.55, 0.55, 0.9, stone, sx * (6.5 - k * 0.3), y, 0); v.rotation.x = Math.PI / 2; }
          if (k < 2) for (const x of [-1.8, 0, 1.8]) box(tg, 0.4, 1.1, 0.5, stone, x, y + 0.9, 0); });
        kalasha(tg, 14.9, 0.8);
        for (let k = 0; k < 6; k++) box(g, 16, 0.5, 2.2, stone, 0, -0.25 - k * 0.42, 4 + k * 2.1);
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
          p2.fillStyle = '#f3e6c8'; p2.textAlign = 'center'; p2.font = '600 46px "Noto Sans Devanagari", "Nirmala UI", serif'; p2.fillText(NAMES[id][0], 256, 60);
          p2.font = '500 30px Georgia, serif'; p2.fillText(`${NAMES[id][1]} · ${NAMES[id][2]}`, 256, 104);
          const pt = own(new THREE.CanvasTexture(pc)); pt.colorSpace = THREE.SRGBColorSpace;
          const plaque = new THREE.Mesh(own(new THREE.PlaneGeometry(2.4, 0.6)), own(new THREE.MeshStandardMaterial({ map: pt, roughness: 0.8 })));
          const [qx, qz] = L(0, 1.81); plaque.position.set(qx, 0.87, qz); plaque.rotation.y = ry; g.add(plaque);
          // a lamp on the plinth's edge, and a pennant on a pole at the back corner
          const [lx, lz] = L(1.25, 1.45); const lamp = halo('#ffb54d', 1.1, 0.85); lamp.position.set(lx, 1.55, lz); g.add(lamp);
          const [fx, fz] = L(-1.7, -1.6); const pole = cyl(g, 0.05, 0.06, 4.6, wood, fx, 3.6, fz, 6);
          const fg = new THREE.Group(); fg.position.set(fx, 5.4, fz); fg.rotation.y = ry; g.add(fg);
          const flag = new THREE.Mesh(own(new THREE.PlaneGeometry(1.3, 0.75).translate(0.65, 0, 0)), own(new THREE.MeshStandardMaterial({ color: C(COL[id]), roughness: 0.9, side: THREE.DoubleSide })));
          fg.add(flag); flags.push({ fg, lamp, k }); void pole;
        });
        anims.push((t) => { for (const f of flags) { f.fg.rotation.z = Math.sin(t * 2.3 + f.k) * 0.06; f.fg.children[0].rotation.y = Math.sin(t * 1.7 + f.k * 1.3) * 0.35; f.lamp.material.opacity = 0.7 + Math.sin(t * 9 + f.k * 2) * 0.15; } });
        const court = new THREE.Mesh(own(mergeGeometries(parts)), stone); parts.forEach((p) => p.dispose());
        court.castShadow = court.receiveShadow = true; g.add(court);
        stoneMaterial(stone, 'temple').then((m) => { if (!gone) court.material = m; });
        return { look: 2.5, dist: 27, height: 8, r: 13.4 };
      }
      if (s.kind === 'devata') return shrine(g, kit, s, s.devata === 'vishnu' ? 'stambha' : s.devata === 'shiva' ? 'trishula' : null);
      // the beings of Bhurloka: a village of thatched huts round a well, under a great banyan
      if (s.kind === 'beings') {
        [[0, -6], [6, -2], [5, 5], [-6, 3], [-5, -4]].forEach(([x, z], k) => {
          cyl(g, 1.8, 1.9, 2.3, mud, x, 1.15, z, 18); const roof = mesh(new THREE.ConeGeometry(2.5, 2.3, 18), thatch); roof.position.set(x, 3.45, z); g.add(roof);
          const door = box(g, 0.9, 1.5, 0.2, wood, 0, 0.75, 0); door.position.set(x * 0.72, 0.75, z * 0.72); door.lookAt(0, 0.75, 0);
          if (k % 2) { const hay = mesh(lump(1, k + 3, 0.7, 0.3, 1), thatch); hay.position.set(x * 1.45, 0.6, z * 1.45); hay.scale.set(1.2, 1, 1.2); g.add(hay); }
        });
        cyl(g, 1.1, 1.2, 0.9, stone, 0, 0.45, 0, 20); for (const x of [-1, 1]) box(g, 0.18, 2.2, 0.18, wood, x, 1.6, 0); box(g, 2.4, 0.18, 0.18, wood, 0, 2.7, 0);
        const banyan = new THREE.Mesh(tree(5, [[3.6, 0, 6.4, 0], [3.1, 3, 5.8, 1], [3, -3, 5.9, -0.8], [2.8, 0.6, 6, 3], [2.8, -0.4, 6.1, -3], [2.6, 0.5, 8.6, 0.4]], 31), own(windMat({ vertexColors: true, roughness: 0.82 }, 0.02)));
        banyan.position.set(-2, 0, -12); banyan.scale.setScalar(1.6); banyan.castShadow = banyan.receiveShadow = true; g.add(banyan);
        const fire = halo('#ffa24a', 3.2, 0.9); fire.position.set(3, 0.8, 1); g.add(fire); anims.push((t) => { fire.material.opacity = 0.7 + Math.sin(t * 13) * 0.15 + Math.sin(t * 7.3) * 0.1; });
        return { look: 3, dist: 26, height: 6, r: 8.8 };
      }
      // the descent of the Ganga: a waterfall over a cliff into a pool (SB 5.17.4–5)
      if (s.kind === 'story' && /ganga/i.test(s.title)) {
        const rock = own(tint(lump(1, 61, 0.9, 0.7, 2), (c, x, y) => c.set('#4f4a45').lerp(C('#736c63'), smooth(-0.7, 0.8, y))));
        const rockM = own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
        [[-7, 4, -10, 6], [7, 4, -10, 6], [-4, 9, -11, 5], [4, 9, -11, 5], [0, 13, -12, 5], [-9, 9, -12, 4], [9, 9, -12, 4], [0, 4, -12.5, 5]].forEach(([x, y, z, s0]) => { const m = new THREE.Mesh(rock, rockM); m.position.set(x, y, z); m.scale.set(s0, s0 * 1.2, s0 * 0.8); m.castShadow = m.receiveShadow = true; g.add(m); });
        const fall = new THREE.Mesh(own(new THREE.PlaneGeometry(4.2, 15)), own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: time },
          vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          fragmentShader: `uniform float uTime; varying vec2 vU;
            float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
            void main(){ float s = n(vec2(vU.x * 16., vU.y * 3. + uTime * 2.4)) * .6 + n(vec2(vU.x * 38., vU.y * 7. + uTime * 3.4)) * .4;
              float e = smoothstep(0., .14, vU.x) * smoothstep(1., .86, vU.x);
              gl_FragColor = vec4(mix(vec3(.55, .72, .82), vec3(1.), s), (.5 + .5 * s) * e);${SHADER_OUT}}` })));
        fall.position.set(0, 7.6, -7.6); g.add(fall);
        const pool = new THREE.Mesh(own(new THREE.CylinderGeometry(6.5, 6.5, 0.3, 40)), water); pool.position.set(0, 0.2, -4); pool.receiveShadow = true; g.add(pool);
        cyl(g, 7.1, 7.3, 0.5, stone, 0, -0.05, -4, 40); // the pool's stone rim, just below the water
        const spray = halo('#eef6ff', 7, 0.5); spray.position.set(0, 1.2, -6.5); g.add(spray); anims.push((t) => { spray.scale.setScalar(6.5 + Math.sin(t * 3) * 0.6); });
        // Ganga herself, on a rock in the pool before the falls
        if (kit?.statue) { cyl(g, 1.5, 1.9, 1, stone, 0, 0.4, -3.6, 24); const holder = new THREE.Group(); holder.position.set(0, 0.9, -3.6); g.add(holder);
          kit.statue({ ...s, image: 'img/devatas/art/ganga.webp', optional: true, color: '#9fd4ff' }, holder, { H: 7.5 }); }
        return { look: 6, dist: 24, height: 2, r: 7.5 };
      }
      // Varaha raises the Earth from the waters (SB 3.13): steps down into the ocean, and the Earth rising
      if (s.kind === 'story' && /varaha/i.test(s.title)) {
        // find the real shoreline seaward of the station (local -z), and the deep water beyond it
        const seaDir = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y);
        let shoreD = 0, deepD = 0;
        for (let d = 0; d < 200; d += 1) { const h = shape(g.position.x + seaDir.x * d, g.position.z + seaDir.z * d); if (!shoreD && h < WL + 0.2) shoreD = d; if (h < WL - 5) { deepD = d; break; } }
        if (!shoreD) shoreD = 10; if (!deepD) deepD = shoreD + 14;
        const baseY = shape(g.position.x, g.position.z) - g.position.y;
        // a paved way from the station to the water's edge, then the ghat steps going down into the sea, and a stone
        // pillar either side at the top of the steps: one mesh, measured from the sea's surface, so that once the
        // pictures are in it takes the photographed flagstone and sandstone, aged (arch.js: 'ghat'), worn above and
        // dark and slimed where the waves reach
        const PZ = -(shoreD - 4), sea0 = WL - g.position.y, ghatParts = [];
        const slab = (w, h, d, x, y, z) => ghatParts.push(new THREE.BoxGeometry(w, h, d).translate(x, y - sea0, z));
        slab(10, 0.4, Math.max(1, shoreD - 4), 0, baseY + 0.2, -Math.max(1, shoreD - 4) / 2);
        for (let k = 0; k < 9; k++) slab(12, 0.5, 2, 0, sea0 + 0.9 - k * 0.45, PZ - 1 - k * 2);
        for (const x of [-6.6, 6.6]) slab(1, 5, 1, x, baseY + 2.5, PZ);
        const ghat = new THREE.Mesh(own(mergeGeometries(ghatParts)), stone); ghatParts.forEach((p) => p.dispose());
        ghat.position.y = sea0; ghat.castShadow = ghat.receiveShadow = true; g.add(ghat);
        stoneMaterial(stone, 'ghat').then((m) => { if (!gone) ghat.material = m; });
        // a lantern on each pillar (tools/models/bridge_props.sculta), its flame breathing: a hot core in a wider glow
        arch(g, 'bridge_props', null, { part: 'lamppost', places: [-6.6, 6.6].map((x) => ({ x, y: baseY + 5, z: PZ, sx: 1.3, sy: 1.3, sz: 1.3 })) });
        const lampGlows = [-6.6, 6.6].map((x, k) => { const outer = halo('#ffa040', 3.4, 0.85), core = halo('#fff0c8', 1.1, 0.95);
          for (const h of [outer, core]) { h.position.set(x, baseY + 5 + 2.08 * 1.3, PZ); g.add(h); } return { outer, core, ph: k * 2.1 }; });
        anims.push((t) => { for (const q of lampGlows) { const k = 1 + 0.1 * Math.sin(t * 7.3 + q.ph) + 0.05 * Math.sin(t * 17.1 + q.ph * 2); q.outer.scale.setScalar(3.4 * k); q.core.scale.setScalar(1.1 * (2 - k)); q.outer.material.opacity = 0.75 + 0.12 * Math.sin(t * 11 + q.ph); } });

        // Varaha, a colossus standing in the sea: the golden image (img/devatas/art/varaha.webp) as tall as a temple,
        // turned always toward the one who looks (about the upright), cut off at the water's surface so that he
        // stands in it to his lotus. Unlit, and drawn as the image was made: he is his own light, by day or by night
        const EZ = -(deepD + 4), seaY = WL - g.position.y;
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
        const look = g.position.clone().addScaledVector(seaDir, -EZ);
        return { look: 3, dist: 22, height: 3, r: 4, toward: [look.x, look.z], face: [look.x, look.z] };
      }
      // the fate of this world: a fire altar, for the burning at the end of each day of Brahma (SB 3.11.30)
      if (s.kind === 'light') {
        const scorch = new THREE.Mesh(own(new THREE.CircleGeometry(8, 40)), own(new THREE.MeshBasicMaterial({ color: C('#140c08'), transparent: true, opacity: 0.55, depthWrite: false })));
        scorch.rotation.x = -Math.PI / 2; scorch.position.y = 0.06; g.add(scorch);
        [6, 4.4, 2.8].forEach((w, k) => box(g, w, 0.7, w, stone, 0, 0.35 + k * 0.7, 0));
        const flames = [0, 1, 2, 3].map((k) => { const f = halo(k % 2 ? '#ffb04a' : '#ff6a1a', 3 - k * 0.4, 0.9); f.position.set((k - 1.5) * 0.4, 2.6 + k * 0.7, 0); g.add(f); return f; });
        anims.push((t) => flames.forEach((f, k) => { f.position.y = 2.6 + k * 0.7 + Math.sin(t * (6 + k) + k) * 0.25; f.material.opacity = 0.65 + Math.sin(t * (11 + k * 3)) * 0.2; }));
        return { look: 3, dist: 18, height: 2, r: 4.5 };
      }
      if (s.kind !== 'landmark') return null;
      if (/^mount meru/i.test(s.title)) {
        for (let k = 0; k < 3; k++) { const t = mesh(new THREE.BoxGeometry(12 - k * 3, 0.7, 12 - k * 3), stone); t.position.y = 0.35 + k * 0.7; g.add(t); }
        for (const [x, z] of [[-4.6, -4.6], [4.6, -4.6], [-4.6, 4.6], [4.6, 4.6]]) { const pl = mesh(new THREE.CylinderGeometry(0.35, 0.42, 5, 12), stone); pl.position.set(x, 3.2, z); g.add(pl);
          const cp = mesh(new THREE.BoxGeometry(1, 0.4, 1), stone); cp.position.set(x, 5.9, z); g.add(cp); kalasha(g, 6.5, 0.6, x, z); }
        kalasha(g, 2.9, 1.6);
        return { look: 15, dist: 30, height: -8, toward: [0, 0], r: 6.8 };
      }
      if (/dvipa/i.test(s.title)) {
        const edges = [2]; for (let k = 0; k < 13; k++) edges.push(edges[k] + (k % 2 ? 0.75 : 0.5));
        const rim = mesh(new THREE.CylinderGeometry(edges[13] + 0.6, edges[13] + 0.8, 0.6, 72), stone); rim.position.y = 0.3; g.add(rim);
        for (let k = 13; k >= 0; k--) { const disc = new THREE.Mesh(own(new THREE.CylinderGeometry(edges[k], edges[k], 0.2, 72)), k % 2 ? water : stone); disc.position.y = 0.62 + (13 - k) * 0.035; disc.receiveShadow = true; g.add(disc); }
        for (let k = 0; k < 4; k++) { const t = mesh(new THREE.CylinderGeometry(0.55 + (k + 1) * 0.16, 0.55 + k * 0.16, 0.7, 24), gold); t.position.y = 1.5 + k * 0.7; g.add(t); }
        kalasha(g, 4.5, 0.7);
        return { look: 1.5, dist: 20, height: 10, r: 10.6 };
      }
      return temple(g, stone);
    };
    update = (t) => flow.value.set(Math.sin(t * 0.05) * 0.01, t * 0.012);
  }

  // =========================================================================================================
  else if (kind === 'heaven') {
    const H = HEAVEN[world.id] || HEAVEN.vaikuntha;
    renderer.toneMappingExposure = H.exp;
    const sunDir = sky({ el: H.el, az: H.az, turb: H.turb, ray: H.ray });
    scene.fog = new THREE.FogExp2(C(H.fog), H.night ? 0.002 : 0.0009);
    photoSky(world.id);
    if (H.night) {
      // Dhruvaloka: the stars over a moonlit cloud sea, the pole star bright in the north
      lights({ sunDir: new THREE.Vector3(0.4, 0.55, -0.5).normalize(), sun: '#b9c8ff', sunI: 0.9, sky: '#3a4a88', gnd: '#0a1020', hemiI: 0.7 });
      const pos = []; for (let i = 0; i < 3200; i++) { const u = R() * 0.95 + 0.05, a = R() * 6.283, r = Math.sqrt(1 - u * u); pos.push(Math.cos(a) * r * 1500, u * 1500, Math.sin(a) * r * 1500); }
      const sg = own(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const stars = new THREE.Points(sg, own(new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: C('#dfe8ff') })));
      scene.add(stars);
      const pole = halo('#ffffff', 60, 1); pole.position.set(centre.x, 700, centre.y - 1300); scene.add(pole);
      bloom = [0.8, 0.5, 0.72];
    } else lights({ sunDir, sun: '#fff0d8', sunI: 2.6, sky: '#cfe0ff', gnd: H.cloud, hemiI: 0.75 });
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
      const CL = C(H.cloud), SHADE = C(H.cloud).lerp(C(H.fog), 0.5).lerp(C('#8aa0c8'), 0.25).multiplyScalar(0.72);
      ground(shape, (c, x, y) => c.copy(SHADE).lerp(CL, smooth(-9, 0.2, y) * 0.9 + smooth(8, 60, y) * 0.1),
        { emissive: C(H.cloud), emissiveIntensity: H.night ? 0.04 : 0.08, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 1 });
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
        far: { geo: tree(3.6, BROAD, 1, [C(H.tree).multiplyScalar(0.55).getStyle(), H.tree], '#6a5030'), mat: windMat({ vertexColors: true, roughness: 0.85 }), scale: 1.05 } });
      modelBeds(beds, () => { if (nTrees) forest(nTrees, garden, [C(H.tree).multiplyScalar(0.55).getStyle(), H.tree], '#6a5030', ['#fff4d8', '#ffe0f0']); }, { grey: LEAVES });
      staticShadows();
    };
    station = (s, g) => (s.kind === 'landmark' && s.variant % 3 === 1 ? temple(g, stone) : null);
  }

  // =========================================================================================================
  else if (kind === 'cavern') {
    const glow = T.accent, deep = C(T.sky[0]).getStyle();
    renderer.toneMappingExposure = 0.85;
    // a vault of rock overhead, studded with jewels; the cavern's light comes from them (SB 5.24.9)
    dome(deep, C(T.fog).multiplyScalar(1.3).getStyle(), glow, 0.1);
    scene.fog = new THREE.FogExp2(C(T.fog), 0.0032);
    lights({ sunDir: new THREE.Vector3(0.3, 1, 0.2).normalize(), sun: '#ffffff', sunI: 0.75, sky: glow, gnd: '#0c0810', hemiI: 0.6, shadows: false });
    const gold = world.id === 'vitala';
    const riverX = (z) => -62 - Math.sin(z * 0.019 + 1.3) * 14 - Math.sin(z * 0.05) * 5;
    const WL = -1, RW = 7, RB = 18;
    waterLevel = WL;
    shape = (x, z) => { const d = dCentre(x, z);
      let h = (fbm(x * 0.03, z * 0.03) - 0.5) * 3 * smooth(12, 50, Math.abs(x)) + (fbm(x * 0.1, z * 0.1) - 0.5) * 0.7;
      h += ridged(x, z, 0.007, 4) * 150 * smooth(span + 10, span + 180, d);
      const dr = Math.abs(x - riverX(z)), bed = -3.6 + dr * 0.1;
      return lerp(Math.min(h, bed), h, smooth(RW, RB + 6, dr)); };
    walkable = (x, z, h) => h > WL + 0.35 && h < 7 && inBounds(x, z);
    stone = stoneOf('#4a4050', 0.7, { emissive: C(glow), emissiveIntensity: 0.06 });
    const water = gold ? liquid({ color: C('#ffc24a'), emissive: C('#ff9a1a'), emissiveIntensity: 0.9, metalness: 0.9, roughness: 0.25 }, 0.5)
      : liquid({ color: C('#0d1420'), roughness: 0.06, metalness: 0.3 });
    build = () => {
      const ROCK = C('#3a3340'), ROCK2 = C('#56505a'), FLOOR = C('#4a4248'), VEIN = C(glow);
      // photographed earth on the cavern floor, rock up the walls, sand along the underground water
      ground(shape, (c, x, y, z, slope, w) => { const m = fbm(x * 0.03, z * 0.03, 4);
        layW(w, 1, 1);
        const rk = Math.min(1, smooth(0.15, 0.4, slope) + smooth(10, 40, y) * 0.5); c.copy(FLOOR).lerp(ROCK2, m).lerp(ROCK, rk); layW(w, 3, Math.max(rk, m * 0.35));
        const bank = smooth(RB + 4, RW, Math.abs(x - riverX(z))) * smooth(2, 0, y); layW(w, 2, bank * 0.8);
        const vn = Math.pow(1 - Math.abs(fbm(x * 0.05 + 9, z * 0.05) * 2 - 1), 26) * 0.9; c.lerp(VEIN, vn); layW(w, -1, vn); },
        { roughness: 0.9, emissive: C(glow), emissiveIntensity: 0.04 }, 1400, low ? 220 : 320, terrainTextures(true));
      sheet(WL, water);
      // jewels in the vault: points of light high overhead
      const pos = [], col = [], cc = new THREE.Color();
      for (let i = 0; i < 2400; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 900; pos.push(centre.x + Math.cos(a) * r, 150 + R() * 60 + (r / 900) * -40, centre.y + Math.sin(a) * r); cc.set(R() < 0.6 ? glow : ['#ff5a7a', '#5ae0ff', '#9aff6a', '#ffd25a'][Math.floor(R() * 4)]); col.push(cc.r, cc.g, cc.b); }
      const jg = own(new THREE.BufferGeometry()); jg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); jg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      scene.add(new THREE.Points(jg, own(new THREE.PointsMaterial({ size: 3.2, sizeAttenuation: false, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))));
      crystals(low ? 100 : 220, (x, z, h) => pathD(x, z) > 9 && stationD(x, z) > 16 && h > WL + 0.2 && h < 40, glow);
      // stalagmites: tall ragged spires
      const spire = own(tint(plain(new THREE.ConeGeometry(1, 6, 7, 4)), (c, x, y) => c.copy(ROCK).lerp(ROCK2, smooth(-3, 3, y))));
      { const p = spire.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (vnoise(p.getX(i) * 2, p.getY(i) * 2) - 0.5) * 0.5; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } spire.computeVertexNormals(); spire.translate(0, 3, 0); }
      instanced(spire, own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })), scatter(low ? 90 : 200, 4000, (x, z, h) => pathD(x, z) > 8 && stationD(x, z) > 16 && h > WL), () => { const s = 0.6 + R() * 2.2; return [s * (0.7 + R() * 0.6), s * (1 + R() * 1.4), s * (0.7 + R() * 0.6)]; }, false);
      // modelled rocks, and the gardens of the bila-svargas (SB 5.24.9): trees, ferns and flowers lit in the
      // cavern's own jewel colour, thickest along the way
      const rockOk = (x, z, h) => h > WL - 0.3 && pathD(x, z) > 4 && stationD(x, z) > 12;
      const jewel = () => C(glow).lerp(C('#ffffff'), 0.25 + R() * 0.4);
      const nearWay = (lo, hi) => (x, z, h) => pathD(x, z) > lo && pathD(x, z) < hi && stationD(x, z) > 10 && h > WL + 0.5 && steep(x, z) < 0.4 && inBounds(x, z);
      modelBeds([
        { names: ['tree1', 'tree2', 'tree3', 'tree4'], pts: scatter(low ? 40 : 90, 5000, (x, z, h) => h > WL + 0.8 && h < 12 && steep(x, z) < 0.4 && pathD(x, z) > 9 && pathD(x, z) < 70 && stationD(x, z) > 22), size: () => 0.7 + R() * 0.4, cast: false, tint: jewel,
          far: { geo: tree(3.6, BROAD, 1, [C(glow).multiplyScalar(0.4).getStyle(), glow], '#3a2e30'), mat: windMat({ vertexColors: true, roughness: 0.85, emissive: C(glow), emissiveIntensity: 0.15 }), scale: 1.05 } },
        { names: ['rock1', 'rock2'], pts: scatter(low ? 120 : 260, 5000, rockOk).map(([x, y, z]) => [x, y - 0.25, z]), size: () => 0.3 + Math.pow(R(), 2.4) * 2, cast: false, tint: () => C('#8a7f94').lerp(C(glow), R() * 0.15) },
        { names: ['fern', 'plant_big'], pts: scatter(low ? 60 : 140, 6000, nearWay(3, 22)), size: () => 0.3 + R() * 0.2, tint: jewel },
        { names: ['flowers'], pts: scatter(low ? 50 : 120, 6000, nearWay(2.6, 14)), size: () => 0.4 + R() * 0.3, tint: jewel },
      ], () => boulders(low ? 100 : 220, rockOk, '#3a3340', '#6a6070'), { grey: LEAVES });
    };
    bloom = [0.6, 0.45, 0.82];
    station = (s, g) => (s.kind === 'landmark' && s.variant % 3 === 1 ? temple(g, stone) : null);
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
      const rockOk = (x, z, h) => h > LV && pathD(x, z) > 4 && stationD(x, z) > 14;
      // the modelled trees, leafless and burnt black; the same rocks as the earth's, charred
      const char = () => C('#2a1e1a').lerp(C('#4a2a1e'), R());
      modelBeds([
        { names: ['twisted', 'tree1', 'tree3'], pts: scatter(low ? 50 : 110, 3000, deadOk), size: () => 0.6 + R() * 0.45, cast: false, tint: char },
        { names: ['rock1', 'rock2'], pts: scatter(low ? 100 : 220, 4000, rockOk).map(([x, y, z]) => [x, y - 0.25, z]), size: () => 0.3 + Math.pow(R(), 2.4) * 2, cast: false, tint: () => C('#3a2c28').lerp(C('#5a3a2e'), R()) },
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
        { names: ['rock1', 'rock2'], pts: scatter(low ? 70 : 160, 6000, (x, z, h) => h > -1.2 && h < 1.6 && pathD(x, z) > 5 && stationD(x, z) > 13 && inBounds(x, z)).map(([x, y, z]) => [x, y - 0.3, z]), size: () => 0.3 + Math.pow(R(), 2.2) * 1.8, cast: true, tint: () => C('#d8d0c4').lerp(C('#9a948a'), R()) },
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

  const baseUpdate = update;
  return {
    kind, height: (x, z) => shape(x, z), walkable: (x, z, h) => walkable(x, z, h), stone, gold, waterLevel, lake, get bloom() { return bloom; }, air, get water() { return waterFx?.mesh ? waterFx : null; },
    // the climates' shares at a point (Bhurloka; null elsewhere): weather.js lets rain or snow fall by them
    climate,
    // where the yatri's feet are: the ground, or a bridge deck over a river
    // (or a ruin's platform the yatri stands over: its top, an oriented box; lokaWorld's walk asks a jump or a climb
    // for one higher than a step)
    standHeight: (x, z) => Math.max(stand ? stand(x, z) : field(x, z), ledgeAt(x, z)),
    // the top of a ruin's ledge at a point (or nothing): only these are walls to be jumped or climbed; the bridges'
    // decks and the ground's slopes are walked up however they rise
    ledgeAt,
    // the ruins of the forest (Bhurloka): where each is, and where its relic lies (live.js counts them)
    ruins,
    // still arriving: the photographed sky, the models, or the one shadow render they wait for
    get settling() { return loading > 0 || shadowsPending; },
    build: (curve) => build(curve), station: (s, g, kit) => station(s, g, kit),
    update(t) {
      baseUpdate(t); anims.forEach((a) => a(t));
      if (air && gold0) { const lit = Math.max(0, Math.min(1, air.light.intensity / air.i0)); goldU.value = gold0 * lit * lit; }
      // the shadows are drawn once, with every tree in full; after that the far ones are simple again
      if (shadowsPending) { shadowsPending = false; renderer.shadowMap.needsUpdate = true; lod?.(true); } else lod?.();
    },
  };
}
