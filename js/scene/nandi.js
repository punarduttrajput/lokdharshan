// Nandi, Shiva's bull and the keeper of his door, before the shrine at Kailasa, facing the Lord as he does in every
// Shiva temple. The game's own bull (models/animals/bull.glb, Quaternius, CC0), dressed as a temple Nandi: a white
// coat, gilded horns, a zebu's hump, a garland of marigolds and rudraksha with a brass bell at his throat, and a red
// saddle cloth bordered in gold. Each ornament is fixed to the bone it rests on, so it moves as he breathes and
// lowers his head; he stays where he stands.
import * as THREE from 'three';
import { dressCoat } from './coats.js';

const COAT = { Main: '#efe9dc', Main_Light: '#e2d6bf', Muzzle: '#c8a49a', Hooves: '#4a3b30', Horns: '#d9a93e' };

// the saddle cloth's picture, drawn once: red, a gold border, a band of small gold lozenges, and a hanging fringe
let clothTex = null;
function cloth() {
  if (clothTex) return clothTex;
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#9c1c22'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#e8b84a'; g.lineWidth = 14; g.strokeRect(10, 10, W - 20, H - 20);
  g.lineWidth = 3; g.strokeRect(30, 30, W - 60, H - 60);
  g.fillStyle = '#f0c75a';
  for (let x = 56; x < W - 40; x += 34) for (const y of [60, H - 60]) { g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 9, y); g.lineTo(x, y + 9); g.lineTo(x - 9, y); g.closePath(); g.fill(); }
  g.beginPath(); g.arc(W / 2, H / 2, 34, 0, 6.283); g.fill(); g.fillStyle = '#9c1c22'; g.beginPath(); g.arc(W / 2, H / 2, 22, 0, 6.283); g.fill();
  g.fillStyle = '#f0c75a'; g.beginPath(); g.arc(W / 2, H / 2, 10, 0, 6.283); g.fill();
  clothTex = new THREE.CanvasTexture(c); clothTex.colorSpace = THREE.SRGBColorSpace; clothTex.anisotropy = 4;
  return clothTex;
}

// adds Nandi to `holder` (his feet at its origin, facing its -z, toward the shrine); `anims` gets his breathing;
// `own` keeps what must be disposed with the world. Resolves once he is there
export function addNandi(holder, { own, anims, height = 2.7, alive = () => true }) {
  return Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/utils/SkeletonUtils.js')]).then(async ([{ GLTFLoader }, { clone }]) => {
    const gltf = await new GLTFLoader().loadAsync('models/animals/bull.glb');
    if (!alive()) return;
    const src = gltf.scene; src.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(src, true), s = height / Math.max(0.01, box.max.y - box.min.y);
    const m = clone(src); m.scale.setScalar(s); m.position.y = -box.min.y * s;
    // he faces his own +z: turn him to face the shrine
    m.rotation.y = Math.PI;
    holder.add(m);
    // the coat: each of the model's flat colours re-dyed, a little sheen on the gilded horns
    m.traverse((o) => {
      if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      o.material = mats.map((mt) => { const n = mt.clone(); own(n); if (COAT[mt.name]) n.color.set(COAT[mt.name]); if (mt.name === 'Horns') { n.metalness = 0.6; n.roughness = 0.35; } else if (mt.name.startsWith('Main')) n.roughness = 0.75; return n; });
      if (o.material.length === 1) o.material = o.material[0];
    });
    dressCoat(m, 'nandi'); // (the grain of his coat: coats.js)
    m.traverse((o) => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(own); });
    // a still, breathing pose: the head lowered a little toward the Lord
    let mixer = null;
    if (gltf.animations.length) {
      mixer = new THREE.AnimationMixer(m);
      const clip = gltf.animations.find((a) => /Idle_Headlow/.test(a.name)) || gltf.animations.find((a) => /Idle$/.test(a.name)) || gltf.animations[0];
      const act = mixer.clipAction(clip); act.play(); mixer.update(0.01);
    }
    holder.updateMatrixWorld(true);
    // the bones, and where they stand now (world space): the ornaments are placed by them, then fixed to them
    const bone = (n) => { let b = null; m.traverse((o) => { if (!b && o.isBone && o.name === n) b = o; }); return b; };
    const at = (b) => b.getWorldPosition(new THREE.Vector3());
    const neck = bone('Neck1'), neck2 = bone('Neck2'), torso = bone('Torso'), torso3 = bone('Torso3'), back = bone('Back') || torso;
    if (!neck || !torso || !torso3) return;
    const pN = at(neck), pN2 = neck2 ? at(neck2) : pN.clone(), pT = at(torso), pT3 = at(torso3);
    const fwd = pN.clone().sub(pT).setY(0).normalize(), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3().crossVectors(up, fwd);
    // the body's breadth, measured from the bull as he is drawn; the height of his back where a ray from above meets it
    const bb = new THREE.Box3().setFromObject(m, true), w = Math.min(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
    const ray = new THREE.Raycaster(), meshes = []; m.traverse((o) => { if (o.isMesh) meshes.push(o); });
    const backAt = (p) => { ray.set(new THREE.Vector3(p.x, bb.max.y + 2, p.z), new THREE.Vector3(0, -1, 0)); const hit = ray.intersectObjects(meshes, false)[0]; return hit ? hit.point.y : p.y + height * 0.2; };
    // (each placed in the holder at a world point, turned to look at another, then fixed to its bone where it is)
    const put = (obj, p, look, b) => { obj.position.copy(holder.worldToLocal(p.clone())); holder.add(obj); obj.lookAt(look); obj.updateMatrixWorld(true); b.attach(obj); };
    const M = (o) => { own(o.geometry); own(o.material); o.castShadow = true; return o; };
    // the hump, above the shoulders
    const coat = new THREE.MeshStandardMaterial({ color: COAT.Main, roughness: 0.75 });
    const hump = M(new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), coat));
    const hp = pT3.clone().lerp(pN, 0.3); hp.y = backAt(hp) - height * 0.01;
    hump.scale.set(w * 0.16, height * 0.12, w * 0.24); put(hump, hp, hp.clone().add(fwd), torso3);
    // the garland: a ring of marigolds and rudraksha round the neck, and the bell at the throat
    const ringR = w * 0.3, beads = 40;
    const bead = M(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.6 }), beads));
    const ring = new THREE.Group(), o3 = new THREE.Object3D(), FL = ['#f39a1d', '#ffc233', '#f39a1d', '#5a2e1a'].map((c) => new THREE.Color(c));
    for (let k = 0; k < beads; k++) { const a = (k / beads) * 6.283; o3.position.set(Math.cos(a) * ringR, Math.sin(a) * ringR * 1.15, 0); o3.scale.setScalar(k % 4 === 3 ? ringR * 0.065 : ringR * 0.085); o3.updateMatrix(); bead.setMatrixAt(k, o3.matrix); bead.setColorAt(k, FL[k % 4]); }
    ring.add(bead);
    const bell = M(new THREE.Mesh(new THREE.SphereGeometry(ringR * 0.22, 14, 10), new THREE.MeshStandardMaterial({ color: '#c9962e', metalness: 0.9, roughness: 0.3 })));
    bell.position.set(0, -ringR * 1.15 - ringR * 0.2, 0); ring.add(bell);
    const gp = pN.clone().lerp(pN2, 0.3); put(ring, gp, gp.clone().add(pN2.clone().sub(pN).normalize()), neck);
    // the saddle cloth: a curved sheet draped over the back, from the hump to the haunch
    // (a part of a cylinder, its axis along the body and its arc over the top: built along z, arc centred on +y)
    const R = w * 0.5, len = pT3.distanceTo(pT) * 0.9, sg = new THREE.CylinderGeometry(R, R, len, 24, 1, true, -1.2, 2.4); sg.rotateX(-Math.PI / 2);
    const sheet = M(new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ map: cloth(), roughness: 0.8, side: THREE.DoubleSide })));
    const cp = pT.clone().lerp(pT3, 0.5); cp.y = backAt(cp) + R * 0.0 - R + height * 0.012;
    put(sheet, cp, cp.clone().add(fwd), back);
    if (mixer) { let last = null; anims.push((t) => { if (last !== null) mixer.update(Math.min(0.1, t - last)); last = t; }); }
    void side;
  }).catch((e) => console.warn('Nandi did not come', e));
}
