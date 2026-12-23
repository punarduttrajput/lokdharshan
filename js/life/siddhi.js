// Tapas and the siddhis, for the story game (GAME_PLAN.md 3.6, Phases B and E). Sitting in tapas at Shiva's shrine,
// the lord of yogis, gathers tapas (practice) and tejas (inner fire). Practice opens the siddhis one by one; each use
// spends tejas. Practice carries into the next birth, halved: one who fell from yoga "takes up again the understanding
// of the former body" (Gita 6.43). The siddhis are the eight the Bhagavata names (11.15.4–5), with garima.
// Used to protect, they cost only tejas. Used for show, they feed pride (11.15.33): papa, and Mada grows in you.
import * as THREE from 'three';
import { ICON } from '../scene/icons.js';
import { createTapasFx } from '../scene/tapasFx.js';
import { gfxLite } from '../scene/gfx.js';

// the table itself lives in karma.js, which the server reads as well
import { SIDDHIS, siddhiById, TEJAS_MAX } from './karma.js';
export { SIDDHIS, siddhiById, TEJAS_MAX };
// each siddhi's colour: its glow round the yatri while it holds, and its button
const COL = { laghima: '#bfe8ff', garima: '#c9b48a', anima: '#d9c4ff', mahima: '#ffd27a', prapti: '#ffe9a8', prakamya: '#8fe8d0', ishitva: '#ff9a3a', vashitva: '#f2c6ff' };

export function createSiddhis(api, L, M, { onGain, onUse, onShow, onBroken, onBlast, onWater, onReach, onCalm, onBurn } = {}) {
  const { Y, real, container, scene, own, glowTex, sfx } = api;
  // tapas, seen (tapasFx.js): the mandala, the chakras, the rising, and the camera's slow orbit
  const tfx = createTapasFx(api, { quality: gfxLite() ? 'low' : 'high', sfx });
  L.tapas ??= 0; L.tejas ??= 40; L.pride ??= 0;
  // (laid down at the Lord's feet, Phase F, they are gone for the rest of the life, though tapas still deepens)
  const has = (s) => !L.tags?.renounced && L.tapas >= s.need;
  const active = {}; // id -> seconds left
  let sitting = false, sitT = 0, cool = 0, waterT = 0, burnT = 0, burned = 0;

  // ---- the buttons: each siddhi once it has come; the first four on one row, the last four (Phase E) above ----
  const row = (list, cls) => { const bar = document.createElement('div'); bar.className = cls;
    // round icon buttons: the name is the label, what it does the tooltip, the key a small badge (keyboards only)
    bar.innerHTML = list.map((s) => `<button type="button" class="ls-icon" data-sid="${s.id}" hidden aria-label="${s.name}" title="${s.text}" style="--c:${COL[s.id] || '#ffe9a8'}">${ICON[s.id] || ''}<kbd>${s.key.toUpperCase()}</kbd></button>`).join('');
    bar.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-sid]'); if (b) { e.preventDefault(); use(b.dataset.sid); } });
    container.appendChild(bar); return bar; };
  const bars = [row(SIDDHIS.slice(0, 4), 'life-siddhis'), row(SIDDHIS.slice(4), 'life-siddhis life-siddhis2')];
  // each button found once, and its state written only when it changes (update() runs every frame)
  const btns = SIDDHIS.map((s) => [s, bars[0].querySelector(`[data-sid="${s.id}"]`) || bars[1].querySelector(`[data-sid="${s.id}"]`), '']);
  const onKey = (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test(document.activeElement?.tagName)) return;
    const s = SIDDHIS.find((x) => x.key === e.key.toLowerCase()); if (s) use(s.id);
  };
  addEventListener('keydown', onKey);

  // a glow round the yatri while a siddhi holds: its colour says which
  const aura = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color('#9fd8ff'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })));
  aura.scale.set(5, 5, 1); scene.add(aura);
  // the shockwave of mahima: a ring of gold across the ground
  const ringOf = (color) => { const m = new THREE.Mesh(own(new THREE.RingGeometry(0.85, 1, 64)), own(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })));
    m.rotation.x = -Math.PI / 2; scene.add(m); return m; };
  const wave = ringOf('#ffd27a'); let waveT = 9;
  // ishitva: a ring of fire that turns round the yatri while it holds; vashitva: a soft white pulse toward the one calmed
  const fireRing = ringOf('#ff8a2a'), calmGlow = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color('#f4f0ff'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })));
  scene.add(calmGlow); let calmT = 9;

  // was there need? A siddhi used with no monster near, and nothing to cross, is used for show
  const WL = real.waterLevel;
  function waterNear() { for (let a = 0; a < 8; a++) for (const r of [8, 18]) { const x = Y.pos.x + Math.sin(a * 0.785) * r, z = Y.pos.z + Math.cos(a * 0.785) * r; if (real.standHeight(x, z) < WL + 0.35) return true; } return false; }
  const state = {
    get sitting() { return sitting; }, active, has,
    // a monster's blow: garima takes it and the monster reels; laghima lets it pass
    takes(m) { if (active.garima > 0) { M.stun(m); return true; } return false; },
    get dodging() { return active.laghima > 0; },
    // set by the life: is there rock to pass into here (the cave to the bila-svargas)?
    rock: () => false,
    // set by the life: may laghima carry the yatri up from here (to Bhuvarloka)? Then holding it is not for show
    sky: () => false,
  };
  const threat = () => M.active().length > 0 || M.near(Y.pos.x, Y.pos.z, 22);
  const need = (id) => threat() || ((id === 'laghima' || id === 'prakamya') && waterNear()) || (id === 'prakamya' && state.rock()) || (id === 'laghima' && state.sky());

  function use(id) {
    const s = siddhiById(id);
    if (!s || !has(s) || Y.dead || Y.frozen || active[id] > 0 || cool > 0) return;
    if (L.tejas < s.cost) { onUse?.(s, { low: true }); return; }
    // prapti asks where to go first; the tejas is spent only when a tirtha is chosen
    if (id === 'prapti') { onReach?.(s, () => { if (L.tejas < s.cost) return false; L.tejas -= s.cost; cool = 0.6; sfx?.('chime', 0.4); onUse?.(s, {}); return true; }); return; }
    stopSitting(); L.tejas -= s.cost; cool = 0.6; if (s.dur) active[id] = s.dur;
    let forShow = !need(id);
    if (id === 'mahima') { const n = M.blast(Y.pos.x, Y.pos.z, 15, 2); waveT = 0; onBlast?.(n); }
    if (id === 'ishitva') { burnT = 0; burned = 0; }
    if (id === 'vashitva') {
      // the nearest monster within reach has its rage taken from it; with none, the siddhi was spent on nothing
      const m = M.nearest(Y.pos.x, Y.pos.z, 18);
      if (m) { M.calm(m); calmT = 0; calmGlow.position.set(m.pos.x, m.pos.y + 3, m.pos.z); forShow = false; onCalm?.(m); } else forShow = true;
    }
    sfx?.('chime', 0.4);
    onUse?.(s, { forShow });
    if (forShow) { L.pride++; onShow?.(s); }
  }

  // ---- tapas ----
  function sit() { if (Y.dead || Y.frozen || sitting || Y.ride) return; sitting = true; sitT = 0; Y.sit = 1; Y.keys.clear(); Y.auto = null; tfx.start(); }
  function stopSitting(broken) { if (!sitting) return; sitting = false; Y.sit = 0; tfx.stop(broken); if (broken) onBroken?.(); }

  function update(dt, t, nearShrine) {
    cool -= dt;
    // tapas: practice grows and tejas fills; any step, or a monster hunting near, breaks it
    if (sitting) {
      sitT += dt;
      if (!nearShrine || Y.speed > 0.4 || Y.keys.size || Math.hypot(Y.joy.x, Y.joy.y) > 0.2) stopSitting();
      else if (M.active().length) stopSitting(true);
      else {
        const before = SIDDHIS.filter(has).length;
        L.tapas += dt * (L.pride >= 3 ? 0.5 : 1) * (L.setBoons?.veda ? 1.25 : 1); // (the four Vedas found: faster, within the judge's allowance)
        L.tejas = Math.min(TEJAS_MAX, L.tejas + dt * 6);
        const after = SIDDHIS.filter(has);
        if (after.length > before) { tfx.burst(); onGain?.(after[after.length - 1]); }
      }
    } else L.tejas = Math.min(TEJAS_MAX, L.tejas + dt * (L.pride >= 3 ? 0.35 : 0.8));
    // the siddhis that hold
    for (const id in active) { active[id] -= dt; if (active[id] <= 0) delete active[id]; }
    const lag = active.laghima > 0, gar = active.garima > 0, ani = active.anima > 0, mah = active.mahima > 0, pra = active.prakamya > 0, ish = active.ishitva > 0;
    Y.light = lag; Y.ghost = pra; Y.speedMul = (lag ? 1.9 : gar ? 0.4 : ani ? 0.85 : 1) * (L.setBoons?.gold ? 1.1 : 1) * (L.swift ? 1.1 : 1) * (Y.burden || 1); // (burden: what a story mission has the yatri carry) (the Jambunada gold all found)
    // (sitting in tapas, the yatri rises a little as it deepens: tapasFx.js)
    const nx = SIDDHIS.find((s) => L.tapas < s.need), from = SIDDHIS[SIDDHIS.indexOf(nx) - 1]?.need || 0;
    tfx.update(dt, t, nx ? Math.max(0, Math.min(1, (L.tapas - from) / (nx.need - from))) : 1, L.tags?.renounced ? 0 : SIDDHIS.filter(has).length);
    Y.lift = lag ? 0.35 + Math.sin(t * 3) * 0.12 : tfx.lift;
    M.setHidden(ani);
    // the yatri's size: tiny, vast, or as the years have grown it (yatri.js grow: a child is smaller)
    const want = (ani ? 0.22 : mah ? 3.4 : 1) * (Y.y.grown ?? 1), sc = Y.y.root.scale.x;
    Y.y.root.scale.setScalar(sc + (want - sc) * Math.min(1, dt * (mah ? 9 : 6)));
    // the aura
    const on = Object.keys(active)[0];
    aura.material.opacity += ((on ? 0.55 : 0) - aura.material.opacity) * Math.min(1, dt * 6);
    if (on) aura.material.color.set(COL[on] || '#ffffff');
    aura.position.set(Y.pos.x, Y.pos.y + 1.3 * Y.y.root.scale.x, Y.pos.z); aura.scale.setScalar(5 * Math.max(0.4, Y.y.root.scale.x));
    // mahima's wave
    waveT += dt; wave.material.opacity = Math.max(0, 0.9 - waveT * 1.2); wave.scale.setScalar(2 + waveT * 22); wave.position.set(Y.pos.x, Y.pos.y + 0.2, Y.pos.z);
    // ishitva: the fire turns round the yatri, and every moment it burns whatever monster has come within it
    fireRing.material.opacity += ((ish ? 0.85 + Math.sin(t * 13) * 0.12 : 0) - fireRing.material.opacity) * Math.min(1, dt * 8);
    fireRing.scale.setScalar(9 + Math.sin(t * 5) * 0.4); fireRing.rotation.z = t * 2; fireRing.position.set(Y.pos.x, Y.pos.y + 0.3, Y.pos.z);
    if (ish && (burnT -= dt) <= 0) { burnT = 0.8; const n = M.blast(Y.pos.x, Y.pos.z, 10, 1); if (n) { burned += n; onBurn?.(burned); } }
    // vashitva's pulse fades over the one it reached
    calmT += dt; calmGlow.material.opacity = Math.max(0, 0.9 - calmT * 0.6); calmGlow.scale.setScalar(4 + calmT * 6);
    // walking on water (a mission): three seconds over the river with laghima
    if (lag && !Y.ride && real.standHeight(Y.pos.x, Y.pos.z) < WL + 0.2) { waterT += dt; if (waterT > 3 && !L.missions.water) onWater?.(); } else waterT = 0;
    // the buttons
    for (const e of btns) {
      const [s, b] = e, hide = !has(s), on = active[s.id] > 0, low = L.tejas < s.cost, k = `${hide}${on}${low}`;
      if (e[2] === k) continue;
      e[2] = k; b.hidden = hide; b.classList.toggle('on', on); b.classList.toggle('low', low);
    }
  }

  return {
    state, update, sit, stopSitting, use,
    dispose() { removeEventListener('keydown', onKey); bars.forEach((b) => b.remove()); scene.remove(aura, wave, fireRing, calmGlow); tfx.dispose(); Y.light = false; Y.ghost = false; Y.speedMul = 1; Y.lift = 0; Y.sit = 0; Y.y.root.scale.setScalar(1); },
  };
}
