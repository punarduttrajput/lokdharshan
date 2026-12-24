// Two causes of freezes in the middle of play, kept away. Both come from the same thing: a material's shader is built
// by the graphics driver the first time it is needed in that form, and on a phone that holds the page still.
//   steadyLights: three.js writes the number of lamps into every shader, so a lamp that comes or goes as its place is
//     neared has every shader in the world built again. Here the number never changes: one lamp stands for all the
//     places' own (the cave, the rishi's fire, the burning wood), and goes to the one the yatri is nearest.
//   createWarm: every shader is asked for as soon as its model has arrived, not when it is first looked at, and the
//     driver builds it beside the game. The veil over a world waits for them (lokaWorld.js).
import * as THREE from 'three';

// the lamps found under `scene`, but those marked userData.keep (the yatri's own flame). They are far enough apart
// that no two are ever seen to light one thing. Their own code goes on setting them as before
export function steadyLights(scene) {
  const one = new THREE.PointLight('#ffffff', 0, 30, 1.5), src = [], v = new THREE.Vector3(), best = new THREE.Vector3(); scene.add(one);
  return {
    gather() { scene.traverse((o) => { if (o.isPointLight && o !== one && !o.userData.keep && !src.includes(o)) src.push(o); }); for (const o of src) o.visible = false; },
    update(p) {
      let b = null, bd = Infinity;
      for (const o of src) { let on = o.intensity > 0; for (let q = o.parent; on && q; q = q.parent) on = q.visible; if (!on) continue; o.getWorldPosition(v); const d = v.distanceTo(p) - o.distance; if (d < bd) { bd = d; b = o; best.copy(v); } }
      if (!b) { one.intensity = 0; return; }
      one.position.copy(best); one.color.copy(b.color); one.intensity = b.intensity; one.distance = b.distance; one.decay = b.decay;
    },
  };
}

// target(): what the world is drawn to (the shader for a screen is not the one for a picture that is worked on after)
export function createWarm({ renderer, scene, camera, target = () => null }) {
  const met = new WeakMap(); let queue = [], at = -1e9;
  const build = (list) => { const was = renderer.getRenderTarget(); renderer.setRenderTarget(target()); renderer.compile({ traverse: (f) => list.forEach(f), traverseVisible() {} }, camera, scene); renderer.setRenderTarget(was); };
  const look = () => scene.traverse((o) => { if (o.material && met.get(o) !== o.material) { met.set(o, o.material); queue.push(o); } });
  function some(n) {
    const list = queue.splice(0, n); if (!list.length) return; build(list);
    // a figure that will fade away (monsterFigure.js, folk.js) has a second shader for it: that one too
    for (const how of ['transparent', 'alphaHash']) {
      const f = list.filter((o) => o.material.userData?.fades === how && !o.material[how]); if (!f.length) continue;
      const set = (on) => f.forEach((o) => { o.material[how] = on; o.material.needsUpdate = true; }); set(true); build(f); set(false); build(f);
    }
  }
  return {
    // while the veil is up: everything there is, and are they all built? (true where the browser cannot say)
    ready() { look(); some(1e6); return renderer.info.programs.every((p) => p.isReady()); },
    // in play: what has come since, a few at a time
    update(t) { if (queue.length) some(12); else if (t - at > 1.5) { at = t; look(); } },
  };
}
