// The light in the shade (realWorlds.js): soft shadows that harden where they touch, and the ground darkened where
// the sky's light cannot reach it. No full-screen pass: on a laptop's own graphics a composer's frame alone costs more
// than half the frame rate (air.js), so both ride on what is drawn anyway.
// - Soft shadows (PCSS: percentage-closer soft shadows): for each point in the shade, the shadow map is searched for
//   what blocks the sun, and the further the blocker stands above the point, the wider the shadow's edge is blurred.
//   A trunk's shadow is sharp at its foot and soft at its canopy's end, as under a real sun. Only lights whose
//   shadow.radius is over 8 take it (radius / 1000 is the spread): Graphics: High; the rest keep three.js's PCF.
// - Ambient occlusion, baked once: the ground in a hollow, a gully or at a cliff's foot sees less of the sky (the
//   horizon round each point of the ground, read off its heights), and the ground under a tree, a rock or a wall
//   least of all (a small top-down map of what stands where). Only the sky's light is taken away in full; the sun's
//   a little, so the contact still shows in the sun.
import * as THREE from 'three';

// ---- soft shadows ----
let pcss = false;
export function installSoftShadows() {
  if (pcss) return; pcss = true;
  const C = THREE.ShaderChunk, src = C.shadowmap_pars_fragment;
  const at = src.indexOf('float getShadow('), pcf = src.indexOf('#if defined( SHADOWMAP_TYPE_PCF )', at), soft = src.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', pcf);
  if (at < 0 || pcf < 0 || soft < 0) return; // (another three.js: its own shadows stay)
  const fn = `
  // a spiral of 16 points over the unit disc, the same at every pixel (turned per pixel it grains a whole hillside)
  vec2 lokaDisc(int i, float turn) { float k = float(i), a = k * 2.39996 + turn, r = sqrt((k + .5) / 16.); return vec2(cos(a), sin(a)) * r; }
  float lokaPCSS(sampler2D map, vec2 size, float spread, vec4 c) {
    float tx = 1. / size.x, turn = .4;
    // what blocks the sun near here, and how far above the point it stands (what lies within a step or two of the
    // point's own depth is the ground round it, not a blocker: it leaves the edge at its narrowest)
    float sum = 0., n = 0.;
    for (int i = 0; i < 16; i++) { float d = unpackRGBAToDepth(texture2D(map, c.xy + lokaDisc(i, turn) * tx * 7.)); if (d < c.z - .0015) { sum += d; n += 1.; } }
    // the edge: wider the higher the blocker (at least a texel and a half, at most seven)
    float pen = n < 1. ? tx * 1.5 : clamp((c.z - sum / n) * spread, tx * 1.5, tx * 7.);
    // (the compare is eased as the edge widens, so a slope does not shade itself from its own neighbours)
    float s = 0., z = c.z - pen * .4;
    for (int i = 0; i < 16; i++) s += texture2DCompare(map, c.xy + lokaDisc(i, turn + 1.7) * pen, z);
    return s / 16.;
  }
  `;
  C.shadowmap_pars_fragment = src.slice(0, at) + fn + src.slice(at, pcf)
    + '#if defined( SHADOWMAP_TYPE_PCF )\n\t\t\tif ( shadowRadius > 8.0 ) { shadow = lokaPCSS( shadowMap, shadowMapSize, shadowRadius * 0.001, shadowCoord ); } else {\n'
    + src.slice(pcf + '#if defined( SHADOWMAP_TYPE_PCF )'.length, soft) + '\t\t\t}\n' + src.slice(soft);
}

// ---- ambient occlusion: the ground's own hollows ----
// grid: the ground's heights ({ x0, z0, cell, n, h }, rows along z). Returns 0..1 a vertex (1: open sky)
export function horizonAO(grid) {
  const { n, h, cell } = grid, N = n + 1, out = new Float32Array(N * N);
  const D = [[1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071], [0, -1], [0.7071, -0.7071]], STEPS = [1, 2, 4, 7];
  for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
    const i = iz * N + ix, h0 = h[i]; let occ = 0;
    for (const [dx, dz] of D) {
      let best = 0;
      for (const s of STEPS) {
        const jx = Math.round(ix + dx * s), jz = Math.round(iz + dz * s);
        if (jx < 0 || jz < 0 || jx >= N || jz >= N) break;
        const rise = h[jz * N + jx] - h0, d = s * cell; if (rise > 0) best = Math.max(best, rise / Math.hypot(d, rise)); // (the sine of the horizon's height)
      }
      occ += best;
    }
    out[i] = Math.max(0.3, 1 - (occ / 8) * 0.9);
  }
  return out;
}

// ---- ambient occlusion: what stands on the ground ----
// a top-down map over the ground (size metres square from x0, z0), darkened under each thing added
export function contactAO({ x0, z0, size, res }) {
  const occ = new Float32Array(res * res), bytes = new Uint8Array(res * res).fill(255), m = size / res;
  const tex = new THREE.DataTexture(bytes, res, res, THREE.RedFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  let dirty = false;
  return {
    tex, x0, z0, size,
    // something r metres across at (x, z), shading the ground under it by k (0..1) and a little past its edge
    add(x, z, r, k = 0.6) {
      const R = r * 1.7, cx = (x - x0) / m, cz = (z - z0) / m, rc = Math.max(1, R / m);
      const a0 = Math.max(0, Math.floor(cx - rc)), a1 = Math.min(res - 1, Math.ceil(cx + rc)), b0 = Math.max(0, Math.floor(cz - rc)), b1 = Math.min(res - 1, Math.ceil(cz + rc));
      for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) {
        const d = Math.hypot((a + 0.5 - cx) * m, (b + 0.5 - cz) * m) / R; if (d >= 1) continue;
        const f = (1 - d * d) * (1 - d * d) * k, j = b * res + a; occ[j] = 1 - (1 - occ[j]) * (1 - f); // (two shadings together: never below what both leave)
      }
      dirty = true;
    },
    flush() { if (!dirty) return; dirty = false; for (let j = 0; j < occ.length; j++) bytes[j] = Math.round((1 - Math.min(0.85, occ[j])) * 255); tex.needsUpdate = true; },
  };
}

// the ground's material: its sky light shaded by the baked hollows (the vertex attribute `ao`) and by the map of what
// stands on it; the sun's light a third as much
export function aoShader(material, map) {
  const prev = material.onBeforeCompile, key0 = material.customProgramCacheKey?.bind(material);
  const U = { uAoMap: { value: map.tex }, uAoX: { value: new THREE.Vector3(map.x0, map.z0, 1 / map.size) } };
  material.onBeforeCompile = (sh, r) => {
    prev?.call(material, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute float ao; varying float vAO; varying vec2 vAoUv; uniform vec3 uAoX;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vAO = ao; { vec3 aw = (modelMatrix * vec4(transformed, 1.)).xyz; vAoUv = (aw.xz - uAoX.xy) * uAoX.z; }`);
    sh.fragmentShader = 'varying float vAO; varying vec2 vAoUv; uniform sampler2D uAoMap;\n' + sh.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { float aoK = vAO * texture2D(uAoMap, vAoUv).r;
        reflectedLight.indirectDiffuse *= aoK; reflectedLight.indirectSpecular *= aoK;
        reflectedLight.directDiffuse *= mix(1., aoK, .35); }`);
  };
  material.customProgramCacheKey = () => (key0 ? key0() : '') + '|ao';
  material.needsUpdate = true;
}
