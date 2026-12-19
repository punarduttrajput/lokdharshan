// The rakshasa as a figure: a sculpted, horned rakshasa (models/rakshasa.glb) that comes with no skeleton, so one is
// made for it here when it loads, and it is moved by hand as monsters.js asks: a prowl and a run while it hunts, its
// fists raised over its head as it winds up, brought down as it lunges, a stagger while it is open to a blow, breath
// when still. Struck, it flashes; overcome, it fades as the smoke figure dissolves into light around it.
// The model stands 1 unit tall, centred on y = 0, facing +z, arms hanging out from the shoulders (an A pose).
import * as THREE from 'three';

const FILE = 'models/rakshasa.glb';
export const HEIGHT = 4.4; // in the monster group's own units (the group is scaled by the kind's scale)
const J = {
  hips: [0, -0.1, 0], chest: [0, 0.12, -0.01], head: [0, 0.35, 0],
  shoulder: [0.16, 0.27, -0.01], elbow: [0.245, 0.12, 0.02], wrist: [0.28, 0.02, 0.05], tip: [0.3, -0.1, 0.06],
  hip: [0.08, -0.12, 0], knee: [0.1, -0.33, 0], ankle: [0.17, -0.44, 0],
};
const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
const V = (a) => new THREE.Vector3(...a);
// distance from p to the segment a–b, and how far along it (0 at a, 1 at b)
function seg(p, a, b) {
  const ab = b.clone().sub(a), t = THREE.MathUtils.clamp(p.clone().sub(a).dot(ab) / ab.lengthSq(), 0, 1);
  return { d: p.distanceTo(a.clone().addScaledVector(ab, t)), t };
}

// the weights, worked out once for the shared geometry: each vertex to at most four bones, by where it lies
const NAMES = ['root', 'hips', 'chest', 'head', 'armL', 'foreL', 'armR', 'foreR', 'thighL', 'shinL', 'thighR', 'shinR'];
function weigh(geo) {
  const p = geo.attributes.position, n = p.count, I = Object.fromEntries(NAMES.map((b, i) => [b, i]));
  const idx = new Uint16Array(n * 4), wt = new Float32Array(n * 4), v = new THREE.Vector3();
  const arm = (s) => ['shoulder', 'elbow', 'wrist', 'tip'].map((k) => V([J[k][0] * s, J[k][1], J[k][2]]));
  const arms = { L: arm(1), R: arm(-1) };
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(p, i); const { x, y } = v, ax = Math.abs(x), side = x > 0 ? 'L' : 'R', w = {};
    const add = (b, k) => { if (k > 1e-4) w[b] = (w[b] || 0) + k; };
    // the arm: near the line from shoulder to fingertips, and out beyond the body (the belt of skulls is not the hand)
    const [S, E, W, T] = arms[side], up = seg(v, S, E), lo = seg(v, E, T);
    // (the belt reaches 0.17 from the middle; the arm's inner edge is just beyond it)
    const out = y > 0.16 ? smooth(0.12, 0.2, ax) : smooth(0.168, 0.178, ax);
    // (below the shoulders, nothing but an arm reaches out past 0.2)
    const onArm = y > -0.13 && y < 0.33 && (Math.min(up.d, lo.d) < 0.075 || (ax > 0.2 && y < 0.16)) ? out : 0;
    let body = 1 - onArm;
    if (onArm) {
      // upper arm into forearm round the elbow; at the shoulder, part of the chest
      const fore = up.d < lo.d ? smooth(0.75, 1, up.t) * 0.5 : 0.5 + 0.5 * smooth(0, 0.25, lo.t), sh = up.d < lo.d ? 1 - smooth(0, 0.3, up.t) : 0;
      add('chest', onArm * sh * 0.6); add('arm' + side, onArm * (1 - sh * 0.6) * (1 - fore)); add('fore' + side, onArm * (1 - sh * 0.6) * fore);
    }
    if (body > 0) {
      if (y < J.hips[1] + 0.02) {
        // the legs, blending across the middle where the loincloth hangs between them; the top held by the hips
        const s = smooth(-0.04, 0.04, x), shin = 1 - smooth(J.knee[1] - 0.04, J.knee[1] + 0.04, y), h = smooth(-0.2, -0.08, y);
        add('hips', body * h);
        add('thighL', body * (1 - h) * (1 - shin) * s); add('thighR', body * (1 - h) * (1 - shin) * (1 - s));
        add('shinL', body * (1 - h) * shin * s); add('shinR', body * (1 - h) * shin * (1 - s));
      } else {
        const c = smooth(J.hips[1] + 0.02, J.chest[1], y), hd = smooth(J.head[1] - 0.03, J.head[1] + 0.04, y);
        add('hips', body * (1 - c)); add('chest', body * c * (1 - hd)); add('head', body * c * hd);
      }
    }
    const e = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = e.reduce((s, [, k]) => s + k, 0) || 1;
    e.forEach(([b, k], q) => { idx[i * 4 + q] = I[b]; wt[i * 4 + q] = k / sum; });
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wt, 4));
}

// loaded once, shared by every rakshasa (and by Baka)
let shared = null;
export function loadRakshasa() {
  shared ??= import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader().loadAsync(FILE)).then((g) => {
    let src = null; g.scene.traverse((o) => { if (o.isMesh && !src) src = o; });
    src.updateWorldMatrix(true, false); const geo = src.geometry.clone().applyMatrix4(src.matrixWorld);
    geo.computeBoundingBox(); const box = geo.boundingBox;
    weigh(geo);
    const m = src.material; m.metalness = 0; m.roughness = 0.9;
    return { geo, mat: m, minY: box.min.y, size: box.max.y - box.min.y };
  });
  return shared;
}

// a soft ember glow, drawn once and shared by every rakshasa's eyes and the glow at its feet
let EMBER = null;
function emberTexture() {
  if (EMBER) return EMBER;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  EMBER = new THREE.CanvasTexture(c); return EMBER;
}

// one rakshasa: its own skeleton and material over the shared geometry
export function makeRakshasa(S, tint) {
  const bone = (name, at, parent, from) => { const b = new THREE.Bone(); b.name = name; b.position.set(at[0] - (from?.[0] || 0), at[1] - (from?.[1] || 0), at[2] - (from?.[2] || 0)); parent?.add(b); return b; };
  const L = (k) => J[k], R = (k) => [-J[k][0], J[k][1], J[k][2]];
  const root = bone('root', [0, 0, 0]);
  const hips = bone('hips', J.hips, root), chest = bone('chest', J.chest, hips, J.hips), head = bone('head', J.head, chest, J.chest);
  const armL = bone('armL', L('shoulder'), chest, J.chest), foreL = bone('foreL', L('elbow'), armL, L('shoulder'));
  const armR = bone('armR', R('shoulder'), chest, J.chest), foreR = bone('foreR', R('elbow'), armR, R('shoulder'));
  const thighL = bone('thighL', L('hip'), hips, J.hips), shinL = bone('shinL', L('knee'), thighL, L('hip'));
  const thighR = bone('thighR', R('hip'), hips, J.hips), shinR = bone('shinR', R('knee'), thighR, R('hip'));
  const bones = [root, hips, chest, head, armL, foreL, armR, foreR, thighL, shinL, thighR, shinR];
  const mat = S.mat.clone(); mat.emissive = new THREE.Color('#000'); if (tint) mat.color.set(tint);
  const mesh = new THREE.SkinnedMesh(S.geo, mat); mesh.add(root); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow = true; mesh.frustumCulled = false;
  const s = HEIGHT / S.size, holder = new THREE.Group(); holder.scale.setScalar(s); holder.position.y = -S.minY * s; holder.add(mesh);
  const b = { hips, chest, head, armL, foreL, armR, foreR, thighL, shinL, thighR, shinR }, rest = hips.position.clone();
  // Its look, from the texts (Valmiki Ramayana; the Puranas): eyes that burn like embers, strength that grows with
  // the night. The eyes ride on the head bone (they flare as it winds up a blow), and a smouldering red glow lies on
  // the ground beneath it, so it reads at a distance and at night. Two sprites and a plane: three draws
  const glowT = emberTexture(), U = S.size;
  const eyeMat = new THREE.SpriteMaterial({ map: glowT, color: tint ? new THREE.Color(tint).lerp(new THREE.Color('#ffd27a'), 0.5) : new THREE.Color('#ffb03a'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const eyes = [-1, 1].map((sx) => { const e = new THREE.Sprite(eyeMat); e.position.set(sx * 0.03 * U, 0.062 * U, 0.095 * U); /* (on the face, just before it, so the head never hides them) */ e.scale.setScalar(0.07 * U); head.add(e); return e; });
  const auraMat = new THREE.MeshBasicMaterial({ map: glowT, color: '#ff3b1a', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
  const auraGeo = new THREE.PlaneGeometry(0.9 * U, 0.9 * U), aura = new THREE.Mesh(auraGeo, auraMat); aura.rotation.x = -Math.PI / 2; aura.position.y = S.minY + 0.01 * U; root.add(aura);
  const st = { phase: Math.random() * 6, amt: 0, last: null };
  const FLASH = new THREE.Color('#ff6a3a');
  return {
    object: holder,
    // state: the monster's (idle, hunt, wind, lunge, open, home, dying); k: how far through it (0–1); speed: units/s
    pose(state, k, speed, dt, t, flash = 0, alpha = 1) {
      st.amt += (Math.min(1, speed / 6) - st.amt) * Math.min(1, dt * 6);
      st.phase += dt * (3 + speed * 0.9) * (speed > 0.2 ? 1 : 0);
      const a = st.amt, s1 = Math.sin(st.phase), c1 = Math.cos(st.phase), run = THREE.MathUtils.smoothstep(speed, 4, 8);
      const breath = Math.sin(t * 1.3) * 0.02;
      // the stride (and a heavy, hunched gait)
      b.thighL.rotation.set(s1 * (0.5 + 0.2 * run) * a, 0, 0); b.thighR.rotation.set(-s1 * (0.5 + 0.2 * run) * a, 0, 0);
      b.shinL.rotation.x = Math.max(0, -c1) * 0.9 * a + 0.1 * a; b.shinR.rotation.x = Math.max(0, c1) * 0.9 * a + 0.1 * a;
      b.hips.position.copy(rest); b.hips.position.y += Math.abs(c1) * 0.015 * a;
      let lean = 0.12 + 0.18 * run * a, look = -0.1, twist = s1 * 0.12 * a;
      // arms: swinging with the stride, claws a little forward; raised, slammed, or hanging, as the fight goes
      let up = -s1 * 0.45 * a - 0.15, upR = s1 * 0.45 * a - 0.15, spread = 0, fore = -0.35 - 0.3 * run * a;
      if (state === 'wind') {
        const e = THREE.MathUtils.smoothstep(k, 0, 0.7);
        up = upR = THREE.MathUtils.lerp(up, -2.7, e); spread = 0.25 * e; fore = -0.9 * e - 0.3; lean = 0.12 - 0.35 * e; look = -0.1 - 0.25 * e;
      } else if (state === 'lunge') {
        const e = THREE.MathUtils.smoothstep(k, 0, 0.45);
        up = upR = THREE.MathUtils.lerp(-2.7, -0.7, e); spread = 0.25 * (1 - e); fore = -1.2 + 0.9 * e; lean = -0.23 + 0.8 * e; look = -0.35 + 0.5 * e;
      } else if (state === 'open') {
        // dazed: bent over, head hanging, arms loose, swaying
        const e = 1 - THREE.MathUtils.smoothstep(k, 0.75, 1), sway = Math.sin(t * 5) * 0.08 * e;
        lean = THREE.MathUtils.lerp(lean, 0.55, e); look = THREE.MathUtils.lerp(look, 0.35, e); up = THREE.MathUtils.lerp(up, 0.1, e); upR = up; fore = THREE.MathUtils.lerp(fore, -0.1, e); twist += sway;
        b.hips.rotation.z = sway;
      } else if (state === 'dying') {
        // overcome: it sinks to its knees as it fades into light
        const e = THREE.MathUtils.smoothstep(k, 0, 0.6);
        b.thighL.rotation.x = b.thighR.rotation.x = -1.2 * e; b.shinL.rotation.x = b.shinR.rotation.x = 2.2 * e; b.hips.position.y -= 0.17 * e;
        lean = 0.5 * e; look = 0.45 * e; up = upR = 0.1; fore = -0.1;
      }
      if (state !== 'open') b.hips.rotation.z = 0;
      b.hips.rotation.x = lean * 0.4; b.hips.rotation.y = twist * 0.5;
      b.chest.rotation.set(lean * 0.6 - breath, -twist, 0);
      b.head.rotation.set(look, 0, 0);
      // (each arm hangs out at its own side: a spread is away from the body)
      b.armL.rotation.set(up, 0, spread); b.armR.rotation.set(upR, 0, -spread);
      b.foreL.rotation.set(fore, 0, 0); b.foreR.rotation.set(fore, 0, 0);
      mat.emissive.copy(FLASH).multiplyScalar(flash * 0.8);
      const fading = alpha < 0.999; if (mat.transparent !== fading) { mat.transparent = fading; mat.needsUpdate = true; }
      mat.opacity = alpha; mesh.visible = alpha > 0.01;
      // the eyes burn steadily, flare as it winds up, and go out as it is overcome; the glow beneath breathes
      const flare = state === 'wind' ? 1.6 : state === 'open' ? 0.4 : 1, out = state === 'dying' ? Math.max(0, 1 - k * 2) : 1;
      eyeMat.opacity = Math.min(1, (0.75 + 0.25 * Math.sin(t * 7)) * flare) * out * alpha;
      eyes.forEach((e) => e.scale.setScalar(0.07 * U * (state === 'wind' ? 1.3 : 1)));
      auraMat.opacity = (0.28 + 0.1 * Math.sin(t * 2.2)) * out * alpha * (state === 'wind' ? 1.5 : 1);
    },
    dispose() { mat.dispose(); eyeMat.dispose(); auraMat.dispose(); auraGeo.dispose(); },
  };
}
