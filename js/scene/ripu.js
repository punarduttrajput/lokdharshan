// The six inner enemies (shad-ripu) as figures of smoke that wait between the places of a walkable world.
// Each is met when the yatri comes near and is dissolved by its own antidote, never fought: it turns to
// golden light and the virtue is recorded (see js/data/ripus.js for the texts behind each one).
// Built here from particles: a dark smoke body with a coloured ember aura, glowing eyes and a smoky tail on which
// the figure hovers. Kama alone has a body of its own (js/scene/kamaFigure.js, an animated model): once it has
// loaded it stands in for the smoke and the eyes, inside the same embers, aura and shadow.
import * as THREE from 'three';
import { ripuById } from '../data/ripus.js';
import { loadKama, makeKama } from './kamaFigure.js';
import { ICON } from './icons.js';
import { SHADER_OUT } from './post.js';
import { t, t as tr } from '../i18n/index.js'; // tr: inside update(), where t is the clock

const C = (h) => new THREE.Color(h);
const GOLD = C('#ffd77a'), MOHA_FOG = C('#8e86a6');
const ACTION = { kama: null, krodha: 'Forbear', lobha: 'Give away', moha: 'Raise lamp', mada: 'Bow', matsarya: 'Bless' };
const ACT_ICON = { krodha: 'forbear', lobha: 'give', moha: 'lamp', mada: 'bow', matsarya: 'bless' };
const HOLD = { krodha: true, moha: true }; // these are held, the others tapped

// ---- the figure: points sampled inside a smoke body (head, chest, arms, a tail that tapers to the ground) ----
export function inside(x, y, z, kind) {
  const e = (cx, cy, cz, rx, ry, rz) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 < 1;
  const cap = (ax, ay, az, bx, by, bz, r) => { const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az;
    const h = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz))); return Math.hypot(px - dx * h, py - dy * h, pz - dz * h) < r; };
  if (e(0, 5.0, 0, 0.62, 0.68, 0.6)) return true; // head
  if (e(0, 3.75, 0, 1.08, 1.2, 0.72)) return true; // chest
  if (cap(0.85, 4.3, 0, 1.95, 3.0, 0.55, 0.3) || cap(-0.85, 4.3, 0, -1.95, 3.0, 0.55, 0.3)) return true; // arms
  if (y > 0.15 && y < 2.9) { const k = (y - 0.15) / 2.75, r = 0.18 + k * 0.85; if (Math.hypot(x - Math.sin(y * 1.6) * 0.25 * (1 - k), z) < r) return true; } // tail
  if (kind === 'krodha' && (cap(0.35, 5.45, 0, 0.75, 6.3, 0.1, 0.13) || cap(-0.35, 5.45, 0, -0.75, 6.3, 0.1, 0.13))) return true; // horns of flame
  if (kind === 'mada' && y > 5.55 && y < 6.15 && Math.abs(Math.hypot(x, z) - 0.48) < 0.12) return true; // a crown
  if (kind === 'kama' && cap(0, 4.6, 0.55, 0, 3.4, 0.75, 0.1)) return true; // a hanging garland
  // the monsters of the life game (js/life/monsters.js): a rakshasa's curved horns and tusks, a bhuta's long arms
  if ((kind === 'rakshasa' || kind === 'baka') && (cap(0.4, 5.45, 0, 1.05, 6.1, -0.2, 0.15) || cap(-0.4, 5.45, 0, -1.05, 6.1, -0.2, 0.15) || cap(0.22, 4.75, 0.5, 0.3, 4.35, 0.78, 0.07) || cap(-0.22, 4.75, 0.5, -0.3, 4.35, 0.78, 0.07))) return true;
  if (kind === 'bhuta' && (cap(1.9, 3.0, 0.55, 2.2, 1.6, 0.8, 0.22) || cap(-1.9, 3.0, 0.55, -2.2, 1.6, 0.8, 0.22))) return true;
  // Phase D: a vetala's wings, folded like a bat's that hangs from the trees; a yaksha's tall crown and round belly
  if (kind === 'vetala' && z < 0 && Math.abs(x) > 0.9 && Math.abs(x) < 2.15 && y > 2.2 && y < 5.8 - Math.abs(x) * 0.55 && Math.abs(z + 0.45) < 0.12) return true;
  if (kind === 'yaksha' && ((y > 5.5 && y < 6.35 && Math.hypot(x, z) < 0.42 - (y - 5.5) * 0.3) || e(0, 3.2, 0.25, 1.15, 0.9, 0.85))) return true;
  return false;
}
export function sample(n, kind) {
  const pos = new Float32Array(n * 3), seed = new Float32Array(n); let k = 0, guard = 0;
  while (k < n && guard++ < n * 60) {
    const x = (Math.random() - 0.5) * 4.4, y = Math.random() * 6.4, z = (Math.random() - 0.5) * 2;
    if (!inside(x, y, z, kind)) continue;
    pos.set([x, y, z], k * 3); seed[k] = Math.random(); k++;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3.2, 0), 5);
  return g;
}
export const VERT = `uniform float uTime, uDiss, uPx, uS, uSize, uOut; attribute float aSeed; varying float vSeed, vA;
  void main(){
    vec3 p = position; float s = aSeed * 6.2831;
    // embers drift just outside the body and rise as sparks
    vec3 rc = p - vec3(0., 3.6, 0.); p += normalize(vec3(rc.x, 0., rc.z) + vec3(1e-3)) * uOut * (.4 + .6 * sin(uTime * .8 + s));
    p.y += uOut * fract(aSeed * 3.7 + uTime * .35) * 1.4;
    p.x += sin(uTime * 1.3 + s + p.y * 1.7) * .12; p.z += cos(uTime * 1.1 + s * 1.3 + p.y * 1.3) * .12;
    // the tail is smoke rising from the ground and joining the body
    if (position.y < 2.8) { float k = fract(aSeed * 7.31 + uTime * .22); p.y = mix(.12, 2.8, k); float r = .18 + k * .85;
      vec2 d = position.xz; float l = length(d); if (l > r) d *= r / l; p.xz = d + vec2(sin(uTime * 1.7 + k * 9.) * .28 * (1. - k), 0.); }
    // dissolving: the smoke lifts and scatters
    vec3 out_ = p - vec3(0., 3.4, 0.); p += normalize(out_ + vec3(1e-3)) * uDiss * (1.5 + aSeed * 4.5) + vec3(0., uDiss * uDiss * (3. + 7. * aSeed), 0.);
    vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uS * uPx * (.7 + aSeed * .6) / -mv.z;
    vSeed = aSeed; vA = 1.;
  }`;
export const SMOKE_FRAG = `uniform vec3 uColor; uniform float uDiss, uAlpha; varying float vSeed;
  void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .05, d);
    vec3 c = mix(vec3(.02, .015, .03), uColor * .3, .15 + .35 * vSeed * vSeed);
    gl_FragColor = vec4(c, a * .62 * uAlpha * (1. - uDiss));${SHADER_OUT}}`;
export const EMBER_FRAG = `uniform vec3 uColor, uGold; uniform float uDiss, uAlpha, uTime, uFlash; varying float vSeed;
  void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d);
    float fl = .55 + .45 * sin(uTime * (3. + vSeed * 5.) + vSeed * 40.);
    vec3 c = mix(uColor, uGold, clamp(uDiss * 1.6 + uFlash, 0., 1.));
    gl_FragColor = vec4(c * fl * (1. + uDiss * 1.5), a * uAlpha * (1. - smoothstep(.6, 1., uDiss)));${SHADER_OUT}}`;

export function createRipus({ scene, own, time, renderer, camera, glowTex, ids, places, ground, walkable, Y, lamp, container, onOvercome, onEncounter, onYield, sfx = () => {} }) {
  const px = { value: 1 };
  const geos = {};
  const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return own(new THREE.CanvasTexture(c)); })();

  function figure(def) {
    geos[def.id] ??= { smoke: own(sample(2600, def.id)), ember: own(sample(260, def.id)) };
    const U = { uTime: time, uPx: px, uS: { value: 1 }, uDiss: { value: 0 }, uAlpha: { value: 1 }, uFlash: { value: 0 }, uColor: { value: C(def.color) }, uGold: { value: GOLD } };
    const group = new THREE.Group();
    const smoke = new THREE.Points(geos[def.id].smoke, own(new THREE.ShaderMaterial({ uniforms: { ...U, uSize: { value: 0.8 }, uOut: { value: 0 } }, vertexShader: VERT, fragmentShader: SMOKE_FRAG, transparent: true, depthWrite: false })));
    const ember = new THREE.Points(geos[def.id].ember, own(new THREE.ShaderMaterial({ uniforms: { ...U, uSize: { value: 0.16 }, uOut: { value: 0.45 } }, vertexShader: VERT, fragmentShader: EMBER_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    smoke.frustumCulled = ember.frustumCulled = false; smoke.renderOrder = 2; ember.renderOrder = 3;
    group.add(smoke, ember);
    const eyes = [-0.24, 0.24].map((x) => { const s = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glowTex, color: C(def.color).lerp(C('#ffffff'), 0.35), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
      s.scale.setScalar(0.55); s.position.set(x, 5.08, 0.52); group.add(s); return s; });
    const aura = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glowTex, color: C(def.color), transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false })));
    aura.scale.set(7, 8.5, 1); aura.position.y = 3.6; group.add(aura);
    const shadow = new THREE.Mesh(own(new THREE.PlaneGeometry(4.5, 4.5)), own(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.06; group.add(shadow);
    scene.add(group);
    const fig = { group, U, eyes, aura, shadow, body: null };
    // desire takes a form: the model replaces the smoke body when it arrives (if it never does, the smoke stays)
    if (def.id === 'kama') loadKama().then((S) => {
      if (disposed) return;
      fig.body = makeKama(S); group.add(fig.body.object);
      smoke.visible = false; eyes.forEach((e) => { e.visible = false; });
    }).catch((e) => console.warn('kama model', e));
    return fig;
  }
  let disposed = false;

  // ---- the enemies, each waiting at its place ----
  const R = ids.map((id, i) => {
    const def = ripuById(id), f = figure(def), [hx, hz] = places[i];
    const d = { id, def, f, home: new THREE.Vector3(hx, ground(hx, hz), hz), pos: new THREE.Vector3(hx, ground(hx, hz), hz), state: 'idle', prog: 0, scale: 1, t0: 0, extra: {} };
    f.group.position.copy(d.pos);
    return d;
  });

  // ---- the encounter panel: name, what to do, progress, and the one action ----
  const hud = document.createElement('div'); hud.className = 'ripu-hud'; hud.setAttribute('role', 'status'); hud.hidden = true;
  hud.innerHTML = `<div class="rh-top"><span class="rh-dot"></span><b class="rh-name"></b> <span class="sa rh-sa"></span><small class="rh-mean"></small></div>
    <p class="rh-how"></p><div class="rh-row"><div class="rh-bar"><i></i></div><span class="rh-note"></span><button class="btn gold rh-act" type="button"></button></div>`;
  container.appendChild(hud);
  const $ = (s) => hud.querySelector(s), bar = $('.rh-bar i'), note = $('.rh-note'), act = $('.rh-act');
  // the bar and the note are set every frame of an encounter: written only when they change
  let barW = '';
  const setBar = (p) => { const w = `${Math.round(Math.max(0, p) * 10) / 10}%`; if (w !== barW) { barW = w; bar.style.width = w; } };
  const setNote = (s) => { if (note.textContent !== s) note.textContent = s; };
  let held = false, pressed = false;
  const down = () => { if (!held) pressed = true; held = true; act.classList.add('on'); }, up = () => { held = false; act.classList.remove('on'); };
  // a pointer presses and holds; a click that no pointer or Space began (Enter on the focused button, a screen
  // reader's activation) is a short press of its own, so a pointer's own click does not press twice
  let lastInput = -1e9;
  act.addEventListener('pointerdown', (e) => { e.preventDefault(); lastInput = performance.now(); down(); }); act.addEventListener('pointerup', () => { lastInput = performance.now(); up(); }); act.addEventListener('pointerleave', up); act.addEventListener('pointercancel', up);
  act.addEventListener('click', () => { if (!active || performance.now() - lastInput < 800) return; down(); setTimeout(up, 220); });
  const onKey = (e) => {
    if (e.key !== ' ' || /input|textarea|select/i.test(document.activeElement?.tagName)) return;
    if (!active) return; e.preventDefault(); lastInput = performance.now();
    if (e.type === 'keydown') { if (!e.repeat) down(); } else up();
  };
  addEventListener('keydown', onKey); addEventListener('keyup', onKey);

  let active = null;
  const fog = scene.fog, fog0 = fog ? { d: fog.density, c: fog.color.clone() } : null;
  // the hour of the day (js/life/daynight.js) may grade the fog: these lerps then aim for its colour, not the built one
  if (fog) { scene.userData.fogBase = fog0.c; scene.userData.ripuFog = true; }
  const lamp0 = lamp ? { o: lamp.material.opacity, s: lamp.scale.x } : null;

  function show(d) {
    $('.rh-name').textContent = d.def.name; $('.rh-sa').textContent = d.def.sa; $('.rh-mean').textContent = t(d.def.meaning);
    $('.rh-how').textContent = t(d.def.how); hud.style.setProperty('--rc', d.def.color);
    // the one action, as a round icon: its name is the label (and the tooltip, with the key)
    const label = ACTION[d.id] ? t(ACTION[d.id]) + (HOLD[d.id] ? t(' (hold)') : '') : '';
    act.style.display = ACTION[d.id] ? '' : 'none'; act.innerHTML = ACTION[d.id] ? `${ICON[ACT_ICON[d.id]]}<kbd>Space</kbd>` : '';
    act.setAttribute('aria-label', label); act.title = label ? `${label} · Space` : ''; setNote(''); delete note.dataset.given; setBar(0);
    hud.hidden = false; requestAnimationFrame(() => hud.classList.add('in'));
  }
  function hide() { hud.classList.remove('in'); setTimeout(() => { if (!active) hud.hidden = true; }, 350); }

  // ---- helpers on the yatri ----
  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  function nudge(dx, dz) { const x = Y.pos.x + dx, z = Y.pos.z + dz; if (walkable(x, z)) { Y.pos.x = x; Y.pos.z = z; } }
  // thrown back from the figure; where the ground behind is blocked (water, rock), aside instead
  function pushBack(d, by) {
    const a0 = Math.atan2(Y.pos.x - d.pos.x, Y.pos.z - d.pos.z);
    for (let k = 0; k < 8; k++) for (const da of [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1]) {
      const x = Y.pos.x + Math.sin(a0 + da) * by / 8, z = Y.pos.z + Math.cos(a0 + da) * by / 8;
      if (walkable(x, z)) { Y.pos.x = x; Y.pos.z = z; break; }
    }
    Y.speed = 0;
  }
  // the demon floats toward a point, keeping to walkable ground
  function glide(d, tx, tz, speed, dt) {
    const dx = tx - d.pos.x, dz = tz - d.pos.z, l = Math.hypot(dx, dz); if (l < 0.05) return;
    const s = Math.min(l, speed * dt), nx = d.pos.x + (dx / l) * s, nz = d.pos.z + (dz / l) * s;
    if (walkable(nx, nz)) { d.pos.x = nx; d.pos.z = nz; }
  }
  // a point at a distance from the yatri, on the side the demon is already on
  function keepAt(d, dist, speed, dt) {
    let dx = d.pos.x - Y.pos.x, dz = d.pos.z - Y.pos.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    glide(d, Y.pos.x + dx * dist, Y.pos.z + dz * dist, speed, dt);
  }
  const BASE = 1.25, RADIUS = 2.8; // figure size; the body's solid core: the yatri cannot walk through a demon

  // ---- each enemy's own way ----
  const begin = {
    kama(d) { d.prog = 0; },
    krodha(d) { d.prog = 0; d.extra = { phase: 'near', t: 0, hits: 0 }; },
    lobha(d) { d.extra.carry = 0; const coins = d.extra.coins ??= makeCoins(); coins.visible = true; scatter(d); },
    moha(d) {
      // three false forms around the yatri; the real one is one of four, at random
      d.extra.reveal = 0; d.extra.shown = false;
      d.extra.decoys ??= [0, 1, 2].map(() => figure(d.def));
      const a0 = Math.atan2(d.pos.x - Y.pos.x, d.pos.z - Y.pos.z), spots = [0, 1, 2, 3].map((k) => a0 + (k - 1.5) * 0.75);
      spots.sort(() => Math.random() - 0.5);
      const at = (a) => [Y.pos.x + Math.sin(a) * 11, Y.pos.z + Math.cos(a) * 11];
      let [x, z] = at(spots[0]); if (walkable(x, z)) { d.pos.x = x; d.pos.z = z; }
      d.extra.decoys.forEach((f, k) => { const [x2, z2] = at(spots[k + 1]); f.group.visible = true; f.U.uAlpha.value = 1; f.U.uDiss.value = 0; f.group.scale.setScalar(BASE); f.U.uS.value = BASE; f.group.position.set(x2, ground(x2, z2), z2); f.pos = f.group.position; });
    },
    mada(d) { d.extra = { level: 3, cool: 0 }; },
    matsarya(d) { d.extra = { blessed: 0, dart: 0 }; },
  };
  // gold scattered between the yatri and the figure
  function scatter(d) {
    d.extra.left = [];
    const dx = d.pos.x - Y.pos.x, dz = d.pos.z - Y.pos.z, l = Math.hypot(dx, dz) || 1;
    for (let k = 0; k < 26; k++) {
      const along = 0.2 + Math.random() * 0.7, side = (Math.random() - 0.5) * 9;
      const x = Y.pos.x + dx * along + (-dz / l) * side, z = Y.pos.z + dz * along + (dx / l) * side;
      d.extra.left.push([x, ground(x, z) + 0.25, z, Math.random() * 6]);
    }
  }
  function makeCoins() {
    const m = new THREE.InstancedMesh(own(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 14)), own(new THREE.MeshStandardMaterial({ color: C('#f2c14e'), metalness: 1, roughness: 0.28, emissive: C('#6a4300'), emissiveIntensity: 0.6 })), 26);
    m.frustumCulled = false; scene.add(m); return m;
  }
  const tmp = new THREE.Object3D();

  const step = {
    // desire pulls; letting go of every key lets it fade, reaching for it starts over
    kama(d, dt, moving) {
      keepAt(d, 7, moving ? 5 : 0.0, dt);
      const dist = flat(d.pos, Y.pos);
      if (dist > 3.8) { const l = dist || 1; nudge(((d.pos.x - Y.pos.x) / l) * 0.6 * dt, ((d.pos.z - Y.pos.z) / l) * 0.6 * dt); }
      if (moving || held) d.prog = Math.max(0, d.prog - dt * 0.5); else d.prog += dt / 4.5;
      d.f.aura.material.opacity = 0.28 + 0.25 * Math.sin(time.value * 4);
      setBar(Math.min(100, d.prog * 100)); setNote(moving ? t('It grows as you reach for it') : t('Be still…'));
      return d.prog >= 1;
    },
    // anger charges; standing firm (holding) absorbs the charge, being caught unguarded throws you back
    krodha(d, dt, moving) {
      const x = d.extra; x.t += dt;
      if (x.phase === 'near') { keepAt(d, 8, 6, dt); if (x.t > 1.4) { x.phase = 'wind'; x.t = 0; } }
      else if (x.phase === 'wind') { d.f.U.uFlash.value = 0; d.f.aura.material.opacity = 0.3 + x.t * 0.5; d.scale = 1 + x.t * 0.15; if (x.t > 0.9) { x.phase = 'charge'; x.t = 0; } }
      else if (x.phase === 'charge') {
        glide(d, Y.pos.x, Y.pos.z, 20, dt);
        if (flat(d.pos, Y.pos) < RADIUS + 0.9 || x.t > 1.2) {
          if (held) { x.hits++; d.scale = 1 - x.hits * 0.18; note.textContent = t('Its fire weakens'); }
          else { x.hits = Math.max(0, x.hits - 1); pushBack(d, 4.5); d.scale = 1.1; note.textContent = t('Struck: stand firm next time'); onYield?.(d.id); }
          d.f.aura.material.opacity = 0.28; x.phase = 'back'; x.t = 0;
        }
      } else if (x.phase === 'back') { keepAt(d, 9, 9, dt); if (x.t > 0.8) { x.phase = 'near'; x.t = 0; d.scale = Math.max(0.5, 1 - x.hits * 0.18); } }
      setBar((x.hits / 3) * 100);
      return x.hits >= 3;
    },
    // greed scatters gold; each coin taken slows the yatri; reach the figure carrying nothing
    lobha(d, dt) {
      const x = d.extra;
      // giving the gold away lightens the yatri; greed draws back and throws it on the path again
      if (pressed && x.carry) {
        x.carry = 0; note.textContent = t('Given away. You walk lighter'); note.dataset.given = '1';
        const a = Math.atan2(d.pos.x - Y.pos.x, d.pos.z - Y.pos.z); glide(d, Y.pos.x + Math.sin(a) * 13, Y.pos.z + Math.cos(a) * 13, 100, 1); scatter(d);
      }
      x.left = x.left.filter(([cx, , cz]) => { if (Math.hypot(Y.pos.x - cx, Y.pos.z - cz) < 1.1) { x.carry++; sfx('coin', 0.55, { rate: 0.9 + Math.random() * 0.25 }); return false; } return true; });
      x.left.forEach(([cx, cy, cz, sp], k) => { tmp.position.set(cx, cy + Math.sin(time.value * 2 + sp) * 0.08, cz); tmp.rotation.set(Math.PI / 2, 0, time.value * 2 + sp); tmp.scale.setScalar(1); tmp.updateMatrix(); x.coins.setMatrixAt(k, tmp.matrix); });
      for (let k = x.left.length; k < 26; k++) { tmp.scale.setScalar(0); tmp.updateMatrix(); x.coins.setMatrixAt(k, tmp.matrix); }
      x.coins.instanceMatrix.needsUpdate = true;
      d.scale = 1 + x.carry * 0.05;
      setBar(Math.max(0, 100 - x.carry * 12));
      if (x.carry) setNote(t('Carrying {n} gold: heavier with each', { n: x.carry }));
      else if (!note.dataset.given) setNote(t('Carrying nothing'));
      if (flat(d.pos, Y.pos) < RADIUS + 1.4) { if (!x.carry) return true; note.textContent = t('It will not let go while you hold its gold'); }
      return false;
    },
    // delusion: false forms in a fog; the raised lamp shows which one is real
    moha(d, dt, moving) {
      const x = d.extra;
      if (!x.shown) {
        if (held) { x.reveal += dt / 2; lampRaise = 1; } else x.reveal = Math.max(0, x.reveal - dt * 0.4);
        if (x.reveal >= 1) { x.shown = true; note.textContent = t('Now walk to the form that remains'); }
        else setNote(held ? t('The lamp burns brighter…') : t('Which one is real?'));
        // walking into a false form: it bursts, and the fog thickens for a moment
        x.decoys.forEach((f) => { if (f.group.visible && Math.hypot(Y.pos.x - f.pos.x, Y.pos.z - f.pos.z) < RADIUS + 1.2) { x.reveal = 0; pushBack({ pos: f.pos }, 3); note.textContent = t('A false form. Raise the lamp'); onYield?.(d.id); } });
      }
      x.decoys.forEach((f) => { f.U.uAlpha.value = x.shown ? Math.max(0, f.U.uAlpha.value - dt * 1.5) : 1; f.group.visible = f.U.uAlpha.value > 0.01; });
      setBar(Math.min(100, x.reveal * 100));
      return x.shown && flat(d.pos, Y.pos) < RADIUS + 1.5;
    },
    // pride: pushing makes it grow; three bows bring it down
    mada(d, dt, moving) {
      const x = d.extra; x.cool -= dt;
      keepAt(d, 6.5, 2, dt);
      if (pressed && Y.speed < 1.5 && flat(d.pos, Y.pos) < 12) { x.level--; bowT = 0.9; note.textContent = x.level ? t('It shrinks a little') : t('It bows in return'); }
      const into = (Math.sin(Y.heading) * (d.pos.x - Y.pos.x) + Math.cos(Y.heading) * (d.pos.z - Y.pos.z)) / (flat(d.pos, Y.pos) || 1) > 0.4;
      if (moving && into && flat(d.pos, Y.pos) < RADIUS * d.scale + 1.2 && x.cool < 0) { x.level = Math.min(3, x.level + 1); x.cool = 1; pushBack(d, 3); note.textContent = t('Pushing, it only grows'); onYield?.(d.id); }
      d.scale += ((0.55 + x.level * 0.5) - d.scale) * Math.min(1, dt * 4);
      setBar(((3 - x.level) / 3) * 100);
      return x.level <= 0;
    },
    // envy: a shadow that keeps away and drinks the lamp's light; three blessings from close by
    matsarya(d, dt) {
      const x = d.extra, dist = flat(d.pos, Y.pos); x.dart -= dt;
      lampDim = 0.35;
      if (dist < 9) keepAt(d, 10, 4.2, dt); else keepAt(d, 9, 3, dt);
      if (pressed) {
        if (dist < 7.5) { x.blessed++; d.f.U.uFlash.value = 1; note.textContent = x.blessed < 3 ? t('Some of the shadow turns to light') : ''; const a = Math.random() * 6.28; glide(d, d.pos.x + Math.sin(a) * 6, d.pos.z + Math.cos(a) * 6, 100, 1); }
        else note.textContent = t('Too far: go closer');
      }
      d.f.U.uFlash.value = Math.max(x.blessed / 4, d.f.U.uFlash.value - dt);
      setBar((x.blessed / 3) * 100);
      return x.blessed >= 3;
    },
  };
  function end(d, won) {
    if (d.id === 'lobha' && d.extra.coins) d.extra.coins.visible = false;
    if (d.id === 'moha') d.extra.decoys?.forEach((f) => { f.group.visible = false; });
    if (won) { d.state = 'gone'; d.t0 = now; sfx('dissolve', 0.8); onOvercome?.(d.id); }
    else { d.state = 'idle'; d.scale = 1; d.f.U.uFlash.value = 0; d.f.aura.material.opacity = 0.28; }
    active = null; held = false; act.classList.remove('on'); hide(); onEncounter?.(null);
  }

  let lampRaise = 0, lampDim = 1, bowT = 0, now = 0;
  const dbs = new THREE.Vector2(); // (the drawing buffer's size, read each frame)
  const ACT_R = 24, LEAVE_R = 46;
  return {
    get active() { return active?.id || null; },
    list: R,
    // how far the nearest enemy still waiting is (for its drone)
    get near() { let m = 1e9; R.forEach((d) => { if (d.state !== 'gone') m = Math.min(m, flat(d.pos, Y.pos)); }); return m; },
    // movement before the step: greed weighs, standing firm holds still
    get speedMul() {
      if (!active) return 1;
      if (active.id === 'lobha') return Math.max(0.3, 1 - active.extra.carry * 0.11);
      if (HOLD[active.id] && held) return 0;
      return 1;
    },
    get bow() { return Math.max(0, Math.min(1, bowT / 0.45)); },
    update(dt, moving) {
      now += dt; const t = now; // its own clock: the shared one stands still when motion is reduced
      px.value = renderer.getDrawingBufferSize(dbs).y * camera.projectionMatrix.elements[5] / 2;
      lampRaise = 0; lampDim = 1; bowT = Math.max(0, bowT - dt);
      // meeting: the nearest waiting enemy within reach
      if (!active) {
        let best = null, bd = ACT_R;
        R.forEach((d) => { if (d.state !== 'idle') return; const k = flat(d.home, Y.pos); if (k < bd) { bd = k; best = d; } });
        if (best) { active = best; best.state = 'active'; begin[best.id](best); show(best); onEncounter?.(best.id); }
      }
      if (active) {
        const d = active;
        if (flat(d.home, Y.pos) > LEAVE_R && flat(d.pos, Y.pos) > LEAVE_R * 0.6) { onYield?.(d.id); end(d, false); } // turned away from, undissolved
        else if (step[d.id](d, dt, moving)) { note.textContent = `${d.def.virtue}: ${tr(d.def.virtueMeaning)}`; end(d, true); }
        // the yatri cannot pass through the body
        else if (flat(d.pos, Y.pos) < RADIUS * d.scale) { const dx = Y.pos.x - d.pos.x, dz = Y.pos.z - d.pos.z, l = Math.hypot(dx, dz) || 1; nudge((dx / l) * (RADIUS * d.scale - l), (dz / l) * (RADIUS * d.scale - l)); }
        pressed = false;
      }
      // fog thickens around delusion and clears when the lamp is raised
      if (fog && fog0) {
        // (outside Moha's own fog: the air as the weather has it, rain and snow thickening it: weather.js)
        const want = active?.id === 'moha' ? (active.extra.shown ? 0.012 : 0.05) : (scene.userData.fogDensity ?? fog0.d);
        fog.density += (want - fog.density) * Math.min(1, dt * 1.5);
        fog.color.lerp(active?.id === 'moha' ? MOHA_FOG : scene.userData.fogBase, Math.min(1, dt * 1.5));
      }
      if (lamp && lamp0) { const wantS = lamp0.s * (lampRaise ? 3.2 : 1), wantO = lamp0.o * lampDim; lamp.scale.setScalar(lamp.scale.x + (wantS - lamp.scale.x) * Math.min(1, dt * 5)); lamp.material.opacity += (wantO - lamp.material.opacity) * Math.min(1, dt * 3); }
      // every figure hovers, turns to the yatri, and those dissolving rise as light
      R.forEach((d) => {
        const f = d.f, far = flat(d.pos, camera.position) > 220;
        if (d.state === 'gone') { const k = (t - d.t0) / 2.4; f.U.uDiss.value = Math.min(1, k); f.group.visible = k < 1; f.eyes.forEach((e) => { e.material.opacity = Math.max(0, 1 - k * 3); }); f.aura.material.color.lerp(GOLD, 0.1); f.shadow.material.opacity = Math.max(0, 1 - k * 2); }
        else {
          f.group.visible = !far;
          if (d.state === 'idle') { glide(d, d.home.x, d.home.z, 6, dt); d.scale += (1 - d.scale) * Math.min(1, dt * 2); }
          f.U.uDiss.value = 0;
        }
        if (!f.group.visible) return;
        f.body?.pose(dt, d.state, moving, f.U.uDiss.value);
        f.U.uS.value = d.scale * BASE;
        f.group.position.set(d.pos.x, ground(d.pos.x, d.pos.z) + 0.25 + Math.sin(t * 1.3 + d.home.x) * 0.15, d.pos.z);
        f.group.scale.setScalar(d.scale * BASE);
        f.group.rotation.y = Math.atan2(Y.pos.x - d.pos.x, Y.pos.z - d.pos.z);
      });
      // false forms of delusion hover and turn too
      if (active?.id === 'moha') active.extra.decoys.forEach((f, k) => { if (!f.group.visible) return; f.group.position.y = ground(f.pos.x, f.pos.z) + 0.25 + Math.sin(t * 1.3 + k) * 0.15; f.group.rotation.y = Math.atan2(Y.pos.x - f.pos.x, Y.pos.z - f.pos.z); });
    },
    dispose() { disposed = true; R.forEach((d) => d.f.body?.dispose()); removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); hud.remove(); },
  };
}

// Where the enemies wait: between consecutive places along the path, spread over its length, and clear of
// every place's own ground. None waits within reach of where the yatri arrives (`start`), so a short first
// leg does not set an enemy on them before they have taken a step: it waits further along the way instead.
export function ripuPlaces(n, trail, spots, start = null, clear = 40) {
  const away = (p) => !start || Math.hypot(p[0] - start.x, p[1] - start.z) > clear;
  const order = [...spots].sort((a, b) => a.at - b.at), legs = order.length - 1, out = [];
  // each enemy's leg of the path; where a short world has fewer legs than enemies, those sharing a leg
  // stand spaced along it rather than all at its middle
  const legOf = Array.from({ length: n }, (_, k) => Math.min(legs - 1, Math.floor(((k + 0.5) * legs) / n)));
  for (let k = 0; k < n && legs > 0; k++) {
    const leg = legOf[k], same = legOf.filter((l) => l === leg).length, j = legOf.slice(0, k).filter((l) => l === leg).length;
    const a = order[leg].at, b = order[leg + 1].at, mid = Math.round(a + (b - a) * ((j + 1) / (same + 1)));
    let best = null;
    for (let off = 0; off < Math.abs(b - a) / (2 * same) && !best; off += 2) for (const i of [mid + off, mid - off]) {
      const p = trail[i]; if (!p) continue;
      if (away(p) && spots.every((s) => Math.hypot(p[0] - s.x, p[1] - s.z) > s.open + 12)) { best = p; break; }
    }
    if (!best) return evenly(n, trail, spots, away);
    out.push(best);
  }
  return out;
}
// A compact world (places a few dozen metres apart) has no room between its places for six enemies each
// clear of a place's whole ground: there they wait spaced evenly along the path past the arrival, kept only
// off each place's solid core, and are met one after another.
function evenly(n, trail, spots, away) {
  let from = 0; while (from < trail.length - 1 && !away(trail[from])) from++;
  const free = (p) => spots.every((s) => Math.hypot(p[0] - s.x, p[1] - s.z) > s.r + 5), out = [];
  for (let k = 0; k < n; k++) {
    const mid = Math.round(from + ((trail.length - 1 - from) * (k + 0.5)) / n);
    let best = null;
    for (let off = 0; off < 40 && !best; off += 1) for (const i of [mid + off, mid - off]) { const p = trail[i]; if (p && i >= from && free(p)) { best = p; break; } }
    out.push(best || trail[mid]);
  }
  return out;
}
