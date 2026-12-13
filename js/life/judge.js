// Chitragupta reads the book: a life's events, replayed from the start by the rules in karma.js, give its punya,
// papa, gunas and verdict. The server's judge function (supabase/functions/judge) runs this same file on the
// events stored there, so the verdict never rests on numbers the browser claims. (Offline, the court reads the
// life's running numbers, kept by the same rules in soul.record.) Pure: no browser API; imports only data and rules.
import { rule, verdict, worstWrong, samskaraOf, SIDDHIS, VISIONS } from './karma.js';
import { SITUATIONS, LAST, ENDINGS, YAKSHA } from '../data/janma.js';

// acts that count once in a life, however often they are sent (by name; an answer by its question)
const ONCE = { darshan: 1, place: 1, siddhi: 1, overcome: 1, protect: 1, astra: 1, vrata: 1, drink: 1, arpana: 1, renounce: 1, vision: 1 };
// the names these acts may carry: anything else is not in the game, and counts for nothing
const NAMED = { astra: ['Agneya', 'Varuna', 'Vayavya'], vrata: ['Ekadashi', 'Shivaratri', 'Purnima'], protect: ['Ekachakra’s carter', 'the rishi’s fire', 'Gajendra', 'the siddha'], vision: VISIONS.map((v) => v.name) };
const clampG = (g) => { const o = { s: 0, r: 0, t: 0 }; if (g) for (const k in o) o[k] = Math.max(-2, Math.min(2, Math.round(+g[k] || 0))); return o; };

// events: [{ seq, type, data }]; start: { g, cause, last }. A choice is resolved from the situation's own options
// (by id and index k), never from what the event says the option was.
export function judgeLife(events, { g, cause = null, last = null } = {}) {
  const L = { g: clampG(g), punya: 0, papa: 0, tags: {}, wrongs: [], yields: {}, cause, last };
  const seen = new Set(); let practice = 0, counted = 0;
  for (const e of [...events].sort((a, b) => a.seq - b.seq)) {
    let d = e.data || {};
    if (ONCE[e.type]) { const k = `${e.type}:${d.name || ''}`; if (seen.has(k)) continue; seen.add(k); }
    if (e.type === 'choice') {
      // (lives begun before the index was recorded name the option by its text)
      const opts = SITUATIONS.find((x) => x.id === d.id)?.options || [], o = opts[d.k ?? opts.findIndex((x) => x.text === d.option?.text)];
      if (!o || seen.has('choice:' + d.id)) continue; seen.add('choice:' + d.id); d = { id: d.id, option: o };
    }
    // the yaksha's question: right only if the index names the first answer in the list
    if (e.type === 'answer') { const Q = YAKSHA.find((x) => x.id === d.q); if (!Q || seen.has('answer:' + Q.id)) continue; seen.add('answer:' + Q.id); d = { q: Q.id, right: d.k === 0, a: Q.a[0] }; }
    if (NAMED[e.type] && !NAMED[e.type].includes(d.name)) continue;
    if (e.type === 'offer') d ={ ...d, amount: Math.max(0, Math.min(Math.floor(+d.amount || 0), L.punya)) };
    if (e.type === 'siddhi') { const s = SIDDHIS.find((x) => x.name === d.name); if (!s) continue; practice = Math.max(practice, s.need); }
    const r = rule(e.type, d); counted++;
    L.punya += r.punya || 0; L.papa += r.papa || 0;
    if (r.g) for (const k in r.g) if (k in L.g) L.g[k] += r.g[k];
    (r.tags || []).forEach((x) => { L.tags[x] = (L.tags[x] || 0) + 1; });
    if (r.wrong != null) L.wrongs.push(r.wrong);
    if (r.ripu) L.yields[r.ripu] = (L.yields[r.ripu] || 0) + 1;
  }
  L.punya = Math.max(0, L.punya);
  // the last thought pulls too (Gita 8.6)
  const lo = LAST.options.find((o) => o.id === last); if (lo?.ripu) L.yields[lo.ripu] = (L.yields[lo.ripu] || 0) + 1;
  const end = cause ? verdict(L) : null;
  return {
    end, punya: L.punya, papa: L.papa, g: L.g, tags: L.tags, counted, practice,
    naraka: end === 'naraka' ? worstWrong(L) : null,
    samskara: end && ENDINGS[end]?.returns ? samskaraOf(L, end) : null,
  };
}

// a life's ledger as events: what was done, without the numbers the browser worked out for it
export const toEvents = (ledger) => ledger.map(({ t, type, punya, papa, g, note, ...data }, seq) => ({ seq, t, type, data }));
