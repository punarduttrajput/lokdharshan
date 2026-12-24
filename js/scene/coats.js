// Coats for the creatures of Bhurloka. Their models are coloured point by point (beasts.py) or flat (the deer and the
// stag, by Quaternius); this gives each a living surface, drawn in the shader so it costs no download:
// fur grain and soft mottling on every coat, a paler belly, and each kind's own markings. The chital's white
// spots, the horse's dapples, the naga's scales, the elephant's creased skin. The pattern is laid in the model's
// own rest-pose space, so it stays on the body as it walks, and the fine grain fades out where it would shimmer.
import * as THREE from 'three';

// per kind: which materials are coat, what marking, how pale the belly, and a re-dye for a coat that suits India
const KINDS = {
  cow: { coat: /^hide$/, mark: 0, belly: 1.04, rough: 0.85 },
  bull: { coat: /^hide$/, mark: 0, belly: 1.06, rough: 0.85 },
  nandi: { coat: /^hide$/, mark: 0, belly: 1.0, rough: 0.8 },
  deer: { coat: /^Main/, mark: 1, belly: 1.25, rough: 0.9, dye: { Main: '#9a5a30', Main_Dark: '#6f3f22' } }, // the chital
  stag: { coat: /Material(\.003|\.010)?$/, mark: 0, belly: 1.12, rough: 0.92 }, // the sambar
  horse: { coat: /^hide$/, mark: 2, belly: 1.04, rough: 0.62 },
  snake: { coat: /^hide$/, mark: 3, belly: 1.0, rough: 0.55, fine: 2.8 },
  elephant: { coat: /^hide$/, mark: 4, belly: 1.0, rough: 0.95, lift: 1.65 },
  tiger: { coat: /^hide$/, mark: 0, belly: 1.0, rough: 0.85 },
};

const GLSL = /* glsl */`
uniform float uCoatS, uCoatMark, uCoatBelly; uniform vec3 uCoatUp; uniform vec2 uCoatH;
varying vec3 vCoatP;
float cH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float cN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(cH(i), cH(i + vec3(1, 0, 0)), f.x), mix(cH(i + vec3(0, 1, 0)), cH(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(cH(i + vec3(0, 0, 1)), cH(i + vec3(1, 0, 1)), f.x), mix(cH(i + vec3(0, 1, 1)), cH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float cF(vec3 p) { return cN(p) * 0.5 + cN(p * 2.03) * 0.25 + cN(p * 4.01) * 0.125 + cN(p * 8.05) * 0.0625; }
float cW(vec3 p) { vec3 i = floor(p), f = fract(p); float d = 1.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 o = vec3(x, y, z), r = o + vec3(cH(i + o), cH(i + o + 19.1), cH(i + o + 47.3)) - f; d = min(d, dot(r, r)); }
  return sqrt(d); }
`;

const FRAG = /* glsl */`
{
  vec3 p = vCoatP * uCoatS;
  float h = clamp((dot(vCoatP, uCoatUp) - uCoatH.x) / max(1e-4, uCoatH.y - uCoatH.x), 0.0, 1.0);
  vec3 c = diffuseColor.rgb;
  // soft mottling, and the grain of the hair (faded out where it is finer than a pixel, so it never shimmers)
  c *= 0.74 + 0.5 * cF(p * 5.0);
  // tufts: a coarser grain that still reads from the path, fading only far off
  float tw = fwidth(p.x * 26.0) + fwidth(p.y * 26.0);
  c *= mix(1.0, 0.84 + 0.32 * cN(p * vec3(26.0, 52.0, 26.0)), clamp(1.6 - tw, 0.0, 1.0) * (uCoatMark > 2.5 && uCoatMark < 3.5 ? 0.0 : 1.0));
  float gw = fwidth(p.x * 70.0) + fwidth(p.y * 70.0);
  float grain = cN(p * vec3(70.0, 140.0, 70.0)) * 0.6 + cN(p * 150.0) * 0.4;
  float gAmt = uCoatMark > 3.5 ? 0.4 : uCoatMark > 2.5 ? 0.0 : 1.0; // (no hair on the naga; a little texture on the elephant)
  c *= mix(1.0, 0.86 + 0.28 * grain, clamp(1.4 - gw, 0.0, 1.0) * gAmt);
  // a paler belly, a little darker along the back
  c *= mix(uCoatBelly, 1.0, smoothstep(0.18, 0.5, h)) * mix(1.0, 0.82, smoothstep(0.72, 1.0, h));
  if (uCoatMark > 0.5 && uCoatMark < 1.5) { // the chital: rows of white spots on the flanks and back
    float s = cW(p * 24.0), band = smoothstep(0.42, 0.55, h) * (1.0 - smoothstep(0.93, 1.0, h));
    c = mix(c, vec3(0.92, 0.88, 0.8), smoothstep(0.28, 0.2, s) * band * 0.9);
  } else if (uCoatMark > 1.5 && uCoatMark < 2.5) { // the horse: faint dapples
    float d = cW(p * 13.0); c *= 1.0 + 0.3 * smoothstep(0.38, 0.12, d) * smoothstep(0.3, 0.6, h);
  } else if (uCoatMark > 2.5 && uCoatMark < 3.5) { // the naga: scales, each a little lighter at its middle, and a darker rim
    float d = cW(p * 55.0); c *= 0.7 + 0.38 * smoothstep(0.62, 0.18, d);
  } else if (uCoatMark > 3.5) { // the elephant: creases in the skin
    float r = abs(cN(p * vec3(70.0, 130.0, 70.0)) * 2.0 - 1.0), q = abs(cN(p * vec3(150.0, 120.0, 150.0)) * 2.0 - 1.0); c *= (0.86 + 0.14 * smoothstep(0.0, 0.3, r)) * (0.9 + 0.1 * smoothstep(0.0, 0.3, q));
  }
  diffuseColor.rgb = c;
}
`;

// dresses every coat material in a loaded model (before it is cloned, so the clones share the dressed materials)
export function dressCoat(root, kind) {
  const K = KINDS[kind]; if (!K) return;
  root.updateMatrixWorld(true);
  const meshes = []; root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  if (!meshes.length) return;
  // the body's size and its up direction, in the (shared) rest-pose space of its meshes
  const ref = meshes[0], inv = new THREE.Matrix4().copy(ref.matrixWorld).invert();
  const up = new THREE.Vector3(0, 1, 0).transformDirection(inv).normalize();
  const box = new THREE.Box3(); for (const m of meshes) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
  const size = box.getSize(new THREE.Vector3()), S = 1 / Math.max(1e-4, size.x, size.y, size.z);
  let lo = Infinity, hi = -Infinity; for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) { const d = up.x * x + up.y * y + up.z * z; lo = Math.min(lo, d); hi = Math.max(hi, d); }
  const done = new Map();
  for (const m of meshes) {
    const list = Array.isArray(m.material) ? m.material : [m.material];
    const dressed = list.map((mat) => {
      if (!mat || !K.coat.test(mat.name || '')) return mat;
      if (done.has(mat)) return done.get(mat);
      const n = mat.clone(); n.name = mat.name;
      if (K.dye?.[mat.name]) n.color.set(K.dye[mat.name]);
      if (K.lift) n.color.multiplyScalar(K.lift);
      if ('roughness' in n) n.roughness = K.rough;
      n.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, { uCoatS: { value: S * (K.fine || 1) }, uCoatMark: { value: K.mark }, uCoatBelly: { value: K.belly }, uCoatUp: { value: up }, uCoatH: { value: new THREE.Vector2(lo, hi) } });
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCoatP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoatP = position;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL).replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG);
      };
      n.customProgramCacheKey = () => 'coat-' + kind;
      done.set(mat, n); return n;
    });
    m.material = Array.isArray(m.material) ? dressed : dressed[0];
  }
}
