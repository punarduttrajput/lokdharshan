// Shareable rank cards: a 1080×1350 image drawn on the device (nothing is uploaded), offered to the
// system share sheet where the browser can share files (Android Chrome, iOS Safari), downloaded otherwise.
// card = { kicker, title, sa, line, colors: [light, deep], stats: [[value, label], ...] }
const W = 1080, H = 1350;
import { t } from '../i18n/index.js';
// Hindi and Tamil text falls through to the Noto faces that js/i18n loads for those languages
const INDIC = "'Noto Sans Devanagari', 'Noto Serif Tamil', 'Noto Sans Tamil'";
const DISPLAY = `'Cormorant Garamond', ${INDIC}, Georgia, serif`, SANS = `'Inter', ${INDIC}, system-ui, sans-serif`, DEVA = "'Tiro Devanagari Sanskrit', serif";

export async function drawCard(card) {
  // canvas text uses whatever is loaded: wait for the page's own fonts so the card matches the site
  const sample = [card.kicker, card.title, card.sa, card.line, ...(card.stats || []).map((s) => s[1])].join(' ');
  try { await Promise.all([`600 120px ${DISPLAY}`, `italic 40px ${DISPLAY}`, `600 30px ${SANS}`, `600 62px ${SANS}`, `64px ${DEVA}`].map((f) => document.fonts.load(f, sample))); } catch { /* fall back to system fonts */ }
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), [hi, deep] = card.colors || ['#FFE7A8', '#F2B544'];

  // night sky, warmed from below by the loka's own colour
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#05081A'); bg.addColorStop(1, '#0C1230');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W / 2, 420, 20, W / 2, 420, 620); glow.addColorStop(0, alpha(deep, .42)); glow.addColorStop(1, alpha(deep, 0));
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
  // a fixed scatter of stars, the same on every card
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 160; i++) { g.globalAlpha = .25 + rnd() * .6; g.fillStyle = '#fff'; g.beginPath(); g.arc(rnd() * W, rnd() * H, rnd() * 1.8 + .3, 0, 7); g.fill(); }
  g.globalAlpha = 1;

  // a thin gold frame
  g.strokeStyle = alpha('#F2B544', .55); g.lineWidth = 2; round(g, 40, 40, W - 80, H - 80, 36); g.stroke();
  g.strokeStyle = alpha('#F2B544', .2); g.lineWidth = 1; round(g, 54, 54, W - 108, H - 108, 28); g.stroke();

  // the cosmic egg, with the worlds as bands across it
  egg(g, W / 2, 330, 118, 158, hi, deep);

  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#F2B544'; g.font = `600 28px ${SANS}`; spaced(g, (card.kicker || '').toUpperCase(), W / 2, 580, 6);
  g.fillStyle = '#FFF4D6'; g.font = `600 ${fit(g, card.title, 128, W - 180, DISPLAY)}px ${DISPLAY}`; g.fillText(card.title, W / 2, 720);
  if (card.sa) { g.fillStyle = hi; g.font = `64px ${DEVA}`; g.fillText(card.sa, W / 2, 820); }
  if (card.line) { g.fillStyle = '#D9CFB8'; g.font = `italic 40px ${DISPLAY}`; wrap(g, card.line, W / 2, 900, W - 220, 50, 2); }

  // the yatri's numbers
  const stats = card.stats || [], cw = (W - 200) / Math.max(1, stats.length);
  g.strokeStyle = alpha('#F2B544', .3); g.beginPath(); g.moveTo(140, 1030); g.lineTo(W - 140, 1030); g.stroke();
  stats.forEach(([v, label], i) => {
    const x = 100 + cw * (i + .5);
    // Inter's lining figures: the display face's old-style 1 reads as an I at this size
    g.fillStyle = '#FFE7A8'; g.font = `600 62px ${SANS}`; g.fillText(String(v), x, 1126);
    g.fillStyle = '#9AA3C7'; g.font = `500 24px ${SANS}`; spaced(g, label.toUpperCase(), x, 1172, 3);
  });

  g.fillStyle = '#F2B544'; g.font = `600 34px ${DISPLAY}`; g.fillText('Lokdharshan  ·  लोकदर्शन', W / 2, 1252);
  g.fillStyle = '#7F88AE'; g.font = `500 22px ${SANS}`; g.fillText(site(), W / 2, 1290);
  return c;
}

// share the card, or save it when the browser cannot share files; resolves to 'shared', 'saved' or 'cancelled'
export async function shareCard(card) {
  const c = await drawCard(card);
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  const name = `lokdharshan-${(card.title || 'yatra').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  const file = new File([blob], name, { type: 'image/png' });
  // (card.text: the caller's own line to go with the picture, such as a verdict's challenge to a friend)
  const text = card.text ? `${card.text} ${site(true)}` : `${card.kicker} ${card.title}. ${t('Lokdharshan, a pilgrimage through the Puranic cosmos:')} ${site(true)}`;
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text, title: 'Lokdharshan' }); return 'shared'; }
    catch (e) { if (e.name === 'AbortError') return 'cancelled'; /* fall through to saving */ }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'saved';
}

// ---- drawing helpers ----
const site = (full) => { const u = location.host + location.pathname.replace(/index\.html$/, '').replace(/\/$/, ''); return full ? location.origin + location.pathname : u; };
function alpha(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function round(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
// letter-spacing only for Latin: spaced-out Devanagari or Tamil breaks its joined letters
function spaced(g, s, x, y, sp) { if ('letterSpacing' in g && !/[ऀ-௿]/.test(s)) { g.letterSpacing = sp + 'px'; g.fillText(s, x + sp / 2, y); g.letterSpacing = '0px'; } else g.fillText(s, x, y); }
function fit(g, s, size, max, fam) { for (; size > 56; size -= 4) { g.font = `600 ${size}px ${fam}`; if (g.measureText(s).width <= max) break; } return size; }
function wrap(g, s, x, y, max, lh, lines) {
  const words = s.split(' '); let line = '', n = 0;
  for (let i = 0; i < words.length; i++) {
    const t = line ? line + ' ' + words[i] : words[i];
    if (g.measureText(t).width > max && line) { if (++n === lines) { g.fillText(line.replace(/[,;.]?$/, '…'), x, y); return; } g.fillText(line, x, y); y += lh; line = words[i]; }
    else line = t;
  }
  g.fillText(line, x, y);
}
function egg(g, x, y, rx, ry, hi, deep) {
  const halo = g.createRadialGradient(x, y, rx * .4, x, y, ry * 1.9); halo.addColorStop(0, alpha('#F2B544', .35)); halo.addColorStop(1, alpha('#F2B544', 0));
  g.fillStyle = halo; g.beginPath(); g.arc(x, y, ry * 1.9, 0, 7); g.fill();
  const body = g.createLinearGradient(x, y - ry, x, y + ry); body.addColorStop(0, hi); body.addColorStop(.55, deep); body.addColorStop(1, '#3B1E06');
  g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = body; g.fill(); g.clip();
  // fourteen worlds, seven above and seven below the middle
  g.strokeStyle = alpha('#05081A', .28); g.lineWidth = 2;
  for (let i = 1; i < 14; i++) { const yy = y - ry + (2 * ry * i) / 14; g.beginPath(); g.moveTo(x - rx, yy); g.lineTo(x + rx, yy); g.stroke(); }
  g.restore();
  g.strokeStyle = '#FFE7A8'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.stroke();
  g.strokeStyle = alpha('#FFE7A8', .4); g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, rx + 16, ry + 16, 0, 0, 7); g.stroke();
}
