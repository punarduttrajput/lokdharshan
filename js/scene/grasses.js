// The grasses of Bhurloka (tools/models/blender/grass_kit.py): ten kinds, each clump an instance of one of three models of
// its kind by how near it stands, and none drawn beyond a few dozen steps. They sway, lean away from the yatri's feet,
// and thin out at the edge of what is drawn, so none is seen to appear. Where each grows is chosen in plantGrasses, from
// a random sequence of its own: the same at every visit, and nothing else in the world moves for it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadArch } from './arch.js';

// the yatri stands half as tall again as a person (yatri.js), so the grass does too; reach: how much further than the
// rest it is drawn (the tall ones are seen from afar)
const SIZE = 1.4, KINDS = { durva: 0.8, kusha: 1, munja: 1.5, kasha: 1.6, ushira: 1.3, meadow: 1, straw: 1, frost: 0.9, reeds: 1.6, barnyard: 1.1 };
const CELL = 14;

export function createGrasses({ scene, own, camera, low = false, time, dull = null }) {
  // how far each model is drawn, to its edge: close to, a few steps off, beyond (a phone never has the first)
  const NEAR = low ? 0 : 10, MID = low ? 11 : 24, REACH = low ? 40 : 66;
  const cells = new Map(), all = {}, U = { uTime: time, uWho: { value: new THREE.Vector3(0, -99, 0) } }; let drawn = null, gone = false, grown = 0;
  own({ dispose: () => { gone = true; } });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3();

  // one clump, its foot at (x, y, z); s: its size beside others of its kind; shade: how light it is (1: as painted)
  function add(kind, x, y, z, s = 1, turn = 0, shade = 1) {
    const e = { kind, x, z, shade, m: m4.compose(v.set(x, y, z), q.setFromAxisAngle(up, turn), sc.setScalar(s * SIZE)).toArray() }, k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
    let c = cells.get(k); if (!c) cells.set(k, c = { x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL, list: [] });
    c.list.push(e); all[kind] = (all[kind] || 0) + 1; grown++;
  }

  // one material for them all: painted in the points' colours, lit as the ground under it is (its normals turned mostly
  // to the sky, and the same on both faces), so a field reads as one soft thing and not as a thousand glints
  const mat = own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }));
  mat.onBeforeCompile = (sh) => {
    dull?.(sh); Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute float aTip; attribute float aReach; uniform float uTime; uniform vec3 uWho;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  objectNormal = normalize(mix(objectNormal, vec3(0., 1., 0.), .7));')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 foot = vec3(instanceMatrix[3]); float away = distance(cameraPosition, foot);
        // (gone small at the edge of its reach; and where it would stand in the eye)
        transformed *= smoothstep(aReach, aReach * .72, away) * smoothstep(1.2, 3.4, away);`)
      .replace('#include <project_vertex>', `vec4 mvPosition = instanceMatrix * vec4(transformed, 1.);
        { float gust = sin(uTime * 1.25 + foot.x * .21 + foot.z * .16) + .45 * sin(uTime * 2.9 + foot.x * .9 - foot.z * .7);
          mvPosition.xz += vec2(gust, .6 * cos(uTime * 1.05 + foot.z * .26 + foot.x * .05)) * aTip * .045;
          vec2 by = mvPosition.xz - uWho.xz; float d = length(by), near = smoothstep(1.7, .2, d) * step(abs(uWho.y - foot.y), 2.5);
          mvPosition.xz += by / max(d, .05) * near * min(aTip, .9) * .7; mvPosition.y -= near * aTip * .28; }
        mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);');
  };
  mat.customProgramCacheKey = () => 'grasses' + (dull ? '-dull' : '');

  // a kind's model as one mesh (its leaves and its plumes are one material here), each point told how high it stands in
  // the clump (aTip: what the wind has of it) and how far the kind is drawn
  function shape(gl, name, kind) {
    const o = gl.scene.getObjectByName(name); if (!o) return null; const parts = [];
    o.updateMatrixWorld(true); o.traverse((c) => { if (!c.isMesh) return; const g = new THREE.BufferGeometry(); g.setIndex(c.geometry.index.clone());
      // (the file's points are packed in bytes: laid out plainly here, so that they can be joined)
      for (const n of ['position', 'normal', 'color']) { const a = c.geometry.attributes[n], A = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { A[i * 3] = a.getX(i); A[i * 3 + 1] = a.getY(i); A[i * 3 + 2] = a.getZ(i); } g.setAttribute(n, new THREE.BufferAttribute(A, 3)); }
      parts.push(g); });
    const g = own(parts.length > 1 ? mergeGeometries(parts) : parts[0]), p = g.attributes.position, tip = new Float32Array(p.count); g.computeBoundingBox(); const top = g.boundingBox.max.y;
    for (let i = 0; i < p.count; i++) tip[i] = Math.max(0, p.getY(i) / top) ** 1.7 * top * SIZE;
    g.setAttribute('aTip', new THREE.BufferAttribute(tip, 1)); g.setAttribute('aReach', new THREE.BufferAttribute(new Float32Array(p.count).fill(REACH * KINDS[kind]), 1)); return g;
  }
  const ready = () => Promise.all([loadArch('grass_kit'), low ? null : loadArch('grass_near')]).then(([kit, near]) => {
    if (gone) return; const made = {};
    for (const kind in all) made[kind] = [near && shape(near, `${kind}_0`, kind), shape(kit, `${kind}_1`, kind), shape(kit, `${kind}_2`, kind)].map((g, i) => {
      if (!g) return null; const n = i === 0 ? Math.min(24, all[kind]) : i === 1 ? Math.min(low ? 90 : 260, all[kind]) : all[kind];
      const im = own(new THREE.InstancedMesh(g, mat, n)); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); im.count = 0; im.visible = im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; scene.add(im); return im;
    });
    drawn = made; last.x = 1e9;
  }).catch((e) => console.warn('The grasses did not load', e));

  // which clumps, and as which model: looked at again when the eye has moved some steps, or turned
  const last = new THREE.Vector3(1e9, 0, 0), dir = new THREE.Vector3(); let yaw = 9, steepWas = false;
  function put(im, e) { if (im.count >= im.instanceMatrix.count) return false; const i = im.count++; im.instanceMatrix.array.set(e.m, i * 16); im.instanceColor.array.fill(e.shade, i * 3, i * 3 + 3); return true; }
  function update() {
    if (!drawn) return; const c = camera.position; camera.getWorldDirection(dir);
    const h = Math.atan2(dir.x, dir.z), steep = Math.abs(dir.y) > 0.55, turned = Math.abs(Math.atan2(Math.sin(h - yaw), Math.cos(h - yaw)));
    if (steep === steepWas && (steep || turned < 0.14) && Math.hypot(c.x - last.x, c.z - last.z) < 2.5) return;
    last.copy(c); yaw = h; steepWas = steep;
    const half = Math.atan(Math.tan(camera.fov * 0.00873) * camera.aspect) + 0.3, cone = steep || half > 1.5 ? -2 : Math.cos(half), hx = Math.sin(h), hz = Math.cos(h), far = REACH * 1.6 + CELL;
    for (const k in drawn) for (const im of drawn[k]) if (im) im.count = 0;
    for (const s of cells.values()) {
      const cx = s.x - c.x, cz = s.z - c.z, d = Math.hypot(cx, cz); if (d > far || (d > CELL * 2 && cx * hx + cz * hz < (cone - 0.25) * d)) continue;
      for (const e of s.list) {
        const dx = e.x - c.x, dz = e.z - c.z, l = Math.hypot(dx, dz), D = drawn[e.kind], k = KINDS[e.kind]; if (l > REACH * k || (l > 8 && dx * hx + dz * hz < cone * l)) continue;
        const i = D[0] && l < NEAR ? 0 : l < MID * k ? 1 : 2; if (!put(D[i], e) && i < 2) put(D[i + 1], e);
      }
    }
    for (const k in drawn) for (const im of drawn[k]) { if (!im) continue; im.visible = im.count > 0; if (!im.visible) continue; for (const [b, k] of [[im.instanceMatrix, 16], [im.instanceColor, 3]]) { b.clearUpdateRanges(); b.addUpdateRange(0, im.count * k); b.needsUpdate = true; } }
  }
  return { add, ready, update, who: U.uWho.value, get count() { return grown; } };
}

// Where each kind grows. W: the land as realWorlds.js knows it. The way is followed, not searched for: clumps are set
// down in families beside it, each family of one kind, as its climate has it; then the banks, and the places of their own
export function plantGrasses(G, W, { low = false } = {}) {
  const { rng, curve, field, steep, land, offWay, pathD, stationD, riverD, climate, clear, WL, glades, yards, yard, lawns, noise } = W, r = rng(5151), TALL = { munja: 1, kasha: 1, reeds: 1, ushira: 1 };
  // may it stand here? (low grass comes to the edge of the way; tall grass keeps back, and leaves the view open)
  const ok = (kind, x, z, h, wet) => { if (!land(x, z) && !wet) return false; const p = pathD(x, z), t = TALL[kind]; return p > (t ? 5.5 : 2.3) && stationD(x, z) > (t ? 13 : 8.6) && offWay(x, z) && steep(x, z) < 0.45 && h < 34 && h > WL + (wet ? -0.35 : 0.35) && clear(x, z); };
  const family = (kind, x, z, n, wide, size = [0.75, 1.15], wet = false, more = null) => {
    let k = 0; for (let i = 0; i < n * 2 && k < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * wide, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d, h = field(px, pz); if (!ok(kind, px, pz, h, wet) || (more && !more(px, pz, h))) continue; G.add(kind, px, h - 0.03, pz, size[0] + r() * (size[1] - size[0]), r() * 6.283, 0.78 + r() * 0.36); k++; } return k; };
  // ---- beside the way ----
  const P = curve.getSpacedPoints(700), want = low ? 5200 : 13000; let made = 0;
  for (let i = 0; i < 9000 && made < want; i++) {
    const at = Math.floor(r() * 699), a = P[at], b = P[at + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, off = (2.6 + Math.pow(r(), 1.6) * 24) * (r() < 0.5 ? -1 : 1), x = a.x + ((b.z - a.z) / l) * off, z = a.z - ((b.x - a.x) / l) * off;
    if (riverD(x, z) < 7 || noise(x * 0.03 + 40, z * 0.03) < 0.3) continue; // (bare ground between the drifts)
    const c = climate(x, z), cold = c.cold + c.alpine + c.himavan, u = r(); if (cold > 0.45 && r() < 0.45) continue; // (the warm lands are the greener)
    const kind = cold > 0.45 ? (cold > 0.8 || u < 0.6 ? 'frost' : u < 0.85 ? 'meadow' : 'durva') : c.arid > 0.42 ? (u < 0.84 ? 'straw' : u < 0.93 ? 'kusha' : 'munja') : u < 0.5 ? 'meadow' : u < 0.76 ? 'durva' : u < 0.84 ? 'kusha' : u < 0.9 ? 'barnyard' : u < 0.95 ? 'munja' : 'ushira';
    const [n, wide] = { meadow: [17, 3.4], durva: [22, 2.8], straw: [12, 3.2], frost: [13, 2.8], kusha: [5, 1.8], munja: [2, 3.5], barnyard: [7, 2.6], ushira: [4, 2.6] }[kind]; made += family(kind, x, z, n, wide);
  }
  // ---- the banks: reeds with their feet in the water, kasha above them, ushira where it is damp ----
  let bank = low ? 800 : 2100; for (let i = 0; i < 36000 && bank > 0; i++) {
    const x = (r() - 0.5) * 760, z = (r() - 0.5) * 760, h = field(x, z); if (h < WL - 0.3 || h > WL + 2.6 || riverD(x, z) > 24 || !land(x, z)) continue; const c = climate(x, z), cold = c.cold + c.himavan;
    if (h < WL + 0.3) bank -= cold > 0.6 ? 0 : family('reeds', x, z, 5, 2.2, [0.7, 1.05], true, (px, pz, ph) => ph < WL + 0.4);
    else if (cold < 0.5) bank -= r() < 0.7 ? family('kasha', x, z, 6, 3.4, [0.75, 1.1]) : family('ushira', x, z, 5, 3, [0.75, 1.1]);
  }
  // ---- the places of their own ----
  const round = (kind, x, z, r0, r1, n, size) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, d = r0 + r() * (r1 - r0); family(kind, x + Math.sin(a) * d, z + Math.cos(a) * d, 1, 0.8, size); } };
  const k = low ? 0.5 : 1; if (glades) { round('barnyard', glades.gates.x, glades.gates.z, 15.6, 22, 90 * k); for (const id of ['dove', 'healer', 'lotus']) round('kusha', glades[id].x, glades[id].z, glades[id].r + 0.4, glades[id].r + 5, 26 * k); }
  for (const [x, z] of yards) round('durva', x, z, yard + 0.5, yard + 10, 170 * k); // the village's edge
  for (const [x, z] of lawns) round('durva', x, z, 9, 19, 120 * k); // the lawns of the shrines
  // the rishi's hilltop: kusha round his fire, for his seat and his rites, and soft grass to its edge
  if (W.rishi) for (const [kind, n, r0, r1] of [['kusha', 34, 5, 8.5], ['meadow', 70, 8, 16.5], ['durva', 60, 5, 16]]) for (let i = 0; i < n * k; i++) { const a = r() * 6.283, d = r0 + r() * (r1 - r0), x = W.rishi.x + Math.cos(a) * d, z = W.rishi.z + Math.sin(a) * d; if (kind === 'kusha' && Math.abs(x - W.rishi.x) < 2 && z > W.rishi.z) continue; G.add(kind, x, field(x, z) - 0.03, z, 0.75 + r() * 0.35, r() * 6.283, 0.8 + r() * 0.3); }
}
