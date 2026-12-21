// Run: node tests/server-copy.test.mjs
// The judge and birth functions are deployed with trimmed copies of js/data/janma.js and worlds.js
// (supabase/deploy/js/data/*.js, written by supabase/deploy/build.mjs and uploaded at the paths js/data/*.js). They
// must say exactly what the game's own files say about everything the judge reads.
// Two checks: the fields build.mjs is known to copy, and, so that a field the judge (or karma.js) begins to read is
// not missed when build.mjs is not told, every value the judge actually reads while replaying an act of every kind
// against every situation, answer, shrine, place, last thought and ending (the data wrapped to note each read).
import { readFileSync, mkdtempSync, mkdirSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const root = fileURLToPath(new URL('..', import.meta.url));
const imp = (p) => import(pathToFileURL(root + p));
const real = await imp('/js/data/janma.js'), copy = await imp('/supabase/deploy/js/data/janma.js');
let bad = 0; const eq = (a, b, m) => { if (JSON.stringify(a ?? null) !== JSON.stringify(b ?? null)) { bad++; console.log('FAIL', m, JSON.stringify(a), '≠', JSON.stringify(b)); } };
eq(real.SITUATIONS.map((s) => s.id), copy.SITUATIONS.map((s) => s.id), 'situation ids');
// (text too: the judge matches the oldest lives' choices by it)
for (const S of real.SITUATIONS) { const C = copy.SITUATIONS.find((x) => x.id === S.id); eq(S.options.length, C?.options.length, `${S.id}: options`); S.options.forEach((o, k) => { for (const f of ['text', 'g', 'tags', 'wrong', 'ripu', 'note']) eq(o[f], C?.options[k]?.[f], `${S.id}#${k}.${f}`); }); }
eq(real.YAKSHA.map((q) => [q.id, q.a, q.right]), copy.YAKSHA.map((q) => [q.id, q.a, q.right]), 'the yaksha’s questions');
eq(real.LAST.options.map((o) => [o.id, o.ripu]), copy.LAST.options.map((o) => [o.id, o.ripu]), 'last thoughts');
eq(Object.entries(real.ENDINGS).map(([k, v]) => [k, !!v.returns]), Object.entries(copy.ENDINGS).map(([k, v]) => [k, !!v.returns]), 'endings');

// the worlds a life walks: the shrines (darshan) and places the judge accepts
const { WALKED } = await imp('/js/life/judge.js');
const rw = await imp('/js/data/worlds.js'), cw = await imp('/supabase/deploy/js/data/worlds.js');
for (const id of WALKED) { const R = rw.worldFor(id), C = cw.worldFor(id); eq(R?.name, C?.name, `${id}: name`); eq(R?.stations.map((s) => [s.id, s.kind, s.title]), C?.stations.map((s) => [s.id, s.kind, s.title]), `${id}: stations`); }

// ---- every value the judge reads ----
// The judge is loaded from a scratch folder whose js/data files hand it the game's own data, wrapped so that each
// property read is noted by its path (SITUATIONS.3.options.1.g, worldFor(bhur).stations.2.title, ...). Each path
// read must give the same value in the server's copy (each value read, not the whole object it sits in: the copy is
// trimmed).
const tmp = mkdtempSync(join(tmpdir(), 'lok-copy-'));
mkdirSync(join(tmp, 'js/life'), { recursive: true }); mkdirSync(join(tmp, 'js/data'), { recursive: true });
for (const f of ['judge.js', 'karma.js']) copyFileSync(join(root, 'js/life', f), join(tmp, 'js/life', f));
const reads = new Set();
globalThis.__lokRead = (p) => reads.add(p);
const TRACK = `const track = (v, path) => (v && typeof v === 'object') ? new Proxy(v, { get(o, k) { const x = Reflect.get(o, k); if (typeof k === 'string') { globalThis.__lokRead(path + '.' + k); return track(x, path + '.' + k); } return typeof x === 'function' ? x.bind(o) : x; } }) : v;\n`;
const realJ = pathToFileURL(root + '/js/data/janma.js').href, realW = pathToFileURL(root + '/js/data/worlds.js').href;
writeFileSync(join(tmp, 'js/data/janma.js'), `import * as R from '${realJ}';\n${TRACK}`
  + ['SITUATIONS', 'LAST', 'ENDINGS', 'YAKSHA', 'STAGES'].map((n) => `export const ${n} = track(R.${n}, '${n}');\n`).join(''));
writeFileSync(join(tmp, 'js/data/worlds.js'), `import * as R from '${realW}';\n${TRACK}export const worldFor = (id) => track(R.worldFor(id), 'worldFor(' + id + ')');\n`);
const J = await import(pathToFileURL(join(tmp, 'js/life/judge.js')).href);
// a life of each kind of act, against every name the data gives it
const stations = WALKED.flatMap((id) => rw.worldFor(id)?.stations || []), names = [...stations.map((s) => s.title), ...WALKED.map((id) => rw.worldFor(id)?.name)];
const lives = [];
for (const S of real.SITUATIONS) S.options.forEach((o, k) => { lives.push([{ seq: 0, t: 6, type: 'choice', data: { id: S.id, k } }]); lives.push([{ seq: 0, t: 6, type: 'choice', data: { id: S.id, option: { text: o.text } } }]); });
for (const Q of real.YAKSHA) Q.a.forEach((_, k) => lives.push([{ seq: 0, t: 6, type: 'answer', data: { q: Q.id, k } }]));
lives.push(names.flatMap((name, k) => [{ seq: 2 * k, t: 6, type: 'darshan', data: { name } }, { seq: 2 * k + 1, t: 6, type: 'place', data: { name } }]));
lives.push([{ seq: 0, t: 20, type: 'slay', data: { what: 'rakshasa', protecting: true, whom: 'the village' } }, { seq: 1, t: 20, type: 'errand', data: { name: 'the village' } },
  { seq: 2, t: 20, type: 'offer', data: { amount: 10, where: 'Vishnu' } }, { seq: 3, t: 20, type: 'harm', data: { what: 'deer' } }]);
const causes = [{ kind: 'age', t: 60 }, { kind: 'slain', protecting: true, t: 21 }];
for (const ev of lives) for (const cause of causes) for (const o of real.LAST.options) J.judgeLife(ev, { cause, last: o.id, tapas0: 300 });
// and every ending the verdict can give, for its samskara
for (const v of Object.keys(real.ENDINGS)) J.judgeLife([], { cause: { kind: 'age' }, last: v === 'vaikuntha' || v === 'grace' ? 'name' : null });
const at = (o, path) => path.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
const from = (D, W, p) => { const m = /^worldFor\(([^)]*)\)(.*)$/.exec(p); return m ? at(W.worldFor(m[1]), m[2].slice(1)) : at(D, p); };
let n = 0;
for (const p of reads) {
  const a = from(real, rw, p), b = from(copy, cw, p);
  if (typeof a === 'function' || (a && typeof a === 'object')) continue; // (an object's own reads are noted by their paths)
  n++; eq(a, b, `the judge reads ${p}, which the server's copy does not hold as the game does`);
}
console.log(`(${n} values the judge read, checked against the copy)`);
rmSync(tmp, { recursive: true, force: true });

// and the files are what the build writes now
const { copies } = await imp('/supabase/deploy/build.mjs');
for (const [f, src] of Object.entries(await copies())) eq(readFileSync(root + '/supabase/deploy/js/data/' + f, 'utf8').replace(/\r\n/g, '\n'), src, `supabase/deploy/js/data/${f} is not what build.mjs writes`);
console.log(bad ? `FAIL ${bad} differences: add what the judge reads to supabase/deploy/build.mjs, run it and redeploy both functions` : 'ok   the server copies of janma.js and worlds.js match the game');
process.exit(bad ? 1 : 0);
