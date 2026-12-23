// Kshirasagara, the Ocean of Milk (Bhurloka's southern sea): Vishnu on Ananta Shesha, Lakshmi beside him, Brahma on the
// lotus that rises behind (Bhagavata 3.8), a marble walk all the way round for pradakshina, and a quay where the nauka
// comes in. realWorlds.js builds it as Vishnu's station; vaikuntha.js uses the same throne and lotuses.
// The models are made in Blender: tools/models/blender/kshira_kit.py and kshira_deck.py.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const MILK = 66; // how far the milk reaches from the middle; no monster comes into it (skysea.js)
const DECK = 0.95; // the walk's height over the water
const C = (h) => new THREE.Color(h);

// something solid in a station's frame: the yatri stands on it, or is stopped by it when it is higher than a step
// (top: in the world's own height)
export const solidIn = (platforms, g, lx, lz, ry, hw, hd, top) => { const r = g.rotation.y, a = r + ry;
  platforms.push({ x: g.position.x + lx * Math.cos(r) + lz * Math.sin(r), z: g.position.z - lx * Math.sin(r) + lz * Math.cos(r), c: Math.cos(a), s: Math.sin(a), hw, hd, top }); };

// lotuses open on the water, each place [x, y, z] in g's frame
export function lotuses(g, own, places, { size = 1, color = '#f6b3cc', rnd = Math.random } = {}) {
  if (!places.length) return;
  const petals = []; for (const [n, tilt, s] of [[9, -1.0, 1], [7, -0.5, 0.8]]) for (let k = 0; k < n; k++) { const p = new THREE.SphereGeometry(0.42, 7, 5); p.scale(0.42 * s, s, 0.2); p.translate(0, 0.36 * s, 0); p.rotateX(-tilt); p.rotateY((k / n) * 6.283 + tilt); petals.push(p.toNonIndexed()); }
  const geo = own(mergeGeometries(petals)); petals.forEach((p) => p.dispose());
  const im = own(new THREE.InstancedMesh(geo, own(new THREE.MeshStandardMaterial({ color: C(color), emissive: C(color), emissiveIntensity: 0.12, roughness: 0.5 })), places.length)), o = new THREE.Object3D();
  places.forEach(([x, y, z], i) => { o.position.set(x, y, z); o.rotation.set(0, rnd() * 6.283, 0); o.scale.setScalar(size * (0.8 + rnd() * 0.9)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, C('#ffffff').lerp(C(rnd() < 0.3 ? '#ffe9a8' : '#ffffff'), rnd())); });
  im.receiveShadow = true; im.computeBoundingSphere(); g.add(im);
}

// lotus lamps with a breathing flame, each place { x, y, z } in g's frame
export function lotusLamps(g, { arch, halo, anims }, places, scale = 1) {
  arch(g, 'vaikuntha_kit', null, { part: 'lamp', places: places.map((p) => ({ ...p, sx: scale, sy: scale, sz: scale })) });
  const fl = places.map((p, k) => { const h = halo('#ffc070', 1.9 * scale, 0.7); h.position.set(p.x, p.y + 2.78 * scale, p.z); g.add(h); return [h, k * 1.9]; });
  anims.push((t) => { for (const [h, ph] of fl) h.scale.setScalar(1.9 * scale * (1 + 0.08 * Math.sin(t * 7 + ph) + 0.04 * Math.sin(t * 16 + ph))); });
}

// Ananta with the Lord and Lakshmi on him; g's own y = 0 is where the coils lie. Returns the bed's height
export function throne(g, { arch, halo }, kit, s, { scale = 1, H = 5.4 } = {}) {
  arch(g, 'kshira_kit', null, { part: 'shesha', places: [{ sx: scale, sy: scale, sz: scale }] });
  const bed = 3.62 * scale, stand = (id, x, z, h, delay) => { const q = new THREE.Group(); q.position.set(x * scale, bed, z * scale); g.add(q); kit.statue({ ...s, devata: id }, q, { H: h, delay }); };
  stand('vishnu', -0.75, 0.6, H, 0); stand('lakshmi', 2.15, 1.5, H * 0.74, 0.6);
  const glory = halo('#fff0c4', 17 * scale, 0.3); glory.position.set(0, bed + H * 0.62, -2.2 * scale); g.add(glory);
  return bed;
}

export function kshira(g, kit, s, { WL, own, arch, halo, anims, liquid, platforms, moorings, reefs, low }) {
  const y0 = WL - g.position.y, k = new THREE.Group(); k.position.y = y0; g.add(k); // (k: the frame whose 0 is the water)
  // ---- the milk: a round of white in the blue sea, its edge drawn out in slow arms ----
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d'), img = c.createImageData(512, 512);
  for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) {
    const x = (i - 255.5) / 256, z = (j - 255.5) / 256, r = Math.hypot(x, z), a = Math.atan2(z, x);
    const arm = 0.5 + 0.5 * Math.sin(a * 5 + r * 13), edge = 0.74 + arm * 0.2, q = Math.max(0, Math.min(1, (edge - r) / 0.2));
    const v = 255 * q * q * (3 - 2 * q) * (0.86 + 0.14 * Math.sin(a * 3 + r * 26)), o = (j * 512 + i) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = v; img.data[o + 3] = 255;
  }
  c.putImageData(img, 0, 0); const veil = own(new THREE.CanvasTexture(cv));
  const mat = liquid({ color: C('#fdf8ee'), roughness: 0.3, metalness: 0, transparent: true, depthWrite: false, alphaMap: veil, emissive: C('#aab4cc'), emissiveIntensity: 0.16, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, 0.4);
  mat.normalMap = own(mat.normalMap.clone()); mat.normalMap.repeat.setScalar(11); mat.normalMap.needsUpdate = true;
  const milk = new THREE.Mesh(own(new THREE.CircleGeometry(MILK * 1.06, 72).rotateX(-Math.PI / 2)), mat); milk.position.y = 0.07; milk.receiveShadow = true; k.add(milk);
  anims.push((t) => { milk.rotation.y = t * 0.012; });
  // ---- Ananta, the Lord and Lakshmi; Brahma on the lotus above ----
  const bob = new THREE.Group(); k.add(bob); throne(bob, { arch, halo }, kit, s);
  arch(bob, 'kshira_deck', null, { part: 'nabhi' }); const b = new THREE.Group(); b.position.set(0, 15.1, -7.1); bob.add(b); kit.statue({ ...s, devata: 'brahma' }, b, { H: 4, delay: 1.4 });
  anims.push((t) => { bob.position.y = Math.sin(t * 0.6) * 0.09; });
  // ---- the walk round them and the quay, each with its floor ----
  arch(k, 'kshira_deck', null, { part: 'terrace', places: [{ y: DECK }] });
  const N = 20, top = WL + DECK, solid = (...a) => solidIn(platforms, g, ...a);
  for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832; solid(Math.sin(a) * 12.5, Math.cos(a) * 12.5, a, 2.4, 2.5, top); }
  solid(0, 20.3, 0, 7, 6.8, top); solid(0, 27.4, 0, 7, 0.4, top - 0.3);
  // Garuda and Narada at the head of the quay
  const ped = own(new THREE.CylinderGeometry(1.05, 1.25, 0.8, 24)), pm = own(new THREE.MeshStandardMaterial({ color: C('#efe9df'), roughness: 0.4 }));
  [['garuda', -5, 4.4, 0.9], ['narada', 5, 3.8, 1.1]].forEach(([id, x, H, delay]) => {
    const p = new THREE.Mesh(ped, pm); p.position.set(x, DECK + 0.4, 17.4); p.castShadow = p.receiveShadow = true; k.add(p); solid(x, 17.4, 0, 1, 1, top + 4);
    const h = new THREE.Group(); h.position.set(x, DECK + 0.8, 17.4); k.add(h); kit.statue({ ...s, devata: id }, h, { H, delay }); });
  lotusLamps(k, { arch, halo, anims }, [[-6.4, 26], [6.4, 26], ...[70, 110, 150, 210, 250, 290].map((d) => [Math.sin(d / 57.3) * 14.4, Math.cos(d / 57.3) * 14.4])].map(([x, z]) => ({ x, y: DECK, z })));
  let q = 77; const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
  lotuses(k, own, Array.from({ length: low ? 34 : 80 }, () => { const a = rnd() * 6.283, r = 21 + rnd() * 30; return [Math.sin(a) * r, 0.05, Math.cos(a) * r]; }).filter(([x, , z]) => !(Math.abs(x) < 16 && z > 10)), { size: 1.1, rnd });
  // a nauka waits at the quay, so no one set down here is left here
  const r = g.rotation.y, at = (x, z) => ({ x: g.position.x + x * Math.cos(r) + z * Math.sin(r), z: g.position.z - x * Math.sin(r) + z * Math.cos(r) });
  moorings.push({ kind: 'nauka', ...at(10.6, 23.5), h: r }); reefs.push({ x: g.position.x, z: g.position.z, r: 9, top: WL + 20.5 }); // (top: the viman passes over the lotus, never through them)
  return { look: 5, dist: 24, height: 3, r: 10.1, open: 24, base: y0 + 6 };
}
