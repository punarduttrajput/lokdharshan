// The creatures of Bhurloka, for the story game: cows and a bull by the village, deer and a stag in the meadows,
// horses, nagas on the path, an elephant and a tiger at a distance. They graze, wander, and keep their own lives.
// What the yatri does to them is karma: feeding a cow is seva (the cow is the earth's own form, SB 1.16); striking
// a creature that did no harm is papa, and its naraka is Pranarodha (SB 5.26.24); a naga left to go its way is not.
// Models: Quaternius (CC0) and, for the elephant and tiger, Poly by Google (CC-BY 3.0), via Poly Pizza; credited on About.
import * as THREE from 'three';
import { dressCoat } from '../scene/coats.js';

export const KINDS = {
  cow: { name: 'Cow', sa: 'गौ', file: 'cow', h: 2.2, idle: ['Idle'], walk: 'WalkSlow', run: 'Run', speed: 0.9, tend: true },
  bull: { name: 'Bull', sa: 'वृषभ', file: 'bull', h: 2.5, idle: ['Idle', 'Eating', 'Idle_Headlow'], walk: 'Walk', run: 'Gallop', speed: 1 },
  deer: { name: 'Deer', sa: 'मृग', file: 'deer', h: 1.9, idle: ['Eating', 'Idle', 'Idle_2'], walk: 'Walk', run: 'Gallop', speed: 1.1, shy: 9, flee: 10 },
  stag: { name: 'Stag', sa: 'मृग', file: 'stag', h: 2.4, idle: ['Idle', 'Eating', 'Idle_Headlow'], walk: 'Walk', run: 'Gallop', speed: 1.1, shy: 11, flee: 10 },
  horse: { name: 'Horse', sa: 'अश्व', file: 'horse', h: 2.6, idle: ['Eating', 'Idle', 'Idle_2'], walk: 'Walk', run: 'Gallop', speed: 1.4 },
  snake: { name: 'Naga', sa: 'नाग', file: 'snake', h: 1.8, idle: ['Snake_Idle'], walk: 'Snake_Walk', rear: 'Snake_Attack', speed: 0.6, naga: true },
  elephant: { name: 'Elephant', sa: 'गज', file: 'elephant', h: 4.6, still: true, speed: 0.5 },
  tiger: { name: 'Tiger', sa: 'व्याघ्र', file: 'tiger', h: 1.5, still: true },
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

export function createAnimals({ scene, own, Y, ground, walkable, stations, trail }, { onSight, onHarm, onTend, onSpare, onBite, sfx } = {}) {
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
      return { g, box };
    }));
  }

  // ---- one creature: at its home, its own small life ----
  function add(kind, x, z, extra = {}) {
    const K = KINDS[kind], root = new THREE.Group(); root.visible = false; scene.add(root);
    const a = { kind, K, root, home: new THREE.Vector2(x, z), pos: new THREE.Vector2(x, z), to: null, state: 'rest', t: Math.random() * 4, wait: 2 + Math.random() * 5, heading: Math.random() * 6.28, mixer: null, acts: {}, cur: null, seen: false, hurt: false, spared: false, tended: -1e9, ...extra };
    list.push(a);
    Promise.all([model(kind), SU]).then(([{ g, box }, { clone }]) => {
      if (disposed) return;
      const m = clone(g.scene), s = K.h / Math.max(0.01, box.max.y - box.min.y);
      m.scale.setScalar(s); m.position.y = -box.min.y * s;
      m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      root.add(m); root.visible = true; a.model = m; // (root.visible: it has come; a.model.visible: it is near enough to be drawn)
      if (g.animations.length) {
        a.mixer = new THREE.AnimationMixer(m);
        for (const clip of g.animations) a.acts[clip.name.split('|').pop()] = a.mixer.clipAction(clip);
        play(a, pick(K.idle)); a.mixer.update(Math.random() * 3);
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
  const byId = Object.fromEntries(stations.map((s) => [s.s.id, s]));
  const clear = (x, z, pad = 4) => walkable(x, z) && stations.every((s) => Math.hypot(x - s.x, z - s.z) > (s.yard || s.r || 3) + pad); // (a village's whole yard, its houses in it)
  function near(cx, cz, rMin, rMax, tries = 30) {
    for (let k = 0; k < tries; k++) { const ang = Math.random() * 6.283, r = rMin + Math.random() * (rMax - rMin), x = cx + Math.sin(ang) * r, z = cz + Math.cos(ang) * r; if (clear(x, z)) return [x, z]; }
    return null;
  }
  const along = (frac) => trail[Math.min(trail.length - 1, Math.floor(frac * trail.length))];
  const herd = (kinds, at, rMin, rMax) => { if (!at) return; for (const k of kinds) { const p = near(at[0], at[1], rMin, rMax); if (p) add(k, p[0], p[1]); } };
  const dw = byId.dwellers, vi = byId.vishnu, sh = byId.shiva, ar = byId.arrive;
  herd(['cow', 'cow', 'cow', 'bull'], dw && [dw.x, dw.z], (dw?.yard || dw?.r || 8) + 5, (dw?.yard || dw?.r || 8) + 16);
  herd(['horse', 'horse'], ar && [ar.x, ar.z], (ar?.r || 6) + 10, (ar?.r || 6) + 24);
  // (Nandi himself stands before Shiva's shrine at Kailasa, as part of the world: js/scene/nandi.js)
  herd(['deer', 'deer', 'stag'], along(0.3), 14, 30);
  herd(['deer', 'stag'], along(0.62), 14, 30);
  herd(['snake'], along(0.18), 5, 9); herd(['snake'], along(0.5), 5, 9); herd(['snake'], along(0.8), 5, 9);
  herd(['elephant'], vi && [vi.x, vi.z], (vi?.r || 8) + 18, (vi?.r || 8) + 34);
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
      if (a.K.naga && d < 3.2) { play(a, a.K.rear, 0.1); onBite?.(a); } // a naga struck strikes back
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
      a.t += dt;
      // the shy ones run from a yatri who comes close
      if (K.shy && a.state !== 'flee' && dYat < K.shy) { a.state = 'flee'; a.t = 0; a.away = Math.atan2(a.pos.x - Y.pos.x, a.pos.y - Y.pos.z); play(a, K.run, 0.2); }
      // the naga rears if you come too close, and goes its way if you stand and let it
      if (K.naga) {
        if (dYat < 3.2 && !Y.ride && a.state !== 'rear' && a.state !== 'go') { a.state = 'rear'; a.t = 0; play(a, K.rear, 0.2); sfx?.('hiss', 0.4); }
        if (a.state === 'rear') { a.heading = Math.atan2(Y.pos.x - a.pos.x, Y.pos.z - a.pos.y);
          // pressed upon, it strikes (once in a while: it is warning, not hunting)
          if (dYat < 2.2 && !Y.ride && Y.speed > 0.3 && t - (a.bit || -99) > 4) { a.bit = t; play(a, K.rear, 0.05); onBite?.(a); }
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
      if (near) a.mixer?.update(dt);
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
