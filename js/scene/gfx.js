// The Graphics setting (title screen): Auto, Low or High, kept in localStorage.
//   High: everything, on any device.
//   Low:  fewer trees, grass and rocks, smaller shadow maps, and no shadows, no bloom, one pixel per pixel.
//   Auto: High on a computer, the lighter scenery on a phone; and a world that still cannot keep up once its
//         resolution is down to the screen's own gives up its shadows and bloom as it runs (see lokaWorld adapt()).
const KEY = 'lokdharshan.gfx';
export const gfxChoice = () => { try { const v = localStorage.getItem(KEY); return v === 'low' || v === 'high' ? v : 'auto'; } catch { return 'auto'; } };
export const setGfx = (v) => { try { localStorage.setItem(KEY, v); } catch { /* the choice lasts this visit */ } };
const small = () => matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700;
// lighter scenery: fewer models and smaller shadow maps
export const gfxLite = () => { const c = gfxChoice(); return c === 'low' || (c === 'auto' && small()); };
// the lowest: no shadows, no bloom, no extra pixels
export const gfxLow = () => gfxChoice() === 'low';
