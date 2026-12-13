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
export async function init() {
  if (!enabled) return;
  readyP = withTimeout((async () => { await client(); emit(); })(), 6000).catch(fail);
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
export async function signOut() { const c = await client(); await sync().catch(() => {}); await c.auth.signOut(); session = null; emit(); }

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
    if (!soul.swap(uid)) { await c.auth.signOut(); session = null; error = 'This browser has no room to keep the other account’s soul'; emit(); return; }
    adopted(); emit();
  }
  const S = soul.soul();
  // already this account's: the sync sends what is new, and takes up a newer save another device made (push)
  if (S.owner === uid) return sync(true);
  const { data: row, error: e } = await c.from('souls').select('state, lives, updated_at').eq('user_id', uid).maybeSingle();
  if (e) throw e;
  const blankHere = !S.lives && !S.life && !S.last;
  if (!row || (!row.lives && !row.state?.life && !row.state?.last)) { soul.setOwner(uid); return sync(true); }
  if (blankHere || confirm(`This account already has a soul (${row.lives} ${row.lives === 1 ? 'life' : 'lives'} lived). Take it up on this device? This browser's soul (${S.lives} lived) will be replaced.\n\nCancel keeps this browser's soul and signs you out.`)) {
    soul.adopt({ ...row.state, pending: [] }, uid, row.updated_at); emit(); adopted(); return;
  }
  await c.auth.signOut(); session = null; emit();
}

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
      const uid = session.user.id, S = soul.soul();
      if (S.owner !== uid) return false; // (whose soul this is, attach settles first)
      const r = await push(await client(), S, uid);
      // a newer save made on another device: taken up here, with the lives this browser has still to send
      if (r?.pull) { soul.adopt({ ...r.pull.state, pending: S.pending || [] }, uid, r.pull.updated_at); adopted(); }
      else { S.synced = S.rev + 1; soul.save(); }
      lastSync = Date.now(); error = ''; return true;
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
    if (row.updated_at !== S.cloudAt && (!changedHere || ahead(row.state, S))) return { pull: row };
    at = row.updated_at;
  }
  throw new Error('The save is changing on another device');
}
// Each life's row, its new events and how it ended, oldest life first (a life's place in the book follows the order
// its row arrives in). A life the book will never take (another account's, or judged before its last acts came: the
// row security refuses it, for good) is let go, so it cannot hold up the rest; any other failure stops here, to be
// tried again from the same place.
const REFUSED = new Set(['42501', '23503', '23514', '22P02']);
async function book(c, S, uid) {
  const ok = (r) => { if (r.error) throw r.error; };
  for (const L of [...(S.pending || []), ...(S.life ? [S.life] : [])]) {
    L.id ||= crypto.randomUUID(); L.sync ||= { row: false, n: 0, end: false }; L.g0 ||= { s: 0, r: 0, t: 0 }; // lives begun before Phase C
    if (L.sync.lost || (L.sync.wait && Date.now() - L.sync.wait < 15000)) continue; // (its birth is being asked of the server)
    try {
      if (!L.sync.row) {
        // (born_at is the server's: the time the row arrives)
        ok(await c.from('lives').upsert({ id: L.id, soul_id: uid, n: L.n, place: L.place, lean: L.lean, span: L.span, g0: L.g0 }, { onConflict: 'id', ignoreDuplicates: true }));
        L.sync.row = true;
      }
      while (L.sync.n < L.ledger.length) {
        const from = L.sync.n, part = L.ledger.slice(from, from + 200);
        ok(await c.from('karma_events').upsert(part.map(({ t, type, punya, papa, g, note, ...data }, k) => ({ soul_id: uid, life_id: L.id, seq: from + k, t, type, data })), { onConflict: 'life_id,seq', ignoreDuplicates: true }));
        L.sync.n = from + part.length;
      }
      // how it ended, once the last thought is known
      if (L.cause && L.last && !L.sync.end) {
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
  if (!enabled || !L?.id) return null;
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
// same life id (karma.js seeded), will have chosen the same birth for the same soul, so the row it may still write
// names the birth that is being played.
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
    return await call('birth', { life_id: L.id, n: L.n, boons: L.boons || [], fresh: !!L.fresh }, Math.max(2000, left()));
  } finally { L.sync.wait = 0; }
}
