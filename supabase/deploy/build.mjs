// Writes the trimmed copies of the game's data files that the judge and birth functions are deployed with:
// supabase/deploy/js/data/{janma,worlds,ripus}.js, each uploaded at its repository path (js/data/...). They hold only
// what js/life/judge.js reads, so the bundle does not carry the game's whole text (worlds.js alone would bring
// lokas.js and devatas.js with it). Run after any change to js/data/janma.js, ripus.js, worlds.js or the lokas and
// devatas it builds from, then deploy both functions again:
//   node supabase/deploy/build.mjs
// tests/server-copy.test.mjs fails while a copy is out of date.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../../', import.meta.url);
const pick = (o, ks) => Object.fromEntries(ks.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
const list = (a) => `[\n${a.map((x) => '  ' + JSON.stringify(x)).join(',\n')},\n]`;
const HEAD = (what) => `// Written by supabase/deploy/build.mjs from js/data/${what}: do not edit by hand. Only what js/life/judge.js reads.\n`;

export async function copies() {
  const imp = (p) => import(new URL(p, ROOT));
  const [J, { worldFor }, { RIPUS }, { WALKED }] = await Promise.all(['js/data/janma.js', 'js/data/worlds.js', 'js/data/ripus.js', 'js/life/judge.js'].map(imp));
  // every choice's option (its text too, for the oldest lives that name an option by its text), the yaksha's right
  // answers, the last thoughts and the endings that return
  const sits = J.SITUATIONS.map((s) => ({ id: s.id, options: s.options.map((o) => pick(o, ['text', 'g', 'tags', 'wrong', 'ripu', 'note'])) }));
  const janma = HEAD('janma.js')
    + `export const STAGES = [];\nexport const SITUATIONS = ${list(sits)};\n`
    + `export const YAKSHA = ${list(J.YAKSHA.map((q) => ({ id: q.id, a: [q.a[0]] })))};\n`
    + `export const LAST = { options: ${list(J.LAST.options.map((o) => pick(o, ['id', 'ripu'])))} };\n`
    + `export const ENDINGS = ${JSON.stringify(Object.fromEntries(Object.entries(J.ENDINGS).map(([k, v]) => [k, v.returns ? { returns: true } : {}])))};\n`;
  // the worlds a life walks: each station's id, kind and title (darshan and place are checked against them)
  const worlds = WALKED.map((id) => { const W = worldFor(id); return [id, { name: W.name, stations: W.stations.map((s) => pick(s, ['id', 'kind', 'title'])) }]; });
  const worldsSrc = HEAD('worlds.js') + `const W = {\n${worlds.map(([id, W]) => `  ${id}: ${JSON.stringify(W)},`).join('\n')}\n};\nexport const worldFor = (id) => W[id] || null;\n`;
  const ripus = HEAD('ripus.js') + `export const RIPUS = ${list(RIPUS.map((r) => pick(r, ['id', 'name', 'virtue'])))};\nexport const ripuById = (id) => RIPUS.find((r) => r.id === id);\n`;
  return { 'janma.js': janma, 'worlds.js': worldsSrc, 'ripus.js': ripus };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [f, src] of Object.entries(await copies())) { writeFileSync(new URL(`js/data/${f}`, import.meta.url), src); console.log('wrote supabase/deploy/js/data/' + f); }
}
