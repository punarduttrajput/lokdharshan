// Run: node tests/sync.test.mjs
import { pathToFileURL, fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const cloud = await import(pathToFileURL(root + '/js/life/cloud.js'));
const soul = await import(pathToFileURL(root + '/js/life/soul.js'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

// a stand-in for the Supabase client: tables as arrays, with the same conflict rules as the migration
const db = { souls: [], lives: [], karma_events: [] }; let failOn = null, calls = 0;
const fake = {
  from(table) {
    const res = () => { calls++; if (failOn && failOn(table, calls)) return { error: new Error('network') }; return { error: null }; };
    return {
      upsert(rows, o = {}) { const r = res(); if (r.error) return r; for (const row of [].concat(rows)) {
        const key = o.onConflict.split(','); const hit = db[table].find((x) => key.every((k) => x[k] === row[k]));
        if (hit) { if (!o.ignoreDuplicates) Object.assign(hit, row); } else db[table].push({ ...row }); } return r; },
      update(obj) { return { eq: (k, v) => { const r = res(); if (r.error) return r; db[table].filter((x) => x[k] === v).forEach((x) => Object.assign(x, obj)); return r; } }; },
    };
  },
};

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
ok(!('pending' in db.souls[0].state), 'the save sent leaves out the pending lives');
await cloud.push(fake, soul.soul(), uid);
ok(db.karma_events.length === 250, 'syncing again sends nothing twice');

// death and close while offline: the life waits in pending
soul.record('tend', { what: 'cow' }); soul.die({ kind: 'age' }); soul.setLast('self');
soul.close('bhur', { lean: 's', g: { s: 1 }, why: 'x' });
ok(soul.soul().pending.length === 1 && !soul.life(), 'an ended life not all sent waits in pending');
await cloud.push(fake, soul.soul(), uid);
ok(db.lives[0].cause?.kind === 'age' && db.lives[0].last_thought === 'self' && db.karma_events.length === 251, 'its end and last act are sent');
ok(soul.soul().pending.length === 0, 'and it leaves pending');
ok(cloud.unsent(soul.soul()) === 0, 'nothing unsent');

// the next birth, replaced by the server's choice
const L2 = soul.birth();
soul.reborn({ n: 7, place: 'A busy river town', lean: 'r', span: 70, g: { s: 0, r: 1, t: 0 }, pranaMax: 125, tapas: 7, server: true });
ok(L2.n === 7 && L2.lean === 'r' && L2.prana === 125 && L2.sync.row && L2.g0.r === 1 && !L2.fresh, 'the server\'s birth replaces the browser\'s');
soul.judged({ end: 'svarga', punya: 30, papa: 1, g: { s: 3, r: 0, t: 0 } });
ok(L2.punya === 30 && L2.judged.end === 'svarga', 'the server\'s verdict replaces the browser\'s numbers');

// a guest (no owner) keeps nothing pending
soul.reset(); soul.setOwner(null); soul.birth(); soul.die({ kind: 'age' }); soul.setLast('self'); soul.close('bhur', null);
ok(soul.soul().pending.length === 0, 'a guest soul keeps no pending lives');
process.exit(fails ? 1 : 0);
