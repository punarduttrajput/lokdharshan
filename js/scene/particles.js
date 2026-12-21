// Particle darshan: turns an image (or an emblem) into a figure of glowing particles.
// Pixels that differ from the photograph's plain backdrop become particles; their brightness lifts
// them forward to give the form relief. They gather from a drifting cloud, breathe with a slow
// shimmer, and scatter away from the cursor before settling back.
import * as THREE from 'three';
import { gfxPR, gfxLow, frameGate } from './gfx.js';

export const loadImage = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
export async function emblemImage(svg, color) {
  // render the emblem's line art large and bright so its strokes can be sampled
  const s = svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" color="${color}" `).replace(/stroke-width="2.4"/, 'stroke-width="3.2"').replace(/currentColor/g, color);
  return loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s));
}

// Statues sampled one at a time, each after a frame or an idle moment, so a world full of them never holds the page
// still for long (sample() itself is one long pass over the image). Resolves to what sample() returns.
let sampling = Promise.resolve();
const breathe = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 250 }) : requestAnimationFrame(() => r())));
export function sampleSoon(img, opts) { const p = sampling.then(breathe).then(() => sample(img, opts)); sampling = p.catch(() => {}); return p; }

// Sample an image into particle targets. Returns { pos, col, size, count }.
export function sample(img, { maxH = 340, step = 1, emblem = false, tint }) {
  const k = maxH / img.height, w = Math.round(img.width * k), h = Math.round(img.height * k);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const px = (x, y) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; };
  // Museum photographs sit on smooth gradient backdrops. Flood-fill from the frame's edges across
  // neighbouring pixels of near-identical colour: the backdrop fills, the sculpture's outline stops it.
  const bgMask = new Uint8Array(w * h);
  if (!emblem) {
    const q = new Int32Array(w * h), tol2 = 10 * 10; let qh = 0, qt = 0;
    const push = (i) => { if (!bgMask[i]) { bgMask[i] = 1; q[qt++] = i; } };
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
    while (qh < qt) {
      const i = q[qh++], x = i % w, y = (i / w) | 0, r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2];
      for (const j of [x + 1 < w ? i + 1 : -1, x > 0 ? i - 1 : -1, y + 1 < h ? i + w : -1, y > 0 ? i - w : -1]) {
        if (j < 0 || bgMask[j]) continue;
        const dr = d[j * 4] - r, dg = d[j * 4 + 1] - gg, db = d[j * 4 + 2] - b;
        if (dr * dr + dg * dg + db * db < tol2) push(j);
      }
    }
  }
  let fg = 0; for (let i = 0; i < w * h; i++) if (!bgMask[i]) fg++;
  const keep = emblem ? 1 : Math.min(1, (gfxLow() ? 16000 : 42000) / Math.max(1, fg)); // cap the count so large figures stay smooth (fewer on Low)
  const T = new THREE.Color(tint || '#F2B544');
  // fit by height, or by width for wide figures (the four Kumaras, Ananta's hoods) so they stay inside the frame
  const fit = Math.max(h, w / 0.92);

  // Luminance and its gradient: the gradient marks carved detail (eyes, jewellery, folds, fingers),
  // which gets more particles and its own colour so it does not drown in one sheet of gold.
  const L = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) L[i] = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;
  // smooth away surface texture (box blur, radius 2, twice) so whole regions — face, trunk, garment — share a colour
  if (!emblem) {
    const tmp = new Float32Array(w * h), R = 2;
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let k = -R; k <= R; k++) { const xx = x + k; if (xx >= 0 && xx < w) { s += L[y * w + xx]; n++; } } tmp[y * w + x] = s / n; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let k = -R; k <= R; k++) { const yy = y + k; if (yy >= 0 && yy < h) { s += tmp[yy * w + x]; n++; } } L[y * w + x] = s / n; }
    }
  }
  const E = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    const gx = L[i - w + 1] + 2 * L[i + 1] + L[i + w + 1] - L[i - w - 1] - 2 * L[i - 1] - L[i + w - 1];
    const gy = L[i + w - 1] + 2 * L[i + w] + L[i + w + 1] - L[i - w - 1] - 2 * L[i - w] - L[i - w + 1];
    E[i] = Math.hypot(gx, gy);
  }
  // every carved statue is textured all over, so only the strongest ~12% of the figure counts as a line
  {
    const vals = []; for (let i = 0; i < w * h; i += 3) if (!bgMask[i]) vals.push(E[i]);
    vals.sort((p, q) => p - q);
    const e0 = vals[Math.floor(vals.length * 0.8)] || 0, e1 = vals[Math.floor(vals.length * 0.97)] || 1;
    for (let i = 0; i < w * h; i++) { const t = Math.min(1, Math.max(0, (E[i] - e0) / Math.max(1e-3, e1 - e0))); E[i] = t * t * (3 - 2 * t); }
  }
  // A celestial gradient map: deep shadow → indigo, then violet, rose, saffron, gold, ivory light.
  // (shadows stay luminous: on a night sky a truly dark particle simply vanishes)
  const STOPS = [[0, '#4442b8'], [0.22, '#7a52e6'], [0.4, '#d25cc0'], [0.56, '#ff7d62'], [0.72, '#ffbf52'], [0.86, '#ffe59a'], [1, '#fffaf0']]
    .map(([t, c]) => [t, new THREE.Color(c)]);
  const ramp = (v, out) => {
    for (let k = 1; k < STOPS.length; k++) if (v <= STOPS[k][0]) {
      const [t0, c0] = STOPS[k - 1], [t1, c1] = STOPS[k];
      return out.copy(c0).lerp(c1, (v - t0) / (t1 - t0));
    }
    return out.copy(STOPS[STOPS.length - 1][1]);
  };
  const EDGE = new THREE.Color('#8fe6ff'), c = new THREE.Color(), src = new THREE.Color(), hsl = {};
  // stretch each figure's own tonal range across the whole ramp, so a dark bronze and a bright gold both use every colour
  let lo = 1, hi = 0; for (let i = 0; i < w * h; i++) if (!bgMask[i]) { lo = Math.min(lo, L[i]); hi = Math.max(hi, L[i]); }
  const span = Math.max(0.15, hi - lo);

  const pos = [], col = [], size = [];
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
    const i = y * w + x, [r, gg, b, a] = px(x, y);
    if (a < 40 || bgMask[i]) continue;
    const lum = L[i];
    if (emblem && lum < 0.08) continue;
    const e = E[i], v = Math.min(1, Math.max(0, (lum - lo) / span));
    // edges and highlights are more likely to become particles, flat surfaces thin out
    if (!emblem && Math.random() > keep * (0.5 + v * 0.4 + e * 0.8)) continue;
    const X = (x - w / 2) / fit * 2.6, Y = -(y - h / 2) / fit * 2.6;
    const Z = (v - 0.45) * 0.6 + (Math.random() - 0.5) * 0.05;
    pos.push(X, Y, Z);
    if (emblem) {
      c.setRGB(r / 255, gg / 255, b / 255).lerp(T, 0.6).multiplyScalar(0.8 + lum * 1.1);
    } else {
      ramp(v, c);
      // colours the statue really has (a white swan, a red sari, pink lotus, green jewels) keep their own hue
      src.setRGB(r / 255, gg / 255, b / 255).getHSL(hsl);
      const golden = hsl.h > 0.07 && hsl.h < 0.17;
      if (!golden && hsl.s > 0.3) c.lerp(src.setHSL(hsl.h, Math.min(1, hsl.s * 1.2), Math.max(0.45, hsl.l)), 0.7);
      else if (hsl.s < 0.12 && hsl.l > 0.62) c.lerp(src.setRGB(0.85, 0.92, 1), 0.6); // white stone / ivory reads as moonlight
      // carved lines catch a cool rim light
      c.lerp(EDGE, e * 0.45);
      c.multiplyScalar(0.95 + v * 0.45 + e * 0.3);
    }
    col.push(c.r, c.g, c.b);
    size.push(emblem ? 0.6 + lum * 1.6 + Math.random() * 0.4 : 0.38 + v * 0.85 + e * 0.6 + Math.random() * 0.25);
  }
  // the figure's extent in scene units, so the photograph can be laid exactly where the particles settle
  return { pos: new Float32Array(pos), col: new Float32Array(col), size: new Float32Array(size), count: pos.length / 3, wU: w / fit * 2.6, hU: h / fit * 2.6 };
}

export async function mountParticleDevata(container, { src, emblemSvg, color = '#F2B544' }) {
  // the image first: a renderer made before it would be left holding a context if it never came
  let img, emblem = false, used = null;
  for (const s of [].concat(src || [])) { try { img = await loadImage(s); used = s; break; } catch { img = null; } }
  if (!img) { img = await emblemImage(emblemSvg, color); emblem = true; }
  const S = sample(img, { emblem, step: emblem ? 2 : 1, tint: color });
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
  renderer.setPixelRatio(gfxPR()); renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50); camera.position.set(0, 0, 4.4);
  const n = S.count;
  // where each particle starts: a wide, slowly turning cloud
  const start = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = 2.2 + Math.random() * 2.4, s = Math.sqrt(1 - u * u);
    start.set([r * s * Math.cos(a), r * u * 0.8, r * s * Math.sin(a) - 0.5], i * 3); seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(S.pos, 3));
  geo.setAttribute('aStart', new THREE.BufferAttribute(start, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(S.col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(S.size, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const U = { uTime: { value: 0 }, uForm: { value: 0 }, uReveal: { value: 0 }, uMouse: { value: new THREE.Vector3(9, 9, 0) }, uPR: { value: renderer.getPixelRatio() }, uScale: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uTime, uForm, uReveal, uPR, uScale; uniform vec3 uMouse;
      attribute vec3 aStart, aColor; attribute float aSize, aSeed; varying vec3 vC; varying float vA;
      void main(){
        float t = clamp(uForm * 1.7 - aSeed * .7, 0., 1.); t = t*t*(3.-2.*t);
        vec3 p = mix(aStart, position, t);
        // a living shimmer once formed, a swirl while forming
        p += vec3(sin(uTime*1.3 + aSeed*40.), cos(uTime*1.1 + aSeed*31.), sin(uTime*.9 + aSeed*17.)) * mix(.12, .006, t);
        float sw = (1. - t) * 2.2; p.xz = mat2(cos(sw), -sin(sw), sin(sw), cos(sw)) * p.xz;
        // the cursor parts the particles
        vec3 dm = p - uMouse; float dd = length(dm.xy);
        p += normalize(dm + 1e-4) * smoothstep(.45, 0., dd) * .28 * t;
        // the reveal: as the statue appears, most particles drift outward and rise like incense, fading away;
        // one in twelve stays on the statue as a sparkle that catches the light now and then
        float stay = step(aSeed, .085), rv = uReveal * uReveal * (3. - 2. * uReveal);
        vec2 out2 = normalize(p.xy + vec2(.0001, .0001));
        p += (1. - stay) * rv * vec3(out2 * (.35 + aSeed * 1.4), 0.) + (1. - stay) * rv * vec3(0., .5 + aSeed * .8, 0.);
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        float twinkle = pow(.5 + .5 * sin(uTime * 1.6 + aSeed * 900.), 10.);
        gl_PointSize = aSize * uPR * uScale * (10. / -mv.z) * (1. + .25 * sin(uTime*2. + aSeed*60.)) * mix(1., mix(.6, .5 + twinkle * 1.8, stay), rv);
        gl_Position = projectionMatrix * mv;
        // the gathering cloud glows brighter than the figure's own shadows, so the stage is never empty while it forms
        vC = mix(vec3(1., .78, .45), aColor, t); vA = mix(.8, 1., t);
        vC = mix(vC, vec3(1., .93, .75), rv * stay);
        vA *= mix(1., mix(1. - rv, .15 + twinkle * .85, stay), rv);
      }`,
    // a bright core inside a soft halo, so overlapping particles bloom on their own
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - .5); float core = smoothstep(.28, .0, d); float halo = smoothstep(.5, .1, d) * .2; float a = (core + halo) * vA; gl_FragColor = vec4(vC * a, a); }`,
  });
  const points = new THREE.Points(geo, mat); scene.add(points);

  // a faint aura and drifting motes behind the figure
  const auraN = 500, aura = new Float32Array(auraN * 3);
  for (let i = 0; i < auraN; i++) { const a = Math.random() * 6.283, r = 0.9 + Math.random() * 1.4; aura.set([Math.cos(a) * r, Math.sin(a) * r * 1.2, -0.6 - Math.random()], i * 3); }
  const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(aura, 3));
  const auraPts = new THREE.Points(ag, new THREE.PointsMaterial({ color, size: 0.018, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(auraPts);

  // The statue itself: the photograph, laid exactly where the particles settle. Its black backdrop is
  // screened away against the sky, and a band of lamplight passes over the gold now and then (aarti).
  let art = null;
  if (!emblem && used) {
    art = document.createElement('div'); art.className = 'darshan-art';
    art.innerHTML = `<img alt="" src="${used}" draggable="false"><i class="darshan-sweep"></i>`;
    const sweep = art.querySelector('.darshan-sweep'); sweep.style.webkitMaskImage = sweep.style.maskImage = `url("${used}")`;
    container.insertBefore(art, renderer.domElement);
  }

  // (no post-processing: bloom passes drop the canvas's transparency, so the glow is built into each particle)
  const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  function resize() {
    const w = container.clientWidth, h = container.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); U.uScale.value = h / 420 * (emblem ? 1.15 : 1);
    if (art) { const ppu = h / visH; art.style.width = `${S.wU * ppu}px`; art.style.height = `${S.hU * ppu}px`; }
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();

  // once revealed, the statue leans gently toward the cursor (or the tilt of a phone)
  let tiltX = 0, tiltY = 0;
  const onTilt = (e) => { const r = container.getBoundingClientRect(); tiltY = ((e.clientX - r.left) / r.width - 0.5) * 12; tiltX = -((e.clientY - r.top) / r.height - 0.5) * 9; };
  const onUntilt = () => { tiltX = 0; tiltY = 0; };
  const onOrient = (e) => { if (e.gamma == null) return; tiltY = Math.max(-8, Math.min(8, e.gamma / 4)); tiltX = Math.max(-6, Math.min(6, (e.beta - 45) / 6)); };
  container.addEventListener('pointermove', onTilt); container.addEventListener('pointerleave', onUntilt);
  window.addEventListener('deviceorientation', onOrient);

  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
  let stirred = -1e9; // when the pointer last moved over the figure
  const onMove = (e) => { stirred = performance.now(); const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); if (ray.ray.intersectPlane(plane, hit)) U.uMouse.value.copy(points.worldToLocal(hit.clone())); };
  const onLeave = () => U.uMouse.value.set(9, 9, 0);
  renderer.domElement.addEventListener('pointermove', onMove); renderer.domElement.addEventListener('pointerleave', onLeave);

  // timeline: the particles gather (FORM s) and turn to face you, then the statue fades in as they disperse (REVEAL s)
  const FORM = 2.4, HOLD = 0.25, REVEAL = 1.6;
  const clock = new THREE.Clock(); let formStart = 0;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tx = 0, ty = 0;
  const gate = frameGate(); // at most 60 frames a second on a phone (gfx.js)
  // once the figure has settled only a slow shimmer is left: drawn at about 15 frames a second while nothing is
  // leaning or being stirred, and not at all while the page is hidden
  let drawn = -1e9;
  renderer.setAnimationLoop((now) => {
    if (document.hidden || !gate(now)) return;
    const t = clock.getElapsedTime(), k = t - formStart;
    const form = reduce ? 1 : Math.min(1, k / FORM);
    // with no statue to reveal (an emblem), the particles simply stay
    const reveal = !art ? 0 : reduce ? 1 : Math.min(1, Math.max(0, (k - FORM - HOLD) / REVEAL));
    const leaning = art && (Math.abs(tiltX * reveal - tx) > 0.02 || Math.abs(tiltY * reveal - ty) > 0.02);
    if (form >= 1 && (!art || reveal >= 1) && !leaning && now - stirred > 1000 && now - drawn < 66) return;
    drawn = now;
    U.uTime.value = reduce ? 0 : t;
    U.uForm.value = form; U.uReveal.value = reveal;
    // sway while gathering, settling square to the viewer by the time the figure is whole
    points.rotation.y = reduce ? 0 : Math.sin(t * 0.35) * 0.32 * (art ? 1 - form : 1);
    auraPts.rotation.z = t * 0.03;
    if (art) {
      art.style.opacity = (reveal * reveal * (3 - 2 * reveal)).toFixed(3);
      tx += (tiltX * reveal - tx) * 0.06; ty += (tiltY * reveal - ty) * 0.06;
      art.style.transform = `translate(-50%, -50%) perspective(900px) rotateX(${tx.toFixed(2)}deg) rotateY(${ty.toFixed(2)}deg)`;
      art.classList.toggle('lit', reveal >= 1 && !reduce);
    }
    renderer.render(scene, camera);
  });
  return {
    count: n, fromEmblem: emblem,
    reform() { formStart = clock.getElapsedTime(); },
    dispose() {
      renderer.setAnimationLoop(null); ro.disconnect();
      container.removeEventListener('pointermove', onTilt); container.removeEventListener('pointerleave', onUntilt); window.removeEventListener('deviceorientation', onOrient);
      geo.dispose(); mat.dispose(); ag.dispose(); renderer.dispose(); renderer.forceContextLoss(); container.innerHTML = '';
    },
  };
}
