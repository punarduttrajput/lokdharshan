// The cave in the western cliffs of Bhurloka: the way down to the bila-svargas (SB 5.24.7; js/life/sites.js and
// live.js give it its mission). A rock-cut hall in the manner of Elephanta and Ellora that the yatri walks into:
//   the front   a verandah of four pillars cut from the cliff, a carved frieze and a horseshoe arch above it, and
//               the door-keepers Jaya and Vijaya in relief either side; three steps up to it
//   the hall    six pillars with cushion capitals under carved beams; on its walls Tripurantaka and Maya (whose
//               cities stand in Talatala), Vamana (who sent Bali down to Sutala) and Varaha (who brought the Earth up
//               from below), all cut in the stone
//   the back    a stair going down to a dark arched door with a cold blue light coming up from it, and over it
//               Ananta, who lies below all the worlds beneath
// The land's floor is cut level under it (realWorlds.js asks `site.cut` for the ground there), and its top is the
// hill's own surface again, laid over the hall, so from outside it is one cliff with a cave in it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { stoneMaterial } from './arch.js';

export const CAVE_AT = { x: -214, z: -92 }; // near where the cliffs of the west rise from the plain
const C = (h) => new THREE.Color(h);
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// the hall's measures, in its own frame: x across, z out of the mouth (+z), y up from the cut ground
const F = 1.2;          // the floor
const HW = 6, HD = 20;  // half its width, its depth
const H = 6;            // floor to ceiling
const OW = 9.5;         // the rock's half-width (walls 3.5 thick)
const BK = HD + 3.5;    // the back of the rock
const TOP = 10.2;       // where the rock's top is, at least
const FRONT = 1.5;      // the front's thickness (z 0 to 1.5)

// where it is: near CAVE_AT, the place with the steepest rise of rock behind it. `base` is the land before the cut
export function caveSite(base, WL) {
  let best = null;
  for (const r of [0, 4, 8]) for (let a = 0; a < 16; a++) {
    const x = CAVE_AT.x + Math.sin(a * 0.3927) * r, z = CAVE_AT.z + Math.cos(a * 0.3927) * r, h = base(x, z); if (h < WL + 0.8 || h > 6) continue;
    let rise = 0, dir = 0;
    for (let b = 0; b < 24; b++) { const d = base(x + Math.sin(b * 0.2618) * 18, z + Math.cos(b * 0.2618) * 18) - h; if (d > rise) { rise = d; dir = b * 0.2618; } }
    if (rise > 12 && (!best || rise > best.rise)) best = { x, z, rise, dir };
  }
  if (!best) return null;
  // the hall goes into the rise: its -z toward it
  const ry = best.dir + Math.PI, c = Math.cos(ry), s = Math.sin(ry);
  const toL = (x, z) => { const dx = x - best.x, dz = z - best.z; return [dx * c - dz * s, dx * s + dz * c]; };
  const toW = (u, v) => [best.x + u * c + v * s, best.z - u * s + v * c];
  // the ground it stands on: the land just before its mouth
  const [mx, mz] = toW(0, 4), y = Math.max(WL + 0.8, base(mx, mz));
  // the cut: under the rock the ground is a metre below its floor's foot (hidden under the floor); before the mouth a
  // level forecourt, easing into the land round it
  const cut = (x, z, h) => {
    const [u, v] = toL(x, z);
    if (Math.abs(u) <= OW && v <= FRONT && v >= -BK) return y - 1;
    const w = smooth(OW + 5, OW, Math.abs(u)) * smooth(FRONT + 11, FRONT + 6, v) * smooth(-BK - 1, -BK + 1, v);
    return w > 0 ? h + (y - h) * w : h;
  };
  const inside = (x, z) => { const [u, v] = toL(x, z); return Math.abs(u) < OW + 6 && v < FRONT + 12 && v > -BK - 4; };
  return { x: best.x, z: best.z, y, ry, c, s, toL, toW, cut, inside };
}

// a carving: a picture turned to stone (its shading kept, its colours gone), cut out by its own edges
function relief(own, src, w, h, crop = [0, 1]) {
  const cv = document.createElement('canvas'), tex = own(new THREE.CanvasTexture(cv)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = own(new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.45, roughness: 0.92, transparent: false, visible: false }));
  const img = new Image(); img.onload = () => {
    const sw = img.width * (crop[1] - crop[0]), S = Math.min(1, 512 / Math.max(sw, img.height));
    cv.width = Math.round(sw * S); cv.height = Math.round(img.height * S); const c = cv.getContext('2d');
    c.drawImage(img, img.width * crop[0], 0, sw, img.height, 0, 0, cv.width, cv.height);
    const d = c.getImageData(0, 0, cv.width, cv.height), p = d.data, lo = C('#3f3831'), hi = C('#c2b5a1');
    for (let i = 0; i < p.length; i += 4) { const l = Math.pow((0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 255, 0.85);
      p[i] = 255 * (lo.r + (hi.r - lo.r) * l); p[i + 1] = 255 * (lo.g + (hi.g - lo.g) * l); p[i + 2] = 255 * (lo.b + (hi.b - lo.b) * l); }
    c.putImageData(d, 0, 0); tex.needsUpdate = true; mat.visible = true;
  };
  img.src = src;
  return new THREE.Mesh(own(new THREE.PlaneGeometry(w, h)), mat);
}

export function buildCave({ scene, own, glowTex, site, base, platforms, anims, low }) {
  const g = new THREE.Group(); g.position.set(site.x, site.y, site.z); g.rotation.y = site.ry; scene.add(g);
  const rock = own(new THREE.MeshStandardMaterial({ color: C('#a49886'), roughness: 0.95 }));
  const bins = new Map(), add = (m, geo) => { if (!bins.has(m)) bins.set(m, []); bins.get(m).push(geo); return geo; };
  const P = (geo, x, y, z, ry = 0) => geo.rotateY(ry).translate(x, y, z);
  // a box from y0 to y1, and a solid one: the yatri stands on its top, or is stopped by it
  const block = (x0, x1, y0, y1, z0, z1, m = rock) => add(m, P(new THREE.BoxGeometry(x1 - x0, y1 - y0, Math.abs(z1 - z0)), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  const solid = (x0, x1, z0, z1, top) => { const [wx, wz] = site.toW((x0 + x1) / 2, (z0 + z1) / 2);
    platforms.push({ x: wx, z: wz, c: site.c, s: site.s, hw: Math.abs(x1 - x0) / 2, hd: Math.abs(z1 - z0) / 2, top: site.y + top }); };
  const wall = (x0, x1, z0, z1) => { block(x0, x1, -1, TOP, z0, z1); solid(x0, x1, z0, z1, 40); };

  // ---- the rock: side walls, back, the roof over the hall, the front either side of the verandah and above it ----
  wall(-OW, -HW, FRONT, -BK); wall(HW, OW, FRONT, -BK); wall(-HW, HW, -HD, -BK);
  block(-HW, HW, F + H, TOP, 0, -HD);
  const DW = 5.6, LT = F + 4.6; // the verandah's half-width and the top of its opening
  wall(-HW, -DW, FRONT, 0); wall(DW, HW, FRONT, 0); block(-DW, DW, LT, TOP, FRONT, 0);
  // the floor: the verandah and the hall, round the well of the stair at the back
  block(-DW, DW, -1, F, FRONT, 0); solid(-DW, DW, FRONT, 0, F);
  block(-HW, HW, -1, F, 0, -14); solid(-HW, HW, 0, -14, F);
  for (const sx of [-1, 1]) { block(sx * 2, sx * HW, -1, F, -14, -HD); solid(Math.min(sx * 2, sx * HW), Math.max(sx * 2, sx * HW), -14, -HD, F); }
  // the stair down, and the landing before the door
  const STEP = 0.35, ST = 4;
  for (let k = 1; k <= ST; k++) { const z0 = -14 - (k - 1) * 1.25, z1 = k === ST ? -HD : -14 - k * 1.25, y = F - k * STEP; block(-2, 2, -1, y, z0, z1); solid(-2, 2, z0, z1, y); }
  const LAND = F - ST * STEP;
  // three steps up to the verandah
  for (let k = 0; k < 3; k++) { const y = F - k * 0.4, z0 = FRONT + k * 0.6, z1 = z0 + 0.6; block(-DW, DW, -1, y, z0, z1); solid(-DW, DW, z0, z1, y); }

  // ---- pillars: a square foot, an eight-sided shaft, a fluted cushion capital, and a bracket under the beam ----
  const cushion = (r) => { const q = new THREE.SphereGeometry(r, 16, 10); const p = q.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), f = 1 + 0.07 * Math.cos(Math.atan2(x, z) * 16); p.setXYZ(i, x * f, p.getY(i) * 0.58, z * f); } q.computeVertexNormals(); return q; };
  const pillar = (x, z, top) => {
    const foot = Math.min(1.3, (top - F) * 0.24), shaft = top - F - foot - 0.25 - 0.72 - 0.3 - 0.42;
    add(rock, P(new THREE.BoxGeometry(1, foot, 1), x, F + foot / 2, z));
    add(rock, P(new THREE.BoxGeometry(1.08, 0.12, 1.08), x, F + foot - 0.06, z));
    add(rock, P(new THREE.CylinderGeometry(0.36, 0.38, shaft, 8), x, F + foot + shaft / 2, z, Math.PI / 8));
    let y = F + foot + shaft; add(rock, P(new THREE.CylinderGeometry(0.3, 0.34, 0.25, 12), x, y + 0.125, z)); y += 0.25;
    add(rock, P(cushion(0.62), x, y + 0.36, z)); y += 0.72;
    add(rock, P(new THREE.BoxGeometry(1.1, 0.3, 1.1), x, y + 0.15, z)); y += 0.3;
    add(rock, P(new THREE.BoxGeometry(1.6, 0.42, 0.8), x, y + 0.21, z));
    solid(x - 0.5, x + 0.5, z + 0.5, z - 0.5, 40);
  };
  for (const x of [-4.2, -1.5, 1.5, 4.2]) pillar(x, 0.75, LT);
  const BEAM = F + H - 0.6;
  for (const x of [-3.2, 3.2]) for (const z of [-4, -8, -12]) pillar(x, z, BEAM);
  for (const x of [-3.2, 3.2]) block(x - 0.45, x + 0.45, BEAM, F + H, -1, -13);
  for (const z of [-4, -8, -12]) block(-HW, HW, BEAM, F + H, z + 0.4, z - 0.4);

  // ---- the front's carving: a frieze of small blocks under a moulding, and a horseshoe arch above ----
  block(-DW - 0.2, DW + 0.2, LT, LT + 0.5, FRONT + 0.15, FRONT - 0.05);
  for (let k = 0; k < 19; k++) block(-DW + k * 0.6 + 0.05, -DW + k * 0.6 + 0.4, LT + 0.55, LT + 0.85, FRONT + 0.12, FRONT);
  block(-DW - 0.2, DW + 0.2, LT + 0.9, LT + 1.05, FRONT + 0.2, FRONT);
  add(rock, P(new THREE.TorusGeometry(1.9, 0.26, 8, 28, Math.PI), 0, LT + 1.3, FRONT + 0.05));
  add(rock, P(new THREE.TorusGeometry(1.35, 0.16, 8, 24, Math.PI), 0, LT + 1.3, FRONT + 0.05));
  // the arch's window, dark
  const win = new THREE.Mesh(own(new THREE.CircleGeometry(1.2, 24, 0, Math.PI)), own(new THREE.MeshBasicMaterial({ color: C('#0b0a09') })));
  win.position.set(0, LT + 1.3, FRONT + 0.02); g.add(win);
  // Jaya and Vijaya either side of the verandah, each in a sunk frame
  for (const [sx, crop] of [[-1, [0, 0.33]], [1, [0.67, 1]]]) {
    const x = sx * 7.6, fy = F + 2.4;
    block(x - 1.45, x + 1.45, fy - 2.35, fy - 2.15, FRONT + 0.18, FRONT); block(x - 1.45, x + 1.45, fy + 2.15, fy + 2.35, FRONT + 0.18, FRONT);
    block(x - 1.45, x - 1.25, fy - 2.15, fy + 2.15, FRONT + 0.18, FRONT); block(x + 1.25, x + 1.45, fy - 2.15, fy + 2.15, FRONT + 0.18, FRONT);
    const r = relief(own, 'img/devatas/art/jaya-vijaya.webp', 2.4, 4.1, crop); r.position.set(x, fy, FRONT + 0.03); g.add(r);
  }

  // ---- inside: four carved panels on the side walls, each in a frame ----
  [['tripurantaka', -1, -6], ['maya', -1, -12], ['vamana', 1, -6], ['varaha', 1, -12]].forEach(([id, sx, z]) => {
    const x = sx * HW, fy = F + 2.6, d = -sx * 0.16;
    block(Math.min(x, x + d), Math.max(x, x + d), fy - 2.1, fy - 1.9, z + 1.85, z - 1.85); block(Math.min(x, x + d), Math.max(x, x + d), fy + 1.9, fy + 2.1, z + 1.85, z - 1.85);
    block(Math.min(x, x + d), Math.max(x, x + d), fy - 1.9, fy + 1.9, z + 1.85, z + 1.65); block(Math.min(x, x + d), Math.max(x, x + d), fy - 1.9, fy + 1.9, z - 1.65, z - 1.85);
    const r = relief(own, `img/devatas/art/${id}.webp`, 3.2, 3.6); r.position.set(x - sx * 0.02, fy, z); r.rotation.y = -sx * Math.PI / 2; g.add(r);
  });

  // ---- the back: the door going down, its frame, and Ananta over it ----
  const door = new THREE.Shape(); door.moveTo(-1.3, 0); door.lineTo(1.3, 0); door.lineTo(1.3, 2.4); door.absarc(0, 2.4, 1.3, 0, Math.PI, false); door.lineTo(-1.3, 0);
  const dark = new THREE.Mesh(own(new THREE.ShapeGeometry(door, 20)), own(new THREE.MeshBasicMaterial({ color: C('#020306') }))); dark.position.set(0, LAND, -HD + 0.02); g.add(dark);
  add(rock, P(new THREE.TorusGeometry(1.5, 0.2, 8, 24, Math.PI), 0, LAND + 2.4, -HD + 0.12));
  for (const sx of [-1, 1]) block(sx * 1.3, sx * 1.7, LAND, LAND + 2.4, -HD + 0.22, -HD);
  const an = relief(own, 'img/devatas/art/ananta.webp', 4.6, 3.6); an.position.set(0, LAND + 5.6, -HD + 0.04); g.add(an);
  // the cold light of the jewels below, breathing up through the door, and motes drifting up the stair
  const glow = (color, size, op) => { const sp = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glowTex, color: C(color), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }))); sp.scale.setScalar(size); g.add(sp); return sp; };
  const breath = glow('#7fd8ff', 4.5, 0.35); breath.position.set(0, LAND + 1.4, -HD + 0.6);
  const motes = Array.from({ length: low ? 6 : 14 }, () => ({ sp: glow('#9fe4ff', 0.18, 0.8), a: Math.random() * 6.28, ph: Math.random(), sp0: 0.05 + Math.random() * 0.06 }));
  // lamps: a stand either side of the stair, and diyas on the pillars' feet
  const flames = [];
  for (const sx of [-1, 1]) { const x = sx * 2.6, z = -13.4; add(rock, P(new THREE.CylinderGeometry(0.18, 0.3, 1.3, 10), x, F + 0.65, z)); add(rock, P(new THREE.CylinderGeometry(0.38, 0.2, 0.18, 12), x, F + 1.38, z));
    solid(x - 0.35, x + 0.35, z + 0.35, z - 0.35, 40); const f = glow('#ffb54d', 1.3, 0.9); f.position.set(x, F + 1.7, z); flames.push(f); }
  for (const x of [-3.2, 3.2]) for (const z of [-4, -8, -12]) { const f = glow('#ffb54d', 0.55, 0.85); f.position.set(x + (x < 0 ? 0.62 : -0.62), F + 1.42, z); flames.push(f); }
  const light = new THREE.PointLight(C('#ffb36a'), 0, 26, 1.4); light.position.set(0, F + 4, -9); g.add(light);

  // ---- the top: the hill's own surface again over the hall (never lower than the rock's top over it), roughened
  // where it stands above the land; a cell of the ground wider than the cut all round, so its edges lie on ground
  // the cut never touched. In the world's own frame: realWorlds.js paints it as the ground is painted, with the
  // ground's own material, so it is one hillside ----
  const EX = 7, cw = OW + EX, c0 = -BK - EX, NU = Math.round(cw * 2), NV = Math.round(FRONT - c0);
  const cap = new THREE.PlaneGeometry(cw * 2, FRONT - c0, NU, NV); cap.rotateX(-Math.PI / 2); cap.translate(0, 0, (FRONT + c0) / 2);
  { const p = cap.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getZ(i), [wx, wz] = site.toW(u, v), land = base(wx, wz);
      const over = Math.abs(u) <= OW && v >= -BK; // (over the rock: at least its top)
      const edge = Math.min(OW - Math.abs(u), v + BK) / 2.5, rough = Math.max(0, Math.min(1, edge)) * (Math.sin(u * 1.3 + v * 0.7) * 0.5 + Math.sin(u * 0.5 - v * 1.9) * 0.4 + 0.6);
      const y = over ? Math.max(land, site.y + TOP + (land < site.y + TOP + 1 ? rough * 1.4 : 0)) : site.cut(wx, wz, land) + 0.06;
      p.setXYZ(i, wx, y, wz); } }
  // boulders at the front corners, where the rock meets the slope
  const lump = (r, seed) => { const q = new THREE.IcosahedronGeometry(r, 2), p = q.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.18 * Math.sin(x * 3.1 + seed) * Math.sin(y * 2.7 - seed) + 0.12 * Math.sin(z * 4.3 + seed * 2); p.setXYZ(i, x * k, y * k, z * k); } q.computeVertexNormals(); return q; };
  for (const [x, y, z, r, s] of [[-OW - 0.4, 2.5, 0.6, 3.2, 1], [OW + 0.4, 2.2, 0.4, 3, 2], [-OW + 0.6, TOP - 0.3, 1.2, 2.4, 3], [OW - 0.8, TOP - 0.2, 1, 2.2, 4], [-OW - 1.6, 0.6, 3, 1.6, 5], [OW + 1.4, 0.5, 3.2, 1.4, 6]]) add(rock, P(lump(r, s), x, y, z));

  for (const [m, geos] of bins) {
    const one = new THREE.Mesh(own(mergeGeometries(geos.map((q) => (q.index ? q.toNonIndexed() : q)))), m); geos.forEach((q) => q.dispose());
    one.castShadow = one.receiveShadow = true; g.add(one);
    if (m === rock) stoneMaterial(rock, 'cave').then((mm) => { one.material = mm; });
  }

  // the place of the mission: the landing before the door
  const [tx, tz] = site.toW(0, -HD + 1.2), trigger = { x: tx, z: tz, r: 3.4 };
  const near = (x, z) => { const [u, v] = site.toL(x, z); return Math.abs(u) < 30 && v < 30 && v > -BK - 10; };
  anims.push((t) => {
    breath.material.opacity = 0.3 + Math.sin(t * 0.9) * 0.08;
    flames.forEach((f, k) => { f.material.opacity = 0.72 + Math.sin(t * 10 + k * 1.9) * 0.14; });
    for (const m of motes) { const p = (t * m.sp0 + m.ph) % 1; m.sp.position.set(Math.sin(m.a + t * 0.3) * 1.1, LAND + 0.2 + p * 3.5, -HD + 0.5 + p * 4.5); m.sp.material.opacity = 0.8 * Math.sin(p * Math.PI); }
  });
  return {
    trigger, cap,
    // the lamp inside burns only while the yatri is near (a light costs every lit surface its work, everywhere)
    update(px, pz) { light.intensity = near(px, pz) ? 38 : 0; },
    // inside the hall, the camera is kept within it: drawn in along its line to the yatri, under the beams
    clamp(cam, tgt) {
      const [tu, tv] = site.toL(tgt.x, tgt.z), ty = tgt.y - site.y;
      if (Math.abs(tu) > HW || tv > FRONT || tv < -HD || ty > F + H) return false;
      const [cu, cv] = site.toL(cam.x, cam.z), m = 0.45; let t = 1;
      const du = cu - tu, dv = cv - tv;
      if (Math.abs(tu + du) > HW - m) t = Math.min(t, Math.max(0, (Math.sign(du) * (HW - m) - tu) / du));
      if (tv + dv < -HD + m) t = Math.min(t, Math.max(0, (-HD + m - tv) / dv));
      if (t < 1) { cam.x = tgt.x + (cam.x - tgt.x) * t; cam.z = tgt.z + (cam.z - tgt.z) * t; cam.y = tgt.y + (cam.y - tgt.y) * t; }
      // (under the roof: at the beams' height; out in the verandah, under its lintel)
      const [, v2] = site.toL(cam.x, cam.z), ceil = site.y + (v2 > 0 ? LT - 0.4 : BEAM - 0.3);
      if (v2 < FRONT + 0.5 && cam.y > ceil) cam.y = ceil;
      return true;
    },
  };
}
