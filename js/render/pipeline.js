// The frame: scene → ambient occlusion, reflections in water and polished floors → bloom → tone mapping → earlier frames → screen.
//
// Every frame looks at each pixel once only, a fraction of a pixel beside the frame before, with another rotation of the occlusion
// samples. What the frames before have seen of a place is found again through its depth and the movement of the camera, held within the
// range of colours around it now, and mixed with the new sample: temporal anti-aliasing instead of multisampling, for half the work.
//   B. Karis, "High Quality Temporal Supersampling", SIGGRAPH 2014 · the steps are those of Filament's taa.mat (Apache 2.0)
// A moving view may be drawn with fewer pixels than the screen has; the same step then puts the full picture together.
//
// The map draws on demand, so a still camera is an opportunity: once nothing moves, further frames also look at another point of the
// sun's disc, and all are averaged. A still view converges within about a second to supersampled edges, noise-free occlusion and
// shadows that soften with distance.
import * as THREE from 'three';
import { SHARED } from './chunks.js';
import { RIPPLE_GLSL } from '../materials/water.js';

const VERT = /* glsl */`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const HEAD = 'precision highp float;\nprecision highp int;\nin vec2 vUv;\n';

const AO_FRAG = /* glsl */`${HEAD}
layout(location = 0) out vec4 oCol;
uniform highp sampler2D tDepth;
uniform vec4 uProj;    // 1/P00, 1/P11, P02, P12
uniform vec4 uNF;      // near, far, and from what is stored to 1 / distance: near × far / (z + stored × w)
uniform vec2 uRes;     // size of this target
uniform float uPxPerM; // pixels of this target covered by one metre at one metre distance
uniform float uFrame;
uniform float uRadiusScale;
const float PI = 3.14159265;
const int SLICES = AO_SLICES;
const int STEPS = AO_STEPS;

// What is seen in pixel c of the full picture, at the middle of that pixel, where its depth was taken: a place between two pixels with the depth
// of one of them would lie before or behind a slanting wall, and the wall would shade itself in stripes. After the note on snapping samples to
// pixels in Intel's XeGTAO (MIT licence).
vec3 seen(ivec2 c) {
  ivec2 size = textureSize(tDepth, 0);
  float z = uNF.x * uNF.y / (uNF.z + texelFetch(tDepth, clamp(c, ivec2(0), size - 1), 0).r * uNF.w); // positive distance along the view axis
  vec2 n = (vec2(c) + 0.5) * 2.0 / vec2(size) - 1.0;
  return vec3((n.x + uProj.z) * uProj.x * z, (n.y + uProj.w) * uProj.y * z, -z);
}
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

void main() {
  ivec2 g = ivec2(gl_FragCoord.xy) * 2;
  vec3 P = seen(g);
  float z = -P.z;
  if (z >= uNF.y * 0.99) { oCol = vec4(1.0, 60000.0, 0.0, 1.0); return; } // the sky
  // normal from depth: on each axis take the neighbour that lies closer to this surface
  vec3 pl = seen(g - ivec2(2, 0)), pr = seen(g + ivec2(2, 0));
  vec3 pd = seen(g - ivec2(0, 2)), pu = seen(g + ivec2(0, 2));
  vec3 dx = abs(pr.z - P.z) < abs(P.z - pl.z) ? pr - P : P - pl;
  vec3 dy = abs(pu.z - P.z) < abs(P.z - pd.z) ? pu - P : P - pd;
  vec3 N = normalize(cross(dx, dy));
  vec3 V = normalize(-P);

  float radius = clamp(z * 0.022, 0.9, 13.0) * uRadiusScale;
  float rPx = min(radius * uPxPerM / z, uRes.y * 0.14);
  float noiseA = ign(gl_FragCoord.xy + 5.588238 * uFrame);
  float noiseB = fract(ign(gl_FragCoord.yx + vec2(17.3, 91.7) + 3.1713 * uFrame) + 0.61803399 * uFrame);
  float vis = 0.0;
  for (int s = 0; s < SLICES; s++) {
    float phi = (float(s) + noiseA) * PI / float(SLICES);
    vec2 om = vec2(cos(phi), sin(phi));
    vec3 D = vec3(om, 0.0);
    vec3 oD = D - dot(D, V) * V;
    vec3 ax = normalize(cross(D, V));
    vec3 pN = N - ax * dot(N, ax);
    float pL = length(pN) + 1e-5;
    float cosN = clamp(dot(pN, V) / pL, 0.0, 1.0);
    float n = sign(dot(oD, pN)) * acos(cosN);
    float low0 = cos(n + PI * 0.5), low1 = cos(n - PI * 0.5);
    float h0 = low0, h1 = low1;
    for (int k = 0; k < STEPS; k++) {
      float t = (float(k) + noiseB) / float(STEPS);
      t = t * t * rPx + 1.0 + 0.6 * float(k);
      ivec2 o = ivec2(round(om * t * 2.0));
      vec3 a = seen(g + o) - P, b = seen(g - o) - P;
      float la = length(a), lb = length(b);
      // occluders fade out towards the radius; thin things (leaves, railings) count less
      float wa = clamp(1.6 - 1.6 * la / radius, 0.0, 1.0), wb = clamp(1.6 - 1.6 * lb / radius, 0.0, 1.0);
      h0 = max(h0, mix(low0, dot(a, V) / la, wa));
      h1 = max(h1, mix(low1, dot(b, V) / lb, wb));
    }
    float a0 = -acos(clamp(h1, -1.0, 1.0)), a1 = acos(clamp(h0, -1.0, 1.0));
    float i0 = (cosN + 2.0 * a0 * sin(n) - cos(2.0 * a0 - n)) * 0.25;
    float i1 = (cosN + 2.0 * a1 * sin(n) - cos(2.0 * a1 - n)) * 0.25;
    vis += pL * (i0 + i1);
  }
  vis = clamp(vis / float(SLICES), 0.0, 1.0);
  oCol = vec4(vis, z, 0.0, 1.0);
}`;

const BLUR_FRAG = /* glsl */`${HEAD}
layout(location = 0) out vec4 oCol;
uniform sampler2D tAo;
uniform vec2 uStep;
void main() {
  vec2 c = textureLod(tAo, vUv, 0.0).rg;
  float sum = c.r * 1.2, w = 1.2;
  for (int i = -3; i <= 3; i++) {
    if (i == 0) continue;
    vec2 s = textureLod(tAo, vUv + uStep * float(i), 0.0).rg;
    float k = exp(-float(i * i) * 0.14) * exp(-abs(s.g - c.g) / (c.g * 0.006 + 0.02) * 0.6);
    sum += s.r * k; w += k;
  }
  oCol = vec4(sum / w, c.g, 0.0, 1.0);
}`;

// combined HDR colour: direct + ambient × occlusion
const COMBINE_FRAG = /* glsl */`${HEAD}
layout(location = 0) out vec4 oCol;
uniform sampler2D tDirect;
uniform sampler2D tAmbient;
uniform sampler2D tAo;
uniform highp sampler2D tDepth;
uniform vec4 uNF; // as in the occlusion pass
uniform vec2 uAoRes;
uniform float uAoPower;
uniform float uAoOn;
uniform float uDebug;
uniform float uMirror;  // reflections in water and polished floors: 0 off
uniform mat4 uCam;      // view → world
uniform vec4 uProj;     // as in the occlusion pass
uniform float uFrame;
uniform sampler2D uNoise;
${RIPPLE_GLSL}
float viewZ(vec2 uv) { return uNF.x * uNF.y / (uNF.z + textureLod(tDepth, uv, 0.0).r * uNF.w); }
vec2 toUv(vec3 p) { return vec2(p.x / (-p.z * uProj.x) - uProj.z, p.y / (-p.z * uProj.y) - uProj.w) * 0.5 + 0.5; }
// what the ray from the water at P (view space) meets on the screen; alpha: how sure
vec4 mirrored(vec3 P, vec3 R, float jitter) {
  float s = max(0.2, -P.z * 0.01), t = s * (0.3 + jitter);
  for (int i = 0; i < 30; i++) {
    vec3 q = P + R * t;
    vec2 u = toUv(q);
    if (q.z > -uNF.x || u.x < 0.0 || u.x > 1.0 || u.y > 1.0 || u.y < 0.0) break;
    float dz = -q.z - viewZ(u);
    if (dz > 0.0 && dz < s * 2.2 + 1.2) {
      float a = max(t - s, 0.0), b = t;
      for (int k = 0; k < 5; k++) { float m = 0.5 * (a + b); q = P + R * m; if (-q.z - viewZ(toUv(q)) > 0.0) b = m; else a = m; }
      u = toUv(P + R * b);
      vec4 A = textureLod(tAmbient, u, 0.0);
      if (A.a > 0.5) {
        vec2 e = smoothstep(vec2(0.0), vec2(0.06), u) * smoothstep(vec2(0.0), vec2(0.06), 1.0 - u);
        return vec4(textureLod(tDirect, u, 0.0).rgb + A.rgb * 0.85, e.x * e.y);
      }
    }
    t += s; s *= 1.21;
  }
  return vec4(0.0);
}
// The same from a polished floor indoors, where things stand close together: even steps across the screen, along which 1 / depth changes evenly.
//   M. McGuire, M. Mara, "Efficient GPU Screen-Space Ray Tracing", Journal of Computer Graphics Techniques 3(4), 2014
vec4 polished(vec3 P, vec3 R, float jitter) {
  const float N = 40.0;
  float far = 60.0; if (P.z + R.z * far > -uNF.x) far = (-uNF.x - P.z) / R.z * 0.999;
  vec3 Q = P + R * far;
  vec2 a = toUv(P), d = toUv(Q) - a, m = (step(vec2(0.0), d) - a) / (d + 1e-6 * (step(vec2(0.0), d) - 0.5));
  float end = min(1.0, min(m.x, m.y)), ka = -1.0 / P.z, kb = -1.0 / Q.z, was = 0.0, zw = -P.z;
  for (float i = 0.0; i < N; i++) {
    float f = (i + jitter) / N; f *= end * sqrt(f);
    float z = 1.0 / mix(ka, kb, f), dz = z - viewZ(a + d * f), thick = 0.3 + 0.012 * z;
    if (dz > 0.0 && dz < abs(z - zw) + thick) {
      float lo = was, hi = f;
      for (int k = 0; k < 5; k++) { float h = 0.5 * (lo + hi); if (1.0 / mix(ka, kb, h) - viewZ(a + d * h) > 0.0) hi = h; else lo = h; }
      vec2 u = a + d * hi;
      if (1.0 / mix(ka, kb, hi) - viewZ(u) < thick) { // else the ray has passed behind the edge of something nearer
        vec4 A = textureLod(tAmbient, u, 0.0);
        if (A.a < 0.5) return vec4(0.0);
        vec2 e = smoothstep(vec2(0.0), vec2(0.05), u) * smoothstep(vec2(0.0), vec2(0.05), 1.0 - u);
        return vec4((textureLod(tDirect, u, 0.0).rgb + A.rgb * 0.9) * (A.a > 1.5 ? 2.5 : 1.0), e.x * e.y); // a lamp: brighter than it is drawn
      }
    }
    was = f; zw = z;
  }
  return vec4(0.0);
}
void main() {
  vec4 dir4 = textureLod(tDirect, vUv, 0.0); // alpha: how much of the light did not come from the sky, seen or mirrored
  vec3 direct = dir4.rgb;
  float sky = 1.0 - clamp(dir4.a, 0.0, 1.0);
  vec4 amb4 = textureLod(tAmbient, vUv, 0.0);
  vec3 amb = amb4.rgb;
  bool tiled = amb4.a < -0.2; // a polished floor: its reflection takes the place of the soft light, which the first target holds
  if (uMirror > 0.5 && amb4.a < 0.5 && !tiled && uDebug < 0.5) {
    float z = viewZ(vUv);
    if (z < uNF.y * 0.98) {
      vec2 n = vUv * 2.0 - 1.0;
      vec3 P = vec3((n.x + uProj.z) * uProj.x * z, (n.y + uProj.w) * uProj.y * z, -z), V = normalize(P);
      vec3 N = rippleNormal(uNoise, (uCam * vec4(P, 1.0)).xz, z, vec2(0.9, 1.0)) * mat3(uCam);
      vec3 R = reflect(V, N), up = vec3(0.0, 1.0, 0.0) * mat3(uCam);
      R = normalize(R + up * max(0.0, 0.02 - dot(R, up)));
      float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uFrame, vec2(0.06711056, 0.00583715))));
      vec4 hit = mirrored(P, R, j);
      float F = 0.022 + 0.978 * pow(1.0 - clamp(dot(-V, N), 0.0, 1.0), 5.0);
      sky *= (1.0 - hit.a) * dot(amb, vec3(0.2126, 0.7152, 0.0722));
      amb = mix(amb, hit.rgb * F, hit.a);
      sky /= max(dot(direct + amb, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
    }
    oCol = vec4(min(direct + amb, vec3(120.0)), min(sky, 1.0));
    return;
  }
  float ao = 1.0;
  if (uAoOn > 0.5) {
    float z = viewZ(vUv);
    // joint bilateral upsampling from the half-resolution target
    vec2 p = floor(gl_FragCoord.xy) * 0.5, i = floor(p), f = p - i; // each of its pixels was worked out for every other one here
    float s = 0.0, w = 0.0;
    for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
      vec2 t = textureLod(tAo, (i + vec2(float(x), float(y)) + 0.5) / uAoRes, 0.0).rg;
      float k = (x == 0 ? 1.0 - f.x : f.x) * (y == 0 ? 1.0 - f.y : f.y) + 0.004;
      k *= 1.0 / (0.0004 + abs(t.g - z) / z);
      s += t.r * k; w += k;
    }
    ao = pow(clamp(s / w, 0.0, 1.0), uAoPower);
  }
  // light that bounces inside a crevice keeps some of its own colour instead of going black
  vec3 soft = tiled ? direct : amb, albedoish = clamp(soft / (max(max(soft.r, soft.g), soft.b) + 1e-4), 0.0, 1.0) * 0.55;
  vec3 aoC = max(vec3(ao), ((ao * (2.0404 * albedoish - 0.3324) + (-4.7951 * albedoish + 0.6417)) * ao + (2.7552 * albedoish + 0.6903)) * ao);
  if (tiled && uDebug < 0.5) {
    float z = viewZ(vUv); vec2 n = vUv * 2.0 - 1.0; vec4 hit = vec4(0.0);
    vec3 P = vec3((n.x + uProj.z) * uProj.x * z, (n.y + uProj.w) * uProj.y * z, -z), V = normalize(P), up = vec3(0.0, 1.0, 0.0) * mat3(uCam);
    vec2 q = gl_FragCoord.xy, r = fract(52.9829189 * fract(vec2(dot(q, vec2(0.06711056, 0.00583715)), dot(q.yx + 31.7, vec2(0.06711056, 0.00583715)))) + uFrame * vec2(0.75487766, 0.56984029));
    vec3 R = reflect(V, up), S = normalize(cross(R, up) + 1e-5); // a little rough: further away the picture blurs
    if (uMirror > 0.5) hit = polished(P, normalize(R + (S * (r.x - 0.5) + up * (r.y - 0.3)) * 0.02 * (1.0 + 2.5 * max(-0.5 * amb4.a - 1.0, 0.0))), r.x);
    // share that is mirrored: B. Karis, "Physically Based Shading on Mobile", 2014
    float c = clamp(-dot(V, up), 0.0, 1.0), a = min(0.81, exp2(-9.28 * c)) * 0.9 + 0.04, F = 0.04 * (0.983 - 1.04 * a) + 1.04 * a - 0.038;
    amb = mix(amb * ao, hit.rgb * F * min(-0.5 * amb4.a, 1.0), hit.a);
    oCol = vec4(min(direct * aoC + amb, vec3(120.0)), sky);
    return;
  }
  // cracks also lose a little of their direct light (gaps smaller than a shadow-map texel)
  vec3 col = direct * mix(1.0, ao, 0.22) + amb * aoC;
  if (uDebug > 0.5) col = uDebug < 1.5 ? vec3(ao) : uDebug < 2.5 ? amb : direct;
  oCol = vec4(min(col, vec3(120.0)), sky);
}`;

const DOWN_FRAG = /* glsl */`${HEAD}
layout(location = 0) out vec4 oCol;
uniform sampler2D tSrc;
uniform vec2 uPx;
uniform float uFirst;
vec3 S(float x, float y) {
  vec3 c = textureLod(tSrc, vUv + vec2(x, y) * uPx, 0.0).rgb;
  if (uFirst > 0.0) {
    c = max(c * uFirst - 0.9, 0.0) / uFirst;
    c /= 1.0 + max(c.r, max(c.g, c.b)) * uFirst * 0.12; // tame single hot pixels
  }
  return c;
}
void main() {
  vec3 c = S(0.0, 0.0) * 0.125;
  c += (S(-1.0, 1.0) + S(1.0, 1.0) + S(-1.0, -1.0) + S(1.0, -1.0)) * 0.125;
  c += (S(-2.0, 0.0) + S(2.0, 0.0) + S(0.0, -2.0) + S(0.0, 2.0)) * 0.0625;
  c += (S(-2.0, 2.0) + S(2.0, 2.0) + S(-2.0, -2.0) + S(2.0, -2.0)) * 0.03125;
  oCol = vec4(c, 1.0);
}`;

const UP_FRAG = /* glsl */`${HEAD}
layout(location = 0) out vec4 oCol;
uniform sampler2D tSrc;
uniform vec2 uPx;
void main() {
  vec3 c = textureLod(tSrc, vUv, 0.0).rgb * 4.0;
  c += (textureLod(tSrc, vUv + vec2(-uPx.x, 0.0), 0.0).rgb + textureLod(tSrc, vUv + vec2(uPx.x, 0.0), 0.0).rgb
      + textureLod(tSrc, vUv + vec2(0.0, -uPx.y), 0.0).rgb + textureLod(tSrc, vUv + vec2(0.0, uPx.y), 0.0).rgb) * 2.0;
  c += textureLod(tSrc, vUv + uPx, 0.0).rgb + textureLod(tSrc, vUv - uPx, 0.0).rgb
     + textureLod(tSrc, vUv + vec2(uPx.x, -uPx.y), 0.0).rgb + textureLod(tSrc, vUv + vec2(-uPx.x, uPx.y), 0.0).rgb;
  oCol = vec4(c / 16.0, 1.0);
}`;

// average brightness of the picture (mean of logarithms, the sky counts little): one pixel, blended over the frames
const EYE_FRAG = /* glsl */`${HEAD}
layout(location = 0) out vec4 oCol;
uniform sampler2D tHdr;
uniform float uExposure;
uniform float uRate;
void main() {
  float s = 0.0, w = 0.0;
  for (int y = 0; y < 9; y++) for (int x = 0; x < 16; x++) {
    vec2 u = (vec2(float(x), float(y)) + 0.5) / vec2(16.0, 9.0);
    float k = mix(1.0, 0.25, smoothstep(0.5, 0.85, u.y)) * (1.0 - 0.5 * abs(u.x - 0.5));
    s += k * log(clamp(dot(textureLod(tHdr, u, 0.0).rgb, vec3(0.2126, 0.7152, 0.0722)) * uExposure, 0.006, 1.2)); w += k;
  }
  oCol = vec4(exp(s / w), 0.0, 0.0, uRate);
}`;

// What a photographer does afterwards with a picture of a building against the light: the sky is held back, the shade is lifted, and
// the grain of the materials stays as it is. The brightness of a pixel is split into that of its surroundings, as far as they are about as
// bright as itself, and the rest; only the range of the first part is narrowed. "About as bright" comes from a bilateral grid: the picture in
// tiles, and in every tile the mean of what falls into each step of one stop.
//   F. Durand, J. Dorsey, "Fast Bilateral Filtering for the Display of High-Dynamic-Range Images", SIGGRAPH 2002
//   J. Chen, S. Paris, F. Durand, "Real-time Edge-Aware Image Processing with the Bilateral Grid", SIGGRAPH 2007
const TILES = [64, 36], STOPS = 12, DARKEST = -8; // the steps lie beside each other in a picture
const GRID_HEAD = /* glsl */`${HEAD}
const vec2 TILES = vec2(${TILES[0]}.0, ${TILES[1]}.0);
const float STOPS = ${STOPS}.0, DARKEST = ${DARKEST}.0;
`;
const LUM_FRAG = /* glsl */`${GRID_HEAD}
layout(location = 0) out vec4 oCol;
uniform sampler2D tHdr;
uniform vec2 uPx;
uniform float uExposure;
float at(float x, float y) { return dot(min(textureLod(tHdr, vUv + vec2(x, y) * uPx, 0.0).rgb, vec3(64.0)), vec3(0.2126, 0.7152, 0.0722)); }
void main() { oCol = vec4(log2(max(0.25 * (at(-1.0, -1.0) + at(1.0, -1.0) + at(-1.0, 1.0) + at(1.0, 1.0)) * uExposure, 1e-4)), 0.0, 0.0, 1.0); }`;
const GRID_FRAG = /* glsl */`${GRID_HEAD}
layout(location = 0) out vec4 oCol; // sum of the brightness (stops) and number of pixels
uniform sampler2D tLum;
void main() {
  vec2 p = gl_FragCoord.xy - 0.5; float k = floor(p.x / TILES.x);
  p.x -= k * TILES.x;
  vec2 s = vec2(0.0);
  for (int y = 0; y < 6; y++) for (int x = 0; x < 6; x++) {
    float l = textureLod(tLum, (p + (vec2(float(x), float(y)) + 0.5) / 6.0) / TILES, 0.0).r;
    s += vec2(l, 1.0) * max(0.0, 1.0 - abs(clamp(l - DARKEST - 0.5, 0.0, STOPS - 1.0) - k));
  }
  oCol = vec4(s / 36.0, 0.0, 1.0);
}`;
const SPREAD_FRAG = /* glsl */`${GRID_HEAD}
layout(location = 0) out vec4 oCol;
uniform sampler2D tGrid;
void main() {
  ivec2 T = ivec2(TILES), p = ivec2(gl_FragCoord.xy); int k = p.x / T.x; p.x -= k * T.x;
  vec2 s = vec2(0.0);
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    int j = k + z; if (j < 0 || j >= int(STOPS)) continue;
    s += texelFetch(tGrid, clamp(p + ivec2(x, y), ivec2(0), T - 1) + ivec2(j * T.x, 0), 0).rg * float((2 - abs(x)) * (2 - abs(y)) * (2 - abs(z)));
  }
  oCol = vec4(s / 64.0, 0.0, 1.0);
}`;

export const TONEMAP_GLSL = /* glsl */`
// Filmic curve after Uchimura ("Practical HDR and Wide Color Techniques", CEDEC 2017): a straight middle,
// so façade colours stay true, a short toe for contrast and a long shoulder that keeps detail in sunlit white.
vec3 tmCurve(vec3 x) {
  const float P = 1.0, a = 1.06, m = 0.25, l = 0.32, c = 1.30, b = 0.0;
  const float l0 = ((P - m) * l) / a, S0 = m + l0, S1 = m + a * l0, C2 = (a * P) / (P - S1), CP = -C2 / P;
  vec3 w0 = 1.0 - smoothstep(vec3(0.0), vec3(m), x);
  vec3 w2 = step(vec3(m + l0), x);
  vec3 w1 = 1.0 - w0 - w2;
  vec3 T = m * pow(max(x, 0.0) / m, vec3(c)) + b;
  vec3 S = P - (P - S1) * exp(CP * (x - S0));
  vec3 L = m + a * (x - m);
  return T * w0 + L * w1 + S * w2;
}
vec3 toneMapCampus(vec3 col, float exposure) {
  col *= exposure;
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  vec3 per = tmCurve(col);                       // per channel: hot colours bleach naturally
  vec3 hue = col * (tmCurve(vec3(lum)).r / max(lum, 1e-4)); // on luminance: hue is kept
  vec3 t = mix(per, min(hue, vec3(1.0)), 0.35);
  float tl = dot(t, vec3(0.2126, 0.7152, 0.0722));
  return clamp(mix(vec3(tl), t, 1.01), 0.0, 1.0);
}
`;

const TONE_FRAG = /* glsl */`${GRID_HEAD}
layout(location = 0) out vec4 oCol;
uniform sampler2D tGrid;
uniform vec4 uRange; // share of the range that is kept above and below the middle, the middle (stops), most that is lifted (stops)
uniform sampler2D tHdr;
uniform sampler2D tBloom;
uniform float uBloom;
uniform float uExposure;
uniform sampler2D tEye;
uniform vec4 uEye; // how the exposure follows the picture: mean brightness aimed at, how far (exponent), least and most
uniform float uHold; // how far the sky keeps its own exposure while that of the ground follows the picture: 0 not at all, 1 entirely
${TONEMAP_GLSL}
// brightness of what surrounds a pixel and is about as bright (stops)
float around(float l) {
  float k = clamp(l - DARKEST - 0.5, 0.0, STOPS - 1.0), k0 = min(floor(k), STOPS - 2.0);
  vec2 p = clamp(vUv * TILES, vec2(0.5), TILES - 0.5), size = vec2(TILES.x * STOPS, TILES.y);
  vec2 s = mix(textureLod(tGrid, vec2(p.x + k0 * TILES.x, p.y) / size, 0.0).rg, textureLod(tGrid, vec2(p.x + (k0 + 1.0) * TILES.x, p.y) / size, 0.0).rg, k - k0);
  return s.y > 0.0001 ? s.x / s.y : l;
}
void main() {
  float eye = clamp(pow(uEye.x / max(texelFetch(tEye, ivec2(0), 0).r, 0.003), uEye.y), uEye.z, uEye.w);
  vec4 hdr = textureLod(tHdr, vUv, 0.0);
  vec3 c = hdr.rgb + textureLod(tBloom, vUv, 0.0).rgb * uBloom;
  float hold = -uHold * hdr.a * log2(eye); // stops
  if (uRange.x < 1.0) {
    float d = around(log2(max(dot(c, vec3(0.2126, 0.7152, 0.0722)) * uExposure, 1e-4))) + log2(eye) + hold - uRange.z;
    c *= exp2(d > 0.0 ? d * (uRange.x - 1.0) - 0.35 * max(d - 1.2, 0.0) : min(d * (uRange.y - 1.0), uRange.w)); // brighter than white walls in the sun is only the sky: held back twice as much
  }
  oCol = vec4(toneMapCampus(c, uExposure * eye * exp2(hold)), 1.0);
}`;

// This frame joins the ones before it. `uStill`: nothing has moved, the plain mean is taken.
const JOIN_FRAG = /* glsl */`${HEAD}
layout(location = 0) out vec4 oCol;
uniform sampler2D tNow;
uniform sampler2D tPast;
uniform highp sampler2D tDepth;
uniform vec4 uIn;     // size of this frame in pixels, and 1 / size
uniform vec4 uOut;    // size of the picture
uniform vec2 uShift;  // where in its pixel this frame has looked, from the middle
uniform highp mat4 uBack; // position on the screen now → before
uniform float uShare; // of this frame
uniform float uTurned; // 1: the depth buffer runs from 1 close to the eye down to 0
uniform float uStill;
uniform float uKeep;
vec3 toY(vec3 c) { return vec3(dot(c, vec3(0.25, 0.5, 0.25)), 0.5 * (c.r - c.b), dot(c, vec3(-0.25, 0.5, -0.25))); }
vec3 toRgb(vec3 c) { float t = c.x - c.z; return vec3(t + c.y, c.x + c.z, t - c.y); }
// Catmull-Rom in five reads (J. Jimenez, "Filmic SMAA", SIGGRAPH 2016): a bilinear read at every frame would blur the past away
vec3 past(vec2 uv) {
  vec2 p = uv * uOut.xy, c = floor(p - 0.5) + 0.5, f = p - c, f2 = f * f, f3 = f2 * f;
  vec2 w0 = f2 - 0.5 * (f3 + f), w1 = 1.5 * f3 - 2.5 * f2 + 1.0, w3 = 0.5 * (f3 - f2), w12 = 1.0 - w0 - w3, w2 = w12 - w1;
  vec2 a = (c - 1.0) * uOut.zw, b = (c + w2 / w12) * uOut.zw, d = (c + 2.0) * uOut.zw;
  vec3 s0 = textureLod(tPast, vec2(b.x, a.y), 0.0).rgb, s1 = textureLod(tPast, vec2(a.x, b.y), 0.0).rgb, s2 = textureLod(tPast, b, 0.0).rgb, s3 = textureLod(tPast, vec2(d.x, b.y), 0.0).rgb, s4 = textureLod(tPast, vec2(b.x, d.y), 0.0).rgb;
  float k0 = w12.x * w0.y, k1 = w0.x * w12.y, k2 = w12.x * w12.y, k3 = w3.x * w12.y, k4 = w12.x * w3.y;
  vec3 r = (k0 * s0 + k1 * s1 + k2 * s2 + k3 * s3 + k4 * s4) / (k0 + k1 + k2 + k3 + k4);
  return clamp(r, min(min(min(s0, s1), min(s2, s3)), s4), max(max(max(s0, s1), max(s2, s3)), s4));
}
void main() {
  vec2 pos = vUv * uIn.xy, mid = floor(pos) + 0.5;
  if (uStill > 0.5) { vec4 p = textureLod(tPast, vUv, 0.0); oCol = vec4(mix(p.rgb, textureLod(tNow, vUv, 0.0).rgb, uShare), uShare < 1.0 ? p.a : 0.0); return; }
  ivec2 c = ivec2(mid), top = ivec2(uIn.xy) - 1, at = c;
  vec2 d0 = mid + uShift - pos;
  float zoom = uOut.x * uIn.z, sgn = 1.0 - 2.0 * uTurned, near = 1.0 - uTurned, sum = 0.0, best = 0.0;
  vec3 m1 = vec3(0.0), m2 = vec3(0.0), lo = vec3(1e3), hi = vec3(-1e3), now = vec3(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec2 q = clamp(c + ivec2(x, y), ivec2(0), top);
    vec3 s = toY(texelFetch(tNow, q, 0).rgb);
    float z = texelFetch(tDepth, q, 0).r;
    if (z * sgn < near * sgn) { near = z; at = q; } // an outline moves with what lies in front
    m1 += s; m2 += s * s; lo = min(lo, s); hi = max(hi, s);
    vec2 o = (d0 + vec2(float(x), float(y))) * zoom;
    float w = exp(-2.2 * dot(o, o));
    now += s * w; sum += w; best = max(best, w);
  }
  now = sum > 0.002 ? now / sum : toY(textureLod(tNow, vUv, 0.0).rgb);
  vec2 n = (vec2(at) + 0.5) * uIn.zw;
  highp vec4 b = uBack * vec4(n * 2.0 - 1.0, mix(near * 2.0 - 1.0, near, uTurned), 1.0);
  vec2 move = b.xy / b.w * 0.5 + 0.5 - n, uv = vUv + move;
  if (b.w <= 0.0 || any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) { oCol = vec4(toRgb(mix(toY(textureLod(tNow, vUv, 0.0).rgb), m1 / 9.0, 0.35)), 0.0); return; } // seen for the first time
  vec3 h = toY(past(uv)), mean = m1 / 9.0, dev = sqrt(max(m2 / 9.0 - mean * mean, 0.0));
  lo = max(lo, mean - 1.25 * dev); hi = min(hi, mean + 1.25 * dev);
  // Bars and joints narrower than a pixel are hit in one frame and missed in the next; cut to what this frame has hit, the past would forget them again and
  // again, and they blink. So every pixel remembers how far its brightness has swung lately, and what the past may differ by grows with it. What hurries by
  // wipes that memory out, or it would leave a trail.
  float shift = length(move * uOut.xy), swing = (1.0 - smoothstep(0.5, 4.0, shift)) * mix(textureLod(tPast, uv, 0.0).a, abs(now.x - h.x), 0.1), more = uKeep * swing;
  lo -= more * vec3(1.0, 0.6, 0.6); hi += more * vec3(1.0, 0.6, 0.6);
  // towards the mean until inside
  vec3 half_ = max(0.5 * (hi - lo), 0.001), centre = 0.5 * (hi + lo), v = h - centre, u = abs(v / half_);
  float out_ = max(u.x, max(u.y, u.z));
  if (out_ > 1.0) h = centre + v / out_;
  float share = uShare * mix(clamp(best * 1.2, 0.12, 1.0), 1.0, step(zoom, 1.01));
  share = mix(share, max(share, 0.25), smoothstep(8.0, 60.0, shift));
  oCol = vec4(max(toRgb(mix(h, now, share)), 0.0), swing);
}`;

const OUT_FRAG = /* glsl */`${HEAD}
layout(location = 0) out vec4 oCol;
uniform sampler2D tCol;
uniform vec2 uPx;
uniform float uSharp;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec3 c = textureLod(tCol, vUv, 0.0).rgb;
  // light unsharp mask, limited to the local range so it cannot ring
  vec3 a = textureLod(tCol, vUv + vec2(uPx.x, 0.0), 0.0).rgb, b = textureLod(tCol, vUv - vec2(uPx.x, 0.0), 0.0).rgb;
  vec3 d = textureLod(tCol, vUv + vec2(0.0, uPx.y), 0.0).rgb, e = textureLod(tCol, vUv - vec2(0.0, uPx.y), 0.0).rgb;
  vec3 lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e)));
  c = clamp(c + (c * 4.0 - a - b - d - e) * uSharp, lo, hi);
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
  c += (hash(gl_FragCoord.xy) + hash(gl_FragCoord.xy + 71.7) - 1.0) / 255.0;
  oCol = vec4(c, 1.0);
}`;

const pass = (frag, uniforms, defines) => new THREE.RawShaderMaterial({
  glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: frag, ...(defines && { defines }),
  uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, { value: v }])),
  depthTest: false, depthWrite: false, blending: THREE.NoBlending,
});

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

const BLOOM_LEVELS = 6;
const HALF = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false };

export class Pipeline {
  constructor(renderer, { ao = 'high', maxSamples = 32 } = {}) {
    this.renderer = renderer;
    this.turned = renderer.capabilities.reversedDepthBuffer; // see targets()
    this.maxSamples = maxSamples; // frames averaged for a still view
    this.count = 0; // how many of them there are
    this.tick = 0;
    this.scale = 1; // share of the resolution drawn while the view moves
    this.known = false; // is there an earlier picture to join?
    this.view = new THREE.Matrix4(); this.last = new THREE.Matrix4(); // map → screen, in this frame and in the one before
    this.exposure = 1;
    this.bloom = 0.05;
    this.sharpen = 0.14; this.crisp = 1;
    this.debug = 0;
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.quad = new THREE.Mesh(g, null);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);

    const v2 = () => new THREE.Vector2(), v4 = () => new THREE.Vector4();
    this.aoOn = ao !== 'off';
    const def = ao === 'high' ? { AO_SLICES: 3, AO_STEPS: 6 } : { AO_SLICES: 2, AO_STEPS: 4 };
    this.mAo = pass(AO_FRAG, { tDepth: null, uProj: v4(), uNF: v4(), uRes: v2(), uPxPerM: 1, uFrame: 0, uRadiusScale: 1 }, def);
    this.mBlur = pass(BLUR_FRAG, { tAo: null, uStep: v2() });
    this.mCombine = pass(COMBINE_FRAG, { tDirect: null, tAmbient: null, tAo: null, tDepth: null, uNF: v4(), uAoRes: v2(), uAoPower: 1.25, uAoOn: 1, uDebug: 0, uMirror: 1, uCam: new THREE.Matrix4(), uProj: v4(), uFrame: 0, uNoise: null });
    this.mDown = pass(DOWN_FRAG, { tSrc: null, uPx: v2(), uFirst: 0 });
    this.mUp = pass(UP_FRAG, { tSrc: null, uPx: v2() });
    this.mUp.blending = THREE.CustomBlending;
    this.mUp.blendEquation = THREE.AddEquation;
    this.mUp.blendSrc = THREE.OneFactor; this.mUp.blendDst = THREE.OneFactor;
    this.mUp.transparent = true;
    this.eyeFresh = true;
    this.mEye = pass(EYE_FRAG, { tHdr: null, uExposure: 1, uRate: 1 });
    this.mTone = pass(TONE_FRAG, { tHdr: null, tBloom: null, uBloom: 0, uExposure: 1, tEye: null, uEye: v4(), tGrid: null, uRange: v4(), uHold: 0 });
    this.eye = [0.19, 0.9, 0.78, 1.8]; this.range = [0.65, 1, -0.7, 1]; this.hold = 1; // see TONE_FRAG
    this.mLum = pass(LUM_FRAG, { tHdr: null, uPx: v2(), uExposure: 1 });
    this.mGrid = pass(GRID_FRAG, { tLum: null });
    this.mSpread = pass(SPREAD_FRAG, { tGrid: null });
    this.grid = [0, 1].map(() => new THREE.WebGLRenderTarget(TILES[0] * STOPS, TILES[1], { ...HALF, format: THREE.RGFormat }));
    { const m = this.mEye; m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.transparent = true; }
    this.mJoin = pass(JOIN_FRAG, { tNow: null, tPast: null, tDepth: null, uIn: v4(), uOut: v4(), uShift: v2(), uBack: new THREE.Matrix4(), uShare: 1, uStill: 0, uKeep: 1.5, uTurned: this.turned ? 1 : 0 });
    this.rtEye = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.mOut = pass(OUT_FRAG, { tCol: null, uPx: v2(), uSharp: 0 });
  }

  /** Everything that fills a target, for the driver to compile (warm.js). */
  get passes() { return [this.mAo, this.mBlur, this.mCombine, this.mDown, this.mUp, this.mEye, this.mLum, this.mGrid, this.mSpread, this.mTone, this.mJoin, this.mOut]; }

  /** Size of the picture in pixels. */
  setSize(w, h) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    for (const t of [this.full, this.part]) this.drop(t);
    this.pictures?.forEach((t) => t.dispose());
    this.full = this.targets(w, h); this.part = null;
    this.pictures = [0, 1].map(() => new THREE.WebGLRenderTarget(w, h, HALF));
    this.count = 0; this.known = false;
  }

  /**
   * Everything a frame of this size is drawn into. The depths are floating-point numbers that fall from 1 at the eye to 0 far away wherever the browser can
   * do it (EXT_clip_control): that spreads their steps evenly over all distances, and faces a finger's breadth apart do not flicker even 500 m from a walker,
   * whose own hand is 10 cm from the eye. N. Reed, "Depth Precision Visualized", 2015.
   */
  targets(w, h) {
    const depth = new THREE.DepthTexture(w, h, this.turned ? THREE.FloatType : THREE.UnsignedIntType);
    depth.minFilter = depth.magFilter = THREE.NearestFilter;
    const aw = Math.ceil(w / 2), ah = Math.ceil(h / 2), one = { ...HALF, format: THREE.RGFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, bloom = [];
    for (let i = 0, bw = aw, bh = ah; i < BLOOM_LEVELS && Math.min(bw, bh) > 6; i++, bw = Math.ceil(bw / 2), bh = Math.ceil(bh / 2)) bloom.push(new THREE.WebGLRenderTarget(bw, bh, HALF));
    return {
      w, h, bloom,
      main: new THREE.WebGLRenderTarget(w, h, { ...HALF, depthBuffer: true, count: 2, depthTexture: depth }),
      hdr: new THREE.WebGLRenderTarget(w, h, HALF), ldr: new THREE.WebGLRenderTarget(w, h, HALF),
      ao: [0, 1].map(() => new THREE.WebGLRenderTarget(aw, ah, one)),
      lum: new THREE.WebGLRenderTarget(Math.ceil(w / 4), Math.ceil(h / 4), { ...HALF, format: THREE.RedFormat }),
    };
  }

  drop(t) { if (t) for (const q of [t.main, t.hdr, t.ldr, t.lum, ...t.ao, ...t.bloom]) { q.depthTexture?.dispose(); q.dispose(); } }

  /** The targets of a moving view. */
  get moving() {
    if (this.scale >= 1) return this.full;
    const w = Math.round(this.w * this.scale), h = Math.round(this.h * this.scale);
    if (this.part?.w !== w || this.part.h !== h) { this.drop(this.part); this.part = this.targets(w, h); }
    return this.part;
  }

  blit(mat, target) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scene, this.cam);
  }

  /** Order the programs of the scene for the target they will draw into. */
  compile(scene, camera) {
    this.renderer.setRenderTarget(this.full.main);
    this.renderer.compile(scene, camera);
    this.renderer.setRenderTarget(null);
  }

  /** Something has changed: the average of the still view starts again. `cut`: another view altogether. */
  restart({ cut = false } = {}) { this.count = 0; if (cut) { this.known = false; this.eyeFresh = true; } }

  get converged() { return this.count >= this.maxSamples; }

  /**
   * Render one frame. `still`: nothing has changed since the last one, it is averaged with those before it.
   * `beforeSample(i)` runs before each of these (used to move the light on the sun's disc).
   */
  render(scene, camera, { still = false, beforeSample = null } = {}) {
    const R = this.renderer, T = still ? this.full : this.moving, autoClear = R.autoClear;
    R.autoClear = true;
    if (still) beforeSample?.(this.count);
    camera.updateMatrixWorld();
    this.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (!this.known) this.last.copy(this.view);

    // where in its pixel this frame looks
    const k = (this.tick = (this.tick + 1) % 4096), jx = halton((k % 32) + 1, 2) - 0.5, jy = halton((k % 32) + 1, 3) - 0.5;
    const P = camera.projectionMatrix.elements, p8 = P[8], p9 = P[9];
    P[8] += (2 * jx) / T.w; P[9] += (2 * jy) / T.h;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    SHARED.uSplit.value = 1; SHARED.uGrain.value.set(k % 64, still ? 1 : 0);
    R.setRenderTarget(T.main);
    R.setClearColor(0x000000, 0);
    R.render(scene, camera);
    this.info = { calls: R.info.render.calls, triangles: R.info.render.triangles };

    const depth = T.main.depthTexture, proj = [1 / P[0], 1 / P[5], P[8], P[9]], deep = camera.far - camera.near, back = this.turned ? [camera.near, deep] : [camera.far, -deep];
    P[8] = p8; P[9] = p9;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    if (this.aoOn) {
      const [a, b] = T.ao, u = this.mAo.uniforms;
      u.tDepth.value = depth;
      u.uProj.value.set(...proj);
      u.uNF.value.set(camera.near, camera.far, ...back);
      u.uRes.value.set(a.width, a.height);
      u.uPxPerM.value = P[5] * a.height * 0.5;
      u.uFrame.value = k % 64;
      this.blit(this.mAo, a);
      this.mBlur.uniforms.tAo.value = a.texture; this.mBlur.uniforms.uStep.value.set(1 / a.width, 0);
      this.blit(this.mBlur, b);
      this.mBlur.uniforms.tAo.value = b.texture; this.mBlur.uniforms.uStep.value.set(0, 1 / a.height);
      this.blit(this.mBlur, a);
    }
    {
      const u = this.mCombine.uniforms;
      u.uProj.value.set(...proj);
      u.tDirect.value = T.main.textures[0]; u.tAmbient.value = T.main.textures[1];
      u.tAo.value = T.ao[0].texture; u.tDepth.value = depth;
      u.uNF.value.set(camera.near, camera.far, ...back);
      u.uAoRes.value.set(T.ao[0].width, T.ao[0].height);
      u.uAoOn.value = this.aoOn ? 1 : 0; u.uDebug.value = this.debug;
      u.uCam.value.copy(camera.matrixWorld); u.uFrame.value = k % 64; u.uNoise.value = SHARED.uNoise.value;
      this.blit(this.mCombine, T.hdr);
    }
    const B = T.bloom;
    if (this.bloom > 0) {
      let src = T.hdr;
      for (let i = 0; i < B.length; i++) {
        const u = this.mDown.uniforms;
        u.tSrc.value = src.texture; u.uPx.value.set(1 / src.width, 1 / src.height); u.uFirst.value = i === 0 ? this.exposure : 0;
        this.blit(this.mDown, B[i]);
        src = B[i];
      }
      R.autoClear = false;
      for (let i = B.length - 1; i > 0; i--) {
        const u = this.mUp.uniforms;
        u.tSrc.value = B[i].texture; u.uPx.value.set(1 / B[i].width, 1 / B[i].height);
        this.blit(this.mUp, B[i - 1]);
      }
    }
    R.autoClear = false;
    {
      const u = this.mEye.uniforms;
      u.tHdr.value = T.hdr.texture; u.uExposure.value = this.exposure; u.uRate.value = this.eyeFresh ? 1 : 0.07;
      this.blit(this.mEye, this.rtEye);
      this.eyeFresh = false;
    }
    {
      const u = this.mLum.uniforms, [a, b] = this.grid;
      u.tHdr.value = T.hdr.texture; u.uPx.value.set(1 / T.w, 1 / T.h); u.uExposure.value = this.exposure;
      this.blit(this.mLum, T.lum);
      this.mGrid.uniforms.tLum.value = T.lum.texture; this.blit(this.mGrid, a);
      this.mSpread.uniforms.tGrid.value = a.texture; this.blit(this.mSpread, b);
      this.mSpread.uniforms.tGrid.value = b.texture; this.blit(this.mSpread, a);
    }
    {
      const u = this.mTone.uniforms;
      u.tGrid.value = this.grid[0].texture; u.uRange.value.fromArray(this.debug ? [1, 1, 0, 0] : this.range);
      u.tEye.value = this.rtEye.texture; u.uEye.value.fromArray(this.debug ? [1, 0, 1, 1] : this.eye); u.uHold.value = this.hold;
      u.tHdr.value = T.hdr.texture; u.tBloom.value = B[0].texture;
      u.uBloom.value = this.debug ? 0 : this.bloom; u.uExposure.value = this.debug === 1 ? 1 : this.exposure;
      this.blit(this.mTone, T.ldr);
    }
    const [before, after] = this.pictures;
    {
      const u = this.mJoin.uniforms;
      u.tNow.value = T.ldr.texture; u.tPast.value = before.texture; u.tDepth.value = depth;
      u.uIn.value.set(T.w, T.h, 1 / T.w, 1 / T.h); u.uOut.value.set(this.w, this.h, 1 / this.w, 1 / this.h);
      u.uShift.value.set(jx, jy);
      u.uBack.value.copy(this.view).invert().premultiply(this.last);
      u.uStill.value = still || !this.known ? 1 : 0;
      // later frames of a still view count more, so that nothing is left of the moving ones
      u.uShare.value = !this.known ? 1 : still ? 2 / (this.count + 8) : 0.1;
      this.blit(this.mJoin, after);
    }
    this.pictures.reverse(); this.last.copy(this.view); this.known = true;
    this.count = still ? this.count + 1 : 0;
    this.mOut.uniforms.tCol.value = after.texture;
    this.mOut.uniforms.uPx.value.set(1 / this.w, 1 / this.h);
    this.mOut.uniforms.uSharp.value = this.sharpen * (this.crisp += ((still ? 1 : 1.6) - this.crisp) * 0.15); // no jolt at every stop
    this.blit(this.mOut, null);
    R.autoClear = autoClear;
  }
}

/** Fallback without floating-point targets: the scene goes straight to the canvas, tone mapped by three.js. */
export class DirectPipeline {
  constructor(renderer) {
    this.renderer = renderer;
    this.maxSamples = 1; this.count = 0; this.info = {};
    renderer.toneMapping = THREE.NeutralToneMapping;
    SHARED.uSplit.value = 0;
  }

  set exposure(v) { this.renderer.toneMappingExposure = v; }
  get exposure() { return this.renderer.toneMappingExposure; }
  get converged() { return true; }
  setSize() {}
  restart() {}
  compile(scene, camera) { this.renderer.compile(scene, camera); }
  render(scene, camera) { this.renderer.setRenderTarget(null); this.renderer.render(scene, camera); this.info = { calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles }; }
}
