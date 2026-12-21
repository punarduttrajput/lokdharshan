// The weather of Bhurloka: rain and snow, and nothing else in the air. Where it falls is the land's climate (its six
// zones: CLIMATES, laid out by realWorlds.js), and when, the six ritus of the Indian year (each two months long in the
// calendar; in a life, one day and night each, so a life passes through all six). The north snows in winter and the
// heights round Meru most of the year; the south is dry until the monsoon drenches it; the east is rained on nearly
// always; the west hardly ever.
// Kept light for phones: one Points draw, its motion worked out on the GPU (each particle's place is its seed, plus
// its fall and sway over time, wrapped in a box that follows the camera), so nothing is updated per particle on the
// CPU; budgets of about 300, 1500 and 4000 particles, fewer drawn in a light shower; and changes blended over
// seconds, never cut. The lightning (in heavy rain only) is soft and rare (at most one flash in four seconds, far
// under the three a second WCAG 2.3.1 allows), and none when the player has asked for less flashing.
import * as THREE from 'three';

export const RITUS = [
  { id: 'vasanta', name: 'Vasanta', sa: 'वसन्त', line: 'Spring: the forest flowers' },
  { id: 'grishma', name: 'Grishma', sa: 'ग्रीष्म', line: 'Summer: the land lies hot and dry' },
  { id: 'varsha', name: 'Varsha', sa: 'वर्षा', line: 'The monsoon: the rains come' },
  { id: 'sharad', name: 'Sharad', sa: 'शरद्', line: 'Autumn: clear skies after the rains' },
  { id: 'hemanta', name: 'Hemanta', sa: 'हेमन्त', line: 'Before winter: the nights turn cold' },
  { id: 'shishira', name: 'Shishira', sa: 'शिशिर', line: 'Winter: snow in the north and on the heights' },
];
// The climates of Jambudvipa, one to each of its quarters round Meru and one for Meru's own heights (named for the
// varshas that lie there, SB 5.16; their weather is this game's own). For each, how much rain and how much snow falls
// in each ritu (Vasanta, Grishma, Varsha, Sharad, Hemanta, Shishira), 0 to 1
export const CLIMATES = {
  monsoon: { name: 'Bharata, the monsoon south', sa: 'भारत', line: 'Dry most of the year, drenched when the monsoon comes',
    rain: [0.15, 0, 1, 0.35, 0, 0], snow: [0, 0, 0, 0, 0, 0] },
  wet: { name: 'Bhadrashva, the rain-forest east', sa: 'भद्राश्व', line: 'Rain in almost every season',
    rain: [0.55, 0.35, 1, 0.65, 0.4, 0.3], snow: [0, 0, 0, 0, 0, 0] },
  arid: { name: 'Ketumala, the dry west', sa: 'केतुमाल', line: 'A dry land: a little rain in the monsoon, none after',
    rain: [0, 0, 0.3, 0, 0, 0], snow: [0, 0, 0, 0, 0, 0] },
  cold: { name: 'Uttarakuru, the cold north', sa: 'उत्तरकुरु', line: 'Rain in the warm months, snow when winter comes',
    rain: [0.25, 0.15, 0.6, 0.3, 0, 0], snow: [0, 0, 0, 0, 0.6, 1] },
  alpine: { name: 'Ilavrita, the snows of Meru', sa: 'इलावृत', line: 'High and cold: snow in every season but summer',
    rain: [0, 0.3, 0, 0, 0, 0], snow: [0.45, 0, 0.6, 0.4, 0.8, 1] },
  // the Himalaya, whose name means the abode of snow, and Kailasa among its heights: never free of it
  himavan: { name: 'Himavan, the abode of snow', sa: 'हिमवान्', line: 'Snow in every season, lightest in summer and the monsoon',
    rain: [0, 0, 0, 0, 0, 0], snow: [0.6, 0.3, 0.4, 0.6, 0.85, 1] },
};
// what falls at a place in a ritu, from its climate's shares ({ monsoon, wet, arid, cold, alpine }, summing to 1):
// { kind: 'rain' | 'snow' | null, k: 0..1, zone: the climate with the largest share }
export function precipitation(shares, ritu) {
  let rain = 0, snow = 0, zone = null, top = 0;
  for (const [id, s] of Object.entries(shares || {})) { const C = CLIMATES[id]; if (!C) continue; rain += s * C.rain[ritu]; snow += s * C.snow[ritu]; if (s > top) { top = s; zone = id; } }
  // (on a border where one side rains and the other snows, as much still falls: the larger decides which)
  const kind = rain + snow < 0.06 ? null : snow > rain ? 'snow' : 'rain';
  return { kind, k: kind ? Math.min(1, rain + snow) : 0, zone };
}
// how each kind of particle looks and moves: colour, size (world units), fall speed, wind, sway, share of the budget;
// fog: how much it thickens the air at full strength; sound: what it is heard as (lokaWorld.js's ambience)
const KINDS = {
  rain: { color: '#dfe9ff', size: 1.3, fall: [22, 28], wind: [2.5, 0.5], sway: 0, share: 1, opacity: 0.6, tex: 'streak', fog: 2.4, sound: { rain: 0.55, wind: 0.2 } },
  snow: { color: '#ffffff', size: 0.32, fall: [1.4, 2.4], wind: [0.8, 0.3], sway: 0.7, share: 0.8, opacity: 0.95, tex: 'dot', fog: 2, sound: { wind: 0.45 } },
};
const BOX = new THREE.Vector3(80, 34, 80); // the volume of weather round the camera (world units)

// the pictures, drawn once: a soft dot (a flake), a rain streak
const TEX = {};
function texture(kind) {
  if (TEX[kind]) return TEX[kind];
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  if (kind === 'dot') { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  else { const r = g.createLinearGradient(0, 0, 0, 64); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = r; g.fillRect(30, 0, 3, 64); }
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

// quality: 'low' | 'medium' | 'high'. fog: the scene's FogExp2 (its density thickened by rain or snow, its colour
// left to the hours, daynight.js). flash(k): asks the page for a soft white flash (lightning), 0..1. climate(x, z):
// the land's climate shares at a point (realWorlds.js); without it, nothing falls
export function createWeather({ scene, renderer, camera, own = (x) => x, quality = 'high', flash = null, reduceFlash = () => false, climate = null }) {
  const budget = { low: 300, medium: 1500, high: 4000 }[quality] || 1500, fog = scene.fog, fog0 = fog?.density ?? 0;
  const geo = own(new THREE.BufferGeometry()), seeds = new Float32Array(budget * 4);
  let s = 1234567; const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296; // seeded: the same sky on every visit
  for (let i = 0; i < budget * 4; i++) seeds[i] = rnd();
  geo.setAttribute('seed', new THREE.BufferAttribute(seeds, 4)); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(budget * 3), 3));
  const U = { uTime: { value: 0 }, uSize: { value: 1 }, uPx: { value: 1 }, uMax: { value: 40 }, uFall0: { value: 1 }, uFall1: { value: 2 }, uSway: { value: 0 }, uStreak: { value: 0 },
    uWind: { value: new THREE.Vector2() }, uCenter: { value: new THREE.Vector3() }, uBox: { value: BOX.clone() }, uMap: { value: texture('dot') }, uColor: { value: new THREE.Color('#fff') }, uOpacity: { value: 0 } };
  const mat = own(new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: false }));
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  const dbs = new THREE.Vector2(), ST = { season: null, kind: null, k: 0, zone: null, fade: 1, sound: null }, SND = {}, NONE = Object.freeze({});

  // the ritu; what falls now (kind) and how strongly (k, eased toward the place's own); what should fall here
  let ritu = 0, R = RITUS[0], kind = null, k = 0, want = { kind: null, k: 0, zone: null }, fogK = 1, nextFlash = 6, t = 0, look = 0;
  function apply(kd) {
    const K = KINDS[kd]; kind = kd;
    U.uMap.value = texture(K.tex); U.uColor.value.set(K.color); U.uSize.value = K.size; U.uFall0.value = K.fall[0]; U.uFall1.value = K.fall[1];
    U.uWind.value.set(K.wind[0], K.wind[1]); U.uSway.value = K.sway; U.uStreak.value = kd === 'rain' ? 1 : 0;
    U.uMax.value = (kd === 'rain' ? 60 : 34) * Math.min(2, devicePixelRatio || 1);
  }
  return {
    RITUS, CLIMATES,
    // the ritu to turn to (an id, or an index into RITUS)
    set(season) { const i = typeof season === 'number' ? ((season % 6) + 6) % 6 : RITUS.findIndex((x) => x.id === season); if (i < 0) return; ritu = i; R = RITUS[i]; look = 0; },
    // season: the ritu; kind and k: what is falling, how strongly; zone: the climate the place mostly is;
    // sound: what is heard of it (at its strength already); fade: 1 (the strength is in sound)
    // (one object, filled in place: the world reads it every frame)
    get state() { const K = kind && KINDS[kind]; ST.season = R.id; ST.kind = k > 0.02 ? kind : null; ST.k = k; ST.zone = want.zone;
      if (K) { const o = (SND[kind] ??= {}); for (const n in K.sound) o[n] = K.sound[n] * k; ST.sound = o; } else ST.sound = NONE; return ST; },
    update(dt, center) {
      t += dt; U.uTime.value = t;
      if (center) U.uCenter.value.copy(center);
      U.uPx.value = renderer.getDrawingBufferSize(dbs).y * camera.projectionMatrix.elements[5] / 2;
      // what should fall here, asked twice a second: the climate under the yatri, in this ritu
      if ((look -= dt) <= 0 && center && climate) { look = 0.5; want = precipitation(climate(center.x, center.z), ritu); }
      // a change of kind (rain turning to snow on the way north): the one falling thins away, then the other comes;
      // a change of strength eases over a few seconds, the drops or flakes thinning as well as fading
      if (want.kind && want.kind !== kind) { k = Math.max(0, k - dt / 2); if (!k || !kind) apply(want.kind); }
      else k += ((want.kind ? want.k : 0) - k) * (1 - Math.exp(-dt * 0.5));
      const K = kind && KINDS[kind];
      geo.setDrawRange(0, K ? Math.max(1, Math.round(budget * K.share * Math.min(1, 0.25 + k))) : 1);
      U.uOpacity.value = K ? K.opacity * Math.min(1, k * 1.6) : 0;
      // rain and snow thicken the air (the hours keep its colour)
      const goalFog = K ? 1 + (K.fog - 1) * k : 1; fogK += (goalFog - fogK) * (1 - Math.exp(-dt * 0.8));
      scene.userData.fogDensity = fog0 * fogK;
      if (fog) fog.density = fog0 * fogK;
      // lightning in heavy rain: soft, and rare
      if (kind === 'rain' && k > 0.7 && flash && !reduceFlash()) { nextFlash -= dt; if (nextFlash <= 0) { flash(0.35 + rnd() * 0.25); nextFlash = 7 + rnd() * 9; } }
    },
    dispose() { scene.remove(pts); delete scene.userData.fogDensity; if (fog) fog.density = fog0; },
  };
}
