// Makes a Blender-made GLB lighter, losing nothing the eye can see: normals to bytes (KHR_mesh_quantization, which
// three.js's GLTFLoader reads by itself), colours, joints and weights to bytes, turning in the clips to shorts; still
// bones to one key; equal accessors written once. Positions stay as floats (the scale finish of kshira.js reads them).
//   node shrink.mjs in.glb out.glb
import { readFileSync, writeFileSync } from 'node:fs';
const [, , IN, OUT] = process.argv;
const buf = readFileSync(IN), jl = buf.readUInt32LE(12), J = JSON.parse(buf.subarray(20, 20 + jl).toString('utf8')), bin = buf.subarray(20 + jl + 8);
const CT = { 5120: [1, 'readInt8', 127], 5121: [1, 'readUInt8', 255], 5122: [2, 'readInt16LE', 32767], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 1], 5126: [4, 'readFloatLE', 1] }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const read = (i) => { if (J.accessors[i].data) return J.accessors[i].data; const a = J.accessors[i], v = J.bufferViews[a.bufferView], [sz, fn, mx] = CT[a.componentType], n = NC[a.type], st = v.byteStride || sz * n, o = (v.byteOffset || 0) + (a.byteOffset || 0), out = new Array(a.count);
  for (let k = 0; k < a.count; k++) { const e = out[k] = new Array(n); for (let c = 0; c < n; c++) { const x = bin[fn](o + k * st + c * sz); e[c] = a.normalized ? Math.max(-1, x / mx) : x; } } return out; };
const use = {}; // accessor → what it is for
for (const m of J.meshes || []) for (const p of m.primitives) { for (const [k, i] of Object.entries(p.attributes)) use[i] = k.replace(/_\d+$/, ''); if (p.indices != null) use[p.indices] = 'INDEX'; for (const t of p.targets || []) for (const [k, i] of Object.entries(t)) use[i] = 'T' + k; }
for (const s of J.skins || []) if (s.inverseBindMatrices != null) use[s.inverseBindMatrices] = 'IBM';
for (const a of J.animations || []) { for (const c of a.channels) use[a.samplers[c.sampler].output] = c.target.path === 'rotation' ? 'ROT' : 'KEY'; for (const s of a.samplers) use[s.input] = 'TIME'; }
const parts = [], views = [], accs = [], seen = new Map(); let at = 0;
function put(arr, meta, target, stride) {
  const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), key = JSON.stringify(meta) + target + b.toString('base64'); if (seen.has(key)) return seen.get(key);
  const v = { buffer: 0, byteOffset: at, byteLength: b.length }; if (target) v.target = target; if (stride) v.byteStride = stride; views.push(v); parts.push(b); at += b.length; const pad = (4 - at % 4) % 4; if (pad) { parts.push(Buffer.alloc(pad)); at += pad; }
  accs.push({ bufferView: views.length - 1, ...meta }); seen.set(key, accs.length - 1); return accs.length - 1;
}
function conv(i, over = null) {
  const a = J.accessors[i], u = use[i], d = over || read(i), n = NC[a.type], base = { count: d.length, type: a.type }, mm = a.min && !over ? { min: a.min, max: a.max } : {};
  if (u === 'NORMAL') { const o = new Int8Array(d.length * 4); d.forEach((e, k) => { const l = Math.hypot(...e) || 1; for (let c = 0; c < 3; c++) o[k * 4 + c] = Math.round(e[c] / l * 127); }); return put(o, { ...base, componentType: 5120, normalized: true }, 34962, 4); }
  if (u === 'COLOR') { const o = new Uint8Array(d.length * 4).fill(255); d.forEach((e, k) => { for (let c = 0; c < 3; c++) o[k * 4 + c] = Math.round(Math.min(1, Math.max(0, e[c])) * 255); }); return put(o, { ...base, type: 'VEC4', componentType: 5121, normalized: true }, 34962, 4); }
  if (u === 'JOINTS') { const o = new Uint8Array(d.length * 4); d.forEach((e, k) => o.set(e, k * 4)); return put(o, { ...base, componentType: 5121 }, 34962, 4); }
  if (u === 'WEIGHTS') { const o = new Uint8Array(d.length * 4); d.forEach((e, k) => { const s = e.reduce((x, y) => x + y, 0) || 1, q = e.map((x) => Math.round(x / s * 255)); q[e.indexOf(Math.max(...e))] += 255 - q.reduce((x, y) => x + y, 0); o.set(q, k * 4); }); return put(o, { ...base, componentType: 5121, normalized: true }, 34962, 4); }
  if (u === 'ROT') { const o = new Int16Array(d.length * 4); d.forEach((e, k) => e.forEach((x, c) => { o[k * 4 + c] = Math.round(Math.max(-1, Math.min(1, x)) * 32767); })); return put(o, { ...base, componentType: 5122, normalized: true }); }
  if (u === 'INDEX') { const mx = Math.max(...J.meshes.map(() => 0), d.reduce((m, e) => Math.max(m, e[0]), 0)), o = mx < 65535 ? new Uint16Array(d.length) : new Uint32Array(d.length); d.forEach((e, k) => { o[k] = e[0]; }); return put(o, { ...base, componentType: mx < 65535 ? 5123 : 5125 }, 34963); }
  const o = new Float32Array(d.length * n); d.forEach((e, k) => o.set(e, k * n));
  if (over && u === 'TIME') { mm.min = [Math.min(...d.map((e) => e[0]))]; mm.max = [Math.max(...d.map((e) => e[0]))]; }
  return put(o, { ...base, componentType: 5126, ...mm }, /^(IBM|KEY|TIME)$/.test(u) ? undefined : 34962, u === 'POSITION' || u === 'TPOSITION' ? 12 : undefined);
}
let quant = false;
// points alike once rounded are made one, and a place on the skin that is never used is left out
for (const m of J.meshes || []) for (const p of m.primitives) { if (p.targets || p.indices == null || use[p.indices] === 'WELD') continue;
  for (const k in p.attributes) if (k.startsWith('TEXCOORD') && read(p.attributes[k]).every((e) => e[0] === 0 && (e[1] === 0 || e[1] === 1))) delete p.attributes[k];
  const A = Object.entries(p.attributes).map(([k, i]) => [k, i, read(i), k === 'NORMAL' ? 127 : /^(COLOR|WEIGHTS)/.test(k) ? 255 : 1e5]), n = A[0][2].length, to = new Int32Array(n), keep = [], had = new Map();
  for (let v = 0; v < n; v++) { const key = A.map(([, , d, q]) => d[v].map((x) => Math.round(x * q)).join()).join('|'); if (!had.has(key)) { had.set(key, keep.length); keep.push(v); } to[v] = had.get(key); }
  for (const [k, i, d] of A) { const a = J.accessors[i], w = J.accessors.push({ ...a, count: keep.length, data: keep.map((v) => d[v]) }) - 1; use[w] = use[i]; p.attributes[k] = w; }
  const w = J.accessors.push({ ...J.accessors[p.indices], data: read(p.indices).map((e) => [to[e[0]]]) }) - 1; use[w] = 'INDEX'; p.indices = w; }
for (const m of J.meshes || []) for (const p of m.primitives) { for (const k in p.attributes) { if (k === 'NORMAL') quant = true; p.attributes[k] = conv(p.attributes[k]); } if (p.indices != null) p.indices = conv(p.indices); p.targets = p.targets?.map((t) => Object.fromEntries(Object.entries(t).filter(([k]) => k !== 'NORMAL').map(([k, i]) => [k, conv(i)]))); if (!p.targets) delete p.targets; }
for (const s of J.skins || []) if (s.inverseBindMatrices != null) s.inverseBindMatrices = conv(s.inverseBindMatrices);
for (const a of J.animations || []) for (const s of a.samplers) {
  const o = read(s.output), t = read(s.input), eps = use[s.output] === 'ROT' ? 4e-4 : 2e-4, still = o.every((e) => e.every((x, c) => Math.abs(x - o[0][c]) < eps));
  if (still && o.length > 2) { s.input = conv(s.input, [t[0], t[t.length - 1]]); s.output = conv(s.output, [o[0], o[0]]); continue; }
  // keys that lie on the line between their neighbours are dropped (a turn of under a tenth of a degree is not seen)
  const lin = (s.interpolation || 'LINEAR') === 'LINEAR', keep = [0]; if (lin) { let i = 0; const tol = use[s.output] === 'ROT' ? 1.1e-3 : 6e-4;
    while (i < o.length - 1) { let j = i + 1; for (; j < o.length - 1; j++) { let ok = true; for (let q = i + 1; q <= j && ok; q++) { const u = (t[q][0] - t[i][0]) / (t[j + 1][0] - t[i][0]); ok = o[q].every((x, c) => Math.abs(x - (o[i][c] + (o[j + 1][c] - o[i][c]) * u)) < tol); } if (!ok) break; } keep.push(j); i = j; } }
  const K = lin ? keep : o.map((_, k) => k); s.input = conv(s.input, K.map((k) => t[k])); s.output = conv(s.output, K.map((k) => o[k]));
}
J.accessors = accs; J.bufferViews = views; J.buffers = [{ byteLength: at }];
if (quant) for (const k of ['extensionsUsed', 'extensionsRequired']) J[k] = [...new Set([...(J[k] || []), 'KHR_mesh_quantization'])];
let js = Buffer.from(JSON.stringify(J), 'utf8'); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]); const body = Buffer.concat(parts), h = Buffer.alloc(20), c = Buffer.alloc(8);
h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + body.length, 8); h.writeUInt32LE(js.length, 12); h.writeUInt32LE(0x4e4f534a, 16); c.writeUInt32LE(body.length, 0); c.writeUInt32LE(0x004e4942, 4);
writeFileSync(OUT, Buffer.concat([h, js, c, body])); console.log(OUT.split(/[\\/]/).pop(), `${(buf.length / 1024) | 0} KB → ${((28 + js.length + body.length) / 1024) | 0} KB`);
