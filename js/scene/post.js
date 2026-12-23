// The frame's last step, shared by the walks, the Lila scenes and the cosmos. With the bloom on, a composer draws
// into a multisampled target (once a composer draws, the canvas's own antialiasing does nothing) and its OutputPass
// applies the tone mapping and the colour space at the end. With the bloom off the scene is drawn straight to the
// canvas: no full-screen passes at all, and the renderer applies the same tone mapping and colour space itself
// (the scenes' own shaders take them through SHADER_OUT). And a shader piece for the photographed skies.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { gfxPhone } from './gfx.js';

// the end of a custom shader's main(): tone mapped and encoded like the built-in materials when drawn straight to the
// canvas (inside the composer the renderer leaves both to the OutputPass, and these lines do nothing)
export const SHADER_OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

// an equirectangular sky's texel in direction d (the photographed skies). On WebGL2 the mip level comes from whichever
// of two copies of the longitude is smooth here (one wraps behind the viewer, the other in front), so the line where
// it wraps does not drop to the smallest mip; on WebGL1 the sky has no mips and this is a plain lookup
export const SKY_TEXEL = `vec4 skyTexel(sampler2D map, vec3 d){
  vec2 uv = vec2(atan(d.z, d.x) * .1591549 + .5, asin(clamp(d.y, -1., 1.)) * .3183099 + .5);
#if __VERSION__ >= 300
  vec2 gx = dFdx(uv), gy = dFdy(uv); float u2 = fract(uv.x + .5), ax = dFdx(u2), ay = dFdy(u2);
  if (abs(ax) < abs(gx.x)) gx.x = ax;
  if (abs(ay) < abs(gy.x)) gy.x = ay;
  return textureGrad(map, uv, gx, gy);
#else
  return texture2D(map, uv);
#endif
}
`;

// ---- the film grade of the walking worlds: after the tone mapping, in the colours the screen shows. A split tone
// (cool in the shadows, warm in the light), a little more contrast and a little less saturation, a vignette and a
// fine moving grain; tint: the season's cast (weather.js). One full-screen pass, only where the bloom's composer
// already draws (without it, the same look comes from a CSS filter and a vignette overlay: lokaWorld.js) ----
const GRADE = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uVig: { value: 0.55 }, uGrain: { value: 0.035 }, uWarm: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig, uGrain, uWarm; uniform vec3 uTint; varying vec2 vUv;
  void main() {
    vec4 s = texture2D(tDiffuse, vUv); vec3 c = s.rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c *= mix(vec3(1.), mix(vec3(0.92, 0.99, 1.06), vec3(1.08, 1.0, 0.88), smoothstep(0.15, 0.85, l)), uWarm);
    c = (c - 0.5) * 1.08 + 0.5; c = mix(vec3(l), c, mix(1.16, 0.92, uWarm)); c *= uTint;
    vec2 d = vUv - 0.5; c *= 1.0 - uVig * (0.35 + 0.65 * uWarm) * dot(d, d) * 1.5;
    float n = fract(sin(dot(vUv * 1000.0 + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453); c += (n - 0.5) * uGrain;
    gl_FragColor = vec4(clamp(c, 0.0, 1.0), s.a);
  }`,
};

// warm: how much of the split tone is laid on (Vaikuntha's marble keeps its white, its colours their fullness)
// grade: the film grade above (the walking worlds ask for it; the cosmos and the Lila scenes do not)
export function post(renderer, scene, camera, bloom, { grade = false, warm = 1 } = {}) {
  // (a phone smooths edges with 2 samples, not 4: half the memory traffic, and on its dense screen hardly seen)
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: renderer.capabilities.isWebGL2 ? (gfxPhone() ? 2 : 4) : 0 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());
  const gp = grade ? new ShaderPass(GRADE) : null; if (gp) { gp.uniforms.uWarm.value = warm; composer.addPass(gp); }
  return {
    composer, grade: gp?.uniforms || null,
    render() { if (gp) gp.uniforms.uTime.value = performance.now() / 1000; if (bloom.enabled) composer.render(); else renderer.render(scene, camera); },
    setSize(w, h) { composer.setSize(w, h); },
    setPixelRatio(pr) { composer.setPixelRatio(pr); },
    // frees the composer's and the bloom's GPU targets while the scene sleeps; three remakes them on the next draw
    release() { composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); [bloom.renderTargetBright, ...(bloom.renderTargetsHorizontal || []), ...(bloom.renderTargetsVertical || [])].forEach((t) => t?.dispose()); },
    dispose() { composer.dispose(); bloom.dispose?.(); },
  };
}
