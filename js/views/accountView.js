// The account, on the landing page (Phase C): a guest plays in this browser; signing in keeps the soul safe and
// lets it be taken up on another device. Shown only when a Supabase project is configured (js/config.js).
import * as cloud from '../life/cloud.js';
import { esc } from './pages.js';
import { t } from '../i18n/index.js';

const ago = (ms) => { const s = Math.round((Date.now() - ms) / 1000); return s < 60 ? t('just now') : s < 3600 ? `${Math.round(s / 60)} ${t('min ago')}` : `${Math.round(s / 3600)} ${t('h ago')}`; };
const label = (st) => (st.email ? `${t('Signed in')}${st.syncing ? ' · …' : st.error ? ' · !' : ''}` : t('Guest · sign in'));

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
    if (msg) d.insertAdjacentHTML('beforeend', `<p class="acct-msg" role="status">${esc(msg)}</p>`);
  };
  d.onclick = async (e) => {
    if (e.target === d || e.target.closest('[data-acct-close]')) { d.close(); return; }
    if (e.target.closest('[data-acct-sync]')) { await cloud.sync(true); draw(); }
    if (e.target.closest('[data-acct-out]')) { await cloud.signOut(); draw(t('Signed out. Your soul stays in this browser too.')); }
  };
  d.onsubmit = async (e) => {
    e.preventDefault(); const email = d.querySelector('#acctEmail').value.trim(); const btn = d.querySelector('[type=submit]'); btn.disabled = true;
    try { await cloud.signIn(email); draw(`${t('A sign-in link is on its way to')} ${email}. ${t('Open it in this browser.')}`); }
    catch (err) { btn.disabled = false; draw(`${t('Could not send the link')}: ${err.message || err}`); }
  };
  const off = cloud.onChange(() => { if (d.open && !d.querySelector('input:focus')) draw(); });
  d.addEventListener('close', off, { once: true });
  draw(); d.showModal();
}
