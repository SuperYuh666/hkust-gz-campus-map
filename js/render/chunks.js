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

/** Shadow maps of the sun, side by side in one texture; three.js has two in its shader. */
export const CASCADES = 3;

/** Texture of whole numbers. A shader that expects one cannot be drawn with the empty texture that stands in for a missing one. */
export function whole(data, w, h) {
  const t = new THREE.DataTexture(data, w, h, THREE.RedIntegerFormat, THREE.UnsignedShortType);
  t.internalFormat = 'R16UI'; t.unpackAlignment = 2; t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  return t;
}

export const SHARED = {
  uSplit: { value: 1 }, // 1: ambient light goes to target 1; 0: single-target rendering (reflections, thumbnails)
  uSkyGain: { value: 1 }, // how much brighter the sky is shown, and mirrored in windows and water, than the light that comes from it (sky.js)
  uSkyVis: { value: null }, // sky-visibility volume, a 3D texture
  uSkyVisRect: { value: new THREE.Vector4(0, 0, 1, 1) }, // minX, minZ, 1/sizeX, 1/sizeZ (world metres)
  uSkyVisOn: { value: 0 },
  uLampMap: { value: null }, // light received on the ground from the street lamps
  uLampRect: { value: new THREE.Vector4(0, 0, 1, 1) },
  uLamps: { value: 0 }, // street lamps, 0 = off
  uNight: { value: 0 }, // interior lights
  uTime: { value: 0 },
  uGrain: { value: new THREE.Vector2(0, 0) }, // number of the frame; 1: frames are being averaged, so the edges of leaves may be scattered over them
  uSunDirW: { value: new THREE.Vector3(0, 1, 0) },
  uSunLit: { value: new THREE.Color(1, 1, 1) }, // direct light colour × intensity
  uSunRow: { value: [0, 1, 2].map(() => new THREE.Vector3()) }, // axes of the sunlight in the world: across, up, against it (sun.js)
  uSunBox: { value: Array.from({ length: CASCADES }, () => new THREE.Vector4(0, 0, 0, 0)) }, // of every shadow map: shift across and up, 1 / half its width
  uSunMap: { value: Array.from({ length: CASCADES }, () => new THREE.Vector4()) }, // its scale and place in the texture, offset and scale of its depth
  uBounce: { value: 0.05 }, // extra sunlight bounced off the ground close by; the general share is in the environment map
  uGroundE: { value: new THREE.Color(0, 0, 0) }, // that general share: what open ground throws at a face that looks down
  uBounceVol: { value: null }, // light thrown back by ground and walls, in units of it (bounce.js)
  uBounceOn: { value: 0 },
  uNoise: { value: null }, // tileable noise, four independent channels
  uTurf: { value: null }, // measured tone of the grass, alpha = measured (campus/turf.js)
  uBlades: { value: new THREE.Vector4(0, 0, 0, 0) }, // eye position and reach of the blades of grass, 0 = none (blades.js)
  uTurfRect: { value: new THREE.Vector4(0, 0, 0, 0) }, // minX, minY, 1/sizeX, 1/sizeY (map metres)
  uReliefTop: { value: null }, // the campus from above, lit; alpha: height (relief.js)
  uReliefSide: { value: null }, // its walls, lit; alpha: share
  uReliefRect: { value: new THREE.Vector4(0, 0, 0, 0) }, // minX, maxZ, 1/sizeX, -1/sizeZ (world metres)
  uReliefOn: { value: 0 },
  uCrownMap: { value: whole(new Uint16Array(1), 1, 1) }, uCrownList: { value: null }, // number of the tree crown a place lies under; the crowns
  uRoom: { value: new THREE.Matrix4() }, // light inside the hall (room.js): world → metres in the room
  uRoomSoft: { value: null }, uRoomSoftK: { value: new THREE.Vector4() },
  uRoomGlow: { value: null }, uRoomGlowK: { value: new THREE.Vector4() },
  uRoomOn: { value: 0 }, uRoomLamps: { value: 1 }, // is that light ready; its strength (falls as the exposure rises)
  uHazeAll: { value: new THREE.Color(0, 0, 0) }, uHazeSun: { value: new THREE.Color(0, 0, 0) }, uHazeGlow: { value: new THREE.Color(0, 0, 0) }, // light of the hazy air along the ground: everywhere, on the side of the sun, close to it
  uHazeDir: { value: new THREE.Vector3(0, 1, 0) }, // where the sun really is, also when the moon gives the light
  uFold: { value: new THREE.Vector2(0, 0) }, // while the walls are drawn from above: how far they are folded out, height of the camera
};

// Heights (metres) of the horizontal layers of the sky-visibility volume: denser near the ground, on a parabola, so that
// the shader finds the place between two layers without a search and the graphics hardware blends them.
const VIS_Q = [0.6, 2.9, 0.66];
export const VIS_LAYERS = Array.from({ length: 8 }, (_, i) => VIS_Q[0] + VIS_Q[1] * i + VIS_Q[2] * i * i);

// How much of the sky a place sees.
export const VIS_GLSL = /* glsl */`
uniform mediump sampler3D uSkyVis;
uniform vec4 uSkyVisRect;
uniform float uSkyVisOn;
float visLayer(float y) { return (sqrt(max(y - ${VIS_Q[0].toFixed(2)}, 0.0) * ${(4 * VIS_Q[2]).toFixed(3)} + ${(VIS_Q[1] ** 2).toFixed(4)}) - ${VIS_Q[1].toFixed(3)}) * ${(0.5 / VIS_Q[2]).toFixed(5)}; } // number of the layer at a height, with fraction
// inside the volume; fades towards its borders
float visInside(vec2 uv) { vec2 e = smoothstep(vec2(0.0), vec2(0.03), uv) * smoothstep(vec2(0.0), vec2(0.03), 1.0 - uv); return e.x * e.y; }
// xyz: mean direction of the visible sky (length = share), w: visible share of the sky
vec4 skyVisibility(vec3 p, float layer) {
  vec2 uv = (p.xz - uSkyVisRect.xy) * uSkyVisRect.zw;
  float inside = visInside(uv) * uSkyVisOn;
  vec4 open = vec4(0.0, 0.5, 0.0, 1.0);
  if (inside <= 0.0) return open;
  vec4 v = textureLod(uSkyVis, vec3(uv, (layer + 0.5) * 0.125), 0.0);
  v.xyz = v.xyz * 2.0 - 1.0;
  v = mix(v, open, smoothstep(50.0, 60.0, p.y));
  return mix(open, v, inside);
}
vec4 skyVisibility(vec3 p) { return skyVisibility(p, visLayer(p.y)); }
`;

// What distant things fade into, and the sky just above the horizon: the light of the hazy air along the ground. `turned`: cosine to the sun.
export const HAZE_GLSL = /* glsl */`
uniform vec3 uHazeAll;
uniform vec3 uHazeSun;
uniform vec3 uHazeGlow;
// Share of it at a distance. Much less over the campus itself: photographers take that veil off their pictures.
float hazeShare(float way, float density) { float w2 = way * way; return 1.0 - exp(-density * way * (w2 / (w2 + 5.4e6))); }
vec3 hazeLight(float turned) {
  float near = 0.5 + 0.5 * turned, sd = max(turned, 0.0); // the white glow of a hazy sky is wide: half as strong at 47° from the sun, a tenth at 83°
  return uHazeAll + uHazeSun * pow(near, 4.0) + uHazeGlow * (0.28 * pow(sd, 6.0) + 0.30 * pow(sd, 64.0));
}
`;

export const COMMON_GLSL = /* glsl */`
// a highlighted building glows mostly along its outlines, so that its materials stay readable
#define HIGHLIGHT_RIM (0.28 + 0.9 * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0))
uniform float uSplit;
uniform float uSkyGain;
uniform sampler2D uLampMap;
uniform vec4 uLampRect;
uniform float uLamps;
uniform vec3 uSunDirW;
uniform vec3 uSunLit;
uniform float uBounce;
uniform vec3 uGroundE;
uniform mediump sampler3D uBounceVol;
uniform float uBounceOn;
float sunLeft = 1.0; // share of the sunlight that arrives, for materials that want to know
vec3 sunAside = vec3(0.0); // how far from its own place a surface asks for its shadow
float skyPart = 0.0, mirrorLum = 1.0; // how much of what a pane or water mirrors is sky; how bright that is
float polish = 0.0; // 1: polished floor of a room: the pipeline completes its reflections; -1: a lamp in it

vec3 campusWorldPos(vec3 viewPos) { return cameraPosition + viewPos * mat3(viewMatrix); }
vec3 campusWorldDir(vec3 viewDir) { return viewDir * mat3(viewMatrix); }

${VIS_GLSL}
// Light thrown back by ground and walls that arrives at a face (bounce.js). Two values lie above each other in the volume: where the light comes from, and its colour.
vec3 thrownBack(vec3 p, vec3 n) {
  vec2 uv = (p.xz - uSkyVisRect.xy) * uSkyVisRect.zw;
  float inside = visInside(uv);
  vec3 open = vec3(0.5 - 0.5 * n.y);
  if (inside <= 0.0) return open * uGroundE;
  float z = (clamp(visLayer(p.y), 0.0, 7.0) + 0.5) * 0.0625;
  vec4 a = textureLod(uBounceVol, vec3(uv, z), 0.0);
  vec3 c = textureLod(uBounceVol, vec3(uv, z + 0.5), 0.0).rgb;
  return mix(open, c * max(1.0 + dot(a.xyz, n) / max(a.w, 0.0001), 0.0), inside) * uGroundE;
}
// What reaches a face from the sky and from what stands around it, diffuse; 'sky': what the open sky would send it.
#ifdef CAMPUS_LIT
vec4 cVis; // the sky as that place sees it
vec3 daylight(vec3 P, vec3 N, vec3 sky) {
  // a soffit is lit by the ground it hangs over: what counts is how open that ground is, so look half way down to it
  vec3 cQ = P + N * CAMPUS_VIS_OFFSET - vec3(0.0, max(-N.y - 0.3, 0.0) * clamp(P.y * 0.7, 0.0, 6.0), 0.0);
  // the shade under a thin roof high up does not belong on top of it: there only the layers above it count
  float cL = visLayer(P.y + 0.15);
  cVis = skyVisibility(cQ, max(visLayer(cQ.y), (floor(cL) + smoothstep(0.0, 0.1, fract(cL))) * smoothstep(0.55, 0.8, N.y) * step(8.5, P.y)));
  // diffuse: share of the unoccluded sky light that reaches this normal
  float cUp = 0.5 + 0.5 * N.y;
  float cE = max(0.5 * cVis.w + dot(cVis.xyz, N), 0.0) / max(cUp, 0.08);
  float cOcc = mix(cVis.w * (1.7 - 0.8 * cVis.w), clamp(cE, 0.0, 1.0), smoothstep(0.05, 0.4, cUp));
  vec3 light = sky;
  if (uBounceOn < 1.0) { // no volume of the light thrown back (small devices), or not yet: an estimate of it
    light *= mix(0.07, 1.0, cOcc);
    // from the sunlit walls and paving around: strongest in half-open courts
    light += uSunLit * vec3(1.0, 0.96, 0.88) * (max(uSunDirW.y, 0.1) * 0.32 * cVis.w * (1.0 - cVis.w));
    // from the ground: strongest on faces that look down or sideways
    float cGround = clamp(cVis.w * 1.25 - 0.1, 0.0, 1.0) * max(uSunDirW.y, 0.0);
    light += uSunLit * vec3(1.0, 0.95, 0.86) * (uBounce * cGround * (1.0 - cUp) * (1.0 - 0.6 * smoothstep(0.0, 45.0, P.y)));
  }
  if (uBounceOn > 0.0) light = mix(light, max(sky - uGroundE * (1.0 - cUp), 0.0) * mix(0.03, 1.0, cOcc) + thrownBack(P + N * max(CAMPUS_VIS_OFFSET, 2.2), N), uBounceOn);
  return light;
}
vec3 lampLight(vec3 P, vec3 N) {
  vec3 cL = texture2D(uLampMap, (P.xz - uLampRect.xy) * uLampRect.zw).rgb;
  return cL * cL * uLamps * 8.0 * (0.42 + 0.58 * abs(N.y)) * exp(-max(P.y - 0.4, 0.0) * 0.21);
}
#endif
`;

// What a mirrored ray meets on the campus. P: start, R: direction (world), eye: distance from the camera.
// rgb: light coming from there; alpha 1: hit, 0: the ray reaches the sky.
const RELIEF_GLSL = /* glsl */`
uniform sampler2D uReliefTop;
uniform sampler2D uReliefSide;
uniform vec4 uReliefRect;
uniform float uReliefOn;
uniform vec2 uGrain;
uniform highp usampler2D uCrownMap;
uniform highp sampler2D uCrownList;
uniform sampler2D uReliefRag;
float reliefY(vec3 p, float lod) { return textureLod(uReliefTop, (p.xz - uReliefRect.xy) * uReliefRect.zw, lod).a; }
vec4 reliefTrace(vec3 P, vec3 R, float eye, vec3 dark) {
  vec3 D = R / max(length(R.xz), 0.02); // per metre of map
  // No pane is quite even, and the map has steps of its texels: past buildings each ray is moved up to half a texel to one side,
  // elsewhere from pixel to pixel (interleaved gradient noise) and from frame to frame (by the golden ratio, which fills the width
  // evenly from the first few on). Their mean, which the pipeline takes anyway, is soft. Crowns have an outline of their own.
  vec3 P0 = P, D0 = D;
  vec2 aside = vec2(-D.z, D.x) * (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + 0.61803399 * uGrain.x) - 0.5) / max(length(D.xz), 0.02);
  P.xz += aside / (uReliefRect.z * float(textureSize(uReliefTop, 0).x)); D.xz += aside * 0.004;
  float t = 1.0, dt = 0.8;
  bool open = false, hit = false;
  for (int i = 0; i < 8 && !open; i++) { // out from under what the glass stands beneath
    vec3 q = P + D * t;
    if (q.y >= reliefY(q, 0.0)) open = true; else { t += dt; dt *= 1.3; }
  }
  if (!open) return vec4(dark, 1.0); // a wide roof
  // From texel to texel, in large ones as long as the ray stays above everything in them. In the finest, the surface is smooth
  // between the middles of the texels, or every crown would have the outline of a staircase.
  vec2 size = vec2(textureSize(uReliefTop, 0)), k = uReliefRect.zw * size, q0 = (P.xz - uReliefRect.xy) * k, d = D.xz * k;
  d = mix(d, vec2(1e-5), lessThan(abs(d), vec2(1e-5)));
  vec2 inv = 1.0 / d, up = step(vec2(0.0), d);
  int mip = 0, last = 0, i = 0;
  float shade = 0.0; // light on the leaves it meets, or on the ground below them, as a share of that on top of the crown
  vec2 at = vec2(0.0);
  for (; i < 72; i++) {
    vec3 q = P + D * t;
    vec2 p = q0 + d * (t + 0.003);
    if (q.y > 64.0 || any(lessThan(p, vec2(0.0))) || any(greaterThanEqual(p, size))) break;
    ivec2 c = ivec2(p) >> mip, line = c + ivec2(up);
    vec2 e = (vec2(line << mip) - q0) * inv;
    float next = max(min(e.x, e.y), t + 0.01);
    if (min(q.y, q.y + D.y * (next - t)) >= texelFetch(uReliefTop, c, mip).a) {
      t = next;
      int l = e.x < e.y ? line.x : line.y;
      if ((l & 1) == 0) mip = min(mip + 1, 6); // with this one it leaves the larger one around it
    } else if (mip > 0) mip--;
    else {
      int id = int(texelFetch(uCrownMap, c >> 1, 0).r);
      if (id > 0) {
        ivec2 k = ivec2(id & 1023, (id >> 10) * 2);
        vec4 C = texelFetch(uCrownList, k, 0), E = texelFetch(uCrownList, k + ivec2(0, 1), 0); // middle, radius; half its height, ground, radius of the trunk
        if (texelFetch(uReliefTop, c, 0).a < C.y + 1.15 * E.x + 1.5) { // nothing stands above it
          float mid = dot(C.xz - P0.xz, D0.xz) / dot(D0.xz, D0.xz), off = length(P0.xz + D0.xz * mid - C.xz), wide = C.w * 1.14, from = max(t - 2.0 * C.w, -1.5);
          if (id != last) {
            last = id;
            vec3 k = vec3(1.0 / C.w, 1.0 / E.x, 1.0 / C.w), a = (P0 - C.xyz) * k, b = D0 * k;
            float A = dot(b, b), B = dot(a, b) / A, m = dot(a, a) - B * B * A; // m: how near to the middle the ray passes, squared
            vec3 g = P0 - D0 * B - C.xyz;
            vec4 rag = textureLod(uReliefRag, vec2(dot(g.xz, vec2(-D0.z, D0.x)) / length(D0.xz), g.y) * 0.13 + C.xz * 0.37, log2(max((eye + mid) * 0.05, 1.0)));
            float edge = 0.42 + 0.85 * smoothstep(0.38, 0.74, rag.y); // at most 1.3, as in the map of heights
            float s = -B - sqrt(max(edge - m, 0.0) / A);
            if (B < 0.0 && m < edge && s > from) {
              t = max(s, 0.5);
              vec3 n = normalize(normalize((P0 + D0 * t - C.xyz) * k * k) + 1.3 * (rag.xwz - 0.5)); // clumps of leaves
              shade = (0.2 + 1.6 * rag.z) * (0.4 + 0.15 * n.y + 0.65 * max(dot(n, uSunDirW), 0.0) + 0.5 * smoothstep(0.3, 1.0, m / edge)); // light comes through where the crown is thin
              at = mix((P0 + D0 * t).xz, C.xz, 0.45); hit = true; break;
            }
            float y = P.y + D.y * mid;
            if (off < E.z && mid > max(from, 0.5) && y > E.y && y < C.y) return vec4(dark * vec3(1.05, 0.95, 0.85), 1.0); // the trunk
          }
          e = (vec2(((c >> 1) + ivec2(up)) << 1) - q0) * inv;
          t = max(max(next, min(e.x, e.y)), mid + sqrt(max(wide * wide - off * off, 0.0))); // on below the crown, or past it
          if (P.y + D.y * t < E.y) { t = (E.y - P.y) / min(D.y, -1e-4); shade = 0.42; hit = true; break; } // to the ground in its shade
          continue;
        }
      }
      vec3 r = P + D * next;
      float a = q.y - reliefY(q, 0.0), b = r.y - reliefY(r, 0.0);
      if (a < 0.0 || b < 0.0) { t += a < 0.0 ? 0.0 : (next - t) * a / (a - b); hit = true; break; }
      t = next;
    }
  }
  if (i == 72) { // so long a way close above the ground or below the trees ends there
    float y = P.y + D.y * t;
    if (y < texelFetch(uReliefTop, ivec2(q0 + d * t) >> 3, 3).a) { hit = true; shade = 0.5; } else hit = D.y < 0.0;
  }
  if (!hit) return vec4(0.0);
  vec3 q = P + D * t;
  vec2 uv = (q.xz - uReliefRect.xy) * uReliefRect.zw;
  float lod = log2(max((eye + t) * 0.0016, 1.0));
  if (shade > 0.0) return vec4(shade * textureLod(uReliefTop, at.x != 0.0 ? (at - uReliefRect.xy) * uReliefRect.zw : uv, max(lod, 1.0)).rgb, 1.0);
  vec4 top = textureLod(uReliefTop, uv, lod);
  if (max(top.a, reliefY(P + D * (t + 1.6), 0.0)) - q.y > 1.2) { // the surface goes on rising behind it: a wall, or the side of a crown
    vec4 s = textureLod(uReliefSide, uv, lod + 1.7); // the steps of the map along a slanting wall must not show: a wider piece of it
    return vec4(mix(top.rgb * 0.5, s.rgb / max(s.a, 0.001), smoothstep(0.0, 0.07, s.a)), 1.0);
  }
  return vec4(top.rgb, 1.0);
}
`;

// The light inside the hall, read from the volumes that room.js works out.
const ROOM_GLSL = /* glsl */`
uniform mat4 uRoom;      // world → metres in the room
uniform vec4 uRoomSoftK; // 1 / size of the soft light, half a level
uniform vec4 uRoomGlowK; // 1 / size of the glow, voxels per metre
uniform float uRoomOn;
uniform float uRoomLamps;
#ifndef CAMPUS_RELIEF
uniform vec2 uGrain; // number of the picture
#endif
uniform mediump sampler3D uRoomSoft;
uniform mediump sampler3D uRoomGlow;
// Light on a face with normal n, from harmonics of first order: a curve that never falls below zero, however one-sided the light is.
//   Geomerics, "Reconstructing Diffuse Lighting from Spherical Harmonic Data", CEDEC 2015, as in Godot's LightmapGI (MIT licence)
float lobe(vec4 s, vec3 n) {
  float l = length(s.xyz), r = min(0.5 * l / max(s.w, 1e-5), 1.0), p = 1.0 + 2.0 * r, a = (1.0 - r) / (1.0 + r);
  return max(s.w, 0.0) * (a + (1.0 - a) * (p + 1.0) * pow(max(0.5 + 0.5 * dot(s.xyz, n) / max(l, 1e-5), 0.0), p));
}
vec3 roomSoft(vec3 P, vec3 n) {
  vec3 q = (uRoom * vec4(P, 1.0)).xyz * uRoomSoftK.xyz, k = vec3(0.0, 0.0, 0.25);
  q.z = clamp(q.z, uRoomSoftK.w, 1.0 - uRoomSoftK.w) * 0.25;
  float lamps = max(dot(texture(uRoomSoft, q + 3.0 * k), vec4(n, 1.0)), 0.0);
  return vec3(lobe(texture(uRoomSoft, q), n), lobe(texture(uRoomSoft, q + k), n), lobe(texture(uRoomSoft, q + 2.0 * k), n)) + lamps * vec3(1.0, 0.955, 0.89);
}
// light from direction R; \`wide\`: opening of the cone, per metre; \`outside\`: what is seen through the windows
vec3 roomGlow(vec3 P, vec3 R, float wide, vec3 outside) {
  vec3 p = (uRoom * vec4(P, 1.0)).xyz, d = mat3(uRoom) * R;
  vec4 c = vec4(0.0);
  // every pixel starts at another place within the first step, in every picture anew: the steps would show as lines on smooth metal
  float t = (1.4 + fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + 0.61803399 * uGrain.x)) / uRoomGlowK.w;
  for (int i = 0; i < 40; i++) {
    float w = max(1.0 / uRoomGlowK.w, wide * t);
    vec3 q = (p + d * t) * uRoomGlowK.xyz;
    if (any(lessThan(q, vec3(0.0))) || any(greaterThan(q, vec3(1.0)))) break;
    float big = w * uRoomGlowK.w; vec4 s = textureLod(uRoomGlow, q, log2(big));
    c += (1.0 - c.a) * s * min(big, 1.0 / max(s.a, 0.001)); // a thin wall fills little of a big voxel, yet it closes the view
    if (c.a > 0.95) break;
    t += max(w, t * 0.12); // far enough to cross the largest room
  }
  return c.rgb + max(1.0 - c.a, 0.0) * outside;
}
`;

const LIGHT_END = /* glsl */`
#ifdef CAMPUS_LIT
{
  vec3 cwN = campusWorldDir(geometryNormal);
  vec3 cwP = campusWorldPos(geometryPosition);
  #ifdef CAMPUS_INTERIOR
  reflectedLight.directDiffuse *= 0.5; reflectedLight.directSpecular *= 0.5; // the sun comes in through coated glass
  // a lit room: the light worked out for it (room.js); until that is ready, or on small devices, even light from the ceiling
  irradiance = vec3(1.0, 0.985, 0.96) * (2.6 + 0.7 * cwN.y + 0.2 * cwN.x) * uRoomLamps;
  vec3 cR = campusWorldDir(reflect(-geometryViewDir, geometryNormal));
  if (uRoomOn > 0.0) irradiance = mix(irradiance, roomSoft(cwP + cwN * 0.35, cwN), uRoomOn);
  #if defined( RE_IndirectSpecular )
    if (uRoomOn > 0.0) radiance = roomGlow(cwP + campusWorldDir(normalize(vNormal)) * 0.2, cR, clamp(material.roughness * 0.55, 0.045, 0.7), radiance * 0.75);
    else radiance = vec3(0.7) * uRoomLamps * (0.6 + 0.6 * smoothstep(-0.2, 0.9, cR.y));
    polish = uSplit * step(0.97, campusWorldDir(normalize(vNormal)).y) * step(material.roughness, 0.34) * step(metalnessFactor, 0.5);
  #endif
  #else
  irradiance = daylight(cwP, cwN, irradiance);
  // reflections: the sky is only visible inside a cone around the mean open direction
  #if defined( RE_IndirectSpecular )
    vec3 cR = campusWorldDir(reflect(-geometryViewDir, geometryNormal));
    #if defined( CAMPUS_RELIEF ) || defined( CAMPUS_MIRROR )
    skyPart = smoothstep(-0.04, 0.08, cR.y); radiance *= mix(1.0, uSkyGain, skyPart); // the sky in windows and water looks as bright as the one above them
    #endif
    #ifdef CAMPUS_RELIEF
    if (uReliefOn > 0.5) {
      vec4 cM = reliefTrace(cwP, cR, length(geometryPosition), irradiance * 0.11);
      radiance = mix(radiance, cM.rgb, cM.a); skyPart *= 1.0 - cM.a;
    } else
    #endif
    {
    float cCos = 1.0 - cVis.w;
    float cSpec = smoothstep(cCos - 0.3, cCos + 0.22, dot(normalize(cVis.xyz + vec3(0.0, 1e-4, 0.0)), cR) + 0.12 * material.roughness);
    cSpec = mix(cSpec, 1.0, smoothstep(0.93, 1.0, cVis.w));
    cSpec = mix(cSpec, cVis.w, smoothstep(0.1, -0.25, cR.y)); // what looks down mirrors the ground: as bright as that is open to the sky
    radiance = mix(irradiance * 0.11, radiance, cSpec);
    }
    #ifdef CAMPUS_OPENING
    radiance = opening(radiance, cR, campusWorldDir(normalize(vNormal)), irradiance); skyPart *= openLeft;
    #endif
    mirrorLum = dot(radiance, vec3(0.2126, 0.7152, 0.0722));
  #endif
  #ifdef CAMPUS_WINDOW
  if (!gl_FrontFacing) { // seen from inside the hall
    irradiance = vec3(0.0);
    radiance = uRoomOn > 0.0 ? roomGlow(cwP + cwN * 0.3, cR, 0.16, vec3(0.0)) : vec3(0.3) * uRoomLamps;
  }
  #endif
  #ifdef USE_LAMPS
  if (uLamps > 0.0) irradiance += lampLight(cwP, cwN);
  #endif
  #endif
}
#endif
`;

/**
 * The shadow of the sun. All maps look along the same direction (sun.js), so one turn into the axes of the light serves them all.
 * The finest map that holds the place is read; towards its border it gives way to the next one. Four bilinear reads weigh the
 * neighbourhood like a tent three texels wide, without noise: I. Castaño, "Shadow Mapping Summary", 2013, as in Filament's
 * ShadowSample_PCF_Low (Apache 2.0). Faces turned away from the sun need no look at all (leaves do: they let light through).
 */
const SUN_SHADOW = /* glsl */`
uniform vec3 uSunRow[3];
uniform vec4 uSunBox[${CASCADES}];
uniform vec4 uSunMap[${CASCADES}];
#ifdef CAMPUS_SINK
// Leaves: the light sinks into a crown and fades with the way it has to go through it, instead of ending at the first leaf. The map is
// read once at each of three depths (metres), which together follow an exponential.
float sunTent(sampler2DShadow map, vec2 q, vec4 M, float along) {
  vec2 uv = vec2(q.x * M.x + M.y, q.y * M.x * ${CASCADES}.0 + 0.5); float z = clamp(M.z - along * M.w, 0.0, 1.0), d = M.w * CAMPUS_SINK;
  return (texture(map, vec3(uv, z - 0.18 * d)) + texture(map, vec3(uv, z - 0.69 * d)) + texture(map, vec3(uv, z - 1.79 * d))) / 3.0;
}
#else
float sunTent(sampler2DShadow map, vec2 q, vec4 M, float along) {
  vec2 size = vec2(textureSize(map, 0)), px = 1.0 / size, uv = vec2(q.x * M.x + M.y, q.y * M.x * ${CASCADES}.0 + 0.5) * size + 0.5, base = (floor(uv) - 0.5) * px, st = fract(uv);
  float z = clamp(M.z - along * M.w, 0.0, 1.0); // land further out than anything that is drawn into the map lies in the sun
  vec2 uw = vec2(3.0 - 2.0 * st.x, 1.0 + 2.0 * st.x), vw = vec2(3.0 - 2.0 * st.y, 1.0 + 2.0 * st.y);
  vec2 u = vec2((2.0 - st.x) / uw.x - 1.0, st.x / uw.y + 1.0) * px.x, v = vec2((2.0 - st.y) / vw.x - 1.0, st.y / vw.y + 1.0) * px.y;
  return (vw.x * (uw.x * texture(map, vec3(base + vec2(u.x, v.x), z)) + uw.y * texture(map, vec3(base + vec2(u.y, v.x), z)))
        + vw.y * (uw.x * texture(map, vec3(base + vec2(u.x, v.y), z)) + uw.y * texture(map, vec3(base + vec2(u.y, v.y), z)))) * 0.0625;
}
#endif
float getSunShadow(sampler2DShadow map, SunLightShadow s, int index) {
  #ifdef FLAT_SHADED
    vec3 N = campusWorldDir(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))));
  #else
    vec3 N = campusWorldDir(normalize(vNormal));
  #endif
  #if ! defined( DOUBLE_SIDED ) && ! defined( CAMPUS_THIN )
    if (dot(N, uSunDirW) < 0.0) return 1.0 - s.shadowIntensity;
  #endif
  vec3 P = campusWorldPos(-vViewPosition) + N * s.shadowNormalBias + sunAside, L = vec3(dot(uSunRow[0], P), dot(uSunRow[1], P), dot(uSunRow[2], P));
  vec2 a = (L.xy + uSunBox[0].xy) * uSunBox[0].z, b = (L.xy + uSunBox[1].xy) * uSunBox[1].z, c = (L.xy + uSunBox[2].xy) * uSunBox[2].z;
  float ea = max(abs(a.x), abs(a.y)), eb = max(abs(b.x), abs(b.y)), ec = max(abs(c.x), abs(c.y)), lit = 1.0, k;
  if (ea < 1.0) {
    lit = sunTent(map, a, uSunMap[0], L.z); k = smoothstep(0.90, 0.98, ea);
    if (k > 0.0) { if (eb < 1.0) lit = mix(lit, sunTent(map, b, uSunMap[1], L.z), k); else if (ec < 1.0) lit = mix(lit, sunTent(map, c, uSunMap[2], L.z), k); }
  } else if (eb < 1.0) {
    lit = sunTent(map, b, uSunMap[1], L.z); k = smoothstep(0.90, 0.98, eb);
    if (k > 0.0 && ec < 1.0) lit = mix(lit, sunTent(map, c, uSunMap[2], L.z), k);
  } else if (ec < 1.0) lit = sunTent(map, c, uSunMap[2], L.z);
  sunLeft = lit;
  return mix(1.0, lit, s.shadowIntensity);
}`;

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
    campusAmb = (polish > 0.5 ? reflectedLight.indirectSpecular : reflectedLight.indirectDiffuse) * uSplit;
  #endif
#endif
gl_FragColor = vec4( max(outgoingLight - campusAmb, vec3(0.0)), diffuseColor.a );
#if defined( CAMPUS_LIT ) && defined( OPAQUE ) && ( defined( CAMPUS_RELIEF ) || defined( CAMPUS_MIRROR ) )
  #ifdef CAMPUS_MIRROR
    gl_FragColor.a = 1.0 - skyPart; // within the reflection: the pipeline still works on it
  #else
    // a window that returns a fifth of the sky is as dark as the ground and is exposed with it; one that glares at a flat angle, with the sky
    float cMir = dot(reflectedLight.indirectSpecular, vec3(0.2126, 0.7152, 0.0722));
    gl_FragColor.a = 1.0 - clamp(skyPart * smoothstep(0.35, 0.9, cMir / max(mirrorLum, 1e-4)) * cMir / max(dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)), 1e-4), 0.0, 1.0);
  #endif
#endif
gAmbient = vec4( campusAmb, diffuseColor.a );
#ifdef CAMPUS_INTERIOR
  if (polish > 0.5) gAmbient.a = -2.0 - 16.0 * max(material.roughness - 0.14, 0.0); // so far below zero that a pane before it does not hide it, further where it is rougher
  if (polish < -0.5) gAmbient.a = 3.0; // tells the reflection that lamps are far brighter than they can be drawn
#endif
#ifdef CAMPUS_MIRROR
  gAmbient.a = 1.0 - uSplit; // water: the pipeline completes the reflection
#endif`);
  // haze: thins out what lies behind it and adds its own light, which depends on the side the sun is on
  C.fog_fragment = `#if defined( USE_FOG ) && defined( CAMPUS_LIT )
  float fogWay = length(vViewPosition), fogFactor = hazeShare(fogWay, fogDensity);
  if (fogFactor > 0.0) gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeLight(dot(campusWorldDir(vViewPosition), uHazeDir) / -fogWay), fogFactor);
  gAmbient.rgb *= 1.0 - fogFactor;
  #if defined( OPAQUE ) && ! defined( CAMPUS_MIRROR )
    gl_FragColor.a *= 1.0 - fogFactor;
  #endif
#else
${C.fog_fragment}
#endif`;
  C.lights_fragment_end = LIGHT_END + C.lights_fragment_end;
  // walls folded outwards for the picture from above (relief.js); level faces are left out
  C.project_vertex += /* glsl */`
#ifdef CAMPUS_LIT
  if (uFold.x > 0.0) {
    vec3 fN = normalize(transformedNormal);
    gl_Position = projectionMatrix * vec4(mvPosition.xy + fN.xy * (0.4 + uFold.x * max(mvPosition.z + uFold.y, 0.0)), mvPosition.z, 1.0);
    if (abs(fN.z) > 0.5) gl_Position.z = 2.0; // cut off by the far plane
  }
#endif
`;
  thinVaryings(C);
}

/**
 * Millions of small triangles: what each corner hands on to the pixels costs as much as the pixels themselves. The shadow and fog
 * code of three.js passes position, normal and depth on again although the lighting has them already; here they are derived from those.
 */
function thinVaryings(C) {
  const swap = (chunk, a, b) => { if (!C[chunk].includes(a)) throw new Error(`three.js ${THREE.REVISION}: ${chunk} has changed`); C[chunk] = C[chunk].replace(a, b); };
  const other = (t) => `#ifndef CAMPUS_LIT\n${t}\n#endif`;
  for (const chunk of ['shadowmap_pars_vertex', 'shadowmap_pars_fragment']) {
    swap(chunk, 'varying vec4 vSunShadowWorldPosition;', other('varying vec4 vSunShadowWorldPosition;'));
    swap(chunk, 'varying vec3 vSunShadowWorldNormal;', other('varying vec3 vSunShadowWorldNormal;'));
  }
  swap('shadowmap_vertex', 'vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );', other('vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );'));
  swap('shadowmap_vertex', 'vSunShadowWorldNormal = shadowWorldNormal;', other('vSunShadowWorldNormal = shadowWorldNormal;'));
  swap('shadowmap_pars_fragment', '\t\tfloat getSunShadow(', `#ifdef CAMPUS_LIT\n${SUN_SHADOW}\n#else\n\t\tfloat getSunShadow(`);
  swap('shadowmap_pars_fragment', '\t\t\treturn shadow;\n\t\t}\n\t#endif\n\t#if NUM_POINT_LIGHT_SHADOWS > 0', '\t\t\treturn shadow;\n\t\t}\n#endif\n\t#endif\n\t#if NUM_POINT_LIGHT_SHADOWS > 0');
  for (const chunk of ['fog_pars_vertex', 'fog_pars_fragment']) swap(chunk, 'varying float vFogDepth;', other('varying float vFogDepth;'));
  swap('fog_vertex', 'vFogDepth = - mvPosition.z;', other('vFogDepth = - mvPosition.z;'));
}

const SHARED_KEYS = ['uSplit', 'uSkyGain', 'uSkyVis', 'uSkyVisRect', 'uSkyVisOn', 'uLampMap', 'uLampRect', 'uLamps', 'uSunDirW', 'uSunLit', 'uSunRow', 'uSunBox', 'uSunMap', 'uBounce', 'uGroundE', 'uBounceVol', 'uBounceOn', 'uFold', 'uHazeAll', 'uHazeSun', 'uHazeGlow', 'uHazeDir'];
/** The values of the campus lighting for a shader of its own. */
export const lightUniforms = () => Object.fromEntries(SHARED_KEYS.map((k) => [k, SHARED[k]]));
const ROOM_KEYS = ['uRoom', 'uRoomSoft', 'uRoomSoftK', 'uRoomGlow', 'uRoomGlowK', 'uRoomOn', 'uRoomLamps'];
/** What a room hands to its materials: the same kinds of values as in SHARED, one set for each room that has its own light (room.js). */
export const roomUniforms = () => ({ uRoom: { value: new THREE.Matrix4() }, uRoomSoft: { value: null }, uRoomSoftK: { value: new THREE.Vector4() }, uRoomGlow: { value: null }, uRoomGlowK: { value: new THREE.Vector4() }, uRoomOn: { value: 0 }, uRoomLamps: { value: 1 } });
const RELIEF_KEYS = ['uReliefTop', 'uReliefSide', 'uReliefRect', 'uReliefOn', 'uGrain', 'uCrownMap', 'uCrownList'];

/**
 * Prepare a MeshStandardMaterial for the campus lighting. `patch(shader)` may edit the shader further;
 * `key` must identify the patch, because programs are cached by it. `interior`, `window`: the uniforms of the room the material belongs to.
 */
export function campusLit(mat, { key = '', patch = null, visOffset = 1.6, lamps = true, interior = false, mirror = false, thin = false, sink = null, relief = false, window = false } = {}) {
  mat.defines = { ...(mat.defines || {}), CAMPUS_LIT: 1, CAMPUS_VIS_OFFSET: visOffset.toFixed(2) };
  if (lamps) mat.defines.USE_LAMPS = 1;
  if (mirror) mat.defines.CAMPUS_MIRROR = 1;
  if (relief) mat.defines.CAMPUS_RELIEF = 1; // mirrors the campus, not only the sky
  if (thin) mat.defines.CAMPUS_THIN = 1; // leaves and grass: lit through from behind
  if (sink) mat.defines.CAMPUS_SINK = sink; // how deep the light goes into it, metres (GLSL)
  if (interior) mat.defines.CAMPUS_INTERIOR = 1; // stands in a room that has its own light (room.js)
  if (window) mat.defines.CAMPUS_WINDOW = 1; // closes one off: campus on one side, room on the other
  const room = [interior, window].find((r) => r && typeof r === 'object') || SHARED;
  mat.onBeforeCompile = (shader) => {
    for (const k of SHARED_KEYS) shader.uniforms[k] = SHARED[k];
    if (relief) { for (const k of RELIEF_KEYS) shader.uniforms[k] = SHARED[k]; shader.uniforms.uReliefRag = SHARED.uNoise; }
    if (interior || window) { for (const k of ROOM_KEYS) shader.uniforms[k] = room[k]; shader.uniforms.uGrain = SHARED.uGrain; }
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uFold;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uHazeDir;\n${HAZE_GLSL}${COMMON_GLSL}${relief ? RELIEF_GLSL : ''}${interior || window ? ROOM_GLSL : ''}`);
    patch?.(shader);
  };
  mat.customProgramCacheKey = () => `campus|${key}`;
  return mat;
}

/**
 * The colour a material glows in while its feature is hovered or chosen (black: not at all). Most of the campus is drawn with a handful of
 * materials, because changing from one to another costs more than drawing a piece: a feature that glows takes one of its own, made by
 * `again`, for as long as it does (campus.js highlight).
 */
export function glow(mat, again) {
  mat.userData.again = again;
  return (mat.userData.highlight = { value: new THREE.Color(0, 0, 0) });
}

/** Declaration every hand-written fragment shader drawn into the scene needs, plus its companion write. */
export const OUT_DECL = 'layout(location = 1) out highp vec4 gAmbient;\n';
