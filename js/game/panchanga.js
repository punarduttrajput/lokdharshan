// A small panchanga: the tithi (lunar day) and amanta month for a date, worked out in the browser from the Sun's
// and Moon's longitudes (Meeus, Astronomical Algorithms, ch. 25 and the largest terms of ch. 47: good to a few
// hundredths of a degree, so the tithi is right except within some minutes of its change). It is taken at 6 am
// local time, near sunrise, as the panchanga reckons the day's tithi.
// From it, the devata whose day it is: Ekadashi for Vishnu, Chaturthi for Ganesha, Navaratri for the Devis, and so on.
const rad = Math.PI / 180, norm = (x) => ((x % 360) + 360) % 360;

function longitudes(date) {
  const T = (date.getTime() / 86400000 + 2440587.5 - 2451545) / 36525;
  // the Sun
  const L0 = 280.46646 + 36000.76983 * T, Ms = 357.52911 + 35999.05029 * T;
  const sun = L0 + (1.914602 - 0.004817 * T) * Math.sin(Ms * rad) + (0.019993 - 0.000101 * T) * Math.sin(2 * Ms * rad) + 0.000289 * Math.sin(3 * Ms * rad);
  // the Moon: mean longitude and the main periodic terms (in millionths of a degree)
  const Lp = 218.3164477 + 481267.88123421 * T, D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T,
    Mp = 134.9633964 + 477198.8675055 * T, F = 93.2720950 + 483202.0175233 * T;
  const terms = [[6288774, 0, 0, 1, 0], [1274027, 2, 0, -1, 0], [658314, 2, 0, 0, 0], [213618, 0, 0, 2, 0], [-185116, 0, 1, 0, 0], [-114332, 0, 0, 0, 2],
    [58793, 2, 0, -2, 0], [57066, 2, -1, -1, 0], [53322, 2, 0, 1, 0], [45758, 2, -1, 0, 0], [-40923, 0, 1, -1, 0], [-34720, 1, 0, 0, 0], [-30383, 0, 1, 1, 0],
    [15327, 2, 0, 0, -2], [-12528, 0, 0, 1, 2], [10980, 0, 0, 1, -2], [10675, 4, 0, -1, 0], [10034, 0, 0, 3, 0], [8548, 4, 0, -2, 0], [-7888, 2, 1, -1, 0],
    [-6766, 2, 1, 0, 0], [-5163, 1, 0, -1, 0], [4987, 1, 1, 0, 0], [4036, 2, -1, 1, 0], [3994, 2, 0, 2, 0], [3861, 4, 0, 0, 0], [3665, 2, -3, 0, 0]];
  const moon = Lp + terms.reduce((s, [c, d, m, mp, f]) => s + c * Math.sin((d * D + m * M + mp * Mp + f * F) * rad), 0) / 1e6;
  return { sun: norm(sun), moon: norm(moon), year: 2000 + T * 100 };
}

export const TITHIS = ['Pratipada', 'Dvitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dvadashi', 'Trayodashi', 'Chaturdashi'];
export const MONTHS = ['Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada', 'Ashvina', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna'];

// the tithi (1 to 30: 1-15 the bright half, 16-30 the dark), and the amanta month (0 = Chaitra) for a day
export function panchanga(day = new Date(), hour = 6) {
  const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, 0, 0);
  const { sun, moon, year } = longitudes(at), e = norm(moon - sun);
  const tithi = Math.floor(e / 12) + 1, shukla = tithi <= 15;
  // the month: named for the sign the Sun enters during it; at the new moon that began it, the Sun stood in the sign
  // before (Lahiri ayanamsa, for the sidereal signs)
  const sinceNew = e / 12.19, ayan = 23.85 + 0.01397 * (year - 2000);
  const sign = Math.floor(norm(sun - sinceNew * 0.9856 - ayan) / 30), month = (sign + 1) % 12;
  const k = (tithi - 1) % 15;
  const name = tithi === 15 ? 'Purnima' : tithi === 30 ? 'Amavasya' : `${shukla ? 'Shukla' : 'Krishna'} ${TITHIS[k]}`;
  return { tithi, shukla, month, monthName: MONTHS[month], name };
}

// whose day it is, and why: festivals and vratas first, then the weekday, then each devata in turn
export function featured(day = new Date(), ids = []) {
  const p = panchanga(day), t = p.tithi, k = ((t - 1) % 15) + 1, wd = day.getDay();
  // why: in English; whyKey and whyVars: the same, for the interface to translate (js/i18n)
  const pick = (id, whyKey, whyVars = {}) => ({ id, why: whyKey.replace(/\{(\w+)\}/g, (_, x) => whyVars[x]), whyKey, whyVars, ...p });
  const paksha = p.shukla ? 'Shukla' : 'Krishna';
  if (p.shukla && t <= 9 && (p.month === 6 || p.month === 0)) {
    return pick(t <= 3 ? 'parvati' : t <= 6 ? 'lakshmi' : 'sarasvati', '{fest}, day {n}', { fest: p.month === 6 ? 'Sharad Navaratri' : 'Chaitra Navaratri', n: t });
  }
  if (k === 11) return pick('vishnu', '{paksha} Ekadashi, Vishnu’s fast', { paksha });
  // Shivaratri is kept on the night the dark fourteenth holds at midnight
  const night = panchanga(day, 23.5);
  if (t === 29 || night.tithi === 29) return pick('shiva', night.month === 10 ? 'Maha Shivaratri' : 'Masik Shivaratri');
  if (k === 13) return pick('shiva', 'Pradosha, the twilight of Shiva');
  if (k === 4) return pick('ganesha', p.shukla ? 'Vinayaka Chaturthi' : 'Sankashti Chaturthi');
  if (t === 6) return pick('kartikeya', 'Skanda Shashthi');
  if (t === 15) return pick('chandra-deva', '{month} Purnima, the full moon', { month: p.monthName });
  if (t === 30) return pick('yama', 'Amavasya, the day of the ancestors');
  if (wd === 0) return pick('surya-deva', 'Ravivara, the Sun’s day');
  if (wd === 1) return pick('shiva', 'Somavara, Monday, kept for Shiva');
  // any other day: each devata in turn
  const n = Math.floor(new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime() / 86400000);
  return pick(ids.length ? ids[n % ids.length] : 'vishnu', '{paksha} {tithi} in {month}', { paksha, tithi: TITHIS[k - 1], month: p.monthName });
}
