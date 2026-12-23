// The yatri: a pilgrim the visitor walks through a world. The hero, whose clothes and astras are the player's to choose (hero.js), the saffron sage (models/sage.glb, rigged with Mesh2Motion), or a man or a woman (CC0 animated figures by Quaternius,
// models/man.glb and models/woman.glb), dressed for the road: saffron and cream, barefoot, a small lamp in the
// right hand. Until the figure arrives (or if it cannot be fetched) a pilgrim built from simple shapes walks instead.
// A soft round shadow follows on the ground (the world's own shadow map is drawn once, so it cannot carry a walker).
import * as THREE from 'three';
import { dressHero, attire, keepAttire, RANGED } from './hero.js';

const C = (h) => new THREE.Color(h);
const HEIGHT = 2.55; // the figure's height in world units, as the simple pilgrim stood
const KEY = 'lokdharshan.pilgrim';
export const KINDS = ['hero', 'sage', 'man', 'woman'];
// the hero is the yatri unless the player has chosen otherwise
export const pilgrimKind = () => { try { const k = localStorage.getItem(KEY); return KINDS.includes(k) ? k : 'hero'; } catch { return 'hero'; } };
// the story game's clothes, after the birth's leaning: an ashram's saffron, a city's maroon, a village's earth
const LEAN_CLOTH = { s: '#d4772a', r: '#8e2c48', t: '#6b5a3e' }, GREY = C('#cfcac2');
const saveKind = (k) => { try { localStorage.setItem(KEY, k); } catch { /* the choice lasts this visit only */ } };

// each figure: its file, its clips, the bones the lamp and the bow use, and its new colours
export const FIGURES = {
  // the hero (his height is given: a crown or a topknot must not make him stand smaller)
  hero: { file: 'models/hero.glb', idle: 'idle', walk: 'walk', run: 'run', bow: null, sit: 'meditate', hand: 'hand_r', spine: ['spine', 'chest'], bend: 0.4, tall: 1.71, dressed: true },
  man: { file: 'models/man.glb', idle: 'Man_Idle', walk: 'Man_Walk', run: 'Man_Run', bow: 'Man_Clapping', sit: 'Man_Sitting', hand: 'MiddleHand.R', spine: ['Abdomen'], bend: 0.55,
    colours: { Shirt: '#d4772a', Pants: '#efe5cf', Socks: '#9c6643', Skin: '#9c6643', Hair: '#1d1410' },
    // his eyes and his shoes share one dark colour: below the ankle it becomes bare feet (the mesh's up is +z)
    feet: { material: 'Eyes', below: 0.008, colour: '#9c6643' } },
  // her colours are bands of a small palette image: skin, brows and eyes, hair, blouse, skirt, shoes
  woman: { file: 'models/woman.glb', idle: '|Idle', walk: '|Walking', run: '|Running', bow: null, sit: '|SitIdle', hand: 'RightHand', spine: ['Spine', 'Spine1', 'Spine2'], bend: 0.35,
    bands: [[0, 6, '#a9734d'], [6, 11, '#241c18'], [11, 17, '#1d1410'], [17, 23, '#d4772a'], [23, 28, '#efe5cf'], [28, 32, '#a9734d']] },
  // the saffron sage with his staff and chakra: a sculpted figure rigged with Mesh2Motion's human skeleton, carrying
  // its clips (the source and the rig are in ../lokdharshan-src/models/src, the viewer in tools/rig/). His lamp is
  // the chakra in his right hand; his staff is weighted wholly to his left hand in the file, so it moves as one piece
  sage: { file: 'models/sage.glb', idle: 'Idle_Subtle', walk: 'Walk', run: 'Jog', bow: 'Bow', sit: 'Meditate', hand: 'hand_r', spine: [], bend: 0,
    once: ['bow'], chakra: [-0.396, 0.864, 0.072],
    // his arms keep their sculpted hold on the chakra and the staff: the clips move his legs, body and head only
    // (the template's arms hang where his are raised, and would drag the chakra across his chest)
    still: /clavicle|upperarm|lowerarm|hand|middle_01/ },
};

// each figure's file is fetched and read once, and copied for every yatri that walks as it: a skinned copy
// (SkeletonUtils.clone), so the copy's skin follows its own bones. The clips are shared, the arms already taken out
// of the sage's. A file that failed is tried again next time.
const LOADED = {};
export const fetchFigure = (k) => (LOADED[k] ??= Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/utils/SkeletonUtils.js')])
  .then(([{ GLTFLoader }, SU]) => Promise.all([FIGURES[k].file, ...(FIGURES[k].dressed ? ['models/astras.glb'] : [])].map((f) => new GLTFLoader().loadAsync(f))).then(([g, astras]) => {
    const re = FIGURES[k].still; if (re) g.animations.forEach((a) => { a.tracks = a.tracks.filter((tr) => !re.test(tr.name)); });
    return { g, clone: SU.clone, astras };
  })).catch((err) => { delete LOADED[k]; throw err; }));

// ---- how fast each walking clip carries the figure: its feet's backward speed while they are planted ----
// The clips walk in place, so the ground a cycle covers is read from the feet: sampled over one cycle, the speed of a
// foot in the lowest fifth of its height is the speed the ground must pass beneath it. Worked out once per figure
// (in the file's own units; times the figure's scale, in the world's), so the steps can keep time with the ground and
// the feet never skate. A clip that cannot be measured gets a plain guess.
// Also where in the cycle the first foot comes down (its lowest point, 0..1), so two clips that start their cycles on
// different feet can still be stepped together. Positions are read in the figure's own space, whatever holds it.
export function groundSpeed(scene, clip, feet) {
  const mixer = new THREE.AnimationMixer(scene), a = mixer.clipAction(clip); a.play();
  const N = 90, dt = clip.duration / N, v = new THREE.Vector3(), tracks = feet.map(() => []);
  for (let i = 0; i <= N; i++) { mixer.setTime(i * dt); scene.updateMatrixWorld(true); feet.forEach((b, j) => { scene.worldToLocal(b.getWorldPosition(v)); tracks[j].push([v.y, v.z]); }); }
  mixer.stopAllAction(); mixer.uncacheRoot(scene);
  const speeds = tracks.map((s) => {
    const ys = s.map((p) => p[0]), lo = Math.min(...ys), cut = lo + (Math.max(...ys) - lo) * 0.2, vs = [];
    for (let i = 1; i < s.length; i++) if (s[i][0] < cut && s[i - 1][0] < cut) vs.push(-(s[i][1] - s[i - 1][1]) / dt);
    return vs.length ? vs.reduce((x, y) => x + y, 0) / vs.length : NaN;
  }).filter((x) => x > 0);
  const y0 = tracks[0].map((p) => p[0]), contact = y0.indexOf(Math.min(...y0)) / N;
  return { v: speeds.length ? speeds.reduce((x, y) => x + y, 0) / speeds.length : NaN, contact };
}

// ---- a rudraksha mala, as every sadhu on the road wears: dark seeds on a cord round the neck, a larger guru bead at
// its foot. Built in the world's units at the figure's chest, then hung on its neck bone (attach keeps where it is,
// whatever scale the rig's bones carry), so it moves with the body. One instanced draw. ----
const BEAD = new THREE.SphereGeometry(1, 8, 6);
function wearMala(scene, mine) {
  const neck = []; scene.traverse((o) => { if (o.isBone && /neck/i.test(o.name)) neck.push(o); }); const nb = neck[0]; if (!nb) return null;
  let top = scene; while (top.parent) top = top.parent; top.updateMatrixWorld(true); // (from the yatri's root down)
  const at = nb.getWorldPosition(new THREE.Vector3()), q = scene.getWorldQuaternion(new THREE.Quaternion()), N = 21;
  const mat = new THREE.MeshStandardMaterial({ color: '#5a2e16', roughness: 0.55 }); mine.push(mat);
  const beads = new THREE.InstancedMesh(BEAD, mat, N), m = new THREE.Matrix4(), p = new THREE.Vector3(), s = new THREE.Vector3(), r = new THREE.Quaternion();
  for (let k = 0; k < N; k++) {
    const a = (k / (N - 1)) * 2 - 1, guru = k === (N >> 1); // across the chest, from one collarbone down to the sternum and up to the other
    p.set(a * 0.17, -0.06 - 0.34 * (1 - a * a), 0.09 + 0.05 * (1 - a * a)).applyQuaternion(q).add(at);
    s.setScalar(guru ? 0.034 : 0.022); m.compose(p, r, s); beads.setMatrixAt(k, m);
  }
  beads.castShadow = false; beads.frustumCulled = false; nb.attach(beads);
  return beads;
}

// bones the clips leave alone are set to the pose the mesh was bound in (the file's rest pose for them is the
// template's, not the sculpt's), worked out from the skin's inverse bind matrices
function holdBindPose(scene, re) {
  let mesh = null; scene.traverse((o) => { if (o.isSkinnedMesh && !mesh) mesh = o; });
  if (!mesh) return;
  const sk = mesh.skeleton, bind = sk.boneInverses.map((m) => m.clone().invert()), m = new THREE.Matrix4();
  sk.bones.forEach((b, i) => {
    if (!re.test(b.name)) return;
    const p = sk.bones.indexOf(b.parent); if (p < 0) return;
    m.copy(bind[p]).invert().multiply(bind[i]).decompose(b.position, b.quaternion, b.scale);
  });
}

export function createYatri(own) {
  const mat = (color, rough = 0.8) => own(new THREE.MeshStandardMaterial({ color: C(color), roughness: rough }));
  const skin = mat('#a8714b', 0.65), cloth = mat('#efe5cf'), shawl = mat('#d4772a', 0.7), hair = mat('#231912', 0.9), sole = mat('#5a4030');
  const part = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(own(geo), m); o.position.set(x, y, z); o.castShadow = true; return o; };

  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);

  // ---- the simple pilgrim (shown until the figure has loaded) ----
  // legs hang from pivots at the hips, so a rotation swings the whole leg
  const legs = [-0.13, 0.13].map((x) => {
    const hip = new THREE.Group(); hip.position.set(x, 0.98, 0); body.add(hip);
    hip.add(part(new THREE.CapsuleGeometry(0.085, 0.72, 4, 10), skin, 0, -0.46, 0));
    hip.add(part(new THREE.BoxGeometry(0.14, 0.07, 0.26), sole, 0, -0.93, 0.05));
    return hip;
  });
  // the dhoti over the upper legs, the kurta, and a shawl across the chest
  body.add(part(new THREE.CylinderGeometry(0.24, 0.33, 0.6, 16), cloth, 0, 0.78, 0));
  body.add(part(new THREE.CapsuleGeometry(0.21, 0.42, 4, 14), cloth, 0, 1.33, 0));
  const sash = part(new THREE.TorusGeometry(0.25, 0.055, 6, 20), shawl, 0, 1.38, 0); sash.rotation.set(Math.PI / 2, 0.55, 0); sash.scale.set(1, 0.8, 1); body.add(sash);
  const drape = part(new THREE.BoxGeometry(0.1, 0.5, 0.06), shawl, -0.16, 1.32, -0.2); drape.rotation.z = 0.25; body.add(drape);
  // arms from the shoulders
  const arms = [-0.29, 0.29].map((x) => {
    const sh = new THREE.Group(); sh.position.set(x, 1.6, 0); body.add(sh);
    sh.add(part(new THREE.CapsuleGeometry(0.065, 0.5, 4, 10), cloth, 0, -0.27, 0));
    sh.add(part(new THREE.SphereGeometry(0.07, 10, 8), skin, 0, -0.6, 0));
    return sh;
  });
  // neck, head, hair tied in a knot
  body.add(part(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 10), skin, 0, 1.72, 0));
  body.add(part(new THREE.SphereGeometry(0.135, 18, 14), skin, 0, 1.89, 0.01));
  const cap = part(new THREE.SphereGeometry(0.142, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, 0, 1.9, -0.01); body.add(cap);
  body.add(part(new THREE.SphereGeometry(0.06, 10, 8), hair, 0, 2.04, -0.08));
  // the lamp: a small brass diya in the right hand, its flame added by the world as a glow
  // (the figure faces +z, so its right hand is on the -x side: arms[0])
  const lampHolder = new THREE.Group(); lampHolder.position.set(0, -0.68, 0.06); arms[0].add(lampHolder);
  lampHolder.add(part(new THREE.CylinderGeometry(0.09, 0.05, 0.05, 12), mat('#c9973f', 0.35)));
  const flame = new THREE.Group(); flame.position.y = 0.09; lampHolder.add(flame);

  // a soft shadow beneath the feet
  const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sg = sc.getContext('2d'), gr = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, 64, 64);
  const shadow = new THREE.Mesh(own(new THREE.PlaneGeometry(1.6, 1.6)), own(new THREE.MeshBasicMaterial({ map: own(new THREE.CanvasTexture(sc)), transparent: true, depthWrite: false })));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.04; root.add(shadow);
  const SIMPLE = 1.3; body.scale.setScalar(SIMPLE); shadow.scale.setScalar(SIMPLE);

  // ---- the animated figure ----
  let fig = null, kind = null, want = null, gone = false;
  const v = new THREE.Vector3(), out = { kind: null };
  // what the copies share with the file (its meshes and pictures) is given to the world once, to let go of when it
  // closes; what each copy makes for itself (`mine`: its materials, the man's bare feet, the woman's palette) is let
  // go of as soon as another figure takes its place
  const shared = new Set(), share = (x) => { if (x && !shared.has(x)) { shared.add(x); own(x); } };
  const letGo = (f) => { if (!f) return; f.hero?.dispose(); root.remove(f.holder); f.mixer.stopAllAction(); f.mixer.uncacheRoot(f.mixer.getRoot()); f.mine.forEach((x) => x.dispose()); };
  function dress(scene, F, mine) {
    let band = null; // (the woman's palette, kept so look() can paint her hair and blouse again)
    scene.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.frustumCulled = false; // a skinned figure's bounds do not follow its pose
      share(o.geometry); if (Array.isArray(o.material)) return;
      ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap'].forEach((p) => share(o.material[p]));
      const m = o.material = o.material.clone(); mine.push(m); m.metalness = 0; m.roughness = 0.78;
      if (F.colours?.[m.name]) m.color.set(F.colours[m.name]);
      if (F.feet?.material === m.name) {
        o.geometry = o.geometry.clone(); mine.push(o.geometry);
        const p = o.geometry.attributes.position, col = new Float32Array(p.count * 3), dark = m.color.clone(), bare = C(F.feet.colour);
        for (let i = 0; i < p.count; i++) (p.getZ(i) < F.feet.below ? bare : dark).toArray(col, i * 3);
        o.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); m.vertexColors = true; m.color.set('#ffffff');
      }
      if (F.bands && m.map) {
        const cv = document.createElement('canvas'); cv.width = cv.height = 32; const cx = cv.getContext('2d');
        F.bands.forEach(([a, b, c]) => { cx.fillStyle = c; cx.fillRect(0, a, 32, b - a); });
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
        mine.push(t); m.map = t; band = { cv, t };
      }
    });
    return band;
  }
  function load(k) {
    if (k === kind || k === want) return; want = k;
    const F = FIGURES[k];
    fetchFigure(k).then(({ g, clone, astras }) => {
      if (gone || want !== k) return;
      const scene = clone(g.scene), mine = [], band = F.dressed ? null : dress(scene, F, mine);
      if (F.dressed) for (const s of [scene, astras.scene]) s.traverse((o) => { if (o.isMesh) { share(o.geometry); if (s !== scene) share(o.material); } });
      if (F.still) holdBindPose(scene, F.still);
      // stand it on the ground at the pilgrim's height, facing the way the yatri walks (+z)
      scene.updateMatrixWorld(true); const box = F.tall ? new THREE.Box3(new THREE.Vector3(), new THREE.Vector3(0, F.tall, 0)) : new THREE.Box3().setFromObject(scene), s = HEIGHT / Math.max(0.01, box.max.y - box.min.y);
      const holder = new THREE.Group(); holder.scale.setScalar(s); holder.position.y = -box.min.y * s; holder.add(scene);
      const clip = (n) => n && g.animations.find((a) => a.name.endsWith(n));
      // the ground each gait covers in a second, in world units (measured before the figure's own mixer plays)
      const feet = []; scene.traverse((o) => { if (o.isBone && /foot/i.test(o.name) && !/toe|end/i.test(o.name)) feet.push(o); });
      const measure = (c, guess) => { const m = c && feet.length ? groundSpeed(scene, c, feet) : null, v = m ? m.v * s : NaN;
        return { v: Number.isFinite(v) && v > 0.2 ? v : guess, at: m?.contact || 0 }; };
      const W = measure(clip(F.walk), 1.4), R = measure(clip(F.run), 5);
      const gait = { walk: W.v, run: R.v, at: { walk: W.at, run: R.at } };
      const mixer = new THREE.AnimationMixer(scene);
      const act = {}; for (const n of ['idle', 'walk', 'run', 'bow', 'sit']) { const c = clip(F[n]); if (c) { act[n] = mixer.clipAction(c); act[n].play(); act[n].setEffectiveWeight(n === 'idle' ? 1 : 0); } }
      // the walk and the run are not left to run on their own clocks: their time is set from the ground covered (below)
      if (act.walk) act.walk.timeScale = 0; if (act.run) act.run.timeScale = 0;
      // (the hero has two seats to choose from: hands on the knees, or arms raised in tapas)
      const seats = F.dressed ? { meditate: act.sit, tapas: mixer.clipAction(clip('tapas')) } : null; if (seats) seats.tapas.play().setEffectiveWeight(0);
      const bone = (n) => scene.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(n)); // the loader drops dots from names
      letGo(fig);
      fig = { holder, mixer, act, mine, gait, band, phase: 0, hand: bone(F.hand), spine: F.spine.map(bone).filter(Boolean), bend: F.bend, once: F.once || [], w: { idle: 1, walk: 0, run: 0, bow: 0, sit: 0 } };
      if (F.dressed) { fig.hero = dressHero({ body: scene, holder, clips: g.animations, astraScene: astras.scene, mixer, mine }); fig.seats = seats; lookKey = ''; }
      root.add(holder); body.visible = false; flame.scale.setScalar(1); root.add(lampHolder); lampHolder.scale.setScalar(SIMPLE);
      if (!F.dressed) fig.mala = wearMala(scene, mine);
      // the sage's lamp is the chakra in his hand: its glow rides at the disc's middle, and no diya is shown
      lampHolder.children[0].visible = !F.chakra;
      if (F.chakra && fig.hand) { holder.updateMatrixWorld(true); fig.lampAt = fig.hand.worldToLocal(scene.localToWorld(new THREE.Vector3(...F.chakra))); }
      kind = k; out.kind = k; want = null;
    }).catch((err) => { if (want === k) want = null; console.warn('The pilgrim figure did not load; the simple one walks instead.', err); });
  }
  let phase = 0, amt = 0, grown = 1, lookKey = '', greetT = 0;
  load(pilgrimKind());

  // the story game's look: hair greying from middle age, clothes after the birth's leaning (LEAN_CLOTH), and a child
  // who chose the sage walks as a boy until fourteen (a bearded sadhu of five was a play-test's complaint)
  function look({ age = 30, lean = null } = {}) {
    const chosen = pilgrimKind(), k = chosen === 'sage' && age < 14 ? 'man' : chosen; load(k);
    const grey = THREE.MathUtils.smoothstep(age, 45, 72), robe = LEAN_CLOTH[lean] || null;
    const key = `${kind}|${grey.toFixed(2)}|${robe}`; if (key === lookKey) return; lookKey = key;
    const aged = (h) => C(h).lerp(GREY, grey);
    hair.color.copy(aged('#231912')); shawl.color.set(robe || '#d4772a');
    if (!fig) return;
    if (fig.hero) { fig.hero.age(grey, age); return; }
    const F = FIGURES[kind];
    fig.holder.traverse((o) => { const m = o.material; if (!m || Array.isArray(m)) return;
      if (m.name === 'Hair' && F.colours?.Hair) m.color.copy(aged(F.colours.Hair));
      if (m.name === 'Shirt' && F.colours?.Shirt) m.color.set(robe || F.colours.Shirt); });
    if (fig.band && F.bands) { const cx = fig.band.cv.getContext('2d');
      F.bands.forEach(([a, b, c], i) => { cx.fillStyle = i === 2 ? `#${aged(c).getHexString()}` : i === 3 && robe ? robe : c; cx.fillRect(0, a, 32, b - a); });
      fig.band.t.needsUpdate = true; }
  }
  return Object.assign(out, {
    look,
    root, flame,
    // the story game's ages: a child is drawn smaller (1 = grown). The gait is measured on the grown figure, so the
    // speed is taken back to its scale in update and the feet stay planted at any size.
    // (out.grown is a plain field, kept in step here: Object.assign would copy a getter's value, not the getter)
    grow(s) { s = Math.max(0.4, Math.min(1, +s || 1)); if (Math.abs(s - grown) < 1e-3) return; grown = out.grown = s; root.scale.setScalar(s); },
    grown: 1,
    // change between the man and the woman (remembered for later visits)
    setKind(k) { saveKind(k); load(k); },
    choice: pilgrimKind,
    // ---- the hero's own (hero.js); any other figure answers false, and the game shows the blow in light alone ----
    wear(a) { keepAttire(a); fig?.hero?.wear(a); },
    ranged: () => !!fig?.hero && !!RANGED[fig.hero.held], hero: () => !!fig?.hero,
    blow: (o) => !!fig?.hero && fig.hero.blow(o) !== false,
    // hit: he reels; guard: he covers; kneel: he sinks to his knees, until rise
    react(what) { if (!fig?.hero) return; greetT = 0; if (what === 'rise') fig.hero.rest(); else if (what === 'kneel' || !fig.hero.busy) fig.hero.play(what, what === 'guard' ? { rate: 1.7 } : {}); },
    // joined hands before a devata, once he has come to a stand
    greet() { greetT = 5; },
    dispose() { gone = true; letGo(fig); fig = null; },
    // speed01: 0 standing, 1 walking, 2 running; speed: the same in world units a second, when known
    // bow01: 0 upright, 1 bowed low with joined hands (namaskara)
    // sit01: 0 standing, 1 seated in meditation (the story game's tapas)
    update(dt, speed01, t, bow01 = 0, sit01 = 0, speed = speed01 * 6.5) {
      speed /= grown * (fig?.hero?.legs || 1); // (the ground covered, in the grown figure's own measure)
      if (fig) {
        // The gait follows the ground actually covered, so the feet stay planted (no skating):
        // - slow, the walk; quicker, the run, blended between the two by speed against each clip's own pace (gait);
        // - both cycles share one phase, advanced by the distance walked over the blended stride, so the legs of the
        //   two clips are always at the same point of the step and the blend never shuffles them.
        if (fig.hero && greetT > 0) { greetT -= dt; if (speed < 0.3 && !fig.hero.busy && sit01 < 0.1) { greetT = 0; fig.hero.play('namaste'); } }
        if (fig.seats && sit01 > 0 && fig.w.sit < 0.02) { const s = fig.seats[attire().pose]; if (s !== fig.act.sit) { fig.act.sit.setEffectiveWeight(0); fig.act.sit = s; } }
        const G = fig.gait, k = (x) => 1 - Math.exp(-x * dt); // (eased by rate, the same at any frame rate)
        const move = THREE.MathUtils.smoothstep(speed, 0.12, 0.6);
        const run = fig.act.run ? THREE.MathUtils.smoothstep(speed, G.walk * 1.25, Math.max(G.walk * 1.25 + 0.6, G.run * 0.75)) : 0;
        const bow = fig.act.bow ? bow01 : 0, sit = fig.act.sit ? sit01 : 0, up = (1 - bow) * (1 - sit);
        const goal = { idle: (1 - move) * up, walk: move * (1 - run) * up, run: move * run * up, bow: bow * (1 - sit), sit };
        // what a blow has of the hero's body, the walk gives up
        const left = 1 - (fig.hero ? fig.hero.before(dt, move) : 0);
        // a clip played once (the sage's bow) starts from its beginning each time it is called for
        for (const n of fig.once) if (fig.act[n] && goal[n] > 0.05 && fig.w[n] < 0.02) fig.act[n].time = 0;
        for (const n in fig.act) { fig.w[n] += (goal[n] - fig.w[n]) * k(10); fig.act[n].setEffectiveWeight(fig.w[n] * left); }
        // the stride of one whole cycle, blended as the clips are; past the run's own pace the legs quicken with the
        // ground, up to twice the clip's tempo (beyond that a little glide is kinder than a blur of legs)
        const wr = fig.w.run / Math.max(1e-3, fig.w.walk + fig.w.run) || 0;
        const strideW = G.walk * (fig.act.walk?.getClip().duration || 1), strideR = G.run * (fig.act.run?.getClip().duration || 1);
        const stride = strideW + (strideR - strideW) * wr, tempoMax = 2 / ((fig.act.run || fig.act.walk)?.getClip().duration || 1);
        fig.phase = (fig.phase + Math.min(speed / Math.max(0.1, stride), tempoMax) * dt) % 1;
        // (each clip's own footfall is set at the shared phase, so the first foot comes down together in both)
        for (const n of ['walk', 'run']) if (fig.act[n]) fig.act[n].time = ((fig.phase + G.at[n]) % 1) * fig.act[n].getClip().duration;
        // the bow itself, bent onto the spine after the animation. Last frame's bend is taken off first: the
        // mixer leaves a bone alone when its animated value has not changed, so a bend left on would pile up
        if (fig.bent) for (const b of fig.spine) b.rotateX(-fig.bent);
        fig.mixer.update(dt);
        fig.bent = bow01 * fig.bend;
        if (fig.bent) for (const b of fig.spine) b.rotateX(fig.bent);
        // (an astra in the hero's hand leaves no room for the lamp: only its light goes with him)
        if (fig.hero) { fig.hero.after(dt, { sit: fig.w.sit, run: fig.w.run }); const lit = fig.hero.held === 'none' && fig.w.sit < 0.3 && !fig.hero.busy; lampHolder.children[0].visible = lit; flame.scale.setScalar(lit ? 1 : 0.01); }
        // the lamp rides in the right hand (the sage's glow at the middle of his chakra, so the flame's lift is taken off)
        if (fig.hand) {
          root.updateMatrixWorld(true);
          if (fig.lampAt) { root.worldToLocal(fig.hand.localToWorld(v.copy(fig.lampAt))); lampHolder.position.set(v.x, v.y - flame.position.y * SIMPLE, v.z); }
          else { fig.hand.getWorldPosition(v); root.worldToLocal(v); lampHolder.position.set(v.x, v.y - 0.04, v.z + 0.04); }
        }
        return;
      }
      amt += (Math.min(1, speed01) - amt) * Math.min(1, dt * 8);
      phase += dt * (5.2 + speed01 * 2.6) * (speed01 > 0.05 ? 1 : 0);
      const s = Math.sin(phase) * 0.62 * amt * (speed01 > 1.2 ? 1.25 : 1);
      legs[0].rotation.x = s; legs[1].rotation.x = -s;
      arms[1].rotation.x = -s * 0.75; arms[0].rotation.x = s * 0.3 - 0.35 * amt - 0.25; // the lamp arm swings less, held a little forward
      body.position.y = Math.abs(Math.cos(phase)) * 0.05 * amt + Math.sin(t * 1.6) * 0.008 * (1 - amt);
      body.rotation.x = 0.06 * amt * (speed01 > 1.2 ? 1.6 : 1) + bow01 * 0.75;
      if (bow01 > 0) { arms[0].rotation.x -= bow01 * 0.9; arms[1].rotation.x -= bow01 * 0.9; }
    },
  });
}
