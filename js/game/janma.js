// Janma: one human life lived as a handful of choices, then death, Chitragupta's reading, Yama's verdict, the road
// the soul takes and the world it reaches; then birth again, with a samskara carried over, unless the life ended
// in a world of no return. The situations and endings are in js/data/janma.js. Janma keeps its own record in
// localStorage; the main yatra only gains a little punya the first time each ending is reached.
import { esc } from '../views/pages.js';
import * as yatra from './yatra.js';
import { STAGES, SITUATIONS, LAST, ENDINGS } from '../data/janma.js';
import { NARAKAS } from '../data/worlds.js';
import { ripuById } from '../data/ripus.js';
import { t } from '../i18n/index.js';

const KEY = 'lokdharshan.janma.v1', PUNYA = 15;
const load = () => { try { return { lives: 0, endings: {}, samskara: null, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { lives: 0, endings: {}, samskara: null }; } };
let J = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(J)); } catch { /* keep going in memory */ } };

const art = (id) => `img/devatas/art/${id}.webp`;
const sky = (id) => `url("${new URL(`img/sky/${id}.webp`, document.baseURI)}")`; // resolved here: inside the stylesheet it would be relative to css/
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const ORDER = ['vaikuntha', 'brahmaloka', 'svarga', 'bhur', 'naraka', 'grace'];

// ---- one life: the situations it meets, in the order of its stages ----
function newLife() {
  const steps = STAGES.flatMap((st) => shuffle(SITUATIONS.filter((s) => s.stage === st.id)).slice(0, st.pick));
  const g = { s: 0, r: 0, t: 0 };
  if (J.samskara) for (const k in J.samskara.g) g[k] += J.samskara.g[k];
  return { steps, at: 0, g, tags: {}, wrongs: [], ripus: {}, notes: [], last: null, scene: 'life' };
}
function choose(L, o) {
  for (const k in o.g || {}) L.g[k] += o.g[k];
  (o.tags || []).forEach((x) => { L.tags[x] = (L.tags[x] || 0) + 1; });
  if (o.wrong != null) L.wrongs.push(o.wrong);
  if (o.ripu) L.ripus[o.ripu] = (L.ripus[o.ripu] || 0) + 1;
  L.notes.push(o.note);
}

// ---- the verdict: the gunas, the ways out, and the last thought (Gita 8.6, 14.18) ----
function verdict(L) {
  const { s, r, t: tm } = L.g, b = L.tags.bhakti || 0, j = L.tags.jnana || 0;
  if (L.last === 'name') return b >= 3 && s > tm ? 'vaikuntha' : 'grace';
  const sattva = s > r && s > tm;
  if (sattva && L.last === 'self' && j >= 2) return 'brahmaloka';
  if (sattva && L.last === 'self') return 'svarga';
  if (sattva) return L.last === 'family' || L.last === 'wealth' ? 'bhur' : 'svarga'; // the mind goes where it last went (Bharata, SB 5.8)
  if (tm >= s && tm >= r && L.wrongs.length) return 'naraka';
  return 'bhur';
}
// the naraka: the wrong done most often, the latest if tied
const worstWrong = (L) => { const n = {}; L.wrongs.forEach((w) => { n[w] = (n[w] || 0) + 1; }); return L.wrongs.reduce((m, w) => (n[w] >= n[m] ? w : m), L.wrongs[0]); };

// what carries into the next birth: the guna the life leaned to, and the enemy it gave way to most
function samskaraOf(L, end) {
  if (end === 'grace') return { g: { s: 2 }, ripu: null, why: 'Grace leaves a turn toward the Lord' };
  const lean = ['s', 'r', 't'].reduce((m, k) => (L.g[k] > L.g[m] ? k : m), 's');
  const ripu = Object.entries(L.ripus).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  return { g: { [lean]: 1 }, ripu, why: `${{ s: 'Sattva', r: 'Rajas', t: 'Tamas' }[lean]} from the life before${ripu ? `, and a pull toward ${ripuById(ripu)?.name}` : ''}` };
}

// ---- the page ----
export function janmaView() {
  return `<div class="page fade-in janma-page">${yatra.tabs('janma')}<div class="janma-stage" id="janmaStage"></div></div>`;
}
export function mountJanma(root) {
  const stage = root?.querySelector('#janmaStage'); if (!stage) return;
  let L = null;
  const show = (html, bg, cls = '') => {
    stage.className = `janma-stage ${cls}`; stage.style.setProperty('--sky', bg || sky('bhur'));
    stage.innerHTML = html; stage.querySelector('.jm-card')?.classList.add('in');
    stage.querySelector('button, a.btn')?.focus({ preventScroll: true });
    stage.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  const bars = (g) => `<div class="jm-gunas" aria-label="${t('The three gunas')}">${[['s', 'Sattva', 'सत्त्व'], ['r', 'Rajas', 'रजस्'], ['t', 'Tamas', 'तमस्']].map(([k, n, sa]) => { const tot = Math.max(1, g.s + g.r + g.t);
    return `<div class="jg jg-${k}"><span>${n} <span class="sa">${sa}</span></span><i><b style="width:${(g[k] / tot) * 100}%"></b></i></div>`; }).join('')}</div>`;

  function intro() {
    const ends = ORDER.map((id) => { const E = ENDINGS[id]; return `<li class="${J.endings[id] ? 'got' : ''}" title="${esc(E.kicker)}"><span class="sa">${E.sa}</span>${esc(E.title)}</li>`; }).join('');
    show(`<div class="jm-card jm-intro"><p class="kicker">${t('Janma · one life')}</p><div class="sa">जन्म</div><h1>${t('Live one life, and see where it leads')}</h1>
      <p>${t('A life is a handful of choices, drawn from the Puranas: a guest at the door, a chance to lie, a rival honoured, an old vow. Each moves the three gunas. At its end Chitragupta reads the record, Yama gives his verdict, and the soul goes where its deeds lead: up, down, or out.')}</p>
      <p class="muted">${t('Punya and papa both run out, and the soul is born again. Only one way leads beyond return.')}</p>
      ${J.samskara ? `<p class="jm-samskara">${t('Carried from your last life')}: ${esc(J.samskara.why)}.</p>` : ''}
      <ul class="jm-ends" aria-label="${t('Endings reached')}">${ends}</ul>
      <div class="row"><button class="btn gold" data-jm="born">${J.lives ? t('Be born again') : t('Be born')}</button>${J.lives ? `<span class="muted">${t('{n} lives lived', { n: J.lives })}</span>` : ''}</div></div>`, sky('bhur'), 'jm-at-intro');
  }
  function step() {
    const S = L.steps[L.at], st = STAGES.find((x) => x.id === S.stage), pull = J.samskara?.ripu;
    const dots = L.steps.map((_, k) => `<i class="${k < L.at ? 'done' : k === L.at ? 'now' : ''}"></i>`).join('') + '<i class="death"></i>';
    show(`<div class="jm-top"><div class="jm-life"><span class="sa">${st.sa}</span> ${esc(t(st.name))}</div><div class="jm-dots" aria-hidden="true">${dots}</div>${bars(L.g)}</div>
      <div class="jm-card"><p class="kicker">${esc(S.story)}</p><p class="jm-text">${esc(S.text)}</p>
        <div class="jm-opts">${S.options.map((o, k) => `<button class="jm-opt" data-jo="${k}">${esc(o.text)}${o.ripu && o.ripu === pull ? `<small class="jm-pull">${t('An old habit pulls this way')}</small>` : ''}</button>`).join('')}</div>
        <p class="jm-src">${esc(S.source)}</p>${L.notes.length ? `<p class="jm-last">${esc(L.notes[L.notes.length - 1])}.</p>` : ''}</div>`, sky('bhur'));
  }
  function last() {
    show(`<div class="jm-top"><div class="jm-life"><span class="sa">मरण</span> ${t('The last breath')}</div>${bars(L.g)}</div>
      <div class="jm-card jm-dying"><p class="kicker">${t('Whatever one remembers at the end, that one reaches')}</p><p class="jm-text">${esc(LAST.text)}</p>
        <div class="jm-opts">${LAST.options.map((o, k) => `<button class="jm-opt" data-jl="${k}">${esc(o.text)}</button>`).join('')}</div><p class="jm-src">${esc(LAST.source)}</p></div>`, sky('pitriloka'), 'dusk');
  }
  // after death: a few scenes, each with one way on
  function scenes() {
    const end = verdict(L), E = ENDINGS[end], dana = L.tags.dana || 0, list = [];
    if (end === 'vaikuntha' || end === 'grace') {
      list.push({ art: 'yama', bg: 'pitriloka', kicker: t('At the moment of death'), title: t('Yama’s messengers come'), text: t('Dark figures with nooses stand at your side, sent to lead you south.') });
      list.push({ art: 'vishnu', bg: 'vaikuntha', kicker: t('The name of Narayana'), title: t('Vishnu’s messengers stop them'), text: end === 'vaikuntha' ? t('Four radiant beings step between you and Yama’s messengers. “This one has taken the Lord’s name with love all their life,” they say. “You have no claim here.”') : t('Four radiant beings step between you and Yama’s messengers. “Even once, the name of Narayana spoken at the end undoes the record,” they say, as they said for Ajamila.') });
    } else if (end === 'brahmaloka') {
      // those who go by the bright path are not led south to Yama's court (Chandogya Upanishad 4.15, 5.10)
      list.push({ art: null, bg: 'satya', kicker: t('At the moment of death'), title: t('No messenger comes south for you'), text: t('You have lived in sattva and known the Self. The breath gathers in the heart, and the soul leaves by the crown, toward the light.') });
    } else {
      list.push({ art: 'yama', bg: 'pitriloka', kicker: t('The southern road'), title: t('Yama’s messengers lead you south'), text: t('The body is left behind. You walk the long road to Samyamani, Yama’s city.') });
      list.push({ art: null, bg: 'pitriloka', kicker: t('The border of Yama’s realm'), title: t('The river Vaitarani'), text: dana >= 2 ? t('A boat is waiting at the bank. The gifts you gave in life carry you across in a moment.') : dana ? t('A small raft comes for you, for the little you gave. The crossing is slow, but safe.') : t('No boat comes. You wade the dark river slowly, for you gave nothing away in life.') });
      list.push({ art: 'chitragupta', bg: 'pitriloka', kicker: t('Keeper of the record'), title: t('Chitragupta reads'), text: '', record: true });
      list.push({ art: 'yama', bg: 'pitriloka', kicker: t('Lord of dharma'), title: t('Yama’s verdict'), text: { svarga: t('“Your punya is great. Go and enjoy its fruit in heaven, until it is spent.”'), naraka: t('“Your deeds lead downward. Go where they lead, and be purified.”'), bhur: t('“You lived by action and desire. Return to the world of action, and act again.”') }[end] });
    }
    if (E.path === 'devayana') list.push({ art: 'surya-deva', bg: 'satya', kicker: t('Devayana · the bright path'), title: t('By fire, day and the sun'), text: t('The soul rises through the light of fire, the day, the bright half of the month, the northern course of the sun, and on to Brahma’s world (Gita 8.24).') });
      if (E.path === 'pitriyana') list.push({ art: 'chandra-deva', bg: 'svar', kicker: t('Pitriyana · the smoky path'), title: t('By smoke, night and the moon'), text: t('The soul rises through smoke, the night, the dark half of the month, the southern course of the sun, and reaches the light of the moon (Gita 8.25).') });
    return { end, list };
  }
  function scene(V, k) {
    const s = V.list[k];
    if (!s) return ending(V.end);
    const rec = s.record ? `<ul class="jm-record">${L.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>${bars(L.g)}` : '';
    show(`<div class="jm-card jm-scene">${s.art ? `<img class="jm-art" src="${art(s.art)}" alt="" onerror="this.remove()">` : ''}<div><p class="kicker">${esc(s.kicker)}</p><h2>${esc(s.title)}</h2>${s.text ? `<p class="jm-text">${esc(s.text)}</p>` : ''}${rec}
      <div class="row"><button class="btn gold" data-js="${k + 1}">${t('Go on')} ›</button></div></div></div>`, sky(s.bg), 'after');
    stage._v = V;
  }
  function ending(end) {
    const E = ENDINGS[end], first = !J.endings[end];
    J.lives++; J.endings[end] ||= new Date().toISOString();
    J.samskara = E.returns ? samskaraOf(L, end) : null; save();
    const gained = first && yatra.learn('janma:' + end, PUNYA);
    const nk = end === 'naraka' ? NARAKAS[worstWrong(L)] : null;
    const walk = yatra.isOpen(E.world) ? `<a class="btn" href="#/explore/${E.world}">${t('Walk {name}', { name: E.title === 'The narakas' ? 'Pitriloka' : E.title })}</a>` : '';
    show(`<div class="jm-card jm-end ${E.returns ? 'returns' : 'final'}"><img class="jm-art" src="${art(E.art)}" alt="" onerror="this.remove()"><div>
      <p class="kicker">${esc(t(E.kicker))}</p><div class="sa">${E.sa}</div><h2>${esc(t(E.title))}</h2><p class="jm-text">${esc(t(E.line))}</p>
      ${nk ? `<div class="jm-naraka"><b>${esc(nk.name)} <span class="sa">${nk.sa}</span></b><small>${esc(nk.meaning)}</small><p>${esc(nk.deed)}</p><p class="muted">${t('The soul is purified there, and goes on to be born again.')}</p></div>` : ''}
      ${E.returns ? `<p class="jm-samskara">${t('Carried into the next life')}: ${esc(J.samskara.why)}.</p>` : `<p class="jm-samskara">${t('The cycle ends here.')}</p>`}
      <p class="jm-src">${esc(E.source)}</p>${gained ? `<p class="pr-gain">+${PUNYA} punya</p>` : ''}
      <div class="row"><button class="btn gold" data-jm="${E.returns ? 'born' : 'intro'}">${E.returns ? t('Be born again') : t('Begin a new cycle')}</button>${walk}</div></div></div>`, sky(E.sky), E.returns ? 'after' : 'after light');
  }

  stage.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.jm === 'born') { L = newLife(); step(); }
    else if (b.dataset.jm === 'intro') intro();
    else if (b.dataset.jo != null) { choose(L, L.steps[L.at].options[+b.dataset.jo]); L.at++; L.at < L.steps.length ? step() : last(); }
    else if (b.dataset.jl != null) { const o = LAST.options[+b.dataset.jl]; L.last = o.id; L.notes.push(o.note); if (o.ripu) L.ripus[o.ripu] = (L.ripus[o.ripu] || 0) + 1; scene(scenes(), 0); }
    else if (b.dataset.js != null) scene(stage._v, +b.dataset.js);
  });
  intro();
}
