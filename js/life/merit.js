// The soul's sadhana: merit gathered over every life, a rank that rises with it, three goals for each day (the
// sankalpa), and the soul's best lives. None of it is karma: it is never written in Chitragupta's book, never sent to
// the judge, and changes no verdict. It is the player's own road through the lives, and what makes the next one
// worth beginning. Kept in the soul's save (soul.js) as S.merit.
import * as soul from './soul.js';

// ---- the ranks of a seeker, and what each brings to the lives after it (small, and none of it karma) ----
// Paced by minutes of play (the rpg skill): a few minutes each for the first five, rising to about an hour for the
// last. tests/balance.test.mjs checks the table against MERIT_PER_MINUTE, an estimate of a minute of ordinary play
// (years, two fights, a darshan or a story, a share of a mission and of the day's goals); measure and retune it
export const MERIT_PER_MINUTE = 40;
export const RANKS = [
  { name: 'Sadhaka', sa: 'साधक', at: 0, perk: null },
  { name: 'Brahmachari', sa: 'ब्रह्मचारी', at: 150, perk: 'Ten more prana in every life' },
  { name: 'Tapasvi', sa: 'तपस्वी', at: 320, perk: 'Your strikes come quicker' },
  { name: 'Yogi', sa: 'योगी', at: 500, perk: 'Your dodge is ready sooner' },
  { name: 'Muni', sa: 'मुनि', at: 700, perk: 'Ten more prana in every life' },
  { name: 'Rishi', sa: 'ऋषि', at: 920, perk: 'The moment for a perfect dodge is longer' },
  { name: 'Maharshi', sa: 'महर्षि', at: 1700, perk: 'Prana returns faster after a fight' },
  { name: 'Rajarshi', sa: 'राजर्षि', at: 2700, perk: 'Fifteen more prana in every life' },
  { name: 'Devarshi', sa: 'देवर्षि', at: 4300, perk: 'Your strikes come quicker still' },
  { name: 'Brahmarshi', sa: 'ब्रह्मर्षि', at: 6700, perk: 'Every perk of the road' },
];
const M = () => { const S = soul.soul(); S.merit ??= { xp: 0, best: {}, daily: null, lives: 0 }; return S.merit; };
export const xp = () => M().xp;
export const rankIndex = (x = xp()) => RANKS.reduce((m, r, i) => (x >= r.at ? i : m), 0);
export const rank = (x = xp()) => RANKS[rankIndex(x)];
// how far into this rank, 0..1, and the merit the next one needs
export function progress(x = xp()) {
  const i = rankIndex(x), r = RANKS[i], nx = RANKS[i + 1];
  return { rank: r, i, next: nx || null, have: x - r.at, need: nx ? nx.at - r.at : 1, f: nx ? (x - r.at) / (nx.at - r.at) : 1 };
}
// the perks of the rank reached: each rank keeps those of the ranks below it
export function perks(x = xp()) {
  const i = rankIndex(x);
  return {
    prana: (i >= 1 ? 10 : 0) + (i >= 4 ? 10 : 0) + (i >= 7 ? 15 : 0),
    strikeCd: i >= 8 ? 0.42 : i >= 2 ? 0.48 : 0.55,
    dodgeCd: i >= 3 ? 0.85 : 1.1,
    perfect: i >= 5 ? 0.6 : 0.45,
    regen: i >= 6 ? 4 : 2.5,
  };
}

// ---- merit gained: returns the rank risen to, if this gain crossed into a new one ----
export function add(n, L = soul.life()) {
  n = Math.max(0, Math.round(n || 0)); if (!n) return null;
  const m = M(), before = rankIndex(m.xp); m.xp += n;
  if (L && !L.cause) { L.stats ??= {}; L.stats.merit = (L.stats.merit || 0) + n; }
  const after = rankIndex(m.xp);
  return after > before ? RANKS[after] : null;
}

// ---- a life's own count of what was done in it (the summary at its end, and the records of the soul) ----
export function count(k, n = 1, L = soul.life()) { if (!L) return 0; L.stats ??= {}; L.stats[k] = (L.stats[k] || 0) + n; return L.stats[k]; }
export function most(k, v, L = soul.life()) { if (!L) return; L.stats ??= {}; if (v > (L.stats[k] || 0)) L.stats[k] = v; }

// the records the summary compares a life with; a life's own are written in when it closes
const RECORDED = ['slays', 'combo', 'perfect', 'darshans', 'missions', 'merit', 'age'];
export function summary(L) {
  const st = { ...(L.stats || {}), age: Math.floor(L.age) }, best = M().best || {};
  return { stats: st, beats: RECORDED.filter((k) => (st[k] || 0) > 0 && (st[k] || 0) > (best[k] || 0)) };
}
export function closeLife(L) {
  if (!L || L.stats?.closed) return;
  const m = M(), { stats } = summary(L);
  for (const k of RECORDED) if ((stats[k] || 0) > (m.best[k] || 0)) m.best[k] = stats[k];
  m.lives = (m.lives || 0) + 1; L.stats = { ...(L.stats || {}), closed: true };
}

// ---- the sankalpa: three goals a day, the same for the whole day; once all three are kept, three harder ones ----
const GOALS = [
  { id: 'slays', text: (n) => `Overcome ${n} monsters`, n: [3, 6, 10] },
  { id: 'perfect', text: (n) => `Dodge ${n} blows at the last moment`, n: [2, 4, 7] },
  { id: 'darshans', text: (n) => `Have darshan at ${n} shrines`, n: [2, 3, 5] },
  { id: 'tends', text: (n) => n === 1 ? 'Feed a cow' : `Feed ${n} cows`, n: [1, 2, 4] },
  { id: 'combo', text: (n) => `Land ${n} strikes in one combo`, n: [3, 4, 6], max: true },
  { id: 'punya', text: (n) => `Earn ${n} punya`, n: [20, 45, 80] },
  { id: 'tapas', text: (n) => `Sit in tapas for ${n} seconds`, n: [20, 45, 90] },
  { id: 'missions', text: (n) => n === 1 ? 'Complete a mission' : `Complete ${n} missions`, n: [1, 2, 3] },
  // (the ruins of the forest keep two, one in each: realWorlds.js)
  { id: 'relics', text: (n) => n === 1 ? 'Find a palm-leaf manuscript' : `Find ${n} palm-leaf manuscripts`, n: [1, 1, 2] },
];
export const GOAL_MERIT = 40, ALL_MERIT = 60;
const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
function pick(day, round) {
  // drawn from the day and the round, so the day's three are the same on every visit
  let h = 2166136261; for (const c of `${day}#${round}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = () => { h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  const pool = [...GOALS], out = [];
  while (out.length < 3) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  const tier = Math.min(2, round);
  return out.map((g) => ({ id: g.id, need: g.n[tier], have: 0, done: false }));
}
export function daily() {
  const m = M(), day = dayKey();
  if (!m.daily || m.daily.day !== day) m.daily = { day, round: 0, goals: pick(day, 0) };
  // (a goal no longer in the game, saved before it went, such as the inner enemies': the round is drawn again, so
  // the day can still be kept)
  if (m.daily.goals.some((g) => !GOALS.some((x) => x.id === g.id))) m.daily.goals = pick(day, m.daily.round);
  return m.daily;
}
export const goalText = (g) => GOALS.find((x) => x.id === g.id)?.text(g.need) || '';
// progress on the day's goals: returns the goals newly kept by it (and whether the round was finished)
export function advance(id, n = 1) {
  const d = daily(), kept = [];
  for (const g of d.goals) {
    if (g.id !== id || g.done) continue;
    const G = GOALS.find((x) => x.id === id);
    g.have = G.max ? Math.max(g.have, n) : g.have + n;
    if (g.have >= g.need) { g.have = g.need; g.done = true; kept.push(g); }
  }
  const all = kept.length > 0 && d.goals.every((g) => g.done);
  if (all) { d.round++; d.goals = pick(d.day, d.round); }
  return { kept, all };
}
