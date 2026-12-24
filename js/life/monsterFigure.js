// The monsters that have a body and a skeleton: the rakshasa (and Baka), the bhuta, the vetala, the chhayagraha, the khechara
// and the demon in the whirlwind (models/<name>.glb, made in Blender on MPFB's CC0 bodies: tools/models/blender/rakshasa_*.py,
// spirit_*.py, khechara_mesh.py); and the yaksha of the lake, who is no monster (yaksha_*.py). Each is moved by its own clips as monsters.js and skysea.js ask: how it waits and comes,
// what it does at the first sight of the yatri, its blow, fire breathed from its mouth (fireBreath.js), a stagger while it is
// open to a blow, and its fall. Struck, it flashes; overcome, it fades. It faces +z.
import * as THREE from 'three';

// what each is, and how its clips are used. tall: its height in the file (metres); height: in the monster's own units;
// eyes: across, and up and out from its mouth; glow: its eyes' light and the glow beneath it; rim: a light round its edges, so
// it is seen in the dark; float: it does not tread the ground, so its going keeps time by itself
const RAK = { tall: 1.8, height: 4.4, eyes: [0.036, 0.083, 0.018], eye: '#ffb03a', glow: '#ff3b1a', first: 'roar', stride: [0.74 / 0.6, 1.02 / 0.4] };
export const FIGURES = {
  rakshasa: { ...RAK },
  bhuta: { tall: 1.72, height: 4.3, eyes: [0.031, 0.1, 0.01], eye: '#a8e4ff', glow: '#6fa8e8', rim: '#8fc4ff', float: true, first: 'roar', see: 0.86 },
  vetala: { ...RAK, eyes: [0.035, 0.105, 0.012], eye: '#dcff5a', glow: '#86d85a', rim: '#9fd86a', first: 'drop', rest: 'hang', height: 4.5 },
  chhaya: { tall: 1.72, height: 8.95, eyes: [0.033, 0.102, 0.006], eye: '#ff7ad8', glow: null, rim: '#8a5cff', float: true, first: 'roar', wind: ['seize'], lunge: [0, 0.42] },
  yaksha: { tall: 1.8, height: 4.6, eyes: [0.034, 0.083, 0.02], eye: '#000000', glow: '#ffc860', rim: '#ffcf70', float: true },
  khechara: { ...RAK, height: 4.3, eyes: [0.036, 0.109, 0.018], glow: null, rim: '#ff6a3a', float: true, first: null, wind: ['rear'], lunge: [0, 0.62] },
  chakravata: { ...RAK, file: 'rakshasa', height: 9.4, glow: null, rim: '#ffb050', tint: '#ffffff', dust: true, float: true, first: null, wind: ['roar', 0.46, 0.92], lunge: [0.6, 1.12] },
};
const LOOPS = ['idle', 'walk', 'run', 'breathe', 'dazed', 'hang', 'seize', 'rear', 'speak'], WIND = 0.8, HIT = 0.98, INHALE = 1.12; // (moments in the clips: rakshasa_anim.py)

// each file loaded once, and shared: every monster is a skinned copy, its clips and its shape the same ones
const shared = {};
export function loadFigure(name) {
  const file = FIGURES[name].file || name;
  return (shared[file] ??= Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/utils/SkeletonUtils.js')]).then(([{ GLTFLoader }, SU]) => new GLTFLoader().loadAsync(`models/${file}.glb`).then((g) => {
    let info = null; g.scene.traverse((o) => { if (o.userData.rigInfo) info = JSON.parse(o.userData.rigInfo); });
    return { g, clone: SU.clone, mouth: info.mouth };
  })).catch((e) => { delete shared[file]; throw e; }));
}

// a soft ember glow, drawn once and shared by every monster's eyes and the glow at its feet
let EMBER = null;
export function emberTexture() {
  if (EMBER) return EMBER;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  EMBER = new THREE.CanvasTexture(c); return EMBER;
}

// the light round its edges; and, for the one in the whirlwind, a body of dust that is whole above and blows away below
const RIM = 'totalEmissiveRadiance += uRim * pow(1. - clamp(abs(dot(normalize(vViewPosition), normal)), 0., 1.), 2.6);';
const DUST = `{ float q = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453), a = atan(vRest.z, vRest.x);
    float w = .5 + .5 * sin(vRest.y * 26. - uT * 9. + a * 2.); if (q > smoothstep(.72, 1.18, vRest.y + .10 * w)) discard;
    float l = dot(diffuseColor.rgb, vec3(.3, .59, .11)); // (sand, darker in its hollows; paler and looser toward the funnel)
    diffuseColor.rgb = mix(vec3(.30, .13, .05), vec3(1., .72, .38), smoothstep(.0, .22, l)) * (.8 + .3 * w); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .46, .28), .7 * smoothstep(1.35, .8, vRest.y)); }`;
function dress(m, F, U) {
  if (!F.rim && !F.dust) return;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = 'uniform vec3 uRim; uniform float uT; varying vec3 vRest;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + RIM);
    sh.vertexShader = 'varying vec3 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRest = position;');
    if (F.dust) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + DUST);
  };
  m.customProgramCacheKey = () => 'monster' + (F.dust ? '-dust' : '-rim');
}

// one monster: its own skeleton and materials over the shared shape
export function makeFigure(S, name, tint = FIGURES[name].tint) {
  const F = FIGURES[name], body = S.clone(S.g.scene), holder = new THREE.Group(), s = F.height / F.tall; holder.scale.setScalar(s); holder.add(body);
  const mats = [], bones = {}, U = { uRim: { value: new THREE.Color(F.rim || '#000') }, uT: { value: 0 } }, rim = U.uRim.value.clone();
  body.traverse((o) => { if (o.isBone) bones[o.name] = o; if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false; const m = o.material = o.material.clone(); m.emissive = new THREE.Color('#000'); m.userData.fades = 'transparent'; mats.push(m); if (m.name === 'eye') m.userData.eye = true; else { if (tint && m.name !== 'gold') m.color.set(tint); dress(m, F, U); } });
  // the mouth, on the head bone as it was bound (the fire comes from it)
  body.updateMatrixWorld(true); const sk = []; body.traverse((o) => o.isSkinnedMesh && sk.push(o)); const inv = sk[0].skeleton.boneInverses[sk[0].skeleton.bones.indexOf(bones.head)];
  const mouthAt = new THREE.Vector3(...S.mouth).applyMatrix4(inv);
  // Its look, from the texts (Valmiki Ramayana; the Puranas): eyes that burn like embers, strength that grows with
  // the night. The eyes flare as it winds up a blow, and a smouldering glow lies on the ground beneath it, so it
  // reads at a distance and at night
  const glowT = emberTexture(), eyeMat = new THREE.SpriteMaterial({ map: glowT, color: tint && !F.dust ? new THREE.Color(tint).lerp(new THREE.Color('#ffd27a'), 0.5) : new THREE.Color(F.eye), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const eyes = [-1, 1].map((x) => { const e = new THREE.Sprite(eyeMat); e.position.set(x * F.eyes[0], S.mouth[1] + F.eyes[1], S.mouth[2] + F.eyes[2]).applyMatrix4(inv); bones.head.add(e); return e; });
  let auraMat = null, auraGeo = null;
  if (F.glow) { auraMat = new THREE.MeshBasicMaterial({ map: glowT, color: F.glow, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }); auraGeo = new THREE.PlaneGeometry(1.9, 1.9); const aura = new THREE.Mesh(auraGeo, auraMat); aura.rotation.x = -Math.PI / 2; aura.position.y = 0.02; holder.add(aura); }
  const mixer = new THREE.AnimationMixer(body), act = {}, w = {};
  for (const c of S.g.animations) { const a = act[c.name] = mixer.clipAction(c); a.play(); a.timeScale = 0; w[c.name] = 0; a.setEffectiveWeight(0); }
  const REST = F.rest || 'idle'; w[REST] = 1; const FLASH = new THREE.Color('#ff6a3a'), EYE = new THREE.Color(F.eye).lerp(new THREE.Color('#ff9a1e'), F.rim && !F.dust ? 0 : 1), len = (n) => act[n].getClip().duration; let phase = Math.random(), seen = false, firstT = 9, was = '', cue = null, cueT = 0;
  const stride = (F.stride || [1, 1]).map((x) => x * s); // the ground one cycle covers, in the group's units
  return {
    object: holder, scale: s,
    // (how long it stands where it is at the first sight of the yatri: a roar, or its drop from the tree)
    first: F.first ? len(F.first) : 0,
    // a movement asked for by the story, while it waits (the yaksha's): played once, then the one named after it, or its rest
    play(n, then = null) { cue = act[n] ? { n, then } : null; cueT = 0; },
    // where its mouth is now, in the world
    mouth: (out) => bones.head.localToWorld(out.copy(mouthAt)),
    // state: the monster's (idle, hunt, wind, lunge, open, home, dying; inhale and fire when it breathes flame); k: how
    // far through it (0–1); speed: units/s, over the group's scale
    pose(state, k, speed, dt, t, flash = 0, alpha = 1) {
      // the first sight of the yatri is met with a roar (or the drop), which any blow cuts short
      if (F.first && state === 'hunt' && was === 'idle' && !seen) { seen = true; firstT = 0; } if (state !== 'hunt') firstT = 99; if (state === 'idle') seen = false; was = state; firstT += dt; U.uT.value = t;
      const run = THREE.MathUtils.smoothstep(speed, F.float ? 3 : 2.2, F.float ? 7 : 4.4), move = THREE.MathUtils.smoothstep(speed, 0.15, 0.8), want = {}; let quick = 10;
      const at = (n, time) => { want[n] = 1; act[n].time = Math.min(len(n) - 1e-3, Math.max(0, time)); quick = 18; };
      if (state === 'wind') { if (!F.wind) at('claw', k * WIND); else { const [n, a, b] = F.wind; if (a == null) { want[n] = 1; quick = 9; } else at(n, k < 0.3 ? (k / 0.3) * a : a + (b - a) * (0.5 + 0.5 * Math.sin(t * 7))); } }
      else if (state === 'lunge') { const [a, b] = F.lunge || [WIND, HIT + 0.14]; at('claw', a + (b - a) * Math.min(1, k * (F.lunge ? 1.25 : 1.6))); }
      else if (state === 'inhale') at('inhale', k * INHALE); else if (state === 'fire') { want.breathe = 1; quick = 24; }
      else if (state === 'open') { const e = THREE.MathUtils.smoothstep(k, 0.8, 1); want.dazed = 1 - e; want.idle = e; quick = 12; }
      else if (state === 'dying') at('fall', k * len('fall'));
      else if (F.first && firstT < len(F.first) - 0.05) { at(F.first, firstT); if (F.first === 'drop') quick = 40; }
      else if (state === 'idle' && cue) { cueT += dt; if (LOOPS.includes(cue.n)) want[cue.n] = 1; else { at(cue.n, cueT); quick = 8; if (cueT > len(cue.n) - 0.2) { cue = cue.then ? { n: cue.then } : null; cueT = 0; } } }
      else if (state === 'idle' && F.rest) want[F.rest] = 1;
      else if (!act.walk || !act.run) want.idle = 1;
      else { want.idle = 1 - move; want.walk = move * (1 - run); want.run = move * run; }
      phase = F.float ? (phase + dt / 1.4) % 1 : (phase + dt * Math.min(2.4, speed / (stride[0] + (stride[1] - stride[0]) * run))) % 1;
      for (const n of LOOPS) if (act[n]) act[n].time = !F.float && (n === 'walk' || n === 'run') ? phase * len(n) : t % len(n);
      const ease = 1 - Math.exp(-quick * Math.max(dt, 0)); for (const n in act) { w[n] += ((want[n] || 0) - w[n]) * ease; act[n].setEffectiveWeight(w[n] < 0.002 ? 0 : w[n]); }
      mixer.update(0);
      const a = alpha * (F.see ?? 1), fading = a < 0.999, hot = state === 'inhale' ? k : state === 'fire' ? 1 : state === 'wind' ? k * 0.7 : 0, out = state === 'dying' ? Math.max(0, 1 - k * 2) : 1;
      for (const m of mats) { if (m.userData.eye) m.emissive.copy(EYE).multiplyScalar((0.5 + hot) * out); else m.emissive.copy(FLASH).multiplyScalar(flash * 0.7 + hot * hot * 0.05); if (m.transparent !== fading) { m.transparent = fading; m.needsUpdate = true; } m.opacity = a; }
      if (F.rim) U.uRim.value.copy(rim).multiplyScalar(0.34 + hot * 0.5 + flash * 0.6 + (state === 'dying' ? 0.8 * Math.min(1, k * 3) : 0));
      holder.visible = alpha > 0.01;
      // the eyes burn steadily, flare as it winds up, and go out as it is overcome; the glow beneath breathes
      eyeMat.opacity = Math.min(1, (0.42 + 0.1 * Math.sin(t * 7) + hot * 0.5) * (state === 'open' ? 0.5 : 1)) * out * alpha; const e = 0.10 + 0.07 * hot; eyes.forEach((x) => x.scale.setScalar(e));
      if (auraMat) auraMat.opacity = (0.28 + 0.1 * Math.sin(t * 2.2)) * out * alpha * (1 + 0.6 * hot);
    },
    dispose() { mixer.stopAllAction(); mixer.uncacheRoot(body); mats.forEach((m) => m.dispose()); eyeMat.dispose(); auraMat?.dispose(); auraGeo?.dispose(); },
  };
}
