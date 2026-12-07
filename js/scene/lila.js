// Lila: three small 3D games. Each mount function takes a container and a `hud` from js/game/lila.js
// (status, hint, card, done, controls) and returns { dispose }.
//   meru      — walk three circuits of Mount Meru, keeping it on your right (pradakshina)
//   dhruva    — the sky turns; find the one star that does not move
//   brahmanda — set the fourteen worlds back on the axis of Meru, in order
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { LOKAS } from '../data/lokas.js';
import { MERU, VARSHAS } from '../data/bhumandala.js';

const TAU = Math.PI * 2;
const C = (h) => new THREE.Color(h);
function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const sprite = (tex, color, size, opacity = 1) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: C(color), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size); return s;
};
const randDir = () => { const u = Math.random() * 2 - 1, a = Math.random() * TAU, r = Math.sqrt(1 - u * u); return new THREE.Vector3(r * Math.cos(a), u, r * Math.sin(a)); };
function starField(n, radius, px, tex, pick = () => true) {
  const pos = [], col = [];
  while (pos.length < n * 3) { const d = randDir(); if (!pick(d)) continue; pos.push(d.x * radius, d.y * radius, d.z * radius); const c = C('#ffffff').lerp(C(Math.random() < 0.5 ? '#bcd2ff' : '#ffe2b0'), Math.random() * 0.6); col.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: px, sizeAttenuation: false, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
}

// ---- the shared stage: renderer, bloom, labels, resize, one animation loop, full disposal ----
function stage(container, { fov = 50, bloom = 0.9, threshold = 0.2 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  const labels = new CSS2DRenderer(); labels.domElement.className = 'lila-labels'; container.appendChild(labels.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 3000);
  const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), bloom, 0.55, threshold); composer.addPass(bloomPass); composer.addPass(new OutputPass());
  const frames = [], cleanups = [], clock = new THREE.Clock(), tex = glowTexture();
  const resize = () => { const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return; renderer.setSize(w, h); labels.setSize(w, h); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(container); resize();
  renderer.setAnimationLoop(() => { const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime; frames.forEach((f) => f(dt, t)); composer.render(); labels.render(scene, camera); });
  const on = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); cleanups.push(() => target.removeEventListener(type, fn, opts)); };
  return {
    renderer, scene, camera, tex, on,
    frame: (f) => frames.push(f), cleanup: (f) => cleanups.push(f),
    label(html, cls = '') { const el = document.createElement('div'); el.className = 'lila-label ' + cls; el.innerHTML = html; return new CSS2DObject(el); },
    // pointer position in normalised device coordinates
    ndc(e) { const r = renderer.domElement.getBoundingClientRect(); return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); },
    dispose() {
      renderer.setAnimationLoop(null); ro.disconnect(); cleanups.forEach((f) => f());
      scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => m.dispose()); });
      tex.dispose(); bloomPass.dispose?.(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss(); container.innerHTML = '';
    },
  };
}
// a tap is a press and release without dragging
function onTap(S, fn) {
  let down = null;
  S.on(S.renderer.domElement, 'pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  S.on(S.renderer.domElement, 'pointerup', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) fn(e); down = null; });
}

// =====================================================================================================
// Meru pradakshina. Walking with Meru on your right means moving clockwise seen from above: with
// p = (cos θ, 0, sin θ), increasing θ puts the centre on the walker's right.
// =====================================================================================================
export function meru(container, hud) {
  const S = stage(container, { fov: 55, bloom: 0.75 }), { scene, camera, tex } = S;
  scene.background = C('#04071a'); scene.fog = new THREE.FogExp2(C('#0b1433'), 0.0105);
  scene.add(new THREE.HemisphereLight(C('#9fb4ff'), C('#203414'), 1.15));
  const sun = new THREE.DirectionalLight(C('#ffe7b0'), 1.5); sun.position.set(40, 60, 25); scene.add(sun);
  scene.add(starField(1400, 900, 1.6, tex, (d) => d.y > -0.05));

  // the same photographed ground the walks use (img/terrain, CC0), so this journey looks of a piece with them
  const loader = new THREE.TextureLoader();
  const tiled = (name, rx, ry = rx, srgb = false) => { const t = loader.load(`img/terrain/${name}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; S.cleanup(() => t.dispose()); return t; };
  // the land of Ilavrita around the mountain
  const land = new THREE.Mesh(new THREE.CircleGeometry(160, 72), new THREE.MeshStandardMaterial({ color: C('#6f8a5c'), map: tiled('grass_diff', 70, 70, true), normalMap: tiled('grass_nor', 70), roughness: 1 }));
  land.rotation.x = -Math.PI / 2; scene.add(land);
  const ilavrita = new THREE.Mesh(new THREE.CircleGeometry(34, 72), new THREE.MeshStandardMaterial({ color: C('#a6c487'), map: tiled('grass_diff', 16, 16, true), normalMap: tiled('grass_nor', 16), roughness: 1 }));
  ilavrita.rotation.x = -Math.PI / 2; ilavrita.position.y = 0.02; scene.add(ilavrita);

  // Meru: golden, wider at the summit (32,000 yojanas) than at the foot (16,000), in stepped tiers
  // no environment map to reflect, so a mostly diffuse gold with its own glow reads better than a metal; a carved
  // stone grain keeps it from looking like plastic
  const gold = new THREE.MeshStandardMaterial({ color: C('#f2c25a'), metalness: 0.25, roughness: 0.5, emissive: C('#a8640e'), emissiveIntensity: 0.5, normalMap: tiled('rock_nor', 4, 1), normalScale: new THREE.Vector2(0.6, 0.6) });
  const TIERS = 7, H = 26;
  for (let i = 0; i < TIERS; i++) {
    const r0 = 4 + i * 0.62, r1 = 4 + (i + 1) * 0.62, h = H / TIERS;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h * 0.92, 40), gold); m.position.y = h * i + h / 2; scene.add(m);
  }
  const summit = sprite(tex, '#fff1c4', 16, 0.9); summit.position.y = H + 1.5; scene.add(summit);
  const brahmapuri = S.label('Brahmapuri <small>ब्रह्मपुरी</small>', 'minor'); brahmapuri.position.set(0, H + 4, 0); scene.add(brahmapuri);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU, s = sprite(tex, '#ffd27a', 2.6, 0.9); s.position.set(Math.cos(a) * 7.6, H + 0.6, Math.sin(a) * 7.6); scene.add(s); }

  // the four buttresses with their trees, and the four rivers flowing from them
  const DIRS = { East: 0, South: Math.PI / 2, West: Math.PI, North: Math.PI * 1.5 };
  const VARSHA = { East: 'bhadrashva', South: 'bharata', West: 'ketumala', North: 'uttarakuru' };
  const hill = new THREE.MeshStandardMaterial({ color: C('#a0a48c'), map: tiled('rock_diff', 2, 2, true), normalMap: tiled('rock_nor', 2), roughness: 0.95 });
  // each buttress's great tree: a trunk and a crown of clustered leaves, not a single ball
  const bark = new THREE.MeshStandardMaterial({ color: C('#5a4030'), roughness: 0.9 });
  const leaf = new THREE.MeshStandardMaterial({ color: C('#3f8a3a'), emissive: C('#1d4a18'), emissiveIntensity: 0.35, roughness: 0.85, flatShading: true });
  const greatTree = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 8.6, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 2.4, 8), bark); trunk.position.y = 0.8; g.add(trunk);
    [[0, 2.6, 0, 1.5], [1.1, 2.2, 0.4, 1.05], [-1, 2.3, -0.3, 1.1], [0.3, 2.1, -1.1, 1], [-0.4, 2.2, 1.1, 1], [0.1, 3.4, 0.1, 1]].forEach(([px, py, pz, r]) => {
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leaf); c.position.set(px, py, pz); c.scale.y = 0.8; g.add(c); });
    scene.add(g); return g;
  };
  const river = new THREE.MeshBasicMaterial({ color: C('#7fc4ff'), transparent: true, opacity: 0.55, depthWrite: false });
  const buttresses = MERU.buttresses.map((b) => {
    const a = DIRS[b.dir], x = Math.cos(a), z = Math.sin(a);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(4, 9, 7), hill); cone.position.set(x * 9.5, 4.5, z * 9.5); scene.add(cone);
    greatTree(x * 9.5, z * 9.5);
    const lab = S.label(`${b.name} <small>${b.dir}</small>`, 'minor'); lab.position.set(x * 9.5, 14.2, z * 9.5); scene.add(lab);
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(70, 1.4), river); strip.rotation.x = -Math.PI / 2; strip.rotation.z = -a; strip.position.set(x * 46, 0.05, z * 46); scene.add(strip);
    const rv = MERU.rivers.find((r) => r.toLowerCase().includes(b.dir.toLowerCase())) || '';
    return { ...b, a, lab, river: rv.replace(/\s*\(.*\)$/, ''), riverNote: rv, varsha: VARSHAS.find((v) => v.id === VARSHA[b.dir]) };
  });

  // the path of the circuit and its eight lamps
  const R = 22;
  const ring = new THREE.Mesh(new THREE.RingGeometry(R - 0.7, R + 0.7, 160), new THREE.MeshBasicMaterial({ color: C('#ffe7a8'), transparent: true, opacity: 0.28, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07; scene.add(ring);
  const stone = new THREE.MeshStandardMaterial({ color: C('#6b5a44'), roughness: 0.8 });
  const lamps = Array.from({ length: 8 }, (_, k) => {
    const a = (k / 8) * TAU, base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 0.8, 12), stone);
    base.position.set(Math.cos(a) * (R + 2.8), 0.4, Math.sin(a) * (R + 2.8)); scene.add(base);
    const flame = sprite(tex, '#ffb347', 1.2, 0.15); flame.position.set(base.position.x, 1.4, base.position.z); scene.add(flame);
    return { a, flame };
  });

  // the walker: a lamp carried around the mountain
  const walker = new THREE.Group(); scene.add(walker);
  const orb = sprite(tex, '#ffd98a', 2.4, 0.85); orb.position.y = 1.7; walker.add(orb);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), new THREE.MeshBasicMaterial({ color: C('#fff3cf') })); core.position.y = 1.7; walker.add(core);
  const light = new THREE.PointLight(C('#ffcf7a'), 18, 16, 1.6); light.position.y = 2.4; walker.add(light);

  const START = -0.35, GOAL = 3 * TAU, SPEED = 0.62; // about ten seconds a circuit
  let theta = START, best = 0, dir = 0, finished = false, warnT = 0;
  const seen = new Set();
  const want = new THREE.Vector3(), look = new THREE.Vector3(), lookNow = new THREE.Vector3(0, 6, 0);
  const place = (snap) => {
    const p = new THREE.Vector3(Math.cos(theta) * R, 0, Math.sin(theta) * R), f = new THREE.Vector3(-Math.sin(theta), 0, Math.cos(theta)), out = p.clone().setLength(1);
    walker.position.copy(p);
    // a portrait screen needs the camera further out, aimed nearer the mountain, to keep Meru in frame
    const n = THREE.MathUtils.clamp((1.3 - camera.aspect) / 0.8, 0, 1);
    want.copy(p).addScaledVector(f, -14 - 6 * n).addScaledVector(out, 16 + 14 * n).add(new THREE.Vector3(0, 13 + 7 * n, 0));
    look.copy(p).addScaledVector(f, 6 - 2 * n).addScaledVector(out, -9 - 9 * n).add(new THREE.Vector3(0, 7 + 2 * n, 0));
    if (snap) { camera.position.copy(want); lookNow.copy(look); }
  };
  place(true);

  // controls: arrow keys or A/D, or the hold buttons for touch
  const keys = new Set();
  S.on(window, 'keydown', (e) => { if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'a', 'd', 'w', 's'].includes(e.key)) { keys.add(e.key); e.preventDefault(); } });
  S.on(window, 'keyup', (e) => keys.delete(e.key));
  // Walk is a toggle (tap to set out, tap to pause), so no thumb has to hold it down for three circuits;
  // the back button is held, and the keys still work while pressed
  const hold = { fwd: false, back: false };
  hud.controls(`<button class="lh-btn" data-hold="back" aria-label="Step back (hold)">‹</button><button class="lh-btn gold" data-walk aria-pressed="false">Walk ›</button>`);
  const walkBtn = hud.controlsEl.querySelector('[data-walk]'), backBtn = hud.controlsEl.querySelector('[data-hold]');
  S.on(walkBtn, 'click', () => { hold.fwd = !hold.fwd; walkBtn.setAttribute('aria-pressed', String(hold.fwd)); walkBtn.textContent = hold.fwd ? 'Pause ❙❙' : 'Walk ›'; });
  const setBack = (v) => (e) => { hold.back = v; if (v) { backBtn.setPointerCapture?.(e.pointerId); if (hold.fwd) walkBtn.click(); } };
  S.on(backBtn, 'pointerdown', setBack(true)); S.on(backBtn, 'pointerup', setBack(false)); S.on(backBtn, 'pointercancel', setBack(false)); S.on(backBtn, 'lostpointercapture', setBack(false));
  hud.status('Circuit 1 of 3 · tap Walk, or hold the → key');

  S.frame((dt, t) => {
    dir = (hold.fwd || keys.has('ArrowRight') || keys.has('ArrowUp') || keys.has('d') || keys.has('w') ? 1 : 0) - (hold.back || keys.has('ArrowLeft') || keys.has('ArrowDown') || keys.has('a') || keys.has('s') ? 1 : 0);
    if (!finished && dir) {
      theta += dir * SPEED * dt;
      const prog = theta - START;
      if (dir < 0 && t - warnT > 4) { warnT = t; hud.hint('Keep Meru on your right: the circuit goes the other way.'); }
      if (prog > best) {
        best = prog;
        // a buttress passed for the first time tells its story
        for (const b of buttresses) { const d = ((b.a - START) % TAU + TAU) % TAU; if (!seen.has(b.name) && best >= d) { seen.add(b.name); hud.card(`<p class="kicker">${b.dir} · ${b.varsha ? b.varsha.name : ''}</p><h3>${b.name}</h3><p>${b.tree} grows on ${b.name}, the ${b.dir.toLowerCase()} buttress of Meru.${b.river ? ` The river ${b.river} flows ${b.dir.toLowerCase()} from here.` : ''}</p>${b.varsha ? `<p class="muted">${b.varsha.note}</p>` : ''}`); } }
        const c = Math.min(3, Math.floor(best / TAU) + 1);
        hud.status(best >= GOAL ? 'Three circuits complete' : `Circuit ${c} of 3 · ${Math.round(((best % TAU) / TAU) * 100)}%`);
        if (best >= GOAL) {
          finished = true; hold.fwd = false;
          hud.done({ title: 'Pradakshina complete', sa: 'प्रदक्षिणा', text: 'Three circuits of Meru, keeping the mountain on your right, as the Sun’s chariot circles it each day (SB 5.21). Every lamp on the path is lit.' });
        }
      }
      place(false);
    }
    // lamps: each circuit that passes a lamp makes it brighter
    for (const L of lamps) { const d = ((L.a - START) % TAU + TAU) % TAU, n = best >= d ? Math.min(3, Math.floor((best - d) / TAU) + 1) : 0;
      L.flame.material.opacity = 0.15 + n * 0.28 + (n ? Math.sin(t * 9 + L.a * 5) * 0.06 : 0); L.flame.scale.setScalar(1.2 + n * 0.9); }
    orb.scale.setScalar(2.4 + Math.sin(t * 6) * 0.15);
    // a buttress behind the mountain keeps its label hidden, so labels never stack
    const far = camera.position.length();
    buttresses.forEach((b) => { b.lab.element.style.opacity = camera.position.distanceTo(b.lab.position) < far ? '' : '0'; });
    const k = 1 - Math.exp(-dt * 4); camera.position.lerp(want, k); lookNow.lerp(look, k); camera.lookAt(lookNow);
  });
  return { dispose: () => S.dispose() };
}

// =====================================================================================================
// Dhruva darshan. The whole sky wheels around the pole; Dhruva alone stays fixed (SB 5.23).
// =====================================================================================================
export function dhruva(container, hud) {
  const S = stage(container, { fov: 62, bloom: 1.1 }), { scene, camera, tex } = S;
  scene.background = C('#02040c');
  // high enough that the Seven Sages never set behind the hills as they circle
  const lat = THREE.MathUtils.degToRad(46), P = new THREE.Vector3(0, Math.sin(lat), -Math.cos(lat)).normalize();

  // the sky dome, behind everything
  const dome = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vD; void main(){ float y = vD.y; vec3 c = mix(vec3(.035,.05,.12), vec3(.004,.008,.025), smoothstep(0., .7, y));
      c += vec3(.3,.2,.08) * exp(-y * y * 80.) * .35; gl_FragColor = vec4(c, 1.); }` }));
  dome.renderOrder = -1; scene.add(dome);

  // the wheel: every star but Dhruva turns with it
  const wheel = new THREE.Group(); scene.add(wheel);
  // only Dhruva's own point is kept clear: a wider empty patch would give the answer away
  const far = (d) => P.angleTo(d) > 0.02;
  wheel.add(starField(2200, 420, 2.1, tex, far));
  wheel.add(starField(260, 420, 3.2, tex, far));
  // the Seven Sages: a dipper of bright stars turning close around the pole
  const u = new THREE.Vector3().crossVectors(P, new THREE.Vector3(0, 1, 0)).normalize(), v = new THREE.Vector3().crossVectors(u, P).normalize();
  const at = (rDeg, aDeg) => { const r = THREE.MathUtils.degToRad(rDeg), a = THREE.MathUtils.degToRad(aDeg);
    return P.clone().multiplyScalar(Math.cos(r)).add(u.clone().multiplyScalar(Math.cos(a) * Math.sin(r))).add(v.clone().multiplyScalar(Math.sin(a) * Math.sin(r))).normalize(); };
  const SAGES = [[27, 0], [29, 9], [30, 18], [29.5, 27], [34, 33], [39, 29], [38.5, 20]].map(([r, a]) => at(r, a));
  const sageNames = ['Marichi', 'Vasishtha', 'Angiras', 'Atri', 'Pulastya', 'Pulaha', 'Kratu'];
  const sageSprites = SAGES.map((d, i) => { const s = sprite(tex, '#e9f0ff', 9); s.position.copy(d).multiplyScalar(410); wheel.add(s);
    const l = S.label(sageNames[i], 'minor faint'); l.position.copy(s.position); wheel.add(l); return { s, l }; });
  const sageLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(SAGES.map((d) => d.clone().multiplyScalar(410))), new THREE.LineBasicMaterial({ color: C('#9fb4ff'), transparent: true, opacity: 0.12 }));
  wheel.add(sageLine);
  // Dhruva: no brighter than the sages, so it is found by its stillness
  const star = sprite(tex, '#dfe9ff', 9); star.position.copy(P).multiplyScalar(410); scene.add(star);
  const starLabel = S.label('Dhruva <small>ध्रुव</small>', 'hidden'); starLabel.position.copy(star.position); scene.add(starLabel);

  // the horizon: a ring of dark hills nearer than the stars, so stars set behind it
  const hills = (() => { const N = 256, R = 300, pos = [], idx = [];
    for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, h = 0.05 + 0.03 * Math.sin(a * 3) + 0.02 * Math.sin(a * 7.3 + 1) + 0.012 * Math.sin(a * 17 + 2);
      pos.push(Math.cos(a) * R, -R, Math.sin(a) * R, Math.cos(a) * R, h * R, Math.sin(a) * R); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: C('#05070c'), side: THREE.DoubleSide })); })();
  scene.add(hills);

  // look around by dragging (or with the arrow keys); the view starts facing south, away from the pole
  camera.rotation.order = 'YXZ';
  let yaw = Math.PI, pitch = 0.22, drag = null;
  const aim = () => camera.rotation.set(pitch, yaw, 0);
  aim();
  S.on(S.renderer.domElement, 'pointerdown', (e) => { drag = [e.clientX, e.clientY]; S.renderer.domElement.setPointerCapture?.(e.pointerId); });
  S.on(S.renderer.domElement, 'pointermove', (e) => { if (!drag) return; const k = 0.0045 * (camera.fov / 62);
    yaw += (e.clientX - drag[0]) * k; pitch = THREE.MathUtils.clamp(pitch + (e.clientY - drag[1]) * k, -0.05, 1.45); drag = [e.clientX, e.clientY]; aim(); });
  S.on(S.renderer.domElement, 'pointerup', () => { drag = null; });
  // keyboard: arrows turn the view, Enter or Space chooses the star at the centre (marked by a small ring)
  let keyboard = false, centred = false;
  const reticle = document.createElement('div'); reticle.className = 'lila-reticle'; reticle.hidden = true; container.appendChild(reticle);
  const ahead = () => new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  S.on(window, 'keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest?.('button,a')) { e.preventDefault(); keyboard = true; reticle.hidden = false; choose(ahead()); return; }
    const m = { ArrowLeft: [0.06, 0], ArrowRight: [-0.06, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] }[e.key]; if (!m) return;
    e.preventDefault(); keyboard = true; reticle.hidden = false; yaw += m[0]; pitch = THREE.MathUtils.clamp(pitch + m[1], -0.05, 1.45); aim();
  });
  S.on(S.renderer.domElement, 'wheel', (e) => { e.preventDefault(); camera.fov = THREE.MathUtils.clamp(camera.fov + e.deltaY * 0.03, 30, 75); camera.updateProjectionMatrix(); }, { passive: false });

  let found = false, t0 = null;
  hud.status('The heavens turn. Find the one star that stays still. Drag to look around, tap a star to choose it. With a keyboard: arrows to turn, Enter to choose.');
  const tolerance = () => THREE.MathUtils.degToRad(3.2) * (camera.fov / 62);
  onTap(S, (e) => { const n = S.ndc(e); choose(new THREE.Vector3(n.x, n.y, 0.5).unproject(camera).sub(camera.position).normalize()); });
  function choose(dirn) {
    if (found) return;
    const tol = tolerance();
    if (dirn.angleTo(P) < tol) {
      found = true; starLabel.element.classList.remove('hidden'); reticle.hidden = true;
      // reveal the circles the stars have been tracing around him
      [8, 16, 27, 38, 52, 68].forEach((deg, i) => { const r = THREE.MathUtils.degToRad(deg), pts = [];
        for (let k = 0; k <= 128; k++) { const a = (k / 128) * TAU; pts.push(P.clone().multiplyScalar(Math.cos(r)).add(u.clone().multiplyScalar(Math.cos(a) * Math.sin(r))).add(v.clone().multiplyScalar(Math.sin(a) * Math.sin(r))).multiplyScalar(405)); }
        const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: C('#ffd98a'), transparent: true, opacity: 0 })); ln.userData.k = i; scene.add(ln); trails.push(ln); });
      hud.done({ title: 'Darshan of Dhruva', sa: 'ध्रुव', text: 'At five years old Dhruva’s devotion won him the fixed point of the heavens. The Seven Sages and every star turn around him, keeping him on their right, while he alone does not move (SB 4.9, 5.23).' });
      return;
    }
    const sage = sageSprites.findIndex(({ s }) => dirn.angleTo(s.getWorldPosition(new THREE.Vector3()).normalize()) < tol);
    hud.hint(sage >= 0 ? `That is ${sageNames[sage]}, one of the Seven Sages. They circle the still star; look at the centre of their turning.` : 'That star moves with the wheel of the heavens. Watch for the one that never moves.');
  }
  const trails = [];
  S.frame((dt, t) => {
    t0 ??= t;
    // for keyboard and screen-reader users, the status says when the still star sits inside the ring
    if (keyboard && !found) { const c = ahead().angleTo(P) < tolerance(); reticle.classList.toggle('on', c);
      if (c !== centred) { centred = c; hud.status(c ? 'A star that does not move is inside the ring. Press Enter to choose it.' : 'Turn with the arrow keys; Enter chooses the star inside the ring.'); } }
    wheel.quaternion.setFromAxisAngle(P, (t - t0) * (TAU / 70));
    star.scale.setScalar(found ? 14 + Math.sin(t * 3) * 1.5 : 9);
    trails.forEach((ln) => { ln.material.opacity = Math.min(0.35, ln.material.opacity + dt * 0.25 * (1 - ln.userData.k * 0.1)); });
    const since = t - t0;
    if (!found && since > 25 && !hintA) { hintA = true; sageLine.material.opacity = 0.4; sageSprites.forEach(({ l }) => l.element.classList.remove('faint')); hud.hint('The Seven Sages turn around him, keeping him on their right. Their pattern is now traced.'); }
    if (!found && since > 55 && !hintB) { hintB = true; hud.hint('Look north, about halfway up the sky.'); }
  });
  let hintA = false, hintB = false;
  return { dispose: () => S.dispose() };
}

// =====================================================================================================
// Build the Brahmanda: the worlds float loose around the egg; set each back on Meru's axis in turn,
// upward from Bhurloka to Satyaloka, then downward to Patala.
// =====================================================================================================
export function brahmanda(container, hud) {
  // the worlds' pale colours would bloom into white blobs: only the brightest highlights glow here
  const S = stage(container, { fov: 45, bloom: 0.45, threshold: 0.78 }), { scene, camera, tex } = S;
  scene.background = C('#03061a');
  scene.add(starField(1600, 900, 1.5, tex));
  scene.add(new THREE.HemisphereLight(C('#c8d4ff'), C('#2a1a08'), 0.9));
  const key = new THREE.DirectionalLight(C('#fff0cc'), 1.1); key.position.set(30, 50, 40); scene.add(key);
  camera.position.set(0, 16, 82);
  const controls = new OrbitControls(camera, S.renderer.domElement);
  controls.enableDamping = true; controls.enablePan = false; controls.minDistance = 45; controls.maxDistance = 120; controls.minPolarAngle = 1.05; controls.maxPolarAngle = 1.75;
  controls.target.set(0, 0, 0); S.cleanup(() => controls.dispose());

  // the golden egg (a fresnel shell) and Meru as the axis
  const egg = new THREE.Mesh(new THREE.SphereGeometry(18, 64, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1. - abs(dot(vN, vV)), 2.6); gl_FragColor = vec4(vec3(1., .78, .35) * f * .6, f * .6); }' }));
  egg.scale.set(1, 1.45, 1); scene.add(egg);
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 50, 12), new THREE.MeshBasicMaterial({ color: C('#ffd98a') })); scene.add(axis);

  const yOf = (i) => (6 - i) * 3.1, rOf = (i) => 6.6 - Math.abs(i - 6) * 0.38;
  const slots = LOKAS.map((L, i) => { const g = new THREE.Mesh(new THREE.TorusGeometry(rOf(i), 0.07, 8, 96), new THREE.MeshBasicMaterial({ color: C('#9fb4ff'), transparent: true, opacity: 0.14, depthWrite: false }));
    g.rotation.x = Math.PI / 2; g.position.y = yOf(i); scene.add(g); return g; });

  const loose = new THREE.Group(); scene.add(loose);
  const discs = LOKAS.map((L, i) => {
    const holder = new THREE.Group(), mesh = new THREE.Mesh(new THREE.CylinderGeometry(rOf(i), rOf(i) * 0.92, 0.7, 56), new THREE.MeshStandardMaterial({ color: C(L.colors[0]).lerp(C(L.colors[1]), 0.35), emissive: C(L.colors[1]), emissiveIntensity: 0.12, metalness: 0.2, roughness: 0.55 }));
    holder.add(mesh); mesh.userData.i = i;
    const lab = S.label(`${L.name} <small>${L.sa}</small>`, L.id === 'bhur' ? '' : 'pick'); lab.position.y = 1.6; holder.add(lab);
    // each loose world's label is a real button: reachable with Tab, chosen with Enter or Space
    if (L.id !== 'bhur') { lab.element.setAttribute('role', 'button'); lab.element.tabIndex = 0; lab.element.setAttribute('aria-label', `${L.name}: set it on the axis`); }
    S.on(lab.element, 'click', () => pick(i));
    S.on(lab.element, 'keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i); } });
    return { L, i, holder, mesh, lab, placed: L.id === 'bhur', shake: 0, fly: null };
  });
  // Bhurloka, our own world, starts in its place; the rest float in a slow ring around the egg
  const loosen = discs.filter((d) => !d.placed);
  // a flattened ellipse, so no world drifts close enough to the camera to hide the egg
  const orbit = (d) => d.holder.position.set(Math.cos(d.orbit) * 38, d.holder.position.y, Math.sin(d.orbit) * 25);
  loosen.forEach((d, k) => { d.orbit = (k / loosen.length) * TAU + 0.2; d.holder.position.y = (Math.random() - 0.5) * 24; orbit(d); d.holder.scale.setScalar(0.75); d.holder.rotation.x = 0.85; d.holder.userData.bob = Math.random() * TAU; loose.add(d.holder); });
  const bhur = discs.find((d) => d.placed); bhur.holder.position.y = yOf(bhur.i); scene.add(bhur.holder); slots[bhur.i].material.opacity = 0;

  const ORDER = ['bhuvar', 'svar', 'mahar', 'jana', 'tapa', 'satya', 'atala', 'vitala', 'sutala', 'talatala', 'mahatala', 'rasatala', 'patala'];
  let step = 0, slips = 0;
  const nameOf = (id) => LOKAS.find((l) => l.id === id).name;
  const ask = () => {
    if (step >= ORDER.length) return;
    const id = ORDER[step], ref = step === 0 || step === 6 ? 'Bhurloka' : nameOf(ORDER[step - 1]);
    hud.status(`Which world lies directly ${step < 6 ? 'above' : 'below'} ${ref}? Choose it.`);
  };
  ask();

  function pick(i) {
    const d = discs[i]; if (d.placed || step >= ORDER.length) return;
    const want = LOKAS.findIndex((l) => l.id === ORDER[step]);
    if (i !== want) { d.shake = 1; slips++; hud.hint(`Not ${d.L.name}. The world you seek is “${LOKAS[want].epithet.replace(/^./, (c) => c.toLowerCase())}”.`); return; }
    d.placed = true; scene.attach(d.holder); d.lab.element.tabIndex = -1; d.lab.element.removeAttribute('role'); d.lab.element.classList.remove('pick');
    d.fly = { from: d.holder.position.clone(), q: d.holder.quaternion.clone(), to: new THREE.Vector3(0, yOf(i), 0), t: 0 };
    slots[i].material.opacity = 0;
    step++;
    if (step === ORDER.length) setTimeout(() => hud.done({ title: 'The Brahmanda is whole', sa: 'ब्रह्माण्ड', text: `Fourteen worlds strung on the axis of Meru, from Satyaloka at the crown to Patala at the root${slips ? '' : ', set without a single slip'}.` }), 1000);
    else ask();
  }
  const ray = new THREE.Raycaster();
  onTap(S, (e) => { ray.setFromCamera(S.ndc(e), camera); const hit = ray.intersectObjects(discs.filter((d) => !d.placed).map((d) => d.mesh))[0]; if (hit) pick(hit.object.userData.i); });

  S.frame((dt, t) => {
    controls.update();
    const target = step < ORDER.length ? LOKAS.findIndex((l) => l.id === ORDER[step]) : -1;
    slots.forEach((s, i) => { if (s.material.opacity === 0 && discs[i].placed) return; const on = i === target; s.material.color.set(on ? '#ffd27a' : '#9fb4ff'); s.material.opacity = on ? 0.55 + Math.sin(t * 4) * 0.3 : 0.14; });
    for (const d of discs) {
      if (!d.placed) { d.orbit += dt * 0.035; orbit(d); d.holder.position.y += Math.sin(t * 0.8 + d.holder.userData.bob) * dt * 0.6; d.holder.rotation.y += dt * 0.2; }
      if (d.shake > 0) { d.shake = Math.max(0, d.shake - dt * 2.5); d.mesh.position.x = Math.sin(t * 50) * 0.5 * d.shake; }
      if (d.fly) { d.fly.t = Math.min(1, d.fly.t + dt * 1.1); const e = d.fly.t * d.fly.t * (3 - 2 * d.fly.t);
        d.holder.position.lerpVectors(d.fly.from, d.fly.to, e); d.holder.position.y += Math.sin(e * Math.PI) * 4;
        d.holder.quaternion.slerpQuaternions(d.fly.q, new THREE.Quaternion(), e); d.holder.scale.setScalar(0.75 + 0.25 * e); if (d.fly.t >= 1) d.fly = null; }
    }
  });
  return { dispose: () => S.dispose() };
}
