// Puts what thatch.py made into models/arch/thatch_kit.glb: made smaller, its straw's picture named (models/tex/straw.webp).
//   node thatch.mjs <work folder>
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url)), OUT = join(HERE, '../../../models/arch/thatch_kit.glb');
execFileSync('node', [join(HERE, 'shrink.mjs'), join(process.argv[2], 'thatch_kit.glb'), OUT]);
const b = readFileSync(OUT), n = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + n)), rest = b.subarray(20 + n);
J.images = [{ uri: '../tex/straw.webp', name: 'straw' }]; J.samplers = [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }]; J.textures = [{ source: 0, sampler: 0 }];
for (const m of J.materials) Object.assign(m, { pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 0.95 }, alphaMode: 'MASK', alphaCutoff: 0.42, doubleSided: true });
let s = JSON.stringify(J); while (Buffer.byteLength(s) % 4) s += ' '; const jb = Buffer.from(s), o = Buffer.alloc(20 + jb.length + rest.length); b.copy(o, 0, 0, 20); o.writeUInt32LE(o.length, 8); o.writeUInt32LE(jb.length, 12); jb.copy(o, 20); rest.copy(o, 20 + jb.length); writeFileSync(OUT, o); console.log('thatch_kit.glb', Math.round(o.length / 1024) + ' KB');
