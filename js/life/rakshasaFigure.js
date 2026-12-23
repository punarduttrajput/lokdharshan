// The rakshasa as a figure: horned and tusked, with a copper mane, a tiger's skin and gold (models/rakshasa.glb, made in
// Blender on MPFB's CC0 body: tools/models/blender/rakshasa_*.py), and moved by its own clips as monsters.js asks: a
// prowl and a run while it hunts, a roar at the first sight of the yatri, the claw's blow, fire breathed from its mouth
// (fireBreath.js), a stagger while it is open to a blow, and its fall. Struck, it flashes; overcome, it fades as the
// smoke figure dissolves into light around it. It stands on y = 0, facing +z.
import * as THREE from 'three';

const FILE = 'models/rakshasa.glb', TALL = 1.8; // (to the top of its head, in the file; the horns stand above)
export const HEIGHT = 4.4; // in the monster group's own units (the group is scaled by the kind's scale)
const LOOPS = ['idle', 'walk', 'run', 'breathe', 'dazed'], WIND = 0.8, HIT = 0.98, INHALE = 1.12; // (moments in the clips: rakshasa_anim.py)

// loaded once, shared by every rakshasa (and by Baka): each is a skinned copy, its clips and its shape shared
let shared = null;
export function loadRakshasa() {
  shared ??= Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/utils/SkeletonUtils.js')]).then(([{ GLTFLoader }, SU]) => new GLTFLoader().loadAsync(FILE).then((g) => {
    let info = null; g.scene.traverse((o) => { if (o.userData.rigInfo) info = JSON.parse(o.userData.rigInfo); });
    return { g, clone: SU.clone, mouth: info.mouth };
  })).catch((e) => { shared = null; throw e; });
  return shared;
}

// a soft ember glow, drawn once and shared by every rakshasa's eyes and the glow at its feet
let EMBER = null;
export function emberTexture() {
  if (EMBER) return EMBER;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  EMBER = new THREE.CanvasTexture(c); return EMBER;
}

// one rakshasa: its own skeleton and materials over the shared shape
export function makeRakshasa(S, tint) {
  const body = S.clone(S.g.scene), holder = new THREE.Group(), s = HEIGHT / TALL; holder.scale.setScalar(s); holder.add(body);
  const mats = [], bones = {};
  body.traverse((o) => { if (o.isBone) bones[o.name] = o; if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false; const m = o.material = o.material.clone(); m.emissive = new THREE.Color('#000'); mats.push(m); if (m.name === 'eye') m.userData.eye = true; else if (tint && m.name !== 'gold') m.color.set(tint); });
  // the mouth, on the head bone as it was bound (the fire comes from it)
  body.updateMatrixWorld(true); const sk = []; body.traverse((o) => o.isSkinnedMesh && sk.push(o)); const inv = sk[0].skeleton.boneInverses[sk[0].skeleton.bones.indexOf(bones.head)];
  const mouthAt = new THREE.Vector3(...S.mouth).applyMatrix4(inv);
  // Its look, from the texts (Valmiki Ramayana; the Puranas): eyes that burn like embers, strength that grows with
  // the night. The eyes flare as it winds up a blow, and a smouldering red glow lies on the ground beneath it, so it
  // reads at a distance and at night
  const glowT = emberTexture(), eyeMat = new THREE.SpriteMaterial({ map: glowT, color: tint ? new THREE.Color(tint).lerp(new THREE.Color('#ffd27a'), 0.5) : new THREE.Color('#ffb03a'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const eyes = [-1, 1].map((x) => { const e = new THREE.Sprite(eyeMat); e.position.set(x * 0.036, S.mouth[1] + 0.083, S.mouth[2] + 0.018).applyMatrix4(inv); bones.head.add(e); return e; });
  const auraMat = new THREE.MeshBasicMaterial({ map: glowT, color: '#ff3b1a', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
  const auraGeo = new THREE.PlaneGeometry(1.9, 1.9), aura = new THREE.Mesh(auraGeo, auraMat); aura.rotation.x = -Math.PI / 2; aura.position.y = 0.02; holder.add(aura);
  const mixer = new THREE.AnimationMixer(body), act = {}, w = {};
  for (const c of S.g.animations) { const a = act[c.name] = mixer.clipAction(c); a.play(); a.timeScale = 0; w[c.name] = 0; a.setEffectiveWeight(0); }
  w.idle = 1; const FLASH = new THREE.Color('#ff6a3a'), EYE = new THREE.Color('#ff9a1e'), len = (n) => act[n].getClip().duration; let phase = Math.random(), seen = false, roarT = 9, was = '';
  const stride = { walk: 0.74 / 0.6 * s, run: 1.02 / 0.4 * s }; // the ground one cycle covers, in the group's units
  return {
    object: holder,
    // where its mouth is now, in the world
    mouth: (out) => bones.head.localToWorld(out.copy(mouthAt)),
    // state: the monster's (idle, hunt, wind, lunge, open, home, dying; inhale and fire when it breathes flame); k: how
    // far through it (0–1); speed: units/s, over the group's scale
    pose(state, k, speed, dt, t, flash = 0, alpha = 1) {
      // the first sight of the yatri is met with a roar, which any blow cuts short
      if (state === 'hunt' && was === 'idle' && !seen) { seen = true; roarT = 0; } if (state !== 'hunt') roarT = 9; if (state === 'idle') seen = false; was = state; roarT += dt;
      const run = THREE.MathUtils.smoothstep(speed, 2.2, 4.4), move = THREE.MathUtils.smoothstep(speed, 0.15, 0.8), want = {}; let quick = 10;
      const at = (n, time) => { want[n] = 1; act[n].time = Math.min(len(n) - 1e-3, Math.max(0, time)); quick = 18; };
      if (state === 'wind') at('claw', k * WIND); else if (state === 'lunge') at('claw', WIND + (HIT + 0.14 - WIND) * Math.min(1, k * 1.6));
      else if (state === 'inhale') at('inhale', k * INHALE); else if (state === 'fire') { want.breathe = 1; quick = 24; }
      else if (state === 'open') { const e = THREE.MathUtils.smoothstep(k, 0.8, 1); want.dazed = 1 - e; want.idle = e; quick = 12; }
      else if (state === 'dying') at('fall', k * len('fall'));
      else if (roarT < len('roar') - 0.05) at('roar', roarT);
      else { want.idle = 1 - move; want.walk = move * (1 - run); want.run = move * run; }
      phase = (phase + dt * Math.min(2.4, speed / (stride.walk + (stride.run - stride.walk) * run))) % 1;
      act.walk.time = phase * len('walk'); act.run.time = phase * len('run'); act.idle.time = t % len('idle'); act.breathe.time = t % len('breathe'); act.dazed.time = t % len('dazed');
      const ease = 1 - Math.exp(-quick * Math.max(dt, 0)); for (const n in act) { w[n] += ((want[n] || 0) - w[n]) * ease; act[n].setEffectiveWeight(w[n] < 0.002 ? 0 : w[n]); }
      mixer.update(0);
      const fading = alpha < 0.999, hot = state === 'inhale' ? k : state === 'fire' ? 1 : state === 'wind' ? k * 0.7 : 0, out = state === 'dying' ? Math.max(0, 1 - k * 2) : 1;
      for (const m of mats) { if (m.userData.eye) m.emissive.copy(EYE).multiplyScalar((0.5 + hot) * out); else m.emissive.copy(FLASH).multiplyScalar(flash * 0.7 + hot * hot * 0.05); if (m.transparent !== fading) { m.transparent = fading; m.needsUpdate = true; } m.opacity = alpha; }
      holder.visible = alpha > 0.01;
      // the eyes burn steadily, flare as it winds up, and go out as it is overcome; the glow beneath breathes
      eyeMat.opacity = Math.min(1, (0.42 + 0.1 * Math.sin(t * 7) + hot * 0.5) * (state === 'open' ? 0.5 : 1)) * out * alpha; const e = 0.10 + 0.07 * hot; eyes.forEach((x) => x.scale.setScalar(e));
      auraMat.opacity = (0.28 + 0.1 * Math.sin(t * 2.2)) * out * alpha * (1 + 0.6 * hot);
    },
    dispose() { mixer.stopAllAction(); mixer.uncacheRoot(body); mats.forEach((m) => m.dispose()); eyeMat.dispose(); auraMat.dispose(); auraGeo.dispose(); },
  };
}
