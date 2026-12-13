// The soul and its lives: the one save of the story game (GAME_PLAN.md). A soul outlives every life; a life is
// one janma in Bhurloka, from birth to death and judgement. Every act of the life is an event in Chitragupta's
// book (the ledger), and the rules in karma.js turn events into punya, papa and guna shifts. Kept in this
// browser first, so play never waits on the network; when the player is signed in, cloud.js sends the same events to
// the server, which gives the verdict and chooses the birth (Phase C).
import { rule, birthOf } from './karma.js';
import { tithiOf } from './tithi.js';

const KEY = 'lokdharshan.soul.v1';
// owner: the account this soul belongs to, once signed in; pending: ended lives not yet all sent to the server
const blank = () => ({ lives: 0, samskara: null, boons: [], endings: {}, codex: {}, life: null, last: null, owner: null, pending: [], savedAt: 0 });
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') return { ...blank(), ...s }; } catch { /* storage blocked */ } return blank(); }
let S = load();
const hooks = new Set();
export const onSave = (fn) => { hooks.add(fn); return () => hooks.delete(fn); };
export const save = () => { S.savedAt = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* keep going in memory */ } hooks.forEach((f) => f(S)); };
// another device's save, taken up whole (cloud.js, after sign-in)
export const adopt = (state, owner) => { S = { ...blank(), ...state, owner }; save(); };
export const setOwner = (owner) => { S.owner = owner; save(); };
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
export const AGE0 = 5;
export const stageOf = (age) => STAGES.reduce((m, s) => (age >= s.from ? s : m), STAGES[0]);

// ---- birth: where the soul is born follows what it carries (karma.js birthOf; the server uses the same rules) ----
export function birth() {
  const B = birthOf({ samskara: S.samskara, boons: S.boons, practice: S.practice });
  S.life = {
    id: uuid(), n: S.lives + 1, born: new Date().toISOString(), place: B.place, line: B.line, lean: B.lean,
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
export function judged(v) { const L = S.life; if (!L || !v?.end) return; L.judged = v; L.punya = v.punya; L.papa = v.papa; if (v.g) L.g = v.g; save(); }

// ---- Chitragupta's book: one event per act ----
export function record(type, data = {}) {
  const L = S.life; if (!L || L.cause) return null;
  const r = rule(type, data);
  const e = { t: Math.round(L.age * 10) / 10, type, ...data, punya: r.punya || 0, papa: r.papa || 0, g: r.g || null, note: r.note };
  L.ledger.push(e);
  L.punya += e.punya; L.papa += e.papa;
  if (r.g) for (const k in r.g) L.g[k] += r.g[k];
  (r.tags || []).forEach((x) => { L.tags[x] = (L.tags[x] || 0) + 1; });
  if (r.wrong != null) L.wrongs.push(r.wrong);
  if (r.ripu) L.yields[r.ripu] = (L.yields[r.ripu] || 0) + 1;
  save();
  return e;
}

// ---- the end of a life ----
export function die(cause, last) { const L = S.life; if (!L) return; L.cause ||= cause; if (last) L.last = last; save(); }
export function setLast(last) { if (S.life) { S.life.last = last; save(); } }

// after judgement and the world it led to: the life is closed and its samskara kept for the next birth
export function close(end, samskara) {
  const L = S.life; if (!L) return;
  S.lives++; S.endings[end] ||= new Date().toISOString();
  // a liberation is remembered by the soul's record, even across new cycles (Phase F)
  if (!samskara && (end === 'vaikuntha' || end === 'brahmaloka')) S.freed = [...(S.freed || []), { end, n: L.n, lives: S.lives, at: new Date().toISOString() }];
  S.practice = Math.max(S.practice || 0, Math.floor(L.tapas || 0)); // the yoga practised is not lost
  S.last = { n: L.n, end, cause: L.cause, age: Math.round(L.age), punya: L.punya, papa: L.papa, place: L.place };
  // a signed-in soul keeps the ended life until all of it has reached the server
  if (S.owner && L.id && !(L.sync?.row && L.sync.n >= L.ledger.length && L.sync.end)) {
    const { seen, missions, ...keep } = L; S.pending = [...(S.pending || []), keep].slice(-5);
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
export const reset = () => { S = { ...blank(), owner: S.owner }; save(); };
// after moksha, the play begins again as a new soul (Phase F): nothing carries over, but the record of the ways
// out already found stays, and the endings seen
export const newCycle = () => { S = { ...blank(), owner: S.owner, freed: S.freed || [], endings: S.endings || {} }; save(); };
