import { esc } from '../views/pages.js';
import { t } from '../i18n/index.js';

// Narada's welcome: the first walk through Bhurloka, guided in four short steps. Each waits for the yatri to do
// it (walk a few steps, reach the next place, open a place's story), then the last one sends them on their way.
// It can be skipped, and once finished or skipped it is not shown again (lokdharshan.tutorial).
const KEY = 'lokdharshan.tutorial';
export const tutorialDone = () => { try { return localStorage.getItem(KEY) === 'done'; } catch { return true; } };
const markDone = () => { try { localStorage.setItem(KEY, 'done'); } catch { /* shown again next visit */ } };

const STEPS = [
  { until: 'moved', say: 'Narayana, Narayana! Welcome to Bhurloka, yatri. Walk with W A S D or the arrow keys, and drag to look around.',
    touch: 'Narayana, Narayana! Welcome to Bhurloka, yatri. Walk with the stick at the bottom left, and drag to look around.' },
  { until: 'arrived', say: 'Good. The small map at the top shows where you are. Press M, or click it, to open the whole map and find the next place.',
    touch: 'Good. The small map at the top shows where you are. Tap it to open the whole map and find the next place.' },
  { until: 'read', wait: 25, say: 'Every place has its story. Press Read to know it in full.' },
  { until: 'time', wait: 10, say: 'Every world holds more than its path shows. Look for what glints off the path, and climb where you can. Go well, yatri!' },
];

export function startTutorial(host, { moved, speak } = {}) {
  const el = document.createElement('aside'); el.className = 'coach'; el.setAttribute('aria-live', 'polite');
  host.appendChild(el);
  const coarse = matchMedia('(pointer: coarse)').matches;
  let at = -1, timer = null, poll = null, closed = false;
  function show(k) {
    clearTimeout(timer); at = k;
    if (k >= STEPS.length) { end(); return; }
    const s = STEPS[k], text = t(coarse && s.touch ? s.touch : s.say), last = k === STEPS.length - 1;
    el.innerHTML = `<img class="coach-face" src="img/devatas/art/narada.webp" alt="">
      <div class="coach-body"><b>${t('Narada')} <span class="sa">नारद</span></b><p>${esc(text)}</p>
        <div class="coach-foot"><span class="coach-dots" aria-label="${t('Step {k} of {n}', { k: k + 1, n: STEPS.length })}">${STEPS.map((_, j) => `<i class="${j <= k ? 'on' : ''}"></i>`).join('')}</span>
        <button type="button" class="coach-skip">${t(last ? 'Begin the yatra' : 'Skip')}</button></div></div>`;
    el.classList.remove('show'); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
    el.querySelector('.coach-skip').addEventListener('click', end);
    speak?.(text);
    if (s.wait) timer = setTimeout(() => event(s.until), s.wait * 1000);
  }
  // something the yatri did: if it is what the current step waits for, go on to the next
  function event(what) { if (!closed && at >= 0 && STEPS[at]?.until === what) show(at + 1); }
  function end() {
    if (closed) return; closed = true; clearTimeout(timer); clearInterval(poll); markDone();
    el.classList.remove('show'); setTimeout(() => el.remove(), 450);
  }
  // the first step waits for a few metres of walking
  if (moved) poll = setInterval(() => { if (at === 0 && moved() > 5) event('moved'); }, 300);
  timer = setTimeout(() => show(0), 1600);
  return { event, dispose() { closed = true; clearTimeout(timer); clearInterval(poll); el.remove(); } };
}
