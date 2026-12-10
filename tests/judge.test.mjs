// Run: node tests/judge.test.mjs
import { pathToFileURL, fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const { judgeLife, toEvents } = await import(pathToFileURL(root + '/js/life/judge.js'));
const { rule, verdict, birthOf } = await import(pathToFileURL(root + '/js/life/karma.js'));
const { SITUATIONS } = await import(pathToFileURL(root + '/js/data/janma.js'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

// a browser-style ledger, built the way soul.record does
const L = { g: { s: 0, r: 0, t: 0 }, punya: 0, papa: 0, tags: {}, wrongs: [], yields: {}, ledger: [] };
const rec = (type, data) => { const r = rule(type, data); L.ledger.push({ t: 1, type, ...data, punya: r.punya || 0, papa: r.papa || 0, g: r.g || null, note: r.note });
  L.punya += r.punya || 0; L.papa += r.papa || 0; if (r.g) for (const k in r.g) L.g[k] += r.g[k]; (r.tags || []).forEach((x) => { L.tags[x] = (L.tags[x] || 0) + 1; }); if (r.wrong != null) L.wrongs.push(r.wrong); if (r.ripu) L.yields[r.ripu] = (L.yields[r.ripu] || 0) + 1; };
const S = SITUATIONS[0];
rec('darshan', { name: 'Vishnu', dawn: true }); rec('place', { name: 'The village' }); rec('slay', { what: 'rakshasa', protecting: true, whom: 'the village' });
rec('choice', { id: S.id, k: 0, option: S.options[0] }); rec('tend', { what: 'cow' }); rec('siddhi', { name: 'Laghima' }); rec('siddhi_show', { name: 'Mahima' });
rec('offer', { amount: 5, where: 'Shiva' }); rec('harm', { what: 'deer' });
const j = judgeLife(toEvents(L.ledger), { g: { s: 0, r: 0, t: 0 }, cause: { kind: 'age' }, last: 'self' });
ok(j.punya === L.punya && j.papa === L.papa, `replay matches the browser: punya ${j.punya}/${L.punya}, papa ${j.papa}/${L.papa}`);
ok(JSON.stringify(j.g) === JSON.stringify(L.g), `gunas match ${JSON.stringify(j.g)}`);
ok(j.end === verdict({ ...L, cause: { kind: 'age' }, last: 'self' }), `verdict ${j.end}`);
ok(j.practice === 15, 'practice from the siddhi gained');

// a client that cheats
const cheat = [...toEvents(L.ledger)];
for (let i = 0; i < 50; i++) cheat.push({ seq: 100 + i, type: 'darshan', data: { name: 'Vishnu', dawn: true } });
cheat.push({ seq: 200, type: 'choice', data: { id: S.id, k: 0, option: { g: { s: 99 }, tags: ['dana'] } } });
cheat.push({ seq: 201, type: 'choice', data: { id: 'nope', k: 0 } });
cheat.push({ seq: 202, type: 'offer', data: { amount: -500, where: 'x' } });
cheat.push({ seq: 203, type: 'siddhi', data: { name: 'Ishitva' } });
const c = judgeLife(cheat, { g: { s: 50 }, cause: { kind: 'age' } });
ok(c.punya === j.punya && c.papa === j.papa, `repeats, forged options, a negative offer and unknown siddhis add nothing (${c.punya})`);
ok(c.g.s <= j.g.s + 2, `starting gunas clamped (s ${c.g.s})`);
const choiceOnly = judgeLife([{ seq: 0, type: 'choice', data: { id: S.id, k: 0, option: { g: { s: 99 } } } }]);
ok(choiceOnly.g.s === (S.options[0].g?.s || 0), 'a choice is read from the situation, not the event');
const legacy = judgeLife([{ seq: 0, type: 'choice', data: { id: S.id, option: S.options[1] } }]);
ok(legacy.counted === 1, 'an old event with no index is matched by its text');
ok(judgeLife([], {}).end === null, 'no verdict while the life goes on');
const n = judgeLife([{ seq: 0, type: 'harm', data: { what: 'deer' } }, { seq: 1, type: 'harm', data: { what: 'deer' } }], { cause: { kind: 'slain' } });
ok(n.end === 'naraka' && n.naraka === 15 && n.samskara, `naraka ${n.naraka}, samskara ${n.samskara?.why}`);

// birth
const b = birthOf({ samskara: { lean: 't', g: { t: 9 } }, boons: ['ashram', 'long'], practice: 61 }, () => 0.5);
ok(b.lean === 's' && b.g.t === 2 && b.span === 84 && b.tapas === 30, `birth: ${b.place}, g ${JSON.stringify(b.g)}, span ${b.span}, tapas ${b.tapas}`);
process.exit(fails ? 1 : 0);
