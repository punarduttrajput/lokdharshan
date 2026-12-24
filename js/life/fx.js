// What the player feels of a life as it happens: numbers that rise from a blow, the count of a combo, the world
// shaken by a strike, and a banner for each thing won (a rank, a siddhi, a mission, a goal of the day). The page
// (live.js) calls it; none of it is karma, and none of it is saved.
import * as merit from './merit.js';

// ---- how strongly a moment is felt (the game-feel skill's tiers): the camera's trauma, and the moment the
// monsters hold still (hit-stop, kept by system.js). Small: a pickup; medium: a blow that lands, a blow taken;
// large: a strike that kills or lands hard, a heavy blow taken. Freezes stay under 0.15 s ----
export const TIERS = { small: { trauma: 0.15, stop: 0 }, medium: { trauma: 0.4, stop: 0.05 }, large: { trauma: 0.85, stop: 0.12 } };
// the player's settings for it, from the pause (live.js): shake strength 0..1, and whether flashes are allowed.
// With the system asking for reduced motion, both start off
const FEEL = 'lokdharshan.feel';
export function feel() {
  let f = {}; try { f = JSON.parse(localStorage.getItem(FEEL) || '{}') || {}; } catch { /* private mode: the defaults */ }
  const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return { shake: typeof f.shake === 'number' ? Math.max(0, Math.min(1, f.shake)) : rm ? 0 : 1, flash: typeof f.flash === 'boolean' ? f.flash : !rm };
}
export function setFeel(p) { try { localStorage.setItem(FEEL, JSON.stringify({ ...feel(), ...p })); } catch { /* kept for this visit only */ } }

// busy(): a fight is on (live.js), so a banner that only tells the time of year waits for it to end
export function createFx(ui, { busy = () => false, note = null } = {}) { // note(kicker, title, sub): true if it tells it itself (a phone: live.js)
  let sound = null, comboEl = null, comboT = 0, world = null;
  const timers = new Set(), later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  const quiet = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const play = (n, v, o) => sound?.play?.(n, v, o);
  // ---- a drum under a blow that lands: a dhol's low thump with the slap of its skin, made here (no file to fetch),
  // and only while the life's sound is on ----
  let drumCtx = null;
  function drum(big = false) {
    if (!sound?.on) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { drumCtx ??= new AC(); } catch { return; }
    const c = drumCtx; if (c.state === 'suspended') c.resume().catch(() => {});
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(big ? 110 : 150, t); o.frequency.exponentialRampToValueAtTime(big ? 48 : 70, t + 0.18);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(big ? 0.55 : 0.32, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + (big ? 0.42 : 0.26));
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.5);
    // the slap: a breath of noise, high and short
    const n = c.createBufferSource(), b = c.createBuffer(1, Math.floor(c.sampleRate * 0.05), c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const hp = c.createBiquadFilter(), ng = c.createGain(); hp.type = 'highpass'; hp.frequency.value = 1800; ng.gain.value = big ? 0.18 : 0.1;
    n.buffer = b; n.connect(hp); hp.connect(ng); ng.connect(c.destination); n.start(t);
  }

  // ---- a number or word that rises and fades: at a point on the screen, or under the HUD's karma ----
  function pop(text, { x, y, cls = '' } = {}) {
    if (!ui?.isConnected) return;
    const el = document.createElement('span'); el.className = `fx-pop ${cls}`; el.textContent = text; el.setAttribute('aria-hidden', 'true');
    if (x == null) { const k = ui.querySelector('#lifeKarma')?.getBoundingClientRect(); x = k ? k.left + 24 : 80; y = k ? k.bottom + 6 : 120; el.classList.add('hud'); }
    el.style.left = x + 'px'; el.style.top = y + 'px';
    ui.appendChild(el); later(() => el.remove(), 1300); return el;
  }
  // ---- punya and merit won, added up and shown once: in a fight, when it is over, so its numbers are not buried ----
  const won = { punya: 0, merit: 0 }; let wonT = 0;
  function tally(kind, n) { won[kind] += n; if (!wonT) wonT = later(tallied, 500); }
  function tallied() {
    wonT = 0; if (busy()) { wonT = later(tallied, 800); return; }
    if (won.punya) { pop(`+${won.punya} punya`, { cls: 'punya' }); play('coin', 0.12, { rate: 1.3 }); } // (small: a tick, no shake)
    if (won.merit) { const el = pop(`+${won.merit} merit`, { cls: 'merit' }); if (won.punya) el?.classList.add('second'); }
    won.punya = won.merit = 0;
  }
  // ---- the world shaken: trauma given to the camera (lokaWorld.js), never to the page or the yatri's body ----
  function shake(tier = 'medium') { const n = TIERS[tier]?.trauma || 0; if (n) world?.trauma?.(n * feel().shake); } // (reduced motion starts the setting at 0)
  // ---- the combo: strikes landed one after another, each within a breath of the last ----
  function combo(n) {
    if (!ui?.isConnected) return;
    if (!comboEl) { comboEl = document.createElement('div'); comboEl.className = 'fx-combo'; comboEl.setAttribute('aria-hidden', 'true'); ui.appendChild(comboEl); }
    clearTimeout(comboT);
    if (n < 2) { comboEl.classList.remove('on'); return; }
    comboEl.innerHTML = `<b>×${n}</b><small>Combo</small>`; comboEl.classList.remove('on'); void comboEl.offsetWidth; comboEl.classList.add('on');
    comboEl.classList.toggle('hot', n >= 5);
    comboT = later(() => comboEl?.classList.remove('on'), 1800);
  }
  // ---- a banner for each thing won, one after another, never on top of each other ----
  const queue = []; let showing = false;
  function banner(kicker, title, sub = '', kind = '') {
    if (note?.(kicker, title, sub)) return;
    queue.push({ kicker, title, sub, kind }); if (!showing) next();
  }
  function next() {
    const b = queue.shift(); if (!b || !ui?.isConnected) { showing = false; return; }
    showing = true;
    // the turning of a season, a rank or a goal of the day is not news in the middle of a fight: it is told once the
    // fight is over (a mission or a siddhi won in the fight, behind it, goes first)
    const soft = (x) => x.kind === 'season' || x.kind === 'goal' || x.kind === 'rank';
    if (soft(b) && busy()) { const k = queue.findIndex((x) => !soft(x)); if (k >= 0) { queue.splice(k + 1, 0, b); next(); return; } queue.unshift(b); later(next, 1500); return; }
    const el = document.createElement('div'); el.className = `fx-banner ${b.kind}`; el.setAttribute('role', 'status');
    el.innerHTML = `<small></small><b></b>${b.sub ? '<span></span>' : ''}`;
    el.querySelector('small').textContent = b.kicker; el.querySelector('b').textContent = b.title; if (b.sub) el.querySelector('span').textContent = b.sub;
    ui.appendChild(el); requestAnimationFrame(() => el.classList.add('in'));
    later(() => el.classList.remove('in'), 2300); later(() => { el.remove(); next(); }, 2700);
  }

  // ---- the panel of the day's sankalpa and the seeker's rank (top right; folded to a chip on a phone) ----
  let panel = null, open = false; // (folded to the rank's chip until it is opened: the world is what is looked at)
  function drawPanel() {
    if (!ui?.isConnected) return;
    if (!panel) {
      panel = document.createElement('aside'); panel.className = 'fx-panel'; ui.appendChild(panel);
      panel.addEventListener('click', (e) => { if (e.target.closest('[data-fxfold]')) { open = !open; drawPanel(); } });
    }
    const p = merit.progress(), d = merit.daily(), kept = d.goals.filter((g) => g.done).length;
    panel.classList.toggle('open', open);
    panel.innerHTML = `<button class="fx-rank" data-fxfold aria-expanded="${open}"><span class="fx-rn">${p.rank.name} <span class="sa">${p.rank.sa}</span></span><i><b style="width:${Math.round(p.f * 100)}%"></b></i><small class="fx-goals">Sankalpa ${kept}/3</small></button>
      ${open ? `<ul class="fx-list">${d.goals.map((g) => `<li class="${g.done ? 'done' : ''}"><span>${g.done ? '✦' : '○'} ${merit.goalText(g)}</span><small>${g.have}/${g.need}</small></li>`).join('')}</ul>
      <p class="fx-next">${p.next ? `${p.have} / ${p.need} merit to ${p.next.name}` : 'The highest rank of the road'}</p>` : ''}`;
  }

  return {
    setSound(s) { sound = s; }, setWorld(w) { world = w; },
    pop, shake, combo, drawPanel, banner, drum,
    festival(F, n) { banner('A festival kept', `${F.name} · ${F.sa}`, `+${n} merit`, 'mission'); play('ghanta', 0.5, { dur: 5 }); },
    hit(x, y, n, tier) { const big = tier === 'large'; pop(big ? `${n}!` : `${n}`, { x, y, cls: big ? 'crit' : 'hit' }); shake(tier); drum(big); play('coin', big ? 0.35 : 0.2, { rate: big ? 1.9 : 2.4 }); },
    hurt(n) { shake(n >= 15 ? 'large' : 'medium'); if (n >= 0.5) pop(`−${Math.round(n)}`, { cls: 'hurt' }); },
    perfect(x, y) { pop('Perfect dodge!', { x, y: y - 30, cls: 'perfect' }); play('found', 0.35, { rate: 1.6, dur: 2 }); },
    punya(n) { tally('punya', n); },
    merit(n) { if (n > 0) tally('merit', n); },
    rank(r) { banner('A new rank on the road', `${r.name} · ${r.sa}`, r.perk || '', 'rank'); play('shankh', 0.5, { dur: 4 }); drawPanel(); },
    siddhi(s) { banner('A siddhi comes', `${s.name} · ${s.sa}`, `Press ${s.key.toUpperCase()}`, 'siddhi'); play('shankh', 0.45, { dur: 4 }); },
    season(R) { banner('The season turns', `${R.name} · ${R.sa}`, R.line, 'season'); play('ghanta', 0.25, { dur: 4 }); },
    mission(title) { banner('Mission complete', title, `+${MISSION_MERIT} merit`, 'mission'); play('ghanta', 0.45, { dur: 5 }); },
    goal(text, all) { banner(all ? 'The day’s sankalpa is kept' : 'Sankalpa kept', text, `+${all ? merit.GOAL_MERIT + merit.ALL_MERIT : merit.GOAL_MERIT} merit`, 'goal'); play('found', 0.4, { dur: 4 }); drawPanel(); },
    dispose() { drumCtx?.close().catch(() => {}); drumCtx = null; timers.forEach(clearTimeout); timers.clear(); queue.length = 0; panel?.remove(); comboEl?.remove(); panel = comboEl = null; },
  };
}
export const MISSION_MERIT = 30;
