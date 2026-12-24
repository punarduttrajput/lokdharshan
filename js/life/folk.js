// The people of the story missions (js/life/quest*.js): Savitri (models/savitri.glb, and in other clothes the sick man's
// wife), her husband and the sick man (the hero's own model, models/hero.glb, plainly dressed), Yama on his buffalo
// (models/yama.glb, models/mahisha.glb), and the naga Karkotaka (models/arch/naga_kit.glb). All made in Blender
// (tools/models/blender: savitri_*.py, yama_*.py, mahisha.py, naga_kit.py). Each is its own copy of a file read once.
import * as THREE from 'three';
import { fetchFigure, groundSpeed } from '../scene/yatri.js';
import { loadArch } from '../scene/arch.js';

const TALL = 2.55, METRES = 1.71; // as tall as the yatri, in the world's units; and in the file

// ---- a figure with bones: its clips crossfaded, its materials its own ----
const FILES = {};
const fetchFile = (f) => (FILES[f] ??= Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/utils/SkeletonUtils.js')])
  .then(([{ GLTFLoader }, SU]) => new GLTFLoader().loadAsync(`models/${f}.glb`).then((g) => ({ g, clone: SU.clone }))).catch((e) => { delete FILES[f]; throw e; }));

// Returns { root, ready, mats, act(name, once), update(dt, rate), at(bone, [x, y, z]), fade(alpha), info }; act fades to a clip
// (once: played through, then back to the one before); rate: how fast 'walk' goes; at: a group that moves with a bone, set
// at a place given as the figure stands at rest
function figure(own, load, first, dress) {
  const root = new THREE.Group(), F = { root, mats: [], info: {}, bones: {}, scene: null, clips: [] }; let mixer = null, skin = null, gone = false, want = first, back = null, shown = 1, left = 0; const acts = {}, w = {};
  own({ dispose: () => { gone = true; mixer?.stopAllAction(); } });
  F.ready = load.then(({ g, clone }) => {
    if (gone) return null; const scene = F.scene = clone(g.scene); F.clips = g.animations;
    scene.traverse((o) => { if (o.userData.rigInfo) F.info = JSON.parse(o.userData.rigInfo); if (o.isBone) F.bones[o.name] = o; if (!o.isMesh) return; skin ??= o; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.material = own(o.material.clone()); F.mats.push(o.material); });
    dress?.(scene, F); root.add(scene); mixer = new THREE.AnimationMixer(scene);
    for (const c of g.animations) { acts[c.name] = mixer.clipAction(c); w[c.name] = 0; }
    if (acts[want]) { w[want] = 1; acts[want].play().setEffectiveWeight(1); } mixer.update(Math.random() * 2); return F;
  }).catch((e) => { console.warn('A figure did not load.', e); return null; });
  return Object.assign(F, {
    act(n, once = false) { if (n === want || (back && n === back && !once)) return; if (once) { back = back || want; left = acts[n]?.getClip().duration || 0; if (acts[n]) acts[n].time = 0; } else back = null; want = n; },
    get now() { return want; },
    update(dt, rate = 1) {
      if (!mixer) return; if (back && (left -= dt) < 0.25) { want = back; back = null; }
      const e = 1 - Math.exp(-7 * dt); for (const n in acts) { w[n] += ((n === want ? 1 : 0) - w[n]) * e; if (w[n] > 0.004) { if (!acts[n].isRunning()) acts[n].play(); acts[n].setEffectiveWeight(w[n]); } else if (acts[n].isRunning()) { w[n] = 0; acts[n].stop(); } }
      if (acts.walk) acts.walk.timeScale = rate; mixer.update(dt);
    },
    at(bone, p) { const b = F.bones[bone], G = new THREE.Group(); skin.skeleton.boneInverses[skin.skeleton.bones.indexOf(b)].clone().multiply(new THREE.Matrix4().makeTranslation(...p)).decompose(G.position, G.quaternion, G.scale); b.add(G); return G; },
    // (faded in grains, so that what is behind his arm is never seen through it)
    fade(a) { if (Math.abs(a - shown) < 0.004 && a !== 0 && a !== 1) return; const hash = a < 0.995; if (hash !== shown < 0.995) F.mats.forEach((m) => { m.alphaHash = hash; m.needsUpdate = true; }); shown = a; F.mats.forEach((m) => { m.opacity = a; }); root.visible = a > 0.02; },
  });
}

// kind: 'man' or 'woman'; cloth: [cloth, border]; choli: her blouse. Returns { root, act(name), update(dt, speed) }
// act: 'idle', 'sit', 'plead' (a woman with joined palms), or 'lie' (a man lying on his back)
const PAINT = { man: new THREE.Color('#8a5a3c'), woman: new THREE.Color('#9a6844') }; // (the skin's colour as it is painted in the files)
export function person(own, kind, { cloth = ['#8a4a2a', '#e8dcc2'], choli = '#7a1626', skin = null, beard = false, sage = false } = {}) {
  const man = kind === 'man', tilt = new THREE.Group(), root = new THREE.Group(), s = TALL / METRES; root.add(tilt); let want = 'idle', walk = 1.5, lower = null;
  const piece = (scene, n, on) => { const o = scene.getObjectByName(n); if (o) o.visible = on; return o; };
  const F = figure(own, man ? fetchFigure('hero') : fetchFile('savitri'), 'idle', (scene, f) => {
    if (man) {
      for (const n of ['lower_veer', 'upper_kavach', 'upper_kurta', 'head_mukut', 'head_pagri', 'acc_quiver', 'acc_gold']) piece(scene, n, false);
      for (const n of ['head_jata', 'acc_mala']) piece(scene, n, sage); // (a rishi: his hair matted and knotted, beads round his neck)
      piece(scene, 'acc_beard', beard); lower = { dhoti: piece(scene, 'lower_dhoti', true), veer: piece(scene, 'lower_veer', false) }; scene.traverse((o) => { if (o.isMesh && o.material.name === 'skin_hip') o.visible = false; });
    }
    for (const m of f.mats) { if (sage && /^(beard|hair)$/.test(m.name)) m.color.set('#a9a298'); else if (m.name === 'cloth') m.color.set(cloth[0]); else if (m.name === 'trim') m.color.set(cloth[1]); else if (m.name === 'choli') m.color.set(choli); else if (skin && /^skin/.test(m.name)) { m.color.set(skin); m.color.r /= PAINT[kind].r; m.color.g /= PAINT[kind].g; m.color.b /= PAINT[kind].b; } }
    scene.updateMatrixWorld(true); const feet = [f.bones.foot_l, f.bones.foot_r], c = f.clips.find((a) => a.name === 'walk'); if (c && feet[0]) { const v = groundSpeed(scene, c, feet).v * s; if (v > 0.2) walk = v; }
  });
  F.root.scale.setScalar(s); tilt.add(F.root);
  return {
    root,
    act(n) { want = n; const lie = n === 'lie'; tilt.rotation.x = lie ? -Math.PI / 2 : 0; tilt.position.set(0, lie ? 0.27 : 0, lie ? 1.2 : 0); },
    update(dt, speed = 0) {
      const sit = want === 'sit'; F.act(sit ? (man ? 'meditate' : 'sit') : speed > 0.35 ? 'walk' : want === 'plead' && !man ? 'plead' : 'idle');
      if (lower?.veer) { lower.veer.visible = sit; lower.dhoti.visible = !sit; }
      F.update(want === 'lie' ? dt * 0.4 : dt, Math.min(2.4, speed / walk));
    },
  };
}

// Yama astride Paundraka, his black buffalo. Returns { root, soul (a group in the noose), update(dt, speed, alpha), grant() }:
// speed is the ground covered, in the world's units; the buffalo's steps keep time with it
const ghostly = (scene, f) => f.mats.forEach((m) => { m.userData.fades = 'alphaHash'; }); // (its second shader is made ready: scene/warm.js)
export function yamaRides(own, k = 1.95) {
  const root = new THREE.Group(); root.scale.setScalar(k); const bull = figure(own, fetchFile('mahisha'), 'idle', ghostly), lord = figure(own, fetchFile('yama'), 'halt', ghostly), soul = new THREE.Group(); root.add(bull.root); let on = false;
  Promise.all([bull.ready, lord.ready]).then(([b, y]) => { if (!b || !y) return; b.at('barrel', b.info.seat).add(y.root); y.at('hand_l', y.info.soul).add(soul); on = true; });
  return { root, soul, get here() { return on; }, grant: () => lord.act('grant', true),
    update(dt, speed, alpha) { const go = speed > 0.25; bull.act(go ? 'walk' : 'idle'); lord.act(go ? 'ride' : 'halt'); bull.update(dt, Math.max(0.35, speed / k / (bull.info.stride || 1.28) * 1.1)); lord.update(dt); bull.fade(alpha); lord.fade(alpha); } };
}

// Karkotaka, `tall` high: his coils lie still, the neck and hood sway on them, the tongue flicks. flat: drawn unlit in his own
// colours (what is carried stands right by the yatri's lamp, that would burn it white). head: moves with his neck
const NECK = [0, 0.95, -0.3];
export function serpent(own, tall, flat = false) {
  const root = new THREE.Group(), neck = new THREE.Group(), tongue = new THREE.Group(); let gone = false, t = Math.random() * 9; own({ dispose: () => { gone = true; } });
  root.scale.setScalar(tall / 4.2); neck.position.set(...NECK); tongue.position.set(0, 2.83, 1.08); neck.add(tongue); root.add(neck);
  loadArch('naga_kit').then((gl) => {
    if (gone) return; const plain = flat ? own(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color('#ffffff').multiplyScalar(1.7) })) : null, gold = flat ? own(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color('#e0a848').multiplyScalar(1.1) })) : null, gem = flat ? own(new THREE.MeshBasicMaterial({ color: '#7fd8f0' })) : null;
    for (const [n, to] of [['naga_coil', root], ['naga_neck', neck], ['naga_tongue', tongue]]) { const o = gl.scene.getObjectByName(n)?.clone(true); if (!o) continue; o.position.set(0, 0, 0); o.traverse((m) => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; if (flat) m.material = /^bloom_j/.test(m.material.name) ? gem : /gold|eye|gem/.test(m.material.name) ? gold : plain; }); to.add(o); }
  }).catch((e) => console.warn('The naga did not load.', e));
  return { root, head: neck, update(dt) { t += dt; neck.rotation.set(0.035 * Math.sin(t * 0.9), 0.10 * Math.sin(t * 0.43), 0.045 * Math.sin(t * 0.61)); const u = t % 3.4; tongue.scale.z = u < 0.7 ? 0.25 + 0.75 * Math.abs(Math.sin(u * 13.5)) : 0.02; tongue.rotation.x = u < 0.7 ? 0.22 * Math.sin(u * 27) : 0; } };
}
