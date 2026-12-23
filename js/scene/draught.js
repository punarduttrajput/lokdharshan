// The animals that draw things, and the bullock cart they draw: the horses of the rath (vehicles.js), the bullocks of
// the village's cart, and of Ekachakra's (js/life/sites.js). The cart is made in Blender (tools/models/blender/cart_kit.py).
import * as THREE from 'three';
import { archIn } from './arch.js';
import { dressCoat } from './coats.js';

const MODEL = {};
const load = (kind) => (MODEL[kind] ??= import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader().loadAsync(`models/animals/${kind}.glb`)).then((g) => {
  dressCoat(g.scene, kind); g.scene.updateMatrixWorld(true); return { g, box: new THREE.Box3().setFromObject(g.scene, true) };
}).catch((e) => { delete MODEL[kind]; throw e; }));

// one animal, h tall, in a group of its own: play(clip) changes its gait, update(dt) moves its legs
export function beast(kind, h, { tint = null, gone = () => false } = {}) {
  const root = new THREE.Group(), out = { root, play, update, dispose };
  let mixer = null, cur = null, want = 'Idle'; const acts = {}, mats = [];
  Promise.all([load(kind), import('three/addons/utils/SkeletonUtils.js')]).then(([{ g, box }, { clone }]) => {
    if (gone()) return;
    const m = clone(g.scene), s = h / Math.max(0.01, box.max.y - box.min.y); m.scale.setScalar(s); m.position.y = -box.min.y * s;
    m.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false;
      if (tint) { o.material = [].concat(o.material).map((q) => { const c = q.clone(); c.onBeforeCompile = q.onBeforeCompile; c.customProgramCacheKey = q.customProgramCacheKey; c.color.lerp(new THREE.Color(tint), 0.75); mats.push(c); return c; }); if (o.material.length === 1) o.material = o.material[0]; } });
    root.add(m); mixer = new THREE.AnimationMixer(m); for (const c of g.animations) acts[c.name.split('|').pop()] = mixer.clipAction(c);
    const w = want; want = null; play(w); mixer.update(Math.random() * 2);
  }).catch((e) => console.warn('A draught animal did not load', kind, e));
  function play(name) { if (want === name) return; want = name; const a = acts[name]; if (!a || a === cur) return; a.reset().fadeIn(0.35).play(); cur?.fadeOut(0.35); cur = a; }
  function update(dt) { mixer?.update(dt); }
  function dispose() { mixer?.stopAllAction(); mats.forEach((m) => m.dispose()); }
  return out;
}

// the bullock cart: its bed under a hooped mat, two wheels that turn, sacks and pots if `laden`, two bullocks if `oxen`.
// It faces +z. roll(metres) turns the wheels; update(dt, moving) walks the bullocks
export const CART = 1.25;
export function bullockCart({ laden = true, oxen = false, gone = () => false, arch = null } = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); body.scale.setScalar(CART); root.add(body);
  const put = arch || ((g, name, simple, o) => archIn(g, name, simple, { ...o, gone }));
  put(body, 'cart_kit', null, { part: 'cart_body' }); if (laden) put(body, 'cart_kit', null, { part: 'cart_load' });
  const wheels = [-1.02, 1.02].map((x) => { const w = new THREE.Group(); w.position.set(x, 0.85, 0); body.add(w); put(w, 'cart_kit', null, { part: 'cart_wheel' }); return w; });
  const team = oxen ? [-0.82, 0.82].map((x) => { const b = beast('bull', 2.35, { tint: '#efe6d6', gone }); b.root.position.set(x * CART, 0, 3.2 * CART); root.add(b.root); return b; }) : [];
  return {
    root, roll(d) { wheels.forEach((w) => { w.rotation.x += d / (0.85 * CART); }); },
    update(dt, moving) { team.forEach((b) => { b.play(moving ? 'Walk' : 'Idle'); b.update(dt); }); },
    dispose() { team.forEach((b) => b.dispose()); },
  };
}
