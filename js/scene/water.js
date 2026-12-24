// Bhurloka's rivers, lake and sea: one sheet of water (realWorlds.js), given what makes water read as water.
// - Clear shallows: how deep the water stands over the ground is known everywhere (the ground's own heights, kept as a
//   small texture), so where it is shallow the sheet thins until the sand and pebbles of the bed show through, deepening
//   to the water's own colour; a line of foam laps at the very edge.
// - Reflections: on a computer, the world (less its small things) drawn once more, mirrored in the water's plane, at
//   0.4 of the screen's size, again only when the view has changed (the banks, the bridges, the trees and the hills stand upside down in the river, rippled);
//   how much of it shows goes by the angle (Fresnel), so it is a mirror at a glance along the water and clear looking
//   down. On a phone or Graphics: Low, the sky's own reflection the material already has.
// - The sun's glitter: a sharp highlight off the ripples, and sparkles off finer ones, as bright as the hour leaves the
//   sun (the bloom spreads them).
import * as THREE from 'three';

// water: { mat, mesh, level, grid, dir, light, i0 } (realWorlds.js); lite: a phone or Graphics: Low (no mirror)
export function createWater({ renderer, scene, camera, own }, water, { lite = false } = {}) {
  const { mat, level } = water, g = water.grid();
  // the depth over the ground, 0–8 m, one texel per vertex of the ground (grid.h: rows along z, (n + 1)²)
  const N = g.n + 1, d8 = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) d8[i] = Math.round(Math.max(0, Math.min(1, (level - g.h[i]) / 8)) * 255);
  const depth = own(new THREE.DataTexture(d8, N, N, THREE.RedFormat, THREE.UnsignedByteType));
  depth.magFilter = depth.minFilter = THREE.LinearFilter; depth.needsUpdate = true;
  // the flow map: which way the water runs at each texel, and how fast (water.flow, realWorlds.js; still water 0)
  const f8 = new Uint8Array(N * N * 2).fill(128);
  if (water.flow) for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
    const i = iz * N + ix; if (d8[i] === 0) continue;
    const [fx, fz] = water.flow(g.x0 + ix * g.cell, g.z0 + iz * g.cell); f8[i * 2] = Math.round(fx * 127 + 128); f8[i * 2 + 1] = Math.round(fz * 127 + 128);
  }
  const flowMap = own(new THREE.DataTexture(f8, N, N, THREE.RGFormat, THREE.UnsignedByteType));
  flowMap.magFilter = flowMap.minFilter = THREE.LinearFilter; flowMap.needsUpdate = true;

  const U = {
    uDep: { value: depth }, uFlowM: { value: flowMap }, uDepX: { value: new THREE.Vector4(g.x0, g.z0, 1 / g.cell, N) },
    uRefl: { value: null }, uReflOn: { value: 0 }, uTexM: { value: new THREE.Matrix4() },
    uSunD: { value: water.dir.clone() }, uSunC: { value: new THREE.Color('#ffd49a') }, uLit: { value: 1 }, uWT: { value: 0 },
  };
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev?.(sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vWW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vWW = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = `varying vec3 vWW;
uniform sampler2D uDep, uRefl, uFlowM; uniform vec4 uDepX; uniform float uReflOn, uLit, uWT; uniform mat4 uTexM; uniform vec3 uSunD, uSunC;
// the current here (world x, z; length 0..1), and the two half-cycles the ripples are slid along it by: each layer is
// slid for a while and then faded out as the other comes in, so they never stretch too far (a flow map)
vec2 flowHere() { vec2 u = ((vWW.xz - uDepX.xy) * uDepX.z + .5) / uDepX.w; return texture2D(uFlowM, u).rg * (255. / 127.) - (128. / 127.); }
vec3 flowPhase() { float p0 = fract(uWT * .3), p1 = fract(uWT * .3 + .5); return vec3(p0, p1, abs(p0 * 2. - 1.)); }
` + sh.fragmentShader.replace('#include <opaque_fragment>', `{
  vec3 V = normalize(cameraPosition - vWW);
  vec3 Nw = normalize((vec4(normal, 0.) * viewMatrix).xyz); // the rippled normal, in the world
  float F = .02 + .98 * pow(1. - max(dot(Nw, V), 0.), 5.);
  // how deep (beyond the ground's edge, deep)
  vec2 du = ((vWW.xz - uDepX.xy) * uDepX.z + .5) / uDepX.w;
  float dep = (du.x < 0. || du.y < 0. || du.x > 1. || du.y > 1.) ? 8. : texture2D(uDep, du).r * 8.;
  if (uReflOn > .5) {
    vec4 rc = uTexM * vec4(vWW, 1.);
    vec2 ru = rc.xy / rc.w + Nw.xz * .03;
    vec3 rf = texture2D(uRefl, ru).rgb * vec3(.86, .93, .92); // (seen through the water's own tint)
    vec2 eg = smoothstep(vec2(0.), vec2(.06), ru) * smoothstep(vec2(0.), vec2(.06), 1. - ru); // (fading at the mirror's edge)
    outgoingLight = mix(outgoingLight, rf, clamp(F * 1.1, 0., .95) * eg.x * eg.y);
  }
  // the sun off the ripples, and off finer ones in sparkles
  vec3 nf = texture2D(normalMap, vWW.xz * .9 + vec2(uWT * .05, uWT * -.031)).xyz * 2. - 1.;
  vec3 Ng = normalize(Nw + vec3(nf.x, 0., nf.y) * .45);
  float gl = pow(max(dot(reflect(-V, Nw), uSunD), 0.), 260.) * 2.5 + pow(max(dot(reflect(-V, Ng), uSunD), 0.), 1400.) * 28.;
  outgoingLight += uSunC * gl * uLit;
  // clear in the shallows, a touch greener; foam lapping at the edge
  float clear = smoothstep(.05, 1.5, dep);
  outgoingLight *= mix(vec3(.9, 1.04, .98), vec3(1.), clear);
  float lap = .12 + .08 * sin(uWT * 1.4 + vWW.x * .35 + vWW.z * .27);
  float fo = (1. - smoothstep(0., lap, dep)) * (.45 + .55 * smoothstep(.35, .75, nf.z * .5 + .5));
  // and on a running river, flecks and streaks of foam carried down with the current
  { vec2 fl = flowHere(); vec3 ph = flowPhase(); float fs = min(1., length(fl));
    float sk = mix(texture2D(normalMap, vWW.xz * vec2(.11, .11) - fl * ph.x * .6).x, texture2D(normalMap, vWW.xz * .11 - fl * ph.y * .6 + .5).x, ph.z);
    fo = max(fo, smoothstep(.6, .8, sk) * fs * .55 * clear); }
  outgoingLight = mix(outgoingLight, vec3(.78, .8, .78) * (.25 + .75 * uLit), fo * .55);
  diffuseColor.a = max(max(mix(.1, 1., clear), F * .9), fo * .7);
}
#include <opaque_fragment>`);
    // the ripples (the liquid's two sliding layers, realWorlds.js) carried along by the current where the river runs
    const RIPPLES = 'vec3 mapN = ( texture2D( normalMap, vNormalMapUv + uFlow ).xyz + texture2D( normalMap, vNormalMapUv * 1.63 - uFlow * vec2( -.6, 1.4 ) ).xyz ) - 1.0;';
    sh.fragmentShader = sh.fragmentShader.replace(RIPPLES, `${RIPPLES}
      { vec2 fl = flowHere(); vec3 ph = flowPhase(); float fs = min(1., length(fl)); vec2 adv = vec2(fl.x, -fl.y) * .3;
        vec3 fa = texture2D(normalMap, vNormalMapUv * 1.3 - adv * ph.x).xyz, fb = texture2D(normalMap, vNormalMapUv * 1.3 - adv * ph.y + .37).xyz;
        mapN = mix(mapN, (mix(fa, fb, ph.z) * 2. - 1.) * vec3(1.5, 1.5, 1.), fs); }`);
  };
  const key0 = mat.customProgramCacheKey?.bind(mat);
  mat.customProgramCacheKey = () => (key0 ? key0() : '') + '|water';
  mat.transparent = true; mat.needsUpdate = true;
  const mesh = () => water.mesh;
  if (mesh()) mesh().renderOrder = -1; // first of the see-through things: the glows over the river draw on it

  // ---- the mirror (after three.js's Reflector: the eye reflected in the plane, its near plane tilted to the water's
  // so nothing under the water is drawn) ----
  let rt = null, gone = false; // (gone: there was a mirror, and it was given up)
  const mirror = new THREE.PerspectiveCamera(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4();
  const N0 = new THREE.Vector3(0, 1, 0), P0 = new THREE.Vector3(), cp = new THREE.Vector3(), look = new THREE.Vector3(), tgt = new THREE.Vector3(), rot = new THREE.Matrix4();
  const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const size = new THREE.Vector2();
  if (!lite) {
    rt = own(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0 }));
    rt.texture.generateMipmaps = false; U.uRefl.value = rt.texture;
  }
  // what the mirror leaves out: the small things (grass, flowers, petals, diyas, pots, pebbles, the motes of light),
  // which a rippled reflection would not show but which are most of what is drawn. Found again every few hundred
  // frames, as models arrive and creatures come and go
  let small = null, smallAt = 0, clock = 0; const shown = [];
  const sc = new THREE.Vector3();
  const smallThings = () => {
    const out = [];
    scene.traverse((o) => {
      if (o.isPoints) { out.push(o); return; }
      if (!o.isMesh || o.isSkinnedMesh || o === water.mesh || !o.geometry) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      o.getWorldScale(sc); const r = o.geometry.boundingSphere.radius * Math.max(sc.x, sc.y, sc.z);
      if (r < (o.isInstancedMesh ? 1.2 : 0.9)) out.push(o);
    });
    shown.length = out.length; return out;
  };
  const reflect = () => {
    const m = mesh(); if (!rt || !m || !m.visible) { U.uReflOn.value = 0; return; }
    camera.getWorldPosition(cp); P0.set(cp.x, level, cp.z);
    if (cp.y <= level + 0.05) { U.uReflOn.value = 0; return; }
    renderer.getDrawingBufferSize(size); const w = Math.max(64, Math.round(size.x / 3)), h = Math.max(64, Math.round(size.y / 3));
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    // the eye and what it looks at, reflected in the plane y = level
    mirror.position.set(cp.x, 2 * level - cp.y, cp.z);
    rot.extractRotation(camera.matrixWorld); look.set(0, 0, -1).applyMatrix4(rot).add(cp); tgt.set(look.x, 2 * level - look.y, look.z);
    mirror.up.set(0, 1, 0).applyMatrix4(rot); mirror.up.y = -mirror.up.y;
    mirror.lookAt(tgt); mirror.far = camera.far; mirror.near = camera.near; mirror.updateMatrixWorld();
    // a little wider than the eye's: kept between refreshes, it still covers the water as the view turns
    mirror.fov = Math.min(110, camera.fov * 1.3); mirror.aspect = camera.aspect; mirror.updateProjectionMatrix();
    U.uTexM.value.copy(BIAS).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
    // the near plane laid along the water (Lengyel's oblique frustum)
    plane.setFromNormalAndCoplanarPoint(N0, P0).applyMatrix4(mirror.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = mirror.projectionMatrix.elements;
    q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w;
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
    const was = renderer.getRenderTarget(), autoShadow = renderer.shadowMap.autoUpdate, need = renderer.shadowMap.needsUpdate;
    if (!small || clock - smallAt > 300) { small = smallThings(); smallAt = clock; }
    for (let i = 0; i < small.length; i++) { shown[i] = small[i].visible; small[i].visible = false; }
    m.visible = false; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, mirror);
    renderer.setRenderTarget(was); m.visible = true; renderer.shadowMap.autoUpdate = autoShadow; renderer.shadowMap.needsUpdate = need;
    for (let i = 0; i < small.length; i++) small[i].visible = shown[i];
    U.uReflOn.value = 1; seen.copy(camera.matrixWorld); since = 0;
  };
  // the mirror is drawn again only when the eye has moved or turned (at most every third frame), and now and then
  // for what moves in the world; between, the last one is used with the camera it was drawn from, so the
  // reflections stay where they belong
  const seen = new THREE.Matrix4(); let since = 1e9;
  const moved = () => { const a = seen.elements, b = camera.matrixWorld.elements; let d = 0; for (let i = 0; i < 12; i++) d = Math.max(d, Math.abs(a[i] - b[i])); return Math.max(d, Math.abs(a[12] - b[12]) / 6, Math.abs(a[13] - b[13]) / 6, Math.abs(a[14] - b[14]) / 6) > 0.02; };
  return {
    // each frame, just before the world is drawn
    update(t) {
      U.uWT.value = t; clock++;
      const lit = Math.max(0, Math.min(1, water.light ? water.light.intensity / water.i0 : 1)); U.uLit.value = lit * lit;
      since++;
      if (rt && since >= 3 && (since >= 30 || moved())) reflect();
    },
    get mirror() { return !!rt; },
    // (Graphics: Auto, when the frame rate cannot keep up: lokaWorld's adapt gives the mirror up first)
    get off() { return gone; },
    set off(v) { if (v && rt) { rt = null; gone = true; U.uReflOn.value = 0; } },
  };
}

// The same water where it stands above the sea's level, in a channel or a tank (js/life/questFish.js): the sea's own
// material, with everything done to it above, but told its depth and its current here, since the land's map knows
// nothing of them. Its geometry needs a place on the ripples (uv: channelUV) and aSide: 0 mid-stream, 1 at the bank.
// material.userData.own: the current (x, z), the depth in the middle, and how much of it is there (0 to 1)
export function channelWater(water, flowX, flowZ, depth) {
  const mat = water.mat, c = mat.clone(), own = c.userData.own = new THREE.Vector4(flowX, flowZ, depth, 0);
  c.transparent = c.depthWrite = true; // (where two pieces lie over each other, one is seen)
  c.onBeforeCompile = (sh, r) => {
    mat.onBeforeCompile(sh, r); sh.uniforms.uOwn = { value: own };
    sh.vertexShader = 'attribute float aSide; varying float vSide;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSide = aSide;');
    sh.fragmentShader = 'uniform vec4 uOwn; varying float vSide;\n' + sh.fragmentShader
      .replace(/vec2 flowHere\(\) \{[^}]*\}/, 'vec2 flowHere() { return uOwn.xy; }')
      .replace(/float dep = \(du\.x[^;]*;/, 'float dep = max(.21, uOwn.z * (1. - vSide * vSide));') // (no line of foam: so narrow a bank would only flicker with it)
      .replace(/diffuseColor\.a = max\(max\([^;]*;/, (s) => s + ' diffuseColor.a *= uOwn.w;');
  };
  c.customProgramCacheKey = () => mat.customProgramCacheKey() + '|channel';
  return c;
}
// (the sea is one sheet: this is where a point of the world lies on it)
export function channelUV(water, geo, x0 = 0, z0 = 0) {
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2), k = water.tile;
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + x0) * k; uv[i * 2 + 1] = -(p.getZ(i) + z0) * k; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
}
