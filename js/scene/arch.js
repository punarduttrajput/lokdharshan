// The architecture of the walking worlds, modelled with Sculta (tools/models/*.sculta → models/arch/*.glb; see
// tools/models/build.mjs): the torana, the shrines and temples, the bridge spans, the cave front, the waterfall's
// cliff and the ruins. Each file is fetched once and cloned for every place it stands; a place first draws simple
// shapes, swapped for the model when it comes (and kept if it never does).
import * as THREE from 'three';
import { gfxLite } from './gfx.js';

const CACHE = {};
export function loadArch(name) {
  return (CACHE[name] ??= import('three/addons/loaders/GLTFLoader.js')
    .then(({ GLTFLoader }) => new GLTFLoader().loadAsync(`models/arch/${name}.glb`))
    .catch((err) => { delete CACHE[name]; throw err; }));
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
};
const AGE_OF = { temple: 'temple', shrine: 'temple', torana: 'gate', temple_ruin: 'ruin', ruins_kit: 'ruin', bridge_span: 'bridge', cave_facade: 'cave', falls_cliff: 'cliff' };
const f = (n) => n.toFixed(3);
const NOISE = `
  float aH(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float aN(vec3 x){ vec3 i = floor(x), u = fract(x); u = u * u * (3. - 2. * u);
    return mix(mix(mix(aH(i), aH(i + vec3(1,0,0)), u.x), mix(aH(i + vec3(0,1,0)), aH(i + vec3(1,1,0)), u.x), u.y),
               mix(mix(aH(i + vec3(0,0,1)), aH(i + vec3(1,0,1)), u.x), mix(aH(i + vec3(0,1,1)), aH(i + vec3(1,1,1)), u.x), u.y), u.z); }
  float aF(vec3 p){ return aN(p) * .5 + aN(p * 2.03 + 3.1) * .3 + aN(p * 4.07 + 7.7) * .2; }`;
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
  const p = AGE[kind]; if (!p || mat.metalness > 0.5) return tint ? tintOf(mat, tint) : mat;
  const lite = gfxLite(), key = `${mat.uuid}|${kind}|${tint ? tint.getHexString() : ''}|${lite}`;
  if (AGED.has(key)) return AGED.get(key);
  const m = mat.clone(); if (tint) m.color.multiply(tint);
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vAgeL, vAgeW, vAgeN;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vAgeL = transformed; vAgeW = (modelMatrix * vec4(transformed, 1.)).xyz; vAgeN = normalize(mat3(modelMatrix) * objectNormal);`);
    sh.fragmentShader = 'varying vec3 vAgeL, vAgeW, vAgeN;\n' + NOISE + '\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + ageShader(p, lite));
  };
  m.customProgramCacheKey = () => key.slice(key.indexOf('|'));
  AGED.set(key, m); return m;
}
const tintOf = (mat, tint) => { const m = mat.clone(); m.color.multiply(tint); return m; };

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
  return loadArch(name).then((gl) => {
    if (gone()) return;
    for (const p of places) {
      const m = archCopy(gl, { part, tint, age }); if (!m) continue;
      m.position.set(p.x || 0, p.y || 0, p.z || 0); m.rotation.y = p.ry || 0; m.scale.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1);
      g.add(m);
    }
    if (simple) { g.remove(simple); simple.traverse((o) => { if (o.isMesh) o.visible = false; }); }
  }).catch((err) => console.warn(`The ${name} model did not load; the simple one stays.`, err)).finally(() => done?.());
}
