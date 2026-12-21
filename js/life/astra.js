// The astras (GAME_PLAN.md 3.7, Phase D): weapons charged with a mantra, taught by a rishi to one who has protected
// others. Three: Agneya (fire), Varuna (water) and Vayavya (wind). They need no tejas, only time between uses, and
// an astra is never loosed on nothing: with no monster near, it does not come.
import * as THREE from 'three';
import { ICON } from '../scene/icons.js';

export const ASTRAS = [
  { id: 'agneya', name: 'Agneya', sa: 'आग्नेय', key: '5', cool: 18, color: '#ff8a2a', text: 'Fire: a sheet of flame ahead burns every monster in its way.' },
  { id: 'varuna', name: 'Varuna', sa: 'वारुण', key: '6', cool: 22, color: '#6fc8ff', text: 'Water: a wave all round throws the monsters back, and washes out a naga’s venom.' },
  { id: 'vayavya', name: 'Vayavya', sa: 'वायव्य', key: '7', cool: 26, color: '#d8f0ff', text: 'Wind: a gale scatters every monster far and wide.' },
];
export const astraById = (id) => ASTRAS.find((a) => a.id === id);

export function createAstras({ Y, container, scene, own, glowTex, sfx }, L, M, { onUse, onNone, onVaruna } = {}) {
  L.astras ??= [];
  const cool = {};
  const bar = document.createElement('div'); bar.className = 'life-siddhis life-astras';
  bar.innerHTML = ASTRAS.map((a) => `<button type="button" class="ls-icon" data-aid="${a.id}" hidden aria-label="${a.name}" title="${a.text}" style="--c:${a.color}">${ICON[a.id]}<kbd>${a.key}</kbd></button>`).join('');
  bar.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-aid]'); if (b) { e.preventDefault(); use(b.dataset.aid); } });
  container.appendChild(bar);
  // each button found once, and its state written only when it changes (update() runs every frame)
  const btns = ASTRAS.map((a) => [a, bar.querySelector(`[data-aid="${a.id}"]`), '']);
  const onKey = (e) => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test(document.activeElement?.tagName)) return; const a = ASTRAS.find((x) => x.key === e.key); if (a) use(a.id); };
  addEventListener('keydown', onKey);

  // what is seen: a bolt of fire flying ahead, or a ring of water or wind going out across the ground
  const bolt = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color('#ff8a2a'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })));
  bolt.scale.set(6, 3, 1); scene.add(bolt);
  const ring = new THREE.Mesh(own(new THREE.RingGeometry(0.8, 1, 64)), own(new THREE.MeshBasicMaterial({ color: '#6fc8ff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })));
  ring.rotation.x = -Math.PI / 2; scene.add(ring);
  let boltT = 9, ringT = 9, ringR = 14, dir = { x: 0, z: 1 };

  function use(id) {
    const a = astraById(id);
    if (!a || !L.astras.includes(id) || Y.dead || Y.frozen || cool[id] > 0) return;
    if (!M.active().length && !M.near(Y.pos.x, Y.pos.z, 24)) { onNone?.(a); return; }
    cool[id] = a.cool; sfx?.('shankh', 0.35);
    let n = 0;
    if (id === 'agneya') { dir = { x: Math.sin(Y.heading), z: Math.cos(Y.heading) }; n = M.cone(Y.pos.x, Y.pos.z, dir.x, dir.z, 18, 3); boltT = 0; }
    else { ringR = id === 'vayavya' ? 24 : 15; n = M.blast(Y.pos.x, Y.pos.z, ringR, id === 'vayavya' ? 1 : 2); ring.material.color.set(a.color); ringT = 0; if (id === 'varuna') onVaruna?.(); }
    onUse?.(a, n);
  }

  function update(dt) {
    for (const id in cool) cool[id] -= dt;
    boltT += dt; const k = Math.min(1, boltT / 0.45);
    bolt.material.opacity = boltT < 0.6 ? 1 - k * 0.8 : 0;
    bolt.position.set(Y.pos.x + dir.x * (2 + k * 16), Y.pos.y + 1.6, Y.pos.z + dir.z * (2 + k * 16)); bolt.scale.set(6 + k * 8, 3 + k * 3, 1);
    ringT += dt; ring.material.opacity = Math.max(0, 0.85 - ringT * 1.3); ring.scale.setScalar(2 + Math.min(1, ringT * 2) * ringR); ring.position.set(Y.pos.x, Y.pos.y + 0.25, Y.pos.z);
    for (const e of btns) { const [a, b] = e, hide = !L.astras.includes(a.id), low = cool[a.id] > 0, k = `${hide}${low}`; if (e[2] !== k) { e[2] = k; b.hidden = hide; b.classList.toggle('low', low); } }
  }

  return { update, use, dispose() { removeEventListener('keydown', onKey); bar.remove(); scene.remove(bolt, ring); } };
}
