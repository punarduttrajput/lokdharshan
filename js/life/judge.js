// Chitragupta reads the book: a life's events, replayed from the start by the rules in karma.js, give its punya,
// papa, gunas and verdict. The server's judge function (supabase/functions/judge) runs this same file on the
// events stored there, so the verdict never rests on numbers the browser claims. (Offline, the court reads the
// life's running numbers, kept by the same rules in soul.record.) Pure: no browser API; imports only data and rules.
// (The server is deployed with trimmed copies of the data files: supabase/deploy/build.mjs writes them.)
import { rule, verdict, nameLost, worstWrong, samskaraOf, birthOf, seeded, SIDDHIS, VISIONS, AGE0, SPAN_MAX } from './karma.js';
import { SITUATIONS, LAST, ENDINGS, YAKSHA } from '../data/janma.js';
import { worldFor } from '../data/worlds.js';

// the worlds a life can walk (live.js REALMS): their shrines and places are the only names darshan and place carry
export const WALKED = ['bhur', 'bhuvar', 'sutala', 'patala'];
const WORLDS = WALKED.map(worldFor).filter(Boolean);
const SHRINES = WORLDS.flatMap((W) => W.stations.filter((s) => s.kind === 'devata').map((s) => s.title));
const PLACES = WORLDS.flatMap((W) => [W.name, ...W.stations.filter((s) => s.kind !== 'devata').map((s) => s.title)]);
// whom the monsters of each errand were sent against (live.js PROTECT), and where the village's raid begins
const GUARDED = ['the village', 'Ekachakra’s cart', 'the rishi’s fire', 'the siddha', 'the little fish', 'Savitri'];
const VILLAGE = worldFor('bhur')?.stations.find((s) => s.id === 'dwellers')?.title, SAFE = 8; // (system.js SAFE_AGE)

// acts that count once in a life, however often they are sent (by name; an answer by its question)
// (an errand too: taking one up again later in the life, or a raid begun again, is not a new errand, so the book
// cannot be filled with errands to make any death look like one on an errand)
const ONCE = { darshan: 1, place: 1, siddhi: 1, protect: 1, astra: 1, vrata: 1, drink: 1, arpana: 1, renounce: 1, vision: 1, errand: 1, solve: 1 };
// the names these acts may carry: anything else is not in the game, and counts for nothing
const NAMED = { astra: ['Agneya', 'Varuna', 'Vayavya'], vrata: ['Ekadashi', 'Shivaratri', 'Purnima'], protect: ['Ekachakra’s carter', 'the rishi’s fire', 'Gajendra', 'the siddha', 'the little fish', 'the naga in the fire', 'the dove', 'the dying villager', 'Savitri'],
  solve: ['the water gates', 'the wind in the fire', 'the scales', 'the four herbs', 'Yama’s boons', 'the lotus of five petals'], vision: VISIONS.map((v) => v.name),
  darshan: SHRINES, place: PLACES, errand: GUARDED };
// acts that may come again and again: no faster than the busiest life could do them (a year is under a minute of
// play), counted from the age the life is taken up at; and no more done for others than the errands' raids bring
// (exported: soul.js keeps the same caps for the browser's own record)
export const OFTEN = { slay: 'fight', calm: 'fight', tend: 'tend', spare: 'spare' }, PER_YEAR = { fight: 6, tend: 4, spare: 4 }, FIRST = 4;
export const FOR_EACH = 8; // monsters slain or calmed for one of GUARDED (two waves of its raid)
// tapas: sitting gives one a second, fifty a year (siddhi.js); twice that is allowed, and the siddha's gift of twenty
const TAPAS_YEAR = 100, SIDDHA_GIFT = 20;
const clampG = (g) => { const o = { s: 0, r: 0, t: 0 }; if (g) for (const k in o) o[k] = Math.max(-2, Math.min(2, Math.round(+g[k] || 0))); return o; };

// A death defending others (Gita 2.37) is read from the book, not taken on the browser's word: the life must have
// been about an errand in its last years (a monster slain or calmed for someone kept, an errand taken up, the
// village reached while its raid could come), and the death must be a monster's blow (system.js hurt: kind 'slain'):
// a snakebite, hunger or old age on an errand is not a death defending anyone. soul.die reads the browser's own book the same way, so the court
// offline and the server agree. events: [{ t, type, data }]; cause.t: the age at death.
const GUARD_YEARS = 8; // more than a day and night of play (five minutes), from taking up the rishi's fire to its night
const TAKEN = { ekachakra: 0, yajna: 0, siddha: 0, fish: 0, savitri: 0 }; // the choices that take an errand up, by option index
export function defending(events, cause) {
  if (!cause?.protecting || cause.kind !== 'slain') return false;
  let at = 0, last = -Infinity, end = typeof cause.t === 'number' ? cause.t : 0;
  for (const { t, type, data: d = {} } of events) {
    if (typeof t === 'number' && Number.isFinite(t)) at = t;
    end = Math.max(end, at);
    if (((type === 'slay' || type === 'calm') && d.protecting && GUARDED.includes(d.whom)) || (type === 'choice' && TAKEN[d.id] === d.k)
      || (type === 'errand' && GUARDED.includes(d.name)) || (type === 'place' && d.name === VILLAGE && at >= SAFE)) last = at;
  }
  return end - last <= GUARD_YEARS;
}

// events: [{ seq, t, type, data }]; start: { g, cause, last, span, tapas0 }. A choice is resolved from the situation's
// own options (by id and index k), never from what the event says the option was. An event out of order in time, or
// past the life's span, counts for nothing. tapas0: the tapas the life was born with (from the soul's practice).
export function judgeLife(events, { g, cause = null, last = null, span = SPAN_MAX, tapas0 = 0 } = {}) {
  const L = { g: clampG(g), punya: 0, papa: 0, tags: {}, wrongs: [], yields: {}, cause, last: null };
  const end = Math.min(SPAN_MAX, Number.isFinite(+span) && +span > 0 ? +span : SPAN_MAX) + 1;
  const seen = new Set(), often = {}, guarded = {}, gained = new Set(), book = [];
  let practice = 0, counted = 0, at = 0, gift = 0;
  for (const e of [...events].sort((a, b) => a.seq - b.seq)) {
    let d = e.data || {};
    // the age it was done at: never before the act before it, never after the life could have ended
    const t = typeof e.t === 'number' && Number.isFinite(e.t) ? e.t : at;
    if (t < at || t > end) continue;
    at = t;
    if (ONCE[e.type]) { const k = `${e.type}:${d.name || ''}`; if (seen.has(k)) continue; seen.add(k); }
    if (e.type === 'choice') {
      // (lives begun before the index was recorded name the option by its text)
      const opts = SITUATIONS.find((x) => x.id === d.id)?.options || [], k = d.k ?? opts.findIndex((x) => x.text === d.option?.text), o = opts[k];
      if (!o || seen.has('choice:' + d.id)) continue; seen.add('choice:' + d.id); d = { id: d.id, k, option: o };
    }
    // the yaksha's question: right only if the index names the right answer in the data (its index, else the first)
    if (e.type === 'answer') { const Q = YAKSHA.find((x) => x.id === d.q); if (!Q || seen.has('answer:' + Q.id)) continue; seen.add('answer:' + Q.id); const R = rightOf(Q); d = { q: Q.id, right: Number.isInteger(d.k) && d.k === R, a: Q.a[R] }; }
    if (NAMED[e.type] && !NAMED[e.type].includes(d.name)) continue;
    // an offering is all the punya held, at a shrine, and only once there are ten to give (live.js)
    if (e.type === 'offer') { d = { ...d, amount: Math.max(0, Math.min(Math.floor(+d.amount || 0), L.punya)) }; if (d.amount < 10 || !SHRINES.includes(d.where)) continue; }
    if (OFTEN[e.type]) {
      const kind = OFTEN[e.type]; if ((often[kind] || 0) >= FIRST + PER_YEAR[kind] * Math.max(0, t - AGE0)) continue; often[kind] = (often[kind] || 0) + 1;
      if (d.protecting) { const w = GUARDED.includes(d.whom) ? d.whom : null; if (!w || (guarded[w] || 0) >= FOR_EACH) d = { ...d, protecting: false }; else guarded[w] = (guarded[w] || 0) + 1; }
    }
    if (e.type === 'siddhi') {
      // in their order (those the life was born with aside), none deeper than the tapas sitting could have given
      // by then, and none after they were laid down
      const i = SIDDHIS.findIndex((x) => x.name === d.name), s = SIDDHIS[i]; if (!s || L.tags.renounced) continue;
      if (SIDDHIS.slice(0, i).some((x) => x.need > tapas0 && !gained.has(x.name))) continue;
      if (s.need > tapas0 + TAPAS_YEAR * Math.max(0, t - AGE0) + gift) continue;
      gained.add(s.name); practice = Math.max(practice, s.need);
    }
    if (e.type === 'protect' && d.name === 'the siddha') gift = SIDDHA_GIFT;
    const r = rule(e.type, d); counted++; book.push({ t, type: e.type, data: d });
    L.punya += r.punya || 0; L.papa += r.papa || 0;
    if (r.g) for (const k in r.g) if (k in L.g) L.g[k] += r.g[k];
    (r.tags || []).forEach((x) => { L.tags[x] = (L.tags[x] || 0) + 1; });
    if (r.wrong != null) L.wrongs.push(r.wrong);
    if (r.ripu) L.yields[r.ripu] = (L.yields[r.ripu] || 0) + 1;
  }
  L.punya = Math.max(0, L.punya);
  L.cause = cause && { ...cause, protecting: defending(book, cause) };
  // the last thought: only what the life practised comes to mind (live.js lastOptions). The name, to one who knew
  // it (bhakti, darshan of Vishnu, arpana) and whose papa has not crowded it out (karma.js nameLost); the Self, to one who sat in tapas to fifteen or sought knowledge. One
  // claimed without that is no last thought at all
  const can = { name: !nameLost(L, seen.has('darshan:Vishnu')),
    self: (L.tags.jnana || 0) >= 1 || gained.size > 0 || tapas0 >= SIDDHIS[0].need || !!L.tags.renounced };
  const lo = LAST.options.find((o) => o.id === last);
  if (lo && can[lo.id] !== false) L.last = lo.id;
  // the last thought pulls too (Gita 8.6)
  if (L.last && lo.ripu) L.yields[lo.ripu] = (L.yields[lo.ripu] || 0) + 1;
  const v = cause ? verdict(L) : null;
  return {
    end: v, punya: L.punya, papa: L.papa, g: L.g, tags: L.tags, counted, practice, protecting: !!L.cause?.protecting, last: L.last,
    naraka: v === 'naraka' ? worstWrong(L) : null,
    samskara: v && ENDINGS[v]?.returns ? samskaraOf(L, v) : null,
  };
}

// the index of the yaksha's right answer: the question's own `right` when the data names one, else the first (janma.js
// lists the right answer first, and live.js asks by that index)
export const rightOf = (Q) => (Number.isInteger(Q?.right) && Q.right >= 0 && Q.right < (Q.a?.length ?? 0) ? Q.right : 0);

// ---- what the server can know of a life begun offline (supabase/functions/_shared/soul.ts) ----
// A life the birth function did not make was begun in the browser, so its span and its starting gunas are the
// browser's word. Its span is held to the longest the birth could have drawn from its id (karma.js seeded) with or
// without a carried leaning and the ashram boon (each changes which draw is the span's), and twelve more only if the
// life before went to Svarga with the punya for the boon. Its gunas are those the judged life before it carried
// (prev: that life's row, or null), else none.
export function offlineStart(lifeId, prev) {
  const long = prev?.verdict === 'svarga' && (prev.punya ?? 0) >= 20, g = birthOf({ samskara: prev?.samskara ?? null }).g;
  let span = 0;
  for (const samskara of [null, { lean: 's' }]) for (const ash of [[], ['ashram']]) span = Math.max(span, birthOf({ samskara, boons: long ? [...ash, 'long'] : ash }, seeded(lifeId)).span);
  return { g, span };
}
// The soul's practice after a life: its best, as the judged life shows it. A life the server did not see begin may
// raise it at most to the next siddhi beyond the practice already held (the rest waits for a life the server saw).
export function practiceAfter(old, gained, verified) {
  const o = Math.max(0, +old || 0), g = Math.max(0, +gained || 0);
  if (verified || g <= o) return Math.max(o, g);
  const next = SIDDHIS.find((s) => s.need > o)?.need ?? o;
  return Math.max(o, Math.min(g, next));
}

// The age an act claims (t) is the browser's word; the server's clocks bound it (supabase/functions/_shared/soul.ts).
// From the moment a life can have begun (from, ms: its row's arrival for a life the birth function made; for one
// begun offline, the last the server heard from the soul before it) to the moment an act reached the book (its
// created_at), the life cannot have aged more than the game's pace allows, half again, and eight years more (two,
// and the five Bhogavati's afternoon passes, live.js). An act that claims more is taken at that age; the age at death
// (cause.t) is held the same way by the time the end arrived (ended_at). ypm: soul.js YEARS_PER_MINUTE.
export const ageBound = (from, at, ypm) => AGE0 + (Math.max(0, at - from) / 60000) * ypm * 1.5 + 8;
export function boundAges(events, from, ypm) {
  if (!Number.isFinite(from)) return events;
  return events.map((e) => {
    const at = Date.parse(e.created_at), most = ageBound(from, at, ypm);
    return typeof e.t === 'number' && Number.isFinite(at) && e.t > most ? { ...e, t: Math.floor(most * 10) / 10 } : e;
  });
}
export function boundCause(cause, from, endedAt, ypm) {
  if (!cause || typeof cause.t !== 'number' || !Number.isFinite(from) || !Number.isFinite(endedAt)) return cause;
  const most = ageBound(from, endedAt, ypm);
  return cause.t > most ? { ...cause, t: Math.floor(most * 10) / 10 } : cause;
}

// a life's ledger as events: what was done, without the numbers the browser worked out for it
export const toEvents = (ledger) => ledger.map(({ t, type, punya, papa, g, note, ...data }, seq) => ({ seq, t, type, data }));
