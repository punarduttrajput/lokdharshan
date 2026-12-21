// The soul and its lives: the one save of the story game (GAME_PLAN.md). A soul outlives every life; a life is
// one janma in Bhurloka, from birth to death and judgement. Every act of the life is an event in Chitragupta's
// book (the ledger), and the rules in karma.js turn events into punya, papa and guna shifts. Kept in this
// browser first, so play never waits on the network; when the player is signed in, cloud.js sends the same events to
// the server, which gives the verdict and chooses the birth (Phase C).
import { rule, birthOf, seeded, AGE0 } from './karma.js';
import { defending, toEvents, OFTEN, PER_YEAR, FIRST } from './judge.js';
import { tithiOf } from './tithi.js';

const KEY = 'lokdharshan.soul.v1', REV = KEY + '.rev', VERSION = 2;
// owner: the account this soul belongs to, once signed in; pending: ended lives not yet all sent to the server.
// v: the shape of the save (migrate brings an older one up to it); rev: counts the saves of this browser, so a tab
// left open on an older copy cannot write over a newer one; cloudAt and synced: the cloud's copy as this browser last
// saw it, and the rev it matched (cloud.js)
const blank = () => ({ v: VERSION, rev: 0, lives: 0, samskara: null, boons: [], endings: {}, codex: {}, life: null, last: null, owner: null, pending: [], savedAt: 0, cloudAt: null, synced: -1 });
// a save of an older shape, made current: v1 (before the version) lacked rev and the cloud's marks
export function migrate(s) {
  // (the version is read from the save as it came: blank() would supply the current one to a save that has none)
  const o = { ...blank(), ...s };
  if (!(+s?.v >= 2)) { o.pending = Array.isArray(o.pending) ? o.pending : []; o.rev = +o.rev || 0; o.cloudAt = null; o.synced = -1; o.v = 2; }
  return o;
}
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
// what a save could not be written for, while it cannot (a full or blocked storage); the account dialog shows it,
// and 'soul-save-failed' tells the page when it starts
export const storage = { ok: true, error: '' };
function write(key, s) {
  try { store()?.setItem(key, JSON.stringify(s)); storage.ok = true; storage.error = ''; return true; }
  catch (e) {
    if (storage.ok) { console.warn(e); globalThis.dispatchEvent?.(new Event('soul-save-failed')); }
    storage.ok = false; storage.error = e?.name || String(e); return false;
  }
}
// a save that cannot be read is kept aside under its own key, and play begins again blank
function read(key) {
  let raw = null; try { raw = store()?.getItem(key) ?? null; } catch { return null; }
  if (raw == null) return null;
  try { const s = JSON.parse(raw); if (s && typeof s === 'object') return s; } catch { /* kept aside below */ }
  const st = store(); try { st.setItem(st.getItem(key + '.broken') == null ? key + '.broken' : key + '.broken.' + Date.now(), raw); } catch { /* no room even for that */ }
  console.warn(key + '.broken'); return null;
}
const s0 = read(KEY);
let S = s0 ? migrate(s0) : blank();
const hooks = new Set();
export const onSave = (fn) => { hooks.add(fn); return () => hooks.delete(fn); };
const storedRev = () => { try { return +(store()?.getItem(REV)) || 0; } catch { return 0; } };
// what was last written, less the marks every save changes: a save with nothing new in it writes nothing, so two tabs
// open on one life do not take up each other's saves in turn for ever (each taking-up redraws, and a redraw saves)
let lastBody = '';
const body = () => { const { rev, savedAt, ...rest } = S; return JSON.stringify(rest); };
// quiet: the cloud's own bookkeeping (cloud.js), which is not news to send again (onSave would schedule another sync)
export const save = (quiet = false) => {
  // another tab has taken up this soul's newer save: this tab's world is out of date, and writes nothing
  if (stale) return;
  // another tab saved since this one last read: its save stands, and is taken up here instead of written over
  if (storedRev() > S.rev) { const s = read(KEY); if (s && (+s.rev || 0) > S.rev) { S = migrate(s); lastBody = body(); taken(); return; } }
  const b = body(); if (b === lastBody && storage.ok) return;
  S.rev = Math.max(S.rev || 0, storedRev()) + 1; S.savedAt = Date.now();
  if (write(KEY, S)) { lastBody = b; try { store()?.setItem(REV, String(S.rev)); } catch { /* the save itself holds rev */ } }
  if (!quiet) hooks.forEach((f) => f(S));
};
// another tab's save: the soul in memory follows it, and the page is drawn again ('soul-adopted', main.js). A hidden
// tab waits until it is looked at, and a run of saves is drawn once, so a tab does not rebuild its world at each save
let stale = false, takeT = 0;
function taken() {
  stale = true; clearTimeout(takeT);
  if (globalThis.document?.visibilityState === 'hidden') return;
  takeT = setTimeout(() => { stale = false; globalThis.dispatchEvent?.(new Event('soul-adopted')); }, 300);
}
globalThis.addEventListener?.('storage', (e) => {
  if (e.key !== KEY || e.newValue == null) return;
  let s; try { s = JSON.parse(e.newValue); } catch { return; }
  if (s && typeof s === 'object' && (+s.rev || 0) > S.rev) { S = migrate(s); lastBody = body(); taken(); }
});
globalThis.document?.addEventListener?.('visibilitychange', () => { if (stale && document.visibilityState === 'visible') taken(); });
// another device's save, taken up whole (cloud.js); cloudAt: the cloud row's updated_at it came with
// (cloudAt is set after migrate: a copy of the old shape, without v, would have it cleared, and be pulled again and again)
export const adopt = (state, owner, cloudAt = null) => { const rev = S.rev; S = migrate({ ...state, owner, rev }); S.cloudAt = cloudAt; S.synced = S.rev + 1; save(); };
// the soul here, kept aside under its own key before another is taken up in its place (cloud.js: a guest soul replaced
// by the account's); false when it could not be written
export function keepAside(tag) { const k = KEY + '.' + tag; let had = null; try { had = store()?.getItem(k); } catch { /* none */ } return write(had == null ? k : k + '.' + Date.now(), S); }
export const setOwner = (owner) => { S.owner = owner; save(); };
// a different account signs in: the soul here is put aside under its owner's key (taken up again when they come
// back), and this account's own, if it was put aside here before, comes in its place; else a blank soul, filled from
// the cloud by the sync. False when the soul here could not be kept aside (it is not given up then)
export function swap(owner) {
  const aside = (o) => KEY + '.' + o;
  if (S.owner && !write(aside(S.owner), S)) return false;
  const kept = read(aside(owner)); try { store()?.removeItem(aside(owner)); } catch { /* left for next time */ }
  const rev = S.rev; S = kept ? migrate({ ...kept, owner, rev }) : { ...blank(), owner, rev }; save(); return true;
}
// a save that could not be written: whether one is failing now (the account dialog shows it)
export const saveFailing = () => !storage.ok;
const uuid = () => globalThis.crypto?.randomUUID?.() || 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); });
export const soul = () => S;
export const life = () => S.life;

// ---- the stages of a life (the four ashramas); a life is about an hour of play ----
export const YEARS_PER_MINUTE = 1.2; // so childhood passes in a few minutes and old age comes near the hour
export const STAGES = [
  { id: 'balya', name: 'Childhood', sa: 'बाल्य', from: 0 },
  { id: 'yauvana', name: 'Youth', sa: 'यौवन', from: 12 },
  { id: 'grihastha', name: 'The householder', sa: 'गृहस्थ', from: 24 },
  { id: 'vanaprastha', name: 'Old age', sa: 'वानप्रस्थ', from: 50 },
];
// a life is taken up at five: the years of infancy pass before the play begins (a baby cannot walk to a shrine)
export { AGE0 };
export const stageOf = (age) => STAGES.reduce((m, s) => (age >= s.from ? s : m), STAGES[0]);

// ---- birth: where the soul is born follows what it carries (karma.js birthOf; the server uses the same rules) ----
export function birth() {
  // (the chances drawn from the life's id: the server's birth function draws the same, karma.js seeded)
  const id = uuid(), B = birthOf({ samskara: S.samskara, boons: S.boons, practice: S.practice }, seeded(id));
  S.life = {
    id, n: S.lives + 1, born: new Date().toISOString(), place: B.place, line: B.line, lean: B.lean,
    age: AGE0, age0: AGE0, played: 0, span: B.span, pranaMax: B.pranaMax, prana: B.prana,
    g: B.g, g0: { ...B.g }, punya: 0, papa: 0, tags: {}, wrongs: [], yields: {}, ledger: [], seen: {}, missions: {}, last: null, cause: null,
    // tejas begins part full; pride begins at nothing
    tapas: B.tapas, tejas: B.tejas ?? 40, pride: 0, hunger: 0,
    // Phase D: the astras the rishi has taught, and the lunar day the life began on (festivals follow from it)
    astras: [...(B.astras || [])], tithi0: tithiOf(new Date()),
    // for the server: the boons bought for this birth, whether the soul began again, and what has been sent
    boons: [...S.boons], fresh: !S.lives && !S.last, sync: { row: false, n: 0, end: false },
  };
  S.boons = []; save();
  return S.life;
}
// the server chose the birth (cloud.js): its choice replaces the one made here, before the life has begun
export function reborn(b) {
  const L = S.life; if (!L || L.played > 0) return;
  Object.assign(L, { n: b.n, place: b.place, lean: b.lean, span: b.span });
  if (b.line) L.line = b.line;
  if (b.g) { L.g = { ...b.g }; L.g0 = { ...b.g }; }
  if (b.pranaMax) { L.pranaMax = b.pranaMax; L.prana = b.pranaMax; }
  if (b.tapas != null) L.tapas = b.tapas;
  if (b.tejas != null) L.tejas = b.tejas;
  if (Array.isArray(b.astras)) L.astras = [...b.astras];
  L.sync.row = true; save();
}
// the server's verdict: its numbers stand in place of this browser's
// (the server's reading of a death defending others stands too, so the court's scenes agree with its verdict)
// (once a verdict has been read, here or by the server, a late one is let be: Svarga may have spent the punya, a naraka
// purified the papa, and the ending is already shown)
export function judged(v) { const L = S.life; if (!L || !v?.end || L.judged || L.verdict) return; L.judged = v; L.punya = v.punya; L.papa = v.papa; L.atJudgement = { punya: v.punya, papa: v.papa }; if (v.g) L.g = v.g; if (L.cause && typeof v.protecting === 'boolean') L.cause.protecting = v.protecting; save(); }
// the verdict this browser reads, once: decided at the first reading of the book and kept, so the punya spent in
// Svarga or the papa purified in a naraka cannot change it when the court is shown again (a reload)
export function verdictOnce(read) { const L = S.life; if (!L) return null; if (!L.verdict) { L.verdict = read(L); L.atJudgement = { punya: L.punya, papa: L.papa }; save(); } return L.verdict; }

// ---- Chitragupta's book: one event per act ----
export function record(type, data = {}) {
  const L = S.life; if (!L || L.cause) return null;
  let r = rule(type, data);
  // the acts that can be done over and over count only so often, as the server's judge counts them (judge.js OFTEN,
  // PER_YEAR, FIRST): beyond that they are written, with nothing to them (a creature fed again after a reload, say)
  const kind = OFTEN[type], t = Math.round(L.age * 10) / 10;
  if (kind) { L.often ??= {}; if ((L.often[kind] || 0) >= FIRST + PER_YEAR[kind] * Math.max(0, t - AGE0)) r = { note: r.note }; else L.often[kind] = (L.often[kind] || 0) + 1; }
  const e = { t, type, ...data, punya: r.punya || 0, papa: r.papa || 0, g: r.g || null, note: r.note };
  L.ledger.push(e);
  L.punya += e.punya; L.papa += e.papa;
  if (r.g) for (const k in r.g) L.g[k] += r.g[k];
  (r.tags || []).forEach((x) => { L.tags[x] = (L.tags[x] || 0) + 1; });
  if (r.wrong != null) L.wrongs.push(r.wrong);
  if (r.ripu) L.yields[r.ripu] = (L.yields[r.ripu] || 0) + 1;
  save();
  recorded.forEach((f) => f(e));
  return e;
}
// told of each act as it is written (the page shows the punya rising, and counts it toward the day's goals)
const recorded = new Set();
export const onRecord = (fn) => { recorded.add(fn); return () => recorded.delete(fn); };

// ---- the end of a life ----
// the age at death goes with the cause, and a death defending others is read from the book as the server reads it
// (judge.js defending), so the court here and the server's agree (the cause is changed in place: live.js shows it)
export function die(cause, last) {
  const L = S.life; if (!L) return;
  if (!L.cause && cause) { cause.t = Math.round(L.age * 10) / 10; cause.protecting = defending(toEvents(L.ledger), cause); L.cause = cause; }
  if (last) L.last = last; save();
}
export function setLast(last) { if (S.life) { S.life.last = last; save(); } }

// after judgement and the world it led to: the life is closed and its samskara kept for the next birth
export function close(end, samskara) {
  const L = S.life; if (!L) return;
  S.lives++; S.endings[end] ||= new Date().toISOString();
  // a liberation is remembered by the soul's record, even across new cycles (Phase F)
  if (!samskara && (end === 'vaikuntha' || end === 'brahmaloka')) S.freed = [...(S.freed || []), { end, n: L.n, lives: S.lives, at: new Date().toISOString() }];
  S.practice = Math.max(S.practice || 0, Math.floor(L.tapas || 0)); // the yoga practised is not lost
  // (the punya and papa as the book was read, before Svarga spent the one or a naraka purified the other)
  const read = L.atJudgement || L;
  S.last = { n: L.n, end, cause: L.cause, age: Math.round(L.age), punya: read.punya, papa: read.papa, place: L.place };
  // a signed-in soul keeps the ended life until all of it has reached the server (oldest first, as they are sent)
  if (S.owner && L.id && !(L.sync?.row && L.sync.n >= L.ledger.length && L.sync.end)) {
    const { seen, missions, ...keep } = L; S.pending = [...(S.pending || []), keep].slice(-200);
  }
  S.samskara = samskara; S.life = null; save();
}
// the life events the soul has met, over all its lives: the next life prefers the ones it has not
export const met = (id) => { S.met = { ...(S.met || {}), [id]: ((S.met || {})[id] || 0) + 1 }; };
export const addBoon = (id) => { if (!S.boons.includes(id)) S.boons.push(id); save(); };
export const spend = (n) => { if (S.life) { S.life.punya = Math.max(0, S.life.punya - n); save(); } };
export const purify = (n) => { if (S.life) { S.life.papa = Math.max(0, S.life.papa - n); save(); } };
// a new soul: every life forgotten here (the account's past lives stay in the server's book, and the next birth is
// asked for fresh, so nothing carries over from them)
// (lives not yet all sent still go to the book, and the marks of the cloud's copy stay this browser's)
const carried = () => ({ owner: S.owner, pending: S.pending || [], rev: S.rev, cloudAt: S.cloudAt, synced: S.synced });
export const reset = () => { S = { ...blank(), ...carried() }; save(); };
// after moksha, the play begins again as a new soul (Phase F): nothing carries over, but the record of the ways
// out already found stays, and the endings seen
export const newCycle = () => { S = { ...blank(), ...carried(), freed: S.freed || [], endings: S.endings || {} }; save(); };
