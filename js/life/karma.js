// The rules of karma: what each kind of act writes in Chitragupta's book, and the verdict read from it at death.
// Intent and circumstance matter, as in the texts: a rakshasa slain while protecting others is punya, a deer
// killed for sport is papa (the Pranarodha naraka, SB 5.26.24). Wrongs carry the index of their naraka in
// NARAKAS (js/data/worlds.js). These rules run in the browser now; Phase C moves the verdict to the server.

const N = { steal: 0, harm: 2, abandon: 6, noshare: 9, hunt: 15, show: 16, lie: 19, pride: 21, anger: 23, guest: 25, miser: 26 };
export const NARAKA_FOR = N;

const RULES = {
  // the monsters: defending yourself costs nothing; protecting others is punya, and rajas turns toward sattva
  slay: (d) => d.protecting ? { punya: 8, g: { r: 1 }, note: `You protected ${d.whom || 'others'} from a ${d.what}` } : { punya: 2, g: { r: 1 }, note: `You overcame a ${d.what} that attacked you` },
  // darshan at a shrine, and the places of the land met with attention
  // in the hour before dawn, Brahma muhurta, worship bears more fruit
  darshan: (d) => ({ punya: d.dawn ? 7 : 4, g: { s: d.dawn ? 2 : 1 }, tags: ['bhakti'], note: `You had darshan of ${d.name}${d.dawn ? ' at Brahma muhurta' : ''}` }),
  place: (d) => ({ punya: 1, note: `You came to ${d.name}` }),
  // the inner enemies, as on the walks
  overcome: (d) => ({ punya: 5, g: { s: 1 }, note: `You overcame ${d.name} by ${d.virtue}` }),
  give_way: (d) => ({ papa: 1, g: { t: 1 }, ripu: d.ripu, note: `You gave way to ${d.name}` }),
  // a choice in a life event: the situation's option carries its own gunas, tags and wrong (js/data/janma.js)
  choice: (d) => { const o = d.option || {}; const tm = (o.g?.t || 0), s = (o.g?.s || 0);
    return { punya: s * 3 + (o.tags?.includes('dana') ? 3 : 0), papa: tm * 3 + (o.wrong != null ? 2 : 0), g: o.g, tags: o.tags, wrong: o.wrong, ripu: o.ripu && tm ? o.ripu : null, note: o.note }; },
  // offering what was gained at a shrine: the punya is given up and becomes bhakti (Gita 9.27–28)
  offer: (d) => ({ punya: -d.amount, tags: ['bhakti', 'offered'], note: `You offered the fruit of your deeds at ${d.where}` }),
  // the creatures: feeding a cow is seva; striking a creature that did no harm is the deed of Pranarodha; a naga
  // left to go its way is ahimsa
  tend: (d) => ({ punya: 3, g: { s: 1 }, tags: ['seva'], note: `You fed a ${d.what}` }),
  harm: (d) => ({ papa: 4, g: { t: 1 }, wrong: N.hunt, note: `You struck a ${d.what} that did you no harm` }),
  spare: (d) => ({ punya: 2, g: { s: 1 }, note: `You stood still and let the ${d.what} go its way` }),
  // tapas and the siddhis: a siddhi gained by tapas is sattva; one used for show is pride (Bhagavata 11.15.33)
  siddhi: (d) => ({ punya: 3, g: { s: 1 }, tags: ['tapas'], note: `By tapas, ${d.name} came to you` }),
  siddhi_show: (d) => ({ papa: 2, g: { r: 1 }, ripu: 'mada', note: `You used ${d.name} for show` }),
  injured: () => ({}),
};
export function rule(type, data) { return (RULES[type] || (() => ({})))(data) || {}; }

// ---- the verdict: punya and papa, the gunas, the ways out, how the life ended and the last thought ----
// (Gita 2.37: slain protecting dharma, heaven; 8.6: the last thought; 9.21: heaven ends; 14.18: the gunas)
export function verdict(L) {
  const { s, r, t } = L.g, b = L.tags.bhakti || 0, j = L.tags.jnana || 0;
  if (L.last === 'name') return b >= 4 && s > t ? 'vaikuntha' : 'grace';
  if (L.cause?.protecting) return 'svarga';
  const sattva = s > r && s > t;
  if (sattva && L.last === 'self' && j >= 2) return 'brahmaloka';
  if (L.papa > L.punya && L.papa >= 6) return 'naraka';
  if (L.punya >= 20 && L.punya > L.papa * 2 && L.last !== 'family' && L.last !== 'wealth') return 'svarga';
  return 'bhur';
}
// the naraka: the wrong done most often (latest if tied); with none named, the enemy given way to most decides
const BY_RIPU = { krodha: N.anger, lobha: N.miser, mada: N.pride, kama: N.abandon, moha: N.abandon, matsarya: N.pride };
export function worstWrong(L) {
  if (L.wrongs.length) { const n = {}; L.wrongs.forEach((w) => { n[w] = (n[w] || 0) + 1; }); return L.wrongs.reduce((m, w) => (n[w] >= n[m] ? w : m), L.wrongs[0]); }
  const top = Object.entries(L.yields).sort((a, b) => b[1] - a[1])[0]?.[0];
  return BY_RIPU[top] ?? N.anger;
}
// what carries into the next birth
export function samskaraOf(L, end) {
  if (end === 'grace') return { lean: 's', g: { s: 2 }, ripu: null, why: 'Grace leaves a turn toward the Lord' };
  const lean = ['s', 'r', 't'].reduce((m, k) => (L.g[k] > L.g[m] ? k : m), 's');
  const ripu = Object.entries(L.yields).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  return { lean, g: { [lean]: 1 }, ripu, why: `${{ s: 'Sattva', r: 'Rajas', t: 'Tamas' }[lean]} from the life before${ripu ? `, and a pull toward ${ripu[0].toUpperCase() + ripu.slice(1)}` : ''}` };
}
