// The frame's last step, shared by the walks, the Lila scenes and the cosmos. With the bloom on, a composer draws
// into a multisampled target (once a composer draws, the canvas's own antialiasing does nothing) and its OutputPass
// applies the tone mapping and the colour space at the end. With the bloom off the scene is drawn straight to the
// canvas: no full-screen passes at all, and the renderer applies the same tone mapping and colour space itself
// (the scenes' own shaders take them through SHADER_OUT). And a shader piece for the photographed skies.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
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

export function post(renderer, scene, camera, bloom) {
  // (a phone smooths edges with 2 samples, not 4: half the memory traffic, and on its dense screen hardly seen)
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: renderer.capabilities.isWebGL2 ? (gfxPhone() ? 2 : 4) : 0 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());
  return {
    composer,
    render() { if (bloom.enabled) composer.render(); else renderer.render(scene, camera); },
    setSize(w, h) { composer.setSize(w, h); },
    setPixelRatio(pr) { composer.setPixelRatio(pr); },
    dispose() { composer.dispose(); bloom.dispose?.(); },
  };
}
