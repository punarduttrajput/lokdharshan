// Sound for a walkable world: looping layers of ambience (river, birds, wind...) whose levels the world sets
// from where the yatri stands, and single sounds (a bell, a shankha, a chime). Files live in audio/ (CC0
// recordings from Freesound, credited on the About page). A world fetches only the loops its own mix uses, and only
// while Sound is on (turned on later, they are fetched then); a single sound is fetched the first time it is played.
// With Low data on (gfx.js) the loops are never fetched: only the short single sounds are heard.
// Browsers start audio only after a tap or key press: until then the sounds wait, then fade in.
import { lowData } from './gfx.js';

const KEY = 'lokdharshan.sound';
// the gestures a browser counts as the visitor's leave to start sound (Safari wants the touch's end or the click)
export const UNLOCK = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
export const soundOn = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };

// decoded once for the visit: an AudioBuffer plays in any AudioContext, so a world entered again (or the next one)
// decodes nothing twice. (A failure is not kept: the next world tries again.) Decoded in a context of its own, as
// cosmicSound.js does, so a world closing its context mid-decode never leaves the next one silent
const decoded = new Map(); // url -> Promise<AudioBuffer | null>
function decode(ctx, n) {
  const url = `audio/${n}.mp3`, OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!decoded.has(url)) decoded.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); })
    .then((a) => (OAC ? new OAC(1, 1, ctx.sampleRate).decodeAudioData(a) : ctx.decodeAudioData(a))).catch(() => { decoded.delete(url); return null; })); // a missing sound is simply silent
  return decoded.get(url);
}

export function createSound(loops) {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  const ctx = new AC(), master = ctx.createGain();
  master.gain.value = soundOn() ? 0.9 : 0; master.connect(ctx.destination);
  const buf = {}, failed = {}, L = {}, pending = [];
  let closed = false;
  const get = (n) => (buf[n] || failed[n] ? Promise.resolve(buf[n] || null) : decode(ctx, n).then((b) => { if (b) buf[n] = b; else failed[n] = true; return b; }));
  // each loop starts as soon as it has come, at the level the world last asked for. Nothing is fetched while Sound
  // is off (setOn(true) fetches them then), and with Low data on the loops are left out altogether.
  const asked = {}; let looped = false;
  const startLoops = () => {
    if (looped || closed || !soundOn() || lowData()) return; looped = true;
    loops.forEach((n) => get(n).then((b) => {
      if (closed || !b || L[n]) return;
      const g = ctx.createGain(); g.gain.value = asked[n] || 0; g.connect(master);
      const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(g); s.start(0, Math.random() * b.duration);
      L[n] = { g, want: asked[n] || 0 };
    }));
  };
  startLoops();
  const running = () => ctx.state === 'running';
  function flush() { if (running()) pending.splice(0).forEach(([n, v, o]) => start(n, v, o)); }
  const unlock = () => { if (ctx.state === 'suspended') ctx.resume().then(flush); };
  UNLOCK.forEach((ev) => addEventListener(ev, unlock));

  // one sound, optionally cut short with a fade (a long bell recording rings for a few seconds only)
  function start(n, v = 1, { rate = 1, dur = 0 } = {}) {
    if (closed || !buf[n] || !running()) return false;
    const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
    s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(master); s.start();
    if (dur) { g.gain.setTargetAtTime(0, t + dur - 1, 0.35); s.stop(t + dur + 1.5); }
    return true;
  }
  // played now; the first time, as soon as it has come (if that is within a second: a late chime is no chime)
  function play(n, v, o) {
    if (start(n, v, o)) return true;
    if (!buf[n] && !failed[n] && running() && soundOn()) { const at = ctx.currentTime; get(n).then(() => { if (ctx.currentTime - at < 1) start(n, v, o); }); }
    return false;
  }
  return {
    // set a loop's level (0..1); it glides there
    level(n, v) { asked[n] = v; const l = L[n]; if (!l || Math.abs(l.want - v) < 0.01) return; l.want = v; l.g.gain.setTargetAtTime(v, ctx.currentTime, 0.6); },
    play,
    // played as soon as it has come and the visitor's first tap lets sound begin
    soon(n, v, o) { if (!soundOn()) return; get(n).then(() => { if (!start(n, v, o) && buf[n]) pending.push([n, v, o]); }); },
    get on() { return soundOn(); },
    setOn(on) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* fine for this visit */ } master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.15); if (on) { unlock(); startLoops(); } },
    dispose() { closed = true; UNLOCK.forEach((ev) => removeEventListener(ev, unlock)); ctx.close().catch(() => {}); },
  };
}
