// The Brahmanda explorer: a golden cosmic egg holding the fourteen lokas as stacked discs on the
// axis of Meru, with the Sun, Moon, grahas, Saptarishi and Dhruva turning between Bhur and Svar,
// Ananta Shesha and the Garbhodaka waters below, and Vaikuntha shining outside the shell.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { post } from './post.js';
import { gfxPR, gfxLow, frameGate } from './gfx.js';
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- procedural surfaces: smooth value noise painted onto canvases ----
function noise2(seed) {
  const p = new Uint8Array(512); let s = seed;
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  // Value noise: a random height at each lattice point, blended smoothly, so no point is forced to zero.
  const val = (X, Y) => p[p[X & 255] + (Y & 255)] / 127.5 - 1;
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = fade(x - X), v = fade(y - Y);
    return (1 - v) * ((1 - u) * val(X, Y) + u * val(X + 1, Y)) + v * ((1 - u) * val(X, Y + 1) + u * val(X + 1, Y + 1)); };
}
// Offsetting and rotating each octave hides the lattice that gradient noise leaves at whole numbers.
const fbm = (n, x, y, oct = 5) => { let a = 0, amp = 0.5, fr = 1; for (let i = 0; i < oct; i++) { const c = Math.cos(i * 0.9), s = Math.sin(i * 0.9), X = (x * c - y * s) * fr + 0.37 + i * 17.13, Y = (x * s + y * c) * fr + 0.61 + i * 9.71; a += amp * n(X, Y); amp *= 0.5; fr *= 2.03; } return a; };
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
// kind: 'sun' granulation, 'rock' cratered, 'bands' gas giant, 'clouds' veiled
function surfaceTexture(kind, c1, c2, seed = 1) {
  const w = 512, h = 256, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), img = g.createImageData(w, h), n = noise2(seed), A = hex(c1), B = hex(c2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w * 8, v = y / h * 4; let t;
    if (kind === 'bands') t = 0.5 + 0.5 * Math.sin(v * 5.5 + fbm(n, u * 0.6, v * 2, 4) * 3.2);
    else if (kind === 'sun') t = 0.5 + fbm(n, u * 3, v * 3, 4) * 1.1;
    else if (kind === 'clouds') t = 0.5 + fbm(n, u * 1.2, v * 3, 5) * 0.9;
    else t = 0.55 + fbm(n, u * 1.5, v * 1.5, 6) * 1.2;
    t = Math.max(0, Math.min(1, t)); const i = (y * w + x) * 4;
    img.data[i] = A[0] + (B[0] - A[0]) * t; img.data[i + 1] = A[1] + (B[1] - A[1]) * t; img.data[i + 2] = A[2] + (B[2] - A[2]) * t; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  if (kind === 'rock') { const r = noise2(seed + 9); for (let k = 0; k < 70; k++) { const cx = Math.abs(r(k * 1.3, 0.7)) * w * 1.6 % w, cy = Math.abs(r(0.3, k * 1.7)) * h * 1.6 % h, rr = 2 + Math.abs(r(k, k)) * 14;
    const gr = g.createRadialGradient(cx, cy, rr * 0.2, cx, cy, rr); gr.addColorStop(0, 'rgba(0,0,0,.28)'); gr.addColorStop(0.8, 'rgba(0,0,0,.12)'); gr.addColorStop(1, 'rgba(255,255,255,.18)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}
import { LOKAS, lokaById } from '../data/lokas.js';
import { GRAHAS } from '../data/grahas.js';

// Height of each realm on the axis (scene units). Bhurloka sits at 0.
export const Y = { satya: 40, tapa: 35, jana: 30, mahar: 25, svar: 20, bhuvar: 3, bhur: 0,
  atala: -5, vitala: -10, sutala: -15, talatala: -20, mahatala: -25, rasatala: -30, patala: -35 };
const GY = { rahu: 4.6, surya: 5.6, chandra: 7, nakshatra: 8.4, shukra: 9.6, budha: 10.8, mangala: 12, brihaspati: 13.2, shani: 14.4, saptarishi: 16, dhruva: 17.6 };
const EGG = { R: 34, yc: -2, half: 49 };
const eggR = (y) => { const u = (y - EGG.yc) / EGG.half; return u <= -1 || u >= 1 ? 0 : EGG.R * Math.sqrt(1 - u * u) * (1 - 0.12 * u); };

export function mountCosmos(container, { onFocus, onHover } = {}) {
  // (no antialiasing on the canvas: every frame goes through the bloom's composer, whose target is multisampled: post.js)
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false });
  renderer.setPixelRatio(gfxPR());
  renderer.setClearColor(0x02040c);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-hidden', 'true'); container.appendChild(renderer.domElement); // (the labels are the way in for a screen reader)
  const labels = new CSS2DRenderer();
  labels.domElement.style.cssText = 'position:absolute;inset:0;pointer-events:none';
  container.appendChild(labels.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 3000);
  const HOME = { pos: new THREE.Vector3(86, 26, 118), target: new THREE.Vector3(0, 2, 0) };
  camera.position.copy(HOME.pos);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.07;
  controls.minDistance = 6; controls.maxDistance = 420; controls.target.copy(HOME.target);
  controls.autoRotate = !reduceMotion(); controls.autoRotateSpeed = 0.25;

  scene.add(new THREE.AmbientLight(0x8090c0, 0.55));
  const key = new THREE.PointLight(0xffe2a0, 2.2, 0, 0); key.position.set(0, GY.surya, 0); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfd0ff, 0.9); rim.position.set(-60, 80, 40); scene.add(rim);

  const pickables = [];
  const objects = {}; // id -> { obj, label, kind }
  const tex = (draw, size = 512) => { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const glowTex = tex((g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); }, 128);
  const glow = (color, size, opacity = 1) => { const m = new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }); const s = new THREE.Sprite(m); s.scale.setScalar(size); return s; };
  const label = (text, sa, cls = '', id) => {
    const el = document.createElement('div'); el.className = 'cosmos-label ' + cls; el.innerHTML = text + (sa ? `<small>${sa}</small>` : '');
    if (id) { el.dataset.id = id; el.addEventListener('click', (e) => { e.stopPropagation(); focus(id); }); el.addEventListener('pointerenter', () => hover(id)); el.addEventListener('pointerleave', () => hover(null));
      // a world's name is a button for the keyboard too: Tab to it, Enter or Space to fly there
      el.tabIndex = 0; el.setAttribute('role', 'button');
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); focus(id); } });
      el.addEventListener('focus', () => hover(id)); el.addEventListener('blur', () => hover(null)); }
    return new CSS2DObject(el);
  };

  // ---- the celestial sky: a painted nebula dome, a band of the heavens, and twinkling stars ----
  const timeU = { value: 0 }; // shared clock for every celestial shader
  {
    const NOISE = 'float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}' +
      'float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}' +
      `float fbm(vec3 p){float a=0.,s=.5;for(int i=0;i<${gfxLow() ? 3 : 6};i++){` + 'a+=s*n3(p);p*=2.03;s*=.5;}return a;}';
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1800, 64, 32), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: { uTime: timeU },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float uTime; varying vec3 vD; ${NOISE}
        void main(){
          vec3 d = vD;
          // a galactic band along a tilted great circle
          float bd = dot(d, normalize(vec3(.32,.88,-.34))) * 3.2; float band = exp(-bd * bd); // (not pow(bd, 2.): pow of a negative number is NaN on many GPUs, and the bloom spreads a NaN into black blocks)
          float cl = fbm(d*3.2 + vec3(0., uTime*.004, 0.));
          float wisps = fbm(d*7. + cl*1.6);
          vec3 c = vec3(.006,.01,.03);
          c += vec3(.16,.09,.34) * smoothstep(.45,.9,cl) * .55;           // violet nebula
          c += vec3(.05,.13,.34) * smoothstep(.5,.95,fbm(d*2.4+7.)) * .6;  // deep blue clouds
          c += vec3(.42,.27,.08) * band * smoothstep(.35,.85,wisps) * .55; // golden band of light
          c += vec3(.25,.22,.35) * band * .12;
          c *= .9 + .1 * n3(d*60.);
          gl_FragColor = vec4(c, 1.);
        }` }));
    scene.add(dome);

    const n = 7000, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), ph = new Float32Array(n);
    const axisB = new THREE.Vector3(0.32, 0.88, -0.34).normalize();
    for (let i = 0; i < n; i++) {
      // a third of the stars crowd into the band of the heavens
      let v = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize();
      if (i % 3 === 0) { v.sub(axisB.clone().multiplyScalar(v.dot(axisB) * (0.85 + Math.random() * 0.15))).normalize(); }
      v.multiplyScalar(700 + Math.random() * 900); pos.set([v.x, v.y, v.z], i * 3);
      const w = Math.random(); col.set(w < 0.12 ? [1, 0.8, 0.5] : w < 0.32 ? [0.7, 0.82, 1] : w < 0.38 ? [1, 0.7, 0.85] : [1, 1, 1], i * 3);
      size[i] = Math.random() < 0.02 ? 5 + Math.random() * 4 : 1 + Math.pow(Math.random(), 3) * 3.2; ph[i] = Math.random() * 6.283;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
    // a calm twinkle: each star between 80% and full brightness, once every 6 to 12 seconds, at a steady size
    // (a deeper, faster pulse, or a size that changes, made the small stars blink)
    scene.add(new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
      uniforms: { uTime: timeU, uPR: { value: gfxPR() } },
      vertexShader: 'uniform float uTime; uniform float uPR; attribute float aSize; attribute float aPhase; varying vec3 vC; varying float vT; void main(){ vC = color; vT = .9 + .1*sin(uTime*(.5+fract(aPhase)*.5) + aPhase*7.); gl_PointSize = aSize * uPR; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec3 vC; varying float vT; void main(){ vec2 p = gl_PointCoord-.5; float d = length(p); float core = smoothstep(.5,.0,d); float cross = max(smoothstep(.06,.0,abs(p.x))*smoothstep(.5,.1,abs(p.y)), smoothstep(.06,.0,abs(p.y))*smoothstep(.5,.1,abs(p.x))); gl_FragColor = vec4(vC*(core*core + cross*.6)*vT, 1.); }' })));
  }
  const eggProfile = (scale = 1, from = -1, to = 1, steps = 64) => { const pts = []; for (let i = 0; i <= steps; i++) { const u = from + (to - from) * (i / steps), y = EGG.yc + u * EGG.half; pts.push(new THREE.Vector2(Math.max(0.001, eggR(y) * scale), y)); } return pts; };
  const others = new THREE.Group(); scene.add(others);
  {
    const geo = new THREE.LatheGeometry(eggProfile(1, -1, 1, 32), 32);
    for (let i = 0; i < 26; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xf2b544, transparent: true, opacity: 0.12 + Math.random() * 0.16, wireframe: true }));
      const a = Math.random() * Math.PI * 2, r = 260 + Math.random() * 280, h = (Math.random() - 0.5) * 300;
      m.position.set(Math.cos(a) * r, h, Math.sin(a) * r); m.scale.setScalar(0.08 + Math.random() * 0.22); m.rotation.z = (Math.random() - 0.5) * 0.6;
      if (i === 0) {
        // One of the other eggs is named, so the golden shapes around the scene make sense.
        m.position.set(170, 40, -150); m.scale.setScalar(0.3);
        const l = label('Other Brahmandas', 'universes without number', 'other-eggs'); l.position.set(0, -62, 0); m.add(l);
      }
      others.add(m);
    }
  }

  // ---- the shell of the Brahmanda ----
  const shellMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0xf2b544) }, uFade: { value: 1 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); vY = position.y; gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float uTime; uniform vec3 uColor; uniform float uFade; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float f = pow(max(0., 1. - abs(dot(vN, vV))), 2.6); float band = .5 + .5*sin(vY*1.6 - uTime*.8); gl_FragColor = vec4(uColor * (f*1.25 + .04 + band*.03) * uFade, (f*.85 + .05) * uFade); }',
  });
  const shell = new THREE.Mesh(new THREE.LatheGeometry(eggProfile(1), 128), shellMat); scene.add(shell);
  const shellLines = new THREE.Group(); scene.add(shellLines);
  for (let k = -9; k <= 9; k++) {
    const y = EGG.yc + (k / 10) * EGG.half, r = eggR(y); if (r < 1) continue;
    const c = new THREE.EllipseCurve(0, 0, r, r).getPoints(128).map((p) => new THREE.Vector3(p.x, y, p.y));
    shellLines.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(c), new THREE.LineBasicMaterial({ color: 0xf2b544, transparent: true, opacity: 0.08 })));
  }
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2, pts = eggProfile(1.001, -1, 1, 80).map((p) => new THREE.Vector3(Math.cos(a) * p.x, p.y, Math.sin(a) * p.x));
    shellLines.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xf2b544, transparent: true, opacity: 0.06 })));
  }
  objects.brahmanda = { obj: shell, kind: 'shell' };

  // ---- Garbhodaka waters and Ananta Shesha ----
  const waterTop = -38.5;
  const water = new THREE.Mesh(new THREE.LatheGeometry(eggProfile(0.985, -1, (waterTop - EGG.yc) / EGG.half, 40), 96),
    new THREE.MeshPhysicalMaterial({ color: 0x1d4fa8, emissive: 0x0a2a6b, emissiveIntensity: 0.6, transparent: true, opacity: 0.55, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false }));
  scene.add(water);
  const waterSurf = new THREE.Mesh(new THREE.CircleGeometry(eggR(waterTop) * 0.985, 96), new THREE.MeshPhysicalMaterial({ color: 0x3a74d8, emissive: 0x123a8a, emissiveIntensity: 0.7, transparent: true, opacity: 0.5, roughness: 0.15, depthWrite: false }));
  waterSurf.rotation.x = -Math.PI / 2; waterSurf.position.y = waterTop; scene.add(waterSurf);
  waterSurf.userData.id = 'garbhodaka'; pickables.push(waterSurf);
  { const l = label('Garbhodaka Ocean', 'गर्भोदक', 'minor', 'garbhodaka'); l.position.set(eggR(waterTop) * 0.7, waterTop - 3, 0); scene.add(l); objects.garbhodaka = { obj: waterSurf, label: l, kind: 'realm' }; }

  const ananta = new THREE.Group(); ananta.position.y = -40.5; scene.add(ananta);
  {
    const pts = []; for (let i = 0; i <= 220; i++) { const t = i / 220, a = t * Math.PI * 7, r = 4 + t * 9; pts.push(new THREE.Vector3(Math.cos(a) * r, -t * 2.2, Math.sin(a) * r)); }
    const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.9, 12), new THREE.MeshStandardMaterial({ color: 0xdcebfa, emissive: 0x4c7db5, emissiveIntensity: 0.45, roughness: 0.4 }));
    ananta.add(coil);
    for (let i = 0; i < 9; i++) {
      const a = (-0.55 + i * 0.1375) * Math.PI, hood = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 12), new THREE.MeshStandardMaterial({ color: 0xe8f4ff, emissive: 0x6d9ad0, emissiveIntensity: 0.5 }));
      hood.scale.set(1, 1.4, 0.45); hood.position.set(Math.cos(a) * 3.2 + 4, 2.6 + Math.sin(a) * 1.5, Math.sin(a) * 0.6); hood.lookAt(4, 6, 6);
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0xf2b544 })); gem.position.z = 1.2; hood.add(gem); ananta.add(hood);
    }
    coil.userData.id = 'ananta'; pickables.push(coil);
    const l = label('Ananta Shesha', 'अनन्त शेष', '', 'ananta'); l.position.set(12, 2, 0); ananta.add(l); objects.ananta = { obj: ananta, label: l, kind: 'realm' };
  }

  // ---- the axis: Meru and the lotus stem through all worlds ----
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, Y.satya - Y.patala + 6, 12), new THREE.MeshBasicMaterial({ color: 0xf2b544, transparent: true, opacity: 0.55 }));
  axis.position.y = (Y.satya + Y.patala) / 2; scene.add(axis);

  // ---- celestial ornament ----
  const celestial = new THREE.Group(); scene.add(celestial);
  // A pillar of radiance up the axis, brightest towards Satyaloka, softly pulsing.
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, Y.satya - Y.patala + 14, 32, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: timeU },
    vertexShader: 'varying vec2 vU; varying vec3 vN; varying vec3 vV; void main(){ vU = uv; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float uTime; varying vec2 vU; varying vec3 vN; varying vec3 vV; void main(){ float edge = pow(abs(dot(vN, vV)), 2.5); float up = smoothstep(.0, 1., vU.y); float pulse = .75 + .25*sin(uTime*1.3 - vU.y*14.); float a = edge * (.05 + .22*up) * pulse; gl_FragColor = vec4(vec3(1., .86, .55)*a, a); }' }));
  pillar.position.y = (Y.satya + Y.patala) / 2 + 3; celestial.add(pillar);
  const crown = glow(0xfff1c8, 46, 0.75); crown.position.y = Y.satya + 5.5; celestial.add(crown);
  const crown2 = glow(0xffd27a, 90, 0.28); crown2.position.y = Y.satya + 4; celestial.add(crown2);

  // Three great rings of the heavens, tilted like an armillary sphere, studded with points of light.
  const rings = [];
  [[50, 0.32, 0.1, 0xf2b544], [57, -0.42, 0.9, 0xbfd0ff], [64, 0.14, 2.1, 0xffd9a0]].forEach(([rad, tilt, spin, col], k) => {
    const pivot = new THREE.Group(); pivot.rotation.set(tilt, spin, tilt * 0.6); celestial.add(pivot);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.12, 8, 320), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    pivot.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(rad + 1.4, 0.05, 6, 320), ring.material.clone()); ring2.material.opacity = 0.3; pivot.add(ring2);
    const beads = 27 + k * 9;
    for (let i = 0; i < beads; i++) { const a = (i / beads) * Math.PI * 2, s = glow(col, i % 9 === 0 ? 4.5 : 1.8, i % 9 === 0 ? 1 : 0.7); s.position.set(Math.cos(a) * rad, Math.sin(a) * rad, 0); ring.add(s); }
    rings.push({ ring, speed: (k % 2 ? -1 : 1) * (0.02 + k * 0.008) });
  });

  // A vast mandala halo in the plane of Bhurloka, the egg standing at its heart.
  const mandalaTex = tex((g, s) => {
    const c = s / 2; g.translate(c, c); g.strokeStyle = 'rgba(255,226,160,1)'; g.fillStyle = 'rgba(255,226,160,1)';
    const ring = (r, w, a = 1) => { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
    ring(c * 0.98, 3); ring(c * 0.94, 1, 0.6); ring(c * 0.62, 2.5); ring(c * 0.58, 1, 0.5); ring(c * 0.36, 2);
    g.globalAlpha = 0.85;
    for (let i = 0; i < 32; i++) { g.save(); g.rotate((i / 32) * Math.PI * 2); g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, c * 0.62); g.quadraticCurveTo(c * 0.07, c * 0.78, 0, c * 0.93); g.quadraticCurveTo(-c * 0.07, c * 0.78, 0, c * 0.62); g.stroke(); g.restore(); }
    for (let i = 0; i < 16; i++) { g.save(); g.rotate((i / 16) * Math.PI * 2 + 0.1); g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, c * 0.36); g.quadraticCurveTo(c * 0.1, c * 0.48, 0, c * 0.6); g.quadraticCurveTo(-c * 0.1, c * 0.48, 0, c * 0.36); g.stroke(); g.restore(); }
    g.globalAlpha = 0.35; g.lineWidth = 0.8; for (let i = 0; i < 96; i++) { const a = (i / 96) * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * c * 0.38, Math.sin(a) * c * 0.38); g.lineTo(Math.cos(a) * c * 0.6, Math.sin(a) * c * 0.6); g.stroke(); }
    g.globalAlpha = 0.9; for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * c * 0.96, Math.sin(a) * c * 0.96, i % 8 ? 2 : 5, 0, 7); g.fill(); }
    // two interlaced squares, the eight directions
    g.globalAlpha = 0.6; g.lineWidth = 1.5; for (const rot of [0, Math.PI / 4]) { g.save(); g.rotate(rot); g.strokeRect(-c * 0.62 * 0.707, -c * 0.62 * 0.707, c * 0.62 * 1.414, c * 0.62 * 1.414); g.restore(); }
  }, 1024);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.MeshBasicMaterial({ map: mandalaTex, color: 0xf2b544, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = -1; celestial.add(halo);

  // Motes of light rising through the worlds inside the egg, and a slower drift outside it.
  const MOTES = 900, mp = new Float32Array(MOTES * 3), ms = new Float32Array(MOTES), mph = new Float32Array(MOTES);
  for (let i = 0; i < MOTES; i++) {
    const inside = i < 650, y = -45 + Math.random() * 90, rr = inside ? Math.sqrt(Math.random()) * Math.max(2, eggR(y) * 0.85) : 40 + Math.random() * 45, a = Math.random() * 6.283;
    mp.set([Math.cos(a) * rr, y, Math.sin(a) * rr], i * 3); ms[i] = 0.4 + Math.random() * 1.2; mph[i] = Math.random();
  }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mg.setAttribute('aSpeed', new THREE.BufferAttribute(ms, 1)); mg.setAttribute('aPhase', new THREE.BufferAttribute(mph, 1));
  const motes = new THREE.Points(mg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: timeU, uPR: { value: gfxPR() } },
    vertexShader: 'uniform float uTime; uniform float uPR; attribute float aSpeed; attribute float aPhase; varying float vA; void main(){ vec3 p = position; float t = fract(aPhase + uTime*aSpeed*.012); p.y = -46. + mod(position.y + 46. + uTime*aSpeed*1.1, 92.); p.x += sin(uTime*.3 + aPhase*20.)*1.2; p.z += cos(uTime*.25 + aPhase*17.)*1.2; vA = smoothstep(-46.,-38.,p.y) * smoothstep(46.,36.,p.y) * (.8+.2*sin(uTime*.6+aPhase*40.)); vec4 mv = modelViewMatrix*vec4(p,1.); gl_PointSize = uPR * (2. + aSpeed*2.5) * (60./-mv.z); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,.0,d) * vA; gl_FragColor = vec4(vec3(1.,.88,.6)*a, a); }' }));
  celestial.add(motes);

  // ---- loka discs ----
  const discTop = (L) => tex((g, s) => {
    const [a, b] = L.colors, c = s / 2;
    const gr = g.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, s, s);
    g.globalAlpha = 0.35; g.strokeStyle = a; g.lineWidth = 2;
    if (L.tier === 'urdhva') { for (let i = 0; i < 48; i++) { const t = (i / 48) * Math.PI * 2; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(t) * c, c + Math.sin(t) * c); g.stroke(); } for (let r = 30; r < c; r += 34) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); } }
    else { g.globalAlpha = 1; for (let i = 0; i < 90; i++) { const t = Math.random() * 7, r = Math.sqrt(Math.random()) * c * 0.92; g.fillStyle = Math.random() < 0.5 ? '#ffe7a8' : a; g.beginPath(); g.arc(c + Math.cos(t) * r, c + Math.sin(t) * r, 1 + Math.random() * 3, 0, 7); g.fill(); } g.globalAlpha = 0.4; for (let r = 40; r < c; r += 50) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); } }
  });
  const bhuTop = () => tex((g, s) => {
    const c = s / 2, rings = [['#6FAF6A', 0.13], ['#4F7BD6', 0.18], ['#8BBF6A', 0.25], ['#8FB0D8', 0.32], ['#A8C46E', 0.41], ['#9C7FC9', 0.5], ['#7FB07A', 0.6], ['#E3C36A', 0.68], ['#9AB36A', 0.77], ['#E9EEF8', 0.83], ['#86B37F', 0.9], ['#F3EAD4', 0.94], ['#A6BF78', 0.97], ['#7FC4E8', 0.99]];
    g.fillStyle = '#3a3324'; g.fillRect(0, 0, s, s);
    for (let i = rings.length - 1; i >= 0; i--) { g.fillStyle = rings[i][0]; g.beginPath(); g.arc(c, c, rings[i][1] * c, 0, 7); g.fill(); }
    g.fillStyle = '#F2B544'; g.beginPath(); g.arc(c, c, 0.04 * c, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; rings.forEach(([, r]) => { g.beginPath(); g.arc(c, c, r * c, 0, 7); g.stroke(); });
  }, 1024);
  const lokaGroup = new THREE.Group(); scene.add(lokaGroup);
  for (const L of LOKAS) {
    const y = Y[L.id], isBhu = L.id === 'bhur', isBhuvar = L.id === 'bhuvar';
    const r = eggR(y) * (isBhu ? 0.9 : isBhuvar ? 0.82 : L.tier === 'adho' ? 0.5 : 0.62), h = isBhu ? 0.9 : 0.7;
    const side = new THREE.MeshStandardMaterial({ color: L.colors[1], emissive: L.colors[1], emissiveIntensity: 0.35, roughness: 0.6, metalness: 0.2 });
    const top = new THREE.MeshStandardMaterial({ map: isBhu ? bhuTop() : discTop(L), emissive: L.colors[0], emissiveIntensity: L.tier === 'adho' ? 0.35 : 0.22, roughness: 0.7, transparent: isBhuvar, opacity: isBhuvar ? 0.14 : 1, depthWrite: !isBhuvar });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.97, h, 128), [side, top, side]);
    if (isBhuvar) { side.transparent = true; side.opacity = 0.2; }
    disc.position.y = y; disc.userData.id = L.id; lokaGroup.add(disc); pickables.push(disc);
    const halo = glow(L.colors[0], r * 2.6, L.tier === 'urdhva' ? 0.35 : 0.22); halo.position.y = y; lokaGroup.add(halo);
    top.userData.base = top.emissiveIntensity; halo.userData.base = halo.material.opacity;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.002, 0.08, 6, 160), new THREE.MeshBasicMaterial({ color: L.colors[0], transparent: true, opacity: 0.8 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = y + h / 2; lokaGroup.add(ring);
    const l = label(L.name, L.sa, '', L.id); l.position.set(r + 1.5, y, 0); lokaGroup.add(l);
    objects[L.id] = { obj: disc, label: l, kind: 'loka', radius: r, halo, side, top };
  }

  // Meru on Bhurloka: a golden column wider at the summit than at the foot, crowned by Brahmapuri.
  const meru = new THREE.Group(); scene.add(meru);
  {
    const gold = new THREE.MeshStandardMaterial({ color: 0xf2b544, emissive: 0x9c5f14, emissiveIntensity: 0.5, metalness: 0.7, roughness: 0.3 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.75, 1.6, 32), gold); body.position.y = 0.45 + 0.8; meru.add(body);
    const city = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.14, 32), new THREE.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xf2b544, emissiveIntensity: 0.6 })); city.position.y = 2.12; meru.add(city);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, t = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 6), gold); t.position.set(Math.cos(a) * 1.3, 2.36, Math.sin(a) * 1.3); meru.add(t); }
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 8), gold); top.position.y = 2.5; meru.add(top);
    body.userData.id = 'bhur'; pickables.push(body);
    const l = label('Mount Meru', 'मेरु', 'minor', 'bhur'); l.position.set(-2.2, 2.4, 0); meru.add(l);
  }

  // ---- the heavenly bodies (SB 5.21–5.23) ----
  const sky = new THREE.Group(); scene.add(sky);
  const bodies = [];
  const GSTYLE = { surya: [0xffd27a, 1.25, 11], chandra: [0xeef2ff, 0.8, 9], shukra: [0xffffff, 0.45, 12.5], budha: [0x8fe0a4, 0.4, 13.5], mangala: [0xff8a6a, 0.45, 14.5], brihaspati: [0xffe08a, 0.7, 15.5], shani: [0x9fb2ff, 0.6, 16.5], rahu: [0x55607f, 0.6, 10] };
  for (const G of GRAHAS) {
    const y = GY[G.id];
    if (G.id === 'nakshatra') {
      const n = 28, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pos.set([Math.cos(a) * 17.5, y, Math.sin(a) * 17.5], i * 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdde6ff, size: 0.55 })); sky.add(pts);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(17.5, 0.05, 4, 200), new THREE.MeshBasicMaterial({ color: 0x8fa6ff, transparent: true, opacity: 0.35 })); ring.rotation.x = Math.PI / 2; ring.position.y = y; sky.add(ring);
      ring.userData.id = 'g:nakshatra'; pickables.push(ring);
      const l = label('Nakshatras', 'नक्षत्र', 'minor', 'g:nakshatra'); l.position.set(-17.5, y, 0); sky.add(l); objects['g:nakshatra'] = { obj: ring, label: l, kind: 'graha' };
      continue;
    }
    if (G.id === 'saptarishi') {
      const grp = new THREE.Group(); grp.position.y = y; sky.add(grp);
      const dip = [[-3, 0.6], [-1.6, 0.2], [-0.4, 0.4], [0.8, 0], [1.2, -1.4], [2.8, -1.6], [3, -0.2]];
      const pts = dip.map(([x, z]) => new THREE.Vector3(x + 8, 0, z));
      pts.forEach((p) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0xe6ecff })); s.position.copy(p); s.add(glow(0xbfd0ff, 2.2, 0.8)); grp.add(s); });
      grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x9fb2ff, transparent: true, opacity: 0.5 })));
      const hit = new THREE.Mesh(new THREE.SphereGeometry(3, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(8, 0, 0); hit.userData.id = 'g:saptarishi'; grp.add(hit); pickables.push(hit);
      const l = label('Saptarishi', 'सप्तर्षि', 'minor', 'g:saptarishi'); l.position.set(12, 0.5, 0); grp.add(l);
      objects['g:saptarishi'] = { obj: hit, label: l, kind: 'graha' }; bodies.push({ obj: grp, speed: 0.04, spin: true });
      continue;
    }
    if (G.id === 'dhruva') {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); s.position.y = y; s.add(glow(0xcfe0ff, 7, 1)); sky.add(s);
      s.userData.id = 'dhruvaloka'; pickables.push(s);
      const l = label('Dhruva', 'ध्रुव', '', 'dhruvaloka'); l.position.set(1.6, y + 0.6, 0); sky.add(l); objects.dhruvaloka = { obj: s, label: l, kind: 'realm' };
      continue;
    }
    const [color, size, orbit] = GSTYLE[G.id];
    const holder = new THREE.Group(); holder.position.y = y; sky.add(holder);
    const SURF = { surya: ['sun', 0xff8a1e, 0xfff3c0], chandra: ['rock', 0x8a8f9c, 0xf0f2f8], shukra: ['clouds', 0xd9c79a, 0xfffbea], budha: ['rock', 0x5a6a5a, 0xc8d8b8], mangala: ['rock', 0x7a2a12, 0xe0805a],
      brihaspati: ['bands', 0x9a6a3a, 0xf6e2b8], shani: ['bands', 0x8a7a5a, 0xf0e2c0], rahu: ['clouds', 0x0e1020, 0x3a4060] }[G.id];
    const map = surfaceTexture(SURF[0], SURF[1], SURF[2], G.id.length * 31 + y * 7);
    const mat = G.id === 'surya' ? new THREE.MeshBasicMaterial({ map, color: 0xffffff })
      : new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0, emissive: G.id === 'rahu' ? 0x101428 : 0x000000 });
    const m = new THREE.Mesh(new THREE.SphereGeometry(size, 48, 32), mat); m.position.x = orbit; holder.add(m);
    if (G.id === 'surya') { m.add(glow(0xffc35a, 6, 0.8)); m.add(glow(0xff9a3a, 13, 0.3)); key.position.set(orbit, 0, 0); holder.add(key); key.intensity = 26; key.decay = 1.1; }
    else if (G.id !== 'rahu') { const halo = new THREE.Mesh(new THREE.SphereGeometry(size * 1.08, 32, 24), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.12, side: THREE.BackSide, blending: THREE.AdditiveBlending })); m.add(halo); }
    bodies.push({ obj: m, speed: 0.25, spin: true, self: true });
    if (G.id === 'shani') { const ringS = new THREE.Mesh(new THREE.RingGeometry(size * 1.4, size * 2.2, 48), new THREE.MeshBasicMaterial({ color: 0xc9d4ff, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })); ringS.rotation.x = 1.2; m.add(ringS); }
    const path = new THREE.Mesh(new THREE.TorusGeometry(orbit, 0.03, 4, 200), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22 })); path.rotation.x = Math.PI / 2; path.position.y = y; sky.add(path);
    m.userData.id = 'g:' + G.id; pickables.push(m);
    const l = label(G.name, G.sa, G.id === 'surya' || G.id === 'chandra' ? '' : 'minor', 'g:' + G.id); l.position.set(size + 0.6, size + 0.4, 0); m.add(l);
    objects['g:' + G.id] = { obj: m, label: l, kind: 'graha' };
    bodies.push({ obj: holder, speed: 0.5 / Math.sqrt(orbit) * (G.id === 'chandra' ? 1.8 : G.id === 'rahu' ? -1 : 1), phase: Math.random() * 6.28 });
  }

  // ---- Vaikuntha, beyond the shell ----
  {
    const v = new THREE.Group(); v.position.set(-120, 70, -90); scene.add(v);
    const core = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 24), new THREE.MeshBasicMaterial({ color: 0xcfe6ff })); v.add(core);
    v.add(glow(0x8fc4ff, 60, 0.85)); v.add(glow(0xffffff, 18, 1));
    for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(8 + i * 3, 0.08, 6, 120), new THREE.MeshBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.4 })); t.rotation.set(Math.random() * 3, Math.random() * 3, 0); v.add(t); }
    core.userData.id = 'vaikuntha'; pickables.push(core);
    const l = label('Vaikuntha', 'वैकुण्ठ', '', 'vaikuntha'); l.position.set(7, 4, 0); v.add(l); objects.vaikuntha = { obj: core, label: l, kind: 'realm' };
  }
  // Pitriloka: in the south, just above the waters.
  {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 0.4, 48), new THREE.MeshStandardMaterial({ color: 0x3b1f5c, emissive: 0x6a3ea0, emissiveIntensity: 0.6 }));
    p.position.set(0, -37.2, 15); scene.add(p); p.add(glow(0xc9a0ff, 10, 0.5));
    p.userData.id = 'pitriloka'; pickables.push(p);
    const l = label('Pitriloka', 'पितृलोक', 'minor', 'pitriloka'); l.position.set(3.5, 0.5, 0); p.add(l); objects.pitriloka = { obj: p, label: l, kind: 'realm' };
  }

  // ---- interaction ----
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let hovered = null, focused = null, tween = null, follow = null;
  const followLast = new THREE.Vector3();
  function hover(id) {
    if (hovered === id) return;
    if (hovered && objects[hovered]) setHot(hovered, false);
    hovered = id; if (id && objects[id]) setHot(id, true);
    renderer.domElement.style.cursor = id ? 'pointer' : '';
    onHover?.(id);
  }
  function setHot(id, on) {
    const o = objects[id]; o.label?.element.classList.toggle('hot', on || id === focused);
    if (o.kind === 'loka') { const lit = on || id === focused; o.top.emissiveIntensity = lit ? 0.62 : o.top.userData.base; o.halo.material.opacity = lit ? 0.62 : o.halo.userData.base; }
  }
  const pick = (e) => {
    const r = renderer.domElement.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera); const hit = ray.intersectObjects(pickables, false)[0]; return hit?.object.userData.id || null;
  };
  let down = null;
  renderer.domElement.addEventListener('pointermove', (e) => { if (!down) hover(pick(e)); });
  renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; controls.autoRotate = false; });
  renderer.domElement.addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) { const id = pick(e); if (id) focus(id); } down = null; });

  const worldPos = (id, v = new THREE.Vector3()) => objects[id].obj.getWorldPosition(v);
  const followP = new THREE.Vector3(), followD = new THREE.Vector3(); // (scratch for the per-frame follow)
  // with reduced motion asked for, the camera jumps instead of gliding
  const go = (tw) => { if (reduceMotion()) { camera.position.copy(tw.to.pos); controls.target.copy(tw.to.target); tween = null; } else tween = tw; };
  function flyTo(target, dist, dir) {
    const from = { pos: camera.position.clone(), target: controls.target.clone() };
    const d = (dir || camera.position.clone().sub(controls.target)).normalize();
    // Keep the subject left of the info card on wide screens by aiming a little to its right.
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), d).normalize();
    const aim = innerWidth > 900 ? target.clone().add(right.multiplyScalar(dist * 0.3)) : target.clone();
    go({ from, to: { pos: aim.clone().add(d.multiplyScalar(dist)), target: aim }, t: 0, dur: 1.4 });
  }
  function focus(id) {
    if (!objects[id]) return;
    const prev = focused; focused = id; if (prev && objects[prev]) setHot(prev, false); setHot(id, true);
    controls.autoRotate = false;
    const o = objects[id], p = worldPos(id);
    follow = o.kind === 'graha' && id !== 'g:nakshatra' ? id : null; followLast.copy(p);
    if (o.kind === 'loka') flyTo(new THREE.Vector3(0, p.y, 0), o.radius * 2.4 + 8, new THREE.Vector3(0.75, 0.42, 1));
    else if (o.kind === 'graha') flyTo(p, id === 'g:nakshatra' ? 40 : id === 'g:saptarishi' ? 14 : 8, new THREE.Vector3(0.7, 0.35, 1));
    else if (id === 'vaikuntha') flyTo(p, 46, new THREE.Vector3(1, 0.2, 1));
    else flyTo(p, 18, new THREE.Vector3(0.7, 0.4, 1));
    onFocus?.(id);
  }
  function reset() {
    follow = null;
    if (focused && objects[focused]) { const f = focused; focused = null; setHot(f, false); }
    go({ from: { pos: camera.position.clone(), target: controls.target.clone() }, to: { pos: HOME.pos.clone(), target: HOME.target.clone() }, t: 0, dur: 1.4 });
    onFocus?.(null);
  }
  const zoom = (k) => { const d = camera.position.clone().sub(controls.target); d.multiplyScalar(k); camera.position.copy(controls.target).add(d); };

  // ---- post-processing: a soft bloom makes the Sun, the stars, the jewels and the shell glow ----
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.7, 0.4, 0.82); bloom.enabled = !gfxLow(); // (Low: drawn straight, no composer: post.js)
  const composer = post(renderer, scene, camera, bloom);
  const sunMap = objects['g:surya']?.obj.material.map;
  // ---- loop ----
  const clock = new THREE.Clock();
  // On portrait screens the egg needs a longer view to fit its width.
  const HOME_BASE = HOME.pos.clone();
  let sized = false, active = true;
  function resize() {
    const w = container.clientWidth, h = container.clientHeight; if (!w || !h || !active) return; // (a hidden or sleeping cosmos: keep the last size)
    bloom.enabled = !gfxLow(); renderer.setSize(w, h); labels.setSize(w, h); composer.setSize(w, h); bloom.resolution.set(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    HOME.pos.copy(HOME_BASE).multiplyScalar(camera.aspect < 1 ? Math.min(1.5, 0.66 / camera.aspect) : 1);
    if (!sized && w) { camera.position.copy(HOME.pos); sized = true; }
  }
  addEventListener('resize', resize); resize();
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  // (stopped altogether while a world is open over the cosmos: setActive below)
  const gate = frameGate(); // at most 60 frames a second on a phone (gfx.js)
  const loop = (now) => {
    if (!gate(now)) return;
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    shellMat.uniforms.uTime.value = t; timeU.value = t;
    for (const R of rings) R.ring.rotation.z = t * R.speed;
    halo.rotation.z = t * 0.01; crown.material.opacity = 0.65 + Math.sin(t * 1.1) * 0.12;
    { const p = camera.position, inside = Math.hypot(p.x, p.z) < eggR(p.y) * 1.02; const want = inside ? 0.18 : 1, u = shellMat.uniforms.uFade; u.value += (want - u.value) * Math.min(1, dt * 4); }
    for (const b of bodies) b.obj.rotation.y = (b.phase || 0) + t * b.speed;
    if (sunMap) sunMap.offset.x = t * 0.01;
    lokaGroup.children.forEach((c) => { if (c.isMesh && c.geometry.type === 'CylinderGeometry') c.rotation.y = t * 0.03; });
    meru.rotation.y = t * 0.03; ananta.rotation.y = -t * 0.05; others.rotation.y = t * 0.004;
    waterSurf.material.emissiveIntensity = 0.6 + Math.sin(t * 0.8) * 0.1;
    if (follow) {
      const p = worldPos(follow, followP), dl = followD.subVectors(p, followLast); followLast.copy(p);
      if (tween) { tween.to.pos.add(dl); tween.to.target.add(dl); } else { camera.position.add(dl); controls.target.add(dl); }
    }
    if (tween) {
      tween.t = Math.min(1, tween.t + dt / tween.dur); const k = ease(tween.t);
      camera.position.lerpVectors(tween.from.pos, tween.to.pos, k); controls.target.lerpVectors(tween.from.target, tween.to.target, k);
      if (tween.t >= 1) tween = null;
    }
    // (the labels are measured before this frame writes their transforms, so the page is not laid out twice)
    if (++frameN % 6 === 0) declutter();
    controls.update(); composer.render(); labels.render(scene, camera);
    labels.domElement.classList.toggle('far', camera.position.distanceTo(controls.target) > 70);
  };
  renderer.setAnimationLoop(loop);
  // A lost context (the GPU reset, or too many contexts) pauses the loop; once restored three re-uploads everything
  // on the next draw, so the title screen comes back instead of staying black.
  renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); renderer.setAnimationLoop(null); });
  renderer.domElement.addEventListener('webglcontextrestored', () => { if (active) { renderer.setAnimationLoop(loop); clock.getDelta(); resize(); } });

  // Labels that would overlap one another, the page's own panels or the screen edge fade out.
  // The focused world keeps its label first, then the lokas, then minor labels.
  let frameN = 0;
  // the fourteen lokas claim their places first (top to bottom, so the stack keeps its order), then the other realms
  const LOKA_IDS = new Set(LOKAS.map((l) => l.id));
  const rank = (el) => (el.classList.contains('hot') ? 0 : el.classList.contains('other-eggs') ? 4 : el.classList.contains('minor') ? 3 : LOKA_IDS.has(el.dataset.id) ? 1 : 2);
  // every rect is read first and every style written after, so the page lays out once per pass, not once per label
  function declutter() {
    const box = container.getBoundingClientRect();
    const placed = [...document.querySelectorAll('.cosmos-ui .intro h1, .cosmos-ui .intro p, .cosmos-ui .zoom-ctl, .cosmos-ui .focus-card.show, .cosmos-ui .yatra-welcome')].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
    const els = [...labels.domElement.querySelectorAll('.cosmos-label')].filter((el) => el.style.display !== 'none' && !el.closest('.far .minor'))
      .map((el) => ({ el, r0: el.getBoundingClientRect(), was: parseFloat(el.style.marginTop) || 0, wasX: parseFloat(el.style.marginLeft) || 0, rank: rank(el) }));
    els.sort((a, b) => a.rank - b.rank || (a.r0.top - a.was) - (b.r0.top - b.was));
    const free = (r, [dx, dy]) => {
      const l = r.left + dx, rt = r.right + dx, t = r.top + dy, b = r.bottom + dy;
      if (l < box.left + 4 || rt > box.right - 4 || t < box.top + 4 || b > box.bottom - 4) return false;
      return !placed.some((p) => l < p.right + 3 && rt > p.left - 3 && t < p.bottom + 2 && b > p.top - 2);
    };
    const writes = [];
    for (const { el, r0, was, wasX } of els) {
      // where the label sits unshifted, then nudged up or down to the nearest free row before giving up
      if (!r0.width) continue;
      // a label that would run off the side of a narrow screen slides back inside it first
      const L0 = r0.left - wasX, R0 = r0.right - wasX, dx = R0 > box.right - 6 ? box.right - 6 - R0 : L0 < box.left + 6 ? box.left + 6 - L0 : 0;
      const r = { left: L0 + dx, right: R0 + dx, top: r0.top - was, bottom: r0.bottom - was };
      // a loka only moves down (the one above has already claimed its row), so the stack never reorders;
      // when its own side is full it may cross to the other side of the axis, on the same row
      const h = r0.height + 3, w = r0.width + 10;
      const steps = LOKA_IDS.has(el.dataset.id) ? [[0, 0], [0, h / 2], [-w, 0], [-w, h / 2], [0, h], [-w, h]] : [[0, 0], [0, -h], [0, h], [0, -2 * h], [0, 2 * h]];
      const s = steps.find((d) => free(r, d));
      writes.push([el, !s, dx + (s?.[0] || 0) ? dx + (s?.[0] || 0) + 'px' : '', s?.[1] ? s[1] + 'px' : '']);
      if (s) placed.push({ left: r.left + s[0], right: r.right + s[0], top: r.top + s[1], bottom: r.bottom + s[1] });
    }
    for (const [el, clash, ml, mt] of writes) {
      if (el.classList.contains('clash') !== clash) el.classList.toggle('clash', clash);
      if (el.style.marginLeft !== ml) el.style.marginLeft = ml;
      if (el.style.marginTop !== mt) el.style.marginTop = mt;
    }
  }

  return {
    focus, reset, zoom: (k) => zoom(k),
    setActive(on) { active = on; container.classList.toggle('off', !on); labels.domElement.style.display = on ? '' : 'none'; renderer.setAnimationLoop(on ? loop : null);
      if (on) { clock.getDelta(); resize(); }
      // asleep under a world: give back the composer's and bloom's targets and the big canvas (resize() restores them)
      else { composer.release(); renderer.setSize(1, 1, false); } },
    get focused() { return focused; },
  };
}

export const realmFor = (id) => (id?.startsWith('g:') ? null : lokaById(id));
