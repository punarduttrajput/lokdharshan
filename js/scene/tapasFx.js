// Tapas, seen: what happens round the yatri while they sit at Shiva's shrine (siddhi.js sit / stopSitting / update).
// After the game-feel skill (each beat reads on its own, eased, a large moment for a siddhi gained) and the camera-
// systems skill (the camera eases into a slow orbit by 1 − e^(−rate·dt) and gives itself back the moment it is taken):
//   - the camera eases from behind the yatri to a low three-quarter view, and turns slowly round them;
//   - a mandala of light turns on the ground, and motes rise in a slow spiral;
//   - seven chakra lights stand up the spine, kindled one by one as the siddhis come (muladhara to sahasrara);
//   - the body rises a little off the ground as tapas deepens, and a soft glow breathes with it;
//   - a siddhi gained: a burst of light and a ring over the ground; tapas broken: the mandala falls in on itself.
import * as THREE from 'three';

// the chakras' traditional colours, from the root up, and where each sits on a seated figure (world units above the
// ground, for a figure 2.55 tall)
const CHAKRAS = [['#e8443a', 0.35], ['#f08a2c', 0.6], ['#f4cf3a', 0.85], ['#53c46a', 1.12], ['#3fa8e8', 1.4], ['#4a5ad8', 1.62], ['#b58cf0', 1.92]];

let MANDALA = null;
function mandalaTexture() {
  if (MANDALA) return MANDALA;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), m = 128;
  g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3;
  for (const r of [120, 96, 60]) { g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.stroke(); }
  // two rings of petals, sixteen and eight: a lotus seen from above
  for (const [n, r0, r1, w] of [[16, 96, 120, 0.16], [8, 60, 94, 0.3]]) for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2; g.beginPath(); g.moveTo(m + Math.cos(a - w) * r0, m + Math.sin(a - w) * r0);
    g.quadraticCurveTo(m + Math.cos(a) * (r1 + 8), m + Math.sin(a) * (r1 + 8), m + Math.cos(a + w) * r0, m + Math.sin(a + w) * r0); g.stroke(); }
  // the bindu
  const r = g.createRadialGradient(m, m, 0, m, m, 40); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(m - 40, m - 40, 80, 80);
  MANDALA = new THREE.CanvasTexture(c); MANDALA.colorSpace = THREE.SRGBColorSpace; return MANDALA;
}

// api: the life's world (scene, own, glowTex, camera, controls, Y); quality: 'low' leaves the motes out
export function createTapasFx({ scene, own, glowTex, camera, Y }, { quality = 'high', sfx } = {}) {
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  const mandMat = own(new THREE.MeshBasicMaterial({ map: mandalaTexture(), color: '#ffd98a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const mand = new THREE.Mesh(own(new THREE.PlaneGeometry(7, 7)), mandMat); mand.rotation.x = -Math.PI / 2; mand.position.y = 0.08; g.add(mand);
  const ringMat = own(new THREE.MeshBasicMaterial({ color: '#fff0c0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const ring = new THREE.Mesh(own(new THREE.RingGeometry(0.9, 1, 64)), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.12; g.add(ring);
  const chakras = CHAKRAS.map(([c, y]) => { const s = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(c), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })));
    s.position.set(0, y, 0.12); s.scale.setScalar(0.5); g.add(s); return s; });
  const halo = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color('#ffe3a6'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })));
  halo.position.y = 1.3; halo.scale.setScalar(4.5); g.add(halo);
  // motes: seeds spiralling up round the yatri, worked out from time (no per-frame writes beyond one uniform)
  const NM = quality === 'low' ? 0 : 90, motes = NM ? (() => {
    const seed = new Float32Array(NM * 3); for (let i = 0; i < NM * 3; i++) seed[i] = Math.random();
    const geo = own(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NM * 3), 3)); geo.setAttribute('seed', new THREE.BufferAttribute(seed, 3));
    const U = { uT: { value: 0 }, uA: { value: 0 }, uMap: { value: glowTex }, uPx: { value: 300 } };
    const mat = own(new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 seed; uniform float uT, uPx; varying float vF; void main(){ float k = fract(seed.x + uT * (0.08 + 0.06 * seed.y)); float a = seed.z * 6.2831 + uT * 0.6 + k * 4.0; float r = 1.1 + 1.6 * (1.0 - k);
        vec3 p = vec3(cos(a) * r, 0.2 + k * 4.2, sin(a) * r); vF = sin(k * 3.14159); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(uPx * 0.12 / max(1.0, -mv.z), 22.0); }`,
      fragmentShader: `uniform sampler2D uMap; uniform float uA; varying float vF; void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(vec3(1.0, 0.86, 0.55) * t.rgb, t.a * uA * vF); }` }));
    const p = new THREE.Points(geo, mat); p.frustumCulled = false; g.add(p); return U; })() : null;

  // the camera's orbit: from where it is, round to three-quarters, lower and closer; given back if the player drags
  let on = false, t = 0, k = 0, burstT = 9, collapse = 0, lift = 0, orbitA = 0, took = false;
  const at = new THREE.Vector3(), off = new THREE.Vector3();
  function start() {
    on = true; t = 0; collapse = 0; g.visible = true; took = true;
    off.subVectors(camera.position, Y.pos); orbitA = Math.atan2(off.x, off.z);
  }
  function stop(broken) { if (!on) return; on = false; took = false; collapse = broken ? 1 : 0.6; }
  function burst() { burstT = 0; sfx?.('shankh', 0.5, { dur: 4 }); }

  return {
    start, stop, burst,
    get lift() { return lift; },
    // depth: 0..1 toward the next siddhi; lit: how many siddhis have come (0..8)
    update(dt, time, depth = 0, lit = 0) {
      const e = (r) => 1 - Math.exp(-r * dt);
      k += ((on ? 1 : 0) - k) * e(on ? 1.6 : 4);
      if (collapse > 0) collapse = Math.max(0, collapse - dt * 1.6);
      g.visible = k > 0.01 || collapse > 0 || burstT < 1.5; if (!g.visible) { lift = 0; return; }
      t += dt; g.position.set(Y.pos.x, Y.pos.y, Y.pos.z);
      // the mandala turns, breathes, and falls in on itself when tapas is broken
      const breath = 0.5 + 0.5 * Math.sin(time * 1.1);
      mand.rotation.z = time * 0.18; mand.scale.setScalar((0.6 + 0.4 * k) * (collapse > 0 && !on ? collapse : 1) + 0.03 * breath);
      mandMat.opacity = 0.55 * k * (0.75 + 0.25 * breath) + (collapse > 0 && !on ? 0.4 * collapse : 0);
      halo.material.opacity = 0.22 * k * (0.6 + 0.4 * breath);
      // the chakras: each kindled by a siddhi, flickering up the spine; the crown only when all have come
      chakras.forEach((c, i) => { const want = i < Math.min(7, lit) || (i === 0 && on) ? 1 : i === Math.min(6, lit) ? depth : 0;
        c.material.opacity += ((want * 0.9 * k) - c.material.opacity) * e(3); c.scale.setScalar(0.42 + 0.12 * Math.sin(time * 3 + i)); c.position.y = CHAKRAS[i][1] + lift; });
      if (motes) { motes.uT.value = time; motes.uA.value = 0.8 * k; }
      // rising off the ground as tapas deepens (a hand's breadth at first, more as the siddhis come)
      lift += ((on ? 0.12 + Math.min(0.5, lit * 0.06) + 0.04 * Math.sin(time * 1.1) : 0) - lift) * e(2);
      // a siddhi gained: a ring runs out over the ground and the halo flares
      burstT += dt; const b = Math.min(1, burstT / 1.2);
      ring.scale.setScalar(1 + 14 * (1 - (1 - b) ** 3)); ringMat.opacity = burstT < 1.2 ? 0.9 * (1 - b) : 0;
      if (burstT < 0.6) halo.material.opacity = Math.max(halo.material.opacity, 0.8 * (1 - burstT / 0.6));
      // the camera: a slow orbit, low and three-quarter, eased in; taken back the moment the player drags
      if (Y.dragging) took = false;
      if (on && took) {
        orbitA += dt * 0.12;
        const dist = 7.5, hgt = 2.6, want = at.set(Y.pos.x + Math.sin(orbitA) * dist, Y.pos.y + hgt, Y.pos.z + Math.cos(orbitA) * dist);
        camera.position.lerp(want, e(1.2) * k);
      }
    },
    dispose() { scene.remove(g); },
  };
}
