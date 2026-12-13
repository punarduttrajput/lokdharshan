// Day and night in Bhurloka, for the story game. The world is built in one light (the photographed evening of
// realWorlds.js); the hours are a grade over it: the exposure falls, the sun and sky light cool and dim, the fog
// darkens, and a night sky with stars and the moon is drawn over the dome. The yatri's flame lights the ground.
// At nightfall bhutas roam (the night belongs to the bhuta-ganas, SB 3.10, 10.6); at dawn they fade.
// The four parts of the day, as the texts keep them: day, the dusk sandhya, night, and Brahma muhurta before dawn.
import * as THREE from 'three';

export const DAY_SECONDS = 300; // one day and night, in minutes of play: five
export const PARTS = [
  { id: 'day', name: 'Day', sa: 'दिवा', from: 0 },
  { id: 'dusk', name: 'Dusk', sa: 'सन्ध्या', from: 0.55 },
  { id: 'night', name: 'Night', sa: 'रात्रि', from: 0.65 },
  { id: 'dawn', name: 'Brahma muhurta', sa: 'ब्रह्म मुहूर्त', from: 0.88 },
];
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const bump = (f, c, w) => Math.max(0, 1 - Math.abs(f - c) / w);
// how far into night (0 day, 1 deep night) and how much dusk or dawn glow, at a fraction f of the day
export function hourOf(f) {
  const night = f < 0.55 ? 0 : f < 0.66 ? smooth((f - 0.55) / 0.11) : f < 0.9 ? 1 : 1 - smooth((f - 0.9) / 0.1);
  const glow = Math.max(bump(f, 0.6, 0.07), bump(f, 0.95, 0.05));
  return { night, glow, part: PARTS.reduce((m, p) => (f >= p.from ? p : m), PARTS[0]) };
}

// still: a world with no day or night (the bila-svargas, lit by jewels, SB 5.24.11): the days are counted, nothing changes
export function dayNight({ scene, renderer, Y, own }, { speed = 1, still = false } = {}) {
  if (still) {
    let f = 0, day = 0, last = null;
    return { get f() { return f; }, get part() { return last; }, get day() { return day; }, night: () => 0, dispose() {},
      update(played) { day = Math.floor((played * speed) / DAY_SECONDS + 0.04); f = ((played * speed) / DAY_SECONDS + 0.04) % 1; const p = PARTS[0], ch = p !== last; last = p; return ch ? p : null; } };
  }
  // what the world was built with, to grade from
  const hemis = [], suns = [];
  scene.traverse((o) => { if (o.isHemisphereLight) hemis.push([o, o.intensity, o.color.clone(), o.groundColor.clone()]); else if (o.isDirectionalLight) suns.push([o, o.intensity, o.color.clone()]); });
  const exp0 = renderer.toneMappingExposure, fog = scene.fog, fog0 = fog?.color.clone(), fogNow = fog0?.clone();
  if (fog) scene.userData.fogBase = fogNow; // the inner enemies' fog (ripu.js) returns to the hour's colour
  const NIGHT_SKY = new THREE.Color('#2a3d78'), NIGHT_GND = new THREE.Color('#141a26'), MOON = new THREE.Color('#9fb4ff'), DUSK = new THREE.Color('#ff8a4a'), FOG_N = new THREE.Color('#0d1628');

  // the night sky: drawn at the far plane like the photographed dome, over it, and only where nothing stands in front
  const U = { uNight: { value: 0 }, uGlow: { value: 0 }, uTime: { value: 0 } };
  const sky = new THREE.Mesh(own(new THREE.SphereGeometry(1700, 48, 24)), own(new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 vD; void main(){ vD = (modelMatrix * vec4(position, 1.)).xyz - cameraPosition; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w; }',
    fragmentShader: `uniform float uNight, uGlow, uTime; varying vec3 vD;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main(){
        vec3 d = normalize(vD); float y = clamp(d.y, -.2, 1.);
        vec3 c = mix(vec3(.07, .1, .2), vec3(.012, .02, .06), pow(max(y, 0.), .5));
        // stars: one in a cell of the sky's grid, twinkling, fewer near the hazy horizon
        vec3 g = d * 220., id = floor(g), f = fract(g) - .5; float r = h(id);
        float star = step(.985, r) * smoothstep(.12, 0., length(f)) * (.6 + .4 * sin(uTime * (1. + r * 3.) + r * 40.)) * smoothstep(.02, .25, y);
        c += vec3(.9, .95, 1.) * star * 1.6;
        // the moon, high in the east, with a soft halo
        vec3 m = normalize(vec3(.55, .5, .45)); float md = dot(d, m);
        c += vec3(1., .97, .88) * smoothstep(.9993, .9996, md) * 2.4 + vec3(.25, .32, .5) * pow(max(md, 0.), 60.) * .5;
        // the dusk and the dawn: a band of fire low on the horizon
        c = mix(c, vec3(1., .45, .2), uGlow * exp(-max(y, 0.) * 9.) * (1. - uNight * .5));
        gl_FragColor = vec4(c, clamp(uNight * .97 + uGlow * .35, 0., 1.));
        // (both do nothing inside the bloom's composer, which tone maps at the end; drawn straight, both are needed: post.js)
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })));
  sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);

  // the yatri's flame lights the ground around them, after dark
  const flame = new THREE.PointLight(new THREE.Color('#ffb35a'), 0, 26, 1.4);
  flame.position.set(0, 0.6, 0); (Y.y.flame || Y.y).add(flame);

  let f = 0, last = null, day = 0;
  return {
    get f() { return f; }, get part() { return last; },
    // the days lived so far in this life (each is one tithi, js/life/tithi.js)
    get day() { return day; },
    // played: the life's seconds of play; returns the part of the day when it changes, else null
    update(played, t) {
      day = Math.floor((played * speed) / DAY_SECONDS + 0.04); f = ((played * speed) / DAY_SECONDS + 0.04) % 1;
      const H = hourOf(f), n = H.night, gw = H.glow;
      U.uNight.value = n; U.uGlow.value = gw; U.uTime.value = t;
      sky.visible = n > 0.001 || gw > 0.001;
      renderer.toneMappingExposure = exp0 * (1 - n * 0.42);
      hemis.forEach(([o, i, c, g]) => { o.intensity = i * (1 - n * 0.35); o.color.copy(c).lerp(NIGHT_SKY, n * 0.85); o.groundColor.copy(g).lerp(NIGHT_GND, n); });
      suns.forEach(([o, i, c]) => { o.intensity = i * (1 - n * 0.85); o.color.copy(c).lerp(DUSK, gw * 0.6).lerp(MOON, n); });
      if (fog) { fogNow.copy(fog0).lerp(DUSK, gw * 0.25).lerp(FOG_N, n * 0.9); scene.userData.fogBase = fogNow; if (!scene.userData.ripuFog) fog.color.copy(fogNow); }
      flame.intensity = n * 60;
      const changed = H.part !== last; last = H.part;
      return changed ? H.part : null;
    },
    night: () => hourOf(f).night,
    dispose() {
      renderer.toneMappingExposure = exp0; hemis.forEach(([o, i, c, g]) => { o.intensity = i; o.color.copy(c); o.groundColor.copy(g); }); suns.forEach(([o, i, c]) => { o.intensity = i; o.color.copy(c); });
      if (fog) { fog.color.copy(fog0); scene.userData.fogBase = fog0; } scene.remove(sky); flame.parent?.remove(flame);
    },
  };
}
