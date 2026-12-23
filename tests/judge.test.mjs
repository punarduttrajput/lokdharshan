// Run: node tests/judge.test.mjs
// The judge is run twice: on the game's own files, and as the server runs it, with the trimmed data copies of
// supabase/deploy/js/data in place of js/data (built into a scratch folder with the same layout).
import { pathToFileURL, fileURLToPath } from 'node:url';
import { mkdtempSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const root = fileURLToPath(new URL('..', import.meta.url));
const { rule, verdict, gates, nameLost, worstWrong, birthOf, seeded, SIDDHIS, samskaraOf } = await import(pathToFileURL(root + '/js/life/karma.js'));
const { SITUATIONS, YAKSHA } = await import(pathToFileURL(root + '/js/data/janma.js'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

// what carries over: the guna that led; a life that did nothing (all three level) is not sent back sattvic after Yama
// has said it lived by rajas, and sattva carries only when it truly led
const leanOf = (g) => samskaraOf({ g, yields: {} }, 'bhur').lean;
ok(leanOf({ s: 0, r: 0, t: 0 }) === 'r' && /^Rajas/.test(samskaraOf({ g: { s: 0, r: 0, t: 0 }, yields: {} }, 'bhur').why), 'a life with no guna leading carries rajas, as the verdict says');
ok(leanOf({ s: 2, r: 0, t: 0 }) === 's' && leanOf({ s: 1, r: 1, t: 0 }) === 'r' && leanOf({ s: 1, r: 0, t: 1 }) === 't' && leanOf({ s: 0, r: 0, t: 2 }) === 't', 'sattva only when it leads; ties go to rajas, then tamas');

const tmp = mkdtempSync(join(tmpdir(), 'lok-judge-'));
mkdirSync(join(tmp, 'js/life'), { recursive: true }); mkdirSync(join(tmp, 'js/data'), { recursive: true });
for (const f of ['judge.js', 'karma.js']) copyFileSync(join(root, 'js/life', f), join(tmp, 'js/life', f));
for (const f of ['janma.js', 'worlds.js']) copyFileSync(join(root, 'supabase/deploy/js/data', f), join(tmp, 'js/data', f));
const game = await import(pathToFileURL(root + '/js/life/judge.js')), server = await import(pathToFileURL(join(tmp, 'js/life/judge.js')));
const asked = []; // every replay, judged again by the server's copy at the end

function suite(J, label) {
  const judgeLife = (ev, o) => { asked.push([ev, o]); return J.judgeLife(ev, o); }, { toEvents, defending } = J;
  console.log(`---- ${label} ----`);
  // a browser-style ledger, built the way soul.record does, a little older at each act
  const L = { g: { s: 0, r: 0, t: 0 }, punya: 0, papa: 0, tags: {}, wrongs: [], yields: {}, ledger: [], age: 5 };
  const rec = (type, data) => { const r = rule(type, data); L.age += 0.5; L.ledger.push({ t: L.age, type, ...data, punya: r.punya || 0, papa: r.papa || 0, g: r.g || null, note: r.note });
    L.punya += r.punya || 0; L.papa += r.papa || 0; if (r.g) for (const k in r.g) L.g[k] += r.g[k]; (r.tags || []).forEach((x) => { L.tags[x] = (L.tags[x] || 0) + 1; }); if (r.wrong != null) L.wrongs.push(r.wrong); if (r.ripu) L.yields[r.ripu] = (L.yields[r.ripu] || 0) + 1; };
  const S = SITUATIONS[0];
  rec('darshan', { name: 'Vishnu', dawn: true }); rec('place', { name: 'The beings of Bhurloka' }); rec('slay', { what: 'rakshasa', protecting: true, whom: 'the village' });
  rec('choice', { id: S.id, k: 0, option: S.options[0] }); rec('tend', { what: 'cow' }); rec('siddhi', { name: 'Laghima' }); rec('siddhi_show', { name: 'Mahima' });
  rec('offer', { amount: L.punya, where: 'Shiva' }); rec('harm', { what: 'deer' });
  const j = judgeLife(toEvents(L.ledger), { g: { s: 0, r: 0, t: 0 }, cause: { kind: 'age' }, last: 'self' });
  ok(j.punya === L.punya && j.papa === L.papa && j.counted === L.ledger.length, `an honest replay matches the browser: punya ${j.punya}/${L.punya}, papa ${j.papa}/${L.papa}`);
  ok(JSON.stringify(j.g) === JSON.stringify(L.g), `gunas match ${JSON.stringify(j.g)}`);
  ok(j.end === verdict({ ...L, cause: { kind: 'age' }, last: 'self' }) && j.last === 'self', `verdict ${j.end}, the Self allowed after laghima`);
  ok(j.practice === 15, 'practice from the siddhi gained');

  // a client that cheats
  const cheat = [...toEvents(L.ledger)], t = L.age; let seq = 100; const add = (type, data, at = t) => cheat.push({ seq: seq++, t: at, type, data });
  for (let i = 0; i < 50; i++) add('darshan', { name: 'Vishnu', dawn: true });
  add('choice', { id: S.id, k: 0, option: { g: { s: 99 }, tags: ['dana'] } }); add('choice', { id: S.id, k: 1 }); add('choice', { id: 'nope', k: 0 });
  add('offer', { amount: -500, where: 'Shiva' }); add('offer', { amount: 5, where: 'Shiva' });
  add('siddhi', { name: 'Kamavasayita' }); // the Bhagavata's eighth, not in this game
  add('darshan', { name: 'Indra' }); add('darshan', { name: 'Bhumi' }); add('place', { name: 'Anywhere' }); add('overcome', { name: 'Krodha', virtue: 'Kshama' }); add('give_way', { ripu: 'krodha', name: 'Krodha' });
  const c = judgeLife(cheat, { g: { s: 50 }, cause: { kind: 'age' } });
  ok(c.punya === j.punya && c.papa === j.papa, `repeats, forged options, a second choice, bad offers, unknown siddhis, shrines, places and the inner enemies (no longer in the game) add nothing (${c.punya})`);
  ok(c.g.s <= j.g.s + 2, `starting gunas clamped (s ${c.g.s})`);

  // time: out of order, or past the life's span, an act counts for nothing
  const late = judgeLife([{ seq: 0, t: 30, type: 'tend', data: { what: 'cow' } }, { seq: 1, t: 20, type: 'tend', data: { what: 'cow' } }, { seq: 2, t: 71.5, type: 'tend', data: { what: 'cow' } }], { span: 70 });
  ok(late.counted === 1 && late.punya === 3, `an act dated before the one before it, or after the span, is ignored (${late.counted})`);
  // the repeatable acts: a busy honest fighter (one every twelve seconds of play) keeps every slaying; a flood does not
  const busy = Array.from({ length: 60 }, (_, k) => ({ seq: k, t: 8 + k * 0.2, type: 'slay', data: { what: 'bhuta' } }));
  ok(judgeLife(busy).counted === 60 && judgeLife(busy).punya === 0, `sixty slayings over twelve years all count, and a monster slain in defence is nothing either way (GAME_PLAN 3.3) (${judgeLife(busy).counted})`);
  const flood = Array.from({ length: 500 }, (_, k) => ({ seq: k, t: 10, type: 'slay', data: { what: 'bhuta' } }));
  ok(judgeLife(flood).counted === 4 + 6 * 5, `five hundred at once count only as many as five years allow (${judgeLife(flood).counted})`);
  const spam = Array.from({ length: 500 }, (_, k) => ({ seq: k, t: 5 + k * 0.17, type: 'tend', data: { what: 'cow' } }));
  ok(judgeLife(spam).punya <= 3 * (4 + 4 * 85), `a cow fed every ten seconds counts at most four times a year (${judgeLife(spam).punya})`);
  // done for others: only for those the errands protect, and no more than their raids bring
  const forOthers = [...Array.from({ length: 20 }, (_, k) => ({ seq: k, t: 20, type: 'slay', data: { what: 'rakshasa', protecting: true, whom: 'the village' } })),
    { seq: 20, t: 20, type: 'slay', data: { what: 'rakshasa', protecting: true, whom: 'everyone' } }];
  ok(judgeLife(forOthers).punya === 8 * 8 && judgeLife(forOthers).counted === 21, `eight slayings for the village count as protecting, the rest and a made-up “whom” as plain (${judgeLife(forOthers).punya})`);

  // the siddhis: in order, no deeper than sitting could have gone by then
  const jump = judgeLife([{ seq: 0, t: 6, type: 'siddhi', data: { name: 'Vashitva' } }]);
  ok(jump.punya === 0 && jump.practice === 0, 'vashitva first, with no siddhi before it, is refused');
  const fast = judgeLife(SIDDHIS.map((s, k) => ({ seq: k, t: 5.1, type: 'siddhi', data: { name: s.name } })));
  ok(fast.practice === 0, `all eight in the first weeks of a life: none (practice ${fast.practice})`);
  const born = judgeLife([{ seq: 0, t: 6, type: 'siddhi', data: { name: 'Prakamya' } }], { tapas0: 140 });
  ok(born.practice === 175, 'born with tapas 140 (laghima to prapti carried), prakamya may come next');

  const choiceOnly = judgeLife([{ seq: 0, type: 'choice', data: { id: S.id, k: 0, option: { g: { s: 99 } } } }]);
  ok(choiceOnly.g.s === (S.options[0].g?.s || 0), 'a choice is read from the situation, not the event');
  const legacy = judgeLife([{ seq: 0, type: 'choice', data: { id: S.id, option: S.options[1] } }]);
  ok(legacy.counted === 1 && legacy.g.r === 1, 'an old event with no index is matched by its text');
  ok(judgeLife([], {}).end === null, 'no verdict while the life goes on');
  const n = judgeLife([{ seq: 0, type: 'harm', data: { what: 'deer' } }, { seq: 1, type: 'harm', data: { what: 'deer' } }], { cause: { kind: 'slain' } });
  ok(n.end === 'naraka' && n.naraka === 15 && n.samskara, `naraka ${n.naraka}, samskara ${n.samskara?.why}`);

  // the death and the last thought are read from the book, not taken from the browser
  const guard = [{ seq: 0, t: 20, type: 'slay', data: { what: 'rakshasa', protecting: true, whom: 'the village' } }];
  ok(judgeLife(guard, { cause: { kind: 'slain', protecting: true, t: 21 } }).end === 'svarga', 'slain a year after defending the village: Svarga (Gita 2.37)');
  ok(judgeLife(guard, { cause: { kind: 'slain', protecting: true, t: 40 } }).end !== 'svarga', 'twenty years later, “protecting” is not believed');
  ok(judgeLife([], { cause: { kind: 'slain', protecting: true } }).end === 'bhur', 'a claim of dying for others with nothing in the book: no Svarga');
  ok(judgeLife([{ seq: 0, t: 30, type: 'choice', data: { id: 'yajna', k: 0 } }], { cause: { kind: 'slain', protecting: true, t: 35 } }).protecting, 'five years after taking up the rishi’s fire, defending it is believed');
  ok(defending(guard, { kind: 'slain', protecting: true, t: 21 }) && !defending(guard, { kind: 'slain', protecting: false, t: 21 }), 'the browser reads the same: defending()');
  const plain = judgeLife([{ seq: 0, t: 6, type: 'tend', data: { what: 'cow' } }], { cause: { kind: 'age' }, last: 'name' });
  ok(plain.end === 'bhur' && plain.last === null, `the Lord's name claimed with no bhakti, darshan or arpana counts as no last thought (${plain.end})`);
  const self = judgeLife([], { cause: { kind: 'age' }, last: 'self', tapas0: 20 });
  ok(self.last === 'self', 'the Self, for one born with tapas twenty');
  ok(judgeLife([], { cause: { kind: 'age' }, last: 'wealth' }).last === 'wealth', 'wealth and family are always there');

  // Phase D: the story missions, the yaksha, the vows and the astras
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

  // ---- Phase E: the eight siddhis in order, vashitva's calming, the siddha, Bali and Bhogavati ----
  const E = [
    ...SIDDHIS.map((s, k) => ({ t: 6 + k, type: 'siddhi', data: { name: s.name } })),                 // +3 each; practice 280
    { t: 14, type: 'calm', data: { what: 'rakshasa' } }, { t: 14, type: 'calm', data: { what: 'bhuta', protecting: true, whom: 'the siddha' } }, // +3, +8
    { t: 14, type: 'protect', data: { name: 'the siddha' } },                                          // +6
    { t: 15, type: 'choice', data: { id: 'bali', k: 0 } },                                             // s 2: +6, bhakti
    { t: 15, type: 'choice', data: { id: 'bhogavati', k: 2 } },                                        // t 2: +6 papa, +2 (a wrong): 8
  ].map((e, seq) => ({ seq, ...e }));
  const e = judgeLife(E, { cause: { kind: 'age' } });
  ok(e.punya === 8 * 3 + 3 + 8 + 6 + 6 && e.papa === 8, `phase E acts by the same rules (punya ${e.punya}, papa ${e.papa})`);
  ok(e.practice === 280, `vashitva's practice is the deepest (${e.practice})`);

  // ---- Phase F: the ways out ----
  const F = [
    { type: 'arpana', data: {} }, { type: 'arpana', data: {} },                                         // once: bhakti 2, s 1
    { type: 'renounce', data: {} },                                                                     // bhakti 3, s 2
    { type: 'vision', data: { name: 'Maharloka' } }, { type: 'vision', data: { name: 'Maharloka' } },   // +2 once, jnana
    { type: 'vision', data: { name: 'Svarloka' } },                                                     // not a vision of this game: 0
    { type: 'darshan', data: { name: 'Vishnu' } }, { type: 'darshan', data: { name: 'Shiva' } }, { type: 'darshan', data: { name: 'Bhumi Devi' } }, // +4 each
    { type: 'darshan', data: { name: 'The Ashta Dikpalas' } }, { type: 'tend', data: { what: 'cow' } },  // +4, +3: punya 21
  ].map((e, seq) => ({ seq, ...e }));
  const f = judgeLife(F, { cause: { kind: 'age' }, last: 'name' });
  ok(f.punya === 2 + 4 * 4 + 3 && f.tags.bhakti === 2 + 3 + 4 && f.tags.jnana === 1 && f.tags.arpana === 1 && f.tags.renounced === 1, `arpana and renouncing count once; unknown visions are ignored (punya ${f.punya}, ${JSON.stringify(f.tags)})`);
  ok(f.end === 'grace', `devotion and surrender alone, with no one kept safe, no longer open Vaikuntha (${f.end})`);
  const F2 = [...F, { seq: 90, type: 'protect', data: { name: 'the rishi’s fire' } }], way = (ev, last = 'name') => judgeLife(ev, { cause: { kind: 'age' }, last }).end;
  ok(way(F2) === 'vaikuntha' && way(F2, 'family') === 'bhur', 'with one kept safe, all five gates: Vaikuntha; without the name at the end, not');
  const grave = (n) => ['granary', 'bowl', 'panis', 'sage', 'trust', 'dice', 'purse'].slice(0, n).map((id, k) => ({ seq: 91 + k, type: 'choice', data: { id, k: 0 } }));
  ok(way([...F2, ...grave(1)]) === 'grace', 'one grave wrong closes Vaikuntha to that life');
  // the lures: a life that gives way to them goes down, and the name does not come to it
  const fallen = judgeLife(grave(3).map((e, seq) => ({ ...e, seq })).concat({ seq: 5, type: 'darshan', data: { name: 'Vishnu' } }), { cause: { kind: 'age' }, last: 'name' });
  ok(fallen.end === 'naraka' && fallen.last === null && fallen.papa === 24, `three lures taken: ${fallen.papa} papa, no name at the end, ${fallen.end}`);
  // Satyaloka asks four of jnana and two visions
  const know = [...YAKSHA.slice(0, 4).map((q) => ({ type: 'answer', data: { q: q.id, k: J.rightOf(q) } })), { type: 'vision', data: { name: 'Maharloka' } }, { type: 'vision', data: { name: 'Janaloka' } }].map((e, seq) => ({ seq, ...e }));
  ok(judgeLife(know, { cause: { kind: 'age' }, last: 'self', tapas0: 15 }).end === 'brahmaloka' && judgeLife(know.slice(0, 5), { cause: { kind: 'age' }, last: 'self', tapas0: 15 }).end !== 'brahmaloka', 'Satyaloka: four of jnana and two visions, not one');

  // ---- the 2026-12-20 hardening ----
  // only a monster's blow is a death defending others: a snakebite, hunger or old age on an errand is not
  for (const kind of ['snakebite', 'starvation', 'age', 'drowning', undefined]) ok(!judgeLife(guard, { cause: { kind, protecting: true, t: 21 } }).protecting && !defending(guard, { kind, protecting: true, t: 21 }), `a death by ${kind ?? 'no named cause'} on an errand is not one defending others`);
  // an errand counts once a life: errands sent again late in the life do not make a late death look like one on an errand
  const errands = [{ seq: 0, t: 10, type: 'errand', data: { name: 'the village' } }, ...Array.from({ length: 5 }, (_, k) => ({ seq: k + 1, t: 60 + k, type: 'errand', data: { name: 'the village' } }))];
  const er = judgeLife(errands, { cause: { kind: 'slain', protecting: true, t: 65 } });
  ok(er.counted === 1 && er.end !== 'svarga', `an errand counts once; the first, fifty years before the death, is not believed (${er.counted}, ${er.end})`);
  // the yaksha: the right answer's index comes from the data (the first, unless a question names its own)
  const Y = YAKSHA[2], R = J.rightOf(Y);
  ok(R === (Number.isInteger(Y.right) ? Y.right : 0), `the right answer to “${Y.id}” is index ${R}`);
  ok(J.rightOf({ a: ['x', 'y', 'z'], right: 2 }) === 2 && J.rightOf({ a: ['x'], right: 5 }) === 0 && J.rightOf({ a: ['x', 'y'] }) === 0, 'rightOf: a named index within the answers, else the first');
  const ans = (k) => judgeLife([{ seq: 0, t: 30, type: 'answer', data: { q: Y.id, k, right: true } }]);
  ok(ans(R).punya === 3 && [0, 1, 2].filter((k) => k !== R).every((k) => ans(k).punya === 0) && ans(String(R)).punya === 0 && ans(null).punya === 0, 'only the right index is right (not its text, null, or the browser’s “right”)');
  // slaying in defence is nothing either way (GAME_PLAN 3.3); protecting is punya
  ok(JSON.stringify([rule('slay', { what: 'bhuta' }).punya ?? 0, rule('slay', { what: 'bhuta' }).g ?? null]) === '[0,null]' && rule('slay', { what: 'bhuta', protecting: true }).punya === 8, 'a monster slain in defence: no punya, no rajas; protecting: +8');
  // the server's clocks: from a life's start, no act can claim more years than the time since allows
  const t0 = Date.parse('2026-12-20T00:00:00Z'), at = (min) => new Date(t0 + min * 60000).toISOString();
  const forged = SIDDHIS.map((s, k) => ({ seq: k, t: 94, type: 'siddhi', data: { name: s.name }, created_at: at(1) }));
  const held = J.boundAges(forged, t0, 1.2);
  ok(held.every((e) => e.t <= 5 + 1.2 * 1.5 + 8 + 1e-9), `acts claiming age 94 a minute after the start are taken at ${held[0].t}`);
  const hj = judgeLife(held, { cause: J.boundCause({ kind: 'slain', t: 94 }, t0, t0 + 60000, 1.2) });
  ok(J.practiceAfter(0, hj.practice, false) === 15, `and the soul's practice from such a life, begun where the server did not see, rises only to laghima (${hj.practice} claimed)`);
  const honest = [{ seq: 0, t: 40, type: 'tend', data: { what: 'cow' }, created_at: at(40) }];
  ok(J.boundAges(honest, t0, 1.2)[0].t === 40 && J.boundAges(honest, NaN, 1.2)[0].t === 40, 'an act at the honest pace stands; with no clock to bound it, as dated');
  ok(J.boundCause({ kind: 'age', t: 90 }, t0, t0 + 10 * 60000, 1.2).t < 40 && J.boundCause({ kind: 'age', t: 30 }, t0, t0 + 60 * 60000, 1.2).t === 30, 'the age at death is held by the time the end arrived');
  // a life begun offline: its span no longer than its id could have drawn, its gunas from the judged life before
  const lid = '0b9f8c1e-7d2a-4f3b-8e61-5a4c3d2e1f00', S0 = J.offlineStart(lid, null);
  ok(S0.span >= 62 && S0.span <= 82 && JSON.stringify(S0.g) === '{"s":0,"r":0,"t":0}', `with no judged life before: span at most ${S0.span}, no gunas`);
  const sv = J.offlineStart(lid, { verdict: 'svarga', punya: 40, samskara: { lean: 't', g: { t: 1 } } });
  ok(sv.span === S0.span + 12 || sv.span > S0.span, `after Svarga with the punya for it, the long life's twelve years (${sv.span})`);
  ok(sv.g.t === 1 && sv.g.s === 0, 'and the gunas the life before carried');
  for (let k = 0; k < 40; k++) { const id = 'life-' + k, B = birthOf({}, seeded(id)), Bs = birthOf({ samskara: { lean: 'r' }, boons: ['ashram'] }, seeded(id)); if (Math.max(B.span, Bs.span) > J.offlineStart(id, null).span) { ok(false, 'an honest offline span is never cut: ' + id); break; } }
  // practice from a life the server did not see begin: at most one siddhi further
  ok(J.practiceAfter(0, 280, true) === 280 && J.practiceAfter(0, 280, false) === 15 && J.practiceAfter(90, 280, false) === 130 && J.practiceAfter(130, 60, false) === 130, 'practice: a verified life keeps its best; an unverified one rises one siddhi at most, and never lowers it');
}
suite(game, 'the game’s files');
const n0 = asked.length;
suite(server, 'the server’s copy (supabase/deploy/js/data)');
const differ = asked.slice(0, n0).filter(([ev, o]) => JSON.stringify(game.judgeLife(ev, o)) !== JSON.stringify(server.judgeLife(ev, o)));
ok(!differ.length, `every replay above gives the same verdict on the game's files and on the server's copy (${differ.length} differ)`);
rmSync(tmp, { recursive: true, force: true });

console.log('---- the rules ----');
ok(SITUATIONS.filter((s) => s.stage === 'mission').length === 11, 'the eleven story choices are kept out of the random pool (stage "mission")');
ok(SIDDHIS.length === 8 && new Set(SIDDHIS.map((s) => s.key)).size === 8 && SIDDHIS.every((s, i) => !i || s.need > SIDDHIS[i - 1].need), 'eight siddhis, each with its own key, each deeper than the last');
const g0 = { g: { s: 2, r: 0, t: 0 }, punya: 0, papa: 0, wrongs: [], yields: {}, cause: { kind: 'age' } };
const five = { bhakti: 8, arpana: 1, protect: 1 };
ok(verdict({ ...g0, tags: five, last: 'name' }) === 'vaikuntha' && ['bhakti', 'arpana', 'protect'].every((k) => verdict({ ...g0, tags: { ...five, [k]: 0 }, last: 'name' }) === 'grace') && verdict({ ...g0, papa: 6, tags: five, last: 'name' }) === 'grace', 'Vaikuntha needs every gate: any one missing, and the name is grace');
ok(gates({ ...g0, tags: {} }).filter((x) => x.ok).map((x) => x.id).join() === 'clean', 'a life just begun has only its clean book');
ok(nameLost({ papa: 0, tags: {} }) === 'never' && !nameLost({ papa: 0, tags: {} }, true) && nameLost({ papa: 8, tags: { bhakti: 2 } }) === 'crowded' && !nameLost({ papa: 8, tags: { bhakti: 3 } }), 'the name: never known, crowded out by papa, or held by devotion as great');
ok(verdict({ ...g0, punya: 30, papa: 16, tags: {}, last: null }) === 'naraka' && verdict({ ...g0, punya: 40, papa: 16, tags: {}, last: null }) === 'svarga', 'the good must be more than twice the wrong, or the wrong leads');
// each wrong named by a choice leads to the naraka whose deed it is
const { NARAKAS } = await import(pathToFileURL(root + '/js/data/worlds.js'));
const leads = Object.fromEntries(SITUATIONS.flatMap((s) => s.options.filter((o) => o.wrong != null).map((o) => [s.id, NARAKAS[o.wrong]?.name])));
ok(leads.insult === 'Paryavartana' && leads.gold === 'Suchimukha' && leads.guest === 'Krimibhojana' && leads.bowl === 'Sandamsha' && leads.trust === 'Shulaprota' && NARAKAS[worstWrong({ wrongs: [], yields: { krodha: 1 } })].name === 'Dandashuka', 'a glare at a guest, a hoard, stolen gold, a betrayed trust, anger: each to its own naraka');
const lures = SITUATIONS.filter((s) => s.stage === 'lure');
ok(lures.length === 7 && lures.every((s) => s.options[0].gain && s.options[0].wrong != null && rule('choice', { option: s.options[0] }).papa === 8 && !s.options.slice(1).some((o) => o.wrong != null)), 'seven lures: the first option of each pays, and is a grave wrong; no other is');
ok(verdict({ ...g0, punya: 40, tags: { arpana: 1 }, last: 'self' }) === 'bhur' && verdict({ ...g0, punya: 40, tags: {}, last: 'self' }) === 'svarga', 'offered fruit buys no Svarga');

// birth
const b = birthOf({ samskara: { lean: 't', g: { t: 9 } }, boons: ['ashram', 'long'], practice: 61 }, () => 0.5);
ok(b.lean === 's' && b.g.t === 2 && b.span === 84 && b.tapas === 30, `birth: ${b.place}, g ${JSON.stringify(b.g)}, span ${b.span}, tapas ${b.tapas}`);
const b2 = birthOf({ boons: ['tejas', 'astra'] });
ok(b2.tejas === 100 && b2.astras[0] === 'agneya' && birthOf({}).tejas === 40 && !birthOf({}).astras.length, 'the new boons: full tejas, and Agneya remembered');
const id = '3f6c1a9e-2b7d-4c1e-9a55-0d2e8f7b6a41';
ok(JSON.stringify(birthOf({ samskara: { lean: 'r' }, boons: ['long'] }, seeded(id))) === JSON.stringify(birthOf({ samskara: { lean: 'r' }, boons: ['long'] }, seeded(id))), 'a birth drawn from a life id is the same each time it is drawn');
const draws = Array.from({ length: 300 }, (_, k) => birthOf({}, seeded('life-' + k)));
ok(['s', 'r', 't'].every((l) => draws.filter((x) => x.lean === l).length > 60) && draws.every((x) => x.span >= 62 && x.span <= 82), 'and births drawn from ids still fall in all three leanings and the usual spans');

// the lunar days
const { tithiOf, tithiName, festivalOn } = await import(pathToFileURL(root + '/js/life/tithi.js'));
ok(tithiOf(new Date(Date.UTC(2000, 0, 6, 20))) === 0 && tithiName(14) === 'Purnima' && tithiName(10) === 'Shukla Ekadashi' && tithiName(28) === 'Krishna Chaturdashi', 'tithis: the new moon of 6 Jan 2000 is the first, and the names');
ok(festivalOn(25)?.id === 'ekadashi' && festivalOn(28)?.id === 'shivaratri' && festivalOn(14)?.id === 'purnima' && !festivalOn(3), 'festivals fall on their tithis');
const full = tithiOf(new Date(Date.UTC(2024, 3, 23, 23, 49))); // the full moon of 23 April 2024
// (Purnima is the tithi that ends at the full moon, so the moment itself falls on its last edge)
ok(full === 14 || full === 15, `the full moon of 23 April 2024 is at the end of Purnima (tithi ${full})`);
process.exit(fails ? 1 : 0);
