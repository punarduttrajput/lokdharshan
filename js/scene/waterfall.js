// A waterfall: the Ganga coming down (the story station of her descent, lokaWorld.js), or any fall a world wants.
// A sheet of falling water drawn by one shader (layered
// streaks scrolling down at different speeds, white where it breaks at the lip and at the foot), a pool at its base and
// a cloud of mist, three draws in all, cheap enough for a phone.
import * as THREE from 'three';
import { archIn } from './arch.js';

const VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = `
uniform float uTime; varying vec2 vUv;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() {
  // three layers of streaks falling at their own speeds; the water speeds up as it falls (uv.y from top 1 to foot 0)
  float y = vUv.y, fall = (1.0 - y);
  float s = n(vec2(vUv.x * 18.0, y * 3.0 + uTime * 2.2)) * 0.5 + n(vec2(vUv.x * 40.0, y * 6.0 + uTime * 3.6)) * 0.35 + n(vec2(vUv.x * 90.0, y * 9.0 + uTime * 5.0)) * 0.15;
  vec3 deep = vec3(0.42, 0.62, 0.72), foam = vec3(0.93, 0.97, 1.0);
  float white = smoothstep(0.55, 0.85, s) + smoothstep(0.88, 1.0, y) * 0.8 + smoothstep(0.12, 0.0, y) * 0.9;
  vec3 col = mix(deep, foam, clamp(white, 0.0, 1.0));
  // soft at the sides, and a little thinner where the stream narrows in the middle of its fall
  float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
  gl_FragColor = vec4(col, (0.55 + 0.4 * s) * edge * (0.85 + 0.15 * fall));
}`;

// the same falling water for any sheet (the streams pouring off the Earth Varaha raises: realWorlds.js). `streams`:
// split it into that many streams around its width (gaps between them, closing toward the foot); uFlow: how much
// is falling (0 to 1)
export function waterSheetMaterial(own, { streams = 0 } = {}) {
  const U = { uTime: { value: 0 }, uFlow: { value: 1 } };
  const frag = FRAG.replace('uniform float uTime;', 'uniform float uTime, uFlow;').replace(
    'gl_FragColor = vec4(col, (0.55 + 0.4 * s) * edge * (0.85 + 0.15 * fall));',
    `float a = min(1.0, (0.6 + 0.5 * s) * (0.85 + 0.15 * fall)) * ${streams ? '1.0' : 'edge'} * uFlow;
  ${streams ? `a *= smoothstep(.5, .72, n(vec2(vUv.x * ${streams.toFixed(1)}, 7.3)) + fall * .08) * (.75 + .25 * smoothstep(.4, .7, n(vec2(vUv.x * ${(streams * 3).toFixed(1)}, y * 2. + uTime * 3.))));` : ''}
  gl_FragColor = vec4(col, a);`);
  return { U, mat: own(new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide })) };
}

// at: the foot of the fall (world point, on the ground); facing: the direction it faces (radians, like a heading)
export function createWaterfall({ scene, own, glowTex, at, facing = 0, height = 18, width = 7, quality = 'high' }) {
  const g = new THREE.Group(); g.position.copy(at); g.rotation.y = facing; scene.add(g);
  const U = { uTime: { value: 0 } };
  const sheet = new THREE.Mesh(own(new THREE.PlaneGeometry(width, height, 1, 1)), own(new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide })));
  sheet.position.set(0, height / 2, -1.2); sheet.rotation.x = -0.08; g.add(sheet);
  // the rock it falls over: a plain ledge first, then the stepped cliff modelled with Sculta in its place
  // (tools/models/falls_cliff.sculta: 17 high, the water pouring from the notch in its lip)
  const rock = new THREE.Mesh(own(new THREE.BoxGeometry(width + 4, height + 2, 3)), own(new THREE.MeshStandardMaterial({ color: '#4a4640', roughness: 0.95 })));
  rock.position.set(0, (height + 2) / 2 - 1, -3.2); g.add(rock);
  archIn(g, 'falls_cliff', rock, { own, places: [{ z: -1.6, sy: height / 17 }] });
  // the pool
  const pool = new THREE.Mesh(own(new THREE.CircleGeometry(width * 0.9, 32)), own(new THREE.MeshStandardMaterial({ color: '#4e7f8c', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 })));
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.12, 1.2); g.add(pool);
  // the mist where it breaks: sprites of the glow, drifting up and out and back
  const N = quality === 'low' ? 10 : 22, mist = [];
  const mm = own(new THREE.SpriteMaterial({ map: glowTex, color: '#eef6ff', transparent: true, opacity: 0.22, depthWrite: false }));
  for (let k = 0; k < N; k++) { const s = new THREE.Sprite(mm); s.userData = { a: Math.random() * 6.28, r: 0.5 + Math.random() * width * 0.5, sp: 0.4 + Math.random() * 0.6, s: 3 + Math.random() * 4 }; g.add(s); mist.push(s); }
  return {
    group: g,
    update(t) {
      U.uTime.value = t;
      for (const m of mist) { const d = m.userData, k = (t * d.sp * 0.25 + d.a) % 1; m.position.set(Math.cos(d.a) * d.r, 0.6 + k * 4, 0.6 + Math.sin(d.a) * d.r * 0.5); m.scale.setScalar(d.s * (0.6 + k)); }
      mm.opacity = 0.18 + 0.05 * Math.sin(t * 1.3);
    },
    dispose() { scene.remove(g); },
  };
}
