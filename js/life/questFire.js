// The naga in the fire (Mahabharata, Vana Parva): Nala hears Karkotaka calling from a burning wood, carries him out and
// counts ten steps; at the tenth the naga bites him, and the bite is a gift. The puzzle is the wind: three rings of
// fire stand round the naga, and each is low on the side the wind blows from. The smoke turns with the wind first; the
// flames follow it a moment later.
import { GLADES } from '../scene/realWorlds.js';

const C0 = GLADES.fire, RINGS = [[4.6, 12], [8.4, 20], [12.2, 28]], HOLD = 8, LATE = 1.6;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// how high the fire stands on the ring at bearing phi, with the wind blowing toward w (0 embers, 1 a wall)
export const flameAt = (phi, w) => { const k = Math.max(0, Math.min(1, (Math.cos(phi - w) + 0.3) / 0.7)); return 0.1 + 0.9 * k * k * (3 - 2 * k); };
const COUNT = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

export default function fire(Q) {
  const { THREE, g0, mat, mesh, h, Y, L, tell, sfx } = Q, S = Q.S('naga'), g = new THREE.Group(); g0.add(g); const y0 = h(C0.x, C0.z);
  if (S.stage === 'out' || S.stage === 'steps') S.stage = 'in'; // (left on the way out: he waits in the fire again)

  // ---- the flames: one drawing for all of them, each a tongue turned to the eye and bent by the wind ----
  const N = RINGS.reduce((s, r) => s + r[1], 0) * 2, spots = [];
  RINGS.forEach(([r, n]) => { for (let k = 0; k < n * 2; k++) { const a = (k / (n * 2)) * 6.283, q = r + ((k * 7) % 5 - 2) * 0.12; spots.push({ a, x: C0.x + Math.sin(a) * q, z: C0.z + Math.cos(a) * q }); } });
  const geo = Q.own(new THREE.InstancedBufferGeometry()); { const p = new THREE.PlaneGeometry(1, 1, 1, 6); p.translate(0, 0.5, 0); geo.index = p.index; geo.setAttribute('position', p.attributes.position); geo.setAttribute('uv', p.attributes.uv); }
  const at = new Float32Array(N * 4), high = new Float32Array(N); spots.forEach((s, i) => { at.set([s.x, h(s.x, s.z), s.z, (i * 0.618) % 1], i * 4); });
  geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); const aHigh = new THREE.InstancedBufferAttribute(high, 1); aHigh.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aHigh', aHigh);
  const U = { uT: { value: 0 }, uWind: { value: new THREE.Vector2(0, 1) } };
  const flames = new THREE.Mesh(geo, Q.own(new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aAt; attribute float aHigh; uniform float uT; uniform vec2 uWind; varying vec2 vUv; varying float vS, vH;
      void main(){ vUv = uv; vS = aAt.w; vH = aHigh; float s = .8 + .4 * fract(aAt.w * 7.), up = (.35 + 3.5 * aHigh) * s, w = (1.5 + 1.3 * aHigh) * s;
        vec3 p = aAt.xyz; vec2 side = normalize(vec2(cameraPosition.z - p.z, p.x - cameraPosition.x)); p.xz += side * position.x * w; p.y += position.y * up;
        float lean = position.y * position.y; p.xz += uWind * lean * up * .55 + side * sin(uT * 7. + aAt.w * 40. + position.y * 5.) * .12 * lean;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform float uT; varying vec2 vUv; varying float vS, vH;
      float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
      void main(){ vec2 q = vec2(vUv.x * 3. + vS * 30., vUv.y * 2.6 - uT * (1.8 + vS)); float n = nn(q) * .65 + nn(q * 2.3) * .35;
        float body = 1. - abs(vUv.x - .5) * 2. / max(.08, 1.05 - vUv.y * .9), a = smoothstep(.05, .75, body + (n - .5) * .9 - vUv.y * .55);
        vec3 c = mix(vec3(.75, .07, .0), vec3(1., .42, .06), smoothstep(.15, .7, a * (1.1 - vUv.y * .5))); c = mix(c, vec3(1., .72, .25), smoothstep(.72, 1.05, a * (1.05 - vUv.y))); a *= smoothstep(0., .22, vUv.y) * (.4 + .6 * vH);
        gl_FragColor = vec4(c * a * .8, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }))); flames.frustumCulled = false; flames.renderOrder = 3; g.add(flames);
  // the smoke, that shows the wind: puffs that rise from the middle and go where it blows
  const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); for (let k = 0; k < 26; k++) { const a = k * 2.4, r = Math.sqrt(k / 26) * 34, px = 64 + Math.cos(a) * r, py = 64 + Math.sin(a) * r, q = x.createRadialGradient(px, py, 0, px, py, 27); q.addColorStop(0, 'rgba(255,255,255,.26)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); } const t = Q.own(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const puffs = Array.from({ length: 34 }, (_, k) => { const s = new THREE.Sprite(Q.own(new THREE.SpriteMaterial({ map: soft, color: k % 3 ? '#5a5450' : '#2e2a28', transparent: true, opacity: 0, depthWrite: false, rotation: k }))); s.renderOrder = 4; s.userData = { u: k / 34, a: k * 2.4, x: 0, z: 0 }; g.add(s); return s; });
  // burnt ground, charred trunks, and a light over it all
  const burnt = mesh(new THREE.CircleGeometry(14.2, 48), mat('#1c1512', { transparent: true, opacity: 0.82, polygonOffset: true, polygonOffsetFactor: -2 })); { const p = burnt.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = -p.getY(i); p.setXYZ(i, x, h(C0.x + x, C0.z + z) - y0 + 0.12, z); } burnt.geometry.computeVertexNormals(); } burnt.position.set(C0.x, y0, C0.z); burnt.castShadow = false; g.add(burnt);
  const char = mat('#1a1310', { roughness: 1, emissive: new THREE.Color('#3a0f04') });
  [[6.5, 0.4, 5], [6.7, 2.7, 4], [6.4, 4.6, 5.5], [10.3, 1.4, 6], [10.4, 3.3, 5], [10.2, 5.4, 6.5], [14.4, 0.8, 6], [14.6, 2.4, 7], [14.2, 3.9, 5], [14.5, 5.8, 6.5]].forEach(([r, a, t], k) => { const x = C0.x + Math.sin(a) * r, z = C0.z + Math.cos(a) * r, o = new THREE.Group(); o.position.set(x, h(x, z) - 0.2, z); o.rotation.set(Math.sin(k * 3) * 0.1, k, Math.cos(k * 5) * 0.1);
    o.add(mesh(new THREE.CylinderGeometry(0.1, 0.34, t, 8), char, 0, t / 2, 0)); for (let b = 0; b < 3; b++) { const q = mesh(new THREE.CylinderGeometry(0.03, 0.1, 1.8, 5), char, 0, 0, 0); q.geometry.translate(0, 0.9, 0); q.position.y = t * (0.5 + b * 0.16); q.rotation.set(0.9, b * 2.2, 0, 'YXZ'); o.add(q); } g.add(o); });
  const light = new THREE.PointLight('#ff8a3a', 0, 46, 1.5); light.position.set(C0.x, y0 + 4, C0.z); g.add(light);

  // ---- Karkotaka in the middle of it; and the same, made small, carried in the arms ----
  const naga = Q.serpent(4.1), small = Q.serpent(0.9, true), big = naga.root, jewel = Q.glow('#9fe8ff', 0.9, 0.85); jewel.position.set(0, 3.2, 0.78); naga.head.add(jewel); big.position.set(C0.x, y0 + 0.1, C0.z); g.add(big);

  let wind = 0.8, shown = 0.8, next = 0.8, clock = 0, burnT = 0, wrongT = 0, calm = Q.done('naga') ? 0 : 1, walked = 0, count = 0, px = 0, pz = 0, seed = 3;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const level = (a) => flameAt(a, shown) * calm * (S.skipped ? 0.2 : 1);
  const HINT = 'Watch the smoke. Fire leans away from the side the wind comes from: go round to that side, and cross there';
  function take() { L.missions.naga = 'active'; S.stage = 'in'; tell.save(); tell.coach('Read the wind', 'The smoke blows with it. Cross where it comes from: there the fire is low'); }
  function lift() { S.stage = 'out'; Q.carry(small.root, 0.82); tell.save(); tell.toast('“I will make myself light,” says the naga', 'Carry him out through the three rings'); }
  function bite() {
    S.stage = 'bitten'; Q.carry(null); tell.coach(); sfx('dissolve', 0.5); tell.save();
    tell.say({ kicker: 'Karkotaka', title: 'At the tenth step he bites', text: '“Do not grieve,” says the naga, standing now in his own bright form. “I bit Nala so that no enemy would know him, and so that my venom would burn the Kali who lived in him, and never him. You came into the fire for me. While you live, no venom will hold in your blood.”', src: 'Mahabharata, Vana Parva (Nala and Karkotaka); the gift to you is this game’s own',
      buttons: [['Take the gift', () => { L.nagaGift = 1; Q.finish('naga', 'the naga in the fire', 'the wind in the fire'); tell.toast('Karkotaka’s gift', 'No naga’s venom will burn you in this life'); }]] });
  }

  return {
    at: () => (Q.done('naga') ? null : { x: C0.x, z: C0.z, r: 15 }),
    goal: () => ({ in: 'Go through the three rings of fire to the naga', out: 'Carry the naga out of the fire', steps: 'Count ten steps' }[S.stage]),
    update(dt) {
      if (L.age < 12 || Q.done('naga')) return; const d = Q.dist(C0.x, C0.z);
      if (!Q.active('naga')) { if (Q.enters('naga', C0.x, C0.z, 22)) Q.ask('naga', null, { kicker: 'The burning wood', title: 'He is still calling', text: 'The fire has not gone out, and it has not reached him. “Is there no one,” calls the naga, “who will come in?”', yes: 'Go in to him' }, take); return; }
      if (S.stage === 'bitten') { bite(); return; }
      // the wind turns every few breaths: the smoke at once, the flames after it
      clock += dt; if (clock > HOLD) { clock = 0; next = wrap(wind + (rnd() < 0.5 ? -1 : 1) * (1.3 + rnd() * 1.1)); }
      wind += wrap(next - wind) * Math.min(1, dt * 2.4); if (clock > LATE) shown += wrap(next - shown) * Math.min(1, dt * 1.8);
      if (Q.enters('ring', C0.x, C0.z, 20) && S.stage === 'in') tell.coach('Read the wind', 'The smoke blows with it. Cross where it comes from: there the fire is low'); else if (d > 26 && S.stage !== 'steps') tell.coach();
      burnT -= dt; wrongT -= dt;
      if (!Y.ride && burnT <= 0) { const a = Math.atan2(Y.pos.x - C0.x, Y.pos.z - C0.z); if (RINGS.some(([r]) => Math.abs(d - r) < 0.85) && level(a) > 0.42) { burnT = 0.7; tell.faint(8); sfx('fire', 0.5, { dur: 1 }); tell.burnt();
        if (wrongT <= 0) { wrongT = 4; tell.toast('The fire catches you', 'The wind blows toward you here: go round to the other side'); Q.wrong('naga', HINT, () => tell.toast('The wind drops', 'The fire sinks to its embers')); } } }
      if (S.stage === 'in') Q.offer('Take the naga in your arms', C0.x, C0.z, 3, lift);
      if (S.stage === 'out' && d > RINGS[2][0] + 2.4) { S.stage = 'steps'; count = walked = 0; px = Y.pos.x; pz = Y.pos.z; tell.coach('“Now walk on,” says the naga', 'And count your steps aloud, to ten'); }
      if (S.stage === 'steps') { walked += Math.min(1, Math.hypot(Y.pos.x - px, Y.pos.z - pz)); px = Y.pos.x; pz = Y.pos.z; const n = Math.min(10, Math.floor(walked / 1.5)); if (n > count) { count = n; tell.coach(COUNT[n - 1], n < 10 ? 'Walk on' : ''); if (n >= 10) bite(); } }
    },
    look(dt, t) {
      const d = Q.dist(C0.x, C0.z); g.visible = d < 190; if (!g.visible) return;
      calm += ((Q.done('naga') ? 0 : 1) - calm) * Math.min(1, dt * 0.7); flames.visible = calm > 0.02; U.uT.value = t; U.uWind.value.set(Math.sin(shown), Math.cos(shown));
      if (!Q.active('naga')) { wind = shown = next = 0.8 + Math.sin(t * 0.1) * 0.3; }
      if (flames.visible) { spots.forEach((s, i) => { high[i] = level(s.a); }); aHigh.needsUpdate = true; }
      light.intensity = calm * (60 + Math.sin(t * 11) * 14);
      for (const p of puffs) { const o = p.userData; o.u += dt * 0.16; if (o.u > 1) { o.u -= 1; o.x = o.z = 0; } o.x += Math.sin(wind) * dt * 4.4; o.z += Math.cos(wind) * dt * 4.4; p.position.set(C0.x + Math.sin(o.a) * 2 + o.x, y0 + 1.6 + o.u * 7, C0.z + Math.cos(o.a) * 2 + o.z); p.scale.setScalar(2 + o.u * 7); p.material.opacity = Math.sin(o.u * Math.PI) * 0.8 * (0.15 + calm * 0.85); }
      big.visible = !Q.done('naga') && !['out', 'steps', 'bitten'].includes(S.stage); big.rotation.y = Math.atan2(Y.pos.x - C0.x, Y.pos.z - C0.z) + Math.sin(t * 0.8) * 0.12; if (big.visible) naga.update(dt); else small.update(dt);
    },
  };
}
