// The architecture of the walking worlds, modelled with Sculta or in Blender (tools/models/*.sculta, tools/models/blender/*.py → models/arch/*.glb; see
// tools/models/build.mjs): the torana, the shrines and temples, the bridge spans, the cave front, the waterfall's
// cliff and the ruins. Each file is fetched once and cloned for every place it stands; a place first draws simple
// shapes, swapped for the model when it comes (and kept if it never does).
import * as THREE from 'three';
import { gfxLite } from './gfx.js';

const CACHE = {};
// the roofs of thatch, each with its tufts of straw laid on (tools/models/blender/thatch.py: a part <kit>__<part> each)
const STRAWED = /^(house|village|story|yajna)_kit$/;
const strawed = (gl, name) => loadArch('thatch_kit').then((tk) => { tk.scene.children.forEach((o) => { const [kit, part] = o.name.split('__'), at = kit === name && gl.scene.getObjectByName(part); if (at && !at.userData.straw) { at.userData.straw = true; const s = o.clone(true); s.position.set(0, 0, 0); at.add(s); } }); return gl; }).catch(() => gl);
export function loadArch(name) {
  return (CACHE[name] ??= import('three/addons/loaders/GLTFLoader.js')
    .then(({ GLTFLoader }) => new GLTFLoader().loadAsync(`models/arch/${name}.glb`))
    .then((gl) => (STRAWED.test(name) && !gfxLite() ? strawed(gl, name) : gl))
    .then((gl) => { if (/^(kshira|vaikuntha|naga|house|village)_/.test(name)) gl.scene.traverse((o) => { if (o.isMesh) finish(o.material); }); return gl; })
    .catch((err) => { delete CACHE[name]; throw err; }));
}

// ---- the finish of what never ages (the Ocean of Milk and Vaikuntha): polished marble in slabs with grey and gold
// veins, Ananta's scales, the leaves of the wishing trees dappled. Sculta gives each one flat colour; the rest is
// drawn from the place of each point in the world, or on the serpent's own skin (his model's UVs count its scales) ----
const FINISH = {
  marble: `vec3 q = vFinW, a = abs(normalize(vFinN)); vec2 u = a.y > max(a.x, a.z) ? q.xz : a.x > a.z ? q.zy : q.xy;
    float n = fN(u * .55) * .6 + fN(u * 1.7 + 7.) * .3 + fN(u * 5.) * .1, v = 1. - smoothstep(0., .045, abs(n - .5)), v2 = 1. - smoothstep(0., .02, abs(fN(u * .8 + 31.) * .7 + fN(u * 3.1) * .3 - .5));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.74, .75, .8), v * .55) * (.93 + .1 * n); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .56, .2), v2 * .3);
    if (a.y > .8) { vec2 e = abs(fract(u / 2.4) - .5); diffuseColor.rgb *= 1. - .22 * smoothstep(.488, .494, max(e.x, e.y)); }`,
  scales: `vec2 u = vFinUv; if (u.x > .0001) { float w = fwidth(vFinUv.y), far = 1. - smoothstep(.25, .9, w); u.x += .5 * mod(floor(u.y), 2.); vec2 c = fract(u) - vec2(.5, .0); float d = length(c * vec2(1., .82)), rim = smoothstep(.42, .56, d) * far;
    diffuseColor.rgb *= mix(vec3(1.02, 1.02, 1.05), vec3(.50, .64, .86), rim * .7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .74, .36), (1. - smoothstep(.0, .16, length(c - vec2(0., .2)))) * .45 * far); }`,
  leaf: `vec3 q = vFinW; float n = fN(q.xz * 1.6 + q.y) * .5 + fN(q.xy * 3.7 + q.z) * .5; diffuseColor.rgb *= .55 + .95 * n; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .62, .16), smoothstep(.62, .8, n) * .5);`,
  // burnt clay tiles laid in courses, each lapping the one below: its lip catches the light, the next lies in its shade;
  // no two fired alike, some darkened by the rains, lichen on the oldest
  tile: `vec3 q = vFinW, n = normalize(vFinN); if (n.y > .12) { float v = q.y / .155, far = 1. - smoothstep(.25, .8, fwidth(v)), k = floor(v), s = fract(v), one = fH(vec2(k, floor((q.x + q.z) * 2.6 + k * .5) + floor((q.x - q.z) * 2.6))), big = fN(q.xz * .7 + 3.), fine = fN(q.xz * 9. + q.y * 7.);
      diffuseColor.rgb *= (1. - .5 * smoothstep(.74, 1., s) * far) * (1. + .22 * (1. - smoothstep(.0, .16, s)) * far) * (.74 + .3 * one * far + .22 * big + .16 * fine);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .075, .05), smoothstep(.55, .85, fN(q.xz * 1.9 + k * .31)) * .45);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .185, .11), smoothstep(.62, .9, fN(q.xz * 5. + 40.) * .6 + big * .4) * .5); }
    else diffuseColor.rgb *= .72 + .4 * fN(q.xz * 6. + q.y * 5.);`,
  wood: `vec3 q = vFinW; float a = fN(vec2((q.x + q.z) * 17., q.y * 1.3)), b = fN(q.xz * 1.7 + q.y * 2.3); diffuseColor.rgb *= .62 + .38 * a + .32 * b;`,
};
function finish(m) {
  const k = /^(marble|ivory)/.test(m.name) ? 'marble' : m.name === 'pearl' ? 'scales' : m.name === 'emerald_leaf' ? 'leaf' : /^(clay_tile|terracotta)/.test(m.name) ? 'tile' : /^wood/.test(m.name) ? 'wood' : null; if (!k || m.userData.finish) return;
  m.userData.finish = k; if (k === 'marble') m.roughness = 0.24;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vFinW, vFinN; varying vec2 vFinUv;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vFinUv = uv;
      #ifdef USE_INSTANCING
        vFinW = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz; vFinN = mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal;
      #else
        vFinW = (modelMatrix * vec4(transformed, 1.)).xyz; vFinN = mat3(modelMatrix) * objectNormal;
      #endif`);
    sh.fragmentShader = `varying vec3 vFinW, vFinN; varying vec2 vFinUv;
      float fH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float fN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(fH(i), fH(i+vec2(1,0)), f.x), mix(fH(i+vec2(0,1)), fH(i+vec2(1,1)), f.x), f.y); }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { ${FINISH[k]} }`);
  };
  m.customProgramCacheKey = () => 'finish-' + k;
}

// ---- the colours of age: Sculta gives each model one flat stone colour; old stone is never one colour. A shader
// on the stone lays over it, from the model's own height and the world's position (so every copy differs):
// mottled tone and warm and cool patches; lichen in ochre flecks; rain streaks down the walls; damp grime rising
// from the foot; moss on the tops of ledges and in the damp at the base; the high stone bleached by the sun; and on
// a bridge, the dark band and the green slime at the waterline, the stone below it soaked dark ----
// (heights in the model's own metres: base is where its foot stands, top how high it rises, water its waterline)
const AGE = {
  temple: { base: 0, grime: 1.5, moss: 0.4, streak: 0.6, lichen: 0.35, top: 14 },
  gate: { base: 0, grime: 1.2, moss: 0.3, streak: 0.5, lichen: 0.4, top: 9 },
  ruin: { base: 0, grime: 2.4, moss: 0.85, streak: 0.8, lichen: 0.6, top: 10 },
  bridge: { base: -1.5, grime: 1.1, moss: 0.6, streak: 0.75, lichen: 0.5, top: 6, water: -1.5 },
  cave: { base: 0, grime: 2.6, moss: 0.7, streak: 0.85, lichen: 0.3, top: 8 },
  cliff: { base: 0, grime: 3, moss: 0.9, streak: 0.9, lichen: 0.2, top: 17 },
  // steps down into the sea (heights from the sea's surface): slimed and dark where the waves reach, worn above
  ghat: { base: -0.6, grime: 1.6, moss: 0.75, streak: 0.35, lichen: 0.45, top: 6, water: 0 },
  // a boulder (its own unit height, scaled to each rock): damp only at its foot, moss and lichen on top
  rock: { base: -0.6, grime: 0.55, moss: 0.7, streak: 0.45, lichen: 0.55, top: 1.2 },
  // a roof of straw, greyed by the rains; a wall plastered with clay, splashed at its foot
  thatch: { base: -9, grime: 1, moss: 0.3, streak: 0.35, lichen: 0, top: 60 },
  mud: { base: 0.3, grime: 0.7, moss: 0.12, streak: 0.4, lichen: 0, top: 60 },
};
const AGE_OF = { temple: 'temple', shrine: 'temple', torana: 'gate', temple_ruin: 'ruin', ruins_kit: 'ruin', bridge_span: 'bridge', cave_facade: 'cave', falls_cliff: 'cliff', story_kit: 'temple', story_rocks: 'rock', brahmapuri_kit: 'temple', brahma_sabha: 'temple', house_kit: 'temple', village_kit: 'temple', ghat_kit: 'gate', yajna_kit: 'temple' };
// what is thatch or plastered clay in such a model is laid with its own surface
const CRAFT = [[/^thatch$/, 'thatch'], [/^clay_(mud|lime|red)$/, 'mud']];
// what is not stone in a model of stone (a hut's thatch and door frame, a fire pit's ash, a cave's black depth):
// left its own colour, never aged or textured
const NOT_STONE = /^(wood|thatch_|ash|shadow|terracotta|foliage|bloom|lantern|clay_(tile|brick)|husk|leaf|cloth|lotus|iron)/;
const f = (n) => n.toFixed(3);

// ---- the stone itself: photographed surfaces (Poly Haven, CC0; img/stone/), laid on from the world's position
// along the three axes (Sculta's own UVs differ in scale from part to part; this way a block is the same size
// everywhere). The walls take one, the tops of plinths, steps and decks another. Each is divided by its own mean
// colour, so the model's colour for that part (the darker plinth, the paler dome) still shows through ----
// size: the metres one copy of the picture covers; mean: its mean colour (linear), measured from the file; warm: how
// much of the picture's own hue is kept (the sandstone's warmth, little of the cliff's red Namaqualand rock)
const STONE = {
  sandstone: { size: 3, mean: [0.1021, 0.0933, 0.0773], warm: 0.9 },
  flagstone: { size: 2, mean: [0.1992, 0.1946, 0.1732], warm: 0.75 },
  ruinwall: { size: 2, mean: [0.0635, 0.046, 0.0331], warm: 0.4 },
  cliff: { size: 4, mean: [0.2135, 0.0899, 0.0343], warm: 0.12 },
  thatch: { size: 1.9, mean: [0.2433, 0.1764, 0.0845], warm: 0.35 },
  mud: { size: 2.4, mean: [0.3735, 0.223, 0.1201], warm: 0.2 },
};
// what the picture is divided by: its mean, with `warm` of its hue left in (the brightness always divided out)
for (const s of Object.values(STONE)) { const l = s.mean[0] * 0.2126 + s.mean[1] * 0.7152 + s.mean[2] * 0.0722; s.div = s.mean.map((c) => c + (l - c) * s.warm); }
// for each kind: [the walls, the tops]
const SURF = { ghat: ['sandstone', 'flagstone'], temple: ['sandstone', 'flagstone'], gate: ['sandstone', 'sandstone'], ruin: ['ruinwall', 'flagstone'], bridge: ['sandstone', 'flagstone'], cave: ['cliff', 'cliff'], cliff: ['cliff', 'cliff'], rock: ['cliff', 'cliff'], thatch: ['thatch', 'thatch'], mud: ['mud', 'mud'] };
const TEX = {};
let stoneP = null;
// every picture, loaded once; resolves to false if any failed (the stone is then the model's colour, aged)
function loadStone() {
  return (stoneP ??= new Promise((res) => {
    const L = new THREE.TextureLoader(), names = Object.keys(STONE); let left = names.length * 2, bad = false;
    const one = (url, srgb) => L.load(url, (t) => { if (--left === 0) res(!bad); }, undefined, () => { bad = true; if (--left === 0) res(false); });
    for (const n of names) for (const nm of [false, true]) {
      const t = one(`img/stone/${n}${nm ? '_n' : ''}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
      t.colorSpace = nm ? THREE.NoColorSpace : THREE.SRGBColorSpace; TEX[n + (nm ? '_n' : '')] = t;
    }
  }));
}
let stoneOk = false;
const v3 = (a) => `vec3(${a.map(f).join(', ')})`;
// a picture read with its gradients given (they are taken before any branch, so skipping a read never blurs or
// seams the next one's mipmaps)
const STONE_FN = `
  vec3 stT(sampler2D t, vec2 uv, vec2 dx, vec2 dy) {
  #if __VERSION__ >= 300
    return textureGrad(t, uv, dx, dy).rgb;
  #else
    return texture2D(t, uv).rgb;
  #endif
  }`;
// the colour. Each of the three directions is read only where it counts: a flat face (most of these models) reads
// one, only a curve or an edge two or three. On a phone, only the direction the surface faces, and no relief.
// (s-names are left in main's scope: the relief below uses them again)
function stoneColour(kind, lite) {
  const [w, t] = SURF[kind], W = STONE[w], T = STONE[t];
  return `
    vec3 sN = normalize(vAgeN), sW = pow(abs(sN${kind === 'thatch' ? ' * vec3(1., .3, 1.)' : ''}), vec3(6.)); sW = max(sW / (sW.x + sW.y + sW.z) - .03, 0.); sW /= sW.x + sW.y + sW.z;
    ${lite ? 'sW = abs(sN.y) > .7 ? vec3(0., 1., 0.) : abs(sN.x) > abs(sN.z) ? vec3(1., 0., 0.) : vec3(0., 0., 1.);' : ''}
    vec2 sUx = vAgeW.zy / uWallS, sUy = vAgeW.xz / uTopS, sUz = vAgeW.xy / uWallS;
    vec2 sX1 = dFdx(sUx), sY1 = dFdy(sUx), sX2 = dFdx(sUy), sY2 = dFdy(sUy), sX3 = dFdx(sUz), sY3 = dFdy(sUz);
    {
      vec3 st = vec3(0.);
      if (sW.x > 0.) st += stT(tWall, sUx, sX1, sY1) / ${v3(W.div)} * sW.x;
      if (sW.y > 0.) st += stT(tTop, sUy, sX2, sY2) / ${v3(T.div)} * sW.y;
      if (sW.z > 0.) st += stT(tWall, sUz, sX3, sY3) / ${v3(W.div)} * sW.z;
      diffuseColor.rgb *= mix(vec3(1.), st, .9);
    }`;
}
// the relief: each direction's normal picture turned onto the surface (Golus's "whiteout" blend, in world space)
const STONE_NORMAL = `{
    vec3 sg = sign(sN), tx = vec3(0., 0., 1.), ty = tx, tz = tx;
    if (sW.x > 0.) tx = stT(nWall, sUx, sX1, sY1) * 2. - 1.;
    if (sW.y > 0.) ty = stT(nTop, sUy, sX2, sY2) * 2. - 1.;
    if (sW.z > 0.) tz = stT(nWall, sUz, sX3, sY3) * 2. - 1.;
    tx.xy *= .85; ty.xy *= .85; tz.xy *= .85; tx.x *= sg.x; ty.x *= sg.y; tz.x *= -sg.z;
    vec3 nx = vec3(tx.xy + sN.zy, abs(tx.z) * sN.x), ny = vec3(ty.xy + sN.xz, abs(ty.z) * sN.y), nz = vec3(tz.xy + sN.xy, abs(tz.z) * sN.z);
    vec3 nw = normalize(nx.zyx * sW.x + ny.xzy * sW.y + nz.xyz * sW.z);
    normal = normalize((viewMatrix * vec4(nw, 0.)).xyz) * (gl_FrontFacing ? 1. : -1.);
  }`;
// The weathering's noise. A dozen of these a pixel, three octaves each: worked out by hashing (eight hashes an
// octave) it was the dearest thing in a view of a bridge. Read instead from a small tiling 3D texture of random
// values, one read an octave, its fraction smoothed first so the filtering gives the same smooth value noise (the
// hashed one remains for WebGL 1)
const NOISE = `
  #if __VERSION__ >= 300
  uniform highp sampler3D aTex;
  float aN(vec3 x){ vec3 i = floor(x), u = fract(x); u = u * u * (3. - 2. * u); return texture(aTex, (i + u + .5) / 32.).r; }
  float aF(vec3 p){ return aN(p) * .5 + aN(p * 2.03 + 3.1) * .3 + aN(p * 4.07 + 7.7) * .2; }
  #else
  float aH(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float aN(vec3 x){ vec3 i = floor(x), u = fract(x); u = u * u * (3. - 2. * u);
    return mix(mix(mix(aH(i), aH(i + vec3(1,0,0)), u.x), mix(aH(i + vec3(0,1,0)), aH(i + vec3(1,1,0)), u.x), u.y),
               mix(mix(aH(i + vec3(0,0,1)), aH(i + vec3(1,0,1)), u.x), mix(aH(i + vec3(0,1,1)), aH(i + vec3(1,1,1)), u.x), u.y), u.z); }
  float aF(vec3 p){ return aN(p) * .5 + aN(p * 2.03 + 3.1) * .3 + aN(p * 4.07 + 7.7) * .2; }
  #endif`;
let noiseTex = null;
const noise3 = () => {
  if (noiseTex) return noiseTex;
  const S = 32, d = new Uint8Array(S * S * S); let s = 0x9e3779b9;
  for (let i = 0; i < d.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; d[i] = (s >>> 0) & 255; }
  noiseTex = new THREE.Data3DTexture(d, S, S, S); noiseTex.format = THREE.RedFormat; noiseTex.type = THREE.UnsignedByteType;
  noiseTex.minFilter = noiseTex.magFilter = THREE.LinearFilter; noiseTex.wrapS = noiseTex.wrapT = noiseTex.wrapR = THREE.RepeatWrapping;
  noiseTex.unpackAlignment = 1; noiseTex.needsUpdate = true; return noiseTex;
};
// (on a phone's lighter graphics: the tone, the grime, the moss and the waterline; no lichen or streaks)
function ageShader(p, lite) {
  return `{
    vec3 wp = vAgeW, N = normalize(vAgeN); float h = vAgeL.y - ${f(p.base)};
    vec3 c = diffuseColor.rgb; float lum = dot(c, vec3(.3, .59, .11));
    // centuries of weather: the whole stone darker and browner than the day it was cut, in blotches large and small
    c = c * vec3(.86, .8, .7);
    c *= .62 + .5 * aF(wp * .17) * (.7 + .6 * aF(wp * .6 + 1.7));
    c = mix(c, c * vec3(1.1, .95, .78), smoothstep(.5, .78, aF(wp * .21 + 5.)) * .7);
    ${lite ? '' : `
    c = mix(c, vec3(.74, .58, .26) * (.5 + lum * .55), smoothstep(.6, .72, aF(wp * 1.3 + 11.)) * ${f(p.lichen)} * .8);
    c = mix(c, vec3(.82, .84, .76) * lum, smoothstep(.7, .8, aF(wp * 2.6 + 4.)) * ${f(p.lichen)} * .5);
    c *= 1. - ${f(p.streak)} * .6 * smoothstep(.42, .75, aF(vec3(wp.x * 2.2, wp.y * .06, wp.z * 2.2))) * (1. - abs(N.y));`}
    float g = 1. - smoothstep(0., ${f(p.grime)}, h + (aF(wp * .8) - .5) * .9);
    c = mix(c, c * vec3(.48, .5, .4), g * .8);
    float mz = smoothstep(.45, .85, N.y) * smoothstep(.42, .64, aF(wp * .9 + 2.)) + g * smoothstep(.38, .58, aF(wp * 1.3 + 9.)) * .9;
    c = mix(c, vec3(.2, .3, .11) * (.75 + .5 * aF(wp * 3.1)), clamp(mz, 0., 1.) * ${f(p.moss)});
    c = mix(c, c * 1.12 + .02, smoothstep(${f(p.top * 0.45)}, ${f(p.top)}, h) * .3);
    ${p.water == null ? '' : `
    float wl = vAgeL.y - ${f(p.water)} + (aF(wp * 1.4) - .5) * .25;
    c = mix(c, vec3(.15, .2, .12), (1. - smoothstep(0., .6, abs(wl))) * .7); if (wl < 0.) c *= .55;`}
    diffuseColor.rgb = c;
  }`;
}
const AGED = new Map();
function aged(mat, kind, tint) {
  kind = CRAFT.find(([re]) => re.test(mat.name || ''))?.[1] || kind;
  const p = AGE[kind]; if (!p || mat.metalness > 0.5 || NOT_STONE.test(mat.name || '')) return tint ? tintOf(mat, tint) : mat;
  const lite = gfxLite(), stone = stoneOk && SURF[kind], key = `${mat.uuid}|${kind}|${tint ? tint.getHexString() : ''}|${lite}|${!!stone}`;
  if (AGED.has(key)) return AGED.get(key);
  const m = mat.clone(); if (tint) m.color.multiply(tint); if (kind === 'thatch') m.color.setRGB(0.42, 0.315, 0.175); // (straw's own colour, as its picture and its tufts have it)
  // (the model's own maps, if Sculta ever gives any, give way to the stone's)
  if (stone) { m.map = null; m.normalMap = null; }
  m.onBeforeCompile = (sh) => {
    sh.uniforms.aTex = { value: noise3() };
    let head = 'varying vec3 vAgeL, vAgeW, vAgeN;\n';
    if (stone) {
      const [w, t] = SURF[kind];
      Object.assign(sh.uniforms, { tWall: { value: TEX[w] }, tTop: { value: TEX[t] }, nWall: { value: TEX[w + '_n'] }, nTop: { value: TEX[t + '_n'] }, uWallS: { value: STONE[w].size }, uTopS: { value: STONE[t].size } });
      head += 'uniform sampler2D tWall, tTop, nWall, nTop; uniform float uWallS, uTopS;\n' + STONE_FN + '\n';
    }
    sh.vertexShader = 'varying vec3 vAgeL, vAgeW, vAgeN;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      #ifdef USE_INSTANCING
        vAgeL = transformed; vAgeW = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz; vAgeN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
      #else
        vAgeL = transformed; vAgeW = (modelMatrix * vec4(transformed, 1.)).xyz; vAgeN = normalize(mat3(modelMatrix) * objectNormal);
      #endif`);
    let fs = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (stone ? stoneColour(kind, lite) : '') + ageShader(p, lite));
    if (stone && !lite) fs = fs.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + STONE_NORMAL);
    sh.fragmentShader = head + NOISE + '\n' + fs;
  };
  m.customProgramCacheKey = () => key.slice(key.indexOf('|'));
  AGED.set(key, m); return m;
}
const tintOf = (mat, tint) => { const m = mat.clone(); m.color.multiply(tint); if (mat.userData.finish) { m.onBeforeCompile = mat.onBeforeCompile; m.customProgramCacheKey = mat.customProgramCacheKey; } return m; }; // (a clone leaves its shader behind)

// the same photographed, weathered stone for shapes built in code (the ghat at Varaha's shore): resolves, once the
// pictures are in, to the material aged as `kind` (its heights read in the mesh's own frame)
export function stoneMaterial(mat, kind) {
  return loadStone().then((ok) => { stoneOk = ok; return aged(mat, kind); });
}

// a copy of the model (or of one named part of a kit), its meshes casting and taking shadows, its stone aged (above)
// and optionally tinted. The aged materials are shared by every copy alike, and kept for the next visit
export function archCopy(gltf, { part = null, tint = null, age = null } = {}) {
  const src = part ? gltf.scene.getObjectByName(part) : gltf.scene; if (!src) return null;
  const m = src.clone(true); m.position.set(0, 0, 0);
  m.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    if (age || tint) o.material = aged(o.material, age, tint);
  });
  return m;
}

// put the model into group g in place of `simple` (the shapes drawn meanwhile): places is a list of
// { x, y, z, ry, sx, sy, sz } in g's frame (one copy each); done() is told when it stands, or when it never will
export function archIn(g, name, simple, { places = [{}], tint = null, part = null, age = AGE_OF[name], gone = () => false, done } = {}) {
  // (the model waits for the stone's pictures too, so it never shows a moment in its bare colour)
  return Promise.all([loadArch(name), age && SURF[age] ? loadStone().then((ok) => { stoneOk = ok; }) : null]).then(([gl]) => {
    if (gone()) return;
    let n = 0;
    // more than one copy: each of the model's meshes drawn once for them all (a bridge's lamps, pots and finials, a
    // shrine's diyas: otherwise each its own draw, hundreds in a view)
    if (places.length > 1) {
      const src = part ? gl.scene.getObjectByName(part) : gl.scene;
      if (src) {
        src.updateMatrixWorld(true); const inv = src.matrixWorld.clone().invert(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
        const at = places.map((p) => new THREE.Matrix4().compose(v.set(p.x || 0, p.y || 0, p.z || 0), q.setFromEuler(e.set(0, p.ry || 0, 0)), s.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1)));
        src.traverse((o) => {
          if (!o.isMesh) return;
          const rel = inv.clone().multiply(o.matrixWorld), im = new THREE.InstancedMesh(o.geometry, (age || tint) ? aged(o.material, age, tint) : o.material, places.length);
          at.forEach((a, i) => im.setMatrixAt(i, M.multiplyMatrices(a, rel)));
          im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); im.name = part || name; g.add(im); n++;
        });
      }
    } else for (const p of places) {
      const m = archCopy(gl, { part, tint, age }); if (!m) continue;
      m.position.set(p.x || 0, p.y || 0, p.z || 0); m.rotation.y = p.ry || 0; m.scale.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1);
      g.add(m); n++;
    }
    // (a part the file does not hold leaves the simple shapes standing)
    if (!n) { console.warn(`The ${name} model has no part ${part}; the simple one stays.`); return; }
    if (simple) { g.remove(simple); simple.traverse((o) => { if (o.isMesh) o.visible = false; }); }
  }).catch((err) => console.warn(`The ${name} model did not load; the simple one stays.`, err)).finally(() => done?.());
}
