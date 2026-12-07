// A short title card over a 3D scene as it opens: a kicker, the name in both scripts, one line, framed by gold
// rules. The Lila journeys and the Brahmanda share it, so the "cosmic diagram" scenes read as one family.
// It fades by itself after a few seconds; a tap or any key dismisses it sooner. Reduced motion: no slide.
import { esc } from './pages.js';

export function titleCard(host, { kicker = '', title, sa = '', line = '', hold = 3200 }) {
  if (!host) return () => {};
  host.querySelector(':scope > .title-card')?.remove();
  const el = document.createElement('div');
  el.className = 'title-card'; el.setAttribute('role', 'status');
  el.innerHTML = `<div class="tc-inner">
    <span class="tc-rule" aria-hidden="true"><i></i><b>✦</b><i></i></span>
    ${kicker ? `<p class="tc-kicker">${esc(kicker)}</p>` : ''}
    <h2 class="tc-title">${esc(title)}</h2>
    ${sa ? `<div class="tc-sa" lang="sa">${sa}</div>` : ''}
    ${line ? `<p class="tc-line">${esc(line)}</p>` : ''}
    <span class="tc-rule" aria-hidden="true"><i></i><b>✦</b><i></i></span></div>`;
  host.appendChild(el); document.body.classList.add('tc-on'); // the scene's own labels step back while it shows
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
  let gone = false;
  const close = () => {
    if (gone) return; gone = true; clearTimeout(timer);
    removeEventListener('keydown', close, true); removeEventListener('pointerdown', close, true);
    el.classList.remove('in'); el.classList.add('out'); document.body.classList.remove('tc-on'); setTimeout(() => el.remove(), 700);
  };
  const timer = setTimeout(close, hold);
  // a moment's grace, so the press that opened the scene does not also close its card
  setTimeout(() => { if (!gone) { addEventListener('keydown', close, true); addEventListener('pointerdown', close, true); } }, 400);
  return close;
}
