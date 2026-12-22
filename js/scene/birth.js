// A birth, seen in the world (live.js asks for it on the first moment of a new life; lokaWorld.js plays it).
// After the game-feel skill: one large moment, built of beats that each read on their own, eased (ease-out-back for
// the pops, ease-out to settle, ease-in only for the fall), skippable, and quiet when the player asks for less motion.
// After the camera-systems skill: the camera's move is one eased flight from above to behind the yatri, never a cut.
//   0.0 s  the view high above the place of birth, looking down; the yatri is not there yet
//   0.2 s  a seed of golden light falls from the sky in a slow spiral, a trail of sparks behind it
//   2.6 s  it touches the ground: a lotus of light opens, a ring runs out over the grass, a column of light stands,
//          petals burst and drift down; the conch sounds, and the bell
//   3.0 s  the yatri rises out of the light, small to full, with a little overshoot
//   6.6 s  the light has gone; the life begins
import * as THREE from 'three';

const T_LAND = 2.6, T_BODY = 3.0, T_END = 6.6;
const easeOutBack = (k) => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2;
const easeOut = (k) => 1 - (1 - k) ** 3, easeIn = (k) => k * k * k;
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

// ctx: { scene, camera, glowTex, Y (the yatri: pos, heading, y.root), flyTo(pos, target, dur), sound, reduce, quality }
export function createBirth(ctx, onDone) {
  const { scene, glowTex, Y } = ctx, made = [], own = (x) => { made.push(x); return x; };
  const at = new THREE.Vector3(Y.pos.x, Y.pos.y, Y.pos.z), root = Y.y.root;
  const add = (o) => { scene.add(o); made.push({ dispose: () => scene.remove(o) }); return o; };
  const additive = (color, opacity = 1) => own(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(color), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  let t = 0, done = false, landed = false;

  // reduced motion: the yatri is simply there, and the life begins (a soft fade is enough)
  if (ctx.reduce) { root.visible = true; root.scale.setScalar(Y.y.grown ?? 1); queueMicrotask(() => onDone?.()); return { update() {}, skip() {}, dispose() {}, get done() { return true; } }; }
  root.visible = false;

  // ---- the camera: from high above, looking down at the place, in one long eased flight to behind the yatri ----
  // (driven by this sequence's own clock, not the world's flight: the first seconds of a world are slow frames while
  // its shaders compile, and a flight on the wall clock would be over before the seed had landed)
  const look = new THREE.Vector3(at.x, at.y + 2.4, at.z), h = Y.heading, T_CAM = 5.6;
  const behind = new THREE.Vector3(at.x - Math.sin(h) * 9, at.y + 4.2, at.z - Math.cos(h) * 9); // (lokaWorld.js CAM)
  const above = new THREE.Vector3(at.x - Math.sin(h) * 9, at.y + 33, at.z - Math.cos(h) * 9), camAt = new THREE.Vector3();
  const placeCamera = () => { const k = clamp01(t / T_CAM), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; camAt.lerpVectors(above, behind, e); camAt.y += Math.sin(Math.PI * e) * 4; ctx.camera.position.copy(camAt); };
  ctx.camera.position.copy(above);

  // ---- the seed of light, and its trail of sparks ----
  const seed = add(new THREE.Sprite(additive('#fff2c4'))); seed.scale.setScalar(3.2);
  const halo = add(new THREE.Sprite(additive('#ffb347', 0.6))); halo.scale.setScalar(8);
  const NS = ctx.quality === 'low' ? 120 : 260, sparkPos = new Float32Array(NS * 3), sparkLife = new Float32Array(NS);
  const sparkGeo = own(new THREE.BufferGeometry()); sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparks = add(new THREE.Points(sparkGeo, own(new THREE.PointsMaterial({ map: glowTex, color: '#ffd98a', size: 0.55, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }))));
  sparks.frustumCulled = false; let sparkNext = 0;
  const seedAt = (k) => { // its fall: from high above, a widening then narrowing spiral, slowing as it nears the ground
    const e = easeIn(1 - (1 - k) * 0.85) * 0.0 + (1 - (1 - k) ** 2), r = 6 * Math.sin(Math.PI * k), a = k * 5.2;
    return new THREE.Vector3(at.x + Math.cos(a) * r, at.y + 40 * (1 - e) + 1.2, at.z + Math.sin(a) * r);
  };

  // ---- the lotus, the ring, the column and the petals (made now, shown at the landing) ----
  const lotus = new THREE.Group(); lotus.position.copy(at); lotus.position.y += 0.15; lotus.visible = false; add(lotus);
  const petalMat = (c) => own(new THREE.MeshBasicMaterial({ map: petalTexture(), color: new THREE.Color(c), transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  const petalGeo = own(new THREE.PlaneGeometry(1.4, 2.8)); petalGeo.translate(0, 1.4, 0); // hinged at its base
  const petals = [];
  for (let k = 0; k < 16; k++) { // two rings of eight, the inner one rose, the outer gold
    const inner = k < 8, p = new THREE.Mesh(petalGeo, petalMat(inner ? '#ff9ec4' : '#ffcf6a')), pivot = new THREE.Group();
    pivot.rotation.y = (k % 8) / 8 * Math.PI * 2 + (inner ? Math.PI / 8 : 0); pivot.add(p); lotus.add(pivot); petals.push({ p, inner });
  }
  const ringMat = own(new THREE.MeshBasicMaterial({ color: '#ffe3a0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const ring = add(new THREE.Mesh(own(new THREE.RingGeometry(0.92, 1, 64)), ringMat)); ring.rotation.x = -Math.PI / 2; ring.position.set(at.x, at.y + 0.2, at.z);
  const colMat = own(new THREE.MeshBasicMaterial({ color: '#fff0c0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const colGeo = own(new THREE.CylinderGeometry(1.1, 1.6, 30, 24, 1, true)); colGeo.translate(0, 15, 0);
  const column = add(new THREE.Mesh(colGeo, colMat)); column.position.copy(at); column.visible = false;
  const NP = ctx.quality === 'low' ? 70 : 160, fallPos = new Float32Array(NP * 3), fallVel = new Float32Array(NP * 3);
  const fallGeo = own(new THREE.BufferGeometry()); fallGeo.setAttribute('position', new THREE.BufferAttribute(fallPos, 3));
  const fall = add(new THREE.Points(fallGeo, own(new THREE.PointsMaterial({ map: petalTexture(), color: '#ffb7d2', size: 0.7, transparent: true, opacity: 0, depthWrite: false }))));
  fall.frustumCulled = false; fall.visible = false;

  function land() {
    landed = true; lotus.visible = column.visible = fall.visible = true;
    ctx.sound?.play('shankh', 0.55, { dur: 5 }); setTimeout(() => ctx.sound?.play('ghanta', 0.35, { dur: 6 }), 450);
    for (let i = 0; i < NP; i++) { // petals thrown up and out, to drift down
      const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 5;
      fallPos.set([at.x, at.y + 1, at.z], i * 3); fallVel.set([Math.cos(a) * s, 5 + Math.random() * 7, Math.sin(a) * s], i * 3);
    }
  }

  function update(dt) {
    if (done) return; t += dt; placeCamera();
    // the seed falls, and sparks are left in the air behind it, each fading over a second
    const k = clamp01(t / T_LAND), p = seedAt(k);
    seed.visible = halo.visible = t < T_LAND + 0.25; seed.position.copy(p); halo.position.copy(p);
    halo.material.opacity = 0.55 + 0.2 * Math.sin(t * 9);
    if (t < T_LAND) for (sparkNext += dt * NS / T_LAND; sparkNext >= 1; sparkNext--) {
      const i = sparkLife.indexOf(Math.min(...sparkLife)); sparkLife[i] = 1;
      sparkPos.set([p.x + (Math.random() - 0.5) * 0.8, p.y + (Math.random() - 0.5) * 0.8, p.z + (Math.random() - 0.5) * 0.8], i * 3);
    }
    for (let i = 0; i < NS; i++) { sparkLife[i] = Math.max(0, sparkLife[i] - dt); if (sparkLife[i] > 0) sparkPos[i * 3 + 1] -= dt * 0.6; else sparkPos[i * 3 + 1] = -9999; }
    sparkGeo.attributes.position.needsUpdate = true;
    if (!landed && t >= T_LAND) land();
    if (landed) {
      const u = t - T_LAND;
      // the lotus opens (each petal tips outward from upright, the outer ring a beat later), glows, then fades
      for (const { p: m, inner } of petals) { const o = clamp01((u - (inner ? 0 : 0.18)) / 0.9); m.rotation.x = -(0.15 + 1.05 * easeOutBack(o)) * (inner ? 0.75 : 1); m.material.opacity = Math.min(o * 1.4, 1) * (1 - clamp01((u - 2.6) / 1.2)) * 0.9; }
      lotus.rotation.y = u * 0.25;
      // the ring runs out over the ground and thins; the column stands, then thins away upward
      const r = easeOut(clamp01(u / 1.2)); ring.scale.setScalar(1 + 11 * r); ringMat.opacity = 0.85 * (1 - r) ** 2; // (kept near: seen from low, a wide ring reads as a line on the horizon)
      colMat.opacity = 0.55 * clamp01(u / 0.25) * (1 - clamp01((u - 0.6) / 1.8)); column.scale.set(1 - 0.5 * clamp01(u / 2.4), 1, 1 - 0.5 * clamp01(u / 2.4));
      // the petals: thrown up, slowed by the air, drifting down with a little sway
      for (let i = 0; i < NP; i++) { const j = i * 3; fallVel[j + 1] -= 6 * dt; fallVel[j] *= 1 - 1.4 * dt; fallVel[j + 2] *= 1 - 1.4 * dt; fallVel[j + 1] = Math.max(fallVel[j + 1], -1.6);
        fallPos[j] += (fallVel[j] + Math.sin(t * 2 + i) * 0.4) * dt; fallPos[j + 1] = Math.max(at.y + 0.1, fallPos[j + 1] + fallVel[j + 1] * dt); fallPos[j + 2] += fallVel[j + 2] * dt; }
      fallGeo.attributes.position.needsUpdate = true; fall.material.opacity = clamp01(u / 0.2) * (1 - clamp01((u - 3) / 1));
    }
    // the yatri rises out of the light: small to full, with a little overshoot
    if (t >= T_BODY) { root.visible = true; root.scale.setScalar(Math.max(0.05, easeOutBack(clamp01((t - T_BODY) / 0.9))) * (Y.y.grown ?? 1)); }
    if (t >= T_END) finish();
  }
  function finish() { if (done) return; done = true; root.visible = true; root.scale.setScalar(Y.y.grown ?? 1); ctx.camera.position.copy(behind); dispose(); onDone?.(); }
  function dispose() { made.forEach((x) => x.dispose?.()); made.length = 0; }
  // skipped (a tap, a key): the camera is behind the yatri at once, and the life begins
  function skip() { finish(); }
  return { update, skip, dispose, get done() { return done; } };
}
