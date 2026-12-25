// Shader plumbing shared by every material of the campus.
//
// The scene is drawn into two colour targets at once:
//   0  direct light, reflections, emission and fog
//   1  diffuse ambient light only (on water: the mirrored sky, with alpha 0)
// so that screen-space ambient occlusion (pipeline.js) darkens the ambient light and nothing else:
// sunlit walls stay bright, and corners, soffits and courtyards get their depth.
// three.js materials are extended in one place, by patching the shader chunks they include.
//
// Standard materials additionally get large-scale occlusion from the sky-visibility volume
// (skyvis.js) and the light pools of the street lamps at night. `campusLit(material)` wires both.
import * as THREE from 'three';
import { CASCADES } from './sun.js';

export const SHARED = {
  uSplit: { value: 1 }, // 1: ambient light goes to target 1; 0: single-target rendering (reflections, thumbnails)
  uSkyVis: { value: null }, // sky-visibility atlas
  uSkyVisRect: { value: new THREE.Vector4(0, 0, 1, 1) }, // minX, minZ, 1/sizeX, 1/sizeZ (world metres)
  uSkyVisOn: { value: 0 },
  uLampMap: { value: null }, // light received on the ground from the street lamps
  uLampRect: { value: new THREE.Vector4(0, 0, 1, 1) },
  uLamps: { value: 0 }, // street lamps, 0 = off
  uNight: { value: 0 }, // interior lights
  uTime: { value: 0 },
  uSunDirW: { value: new THREE.Vector3(0, 1, 0) },
  uSunLit: { value: new THREE.Color(1, 1, 1) }, // direct light colour × intensity
  uBounce: { value: 0.05 }, // extra sunlight bounced off the ground close by; the general share is in the environment map
  uNoise: { value: null }, // tileable noise, four independent channels
  uTurf: { value: null }, // measured tone of the grass, alpha = measured (campus/turf.js)
  uBlades: { value: new THREE.Vector4(0, 0, 0, 0) }, // eye position and reach of the blades of grass, 0 = none (blades.js)
  uTurfRect: { value: new THREE.Vector4(0, 0, 0, 0) }, // minX, minY, 1/sizeX, 1/sizeY (map metres)
};

// Heights (metres) of the horizontal layers of the sky-visibility volume; the atlas is 4 × 2 tiles.
export const VIS_LAYERS = [0.6, 4, 9, 15, 22, 30, 40, 54];

export const COMMON_GLSL = /* glsl */`
// a highlighted building glows mostly along its outlines, so that its materials stay readable
#define HIGHLIGHT_RIM (0.28 + 0.9 * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0))
uniform float uSplit;
uniform sampler2D uSkyVis;
uniform vec4 uSkyVisRect;
uniform float uSkyVisOn;
uniform sampler2D uLampMap;
uniform vec4 uLampRect;
uniform float uLamps;
uniform vec3 uSunDirW;
uniform vec3 uSunLit;
uniform float uBounce;

vec3 campusWorldPos(vec3 viewPos) { return cameraPosition + viewPos * mat3(viewMatrix); }
vec3 campusWorldDir(vec3 viewDir) { return viewDir * mat3(viewMatrix); }

const float VIS_H[8] = float[8](${VIS_LAYERS.map((h) => h.toFixed(1)).join(', ')});

vec4 visTile(vec2 uv, int i) {
  vec2 t = vec2(float(i & 3), float(i >> 2));
  uv = clamp(uv, vec2(0.004), vec2(0.996));
  return texture2D(uSkyVis, (uv + t) * vec2(0.25, 0.5));
}

// xyz: mean direction of the visible sky (length = share), w: visible share of the sky
vec4 skyVisibility(vec3 p) {
  vec2 uv = (p.xz - uSkyVisRect.xy) * uSkyVisRect.zw;
  vec2 e = smoothstep(vec2(0.0), vec2(0.03), uv) * smoothstep(vec2(0.0), vec2(0.03), 1.0 - uv);
  float inside = e.x * e.y * uSkyVisOn;
  vec4 open = vec4(0.0, 0.5, 0.0, 1.0);
  if (inside <= 0.0) return open;
  int i = 0;
  for (int k = 1; k < 7; k++) if (p.y > VIS_H[k]) i = k;
  float f = clamp((p.y - VIS_H[i]) / (VIS_H[i + 1] - VIS_H[i]), 0.0, 1.0);
  vec4 v = mix(visTile(uv, i), visTile(uv, i + 1), f);
  v.xyz = v.xyz * 2.0 - 1.0;
  v = mix(v, open, smoothstep(50.0, 60.0, p.y));
  return mix(open, v, inside);
}
`;

const LIGHT_END = /* glsl */`
#ifdef CAMPUS_LIT
{
  vec3 cwN = campusWorldDir(geometryNormal);
  vec3 cwP = campusWorldPos(geometryPosition);
  #ifdef CAMPUS_INTERIOR
  // a lit room: even light from the ceiling lamps, some daylight reflected by floor and walls, the same all day
  irradiance = vec3(1.0, 0.975, 0.93) * (1.18 + 0.46 * cwN.y + 0.12 * cwN.x) * CAMPUS_INTERIOR;
  #if defined( RE_IndirectSpecular )
    radiance = vec3(0.30, 0.31, 0.31) * (0.6 + 0.6 * smoothstep(-0.2, 0.9, campusWorldDir(reflect(-geometryViewDir, geometryNormal)).y));
  #endif
  #else
  vec4 cVis = skyVisibility(cwP + cwN * CAMPUS_VIS_OFFSET);
  // diffuse: share of the unoccluded sky irradiance that reaches this normal
  float cUp = 0.5 + 0.5 * cwN.y;
  float cE = max(0.5 * cVis.w + dot(cVis.xyz, cwN), 0.0) / max(cUp, 0.08);
  float cOcc = mix(cVis.w * 0.75, clamp(cE, 0.0, 1.0), smoothstep(0.05, 0.4, cUp));
  irradiance *= mix(0.07, 1.0, cOcc);
  // light thrown back by the sunlit walls and paving around: strongest in half-open courts
  irradiance += uSunLit * vec3(1.0, 0.96, 0.88) * (max(uSunDirW.y, 0.1) * 0.32 * cVis.w * (1.0 - cVis.w));
  // sunlight bounced from the surrounding ground: strongest on faces that look down or sideways
  float cGround = clamp(cVis.w * 1.25 - 0.1, 0.0, 1.0) * max(uSunDirW.y, 0.0);
  irradiance += uSunLit * vec3(1.0, 0.95, 0.86) * (uBounce * cGround * (1.0 - cUp) * (1.0 - 0.6 * smoothstep(0.0, 45.0, cwP.y)));
  // reflections: the sky is only visible inside a cone around the mean open direction
  #if defined( RE_IndirectSpecular )
    vec3 cR = campusWorldDir(reflect(-geometryViewDir, geometryNormal));
    float cCos = 1.0 - cVis.w;
    float cSpec = smoothstep(cCos - 0.3, cCos + 0.22, dot(normalize(cVis.xyz + vec3(0.0, 1e-4, 0.0)), cR) + 0.12 * material.roughness);
    cSpec = mix(cSpec, 1.0, smoothstep(0.93, 1.0, cVis.w));
    radiance = mix(irradiance * 0.11, radiance, cSpec);
  #endif
  #ifdef USE_LAMPS
  if (uLamps > 0.0) {
    vec3 cL = texture2D(uLampMap, (cwP.xz - uLampRect.xy) * uLampRect.zw).rgb;
    irradiance += cL * cL * uLamps * 8.0 * (0.42 + 0.58 * abs(cwN.y)) * exp(-max(cwP.y - 0.4, 0.0) * 0.21);
  }
  #endif
  #endif
}
#endif
`;

let installed = false;

/** Patch the three.js shader chunks. Must run before the first material compiles. */
export function installChunks() {
  if (installed) return;
  installed = true;
  const C = THREE.ShaderChunk;
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace('#define SUN_LIGHT_CASCADES 2', `#define SUN_LIGHT_CASCADES ${CASCADES}`);
  C.clipping_planes_pars_fragment = `layout(location = 1) out highp vec4 gAmbient;\n${C.clipping_planes_pars_fragment}`;
  C.opaque_fragment = C.opaque_fragment.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', /* glsl */`
vec3 campusAmb = vec3(0.0);
#ifdef CAMPUS_LIT
  #ifdef CAMPUS_MIRROR
    campusAmb = reflectedLight.indirectSpecular * uSplit;
  #else
    campusAmb = reflectedLight.indirectDiffuse * uSplit;
  #endif
#endif
gl_FragColor = vec4( max(outgoingLight - campusAmb, vec3(0.0)), diffuseColor.a );
gAmbient = vec4( campusAmb, diffuseColor.a );
#ifdef CAMPUS_MIRROR
  gAmbient.a = 1.0 - uSplit; // water: the pipeline completes the reflection
#endif`);
  C.fog_fragment = C.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',
    'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );\n\tgAmbient.rgb *= 1.0 - fogFactor;');
  C.lights_fragment_end = LIGHT_END + C.lights_fragment_end;
}

const SHARED_KEYS = ['uSplit', 'uSkyVis', 'uSkyVisRect', 'uSkyVisOn', 'uLampMap', 'uLampRect', 'uLamps', 'uSunDirW', 'uSunLit', 'uBounce'];

/**
 * Prepare a MeshStandardMaterial for the campus lighting. `patch(shader)` may edit the shader further;
 * `key` must identify the patch, because programs are cached by it.
 */
export function campusLit(mat, { key = '', patch = null, visOffset = 1.6, lamps = true, interior = 0, mirror = false } = {}) {
  mat.defines = { ...(mat.defines || {}), CAMPUS_LIT: 1, CAMPUS_VIS_OFFSET: visOffset.toFixed(2) };
  if (lamps) mat.defines.USE_LAMPS = 1;
  if (mirror) mat.defines.CAMPUS_MIRROR = 1;
  if (interior) mat.defines.CAMPUS_INTERIOR = interior.toFixed(2); // strength of the room's own light
  mat.onBeforeCompile = (shader) => {
    for (const k of SHARED_KEYS) shader.uniforms[k] = SHARED[k];
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${COMMON_GLSL}`);
    patch?.(shader);
  };
  mat.customProgramCacheKey = () => `campus|${key}`;
  return mat;
}

/** Declaration every hand-written fragment shader drawn into the scene needs, plus its companion write. */
export const OUT_DECL = 'layout(location = 1) out highp vec4 gAmbient;\n';
