// Three ways to travel Jambudvipa besides one's own feet: the nauka on the ocean and the wide rivers, the rath with its
// two white horses over the land, and Pushpaka, Kubera's viman, which "goes where its rider wills", in the sky. Each
// waits at its own place (realWorlds.js says where: its `moorings`). E, or the button on a touch screen, gets on and
// off; getting off is allowed only where there is ground to stand on, so no one is left in the sea or the air.
// The models are made in Blender: tools/models/blender/ride_kit.py and viman_kit.py.
// lokaWorld's walk hands its input to drive() while Y.ride is set, and the feet, the jump and the climb wait.
import * as THREE from 'three';
import { archIn } from './arch.js';
import { beast } from './draught.js';
import { t } from '../i18n/index.js';

// seat: where the yatri stands (the vehicle's frame, +z its front); go, run: metres a second; turn: radians a second;
// ease: how soon it gathers way; near: how close to get on; cam: how far the camera stands back, and how high
const KIND = {
  nauka: { scale: 1.2, seat: [0, 0.12, -1.7], go: 11, run: 18, turn: 1.0, ease: 0.9, near: 9, cam: 15, up: 7 },
  rath: { scale: 1.2, seat: [0, 1.06, -0.25], go: 15, run: 25, turn: 1.9, ease: 1.6, near: 7, cam: 14, up: 6 },
  viman: { scale: 1.2, seat: [0, 1.25, 0.4], go: 20, run: 36, turn: 1.5, ease: 1.2, near: 7, cam: 19, up: 7, flies: true },
};
const names = () => ({ nauka: t('Nauka'), rath: t('Rath'), viman: t('Pushpaka viman') });
const boardText = () => ({ nauka: t('Board the nauka'), rath: t('Mount the rath'), viman: t('Board the Pushpaka viman') });
const CEILING = 190; // how high the viman goes (Meru, at 310, is not flown over)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (k, dt) => 1 - Math.exp(-k * dt);

export function createVehicles({ scene, own, real, Y, container, glow, sound }) {
  const WL = real.waterLevel, BOUND = (real.bounds?.r || 540) - 6; let gone = false;

  function make(m) {
    const K = KIND[m.kind], root = new THREE.Group(), body = new THREE.Group(); body.scale.setScalar(K.scale); root.add(body); root.rotation.order = 'YXZ'; scene.add(root);
    const v = { kind: m.kind, K, root, body, home: { x: m.x, z: m.z, h: m.h || 0 }, pos: new THREE.Vector3(m.x, 0, m.z), heading: m.h || 0, speed: 0, vy: 0, pitch: 0, wheels: [], team: [], left: 0, stuck: 0 };
    const put = (g, name, part) => archIn(g, name, null, { part, gone: () => gone });
    if (m.kind === 'nauka') {
      put(body, 'ride_kit', 'nauka');
      v.oars = [-1, 1].map((s) => { const o = new THREE.Group(), q = new THREE.Group(); o.position.set(s * 1.22, 0.72, -0.4); q.rotation.y = s < 0 ? Math.PI : 0; o.add(q); body.add(o); put(q, 'ride_kit', 'nauka_oar'); return { o, s }; });
      const lamp = glow('#ffc46a', 1.6, 0.85); lamp.position.set(0, 2.45, -4.2); body.add(lamp);
      v.wake = new THREE.Mesh(own(new THREE.PlaneGeometry(6, 15).rotateX(-Math.PI / 2)), own(new THREE.MeshBasicMaterial({ map: wakeTex(), transparent: true, opacity: 0, depthWrite: false })));
      v.wake.position.set(0, 0.05, -7.5); root.add(v.wake); v.wake.renderOrder = 1;
    } else if (m.kind === 'rath') {
      put(body, 'ride_kit', 'rath');
      v.wheels = [-1.25, 1.25].map((x) => { const w = new THREE.Group(); w.position.set(x, 0.95, -0.25); body.add(w); put(w, 'ride_kit', 'rath_wheel'); return w; });
      v.team = [-0.78, 0.78].map((x) => { const b = beast('horse', 2.5, { tint: '#ffffff', gone: () => gone }); b.root.position.set(x * K.scale, 0, 3.75 * K.scale); root.add(b.root); return b; });
    } else {
      put(body, 'viman_kit', 'viman');
      // its two swans: a body each in the harness, and wings in two joints (viman_kit.py), folded while it stands on the
      // ground and beating as it flies (pose)
      v.swans = [-1, 1].map((side) => { const bird = new THREE.Group(); bird.position.x = side * 2.3; body.add(bird); put(bird, 'viman_kit', 'swan');
        const wings = [1, -1].map((s) => { const flip = new THREE.Group(), arm = new THREE.Group(), hand = new THREE.Group(); flip.scale.x = s; arm.position.set(0.36, 1.62, 3.95); arm.scale.setScalar(0.76); hand.position.set(1.15, 0.06, 0.1); arm.rotation.order = hand.rotation.order = 'YZX'; flip.add(arm); arm.add(hand); bird.add(flip); put(arm, 'viman_kit', 'wing_in'); put(hand, 'viman_kit', 'wing_out'); return { arm, hand }; });
        return { bird, wings, late: side > 0 ? 0.45 : 0 }; }); v.beat = 0; v.wide = 0;
      v.shine = glow('#ffd98a', 11, 0.3); v.shine.position.y = 0.4; root.add(v.shine);
    }
    settle(v); return v;
  }
  function wakeTex() {
    const c = document.createElement('canvas'); c.width = 64; c.height = 160; const g = c.getContext('2d');
    for (const s of [-1, 1]) for (let i = 0; i < 90; i++) { const u = i / 90, x = 32 + s * (3 + u * 25), a = (1 - u) * 0.5; g.fillStyle = `rgba(235,246,255,${a})`; g.beginPath(); g.arc(x + (Math.random() - 0.5) * 4, 6 + u * 146, 1.5 + u * 3, 0, 6.283); g.fill(); }
    return own(new THREE.CanvasTexture(c));
  }
  // the highest thing under a vehicle's footprint: the land, a floor, a village roof, a shrine
  const topAt = (x, z) => { let h = Math.max(WL, real.standHeight(x, z), real.cover(x, z)); for (const q of Y.spots) if (q.r && Math.hypot(x - q.x, z - q.z) < q.r + 2) h = Math.max(h, real.heightFast(x, z) + 13); for (const q of real.reefs) if (q.top && Math.hypot(x - q.x, z - q.z) < q.r + 2) h = Math.max(h, q.top); return h; };
  const under = (x, z, r) => { let h = topAt(x, z); for (let k = 0; k < 6; k++) h = Math.max(h, topAt(x + Math.sin(k * 1.047) * r, z + Math.cos(k * 1.047) * r)); return h; };
  function settle(v) { v.pos.y = v.kind === 'nauka' ? WL : v.kind === 'rath' ? real.floorHeight(v.pos.x, v.pos.z) : under(v.pos.x, v.pos.z, 1.2); v.speed = v.vy = 0; pose(v, 0, 0); }

  // ---- where each can go: how many of its points (its middle, front, back and sides) stand where they may not ----
  const bad = {
    nauka(v, x, z, h) { let n = 0; const s = Math.sin(h), c = Math.cos(h);
      for (const [f, a] of [[0, 0], [4.6, 0], [-4, 0], [1, 1.6], [1, -1.6]]) { const px = x + s * f + c * a, pz = z + c * f - s * a;
        if (real.heightFast(px, pz) > WL - 0.75 || real.standHeight(px, pz) > WL - 0.75 || Math.hypot(px, pz) > BOUND || real.reefs.some((q) => Math.hypot(px - q.x, pz - q.z) < q.r)) n++; } return n; },
    rath(v, x, z, h) { let n = 0; const s = Math.sin(h), c = Math.cos(h);
      for (const [f, a] of [[0, 0], [5, 0], [-1.6, 0], [0, 1.5], [0, -1.5]]) { const px = x + s * f + c * a, pz = z + c * f - s * a, g = real.floorHeight(px, pz);
        if (!real.open(px, pz) || g > 7 || g < WL + 0.4 || Y.spots.some((q) => q.r && Math.hypot(px - q.x, pz - q.z) < q.r + 0.8)) n++; }
      if (Math.abs(real.floorHeight(x + s * 2, z + c * 2) - real.floorHeight(x - s * 2, z - c * 2)) > 3) n++; return n; },
    viman(v, x, z) { return Math.hypot(x, z) > BOUND || (real.meru && Math.hypot(x, z) < real.meru(v.pos.y) + 6) ? 1 : 0; },
  };

  // ---- one frame of riding: `want` the way asked for, `amount` how hard (0..1); keys 'up' and 'down' for the viman ----
  function drive(dt, time, want, amount, run) {
    const v = Y.ride, K = v.K; if (v.landing) amount = 0;
    // (hold: how much of its way it keeps, when something in the sea has it by its shadow; set anew each frame, skysea.js)
    const target = amount > 0.05 ? (run ? K.run : K.go) * amount * (v.hold ?? 1) : 0; if (v.hold != null) { v.speed *= 1 - ease(2.5, dt); v.hold = null; }
    v.speed += (target - v.speed) * ease(target > v.speed ? K.ease : K.ease * 1.4, dt);
    // a surge (Q): a leap ahead, out of the way of a blow (system.js)
    if (v.surge > 0) { v.surge -= dt; v.speed = Math.max(v.speed, K.run * 1.5); }
    // drawn aside, by a whirlwind or by the shadow-seizer below
    if (v.pull) { const [px, py, pz] = v.pull, x = v.pos.x + px * dt, z = v.pos.z + pz * dt; if (bad[v.kind](v, x, z, v.heading) <= bad[v.kind](v, v.pos.x, v.pos.z, v.heading)) { v.pos.x = x; v.pos.z = z; } if (K.flies) v.pos.y += py * dt; v.pull = null; }
    const h0 = v.heading;
    if (amount > 0.05) { const dh = wrap(want - v.heading); v.heading = wrap(v.heading + Math.max(-K.turn * dt, Math.min(K.turn * dt, dh))); if (Math.abs(dh) > 1.1) v.speed *= 1 - 1.6 * dt; }
    if (v.speed > 0.05) {
      const now = bad[v.kind](v, v.pos.x, v.pos.z, v.heading); let moved = false;
      // (refused, it slides along the edge, a little to either side; and what stands badly already may always go
      // where it stands better)
      for (const a of [0, 0.4, -0.4, 0.8, -0.8, 1.25, -1.25]) {
        const s = v.speed * dt * Math.cos(a), x = v.pos.x + Math.sin(v.heading + a) * s, z = v.pos.z + Math.cos(v.heading + a) * s, n = bad[v.kind](v, x, z, v.heading);
        if (n === 0 || n < now || (v.stuck > 0.6 && n <= now && !deadEnd(v, x, z))) { v.pos.x = x; v.pos.z = z; moved = true; if (a) v.speed *= 1 - 0.8 * dt; break; }
      }
      if (moved) v.stuck = Math.max(0, v.stuck - dt * 2); else { v.speed *= 1 - ease(9, dt); v.stuck += dt; }
    }
    if (K.flies) { fly(v, dt, amount); if (!Y.ride) { pose(v, dt, time); return v; } } // (it came down, and they stepped off)
    else if (v.kind === 'rath') { const g = real.floorHeight(v.pos.x, v.pos.z); v.pos.y += (g - v.pos.y) * ease(14, dt); }
    else v.pos.y = WL;
    pose(v, dt, time, wrap(v.heading - h0) / Math.max(dt, 1e-3));
    seat(v); return v;
  }
  // (held fast at an edge, it may creep over it, but never where its own middle would stand badly)
  const deadEnd = (v, x, z) => v.kind === 'viman' || (v.kind === 'nauka' ? real.heightFast(x, z) > WL - 0.6 || real.standHeight(x, z) > WL - 0.6 : !real.open(x, z) || real.floorHeight(x, z) > 7);
  function fly(v, dt, amount) {
    const g = under(v.pos.x, v.pos.z, 3), s = Math.sin(v.heading), c = Math.cos(v.heading);
    // the land ahead: Pushpaka rises over it of itself, and lifts off when it is asked to go
    let need = amount > 0.05 ? g + 2.5 : g; if (v.speed > 2) for (const d of [8, 18, 30]) need = Math.max(need, real.heightFast(v.pos.x + s * d, v.pos.z + c * d) + 4);
    const up = Y.keys.has('up') ? 1 : 0, down = Y.keys.has('down') || v.landing ? 1 : 0;
    const wantV = v.landing ? -Math.min(30, 2 + (v.pos.y - g) * 0.9) : (up - down) * 15;
    v.vy += (wantV - v.vy) * ease(3, dt);
    let y = v.pos.y + v.vy * dt; if (!v.landing && y < need) y = Math.min(need, v.pos.y + Math.max(v.vy, 0) * dt + Math.min(30, (need - v.pos.y) * 2.2 + 2) * dt);
    if (y <= g) { y = g; v.vy = Math.max(0, v.vy); }
    if (y > CEILING) { y = CEILING; v.vy = 0; }
    v.pos.y = y; v.high = y - g;
    if (v.landing && v.high < 0.06) { v.landing = false; step(v); }
  }
  function pose(v, dt, time, spin = 0) {
    const r = v.root; r.position.copy(v.pos); r.rotation.y = v.heading;
    if (v.kind === 'nauka') {
      r.position.y += 0.22 + Math.sin(time * 0.9 + v.home.x) * 0.07; r.rotation.x = Math.sin(time * 0.7 + 1) * 0.02 - v.speed * 0.0025; r.rotation.z = Math.sin(time * 1.1) * 0.03 - spin * 0.09;
      const on = Y.ride === v ? Math.min(1, v.speed / 5) : 0; v.stroke = (v.stroke || 0) + dt * (1.2 + v.speed * 0.16) * on;
      for (const { o, s } of v.oars) { o.rotation.y = s * Math.sin(v.stroke * 2) * 0.45 * on; o.rotation.z = s * (-0.2 + (Math.cos(v.stroke * 2) > 0 ? 0.16 : -0.06) * on); }
      v.wake.material.opacity = Math.min(0.75, v.speed * 0.05); v.wake.scale.z = 0.5 + v.speed * 0.05;
    } else if (v.kind === 'rath') {
      const s = Math.sin(v.heading) * 2, c = Math.cos(v.heading) * 2, up = real.floorHeight(v.pos.x + s, v.pos.z + c) - real.floorHeight(v.pos.x - s, v.pos.z - c);
      v.pitch += (Math.max(-0.4, Math.min(0.4, -Math.atan2(up, 4))) - v.pitch) * (dt ? ease(6, dt) : 1); r.rotation.x = v.pitch; r.rotation.z = -spin * 0.02;
      v.wheels.forEach((w) => { w.rotation.x += (v.speed * dt) / (0.95 * v.K.scale); });
      v.team.forEach((b) => { b.play(v.speed > 4 ? 'Gallop' : v.speed > 0.6 ? 'Walk' : 'Idle'); b.update(dt * (v.speed > 4 ? Math.min(2, Math.max(0.75, v.speed / 6.3)) : v.speed > 0.6 ? Math.min(2.2, Math.max(0.5, v.speed / 1.63)) : 1)); });
    } else {
      const off = Math.min(1, (v.high || 0) / 3); r.position.y += Math.sin(time * 1.3) * 0.16 * off;
      r.rotation.x = v.speed * 0.0032 * off; r.rotation.z = -spin * 0.1 * off; v.shine.material.opacity = 0.2 + 0.3 * off + 0.06 * Math.sin(time * 3);
      // (they beat harder climbing and at speed, and glide between when it comes down; about to be flown, they lift their wings)
      const ridden = Y.ride === v, open = off > 0.02 ? 1 : ridden ? 0.55 : 0, hard = Math.min(1, 0.35 + v.speed * 0.018 + Math.max(0, v.vy) * 0.03) * (v.vy < -2 ? 0.35 : 1);
      v.wide += (open - v.wide) * ease(2.2, dt); v.beat += dt * (3.6 + 3.4 * hard);
      for (const q of v.swans) { const ph = v.beat - q.late, s = Math.sin(ph), w = v.wide, a = (0.24 + 0.55 * s * hard) * w; q.bird.position.y = -0.07 * s * hard * w;
        for (const { arm, hand } of q.wings) { arm.rotation.set(-0.12 * Math.cos(ph) * w, 1.22 * (1 - w), a + 0.42 * (1 - w) + 0.02 * Math.sin(time * 1.7 + q.late) * (1 - w)); hand.rotation.set(0, 0.72 * (1 - w) + 0.12 * w, (-0.10 + 0.46 * Math.sin(ph - 1.0) * hard) * w - 0.30 * (1 - w)); } }
    }
  }
  const sv = new THREE.Vector3();
  function seat(v) {
    const [x, y, z] = v.K.seat; v.root.updateMatrixWorld(); sv.set(x, y, z).multiplyScalar(v.K.scale).applyMatrix4(v.root.matrixWorld);
    Y.pos.copy(sv); Y.foot = Y.vy = sv.y; Y.heading = v.heading; Y.speed = v.speed; Y.tilt = [v.root.rotation.x, v.root.rotation.z];
  }

  // ---- getting on and off ----
  // the nearest place beside it where the yatri can stand: on the ground, a jetty, a terrace; not on a wall
  function ashore(v, r0, r1) {
    for (let r = r0; r <= r1; r += 0.6) for (let k = 0; k < 24; k++) {
      const a = v.heading + Math.PI / 2 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.2618, x = v.pos.x + Math.sin(a) * r, z = v.pos.z + Math.cos(a) * r, h = real.standHeight(x, z);
      if (real.walkable(x, z, h) && h - v.pos.y < 2.4 && h - v.pos.y > -1.6 && !Y.spots.some((q) => q.r && Math.hypot(x - q.x, z - q.z) < q.r)) return [x, z, h];
    }
    return null;
  }
  const closest = () => { let b = null, bd = 1e9; for (const v of list) { const d = Math.hypot(v.pos.x - Y.pos.x, v.pos.z - Y.pos.z); if (d < v.K.near && d < bd && Math.abs(v.pos.y - Y.foot) < 4) { bd = d; b = v; } } return b; };
  const able = () => !Y.dead && !Y.frozen && !Y.mapOpen && !Y.sit && !Y.air && !Y.mantle;
  function board(v) { Y.ride = v; v.surge = 0; v.pull = v.hold = null; Y.auto = Y.held = null; Y.face = null; v.landing = false; Y.dash = null; Y.camTo = { d: v.K.cam, up: v.K.up, t: 2.2 }; sound?.play(v.kind === 'rath' ? 'chime' : 'shankh', 0.3, { dur: 4 }); seat(v); told = null; say(v.K.flies ? (touch ? t('The arrows raise and lower it') : t('Space rises · C descends')) : ''); }
  function step(v) { // off, onto the ground beside it
    const p = ashore(v, v.kind === 'nauka' ? 1.8 : v.kind === 'rath' ? 2.6 : 4.2, v.kind === 'nauka' ? 10 : 11); if (!p) { say(NOWHERE[v.kind]()); return false; }
    Y.ride = null; Y.tilt = null; v.left = 0; v.speed = v.vy = 0; Y.pos.set(p[0], p[2], p[1]); Y.foot = Y.vy = p[2]; Y.speed = 0; Y.air = false; Y.keys.delete('up'); Y.keys.delete('down'); Y.camTo = { d: 9, up: 1.5, t: 1.6 }; say(''); return true;
  }
  const NOWHERE = { nauka: () => t('Bring the nauka to the shore to step off'), rath: () => t('There is no room to step down here'), viman: () => t('There is no ground to land on here') };
  function use() {
    if (Y.ride) { const v = Y.ride; if (!able()) return;
      if (!v.K.flies || (v.high || 0) < 0.3) { step(v); return; }
      // (from the air it comes down first, if there is ground below to stand on)
      const y = v.pos.y; v.pos.y = under(v.pos.x, v.pos.z, 3); const p = ashore(v, 4.2, 11); v.pos.y = y; if (p) { v.landing = true; say(t('Pushpaka comes down')); } else say(NOWHERE.viman());
      return; }
    const v = able() && closest(); if (v) board(v);
  }
  // set down elsewhere at once (prapti, another world): the vehicle goes back to where it waits
  function leave() { const v = Y.ride; if (!v) return; Y.ride = null; Y.tilt = null; Y.keys.delete('up'); Y.keys.delete('down'); home(v); say(''); }
  function home(v) { v.pos.x = v.home.x; v.pos.z = v.home.z; v.heading = v.home.h; v.landing = false; v.high = 0; settle(v); }

  // ---- the button, and what is said beside it ----
  const touch = matchMedia('(pointer: coarse)').matches, ui = document.createElement('div'); ui.className = 'ride-ui';
  ui.innerHTML = '<p class="ride-say" role="status" hidden></p><div class="ride-row"><button type="button" class="ride-v" data-up hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5l7 9H5z" fill="currentColor"/></svg></button><button type="button" class="ride-btn" hidden><kbd>E</kbd><span></span></button><button type="button" class="ride-v" data-down hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19l7-9H5z" fill="currentColor"/></svg></button></div>';
  container.appendChild(ui);
  const btn = ui.querySelector('.ride-btn'), txt = btn.querySelector('span'), sayEl = ui.querySelector('.ride-say'), ups = [...ui.querySelectorAll('.ride-v')];
  ups[0].setAttribute('aria-label', t('Rise')); ups[1].setAttribute('aria-label', t('Descend'));
  btn.addEventListener('click', (e) => { e.stopPropagation(); use(); btn.blur(); });
  ups.forEach((b, i) => { const k = i ? 'down' : 'up'; b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* not every pointer can be captured */ } Y.keys.add(k); }); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => Y.keys.delete(k)); });
  let told = null, sayT = 0;
  function say(s) { sayEl.textContent = s; sayEl.hidden = !s; sayT = 5; }
  const onKey = (e) => { if (e.code !== 'KeyE' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test(document.activeElement?.tagName)) return; use(); };
  addEventListener('keydown', onKey);

  const list = real.moorings.map((m) => make(m));
  let nearT = 0;
  function update(dt, time) {
    if (sayT > 0 && (sayT -= dt) <= 0) say('');
    for (const v of list) {
      if (v === Y.ride) continue;
      const d = Math.hypot(v.pos.x - Y.pos.x, v.pos.z - Y.pos.z); v.root.visible = d < 420;
      if (d < 160) pose(v, dt, time);
      // left far behind, it goes back to wait where it is always found
      v.left += dt; if (v.left > 15 && d > 150 && Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z) > 6 && Math.hypot(v.home.x - Y.pos.x, v.home.z - Y.pos.z) > 60) home(v);
    }
    if ((nearT -= dt) > 0) return; nearT = 0.12;
    const v = Y.ride || (able() ? closest() : null), key = v ? (Y.ride ? 'off' : 'on') + v.kind + (Y.ride?.landing ? 'L' : '') : '';
    if (key !== told) { told = key; btn.hidden = !v || !!Y.ride?.landing; if (v) txt.textContent = Y.ride ? (v.K.flies ? t('Land and step off') : t('Step off')) : boardText()[v.kind]; ups.forEach((b) => { b.hidden = !Y.ride?.K.flies; }); container.classList.toggle('riding', !!Y.ride); }
  }
  return {
    list, drive, update, leave, use,
    boats: () => list.filter((v) => v.kind === 'nauka' && v !== Y.ride).map((v) => ({ x: v.pos.x, z: v.pos.z, label: names().nauka })),
    marks: () => list.filter((v) => v !== Y.ride).map((v) => ({ kind: 'ride', x: v.pos.x, z: v.pos.z, label: names()[v.kind], hidden: true })),
    dispose() { gone = true; removeEventListener('keydown', onKey); list.forEach((v) => v.team.forEach((b) => b.dispose())); ui.remove(); },
  };
}
