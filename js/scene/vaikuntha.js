// Vaikuntha, after Bhagavata 3.15.13-27: a garden land in bright water, one straight avenue from the landing over the
// river Viraja and through seven gates to the Lord's palace, with the homes of his associates, the wishing trees of
// Naihshreyasa and Lakshmi's lotus lake on either side. realWorlds.js calls this for the 'heaven' whose id is vaikuntha;
// worlds.js says where each place stands. The models: tools/models/blender/vaikuntha_kit, _garden and _palace.py.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { waterSheetMaterial } from './waterfall.js';
import { createVerdure, carve } from './verdure.js';
import { throne, lotuses, lotusLamps, solidIn } from './kshira.js';

// The river rises at the falls (HEAD): a horseshoe of carved rock, hung with ferns and vines, that the water pours down;
// it is mirrored in the pool at its foot, and runs from there under the bridge and out to the sea.
const HEAD = { x: 47, r: 17 };
const WL = -1, RIVER = 108, LAKE = { x: 30, z: -22, r: 17 }, PALACE = -136;
const C = (h) => new THREE.Color(h);

export function vaikuntha(K) {
  const { world, scene, own, R, low, fbm, smooth, lerp, arch, halo, anims, platforms, liquid, ground, sheet, scatter, modelBeds, grass, forest, causeway, cloudLumps, pathD, stationD, inBounds, dCentre, span, gold, flow, lump, tree, windMat, BROAD, staticShadows, shadeUnder, heights, stoneTex, glowTex, time, surfaces, light, sunDir } = K;
  const green = createVerdure({ scene, own, R, low, windMat, stoneTex, glowTex, time }), headZ = () => riverAt(HEAD.x), offHead = (x, z, m = 0) => Math.hypot(x - HEAD.x - 8, z - headZ()) > 36 + m;
  const riverAt = (x) => RIVER + Math.sin(x * 0.03) * 5 * smooth(8, 40, Math.abs(x)); // (straight under the bridge)
  const avenue = (x) => smooth(8, 20, Math.abs(x)); // (level along the avenue, gently rolling beyond it)
  const shape = (x, z) => {
    const w = 56 + (fbm(z * 0.02 + 3, x > 0 ? 1.7 : 9.2, 3) - 0.5) * 34, e = Math.min(w - Math.abs(x), 184 - z, z + 182);
    let h = 0.05 + (fbm(x * 0.03 + 5, z * 0.03, 3) - 0.35) * 2.6 * avenue(x) * smooth(16, 34, stationD(x, z));
    h = lerp(-7, Math.max(h, -0.25), smooth(-16, 3, e));
    const rd = Math.abs(z - riverAt(x)); h = lerp(Math.min(h, -5), h, smooth(9, 17, rd));
    { const d = Math.hypot(x - HEAD.x, z - riverAt(HEAD.x)); h = lerp(Math.min(h, -4.5), h, smooth(HEAD.r - 3, HEAD.r + 2, d)); } // (the pool under the falls)
    const ld = Math.hypot(x - LAKE.x, z - LAKE.z); return lerp(Math.min(h, -3.2), h, smooth(LAKE.r - 4, LAKE.r + 1.5, ld));
  };
  // the cliff's own ground (verdure.js grotto: round HEAD, open toward -x) is not walked into
  const inRock = (x, z) => { const a = Math.abs(Math.atan2(z - headZ(), x - HEAD.x)), d = Math.hypot(x - HEAD.x, z - headZ()); return a < 1.95 && d > HEAD.r - 2 && d < HEAD.r + 2 + 28 * smooth(1.95, 1.45, a); };
  const walkable = (x, z, h) => h > WL + 0.35 && h < 3 && inBounds(x, z) && !inRock(x, z);
  const dry = (x, z, h) => h > WL + 0.7 && h < 3 && !(Math.abs(x) < 27 && z < -104 && z > -154), open = (r) => (x, z, h) => dry(x, z, h) && Math.abs(x) > 7 && stationD(x, z) > r && offHead(x, z);
  // the current: strong out of the pool under the falls, easing toward the sea; a slow turning in Lakshmi's lake
  const flowAt = (x, z) => { const d = Math.abs(z - riverAt(x)), k = smooth(17, 6, d) * smooth(-95, -40, x) * smooth(70, 58, x) * (0.42 + 0.5 * smooth(5, 45, x)); if (k > 0.01) return [-k, -Math.cos(x * 0.03) * 0.15 * k]; const a = x - LAKE.x, b = z - LAKE.z, r = Math.hypot(a, b); return r < LAKE.r && r > 1 ? [(-b / r) * 0.16, (a / r) * 0.16] : [0, 0]; };
  const water = { mat: null, mesh: null, level: WL, grid: heights, dir: sunDir, light, i0: light?.intensity || 1, flow: flowAt }; // (water.js: the mirror, the shallows, the current)
  const homes = []; // the homes that stand along the land, out beyond the avenue: { x, z, s }

  const build = (curve) => {
    const LAWN = C('#175421'), LIGHT = C('#447f28'), SAND = C('#c4ab7c'), BED = C('#3f8fb0');
    ground(shape, (c, x, y, z, st, w) => { const sand = smooth(-0.3, -0.75, y), wet = smooth(-1.2, -4, y), bare = smooth(0.62, 0.75, fbm(x * 0.09 + 7, z * 0.09, 3)) * 0.5; w[0] = (1 - sand) * (1 - bare); w[1] = (1 - sand) * bare; w[2] = sand * (1 - wet); c.copy(LAWN).lerp(LIGHT, smooth(0.35, 0.7, fbm(x * 0.03, z * 0.03, 4))).lerp(SAND, smooth(-0.15, -0.6, y)).lerp(BED, wet); }, { roughness: 0.95 }, 760, low ? 240 : 340, surfaces());
    water.mat = liquid({ color: C('#0f6f8e'), roughness: 0.06, metalness: 0.2 }, 0.34); water.mesh = sheet(WL, water.mat, 20, 3600);
    const falls = green.grotto({ x: HEAD.x, z: headZ(), r: HEAD.r, level: WL }); anims.push(falls.tick);
    causeway(curve, own(new THREE.MeshStandardMaterial({ color: C('#f3ead8'), map: K.marble, roughness: 0.52, metalness: 0.02 })), 7, 0.14); causeway(curve, gold, 7.7, 0.09);
    // ---- the bridge over the Viraja ----
    const root = new THREE.Group(); scene.add(root);
    arch(root, 'vaikuntha_kit', null, { part: 'bridge', places: [0, 1, 2, 3, 4].map((k) => ({ y: 0.24, z: RIVER - 14 + k * 7 })) });
    solidIn(platforms, root, 0, RIVER, 0, 3.4, 17.5, 0.24); for (const x of [-3.6, 3.6]) solidIn(platforms, root, x, RIVER, 0, 0.25, 17.5, 1.45);
    // ---- the first six of the seven gates, each of its own jewel ----
    [[86, '#ffe0d8'], [53, '#fff0c8'], [26, '#dcf5dc'], [-5, '#d6f0fa'], [-39, '#e6dcfa'], [-71, '#ffe2ee']].forEach(([z, tint]) => {
      arch(root, 'vaikuntha_kit', null, { part: 'gate', tint: C(tint), places: [{ z }] }); for (const x of [-6.4, 6.4]) solidIn(platforms, root, x, z, 0, 1.35, 1.35, 12); });
    // lamps and wishing trees along the avenue
    const clear = (z, d) => Math.abs(z - RIVER) > 22 && [150, 86, 53, 26, -5, -39, -71, -87, -93].every((q) => Math.abs(z - q) > d);
    const row = []; for (let z = 168; z > -104; z -= 8.5) if (clear(z, 3)) for (const x of [-4.9, 4.9]) row.push({ x, y: 0.05, z });
    lotusLamps(root, { arch, halo, anims }, row);
    const trees = []; for (let z = 164; z > -100; z -= 17) for (const x of [-13.5, 13.5]) if (clear(z, 5) && world.stations.every((s) => Math.hypot(s.pos[0] - x, s.pos[1] - z) > 15) && Math.hypot(x - LAKE.x, z - LAKE.z) > LAKE.r + 4 && shape(x, z) > -0.6) trees.push([x, z, 0.95 + R() * 0.2]);
    for (let k = 0; k < 400 && trees.length < (low ? 24 : 40); k++) { const x = (R() - 0.5) * 100, z = (R() - 0.5) * 330, h = shape(x, z); if (Math.abs(x) > 18 && open(24)(x, z, h) && h > -0.3 && trees.every(([a, b]) => Math.hypot(a - x, b - z) > 11)) trees.push([x, z, 0.9 + R() * 0.7]); }
    arch(root, 'vaikuntha_garden', null, { part: 'kalpa', places: trees.map(([x, z, s]) => ({ x, y: shape(x, z) - 0.1, z, ry: R() * 6.283, sx: s, sy: s, sz: s })) });
    trees.forEach(([x, z, s]) => { solidIn(platforms, root, x, z, 0, 0.6 * s, 0.6 * s, 9); shadeUnder(x, shape(x, z), z, 3.4 * s, 0.45); });
    // ---- homes on the far lawns, and on islands that hang in the sky ----
    for (let k = 0; k < 900 && homes.length < 14; k++) { const x = (R() < 0.5 ? -1 : 1) * (34 + R() * 20), z = (R() - 0.5) * 320, h = shape(x, z); if (open(27)(x, z, h) && h > -0.3 && homes.every((q) => Math.hypot(q.x - x, q.z - z) > 24) && trees.every(([a, b]) => Math.hypot(a - x, b - z) > 8)) homes.push({ x, z, s: 1 + R() * 0.5 }); }
    const face = (x) => (x > 0 ? -Math.PI / 2 : Math.PI / 2);
    arch(root, 'vaikuntha_garden', null, { part: 'house', places: homes.map(({ x, z, s }) => ({ x, y: shape(x, z) - 0.15, z, ry: face(x), sx: s, sy: s, sz: s })) });
    homes.forEach(({ x, z, s }) => { shadeUnder(x, shape(x, z), z, 4.6 * s, 0.6); solidIn(platforms, root, x, z, 0, 4.2 * s, 4.2 * s, 9); solidIn(platforms, root, x, z, Math.PI / 4, 4.2 * s, 4.2 * s, 9); });
    // (carved as the cliff is: green.paintRock and verdure.js's carve)
    const isleRock = (r, seed) => { const g = own(new THREE.IcosahedronGeometry(1, low ? 14 : 30)), q = mergeVertices(g.deleteAttribute('uv') && g.deleteAttribute('normal') && g), p = q.attributes.position, n = p.count, col = new Float32Array(n * 3), uv = new Float32Array(n * 2), shut = new Float32Array(n), c = new THREE.Color();
      for (let i = 0; i < n; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(x, z), u = a * 14 + seed * 40, v = y * 26 + seed * 9; if (y > 0.05) { y = 0.05 + (y - 0.05) * 0.16 + (fbm(x * 3 + seed, z * 3, 3) - 0.5) * 0.05; } else { const k = carve(u, v), d = -y, f = 1 + (k.out * 0.055) * smooth(0, 0.2, d), t = Math.pow(1 - d * 0.86, 0.75) + 0.13 * smooth(0.3, 0, d); x *= f * t; z *= f * t; y *= 1.75 + (fbm(a * 2 + seed, 3, 3) - 0.5) * 1.1; shut[i] = k.shut; } p.setXYZ(i, x * r, y * r, z * r); uv.set([u / 5, v / 5], i * 2); }
      q.computeVertexNormals(); for (let i = 0; i < n; i++) { green.paintRock(c, q.attributes.normal.getY(i), shut[i], uv[i * 2] * 5, uv[i * 2 + 1] * 5); c.multiplyScalar(1.5); col.set([c.r, c.g, c.b], i * 3); } q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return own(q); };
    [[-170, 46, -120, 26], [190, 60, -190, 32], [-230, 74, 60, 30], [215, 40, 40, 24], [-120, 92, -300, 34], [130, 84, -330, 30], [160, 70, 190, 22]].forEach(([x, y, z, r], k) => {
      const isle = new THREE.Group(); isle.position.set(x, y, z); scene.add(isle); isle.add(new THREE.Mesh(isleRock(r, k + 1), green.rockMat));
      // a stream slips over its edge and falls to the sea, thinning into mist as it goes
      if (k < 5) { const { U, mat } = waterSheetMaterial(own, { fade: true, gain: 2.2 }), a = Math.atan2(-x, 20 - z) + (k % 2 ? 0.5 : -0.4), fall = new THREE.Mesh(own(new THREE.PlaneGeometry(r * 0.17, y + 2)), mat); fall.position.set(Math.sin(a) * r * 1.03, -(y + 2) / 2 + r * 0.06, Math.cos(a) * r * 1.03); fall.rotation.y = a; isle.add(fall); anims.push((t) => { U.uTime.value = t * 0.55 + k; }); }
      arch(isle, 'vaikuntha_garden', null, { part: 'house', places: [{ y: r * 0.14, sx: 2, sy: 2, sz: 2 }, { x: r * 0.55, y: r * 0.1, z: r * 0.2 }, { x: -r * 0.5, y: r * 0.1, z: -r * 0.3, sx: 1.2, sy: 1.2, sz: 1.2 }] });
      anims.push((t) => { isle.position.y = y + Math.sin(t * 0.25 + k * 1.7) * 1.6; }); });
    cloudLumps(low ? 16 : 34, (x, z) => dCentre(x, z) > span + 150, '#ffffff', () => 26 + R() * 40);
    // ---- flowering trees, bushes, flowers and grass ----
    const wild = open(22);
    const free = (x, z, h) => wild(x, z, h) && Math.abs(x) > 17 && homes.every((q) => Math.hypot(q.x - x, q.z - z) > 9) && trees.every(([a, b]) => Math.hypot(a - x, b - z) > 7);
    // (the trees are grown here, not fetched: verdure.js. Each is a trunk that splits by one rule until its twigs)
    const grove = scatter(low ? 45 : 105, 9000, free, 420); green.trees(grove.map(([x, y, z]) => [x, y, z, 0.95 + R() * 0.75])); grove.forEach(([x, y, z]) => shadeUnder(x, y, z, 2.6, 0.42));
    const damp = (x, z, h) => dry(x, z, h) && Math.abs(x) > 6.2 && stationD(x, z) > 10 && Math.hypot(x - HEAD.x - 8, z - headZ()) > 22;
    const foot = [...trees.map(([x, z]) => [x, z, 2.4]), ...grove.map(([x, , z]) => [x, z, 1.7])], ferny = []; // (ferns gather at the trees' feet, and along the water)
    for (let k = 0; k < 4000 && ferny.length < (low ? 130 : 330); k++) { let x, z; if (k % 3) { const f = foot[Math.floor(R() * foot.length)], a = R() * 6.283; x = f[0] + Math.cos(a) * (0.8 + R() * f[2]); z = f[1] + Math.sin(a) * (0.8 + R() * f[2]); } else { x = (R() - 0.5) * 120; z = riverAt(x) + (R() < 0.5 ? -1 : 1) * (15 + R() * 5); } const h = shape(x, z); if (damp(x, z, h)) ferny.push([x, h - 0.04, z, 0.6 + R() * 0.7]); }
    green.ferns(ferny);
    modelBeds([
      { names: ['flowers', 'bush'], pts: scatter(low ? 90 : 230, 9000, (x, z, h) => damp(x, z, h) && Math.abs(x) < 40, 420), size: () => 0.5 + R() * 0.4 },
      { names: ['grass_wispy', 'grass_tall'], pts: scatter(low ? 110 : 280, 9000, (x, z, h) => damp(x, z, h) && Math.abs(x) > 7, 420), size: () => 0.45 + R() * 0.3 },
    ], () => {});
    grass(low ? 900 : 3200, (x, z, h) => damp(x, z, h) && stationD(x, z) > 7, [84, 104], '#f2ffd0', 40);
    // lotuses on Lakshmi's lake, along the Viraja and off the shores
    const wet = (x, z) => shape(x, z) < WL - 0.7, pads = [];
    for (let k = 0; k < 3000 && pads.length < (low ? 110 : 260); k++) { const near = k % 3, x = near === 0 ? LAKE.x + (R() - 0.5) * 34 : (R() - 0.5) * 150, z = near === 0 ? LAKE.z + (R() - 0.5) * 34 : near === 1 ? RIVER + (R() - 0.5) * 24 : (R() - 0.5) * 380; if (wet(x, z) && Math.hypot(x - HEAD.x, z - headZ()) > 19 && Math.hypot(x - LAKE.x, z - LAKE.z) > 8 && !(Math.abs(x) < 5 && Math.abs(z - RIVER) < 20) && !(near === 0 && Math.abs(z - LAKE.z) < 4.5 && x < LAKE.x)) pads.push([x, WL + 0.04, z]); }
    lotuses(scene, own, pads, { size: 0.9, rnd: R });
    // ---- the haze lit by the sun: over the pool of the falls, under the wishing trees, round Lakshmi's pavilion ----
    const beams = [], zh = headZ(); for (let k = 0; k < (low ? 5 : 10); k++) { const a = R() * 6.283, r = 3 + R() * 11; beams.push([HEAD.x + 2 + Math.cos(a) * r, WL, zh - 4 + Math.sin(a) * r, 27 + R() * 8, 1.1 + R() * 2.1, 0.2 + R() * 0.2]); }
    trees.filter((_, k) => k % 3 === 0).slice(0, low ? 6 : 14).forEach(([x, z, s]) => { for (let k = 0; k < 2; k++) beams.push([x + (R() - 0.5) * 5, shape(x, z), z - 2 + (R() - 0.5) * 5, 11 * s, 0.6 + R() * 0.8, 0.16 + R() * 0.12]); });
    for (let k = 0; k < 4; k++) beams.push([LAKE.x + (R() - 0.5) * 18, WL, LAKE.z + (R() - 0.5) * 18, 20, 1 + R() * 1.4, 0.16]);
    green.shafts(beams, light ? light.position.clone().sub(light.target.position) : new THREE.Vector3(0.27, 0.72, 0.65));
    staticShadows();
  };

  // ---- the places ----
  const white = own(new THREE.MeshStandardMaterial({ color: C('#f2ece2'), roughness: 0.36 }));
  const mesh = (g, geo, mat, x, y, z) => { const m = new THREE.Mesh(own(geo), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const dais = (g, r, h) => { mesh(g, new THREE.CylinderGeometry(r, r + 0.3, h, 40), white, 0, h / 2, 0); const e = mesh(g, new THREE.TorusGeometry(r, 0.08, 8, 60), gold, 0, h, 0); e.rotation.x = Math.PI / 2; };
  // Jaya and Vijaya, each cut from the one picture of the two at their door: whatever near black is joined to the edge of
  // their strip is taken out of it (their own dark lines stay)
  const guard = (g, x, z, u0, u1, H) => { const W = (H * (u1 - u0) * 919) / (768 * 0.94), geo = new THREE.PlaneGeometry(W, H), uv = geo.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), 0.02 + uv.getY(i) * 0.94);
    const m = own(new THREE.MeshBasicMaterial({ map: guardTex(), alphaTest: 0.5, side: THREE.DoubleSide })); m.color.setScalar(1.5);
    const p = new THREE.Mesh(own(geo), m); p.position.set(x, H / 2 + 0.5, z); g.add(p); mesh(g, new THREE.CylinderGeometry(1.5, 1.7, 0.5, 24), white, x, 0.25, z); };
  const STRIPS = [[0.012, 0.29], [0.703, 0.985]];
  let gTex = null; const guardTex = () => gTex ??= (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 4; const t = own(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const im = new Image(); im.onload = () => { const w = cv.width = im.naturalWidth, h = cv.height = im.naturalHeight, c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0); const d = c.getImageData(0, 0, w, h), p = d.data;
      for (const [u0, u1] of STRIPS) { const x0 = Math.floor(u0 * w), x1 = Math.ceil(u1 * w), out = new Uint8Array(w * h), q = [], see = (x, y) => { if (x < x0 || x > x1 || y < 0 || y >= h) return; const i = y * w + x, o = i * 4; if (out[i] || (p[o + 3] > 128 && Math.max(p[o], p[o + 1], p[o + 2]) > 42)) return; out[i] = 1; q.push(i); };
        for (let y = 0; y < h; y++) { see(x0, y); see(x1, y); } for (let x = x0; x <= x1; x++) { see(x, 0); see(x, h - 1); }
        while (q.length) { const i = q.pop(), x = i % w, y = (i - x) / w; see(x + 1, y); see(x - 1, y); see(x, y + 1); see(x, y - 1); }
        for (let i = 0; i < out.length; i++) if (out[i]) p[i * 4 + 3] = 0; }
      c.putImageData(d, 0, 0); t.dispose(); t.needsUpdate = true; };
    im.src = 'img/devatas/art/jaya-vijaya.webp'; return t; })();
  // the wall behind the throne: the night of the causal ocean, a great lotus of gold light in the middle, arches at the sides
  const wallTex = () => { const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 720; const c = cv.getContext('2d'), X = 1024, Y = 330;
    const bg = c.createRadialGradient(X, Y, 40, X, Y, 1100); bg.addColorStop(0, '#3a63b8'); bg.addColorStop(0.35, '#17307a'); bg.addColorStop(1, '#0a1540'); c.fillStyle = bg; c.fillRect(0, 0, 2048, 720);
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(255,240,205,${0.2 + R() * 0.7})`; const r = R() * R() * 2.6 + 0.4; c.beginPath(); c.arc(R() * 2048, R() * 720, r, 0, 6.283); c.fill(); }
    c.strokeStyle = '#e0ac48'; c.lineJoin = 'round'; for (const [n, r0, r1, w, lw] of [[16, 210, 345, 34, 4], [24, 330, 420, 28, 3], [32, 410, 480, 24, 2]]) for (let k = 0; k < n; k++) { c.save(); c.translate(X, Y); c.rotate((k / n) * 6.2832 + (n === 24 ? 0.13 : 0)); c.lineWidth = lw; c.beginPath(); c.moveTo(0, -r0); c.quadraticCurveTo(w * 1.5, -(r0 + r1) / 2, 0, -r1); c.quadraticCurveTo(-w * 1.5, -(r0 + r1) / 2, 0, -r0); c.fillStyle = 'rgba(224,172,72,.13)'; c.fill(); c.stroke(); c.restore(); }
    for (let k = 0; k < 10; k++) { const x = k < 5 ? 40 + k * 108 : 2008 - (k - 5) * 108, d = k < 5 ? 1 : -1; c.lineWidth = 6; c.beginPath(); c.moveTo(x, 700); c.lineTo(x, 300); c.quadraticCurveTo(x, 210, x + d * 48, 170); c.quadraticCurveTo(x + d * 96, 210, x + d * 96, 300); c.lineTo(x + d * 96, 700); c.stroke();
      c.lineWidth = 2.5; for (let j = 0; j < 7; j++) { c.beginPath(); c.arc(x + d * 48, 330 + j * 52, 20, 0, 6.283); c.stroke(); c.beginPath(); c.arc(x + d * 48, 330 + j * 52, 7, 0, 6.283); c.stroke(); } }
    c.lineWidth = 10; c.strokeRect(6, 6, 2036, 708); const t = own(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

  const station = (s, g, kit) => {
    const y = g.position.y, solid = (lx, lz, ry, hw, hd, top) => solidIn(platforms, g, lx, lz, ry, hw, hd, y + top);
    const gate = (k, tint) => { arch(g, 'vaikuntha_kit', null, { part: 'gate', tint: tint && C(tint), places: [{ sx: k, sy: k, sz: k }] }); for (const x of [-6.4, 6.4]) solid(x * k, 0, 0, 1.35 * k, 1.35 * k, 12); };
    if (s.id === 'arrive') { gate(1.1); return { look: 6, dist: 26, height: 2, r: 0, open: 11 }; }
    if (s.id === 'fate') { // the wheel of time stands still here: the Lord's discus, turning on itself, over a lotus dais
      dais(g, 4.6, 0.5); const w = new THREE.Group(); w.position.y = 6; g.add(w); mesh(g, new THREE.CylinderGeometry(0.25, 0.5, 3, 16), gold, 0, 2, 0);
      w.add(new THREE.Mesh(own(new THREE.TorusGeometry(2.1, 0.2, 10, 56)), gold), new THREE.Mesh(own(new THREE.TorusGeometry(0.55, 0.18, 10, 32)), gold));
      const sp = own(new THREE.CylinderGeometry(0.06, 0.09, 1.6, 8).translate(0, 1.3, 0)), pt = own(new THREE.ConeGeometry(0.2, 0.7, 6).translate(0, 2.6, 0)); for (let k = 0; k < 16; k++) for (const q of [sp, pt]) { const m = new THREE.Mesh(q, gold); m.rotation.z = (k / 16) * 6.2832; w.add(m); }
      const h = halo('#fff0b8', 9, 0.5); h.position.y = 6; g.add(h); anims.push((t) => { w.rotation.z = t * 0.5; h.scale.setScalar(9 + Math.sin(t * 1.2) * 0.5); });
      return { look: 5, dist: 18, height: 2, r: 5.2, open: 15 };
    }
    if (s.id === 'dwellers') { // homes round a court, and the vimanas their people fly in (SB 3.15.17, 20)
      const at = [[-9, -9], [9, -9], [0, -15]]; arch(g, 'vaikuntha_garden', null, { part: 'house', places: at.map(([x, z], k) => ({ x, z, y: -0.1, ry: [0.6, -0.6, 0][k], sx: k > 1 ? 1.35 : 1.1, sy: k > 1 ? 1.35 : 1.1, sz: k > 1 ? 1.35 : 1.1 })) });
      at.forEach(([x, z], k) => { const q = (k > 1 ? 1.35 : 1.1) * 4.2; solid(x, z, 0, q, q, 9); solid(x, z, Math.PI / 4, q, q, 9); });
      dais(g, 3, 0.4); lotuses(g, own, [[0, 0.4, 0]], { size: 2.4, rnd: () => 0.5 });
      [[42, 26, 0, 0.09], [58, 38, 2.2, -0.07], [30, 46, 4.1, 0.11]].forEach(([r, up, ph, v]) => { const f = new THREE.Group(); scene.add(f); arch(f, 'viman_kit', null, { part: 'viman' });
        anims.push((t) => { const a = ph + t * v; f.position.set(Math.sin(a) * r, up + Math.sin(t * 0.5 + ph) * 1.5, s.pos[1] - 40 + Math.cos(a) * r * 1.6); f.rotation.y = a + (v > 0 ? Math.PI / 2 : -Math.PI / 2); }); });
      return { look: 4, dist: 20, height: 3, r: 3.6, open: 15 };
    }
    if (s.id === 'wonder0') { // the great wishing tree of Naihshreyasa, the forest of the highest good
      dais(g, 5.4, 0.4); arch(g, 'vaikuntha_garden', null, { part: 'kalpa', places: [{ y: 0.35, sx: 2.3, sy: 2.3, sz: 2.3 }] });
      const h = halo('#ffd890', 20, 0.22); h.position.y = 17; g.add(h); return { look: 9, dist: 26, height: 3, r: 6, open: 16 };
    }
    if (s.id === 'lakshmi') { // her lotus floor in the lake, and the bridge to it from the avenue
      const base = WL - 0.1 - y, floor = base + 1; arch(g, 'vaikuntha_garden', null, { part: 'pavilion', places: [{ y: base }] });
      for (const a of [0, Math.PI / 4]) solid(0, 0, a, 4.9, 4.9, floor); const q = new THREE.Group(); q.position.y = floor; g.add(q); kit.statue(s, q, { H: 4.9 });
      arch(g, 'vaikuntha_kit', null, { part: 'bridge', places: [0, 1].map((k) => ({ y: 0.12 - y, z: 8.4 + k * 7, sx: 0.55 })) }); solid(0, 11.9, 0, 1.9, 7, 0.12 - y); for (const x of [-1.95, 1.95]) solid(x, 13, 0, 0.2, 5.4, 1.3 - y);
      const h = halo('#ffd0dc', 11, 0.25); h.position.set(0, floor + 3, -2); g.add(h); return { look: 3.5 - y, dist: 20, height: 2, r: 2.6, open: 12, base: -y };
    }
    if (s.id === 'garuda') { dais(g, 4, 0.5); mesh(g, new THREE.CylinderGeometry(1.9, 2.3, 1.1, 32), white, 0, 1.05, 0); const h = new THREE.Group(); h.position.y = 1.6; g.add(h); kit.statue(s, h, { H: 6.6 });
      lotusLamps(g, { arch, halo, anims }, [-3.2, 3.2].map((x) => ({ x, y: 0.5, z: 1.8 }))); return { look: 4.5, dist: 17, height: 1.5, r: 4.8, open: 14 }; }
    if (s.id === 'wonder1') { gate(1.25, '#fff4d0'); guard(g, -8, 2.7, 0.012, 0.29, 6.4); guard(g, 8, 2.7, 0.703, 0.985, 6.4); for (const x of [-8, 8]) solid(x, 2.7, 0, 1.4, 1.4, 8);
      return { look: 6, dist: 24, height: 2, r: 0, open: 11 }; }
    if (s.id === 'vishnu') {
      const FL = 1.5; arch(g, 'vaikuntha_palace', null, { part: 'palace' });
      const cols = Array.from({ length: 20 }, (_, q) => ({ x: ((q % 4) - 1.5) * 13.2, z: 22 - Math.floor(q / 4) * 8.4 })).filter((p) => !(Math.abs(p.x) < 8 && p.z < 9)); // (none in the round before the throne)
      arch(g, 'vaikuntha_palace', null, { part: 'column', places: cols }); cols.forEach((p) => solid(p.x, p.z, 0, 0.95, 0.95, 18));
      arch(g, 'vaikuntha_palace', null, { part: 'tower', places: [[-17.4, 17.5], [17.4, 17.5], [-17.4, -7.5], [17.4, -7.5]].map(([x, z]) => ({ x, z })) });
      solid(0, 5, 0, 24, 19, FL); for (let k = 0; k < 4; k++) solid(0, 24.375 + k * 0.75, 0, 9, 0.4, FL - (k + 1) * 0.3); solid(0, -13, 0, 22, 0.6, 16);
      const wm = wallTex(), wall = new THREE.Mesh(own(new THREE.PlaneGeometry(43, 15.1)), own(new THREE.MeshStandardMaterial({ map: wm, emissiveMap: wm, emissive: C('#ffffff'), emissiveIntensity: 0.55, roughness: 0.5 }))); wall.position.set(0, FL + 7.55, -12.3); g.add(wall);
      const t = new THREE.Group(); t.position.y = FL; g.add(t); throne(t, { arch, halo }, kit, s, { scale: 1.12, H: 6.6 });
      lotusLamps(g, { arch, halo, anims }, [[-4, 22], [4, 22], [-4, 15], [4, 15], [-9.6, 5], [9.6, 5]].map(([x, z]) => ({ x, y: FL, z })), 1.2);
      return { look: 7, dist: 32, height: 3, r: 9.2, open: 21 };
    }
    return null;
  };
  return { shape, walkable, build, station, waterLevel: WL, waterFx: water, air: { dir: sunDir, light, i0: light?.intensity || 1, glare: 0.4, mist: { y: WL + 0.4, h: 5, k: 0.00035 } }, bloom: [0.22, 0.4, 7, 10], update: (t) => flow.value.set(Math.sin(t * 0.05) * 0.02, t * 0.006) };
}
