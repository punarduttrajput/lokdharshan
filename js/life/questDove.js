// The dove and the hawk (Mahabharata, Vana Parva; some tellings give the deed to Shibi's father Ushinara): a dove has come
// for shelter, and the hawk will take its weight instead. The puzzle is the pair of scales: whatever is laid against the
// dove, it grows heavier, until the one who gave the shelter steps on. The birds are Agni and Indra.
import { GLADES } from '../scene/realWorlds.js';

const D0 = GLADES.dove, ARM = 2.6, LOW = 0.23, HANG = 3.5;
const GOODS = [['fruit', 'Lay the fruit on the scales', 'The fruit lifts the dove', -2.6], ['grain', 'Lay the grain on the scales', 'The sack of grain lifts the dove', 0], ['gold', 'Lay the gold on the scales', 'The gold lifts the dove', 2.6]];

export default function dove(Q) {
  const { THREE, g0, mat, mesh, h, Y, L, tell, sfx } = Q, S = Q.S('dove'), g = new THREE.Group(), y0 = h(D0.x, D0.z); g.position.set(D0.x, y0, D0.z); g0.add(g); S.laid ??= [];
  const brass = mat('#c9973f', { metalness: 0.6, roughness: 0.35 }), wood = mat('#5f3f22'), straw = mat('#c9a35a'), stone = Q.real.stone || mat('#a89070');

  // ---- the scales: a post, a beam, two pans on chains ----
  g.add(mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.3, 24), stone, 0, 0.12, 0), mesh(new THREE.CylinderGeometry(0.14, 0.2, 4.3, 12), wood, 0, 2.2, 0), mesh(new THREE.SphereGeometry(0.24, 16, 12), brass, 0, 4.45, 0));
  const beam = new THREE.Group(); beam.position.y = 4.2; beam.add(mesh(new THREE.BoxGeometry(ARM * 2 + 0.3, 0.16, 0.2), brass)); g.add(beam);
  const pans = [-1, 1].map((s) => { const p = new THREE.Group(); p.add(mesh(new THREE.CylinderGeometry(1.15, 0.95, 0.14, 28), brass)); for (let k = 0; k < 3; k++) { const a = k * 2.094, c = mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.6, 5), brass); c.position.set(Math.sin(a) * 0.52, 1.74, Math.cos(a) * 0.52); c.rotation.set(-Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3); p.add(c); } g.add(p); return { p, s }; });
  // ---- what may be laid on them, waiting on the grass before the scales ----
  const goods = GOODS.map(([id], k) => { const o = new THREE.Group();
    if (id === 'fruit') { o.add(mesh(new THREE.CylinderGeometry(0.55, 0.4, 0.4, 16, 1, true), Object.assign(straw.clone(), { side: THREE.DoubleSide }), 0, 0.2, 0)); for (let q = 0; q < 9; q++) o.add(mesh(new THREE.SphereGeometry(0.17, 10, 8), q % 2 ? mat('#d8542a') : mat('#e8b030'), Math.sin(q * 2.4) * 0.3, 0.38 + (q % 3) * 0.08, Math.cos(q * 2.4) * 0.3)); }
    else if (id === 'grain') { const b = mesh(new THREE.SphereGeometry(0.55, 16, 12), mat('#a98a5a'), 0, 0.5, 0); b.scale.set(1, 1.1, 0.85); o.add(b, mesh(new THREE.CylinderGeometry(0.1, 0.24, 0.3, 10), mat('#a98a5a'), 0, 1.15, 0)); }
    else for (let q = 0; q < 26; q++) { const c = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.045, 12), brass, Math.sin(q * 2.4) * (0.42 - q * 0.013), 0.04 + q * 0.018, Math.cos(q * 2.4) * (0.42 - q * 0.013)); c.rotation.set(Math.sin(q) * 0.3, 0, Math.cos(q) * 0.3); o.add(c); }
    g.add(o); return { o, home: [GOODS[k][3], 0, 5.2] }; });
  // ---- the birds ----
  const bird = Q.part('birds_fish', 'kapota_rest', 1.7), hawk = Q.part('birds_fish', 'shyena', 1.9); g.add(bird, hawk);
  const lights = [Q.glow('#ff9a3a', 1, 0), Q.glow('#ffe9a8', 1, 0)]; lights.forEach((l) => g.add(l));

  let tilt = LOW, balanceT = 0, stepT = -1, heavy = 1, doneT = -1;
  const HINT = 'Nothing you own will balance a life that has come to you for shelter. What have you left to give, that is not a thing?';
  function take() { L.missions.dove = 'active'; tell.save(); tell.coach('The scales', 'Lay something against the dove, until the two pans hang level'); }
  function lay(k) {
    S.laid.push(GOODS[k][0]); tell.save(); balanceT = 1.7; sfx('coin', 0.5); heavy += 0.12;
    tell.toast(GOODS[k][2], 'Then the dove grows heavier, and sinks again'); Q.wrong('dove', HINT, () => { stepT = 0; });
  }
  function level() {
    stepT = -2; tell.coach(); sfx('shankh', 0.5, { dur: 4 });
    tell.say({ pic: 'indra', kicker: 'The pans hang level', title: 'The birds are gods', text: 'The dove shines like a fire, and is Agni. The hawk folds its wings, and is Indra. “We came to see if it was true, what is told of you,” they say. “You did not give up one who came to you, and you did not send the hungry away. Be whole.” Your strength comes back, and more than you had.', src: 'Mahabharata, Vana Parva (King Shibi)',
      buttons: [['Bow to Agni and Indra', () => { L.pranaMax += 10; L.prana = L.pranaMax; doneT = 0; Q.finish('dove', 'the dove', 'the scales'); tell.toast('Agni and Indra bless you', 'Your prana can grow 10 higher'); }]] });
  }

  return {
    at: () => (Q.done('dove') ? null : { ...D0, r: 10 }),
    goal: () => 'Lay on the scales what will balance the dove',
    update(dt) {
      if (L.age < 24 || Q.done('dove')) return;
      if (!Q.active('dove')) { if (Q.enters('dove', D0.x, D0.z, 9)) Q.ask('dove', null, { kicker: 'The dove and the hawk', title: 'They are here again', text: 'The dove sits trembling by the scales, and the hawk goes round above it, thin with hunger. “Well?” it says. “Will you pay me its weight?”', yes: 'Keep the dove, and pay' }, take); return; }
      if (Q.enters('scales', D0.x, D0.z, 12)) tell.coach('The scales', 'Lay something against the dove, until the two pans hang level'); else if (Q.dist(D0.x, D0.z) > 18) tell.coach();
      if (balanceT > 0) balanceT -= dt;
      else if (stepT === -1) {
        GOODS.forEach(([id, label, , x], k) => { if (!S.laid.includes(id)) Q.offer(label, D0.x + x, D0.z + 5.2, 1.9, () => lay(k)); });
        Q.offer('Step on the scales yourself', D0.x + ARM, D0.z, 2.2, () => { stepT = 0; });
      }
      if (stepT >= 0) { // the yatri stands on the pan, and gives of their own life
        if (stepT === 0) { tell.faint(L.prana * 0.6); tell.toast('You step onto the pan', 'Your prana goes into the scales'); } stepT += dt;
        Y.pos.x = D0.x + ARM; Y.pos.z = D0.z + 0.05; Y.speed = 0; Y.auto = null; if (stepT > 2.6) level();
      }
    },
    look(dt, t) {
      const d = Q.dist(D0.x, D0.z); g.visible = d < 160; if (!g.visible) return;
      const on = L.age >= 24 && !Q.done('dove') || doneT >= 0, act = Q.active('dove');
      const want = stepT > 0 || stepT === -2 ? 0 : act ? (balanceT > 0.6 ? 0.03 : LOW) : Q.done('dove') ? 0 : 0.0; tilt += (want - tilt) * Math.min(1, dt * 3.5);
      beam.rotation.z = tilt; pans.forEach((p) => p.p.position.set(p.s * ARM * Math.cos(tilt), 4.2 + p.s * ARM * Math.sin(tilt) - HANG, 0));
      if ((stepT > 0 || stepT === -2) && doneT < 0 && Y.y?.root) Y.y.root.position.y = y0 + pans[1].p.position.y + 0.08; // (the yatri stands on it)
      goods.forEach((q, k) => { const i = S.laid.indexOf(GOODS[k][0]), a = i * 2.1, [x, y, z] = i >= 0 ? [pans[1].p.position.x + Math.sin(a) * 0.55, pans[1].p.position.y + 0.08, Math.cos(a) * 0.55] : q.home; q.o.position.lerp(new THREE.Vector3(x, i >= 0 ? y : h(D0.x + x, D0.z + z) - y0, z), Math.min(1, dt * 6)); q.o.scale.setScalar(i >= 0 ? 0.75 : 1); });
      bird.visible = hawk.visible = on; if (!on) { lights.forEach((l) => { l.material.opacity = 0; }); return; }
      const up = doneT >= 0 ? (doneT += dt) : 0; if (doneT > 7) { doneT = -1; return; }
      if (act || doneT >= 0) bird.position.set(pans[0].p.position.x, pans[0].p.position.y + 0.08 + up * 2, 0); else bird.position.set(-0.6, h(D0.x - 0.6, D0.z + 3) - y0, 3);
      bird.scale.setScalar(1.7 * heavy); bird.rotation.y = Math.PI / 2 + Math.sin(t * 0.6) * 0.5;
      const a = t * 0.7; hawk.position.set(Math.sin(a) * 6.5, 7 + Math.sin(t * 0.9) * 0.6 + up * 2, Math.cos(a) * 6.5); hawk.rotation.set(0, a + Math.PI / 2, -0.35);
      const glow = stepT === -2 ? Math.min(1, 0.7 + up * 0.3) * (doneT > 5 ? Math.max(0, (7 - doneT) / 2) : 1) : 0; lights.forEach((l, k) => { l.position.copy(k ? hawk.position : bird.position); l.position.y += 0.5; l.scale.setScalar(5 + up); l.material.opacity = glow; });
    },
  };
}
