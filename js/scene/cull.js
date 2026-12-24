// What cannot be seen is not drawn: a thing so small and far that it would be a dot, and a whole place hidden behind a
// hill or behind Meru. The world has hundreds of lamps, pots and flags, each a call to the graphics card, which on a
// laptop's own graphics is what a frame waits for. It is worked out a few places at a time, over about a third of a
// second, and told through the objects' layers: `visible` stays the game's own.
import * as THREE from 'three';

// sight(x, y, z): is the point inside the land? (realWorlds.js); lite: a phone or Graphics: Low, a little stricter
export function createCull({ scene, camera, renderer, sight, lite = false }) {
  const masks = new WeakMap(), info = new WeakMap(); // an object's own layers; a place's box, and when it was measured
  const e = new THREE.Vector3(), c = new THREE.Vector3(), box = new THREE.Box3(), size = new THREE.Vector2();
  const MESH = lite ? 2.6 : 1.8, SPRITE = lite ? 2.2 : 1.6; // pixels across the middle, halved: smaller than this is not drawn
  let queue = [], clock = 0, off = false;
  // the living (people, animals, raiders): their bodies are bent by the graphics card, so three.js cannot tell where they
  // are and draws them all, seen or not. Each is placed here by its own middle, every frame: out of the view, or so far off
  // that it would be a few dots, it is not drawn
  const living = new Map(), frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere(), BODY = lite ? 6 : 4;
  const bodies = (K) => {
    camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const [o, { gone, at }] of living) {
      if (clock - at > 900) { living.delete(o); continue; }
      const a = o.matrixWorld.elements, g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
      const r = Math.min(60, Math.max(2.4, g.boundingSphere.radius * reach(o) * 1.6)); ball.center.set(a[12], a[13] + 0.8, a[14]); ball.radius = r + 1.5;
      show(o, !gone && frustum.intersectsSphere(ball) && (r * K) / Math.max(0.1, ball.center.distanceTo(e)) >= BODY);
    }
  };

  const show = (o, on) => { let m = masks.get(o); if (m === undefined) masks.set(o, m = o.layers.mask); o.layers.mask = on ? m : 0; };
  const reach = (o) => { const a = o.matrixWorld.elements; return Math.sqrt(Math.max(a[0] ** 2 + a[1] ** 2 + a[2] ** 2, a[4] ** 2 + a[5] ** 2 + a[6] ** 2, a[8] ** 2 + a[9] ** 2 + a[10] ** 2)); };
  // how large a thing stands on the screen, in pixels from its middle to its edge
  function pixels(o, K) {
    const a = o.matrixWorld.elements; let r, near = 0; c.set(a[12], a[13], a[14]);
    if (o.isSprite) r = 0.5;
    else {
      const g = o.geometry; if (!g) return 1e9; if (!g.boundingSphere) g.computeBoundingSphere(); r = g.boundingSphere.radius; if (!(r >= 0)) return 1e9;
      // (many of one thing: each is as small as one of them, and the nearest may be anywhere among them)
      if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); c.copy(o.boundingSphere.center).applyMatrix4(o.matrixWorld); near = o.boundingSphere.radius * reach(o); }
      else c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
    }
    return (r * reach(o) * K) / Math.max(0.1, c.distanceTo(e) - near);
  }
  // hidden: every line from the eye to the top of the place (its middle and both its sides) runs into the land
  function hidden(root) {
    if (!sight || !root.isGroup) return false;
    let q = info.get(root); if (!q || clock - q.at > 1200) { box.setFromObject(root); if (box.isEmpty()) return false; info.set(root, q = { at: clock, x: (box.min.x + box.max.x) / 2 - root.position.x, z: (box.min.z + box.max.z) / 2 - root.position.z, top: box.max.y - root.position.y, r: Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2 }); }
    const x = root.position.x + q.x, z = root.position.z + q.z, y = root.position.y + q.top, dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz);
    if (d < q.r + 70 || q.r > 90) return false;
    for (const s of [0, 1, -1]) {
      const tx = x + (-dz / d) * q.r * s, tz = z + (dx / d) * q.r * s; let shut = false;
      for (let k = 1; k < 34 && !shut; k++) { const f = (k / 34) * (1 - q.r / d); shut = sight(e.x + (tx - e.x) * f, e.y + (y - e.y) * f + 1.5, e.z + (tz - e.z) * f); }
      if (!shut) return false;
    }
    return true;
  }
  function place(root, K) {
    if (root.name === 'ground' || root.isLight || root.isCamera) return;
    const gone = hidden(root);
    root.traverse((o) => { if (!(o.isMesh || o.isSprite)) return; if (o.isSkinnedMesh) { living.set(o, { gone, at: clock }); return; } if (!o.frustumCulled) return; show(o, !gone && pixels(o, K) >= (o.isSprite ? SPRITE : MESH)); });
  }
  return {
    // each frame, once the camera has moved
    update() {
      if (off) { off = false; queue = []; } clock++;
      camera.getWorldPosition(e); const K = (renderer.getDrawingBufferSize(size).y / renderer.getPixelRatio()) * camera.projectionMatrix.elements[5] / 2;
      bodies(K);
      if (!queue.length) queue = scene.children.slice();
      const end = performance.now() + 0.7; let n = Math.ceil(scene.children.length / 18);
      while (n-- > 0 && queue.length && performance.now() < end) { const o = queue.pop(); if (o.parent === scene) place(o, K); }
    },
    // everything, for the one drawing of the land's shadows
    all() { off = true; scene.traverse((o) => { if (masks.has(o)) o.layers.mask = masks.get(o); }); },
  };
}
