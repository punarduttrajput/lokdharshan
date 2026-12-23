// The rules of karma: what each kind of act writes in Chitragupta's book, and the verdict read from it at death.
// Intent and circumstance matter, as in the texts: a rakshasa slain while protecting others is punya, a deer
// killed for sport is papa (the Pranarodha naraka, SB 5.26.24). Wrongs carry the index of their naraka in
// NARAKAS (js/data/worlds.js). This file has no imports and touches no browser API: the server's judge and birth
// functions (supabase/functions) import it too, so both sides read the book by the same rules.

const N = { steal: 0, harm: 2, abandon: 6, noshare: 9, hunt: 15, show: 16, lie: 19, pride: 21, anger: 24, guest: 26, miser: 27, gold: 10, trust: 23 };
export const NARAKA_FOR = N;

const RULES = {
  // the monsters: protecting others is punya, and rajas turns toward sattva; killing one that attacked you, in
  // defence, is nothing either way (GAME_PLAN 3.3)
  slay: (d) => d.protecting ? { punya: 8, g: { r: 1 }, note: `You protected ${d.whom || 'others'} from a ${d.what}` } : { note: `You overcame a ${d.what} that attacked you` },
  // darshan at a shrine, and the places of the land met with attention
  // in the hour before dawn, Brahma muhurta, worship bears more fruit
  darshan: (d) => ({ punya: d.dawn ? 7 : 4, g: { s: d.dawn ? 2 : 1 }, tags: ['bhakti'], note: d.dawn ? `You had darshan of ${d.name} at Brahma muhurta` : `You had darshan of ${d.name}` }),
  place: (d) => ({ punya: 1, note: `You came to ${d.name}` }),
  // (the inner enemies were once met on the walks and recorded as overcome or given way to: they are no longer in
  // the game, and such acts count for nothing, as any act this book does not know)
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
  // the story missions (Phase D): a place or a person kept safe; the yaksha answered (the judge checks the answer
  // against the list, by index); his water drunk before answering, as Yudhishthira's brothers did, is pride
  errand: (d) => ({ note: `You went to protect ${d.name}` }), // no fruit of its own: it marks a death on the errand as one protecting others
  protect: (d) => ({ punya: 6, g: { s: 1 }, tags: ['protect'], note: `You kept ${d.name} safe` }),
  // a puzzle of a story mission worked out by the player's own hand (one passed by writes nothing)
  solve: (d) => ({ punya: 3, note: `You worked out ${d.name}` }),
  answer: (d) => d.right ? { punya: 3, g: { s: 1 }, tags: ['jnana'], note: `You answered the yaksha: “${d.a}”` } : { note: 'The yaksha told you the answer you did not know' },
  drink: () => ({ papa: 2, g: { r: 1 }, ripu: 'mada', note: 'You drank from the yaksha’s lake before answering him' }),
  // an astra is taught to one who has protected others; a vow kept on its festival day (Ekadashi, Shivaratri, Purnima)
  astra: (d) => ({ punya: 2, g: { s: 1 }, note: `The rishi taught you the ${d.name} astra` }),
  vrata: (d) => ({ punya: 5, g: { s: 1 }, tags: ['bhakti'], note: `You kept the vow of ${d.name}` }),
  // Phase E: a monster's rage turned by vashitva instead of its life taken; while protecting, as much as a slaying
  calm: (d) => ({ punya: d.protecting ? 8 : 3, g: { s: 1 }, note: d.protecting ? `You turned a ${d.what} from ${d.whom || 'others'} without a blow` : `You turned a ${d.what} from its rage without a blow` }),
  // Phase F, the ways out. Arpana: the fruit of every deed after this is offered to the Lord (Gita 9.27–28), so it
  // buys no heaven, and does not bind. Laying down the siddhis, which "waste the time" of one who seeks the Lord
  // (Bhagavata 11.15.33), is a large step in bhakti. A vision of the higher worlds in deep tapas is jnana.
  arpana: () => ({ g: { s: 1 }, tags: ['bhakti', 'bhakti', 'arpana'], note: 'You vowed to offer the fruit of every deed to the Lord' }),
  renounce: () => ({ g: { s: 2 }, tags: ['bhakti', 'bhakti', 'bhakti', 'renounced'], note: 'You laid the siddhis down at the Lord’s feet' }),
  vision: (d) => ({ punya: 2, g: { s: 1 }, tags: ['jnana', 'vision'], note: `In deep tapas you saw ${d.name}` }),
};
export function rule(type, data) { return (RULES[type] || (() => ({})))(data) || {}; }

// ---- the verdict: punya and papa, the gunas, the ways out, how the life ended and the last thought ----
// (Gita 2.37: slain protecting dharma, heaven; 8.6: the last thought; 9.21: heaven ends; 14.18: the gunas)
// Vaikuntha has five gates, and the name at the end opens it only to a life that has passed the other four: devotion,
// surrender (the fruit of every deed, or the siddhis, given up), service, and a clean book. live.js shows them to the
// player as they are passed, and at the end what was still wanting
export const BHAKTI_NEED = 8, STAIN = 6; // (six papa and the book is no longer clean: one grave wrong is eight)
export function gates(L) {
  const T = L.tags || {}, b = T.bhakti || 0;
  return [
    { id: 'devotion', have: Math.min(b, BHAKTI_NEED), need: BHAKTI_NEED, ok: b >= BHAKTI_NEED },
    { id: 'surrender', ok: !!(T.arpana || T.renounced) },
    { id: 'service', ok: (T.protect || 0) >= 1 },
    { id: 'clean', ok: L.papa < STAIN && L.g.s >= L.g.t },
    { id: 'name', ok: L.last === 'name' },
  ];
}
// does the Lord's name come at the end? Only to one who had it in life (Gita 8.6), and a life heavy with papa crowds
// it out unless the devotion was as great: 'never', 'crowded', or '' when it comes (judge.js and live.js both ask)
export function nameLost(L, sawVishnu = false) {
  const b = L.tags.bhakti || 0;
  if (b < 1 && !sawVishnu && !L.tags.arpana) return 'never';
  return L.papa >= STAIN && L.papa > b * 3 ? 'crowded' : '';
}
export function verdict(L) {
  const { s, r, t } = L.g, j = L.tags.jnana || 0;
  if (gates(L).every((x) => x.ok)) return 'vaikuntha';
  // (a life under the vow of arpana gave the fruit of even this deed away: Svarga is closed to it, as below)
  if (L.cause?.protecting && !L.tags.arpana) return 'svarga';
  const sattva = s > r && s > t;
  // Satyaloka: knowledge sought long, two of the higher worlds seen, and a clean book
  if (sattva && L.last === 'self' && j >= 4 && (L.tags.vision || 0) >= 2 && L.papa < STAIN) return 'brahmaloka';
  // offered fruit is not enjoyed in heaven: a life under the vow of arpana does not go to Svarga by its punya
  if (!L.tags.arpana && L.punya >= 20 && L.punya > L.papa * 2 && L.last !== 'family' && L.last !== 'wealth') return 'svarga';
  // the name, with the gates not passed and no heaven earned: spared, like Ajamila, and born again
  if (L.last === 'name') return 'grace';
  // where the good is not twice the wrong, the wrong is what leads
  if (L.papa >= STAIN && L.papa * 2 > L.punya) return 'naraka';
  return 'bhur';
}
// the naraka: the wrong done most often (latest if tied); with none named, the enemy given way to most decides
const BY_RIPU = { krodha: N.anger, lobha: N.miser, mada: N.pride, kama: N.abandon, moha: N.abandon, matsarya: N.pride };
export function worstWrong(L) {
  if (L.wrongs.length) { const n = {}; L.wrongs.forEach((w) => { n[w] = (n[w] || 0) + 1; }); return L.wrongs.reduce((m, w) => (n[w] >= n[m] ? w : m), L.wrongs[0]); }
  const top = Object.entries(L.yields).sort((a, b) => b[1] - a[1])[0]?.[0];
  return BY_RIPU[top] ?? N.anger;
}
// ---- the siddhis (siddhi.js plays them): the tapas each needs, the tejas each costs, how long each holds ----
export const SIDDHIS = [
  { id: 'laghima', name: 'Laghima', sa: 'लघिमा', key: '1', need: 15, cost: 25, dur: 8, text: 'Weightless: run swiftly, walk on water, and blows pass you by.' },
  { id: 'garima', name: 'Garima', sa: 'गरिमा', key: '2', need: 35, cost: 30, dur: 5, text: 'Heavy as a mountain: no blow moves or hurts you, and the one who strikes is left reeling.' },
  { id: 'anima', name: 'Anima', sa: 'अणिमा', key: '3', need: 60, cost: 30, dur: 7, text: 'Small as an atom: the monsters lose sight of you.' },
  { id: 'mahima', name: 'Mahima', sa: 'महिमा', key: '4', need: 90, cost: 55, dur: 2.6, text: 'Vast: you grow huge, and the shock of it throws back every monster near.' },
  // Phase E: the other four of the Bhagavata's eight (11.15.4–5), on the second row of keys
  { id: 'prapti', name: 'Prapti', sa: 'प्राप्ति', key: 'z', need: 130, cost: 35, dur: 0, text: 'Reach: be at once at any tirtha where you have had darshan.' },
  { id: 'prakamya', name: 'Prakamya', sa: 'प्राकाम्य', key: 'x', need: 175, cost: 40, dur: 9, text: 'Will unobstructed: pass through rock and water as through air.' },
  { id: 'ishitva', name: 'Ishitva', sa: 'ईशित्व', key: 'c', need: 225, cost: 50, dur: 6, text: 'Lordship over the elements: fire and wind ring you, and burn every monster that comes near.' },
  { id: 'vashitva', name: 'Vashitva', sa: 'वशित्व', key: 'v', need: 280, cost: 45, dur: 0, text: 'Mastery over beings: the nearest monster’s rage goes out of it, and it leaves in peace.' },
];
export const siddhiById = (id) => SIDDHIS.find((s) => s.id === id);
// Phase F: the higher worlds seen in deep tapas at Shiva's shrine, as teachings (GAME_PLAN 3.8), each at a depth
export const VISIONS = [
  { name: 'Maharloka', world: 'mahar', need: 60 },
  { name: 'Janaloka', world: 'jana', need: 130 },
  { name: 'Tapoloka', world: 'tapa', need: 225 },
];
export const TEJAS_MAX = 100;

// ---- birth: where the soul is born follows what it carries (a place and a circumstance, never a caste) ----
// Pure, so the browser (offline) and the server's birth function choose the same way.
export const BIRTHS = {
  s: { place: 'A forest ashram', line: 'You are born where the rishis keep their fires. Stillness comes easily to you.' },
  r: { place: 'A busy river town', line: 'You are born among traders and boatmen on the ghats. The world pulls at you from the first day.' },
  t: { place: 'A village at the forest’s edge', line: 'You are born poor, where the forest is close and the nights are long. Life will test you early.' },
};
// the other places each leaning may be born into, so lives do not all begin in the same spot (the first of each,
// above, is the one a boon asks for)
export const MORE_BIRTHS = {
  s: [{ place: 'A temple town on the Ganga', line: 'You are born where bells ring at every dawn and the river is sung to. Devotion comes easily to you.' },
    { place: 'A hermitage in the foothills', line: 'You are born among cedars and cold streams, where sages come to sit. Stillness comes easily to you.' }],
  r: [{ place: 'A royal city', line: 'You are born in a city of markets and chariots. Ambition is in the air you breathe.' },
    { place: 'A merchants’ caravan', line: 'You are born on the road, among camels and bargaining. You will always want to see what lies further.' }],
  t: [{ place: 'A fishing village by the sea', line: 'You are born where nets are mended by firelight and the sea takes what it wants. Life will be hard, and it will make you strong.' },
    { place: 'A town in a lean year', line: 'You are born when the granaries are empty. Hunger will be an old companion.' }],
};
// the boons bought in Svarga with the punya of the life before (live.js shows them; the server checks their cost)
export const BOONS = [
  { id: 'prana', name: 'Strong prana', text: 'Begin your next life with a quarter more prana.', cost: 15 },
  { id: 'long', name: 'A long life', text: 'Twelve more years in your next life.', cost: 20 },
  { id: 'ashram', name: 'Birth near the rishis', text: 'Be born in a forest ashram, where stillness comes easily.', cost: 25 },
  { id: 'tejas', name: 'A bright fire within', text: 'Begin your next life with tejas full.', cost: 10 },
  { id: 'astra', name: 'The rishi’s teaching remembered', text: 'Begin your next life knowing the Agneya astra.', cost: 20 },
];
// a life is taken up at five (soul.js), and lasts at most 62 + 20 years, and twelve more with the boon
export const AGE0 = 5, SPAN_MAX = 94;
// the chances of a birth, drawn from the life's id: the browser and the server's birth function draw the same birth
// for the same life, so a server answer that comes too late still names the birth the browser began (mulberry32)
export function seeded(id) {
  let h = 2166136261; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = (h + 0x6D2B79F5) | 0; let x = Math.imul(h ^ (h >>> 15), 1 | h); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
export function birthOf({ samskara = null, boons = [], practice = 0 } = {}, rand = Math.random) {
  const has = (id) => boons.includes(id);
  // a soul with nothing carried yet may be born in any of the three ways; a boon of the ashram asks for the ashram itself
  const lean = has('ashram') ? 's' : BIRTHS[samskara?.lean] ? samskara.lean : ['s', 'r', 't'][Math.min(2, Math.floor(rand() * 3))];
  const all = [BIRTHS[lean], ...MORE_BIRTHS[lean]], B = has('ashram') ? all[0] : all[Math.min(all.length - 1, Math.floor(rand() * all.length))];
  const g = { s: 0, r: 0, t: 0 }; if (samskara?.g) for (const x in samskara.g) if (x in g) g[x] += Math.max(-2, Math.min(2, +samskara.g[x] || 0));
  const pranaMax = 100 + (has('prana') ? 25 : 0);
  // tapas: half of the soul's best practice returns (Gita 6.43)
  return { place: B.place, line: B.line, lean, g, span: 62 + Math.round(rand() * 20) + (has('long') ? 12 : 0), pranaMax, prana: pranaMax, tapas: Math.floor((practice || 0) * 0.5),
    tejas: has('tejas') ? 100 : 40, astras: has('astra') ? ['agneya'] : [] };
}

// what carries into the next birth
export function samskaraOf(L, end) {
  if (end === 'grace') return { lean: 's', g: { s: 2 }, ripu: null, why: 'Grace leaves a turn toward the Lord' };
  // the guna that led the life; a tie goes to rajas, the guna of action that brings a soul back to act again
  // (Gita 14.15), and sattva carries over only when it truly led (a life that did nothing was not a sattvic one)
  const lean = ['r', 't', 's'].reduce((m, k) => (L.g[k] > L.g[m] ? k : m), 'r');
  const ripu = Object.entries(L.yields).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const G = { s: 'Sattva', r: 'Rajas', t: 'Tamas' }[lean], R = ripu && ripu[0].toUpperCase() + ripu.slice(1);
  return { lean, g: { [lean]: 1 }, ripu, why: R ? `${G} from the life before, and a pull toward ${R}` : `${G} from the life before` };
}
