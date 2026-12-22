// The veil over a world while it loads: a spinner and how much has come, as a percentage. The models and textures
// all come through three.js's shared loading manager, so it counts them; the veil lifts once the world says it is
// ready and nothing is still on its way (or after a while regardless, so a slow file never keeps the player out).
import * as THREE from 'three';

const M = THREE.DefaultLoadingManager;
let base = { loaded: 0, total: 0 }, now = { loaded: 0, total: 0 }, busy = false, quiet = 0;
const listeners = new Set();
const tell = () => listeners.forEach((f) => f());
// (the manager's counts run on across worlds; each veil counts from where they stood when it went up)
M.onStart = (url, loaded, total) => { busy = true; quiet = 0; now = { loaded, total }; tell(); };
M.onProgress = (url, loaded, total) => { now = { loaded, total }; tell(); };
M.onLoad = () => { busy = false; quiet = performance.now(); now = { loaded: M.itemsLoaded ?? now.loaded, total: M.itemsTotal ?? now.total }; tell(); };
M.onError = () => tell();

// el: the .world-loading veil. Returns { ready(), done }: call ready() when the world has been built; done resolves
// when the veil has lifted. The percentage counts files, eased so it climbs smoothly instead of jumping.
export function veil(el, { cap = 25000, onLift } = {}) {
  if (!el) return { ready() {}, done: Promise.resolve() };
  el._veil?.stop(); // (a world begun again replaces the veil before it)
  el.classList.remove('done');
  base = { loaded: now.loaded, total: now.loaded === now.total ? now.total : now.loaded };
  let pct = el.querySelector('.load-pct');
  if (!pct) { pct = document.createElement('span'); pct.className = 'load-pct'; pct.setAttribute('aria-live', 'off'); el.querySelector('.spin')?.after(pct); }
  let shown = 0, built = false, builtAt = 0, still = 400, lifted = false, raf = 0, resolve;
  const done = new Promise((r) => { resolve = r; });
  const started = performance.now();
  const target = () => {
    const total = now.total - base.total, loaded = now.loaded - base.loaded;
    // the world's own building is the last tenth
    const files = total > 0 ? loaded / total : (built ? 1 : 0.2);
    return Math.min(1, files * 0.9 + (built ? 0.1 : 0));
  };
  const lift = () => {
    if (lifted) return; lifted = true; cancelAnimationFrame(raf); listeners.delete(check);
    pct.textContent = '100%'; el.classList.add('done'); onLift?.(); resolve();
  };
  // (a file asked for just after the world is built starts a moment later, so the veil waits for a short quiet; a
  // shorter one for a world that has itself waited to settle: its statues come one after another for ten seconds more,
  // never 400 ms apart, and held the veil to its cap)
  const check = () => { const t = performance.now(); if (built && ((!busy && t - Math.max(quiet, builtAt) > still) || t - started > cap)) lift(); };
  const tick = () => {
    if (lifted) return;
    if (!el.isConnected) { lifted = true; listeners.delete(check); return; } // (the page was left)
    // (more files may be asked for as it goes; the number only ever climbs, more slowly while it waits for them)
    const goal = target(); if (goal > shown) { shown += (goal - shown) * 0.12; if (goal - shown < 0.004) shown = goal; } else shown = Math.min(0.97, shown + 0.0008);
    pct.textContent = `${Math.floor(shown * 100)}%`;
    check(); raf = requestAnimationFrame(tick);
  };
  el._veil = { stop() { lifted = true; cancelAnimationFrame(raf); listeners.delete(check); } };
  listeners.add(check); tick();
  return { ready(settled = false) { if (!built) { built = true; builtAt = performance.now(); if (settled) still = 60; } }, done };
}
