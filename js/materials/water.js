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
  g *= 1.1 * k.x * mix(0.35, 1.25, smoothstep(0.34, 0.66, texture(noise, p * 0.0047 + 0.21).y)) / (1.0 + dist * 0.004); // smooth lanes between ruffled ones
  return normalize(vec3(-g.x, 1.0, -g.y));
}`;

/** `flow`: direction in which the water runs (radians, map); its cloudiness is drawn out into long streaks that way. */
export function waterMaterial({ color = '#33493c', deep = '#1d2f29', ripple = 1, scale = 1, flow = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.055, metalness: 0 });
  const hl = glow(m, () => waterMaterial({ color, deep, ripple, scale, flow })), fl = { value: flow === null ? new THREE.Vector3(1, 0, 1) : new THREE.Vector3(Math.cos(flow), -Math.sin(flow), 0.14) }, dp = { value: new THREE.Color(deep) }, rp = { value: new THREE.Vector2(ripple, scale) };
  campusLit(m, {
    key: 'water', visOffset: 1.2, mirror: true,
    patch(shader) {
      Object.assign(shader.uniforms, { uNoise: SHARED.uNoise, uHighlight: hl, uDeep: dp, uRipple: rp, uFlow: fl });
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\nuniform sampler2D uNoise; uniform vec3 uHighlight; uniform vec3 uDeep; uniform vec2 uRipple; uniform vec3 uFlow;\n${RIPPLE_GLSL}`)
        .replace('#include <color_fragment>', /* glsl */`
  vec3 wP = campusWorldPos(-vViewPosition);
  vec2 wQ = vec2(dot(wP.xz, uFlow.xy) * uFlow.z, dot(wP.xz, vec2(-uFlow.y, uFlow.x))) * uRipple.y;
  vec4 wA = texture2D(uNoise, wQ * 0.011), wB = texture2D(uNoise, wQ * 0.043 + 0.4);
  diffuseColor.rgb = mix(diffuseColor.rgb, uDeep, smoothstep(0.2, 0.85, wA.x * 0.7 + wB.y * 0.3));`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize(mat3(viewMatrix) * rippleNormal(uNoise, wP.xz, vViewPosition.z, uRipple));')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n  material.specularColor = vec3(0.022); material.specularColorBlended = vec3(0.022);')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += uHighlight;')
        // The body is lit through the surface: what the surface mirrors is missing below it, and the light spreads sideways between
        // the floating silt, so that a shadow on the water is only half as deep as one on the ground.
        .replace('#include <lights_fragment_end>', /* glsl */`#include <lights_fragment_end>
  {
    float wF = 0.022 + 0.978 * pow(1.0 - clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0), 5.0), wO = skyVisibility(wP + vec3(0.0, 1.2, 0.0)).w;
    vec3 wL = uSunLit * (max(uSunDirW.y, 0.0) * RECIPROCAL_PI * 0.9) * diffuseColor.rgb * wO * wO;
    reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, wL, 0.55) * (1.0 - wF);
    reflectedLight.indirectDiffuse *= 1.0 - wF;
  }`);
    },
  });
  return m;
}
