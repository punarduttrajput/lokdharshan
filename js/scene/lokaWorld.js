// Loka yatra: a walkable 3D world for one realm. A path of lamps winds through the world past its
// stations (gates, rivers, courts, devatas, wonders). The camera walks from one to the next, and a
// devata met on the way gathers out of particles of light and resolves into its statue.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { post, SHADER_OUT } from './post.js';
import { createAir } from './air.js';
import { createWater } from './water.js';
import { sampleSoon, loadImage, emblemImage } from './particles.js';
import { devataById } from '../data/devatas.js';
import { NARAKAS } from '../data/worlds.js';
import { emblem as emblemSvg } from '../art/emblems.js';
import { createReal } from './realWorlds.js';
import { createYatri } from './yatri.js';
import { createBirth } from './birth.js';
import { createWeather } from './weather.js';
import { createWaterfall } from './waterfall.js';
import { createSound } from './sound.js';
import { gfxChoice, gfxLow, gfxLite, gfxPR, gfxPhone, frameGate, fitFor, saveFit } from './gfx.js';
import { steadyLights, createWarm } from './warm.js';
import { t } from '../i18n/index.js';
import { ICON } from './icons.js';
import { createWorldMap } from './worldMap.js';
import { createCull } from './cull.js';
import { embody, bodyMaterial } from './dressing.js';
import { createWildlife } from './wildlife.js';
import { createButterflies } from './butterflies.js';
import { createVehicles } from './vehicles.js';

// ---- small helpers ----
const C = (h) => new THREE.Color(h);
// story stations and the statue that tells each one (img/devatas/art/<id>.webp; prompts in devata-image-prompts.md)
const STORY_FIGURES = [[/churning/i, 'mohini'], [/rahu/i, 'rahu'], [/three steps/i, 'vamana'], [/tripura/i, 'tripurantaka'],
  [/kaliya/i, 'kaliya-krishna'], [/sarama/i, 'sarama'], [/ulupi/i, 'ulupi'], [/narada/i, 'narada'], [/balarama/i, 'balarama'],
  [/would not move/i, 'dhruva'], [/vaikuntha/i, 'jaya-vijaya'], [/madhuvana/i, 'dhruva'], [/gaurikund/i, 'parvati'], [/race round/i, 'ganesha'],
  [/bhrigu/i, 'bhrigu'], [/ganga meets/i, 'ganga']];
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) { const X = Math.floor(x), Z = Math.floor(z), u = x - X, v = z - Z, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(X, Z) * (1 - a) + hash(X + 1, Z) * a) * (1 - b) + (hash(X, Z + 1) * (1 - a) + hash(X + 1, Z + 1) * a) * b; }
const fbm = (x, z) => { let s = 0, amp = 0.5, f = 1; for (let i = 0; i < 5; i++) { s += amp * vnoise(x * f + i * 7.3, z * f - i * 3.1); amp *= 0.5; f *= 2.07; } return s; };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const GLSL_NOISE = `float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a*vn(p); p = mat2(1.6,1.2,-1.2,1.6)*p + 3.1; a *= .5; } return s; }`;
// how fast the yatri goes, in world units a second (a person of 1.7 m stands 2.55 units tall: 1.5 units to the metre)
const PACE = { walk: 2.6, fight: 5, run: 9.4, far: 10.5 };
const canvasTex = (size, draw) => { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

// the walking camera: back and up from the yatri, the height it looks at, how far to the right of them it aims, and
// how far it stands off in a fight (an adventurer's framing, close over the shoulder)
export const CAM = { back: 9, up: 4.2, up0: 2.7, shoulder: 1.1, fight: 11.5 };
// the feet: the highest rise walked up as a step; the highest ledge the hands reach to climb; a jump's push and the
// pull of the earth (a jump rises about 1.45, onto a ruin's 1.2 plinth)
const STEP = 0.8, REACH = 2.8, JUMP = 8, GRAVITY = 22;
// weather: a life in Bhurloka has seasons (weather.js); reduceFlash() tells whether the player asked for less flashing
// relics: { found(i), onFind(i, ruin) } for the palm-leaf manuscripts the ruins keep (realWorlds.js ruins)
// finds: { found(id), onFind(item), onFollow(item), night() } for the things to be found (realWorlds.js finds)
// settled: onReady waits until the world has finished arriving and its quality is chosen (a life's veil hides both);
// bornNow: a birth is made ready behind the veil, and birth() plays it
export function mountLokaWorld(container, world, { onStation, onPit, onReady, onLeave, life, settled = false, bornNow = false, startAt = 0, nextPlace, mapMarks, mapPanel, onDiscover, finds = null, weather: wantWeather = false, reduceFlash = () => false, relics = null } = {}) {
  const T = world.theme, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.debug.checkShaderErrors = false; // (asking holds the page still until the shader is built)
  renderer.setPixelRatio(gfxPR()); // Graphics: Low draws no extra pixels, a phone at most 1.5 a pixel (gfx.js)
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // the picture says nothing to a screen reader; the buttons, the guide and the enemy panel beside it in the stage do
  renderer.domElement.setAttribute('aria-hidden', 'true'); container.appendChild(renderer.domElement);
  // a lost context (a GPU reset) is waited out; restored, three re-uploads everything, and the one-off shadow is redrawn
  renderer.domElement.addEventListener('webglcontextlost', (e) => e.preventDefault());
  renderer.domElement.addEventListener('webglcontextrestored', () => { renderer.shadowMap.needsUpdate = true; });
  const labels = new CSS2DRenderer(); labels.domElement.className = 'world-labels'; container.appendChild(labels.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(C(T.fog), T.fogD);
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 2000);
  camera.position.set(...world.start.pos);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...world.start.target);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.minDistance = 4; controls.maxDistance = 150;
  controls.maxPolarAngle = 1.47; controls.screenSpacePanning = false; controls.panSpeed = 0.6;

  const time = { value: 0 }, PR = { value: renderer.getPixelRatio() };
  const disposables = [];
  const own = (x) => { disposables.push(x); return x; };

  // ---- light (a naturalistic world brings its own sun, sky and shadows: see realEarth.js) ----
  if (!T.real) {
  scene.add(new THREE.HemisphereLight(C(T.sky[1]), C(T.ground[0]), 1.4));
  const sun = new THREE.DirectionalLight(C(T.accent).lerp(C('#ffffff'), 0.5), 1.1); sun.position.set(-40, 60, 30); scene.add(sun);

  // ---- sky: a gradient dome with drifting cloud and, where the world is open, stars ----
  const sky = new THREE.Mesh(own(new THREE.SphereGeometry(900, 48, 24)), own(new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTime: time, uZen: { value: C(T.sky[0]) }, uHor: { value: C(T.sky[1]) }, uStars: { value: T.stars }, uKind: { value: T.kind === 'naraka' ? 1 : 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uTime, uStars, uKind; uniform vec3 uZen, uHor; varying vec3 vD; ${GLSL_NOISE}
      void main(){
        float y = vD.y;
        vec3 c = mix(uHor, uZen, pow(clamp(y, 0., 1.), .45));
        vec2 q = vD.xz / (abs(y) + .25);
        float cl = fbm(q * 1.4 + vec2(uTime * .01, 0.));
        c = mix(c, uHor * 1.25, smoothstep(.45, .85, cl) * .45 * (1. - clamp(y * 1.5, 0., 1.)));
        // a burning band low on the horizon of the narakas
        c += uKind * vec3(.6, .12, .03) * exp(-y * y * 81.) * (.6 + .4 * fbm(vD.xz * 6. + uTime * .05));
        float s = hh(floor(vD.xy * 420.) + floor(vD.z * 420.)); float tw = .6 + .4 * sin(uTime * 2. + s * 80.);
        c += vec3(1.) * step(.9985, s) * uStars * tw * smoothstep(.0, .3, y);
        if (y < 0.) c = uHor;
        gl_FragColor = vec4(c, 1.);${SHADER_OUT}
      }` })));
  scene.add(sky);
  }

  // ---- ground: a plain ringed by mountains, with glowing veins (lava, gold, jewels or ripples) ----
  const ST = world.stations, centre = new THREE.Vector2(0, (ST[0].pos[1] + ST[ST.length - 1].pos[1]) / 2);
  const span = Math.abs(ST[0].pos[1] - ST[ST.length - 1].pos[1]) / 2 + 34;
  const real = T.real ? createReal({ renderer, scene, time, own, centre, span, T, world, camera }) : null;
  const tickers = new Set(); // things that play over the world each frame (a birth, a waterfall): the loop below calls them
  const heightAt = real ? real.height : (x, z) => {
    const d = Math.hypot(x - centre.x, (z - centre.y) * 0.75);
    const ridge = 1 - Math.abs(fbm(x * 0.018, z * 0.018) * 2 - 1);
    return (ridge * ridge * 1.3 + fbm(x * 0.05, z * 0.05) * 0.4) * T.relief * smooth(span, span + 70, d) + (fbm(x * 0.08, z * 0.08) - 0.5) * (T.kind === 'heaven' ? 1.4 : 0.5);
  };
  const lightPos = ST.slice(0, 12).map((s) => new THREE.Vector3(s.pos[0], 0, s.pos[1])), lightCol = ST.slice(0, 12).map((s) => C(s.color || T.accent));
  while (lightPos.length < 12) { lightPos.push(new THREE.Vector3(0, -999, 0)); lightCol.push(C('#000')); }
  if (!real) {
    const g = own(new THREE.PlaneGeometry(700, 700, 220, 220)); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const ground = new THREE.Mesh(g, own(new THREE.ShaderMaterial({
      uniforms: { uTime: time, uBase: { value: C(T.ground[0]) }, uVein: { value: C(T.ground[1]) }, uVeinAmt: { value: T.vein }, uFog: { value: C(T.fog) }, uFogD: { value: T.fogD },
        uKind: { value: { naraka: 0, cavern: 1, earth: 2, heaven: 3, ocean: 4 }[T.kind] }, uLP: { value: lightPos }, uLC: { value: lightCol } },
      vertexShader: 'varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uTime, uVeinAmt, uFogD, uKind; uniform vec3 uBase, uVein, uFog; uniform vec3 uLP[12]; uniform vec3 uLC[12];
        varying vec3 vW; varying vec3 vN; ${GLSL_NOISE}
        void main(){
          vec2 p = vW.xz;
          float n = fbm(p * .07), shade = .45 + .55 * clamp(dot(normalize(vN), normalize(vec3(-.5, .9, .35))), 0., 1.);
          vec3 c = uBase * (.55 + .9 * n) * shade;
          if (uKind == 4.) { // water: moving ripples
            float r = fbm(p * .09 + vec2(uTime * .05, uTime * .03)) + fbm(p * .2 - uTime * .04) * .5;
            c = uBase * (.6 + .5 * r); c += uVein * pow(smoothstep(.55, 1.1, r), 3.) * uVeinAmt;
          } else if (uKind == 3.) { // cloud floor: soft billows lit from above
            float b = fbm(p * .045 + uTime * .006) ; c = mix(uBase * .8, uVein * .5, smoothstep(.4, .95, b)) * (.7 + .3 * shade);
          } else {
            float ridge = 1. - abs(fbm(p * .045 + 9.) * 2. - 1.);
            float pulse = .65 + .35 * sin(uTime * (uKind == 0. ? 1.1 : .5) + p.x * .07 + p.y * .05);
            float vein = pow(max(ridge, 0.), uKind == 1. ? 34. : 30.) * uVeinAmt * pulse;
            if (uKind == 1.) vein += step(.995, hh(floor(p * 2.3))) * uVeinAmt * (.5 + .5 * sin(uTime * 2. + hh(floor(p * 2.3)) * 50.)); // jewels in the rock
            c += uVein * vein * 1.6;
          }
          // pools of light around every station
          for (int i = 0; i < 12; i++) { float d = length(p - uLP[i].xz); c += uLC[i] * exp(-d * d / 50.) * .22; }
          float f = 1. - exp(-pow(length(vW - cameraPosition) * uFogD, 2.));
          gl_FragColor = vec4(mix(c, uFog, f), 1.);${SHADER_OUT}
        }` })));
    scene.add(ground);
  }

  // ---- shared sprites: a soft glow and a round point ----
  const glowTex = own(canvasTex(128, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); }));
  const glow = (color, size, opacity = 1) => { const s = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glowTex, color: C(color), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); s.scale.setScalar(size); return s; };
  // a point cloud whose points flicker and drift: used for motes, lamps, embers and swarms
  const pointsMat = (rise = 0, height = 30) => own(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    uniforms: { uTime: time, uPR: PR, uRise: { value: rise }, uH: { value: height } },
    vertexShader: `uniform float uTime, uPR, uRise, uH; attribute float aSize, aSeed; varying vec3 vC; varying float vA;
      void main(){
        vec3 p = position;
        p.y = uRise != 0. ? mod(p.y + uTime * uRise * (.4 + aSeed), uH) : p.y + sin(uTime * .8 + aSeed * 40.) * .25;
        p.x += sin(uTime * .5 + aSeed * 30.) * .35; p.z += cos(uTime * .4 + aSeed * 20.) * .35;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        float fl = .65 + .35 * sin(uTime * (2. + aSeed * 3.) + aSeed * 90.);
        vA = fl * (uRise != 0. ? smoothstep(0., 3., p.y) * smoothstep(uH, uH * .6, p.y) : 1.) * exp(-length(mv.xyz) * .006);
        vC = color; gl_PointSize = aSize * uPR * (60. / -mv.z); gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - .5); float a = (smoothstep(.5, .0, d) * .6 + smoothstep(.15, .0, d)) * vA; gl_FragColor = vec4(vC * a, a);${SHADER_OUT}}` }));
  const cloud = (n, fill, mat) => {
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), seed = new Float32Array(n), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const r = fill(i, c); pos.set(r.p, i * 3); col.set([c.r, c.g, c.b], i * 3); size[i] = r.s; seed[i] = Math.random(); }
    const g = own(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; return pts;
  };

  // ---- drifting motes over the whole world (embers in the narakas, light elsewhere; none in Bhurloka, whose air
  // carries only its rain and snow: weather.js) ----
  if (world.id !== 'bhur') scene.add(cloud(T.kind === 'naraka' ? 2600 : real ? 260 : 1600, (i, c) => { c.set(T.motes).multiplyScalar(0.6 + Math.random() * 0.8); return { p: [(Math.random() - 0.5) * 180, Math.random() * 40, centre.y + (Math.random() - 0.5) * (span * 2 + 60)], s: 0.8 + Math.random() * 1.8 }; }, pointsMat(T.rise * 1.2, 40)));

  // ---- the path of lamps that links the stations ----
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, ST[0].pos[1] + 30), ...ST.map((s) => new THREE.Vector3((s.foot || s.pos)[0], 0, (s.foot || s.pos)[1]))], false, 'centripetal');
  {
    const L = curve.getLength(), n = Math.floor(L / 2.2);
    scene.add(cloud(n * 2, (i, c) => {
      const t = Math.floor(i / 2) / n, p = curve.getPointAt(t), tan = curve.getTangentAt(t), side = i % 2 ? 1 : -1;
      c.set(T.path); return { p: [p.x + tan.z * side * 1.6, heightAt(p.x, p.z) + 0.35, p.z - tan.x * side * 1.6], s: 3.4 };
    }, pointsMat(0)));
  }
  real?.build(curve, ST.map((s) => s.pos));

  // ---- materials for built things ----
  const stone = real ? real.stone : own(new THREE.MeshStandardMaterial({ color: C(T.kind === 'heaven' ? '#e8dcc0' : T.kind === 'naraka' ? '#2c1a18' : '#3a3046'), roughness: 0.75, metalness: 0.15 }));
  const trimFor = (color, k = 1.6) => own(new THREE.MeshStandardMaterial({ color: C(color), emissive: C(color), emissiveIntensity: k, roughness: 0.4 }));
  const box = (w, h, d, m) => new THREE.Mesh(own(new THREE.BoxGeometry(w, h, d)), m);
  const cyl = (rt, rb, h, m, seg = 24) => new THREE.Mesh(own(new THREE.CylinderGeometry(rt, rb, h, seg)), m);

  const pickables = [], stations = [], labelEls = [];
  const statues = [];
  // a statue belongs to a station however deep it stands inside it (the Dikpalas each sit in a shrine of their own)
  const within = (o, g) => { for (; o; o = o.parent) if (o === g) return true; return false; };
  const yawAbove = (o) => { let y = 0; for (o = o.parent; o; o = o.parent) y += o.rotation.y; return y; };
  const label = (text, sa, cls, onClick) => {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'world-label ' + (cls || ''); el.innerHTML = text + (sa ? `<small>${sa}</small>` : '');
    if (onClick) el.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
    labelEls.push(el); return new CSS2DObject(el);
  };

  // ---- station builders ----
  const B = {
    gate(s, g) {
      const trim = trimFor(s.color);
      for (const x of [-5, 5]) { const p = box(1.5, 10, 1.5, stone); p.position.set(x, 5, 0); g.add(p); const t = box(1.62, 0.25, 1.62, trim); t.position.set(x, 8.6, 0); g.add(t);
        const f = new THREE.Mesh(own(new THREE.ConeGeometry(0.9, 2.2, 4)), stone); f.position.set(x, 12.1, 0); f.rotation.y = Math.PI / 4; g.add(f); }
      const l = box(13, 1.4, 2, stone); l.position.y = 10.7; g.add(l);
      const lt = box(13.1, 0.22, 2.1, trim); lt.position.y = 10; g.add(lt);
      const arch = new THREE.Mesh(own(new THREE.TorusGeometry(4.3, 0.22, 8, 40, Math.PI)), trim); arch.position.y = 5.2; g.add(arch);
      const portal = glow(s.color, 11, 0.55); portal.position.y = 5; g.add(portal);
      for (const x of [-5, 5]) { const f = glow(s.color, 3.5); f.position.set(x, 13.6, 0); g.add(f); }
      return { look: 6.5, dist: 27, height: 2 };
    },
    river(s, g) {
      const geo = own(new THREE.PlaneGeometry(260, 8, 260, 6)); geo.rotateX(-Math.PI / 2);
      const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.sin(p.getX(i) * 0.05) * 6);
      const water = new THREE.Mesh(geo, own(new THREE.ShaderMaterial({ fog: false, uniforms: { uTime: time, uC: { value: C(s.color) } },
        vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `uniform float uTime; uniform vec3 uC; varying vec2 vU; varying vec3 vW; ${GLSL_NOISE}
          void main(){ float f = fbm(vec2(vU.x * 60. - uTime * .9, vU.y * 4.)); float e = smoothstep(0., .25, vU.y) * smoothstep(1., .75, vU.y);
            vec3 c = mix(uC * .12, uC * 1.4, pow(max(f, 0.), 2.2)) * e + uC * .05; float fog = exp(-length(vW - cameraPosition) * .008); gl_FragColor = vec4(c * fog, 1.);${SHADER_OUT}}` })));
      water.position.y = 0.25; g.add(water);
      // a narrow stone bridge with lamp posts
      const deck = box(3, 0.5, 13, stone); deck.position.y = 1.1; g.add(deck);
      const trim = trimFor('#ffb070', 1.2);
      for (const x of [-1.4, 1.4]) for (const z of [-6, 0, 6]) { const post = box(0.3, 1.6, 0.3, stone); post.position.set(x, 2, z); g.add(post); const lamp = glow('#ffb070', 1.8); lamp.position.set(x, 3, z); g.add(lamp); }
      const rail = box(0.12, 0.12, 13, trim); rail.position.set(-1.4, 2.6, 0); g.add(rail); const rail2 = rail.clone(); rail2.position.x = 1.4; g.add(rail2);
      return { look: 2, dist: 17, height: 6, side: 0.9 };
    },
    devata(s, g) {
      const trim = trimFor(s.color, 1.2);
      if (s.ring) { // a circle of guardians on low pedestals, appearing one after another
        const base = cyl(10.5, 11, 0.5, stone, 64); base.position.y = 0.25; g.add(base);
        const r1 = new THREE.Mesh(own(new THREE.TorusGeometry(10.6, 0.08, 6, 96)), trim); r1.rotation.x = Math.PI / 2; r1.position.y = 0.52; g.add(r1);
        s.ring.forEach((id, k) => {
          const a = Math.PI + (k / s.ring.length) * Math.PI * 2, ped = cyl(1.3, 1.5, 0.8, stone, 24); ped.position.set(Math.sin(a) * 7.5, 0.9, Math.cos(a) * 7.5); g.add(ped);
          const holder = new THREE.Group(); holder.position.set(ped.position.x, 1.3, ped.position.z); g.add(holder);
          const d = devataById(id); statues.push(makeStatue({ ...s, devata: id, color: d?.glow || s.color }, holder, { H: 5.2, maxH: 200, delay: k * 0.45 }));
        });
        const c = glow(s.color, 9, 0.5); c.position.y = 3; g.add(c);
        return { look: 2.5, dist: 25, height: 7 };
      }
      const d1 = cyl(4.4, 5, 0.9, stone, 40); d1.position.y = 0.45; g.add(d1);
      const d2 = cyl(3.4, 3.8, 0.7, stone, 40); d2.position.y = 1.25; g.add(d2);
      const r1 = new THREE.Mesh(own(new THREE.TorusGeometry(3.6, 0.07, 6, 64)), trim); r1.rotation.x = Math.PI / 2; r1.position.y = 1.62; g.add(r1);
      if (s.court) {
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.26; if (Math.abs(Math.sin(a)) < 0.3 && Math.cos(a) > 0) continue; // open toward the visitor
          const p = cyl(0.55, 0.65, 11, stone, 12); p.position.set(Math.sin(a) * 11, 5.5, Math.cos(a) * 11); g.add(p);
          const cap = box(1.6, 0.6, 1.6, stone); cap.position.set(p.position.x, 11.3, p.position.z); g.add(cap);
          const fl = glow('#ff9a4a', 2.6); fl.position.set(p.position.x, 12.4, p.position.z); g.add(fl); }
        const ring = new THREE.Mesh(own(new THREE.TorusGeometry(11, 0.35, 8, 80)), stone); ring.rotation.x = Math.PI / 2; ring.position.y = 11.9; g.add(ring);
        const ringT = new THREE.Mesh(own(new THREE.TorusGeometry(11, 0.08, 6, 120)), trim); ringT.rotation.x = Math.PI / 2; ringT.position.y = 11.5; g.add(ringT);
      }
      const halo = glow(s.color, 12, 0.18); halo.position.set(0, 6.5, -2.5); g.add(halo);
      const holder = new THREE.Group(); holder.position.y = 1.6; g.add(holder);
      statues.push(makeStatue(s, holder));
      return { look: 5.4, dist: 15.5, height: 1.2 };
    },
    record(s, g) {
      const desk = box(4, 2.2, 2.4, stone); desk.position.y = 1.1; g.add(desk);
      const pageM = trimFor(s.color, 1.3);
      for (const sd of [-1, 1]) { const pg = box(1.7, 0.08, 2.2, pageM); pg.position.set(sd * 0.88, 2.42, 0); pg.rotation.z = -sd * 0.12; g.add(pg); }
      const sh = glow(s.color, 6, 0.6); sh.position.y = 3; g.add(sh);
      // Chitragupta at his ledger, seated behind the desk
      if (/chitragupta/i.test(s.title)) { const holder = new THREE.Group(); holder.position.set(0, 0.4, -2.2); g.add(holder);
        statues.push(makeStatue({ ...s, image: 'img/devatas/art/chitragupta.webp', optional: true }, holder, { H: 5.6 })); }
      // the record rising off the pages as motes of script
      g.add(cloud(260, (i, c) => { c.set(s.color); return { p: [(Math.random() - 0.5) * 3, Math.random() * 14, (Math.random() - 0.5) * 2], s: 0.7 + Math.random() }; }, pointsMat(0.9, 14)));
      // tall shelves of record behind
      for (let i = -2; i <= 2; i++) { const sh2 = box(1.8, 6 + Math.abs(i) * -0.8, 0.9, stone); sh2.position.set(i * 2.1, 3, -4); g.add(sh2);
        for (let k = 0; k < 4; k++) { const b = box(1.5, 0.12, 0.92, trimFor(s.color, 0.6)); b.position.set(i * 2.1, 1 + k * 1.3, -3.98); g.add(b); } }
      return { look: 3, dist: 13, height: 3 };
    },
    ancestors(s, g) {
      const altar = cyl(1.6, 2, 1.4, stone, 8); altar.position.y = 0.7; g.add(altar);
      const fl = glow('#ffd28a', 3.5); fl.position.y = 2.2; g.add(fl);
      g.add(cloud(160, (i, c) => { const a = Math.random() * 6.283, r = 3 + Math.random() * 10; c.set(Math.random() < 0.6 ? s.color : '#ffd28a'); return { p: [Math.cos(a) * r, 2.5 + Math.random() * 12, Math.sin(a) * r], s: 5 + Math.random() * 4 }; }, pointsMat(0)));
      // floating lamps, one for each line of forefathers
      for (let k = 0; k < 28; k++) { const a = (k / 28) * 6.283 + Math.random() * 0.2, r = 4 + (k % 4) * 2.4, y = 3 + Math.random() * 8;
        const lamp = glow(k % 3 ? '#ffcf86' : s.color, 1.6 + Math.random() * 0.8, 0.95); lamp.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.add(lamp); floaters.push([lamp, y]); }
      const mist = glow(s.color, 26, 0.18); mist.position.y = 6; g.add(mist);
      return { look: 6, dist: 19, height: 2 };
    },
    narakas(s, g) {
      const swirl = own(canvasTex(256, (c, n) => { const r = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.35)'); r.addColorStop(0.9, 'rgba(255,255,255,.05)'); r.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = r; c.fillRect(0, 0, n, n);
        c.globalCompositeOperation = 'destination-out'; c.lineWidth = 7; for (let k = 0; k < 5; k++) { c.beginPath(); for (let a = 0; a < 9; a += 0.05) { const rr = a * 13; c.lineTo(n / 2 + Math.cos(a + k * 1.26) * rr, n / 2 + Math.sin(a + k * 1.26) * rr); } c.strokeStyle = 'rgba(0,0,0,.55)'; c.stroke(); } }));
      const R = 17, rim = stone;
      NARAKAS.forEach((nk, i) => {
        const a = (i / NARAKAS.length) * Math.PI * 2 + Math.PI, x = Math.sin(a) * R, z = Math.cos(a) * R;
        const col = C(i < 2 ? '#8a5cff' : i === 13 ? '#ff2d1a' : new THREE.Color().setHSL(0.015 + (i % 5) * 0.012, 1, 0.5).getStyle());
        const pit = new THREE.Group(); pit.position.set(x, 0, z); g.add(pit);
        const ring = new THREE.Mesh(own(new THREE.TorusGeometry(1.75, 0.38, 8, 28)), rim); ring.rotation.x = Math.PI / 2; ring.position.y = 0.15; pit.add(ring);
        const disk = new THREE.Mesh(own(new THREE.CircleGeometry(1.7, 32)), own(new THREE.MeshBasicMaterial({ map: swirl, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
        disk.rotation.x = -Math.PI / 2; disk.position.y = 0.2; disk.userData = { pit: i }; pit.add(disk); pickables.push(disk);
        const hit = new THREE.Mesh(own(new THREE.CylinderGeometry(2, 2, 3, 12)), own(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))); hit.position.y = 1.5; hit.userData = { pit: i }; pit.add(hit); pickables.push(hit);
        const up = glow(col.getStyle(), 4.5, 0.75); up.position.y = 1.6; pit.add(up);
        const lb = label(`${i + 1}. ${nk.name}`, '', 'minor pit-label', () => pickPit(i)); lb.position.set(0, 3.6, 0); pit.add(lb);
        pits.push({ group: pit, disk, glow: up, x, z, world: null });
      });
      // a black pillar in the middle carrying Yama's flame
      const ob = cyl(0.8, 1.5, 14, stone, 6); ob.position.y = 7; g.add(ob);
      const top = glow('#ff6a2a', 7); top.position.y = 14.5; g.add(top);
      g.add(cloud(500, (i, c) => { const a = Math.random() * 6.283, r = R + (Math.random() - 0.5) * 3; c.set(Math.random() < 0.5 ? '#ff5a1f' : '#ffb070'); return { p: [Math.cos(a) * r, Math.random() * 16, Math.sin(a) * r], s: 1 + Math.random() * 1.6 }; }, pointsMat(1.4, 16)));
      return { look: 0, dist: 36, height: 24 };
    },
    light(s, g) {
      const col = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { uTime: time, uC: { value: C(s.color) } },
        vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `uniform float uTime; uniform vec3 uC; varying vec2 vU; ${GLSL_NOISE}
          void main(){ float s = fbm(vec2(vU.x * 8., vU.y * 3. - uTime * .3)); float a = (1. - vU.y) * (.35 + .65 * s) * .8; gl_FragColor = vec4(uC * a, a);${SHADER_OUT}}` }));
      const beam = new THREE.Mesh(own(new THREE.CylinderGeometry(2.2, 4.5, 70, 40, 1, true)), col); beam.position.y = 35; g.add(beam);
      const core = glow(s.color, 16, 0.9); core.position.y = 3; g.add(core);
      const ring = new THREE.Mesh(own(new THREE.RingGeometry(4.6, 5.2, 64)), own(new THREE.MeshBasicMaterial({ color: C(s.color), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.3; g.add(ring);
      // light falling like petals
      g.add(cloud(400, (i, c) => { const a = Math.random() * 6.283, r = Math.random() * 6; c.set(s.color); return { p: [Math.cos(a) * r, Math.random() * 30, Math.sin(a) * r], s: 1 + Math.random() * 1.5 }; }, pointsMat(-1.1, 30)));
      return { look: 6, dist: 18, height: 2 };
    },
    beings(s, g) {
      // the beings of the world as a slow ring of lights circling a central flame
      const orb = glow(s.color, 7); orb.position.y = 5; g.add(orb);
      const swarm = cloud(420, (i, c) => { const a = Math.random() * 6.283, r = 3 + Math.random() * 6; c.set(s.color).lerp(C('#ffffff'), Math.random() * 0.5); return { p: [Math.cos(a) * r, 1.5 + Math.random() * 9, Math.sin(a) * r], s: 1.2 + Math.random() * 2 }; }, pointsMat(0));
      g.add(swarm); spinners.push([swarm, 0.12]);
      const base = cyl(2.4, 3, 0.6, stone, 32); base.position.y = 0.3; g.add(base);
      return { look: 5, dist: 18, height: 2 };
    },
    landmark(s, g) {
      const trim = trimFor(s.color, 1.4), v = s.variant % 3;
      if (v === 0) { // a floating crystal over a stepped plinth
        const c = new THREE.Mesh(own(new THREE.OctahedronGeometry(2.6, 0)), own(new THREE.MeshStandardMaterial({ color: C(s.color), emissive: C(s.color), emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.3, flatShading: true })));
        c.scale.set(1, 1.8, 1); c.position.y = 8; g.add(c); spinners.push([c, 0.3]); floaters.push([c, 8]);
        for (let k = 0; k < 3; k++) { const st = box(7 - k * 2, 0.6, 7 - k * 2, stone); st.position.y = 0.3 + k * 0.6; g.add(st); }
        const gl = glow(s.color, 12, 0.5); gl.position.y = 8; g.add(gl);
      } else if (v === 1) { // a tall shikhara with a glowing finial
        const t = cyl(0.6, 3.4, 14, stone, 8); t.position.y = 7; g.add(t);
        for (let k = 0; k < 6; k++) { const band = new THREE.Mesh(own(new THREE.TorusGeometry(3.2 - k * 0.45, 0.09, 6, 32)), trim); band.rotation.x = Math.PI / 2; band.position.y = 1.5 + k * 2; g.add(band); }
        const fin = glow(s.color, 6); fin.position.y = 14.8; g.add(fin);
      } else { // a great tree of light
        const trunk = cyl(0.5, 0.9, 7, stone, 10); trunk.position.y = 3.5; g.add(trunk);
        g.add(cloud(700, (i, c) => { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = 5 * Math.cbrt(Math.random()), q = Math.sqrt(1 - u * u); c.set(s.color).lerp(C('#ffffff'), Math.random() * 0.3); return { p: [Math.cos(a) * q * r, 9 + u * r * 0.7, Math.sin(a) * q * r], s: 2.6 + Math.random() * 3 }; }, pointsMat(0)));
        const crown = glow(s.color, 13, 0.4); crown.position.y = 9; g.add(crown);
      }
      return { look: 6, dist: 19, height: 2 };
    },
    story(s, g) {
      const stele = box(3.4, 6, 0.8, stone); stele.position.y = 3; g.add(stele);
      const ins = box(2.6, 4.2, 0.1, trimFor(s.color, 0.9)); ins.position.set(0, 3.3, 0.42); g.add(ins);
      const top = new THREE.Mesh(own(new THREE.ConeGeometry(2.1, 1.4, 4)), stone); top.position.y = 6.7; top.rotation.y = Math.PI / 4; top.scale.z = 0.35; g.add(top);
      const gl = glow(s.color, 8, 0.45); gl.position.set(0, 3.3, 1); g.add(gl);
      // the story's own figure stands before the stele, once its statue art exists
      const fig = STORY_FIGURES.find(([re]) => re.test(s.title))?.[1];
      if (fig) { const ped = cyl(1.2, 1.4, 0.6, stone, 24); ped.position.set(0, 0.3, 2.4); g.add(ped);
        const holder = new THREE.Group(); holder.position.set(0, 0.6, 2.4); g.add(holder);
        statues.push(makeStatue({ ...s, image: `img/devatas/art/${fig}.webp`, optional: true }, holder, { H: 5.4 })); }
      return { look: 3.5, dist: 13, height: 1.5 };
    },
  };
  const pits = [], spinners = [], floaters = [];

  // A statue met in the world: particles sampled from its image gather on approach, then the statue appears.
  function makeStatue(s, holder, { H = 7.2, maxH = 340, delay = 0 } = {}) {
    const d = devataById(s.devata), k = H / 2.6;
    const st = { s, holder, ready: false, start: -1, points: null, plane: null, U: null, delay };
    (async () => {
      let img = null, used = null, emb = false;
      // a story figure brings its own image (s.image); `optional` ones stay away until their art exists
      const src = s.image || d?.image;
      if (src) { try { img = await loadImage(src); used = src; } catch { img = null; } }
      if (!img && s.optional) return;
      if (!img) { img = await emblemImage(emblemSvg(d?.emblem || 'lotus'), s.color); emb = true; }
      if (disposed) return;
      const S = await sampleSoon(img, { emblem: emb, step: emb ? 2 : 1, tint: s.color, maxH }); // (one statue at a time: particles.js)
      if (disposed) return;
      const n = S.count, start = new Float32Array(n * 3), seed = new Float32Array(n);
      for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = 2.4 + Math.random() * 2.6, q = Math.sqrt(1 - u * u); start.set([r * q * Math.cos(a), r * u * 0.9 + 0.6, r * q * Math.sin(a)], i * 3); seed[i] = Math.random(); }
      // the points that stay on the statue as sparkles (seed < .085, as the shader has it) go first, so once the
      // reveal is over only they are drawn
      let stay = 0;
      for (let i = 0; i < n; i++) if (seed[i] < 0.085) {
        for (const [A, w] of [[S.pos, 3], [S.col, 3], [S.size, 1], [start, 3], [seed, 1]]) for (let c = 0; c < w; c++) { const x = A[stay * w + c]; A[stay * w + c] = A[i * w + c]; A[i * w + c] = x; }
        stay++;
      }
      const geo = own(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.BufferAttribute(S.pos, 3)); geo.setAttribute('aStart', new THREE.BufferAttribute(start, 3));
      geo.setAttribute('aColor', new THREE.BufferAttribute(S.col, 3)); geo.setAttribute('aSize', new THREE.BufferAttribute(S.size, 1)); geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
      const U = { uTime: time, uForm: { value: 0 }, uReveal: { value: 0 }, uPR: PR, uScale: { value: 1 }, uK: { value: k } };
      const mat = own(new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `uniform float uTime, uForm, uReveal, uPR, uScale, uK; attribute vec3 aStart, aColor; attribute float aSize, aSeed; varying vec3 vC; varying float vA;
          void main(){
            float t = clamp(uForm * 1.7 - aSeed * .7, 0., 1.); t = t*t*(3.-2.*t);
            vec3 p = mix(aStart, position, t);
            p += vec3(sin(uTime*1.3 + aSeed*40.), cos(uTime*1.1 + aSeed*31.), sin(uTime*.9 + aSeed*17.)) * mix(.12, .006, t);
            float sw = (1. - t) * 2.2; p.xz = mat2(cos(sw), -sin(sw), sin(sw), cos(sw)) * p.xz;
            float stay = step(aSeed, .085), rv = uReveal * uReveal * (3. - 2. * uReveal);
            vec2 o = normalize(p.xy + .0001);
            p += (1. - stay) * rv * (vec3(o * (.35 + aSeed * 1.4), 0.) + vec3(0., .5 + aSeed * .8, 0.));
            vec4 mv = modelViewMatrix * vec4(p, 1.);
            float tw = pow(.5 + .5 * sin(uTime * 1.6 + aSeed * 900.), 10.);
            gl_PointSize = aSize * uPR * uScale * uK * (10. / -mv.z) * mix(1., mix(.6, .5 + tw * 1.8, stay), rv);
            gl_Position = projectionMatrix * mv;
            vC = mix(vec3(1., .78, .45), aColor, t); vA = mix(.8, 1., t);
            vC = mix(vC, vec3(1., .93, .75), rv * stay); vA *= mix(1., mix(1. - rv, .15 + tw * .85, stay), rv);
          }`,
        fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - .5); float a = (smoothstep(.28, .0, d) + smoothstep(.5, .1, d) * .2) * vA; gl_FragColor = vec4(vC * a, a);${SHADER_OUT}}` }));
      // culled with the rest of the scene: a sphere round everything the shader can move a point to (the gathering
      // cloud, the swirl, the drift of the reveal), in the figure's own units
      const pts = new THREE.Points(geo, mat); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 7.5);
      const fig = new THREE.Group(); fig.scale.setScalar(k); fig.position.y = S.hU * k / 2; holder.add(fig); fig.add(pts);
      if (!emb) {
        const tex = own(new THREE.TextureLoader().load(used)); tex.colorSpace = THREE.SRGBColorSpace;
        // (tone mapped like everything else: drawn through the composer it always was, drawn straight it must be too)
        // (given a body, so it has sides and a back as one walks round it: dressing.js)
        const deep = 0.3, body = embody(img, S.wU, S.hU, { depth: deep, across: gfxLite() ? 44 : 72 });
        st.body = ['back', 'front'].map((k) => { const m = new THREE.Mesh(own(body[k]), own(bodyMaterial(tex, k === 'back'))); m.renderOrder = 2; m.visible = false; fig.add(m); return m; });
        pts.renderOrder = 3; { const a = geo.attributes.position; for (let i = 0; i < stay; i++) a.setZ(i, body.at(a.getX(i), a.getY(i)) + 0.02); a.needsUpdate = true; } // (the sparkles left on it lie on its surface)
      }
      Object.assign(st, { ready: true, points: pts, U, fig, emb, stay });
      if (st.wantStart) st.start = clock.getElapsedTime() + st.delay;
    })().catch((e) => console.error(e));
    return st;
  }

  // ---- place the stations ----
  ST.forEach((s, i) => {
    const g = new THREE.Group(); g.position.set(s.pos[0], heightAt(s.pos[0], s.pos[1]) * (real ? 1 : 0.2), s.pos[1]);
    // face the station toward the approaching path
    // (one that stands above the path looks the way its climb comes up, with Meru beyond: Shiva's on Kailasa)
    const prev = s.face ? s.face : s.foot ? [0, 0] : i ? ST[i - 1].foot || ST[i - 1].pos : [s.pos[0], s.pos[1] + 30];
    if (s.kind !== 'river' && s.kind !== 'narakas') g.rotation.y = Math.atan2(prev[0] - s.pos[0], prev[1] - s.pos[1]);
    // a naturalistic world may build the station itself, and place its devatas with the shared statue maker
    const view = real?.station(s, g, { statue: (def, holder, opts) => statues.push(makeStatue(def, holder, opts)) }) || (B[s.kind] || B.landmark)(s, g);
    // in sunlight, solid stonework casts and catches shadows
    if (real) g.traverse((o) => { if (o.isMesh && !o.material.transparent && o.material.isMeshStandardMaterial) { o.castShadow = true; o.receiveShadow = true; } });
    const hit = new THREE.Mesh(own(new THREE.CylinderGeometry(5, 5, 12, 10)), own(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })));
    hit.position.y = 6 + (view.base || 0); hit.userData = { station: i }; if (s.kind !== 'narakas' && s.kind !== 'river') { g.add(hit); pickables.push(hit); }
    // a place's name floats above it; clicking it walks there (freely walking, the yatri sets off on foot)
    const lb = label(s.title.length > 34 ? s.title.slice(0, 32) + '…' : s.title, s.sa, 'station-label', () => go(i));
    if (world.id === 'bhur' && s.id === 'arrive') lb.visible = false; lb.position.set(0, s.kind === 'narakas' ? 18 : s.kind === 'light' ? 13 : 15 + (view.base || 0), 0); g.add(lb); // (base: how far the scene stands over the land under it: at sea)
    // each station carries its own light so its stonework reads against the dark (at most eight lights in all)
    if (i < 8 && !real) { const pl = new THREE.PointLight(C(s.color || T.accent), 60, 45, 1.6); pl.position.set(0, (view.look || 4) + 3, 6); g.add(pl); }
    scene.add(g); stations.push({ s, g, view, label: lb });
  });

  // ---- free walking (naturalistic worlds): the visitor steers a yatri; a station opens when the yatri reaches it ----
  const free = !!real;
  let joyEnd = null; // lets go of the thumb-stick (the window losing focus mid-press)
  const Y = free ? (() => {
    const y = createYatri(own), lamp = glow('#ffcf7a', 0.9); y.flame.add(lamp);
    // where each station can be stood beside: its solid core (walked around) and the ring at which it opens
    const R0 = { gate: 0, river: 0, devata: 5.4, record: 3, ancestors: 2.5, narakas: 0, light: 0, beings: 3.4, landmark: 7, story: 2.4 };
    const spots = stations.map((st) => { const r = st.view.r ?? (st.s.ring ? 11.6 : R0[st.s.kind] ?? 3); return { x: st.g.position.x, z: st.g.position.z, r, yard: st.view.yard, open: st.s.kind === 'narakas' && pits.length ? Math.max(...pits.map((p) => Math.hypot(p.x, p.z))) + 6 : st.view.open ?? r + 9.5 }; }); // (a wide scene sets its own ring) // the narakas stay open all round their ring of pits
    // the path sampled finely, and where along it each station lies: a walk to a station follows the path
    const trail = curve.getSpacedPoints(Math.max(480, Math.round(curve.getLength() / 1.5))).map((p) => [p.x, p.z]); // a point every metre and a half
    const nearestOnTrail = (x, z) => { let b = 0, m = 1e9; trail.forEach(([px, pz], k) => { const q = (x - px) ** 2 + (z - pz) ** 2; if (q < m) { m = q; b = k; } }); return b; };
    spots.forEach((s) => { s.at = nearestOnTrail(s.x, s.z); });
    // the yatri starts at the first place (the way in), on the side the path comes from, so it greets them; coming
    // back to a world part-walked, they start instead at the last place they reached, on the path just before it
    const si = Math.max(0, Math.min(spots.length - 1, startAt | 0)), s0 = spots[si];
    const start = si ? (() => { const [x, z] = trail[Math.max(0, s0.at - 4)]; return new THREE.Vector3(x, 0, z); })() : curve.getPointAt(0);
    if (s0) {
      let dx = start.x - s0.x, dz = start.z - s0.z, d = Math.hypot(dx, dz); if (d < 0.5) { dx = 0; dz = 1; d = 1; }
      const k = Math.max(s0.r + 1.5, Math.min(Math.hypot(start.x - s0.x, start.z - s0.z), s0.open - 2.5)); start.x = s0.x + (dx / d) * k; start.z = s0.z + (dz / d) * k;
    }
    const pos = new THREE.Vector3(start.x, heightAt(start.x, start.z), start.z);
    const heading = si && s0 ? Math.atan2(s0.x - pos.x, s0.z - pos.z) : Math.PI;
    y.root.position.copy(pos); y.root.rotation.y = heading; scene.add(y.root);
    return { y, lamp, spots, pos, heading, speed: 0, auto: null, keys: new Set(), joy: { x: 0, y: 0 }, dragging: false, lastInput: -9, trail, nearestOnTrail };
  })() : null;
  if (Y) {
    // camera starts behind the yatri, looking up the valley
    controls.minDistance = 5; controls.maxDistance = 42; controls.maxPolarAngle = 1.42; controls.enablePan = false;
    // (an adventurer's camera: close over the shoulder, CAM below; the wider lens of the old walk narrowed to 55°)
    camera.fov = 55; camera.updateProjectionMatrix();
    controls.target.set(Y.pos.x, Y.pos.y + CAM.up0, Y.pos.z); camera.position.set(Y.pos.x - Math.sin(Y.heading) * CAM.back, Y.pos.y + CAM.up, Y.pos.z - Math.cos(Y.heading) * CAM.back);
    // a thumb-stick for touch screens
    if (matchMedia('(pointer: coarse)').matches) {
      const joy = document.createElement('div'); joy.className = 'yatri-joy'; joy.setAttribute('aria-hidden', 'true'); joy.innerHTML = '<span></span>'; container.appendChild(joy);
      const knob = joy.firstChild; let id = null;
      // (a gentle push walks; pushed to its edge, or past it, the yatri runs while the thumb stays there, as in most
      // phone games: there is no Run button to reach for)
      const move = (e) => { const r = joy.getBoundingClientRect(), R = r.width * 0.4, d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), m = Math.min(1, d / R), go = Math.min(1, d / (R * 0.7)), a = Math.atan2(dy, dx);
        Y.joy.x = Math.cos(a) * go; Y.joy.y = -Math.sin(a) * go; knob.style.transform = `translate(${Math.cos(a) * m * R}px, ${Math.sin(a) * m * R}px)`;
        Y.stickRun = d > R * (Y.stickRun ? 0.8 : 0.96); joy.classList.toggle('run', Y.stickRun); };
      joy.addEventListener('pointerdown', (e) => { id = e.pointerId; try { joy.setPointerCapture(id); } catch { /* not every pointer can be captured */ } Y.auto = Y.held = null; move(e); });
      joy.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
      const end = () => { id = null; Y.joy.x = Y.joy.y = 0; Y.stickRun = false; joy.classList.remove('run'); knob.style.transform = ''; };
      joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end); joyEnd = end;
      // jump, or climb the ledge in front (the keyboard's Space): on the right, with the strike and the dodge
      const jumpBtn = document.createElement('button'); jumpBtn.type = 'button'; jumpBtn.className = 'yatri-run yatri-jump';
      jumpBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l6 7h-4v8h-4v-8H6z" fill="currentColor"/></svg>'; jumpBtn.setAttribute('aria-label', t('Jump or climb')); jumpBtn.title = t('Jump or climb');
      jumpBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); jump(); }); container.appendChild(jumpBtn);
    }
    controls.addEventListener('start', () => { Y.dragging = true; });
    controls.addEventListener('end', () => { Y.dragging = false; });
  }
  // ---- a life lived here (the story game, js/life/): its creatures, monsters, prana and missions run each frame ----
  let lifeSys = null;
  // ---- sound: ambience that follows the land, bells at the shrines ----
  // each kind of world has its own mix: the earth's birds and rivers, wind high over the heavens' cloud,
  // dripping stillness and underground water in the caverns, fire in Pitriloka, the open sea round Ananta
  const kind = real?.kind, isBhur = world.id === 'bhur';
  const MIX = {
    earth: { birds: 0.32, wind: 0.1, river: 0.5, drone: 0 },
    heaven: { birds: world.id === 'dhruvaloka' ? 0 : 0.2, wind: 0.26, river: 0, drone: 0.05 },
    cavern: { birds: 0, wind: 0.07, river: 0.45, drone: 0.14 },
    naraka: { birds: 0, wind: 0.2, river: 0, drone: 0.2, fire: 0.3 },
    ocean: { birds: 0.05, wind: 0.16, river: 0, drone: 0, sea: 0.4 },
  }[kind] || { birds: 0, wind: 0.1, river: 0, drone: 0 };
  const ear = stations.map((st) => ({ x: st.g.position.x, z: st.g.position.z, fall: st.s.kind === 'story' && /ganga/i.test(st.s.title), sea: st.s.kind === 'story' && /varaha/i.test(st.s.title), fire: st.s.kind === 'light' ? 1 : st.s.kind === 'beings' ? 0.45 : 0 }));
  // only the loops this world's ambience can raise are fetched and decoded (each is minutes of sound once decoded);
  // the single sounds (bells, the conch, a coin) come when first played (sound.js)
  const loops = Y && real ? ['wind', MIX.birds && 'birds', MIX.river && 'river', (isBhur || kind === 'ocean' || ear.some((e) => e.sea)) && 'waves',
    (ear.some((e) => e.fall) || wantWeather) && 'waterfall', (MIX.fire || kind === 'naraka' || ear.some((e) => e.fire)) && 'fire', MIX.drone && 'drone'].filter(Boolean) : [];
  const sound = Y && real ? createSound(loops) : null;
  sound?.soon('shankh', 0.55); // the conch sounds as the yatri enters
  // the seasons (weather.js): asked for by a life in Bhurloka. Lightning is a soft white wash over the world
  const flashEl = wantWeather ? Object.assign(document.createElement('div'), { className: 'wx-flash' }) : null; if (flashEl) container.appendChild(flashEl);
  const weather = Y && real && wantWeather ? createWeather({ scene, renderer, camera, own, reduceFlash, climate: real.climate,
    quality: gfxLite() ? 'low' : matchMedia('(pointer: coarse)').matches ? 'medium' : 'high',
    flash: (k) => { flashEl?.animate([{ opacity: 0 }, { opacity: k }, { opacity: k * 0.3 }, { opacity: k * 0.6 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' }); setTimeout(() => sound?.play('drone', 0.5 * k, { rate: 0.5, dur: 3 }), 600 + Math.random() * 900); } }) : null;
  // the palm-leaf manuscripts the ruins keep: a bundle between wooden boards, turning in a soft gold light that is seen
  // from far off; reached (on foot, so the ruin must be climbed), it is the life's (relics.onFind)
  if (Y && real?.ruins?.length && relics) {
    const leafMat = own(new THREE.MeshStandardMaterial({ color: '#d9b878', roughness: 0.8 })), boardMat = own(new THREE.MeshStandardMaterial({ color: '#6a4426', roughness: 0.7 }));
    const leafGeo = own(new THREE.BoxGeometry(0.9, 0.1, 0.24)), boardGeo = own(new THREE.BoxGeometry(0.98, 0.05, 0.3));
    real.ruins.forEach((r, i) => {
      if (relics.found(i)) return;
      const g = new THREE.Group(); g.add(new THREE.Mesh(leafGeo, leafMat)); for (const y of [-0.075, 0.075]) { const b = new THREE.Mesh(boardGeo, boardMat); b.position.y = y; g.add(b); }
      const shine = glow('#ffd77a', 3.2); g.add(shine); g.position.set(r.relic.x, r.relic.y + 0.5, r.relic.z); scene.add(g);
      const tick = (dt, t) => {
        g.rotation.y = t * 0.8; g.position.y = r.relic.y + 0.5 + Math.sin(t * 2 + i) * 0.1; shine.material.opacity = 0.55 + 0.25 * Math.sin(t * 3);
        if (Math.hypot(Y.pos.x - r.relic.x, Y.pos.z - r.relic.z) < 1.7 && Math.abs(Y.foot - r.relic.y) < 1) { tickers.delete(tick); scene.remove(g); sound?.play('found', 0.5, { dur: 5 }); relics.onFind(i, r); }
      };
      tickers.add(tick);
    });
  }
  // the things to be found (realWorlds' finds): each set with its own look, turning in a soft light seen from far
  // off (some only by night); reached on foot (so a cairn or a branch must be climbed), it is the life's
  // (finds.onFind). Sarama's lost cows wait in the western hills; found, they follow the yatri, and reaching the
  // village they are home (and found)
  if (Y && real?.finds?.length && finds) {
    const M = (c, o = {}) => own(new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o }));
    const leafMat = M('#d9b878', { roughness: 0.8 }), boardMat = M('#6a4426', { roughness: 0.7 });
    const leafGeo = own(new THREE.BoxGeometry(0.9, 0.1, 0.24)), boardGeo = own(new THREE.BoxGeometry(0.98, 0.05, 0.3));
    const LOOK = {
      shalagrama: { glow: '#a8d4ff', size: 2.4, make: () => new THREE.Mesh(own(new THREE.SphereGeometry(0.22, 14, 10).scale(1, 0.8, 1)), M('#17171c', { roughness: 0.2, metalness: 0.3 })) },
      leaf: { glow: '#ffd77a', size: 3.2, make: () => { const g = new THREE.Group(); g.add(new THREE.Mesh(leafGeo, leafMat)); for (const y of [-0.075, 0.075]) { const b = new THREE.Mesh(boardGeo, boardMat); b.position.y = y; g.add(b); } return g; } },
      gold: { glow: '#ffcf5a', size: 2.6, make: () => new THREE.Mesh(own(new THREE.DodecahedronGeometry(0.2, 0)), M('#f2c24a', { metalness: 1, roughness: 0.22, emissive: '#5a3a00', emissiveIntensity: 0.5 })) },
      // a conch, white and rose, its spire wound; a golden flower of Nandana, open in the air
      shankha: { glow: '#ffe9e0', size: 3, make: () => { const g = new THREE.Group(), w = M('#f6ece0', { roughness: 0.35 }), r = M('#e39a8c', { roughness: 0.4 });
        for (let k = 0; k < 9; k++) { const u = k / 8, b = new THREE.Mesh(own(new THREE.SphereGeometry(0.3 * Math.sin(0.35 + u * 2.5) + 0.04, 14, 10)), w); b.position.set(Math.sin(k * 1.4) * 0.05, -0.32 + u * 0.72, Math.cos(k * 1.4) * 0.05); b.scale.y = 0.62; g.add(b); }
        const lip = new THREE.Mesh(own(new THREE.SphereGeometry(0.2, 14, 10).scale(0.5, 1.2, 0.3)), r); lip.position.set(0, -0.06, 0.25); g.add(lip); g.rotation.z = 0.5; const o = new THREE.Group(); o.add(g); return o; } },
      parijata: { glow: '#ffd76a', size: 13, make: () => { const g = new THREE.Group(), p = M('#ffcf5a', { roughness: 0.4, emissive: '#c67a10', emissiveIntensity: 0.6, side: THREE.DoubleSide }), geo = own(new THREE.SphereGeometry(1, 12, 8).scale(0.42, 0.1, 1).translate(0, 0, 1));
        for (let k = 0; k < 8; k++) { const q = new THREE.Mesh(geo, p); q.rotation.set(-0.45, k * 0.785, 0, 'YXZ'); g.add(q); } g.add(new THREE.Mesh(own(new THREE.SphereGeometry(0.4, 12, 8)), M('#e0562e', { emissive: '#7a1e08' }))); return g; } },
      veda: { glow: '#ffe3a8', size: 3, make: () => { const g = new THREE.Group(); const b = new THREE.Mesh(own(new THREE.BoxGeometry(0.62, 0.16, 0.42)), M('#a3262a', { roughness: 0.7 })); g.add(b); const band = new THREE.Mesh(own(new THREE.BoxGeometry(0.64, 0.17, 0.08)), M('#e0b24a', { metalness: 0.9, roughness: 0.3 })); g.add(band); return g; } },
    };
    const items = real.finds.filter((q) => LOOK[q.set] && !finds.found(q.id)).map((q, i) => {
      const L = LOOK[q.set], g = new THREE.Group(), shine = glow(L.glow, L.size); g.add(L.make(), shine); g.position.set(q.x, q.y + 0.5, q.z); scene.add(g);
      return { q, g, shine, i };
    });
    // Sarama's cows: the game's own cow, dressed (coats.js), standing where it strayed with a faint light over it
    const village = stations.find((st) => st.s.id === 'dwellers')?.g.position, herd = [];
    const lost = real.finds.filter((q) => q.set === 'cow');
    if (lost.length) Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/utils/SkeletonUtils.js'), import('./coats.js')]).then(async ([{ GLTFLoader }, { clone }, { dressCoat }]) => {
      const gl = await new GLTFLoader().loadAsync('models/animals/cow.glb');
      // (the world left while the cow loaded: let it go)
      if (disposed) { gl.scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); }); }); return; }
      dressCoat(gl.scene, 'cow'); gl.scene.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(gl.scene, true), sc = 1.23;
      lost.forEach((q, i) => {
        const root = new THREE.Group(), m = clone(gl.scene); m.scale.setScalar(sc); m.position.y = -box.min.y * sc; m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); root.add(m); scene.add(root);
        const mixer = new THREE.AnimationMixer(m), acts = {}; for (const clip of gl.animations) acts[clip.name.split('|').pop()] = mixer.clipAction(clip);
        // (home already: at its own place in the cattle shed or its pen)
        const P = real.pens?.[i], pen = P ? new THREE.Vector2(P.x, P.z) : new THREE.Vector2(q.x, q.z);
        const home = finds.found(q.id), c = { q, root, mixer, acts, cur: null, state: home ? 'home' : 'lost', pos: home ? pen.clone() : new THREE.Vector2(q.x, q.z), pen, gate: P ? new THREE.Vector2(P.gate.x, P.gate.z) : pen, way: home ? 1 : 0, rest: P?.h ?? i, heading: home && P ? P.h : i, shine: null, stuck: 0, turn: 0, y: null };
        if (!home) { c.shine = glow('#fff1c8', 3, 0.5); c.shine.position.y = 3.2; root.add(c.shine); }
        herd.push(c); act(c, 'Idle'); mixer.update(Math.random() * 3);
      });
    }).catch((e) => console.warn('The lost cows did not come', e));
    // a step the way it wants to go, or as near to it as the walls allow: it keeps to the side it began to go round by,
    // and never climbs what is in its way (real.open: a wall is no ground). Held fast for three seconds, it is let through
    const stepCow = (c, dx, dz, s) => {
      const a0 = Math.atan2(dx, dz), side = c.turn || 1;
      for (const a of [0, 0.5 * side, 1 * side, 1.5 * side, -0.5 * side, -1 * side, -1.5 * side, 2.1 * side]) {
        const sx = Math.sin(a0 + a), sz = Math.cos(a0 + a);
        if (!(real.open(c.pos.x + sx * s, c.pos.y + sz * s) && real.open(c.pos.x + sx * (s + 1.3), c.pos.y + sz * (s + 1.3)))) continue;
        c.pos.x += sx * s; c.pos.y += sz * s; if (a) c.turn = Math.sign(a); else if (Math.random() < 0.02) c.turn = 0; c.stuck = Math.max(0, c.stuck - s * 0.1); return a0 + a;
      }
      c.turn = -side; return null;
    };
    const act = (c, name) => { const a = c.acts[name]; if (!a || c.cur === a) return; a.reset().fadeIn(0.4).play(); c.cur?.fadeOut(0.4); c.cur = a; };
    const tick = (dt, t) => {
      const night = finds.night?.() ?? 0;
      for (let k = items.length - 1; k >= 0; k--) { const it = items[k], q = it.q, shown = !q.night || night > 0.5;
        it.g.visible = shown; if (!shown) continue;
        it.g.rotation.y = t * 0.8 + it.i; it.g.position.y = q.y + 0.5 + Math.sin(t * 2 + it.i) * 0.1; it.shine.material.opacity = 0.55 + 0.25 * Math.sin(t * 3 + it.i);
        if (q.sky ? Math.hypot(Y.pos.x - q.x, Y.foot - q.y, Y.pos.z - q.z) < 9 : Math.hypot(Y.pos.x - q.x, Y.pos.z - q.z) < 1.7 && Math.abs(Y.foot - q.y) < 1.2) { scene.remove(it.g); items.splice(k, 1); sound?.play('found', 0.5, { dur: 5 }); finds.onFind(q); }
      }
      let n = 0;
      for (const c of herd) {
        c.mixer.update(dt * (c.pace || 1)); let to = null, sp = 0;
        if (c.state === 'lost') { if (Math.hypot(Y.pos.x - c.pos.x, Y.pos.y - Y.pos.y, Y.pos.z - c.pos.y) < 4) { c.state = 'follow'; if (c.shine) { c.root.remove(c.shine); c.shine = null; } sound?.play('found', 0.3, { rate: 0.6, dur: 3 }); finds.onFollow?.(c.q); } }
        else if (c.state === 'follow') {
          // (in a line behind the yatri; at the village, home)
          const back = 3 + n++ * 2.4; to = c.to || (c.to = new THREE.Vector2()); to.set(Y.pos.x - Math.sin(Y.heading) * back, Y.pos.z - Math.cos(Y.heading) * back);
          // (left far behind, by a rath or over a mountain, it comes up again on its own, out of the yatri's sight)
          { const far = Math.hypot(to.x - c.pos.x, to.y - c.pos.y); if (!Y.ride && (far > 80 || (far > 25 && c.stuck > 3))) { const bx = Y.pos.x - Math.sin(Y.heading) * 16, bz = Y.pos.z - Math.cos(Y.heading) * 16; if (real.open(bx, bz)) { c.pos.set(bx + n * 0.4, bz); c.stuck = 0; c.y = null; } } }
          if (village && Math.hypot(c.pos.x - village.x, c.pos.y - village.z) < 34) { c.state = 'home'; finds.onFind(c.q); }
        }
        if (c.state === 'home') { if (!c.way && c.pos.distanceTo(c.gate) < 2) c.way = 1; to = c.way ? c.pen : c.gate; }
        if (to) { const dx = to.x - c.pos.x, dz = to.y - c.pos.y, d = Math.hypot(dx, dz); if (d > 0.6) { sp = Math.min(d * 1.6, c.state === 'home' ? 2.6 : 11); let want = stepCow(c, dx, dz, sp * dt); if (want == null) { c.stuck += dt; want = Math.atan2(dx, dz); if (c.stuck > 3) { c.pos.x += (dx / d) * 1.2 * dt; c.pos.y += (dz / d) * 1.2 * dt; } else sp = 0; } c.heading += Math.atan2(Math.sin(want - c.heading), Math.cos(want - c.heading)) * Math.min(1, dt * 5); }
          else if (c.state === 'home' && c.way) c.heading += Math.atan2(Math.sin(c.rest - c.heading), Math.cos(c.rest - c.heading)) * Math.min(1, dt * 1.5); }
        act(c, sp > 3 ? 'Gallop' : sp > 0.4 ? 'Walk' : 'Idle'); c.pace = sp > 3 ? Math.min(2, Math.max(0.7, sp / 4.7)) : sp > 0.4 ? Math.max(0.5, sp / 1.09) : 1;
        { const gy = real.floorHeight(c.pos.x, c.pos.y); c.y = c.y == null || Math.abs(gy - c.y) > 3 ? gy : c.y + (gy - c.y) * (1 - Math.exp(-9 * dt)); c.root.position.set(c.pos.x, c.y, c.pos.y); } c.root.rotation.y = c.heading;
        if (c.shine) c.shine.material.opacity = 0.35 + 0.15 * Math.sin(t * 2 + n);
      }
    };
    tickers.add(tick);
  }
  // the Ganga's descent (the story station whose sound is a waterfall): her falling water seen, beyond the station
  // from the path, facing the way the yatri comes (waterfall.js)
  if (Y && real && isBhur) ear.forEach((e, i) => {
    if (!e.fall) return; const sp = Y.spots[i], [tx, tz] = Y.trail[sp.at], dx = e.x - tx, dz = e.z - tz, d = Math.hypot(dx, dz) || 1;
    // (where the station says, if it does: the Ganga's ghat in Bhurloka sets them at the head of its pool)
    const vf = stations[i]?.view?.fall, fx = vf ? vf.x : e.x + (dx / d) * 13, fz = vf ? vf.z : e.z + (dz / d) * 13;
    const fall = createWaterfall({ scene, own, glowTex, quality: gfxLite() ? 'low' : 'high',
      at: new THREE.Vector3(fx, vf?.y ?? heightAt(fx, fz), fz), facing: vf ? vf.facing : Math.atan2(tx - fx, tz - fz), height: 16, width: 7 });
    tickers.add((dt, t) => fall.update(t));
  });
  if (Y && life) lifeSys = life({ scene, own, time, renderer, camera, controls, glowTex, Y, real, container, weather, sfx: (n, v, o) => sound?.play(n, v, o),
    // (for its creatures and its cart: the ground, and never a wall or a roof; stands: where the yatri's own feet may be)
    ground: (x, z) => real.floorHeight(x, z), walkable: (x, z) => real.open(x, z), stands: (x, z) => real.walkable(x, z, real.standHeight(x, z)),
    stations: stations.map((st, i) => ({ i, s: st.s, x: st.g.position.x, z: st.g.position.z, r: Y.spots[i].r, yard: Y.spots[i].yard, at: Y.spots[i].at })), trail: Y.trail });
  let earT = -1;
  function ambience(t) {
    if (!sound || t - earT < 0.25) return; earT = t;
    const p = Y.pos, clamp = (v) => Math.max(0, Math.min(1, v));
    // water within earshot: how much of a ring round the yatri lies below the water line
    let wet = 0; for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283; for (const r of [8, 20]) if (real.height(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r) < real.waterLevel) wet++; }
    wet = clamp((wet / 24) * 2.4);
    // the ocean round Jambudvipa (not a river); Ananta and Garbhodaka are all ocean
    const coast = isBhur ? clamp((Math.hypot(p.x, p.z) - 285) / 30) : kind === 'ocean' ? 1 : 0;
    let fall = 0, sea = 0, fire = 0;
    ear.forEach((e) => { const d = Math.hypot(p.x - e.x, p.z - e.z); if (e.fall) fall = Math.max(fall, 1 - d / 55); if (e.sea) sea = Math.max(sea, 1 - d / 70); if (e.fire) fire = Math.max(fire, (1 - d / 32) * e.fire); });
    // in Pitriloka what lies below the "water" line is a river of fire
    const lava = kind === 'naraka' ? wet : 0, water = kind === 'naraka' ? 0 : wet;
    sound.level('river', water * (1 - coast) * MIX.river);
    sound.level('waves', Math.max(clamp(sea) * 0.75, coast * (isBhur ? wet * 0.6 : (MIX.sea || 0) + wet * 0.35)));
    // (the season's sound: the rain is the falling water's rush, heard everywhere; the wind rises in winter; the
    // birds sing loudest in spring and fall quiet in the rain)
    const wx = weather?.state.sound || {}, wk = weather ? weather.state.fade : 0;
    sound.level('waterfall', Math.max(clamp(fall) * 0.85, (wx.rain || 0) * wk));
    sound.level('fire', Math.max(clamp(fire) * 0.7, (MIX.fire || 0) + lava * 0.45));
    sound.level('drone', MIX.drone);
    sound.level('birds', MIX.birds * (1 - clamp(fall) * 0.5) * (1 - (isBhur ? coast : 0) * 0.6) * (wx.rain ? 1 - 0.8 * wk : 1) + (wx.birds || 0) * wk * 0.3);
    sound.level('wind', MIX.wind + (isBhur ? clamp((p.y - 4) / 30) * 0.45 + coast * 0.1 : 0) + (wx.wind || 0) * wk);
  }
  // (WASD by the key's place, e.code, so AZERTY and other layouts walk too; the arrows and Shift by name)
  const WALK = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'run', ShiftRight: 'run' };
  // ---- a jump, or a climb onto a ledge in front (Space; the touch button beside run) ----
  function jump() {
    if (!Y || Y.dead || Y.frozen || Y.air || Y.mantle || Y.sit || Y.ride) return;
    // a ledge just ahead, higher than a step but within reach of the hands: climb onto it
    for (const d of [1.2, 1.8, 2.4]) {
      const ax = Y.pos.x + Math.sin(Y.heading) * d, az = Y.pos.z + Math.cos(Y.heading) * d, top = real.standHeight(ax, az), rise = top - Y.foot;
      if (rise > STEP && rise <= REACH && real.standHeight(ax + Math.sin(Y.heading) * 0.8, az + Math.cos(Y.heading) * 0.8) >= top - 0.2) {
        Y.mantle = { t: 0, x0: Y.pos.x, z0: Y.pos.z, x1: ax + Math.sin(Y.heading) * 0.4, z1: az + Math.cos(Y.heading) * 0.4, y0: Y.foot, y1: top }; Y.auto = null; sound?.play('found', 0.18, { rate: 2, dur: 1 }); return;
      }
    }
    Y.air = true; Y.fall = JUMP; Y.auto = null;
  }
  const onWalkKey = (e) => {
    if (!Y || /input|textarea|select/i.test(document.activeElement?.tagName)) return;
    // (in the viman, Space rises and C comes down: vehicles.js)
    const lift = Y.ride?.K.flies || e.type === 'keyup' ? { Space: 'up', KeyC: 'down' }[e.code] : null;
    if (lift && (Y.ride || Y.keys.has(lift))) { if (e.type === 'keydown') { Y.keys.add(lift); e.preventDefault(); } else Y.keys.delete(lift); return; }
    if (e.key === ' ' || e.code === 'Space') { if (e.type === 'keydown' && !e.repeat) { e.preventDefault(); jump(); } return; }
    const k = WALK[e.code] || (e.key === 'Shift' ? 'run' : WALK[e.key]); if (!k) return;
    if (e.type === 'keydown') { Y.keys.add(k); if (k !== 'run') Y.auto = Y.held = null; if (e.key.startsWith('Arrow')) e.preventDefault(); } else Y.keys.delete(k);
  };
  // the window losing focus swallows the key-ups and pointer-ups: whatever was held is let go
  const onBlur = () => { Y.keys.clear(); if (joyEnd) joyEnd(); else Y.joy.x = Y.joy.y = 0; };
  if (Y) { addEventListener('keydown', onWalkKey); addEventListener('keyup', onWalkKey); addEventListener('blur', onBlur); }

  function arrive(i) {
    current = i; lastAim = i; container.classList.toggle('show-pits', stations[i].s.kind === 'narakas');
    if (stations[i].s.kind === 'devata') { sound?.play('ghanta', 0.4, { dur: 7 }); if (Y && !Y.ride) Y.y.greet?.(); } // the shrine's bell, and joined hands
    // turn to what the station shows: the station itself, or what it looks out at (the sea, Meru)
    if (Y) { const v = stations[i].view, f = v.face || v.toward || [stations[i].g.position.x, stations[i].g.position.z]; Y.face = Math.atan2(f[0] - Y.pos.x, f[1] - Y.pos.z); } stations.forEach((st, k) => st.label.element.classList.toggle('here', k === i));
    statues.filter((x) => within(x.holder, stations[i].g)).forEach((x) => { if (x.start < 0 && !x.wantStart) { if (x.ready) x.start = clock.getElapsedTime() + x.delay; else x.wantStart = true; } });
    onStation?.(i);
  }
  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), mv = new THREE.Vector3(), nxt = new THREE.Vector3(), camOff = new THREE.Vector3();
  // a walk set going by a click is held, not lost, while something else has the yatri's attention (an inner enemy, a
  // choice to make, a card being read, a monster on the hunt), and goes on by itself once that is over
  function hold() { if (Y.auto) Y.held = Y.auto; Y.auto = null; }
  let wasBusy = false;
  function walk(dt, t) {
    if (Y.frozen || Y.mapOpen) { Y.keys.clear(); hold(); Y.joy.x = Y.joy.y = 0; } // a life ending, a choice being made, or the map open
    const busy = !!Y.busy?.(); if (busy && !wasBusy) hold(); wasBusy = busy; // (a click on Go while hunted still walks: to flee)
    if (Y.held && !Y.auto && !Y.frozen && !Y.dead && !busy) { Y.auto = Y.held; Y.held = null; }
    const k = Y.keys, ix = (k.has('r') ? 1 : 0) - (k.has('l') ? 1 : 0) + Y.joy.x, iy = (k.has('f') ? 1 : 0) - (k.has('b') ? 1 : 0) + Y.joy.y;
    // the input is relative to the camera: "forward" is the way the camera looks
    camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); right.set(-fwd.z, 0, fwd.x);
    mv.copy(fwd).multiplyScalar(iy).addScaledVector(right, ix);
    let amount = Math.min(1, mv.length());
    if (amount > 0.05) Y.lastInput = t;
    else if (Y.auto) {
      // follow the waypoints, then the last step to the station's edge
      while (Y.auto.way?.length && Math.hypot(Y.auto.way[0][0] - Y.pos.x, Y.auto.way[0][1] - Y.pos.z) < 2.2) Y.auto.way.shift();
      const [tx, tz] = Y.auto.way?.length ? Y.auto.way[0] : [Y.auto.x, Y.auto.z];
      mv.set(tx - Y.pos.x, 0, tz - Y.pos.z); const d = mv.length(); amount = d > 0.6 || Y.auto.way?.length ? 1 : 0; if (!amount) Y.auto = null;
    }
    const run = k.has('run') || Y.stickRun || (Y.auto && Y.auto.far);
    // a long walk to a chosen station goes at a pilgrim's run; a long run of the keys too
    // (Y.speedMul, Y.light, Y.lift and Y.sit are set by the story game's siddhis and tapas, js/life/siddhi.js)
    // (the long walk is a run the legs can keep up with: yatri.js steps the feet to the ground covered)
    // (a brisk walk, a run that outpaces every monster of the land, and on their toes while one is hunting them)
    const target = amount > 0.05 ? (Y.auto?.far && amount ? PACE.far : run ? PACE.run : busy ? PACE.fight : PACE.walk) * amount * (Y.speedMul || 1) : 0;
    // speed and heading eased by 1 − e^(−rate·dt): the same feel at 30 frames a second as at 144
    const px = Y.pos.x, pz = Y.pos.z;
    Y.moved ??= 0;
    // riding, the vehicle has the reins (vehicles.js): the yatri stands in it, and only the camera below is the walk's
    if (Y.ride) {
      controls.minDistance = Y.camTo ? 5 : Y.ride.K.cam * 0.7;
      V.drive(dt, t, amount > 0.05 ? Math.atan2(mv.x, mv.z) : Y.heading, amount, run); ambience(t);
      Y.y.root.position.set(Y.pos.x, Y.vy, Y.pos.z); Y.y.root.rotation.set(Y.tilt?.[0] || 0, Y.heading, Y.tilt?.[1] || 0, 'YXZ'); Y.y.update(dt, 0, t, 0, 0, 0);
    } else {
    if (Y.minD == null) controls.minDistance = 5;
    Y.speed += (target - Y.speed) * (1 - Math.exp(-6 * dt));
    if (amount > 0.05) { mv.normalize(); const want = Math.atan2(mv.x, mv.z); let dh = want - Y.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); Y.heading += dh * (1 - Math.exp(-10 * dt)); }
    if (Y.speed > 0.01) {
      nxt.set(Y.pos.x + Math.sin(Y.heading) * Y.speed * dt, 0, Y.pos.z + Math.cos(Y.heading) * Y.speed * dt);
      // walk around station cores: a step into one keeps only its sideways part, and a step straight at its
      // centre turns aside (toward the goal), so the yatri slides round instead of stopping dead
      for (const s of Y.spots) {
        if (!s.r) continue;
        const dx = nxt.x - s.x, dz = nxt.z - s.z, d = Math.hypot(dx, dz); if (d >= s.r) continue;
        let nx = Y.pos.x - s.x, nz = Y.pos.z - s.z; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
        let sx = nxt.x - Y.pos.x, sz = nxt.z - Y.pos.z; const len = Math.hypot(sx, sz), dot = sx * nx + sz * nz;
        if (dot < 0) { sx -= nx * dot; sz -= nz * dot; }
        if (Math.hypot(sx, sz) < len * 0.35) { // head-on: go round on the side nearer the goal (or the way the yatri leans)
          const gx = Y.auto ? Y.auto.x - s.x : Math.sin(Y.heading + 0.3), gz = Y.auto ? Y.auto.z - s.z : Math.cos(Y.heading + 0.3);
          const side = (-nz * gx + nx * gz) >= 0 ? 1 : -1; sx = -nz * side * len; sz = nx * side * len;
        }
        nxt.x = Y.pos.x + sx; nxt.z = Y.pos.z + sz;
        const d2 = Math.hypot(nxt.x - s.x, nxt.z - s.z); if (d2 < s.r) { nxt.x = s.x + ((nxt.x - s.x) / (d2 || 1)) * s.r; nxt.z = s.z + ((nxt.z - s.z) / (d2 || 1)) * s.r; }
      }
      const ok = (x, z) => {
        const h = real.standHeight(x, z);
        // (a ledge higher than a step, a ruin's plinth or wall, is not walked up: it is jumped or climbed, below)
        const lt = real.ledgeAt ? real.ledgeAt(x, z) : -Infinity; if (lt - (Y.foot ?? h) > STEP && !(Y.air && Y.foot > lt - 0.3)) return false;
        // weightless (laghima), the yatri walks on water too, as far as the shallows off the coast; with prakamya,
        // through rock and water alike, as far as the land goes
        return real.walkable(x, z, h) || (Y.light && h < 7 && Math.hypot(x, z) < 380) || (Y.ghost && Math.hypot(x, z) < 380);
      };
      let go = ok(nxt.x, nxt.z);
      // a step refused (the river beside a bridge's narrow deck, a ruin's wall) slides along the edge instead: the way
      // wanted first, then a little to either side, shorter the more it turns. The body turns while it runs, so a
      // fast walk round a bend onto a bridge would otherwise put its next step over the water and stop it dead
      if (!go) {
        const want = amount > 0.05 ? Math.atan2(mv.x, mv.z) : Y.heading, len = Y.speed * dt;
        for (const a of [0, 0.45, -0.45, 0.9, -0.9, 1.3, -1.3]) {
          const x = Y.pos.x + Math.sin(want + a) * len * Math.cos(a), z = Y.pos.z + Math.cos(want + a) * len * Math.cos(a);
          if (ok(x, z) && !Y.spots.some((s) => s.r && Math.hypot(x - s.x, z - s.z) < s.r)) { nxt.x = x; nxt.z = z; go = true; break; }
        }
      }
      if (go) { Y.pos.x = nxt.x; Y.pos.z = nxt.z; Y.blocked = 0; }
      else {
        // truly blocked: the walk gives up only after half a second of it (it may turn free meanwhile)
        Y.speed *= 0.3; Y.blocked = (Y.blocked || 0) + dt; if (Y.auto && Y.blocked > 0.5) { Y.auto = null; Y.blocked = 0; }
      }
    }
    ambience(t);
    // ---- the feet: the ground (or a ruin's top) under them, or the air. A jump rises and falls under gravity and
    // lands on whatever is beneath; a step off a ledge is a fall; a climb (mantle) pulls up onto a ledge in a
    // short eased lift. Space does either (jump(), below) ----
    const ground = Math.max(real.standHeight(Y.pos.x, Y.pos.z), Y.light ? real.waterLevel + 0.05 : -1e9);
    if (Y.foot == null) Y.foot = ground;
    if (Y.mantle) {
      const M = Y.mantle; M.t = Math.min(1, M.t + dt / 0.55); const e = 1 - (1 - M.t) ** 3;
      Y.pos.x = M.x0 + (M.x1 - M.x0) * Math.max(0, (M.t - 0.35) / 0.65); Y.pos.z = M.z0 + (M.z1 - M.z0) * Math.max(0, (M.t - 0.35) / 0.65);
      Y.foot = M.y0 + (M.y1 - M.y0) * Math.min(1, e * 1.15); if (M.t >= 1) { Y.foot = M.y1; Y.mantle = null; Y.land = 0.2; }
    } else if (Y.air) {
      Y.fall -= GRAVITY * dt; Y.foot += Y.fall * dt;
      if (Y.foot <= ground) { Y.foot = ground; Y.air = false; Y.land = Math.min(0.3, -Y.fall * 0.025); Y.fall = 0; }
    } else if (ground < Y.foot - STEP) { Y.air = true; Y.fall = 0; } // walked off a ledge
    else Y.foot = ground;
    Y.land = Math.max(0, (Y.land || 0) - dt);
    Y.pos.y = Y.foot + (Y.lift || 0);
    // the height the figure and the camera are drawn at follows the ground smoothly: the terrain's small bumps, read
    // afresh each frame, would otherwise jolt the body and the whole view up and down at every step (a real change,
    // a set-down elsewhere or a rise on the wind, is taken at once; a jump or a climb is followed as it is)
    Y.vy = Y.vy == null || Y.air || Y.mantle || Math.abs(Y.pos.y - Y.vy) > 3 ? Y.pos.y : Y.vy + (Y.pos.y - Y.vy) * (1 - Math.exp(-16 * dt));
    // in the air the body leans into the leap; on landing it dips (the sage has no clip for either: a pose, Y.land)
    Y.y.root.position.set(Y.pos.x, Y.vy - (Y.land || 0) * 0.6, Y.pos.z); Y.y.root.rotation.set(Y.air ? 0.16 : Y.mantle ? -0.25 : 0, Y.heading, 0);
    Y.y.update(dt, Math.min(2, Y.speed / PACE.walk), t, 0, Y.sit || 0, Y.speed);
    }
    // the camera travels with the yatri; while walking (and not being dragged) it swings gently back behind them
    const dx = Y.pos.x - px, dz = Y.pos.z - pz, dy = Y.vy + 2.4 - controls.target.y;
    Y.moved += Math.hypot(dx, dz); // how far the yatri has walked in all (the first-walk guide waits for a few steps)
    camera.position.x += dx; camera.position.z += dz; camera.position.y += dy;
    // over the shoulder (the camera-systems skill: the framing eased by 1 − e^(−rate·dt)): the view is aimed a little to
    // the yatri's right, so they stand left of centre with the way ahead open; in a fight it centres and pulls back,
    // so the monsters are seen. The camera moves with any change of the offset, so the orbit itself never drifts
    const fight = !!Y.busy?.(), shWant = fight || Y.sit || Y.ride || Y.inside ? 0 : CAM.shoulder * Math.min(1, camera.aspect / 1.4); // (less on a phone held upright, whose view is narrow)
    Y.sh = (Y.sh ?? shWant) + (shWant - (Y.sh ?? shWant)) * (1 - Math.exp(-3 * dt));
    const ox = right.x * Y.sh, oz = right.z * Y.sh, ddx = ox - (Y.shx || 0), ddz = oz - (Y.shz || 0); Y.shx = ox; Y.shz = oz;
    camera.position.x += ddx; camera.position.z += ddz;
    controls.target.set(Y.pos.x + ox, Y.vy + CAM.up0, Y.pos.z + oz);
    if (fight) { const off = camOff.subVectors(camera.position, controls.target), d = off.length(); if (d < CAM.fight) camera.position.copy(controls.target).addScaledVector(off.normalize(), d + (CAM.fight - d) * (1 - Math.exp(-2 * dt))); }
    // a while after getting on or off, or going out of a door, the camera finds its new distance and height
    if (Y.camTo) {
      const Q = Y.camTo, e = 1 - Math.exp(-3 * dt), off = camOff.subVectors(camera.position, controls.target), d = Math.hypot(off.x, off.z) || 1, k = (d + (Q.d - d) * e) / d;
      if (Y.dragging || (Q.t -= dt) <= 0) Y.camTo = null; else camera.position.set(controls.target.x + off.x * k, controls.target.y + off.y + (Q.up - off.y) * e, controls.target.z + off.z * k);
    }
    // in a house's room the roof is off and the view comes down from above, over the walls
    { const inside = !Y.ride && !!real.indoors?.(Y.pos.x, Y.pos.z); if (Y.inside && !inside) Y.camTo = { d: CAM.back, up: CAM.up - CAM.up0, t: 1.6 }; Y.inside = inside;
      const off = camOff.subVectors(camera.position, controls.target), polar = Math.atan2(Math.hypot(off.x, off.z), off.y); Y.polar ??= 1.42;
      if (inside) Y.polar = Math.max(0.72, Math.min(Y.polar, polar + 0.02) - dt * 1.6); else Y.polar = Math.min(1.42, Y.polar + dt * 1.4); controls.maxPolarAngle = Y.polar; }
    // only when heading forward (or walking to a station): swinging behind a sidestep would turn it into a circle
    if (Y.speed > 0.5 && !Y.dragging && (iy > 0.3 || (Y.auto && amount > 0.05 && Math.abs(ix) + Math.abs(iy) < 0.05))) {
      const off = camOff.subVectors(camera.position, controls.target), dist = Math.hypot(off.x, off.z), cur = Math.atan2(off.x, off.z), behind = Y.heading + Math.PI;
      let da = behind - cur; da = Math.atan2(Math.sin(da), Math.cos(da));
      // (eased by 1 − e^(−rate·dt), the camera-systems skill: the same swing at 30 frames a second as at 144)
      const a = cur + da * (1 - Math.exp(-1.4 * dt)); camera.position.x = controls.target.x + Math.sin(a) * dist; camera.position.z = controls.target.z + Math.cos(a) * dist;
    }
    // having arrived, the yatri turns to face the station and the camera swings round behind them, unless the
    // visitor takes the view or walks on
    if (Y.face != null) {
      if (Y.dragging || Y.keys.size || Math.abs(Y.joy.x) + Math.abs(Y.joy.y) > 0.05) Y.face = null;
      else if (Y.speed < 0.6) {
        let dh = Y.face - Y.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); Y.heading += dh * (1 - Math.exp(-4 * dt));
        const off = camOff.subVectors(camera.position, controls.target), dist = Math.hypot(off.x, off.z), cur = Math.atan2(off.x, off.z);
        let da = Y.face + Math.PI - cur; da = Math.atan2(Math.sin(da), Math.cos(da));
        const a = cur + da * (1 - Math.exp(-2.2 * dt)); camera.position.x = controls.target.x + Math.sin(a) * dist; camera.position.z = controls.target.z + Math.cos(a) * dist;
        if (Math.abs(da) < 0.01 && Math.abs(dh) < 0.01) Y.face = null;
      }
    }
    // (on a mountain's side the view is drawn in toward the yatri instead: drawnIn, below)
    if (!steepHere()) camera.position.y = Math.max(camera.position.y, heightAt(camera.position.x, camera.position.z) + 1.2);
    // inside the cave's hall the camera is kept within it, and may come closer than it otherwise would
    if (real?.camClamp?.(camera.position, controls.target)) { if (Y.minD == null) Y.minD = controls.minDistance; controls.minDistance = 1.2; }
    else if (Y.minD != null) { controls.minDistance = Y.minD; Y.minD = null; }
    // reaching a station opens it; walking well away from it closes it
    let near = -1, best = 1e9;
    // (not one ridden or flown past: a shrine is come to on foot)
    if (!Y.ride) Y.spots.forEach((s, i) => { const d = Math.hypot(Y.pos.x - s.x, Y.pos.z - s.z); if (d < s.open && d < best) { best = d; near = i; } });
    // on the way to a chosen station, the ones passed by stay closed
    if (near >= 0 && near !== current && !(Y.auto && Y.auto.i != null && near !== Y.auto.i)) arrive(near);
    else if (near < 0 && current >= 0 && !(Y.auto && Y.auto.i === current)) { /* not while still on the way to it */ const s = Y.spots[current]; if (Math.hypot(Y.pos.x - s.x, Y.pos.z - s.z) > s.open + 5) { current = -1; stations.forEach((st) => st.label.element.classList.remove('here')); onLeave?.(); } }
  }

  // ---- the nauka, the rath and the viman (vehicles.js), where the world has a place for them ----
  const V = Y && real?.moorings?.length ? createVehicles({ scene, own, real, Y, container, glow, sound }) : null;
  if (V) tickers.add((dt, t) => V.update(dt, t));
  // on Kailasa, and beside a house, what stands between the camera and the yatri would hide them: for the drawing of a
  // frame the camera is brought in along its own line to this side of it (and put back, so the orbit never drifts)
  const steepHere = () => !!real?.mountain?.at(Y.pos.x, Y.pos.z) && !(Y.ride?.high > 12);
  const pullOff = new THREE.Vector3(); let pull = 1;
  function drawnIn(dt) {
    if (!Y || !real?.cover || flight) return false;
    const T = controls.target, P = camera.position; let f = 1;
    if (!Y.inside) for (let k = 2; k <= 14; k++) { const q = k / 14; if (real.cover(T.x + (P.x - T.x) * q, T.z + (P.z - T.z) * q) + 0.7 > T.y + (P.y - T.y) * q) { f = Math.max(0.16, (k - 1.4) / 14); break; } }
    pull += (f - pull) * (1 - Math.exp(-(f < pull ? 14 : 2.5) * dt)); if (pull > 0.995) return false;
    P.sub(pullOff.subVectors(P, T).multiplyScalar(1 - pull)); return true;
  }

  // where to walk to reach a place, which is not always the place itself: Shiva's shrine is up a winding way that begins
  // at Kailasa's foot, and Vishnu's is out in the milk, by nauka. (On the climb, it is the way a little further on)
  function aim(i) {
    const s = Y.spots[i], id = stations[i].s.id, at = { x: s.x, z: s.z }, d = Math.hypot(s.x - Y.pos.x, s.z - Y.pos.z), M = real?.mountain;
    if (id === 'shiva' && M?.way && !(Y.ride?.high > 12) && d > 26) return { ...M.way(Y.pos, 26), label: t('The way up Kailasa') };
    if (id === 'vishnu' && V && !Y.ride && d > 60) { let b = null, bd = 1e9; for (const m of V.boats()) { const q = Math.hypot(m.x - Y.pos.x, m.z - Y.pos.z); if (q < bd) { bd = q; b = m; } } if (b) return { x: b.x, z: b.z, label: b.label, beyond: Math.hypot(b.x - s.x, b.z - s.z) }; } // (beyond: the crossing still to come)
    return at;
  }
  // ---- the map (worldMap.js): a small one in the corner, the whole land when opened; no guide walks the yatri ----
  // the land it shows: the world's own, or a circle round its stations
  const mapBounds = !Y ? null : real?.bounds || (() => { const xs = Y.spots.map((s) => s.x), zs = Y.spots.map((s) => s.z), x = (Math.min(...xs) + Math.max(...xs)) / 2, z = (Math.min(...zs) + Math.max(...zs)) / 2;
    return { x, z, r: Math.max(...Y.spots.map((s) => Math.hypot(s.x - x, s.z - z))) + 80 }; })();
  const map = Y ? createWorldMap({ container, world, real, bounds: mapBounds, Y, titles: stations.map((st) => st.s.title),
    spots: Y.spots.map((sp, i) => ({ x: sp.x, z: sp.z, r: sp.r, id: stations[i].s.id })),
    nextPlace: nextPlace || (() => -1), aim: (i) => aim(i), marks: () => [...(mapMarks?.() || []), ...(V?.marks() || []), ...(real?.mountain ? [{ kind: 'ride', x: real.mountain.foot.x, z: real.mountain.foot.z, label: t('The way up Kailasa'), hidden: true }] : []), ...(real?.rishi ? [{ kind: 'ride', x: real.rishi.foot.x, z: real.rishi.foot.z, label: t('The way up to the rishi’s fire') }] : [])], onDiscover: onDiscover, extraPanel: mapPanel }) : null;
  // ---- post-processing: a soft bloom on everything that glows ----
  // in daylight only the brightest highlights (gold, lamps, the sun's glints) bloom
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), real ? 0.32 : 0.75, real ? 0.4 : 0.55, real ? 0.92 : 0.78);
  // a daylit world needs no bloom (its lamps and glows are additive sprites that glow on their own), and skipping
  // the pass saves a fifth of the frame on a mid-range GPU
  bloom.enabled = (!real || !!real.bloom) && !gfxLow();
  // worlds lit by jewels, lava or stars keep a bloom of their own
  if (real?.bloom) [bloom.strength, bloom.radius, bloom.threshold] = real.bloom;
  // (a fourth number: the brightest a point counts for, so the sun's own image in polished marble does not flood the view)
  if (real) { const m = bloom.materialHighPassFilter; m.fragmentShader = m.fragmentShader.replace('texture2D( tDiffuse, vUv )', `min(texture2D( tDiffuse, vUv ), vec4(${(real.bloom?.[3] || 12).toFixed(1)}))`); m.needsUpdate = true; }
  // with the bloom off (a daylit world, Graphics: Low, or given up as it runs) the frame is drawn straight (post.js)
  // (the film grade for a free walk: post.js. Without the composer, on a phone or Low, the stage gets a CSS grade)
  const composer = post(renderer, scene, camera, bloom, { grade: !!Y, warm: real?.warm ?? 1 });
  container.classList.toggle('graded', !!Y && !bloom.enabled);
  // a sunlit world's air (air.js): the mist in its valleys and the sun's glare and shafts, at no cost of a pass
  const airFx = real?.air ? createAir({ scene, own, glowTex }, real.air, { lite: gfxLite() }) : null;
  // its water (water.js): clear shallows, the sun's glitter, and on a computer the world mirrored in it
  const waterFx = real?.water ? createWater({ renderer, scene, camera, own }, real.water, { lite: gfxLite() }) : null;

  // the birds, and the fish of its waters (wildlife.js), round the yatri; none where there is nobody to walk among them
  const wild = real && Y ? createWildlife({ scene, own, camera, kind, ground: real.heightFast, open: (x, z) => real.open(x, z), level: real.waterLevel, centre: () => Y.pos, lite: gfxLite(),
    stations: stations.map((st) => st.g.position), night: () => lifeSys?.hours?.night() ?? 0, rain: () => { const S = weather?.state; return S?.kind === 'rain' ? S.k : 0; }, milk: isBhur ? { x: -30, z: 462, r: 95 } : null, onSight: (k) => lifeSys?.sighted?.(k) }) : null;
  if (wild) tickers.add(wild.update);
  const flutter = isBhur && Y ? createButterflies({ scene, own, real, centre: () => Y.pos, lite: gfxLite(), night: () => lifeSys?.hours?.night() ?? 0, rain: () => { const S = weather?.state; return S?.kind === 'rain' ? S.k : 0; } }) : null;
  if (flutter) tickers.add(flutter.update);

  // what is too small or hidden behind the land is not drawn
  // the lamps keep to one number, and shaders are built before they are needed: no freezes on the way (warm.js)
  const lamps = real && Y ? steadyLights(scene) : null, warm = real ? createWarm({ renderer, scene, camera, target: () => (bloom.enabled ? composer.composer.readBuffer : null) }) : null; lamps?.gather();
  const cull = real ? createCull({ scene, camera, renderer, sight: real.sight, lite: gfxLite() }) : null;

  function resize() { const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return; renderer.setSize(w, h); composer.setSize(w, h); labels.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); B0?.resize(w, h);
    const narrow = w < 700; camera.fov = narrow ? 64 : Y ? 55 : 52; /* (the free walk keeps its narrower lens: above) */ camera.updateProjectionMatrix(); statues.forEach((st) => st.U && (st.U.uScale.value = h / 420)); scaleNow = h / 420; }
  let scaleNow = 1, B0 = null; // (B0: a birth, made ready or playing: birth.js)
  const ro = new ResizeObserver(resize); ro.observe(container); resize();

  // ---- walking: fly the camera along a gentle arc to a station ----
  const clock = new THREE.Clock();
  let flight = null, current = -1, currentPit = -1, disposed = false, lastAim = -1, lastT = 0, endBirth = null;
  function viewFor(i) {
    const st = stations[i], v = st.view, p = st.g.position;
    const target = new THREE.Vector3(p.x, p.y + v.look, p.z);
    // look at the station from the side it is approached
    const prev = i ? stations[i - 1].g.position : new THREE.Vector3(p.x, 0, p.z + 30);
    let dir = new THREE.Vector3(prev.x - p.x, 0, prev.z - p.z); if (dir.lengthSq() < 1) dir.set(0, 0, 1); dir.normalize();
    // stations off the centre line are seen from their outer side, so neighbours along the path never block the view
    if (Math.abs(p.x) > 3 && world.zigzag) dir.add(new THREE.Vector3(Math.sign(p.x) * 1.4, 0, 0.5)).normalize();
    // a station that frames something beyond it (Meru) is seen from the far side of that thing
    if (v.toward) dir.set(p.x - v.toward[0], 0, p.z - v.toward[1]).normalize();
    if (v.side) dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), v.side);
    const narrow = container.clientWidth < 700, dist = v.dist * (narrow ? 1.45 : 1);
    const pos = target.clone().addScaledVector(dir, dist); pos.y = Math.max(pos.y + v.height, heightAt(pos.x, pos.z) + 2.5);
    // on a wide screen the card covers the left: shift the view so the station sits right of centre
    // on a phone the card covers the lower half: aim lower so the station sits in the clear upper half
    if (narrow) target.y -= dist * 0.24;
    if (!narrow) { const side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(dist * 0.2); pos.add(side); target.add(side); }
    return { pos, target };
  }
  function flyTo(pos, target, dur = 2.2, then) {
    if (reduce) { camera.position.copy(pos); controls.target.copy(target); controls.update(); then?.(); return; }
    flight = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target, start: clock.getElapsedTime(), dur, then, lift: Math.min(14, camera.position.distanceTo(pos) * 0.18) };
  }
  // walking freely: to any point of the land (a mission's site), along the path and then straight to it
  // the yatri set down at a point at once (prapti; coming back from another world), the camera with them
  function place(x, z, heading) {
    if (!Y) return; V?.leave(); Y.camTo = null;
    Y.pos.set(x, real.standHeight(x, z), z); Y.vy = Y.foot = Y.pos.y; Y.air = false; Y.mantle = null; Y.fall = 0; Y.auto = Y.held = null; Y.speed = 0; if (heading != null) Y.heading = heading;
    // the camera comes too: behind the way the yatri faces, at its usual distance and height
    const h = Y.heading; camera.position.set(x - Math.sin(h) * CAM.back, Y.pos.y + CAM.up, z - Math.cos(h) * CAM.back); controls.target.set(Y.pos.x, Y.pos.y + CAM.up0, Y.pos.z); Y.shx = Y.shz = 0; Y.sh = 0;
  }
  function go(i) {
    i = Math.max(0, Math.min(stations.length - 1, i));
    // walking freely, no guide walks the yatri there: the map opens on the place, and the walk is theirs
    if (Y) { map?.open(aim(i)); return; }
    current = i; currentPit = -1; pits.forEach((p) => p.group.scale.setScalar(1));
    container.classList.toggle('show-pits', stations[i].s.kind === 'narakas');
    stations.forEach((st, k) => st.label.element.classList.toggle('here', k === i));
    const { pos, target } = viewFor(i);
    const here = statues.filter((x) => within(x.holder, stations[i].g));
    flyTo(pos, target, 2.4, () => here.forEach((x) => { if (x.start < 0 && !x.wantStart) { if (x.ready) x.start = clock.getElapsedTime() + x.delay; else x.wantStart = true; } }));
    onStation?.(i);
  }
  function pickPit(i) {
    const k = stations.findIndex((st) => st.s.kind === 'narakas'); if (k < 0) return;
    // walking freely: the yatri goes to stand at the pit's edge, and its card opens at once
    if (Y) {
      currentPit = i; pits.forEach((p, j) => p.group.scale.setScalar(j === i ? 1.35 : 1));
      const pg = stations[k].g.position, pit = pits[i], out = new THREE.Vector2(pit.x, pit.z).normalize();
      Y.auto = { i: k, x: pg.x + pit.x + out.x * 3.4, z: pg.z + pit.z + out.y * 3.4, far: false }; // places passed on the way stay closed
      if (current !== k) arrive(k);
      onPit?.(i); return;
    }
    if (current !== k) { current = k; container.classList.add('show-pits'); stations.forEach((st, j) => st.label.element.classList.toggle('here', j === k)); onStation?.(k); }
    currentPit = i; pits.forEach((p, j) => p.group.scale.setScalar(j === i ? 1.35 : 1));
    const pg = stations[k].g.position, pit = pits[i], wp = new THREE.Vector3(pg.x + pit.x, pg.y, pg.z + pit.z);
    const out = new THREE.Vector3(pit.x, 0, pit.z).normalize();
    flyTo(wp.clone().addScaledVector(out, 9).add(new THREE.Vector3(0, 6, 0)), wp.clone().add(new THREE.Vector3(0, 1, 0)), 1.6);
    onPit?.(i);
  }

  // ---- picking: a click (not a drag) on a station or a pit ----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
  const onDown = (e) => { down = [e.clientX, e.clientY]; };
  const onUp = (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; down = null;
    const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(pickables, false)[0]; if (!h) return;
    if (h.object.userData.pit != null) pickPit(h.object.userData.pit); else if (!free && h.object.userData.station != null && h.object.userData.station !== current) go(h.object.userData.station);
  };
  renderer.domElement.addEventListener('pointerdown', onDown); renderer.domElement.addEventListener('pointerup', onUp);
  // the user taking the controls cancels a flight in progress
  const onStart = () => { if (flight && clock.getElapsedTime() - flight.start > 0.3) { const f = flight; flight = null; f.then?.(); } };
  controls.addEventListener('start', onStart);

  // ---- the loop ----
  const FORM = 2.6, HOLD = 0.3, REVEAL = 1.7, wp = new THREE.Vector3(); let first = true;
  const TINT = { rain: [0.93, 0.98, 1.06], snow: [0.95, 0.99, 1.06] }; // (the grade's cast in rain and snow, below)
  // the frame rate: at most 60 on a phone, and 30 while nothing moves (gfx.js). Still means: no touch, key or wheel
  // for a moment, no flight, the yatri standing with nothing hunting it, no inner enemy met, and no statue forming
  const gate = frameGate(); let touchedAt = 0;
  const touched = () => { touchedAt = performance.now(); };
  const WAKE = ['pointerdown', 'pointermove', 'keydown', 'wheel'];
  WAKE.forEach((ev) => addEventListener(ev, touched, { passive: true }));
  const forming = (t) => statues.some((st) => st.ready && st.start >= 0 && t >= st.start && !st.done);
  const isStill = (now, t) => now - touchedAt > 1500 && !flight && !forming(t)
    && (!Y || (Y.speed < 0.05 && !Y.auto && !Y.dragging && !Y.dead && !Y.busy?.()));
  // ---- camera shake (the game-feel skill): trauma 0..1, added by a life's blows (fx.js) and decaying in real time;
  // the shake is trauma² of a small offset made of summed sines (smooth, never a fresh random jump each frame), laid
  // on the camera just for the frame's render and taken off again, so the follow and the controls never see it ----
  let trauma = 0, shakeAt = 0; const shakeOff = new THREE.Vector3();
  function shaken(now) {
    const dt = Math.min(0.1, Math.max(0, (now - shakeAt) / 1000)); shakeAt = now;
    trauma = Math.max(0, trauma - dt * 1.8); if (!trauma) return false;
    const s = trauma * trauma, q = now / 1000;
    shakeOff.set((Math.sin(q * 41) + Math.sin(q * 67.3)) * 0.3 * s, (Math.sin(q * 53.1) + Math.sin(q * 29.7)) * 0.2 * s, (Math.sin(q * 47.9) + Math.sin(q * 71.2)) * 0.3 * s);
    camera.position.add(shakeOff); return true;
  }
  let opened = !settled, built = opened || !warm, builtBy = Infinity, openBy = 0, bornRuns = false, soloAt = 0;
  const loop = (now) => {
    const t0 = clock.getElapsedTime(), still = !first && opened && isStill(now, t0) && !trauma;
    // a birth has a small scene of its own: while it plays (or waits, ready, under the veil) the world is not drawn
    if (B0?.solo) {
      if (!gate(now)) return; const dt = bornRuns ? Math.min(0.1, (now - soloAt) / 1000) : 0; soloAt = now; lastT = t0; probe = null;
      B0.update(dt); if (B0.solo) { renderer.render(B0.scene, B0.camera); return; }
    }
    if (!gate(now, still)) return;
    const t = t0; time.value = reduce ? 0 : t;
    if (flight) {
      const k = Math.min(1, (t - flight.start) / flight.dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      camera.position.lerpVectors(flight.p0, flight.p1, e); camera.position.y += Math.sin(Math.PI * e) * flight.lift;
      controls.target.lerpVectors(flight.t0, flight.t1, e);
      if (k >= 1) { const f = flight; flight = null; f.then?.(); }
    }
    const dtF = Math.max(0, t - lastT);
    if (Y) { walk(Math.min(0.05, t - lastT), t); map?.update(t); lifeSys?.update(Math.min(0.05, t - lastT), t); }
    for (const f of tickers) f(Math.min(0.05, t - lastT), t); // (a birth being shown, the weather: things that play over the world)
    if (weather && Y) weather.update(Math.min(0.05, t - lastT), Y.pos);
    airFx?.update(t, camera);
    // rain and snow cast the grade a little cooler, as strongly as they fall; dry weather leaves it as it is
    if (composer.grade && weather) { const S = weather.state, c = TINT[S.kind], sk = c ? S.k : 0, u = composer.grade.uTint.value, k = 1 - Math.exp(-0.6 * Math.min(0.05, t - lastT)); if (c) { u.r += (1 + (c[0] - 1) * sk - u.r) * k; u.g += (1 + (c[1] - 1) * sk - u.g) * k; u.b += (1 + (c[2] - 1) * sk - u.b) * k; } else { u.r += (1 - u.r) * k; u.g += (1 - u.g) * k; u.b += (1 - u.b) * k; } }
    lastT = t; lamps?.update(Y.pos); if (Y) real?.grassWho?.set(Y.pos.x, Y.vy ?? Y.pos.y, Y.pos.z); if (opened) warm?.update(t);
    controls.update();
    for (const st of statues) {
      if (!st.ready) continue;
      // turn the figure (and its statue) to face the visitor
      st.holder.getWorldPosition(wp); { const dx = camera.position.x - wp.x, dz = camera.position.z - wp.z, to = Math.atan2(dx, dz), far = dx * dx + dz * dz > 3600;
        // (it looks to where the visitor came from, and turns its head and shoulders after them only so far: walk round it and its side and back are seen)
        if (!st.body || far || st.front === undefined) st.front = to; const off = Math.atan2(Math.sin(to - st.front), Math.cos(to - st.front)), lim = Math.max(-0.55, Math.min(0.55, off)) * (Math.abs(off) > 2.2 ? (Math.PI - Math.abs(off)) / 0.94 : 1);
        st.fig.rotation.y = st.front + lim - yawAbove(st.holder); }
      st.U.uScale.value = scaleNow;
      if (st.start < 0 || t < st.start) { st.U.uForm.value = 0; st.U.uReveal.value = 0; st.points.visible = false; continue; }
      st.points.visible = !st.done || st.stay > 0;
      const k = t - st.start, form = reduce ? 1 : Math.min(1, k / FORM), rev = st.emb ? 0 : reduce ? 1 : Math.min(1, Math.max(0, (k - FORM - HOLD) / REVEAL));
      st.U.uForm.value = form; st.U.uReveal.value = rev;
      if (st.body) for (const m of st.body) { m.visible = rev > 0; m.material.opacity = rev * rev * (3 - 2 * rev); }
      // revealed: the rest have faded to nothing, and only the sparkles left on the statue are drawn
      if (rev >= 1 && !st.done) { st.done = true; st.points.geometry.setDrawRange(0, st.stay); }
    }
    real?.update(time.value);
    for (const [o, sp] of spinners) o.rotation.y = t * sp;
    floaters.forEach(([o, y], i) => { o.position.y = y + Math.sin(t * 0.8 + i * 1.7) * 0.5; });
    // only nearby stations are named, so distant labels never pile up
    stations.forEach((st, i) => { const far = i === current || camera.position.distanceTo(st.g.position) > 52; if (st.far !== far) { st.far = far; st.label.element.classList.toggle('far', far); } });
    pits.forEach((p, i) => { p.disk.rotation.z = t * (0.4 + (i % 3) * 0.15); p.glow.material.opacity = 0.55 + 0.25 * Math.sin(t * 1.7 + i); });
    const near = drawnIn(Math.min(0.05, dtF)), shook = shaken(now);
    // (the land's shadows are drawn once, with all that casts them)
    if (cull) { if (renderer.shadowMap.enabled && renderer.shadowMap.needsUpdate) cull.all(); else cull.update(); }
    waterFx?.update(t);
    // (what is not shown has no need to know where it stands)
    if (Y) for (const o of scene.children) o.matrixWorldAutoUpdate = o.visible;
    // (behind the veil nothing is drawn until the shaders are built: a drawing waits for each in turn, where the driver
    // could be building them side by side)
    if (!opened && !built) built = t > builtBy || real.settling === false && warm.ready();
    if (built) composer.render(); labels.render(scene, camera);
    if (shook) camera.position.sub(shakeOff);
    if (near) camera.position.add(pullOff);
    if (first) { first = false; openBy = t + 24; builtBy = t + 18; if (opened) onReady?.(); }
    B0?.update(0);
    if (opened) { adapt(t, still); return; }
    // (the veil is still up: the world settles, then its quality is chosen; never longer than twenty seconds)
    if ((!real?.settling && built && fit(t)) || t > openBy) { opened = true; probe = null; if (bornNow && Y && !reduce) readyBirth(); onReady?.(); }
  };

  // ---- adaptive resolution: a world that cannot keep up renders fewer pixels, never below the screen's own size;
  // one that later keeps up with room to spare wins them back, a step at a time, never to a size that was too slow ----
  // Measured only once the world has settled (the veil lifted on the first frame; the photographed sky, the models
  // and the one shadow render done: realWorlds.js), as the median frame of two seconds, so a hitch does not count.
  const PR_MAX = renderer.getPixelRatio();
  // (a phone may go a little under its own size: at its density that is hardly seen)
  const PR_MIN = gfxPhone() && devicePixelRatio >= 1.5 ? 0.75 : 1;
  let probe = null, prevT = -1, ceil = Infinity, lite = false;
  const setPR = (pr) => { renderer.setPixelRatio(pr); composer.setPixelRatio(pr); PR.value = pr; resize(); };
  // Auto, and still too slow at the screen's own size: the shadows and the bloom go
  function goLite() {
    lite = true; renderer.shadowMap.enabled = false; bloom.enabled = false; if (waterFx) waterFx.off = true; container.classList.toggle('graded', !!Y);
    scene.traverse((o) => [].concat(o.material || []).forEach((m) => { m.needsUpdate = true; }));
  }
  // (between the mirror and the shadows: the bloom, whose full-screen passes cost more than either on a laptop's own graphics)
  const dropBloom = () => { bloom.enabled = false; container.classList.toggle('graded', !!Y); };
  const area = () => container.clientWidth * container.clientHeight;
  const keepFit = () => saveFit(world.id, area(), { pr: renderer.getPixelRatio(), lite, off: !!waterFx?.off, plain: !bloom.enabled, simple: !!real?.simple });
  const applyFit = () => { const f = fitFor(world.id, area()); if (!f) return false; if (f.off && waterFx) waterFx.off = true; if (f.plain && bloom.enabled) dropBloom(); if (f.simple) real?.simpler?.(); if (f.lite) goLite(); if (f.pr < renderer.getPixelRatio()) setPR(Math.max(PR_MIN, f.pr)); return true; };
  // the quality chosen behind the veil: a few frames are timed, and what is too slow given up, all at once if far too
  // slow; true once a measure changes nothing (or after seven seconds). A device already measured starts from its fit
  let known = false, fitEnd = 0, skip = 0, fitPrev = 0, fitFt = [];
  function fit(t) {
    if (!fitEnd) { fitEnd = t + 7; skip = 2; }
    if (skip-- > 0) { fitPrev = t; if (!fitFt.length) fitEnd = Math.max(fitEnd, t + 3); return known && skip < 0; } // (the first frames, when the shaders are made ready, may take seconds: not counted)
    if (known) return true;
    fitFt.push(t - fitPrev); fitPrev = t; if (fitFt.length < 5) return t > fitEnd;
    const fps = 1 / Math.max(1e-4, fitFt.sort((a, b) => a - b)[2]), pr = renderer.getPixelRatio(), auto = gfxChoice() === 'auto'; fitFt = []; skip = 2;
    if (fps >= 45) { keepFit(); return true; }
    if (auto && fps < 18 && !lite) { if (bloom.enabled || real?.simpler?.()) { dropBloom(); real?.simpler?.(); if (waterFx) waterFx.off = true; } else goLite(); if (pr > 1) setPR(1); }
    else if (auto && waterFx?.mirror && !waterFx.off) waterFx.off = true;
    else if (pr > 1) setPR(Math.max(1, pr - (fps < 30 ? 0.5 : 0.25)));
    else if (auto && fps < 30 && bloom.enabled) dropBloom();
    else if (auto && fps < 34 && real?.simpler?.()) { /* the ground at one scale, without relief */ }
    else if (auto && fps < 30 && !lite) goLite();
    else { keepFit(); return true; }
    keepFit(); return t > fitEnd;
  }
  function adapt(t, still) {
    const ft = t - prevT; prevT = t;
    // (held to 30 while still, the frames say nothing of what the device could do: not measured then, unless they are
    // slower than that)
    if (real?.settling || (still && ft < 0.045)) { probe = null; return; }
    if (!probe) { probe = { from: t + 2.5, ft: [] }; return; } // let the first flight and shader compilation settle
    if (t < probe.from) return;
    probe.ft.push(ft);
    if (t - probe.from < 2) return;
    const s = probe.ft.sort((a, b) => a - b), fps = 1 / Math.max(1e-4, s[s.length >> 1]), pr = renderer.getPixelRatio();
    probe = { from: t + 1, ft: [] }; // measured again, a second after any change
    // On a phone only the number of pixels is changed in play: giving up the shadows or the ground's detail has every
    // shader built again, a freeze worse than what it cures. That is kept for the next visit, which begins with it done
    if (gfxPhone() && gfxChoice() === 'auto') {
      if (fps < 45 && pr > PR_MIN) { ceil = pr; setPR(Math.max(PR_MIN, pr - (fps < 30 ? 0.5 : 0.25))); keepFit(); }
      else if (fps < 34 && !lite) { saveFit(world.id, area(), { pr, lite: true, off: true, plain: true, simple: true }); probe.from = t + 30; }
      else if (fps > 57 && pr < PR_MAX && pr + 0.25 < ceil) { setPR(Math.min(PR_MAX, pr + 0.25)); keepFit(); }
      else probe.from = t + 5;
      return;
    }
    // far too slow: all that can be given up without changing the look much, at once
    if (fps < 18 && gfxChoice() === 'auto' && !lite && (bloom.enabled || pr > 1)) { if (waterFx) waterFx.off = true; dropBloom(); real?.simpler?.(); if (pr > 1) { ceil = pr; setPR(1); } keepFit(); }
    // (Graphics: Auto: the water's mirror goes first, as it costs the same at any size: water.js)
    else if (fps < 45 && waterFx?.mirror && !waterFx.off && gfxChoice() === 'auto') { waterFx.off = true; keepFit(); }
    else if (fps < 45 && pr > 1) { ceil = pr; setPR(Math.max(1, pr - (fps < 30 ? 0.5 : 0.25))); keepFit(); }
    else if (fps < 30 && gfxChoice() === 'auto' && bloom.enabled) { dropBloom(); keepFit(); }
    else if (fps < 34 && gfxChoice() === 'auto' && real?.simpler?.()) keepFit();
    else if (fps < 30 && gfxChoice() === 'auto' && !lite) { goLite(); keepFit(); }
    else if (fps > 57 && pr < PR_MAX && pr + 0.25 < ceil) { setPR(Math.min(PR_MAX, pr + 0.25)); keepFit(); }
    else probe.from = t + 5; // steady: look again in a while
  }

  // ---- keyboard: arrows walk the path ----
  const onKey = (e) => { if (Y || /input|textarea|select/i.test(document.activeElement?.tagName)) return; // walking freely, the arrows steer the yatri
    if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); } };
  addEventListener('keydown', onKey);

  // ---- a birth, made ready behind the veil and drawn once there, so that its first frame is not a slow one ----
  let bornDone = null;
  function readyBirth() {
    B0 = createBirth({ glowTex, container, sound, quality: gfxLite() || lite ? 'low' : 'high' }, () => { B0 = null; bornDone?.(); });
    B0.resize(container.clientWidth || 1, container.clientHeight || 1); B0.prime(renderer);
  }

  // ---- the start: every shader is asked for at once and waited for without holding the page still (where the browser
  // can compile them side by side), then the world is drawn ----
  known = applyFit();
  { const go0 = () => { if (!disposed) renderer.setAnimationLoop(loop); };
    renderer.setRenderTarget(bloom.enabled ? composer.composer.readBuffer : null);
    const compiled = renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(); renderer.setRenderTarget(null);
    Promise.race([compiled, new Promise((r) => setTimeout(r, 12000))]).then(go0, go0); }

  return {
    count: stations.length, get current() { return current; }, get pit() { return currentPit; },
    // walking freely: the station last reached or set out for, so "walk on" continues from there
    free, get last() { return free ? lastAim : current; }, sound, pilgrim: Y?.y || null, get moved() { return Y?.moved || 0; },
    trauma(n) { trauma = Math.min(1, trauma + Math.max(0, n)); touched(); }, camera, weather, ruins: real?.ruins || [], finds: real?.finds || [], jump: () => jump(), air: airFx, water: waterFx,
    // a new life's birth, shown where the yatri stands (birth.js); resolves when it is over or skipped
    birth() {
      if (!Y || reduce) return Promise.resolve();
      return new Promise((res) => {
        if (!B0) readyBirth();
        const b = B0, skip = () => b.skip(), skipKey = (e) => { if (!e.repeat) b.skip(); };
        // (dispose() ends it too)
        bornDone = endBirth = () => { endBirth = bornDone = null; if (B0 === b) { B0 = null; b.dispose(); } removeEventListener('keydown', skipKey); removeEventListener('pointerdown', skip); touched(); res(); };
        soloAt = performance.now(); bornRuns = true; addEventListener('keydown', skipKey); addEventListener('pointerdown', skip);
      });
    },
    go, place, aim: (i) => (Y && stations[i] ? aim(i) : null), vehicles: V, real, showMap: (mark) => map?.open(mark), next: () => go(current + 1), prev: () => go(current - 1), pickPit,
    nextPit: (d) => pickPit((currentPit + d + NARAKAS.length) % NARAKAS.length),
    dispose() {
      disposed = true; wild?.dispose(); endBirth?.(); B0?.dispose(); B0 = null; renderer.setAnimationLoop(null); V?.dispose(); WAKE.forEach((ev) => removeEventListener(ev, touched)); ro.disconnect(); removeEventListener('keydown', onKey); lifeSys?.dispose(); sound?.dispose(); Y?.y.dispose();
      removeEventListener('keydown', onWalkKey); removeEventListener('keyup', onWalkKey); removeEventListener('blur', onBlur); map?.dispose();
      controls.removeEventListener('start', onStart); controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onDown); renderer.domElement.removeEventListener('pointerup', onUp);
      disposables.forEach((x) => x.dispose?.()); composer.dispose();
      renderer.dispose(); renderer.forceContextLoss(); container.innerHTML = '';
    },
  };
}
