// The hidden herbs (Ramayana, Yuddha Kanda 74): Mritasanjivani, Vishalyakarani, Suvarnakarani and Sandhani, that shone on
// the mountain and hid themselves when Hanuman came for them. Four beds of them grow along the way up Kailasa, each among
// two look-alikes; the sick man's wife says how each is known. Whoever runs at them sees them fade.
// (The names and what they heal are the Ramayana's; the sick man, and what each herb looks like, are this game's own.)
import { GLADES } from '../scene/realWorlds.js';

const H0 = GLADES.healer;
export const HERBS = [
  { id: 'vish', name: 'Vishalyakarani', sa: 'विशल्यकरणी', way: 72, side: 1, color: '#9fe0ff', heals: 'draws out what has pierced the body', clue: 'Its leaves are arrowheads, and they point down, for it draws arrows out' },
  { id: 'suv', name: 'Suvarnakarani', sa: 'सुवर्णकरणी', way: 104, side: -1, color: '#ffe08a', heals: 'brings the colour back', clue: 'It is green at the heart, and gold only at the edge' },
  { id: 'san', name: 'Sandhani', sa: 'सन्धानी', way: 138, side: 1, color: '#e0b0ff', heals: 'joins what is broken', clue: 'It has two stems, and they have grown into one' },
  { id: 'mri', name: 'Mritasanjivani', sa: 'मृतसञ्जीवनी', way: 172, side: -1, color: '#b8ffb0', heals: 'gives back life', clue: 'Its leaves are dry as straw, with one green shoot alive among them' },
];

export default function herbs(Q) {
  const { THREE, g0, mat, mesh, h, Y, L, tell, sfx, real } = Q, S = Q.S('herbs'), g = new THREE.Group(); g0.add(g); S.got ??= {};
  // each herb and its two look-alikes (models/arch/herbs_kit.glb, tools/models/blender/herbs_kit.py): v 0 is the true one
  // ---- the four beds beside the way up the mountain ----
  const M0 = real.mountain, shuffle = (a) => { for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const beds = !M0?.way ? [] : HERBS.map((K) => { const foot = { x: M0.foot.x, z: M0.foot.z, y: 1 }, plants = [];
    const places = [-4.2, 0, 4.2].map((d) => { const p = M0.way(foot, K.way + d), q = M0.way(foot, K.way + d + 1.5), a = Math.atan2(q.x - p.x, q.z - p.z) + (K.side * Math.PI) / 2; return { x: p.x + Math.sin(a) * 2.7, z: p.z + Math.cos(a) * 2.7 }; });
    for (let v = 0; v < 3; v++) { const o = new THREE.Group(); o.add(Q.part('herbs_kit', K.id + v)); o.scale.setScalar(1.15); const shine = Q.glow(K.color, 3, 0.5); shine.position.y = 0.9; o.add(shine); g.add(o); plants.push({ o, v, shine, place: v, near: 0 }); }
    const B = { K, places, plants, hide: 0, k: 1, c: places[1] }; settle(B); return B; });
  function settle(B) { const order = shuffle([0, 1, 2]); B.plants.forEach((p, i) => { p.place = order[i]; const q = B.places[p.place]; p.o.position.set(q.x, h(q.x, q.z) - 0.04, q.z); p.o.rotation.y = Math.random() * 6.283; }); }

  // ---- the sick man on his mat, his wife beside him ----
  const y0 = h(H0.x, H0.z), home = new THREE.Group(); home.position.set(H0.x, y0, H0.z); g.add(home);
  const cot = mesh(new THREE.BoxGeometry(1.5, 0.22, 3.2), mat('#8a5a34'), 0, 0.12, 0), sheet = mesh(new THREE.BoxGeometry(1.36, 0.07, 3), mat('#d8c8a0'), 0, 0.26, 0); home.add(cot, sheet);
  const man = Q.person('man', { cloth: ['#c9b48a', '#a98a5a'], skin: '#8f5c3c', beard: true }), wife = Q.person('woman', { cloth: ['#3f6f5a', '#c98a3a'], choli: '#8a4a1e', skin: '#8f5f40' }); man.act('lie'); man.root.position.set(0, 0.14, 0.1); wife.act('sit'); wife.root.position.set(1.7, 0, 0.3); wife.root.rotation.y = -Math.PI / 2; home.add(man.root, wife.root);
  const lamp = Q.glow('#ffc070', 1.4, 0.8); lamp.position.set(-1.3, 0.5, -1.2); home.add(mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.14, 12), mat('#c9973f'), -1.3, 0.1, -1.2), lamp);

  const all = () => HERBS.every((k) => S.got[k.id]), left = () => beds.filter((b) => !S.got[b.K.id]);
  let told = null, hidT = 0, well = -1;
  function clues(then) { let i = 0; const go = () => { const K = HERBS[i]; tell.say({ kicker: `The herbs · ${i + 1} of 4`, title: `${K.name} · ${K.sa}`, text: `“This herb ${K.heals}. ${K.clue}.”`, buttons: [[i < 3 ? 'Go on' : 'Climb the mountain', () => { if (++i < 4) { go(); return true; } then?.(); }]] }); }; go(); }
  function take() { L.missions.herbs = 'active'; S.since = L.played; tell.save(); Q.later(() => clues(() => tell.toast('Walk softly near the herbs', 'They fade from one who runs'))); }
  function pick(B) { S.got[B.K.id] = 1; sfx('found', 0.6); tell.coach(); told = null; tell.save(); const n = left().length; tell.toast(`${B.K.name}: it is the true one`, n ? `${n} more, higher up the mountain` : 'Take them down before the sun rises'); }
  function look(B, p) {
    // (the card stands at the right: the view turns a little past the herb, so that the yatri does not hide it)
    const a = Math.atan2(p.o.position.x - Y.pos.x, p.o.position.z - Y.pos.z) - 0.62, face = { x: Y.pos.x + Math.sin(a) * 6, z: Y.pos.z + Math.cos(a) * 6 };
    tell.say({ kicker: B.K.name, title: 'Look closely', face, text: `She said: “${B.K.clue}.” Is it this one?`, buttons: [['Pick this one', () => {
      if (p.v === 0) { pick(B); return; }
      B.hide = 3.4; hidT = 3.4; sfx('dissolve', 0.4); tell.toast('It fades in your hand', 'The herbs grow back, each in another place'); Q.later(() => Q.wrong('herbs', B.K.clue, () => pick(B)));
    }], ['Leave it', null]] });
  }
  function give() {
    well = 0; man.act('sit'); sfx('ghanta', 0.4, { dur: 5 });
    tell.say({ kicker: 'The four herbs', title: 'He opens his eyes', text: 'She breathes the scent of the herbs over him, as it was done for Rama and Lakshmana. The wound closes, the colour comes back, and he sits up and asks why everyone is crying. Hanuman carried the whole mountain, because the herbs hid from him. You found them one by one.', src: 'Ramayana, Yuddha Kanda 74',
      buttons: [['Rest with them a while', () => { L.hunger = 0; L.prana = L.pranaMax; Q.finish('herbs', 'the dying villager', 'the four herbs'); tell.toast('He lives', 'They feed you · hunger eased · prana returns'); }]] });
  }

  return {
    at() { if (Q.done('herbs')) return null; if (!Q.active('herbs') || all()) return { ...H0, r: 8 }; const b = left()[0]; return b ? b.c : H0; },
    goal: () => (all() ? 'Take the four herbs down to the sick man' : ((K) => `Look for the herb ${K.name}. ${K.clue}`)(HERBS.find((k) => !S.got[k.id]))),
    daybreak() { if (Q.active('herbs') && !S.late && L.played - (S.since || 0) > 100) { S.late = 1; tell.save(); tell.toast('The sun is up', 'He still breathes. Hurry'); } },
    update(dt) {
      if (L.age < 12 || Q.done('herbs')) return;
      if (!Q.active('herbs')) { if (Q.enters('herbs', H0.x, H0.z, 7)) Q.ask('herbs', null, { kicker: 'The sick man', title: 'He is still breathing', text: '“He lived through the night,” says his wife. “He will not live through another. Will you go up for the herbs?”', yes: 'Climb for the herbs' }, take); return; }
      if (all()) { Q.offer('Give her the four herbs', H0.x, H0.z, 4.6, give); return; }
      Q.offer('Ask her about the herbs again', H0.x + 1.7, H0.z + 0.3, 3, () => clues()); hidT -= dt; let here = null;
      for (const B of left()) { const d = Q.dist(B.c.x, B.c.z); if (d > 15) continue; here = B;
        B.hide -= dt; if (Y.speed > 4.3 && d < 11 && B.hide < 0.3) { if (hidT <= 0) tell.toast('The herbs draw in their light', 'Walk softly, and they will shine again'); hidT = 6; B.hide = 2.2; }
        if (B.hide <= 0 && B.k > 0.9) for (const p of B.plants) Q.offer('Look closely at this herb', p.o.position.x, p.o.position.z, 2, () => look(B, p)); }
      if (here && told !== here) { told = here; tell.coach(here.K.name, here.K.clue); } else if (!here && told) { told = null; tell.coach(); }
    },
    look(dt, t) {
      const d = Q.dist(H0.x, H0.z), on = L.age >= 12 && !Q.done('herbs') || well >= 0; home.visible = on && d < 150;
      if (home.visible) { man.update(dt); wife.update(dt); lamp.material.opacity = 0.7 + Math.sin(t * 9) * 0.12; if (well >= 0 && Q.done('herbs') && d > 60) well = -1; }
      for (const B of beds) { const see = !Q.done('herbs') && L.age >= 12 && !S.got[B.K.id] && Q.dist(B.c.x, B.c.z) < 110; const want = see && B.hide <= 0 ? 1 : 0, was = B.k; B.k += (want - B.k) * Math.min(1, dt * 4);
        if (was > 0.06 && B.k <= 0.06 && B.hide > 2) settle(B); // (grown back in other places while they were not seen)
        for (const p of B.plants) { p.o.visible = B.k > 0.05; p.o.scale.setScalar(1.15 * Math.max(0.02, B.k)); p.shine.material.opacity = 0.75 * B.k * (0.8 + 0.2 * Math.sin(t * 2 + p.v * 2)); } }
    },
  };
}
