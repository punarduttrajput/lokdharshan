// The lotus of five petals, by Bhumi Devi's shrine. This lotus is the game's own: no Purana tells of it, and the game says
// so. Each of the five missions brings one of its stone petals back; when all five lie in their places, they are turned
// until the line carved across them runs unbroken round the ring. Turning a petal also turns the one after it.
import { GLADES } from '../scene/realWorlds.js';
import { PETALS } from './quests.js';
import { TEJAS_MAX } from './siddhi.js';

const L0 = GLADES.lotus, R = 3.7, TURNS = 4;
export const START = [1, 2, 0, 1, 2].map((_, k, a) => (TURNS * 2 - a[k] - a[(k + 4) % 5]) % TURNS); // (six turns from whole)
export const turned = (rot, k) => rot.map((r, i) => (i === k || i === (k + 1) % 5 ? (r + 1) % TURNS : r));
export const whole = (rot) => rot.every((r) => r === 0);
const NAMES = { fish: 'The little fish', naga: 'The naga in the fire', dove: 'The dove and the hawk', herbs: 'The hidden herbs', savitri: 'Savitri and Yama' };

export default function lotus(Q) {
  const { THREE, g0, mat, mesh, h, L, tell, sfx } = Q, S = Q.S('lotus'), g = new THREE.Group(); g.position.set(L0.x, h(L0.x, L0.z) - 0.2, L0.z); g0.add(g); S.rot ??= [...START];
  const pale = mat('#b8a88c'), rose = mat('#d88a96', { roughness: 0.55 }), deep = mat('#5a4a3a'), have = (k) => Q.done(PETALS[k]), five = () => PETALS.every((id) => Q.done(id));
  g.add(mesh(new THREE.CylinderGeometry(5.7, 6, 0.3, 60), pale, 0, 0.1, 0), mesh(new THREE.CylinderGeometry(1.7, 1.9, 0.5, 40), pale, 0, 0.35, 0));
  // the line: a groove carved across each petal, from the side of the one before it to the side of the one after
  const lineTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#c98490'; x.beginPath(); x.arc(128, 128, 128, 0, 6.283); x.fill();
    x.strokeStyle = 'rgba(90,40,50,.5)'; x.lineWidth = 3; for (let k = 0; k < 12; k++) { x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(k * 0.5236) * 124, 128 + Math.sin(k * 0.5236) * 124); x.stroke(); } x.lineWidth = 8; x.strokeStyle = '#7a3a48'; x.beginPath(); x.arc(128, 128, 122, 0, 6.283); x.stroke();
    x.lineCap = 'butt'; for (const [w, col] of [[40, '#4a2028'], [24, '#ffe08a']]) { x.lineWidth = w; x.strokeStyle = col; x.beginPath(); x.moveTo(20, 50); x.quadraticCurveTo(128, 190, 236, 50); x.stroke(); }
    const t = Q.own(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const petals = PETALS.map((id, k) => { const a = k * 1.2566, o = new THREE.Group(); o.position.set(Math.sin(a) * R, 0.26, Math.cos(a) * R); o.rotation.y = a; g.add(o);
    const socket = mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.06, 40), deep, 0, 0.01, 0), disc = new THREE.Group(); const top = mesh(new THREE.CircleGeometry(1.36, 48), Q.own(new THREE.MeshStandardMaterial({ map: lineTex, roughness: 0.6, emissive: new THREE.Color('#ffffff'), emissiveMap: lineTex, emissiveIntensity: 0.12 })), 0, 0.17, 0); top.rotation.x = -Math.PI / 2; disc.add(mesh(new THREE.CylinderGeometry(1.36, 1.4, 0.16, 48), rose, 0, 0.08, 0), top); o.add(socket, disc);
    return { o, disc, top, a, r: 0, x: L0.x + Math.sin(a) * R, z: L0.z + Math.cos(a) * R }; });
  // between one petal and the next, a bead on the ring that lights when the line runs from the one into the other
  const beads = PETALS.map((_, k) => { const a = (k + 0.5) * 1.2566, m = mat('#6a5a48', { emissive: new THREE.Color('#000000') }), b = mesh(new THREE.SphereGeometry(0.26, 16, 12), m, Math.sin(a) * R * 0.809, 0.42, Math.cos(a) * R * 0.809); g.add(b); return m; });
  // the bud in the middle: two rings of petals that open at the end
  const bud = new THREE.Group(); bud.position.y = 0.6; g.add(bud); const leafS = new THREE.Shape(); leafS.moveTo(0, 0); leafS.bezierCurveTo(0.62, 0.5, 0.5, 1.4, 0, 1.95); leafS.bezierCurveTo(-0.5, 1.4, -0.62, 0.5, 0, 0);
  const pink = mat('#e79aae', { side: THREE.DoubleSide, roughness: 0.6, emissive: new THREE.Color('#4a1020') }), leaves = Array.from({ length: 16 }, (_, k) => { const p = new THREE.Group(), l = mesh(new THREE.ShapeGeometry(leafS, 8), pink, 0, 0, 0.12); p.rotation.y = k * 0.3927 * (k < 8 ? 2 : 2) + (k < 8 ? 0 : 0.3927); l.scale.setScalar(k < 8 ? 1 : 1.2); p.add(l); bud.add(p); return { l, out: k >= 8 }; });
  const heart = Q.glow('#ffe7a0', 5, 0); heart.position.y = 1.4; g.add(heart);

  let open = Q.done('lotus') ? 1 : 0; petals.forEach((p, k) => { p.r = S.rot[k]; });
  const HINT = 'Begin at one petal and go round. Set each by turning the one before it, and leave the last for the end';
  function finish() {
    tell.coach(); sfx('shankh', 0.6, { dur: 6 }); tell.save(); S.open = 1;
    tell.say({ pic: 'bhumi', kicker: 'The lotus of five petals', title: 'The lotus opens', text: 'The line runs unbroken round the ring: a fish, a snake, a bird, a sick man, a wife who would not turn back. You carried each of them a little way. The stone softens into a flower, and Bhumi Devi, who carries everyone, gives you some of her strength.', src: 'This lotus is the game’s own; no Purana tells of it',
      buttons: [['Bow to the Earth', () => { L.pranaMax += 25; L.prana = L.pranaMax; L.tejas = TEJAS_MAX; L.missions.lotus = 'done'; Q.finish2(); tell.toast('The boon of the lotus', 'Your prana can grow 25 higher for the rest of this life'); }]] });
  }
  Q.finish2 = () => { if (!S.skipped) tell.record('solve', { name: 'the lotus of five petals' }); tell.save(); tell.hud(); };
  function turn(k) {
    S.rot = turned(S.rot, k); S.turns = (S.turns || 0) + 1; sfx('found', 0.25); tell.save();
    if (whole(S.rot)) { finish(); return; }
    if (S.turns === 12 || S.turns === 18) tell.toast('A hint', HINT);
    else if (S.turns >= 24 && S.turns % 12 === 0) tell.say({ kicker: 'A hint', title: 'Shall it be done for you?', text: HINT, buttons: [['I will go on trying', null], ['Let it be done (3 punya less)', () => { S.skipped = true; S.rot = [0, 0, 0, 0, 0]; Q.later(finish); }]] });
  }

  return {
    at: () => (Q.done('lotus') ? null : { x: L0.x, z: L0.z, r: 8 }),
    goal: () => 'Turn the five petals until the carved line runs unbroken round the ring',
    update() {
      if (Q.done('lotus')) return; const d = Q.dist(L0.x, L0.z);
      if (!five()) { if (L.age >= 12 && Q.enters('lotus', L0.x, L0.z, 7)) { const n = PETALS.filter((id) => Q.done(id)).length, w = PETALS.find((id) => !Q.done(id)); tell.toast(n ? `A stone lotus: ${n} of its five petals have come back` : 'A stone lotus with five empty places', `One petal waits with “${NAMES[w]}”`); } return; }
      if (!Q.active('lotus')) { L.missions.lotus = 'active'; tell.save(); } if (S.open) { if (tell.free()) finish(); return; }
      if (Q.enters('petals', L0.x, L0.z, 8)) tell.coach('The lotus of five petals', 'Each petal turns the next one too. Make the gold line run round unbroken'); else if (d > 13) tell.coach();
      petals.forEach((p, k) => Q.offer('Turn this petal', p.x, p.z, 2.1, () => turn(k)));
    },
    look(dt, t) {
      g.visible = Q.dist(L0.x, L0.z) < 160; if (!g.visible) return; const e = Math.min(1, dt * 7);
      petals.forEach((p, k) => { p.disc.visible = have(k); let w = S.rot[k]; if (Q.done('lotus')) w = 0; let dr = w - p.r; dr -= Math.round(dr / TURNS) * TURNS; p.r += dr * e; p.disc.rotation.y = -p.r * (6.283185 / TURNS); p.top.material.emissiveIntensity = w === 0 && five() ? 0.42 + 0.08 * Math.sin(t * 2) : 0.12; });
      beads.forEach((m, k) => { const on = five() && (Q.done('lotus') || (S.rot[k] === 0 && S.rot[(k + 1) % 5] === 0)); m.emissive.setRGB(on ? 1 : 0, on ? 0.75 : 0, on ? 0.3 : 0); });
      open += ((Q.done('lotus') || S.open ? 1 : 0) - open) * Math.min(1, dt * 0.8); leaves.forEach(({ l, out }) => { l.rotation.x = 0.1 + open * (out ? 1.15 : 0.6) + Math.sin(t * 0.8) * 0.015; }); heart.material.opacity = open * (0.7 + 0.15 * Math.sin(t * 1.6));
    },
  };
}
