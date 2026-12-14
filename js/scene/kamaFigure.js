// Kama as a figure: a sculpted Kama (models/kama.glb), rigged with Mesh2Motion's human skeleton and carrying five of its
// animations. It takes the place of the smoke body of desire (js/scene/ripu.js keeps the embers, the aura and the
// shadow around it): it hovers while it waits, beckons while the yatri stands still, sways to lure them while they
// reach for it, and sinks to its knees as it dissolves into light.
// The model stands 1.8 units tall, feet at y = 0, facing +z. The source, its rig and the tools used are in
// ../lokdharshan-src/models/src (kama_source.glb, kama_rigged.glb) and tools/rig/.
import * as THREE from 'three';

const FILE = 'models/kama.glb';
export const KAMA_HEIGHT = 5.2; // in the figure group's own units (the smoke body's head is at about 5.7)
const LIFT = 0.45; // its feet hang above the ground: it hovers, as the smoke figures do
// (the file also carries Glide, a forward lean for a Kama that chases; nothing here uses it yet)
const CLIP = { wait: 'Levitate_Idle', beckon: 'Greeting', lure: 'Dance_Body_Roll', overcome: 'Kneel' };
const GOLD = new THREE.Color('#ffd77a');

// loaded once; each figure is a clone with its own skeleton
let shared = null;
export function loadKama() {
  shared ??= Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/utils/SkeletonUtils.js')])
    .then(([{ GLTFLoader }, SU]) => new GLTFLoader().loadAsync(FILE).then((g) => ({ g, SU })))
    .then(({ g, SU }) => {
      g.scene.traverse((o) => { if (o.isMesh) { o.material.metalness = 0; o.material.roughness = 0.85; } });
      return { scene: g.scene, clips: g.animations, clone: SU.clone };
    });
  return shared;
}

// one Kama: an object to add to the figure's group, and a pose to call each frame
export function makeKama(S) {
  const root = S.clone(S.scene), mats = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone(); o.material.emissive = new THREE.Color('#000'); mats.push(o.material);
    o.frustumCulled = false; // a skinned mesh's bounds are its bind pose, not where the clip has moved it
  });
  const holder = new THREE.Group(), s = KAMA_HEIGHT / 1.8;
  holder.scale.setScalar(s); holder.position.y = LIFT; holder.add(root);
  const mixer = new THREE.AnimationMixer(root), acts = {};
  for (const [k, name] of Object.entries(CLIP)) {
    const c = S.clips.find((x) => x.name === name); if (!c) continue;
    const a = mixer.clipAction(c); acts[k] = a;
    if (k === 'overcome') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
  }
  let now = null;
  const play = (k, fade = 0.45) => {
    if (k === now || !acts[k]) return;
    const next = acts[k].reset().setEffectiveWeight(1).play();
    if (now && acts[now]) acts[now].crossFadeTo(next, fade, false);
    now = k;
  };
  play('wait');
  let fading = false;
  return {
    object: holder,
    // state: the figure's (idle, active, gone); moving: whether the yatri is moving; diss: how far it has dissolved (0–1)
    pose(dt, state, moving, diss = 0) {
      play(state === 'gone' ? 'overcome' : state === 'active' ? (moving ? 'lure' : 'beckon') : 'wait');
      mixer.update(dt);
      // dissolving: it glows gold and fades as the light rises from it
      const f = diss > 0.001;
      if (f !== fading) { fading = f; mats.forEach((m) => { m.transparent = f; m.depthWrite = !f; m.needsUpdate = true; }); }
      mats.forEach((m) => { m.opacity = 1 - THREE.MathUtils.smoothstep(diss, 0.15, 0.85); m.emissive.copy(GOLD).multiplyScalar(diss * 0.9); });
      holder.visible = diss < 0.99;
    },
    dispose() { mixer.stopAllAction(); mixer.uncacheRoot(root); mats.forEach((m) => m.dispose()); },
  };
}
