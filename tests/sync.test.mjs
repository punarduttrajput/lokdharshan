// Run: node tests/sync.test.mjs
import { pathToFileURL, fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
const root = fileURLToPath(new URL('..', import.meta.url));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// a browser's storage and window events, for soul.js (installed before it is loaded)
const KEY = 'lokdharshan.soul.v1';
const mem = new Map(); let full = false;
const store = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => { if (full) { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; } mem.set(k, String(v)); }, removeItem: (k) => mem.delete(k) };
Object.defineProperty(globalThis, 'localStorage', { value: store, configurable: true, writable: true });
const bus = new EventTarget(); globalThis.addEventListener = bus.addEventListener.bind(bus); globalThis.dispatchEvent = bus.dispatchEvent.bind(bus);
const heard = {}; for (const n of ['soul-adopted', 'soul-save-failed']) bus.addEventListener(n, () => { heard[n] = (heard[n] || 0) + 1; });
console.warn = () => {}; // (the warnings soul.js and cloud.js give are expected here)

const cloud = await import(pathToFileURL(root + '/js/life/cloud.js'));
const soul = await import(pathToFileURL(root + '/js/life/soul.js'));

// a stand-in for the Supabase client: tables as arrays, with the same conflict rules as the migrations (souls'
// updated_at is the server's, and moves only when the save changes; an insert on a key already there is refused
// whole, 23505), and a hook to fail a call
const db = { souls: [], lives: [], karma_events: [] }, KEYS = { souls: ['user_id'], lives: ['id'], karma_events: ['life_id', 'seq'] }; let failOn = null, calls = 0, clock = 0;
const stamp = () => new Date(Date.UTC(2026, 11, 13) + (++clock) * 1000).toISOString();
const clone = (x) => JSON.parse(JSON.stringify(x));
function from(table) {
  const q = { op: 'select', filters: [], within: [], sel: false, single: false };
  const run = () => {
    calls++; const f = failOn && failOn(table, calls, q); if (f) return { data: null, error: f === true ? new Error('network') : f };
    const match = (x) => q.filters.every(([k, v]) => x[k] === v) && q.within.every(([k, lo, hi]) => x[k] >= lo && x[k] <= hi);
    if (q.op === 'insert') { const rows = [].concat(q.row), key = KEYS[table], same = (a, b) => key.every((k) => a[k] === b[k]);
      if (rows.some((r, i) => db[table].some((x) => same(x, r)) || rows.some((o, j) => j < i && same(o, r)))) return { data: null, error: Object.assign(new Error('duplicate key'), { code: '23505' }) };
      db[table].push(...rows.map(clone)); return { data: null, error: null }; }
    if (q.op === 'upsert') { for (const row of [].concat(q.row)) { const key = q.o.onConflict.split(','), hit = db[table].find((x) => key.every((k) => x[k] === row[k]));
      if (hit) { if (!q.o.ignoreDuplicates) Object.assign(hit, clone(row)); } else db[table].push(table === 'souls' ? { state: {}, lives: 0, updated_at: stamp(), ...clone(row) } : clone(row)); } return { data: null, error: null }; }
    if (q.op === 'update') { const hits = db[table].filter(match);
      for (const x of hits) { const was = JSON.stringify([x.state, x.lives]); Object.assign(x, clone(q.row)); if (table === 'souls' && JSON.stringify([x.state, x.lives]) !== was) x.updated_at = stamp(); }
      return { data: q.sel ? hits.map((x) => ({ updated_at: x.updated_at })) : null, error: null }; }
    const rows = clone(db[table].filter(match)); return { data: q.single ? rows[0] ?? null : rows, error: null };
  };
  const b = {
    upsert(row, o = {}) { Object.assign(q, { op: 'upsert', row, o }); return b; }, insert(row) { Object.assign(q, { op: 'insert', row }); return b; },
    gte(k, v) { q.within.push([k, v, Infinity]); return b; }, lte(k, v) { q.within.push([k, -Infinity, v]); return b; }, update(row) { Object.assign(q, { op: 'update', row }); return b; },
    select() { q.sel = true; return b; }, eq(k, v) { q.filters.push([k, v]); return b; }, single() { q.single = true; return b; }, maybeSingle() { q.single = true; return b; },
    then(res, rej) { return Promise.resolve(run()).then(res, rej); },
  };
  return b;
}
const fake = { from };
// another device writing the save (as push would there)
const otherDevice = (state) => { const row = db.souls[0]; row.state = clone(state); row.lives = state.lives; row.updated_at = stamp(); };

const uid = '00000000-0000-4000-8000-000000000001';
soul.reset(); soul.setOwner(uid);
const L = soul.birth();
ok(/^[0-9a-f-]{36}$/.test(L.id) && L.g0 && L.sync && L.fresh, 'a birth has an id, its starting gunas, a sync cursor, and is fresh');
for (let i = 0; i < 250; i++) soul.record('place', { name: 'Place ' + i });
// fail on the second batch of events
failOn = (t, n) => t === 'karma_events' && n === 4;
let threw = false; try { await cloud.push(fake, soul.soul(), uid); } catch { threw = true; }
ok(threw && L.sync.n === 200 && db.karma_events.length === 200, `a failed batch leaves the cursor where it was (${L.sync.n})`);
failOn = null; await cloud.push(fake, soul.soul(), uid);
ok(db.karma_events.length === 250 && L.sync.n === 250, 'the rest goes on the next sync');
ok(db.karma_events.every((e) => e.data.punya === undefined && e.data.note === undefined && e.type === 'place'), 'events carry the acts, not the browser\'s numbers');
ok(db.lives.length === 1 && db.lives[0].id === L.id && db.souls[0].state.life.id === L.id, 'the life row and the whole save are there');
ok(!('born_at' in db.lives[0]), 'the life row leaves its time of birth to the server');
ok(['pending', 'rev', 'cloudAt', 'synced'].every((k) => !(k in db.souls[0].state)), 'the save sent leaves out the pending lives and this browser\'s own marks');
ok(soul.soul().cloudAt === db.souls[0].updated_at, 'and this browser remembers which copy of the cloud it wrote');
await cloud.push(fake, soul.soul(), uid);
ok(db.karma_events.length === 250, 'syncing again sends nothing twice');

// death and close while offline: the life waits in pending
soul.record('tend', { what: 'cow' }); soul.die({ kind: 'age' }); soul.setLast('self');
ok(L.cause.t === Math.round(L.age * 10) / 10 && L.cause.protecting === false, 'the age at death goes with the cause');
soul.close('bhur', { lean: 's', g: { s: 1 }, why: 'x' });
ok(soul.soul().pending.length === 1 && !soul.life(), 'an ended life not all sent waits in pending');
await cloud.push(fake, soul.soul(), uid);
ok(db.lives[0].cause?.kind === 'age' && db.lives[0].last_thought === 'self' && db.karma_events.length === 251, 'its end and last act are sent');
ok(soul.soul().pending.length === 0, 'and it leaves pending');
ok(cloud.unsent(soul.soul()) === 0, 'nothing unsent');

// a death "protecting others" is read from the book in the browser too (judge.js defending)
const P = soul.birth(); P.age = 20; soul.record('slay', { what: 'rakshasa', protecting: true, whom: 'the village' }); P.age = 21;
const cause = { kind: 'slain', by: 'Rakshasa', protecting: true }; soul.die(cause);
ok(P.cause.protecting === true && cause.protecting === true, 'slain a year after defending the village: protecting');
soul.setLast('family'); soul.close('svarga', null);
const Q = soul.birth(); Q.age = 30; soul.die({ kind: 'slain', by: 'Bhuta', protecting: true });
ok(Q.cause.protecting === false, 'with nothing in the book to show it, not protecting');
soul.setLast('family'); soul.close('bhur', null);
await cloud.push(fake, soul.soul(), uid);

// many lives ended offline: every one is kept (not only the last five), and they go oldest first
failOn = () => true;
for (let i = 0; i < 7; i++) { soul.birth(); soul.record('tend', { what: 'cow' }); soul.die({ kind: 'age' }); soul.setLast('self'); soul.close('bhur', null); }
ok(soul.soul().pending.length === 7, `seven lives ended offline are all kept (${soul.soul().pending.length})`);
failOn = null; const before = db.lives.length; await cloud.push(fake, soul.soul(), uid);
const ns = db.lives.slice(before).map((r) => r.n);
ok(ns.length === 7 && ns.every((n, i) => !i || n > ns[i - 1]) && soul.soul().pending.length === 0, `and reach the book in the order they were lived (${ns.join(', ')})`);

// a life the book refuses for good (another account's, or judged already) is let go; the others still go
failOn = null;
for (let i = 0; i < 2; i++) { soul.birth(); soul.record('tend', { what: 'cow' }); soul.die({ kind: 'age' }); soul.setLast('self'); soul.close('bhur', null); }
const [foreign, mine] = soul.soul().pending;
failOn = (t, n, q) => t === 'karma_events' && [].concat(q.row)[0]?.life_id === foreign.id && Object.assign(new Error('row-level security'), { code: '42501' });
await cloud.push(fake, soul.soul(), uid);
ok(foreign.sync.lost === '42501' && mine.sync.end && soul.soul().pending.length === 0, 'a life refused by the row security is let go, and the next one is sent');
failOn = (t, n, q) => t === 'karma_events' && true;
soul.birth(); soul.record('tend', { what: 'cow' }); soul.die({ kind: 'age' }); soul.setLast('self'); soul.close('bhur', null);
soul.birth(); soul.record('tend', { what: 'cow' }); soul.die({ kind: 'age' }); soul.setLast('self'); soul.close('bhur', null);
threw = false; const nLives = db.lives.length; try { await cloud.push(fake, soul.soul(), uid); } catch { threw = true; }
ok(threw && db.lives.length === nLives + 1 && soul.soul().pending.length === 2, 'any other failure stops at the older life, so a newer one never goes first');
failOn = null; await cloud.push(fake, soul.soul(), uid);

// a life whose birth is still being asked of the server keeps its row back, so the server can make it
const W = soul.birth(); W.sync.wait = Date.now(); soul.record('tend', { what: 'cow' });
await cloud.push(fake, soul.soul(), uid);
ok(!db.lives.some((r) => r.id === W.id), 'the new life\'s row waits while its birth is asked');
W.sync.wait = 0; await cloud.push(fake, soul.soul(), uid);
ok(db.lives.some((r) => r.id === W.id), 'and goes once the answer (or its time) is past');

// another device: a newer save there is taken up, not written over; an older one is written over
let S = soul.soul(); S.synced = S.rev; // nothing changed here since the last sync
otherDevice({ ...clone(db.souls[0].state), lives: S.lives + 1, savedAt: Date.now() + 1000 });
let r = await cloud.push(fake, S, uid);
ok(r?.pull?.lives === S.lives + 1, 'unchanged here and changed there: the cloud\'s save is taken up');
soul.adopt({ ...r.pull.state, pending: S.pending }, uid, r.pull.updated_at); S = soul.soul();
ok(S.lives === db.souls[0].lives && S.cloudAt === db.souls[0].updated_at && !(S.rev > S.synced), 'taken up, it is this browser\'s, as the cloud last had it');
soul.record('tend', { what: 'cow' }); // a change here
otherDevice({ ...clone(db.souls[0].state), lives: S.lives + 2 });
r = await cloud.push(fake, S, uid);
ok(r?.pull && db.souls[0].lives === S.lives + 2, 'changed in both, and the other device has lived more: the older device does not write over it');
soul.adopt({ ...r.pull.state, pending: S.pending }, uid, r.pull.updated_at); S = soul.soul();
soul.record('tend', { what: 'cow' }); S.savedAt = Date.now() + 5000;
otherDevice({ ...clone(db.souls[0].state), savedAt: Date.now() - 5000 });
r = await cloud.push(fake, S, uid);
ok(!r && db.souls[0].state.savedAt === S.savedAt && S.cloudAt === db.souls[0].updated_at, 'changed in both, and this browser\'s is further along: it is written');

// the next birth, replaced by the server's choice
const L2 = soul.birth();
soul.reborn({ n: 7, place: 'A busy river town', lean: 'r', span: 70, g: { s: 0, r: 1, t: 0 }, pranaMax: 125, tapas: 7, server: true });
ok(L2.n === 7 && L2.lean === 'r' && L2.prana === 125 && L2.sync.row && L2.g0.r === 1 && !L2.fresh, 'the server\'s birth replaces the browser\'s');
soul.judged({ end: 'svarga', punya: 30, papa: 1, g: { s: 3, r: 0, t: 0 } });
ok(L2.punya === 30 && L2.judged.end === 'svarga', 'the server\'s verdict replaces the browser\'s numbers');

// ---- the book refuses a place already taken: the same acts sent again go through; others mean a second device ----
const M = soul.birth(); for (let i = 0; i < 30; i++) soul.record('tend', { what: 'cow', i, at: { b: 1, a: [2, { y: 1, x: 0 }] } });
await cloud.push(fake, soul.soul(), uid);
const inBook = () => db.karma_events.filter((e) => e.life_id === M.id).sort((a, b) => a.seq - b.seq);
ok(inBook().length === 30 && M.sync.n === 30, 'a life\'s acts are inserted into the book');
// the answer to the last batch was lost on the way: the batch is sent again, with an act done since (and the book
// gives its acts back with their keys in its own order, as jsonb does)
for (const e of inBook()) e.data = JSON.parse(JSON.stringify(e.data, Object.keys(e.data).reverse().concat('a', 'b', 'x', 'y')));
M.sync.n = 20; soul.record('tend', { what: 'cow', i: 30 });
await cloud.push(fake, soul.soul(), uid);
ok(inBook().length === 31 && M.sync.n === 31 && !M.sync.lost, 'a batch sent again finds its own acts there, lets them be, and sends the one after');
// another device took up this save and played on from the same point: its act reached the book first
db.karma_events.push({ soul_id: uid, life_id: M.id, seq: 31, t: M.age, type: 'tend', data: { what: 'goat' } });
otherDevice({ ...clone(db.souls[0].state), savedAt: 1 }); // (its save of the same life, older than this one)
soul.record('tend', { what: 'cow', i: 31 }); soul.record('tend', { what: 'cow', i: 32 });
r = await cloud.push(fake, soul.soul(), uid);
ok(M.sync.lost === 'split' && inBook().length === 32 && inBook()[31].data.what === 'goat', 'other acts in their places: the book keeps the first to arrive, and this life sends no more');
ok(cloud.unsent(soul.soul()) === 0 && r?.pull?.state?.life?.id === M.id, 'it is not counted unsent, and the other device\'s save of the life is taken up, though older');

// ---- a birth asked of the server whose answer came too late: the row the server made is taken up ----
const R = soul.birth(); R.sync.asked = { tapas: R.tapas || 0 };
const rg = { ...R.g }, rg0 = { ...R.g0 }, rt = R.tapas || 0;
db.lives.push({ id: R.id, soul_id: uid, n: R.n + 3, place: 'elsewhere', lean: 's', span: 71, g0: { s: 2, r: 0, t: 0 }, tapas0: rt + 6, server_born: true });
soul.record('tend', { what: 'cow' }); const dg = R.g.s - rg.s;
await cloud.push(fake, soul.soul(), uid);
const rrow = db.lives.find((x) => x.id === R.id);
ok(rrow.server_born && rrow.span === 71 && rrow.place === 'elsewhere', 'the server\'s row stands in the book');
ok(R.n === rrow.n && R.span === 71 && R.g0.s === 2 && R.g.s === 2 + dg && R.tapas === rt + 6 && R.g.r === R.g0.r + (R.g.r - rg0.r - (R.g0.r - rg0.r)), 'and the life here takes up its number, span, and starting gunas and tapas');

// ---- beginning again: the first life of the new soul says so on its row, even when begun offline ----
soul.reset(); const F = soul.birth(); await cloud.push(fake, soul.soul(), uid);
ok(F.fresh && db.lives.find((x) => x.id === F.id)?.fresh === true && db.lives.find((x) => x.id === M.id)?.fresh === false, 'the row of the first life after beginning again is fresh');

// ---- a soul after moksha has lived, though it counts its lives from nought again ----
ok(cloud.lived({ lives: 0, life: null, last: null, freed: [{ end: 'vaikuntha' }], endings: { vaikuntha: 'x' } }) && !cloud.lived({ lives: 0, life: null, last: null, endings: {} }), 'a freed soul is not taken for an empty one');
// the server's measure of the game's pace is the game's own
const ts = readFileSync(root + '/supabase/functions/_shared/soul.ts', 'utf8');
ok(+ts.match(/YEARS_PER_MINUTE = ([\d.]+)/)?.[1] === soul.YEARS_PER_MINUTE, 'the judge bounds the ages of acts by the game\'s own years a minute');

// a guest (no owner) keeps nothing pending
soul.reset(); soul.setOwner(null); soul.birth(); soul.die({ kind: 'age' }); soul.setLast('self'); soul.close('bhur', null);
ok(soul.soul().pending.length === 0, 'a guest soul keeps no pending lives');

// ---- this browser's storage ----
ok(JSON.parse(mem.get(KEY)).rev === soul.soul().rev && +mem.get(KEY + '.rev') === soul.soul().rev, 'each save carries its count');
// another tab saves: this one follows, and the page is told
const there = { ...clone(soul.soul()), lives: 42, rev: soul.soul().rev + 3 };
mem.set(KEY, JSON.stringify(there)); mem.set(KEY + '.rev', String(there.rev));
const was = heard['soul-adopted'] || 0;
globalThis.dispatchEvent(Object.assign(new Event('storage'), { key: KEY, newValue: JSON.stringify(there) }));
ok(soul.soul().lives === 42, 'another tab\'s save is taken up in memory');
soul.save(); ok(JSON.parse(mem.get(KEY)).lives === 42 && JSON.parse(mem.get(KEY)).rev === there.rev, 'and this tab, now out of date, writes nothing until it is drawn again');
await wait(350); ok((heard['soul-adopted'] || 0) === was + 1, 'the page is told to draw it again (soul-adopted)');
// a tab that missed the event still cannot write over a newer save
const newer = { ...clone(soul.soul()), lives: 43, rev: soul.soul().rev + 2 };
mem.set(KEY, JSON.stringify(newer)); mem.set(KEY + '.rev', String(newer.rev));
soul.save();
ok(JSON.parse(mem.get(KEY)).lives === 43 && soul.soul().lives === 43, 'a stale tab\'s save takes up the newer one instead of writing over it');
// (a save with something new in it: soul.save writes nothing when nothing has changed)
await wait(350); soul.soul().codex.t1 = 1; soul.save(); ok(JSON.parse(mem.get(KEY)).rev === newer.rev + 1, 'then saves go on from there');
// a full storage: play goes on in memory, and the page can tell
full = true; soul.soul().codex.t2 = 1; soul.save(); full = false;
ok(soul.saveFailing() && soul.storage.error === 'QuotaExceededError' && heard['soul-save-failed'] === 1 && cloud.status().saveFailing, 'a save that cannot be written is told (soul-save-failed, saveFailing)');
soul.save(); ok(!soul.saveFailing(), 'and the flag clears once a save is written again');
// a save that cannot be read is kept aside, and a save of the old shape is brought up to date
mem.set(KEY, '{"lives": 3, broken'); mem.delete(KEY + '.rev');
const s2 = await import(pathToFileURL(root + '/js/life/soul.js') + '?broken');
ok(mem.get(KEY + '.broken') === '{"lives": 3, broken' && s2.soul().lives === 0, 'an unreadable save is kept under its own key, and play begins blank');
mem.set(KEY, JSON.stringify({ lives: 3, samskara: null, boons: [], endings: {}, life: null, last: { n: 3 }, owner: null, savedAt: 1 }));
const s3 = await import(pathToFileURL(root + '/js/life/soul.js') + '?v1');
ok(s3.soul().v === 2 && s3.soul().lives === 3 && s3.soul().rev === 0 && Array.isArray(s3.soul().pending) && s3.soul().cloudAt === null, 'a save from before the version is brought up to it');
// another account: the soul here is put aside, not handed over, and comes back with its owner
const a = '00000000-0000-4000-8000-00000000000a', bId = '00000000-0000-4000-8000-00000000000b';
s3.setOwner(a); s3.soul().lives = 9; s3.save();
ok(s3.swap(bId) && s3.soul().owner === bId && s3.soul().lives === 0 && JSON.parse(mem.get(KEY + '.' + a)).lives === 9, 'another account signs in: the soul here is put aside under its owner');
ok(s3.swap(a) && s3.soul().owner === a && s3.soul().lives === 9 && !mem.has(KEY + '.' + a), 'and is taken up again when its owner comes back');
// the cloud's bookkeeping saves quietly: a sync's own mark does not set the next sync going
let saves = 0; const offSave = s3.onSave(() => saves++);
s3.soul().codex.q1 = 1; s3.save(true); s3.soul().codex.q2 = 1; s3.save(); offSave();
ok(saves === 1, 'a quiet save does not tell onSave (a signed-in tab left idle stops syncing)');
// a cloud copy of the old shape (no v) keeps the updated_at it came with, so it is not pulled again and again
s3.adopt({ lives: 2, life: null, last: { n: 2 } }, a, '2026-12-13T00:00:09.000Z');
ok(s3.soul().cloudAt === '2026-12-13T00:00:09.000Z' && s3.soul().synced === s3.soul().rev && s3.soul().v === 2, 'an old cloud copy taken up keeps its cloudAt, and counts as synced');
ok(s3.keepAside('guest') && JSON.parse(mem.get(KEY + '.guest')).lives === 2, 'the soul here can be kept aside before another is taken up (a guest soul replaced by the account\'s)');
// tending a cow over and over counts only as often as the server's judge counts it (judge.js PER_YEAR, FIRST)
const L3 = s3.birth(); for (let i = 0; i < 7; i++) s3.record('tend', { what: 'cow' });
ok(L3.punya === 12 && L3.ledger.length === 7, 'acts done over and over are capped as the judge caps them (four at once, then four a year)');
// a server's verdict that comes after this browser's has been read changes nothing
s3.verdictOnce(() => 'svarga'); s3.spend(L3.punya); s3.judged({ end: 'naraka', punya: 99, papa: 9 });
ok(L3.punya === 0 && !L3.judged && L3.verdict === 'svarga', 'a late server verdict does not refill punya or change the ending');
const L4 = s3.birth(); s3.judged({ end: 'bhur', punya: 7, papa: 2 }); s3.spend(7); s3.close('bhur', null);
ok(s3.soul().last.punya === 7 && s3.soul().last.papa === 2 && L4.atJudgement?.punya === 7, 'a server-judged life reports its punya as judged on the next birth\'s card');
process.exit(fails ? 1 : 0);
