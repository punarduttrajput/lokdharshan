// Nandi, Shiva's bull and the keeper of his door, before the shrine at Kailasa, facing the Lord as he does in every
// Shiva temple. He was made in Blender with the other animals (tools/models/blender/beasts.py nandi): a white zebu with a
// high hump and gilded horns, garlands of marigolds and rudraksha, a brass bell at his throat, and a red saddle cloth
// edged in gold. He breathes, and lowers his head; he stays where he stands.
import * as THREE from 'three';
import { dressCoat } from './coats.js';

// adds Nandi to `holder` (his feet at its origin, facing its -z, toward the shrine); `anims` gets his breathing;
// `own` keeps what must be disposed with the world. Resolves once he is there
export function addNandi(holder, { own, anims, scale = 1.42, alive = () => true }) {
  return import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader().loadAsync('models/animals/nandi.glb')).then((gltf) => {
    const m = gltf.scene, mats = () => m.traverse((o) => { if (o.isMesh) { own(o.geometry); [].concat(o.material).forEach(own); } });
    mats(); if (!alive()) { m.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); [].concat(o.material).forEach((q) => q.dispose()); } }); return; }
    dressCoat(m, 'nandi'); mats(); // (the grain of his coat: coats.js)
    m.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    // he faces his own +z: turned, he faces the shrine
    m.scale.setScalar(scale); m.rotation.y = Math.PI; holder.add(m);
    const mixer = new THREE.AnimationMixer(m), clip = (n) => mixer.clipAction(gltf.animations.find((a) => a.name.split('|').pop() === n));
    const up = clip('Idle').play(), low = clip('Idle_Headlow').play(); mixer.update(0.01);
    // (now and then he bows his head to the Lord, and lifts it again)
    let last = null; anims.push((t) => { const b = Math.max(0, Math.min(1, Math.sin(t * 0.22) * 2 + 0.4)), w = b * b * (3 - 2 * b); up.setEffectiveWeight(1 - w); low.setEffectiveWeight(w); if (last !== null) mixer.update(Math.min(0.1, t - last)); last = t; });
  }).catch((e) => console.warn('Nandi did not come', e));
}
