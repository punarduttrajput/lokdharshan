// Puts what forest.py made into models/: each file made smaller (shrink.mjs), its materials given their pictures by name
// (shared files beside them, so that every tree reads the same ones), and the pictures themselves into models/tex/.
//   node forest.mjs <work folder>
import { readFileSync, writeFileSync, copyFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url)), W = process.argv[2], OUT = join(HERE, '../../../models');
const TEX = { Bark_NormalTree: ['tex/bark_india.webp', 'tex/bark_india_normal.webp'], Leaves_NormalTree: ['tex/leaves_india.webp'], Leaves_Pine: ['tex/leaves_india.webp'], Leaves_Bush: ['tex/leaves_india.webp'], Rocks: ['../img/terrain/rock_diff.webp', '../img/terrain/rock_nor.webp'] };
for (const f of readdirSync(W)) if (/^(tree\d|tree_kadamba|tree_banyan|pine\d|bush2?|rock\d)\.glb$/.test(f)) {
  execFileSync('node', [join(HERE, 'shrink.mjs'), join(W, f), join(OUT, f)]);
  const b = readFileSync(join(OUT, f)), n = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + n)), rest = b.subarray(20 + n);
  J.images = []; J.textures = []; J.samplers = [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }];
  const tex = (uri) => { let i = J.images.findIndex((x) => x.uri === uri); if (i < 0) { i = J.images.push({ uri, name: uri.split('/').pop() }) - 1; J.textures.push({ source: i, sampler: 0 }); } return { index: i }; };
  for (const m of J.materials) { const T = TEX[m.name]; if (!T) continue; m.pbrMetallicRoughness = { baseColorTexture: tex(T[0]), metallicFactor: 0, roughnessFactor: 0.88 }; if (T[1]) m.normalTexture = tex(T[1]); if (/^Leaves/.test(m.name)) m.alphaMode = 'BLEND'; m.doubleSided = /^Leaves/.test(m.name); }
  let s = JSON.stringify(J); while (Buffer.byteLength(s) % 4) s += ' '; const jb = Buffer.from(s), o = Buffer.alloc(20 + jb.length + rest.length); b.copy(o, 0, 0, 20); o.writeUInt32LE(o.length, 8); o.writeUInt32LE(jb.length, 12); jb.copy(o, 20); rest.copy(o, 20 + jb.length); writeFileSync(join(OUT, f), o); console.log(f, Math.round(o.length / 1024) + ' KB');
}
for (const f of ['leaves_india', 'bark_india', 'bark_india_normal', 'trees_far']) if (existsSync(join(W, f + '.webp'))) copyFileSync(join(W, f + '.webp'), join(OUT, 'tex', f + '.webp'));
