// The Graphics setting (title screen): Auto, Low or High, kept in localStorage.
//   High: everything, on any device.
//   Low:  fewer trees, grass and rocks, smaller shadow maps, and no shadows, no bloom, one pixel per pixel.
//   Auto: High on a computer, the lighter scenery on a phone; and a world that still cannot keep up once its
//         resolution is down to the screen's own gives up its shadows and bloom as it runs (see lokaWorld adapt()).
const KEY = 'lokdharshan.gfx';
export const gfxChoice = () => { try { const v = localStorage.getItem(KEY); return v === 'low' || v === 'high' ? v : 'auto'; } catch { return 'auto'; } };
export const setGfx = (v) => { try { localStorage.setItem(KEY, v); localStorage.removeItem(FIT); } catch { /* the choice lasts this visit */ } };
// What this device was found to manage in a world (lokaWorld adapt()): its pixel ratio, and whether the water's mirror,
// the shadows and the bloom had to go. Kept for a week, so the next visit begins there instead of finding it again in
// front of the player. It holds for the same screen, and a window no more than a third larger
const FIT = 'lokdharshan.gfx.fit', WEEK = 7 * 864e5;
const fits = () => { try { return JSON.parse(localStorage.getItem(FIT)) || {}; } catch { return {}; } };
export function fitFor(world, area) {
  const f = fits()[world]; if (!f || f.choice !== gfxChoice() || f.dpr !== devicePixelRatio || Date.now() - f.at > WEEK || area > f.area * 1.34) return null; return f;
}
export function saveFit(world, area, f) { try { localStorage.setItem(FIT, JSON.stringify({ ...fits(), [world]: { ...f, area, choice: gfxChoice(), dpr: devicePixelRatio, at: Date.now() } })); } catch { /* found again next time */ } }
const small = () => matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700;
// The Low data setting (title screen), for slow or metered connections: the walks' ambient sound loops are not
// fetched (sound.js) and the scenery is the lighter one. Until chosen it follows the browser's Data Saver.
const DATA_KEY = 'lokdharshan.lowdata';
export const lowData = () => {
  try { const v = localStorage.getItem(DATA_KEY); if (v === '1' || v === '0') return v === '1'; } catch { /* no storage: ask the browser */ }
  return !!navigator.connection?.saveData;
};
export const setLowData = (on) => { try { localStorage.setItem(DATA_KEY, on ? '1' : '0'); } catch { /* the choice lasts this visit */ } };
// lighter scenery: fewer models and smaller shadow maps
export const gfxLite = () => { const c = gfxChoice(); return lowData() || c === 'low' || (c === 'auto' && small()); };
// the lowest: no shadows, no bloom, no extra pixels
export const gfxLow = () => gfxChoice() === 'low';
// a phone (or any touch screen): the battery and the heat matter more than the last few pixels
export const gfxPhone = small;
// the pixels drawn per screen pixel: one on Low; at most 1.5 on a phone (its screen is dense enough that 2 is hardly
// seen, and costs nearly twice the pixels); at most 2 elsewhere
export const gfxPR = () => (gfxLow() ? 1 : Math.min(devicePixelRatio || 1, small() ? 1.5 : 2));
// Frames to draw. A phone draws at most 60 a second (a 120 Hz screen would otherwise draw twice that, and run hot for
// no visible gain), and a scene where nothing is moving at most 30. gate(now, still) is called on every animation
// frame with its timestamp (ms) and says whether to draw this one; the time owed is carried, so a 90 Hz screen still
// averages 60, and a long pause is not caught up.
export function frameGate() {
  const cap = small() ? 1000 / 60 : 0; let last = -1e9;
  return (now, still = false) => {
    const gap = still ? 1000 / 30 : cap;
    if (now - last < gap - 3) return false;
    last = now - last > gap * 2 ? now : last + gap;
    return true;
  };
}
