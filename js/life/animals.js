// The creatures of Bhurloka, for the story game: cows and a bull by the village, deer and a stag in the meadows,
// horses, nagas on the path, elephants by the lake and in the forest, a tiger at a distance. They graze, wander, and keep their own lives.
// What the yatri does to them is karma: feeding a cow is seva (the cow is the earth's own form, SB 1.16); striking
// a creature that did no harm is papa, and its naraka is Pranarodha (SB 5.26.24); a naga left to go its way is not.
// Models: made in Blender for the game (tools/models/blender/beasts.py: feet that hold the ground, coats of their own),
// but for the deer and the stag, which are Quaternius's (CC0), via Poly Pizza; credited on About.
import * as THREE from 'three';
import { dressCoat } from '../scene/coats.js';

export const KINDS = {
  cow: { name: 'Cow', sa: 'गौ', file: 'cow', s: 1.23, idle: ['Eating', 'Idle', 'Idle_Headlow', 'Eating'], walk: 'Walk', run: 'Gallop', speed: 0.9, tend: true, coats: ['#ffffff', '#c98f62', '#e9d9c0', '#8f5238'] },
  bull: { name: 'Bull', sa: 'वृषभ', file: 'bull', s: 1.28, idle: ['Idle', 'Eating', 'Idle_Headlow'], walk: 'Walk', run: 'Gallop', speed: 1, coats: ['#b5aeaa'] },
  deer: { name: 'Deer', sa: 'मृग', file: 'deer', h: 1.9, idle: ['Eating', 'Idle', 'Idle_2'], walk: 'Walk', run: 'Gallop', speed: 1.1, shy: 9, flee: 10 },
  stag: { name: 'Stag', sa: 'मृग', file: 'stag', h: 2.4, idle: ['Idle', 'Eating', 'Idle_Headlow'], walk: 'Walk', run: 'Gallop', speed: 1.1, shy: 11, flee: 10 },
  horse: { name: 'Horse', sa: 'अश्व', file: 'horse', s: 1.25, idle: ['Eating', 'Idle', 'Idle_Headlow'], walk: 'Walk', run: 'Gallop', speed: 1.4, coats: ['#8e4c2c', '#ffffff', '#b98a5c'], manes: ['#2a1a14', '#ffffff', '#4a3222'] },
  snake: { name: 'Naga', sa: 'नाग', file: 'snake', s: 1.3, idle: ['Idle'], walk: 'Walk', rear: 'Idle', strike: 'Strike', speed: 0.8, naga: true },
  elephant: { name: 'Elephant', sa: 'गज', file: 'elephant', s: 1.42, idle: ['Eating', 'Idle', 'Eating'], walk: 'Walk', speed: 1.1, flee: 3 },
  tiger: { name: 'Tiger', sa: 'व्याघ्र', file: 'tiger', s: 1.3, idle: ['Idle', 'Idle_Headlow'], walk: 'Walk', run: 'Gallop', speed: 1.2 },
};
// the birds and the fish (scene/wildlife.js moves them; here is only what is told of them)
export const WILD = {
  hamsa: { name: 'Swan', sa: 'हंस' }, mayura: { name: 'Peacock', sa: 'मयूर' }, shuka: { name: 'Parrot', sa: 'शुक' }, sarasa: { name: 'Sarus crane', sa: 'सारस' },
  kapota: { name: 'Dove', sa: 'कपोत' }, shyena: { name: 'Eagle', sa: 'श्येन' }, matsya: { name: 'Fish', sa: 'मत्स्य' }, shishumara: { name: 'Dolphin', sa: 'शिशुमार' },
};
// the first sight of each, with a line from the Puranas
export const LORE = {
  cow: 'Dharma once stood on one leg as a bull, and the Earth wept beside him as a cow (Bhagavata 1.16).',
  bull: 'Nandi, the bull, is Shiva’s mount and the keeper of his door.',
  deer: 'Maricha took the form of a golden deer to draw Rama away (Ramayana 3.42).',
  stag: 'King Bharata loved a fawn so much that he was born a deer himself (Bhagavata 5.8).',
  horse: 'Uchchaihshravas, the white horse, rose from the churned ocean (Bhagavata 8.8).',
  snake: 'The nagas live below the earth, in the worlds of Patala, and Shesha holds the worlds on his hoods.',
  elephant: 'Gajendra, the king of elephants, called on Vishnu from the lake, and was freed (Bhagavata 8.3).',
  hamsa: 'The hamsa carries Brahma, and can drink the milk and leave the water.',
  mayura: 'The peacock carries Kartikeya, and dances when the rain clouds gather.',
  shuka: 'Shuka, who told the Bhagavata to King Parikshit, bears the parrot’s name.',
  sarasa: 'A crane’s cry for its slain mate drew the first verse from Valmiki (Ramayana 1.2).',
  kapota: 'King Shibi gave his own flesh to save a dove that had come to him for shelter.',
  shyena: 'Garuda, king of the birds, carries Vishnu, and brought the amrita down from heaven.',
  matsya: 'Vishnu came to King Satyavrata as a small fish in his cupped hands (Bhagavata 8.24).',
  shishumara: 'The stars are seen as a great dolphin, with Dhruva at the tip of its tail (Bhagavata 5.23).',
  tiger: 'The tiger is the mount of the Goddess, who rides it against the asuras.',
};

export function createAnimals({ scene, own, Y, ground, walkable, stations, trail, real }, { onSight, onHarm, onTend, onSpare, onBite, sfx } = {}) {
  const list = [], loader = import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader());
  const SU = import('three/addons/utils/SkeletonUtils.js');
  const cache = {};
  let disposed = false;
  function model(kind) {
    return (cache[kind] ??= Promise.all([loader, SU]).then(async ([L]) => {
      const g = await L.loadAsync(`models/animals/${KINDS[kind].file}.glb`);
      dressCoat(g.scene, kind); // (fur, markings, scales: js/scene/coats.js)
      g.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(g.scene, true);
      let rig = null; g.scene.traverse((o) => { if (o.userData.rigInfo) rig = JSON.parse(o.userData.rigInfo); }); // (how far one step takes it: animals and feet kept together)
      return { g, box, rig };
    }));
  }

  // ---- one creature: at its home, its own small life ----
  function add(kind, x, z, extra = {}) {
    const K = KINDS[kind], root = new THREE.Group(); root.visible = false; scene.add(root);
    const a = { kind, K, root, home: new THREE.Vector2(x, z), pos: new THREE.Vector2(x, z), to: null, state: 'rest', t: Math.random() * 4, wait: 2 + Math.random() * 5, heading: Math.random() * 6.28, mixer: null, acts: {}, cur: null, seen: false, hurt: false, spared: false, tended: -1e9, ...extra };
    list.push(a);
    Promise.all([model(kind), SU]).then(([{ g, box, rig }, { clone }]) => {
      if (disposed) return;
      const m = clone(g.scene), s = K.s ?? K.h / Math.max(0.01, box.max.y - box.min.y);
      m.scale.setScalar(s); m.position.y = -box.min.y * s;
      m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      const nth = list.filter((q) => q.kind === kind).indexOf(a);
      if (K.coats) m.traverse((o) => { if (!o.isMesh) return; const dye = o.material.name === 'hide' ? K.coats : o.material.name === 'hair' ? K.manes : null; if (!dye) return;
        const q = o.material, c = q.clone(); c.onBeforeCompile = q.onBeforeCompile; c.customProgramCacheKey = q.customProgramCacheKey; c.color.set(dye[nth % dye.length]); own(c); o.material = c; });
      if (rig) a.gait = { walk: K.speed / ((rig.stride / rig.walk) * s), run: Math.min(1.8, (K.flee || K.speed * 4) / ((K.run ? rig.run : rig.stride / rig.walk) * s)) };
      root.add(m); root.visible = true; a.model = m; // (root.visible: it has come; a.model.visible: it is near enough to be drawn)
      if (g.animations.length) {
        a.mixer = new THREE.AnimationMixer(m);
        for (const clip of g.animations) a.acts[clip.name.split('|').pop()] = a.mixer.clipAction(clip);
        play(a, pick(K.idle)); a.mixer.update(Math.random() * 3);
        if (K.strike) { a.acts[K.strike].setLoop(THREE.LoopOnce, 1); a.acts[K.strike].clampWhenFinished = true; a.mixer.addEventListener('finished', () => { a.cur = a.acts[K.strike]; play(a, K.idle[0], 0.15); }); }
      }
    }).catch((e) => console.warn('An animal did not load', kind, e));
    return a;
  }
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function play(a, name, fade = 0.4) {
    const act = a.acts[name]; if (!act || a.cur === act) return;
    act.reset().fadeIn(fade).play(); a.cur?.fadeOut(fade); a.cur = act;
  }

  // ---- where they live: near places that suit them, beside the path, clear of every place's ground ----
  const lake = real?.lake, byId = Object.fromEntries(stations.map((s) => [s.s.id, s]));
  const clear = (x, z, pad = 4) => walkable(x, z) && stations.every((s) => Math.hypot(x - s.x, z - s.z) > (s.yard || s.r || 3) + pad); // (a village's whole yard, its houses in it)
  function near(cx, cz, rMin, rMax, tries = 30) {
    for (let k = 0; k < tries; k++) { const ang = Math.random() * 6.283, r = rMin + Math.random() * (rMax - rMin), x = cx + Math.sin(ang) * r, z = cz + Math.cos(ang) * r; if (clear(x, z)) return [x, z]; }
    return null;
  }
  const along = (frac) => trail[Math.min(trail.length - 1, Math.floor(frac * trail.length))];
  const herd = (kinds, at, rMin, rMax) => { if (!at) return; for (const k of kinds) { const p = near(at[0], at[1], rMin, rMax); if (p) add(k, p[0], p[1]); } };
  const dw = byId.dwellers, sh = byId.shiva, ar = byId.arrive;
  herd(['cow', 'cow', 'cow', 'bull'], dw && [dw.x, dw.z], (dw?.yard || dw?.r || 8) + 5, (dw?.yard || dw?.r || 8) + 16);
  herd(['horse', 'horse'], ar && [ar.x, ar.z], (ar?.r || 6) + 10, (ar?.r || 6) + 24);
  // (Nandi himself stands before Shiva's shrine at Kailasa, as part of the world: js/scene/nandi.js)
  herd(['deer', 'deer', 'stag'], along(0.3), 14, 30);
  herd(['deer', 'stag'], along(0.62), 14, 30);
  herd(['snake'], along(0.18), 5, 9); herd(['snake'], along(0.5), 5, 9); herd(['snake'], along(0.8), 5, 9);
  // (the tusker keeps to the lake, where Gajendra's story finds him; a second walks the forest)
  herd(['elephant'], lake && [lake.x, lake.z], lake?.r + 14, lake?.r + 34); herd(['elephant'], along(0.42), 26, 44);
  herd(['tiger'], along(0.72), 34, 50);

  // ---- the yatri's hand on them: G to feed a cow; a strike that lands on a creature is harm ----
  let prompt = null;
  function nearest(r, test) { let best = null, bd = r; for (const a of list) { if (!a.root.visible || !test(a)) continue; const d = Math.hypot(a.pos.x - Y.pos.x, a.pos.y - Y.pos.z); if (d < bd) { bd = d; best = a; } } return best; }
  function tend(t) {
    const a = nearest(4.5, (x) => x.K.tend); if (!a || t - a.tended < 90) return false;
    a.tended = t; a.state = 'rest'; a.wait = 6; play(a, a.K.idle[0]); onTend?.(a); sfx?.('chime', 0.3); return true;
  }
  // a strike that reached no monster: whatever creature stands in front takes it
  function struck() {
    const fx = Math.sin(Y.heading), fz = Math.cos(Y.heading);
    for (const a of list) {
      if (!a.root.visible) continue;
      const dx = a.pos.x - Y.pos.x, dz = a.pos.y - Y.pos.z, d = Math.hypot(dx, dz);
      if (d > 4.2 || (dx * fx + dz * fz) / (d || 1) < 0.3) continue;
      // it runs, hurt; there is no blood in this game, only the deed
      a.state = 'flee'; a.t = 0; a.away = Math.atan2(dx, dz); a.hurt = true; play(a, a.K.run || a.K.walk, 0.15);
      onHarm?.(a);
      if (a.K.naga && d < 3.2) { play(a, a.K.strike, 0.1); onBite?.(a); } // a naga struck strikes back
      return true;
    }
    return false;
  }

  // beyond this a creature is neither drawn nor animated (it still keeps its little life: where it walks, it walks);
  // the camera stays within 42 of the yatri, so it is never seen to vanish close by (monsters.js hides at 240 too)
  const FAR = 200;
  function update(dt, t, frozen) {
    for (const a of list) {
      if (!a.root.visible) continue;
      const K = a.K, dYat = Math.hypot(a.pos.x - Y.pos.x, a.pos.y - Y.pos.z), near = dYat < FAR;
      if (a.model.visible !== near) a.model.visible = a.model.matrixWorldAutoUpdate = near;
      if (!a.seen && dYat < 16) { a.seen = true; onSight?.(a); }
      if (frozen) { if (near) a.mixer?.update(dt * 0.3); continue; }
      if (a.held) { if (near) { a.root.position.set(a.pos.x, ground(a.pos.x, a.pos.y), a.pos.y); a.root.rotation.y = a.heading; play(a, K.idle[1]); a.mixer?.update(dt * 1.6); } continue; } // (Gajendra, held fast)
      a.t += dt;
      // the shy ones run from a yatri who comes close
      if (K.shy && a.state !== 'flee' && dYat < K.shy) { a.state = 'flee'; a.t = 0; a.away = Math.atan2(a.pos.x - Y.pos.x, a.pos.y - Y.pos.z); play(a, K.run, 0.2); }
      // the naga rears if you come too close, and goes its way if you stand and let it
      if (K.naga) {
        if (dYat < 3.2 && !Y.ride && a.state !== 'rear' && a.state !== 'go') { a.state = 'rear'; a.t = 0; play(a, K.rear, 0.2); sfx?.('hiss', 0.4); }
        if (a.state === 'rear') { a.heading = Math.atan2(Y.pos.x - a.pos.x, Y.pos.z - a.pos.y);
          // pressed upon, it strikes (once in a while: it is warning, not hunting)
          if (dYat < 2.2 && !Y.ride && Y.speed > 0.3 && t - (a.bit || -99) > 4) { a.bit = t; play(a, K.strike, 0.05); onBite?.(a); }
          if (dYat > 4.5) { a.state = 'rest'; a.wait = 2; play(a, K.idle[0]); }
          else if (a.t > 3 && Y.speed < 0.2 && !a.spared && !a.hurt) { a.spared = true; a.state = 'go'; a.t = 0; a.away = a.heading + Math.PI; play(a, K.walk); onSpare?.(a); } }
      }
      if (a.state === 'rest') {
        if (a.t > a.wait && !K.still) {
          const r = 4 + Math.random() * 9, ang = Math.random() * 6.283, x = a.home.x + Math.sin(ang) * r, z = a.home.y + Math.cos(ang) * r;
          if (clear(x, z, 2)) { a.to = new THREE.Vector2(x, z); a.state = 'walk'; a.t = 0; play(a, K.walk); } else a.t = a.wait - 1;
        }
      } else if (a.state === 'walk') {
        const dx = a.to.x - a.pos.x, dz = a.to.y - a.pos.y, l = Math.hypot(dx, dz);
        if (l < 0.3 || a.t > 25) { a.state = 'rest'; a.t = 0; a.wait = 3 + Math.random() * 7; play(a, pick(K.idle)); }
        else { const s = Math.min(l, K.speed * dt), nx = a.pos.x + (dx / l) * s, nz = a.pos.y + (dz / l) * s; if (walkable(nx, nz)) a.pos.set(nx, nz); else a.t = 99; turn(a, Math.atan2(dx, dz), dt); }
      } else if (a.state === 'flee' || a.state === 'go') {
        const sp = a.state === 'go' ? K.speed : K.flee || K.speed * 4, nx = a.pos.x + Math.sin(a.away) * sp * dt, nz = a.pos.y + Math.cos(a.away) * sp * dt;
        if (walkable(nx, nz)) a.pos.set(nx, nz); else a.away += 1.2;
        turn(a, a.away, dt * 2);
        if (a.t > (a.state === 'go' ? 6 : 3.5)) { a.home.copy(a.pos); a.state = 'rest'; a.t = 0; a.wait = 4; play(a, pick(K.idle)); }
      }
      a.root.position.set(a.pos.x, ground(a.pos.x, a.pos.y), a.pos.y); a.root.rotation.y = a.heading;
      // (on a slope it stands along the slope, its feet on the ground before and behind)
      if (near && K.s) { const s = Math.sin(a.heading) * K.s, c = Math.cos(a.heading) * K.s, up = ground(a.pos.x + s, a.pos.y + c) - ground(a.pos.x - s, a.pos.y - c), tip = Math.max(-0.45, Math.min(0.45, -Math.atan2(up, 2 * K.s))); a.root.rotation.order = 'YXZ'; a.root.rotation.x += (tip - a.root.rotation.x) * Math.min(1, dt * 5); }
      if (near) a.mixer?.update(dt * (a.gait ? (a.state === 'walk' || a.state === 'go' ? a.gait.walk : a.state === 'flee' ? a.gait.run : 1) : 1));
    }
    // the prompt to feed a cow
    const cow = !Y.ride && nearest(4.5, (x) => x.K.tend && t - x.tended >= 90);
    if (!!cow !== !!prompt?.on) { prompt?.set(!!cow); }
  }
  function turn(a, want, dt) { let d = want - a.heading; d = Math.atan2(Math.sin(d), Math.cos(d)); a.heading += d * Math.min(1, dt * 4); }

  return {
    list, update, tend, struck,
    bindPrompt(p) { prompt = p; },
    dispose() { disposed = true; list.forEach((a) => { scene.remove(a.root); a.mixer?.stopAllAction(); }); },
  };
}
