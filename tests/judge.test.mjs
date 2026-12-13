// Run: node tests/judge.test.mjs
import { pathToFileURL, fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const { judgeLife, toEvents } = await import(pathToFileURL(root + '/js/life/judge.js'));
const { rule, verdict, birthOf, SIDDHIS } = await import(pathToFileURL(root + '/js/life/karma.js'));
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
cheat.push({ seq: 203, type: 'siddhi', data: { name: 'Kamavasayita' } }); // the Bhagavata's eighth, not in this game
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

// Phase D: the story missions, the yaksha, the vows and the astras
const { YAKSHA } = await import(pathToFileURL(root + '/js/data/janma.js'));
const D = [
  { type: 'answer', data: { q: YAKSHA[0].id, k: 0, right: true } },          // right: +3, jnana
  { type: 'answer', data: { q: YAKSHA[1].id, k: 2, right: true } },          // claims right, but index 2 is wrong: 0
  { type: 'answer', data: { q: YAKSHA[0].id, k: 0, right: true } },          // the same question again: 0
  { type: 'answer', data: { q: 'nope', k: 0, right: true } },                // no such question: 0
  { type: 'vrata', data: { name: 'Ekadashi' } }, { type: 'vrata', data: { name: 'Ekadashi' } }, { type: 'vrata', data: { name: 'Diwali' } }, // +5 once; unknown: 0
  { type: 'astra', data: { name: 'Agneya' } }, { type: 'astra', data: { name: 'Brahmastra' } },       // +2; unknown: 0
  { type: 'protect', data: { name: 'the rishi’s fire' } }, { type: 'protect', data: { name: 'everyone' } }, // +6; unknown: 0
  { type: 'drink', data: {} }, { type: 'drink', data: {} },                  // +2 papa once
].map((e, seq) => ({ seq, ...e }));
const d = judgeLife(D, { cause: { kind: 'age' } });
ok(d.punya === 3 + 5 + 2 + 6 && d.papa === 2, `the yaksha's answers checked by index, unknown names and repeats ignored (punya ${d.punya}, papa ${d.papa})`);
ok(d.tags.jnana === 1 && d.tags.bhakti === 1, `one answer is jnana, one vow is bhakti (${JSON.stringify(d.tags)})`);
ok(SITUATIONS.filter((s) => s.stage === 'mission').length === 6, 'the six story choices are kept out of the random pool (stage "mission")');

// ---- Phase E: the last four siddhis, vashitva's calming, the siddha, Bali and Bhogavati ----
const E = [
  { type: 'siddhi', data: { name: 'Vashitva' } }, { type: 'siddhi', data: { name: 'Prapti' } },   // +3 each; practice 280
  { type: 'calm', data: { what: 'rakshasa' } }, { type: 'calm', data: { what: 'bhuta', protecting: true, whom: 'the siddha' } }, // +3, +8
  { type: 'protect', data: { name: 'the siddha' } },                                                // +6
  { type: 'choice', data: { id: 'bali', k: 0 } },                                                   // s 2: +6, bhakti
  { type: 'choice', data: { id: 'bhogavati', k: 2 } },                                              // t 2: +6 papa, +2 (a wrong): 8
].map((e, seq) => ({ seq, ...e }));
const e = judgeLife(E, { cause: { kind: 'age' } });
ok(e.punya === 3 + 3 + 3 + 8 + 6 + 6 && e.papa === 8, `phase E acts by the same rules (punya ${e.punya}, papa ${e.papa})`);
ok(e.practice === 280, `vashitva's practice is the deepest (${e.practice})`);
ok(SIDDHIS.length === 8 && new Set(SIDDHIS.map((s) => s.key)).size === 8 && SIDDHIS.every((s, i) => !i || s.need > SIDDHIS[i - 1].need), 'eight siddhis, each with its own key, each deeper than the last');

// ---- Phase F: the ways out ----
const F = [
  { type: 'arpana', data: {} }, { type: 'arpana', data: {} },                                         // once: bhakti 2, s 1
  { type: 'renounce', data: {} },                                                                     // bhakti 3, s 2
  { type: 'vision', data: { name: 'Maharloka' } }, { type: 'vision', data: { name: 'Maharloka' } },   // +2 once, jnana
  { type: 'vision', data: { name: 'Svarloka' } },                                                     // not a vision of this game: 0
  { type: 'darshan', data: { name: 'Vishnu' } }, { type: 'darshan', data: { name: 'Shiva' } }, { type: 'darshan', data: { name: 'Bhumi' } }, // +4 each
  { type: 'darshan', data: { name: 'Dikpalas' } }, { type: 'tend', data: { what: 'cow' } },            // +4, +3: punya 21
].map((e, seq) => ({ seq, ...e }));
const f = judgeLife(F, { cause: { kind: 'age' }, last: 'name' });
ok(f.punya === 2 + 4 * 4 + 3 && f.tags.bhakti === 2 + 3 + 4 && f.tags.jnana === 1 && f.tags.arpana === 1 && f.tags.renounced === 1, `arpana and renouncing count once; unknown visions are ignored (punya ${f.punya}, ${JSON.stringify(f.tags)})`);
ok(f.end === 'vaikuntha', `with the name at the end, a life given to the Lord reaches Vaikuntha (${f.end})`);
const g0 = { g: { s: 2, r: 0, t: 0 }, punya: 0, papa: 0, wrongs: [], yields: {}, cause: { kind: 'age' } };
ok(verdict({ ...g0, tags: { arpana: 1 }, last: 'name' }) === 'vaikuntha' && verdict({ ...g0, tags: { bhakti: 1 }, last: 'name' }) === 'grace', 'the name alone is grace; with arpana or renouncing, Vaikuntha');
ok(verdict({ ...g0, punya: 40, tags: { arpana: 1 }, last: 'self' }) === 'bhur' && verdict({ ...g0, punya: 40, tags: {}, last: 'self' }) === 'svarga', 'offered fruit buys no Svarga');

// birth
const b = birthOf({ samskara: { lean: 't', g: { t: 9 } }, boons: ['ashram', 'long'], practice: 61 }, () => 0.5);
ok(b.lean === 's' && b.g.t === 2 && b.span === 84 && b.tapas === 30, `birth: ${b.place}, g ${JSON.stringify(b.g)}, span ${b.span}, tapas ${b.tapas}`);
const b2 = birthOf({ boons: ['tejas', 'astra'] });
ok(b2.tejas === 100 && b2.astras[0] === 'agneya' && birthOf({}).tejas === 40 && !birthOf({}).astras.length, 'the new boons: full tejas, and Agneya remembered');

// the lunar days
const { tithiOf, tithiName, festivalOn } = await import(pathToFileURL(root + '/js/life/tithi.js'));
ok(tithiOf(new Date(Date.UTC(2000, 0, 6, 20))) === 0 && tithiName(14) === 'Purnima' && tithiName(10) === 'Shukla Ekadashi' && tithiName(28) === 'Krishna Chaturdashi', 'tithis: the new moon of 6 Jan 2000 is the first, and the names');
ok(festivalOn(25)?.id === 'ekadashi' && festivalOn(28)?.id === 'shivaratri' && festivalOn(14)?.id === 'purnima' && !festivalOn(3), 'festivals fall on their tithis');
const full = tithiOf(new Date(Date.UTC(2024, 3, 23, 23, 49))); // the full moon of 23 April 2024
// (Purnima is the tithi that ends at the full moon, so the moment itself falls on its last edge)
ok(full === 14 || full === 15, `the full moon of 23 April 2024 is at the end of Purnima (tithi ${full})`);
process.exit(fails ? 1 : 0);
