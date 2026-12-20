// The architecture of the walking worlds, modelled with Sculta (tools/models/*.sculta → models/arch/*.glb; see
// tools/models/build.mjs): the torana, the shrines and temples, the bridge spans, the cave front, the waterfall's
// cliff and the ruins. Each file is fetched once and cloned for every place it stands; a place first draws simple
// shapes, swapped for the model when it comes (and kept if it never does).
import * as THREE from 'three';

const CACHE = {};
export function loadArch(name) {
  return (CACHE[name] ??= import('three/addons/loaders/GLTFLoader.js')
    .then(({ GLTFLoader }) => new GLTFLoader().loadAsync(`models/arch/${name}.glb`))
    .catch((err) => { delete CACHE[name]; throw err; }));
}

// a copy of the model (or of one named part of a kit), its meshes casting and taking shadows, optionally tinted
// (each copy then has its own material, given to `own` to free with the world)
export function archCopy(gltf, { part = null, tint = null, own = (x) => x } = {}) {
  const src = part ? gltf.scene.getObjectByName(part) : gltf.scene; if (!src) return null;
  const m = src.clone(true); m.position.set(0, 0, 0);
  m.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    if (tint) { o.material = own(o.material.clone()); o.material.color.multiply(tint); }
  });
  return m;
}

// put the model into group g in place of `simple` (the shapes drawn meanwhile): places is a list of
// { x, y, z, ry, sx, sy, sz } in g's frame (one copy each); done() is told when it stands, or when it never will
export function archIn(g, name, simple, { places = [{}], tint = null, part = null, own, gone = () => false, done } = {}) {
  return loadArch(name).then((gl) => {
    if (gone()) return;
    for (const p of places) {
      const m = archCopy(gl, { part, tint, own }); if (!m) continue;
      m.position.set(p.x || 0, p.y || 0, p.z || 0); m.rotation.y = p.ry || 0; m.scale.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1);
      g.add(m);
    }
    if (simple) { g.remove(simple); simple.traverse((o) => { if (o.isMesh) o.visible = false; }); }
  }).catch((err) => console.warn(`The ${name} model did not load; the simple one stays.`, err)).finally(() => done?.());
}
