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
export const status = () => ({ enabled, email: session?.user?.email || null, uid: session?.user?.id || null, syncing: !!busy, lastSync, error, pending: unsent(soul.soul()) });
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

// ---- the client, made only when a project is configured ----
async function client() {
  if (!enabled) return null;
  if (sb) return sb;
  const { createClient } = await import(SDK);
  // pkce: the sign-in link comes back with ?code=, which leaves the #/ routes alone
  sb = createClient(CLOUD.url, CLOUD.anonKey, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'lokdharshan.auth' } });
  sb.auth.onAuthStateChange((ev, s) => {
    const was = session?.user?.id; session = s; emit();
    if (s?.user && s.user.id !== was) setTimeout(() => attach().catch(fail), 0);
  });
  const { data } = await sb.auth.getSession(); session = data.session;
  return sb;
}
const fail = (e) => { error = navigator.onLine === false ? 'Offline' : (e?.message || String(e)); emit(); };

// at start-up: sign in from a returning link or a kept session, then sync; and keep syncing after saves
// settled once the kept session (if any) is loaded, so a page opened straight onto the court knows who is playing
let readyP = Promise.resolve();
export async function init() {
  if (!enabled) return;
  readyP = withTimeout((async () => { await client(); emit(); })(), 6000).catch(fail);
  await readyP;
  try { if (session) await attach(); } catch (e) { fail(e); }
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
export async function signOut() { const c = await client(); await sync().catch(() => {}); await c.auth.signOut(); session = null; emit(); }

// ---- guest to account ----
// The first sign-in on this device: if the account has no soul yet, this guest soul becomes it. If the account has
// one and this browser's soul is new, the account's is taken up here. If both have lived, the player chooses.
async function attach() {
  const c = await client(), uid = session?.user?.id; if (!uid) return;
  const S = soul.soul();
  if (S.owner === uid) return sync();
  const { data: row, error: e } = await c.from('souls').select('state, lives, updated_at').eq('user_id', uid).maybeSingle();
  if (e) throw e;
  const blankHere = !S.lives && !S.life && !S.last;
  if (!row || (!row.lives && !row.state?.life && !row.state?.last)) { soul.setOwner(uid); return sync(true); }
  if (blankHere || confirm(`This account already has a soul (${row.lives} ${row.lives === 1 ? 'life' : 'lives'} lived). Take it up on this device? This browser's soul (${S.lives} lived) will be replaced.\n\nCancel keeps this browser's soul and signs you out.`)) {
    soul.adopt({ ...row.state, pending: [] }, uid); emit(); dispatchEvent(new Event('soul-adopted')); return;
  }
  await c.auth.signOut(); session = null; emit();
}

// ---- the sync: the whole save, then each life's row, its new events, and how it ended ----
export function unsent(S) {
  const lives = [...(S.pending || []), ...(S.life ? [S.life] : [])];
  return lives.reduce((n, L) => n + (L.ledger?.length || 0) - (L.sync?.n || 0), 0);
}
export async function sync(force = false) {
  if (!enabled || !session) return false;
  if (busy) return busy;
  if (!force && Date.now() - lastSync < 5000) return true;
  busy = (async () => {
    try { await push(await client(), soul.soul(), session.user.id); lastSync = Date.now(); error = ''; soul.save(); return true; }
    catch (e) { fail(e); return false; }
    finally { busy = null; emit(); }
  })();
  emit();
  return busy;
}
// exported for the tests: sb is a Supabase client (or a stand-in), S the soul, uid the account
export async function push(c, S, uid) {
  const { pending, ...state } = S;
  const ok = ({ error: e }) => { if (e) throw e; };
  ok(await c.from('souls').upsert({ user_id: uid, state, lives: S.lives, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }));
  for (const L of [...(S.pending || []), ...(S.life ? [S.life] : [])]) {
    L.id ||= crypto.randomUUID(); L.sync ||= { row: false, n: 0, end: false }; L.g0 ||= { s: 0, r: 0, t: 0 }; // lives begun before Phase C
    if (!L.sync.row) {
      ok(await c.from('lives').upsert({ id: L.id, soul_id: uid, n: L.n, born_at: L.born, place: L.place, lean: L.lean, span: L.span, g0: L.g0 }, { onConflict: 'id', ignoreDuplicates: true }));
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
  }
  S.pending = (S.pending || []).filter((L) => !(L.sync.row && L.sync.n >= L.ledger.length && L.sync.end));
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
// the birth: asked for as the eyes open; the browser's own choice stands if the answer is slow
export async function birth(L) {
  if (!enabled || !L?.id) return null;
  await readyP;
  if (!session) return null;
  return call('birth', { life_id: L.id, n: L.n, boons: L.boons || [], fresh: !!L.fresh }, 5000);
}
