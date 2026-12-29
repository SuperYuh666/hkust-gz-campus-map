// Glazing with rooms behind it. The rooms are not geometry: for every pixel the view ray is traced into a
// box the size of one room (interior mapping), which gives real parallax for a few instructions. Each room has its
// own wall tone, furniture, blinds and lights, chosen by a hash of its position, so no two windows look the same
// and the façades come alive at night. Reflections come from the sky environment, dimmed where other buildings
// stand in the way (chunks.js).
//
// Texture coordinates are metres along the façade and metres above the building's base; the `aRoom` attribute
// holds room width (dm), storey height (5 cm), room depth (dm) and kind + 16 × seed; `aOpen` the opening a pane sits in: distance
// from its head (dm), depth (2 cm), distance from its left and right side (dm).
import * as THREE from 'three';
import { SHARED, OUT_DECL, campusLit, glow } from '../render/chunks.js';

const GLOSS_OVER = /* glsl */`
  {
    vec3 gS = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
    #ifdef USE_FOG
      gS *= 1.0 - fogFactor;
    #endif
    gl_FragColor.rgb = (gl_FragColor.rgb - gS) * gl_FragColor.a + gS; gAmbient.rgb *= gAmbient.a;
  }`;

export const ROOM = { OFFICE: 0, CURTAIN: 1, DORM: 2, LIBRARY: 3, LOBBY: 4, STAIR: 5, HALL: 6, SHOP: 7 };

/** Pack room parameters for the vertex attribute. */
export const roomAttr = (kind, w = 5, h = 4.2, d = 7, seed = 0) => [
  Math.round(Math.min(25.5, w) * 10), Math.round(Math.min(12.75, h) * 20), Math.round(Math.min(25.5, d) * 10), kind + 16 * (seed & 15)];

const DECL = /* glsl */`
#define LIBRARY_LIGHT vec3(0.66, 0.56, 0.40) // reading lamps between the shelves, dimmer and yellower than an office
uniform float uNight;
uniform vec3 uHighlight;
uniform sampler2D uNoise;
varying vec2 vMuv;
varying vec3 vTint;
varying float vDeep;
flat varying vec4 vRoom;
varying vec4 vOpen;
// What a pane mirrors of the opening round it: the underside of the slab or lintel above, a dark band whose height changes with the
// angle one looks from, and the sides. R: mirrored ray, N: normal of the pane (world), E: light around it.
float openLeft = 1.0; // how much of the pane still mirrors what lies beyond the opening
vec3 opening(vec3 radiance, vec3 R, vec3 N, vec3 E) {
  float deep = vOpen.y / max(dot(R, N), 0.02), side = dot(R, normalize(cross(vec3(0.0, 1.0, 0.0), N) + vec3(1e-5, 0.0, 0.0))) * deep;
  vec2 px = 0.5 * fwidth(vOpen.xz) + 0.012, over = vec2(R.y * deep - vOpen.x, side > 0.0 ? side - vOpen.w : -side - vOpen.z);
  over = smoothstep(-px, px, over); openLeft = (1.0 - over.x) * (1.0 - over.y);
  return mix(mix(radiance, E * 0.19, over.y), E * 0.10, over.x);
}
float gh(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }

// albedo of what the ray hits, light emitted there, and how much daylight reaches it
void room(vec2 uvm, float px, vec4 rp, vec3 rd, out vec3 alb, out vec3 emi, out float day) { // px: width of a pixel on the pane in metres
  float W = rp.x * 0.1, H = rp.y * 0.05, D = rp.z * 0.1;
  int kind = int(mod(rp.w, 16.0) + 0.5);
  float seed = floor(rp.w / 16.0 + 0.001);
  vec2 c = vec2(uvm.x / W, uvm.y / H), id = floor(c), f = fract(c) * vec2(W, H);
  float h0 = gh(id + seed * 17.3), h1 = gh(id * 1.7 + 41.0 + seed), h2 = gh(id * 2.3 + 87.0 - seed), h3 = gh(id * 3.1 + 11.0 + seed * 3.0);
  float lit = kind == ${ROOM.LIBRARY} ? 0.94 : kind == ${ROOM.LOBBY} || kind == ${ROOM.HALL} || kind == ${ROOM.SHOP} ? 0.9 : kind == ${ROOM.STAIR} ? 1.0 : kind == ${ROOM.DORM} ? 0.62 : 0.46;
  float on = step(h0, lit);
  vec3 lamp = kind == ${ROOM.DORM} ? mix(vec3(1.0, 0.74, 0.46), vec3(1.0, 0.92, 0.80), step(0.45, h1)) : kind == ${ROOM.SHOP} ? vec3(1.0, 0.78, 0.52) : mix(vec3(1.0, 0.84, 0.64), vec3(0.94, 0.97, 1.0), step(0.6, h1));
  vec3 wall = kind == ${ROOM.DORM} ? mix(vec3(0.72, 0.68, 0.60), vec3(0.62, 0.64, 0.66), h2) : kind == ${ROOM.LIBRARY} ? vec3(0.60, 0.52, 0.42) : mix(vec3(0.66, 0.66, 0.64), vec3(0.50, 0.53, 0.56), h2);
  float slab = kind == ${ROOM.CURTAIN} || kind == ${ROOM.LIBRARY} || kind == ${ROOM.STAIR} ? 0.62 : 0.30;
  vec3 inv = 1.0 / (rd + vec3(1e-5));
  float tx = (rd.x > 0.0 ? W - f.x : -f.x) * inv.x;
  float ty = (rd.y > 0.0 ? H - slab - f.y : -f.y) * inv.y;
  float tz = D * inv.z;
  float t = min(tx, min(ty, tz));
  vec3 q = vec3(f, 0.0) + rd * t;
  float depth = q.z / D;
  emi = vec3(0.0);
  float glow = 0.55 + 0.45 * smoothstep(0.0, H, q.y); // brighter near the ceiling lamps
  if (f.y > H - slab) { // floor slab and ceiling void behind the glass
    alb = vec3(0.16, 0.17, 0.18); day = 0.5; emi = vec3(0.0); return;
  }
  if (tz <= tx && tz <= ty) {
    alb = wall;
    if (kind == ${ROOM.LIBRARY} || (kind == ${ROOM.OFFICE} && h3 > 0.72)) { // book shelves
      float sy = fract(q.y / 0.38), sx = gh(vec2(floor(q.x / 0.05), floor(q.y / 0.38)) + id);
      float inS = step(0.1, sy) * step(sy, 0.55 + 0.4 * sx) * step(q.y, 2.35);
      alb = mix(alb * 0.55, vec3(0.30 + 0.5 * sx, 0.28 + 0.3 * fract(sx * 7.0), 0.22 + 0.35 * fract(sx * 13.0)), inS * 0.8);
    } else {
      float door = step(abs(q.x - W * (0.2 + 0.6 * h1)), 0.48) * step(q.y, 2.15);
      alb = mix(alb, vec3(0.34, 0.24, 0.17), door * 0.8);
      float board = step(abs(q.x - W * (0.75 - 0.5 * h1)), 0.9) * step(abs(q.y - 1.65), 0.55) * step(0.35, h3);
      alb = mix(alb, vec3(0.82), board);
    }
  } else if (ty <= tx) {
    if (rd.y > 0.0) {
      alb = vec3(0.74);
      // narrow warm strips, a metre and a half apart
      vec2 g = vec2(W / max(1.0, floor(W / 1.6 + 0.5)), kind == ${ROOM.LIBRARY} || kind == ${ROOM.LOBBY} ? 40.0 : 2.4);
      vec2 l = abs(fract(vec2(q.x / g.x, q.z / g.y)) - 0.5) * g;
      float e = max(px * 0.7, 0.003), pn = kind == ${ROOM.DORM} ? step(length(vec2(q.x - W * 0.5, q.z - D * 0.45)), 0.26) : clamp((min(l.x + e, 0.055) - max(l.x - e, -0.055)) / (2.0 * e), 0.0, 1.0) * step(l.y, g.y * 0.5 - 0.35);
      emi = lamp * vec3(1.1, 0.98, 0.78) * pn * 13.0;
    } else {
      alb = kind == ${ROOM.DORM} ? vec3(0.44, 0.38, 0.31) : kind == ${ROOM.LIBRARY} ? vec3(0.40, 0.33, 0.25) : vec3(0.36, 0.37, 0.38);
    }
  } else alb = wall * 0.86;
  day = exp(-q.z * 0.36);
  // furniture and people as two cut-out planes at different depths
  for (int k = 0; k < 2; k++) {
    float z = k == 0 ? 0.7 + 0.5 * h1 : D * (0.42 + 0.2 * h2);
    float tk = z * inv.z;
    if (tk < t && kind != ${ROOM.STAIR}) {
      vec2 p = f + rd.xy * tk;
      float cw = kind == ${ROOM.DORM} ? 1.5 : 1.35;
      vec2 ci = vec2(floor(p.x / cw), id.y * 7.0 + id.x * 3.0 + float(k) * 19.0);
      float a = gh(ci + seed), b = gh(ci * 1.9 + 7.0), x = fract(p.x / cw) * cw - cw * 0.5;
      float s = 0.0; vec3 col = vec3(0.30, 0.27, 0.24);
      if (a > 0.25) { // desk or bed with something on it
        s = step(abs(p.y - 0.72), 0.03) * step(abs(x), 0.62) + step(p.y, 0.72) * step(0.56, abs(x)) * step(abs(x), 0.60);
        float m = step(abs(x - 0.12), 0.27) * step(abs(p.y - 1.03), 0.18); // monitor
        if (m > 0.5 && b > 0.35) { s = 1.0; col = vec3(0.08); emi = mix(emi, vec3(0.35, 0.5, 0.75) * 0.5 * on, step(0.6, b)); }
      }
      if (a > 0.80) { // someone standing or sitting
        vec2 w = vec2(abs(x + 0.2 + 0.03 * sin(p.y * 5.0 + a * 60.0)), p.y - (b > 0.5 ? 1.58 : 1.18)); // from the middle of the head
        float head = step(length(w / vec2(0.080, 0.112)), 1.0), neck = step(w.x, 0.05) * step(-0.18, w.y) * step(w.y, 0.0);
        float top = step(w.x, 0.215 - 0.05 * smoothstep(-0.28, -0.62, w.y) - 0.13 * smoothstep(-0.2, -0.125, w.y)) * step(-0.72, w.y) * step(w.y, -0.125);
        float legs = step(abs(w.x - 0.08), 0.072) * step(w.y, -0.72) * step(0.5, b);
        if (head + neck + top + legs > 0.5) {
          float c1 = gh(ci + 3.0), c2 = gh(ci + 5.0); s = 1.0;
          col = head + neck > 0.5 ? (w.y > 0.03 ? vec3(0.03, 0.025, 0.022) : vec3(0.42, 0.27, 0.19)) : top > 0.5 ? (c1 < 0.35 ? vec3(0.62, 0.62, 0.60) : c1 < 0.55 ? vec3(0.05, 0.07, 0.13) : c1 < 0.75 ? vec3(0.03 + 0.25 * c2) : 0.08 + 0.32 * vec3(c2, gh(ci + 9.0), gh(ci + 11.0))) : mix(vec3(0.02, 0.022, 0.03), vec3(0.10, 0.12, 0.17), c2);
        }
      }
      if (s > 0.5) { alb = col; day = exp(-z * 0.36); t = tk; emi *= step(0.5, step(length(col), 0.15)); q.y = p.y; break; }
    }
  }
  emi += alb * lamp * (kind == ${ROOM.LIBRARY} || kind == ${ROOM.LOBBY} ? 1.15 : 0.85) * (0.6 + 0.6 * h3) * glow;
  emi *= on;
  if (kind == ${ROOM.LIBRARY}) emi *= LIBRARY_LIGHT;
  // roller blinds in the offices, curtains in the residences
  if (kind == ${ROOM.OFFICE}) {
    float bw = W / max(1.0, floor(W / 1.6 + 0.5)); vec2 p = f + rd.xy * (0.12 * inv.z);
    float hb = gh(vec2(floor(p.x / bw) + id.x * 9.0, id.y + 3.0) + seed);
    float drop = hb > 0.62 ? (hb - 0.62) * 2.3 : 0.0;
    if (p.y > (H - slab) - drop * (H - slab - 0.9)) { alb = vec3(0.60, 0.61, 0.60); day = 0.45; emi = lamp * on * 0.30; }
  } else if (kind == ${ROOM.LIBRARY}) { // orange blinds in some rooms
    vec2 p = f + rd.xy * (0.10 * inv.z);
    if (h2 > 0.62 && gh(vec2(floor(p.x / 1.2) + id.x * 9.0, id.y + 5.0) + seed) > 0.45) { alb = vec3(0.62, 0.24, 0.06); day = 0.7; emi = alb * lamp * on * vec3(1.1, 0.9, 0.7); }
  } else if (kind == ${ROOM.DORM}) {
    vec2 p = f + rd.xy * (0.10 * inv.z);
    float open = h3 > 0.8 ? 0.0 : 0.22 + 0.5 * h2;
    float fold = 0.82 + 0.18 * sin(p.x * 46.0);
    if (abs(p.x - W * 0.5) > open * W) { alb = mix(vec3(0.62, 0.60, 0.55), vec3(0.42, 0.50, 0.58), step(0.6, h1)) * fold; day = 0.9; emi = alb * lamp * on * 0.42; }
  }
}
`;

const COLOR = /* glsl */`
  diffuseColor.rgb = vec3(0.0);
`;

const NORMAL = /* glsl */`
  vec3 gN0 = normal;
  {
    // Every pane sits a quarter of a degree differently in its frame, and the rollers of the furnace leave waves in toughened glass: over the
    // hundreds of metres to what it mirrors, a thousandth is enough to break up the picture and bend its lines.
    vec2 pane = vec2(floor(vMuv.x / 1.45), floor(vMuv.y / 1.4));
    float g1 = gh(pane + 3.7), g2 = gh(pane * 1.3 + 9.1);
    vec2 wob = 0.006 * (texture2D(uNoise, vMuv * 0.043).xz - 0.5) + 0.0055 * (texture2D(uNoise, vMuv * vec2(0.17, 0.12) + g1).zx - 0.5);
    vec3 gU = normalize(cross(vec3(viewMatrix[1].xyz), normal) + vec3(1e-5));
    vec3 gV = cross(normal, gU);
    float gA = 1.0 - smoothstep(120.0, 700.0, vViewPosition.z);
    normal = normalize(normal + (gU * ((g1 - 0.5) * 0.008 + wob.x) + gV * ((g2 - 0.5) * 0.006 + wob.y)) * gA);
  }
`;

const ROOMS = /* glsl */`
  {
    vec3 wn = campusWorldDir(gN0), wv = normalize(campusWorldDir(-vViewPosition));
    vec3 along = normalize(cross(vec3(0.0, 1.0, 0.0), wn) + vec3(1e-5, 0.0, 0.0));
    vec3 up = cross(wn, along);
    vec3 rd = vec3(dot(wv, along), dot(wv, up), max(-dot(wv, wn), 0.03));
    vec3 rAlb, rEmi; float rDay;
    vec2 fw = fwidth(vMuv);
    room(vMuv, fw.x, vRoom, rd, rAlb, rEmi, rDay);
    fw /= vec2(vRoom.x * 0.1, vRoom.y * 0.05); // far away, single rooms are smaller than a pixel: fade to their mean
    float far = smoothstep(0.30, 1.1, max(fw.x, fw.y));
    rAlb = mix(rAlb, vec3(0.42, 0.42, 0.41), far); rEmi = mix(rEmi, vec3(0.34, 0.29, 0.22) * (gKind == ${ROOM.LIBRARY} ? LIBRARY_LIGHT : vec3(1.0)), far); rDay = mix(rDay, 0.36, far);
    float gF = gF0.g * 0.7 + (1.0 - gF0.g * 0.7) * pow(1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0), 5.0);
    // Daylight has to pass the pane twice, on its way in and out again: with a coating that lets half of it through, rooms look dark by day.
    float through = gKind == ${ROOM.DORM} ? 0.5 : gKind == ${ROOM.LOBBY} || gKind == ${ROOM.HALL} || gKind == ${ROOM.SHOP} ? 0.4 : 0.22;
    vec3 inside = rAlb * irradiance * RECIPROCAL_PI * (0.10 + 0.62 * rDay) * through * (1.0 - 0.75 * vDeep) + rEmi * mix(vec3(0.03), vec3(1.76, 1.62, 1.36), uNight);
    // dust and the coating scatter a little of the light that falls on the pane
    vec3 veil = irradiance * RECIPROCAL_PI * vec3(0.018, 0.021, 0.026) * (1.0 - 0.75 * vDeep) + reflectedLight.directDiffuse;
    reflectedLight.indirectSpecular *= 1.0 - 0.9 * vDeep; // a pane at the back of a balcony mirrors its walls, not the sky
    totalEmissiveRadiance += inside * mix(vTint, sqrt(vTint), uNight) * (1.0 - gF) + veil + uHighlight * HIGHLIGHT_RIM;
  }
`;

/**
 * `f0`: how much of the light it mirrors head-on. The panes of the academic buildings keep the heat out with a coating that mirrors about a seventh,
 * blue more than red: set by four of the architects' photographs, beside white walls in the same light. Those of the residences are plain glass.
 */
export function glassMaterial({ side = THREE.FrontSide, f0 = 0.15, roughness = 0.05 } = {}) {
  const m = new THREE.MeshStandardMaterial({ side, roughness, metalness: 0, color: '#ffffff' }), hl = glow(m, () => glassMaterial({ side, f0, roughness }));
  m.defines = { GLASS_F0: f0.toFixed(3), CAMPUS_OPENING: 1 };
  campusLit(m, {
    key: `glass-${f0}`,
    lamps: false, relief: true,
    patch(shader) {
      Object.assign(shader.uniforms, { uNight: SHARED.uNight, uNoise: SHARED.uNoise, uHighlight: hl });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aSurf;\nattribute vec4 aRoom;\nattribute vec4 aOpen;\nvarying vec2 vMuv;\nvarying vec3 vTint;\nvarying float vDeep;\nflat varying vec4 vRoom;\nvarying vec4 vOpen;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMuv = uv; vTint = aSurf.rgb * aSurf.rgb; vDeep = aSurf.a; vRoom = aRoom; vOpen = aOpen * vec4(0.1, 0.02, 0.1, 0.1);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\n${DECL}`)
        .replace('#include <color_fragment>', COLOR)
        .replace('#include <normal_fragment_maps>', NORMAL)
        .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n  int gKind = int(mod(vRoom.w, 16.0) + 0.5);\n  vec3 gF0 = gKind == ${ROOM.DORM} ? vec3(0.13) : GLASS_F0 * vec3(0.86, 1.0, 1.22);\n  material.specularColor = material.specularColorBlended = gF0;`)
        .replace('#include <aomap_fragment>', ROOMS);
    },
  });
  return m;
}

/** Layer bytes of see-through metalwork drawn on single sheets by the clear glass material: rows of bars (see BARS_GLSL). */
export const OPEN = { BARS: 240, GRATE: 241, MESH: 242, RODS: 243, SLATS: 244, LOUVRE: 245, FINS: 246 };

// Bars far thinner than a pixel, without a triangle for any of them: a sheet through the middle of the railing asks how much of the
// pixel its bars hide. Seen at a slant a flat bar shows its broad side, so it covers width + depth × slope; that stripe pattern is
// integrated over the pixel exactly, which keeps it calm at every distance. Each kind has a row across u and one across v:
// period, width and depth of the bars in metres.
const BARS_GLSL = /* glsl */`
const vec3 ROW[14] = vec3[14](
  vec3(0.11, 0.012, 0.05), vec3(0.0),                    // balustrade of upright flat bars
  vec3(0.10, 0.008, 0.012), vec3(0.05, 0.005, 0.03),     // grating
  vec3(0.06, 0.004, 0.004), vec3(0.06, 0.004, 0.004),    // wire mesh
  vec3(0.12, 0.018, 0.018), vec3(0.0),                   // round rods
  vec3(0.0), vec3(0.14, 0.02, 0.07),                     // level slats
  vec3(0.0), vec3(0.15, 0.07, 0.025),                    // sun shade: broad blades lying in the sheet
  vec3(0.12, 0.03, 0.05), vec3(0.0));                    // balustrade of stout white fins
float rowOf(float x, float w, vec3 b, float slope) {
  if (b.x == 0.0) return 0.0;
  float L = min((b.y + b.z * slope) / b.x, 1.0);
  vec2 q = (x + vec2(-0.5, 0.5) * w) / b.x + 0.5 * L, i = floor(q) * L + min(q - floor(q), L);
  return (i.y - i.x) * b.x / w;
}
`;
const BARS = /* glsl */`
  vec4 bD = vec4(dFdx(vMuv), dFdy(vMuv)); vec3 bX = dFdx(vViewPosition), bY = dFdy(vViewPosition);
  if (vOpa > 0.935) {
    int bK = 2 * (int(vOpa * 255.0 + 0.5) - ${OPEN.BARS});
    vec3 bV = normalize(vViewPosition), p2 = cross(bY, normal), p1 = cross(normal, bX);
    vec3 bU = normalize(p2 * bD.x + p1 * bD.z), bW = normalize(p2 * bD.y + p1 * bD.w); // directions of u and v in the sheet
    float bN = max(dot(bV, normal), 0.02), sU = dot(bV, bU) / bN, sW = dot(bV, bW) / bN;
    float cU = rowOf(vMuv.x, length(bD.xz), ROW[bK], abs(sU)), cW = rowOf(vMuv.y, length(bD.yw), ROW[bK + 1], abs(sW));
    diffuseColor = vec4(vTint, 1.0 - (1.0 - cU) * (1.0 - cW));
    vec3 side = (cU >= cW ? bU * ROW[bK].z * sU / max(ROW[bK].y, 1e-4) : bW * ROW[bK + 1].z * sW / max(ROW[bK + 1].y, 1e-4));
    normal = normalize(normal + side); roughnessFactor = 0.5; // between the front edge and the broad side, as much as one sees of each
  }
`;

/**
 * Clear glass for balustrades, canopies and shop fronts one can look through. The layer byte is the opacity (0: usual clear glass), for nets
 * and screens, or a kind of open metalwork (OPEN). `coated`: the front of a hall, blue-grey and mirroring from outside, hardly tinted from
 * inside. `interior`: glass inside the hall.
 */
export function clearMaterial({ coated = false, interior = false } = {}) {
  // both faces in one go: three.js would otherwise draw every pane twice and look for its program again each time
  const m = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, roughness: 0.06, metalness: 0, opacity: 0.2, color: '#ffffff', premultipliedAlpha: coated || interior }), hl = glow(m, () => clearMaterial({ coated, interior }));
  campusLit(m, {
    key: coated ? 'window' : interior ? 'clear-in' : 'clear',
    lamps: false, interior, window: coated, relief: coated,
    patch(shader) {
      shader.uniforms.uHighlight = hl;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aSurf;\nvarying vec2 vMuv;\nvarying vec3 vTint;\nvarying float vOpa;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMuv = uv; vTint = aSurf.rgb * aSurf.rgb; vOpa = aSurf.a;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\nuniform vec3 uHighlight;\nvarying vec2 vMuv;\nvarying vec3 vTint;\nvarying float vOpa;\n${coated ? '' : BARS_GLSL}`)
        .replace('#include <color_fragment>', coated ? 'diffuseColor = gl_FrontFacing ? vec4(vec3(0.042, 0.058, 0.058), 0.64) : vec4(vec3(0.0), 0.1);' : 'diffuseColor.rgb = vTint; if (vOpa > 0.002) diffuseColor.a = vOpa;')
        .replace('#include <normal_fragment_maps>', coated ? '' : BARS)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += uHighlight * HIGHLIGHT_RIM;');
      if (coated) shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n  material.specularColor = material.specularColorBlended = vec3(gl_FrontFacing ? 0.13 : 0.06);');
      // what glass mirrors is added in full to what it lets through
      if (coated || interior) shader.fragmentShader = shader.fragmentShader.replace('#include <premultiplied_alpha_fragment>', GLOSS_OVER);
      // the more edge-on the view, the more it mirrors and the less it lets through
      else shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', '{ float cF = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 4.0); diffuseColor.a = mix(diffuseColor.a, 0.75, cF * step(vOpa, 0.002)); }\n#include <opaque_fragment>');
    },
  });
  return m;
}

/** Behind the windows of a room: to an eye used to its lamps, the day outside is brighter than the room. Multiplies what has been drawn so far. */
export function daylightMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uLift: { value: 0 } }, side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false,
    blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${OUT_DECL}uniform float uLift;\nvoid main() { gl_FragColor = vec4(vec3(uLift), 0.0); gAmbient = gl_FragColor; }`,
  });
}
