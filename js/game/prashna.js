// Prashna: questions drawn from the site's own records, asked gently. No timer, no lives: a wrong answer
// shows the right one and where to read about it. A question earns punya only the first time it is known,
// so the locked worlds still open mostly by walking and reading.
import { LOKAS, ALL_REALMS, lokaById } from '../data/lokas.js';
import { GRAHAS, ALL_GRAHAS, grahaById } from '../data/grahas.js';
import { DEVATAS, devataById } from '../data/devatas.js';
import { YUGAS } from '../data/kala.js';
import { VERSES } from '../data/verses.js';
import { emblem } from '../art/emblems.js';
import { esc } from '../views/pages.js';
import * as yatra from './yatra.js';

const ROUND = 7, PER_Q = 1, PER_KRAMA = 10;
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const has = (v) => v && v !== '—';
const href = (d) => d.link || '#/devata/' + d.id;
// words that would make two answers mean the same thing ("Bull" and "Nandi (bull)")
const words = (s) => new Set(String(s).toLowerCase().match(/[a-z]{4,}/g) || []);
const overlaps = (a, b) => { const A = words(a); return [...words(b)].some((w) => A.has(w)); };
function options(answer, pool) {
  const out = [];
  for (const p of shuffle(pool)) { if (out.length === 3) break; if (p !== answer && !out.includes(p) && !overlaps(p, answer)) out.push(p); }
  return out.length === 3 ? shuffle([answer, ...out]) : null;
}
const ALIAS = { Surya: ['the Sun', 'Sun'], Chandra: ['the Moon', 'Moon'], Shukra: ['Venus'], Budha: ['Mercury'], Mangala: ['Mars'], Brihaspati: ['Jupiter'], Shani: ['Saturn'],
  Dhruva: ['the pole star', 'pole star'], Saptarishi: ['the Seven Sages', 'Seven Sages', 'seven rishis'], Nakshatras: ['the stars', 'stars'], 'Ananta Shesha': ['Ananta', 'Shesha', 'Sankarshana'], 'Pitriloka & the Narakas': ['Pitriloka', 'pitris'],
  'Garbhodaka Ocean': ['Garbhodaka'] };
// the subject a verse's `for` key names
function subject(key) {
  if (key === 'bhumandala') return { name: 'Bhu-mandala', href: '#/bhumandala', kind: 'place' };
  const L = lokaById(key); if (L) return { name: L.name, href: '#/loka/' + L.id, kind: 'world' };
  const G = grahaById(key); if (G) return { name: G.name, href: '#/graha/' + G.id, kind: 'graha' };
  return null;
}

// ---- every question the records can answer: { id, ask, art?, verse?, answer, choices, learn, href } ----
function build() {
  const Q = [], add = (q) => { if (q.choices) Q.push(q); };
  const realmNames = ALL_REALMS.map((l) => l.name);

  for (const d of DEVATAS) {
    if (has(d.vahana)) add({ id: 'vahana:' + d.id, ask: `What is the vahana of ${d.name}?`, answer: d.vahana, choices: options(d.vahana, DEVATAS.map((x) => x.vahana).filter(has)), learn: `${d.name}’s vahana: ${d.vahana}.`, href: href(d) });
    if (has(d.consort)) add({ id: 'consort:' + d.id, ask: `Who is the consort of ${d.name}?`, answer: d.consort, choices: options(d.consort, DEVATAS.map((x) => x.consort).filter((c) => has(c) && c !== d.name)), learn: `${d.name}’s consort: ${d.consort}.`, href: href(d) });
    add({ id: 'emblem:' + d.id, ask: 'Whose emblem is this?', art: emblem(d.emblem), answer: d.name, choices: options(d.name, DEVATAS.filter((x) => x.emblem !== d.emblem).map((x) => x.name)), learn: `${d.name}: ${d.role}.`, href: href(d) });
    const home = d.abode.map(lokaById).find(Boolean);
    const who = d.name.startsWith('The ') ? `do the ${d.name.slice(4)}` : `does ${d.name}`;
    if (home && home.name !== d.name) add({ id: 'abode:' + d.id, ask: `In which world ${who} dwell?`, answer: home.name, choices: options(home.name, realmNames.filter((n) => !d.abode.map(lokaById).filter(Boolean).some((l) => l.name === n))), learn: `${d.name} dwells in ${d.abode.map(lokaById).filter(Boolean).map((l) => l.name).join(', ')}.`, href: href(d) });
  }
  for (const L of ALL_REALMS) {
    add({ id: 'epithet:' + L.id, ask: `Which world is “${L.epithet.replace(/^./, (c) => c.toLowerCase())}”?`, answer: L.name, choices: options(L.name, realmNames), learn: `${L.name}: ${L.epithet}.`, href: '#/loka/' + L.id });
    const R = (L.rulers || []).map(devataById).filter(Boolean);
    if (R.length) add({ id: 'ruler:' + L.id, ask: `Who rules or dwells as lord in ${L.name}?`, answer: R[0].name, choices: options(R[0].name, DEVATAS.filter((x) => !R.includes(x) && !x.abode.includes(L.id)).map((x) => x.name)), learn: `${L.name} is the realm of ${R.map((r) => r.name).join(', ')}.`, href: '#/loka/' + L.id });
  }
  LOKAS.forEach((L, i) => { const up = LOKAS[i - 1]; if (up) add({ id: 'above:' + L.id, ask: `Which world lies directly above ${L.name}?`, answer: up.name, choices: options(up.name, LOKAS.filter((x, j) => x !== L && Math.abs(j - i) <= 4).map((x) => x.name)), learn: `Going up from ${L.name}, the next world is ${up.name}.`, href: '#/lokas' }); });
  for (const G of ALL_GRAHAS) {
    if (has(G.day)) add({ id: 'day:' + G.id, ask: `Which day belongs to ${G.name}?`, answer: G.day, choices: options(G.day, ALL_GRAHAS.map((x) => x.day).filter(has)), learn: `${G.name}’s day is ${G.day}.`, href: '#/graha/' + G.id });
    if (has(G.gem)) add({ id: 'gem:' + G.id, ask: `Which gem is worn for ${G.name}?`, answer: G.gem, choices: options(G.gem, ALL_GRAHAS.map((x) => x.gem).filter(has)), learn: `${G.name}’s gem is ${G.gem}.`, href: '#/graha/' + G.id });
  }
  for (const Y of YUGAS) {
    add({ id: 'dharma:' + Y.id, ask: `On how many legs does dharma stand in ${Y.name}?`, answer: String(Y.dharma), choices: shuffle(['1', '2', '3', '4']), learn: Y.note, href: '#/kala?yuga=' + Y.id });
    const yrs = (y) => y.years.toLocaleString('en-IN') + ' years';
    add({ id: 'years:' + Y.id, ask: `How long does ${Y.name} last?`, answer: yrs(Y), choices: shuffle(YUGAS.map(yrs)), learn: `${Y.name} lasts ${yrs(Y)}, or ${Y.divine.toLocaleString('en-IN')} divine years.`, href: '#/kala?yuga=' + Y.id });
  }
  for (const v of VERSES) {
    const subs = v.for.map(subject).filter(Boolean); if (!subs.length) continue;
    const named = (s) => [s.name, ...(ALIAS[s.name] || [])].some((n) => new RegExp(`\\b${n}\\b`, 'i').test(v.en));
    // a verse that never names its world (Brahma's day, the Golden Womb) is not fair to ask; grahas go by epithets like Angaraka
    const a = subs[0]; if (a.kind !== 'graha' && !subs.some(named)) continue;
    // wrong answers must be things the verse does not mention at all
    const pool = [...ALL_REALMS.map((l) => subject(l.id)), ...GRAHAS.map((g) => subject(g.id))].filter((s) => s.kind === a.kind && !subs.some((x) => x.name === s.name) && !named(s)).map((s) => s.name);
    // the English would give the answer away: its names (and their English forms) become a blank
    const hide = subs.flatMap((s) => [s.name, ...(ALIAS[s.name] || [])]);
    const en = hide.reduce((t, n) => t.replace(new RegExp(`\\b${n}\\b`, 'gi'), '———'), v.en);
    add({ id: 'verse:' + v.id, ask: 'Which world or being does this verse speak of?', verse: { ...v, en }, answer: a.name, choices: options(a.name, pool), learn: `${v.ref} speaks of ${subs.map((s) => s.name).join(', ')}.`, href: a.href });
  }
  return Q;
}
let ALL;
export const questions = () => (ALL ??= build());

// ---- ordering: tap the items from first to last ----
export const KRAMA = [
  { id: 'grahas', title: 'The wheel of lights', ask: 'Tap the heavenly bodies from the lowest to the highest above the earth.', items: GRAHAS.filter((g) => g.id !== 'rahu').map((g) => g.name), href: '#/grahas' },
  { id: 'urdhva', title: 'The worlds above', ask: 'Tap the worlds from Bhurloka, our earth, up to the highest.', items: LOKAS.filter((l) => l.tier !== 'adho').reverse().map((l) => l.name), href: '#/lokas' },
  { id: 'patala', title: 'The seven patalas', ask: 'Tap the lower worlds from the first beneath the earth to the deepest.', items: LOKAS.filter((l) => l.tier === 'adho').map((l) => l.name), href: '#/lokas' },
  { id: 'yugas', title: 'The four ages', ask: 'Tap the yugas in the order they turn, from the first.', items: YUGAS.map((y) => y.name), href: '#/kala' },
];

// ---- the page ----
export function prashnaView() {
  const all = questions(), known = all.filter((q) => yatra.knows('q:' + q.id)).length;
  return `<div class="page fade-in prashna-page">
    ${yatra.tabs('prashna')}
    <header class="page-head"><p class="kicker">Prashnottara · question and answer</p><h1>Prashna</h1>
      <p>Questions drawn from the lokas, grahas, devatas, the ages and the verses in these pages. Take your time: there is no clock. If you miss one, the answer and where to read about it are shown. Each answer you know for the first time adds ${PER_Q} punya.</p></header>
    <div class="pr-top">
      <section class="pr-start"><p class="kicker">A round of ${ROUND}</p><h2>Ask me</h2><p class="muted">${known} of ${all.length} questions known.</p>
        <div class="pr-bar"><i style="width:${(known / all.length) * 100}%"></i></div>
        <button class="btn gold" data-pr="start">Begin a round</button></section>
      <section class="pr-krama"><p class="kicker">Krama · order</p><h2>Put in order</h2><p class="muted">The first time you order a set without help, it adds ${PER_KRAMA} punya.</p>
        <div class="pr-kl">${KRAMA.map((k) => `<button class="kr-pick ${yatra.knows('k:' + k.id) ? 'done' : ''}" data-kr="${k.id}"><b>${esc(k.title)}</b><small>${k.items.length} to order${yatra.knows('k:' + k.id) ? ' · ordered ✦' : ''}</small></button>`).join('')}</div></section>
    </div>
    <section class="pr-stage" id="prStage" aria-live="polite" hidden></section>
  </div>`;
}

// ---- the round and the ordering game, run inside #prStage ----
export function mountPrashna(root) {
  const stage = root.querySelector('#prStage'); if (!stage) return;
  let round = null, krama = null;
  const show = (html) => { stage.hidden = false; stage.innerHTML = html; stage.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  function start() {
    const all = questions(), fresh = shuffle(all.filter((q) => !yatra.knows('q:' + q.id))), old = shuffle(all.filter((q) => yatra.knows('q:' + q.id)));
    // mostly new questions, with one already known now and then to keep it in mind
    const pick = [...fresh.slice(0, ROUND - (old.length ? 1 : 0)), ...old].slice(0, ROUND);
    round = { qs: shuffle(pick).map((q) => ({ ...q, choices: shuffle(q.choices) })), i: 0, right: 0, gained: 0 };
    ask();
  }
  function ask() {
    const q = round.qs[round.i];
    show(`<div class="pr-q"><p class="kicker">Question ${round.i + 1} of ${round.qs.length}</p>
      ${q.art ? `<div class="pr-art">${q.art}</div>` : ''}
      ${q.verse ? `<figure class="pr-verse"><blockquote lang="sa" class="dev">${esc(q.verse.dev).replace(/\n/g, '<br>')}</blockquote><p class="trans">${esc(q.verse.en)}</p></figure>` : ''}
      <h2>${esc(q.ask)}</h2>
      <div class="pr-opts">${q.choices.map((c, k) => `<button class="pr-opt" data-pr-ans="${k}">${esc(c)}</button>`).join('')}</div>
      <div class="pr-after" hidden></div></div>`);
  }
  function answer(k) {
    const q = round.qs[round.i], pick = q.choices[k], ok = pick === q.answer;
    stage.querySelectorAll('.pr-opt').forEach((b, j) => { b.disabled = true; b.classList.toggle('right', q.choices[j] === q.answer); b.classList.toggle('wrong', j === k && !ok); });
    let gained = 0;
    if (ok) { round.right++; if (yatra.learn('q:' + q.id, PER_Q)) { gained = PER_Q; round.gained += PER_Q; } }
    const after = stage.querySelector('.pr-after'); after.hidden = false;
    const last = round.i === round.qs.length - 1;
    after.innerHTML = `<p class="pr-verdict ${ok ? 'ok' : ''}">${ok ? `Yes.${gained ? ` <span class="pr-gain">+${gained} punya</span>` : ''}` : `The answer is ${esc(q.answer)}.`}</p>
      <p class="muted">${esc(q.learn)} <a href="${q.href}">Read more</a></p>
      <button class="btn gold" data-pr="${last ? 'end' : 'next'}">${last ? 'See the round' : 'Next question'}</button>`;
    after.querySelector('button').focus({ preventScroll: true });
    after.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function end() {
    const all = questions(), known = all.filter((q) => yatra.knows('q:' + q.id)).length;
    show(`<div class="pr-end"><p class="kicker">Round complete</p><h2>${round.right} of ${round.qs.length} known</h2>
      <p class="muted">${round.gained ? `${round.gained} punya gathered this round. ` : ''}${known} of ${all.length} questions known in all.</p>
      <div class="row"><button class="btn gold" data-pr="start">Another round</button><a class="btn" href="#/yatra">Your yatra</a></div></div>`);
    round = null;
  }

  function kramaStart(id) {
    const K = KRAMA.find((k) => k.id === id);
    krama = { K, next: 0, slips: 0, order: shuffle(K.items) };
    while (krama.order.join() === K.items.join()) krama.order = shuffle(K.items);
    kramaDraw();
  }
  function kramaDraw(msg = '') {
    const { K, next, order } = krama;
    show(`<div class="pr-k"><p class="kicker">Krama · ${esc(K.title)}</p><h2>${esc(K.ask)}</h2>
      <ol class="kr-done">${K.items.slice(0, next).map((n) => `<li>${esc(n)}</li>`).join('')}${next < K.items.length ? '<li class="kr-slot">…</li>' : ''}</ol>
      <div class="kr-chips">${order.filter((n) => K.items.indexOf(n) >= next).map((n) => `<button class="kr-chip" data-kr-tap="${esc(n)}">${esc(n)}</button>`).join('')}</div>
      <p class="pr-hint muted" aria-live="polite">${msg}</p>
      <div class="row"><a class="btn" href="${K.href}">Read about it</a><button class="btn" data-pr="kclose">Leave</button></div></div>`);
  }
  function kramaTap(name, btn) {
    const { K } = krama;
    if (name === K.items[krama.next]) {
      krama.next++;
      if (krama.next < K.items.length) return kramaDraw();
      const gained = !krama.slips && yatra.learn('k:' + K.id, PER_KRAMA) ? PER_KRAMA : 0;
      show(`<div class="pr-end"><p class="kicker">Krama · ${esc(K.title)}</p><h2>In order</h2>
        <ol class="kr-done full">${K.items.map((n) => `<li>${esc(n)}</li>`).join('')}</ol>
        <p class="muted">${krama.slips ? `${krama.slips} ${krama.slips === 1 ? 'slip' : 'slips'} on the way. Order it again without one to gather its punya.` : gained ? `<span class="pr-gain">+${gained} punya</span>` : 'Ordered without a slip.'}</p>
        <div class="row"><button class="btn gold" data-kr="${K.id}">Again</button><button class="btn" data-pr="kclose">Done</button></div></div>`);
      root.querySelector(`.kr-pick[data-kr="${K.id}"]`)?.classList.toggle('done', yatra.knows('k:' + K.id));
      return;
    }
    krama.slips++;
    btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake');
    root.querySelector('.pr-hint').textContent = `Not yet. ${name} comes ${K.items.indexOf(name) > krama.next ? 'later' : 'earlier'}.`;
  }

  root.addEventListener('click', (e) => {
    const t = e.target.closest('[data-pr],[data-pr-ans],[data-kr],[data-kr-tap]'); if (!t) return;
    if (t.dataset.prAns != null) answer(+t.dataset.prAns);
    else if (t.dataset.krTap) kramaTap(t.dataset.krTap, t);
    else if (t.dataset.kr) kramaStart(t.dataset.kr);
    else if (t.dataset.pr === 'start') start();
    else if (t.dataset.pr === 'next') { round.i++; ask(); }
    else if (t.dataset.pr === 'end') end();
    else if (t.dataset.pr === 'kclose') { stage.hidden = true; stage.innerHTML = ''; krama = null; }
  });
}
