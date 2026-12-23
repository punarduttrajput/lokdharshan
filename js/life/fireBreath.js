// Fire breathed from a rakshasa's mouth: one pool of flames for the whole land (one draw), poured from the mouth in a
// widening jet, white-gold at the lips, orange, then red and gone; embers fly up from it. And the mark on the ground
// that shows, while the breath is drawn in, where the fire will go.
import * as THREE from 'three';

const N = 420;
const VS = `attribute vec4 aLife; attribute vec2 aKind; varying vec4 vL; varying vec2 vK; uniform float uPx;
void main() { vL = aLife; vK = aKind; vec4 p = modelViewMatrix * vec4(position, 1.0); float k = aLife.x;
  float s = aKind.x > .5 ? .13 * (1.0 - k) : aLife.z * (.30 + 1.5 * k) * smoothstep(0.0, .06, k + .03); gl_Position = projectionMatrix * p; gl_PointSize = k >= 1.0 ? 0.0 : min(420.0, uPx * s / -p.z); }`;
const FS = `varying vec4 vL; varying vec2 vK;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
void main() { float k = vL.x; vec2 q = gl_PointCoord - .5; float r = length(q) * 2.0; if (r > 1.0) discard;
  if (vK.x > .5) { gl_FragColor = vec4(vec3(1.0, .55, .15) * (1.0 - r) * 1.6 * (1.0 - k), 1.0); return; }
  float a = vL.y * 6.283 + k * 2.4, c = cos(a), s = sin(a); q = mat2(c, -s, s, c) * q;
  float f = n(q * 5.0 + vL.y * 37.0 + k * 2.0) * .65 + n(q * 11.0 - vL.y * 19.0) * .35;
  float d = smoothstep(0.0, .5, (1.0 - r) * 1.25 - (1.0 - f) * (.35 + .9 * k)); float heat = d * (1.0 - k * .85);
  vec3 col = mix(vec3(.75, .07, .01), vec3(1.0, .36, .05), smoothstep(.05, .4, heat)); col = mix(col, vec3(1.0, .82, .38), smoothstep(.45, .9, heat));
  gl_FragColor = vec4(col * d * (1.0 - smoothstep(.55, 1.0, k)) * .40, 1.0); }`;
export const REACH = 13, HALF = 0.42; // how far the fire goes, and half the angle it covers

export function createFire({ scene, own, renderer, camera, ground }) {
  const pos = new Float32Array(N * 3), life = new Float32Array(N * 4).fill(1), kind = new Float32Array(N * 2), vel = new Float32Array(N * 3), dur = new Float32Array(N).fill(1); let next = 0, alive = 0;
  const geo = own(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aLife', new THREE.BufferAttribute(life, 4)); geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 2));
  const U = { uPx: { value: 800 } }, pts = new THREE.Points(geo, own(new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); pts.frustumCulled = false; pts.renderOrder = 4; pts.visible = false; scene.add(pts);
  const markGeo = own(new THREE.CircleGeometry(REACH, 24, Math.PI / 2 - HALF, HALF * 2).rotateX(-Math.PI / 2).rotateY(Math.PI)), size = new THREE.Vector2();
  const one = (p, d, speed, spread, t, s, ember) => { const i = next; next = (next + 1) % N; for (let c = 0; c < 3; c++) { pos[i * 3 + c] = p.getComponent(c) + (Math.random() - 0.5) * 0.12; vel[i * 3 + c] = (d.getComponent(c) + (Math.random() + Math.random() - 1) * spread) * speed; } life[i * 4] = 0; life[i * 4 + 1] = Math.random(); life[i * 4 + 2] = s; kind[i * 2] = ember ? 1 : 0; dur[i] = t; };
  return {
    // the mark: a red fan on the ground before it, brighter as the breath fills
    mark() { const m = new THREE.Mesh(markGeo, new THREE.MeshBasicMaterial({ color: '#ff4a1a', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 })); m.visible = false; scene.add(m); return m; },
    // pours fire for dt seconds from p along d (world space)
    pour(p, d, dt, k = 1) { pts.userData.acc = (pts.userData.acc || 0) + dt * 230 * k; while (pts.userData.acc > 1) { pts.userData.acc -= 1; const e = Math.random() < 0.13; one(p, d, e ? 9 + Math.random() * 7 : 15 + Math.random() * 6, e ? 0.34 : 0.17, e ? 0.9 : 0.55 + Math.random() * 0.32, 1.3 + Math.random() * 0.9, e); } },
    update(dt) {
      alive = 0;
      for (let i = 0; i < N; i++) { const o = i * 4; if (life[o] >= 1) continue; alive++; life[o] = Math.min(1, life[o] + dt / dur[i]); const e = kind[i * 2] > 0.5, drag = Math.exp(-(e ? 1.2 : 1.5) * dt), j = i * 3; vel[j] *= drag; vel[j + 1] = vel[j + 1] * drag + (e ? 5 : 2.6) * dt; vel[j + 2] *= drag; pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
        const g = ground(pos[j], pos[j + 2]) + 0.25; if (pos[j + 1] < g) { pos[j + 1] = g; if (vel[j + 1] < 0) vel[j + 1] *= -0.15; } } // (it splashes along the ground)
      pts.visible = alive > 0; if (!alive) return; U.uPx.value = renderer.getDrawingBufferSize(size).y * camera.projectionMatrix.elements[5] / 2;
      for (const n of ['position', 'aLife', 'aKind']) geo.attributes[n].needsUpdate = true;
    },
    dispose() { scene.remove(pts); },
  };
}
