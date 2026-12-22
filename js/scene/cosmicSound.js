// The sound of the Brahmanda, heard on the title screen and the free view of the egg: no new recordings, but
// the walks' own (audio/, CC0) changed into something vaster, and a drone made here.
//   a deep hum: the low drone slowed to half speed, its top rolled off
//   wind between the worlds: the wind loop, slowed and muffled
//   a tanpura-like drone on Sa and Pa (with the octave), breathing slowly, made with oscillators
//   now and then a singing bowl, pitched low and left to ring out in a long made reverb
// It follows the Sound setting (lokdharshan.sound), and like all sound in a browser it waits for a first
// tap or key press, then fades in.
import { soundOn, UNLOCK } from './sound.js';
import { lowData } from './gfx.js';

// Kept between visits to the title screen: the recordings, fetched and decoded once (in a context of their own, so
// closing a sound never cuts a decoding short), and the reverb, made once for the device's sample rate.
// Only one sound is alive at a time: a new one closes the last at once, even while it is still fading.
const DECODED = {};
let IR = null, live = null;
const decode = (name, ctx) => (DECODED[name] ??= fetch(`audio/${name}.mp3`).then((r) => r.arrayBuffer()).then((a) => {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  return OAC ? new OAC(1, 1, ctx.sampleRate).decodeAudioData(a) : ctx.decodeAudioData(a);
}).catch((err) => { delete DECODED[name]; throw err; }));
function impulse(ctx) {
  if (IR?.sampleRate === ctx.sampleRate) return IR;
  const len = ctx.sampleRate * 7, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  return (IR = ir);
}

export function createCosmicSound() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  live?.();
  const ctx = new AC(), master = ctx.createGain(), bus = ctx.createGain();
  master.gain.value = 0; master.connect(ctx.destination); bus.connect(master);
  let closed = false, began = false, shut = false;
  const LEVEL = 0.8;
  // stop everything to come, and let the context go (now, or after the fade)
  const quiet = () => { if (closed) return; closed = true; clearTimeout(bowlT); UNLOCK.forEach((ev) => removeEventListener(ev, unlock)); };
  const close = () => { quiet(); if (live === close) live = null; if (shut) return; shut = true; ctx.close().catch(() => {}); };
  live = close;

  // a long reverb, made from decaying noise: the space the bowls ring in
  const verb = ctx.createConvolver(), wet = ctx.createGain(); wet.gain.value = 0.55;
  verb.buffer = impulse(ctx);
  verb.connect(wet); wet.connect(bus);

  // the drone of Sa and Pa: three voices a little detuned, their loudness slowly breathing
  const SA = 65.4; // C2
  const pad = ctx.createGain(); pad.gain.value = 0; pad.connect(bus);
  const padTone = ctx.createBiquadFilter(); padTone.type = 'lowpass'; padTone.frequency.value = 700; padTone.Q.value = 0.4; padTone.connect(pad);
  const voices = [[SA, 0.5], [SA * 1.5, 0.28], [SA * 2, 0.32], [SA * 3, 0.08]].flatMap(([f, v]) => [-4, 4].map((det) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; g.gain.value = v * 0.14;
    o.connect(g); g.connect(padTone); return o; }));
  const breath = ctx.createOscillator(), depth = ctx.createGain(); breath.frequency.value = 0.07; depth.gain.value = 0.05; breath.connect(depth); depth.connect(pad.gain);
  // and the filter opens and closes slower still, like a cloud passing
  const sweep = ctx.createOscillator(), sweepD = ctx.createGain(); sweep.frequency.value = 0.023; sweepD.gain.value = 260; sweep.connect(sweepD); sweepD.connect(padTone.frequency);

  // recordings: the drone and wind as slow, dark loops; the bowl kept for its strikes
  const buf = {};
  const loop = (name, rate, cutoff, v) => {
    if (!buf[name]) return;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf[name]; s.loop = true; s.playbackRate.value = rate; f.type = 'lowpass'; f.frequency.value = cutoff; g.gain.value = v;
    s.connect(f); f.connect(g); g.connect(bus); g.connect(verb); s.start(0, Math.random() * buf[name].duration);
  };
  // (fetched only once sound is on, and never on Low data: the drone made here plays without them)
  let loaded = null, looped = false;
  const recordings = () => { if (closed || looped || lowData()) return;
    (loaded ??= Promise.all(['drone', 'wind', 'found'].map((n) => decode(n, ctx).then((b) => { buf[n] = b; }).catch(() => { /* a missing sound is simply silent */ }))))
      .then(() => { if (closed || looped) return; looped = true; loop('drone', 0.5, 520, 0.5); loop('wind', 0.6, 900, 0.22); setTimeout(() => bowl(0.26, 0.5), 2500); }); };

  // a singing bowl struck somewhere far off: low, soft, ringing into the reverb
  function bowl(v = 0.22, rate) {
    if (!buf.found || ctx.state !== 'running') return;
    const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner?.();
    s.buffer = buf.found; s.playbackRate.value = rate ?? [0.5, 0.5625, 0.667, 0.75][Math.floor(Math.random() * 4)]; g.gain.value = v;
    s.connect(g); if (p) { p.pan.value = Math.random() * 1.4 - 0.7; g.connect(p); p.connect(bus); p.connect(verb); } else { g.connect(bus); g.connect(verb); }
    s.start();
  }
  let bowlT = null;
  const nextBowl = () => { bowlT = setTimeout(() => { bowl(); nextBowl(); }, 14000 + Math.random() * 16000); };

  // everything starts together once the browser allows sound, and fades in over a few seconds
  function begin() {
    if (began || closed || ctx.state !== 'running') return; began = true;
    [...voices, breath, sweep].forEach((o) => o.start());
    pad.gain.setTargetAtTime(0.18, ctx.currentTime, 3);
    master.gain.setTargetAtTime(soundOn() ? LEVEL : 0, ctx.currentTime, 1.6);
    if (soundOn()) recordings(); nextBowl();
  }
  const unlock = () => { if (ctx.state === 'suspended') ctx.resume().then(begin); else begin(); };
  UNLOCK.forEach((ev) => addEventListener(ev, unlock));
  if (ctx.state === 'running') begin();

  return {
    get waiting() { return ctx.state !== 'running'; },
    // a soft high chime as the menu selection moves
    tick() { if (began && soundOn()) bowl(0.06, 2 + Math.random() * 0.2); },
    setOn(on) { master.gain.setTargetAtTime(on && began ? LEVEL : 0, ctx.currentTime, 0.4); if (on) { unlock(); if (began) recordings(); } },
    // fade out, then let go of everything
    dispose() {
      if (closed) return; quiet();
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.35);
      setTimeout(close, 1600);
    },
  };
}
