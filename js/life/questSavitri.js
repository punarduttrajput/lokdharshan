// Savitri and Yama (Mahabharata, Vana Parva 277–283): she follows Yama, who carries her husband's soul, and he grants
// her boon after boon, anything but that one life; until the last of them cannot come true unless Satyavan lives. The
// yatri only walks with her (Yama rides Paundraka, his black buffalo): keeps up, keeps the bhutas off, and helps her choose her words. The puzzle is the boons.

const FROM = 739, TO = 847, PACE = 3; // (along the trail by the western sea, from the churning's shore toward Sarama's hills)
const STOPS = [0.2, 0.44, 0.68, 0.93], RAIDS = [0.32, 0.56, 0.8];
// what may be asked at each stop: [the words, Yama's answer, is it the one that opens the way]
const ASK = [
  { text: 'Yama stops, and looks back. “You have walked with me as far as the dead are followed. You speak well. Ask a boon, anything but his life, and go home.”', opts: [
    ['Sight for my husband’s father, who is blind', '“It is given,” says Yama. “She asks first for another,” he thinks, and rides more slowly.', 1],
    ['Give me back Satyavan', '“That is the one thing I said no to.” He does not slow his buffalo.', 0],
    ['Gold, and a fine house', '“It is given.” But he turns away as from anyone, and rides faster.', 0]] },
  { text: '“You are still here,” says Yama. “The good are never tired of the company of the good, you say. That is well said. Ask again, but not for his life.”', opts: [
    ['His father’s lost kingdom, given back', '“He will have his kingdom, and keep his dharma in it.”', 1],
    ['Let me die too', '“Your day is written, and it is far off.” He rides on.', 0],
    ['Punish those who took the kingdom', '“That is my work already, and no boon.” He rides on.', 0]] },
  { text: '“No one has followed me so far. All creatures fear me, and you talk to me of kindness. Ask again, but not for his life.”', opts: [
    ['A hundred sons for my father, who has none', '“A hundred sons to carry on his line. It is given.”', 1],
    ['That I may forget him', '“You do not want that,” says Yama gently, and rides on.', 0],
    ['One more day with Satyavan', '“A day of his life is his life.” He rides on.', 0]] },
  { text: '“This is the end of the road of the living. You have pleased me more than I can say. Ask one last boon, whatever you wish.” Listen: this time he has not said “but not his life”.', opts: [
    ['A hundred sons, born to Satyavan and me', '', 1],
    ['A long life for myself', '“It is given.” And you would live it alone. Savitri shakes her head, and Yama waits.', 0],
    ['That we meet again in another birth', '“It is given.” But he is dead in this one. Savitri shakes her head, and Yama waits.', 0]] },
];

export default function savitri(Q) {
  const { THREE, g0, h, Y, L, M, tell, sfx, trail } = Q, S = Q.S('savitri'), g = new THREE.Group(); g0.add(g); S.k ??= 0;
  const n = trail.length, road = trail.slice(Math.min(FROM, n - 120), Math.min(TO, n)), N = road.length - 1, home = { x: road[0][0], z: road[0][1] };
  const on = (s) => { const u = Math.max(0, Math.min(N - 0.001, s)), i = Math.floor(u), f = u - i, a = road[i], b = road[i + 1]; return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, h: Math.atan2(b[0] - a[0], b[1] - a[1]) }; };
  const STEP = Math.hypot(road[1][0] - road[0][0], road[1][1] - road[0][1]);
  // ---- the three of them: Savitri, her husband under the tree, and Yama with his noose ----
  const her = Q.person('woman', { cloth: ['#b8283a', '#e2ae44'] }), him = Q.person('man', { cloth: ['#e0cfa4', '#c8a868'], skin: '#a06c48' }); him.act('lie'); her.act('sit'); g.add(her.root, him.root);
  const side = on(0), hx = home.x + Math.cos(side.h) * 4.4, hz = home.z - Math.sin(side.h) * 4.4; him.root.position.set(hx, h(hx, hz), hz); him.root.rotation.y = side.h;
  { const tree = Q.part('tomb_tree', 'tomb_tree', 0.9); tree.position.set(hx + Math.cos(side.h) * 2.4, h(hx, hz) - 0.1, hz - Math.sin(side.h) * 2.4); g.add(tree); }
  const rider = Q.yamaRides(), yama = rider.root; g.add(yama);
  const soul = Q.glow('#fff0b0', 0.95, 0.95), dark = Q.glow('#7a3a5a', 11, 0.16), V = new THREE.Vector3(); g.add(soul, dark);

  let s = (S.k ? STOPS[S.k - 1] : 0) * N, hs = 0, raided = RAIDS.filter((r) => r * N < s).length, raiders = [], hv = 0, yv = 0, lag = 0, endT = -1, alpha = 0, turning = 0;
  const live = () => raiders.some((m) => m.state !== 'gone' && m.state !== 'dying');
  const HINT = 'She asks for others before herself. And at the last, ask for something that can only come true if Satyavan lives';
  function take() { L.missions.savitri = 'active'; S.k = 0; s = 0; tell.record('errand', { name: 'Savitri' }); tell.save(); tell.toast('Yama rides south, and does not look back', 'Stay close to Savitri. Keep the bhutas from her'); }
  function stop() {
    const A = ASK[S.k], opts = A.opts.map((o) => [Math.random(), o]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    tell.say({ pic: 'yama', face: on(s + 1.5), kicker: `Yama’s boons · ${S.k + 1} of 4`, title: '“What shall I ask?” says Savitri', text: A.text, src: S.k ? '' : 'Mahabharata, Vana Parva 281', buttons: opts.map(([w, ans, right]) => [w, () => { answer(ans, right); return true; }]) });
  }
  function next() { S.k++; tell.save(); } // (after the last of them, update calls win)
  function answer(ans, right) {
    if (right && S.k === 3) { S.k = 4; tell.save(); win(); return; }
    tell.say({ pic: 'yama', face: on(s + 1.5), kicker: 'Yama', text: ans, buttons: [[right ? 'Walk on with her' : 'Think again', () => { if (right) { next(); rider.grant(); return; } Q.later(() => Q.wrong('savitri', HINT, next)); }]] });
  }
  function win() {
    tell.say({ pic: 'yama', face: on(s + 1.5), kicker: 'The last boon', title: '“So be it,” says Yama, and stops', text: '“A hundred sons, to you and to Satyavan.” Then he hears what he has said. He laughs, and Death does not often laugh. He opens the noose. “Go back, daughter. He is only asleep. He will live four hundred years with you, and this will be called by your name.” The small light goes up through the trees like a spark.', src: 'Mahabharata, Vana Parva 281 (the four hundred years are the text’s own)',
      buttons: [['Go back with Savitri', () => { endT = 0; sfx('shankh', 0.5, { dur: 5 }); Q.finish('savitri', 'Savitri', 'Yama’s boons'); tell.toast('Under the tree, Satyavan wakes', '“I have slept so long,” he says. “Why did you not wake me?”'); }]] });
  }

  return {
    at() { if (Q.done('savitri')) return null; if (!Q.active('savitri')) return { ...home, r: 10 }; const p = on(s - 4); return { x: p.x, z: p.z }; },
    goal: () => 'Walk beside Savitri, and help her choose her boons',
    update(dt) {
      if (L.age < 24 || Q.done('savitri')) return;
      if (!Q.active('savitri')) { if (Q.enters('savitri', home.x, home.z, 9)) Q.ask('savitri', 'yama', { kicker: 'Savitri', title: 'She has not turned back', text: 'Savitri still stands on the road south, with her eyes on the dark figure ahead. “There is time,” she says. “Will you walk with me?”', yes: 'Walk with her' }, take); return; }
      if (S.k >= 4) { if (tell.free()) win(); return; }
      const p = on(s - 4), d = Q.dist(p.x, p.z); raiders = raiders.filter((m) => m.state !== 'gone');
      const go = !live() && d < 24; yv += ((go ? PACE : 0) - yv) * Math.min(1, dt * 3); s = Math.min(N - 0.01, s + (yv * dt) / STEP);
      // (they wait for a companion who falls behind; but not without a word)
      if (d > 26 && !live()) { lag += dt; if (lag > 1.2) { lag = -20; tell.toast('You are falling behind', 'Savitri looks back for you'); } } else lag = Math.min(lag + dt, 0);
      if (s >= STOPS[S.k] * N && !live() && d < 24 && tell.free() && !M.active().length) { s = STOPS[S.k] * N; yv = 0; stop(); return; }
      if (raided < RAIDS.length && s > RAIDS[raided] * N) { raided++; const q = on(s + 5); raiders = tell.raid(q.x, q.z, 2, 'savitri', ['bhuta']) || []; raiders.forEach((m) => { m.state = 'hunt'; m.t = 0; }); tell.toast('Bhutas come out of the dark', 'Keep them from Savitri'); }
    },
    look(dt, t, wait) {
      const act = Q.active('savitri'), far = Q.dist(on(s).x, on(s).z) > 200 && Q.dist(home.x, home.z) > 200, open = L.age >= 24 && (!Q.done('savitri') || endT >= 0); g.visible = open && !far; if (!g.visible) return;
      if (endT >= 0) { endT += dt; if (endT > 14) { endT = -1; return; } }
      // Savitri: beside her husband until the walk begins, then four steps behind Death
      const want = act ? on(s - 4) : on(0), R = her.root; if (!act && endT < 0) { her.act('sit'); R.position.set(hx - Math.cos(side.h) * 1.3, h(hx, hz), hz + Math.sin(side.h) * 1.3); R.rotation.y = side.h + Math.PI / 2; her.update(dt); }
      else { if (hs === 0) { hs = 1; R.position.set(want.x, h(want.x, want.z), want.z); } her.act(act && wait && yv < 0.3 ? 'plead' : 'idle'); const dx = want.x - R.position.x, dz = want.z - R.position.z, l = Math.hypot(dx, dz), v = Math.min(l / Math.max(dt, 1e-3), l > 0.15 ? Math.min(5, 1.2 + l * 2.2) : 0); hv += (v - hv) * Math.min(1, dt * 6); if (l > 0.02) { R.position.x += (dx / l) * Math.min(l, hv * dt); R.position.z += (dz / l) * Math.min(l, hv * dt); if (hv > 0.3) R.rotation.y += Math.atan2(Math.sin(want.h - R.rotation.y), Math.cos(want.h - R.rotation.y)) * Math.min(1, dt * 6); } R.position.y = h(R.position.x, R.position.z); her.update(dt, hv); }
      him.root.visible = true; if (endT >= 0) him.act('sit'); him.update(dt);
      const y = on(act || endT >= 0 ? s + 1.5 : 7), hot = act || endT < 0; alpha += ((endT > 1.5 ? 0 : hot ? 1 : 0) - alpha) * Math.min(1, dt * 1.6); yama.visible = alpha > 0.02;
      // (stopped, he turns his buffalo half about, and looks down at her; turning, it steps round on its feet)
      const stands = yv < 0.3 && act, back = Math.atan2(R.position.x - y.x, R.position.z - y.z), face = stands ? back + 0.75 : y.h, turn = Math.atan2(Math.sin(face - yama.rotation.y), Math.cos(face - yama.rotation.y)), step = Math.sign(turn) * Math.min(Math.abs(turn), Math.min(1.5, Math.abs(turn) * 2.2) * dt);
      yama.position.set(y.x, h(y.x, y.z), y.z); yama.rotation.y += step; turning += ((dt > 0 ? Math.abs(step) / dt : 0) - turning) * Math.min(1, dt * 6);
      rider.update(dt, Math.max(act ? yv : 0, turning > 0.12 ? 0.6 + turning * 1.6 : 0), alpha); dark.position.set(y.x, yama.position.y + 3, y.z); dark.material.opacity = 0.16 * alpha;
      // the soul lies in the noose, and at the last goes up out of it
      soul.visible = rider.here; if (endT < 0) { rider.soul.getWorldPosition(V); soul.position.copy(V); soul.material.opacity = (0.7 + 0.25 * Math.sin(t * 3)) * alpha; } else { soul.position.y += dt * 3; soul.material.opacity = Math.max(0, 1 - endT / 5); }
    },
  };
}
