// Sound for a walkable world: looping layers of ambience (river, birds, wind...) whose levels the world sets
// from where the yatri stands, and single sounds (a bell, a shankha, a chime). Files live in audio/ (CC0
// recordings from Freesound, credited on the About page) and load only when a world is entered.
// Browsers start audio only after a tap or key press: until then the sounds wait, then fade in.
const KEY = 'lokdharshan.sound';
export const soundOn = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };

export function createSound(names, loops) {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  const ctx = new AC(), master = ctx.createGain();
  master.gain.value = soundOn() ? 0.9 : 0; master.connect(ctx.destination);
  const buf = {}, L = {}, pending = [];
  let closed = false;
  Promise.all(names.map((n) => fetch(`audio/${n}.mp3`).then((r) => r.arrayBuffer()).then((a) => ctx.decodeAudioData(a)).then((b) => { buf[n] = b; }).catch(() => { /* a missing sound is simply silent */ })))
    .then(() => {
      if (closed) return;
      loops.forEach((n) => {
        if (!buf[n]) return;
        const g = ctx.createGain(); g.gain.value = 0; g.connect(master);
        const s = ctx.createBufferSource(); s.buffer = buf[n]; s.loop = true; s.connect(g); s.start(0, Math.random() * buf[n].duration);
        L[n] = { g, want: 0 };
      });
      flush();
    });
  const running = () => ctx.state === 'running';
  function flush() { if (running()) pending.splice(0).forEach(([n, v, o]) => play(n, v, o)); }
  const unlock = () => { if (ctx.state === 'suspended') ctx.resume().then(flush); };
  addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);

  // one sound, optionally cut short with a fade (a long bell recording rings for a few seconds only)
  function play(n, v = 1, { rate = 1, dur = 0 } = {}) {
    if (!buf[n] || !running()) return false;
    const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
    s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(master); s.start();
    if (dur) { g.gain.setTargetAtTime(0, t + dur - 1, 0.35); s.stop(t + dur + 1.5); }
    return true;
  }
  return {
    // set a loop's level (0..1); it glides there
    level(n, v) { const l = L[n]; if (!l || Math.abs(l.want - v) < 0.01) return; l.want = v; l.g.gain.setTargetAtTime(v, ctx.currentTime, 0.6); },
    play,
    // played now, or as soon as the visitor's first tap lets sound begin
    soon(n, v, o) { if (!play(n, v, o)) pending.push([n, v, o]); },
    get on() { return soundOn(); },
    setOn(on) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* fine for this visit */ } master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.15); if (on) unlock(); },
    dispose() { closed = true; removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); ctx.close().catch(() => {}); },
  };
}
