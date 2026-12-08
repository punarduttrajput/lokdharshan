// The soul and its lives: the one save of the story game (GAME_PLAN.md). A soul outlives every life; a life is
// one janma in Bhurloka, from birth to death and judgement. Every act of the life is an event in Chitragupta's
// book (the ledger), and the rules in karma.js turn events into punya, papa and guna shifts. Kept in this
// browser for now; Phase C syncs the same events to the server, which will then give the verdict.
import { rule } from './karma.js';

const KEY = 'lokdharshan.soul.v1';
const blank = () => ({ lives: 0, samskara: null, boons: [], endings: {}, codex: {}, life: null, last: null });
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') return { ...blank(), ...s }; } catch { /* storage blocked */ } return blank(); }
let S = load();
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* keep going in memory */ } };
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
export const stageOf = (age) => STAGES.reduce((m, s) => (age >= s.from ? s : m), STAGES[0]);

// ---- birth: where the soul is born follows what it carries (a place and a circumstance, never a caste) ----
const BIRTHS = {
  s: { place: 'A forest ashram', line: 'You are born where the rishis keep their fires. Stillness comes easily to you.' },
  r: { place: 'A busy river town', line: 'You are born among traders and boatmen on the ghats. The world pulls at you from the first day.' },
  t: { place: 'A village at the forest’s edge', line: 'You are born poor, where the forest is close and the nights are long. Life will test you early.' },
};
export function birth() {
  const k = S.samskara?.lean || 's', B = BIRTHS[k];
  const g = { s: 0, r: 0, t: 0 }; if (S.samskara?.g) for (const x in S.samskara.g) g[x] += S.samskara.g[x];
  const boon = (id) => S.boons.includes(id);
  S.life = {
    n: S.lives + 1, born: new Date().toISOString(), place: B.place, line: B.line, lean: k,
    age: 0, played: 0, span: 62 + Math.round(Math.random() * 20) + (boon('long') ? 12 : 0),
    pranaMax: 100 + (boon('prana') ? 25 : 0), prana: 100 + (boon('prana') ? 25 : 0),
    g, punya: 0, papa: 0, tags: {}, wrongs: [], yields: {}, ledger: [], seen: {}, missions: {}, last: null, cause: null,
    // tapas: half of the soul's best practice returns (Gita 6.43); tejas begins part full; pride begins at nothing
    tapas: Math.floor((S.practice || 0) * 0.5), tejas: 40, pride: 0, hunger: 0,
  };
  S.boons = []; save();
  return S.life;
}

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
  S.practice = Math.max(S.practice || 0, Math.floor(L.tapas || 0)); // the yoga practised is not lost
  S.last = { n: L.n, end, cause: L.cause, age: Math.round(L.age), punya: L.punya, papa: L.papa, place: L.place };
  S.samskara = samskara; S.life = null; save();
}
export const addBoon = (id) => { if (!S.boons.includes(id)) S.boons.push(id); save(); };
export const spend = (n) => { if (S.life) { S.life.punya = Math.max(0, S.life.punya - n); save(); } };
export const purify = (n) => { if (S.life) { S.life.papa = Math.max(0, S.life.papa - n); save(); } };
export const reset = () => { S = blank(); save(); };
