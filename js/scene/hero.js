// The hero: a yatri whose clothes and astras can be changed. One skeleton (models/hero.glb, made with Blender and MPFB's
// CC0 body: tools/models/hero/), every garment a separate skinned mesh on it, and the astras (models/astras.glb) held in
// the hands. yatri.js walks him; this module dresses him, puts an astra in his hand and lays his blows over the walk.
import * as THREE from 'three';

export const WARDROBE = { lower: ['dhoti', 'veer'], upper: ['none', 'uttariya', 'kurta', 'kavach'], head: ['shikha', 'jata', 'pagri', 'mukut'], acc: ['janeu', 'mala', 'gold', 'beard'] };
export const WEAPONS = ['none', 'talwar', 'dhanush', 'chakra', 'bhala', 'gada', 'trishul'];
export const RANGED = { dhanush: true, chakra: true };
const BLOW = { none: 'talwar', dhanush: 'dhanush', talwar: 'talwar', gada: 'talwar', bhala: 'bhala', trishul: 'bhala', chakra: 'chakra' };
// in a fight a blow begins near its stroke and goes quicker (from: seconds into the clip; rate)
const QUICK = { dhanush: { from: 1.3, rate: 1.7 }, talwar: { from: 0.38, rate: 1.5 }, bhala: { from: 0.36, rate: 1.4 }, chakra: { from: 0.95, rate: 1.5 } };
const CALM = ['namaste', 'kneel'], COVERS = { kurta: ['skin_torso', 'skin_arm'] };
const ARM = ['clavicle', 'upperarm', 'forearm', 'hand', 'fingers', 'tips', 'thumb'], HAND = ['fingers', 'tips', 'thumb'];
const KEY = 'lokdharshan.attire';
export const PLAIN = { lower: 'dhoti', upper: 'uttariya', head: 'shikha', acc: [], cloth: '#ece0c4', trim: '#c8641e', skin: '#8a5a3c', hold: 'talwar', pose: 'meditate' };
const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d), pick = (v, list, d) => (list.includes(v) ? v : d);
// what the player chose to wear, read back carefully (it is the player's own storage, and may hold anything)
export function attire() {
  let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch { /* the plain clothes */ }
  if (!s || typeof s !== 'object') s = {};
  return { lower: pick(s.lower, WARDROBE.lower, PLAIN.lower), upper: pick(s.upper, WARDROBE.upper, PLAIN.upper), head: pick(s.head, WARDROBE.head, PLAIN.head), acc: Array.isArray(s.acc) ? WARDROBE.acc.filter((a) => s.acc.includes(a)) : [],
    cloth: hex(s.cloth, PLAIN.cloth), trim: hex(s.trim, PLAIN.trim), skin: hex(s.skin, PLAIN.skin), hold: pick(s.hold, WEAPONS, PLAIN.hold), pose: pick(s.pose, ['meditate', 'tapas'], PLAIN.pose) };
}
export const keepAttire = (a) => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* this visit only */ } };

const V = (a) => new THREE.Vector3(...a), sstep = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp, UP = new THREE.Vector3(0, 1, 0);

// body: a skinned copy of the hero's scene, already in `holder`; clips: his animations; astraScene: the astras;
// mixer: the one that walks him; mine: what is made here is put in it, to be let go of with the figure
export function dressHero({ body, holder, clips, astraScene, mixer, mine }) {
  const space = new THREE.Group(); holder.add(space); // (what he holds or looses is worked out in his own space)
  const bones = {}; let info = null, skin = null;
  body.traverse((o) => { if (o.userData.rigInfo) info = JSON.parse(o.userData.rigInfo); if (o.isBone) bones[o.name] = o; if (o.isSkinnedMesh) { skin ??= o; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; } });
  const piece = (n) => body.getObjectByName(n), meshes = (o) => { const r = []; o?.traverse((m) => m.isMesh && r.push(m)); return r; };
  // every piece its own copy of its materials: one can be recoloured, and two yatris never share a colour
  for (const m of meshes(body)) { m.material = m.material.clone(); mine.push(m.material); }
  let worn = attire(), held = 'none', grey = 0, tucked = false, away = false, young = false, child = 0;

  // ---- clothes: what a garment covers is not drawn, so the skin can never come through it ----
  function dress() {
    for (const slot of ['lower', 'upper', 'head']) for (const n of WARDROBE[slot]) { const p = piece(`${slot}_${n}`); if (p) p.visible = (slot === 'lower' && tucked ? 'veer' : worn[slot]) === n; }
    for (const n of WARDROBE.acc) piece(`acc_${n}`).visible = worn.acc.includes(n) && !(young && n === 'beard'); // (no beard on a boy)
    piece('acc_quiver').visible = held === 'dhanush';
    const off = new Set(['skin_hip', ...(COVERS[worn.upper] || [])]); for (const m of meshes(piece('body'))) m.visible = !off.has(m.material.name);
  }
  // the skin is painted medium brown in the vertices, so that is divided out of the colour wanted
  const PAINT = new THREE.Color('#8a5a3c'), GREY = new THREE.Color('#cfcac2'), eyes = meshes(piece('body')).filter((m) => m.material.name === 'eye'), open = eyes[0]?.material, lid = new THREE.MeshStandardMaterial({ roughness: 0.7 }); mine.push(lid);
  const HAIR = {}; for (const m of meshes(body)) if (/^(hair|beard)/.test(m.material.name)) HAIR[m.material.name] ??= m.material.color.clone();
  function paint() {
    const k = new THREE.Color(worn.skin); lid.color.copy(k).multiplyScalar(0.72); k.r /= PAINT.r; k.g /= PAINT.g; k.b /= PAINT.b;
    for (const m of meshes(body)) { const n = m.material.name; if (n.startsWith('skin')) m.material.color.copy(k); else if (n === 'cloth') m.material.color.set(worn.cloth); else if (n === 'trim') m.material.color.set(worn.trim); else if (HAIR[n]) m.material.color.copy(HAIR[n]).lerp(GREY, grey); }
  }

  // ---- the hands: where a shaft lies in each fist, fixed to the hand bones as they were bound ----
  const grips = {};
  for (const s of ['l', 'r']) {
    const g = info.grip[s], y = V(g.y).normalize(), z = V(g.z); z.addScaledVector(y, -z.dot(y)).normalize(); const x = new THREE.Vector3().crossVectors(y, z), b = bones[`hand_${s}`];
    const at = new THREE.Matrix4().makeBasis(x, y, z).setPosition(V(g.at)), inv = skin.skeleton.boneInverses[skin.skeleton.bones.indexOf(b)], G = grips[s] = new THREE.Group();
    inv.clone().multiply(at).decompose(G.position, G.quaternion, G.scale); b.add(G);
  }
  const arms = {}; for (const n of [...WEAPONS.slice(1), 'arrow']) { const o = arms[n] = astraScene.getObjectByName(n).clone(true); o.position.set(0, 0, 0); o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; if (m.morphTargetInfluences) m.morphTargetInfluences = [0]; } }); }
  const cordGeo = new THREE.CylinderGeometry(0.0022, 0.0022, 1, 5), cordMat = new THREE.MeshStandardMaterial({ color: '#efe6d0', roughness: 0.8 }); mine.push(cordGeo, cordMat);
  const cord = [0, 1].map(() => { const m = new THREE.Mesh(cordGeo, cordMat); m.visible = false; m.frustumCulled = false; space.add(m); return m; });
  const arrow = arms.arrow; arrow.visible = false; space.add(arrow);
  const disc = new THREE.Group(), wheel = arms.chakra.clone(true); wheel.position.set(0, 0, 0.115); disc.add(wheel); disc.visible = false; space.add(disc);
  function put(n) { for (const k of WEAPONS.slice(1)) arms[k].removeFromParent(); held = n; if (n !== 'none') grips[n === 'dhanush' ? 'l' : 'r'].add(arms[n]); dress(); }

  // ---- his blows: each clip whole for one who stands, and its upper half to lay over a walk ----
  const act = {}, half = {}, poses = {};
  for (const clip of clips) {
    if (['fist', 'carry', 'carryLow'].includes(clip.name)) { const h = poses[clip.name] = {}; for (const t of clip.tracks) if (t.name.endsWith('.quaternion')) h[t.name.split('.')[0]] = new THREE.Quaternion().fromArray(t.values, 0); continue; }
    if (['idle', 'walk', 'run', 'meditate', 'tapas'].includes(clip.name)) continue;
    const x = act[clip.name] = mixer.clipAction(clip); x.setLoop(THREE.LoopOnce); x.clampWhenFinished = true;
    const up = half[clip.name] = mixer.clipAction(new THREE.AnimationClip(clip.name + '_up', clip.duration, clip.tracks.filter((t) => !/^(pelvis|thigh|shin|foot|toe)/.test(t.name)))); up.setLoop(THREE.LoopOnce); up.clampWhenFinished = true;
  }
  let shot = null, k01 = 0, grasp = 0, ring = 9, spin = 0, bent = 0;
  const saved = new Map(), flying = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), m4 = new THREE.Matrix4();
  function play(name, { from = 0, rate = 1, target = null, hit = null, lent = false, light = false } = {}) {
    if (!act[name]) return false;
    if (shot && shot.name !== name) for (const x of [act[shot.name], half[shot.name]]) x.stop();
    for (const x of [act[name], half[name]]) { x.reset(); x.time = from; x.timeScale = rate; x.play(); x.setEffectiveWeight(0); }
    if (shot?.lent && !lent) put(worn.hold);
    shot = { name, t: from, rate, len: act[name].getClip().duration, target, hit, lent, loosed: light }; return true;
  }
  // one blow with what he holds. quick: in a fight (it lands at once); target(): where it is to go, for an arrow or the
  // chakra; hit(): called as it comes home; bow: for the moment he takes up his bow, whatever he holds (riding: the arrow itself is one of light, js/life/skysea.js)
  function blow({ quick = true, target = null, hit = null, bow = false } = {}) {
    if (bow && held !== 'dhanush') put('dhanush');
    const n = BLOW[held]; return play(n, { ...(quick ? QUICK[n] : {}), ...(bow ? { from: 1.9, light: true } : {}), target, hit, lent: bow && worn.hold !== 'dhanush' });
  }

  // before the mixer: last frame's hold is taken off the arm (the mixer leaves an unchanged bone alone), and the blow's
  // weights are set. Returns how much of the figure the blow has: the walk gives way by so much
  function before(dt, move) {
    for (const [o, q] of saved) o.quaternion.copy(q); saved.clear();
    if (shot) { shot.t += dt * shot.rate; if (shot.t >= shot.len - 0.03 && shot.name !== 'kneel') { const was = shot; shot.over = true; if (k01 < 0.02) { for (const x of [act[was.name], half[was.name]]) x.stop(); if (was.lent) put(worn.hold); shot = null; } } }
    k01 += ((shot && !shot.over ? 1 : 0) - k01) * (1 - Math.exp(-(shot?.over ? 9 : 18) * dt));
    if (!shot) return 0;
    bent = CALM.includes(shot.name) ? 0 : move; // (walking, only his upper half strikes)
    act[shot.name].setEffectiveWeight(k01 * (1 - bent)); half[shot.name].setEffectiveWeight(k01 * bent * 14);
    return k01 * (1 - bent);
  }
  const here = (o, v) => space.worldToLocal(o.localToWorld(v));
  const stretch = (m, p, q) => { m.position.copy(p).add(q).multiplyScalar(0.5); d.copy(q).sub(p); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(UP, d.normalize()); };
  // a child's body: a larger head, a narrower chest, shorter arms and legs, grown out of by sixteen. Every bone is
  // scaled evenly (a bent limb scaled along one side only would shear), and he stands lower by what his legs lost
  const LEG = 0.16, HIP = 0.9, y0 = body.position.y;
  function shape(sit) {
    const s = (o, k) => o && o.scale.setScalar(k), chest = 1 - 0.1 * child;
    s(bones.chest, chest); s(bones.head, (1 + 0.26 * child) / chest);
    for (const e of ['l', 'r']) { s(bones[`thigh_${e}`], 1 - LEG * child); s(bones[`upperarm_${e}`], (1 - 0.1 * child) / chest * 0.98 ** child); }
    body.position.y = y0 - HIP * LEG * child * (1 - sit) * body.scale.y;
  }
  let shaped = false;
  // after the mixer: the arm that carries an astra, the eyes closed in tapas, the bowstring, the arrow, the chakra
  function after(dt, { sit = 0, run = 0 }) {
    if (child > 0 || shaped) { shape(shot?.name === 'kneel' ? Math.max(sit, k01 * 0.5) : sit); shaped = child > 0; }
    const calm = sit > 0.3 || (shot && !shot.over && CALM.includes(shot.name)), tuck = sit > 0.45 || (shot?.name === 'kneel' && k01 > 0.45); if (tuck !== tucked) { tucked = tuck; dress(); }
    for (const m of eyes) m.material = sit > 0.6 ? lid : open;
    const use = held !== 'none' && !calm && !away, S = use && shot && BLOW[held] === shot.name ? shot : null, E = info.events[S?.name] || {};
    if (held !== 'none') arms[held].visible = use;
    grasp = clamp(grasp + (use && !(S && !S.over) && !(shot?.name === 'guard' && !shot.over) ? dt : -dt) / 0.16, 0, 1);
    if (held !== 'none' && grasp > 0) {
      const only = held === 'chakra' || run > 0.4, s = held === 'dhanush' ? 'l' : 'r', pose = poses[only ? 'fist' : held === 'talwar' || held === 'gada' ? 'carryLow' : 'carry'], k = sstep(grasp, 0, 1);
      for (const f of only ? HAND : ARM) { const o = bones[`${f}_${s}`]; saved.set(o, o.quaternion.clone()); o.quaternion.slerp(pose[`${f}_${s}`], k); }
    }
    space.updateWorldMatrix(true, false); body.updateMatrixWorld(true);
    bow(dt, use && held === 'dhanush', S, E); chakra(dt, use && held === 'chakra', S, E); fly(dt);
  }
  function bow(dt, on, S, E) {
    cord.forEach((m) => { m.visible = on; }); arrow.visible = false; if (!on) return;
    const o = arms.dhanush, t0 = o.userData.tip, t1 = o.userData.tipDrawn, t = S ? S.t : -1, pull = t >= E.nock && t < E.loose; ring += dt; let k = 0.10 * Math.exp(-ring * 9) * Math.cos(ring * 60);
    const hand = here(grips.r, c.set(0, 0, 0.012)).clone(), grip = here(o, new THREE.Vector3());
    if (pull) k = clamp((hand.distanceTo(grip) - 0.12) / 0.55, 0, 1);
    o.traverse((m) => { if (m.morphTargetInfluences) m.morphTargetInfluences[0] = k; });
    const tip = (out, s) => here(o, out.set(0, s * THREE.MathUtils.lerp(t0[1], t1[1], k), THREE.MathUtils.lerp(t0[2], t1[2], k)));
    tip(a, 1); tip(b, -1); const mid = a.clone().add(b).multiplyScalar(0.5); if (pull) mid.lerp(hand, sstep(t, E.nock, E.nock + 0.12));
    stretch(cord[0], a, mid); stretch(cord[1], b, mid);
    if (S && t >= E.grab && t < E.loose) {
      arrow.visible = true; const e = sstep(t, E.grab + 0.1, E.nock), dir = d.copy(grip).sub(hand).normalize().clone(), own = new THREE.Vector3(0, 1, 0).transformDirection(grips.r.matrixWorld).negate();
      m4.copy(space.matrixWorld).invert(); own.transformDirection(m4); dir.lerpVectors(own, dir, e).normalize(); arrow.quaternion.setFromUnitVectors(UP, dir); arrow.position.copy(pull ? mid : hand).addScaledVector(dir, -0.35 * (1 - e)); S.from = arrow.position.clone(); S.dir = dir;
    }
    if (S && t >= E.loose && !S.loosed) { S.loosed = true; ring = 0; if (S.from) loose(arrow, S, 46); }
  }
  const lie = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2), was = new THREE.Vector3(), out = new THREE.Vector3();
  function chakra(dt, on, S, E) {
    const free = on && S && S.t >= E.spin - 0.15 && S.t < E.catch; disc.visible = !!free; if (held === 'chakra') arms.chakra.visible = on && !free; if (!free) return;
    const t = S.t, hand = here(grips.r, a.set(0, 0, 0.115)).clone(), up = here(grips.r, b.set(0, 0, 0)).clone().add(c.set(0, 0.26, 0)); spin += dt * (t < E.loose ? 34 * sstep(t, E.spin - 0.15, 1.1) : 46);
    if (t < E.loose) { const w = here(grips.r, c.set(0, 0, 0.17)); up.lerp(w, sstep(t, 1.12, 1.3)); disc.position.copy(hand).lerp(up, sstep(t, E.spin - 0.15, E.spin + 0.25)); was.copy(disc.position); out.set(0, was.y, was.z + 6); }
    else { // out to its mark, and home to his hand
      const u = (t - E.loose) / (E.catch - E.loose), p = S.target?.(); if (p) out.copy(space.worldToLocal(a.copy(p)));
      if (!S.loosed && (u > 0.42 || !S.hit)) { S.loosed = true; S.hit?.(); }
      const go = Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.8; disc.position.copy(was).lerp(hand, sstep(u, 0.4, 1)).lerp(out, go); disc.position.x -= 0.5 * Math.sin(2 * Math.PI * u) * (1 - u * 0.5); }
    disc.quaternion.copy(lie); wheel.rotation.x = spin; wheel.position.set(0, 0, 0.115).applyAxisAngle(d.set(1, 0, 0), spin);
  }
  // an arrow in the world, seeking its mark if it has one
  function loose(from, S, speed) {
    const o = from.clone(true), top = holder.parent?.parent || holder; o.visible = true; top.add(o); o.position.copy(top.worldToLocal(space.localToWorld(a.copy(S.from)))); const s = holder.getWorldScale(b).x; o.scale.setScalar(s);
    const v = S.dir.clone().transformDirection(space.matrixWorld); flying.push({ o, v: v.multiplyScalar(speed), t: 0, target: S.target, hit: S.hit, speed });
  }
  function fly(dt) {
    for (let i = flying.length - 1; i >= 0; i--) {
      const f = flying[i], p = f.target?.(); f.t += dt; let end = f.t > 1.6;
      if (p) { a.copy(p).sub(f.o.position); const l = a.length(); if (l < f.speed * dt + 0.8) { end = true; f.hit?.(); } else f.v.copy(a).multiplyScalar(f.speed / l); } else f.v.y -= 4 * dt;
      f.o.position.addScaledVector(f.v, dt); f.o.quaternion.setFromUnitVectors(UP, d.copy(f.v).normalize()); if (end) { f.o.removeFromParent(); flying.splice(i, 1); }
    }
  }
  put(worn.hold); paint();
  return {
    before, after, play, blow, get held() { return worn.hold; }, get armed() { return held !== 'none' && !away && arms[held].visible; }, get busy() { return !!shot && !shot.over; },
    rest() { if (shot) shot.over = true; }, // (a kneel is held until this)
    wear(w) { worn = w; if (!shot?.lent) put(w.hold); else dress(); paint(); },
    // the hair greys; a boy has no beard, and holds no weapon until the sacred thread, at eight
    // (legs: how long they are now, of a grown man's: the gait is measured by them)
    get legs() { return 1 - LEG * child; },
    age(g, years = 30) { { const a = clamp((years - 5) / 11, 0, 1); child = 1 - a * a * (3 - 2 * a); } if (Math.abs(g - grey) > 0.01) { grey = g; paint(); } away = years < 8; if (young !== years < 14) { young = !young; dress(); } },
    dispose() { flying.forEach((f) => f.o.removeFromParent()); flying.length = 0; },
  };
}
