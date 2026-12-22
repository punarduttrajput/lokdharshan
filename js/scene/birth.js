// A birth, seen before the world is (live.js asks for it on the first moment of a new life; lokaWorld.js plays it).
// It has a small scene and a camera of its own: stars, a seed of light, a lotus. While it plays, the world is not
// drawn at all, so it runs smoothly on a machine that draws the whole of Bhurloka only a few times a second. (It once
// played over the world: a slow machine showed it as a run of still pictures, and at a third of its speed.)
// The world is then uncovered by the light itself: a sheet of light over the stage hides the world's first, slow
// frames, and fades by the browser's own compositor, which no slow frame can hold up.
//   0.0 s  the dark between lives, and its stars
//   0.4 s  a seed of golden light comes down in a slow spiral, a trail of sparks behind it
//   3.0 s  it touches the lotus, which opens: a ring runs out, a column of light stands, petals drift; the conch, the bell
//   5.2 s  the light grows until nothing else is seen
//   5.8 s  behind it, the world; the light fades, and the yatri stands on the earth
// After the game-feel skill: beats that each read on their own, eased, skippable, and left out with reduced motion.
import * as THREE from 'three';

const T_SEED = 0.4, T_LAND = 3.0, T_LIGHT = 5.2, T_WORLD = 5.8, LIGHT_IN = 550, LIGHT_OUT = 1500;
const WARM = 4; // the world's frames drawn behind the light before it fades (the first of them are the slow ones)
const easeOutBack = (k) => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2;
const easeOut = (k) => 1 - (1 - k) ** 3, smooth = (k) => k * k * (3 - 2 * k);
const clamp01 = (x) => Math.max(0, Math.min(1, x));

// a petal drawn once: a soft pointed oval, white (tinted by its material)
let PETAL = null;
function petalTexture() {
  if (PETAL) return PETAL;
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,.25)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(32, 2); g.bezierCurveTo(62, 40, 58, 100, 32, 126); g.bezierCurveTo(6, 100, 2, 40, 32, 2); g.fill();
  PETAL = new THREE.CanvasTexture(c); PETAL.colorSpace = THREE.SRGBColorSpace; return PETAL;
}

// ctx: { glowTex, container (the stage the light covers), sound, quality }. The caller draws `scene` with `camera`
// while `solo`, and the world after; update(dt) is called on every frame of either
export function createBirth(ctx, onDone) {
  const { glowTex, container } = ctx, made = [], own = (x) => { made.push(x); return x; }, low = ctx.quality === 'low';
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#05030f');
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
  const add = (o) => { scene.add(o); return o; };
  const additive = (color, opacity = 1) => own(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(color), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  const sprite = (color, size, opacity) => { const s = add(new THREE.Sprite(additive(color, opacity))); s.scale.setScalar(size); return s; };
  let t = 0, done = false, landed = false, lit = false, solo = true, warm = 0, bellT = 0;

  // ---- the dark: stars, and two faint clouds of colour ----
  const NST = low ? 350 : 800, starPos = new Float32Array(NST * 3);
  for (let i = 0; i < NST; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, q = Math.sqrt(1 - u * u), r = 60 + Math.random() * 90; starPos.set([Math.cos(a) * q * r, u * r, Math.sin(a) * q * r], i * 3); }
  const starGeo = own(new THREE.BufferGeometry()); starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = add(new THREE.Points(starGeo, own(new THREE.PointsMaterial({ map: glowTex, color: '#dfe6ff', size: 1.1, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }))));
  const clouds = [sprite('#4a2a86', 95, 0.4), sprite('#7a3a1c', 75, 0.34)]; clouds[0].position.set(-32, 16, -60); clouds[1].position.set(36, -8, -60);

  // ---- the seed of light, and its trail of sparks ----
  const seed = sprite('#fff2c4', 2.2, 1), halo = sprite('#ffb347', 6, 0.6);
  const NS = low ? 110 : 240, sparkPos = new Float32Array(NS * 3).fill(-9999), sparkLife = new Float32Array(NS);
  const sparkGeo = own(new THREE.BufferGeometry()); sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparks = add(new THREE.Points(sparkGeo, own(new THREE.PointsMaterial({ map: glowTex, color: '#ffd98a', size: 0.45, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }))));
  sparks.frustumCulled = false; let sparkNext = 0, sparkI = 0;
  const p = new THREE.Vector3();
  const seedAt = (k) => { const e = 1 - (1 - k) ** 2, r = 5.5 * Math.sin(Math.PI * k) * (1 - 0.35 * k), a = k * 6.4; return p.set(Math.cos(a) * r, 21 * (1 - e) + 0.9, Math.sin(a) * r); };

  // ---- the lotus (three rings of petals, a closed bud until the seed comes), the ring, the column, the petals ----
  const lotus = add(new THREE.Group()), petalGeo = own(new THREE.PlaneGeometry(1.5, 3)); petalGeo.translate(0, 1.5, 0); // hinged at its base
  const petals = [];
  [[8, '#ffb3d1', 0.55, 0], [8, '#ff8fbc', 0.85, 0.14], [12, '#ffcf6a', 1.15, 0.28]].forEach(([n, color, tip, wait], ringI) => {
    for (let k = 0; k < n; k++) {
      const m = new THREE.Mesh(petalGeo, own(new THREE.MeshBasicMaterial({ map: petalTexture(), color: new THREE.Color(color), transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })));
      const pivot = new THREE.Group(); pivot.rotation.y = (k / n) * Math.PI * 2 + ringI * 0.39; m.position.z = -0.42 + ringI * 0.06; pivot.add(m); lotus.add(pivot); petals.push({ m, tip, wait });
    }
  });
  const flat = (o) => own(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, ...o }));
  const ringMat = flat({ color: '#ffe3a0' }), ring = add(new THREE.Mesh(own(new THREE.RingGeometry(0.94, 1, 72)), ringMat)); ring.rotation.x = -Math.PI / 2;
  // (the column is two soft glows stretched tall, so it has no edge)
  const beams = [sprite('#ffd98a', 1, 0), sprite('#fff6dc', 1, 0)]; beams.forEach((b) => { b.position.y = 11; });
  const heart = sprite('#fff3cf', 1, 0); heart.position.y = 1.3;
  const NP = low ? 60 : 140, fallPos = new Float32Array(NP * 3), fallVel = new Float32Array(NP * 3);
  const fallGeo = own(new THREE.BufferGeometry()); fallGeo.setAttribute('position', new THREE.BufferAttribute(fallPos, 3));
  const fallMat = own(new THREE.PointsMaterial({ map: petalTexture(), color: '#ffb7d2', size: 0.55, transparent: true, opacity: 0, depthWrite: false }));
  const fall = add(new THREE.Points(fallGeo, fallMat)); fall.frustumCulled = false;

  // ---- the light over the stage ----
  const light = document.createElement('div'); light.className = 'birth-light'; container.appendChild(light);
  const fade = (from, to, ms) => { light.getAnimations?.().forEach((a) => a.cancel()); light.style.opacity = to; light.animate?.([{ opacity: from }, { opacity: to }], { duration: ms, easing: 'ease-in-out' }); };

  function land() {
    landed = true; ctx.sound?.play('shankh', 0.55, { dur: 5 }); bellT = setTimeout(() => ctx.sound?.play('ghanta', 0.35, { dur: 6 }), 450);
    for (let i = 0; i < NP; i++) { const a = Math.random() * 6.283, s = 1.5 + Math.random() * 4; fallPos.set([0, 1, 0], i * 3); fallVel.set([Math.cos(a) * s, 4 + Math.random() * 6, Math.sin(a) * s], i * 3); }
  }
  function toLight(ms = LIGHT_IN) { if (lit) return; lit = true; fade(0, 1, ms); t = Math.max(t, T_WORLD - ms / 1000); }

  function draw(dt) {
    // the camera: one long eased move, from high and far to close before the lotus
    const c = smooth(clamp01(t / T_WORLD)), a = 0.5 - 0.5 * c, r = 25 - 15 * c;
    camera.position.set(Math.sin(a) * r, 11 - 7.2 * c, Math.cos(a) * r); camera.lookAt(0, 4.2 - 2.2 * c, 0);
    stars.rotation.y = t * 0.012; stars.material.opacity = 0.9 * clamp01(t / 0.8);
    // the seed comes down, and sparks are left behind it, each fading over a second
    const k = clamp01((t - T_SEED) / (T_LAND - T_SEED)); seedAt(k);
    seed.visible = halo.visible = t < T_LAND + 0.2; seed.position.copy(p); halo.position.copy(p);
    const born = clamp01(t / 0.7); seed.material.opacity = born; halo.material.opacity = (0.55 + 0.15 * Math.sin(t * 9)) * born;
    if (k > 0 && k < 1) for (sparkNext += dt * NS / (T_LAND - T_SEED); sparkNext >= 1; sparkNext--) {
      sparkI = (sparkI + 1) % NS; sparkLife[sparkI] = 1; sparkPos.set([p.x + (Math.random() - 0.5) * 0.7, p.y + (Math.random() - 0.5) * 0.7, p.z + (Math.random() - 0.5) * 0.7], sparkI * 3);
    }
    for (let i = 0; i < NS; i++) { sparkLife[i] = Math.max(0, sparkLife[i] - dt); if (sparkLife[i] > 0) sparkPos[i * 3 + 1] -= dt * 0.6; else sparkPos[i * 3 + 1] = -9999; }
    sparkGeo.attributes.position.needsUpdate = true;
    if (!landed && t >= T_LAND) land();
    // the lotus: a bud faintly seen, opening ring by ring when the seed has come to it
    const u = Math.max(0, t - T_LAND); lotus.rotation.y = t * 0.12;
    for (const { m, tip, wait } of petals) { const o = clamp01((u - wait) / 1.1); m.rotation.x = 0.13 - (tip + 0.13) * (o ? easeOutBack(o) : 0); m.material.opacity = 0.05 * clamp01(t / 1.5) + 0.5 * clamp01(o * 1.5); }
    const q = easeOut(clamp01(u / 1.4)); ring.scale.setScalar(1 + 15 * q); ringMat.opacity = landed ? 0.85 * (1 - q) ** 2 : 0;
    const rise = landed ? easeOut(clamp01(u / 0.6)) : 0; beams[0].scale.set(5.5, 44 * rise + 0.01, 1); beams[1].scale.set(1.9, 40 * rise + 0.01, 1); beams[0].material.opacity = 0.5 * rise; beams[1].material.opacity = 0.8 * rise; heart.material.opacity = landed ? clamp01(u / 0.4) * 0.7 : 0; heart.scale.setScalar(2 + 5 * easeOut(clamp01(u / 2.4)));
    if (landed) {
      for (let i = 0; i < NP; i++) { const j = i * 3; fallVel[j + 1] = Math.max(fallVel[j + 1] - 5 * dt, -1.3); fallVel[j] *= 1 - 1.2 * dt; fallVel[j + 2] *= 1 - 1.2 * dt;
        fallPos[j] += (fallVel[j] + Math.sin(t * 2 + i) * 0.4) * dt; fallPos[j + 1] += fallVel[j + 1] * dt; fallPos[j + 2] += fallVel[j + 2] * dt; }
      fallGeo.attributes.position.needsUpdate = true; fallMat.opacity = clamp01(u / 0.2);
    }
  }
  function update(dt) {
    if (done) return;
    if (!solo) { // the world is being drawn behind the light: once it has drawn a few frames, the light fades
      if (warm <= WARM && ++warm > WARM) { fade(1, 0, LIGHT_OUT); setTimeout(finish, LIGHT_OUT * 0.75); } return; }
    t += dt; if (t >= T_LIGHT) toLight();
    if (t >= T_WORLD) { solo = false; return; }
    draw(dt);
  }
  // everything drawn once, faintly, behind the veil: so the first frame that is seen has nothing left to prepare
  function prime(renderer) { draw(0); renderer.render(scene, camera); }
  function finish() { if (done) return; done = true; solo = false; dispose(); onDone?.(); }
  function dispose() { clearTimeout(bellT); made.forEach((x) => x.dispose?.()); made.length = 0; const l = light; setTimeout(() => l.remove(), done ? LIGHT_OUT : 0); }
  // skipped (a tap, a key): straight to the light, and through it to the world
  function skip() { if (solo) toLight(220); }
  return { scene, camera, update, prime, skip, dispose, resize(w, h) { camera.aspect = w / h; camera.fov = w < h ? 68 : 50; camera.updateProjectionMatrix(); }, get solo() { return solo; }, get done() { return done; } };
}
