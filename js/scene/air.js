// The air of a sunlit world (Bhurloka's golden hour), drawn with no full-screen pass: on a laptop's own graphics a
// composer's offscreen frame alone costs more than half the frame rate, so both pieces ride on what is drawn anyway.
// - Mist lying low in the valleys and hazing the distance: a height term in the fog every built-in material already
//   computes. Fog thickening toward the ground (density falling off with height, integrated along the ray from the
//   eye: Quilez, "better fog"), in drifting patches, and warmer the nearer the line of sight runs to the sun.
// - The sun's glare and its shafts: a soft glow and a fan of streaks set in the sky where the sun stands, tested
//   against the depth like anything else, so they show only where the sky does: between the leaves, round the peaks,
//   over the ridges, where the light streams through.
import * as THREE from 'three';

// ---- the mist: shared values (plain objects, so every material's copy of the uniform is the same object and one
// change reaches them all); while `on` is 0, as in every other world, the fog is exactly the built-in one ----
const HF = { x: 0, y: 0, z: 1 / 7, w: 0 }; // density at the floor, the floor's height, 1 / how fast it thins upward, on
const HT = { x: 0, y: 0, z: 0, w: 0 }; // the time (the patches drift), -, -, how warm it glows toward the sun
const HS = { x: 0, y: 1, z: 0 }; // toward the sun
(function patchFog() {
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex += '\n#ifdef USE_FOG\n  varying vec3 vFogW;\n#endif\n';
  // the point's place in the world, from its place before the eye (the view matrix's rotation turned back: any
  // vertex shader that has fog has both, whatever it does with the model's own matrices)
  C.fog_vertex += `
#ifdef USE_FOG
  { vec3 q = mvPosition.xyz - viewMatrix[3].xyz; vFogW = vec3(dot(viewMatrix[0].xyz, q), dot(viewMatrix[1].xyz, q), dot(viewMatrix[2].xyz, q)); }
#endif
`;
  C.fog_pars_fragment += `
#ifdef USE_FOG
  varying vec3 vFogW; uniform vec4 uHFog, uHFogT; uniform vec3 uHFogS;
  float hfH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float hfN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hfH(i), hfH(i + vec2(1, 0)), f.x), mix(hfH(i + vec2(0, 1)), hfH(i + vec2(1, 1)), f.x), f.y); }
#endif
`;
  C.fog_fragment = `
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  vec3 fogC = fogColor;
  if (uHFog.w > 0.) {
    vec3 rd = vFogW - cameraPosition; float dist = length(rd); rd /= max(dist, 1e-4);
    float b = uHFog.z, ry = abs(rd.y) < 1e-3 ? 1e-3 : rd.y;
    float mist = uHFog.x / b * exp(-(cameraPosition.y - uHFog.y) * b) * (1. - exp(-dist * ry * b)) / ry;
    mist *= .45 + 1.1 * hfN(vFogW.xz * .013 + uHFogT.x * vec2(.011, .007)) * (.6 + .8 * hfN(vFogW.xz * .037 - uHFogT.x * .015));
    fogFactor = 1. - (1. - fogFactor) * (1. - clamp(mist, 0., .82));
    float sd = max(dot(rd, uHFogS), 0.); fogC *= 1. + uHFogT.w * (.7 * pow(sd, 6.) + .9 * pow(sd, 30.));
  }
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );
#endif
`;
  // every built-in material (and any shader built from the fog's uniforms) carries the three shared values
  const U = () => ({ uHFog: { value: HF }, uHFogT: { value: HT }, uHFogS: { value: HS } });
  for (const k of Object.keys(THREE.ShaderLib)) { const u = THREE.ShaderLib[k].uniforms; if (u && 'fogColor' in u) Object.assign(u, U()); }
  Object.assign(THREE.UniformsLib.fog, U());
})();

// a fan of light: thin wedges of varied width and strength from the centre, fading outward
function streaks() {
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const cx = cv.getContext('2d'); cx.translate(S / 2, S / 2);
  let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2 + rnd() * 0.15, w = 0.012 + rnd() * 0.045, len = S * (0.32 + rnd() * 0.18);
    const g = cx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len); const k = 0.25 + rnd() * 0.75;
    g.addColorStop(0, `rgba(255,255,255,${0.9 * k})`); g.addColorStop(0.35, `rgba(255,255,255,${0.35 * k})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    cx.fillStyle = g; cx.beginPath(); cx.moveTo(0, 0); cx.arc(0, 0, len, a - w, a + w); cx.closePath(); cx.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// air: { dir, light, i0, mist: { y, h, k }, glare (how strong the sun's glow is, 1) } (realWorlds.js); lite: a phone or Graphics: Low (no streaks)
export function createAir({ scene, own, glowTex }, air, { lite = false } = {}) {
  const m = air.mist || {}; HF.x = m.k ?? 0.002; HF.y = m.y ?? 0; HF.z = 1 / (m.h ?? 7); HF.w = 1; HS.x = air.dir.x; HS.y = air.dir.y; HS.z = air.dir.z;
  const sprite = (map, color, size, opacity) => {
    const s = new THREE.Sprite(own(new THREE.SpriteMaterial({ map, color: new THREE.Color(color), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
    s.scale.setScalar(size); s.renderOrder = 2; s.userData.o = opacity; return s;
  };
  const glow = sprite(glowTex, '#ffc98a', 620, 0.5 * (air.glare ?? 1)), core = sprite(glowTex, '#fff0d0', 150, 0.85 * (air.glare ?? 1));
  const fan = lite ? null : sprite(own(streaks()), '#ffd59a', 1500, 0.3 * (air.glare ?? 1));
  const parts = [glow, core, fan].filter(Boolean); parts.forEach((s) => scene.add(s));
  const at = new THREE.Vector3();
  own({ dispose() { HF.w = 0; HT.w = 0; parts.forEach((s) => scene.remove(s)); } });
  return {
    get mist() { return HF; },
    update(t, camera) {
      // as bright as the hour leaves the sun (the day and night dim its light: daynight.js)
      const lit = Math.max(0, Math.min(1, air.light ? air.light.intensity / air.i0 : 1)), k = lit * lit;
      HT.x = t; HT.w = 0.9 * k;
      at.copy(camera.position).addScaledVector(air.dir, 1500); parts.forEach((s) => { s.position.copy(at); s.material.opacity = s.userData.o * k; s.visible = k > 0.01; });
      if (fan) fan.material.rotation = t * 0.004;
    },
  };
}
