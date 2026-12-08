// Tapas and the siddhis, for the story game (GAME_PLAN.md 3.6, Phase B). Sitting in tapas at Shiva's shrine, the lord
// of yogis, gathers tapas (practice) and tejas (inner fire). Practice opens the siddhis one by one; each use spends
// tejas. Practice carries into the next birth, halved: one who fell from yoga "takes up again the understanding of the
// former body" (Gita 6.43). The siddhis are the ones the Bhagavata names first (11.15.4–5).
// Used to protect, they cost only tejas. Used for show, they feed pride (11.15.33): papa, and Mada grows in you.
import * as THREE from 'three';

export const SIDDHIS = [
  { id: 'laghima', name: 'Laghima', sa: 'लघिमा', key: '1', need: 15, cost: 25, dur: 8, text: 'Weightless: run swiftly, walk on water, and blows pass you by.' },
  { id: 'garima', name: 'Garima', sa: 'गरिमा', key: '2', need: 35, cost: 30, dur: 5, text: 'Heavy as a mountain: no blow moves or hurts you, and the one who strikes is left reeling.' },
  { id: 'anima', name: 'Anima', sa: 'अणिमा', key: '3', need: 60, cost: 30, dur: 7, text: 'Small as an atom: the monsters lose sight of you.' },
  { id: 'mahima', name: 'Mahima', sa: 'महिमा', key: '4', need: 90, cost: 55, dur: 2.6, text: 'Vast: you grow huge, and the shock of it throws back every monster near.' },
];
export const siddhiById = (id) => SIDDHIS.find((s) => s.id === id);
export const TEJAS_MAX = 100;

export function createSiddhis({ Y, real, container, scene, own, glowTex, sfx }, L, M, { onGain, onUse, onShow, onBroken, onBlast, onWater } = {}) {
  L.tapas ??= 0; L.tejas ??= 40; L.pride ??= 0;
  const has = (s) => L.tapas >= s.need;
  const active = {}; // id -> seconds left
  let sitting = false, sitT = 0, cool = 0, waterT = 0;

  // ---- the buttons: tapas when at the shrine, and each siddhi once it has come ----
  const bar = document.createElement('div'); bar.className = 'life-siddhis';
  bar.innerHTML = SIDDHIS.map((s) => `<button type="button" data-sid="${s.id}" hidden title="${s.text}"><b>${s.name}</b><kbd>${s.key}</kbd></button>`).join('');
  bar.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-sid]'); if (b) { e.preventDefault(); use(b.dataset.sid); } });
  container.appendChild(bar);
  const onKey = (e) => {
    if (e.repeat || /input|textarea|select/i.test(document.activeElement?.tagName)) return;
    const s = SIDDHIS.find((x) => x.key === e.key); if (s) use(s.id);
  };
  addEventListener('keydown', onKey);

  // a glow round the yatri while a siddhi holds: its colour says which
  const aura = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color('#9fd8ff'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })));
  aura.scale.set(5, 5, 1); scene.add(aura);
  const COL = { laghima: '#bfe8ff', garima: '#c9b48a', anima: '#d9c4ff', mahima: '#ffd27a' };
  // the shockwave of mahima: a ring of gold across the ground
  const wave = new THREE.Mesh(own(new THREE.RingGeometry(0.85, 1, 64)), own(new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })));
  wave.rotation.x = -Math.PI / 2; scene.add(wave); let waveT = 9;

  // was there need? A siddhi used with no monster near, and no water to cross, is used for show
  const WL = real.waterLevel;
  function waterNear() { for (let a = 0; a < 8; a++) for (const r of [8, 18]) { const x = Y.pos.x + Math.sin(a * 0.785) * r, z = Y.pos.z + Math.cos(a * 0.785) * r; if (real.standHeight(x, z) < WL + 0.35) return true; } return false; }
  const need = (id) => M.active().length > 0 || M.list.some((m) => m.state !== 'gone' && m.state !== 'dying' && Math.hypot(m.pos.x - Y.pos.x, m.pos.z - Y.pos.z) < 22) || (id === 'laghima' && waterNear());

  function use(id) {
    const s = siddhiById(id);
    if (!s || !has(s) || Y.dead || Y.frozen || active[id] > 0 || cool > 0) return;
    if (L.tejas < s.cost) { onUse?.(s, { low: true }); return; }
    stopSitting(); L.tejas -= s.cost; active[id] = s.dur; cool = 0.6;
    const forShow = !need(id);
    if (id === 'mahima') { const n = M.blast(Y.pos.x, Y.pos.z, 15, 2); waveT = 0; onBlast?.(n); }
    sfx?.('chime', 0.4);
    onUse?.(s, { forShow });
    if (forShow) { L.pride++; onShow?.(s); }
  }

  // ---- tapas ----
  function sit() { if (Y.dead || Y.frozen || sitting) return; sitting = true; sitT = 0; Y.sit = 1; Y.keys.clear(); Y.auto = null; }
  function stopSitting(broken) { if (!sitting) return; sitting = false; Y.sit = 0; if (broken) onBroken?.(); }

  // the state the life system and the page read
  const state = {
    get sitting() { return sitting; }, active, has,
    // a monster's blow: garima takes it and the monster reels; laghima lets it pass
    takes(m) { if (active.garima > 0) { M.stun(m); return true; } return false; },
    get dodging() { return active.laghima > 0; },
  };

  function update(dt, t, nearShrine) {
    cool -= dt;
    // tapas: practice grows and tejas fills; any step, or a monster hunting near, breaks it
    if (sitting) {
      sitT += dt;
      if (!nearShrine || Y.speed > 0.4 || Y.keys.size || Math.hypot(Y.joy.x, Y.joy.y) > 0.2) stopSitting();
      else if (M.active().length) stopSitting(true);
      else {
        const before = SIDDHIS.filter(has).length;
        L.tapas += dt * (L.pride >= 3 ? 0.5 : 1); L.tejas = Math.min(TEJAS_MAX, L.tejas + dt * 6);
        const after = SIDDHIS.filter(has);
        if (after.length > before) onGain?.(after[after.length - 1]);
      }
    } else L.tejas = Math.min(TEJAS_MAX, L.tejas + dt * (L.pride >= 3 ? 0.35 : 0.8));
    // the siddhis that hold
    for (const id in active) { active[id] -= dt; if (active[id] <= 0) delete active[id]; }
    const lag = active.laghima > 0, gar = active.garima > 0, ani = active.anima > 0, mah = active.mahima > 0;
    Y.light = lag; Y.speedMul = lag ? 1.9 : gar ? 0.4 : ani ? 0.85 : 1;
    Y.lift = lag ? 0.35 + Math.sin(t * 3) * 0.12 : 0;
    M.setHidden(ani);
    // the yatri's size: tiny, vast, or as born
    const want = ani ? 0.22 : mah ? 3.4 : 1, sc = Y.y.root.scale.x;
    Y.y.root.scale.setScalar(sc + (want - sc) * Math.min(1, dt * (mah ? 9 : 6)));
    // the aura
    const on = Object.keys(active)[0];
    aura.material.opacity += ((on ? 0.55 : 0) - aura.material.opacity) * Math.min(1, dt * 6);
    if (on) aura.material.color.set(COL[on]);
    aura.position.set(Y.pos.x, Y.pos.y + 1.3 * Y.y.root.scale.x, Y.pos.z); aura.scale.setScalar(5 * Math.max(0.4, Y.y.root.scale.x));
    // mahima's wave
    waveT += dt; wave.material.opacity = Math.max(0, 0.9 - waveT * 1.2); wave.scale.setScalar(2 + waveT * 22); wave.position.set(Y.pos.x, Y.pos.y + 0.2, Y.pos.z);
    // walking on water (a mission): three seconds over the river with laghima
    if (lag && real.standHeight(Y.pos.x, Y.pos.z) < WL + 0.2) { waterT += dt; if (waterT > 3 && !L.missions.water) onWater?.(); } else waterT = 0;
    // the buttons
    for (const s of SIDDHIS) {
      const b = bar.querySelector(`[data-sid="${s.id}"]`); b.hidden = !has(s);
      b.classList.toggle('on', active[s.id] > 0); b.classList.toggle('low', L.tejas < s.cost);
    }
  }

  return {
    state, update, sit, stopSitting, use,
    dispose() { removeEventListener('keydown', onKey); bar.remove(); scene.remove(aura, wave); Y.light = false; Y.speedMul = 1; Y.lift = 0; Y.sit = 0; Y.y.root.scale.setScalar(1); },
  };
}
