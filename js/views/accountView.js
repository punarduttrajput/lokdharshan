// The account, on the landing page (Phase C): a guest plays in this browser; signing in keeps the soul safe and
// lets it be taken up on another device. Shown only when a Supabase project is configured (js/config.js).
import * as cloud from '../life/cloud.js';
import { esc } from './pages.js';
import { t } from '../i18n/index.js';

const ago = (ms) => { const s = Math.round((Date.now() - ms) / 1000); return s < 60 ? t('just now') : s < 3600 ? `${Math.round(s / 60)} ${t('min ago')}` : `${Math.round(s / 3600)} ${t('h ago')}`; };
const label = (st) => (st.email ? `${t('Signed in')}${st.syncing ? ' · …' : st.error || st.saveFailing ? ' · !' : ''}` : `${t('Guest · sign in')}${st.saveFailing ? ' · !' : ''}`);

export function accountChip() {
  if (!cloud.enabled) return '';
  return `<button class="ts-acct" data-acct type="button" aria-haspopup="dialog">${esc(label(cloud.status()))}</button>`;
}

// keep the chip's words current while the landing page is shown
export function watchChip(root) {
  if (!cloud.enabled) return () => {};
  const off = cloud.onChange((st) => { if (!root.isConnected) { off(); return; } const b = root.querySelector('[data-acct]'); if (b) b.textContent = label(st); });
  return off;
}

export function openAccount() {
  let d = document.getElementById('acctDialog');
  if (!d) { d = document.createElement('dialog'); d.id = 'acctDialog'; d.className = 'acct-dialog'; document.body.appendChild(d); }
  const draw = (msg = '') => {
    const st = cloud.status();
    d.innerHTML = st.email
      ? `<h2>${t('Your soul is kept safe')}</h2><p>${t('Signed in as')} <b>${esc(st.email)}</b>.</p>
        <p class="muted">${st.syncing ? t('Sending to Chitragupta’s book…') : st.error ? `${t('Not sent yet')}: ${esc(st.error)}` : st.lastSync ? `${t('Last sent')} ${ago(st.lastSync)}` : ''}${st.pending ? ` · ${st.pending} ${t('acts waiting')}` : ''}</p>
        <p class="muted">${t('While you are signed in and online, Yama’s verdict and your next birth are decided on the server, from the book kept there.')}</p>
        <div class="row"><button class="btn gold" data-acct-sync>${t('Send now')}</button><button class="btn" data-acct-out>${t('Sign out')}</button><button class="btn" data-acct-close>${t('Close')}</button></div>`
      : `<h2>${t('Keep your soul safe')}</h2>
        <p>${t('You are playing as a guest: your lives are kept only in this browser. Sign in to keep them on the server, and to take up the same soul on another device. This browser’s soul becomes your account’s.')}</p>
        <form data-acct-form><label for="acctEmail">${t('Email')}</label><input id="acctEmail" type="email" required autocomplete="email" placeholder="you@example.com">
        <div class="row"><button class="btn gold" type="submit">${t('Send me a sign-in link')}</button><button class="btn" type="button" data-acct-close>${t('Close')}</button></div></form>`;
    // this browser's own save failing (its storage full or blocked): play goes on, but only in memory
    if (st.saveFailing) d.insertAdjacentHTML('beforeend', `<p class="acct-msg" role="alert">${t('This browser could not keep your save (its storage may be full). Play goes on, but may be lost when the page closes.')}</p>`);
    if (msg) d.insertAdjacentHTML('beforeend', `<p class="acct-msg" role="status">${esc(msg)}</p>`);
    d.insertAdjacentHTML('beforeend', '<section class="acct-board" data-board hidden></section>');
    shownEmail = st.email; drawBoard();
  };
  // ---- the weekly board: shown only when the server has one (cloud.leaderboard() is null until it does) ----
  // (the name being typed survives a redraw; boardMsg is the last answer to saving it)
  let board = null, shownEmail = null, nameDraft = null, boardMsg = '';
  const boardList = (rows, val) => (rows.length
    ? `<ol class="board-list">${rows.slice(0, 10).map((r) => `<li><span class="board-name">${esc(r.name)}</span><span class="board-val">${val(r)}</span></li>`).join('')}</ol>`
    : `<p class="muted">${t('No one yet')}</p>`);
  const drawBoard = () => {
    const el = d.querySelector('[data-board]'); if (!el) return;
    if (!board) { el.hidden = true; el.innerHTML = ''; return; }
    const st = cloud.status();
    el.hidden = false;
    el.innerHTML = `<h3>${t('Leaderboard')}</h3>
      <div class="board-cols"><div><h4>${t('Highest punya this week')}</h4>${boardList(board.punya, (r) => `${Number(r.punya) || 0} ${t('punya')}`)}</div>
      <div><h4>${t('Fastest moksha')}</h4>${boardList(board.moksha, (r) => (Number(r.lives) === 1 ? t('1 life') : t('{n} lives', { n: Number(r.lives) || 0 })))}</div></div>
      <p class="muted">${t('Only players with a public name appear here.')}</p>
      ${st.email ? `<form class="board-name-form" data-board-name><label for="acctName">${t('Your public name')}</label>
        <input id="acctName" maxlength="20" autocomplete="nickname" placeholder="${esc(t('Leave empty to stay off the board'))}" value="${esc(nameDraft ?? board.me ?? '')}">
        <div class="row"><button class="btn gold" type="submit">${t('Save name')}</button>${board.me ? `<button class="btn" type="submit" data-clear>${t('Clear name')}</button>` : ''}</div></form>` : ''}
      ${boardMsg ? `<p class="acct-msg" role="status">${esc(boardMsg)}</p>` : ''}`;
    const f = el.querySelector('[data-board-name]'); if (!f) return;
    const input = f.querySelector('#acctName');
    input.oninput = () => { nameDraft = input.value; };
    // (its own handler: the dialog's onsubmit is the sign-in's)
    f.onsubmit = async (e) => {
      e.preventDefault(); e.stopPropagation();
      const clear = !!e.submitter?.hasAttribute('data-clear');
      f.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      try { const kept = await cloud.setName(clear ? '' : input.value); nameDraft = null; boardMsg = kept ? t('Name saved') : t('Name cleared'); }
      catch (err) { boardMsg = `${t('Could not save the name')}: ${err.message || err}`; }
      await loadBoard();
      drawBoard();
    };
  };
  const loadBoard = () => cloud.leaderboard().then((b) => { board = b; drawBoard(); }, () => { board = null; drawBoard(); });
  d.onclick = async (e) => {
    // the backdrop closes it, but not a click on the dialog's own padding (the target is the dialog for both)
    const r = d.getBoundingClientRect(), out = e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
    if (out || e.target.closest('[data-acct-close]')) { d.close(); return; }
    if (e.target.closest('[data-acct-sync]')) { await cloud.sync(true); draw(); }
    if (e.target.closest('[data-acct-out]')) { await cloud.signOut(); draw(t('Signed out. Your soul stays in this browser too.')); }
  };
  // after the email is sent: the link, or the code from the same email typed here
  const askCode = (email, msg = '') => {
    d.innerHTML = `<h2>${t('Check your email')}</h2><p>${t('We sent a sign-in email to')} <b>${esc(email)}</b>. ${t('Open its link in this same browser.')} ${t('If the email shows a code, you can type it here instead.')}</p>
      <form data-acct-code><label for="acctCode">${t('Code')}</label><input id="acctCode" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" required>
      <div class="row"><button class="btn gold" type="submit">${t('Sign in')}</button><button class="btn" type="button" data-acct-close>${t('Close')}</button></div></form>
      ${msg ? `<p class="acct-msg" role="status">${esc(msg)}</p>` : ''}`;
    d.querySelector('#acctCode').focus();
    d.onsubmit = async (e) => {
      e.preventDefault(); const btn = d.querySelector('[type=submit]'); btn.disabled = true;
      try { await cloud.verifyCode(email, d.querySelector('#acctCode').value.trim()); draw(t('Signed in. Your soul is kept safe.')); }
      catch (err) { askCode(email, `${t('That code did not work')}: ${err.message || err}`); }
    };
  };
  d.onsubmit = async (e) => {
    e.preventDefault(); const email = d.querySelector('#acctEmail').value.trim(); const btn = d.querySelector('[type=submit]'); btn.disabled = true;
    try { await cloud.signIn(email); askCode(email); }
    catch (err) { btn.disabled = false; draw(`${t('Could not send the email')}: ${err.message || err}`); }
  };
  // (not while the email or the code is being typed; the public name being typed is kept across the redraw)
  const off = cloud.onChange((st) => {
    if (!d.open || d.querySelector('[data-acct-form], [data-acct-code]') || d.querySelector('#acctName') === document.activeElement) return;
    const who = shownEmail; draw();
    if (st.email !== who) { nameDraft = null; boardMsg = ''; loadBoard(); } // (signed in or out: whose name to show)
  });
  d.addEventListener('close', off, { once: true });
  draw(); d.showModal(); loadBoard();
}
