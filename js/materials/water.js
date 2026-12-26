// Still water: a dark body colour under a mirror of the sky environment, broken by small ripples.
// The ripples do not move, because the map only draws a new frame when something changes.
// The mirror image goes to the second colour target (alpha 0 marks water there), so that the pipeline can put the
// banks, trees and buildings seen on the screen into it.
import * as THREE from 'three';
import { SHARED, campusLit, glow } from '../render/chunks.js';

export const RIPPLE_GLSL = /* glsl */`
// world-space normal of rippled water; p: metres, dist: distance from the eye, k: strength and scale
vec3 rippleNormal(sampler2D noise, vec2 p, float dist, vec2 k) {
  vec2 g = vec2(0.0);
  float a = 1.0;
  p *= k.y;
  for (int i = 0; i < 3; i++) { // slope of a sum of noises; the finest one vanishes with distance
    float f = i == 0 ? 0.021 : i == 1 ? 0.083 : 0.31, e = 0.004;
    vec2 q = p * f + float(i) * 0.37;
    float c = texture(noise, q).x;
    g += a * vec2(texture(noise, q + vec2(e, 0.0)).x - c, texture(noise, q + vec2(0.0, e)).x - c) * (i == 2 ? 1.0 - smoothstep(60.0, 260.0, dist) : 1.0);
    a *= 0.8;
  }
  g *= 1.1 * k.x / (1.0 + dist * 0.004);
  return normalize(vec3(-g.x, 1.0, -g.y));
}`;

export function waterMaterial({ color = '#33493c', deep = '#1d2f29', ripple = 1, scale = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.055, metalness: 0 });
  const hl = glow(m, () => waterMaterial({ color, deep, ripple, scale })), dp = { value: new THREE.Color(deep) }, rp = { value: new THREE.Vector2(ripple, scale) };
  campusLit(m, {
    key: 'water', visOffset: 1.2, mirror: true,
    patch(shader) {
      Object.assign(shader.uniforms, { uNoise: SHARED.uNoise, uHighlight: hl, uDeep: dp, uRipple: rp });
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\nuniform sampler2D uNoise; uniform vec3 uHighlight; uniform vec3 uDeep; uniform vec2 uRipple;\n${RIPPLE_GLSL}`)
        .replace('#include <color_fragment>', /* glsl */`
  vec3 wP = campusWorldPos(-vViewPosition);
  vec4 wA = texture2D(uNoise, wP.xz * 0.011 * uRipple.y), wB = texture2D(uNoise, wP.xz * 0.043 * uRipple.y + 0.4);
  diffuseColor.rgb = mix(diffuseColor.rgb, uDeep, smoothstep(0.2, 0.85, wA.x * 0.7 + wB.y * 0.3));`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize(mat3(viewMatrix) * rippleNormal(uNoise, wP.xz, vViewPosition.z, uRipple));')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n  material.specularColor = vec3(0.022); material.specularColorBlended = vec3(0.022);')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += uHighlight;');
    },
  });
  return m;
}
