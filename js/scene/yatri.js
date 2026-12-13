// The yatri: a pilgrim the visitor walks through a world. The saffron sage (models/sage.glb, rigged here), or a man or a woman (CC0 animated figures by Quaternius,
// models/man.glb and models/woman.glb), dressed for the road: saffron and cream, barefoot, a small lamp in the
// right hand. Until the figure arrives (or if it cannot be fetched) a pilgrim built from simple shapes walks instead.
// A soft round shadow follows on the ground (the world's own shadow map is drawn once, so it cannot carry a walker).
import * as THREE from 'three';

const C = (h) => new THREE.Color(h);
const HEIGHT = 2.55; // the figure's height in world units, as the simple pilgrim stood
const KEY = 'lokdharshan.pilgrim';
export const KINDS = ['sage', 'man', 'woman'];
// the saffron sage is the yatri unless the player has chosen otherwise
export const pilgrimKind = () => { try { const k = localStorage.getItem(KEY); return KINDS.includes(k) ? k : 'sage'; } catch { return 'sage'; } };
const saveKind = (k) => { try { localStorage.setItem(KEY, k); } catch { /* the choice lasts this visit only */ } };

// each figure: its file, its clips, the bones the lamp and the bow use, and its new colours
const FIGURES = {
  man: { file: 'models/man.glb', idle: 'Man_Idle', walk: 'Man_Walk', run: 'Man_Run', bow: 'Man_Clapping', sit: 'Man_Sitting', hand: 'MiddleHand.R', spine: ['Abdomen'], bend: 0.55,
    colours: { Shirt: '#d4772a', Pants: '#efe5cf', Socks: '#9c6643', Skin: '#9c6643', Hair: '#1d1410' },
    // his eyes and his shoes share one dark colour: below the ankle it becomes bare feet (the mesh's up is +z)
    feet: { material: 'Eyes', below: 0.008, colour: '#9c6643' } },
  // her colours are bands of a small palette image: skin, brows and eyes, hair, blouse, skirt, shoes
  woman: { file: 'models/woman.glb', idle: '|Idle', walk: '|Walking', run: '|Running', bow: null, sit: '|SitIdle', hand: 'RightHand', spine: ['Spine', 'Spine1', 'Spine2'], bend: 0.35,
    bands: [[0, 6, '#a9734d'], [6, 11, '#241c18'], [11, 17, '#1d1410'], [17, 23, '#d4772a'], [23, 28, '#efe5cf'], [28, 32, '#a9734d']] },
  // the saffron sage with his staff and chakra: a sculpted figure with no skeleton of its own, so one is made for it
  // here (sageRig) and moved by hand, not by clips
  sage: { file: 'models/sage.glb', rig: true },
};

// ---- the sage's skeleton, made when the figure loads ----
// The figure stands 1 unit tall, centred on y = 0, facing +z; his right hand (holding the chakra) is on -x and the
// staff in his left stands in front of him on +x. Every vertex is given to the bones by where it lies: the staff to a
// bone of its own that pivots at the grip, the legs (and the dhoti over them) to thighs and shins that blend across
// the middle, the body above to the hips, chest and head.
const SAGE = { cx: 0.055, hipY: 0, kneeY: -0.24, chestY: 0.18, headY: 0.34, staff: [0.248, 0.111], grip: [0.248, 0.18, 0.111], legX: 0.055, shinX: [-0.035, 0.155] };
const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
function sageRig(mesh) {
  const S = SAGE, geo = mesh.geometry, p = geo.attributes.position, n = p.count;
  const bone = (name, x, y, z, parent) => { const b = new THREE.Bone(); b.name = name; b.position.set(x, y, z); parent?.add(b); return b; };
  // positions are relative to the parent bone
  const root = bone('root', 0, 0, 0);
  const hips = bone('hips', S.cx, S.hipY, -0.01, root);
  const chest = bone('chest', 0, S.chestY - S.hipY, -0.01, hips);
  const head = bone('head', 0, S.headY - S.chestY, 0.01, chest);
  const staff = bone('staff', S.grip[0] - S.cx, S.grip[1] - S.chestY, S.grip[2] + 0.02, chest);
  const thighR = bone('thighR', -S.legX, -0.02, 0.01, hips), thighL = bone('thighL', S.legX, -0.02, 0.01, hips);
  const shinR = bone('shinR', S.shinX[0] - (S.cx - S.legX), S.kneeY + 0.02, 0, thighR), shinL = bone('shinL', S.shinX[1] - (S.cx + S.legX), S.kneeY + 0.02, 0, thighL);
  const bones = [root, hips, chest, head, staff, thighR, thighL, shinR, shinL], I = Object.fromEntries(bones.map((b, i) => [b.name, i]));
  const idx = new Uint16Array(n * 4), wt = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = {};
    const add = (b, v) => { if (v > 1e-4) w[b] = (w[b] || 0) + v; };
    // the staff: a thin pole in front on the left, and the bell and cloth at its head
    const pole = Math.hypot(x - S.staff[0], z - S.staff[1]) < (y < -0.3 ? 0.018 : 0.026) && y < 0.12;
    const top = y > 0.27 && x > 0.215 && z > 0.04;
    if (pole || top) add('staff', 1);
    else if (y < S.hipY + 0.02) {
      // the legs: left or right by x (blending across the middle, where the dhoti hangs between them), thigh or
      // shin by height, and the top of the thighs held by the hips
      const side = smooth(S.cx - 0.05, S.cx + 0.05, x), shin = 1 - smooth(S.kneeY - 0.05, S.kneeY + 0.05, y), h = smooth(-0.1, 0.02, y);
      add('hips', h);
      add('thighL', (1 - h) * (1 - shin) * side); add('thighR', (1 - h) * (1 - shin) * (1 - side));
      add('shinL', (1 - h) * shin * side); add('shinR', (1 - h) * shin * (1 - side));
    } else {
      // the body: hips into chest, chest into head (the arms, the chakra and the bag go with the chest)
      const c = smooth(S.hipY + 0.02, S.chestY, y), hd = smooth(S.headY - 0.03, S.headY + 0.03, y);
      add('hips', 1 - c); add('chest', c * (1 - hd)); add('head', c * hd);
    }
    const e = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = e.reduce((s, [, v]) => s + v, 0) || 1;
    e.forEach(([b, v], k) => { idx[i * 4 + k] = I[b]; wt[i * 4 + k] = v / sum; });
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wt, 4));
  const skinned = new THREE.SkinnedMesh(geo, mesh.material);
  skinned.add(root); skinned.updateMatrixWorld(true); skinned.bind(new THREE.Skeleton(bones));
  const rest = Object.fromEntries(bones.map((b) => [b.name, b.position.clone()]));
  return { mesh: skinned, b: { root, hips, chest, head, staff, thighR, thighL, shinR, shinL }, rest };
}

// the sage's moves, made each frame: a walk (and a run) with knees that lift, breath while standing, a bow from the
// waist, and sitting on the heels (vajrasana) with the staff leant aside
function poseSage(R, st, dt, speed01, t, bow, sit) {
  const { b, rest } = R;
  st.amt += (Math.min(1, speed01) - st.amt) * Math.min(1, dt * 8);
  st.run += ((speed01 > 1.2 ? 1 : 0) - st.run) * Math.min(1, dt * 6);
  st.sit += (sit - st.sit) * Math.min(1, dt * 4); st.bow += (bow - st.bow) * Math.min(1, dt * 6);
  st.phase += dt * (6.2 + speed01 * 2.4) * (speed01 > 0.05 ? 1 : 0);
  const a = st.amt * (1 - st.sit), A = 0.42 + 0.22 * st.run, s = Math.sin(st.phase), c = Math.cos(st.phase), si = st.sit;
  // legs: a stride, the knee bending as each leg swings through; seated, the thighs forward and the shins folded under
  b.thighR.rotation.set(-s * A * a - 1.45 * si, 0, 0); b.thighL.rotation.set(s * A * a - 1.45 * si, 0, 0);
  b.shinR.rotation.x = Math.max(0, -c) * (0.75 + 0.5 * st.run) * a + 0.15 * a + 2.75 * si;
  b.shinL.rotation.x = Math.max(0, c) * (0.75 + 0.5 * st.run) * a + 0.15 * a + 2.75 * si;
  // the body: a bob with each step and a lean into a run; breath when still; lowered onto the heels when seated
  const breath = Math.sin(t * 1.7) * 0.004 * (1 - st.amt);
  b.hips.position.copy(rest.hips); b.hips.position.y += Math.abs(c) * 0.012 * a - 0.4 * si + breath;
  b.hips.rotation.set(0.04 * a + 0.15 * st.run * a + 0.2 * st.bow, s * 0.06 * a, s * 0.025 * a);
  b.chest.rotation.set(0.05 * st.run * a + 0.45 * st.bow - Math.sin(t * 1.7) * 0.01 * (1 - st.amt), -s * 0.1 * a, -s * 0.02 * a);
  b.head.rotation.set(-0.06 * st.run * a + 0.2 * st.bow + 0.06 * si, s * 0.04 * a, 0);
  // the staff swings a little against the stride, and is leant out to his left when he sits
  // (and kept upright as he bows)
  b.staff.rotation.set(-s * 0.08 * a - 0.65 * st.bow, 0, 1.15 * si);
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
  function dress(scene, F) {
    scene.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.frustumCulled = false; // a skinned figure's bounds do not follow its pose
      const m = o.material; m.metalness = 0; m.roughness = 0.78;
      if (F.colours?.[m.name]) m.color.set(F.colours[m.name]);
      if (F.feet?.material === m.name) {
        const p = o.geometry.attributes.position, col = new Float32Array(p.count * 3), dark = m.color.clone(), bare = C(F.feet.colour);
        for (let i = 0; i < p.count; i++) (p.getZ(i) < F.feet.below ? bare : dark).toArray(col, i * 3);
        o.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); m.vertexColors = true; m.color.set('#ffffff');
      }
      if (F.bands && m.map) {
        const cv = document.createElement('canvas'); cv.width = cv.height = 32; const cx = cv.getContext('2d');
        F.bands.forEach(([a, b, c]) => { cx.fillStyle = c; cx.fillRect(0, a, 32, b - a); });
        const t = own(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
        m.map.dispose(); m.map = t;
      }
      own(m); own(o.geometry);
    });
  }
  function load(k) {
    if (k === kind || k === want) return; want = k;
    const F = FIGURES[k];
    import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader().loadAsync(F.file)).then((g) => {
      if (gone || want !== k) return;
      if (F.rig) return rigged(g, k);
      const scene = g.scene; dress(scene, F);
      // stand it on the ground at the pilgrim's height, facing the way the yatri walks (+z)
      scene.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(scene), s = HEIGHT / Math.max(0.01, box.max.y - box.min.y);
      const holder = new THREE.Group(); holder.scale.setScalar(s); holder.position.y = -box.min.y * s; holder.add(scene);
      const mixer = new THREE.AnimationMixer(scene), clip = (n) => n && g.animations.find((a) => a.name.endsWith(n));
      const act = {}; for (const n of ['idle', 'walk', 'run', 'bow', 'sit']) { const c = clip(F[n]); if (c) { act[n] = mixer.clipAction(c); act[n].play(); act[n].setEffectiveWeight(n === 'idle' ? 1 : 0); } }
      const bone = (n) => scene.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(n)); // the loader drops dots from names
      if (fig) { root.remove(fig.holder); fig.mixer?.stopAllAction(); }
      fig = { holder, mixer, act, hand: bone(F.hand), spine: F.spine.map(bone).filter(Boolean), bend: F.bend, w: { idle: 1, walk: 0, run: 0, bow: 0, sit: 0 } };
      root.add(holder); body.visible = false; root.add(lampHolder); lampHolder.children[0].visible = true; lampHolder.scale.setScalar(SIMPLE);
      kind = k; out.kind = k; want = null;
    }).catch((err) => { if (want === k) want = null; console.warn('The pilgrim figure did not load; the simple one walks instead.', err); });
  }
  // the sage: his skeleton made for him, standing on the ground at the pilgrim's height
  function rigged(g, k) {
    let src = null; g.scene.traverse((o) => { if (o.isMesh && !src) src = o; });
    if (!src) throw new Error('no mesh in the figure');
    src.updateWorldMatrix(true, false); src.geometry.applyMatrix4(src.matrixWorld); // (any node transform, baked in)
    const m = src.material; m.metalness = 0; m.roughness = 0.85; own(m); own(src.geometry); if (m.map) own(m.map);
    const R = sageRig(src); R.mesh.castShadow = true; R.mesh.frustumCulled = false;
    const box = new THREE.Box3().setFromBufferAttribute(src.geometry.attributes.position), s = HEIGHT / Math.max(0.01, box.max.y - box.min.y);
    const holder = new THREE.Group(); holder.scale.setScalar(s); holder.position.y = -box.min.y * s; holder.add(R.mesh);
    if (fig) { root.remove(fig.holder); fig.mixer?.stopAllAction(); }
    fig = { holder, R, st: { amt: 0, run: 0, sit: 0, bow: 0, phase: 0 } };
    root.add(holder); body.visible = false;
    // his lamp is the chakra: its glow rides there, and the brass diya is not shown
    R.b.chest.add(lampHolder); lampHolder.children[0].visible = false; lampHolder.scale.setScalar(SIMPLE / s);
    lampHolder.position.set(-0.2 - SAGE.cx, -0.01 - SAGE.chestY, 0.06);
    kind = k; out.kind = k; want = null;
  }
  load(pilgrimKind());

  let phase = 0, amt = 0;
  return Object.assign(out, {
    root, flame,
    // change between the man and the woman (remembered for later visits)
    setKind(k) { saveKind(k); load(k); },
    choice: pilgrimKind,
    dispose() { gone = true; },
    // speed01: 0 standing, 1 walking, 2 running
    // bow01: 0 upright, 1 bowed low with joined hands (namaskara)
    // sit01: 0 standing, 1 seated in meditation (the story game's tapas)
    update(dt, speed01, t, bow01 = 0, sit01 = 0) {
      if (fig?.R) { poseSage(fig.R, fig.st, dt, speed01, t, bow01, sit01); return; }
      if (fig) {
        // blend standing, walking and running by speed; the steps keep time with the ground covered
        const run = THREE.MathUtils.smoothstep(speed01, 1.15, 1.6), move = THREE.MathUtils.smoothstep(speed01, 0.04, 0.3), bow = fig.act.bow ? bow01 : 0, sit = fig.act.sit ? sit01 : 0, up = (1 - bow) * (1 - sit);
        const goal = { idle: (1 - move) * up, walk: move * (1 - run) * up, run: move * run * up, bow: bow * (1 - sit), sit };
        for (const n in fig.act) { fig.w[n] += (goal[n] - fig.w[n]) * Math.min(1, dt * 8); fig.act[n].setEffectiveWeight(fig.w[n]); }
        if (fig.act.walk) fig.act.walk.timeScale = THREE.MathUtils.clamp(speed01, 0.55, 1.4);
        if (fig.act.run) fig.act.run.timeScale = THREE.MathUtils.clamp(speed01 / 2, 0.7, 1.4);
        // the bow itself, bent onto the spine after the animation. Last frame's bend is taken off first: the
        // mixer leaves a bone alone when its animated value has not changed, so a bend left on would pile up
        if (fig.bent) for (const b of fig.spine) b.rotateX(-fig.bent);
        fig.mixer.update(dt);
        fig.bent = bow01 * fig.bend;
        if (fig.bent) for (const b of fig.spine) b.rotateX(fig.bent);
        // the lamp rides in the right hand
        if (fig.hand) { root.updateMatrixWorld(true); fig.hand.getWorldPosition(v); root.worldToLocal(v); lampHolder.position.set(v.x, v.y - 0.04, v.z + 0.04); }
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
