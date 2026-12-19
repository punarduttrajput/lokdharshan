// The weather of Bhurloka, by the six ritus of the Indian year (each two months long in the calendar; in a life, one
// day and night each, so a life passes through all six): Vasanta's petals, Grishma's heat and dust, Varsha's rain
// and lightning, Sharad's falling leaves, Hemanta's mist and Shishira's snow.
// Kept light for phones: one Points draw for every season, its motion worked
// out on the GPU (each particle's place is its seed, plus its fall and sway over time, wrapped in a box that follows
// the camera), so nothing is updated per particle on the CPU; budgets of about 300, 1500 and 4000 particles; and
// changes blended over seconds, never cut. The lightning is soft and rare (at most one flash in four seconds, far
// under the three a second WCAG 2.3.1 allows), and none when the player has asked for less flashing.
import * as THREE from 'three';

export const RITUS = [
  { id: 'vasanta', name: 'Vasanta', sa: 'वसन्त', line: 'Spring: the forest flowers', kind: 'petal', fog: 1, sound: { birds: 0.5 } },
  { id: 'grishma', name: 'Grishma', sa: 'ग्रीष्म', line: 'Summer: the heat shimmers', kind: 'mote', fog: 1.7, sound: { wind: 0.25 } },
  { id: 'varsha', name: 'Varsha', sa: 'वर्षा', line: 'The monsoon: the rains come', kind: 'rain', fog: 3.2, sound: { rain: 0.55, wind: 0.2 } },
  { id: 'sharad', name: 'Sharad', sa: 'शरद्', line: 'Autumn: clear skies, falling leaves', kind: 'leaf', fog: 0.8, sound: { wind: 0.3 } },
  { id: 'hemanta', name: 'Hemanta', sa: 'हेमन्त', line: 'Before winter: the mist lies low', kind: 'mist', fog: 5, sound: { wind: 0.15 } },
  { id: 'shishira', name: 'Shishira', sa: 'शिशिर', line: 'Winter: snow falls', kind: 'snow', fog: 2.4, sound: { wind: 0.45 } },
];
// how each kind of particle looks and moves: colour, size (world units), fall speed, wind, sway, share of the budget
const KINDS = {
  petal: { color: '#ffb3cf', size: 0.55, fall: [0.8, 1.6], wind: [0.6, 0.2], sway: 0.9, share: 0.35, opacity: 0.95, tex: 'petal' },
  mote: { color: '#ffe2a6', size: 0.16, fall: [-0.1, 0.15], wind: [0.4, 0.1], sway: 0.5, share: 0.45, opacity: 0.7, tex: 'dot' },
  rain: { color: '#dfe9ff', size: 1.3, fall: [22, 28], wind: [2.5, 0.5], sway: 0, share: 1, opacity: 0.6, tex: 'streak' },
  leaf: { color: '#e08a32', size: 0.6, fall: [1.2, 2.2], wind: [1.5, 0.4], sway: 1.4, share: 0.4, opacity: 0.95, tex: 'leaf' },
  mist: { color: '#e6ecf2', size: 9, fall: [-0.05, 0.05], wind: [0.5, 0.2], sway: 0.3, share: 0.06, opacity: 0.12, tex: 'dot' },
  snow: { color: '#ffffff', size: 0.32, fall: [1.4, 2.4], wind: [0.8, 0.3], sway: 0.7, share: 0.8, opacity: 0.95, tex: 'dot' },
};
const BOX = new THREE.Vector3(80, 34, 80); // the volume of weather round the camera (world units)

// the pictures, drawn once: a soft dot, a petal, a leaf, a rain streak
const TEX = {};
function texture(kind) {
  if (TEX[kind]) return TEX[kind];
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  if (kind === 'dot') { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  else if (kind === 'streak') { const r = g.createLinearGradient(0, 0, 0, 64); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = r; g.fillRect(30, 0, 3, 64); }
  else if (kind === 'petal') { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(32, 32, 14, 24, 0.5, 0, Math.PI * 2); g.fill(); }
  else { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32, 4); g.quadraticCurveTo(60, 30, 32, 60); g.quadraticCurveTo(4, 30, 32, 4); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 8); g.lineTo(32, 58); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; TEX[kind] = t; return t;
}

const VERT = `
attribute vec4 seed; // xyz: the place in the box (0..1), w: a number of its own (0..1)
uniform float uTime, uSize, uPx, uFall0, uFall1, uSway, uStreak, uMax; uniform vec2 uWind; uniform vec3 uCenter, uBox;
varying float vSpin; varying float vFade;
void main() {
  float fall = mix(uFall0, uFall1, seed.w);
  vec3 p = seed.xyz * uBox;
  p.y -= fall * uTime; p.xz += uWind * uTime * (0.6 + 0.8 * seed.w);
  p.x += sin(uTime * (0.7 + seed.w) + seed.w * 31.0) * uSway; p.z += cos(uTime * (0.5 + seed.w) + seed.w * 17.0) * uSway;
  // wrapped in the box round the camera: as the camera moves, what leaves one side comes in at the other
  p = mod(p - uCenter + 0.5 * uBox, uBox) - 0.5 * uBox + uCenter;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(uSize * uPx / max(1.0, -mv.z), uMax); // (one passing the lens is not let fill the screen)
  // faded near the box's edges, so the wrap is never seen as a wall
  vec3 q = abs(p - uCenter) / (0.5 * uBox); vFade = 1.0 - smoothstep(0.75, 1.0, max(q.x, max(q.y, q.z)));
  vSpin = seed.w * 6.2831 + uTime * (0.5 + seed.w) * (1.0 - uStreak);
}`;
const FRAG = `
uniform sampler2D uMap; uniform vec3 uColor; uniform float uOpacity, uStreak; varying float vSpin; varying float vFade;
void main() {
  vec2 uv = gl_PointCoord - 0.5;
  // petals, leaves and flakes turn as they fall; rain stays upright
  float c = cos(vSpin), s = sin(vSpin); uv = mix(mat2(c, -s, s, c) * uv, uv, uStreak) + 0.5;
  vec4 t = texture2D(uMap, uv);
  float a = t.a * uOpacity * vFade; if (a < 0.01) discard;
  gl_FragColor = vec4(uColor * t.rgb, a);
}`;

// quality: 'low' | 'medium' | 'high'. fog: the scene's FogExp2 (its density is scaled by the season, its colour
// left to the hours, daynight.js). flash(k): asks the page for a soft white flash (lightning), 0..1
export function createWeather({ scene, renderer, camera, own = (x) => x, quality = 'high', flash = null, reduceFlash = () => false }) {
  const budget = { low: 300, medium: 1500, high: 4000 }[quality] || 1500, fog = scene.fog, fog0 = fog?.density ?? 0;
  const geo = own(new THREE.BufferGeometry()), seeds = new Float32Array(budget * 4);
  let s = 1234567; const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296; // seeded: the same sky on every visit
  for (let i = 0; i < budget * 4; i++) seeds[i] = rnd();
  geo.setAttribute('seed', new THREE.BufferAttribute(seeds, 4)); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(budget * 3), 3));
  const U = { uTime: { value: 0 }, uSize: { value: 1 }, uPx: { value: 1 }, uMax: { value: 40 }, uFall0: { value: 1 }, uFall1: { value: 2 }, uSway: { value: 0 }, uStreak: { value: 0 },
    uWind: { value: new THREE.Vector2() }, uCenter: { value: new THREE.Vector3() }, uBox: { value: BOX.clone() }, uMap: { value: texture('dot') }, uColor: { value: new THREE.Color('#fff') }, uOpacity: { value: 0 } };
  const mat = own(new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: false }));
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  const dbs = new THREE.Vector2();

  // the season now, the one being blended toward, and how far the blend has gone
  let cur = null, want = null, fade = 0, intensity = 1, fogK = 1, nextFlash = 6, t = 0;
  function apply(R) {
    const K = KINDS[R.kind]; cur = R;
    geo.setDrawRange(0, Math.max(1, Math.round(budget * K.share)));
    U.uMap.value = texture(K.tex); U.uColor.value.set(K.color); U.uSize.value = K.size; U.uFall0.value = K.fall[0]; U.uFall1.value = K.fall[1];
    U.uWind.value.set(K.wind[0], K.wind[1]); U.uSway.value = K.sway; U.uStreak.value = R.kind === 'rain' ? 1 : 0;
    U.uMax.value = (R.kind === 'mist' ? 320 : R.kind === 'rain' ? 60 : 34) * Math.min(2, devicePixelRatio || 1);
    pts.material.blending = R.kind === 'mote' ? THREE.AdditiveBlending : THREE.NormalBlending; pts.material.needsUpdate = true;
  }
  return {
    RITUS,
    // the season to turn to (an id, or an index into RITUS), and how strongly (0..1)
    set(season, k = 1) { const R = typeof season === 'number' ? RITUS[((season % 6) + 6) % 6] : RITUS.find((x) => x.id === season); if (!R || R === want) return; want = R; intensity = k; if (!cur) { apply(R); fade = 0; } },
    get state() { return { season: cur?.id || null, to: want?.id || null, fade, sound: cur && want === cur ? cur.sound : {} }; },
    update(dt, center) {
      t += dt; U.uTime.value = t;
      if (center) U.uCenter.value.copy(center);
      U.uPx.value = renderer.getDrawingBufferSize(dbs).y * camera.projectionMatrix.elements[5] / 2;
      // a change of season: the old fades out, then the new fades in (over about four seconds in all)
      if (want && want !== cur) { fade = Math.max(0, fade - dt / 2); if (!fade) apply(want); }
      else fade = Math.min(1, fade + dt / 2);
      const K = cur && KINDS[cur.kind]; U.uOpacity.value = K ? K.opacity * fade * intensity : 0;
      // the season thickens or thins the air (the hours keep its colour); an inner enemy's fog is left alone
      const goalFog = cur ? 1 + (cur.fog - 1) * fade * intensity : 1; fogK += (goalFog - fogK) * (1 - Math.exp(-dt * 0.8));
      if (fog && !scene.userData.ripuFog) fog.density = fog0 * fogK;
      // lightning in the monsoon: soft, and rare
      if (cur?.kind === 'rain' && fade > 0.8 && flash && !reduceFlash()) { nextFlash -= dt; if (nextFlash <= 0) { flash(0.35 + rnd() * 0.25); nextFlash = 7 + rnd() * 9; } }
    },
    dispose() { scene.remove(pts); if (fog) fog.density = fog0; },
  };
}
