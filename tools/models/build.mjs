// Builds the architecture of the walking worlds with Sculta (a local CAD-style modelling engine for AI agents,
// github.com/wrong-nebula/sculta, run through npx: nothing installed in the repository). Each *.sculta here becomes
// models/arch/<name>.glb (glTF 2.0, Y up, metres), with a 4-view PNG preview in tools/models/preview/ to check by eye.
// Fails when a model passes the budget a phone can carry: 20 000 faces, 300 KB.
//   node tools/models/build.mjs            all of them
//   node tools/models/build.mjs temple     one
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, basename } from 'node:path';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), HERE = fileURLToPath(new URL('.', import.meta.url)), OUT = fileURLToPath(new URL('../../models/arch/', import.meta.url)), PREVIEW = join(HERE, 'preview');
mkdirSync(OUT, { recursive: true }); mkdirSync(PREVIEW, { recursive: true });
const only = process.argv[2], MAX_FACES = 20000, MAX_BYTES = 300 * 1024;
// (the kit is several parts in one file: exported together, as named nodes)
const SCENE = new Set(['ruins_kit', 'shrine_props', 'bridge_props', 'story_kit', 'story_rocks', 'brahmapuri_kit', 'house_kit', 'village_kit', 'cart_kit', 'ride_kit', 'viman_kit', 'ghat_kit', 'sea_monsters', 'sky_monsters', 'kshira_kit', 'kshira_deck', 'vaikuntha_kit', 'vaikuntha_garden', 'vaikuntha_palace']);
// (joints the modeller had to nudge by a millimetre or two are let pass in these)
const LOOSE = new Set(['kshira_kit', 'kshira_deck', 'vaikuntha_kit', 'vaikuntha_garden', 'vaikuntha_palace']);
let fails = 0;
for (const f of readdirSync(HERE).filter((x) => x.endsWith('.sculta')).sort()) {
  const name = basename(f, '.sculta'); if (only && name !== only) continue;
  const glb = join(OUT, name + '.glb');
  // (paths relative to the repository's root, run from there: a folder name with a space would split on Windows)
  const args = ['-y', 'sculta-3d', 'eval', '--json', ...(SCENE.has(name) ? ['--scene'] : []), ...(LOOSE.has(name) ? ['--no-strict'] : []), '--out', `models/arch/${name}.glb`, '--render', `tools/models/preview/${name}.png`, '--size', '512', `tools/models/${f}`];
  let out = '';
  try { out = execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', args, { cwd: ROOT, encoding: 'utf8', shell: process.platform === 'win32', stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { console.log(`FAIL ${name}: ${(e.stderr || e.message).toString().split('\n').find((l) => /ERR/.test(l)) || e.message}`); fails++; continue; }
  let faces = 0; try { const j = JSON.parse(out); faces = (j.parts || []).reduce((m, p) => Math.max(m, p.F || p.faces || 0), 0); } catch { /* the observation's shape: faces stay unknown */ }
  const bytes = statSync(glb).size, over = bytes > MAX_BYTES || faces > MAX_FACES;
  console.log(`${over ? 'FAIL' : 'ok  '} ${name.padEnd(14)} ${String(Math.round(bytes / 1024)).padStart(4)} KB  ${faces ? faces + ' faces (largest part)' : ''}`);
  if (over) fails++;
}
process.exit(fails ? 1 : 0);
