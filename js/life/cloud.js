// The soul kept safe on the server (GAME_PLAN.md 4, Phase C). Guest first: the game is always played from this
// browser's save, and nothing waits on the network. Signed in, the save goes up as a whole (so another device can take
// it up), each life's acts go into Chitragupta's book as events, the verdict comes from the server's judge function,
// and the birth from its birth function. Offline, or with no project configured, the browser decides as before.
import { CLOUD } from '../config.js';
import * as soul from './soul.js';

const SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';
export const enabled = !!(CLOUD.url && CLOUD.anonKey);
let sb = null, session = null, busy = null, lastSync = 0, error = '', timer = 0;
const subs = new Set();
const emit = () => subs.forEach((f) => f(status()));
export const onChange = (fn) => { subs.add(fn); return () => subs.delete(fn); };
export const status = () => ({ enabled, email: session?.user?.email || null, uid: session?.user?.id || null, syncing: !!busy, lastSync, error, pending: unsent(soul.soul()), saveFailing: soul.saveFailing() });
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
const adopted = () => globalThis.dispatchEvent?.(new Event('soul-adopted'));

// ---- the client, made only when a project is configured ----
async function client() {
  if (!enabled) return null;
  if (sb) return sb;
  const { createClient } = await import(SDK);
  // pkce: the sign-in link comes back with ?code=, which leaves the #/ routes alone
  sb = createClient(CLOUD.url, CLOUD.anonKey, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'lokdharshan.auth' } });
  sb.auth.onAuthStateChange((ev, s) => {
    const was = session?.user?.id; session = s; emit();
    if (s?.user && s.user.id !== was) setTimeout(() => { attachP = attach().catch(fail); }, 0);
  });
  const { data } = await sb.auth.getSession(); session = data.session;
  return sb;
}
const fail = (e) => { error = navigator.onLine === false ? 'Offline' : (e?.message || String(e)); emit(); };

// at start-up: sign in from a returning link or a kept session, then sync; and keep syncing after saves
// settled once the kept session (if any) is loaded, so a page opened straight onto the court knows who is playing;
// attachP, once the sign-in's own sync (which may take up another device's or account's soul) is done
let readyP = Promise.resolve(), attachP = Promise.resolve();
// (the client's library is fetched only for a player who has signed in here, or comes back from a sign-in link: a
// guest's page asks nothing of the CDN until the sign-in is opened, signIn and verifyCode below)
const signedInHere = () => {
  try { if (/[?&]code=/.test(location.search)) return true; const st = globalThis.localStorage;
    for (let i = 0; i < (st?.length || 0); i++) { const k = st.key(i) || ''; if (k.startsWith('sb-') || k.startsWith('lokdharshan.auth')) return true; } } catch { /* storage blocked */ }
  return false;
};
export async function init() {
  if (!enabled) return;
  if (signedInHere()) readyP = withTimeout((async () => { await client(); emit(); })(), 6000).catch(fail);
  await readyP;
  if (session) { attachP = attach().catch(fail); await attachP; }
  soul.onSave(() => { clearTimeout(timer); timer = setTimeout(() => sync().catch(fail), 30000); });
  addEventListener('online', () => sync().catch(fail));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sync().catch(fail); });
}

export async function signIn(email) {
  const c = await client();
  const { error: e } = await c.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
  if (e) throw e;
}
// the code in the same email: for when the link is opened on another device or browser
export async function verifyCode(email, token) {
  const c = await client();
  const { error: e } = await c.auth.verifyOtp({ email, token, type: 'email' });
  if (e) throw e;
}
// (the soul stays this account's in this browser: another account signing in here puts it aside, see attach)
// (scope local: only this browser signs out; the account's other devices keep their sign-in)
export async function signOut() { const c = await client(); await sync().catch(() => {}); await c.auth.signOut({ scope: 'local' }); session = null; emit(); }

// ---- guest to account ----
// The first sign-in on this device: if the account has no soul yet, this guest soul becomes it. If the account has
// one and this browser's soul is new, the account's is taken up here. If both have lived, the player chooses.
// A soul here that is another account's is never handed over: it is put aside in this browser (soul.swap), and this
// account's own soul comes in its place, from where it was put aside here before, or from the cloud by the sync.
let attaching = null;
const attach = () => (attaching ||= attachNow().finally(() => { attaching = null; }));
async function attachNow() {
  const c = await client(), uid = session?.user?.id; if (!uid) return;
  if (soul.soul().owner && soul.soul().owner !== uid) {
    if (!soul.swap(uid)) { await c.auth.signOut({ scope: 'local' }); session = null; error = 'This browser has no room to keep the other account’s soul'; emit(); return; }
    adopted(); emit();
  }
  const S = soul.soul();
  // already this account's: the sync sends what is new, and takes up a newer save another device made (push)
  if (S.owner === uid) return sync(true);
  const { data: row, error: e } = await c.from('souls').select('state, lives, updated_at').eq('user_id', uid).maybeSingle();
  if (e) throw e;
  const blankHere = !lived(S);
  if (!row || (!row.lives && !lived(row.state))) { soul.setOwner(uid); return sync(true); }
  const freed = row.state?.freed?.length ? ', and freed' : '';
  if (blankHere || confirm(`This account already has a soul (${row.lives} ${row.lives === 1 ? 'life' : 'lives'} lived${freed}). Take it up on this device? This browser's soul (${S.lives} lived) will be replaced.\n\nCancel keeps this browser's soul and signs you out.`)) {
    // (the guest soul is kept aside in this browser first, as swap keeps another account's: it is not lost)
    if (!blankHere && !soul.keepAside('guest')) { await c.auth.signOut({ scope: 'local' }); session = null; error = 'This browser has no room to keep its own soul aside'; emit(); return; }
    soul.adopt({ ...row.state, pending: [] }, uid, row.updated_at); emit(); adopted(); return;
  }
  await c.auth.signOut({ scope: 'local' }); session = null; emit();
}
// whether a save has lived at all: a life lived or in progress, or, after moksha (soul.newCycle, which counts lives from
// nought again), the record of the ways out found and the endings seen. Such a soul is never written over as empty
export const lived = (s) => !!(s && (s.lives || s.life || s.last || s.freed?.length || Object.keys(s.endings || {}).length));

// ---- the sync: the soul's row, then each life's row, its new events and how it ended, then the whole save ----
export function unsent(S) {
  const lives = [...(S.pending || []), ...(S.life ? [S.life] : [])].filter((L) => !L.sync?.lost);
  return lives.reduce((n, L) => n + (L.ledger?.length || 0) - (L.sync?.n || 0), 0);
}
export async function sync(force = false) {
  if (!enabled || !session) return false;
  if (busy) return busy;
  if (!force && Date.now() - lastSync < 5000) return true;
  busy = (async () => {
    try {
      const uid = session.user.id, S = soul.soul(), rev = S.rev;
      if (S.owner !== uid) return false; // (whose soul this is, attach settles first)
      const r = await push(await client(), S, uid);
      // a newer save made on another device: taken up here, with the lives this browser has still to send
      if (r?.pull) { soul.adopt({ ...r.pull.state, pending: S.pending || [] }, uid, r.pull.updated_at); adopted(); }
      // the cloud holds the save as it was when the sync began: the save about to be made marks that, unless the
      // game saved while the sync was on the way, which leaves those saves still to send
      // (saved quietly: the mark is not news, and would otherwise set the next sync going, and so on for ever)
      else { S.synced = S.rev === rev ? rev + 1 : rev; soul.save(true); }
      lastSync = Date.now(); error = split || (soul.life()?.sync?.lost === 'split' ? SPLIT : ''); split = ''; return true;
    }
    catch (e) { fail(e); return false; }
    finally { busy = null; emit(); }
  })();
  emit();
  return busy;
}
// the save's fields that are this browser's own, not the soul's
const LOCAL = ['pending', 'rev', 'cloudAt', 'synced'];
// which of two saves is further along: more lives lived, then a life in progress, then the later save
const ahead = (a = {}, b = {}) => { const k = (s) => [s.lives || 0, s.life ? 1 : 0, s.savedAt || 0], x = k(a), y = k(b); const i = x.findIndex((v, j) => v !== y[j]); return i >= 0 && x[i] > y[i]; };
// exported for the tests: c is a Supabase client (or a stand-in), S the soul, uid the account. Returns { pull: row }
// when the cloud holds a newer save than this browser's, which the caller takes up instead of writing over it.
export async function push(c, S, uid) {
  const ok = (r) => { if (r.error) throw r.error; return r.data; };
  // the soul's row first: the book's rows hang from it (made empty if it is not there; its save is written last)
  ok(await c.from('souls').upsert({ user_id: uid }, { onConflict: 'user_id', ignoreDuplicates: true }));
  await book(c, S, uid);
  // The whole save, written only over the copy this browser last saw (updated_at is the server's, and moves only
  // when the save changes). If another device wrote since, its save is taken up when it is further along, or when
  // nothing has changed here since the last sync; else this browser's is written over it.
  const state = Object.fromEntries(Object.entries(S).filter(([k]) => !LOCAL.includes(k)));
  let at = S.cloudAt;
  for (let i = 0; i < 3; i++) {
    if (at) {
      const done = ok(await c.from('souls').update({ state, lives: S.lives }).eq('user_id', uid).eq('updated_at', at).select('updated_at'));
      if (done?.length) { S.cloudAt = done[0].updated_at; return null; }
    }
    const row = ok(await c.from('souls').select('state, lives, updated_at').eq('user_id', uid).single());
    const changedHere = S.rev > (S.synced ?? -1);
    // (the life here was also played on from another device, whose acts the book kept: that device's save goes on it)
    const splitHere = S.life?.sync?.lost === 'split' && row.state?.life?.id === S.life.id;
    if (row.updated_at !== S.cloudAt && (!changedHere || splitHere || ahead(row.state, S))) return { pull: row };
    at = row.updated_at;
  }
  throw new Error('The save is changing on another device');
}
// Each life's row, its new events and how it ended, oldest life first (a life's place in the book follows the order
// its row arrives in). A life the book will never take (another account's, or judged before its last acts came: the
// row security refuses it, for good) is let go, so it cannot hold up the rest; any other failure stops here, to be
// tried again from the same place.
const REFUSED = new Set(['42501', '23503', '23514', '22P02']);
// a life played on from the same point on two devices: the book keeps the acts that reached it first
const SPLIT = 'This life was also lived on another device, and the book keeps that one: what was done here since is not counted';
let split = '';
async function book(c, S, uid) {
  const ok = (r) => { if (r.error) throw r.error; return r.data; };
  for (const L of [...(S.pending || []), ...(S.life ? [S.life] : [])]) {
    L.id ||= crypto.randomUUID(); L.sync ||= { row: false, n: 0, end: false }; L.g0 ||= { s: 0, r: 0, t: 0 }; // lives begun before Phase C
    if (L.sync.lost || (L.sync.wait && Date.now() - L.sync.wait < 15000)) continue; // (its birth is being asked of the server)
    try {
      if (!L.sync.row) {
        // (born_at is the server's: the time the row arrives. fresh: the first life after beginning again, so the
        // server carries nothing over to it, even when it was begun offline and the birth function never heard)
        ok(await c.from('lives').upsert({ id: L.id, soul_id: uid, n: L.n, place: L.place, lean: L.lean, span: L.span, g0: L.g0, fresh: !!L.fresh }, { onConflict: 'id', ignoreDuplicates: true }));
        // the birth was asked of the server and its answer never came: the server may have made the row all the same
        if (L.sync.asked) reconcile(L, ok(await c.from('lives').select('n, span, g0, tapas0, server_born').eq('id', L.id).maybeSingle()));
        L.sync.row = true;
      }
      while (L.sync.n < L.ledger.length) {
        const from = L.sync.n, part = L.ledger.slice(from, from + 200);
        if (!(await send(c, L.id, part.map(({ t, type, punya, papa, g, note, ...data }, k) => ({ soul_id: uid, life_id: L.id, seq: from + k, t, type, data }))))) {
          L.sync.lost = 'split'; split = SPLIT; console.warn('life lived on another device too', L.id); break;
        }
        L.sync.n = from + part.length;
      }
      // how it ended, once the last thought is known
      if (L.cause && L.last && !L.sync.end && !L.sync.lost) {
        ok(await c.from('lives').update({ cause: L.cause, last_thought: L.last, ended_at: new Date().toISOString() }).eq('id', L.id));
        L.sync.end = true;
      }
    } catch (e) {
      if (!REFUSED.has(e?.code)) throw e;
      L.sync.lost = e.code; console.warn('life not taken by the book', L.id, e);
    }
  }
  S.pending = (S.pending || []).filter((L) => !L.sync.lost && !(L.sync.row && L.sync.n >= L.ledger.length && L.sync.end));
}
// One batch of a life's acts into the book (an insert: the book refuses a place already taken, 23505). Acts already
// there that are the same as these (a batch sent again because its answer was lost on the way) are let be, and the
// rest sent; other acts in their places mean the life was played on from the same point on another device too, and
// false is returned: the book keeps what reached it first.
async function send(c, lifeId, rows) {
  for (let todo = rows, i = 0; i < 4; i++) {
    const r = await c.from('karma_events').insert(todo);
    if (!r.error) return true;
    if (r.error.code !== '23505') throw r.error;
    const { data: had, error: e } = await c.from('karma_events').select('seq, t, type, data').eq('life_id', lifeId).gte('seq', rows[0].seq).lte('seq', rows[rows.length - 1].seq);
    if (e) throw e;
    const mine = new Map(rows.map((x) => [x.seq, x]));
    if (!(had || []).every((h) => sameAct(h, mine.get(h.seq)))) return false;
    const there = new Set((had || []).map((h) => h.seq)); todo = rows.filter((x) => !there.has(x.seq));
    if (!todo.length) return true;
  }
  throw new Error('The book is busy: try again');
}
// the same act, as the book gives it back (jsonb keeps its keys in its own order, and t is a real)
const canon = (x) => (Array.isArray(x) ? x.map(canon) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, canon(x[k])])) : x);
const sameAct = (a, b) => !!b && a.type === b.type && Math.abs((+a.t || 0) - (+b.t || 0)) < 0.05
  && JSON.stringify(canon(a.data ?? {})) === JSON.stringify(canon(JSON.parse(JSON.stringify(b.data ?? {}))));
// The birth asked of the server came too late, so the browser played its own (birth, below); if the server made the
// row all the same, its birth is the one the book holds and the judge reads. The life here takes it up as far as is
// safe while it is being played: its number, its span, and the gunas and tapas it began with (the running ones moved
// by as much). Its place and leaning stay, as the world is already built around them; the judge does not read them.
function reconcile(L, row) {
  const was = L.sync.asked;
  if (!row?.server_born || L.cause || typeof was !== 'object') return;
  if (Number.isInteger(row.n)) L.n = row.n;
  if (row.span > 0) L.span = row.span;
  if (row.g0) { L.g ||= {}; for (const k of ['s', 'r', 't']) L.g[k] = (L.g[k] || 0) + (+row.g0[k] || 0) - (+L.g0?.[k] || 0); L.g0 = { s: 0, r: 0, t: 0, ...row.g0 }; }
  if (Number.isFinite(row.tapas0) && Number.isFinite(was.tapas)) L.tapas = Math.max(0, (L.tapas || 0) + row.tapas0 - was.tapas);
}

// ---- the weekly board (migration 20261222000000_leaderboard.sql) ----
// { punya: [{ name, punya }], moksha: [{ name, lives }], me: this player's public name or null }. Null, quietly, when
// there is no board to show: no project, offline, slow, or the migration not applied yet (the RPC is not there).
export async function leaderboard() {
  if (!enabled) return null;
  try {
    const c = await withTimeout(client(), 6000);
    const { data, error: e } = await withTimeout(c.rpc('leaderboard'), 6000);
    if (e || !Array.isArray(data?.punya) || !Array.isArray(data?.moksha)) return null;
    const uid = session?.user?.id;
    const mine = uid ? await withTimeout(c.from('souls').select('name').eq('user_id', uid).maybeSingle(), 6000).catch(() => null) : null;
    return { punya: data.punya, moksha: data.moksha, me: mine?.data?.name ?? null };
  } catch { return null; }
}
// the player's public name; empty clears it (and takes them off the board). Returns the name as the server kept it
// (trimmed, inner spaces made one), or null. Throws the server's refusal: taken, not a name, or no soul row yet.
export async function setName(name) {
  const c = await client();
  if (!c || !session) throw new Error('Sign in first');
  const { data, error: e } = await withTimeout(c.rpc('set_name', { p_name: String(name ?? '').trim() || null }), 8000);
  if (e) throw e;
  return data ?? null;
}

// ---- the server's two judgements; null means play on with the browser's own ----
async function call(name, body, ms) {
  if (!enabled || !session) return null;
  try {
    const c = await client();
    const { data, error: e } = await withTimeout(c.functions.invoke(name, { body }), ms);
    if (e) throw e;
    return data;
  } catch (e) { fail(e); return null; }
}
// the verdict of the life that has just ended: its events must all be there first
export async function judge(L) {
  if (!enabled || !L?.id || L.sync?.lost) return null; // (a life the book does not hold as it was played here)
  await readyP;
  if (!session) return null;
  if (busy) await busy; // a sync begun earlier may not hold the last acts
  if (!(await withTimeout(sync(true), 8000).catch(() => false))) return null;
  return call('judge', { life_id: L.id }, 8000);
}
// The birth: asked for as the eyes open; the browser's own choice stands if the answer is slow. First the sign-in's
// own work (it may put this soul aside for another account's) and the sending of the life before (so the server
// judges the life just lived, not an older one); the new life's own row waits meanwhile, so that the server can make
// it. If the answer comes too late, the browser's birth stands and its row follows; the server, drawing from the
// same life id (karma.js seeded), draws the same chances; but what it draws from (the judged samskara, the soul's
// practice, the boons allowed) may differ from this browser's, so the row it may still write can name another birth.
// When this life's own row is sent (book), a row the server made is read back and taken up (reconcile); asked notes
// the tapas the browser began the life with, for that.
export async function birth(L) {
  if (!enabled || !L?.id) return null;
  L.sync ||= { row: false, n: 0, end: false }; L.sync.wait = Date.now();
  try {
    const end = Date.now() + 3000, left = () => Math.max(1, end - Date.now());
    await withTimeout(readyP, left()).catch(() => {});
    if (!session) return null;
    await withTimeout(attachP, left()).catch(() => {});
    if (soul.life() !== L) return null; // (another soul was taken up in its place)
    await withTimeout(sync(true), left()).catch(() => {});
    L.sync.asked = { tapas: L.tapas || 0 };
    return await call('birth', { life_id: L.id, n: L.n, boons: L.boons || [], fresh: !!L.fresh }, Math.max(2000, left()));
  } finally { L.sync.wait = 0; }
}
