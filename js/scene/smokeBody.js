// The monsters' bodies of smoke and embers (js/life/monsters.js draws them): points sampled inside a figure's shape,
// with the shaders that make them drift, burn and dissolve.
import * as THREE from 'three';
import { SHADER_OUT } from './post.js';
const C = (h) => new THREE.Color(h);


// ---- the figure: points sampled inside a smoke body (head, chest, arms, a tail that tapers to the ground) ----
export function inside(x, y, z, kind) {
  const e = (cx, cy, cz, rx, ry, rz) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 < 1;
  const cap = (ax, ay, az, bx, by, bz, r) => { const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az;
    const h = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz))); return Math.hypot(px - dx * h, py - dy * h, pz - dz * h) < r; };
  if (e(0, 5.0, 0, 0.62, 0.68, 0.6)) return true; // head
  if (e(0, 3.75, 0, 1.08, 1.2, 0.72)) return true; // chest
  if (cap(0.85, 4.3, 0, 1.95, 3.0, 0.55, 0.3) || cap(-0.85, 4.3, 0, -1.95, 3.0, 0.55, 0.3)) return true; // arms
  if (y > 0.15 && y < 2.9) { const k = (y - 0.15) / 2.75, r = 0.18 + k * 0.85; if (Math.hypot(x - Math.sin(y * 1.6) * 0.25 * (1 - k), z) < r) return true; } // tail
  // the monsters of the life game (js/life/monsters.js): a rakshasa's curved horns and tusks, a bhuta's long arms
  if ((kind === 'rakshasa' || kind === 'baka') && (cap(0.4, 5.45, 0, 1.05, 6.1, -0.2, 0.15) || cap(-0.4, 5.45, 0, -1.05, 6.1, -0.2, 0.15) || cap(0.22, 4.75, 0.5, 0.3, 4.35, 0.78, 0.07) || cap(-0.22, 4.75, 0.5, -0.3, 4.35, 0.78, 0.07))) return true;
  if (kind === 'bhuta' && (cap(1.9, 3.0, 0.55, 2.2, 1.6, 0.8, 0.22) || cap(-1.9, 3.0, 0.55, -2.2, 1.6, 0.8, 0.22))) return true;
  // Phase D: a vetala's wings, folded like a bat's that hangs from the trees; a yaksha's tall crown and round belly
  if (kind === 'vetala' && z < 0 && Math.abs(x) > 0.9 && Math.abs(x) < 2.15 && y > 2.2 && y < 5.8 - Math.abs(x) * 0.55 && Math.abs(z + 0.45) < 0.12) return true;
  if (kind === 'yaksha' && ((y > 5.5 && y < 6.35 && Math.hypot(x, z) < 0.42 - (y - 5.5) * 0.3) || e(0, 3.2, 0.25, 1.15, 0.9, 0.85))) return true;
  return false;
}
export function sample(n, kind) {
  const pos = new Float32Array(n * 3), seed = new Float32Array(n); let k = 0, guard = 0;
  while (k < n && guard++ < n * 60) {
    const x = (Math.random() - 0.5) * 4.4, y = Math.random() * 6.4, z = (Math.random() - 0.5) * 2;
    if (!inside(x, y, z, kind)) continue;
    pos.set([x, y, z], k * 3); seed[k] = Math.random(); k++;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3.2, 0), 5);
  return g;
}
export const VERT = `uniform float uTime, uDiss, uPx, uS, uSize, uOut; attribute float aSeed; varying float vSeed, vA;
  void main(){
    vec3 p = position; float s = aSeed * 6.2831;
    // embers drift just outside the body and rise as sparks
    vec3 rc = p - vec3(0., 3.6, 0.); p += normalize(vec3(rc.x, 0., rc.z) + vec3(1e-3)) * uOut * (.4 + .6 * sin(uTime * .8 + s));
    p.y += uOut * fract(aSeed * 3.7 + uTime * .35) * 1.4;
    p.x += sin(uTime * 1.3 + s + p.y * 1.7) * .12; p.z += cos(uTime * 1.1 + s * 1.3 + p.y * 1.3) * .12;
    // the tail is smoke rising from the ground and joining the body
    if (position.y < 2.8) { float k = fract(aSeed * 7.31 + uTime * .22); p.y = mix(.12, 2.8, k); float r = .18 + k * .85;
      vec2 d = position.xz; float l = length(d); if (l > r) d *= r / l; p.xz = d + vec2(sin(uTime * 1.7 + k * 9.) * .28 * (1. - k), 0.); }
    // dissolving: the smoke lifts and scatters
    vec3 out_ = p - vec3(0., 3.4, 0.); p += normalize(out_ + vec3(1e-3)) * uDiss * (1.5 + aSeed * 4.5) + vec3(0., uDiss * uDiss * (3. + 7. * aSeed), 0.);
    vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uS * uPx * (.7 + aSeed * .6) / -mv.z;
    vSeed = aSeed; vA = 1.;
  }`;
export const SMOKE_FRAG = `uniform vec3 uColor; uniform float uDiss, uAlpha; varying float vSeed;
  void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .05, d);
    vec3 c = mix(vec3(.02, .015, .03), uColor * .3, .15 + .35 * vSeed * vSeed);
    gl_FragColor = vec4(c, a * .62 * uAlpha * (1. - uDiss));${SHADER_OUT}}`;
export const EMBER_FRAG = `uniform vec3 uColor, uGold; uniform float uDiss, uAlpha, uTime, uFlash; varying float vSeed;
  void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d);
    float fl = .55 + .45 * sin(uTime * (3. + vSeed * 5.) + vSeed * 40.);
    vec3 c = mix(uColor, uGold, clamp(uDiss * 1.6 + uFlash, 0., 1.));
    gl_FragColor = vec4(c * fl * (1. + uDiss * 1.5), a * uAlpha * (1. - smoothstep(.6, 1., uDiss)));${SHADER_OUT}}`;
