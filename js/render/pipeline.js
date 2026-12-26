// The frame: scene → ambient occlusion, reflections in the water → bloom → tone mapping → progressive refinement → screen.
//
// The map draws on demand, so a still camera is an opportunity: once nothing moves, further frames are
// rendered with a sub-pixel camera offset, another rotation of the occlusion samples and another point of
// the sun's disc, and averaged. A moving view costs one frame per frame; a still one converges within
// about a second to supersampled edges, noise-free occlusion and shadows that soften with distance.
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
uniform vec2 uNF;      // near, far
uniform vec2 uRes;     // size of this target
uniform float uPxPerM; // pixels of this target covered by one metre at one metre distance
uniform float uFrame;
uniform float uRadiusScale;
const float PI = 3.14159265;
const int SLICES = AO_SLICES;
const int STEPS = AO_STEPS;

float viewZ(vec2 uv) {
  float d = textureLod(tDepth, uv, 0.0).r;
  return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); // positive distance along the view axis
}
vec3 viewPos(vec2 uv) {
  float z = viewZ(uv);
  vec2 n = uv * 2.0 - 1.0;
  return vec3((n.x + uProj.z) * uProj.x * z, (n.y + uProj.w) * uProj.y * z, -z);
}
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

void main() {
  float d0 = textureLod(tDepth, vUv, 0.0).r;
  if (d0 >= 0.999999) { oCol = vec4(1.0, 60000.0, 0.0, 1.0); return; }
  vec3 P = viewPos(vUv);
  float z = -P.z;
  vec2 px = 1.0 / uRes;
  // normal from depth: on each axis take the neighbour that lies closer to this surface
  vec3 pl = viewPos(vUv - vec2(px.x, 0.0)), pr = viewPos(vUv + vec2(px.x, 0.0));
  vec3 pd = viewPos(vUv - vec2(0.0, px.y)), pu = viewPos(vUv + vec2(0.0, px.y));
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
      vec2 o = om * t * px;
      vec3 a = viewPos(vUv + o) - P, b = viewPos(vUv - o) - P;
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
uniform vec2 uNF;
uniform vec2 uAoRes;
uniform float uAoPower;
uniform float uAoOn;
uniform float uDebug;
uniform float uMirror;  // reflections in the water: 0 off
uniform mat4 uCam;      // view → world
uniform vec4 uProj;     // as in the occlusion pass
uniform float uFrame;
uniform sampler2D uNoise;
${RIPPLE_GLSL}
float viewZ(vec2 uv) { float d = textureLod(tDepth, uv, 0.0).r; return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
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
void main() {
  vec3 direct = textureLod(tDirect, vUv, 0.0).rgb;
  vec4 amb4 = textureLod(tAmbient, vUv, 0.0);
  vec3 amb = amb4.rgb;
  if (uMirror > 0.5 && amb4.a < 0.5 && uDebug < 0.5) {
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
      amb = mix(amb, hit.rgb * F, hit.a);
    }
    oCol = vec4(min(direct + amb, vec3(120.0)), 1.0);
    return;
  }
  float ao = 1.0;
  if (uAoOn > 0.5) {
    float d = textureLod(tDepth, vUv, 0.0).r;
    float z = uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x));
    // joint bilateral upsampling from the half-resolution target
    vec2 p = vUv * uAoRes - 0.5, i = floor(p), f = p - i;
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
  vec3 albedoish = clamp(amb / (max(max(amb.r, amb.g), amb.b) + 1e-4), 0.0, 1.0) * 0.55;
  vec3 aoC = max(vec3(ao), ((ao * (2.0404 * albedoish - 0.3324) + (-4.7951 * albedoish + 0.6417)) * ao + (2.7552 * albedoish + 0.6903)) * ao);
  // cracks also lose a little of their direct light (gaps smaller than a shadow-map texel)
  vec3 col = direct * mix(1.0, ao, 0.22) + amb * aoC;
  if (uDebug > 0.5) col = uDebug < 1.5 ? vec3(ao) : uDebug < 2.5 ? amb : direct;
  oCol = vec4(min(col, vec3(120.0)), 1.0);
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

const TONE_FRAG = /* glsl */`${HEAD}
layout(location = 0) out vec4 oCol;
uniform sampler2D tHdr;
uniform sampler2D tBloom;
uniform float uBloom;
uniform float uExposure;
uniform float uWeight;
uniform sampler2D tEye;
uniform float uAdapt;
${TONEMAP_GLSL}
void main() {
  float eye = mix(1.0, clamp(pow(0.27 / max(texelFetch(tEye, ivec2(0), 0).r, 0.003), 0.55), 0.92, 1.9), uAdapt);
  vec3 c = textureLod(tHdr, vUv, 0.0).rgb;
  c += textureLod(tBloom, vUv, 0.0).rgb * uBloom;
  oCol = vec4(toneMapCampus(c, uExposure * eye), uWeight);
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

export class Pipeline {
  constructor(renderer, { samples = 4, ao = 'high', maxSamples = 32 } = {}) {
    this.renderer = renderer;
    this.msaa = samples;
    this.maxSamples = maxSamples; // frames averaged for a still view
    this.count = 0;
    this.exposure = 1;
    this.bloom = 0.05;
    this.sharpen = 0.14;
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
    this.mAo = pass(AO_FRAG, { tDepth: null, uProj: v4(), uNF: v2(), uRes: v2(), uPxPerM: 1, uFrame: 0, uRadiusScale: 1 }, def);
    this.mBlur = pass(BLUR_FRAG, { tAo: null, uStep: v2() });
    this.mCombine = pass(COMBINE_FRAG, { tDirect: null, tAmbient: null, tAo: null, tDepth: null, uNF: v2(), uAoRes: v2(), uAoPower: 1.25, uAoOn: 1, uDebug: 0, uMirror: 1, uCam: new THREE.Matrix4(), uProj: v4(), uFrame: 0, uNoise: null });
    this.mDown = pass(DOWN_FRAG, { tSrc: null, uPx: v2(), uFirst: 0 });
    this.mUp = pass(UP_FRAG, { tSrc: null, uPx: v2() });
    this.mUp.blending = THREE.CustomBlending;
    this.mUp.blendEquation = THREE.AddEquation;
    this.mUp.blendSrc = THREE.OneFactor; this.mUp.blendDst = THREE.OneFactor;
    this.mUp.transparent = true;
    this.adapt = 0; // 1: exposure follows the brightness of the picture, as an eye does (walk mode)
    this.eyeFresh = true;
    this.mEye = pass(EYE_FRAG, { tHdr: null, uExposure: 1, uRate: 1 });
    this.mTone = pass(TONE_FRAG, { tHdr: null, tBloom: null, uBloom: 0, uExposure: 1, uWeight: 1, tEye: null, uAdapt: 0 });
    for (const m of [this.mTone, this.mEye]) { m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.transparent = true; }
    this.rtEye = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.mOut = pass(OUT_FRAG, { tCol: null, uPx: v2(), uSharp: 0 });
  }

  setSize(w, h, samples = this.msaa) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    if (w === this.w && h === this.h && samples === this.msaa) return;
    this.w = w; this.h = h; this.msaa = samples;
    this.disposeTargets();
    const half = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false };
    const depth = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    depth.minFilter = depth.magFilter = THREE.NearestFilter;
    this.rtMain = new THREE.WebGLRenderTarget(w, h, { ...half, depthBuffer: true, count: 2, samples: this.msaa, depthTexture: depth });
    this.rtHdr = new THREE.WebGLRenderTarget(w, h, half);
    this.rtAcc = new THREE.WebGLRenderTarget(w, h, half);
    const aw = Math.ceil(w / 2), ah = Math.ceil(h / 2);
    const aoOpt = { ...half, format: THREE.RGFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    this.rtAo = [0, 1].map(() => new THREE.WebGLRenderTarget(aw, ah, aoOpt));
    this.rtBloom = [];
    let bw = aw, bh = ah;
    for (let i = 0; i < BLOOM_LEVELS && Math.min(bw, bh) > 6; i++) {
      this.rtBloom.push(new THREE.WebGLRenderTarget(bw, bh, half));
      bw = Math.ceil(bw / 2); bh = Math.ceil(bh / 2);
    }
    this.count = 0;
  }

  disposeTargets() {
    for (const t of [this.rtMain, this.rtHdr, this.rtAcc, ...(this.rtAo || []), ...(this.rtBloom || [])]) { t?.depthTexture?.dispose(); t?.dispose(); }
  }

  blit(mat, target) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scene, this.cam);
  }

  /** Compile the programs of the scene for the target they will draw into. */
  async compile(scene, camera) {
    this.renderer.setRenderTarget(this.rtMain);
    const done = this.renderer.compileAsync(scene, camera);
    this.renderer.setRenderTarget(null);
    await done;
  }

  /** Forget the averaged frames; `keep` leaves a share of them so small changes fade in instead of popping. */
  restart(keep = 0) { this.count = Math.min(this.count, keep); }

  get converged() { return this.count >= this.maxSamples; }

  /**
   * Render one frame. With `refine`, the frame is averaged into the picture of the still view.
   * `beforeSample(i)` runs before each refinement frame (used to move the light on the sun's disc).
   */
  render(scene, camera, { refine = false, beforeSample = null } = {}) {
    const R = this.renderer, n = refine ? this.count : 0;
    const oldAutoClear = R.autoClear;
    R.autoClear = true;
    beforeSample?.(n);

    // sub-pixel offset of this sample
    const P = camera.projectionMatrix.elements, p8 = P[8], p9 = P[9];
    if (refine && n > 0) {
      P[8] += ((halton(n, 2) - 0.5) * 2 * 0.95) / this.w;
      P[9] += ((halton(n, 3) - 0.5) * 2 * 0.95) / this.h;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    SHARED.uSplit.value = 1;
    R.setRenderTarget(this.rtMain);
    R.setClearColor(0x000000, 0);
    R.render(scene, camera);
    this.info = { calls: R.info.render.calls, triangles: R.info.render.triangles };

    const depth = this.rtMain.depthTexture;
    if (this.aoOn) {
      const [a, b] = this.rtAo, u = this.mAo.uniforms;
      u.tDepth.value = depth;
      u.uProj.value.set(1 / P[0], 1 / P[5], P[8], P[9]);
      u.uNF.value.set(camera.near, camera.far);
      u.uRes.value.set(a.width, a.height);
      u.uPxPerM.value = P[5] * a.height * 0.5;
      u.uFrame.value = n % 64;
      this.blit(this.mAo, a);
      this.mBlur.uniforms.tAo.value = a.texture; this.mBlur.uniforms.uStep.value.set(1 / a.width, 0);
      this.blit(this.mBlur, b);
      this.mBlur.uniforms.tAo.value = b.texture; this.mBlur.uniforms.uStep.value.set(0, 1 / a.height);
      this.blit(this.mBlur, a);
    }
    this.mCombine.uniforms.uProj.value.set(1 / P[0], 1 / P[5], P[8], P[9]);
    if (refine && n > 0) {
      P[8] = p8; P[9] = p9;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    {
      const u = this.mCombine.uniforms;
      u.tDirect.value = this.rtMain.textures[0]; u.tAmbient.value = this.rtMain.textures[1];
      u.tAo.value = this.rtAo[0].texture; u.tDepth.value = depth;
      u.uNF.value.set(camera.near, camera.far);
      u.uAoRes.value.set(this.rtAo[0].width, this.rtAo[0].height);
      u.uAoOn.value = this.aoOn ? 1 : 0; u.uDebug.value = this.debug;
      u.uCam.value.copy(camera.matrixWorld); u.uFrame.value = n % 64; u.uNoise.value = SHARED.uNoise.value;
      this.blit(this.mCombine, this.rtHdr);
    }
    const B = this.rtBloom;
    if (this.bloom > 0) {
      let src = this.rtHdr;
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
    if (this.adapt > 0) {
      const u = this.mEye.uniforms;
      u.tHdr.value = this.rtHdr.texture; u.uExposure.value = this.exposure; u.uRate.value = this.eyeFresh ? 1 : 0.07;
      this.blit(this.mEye, this.rtEye);
    }
    this.eyeFresh = !(this.adapt > 0);
    {
      const u = this.mTone.uniforms;
      u.tEye.value = this.rtEye.texture; u.uAdapt.value = this.debug ? 0 : this.adapt;
      u.tHdr.value = this.rtHdr.texture; u.tBloom.value = B[0].texture;
      u.uBloom.value = this.debug ? 0 : this.bloom; u.uExposure.value = this.debug === 1 ? 1 : this.exposure;
      u.uWeight.value = refine ? 1 / (n + 1) : 1;
      this.blit(this.mTone, this.rtAcc);
    }
    this.count = refine ? n + 1 : 0;
    this.mOut.uniforms.tCol.value = this.rtAcc.texture;
    this.mOut.uniforms.uPx.value.set(1 / this.w, 1 / this.h);
    this.mOut.uniforms.uSharp.value = this.sharpen;
    this.blit(this.mOut, null);
    R.autoClear = oldAutoClear;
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
  async compile(scene, camera) { await this.renderer.compileAsync(scene, camera); }
  render(scene, camera) { this.renderer.setRenderTarget(null); this.renderer.render(scene, camera); this.info = { calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles }; }
}
