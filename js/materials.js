// Shader patches shared by many materials (injected with onBeforeCompile, so the stock three.js
// lighting, shadows, fog and tone mapping keep working).
//  - Ground surfaces sample a baked ambient-occlusion map in world space: soft contact shadows around
//    building footprints (red channel) and under trees (green channel).
//  - Building materials get a vertical occlusion gradient (darker towards the ground, as in physical
//    massing models), night-time window light from their emissive map, and a per-material highlight colour.
//    Interior materials (lit: true) keep their emissive glow by day as well: rooms lit by their own lamps.
import * as THREE from 'three';

export const SHARED = {
  uAoMap: { value: null },
  uAoRect: { value: new THREE.Vector4(0, 0, 1, 1) }, // minX, minY, 1/size, 1/size (map metres)
  uAoStrength: { value: 0.62 },
  uTreeAo: { value: 1 },
  uNight: { value: 0 }, // window light multiplier
};

const patched = new WeakSet();
const highlightOf = new WeakMap();

export function highlightUniform(mat) { return highlightOf.get(mat) || null; }

export function patchGround(mat) {
  if (patched.has(mat)) return mat;
  patched.add(mat);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uAoMap = SHARED.uAoMap;
    shader.uniforms.uAoRect = SHARED.uAoRect;
    shader.uniforms.uAoStrength = SHARED.uAoStrength;
    shader.uniforms.uTreeAo = SHARED.uTreeAo;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec4 uAoRect;\nvarying vec3 vAoUvH;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  {
    vec4 aoWp = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      aoWp = instanceMatrix * aoWp;
    #endif
    aoWp = modelMatrix * aoWp;
    vAoUvH = vec3((aoWp.x - uAoRect.x) * uAoRect.z, (-aoWp.z - uAoRect.y) * uAoRect.w, aoWp.y);
  }`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uAoMap;\nuniform float uAoStrength;\nuniform float uTreeAo;\nvarying vec3 vAoUvH;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  {
    vec4 aoS = texture2D(uAoMap, vAoUvH.xy);
    float aoV = aoS.r * mix(1.0, aoS.g, uTreeAo);
    aoV = mix(1.0, aoV, uAoStrength * (1.0 - smoothstep(0.6, 2.5, vAoUvH.z)));
    diffuseColor.rgb *= aoV;
  }`);
  };
  mat.customProgramCacheKey = () => 'campus-ground-ao-1';
  return mat;
}

export function patchBuilding(mat, { gradient = true, lit = false } = {}) {
  if (patched.has(mat)) return mat;
  patched.add(mat);
  const hl = { value: new THREE.Color(0, 0, 0) };
  highlightOf.set(mat, hl);
  mat.polygonOffset = true; // keeps the edge lines drawn on top of the faces they outline
  mat.polygonOffsetFactor = 1;
  mat.polygonOffsetUnits = 1;
  const grad = gradient ? 1 : 0, own = lit ? 1 : 0;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = SHARED.uNight;
    shader.uniforms.uHighlight = hl;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vBldgY;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  {
    vec4 bw = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      bw = instanceMatrix * bw;
    #endif
    vBldgY = (modelMatrix * bw).y;
  }`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;\nuniform vec3 uHighlight;\nvarying float vBldgY;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  #if ${grad}
    // contact occlusion near the ground plus a gentle full-height gradient
    diffuseColor.rgb *= mix(0.66, 1.0, smoothstep(0.0, 6.5, vBldgY)) * mix(0.93, 1.0, smoothstep(4.0, 45.0, vBldgY));
  #endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  #if ${own}
    totalEmissiveRadiance = totalEmissiveRadiance * (1.0 + 0.35 * uNight) + uHighlight;
  #else
    totalEmissiveRadiance = totalEmissiveRadiance * uNight + uHighlight;
  #endif`);
  };
  mat.customProgramCacheKey = () => `campus-bldg-3-${grad}-${own}`;
  return mat;
}
