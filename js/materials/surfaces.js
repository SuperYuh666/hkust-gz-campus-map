// One material for every opaque surface of the campus.
//
// All patterns (ribbed metal, concrete, paving, asphalt, grass, …) live in the layers of two texture
// arrays; each vertex carries a tint and the number of its layer, and texture coordinates are plain metres.
// A whole building is therefore a single mesh and a single draw call, whatever it is made of.
import * as THREE from 'three';
import { bakeSurf, bakeTexture } from '../render/bake.js';
import { SHARED, campusLit, glow } from '../render/chunks.js';

// tile: size of one repeat in metres · rough: multiplier · metal · bump: normal strength · macro: large-scale brightness variation ·
// streak: run-off marks on walls · dry: hue variation · hex: laid in hexagons that each show another part of the pattern, turned by up
// to this share of a full turn (2: instead, patches of a turned copy) · cell: size of the slabs or sheets, shift from row to row, how much
// their tone and their tilt differ · fine: grain seen from close by, and its strength
/** Grains of the close-up texture: speckled granite, cement with pores, sprayed paint, chips in a binder, earth. */
const FINE = { STONE: 0, CEMENT: 1, PAINT: 2, CHIPS: 3, EARTH: 4 }, FINE_TILE = 0.64;
const DEFS = [
  ['PLAIN', { tile: [4, 4], rough: 0.62, bump: 0.5, macro: 0.05, streak: 0.05, fine: [FINE.PAINT, 0.6] }],
  ['STUCCO', { tile: [4, 4], rough: 1, bump: 1, macro: 0.1, streak: 0.07, fine: [FINE.CEMENT, 0.7] }],
  ['CONCRETE', { tile: [4.8, 4.8], rough: 1, bump: 1, macro: 0.16, streak: 0.2, cell: [2.4, 1.2, 0, 0.07, 0.004], fine: [FINE.CEMENT, 1] }],
  ['RIB', { tile: [1.6, 1.6], rough: 0.72, bump: 1, macro: 0.07, streak: 0.12, fine: [FINE.PAINT, 0.8] }],
  ['PANEL', { tile: [2.4, 3.6], rough: 0.66, bump: 1, macro: 0.05, streak: 0.1, cell: [1.2, 3.6, 0, 0.045, 0.022], fine: [FINE.PAINT, 0.8] }],
  ['SEAM', { tile: [2, 2], rough: 0.62, metal: 0.25, bump: 1, macro: 0.1, streak: 0.05, cell: [0.5, 40, 0, 0.05, 0.02], fine: [FINE.PAINT, 0.8] }],
  ['LOUVER', { tile: [0.9, 0.9], rough: 0.7, bump: 1, macro: 0.05, streak: 0.06 }],
  ['TIMBER', { tile: [2.4, 2.4], rough: 0.9, bump: 1, macro: 0.12 }],
  ['ASPHALT', { tile: [4, 4], rough: 1, bump: 1, macro: 0.22, hex: 1, fine: [FINE.CHIPS, 1] }],
  ['SLABS', { tile: [4.8, 4.8], rough: 1, bump: 1, macro: 0.14, fine: [FINE.STONE, 1] }],
  ['PAVERS', { tile: [3, 3], rough: 1, bump: 1, macro: 0.16, cell: [0.6, 0.3, 0.3, 0.12, 0.02], fine: [FINE.STONE, 1] }],
  ['SETTS', { tile: [2, 2], rough: 1, bump: 1, macro: 0.16, cell: [0.2, 0.1, 0.1, 0.16, 0.02], fine: [FINE.CEMENT, 0.8] }],
  ['GRASS', { tile: [5, 5], rough: 1, bump: 1, macro: 0.34, dry: 1, hex: 1 }],
  ['SHRUB', { tile: [5, 5], rough: 0.9, bump: 1.2, macro: 0.3, dry: 0.5, hex: 1 }],
  ['SOIL', { tile: [10, 10], rough: 1, bump: 1.2, macro: 0.36, dry: 0.4, hex: 0.12, fine: [FINE.EARTH, 1] }],
  ['SCREED', { tile: [6, 6], rough: 1, bump: 1, macro: 0.2, cell: [3, 3, 0, 0.06, 0], fine: [FINE.CEMENT, 1] }],
  ['GRAVEL', { tile: [3, 3], rough: 1, bump: 1, macro: 0.14, hex: 1, fine: [FINE.STONE, 0.8] }],
  ['RUBBER', { tile: [3, 3], rough: 1, bump: 0.7, macro: 0.2, fine: [FINE.CHIPS, 0.6] }],
  ['TURF', { tile: [3, 3], rough: 1, bump: 1, macro: 0.1, hex: 0.05 }],
  ['STONE', { tile: [2.4, 3.2], rough: 0.92, bump: 1, macro: 0.08, streak: 0.14, cell: [1.2, 0.8, 0, 0.06, 0.008], fine: [FINE.STONE, 0.9] }],
  ['SKYLIGHT', { tile: [3, 3], rough: 0.3, bump: 0.6, macro: 0.04 }],
  ['METAL', { tile: [2, 2], rough: 0.75, metal: 0.85, bump: 0.6, macro: 0.08, fine: [FINE.PAINT, 0.5] }],
  ['GLOW', { tile: [4, 4], rough: 0.5, bump: 0 }], // lamps and lit signs: shines in its own colour after dark
  ['MEADOW', { tile: [16, 16], rough: 1, bump: 1.2, macro: 0.14, dry: 0.12, hex: 1 }], // unmown grass with weeds and clumps
  ['FIELD', { tile: [9, 9], rough: 1, bump: 1.2, macro: 0.3, dry: 0.5 }], // crops in rows
  ['GLOSS', { tile: [4, 4], rough: 0.2, bump: 0.1, macro: 0.02 }], // car paint, polished stone
  ['RUBBLE', { tile: [13, 13], rough: 1, bump: 1.3, macro: 0.2, dry: 0.3, hex: 0.5, fine: [FINE.EARTH, 1] }], // building ground: earth strewn with broken stone
  ['FLECK', { tile: [6, 6], rough: 1, bump: 1, macro: 0.12, cell: [0.5, 0.25, 0.25, 0.08, 0.015], fine: [FINE.STONE, 1] }], // granite paving, darker slabs strewn among the pale ones
  ['WORN', { tile: [8, 8], rough: 1, bump: 1, macro: 0.2, hex: 2, fine: [FINE.CEMENT, 1] }], // old concrete: joints and cracks bled white, chipped
  ['ROWS', { tile: [6, 2.7], rough: 1, bump: 1, macro: 0.12, cell: [0.75, 0.3, 0, 0.035, 0.008], fine: [FINE.STONE, 1] }], // streets of granite slabs: two narrow courses with runs of grey ones, then a deeper one that is all pale
  ['POUR', { tile: [6, 6], rough: 1, bump: 1, macro: 0.18, hex: 0.02, fine: [FINE.CEMENT, 1] }], // poured concrete paving: broomed, stained, hair cracks
  ['STREWN', { tile: [9, 8.4], rough: 1, bump: 1, macro: 0.1, cell: [0.6, 0.35, 0, 0.075, 0.007], fine: [FINE.STONE, 1] }], // paving of the academic area: two narrow courses of grey granite with long sand-coloured slabs strewn in, then a deeper one that is all grey
  ['COURT', { tile: [3, 3], rough: 0.9, bump: 0.6, macro: 0.2, fine: [FINE.CHIPS, 0.5] }], // acrylic paint of ball courts: deep from above, pale at a flat angle
  ['PLASTER', { tile: [4, 4], rough: 1, bump: 0.7, macro: 0.015, fine: [FINE.PAINT, 0.35] }], // painted walls and ceilings indoors
  ['EPOXY', { tile: [5, 5], rough: 1, bump: 0.5, macro: 0.03, fine: [FINE.PAINT, 0.2] }], // poured floor with a satin gloss
  ['POWDER', { tile: [2, 2], rough: 1, bump: 0.6, macro: 0.02, fine: [FINE.PAINT, 0.6] }], // powder-coated steel and aluminium
  ['BRUSHED', { tile: [1, 1], rough: 1, metal: 1, bump: 0.6, macro: 0.03 }], // brushed stainless steel, the strokes along u
  ['PERF', { tile: [0.96, 0.96], rough: 1, bump: 1, macro: 0.02 }], // sheet with rows of holes
  ['FABRIC', { tile: [0.5, 0.5], rough: 1, bump: 1, macro: 0.05 }], // woven upholstery
  ['GRC', { tile: [3.6, 3.6], rough: 1, bump: 1, macro: 0.05, streak: 0.09, cell: [3.6, 60, 0, 0.02, 0.004], fine: [FINE.CEMENT, 0.45] }], // panels of glass-fibre concrete, fine as sandstone, a joint every 3.6 m
  ['FLUTE', { tile: [1.28, 2.56], rough: 1, bump: 1, macro: 0.05, streak: 0.06, fine: [FINE.CEMENT, 0.35] }], // the same cast with upright flutes, like canes of bamboo side by side
  ['CANE', { tile: [3.84, 15.36], rough: 1, metal: 0.35, bump: 1, macro: 0.05, fine: [FINE.PAINT, 0.5] }], // aluminium sections side by side, sprayed in several tones one over the other: pale at the top, v = 15.36
  ['ALU', { tile: [1, 1], rough: 1, metal: 0.8, bump: 0.6, macro: 0.03 }], // anodised aluminium: mullions, blades
  ['GALV', { tile: [1.2, 1.2], rough: 1, metal: 0.75, bump: 0.6, macro: 0.08 }], // galvanised steel with its crystals: ducts, trays, gratings
  ['SPRAY', { tile: [2, 2], rough: 1, bump: 1, macro: 0.07, streak: 0.08 }], // stone-effect paint: coloured sand sprayed on walls
  ['MEMBRANE', { tile: [3, 3], rough: 1, bump: 1, macro: 0.05 }], // coated fabric of tents, welded from strips
  ['VENEER', { tile: [2.4, 1.2], rough: 1, bump: 0.5, macro: 0.05 }], // oiled wood without joints, the grain along u: doors, table tops, treads
  ['SIEVE', { tile: [0.512, 0.512], rough: 1, bump: 0.6, macro: 0.02 }], // powder-coated sheet, finely perforated
  ['MARK', { tile: [4, 4], rough: 1, bump: 1, macro: 0.1, fine: [FINE.CEMENT, 0.8] }], // painted road markings: rough with glass beads, cracked and worn down to the asphalt here and there
  ['GLAZED', { tile: [1.2, 1.144], rough: 1, bump: 1, macro: 0.015 }], // glazed wall tiles of 0.6 x 0.143 m laid like bricks, finely ribbed upright
  ['FOIL', { tile: [1.8, 1.8], rough: 1, metal: 0.72, bump: 1, macro: 0.05 }], // aluminium foil round the wool of air ducts, held by pins
];
export const LAYER = Object.fromEntries(DEFS.map(([name], i) => [name, i]));
export const TILE = DEFS.map(([, d]) => d.tile);
const N = DEFS.length;

/**
 * Courses of the slabs of ROWS at the height v, 0.25, 0.25 and 0.4 m deep in turn: number of the course, distance to its nearer
 * edge, how far it is pushed along (in slabs of 0.75 m). The pattern and the tones of the slabs must agree on it.
 */
const COURSES = /* glsl */`
vec3 courses(float v) {
  float k = floor(v / 0.9), r = v - 0.9 * k, i = step(0.25, r) + step(0.5, r), row = 3.0 * k + i;
  return vec3(row, min(r - 0.25 * i, (i > 1.5 ? 0.9 : 0.25 * i + 0.25) - r), fract(mod(row, 9.0) * 0.44444));
}
/**
 * Slab of STREWN at a place, as measured on the forecourt of W1 and W2: courses 0.3, 0.3 and 0.45 m deep in turn, the slabs in them one or two
 * cells of 0.375 m long (2 + 1, 1 + 2 or 1 + 1 + 1), every other course pushed along by half a cell. Number of the first cell and of the course, distance to
 * the nearest joint, below zero if that one runs across the courses, 1 for a long slab.
 */
vec4 strewn(vec2 p) {
  float k = floor(p.y / 1.05), r = p.y - 1.05 * k, i = step(0.3, r) + step(0.6, r), row = 3.0 * k + i;
  float x = p.x / 0.375 + 0.5 * mod(row, 2.0), g = floor(x / 3.0), c = x - 3.0 * g;
  vec3 q = fract(vec3(mod(g, 8.0), mod(row, 24.0), mod(g, 8.0)) * 0.1031); q += dot(q, q.yzx + 33.33); float h = fract((q.x + q.y) * q.z);
  vec2 s = h < 0.42 ? (c < 2.0 ? vec2(0.0, 2.0) : vec2(2.0, 3.0)) : h < 0.80 ? (c < 1.0 ? vec2(0.0, 1.0) : vec2(1.0, 3.0)) : floor(c) + vec2(0.0, 1.0);
  float a = 0.375 * min(c - s.x, s.y - c), b = min(r - 0.3 * i, (i > 1.5 ? 1.05 : 0.3 * i + 0.3) - r);
  return vec4(3.0 * g + s.x, row, a < b ? -a : b, step(1.5, s.y - s.x));
}
`;
const SURF_GLSL = /* glsl */`
struct Surf { vec3 a; float h; float r; float o; }; // albedo detail (multiplied by the tint), height in metres, roughness, cavity
const vec2 TILE[${N}] = vec2[${N}](${TILE.map((t) => `vec2(${t[0].toFixed(3)}, ${t[1].toFixed(3)})`).join(', ')});

float groove(float x, float w, float s) { return smoothstep(w * 0.5 + s, w * 0.5, abs(x)); } // 1 on the line x = 0
float edgeDist(float x, float p) { float f = mod(x, p); return min(f, p - f); }
${COURSES}
Surf surf(int id, vec2 uv) {
  vec2 p = uv * TILE[id];
  Surf s; s.a = vec3(0.94); s.h = 0.0; s.r = 0.7; s.o = 1.0;
  float n1 = fbm(uv * 4.0, ivec2(4), 5, 3), n2 = fbm(uv * 14.0, ivec2(14), 5, 19), n3 = fbm(uv * 60.0, ivec2(60), 3, 29);
  if (id == ${LAYER.PLAIN} || id == ${LAYER.METAL} || id == ${LAYER.GLOSS}) {
    s.a *= 1.0 + 0.05 * n1 + 0.04 * n3; s.h = 0.0009 * n3 + 0.002 * n1; s.r = 0.62 + 0.18 * n2;
  } else if (id == ${LAYER.STUCCO}) {
    s.a *= 1.0 + 0.10 * n1 + 0.08 * n2 + 0.08 * n3; s.h = 0.004 * n3 + 0.003 * n2; s.r = 0.88 + 0.08 * n2;
  } else if (id == ${LAYER.CONCRETE}) {
    float jx = groove(edgeDist(p.x, 2.4), 0.016, 0.008), jy = groove(edgeDist(p.y, 1.2), 0.012, 0.008);
    vec2 q = vec2(mod(p.x, 1.2) - 0.6, mod(p.y, 1.2) - 0.6);
    float hole = smoothstep(0.034, 0.022, length(vec2(abs(q.x) - 0.3, q.y)));
    float pores = smoothstep(0.30, 0.45, n3) * 0.5;
    vec2 board = floor(p / vec2(2.4, 1.2));
    float tone = hash1(wrap(ivec2(board), ivec2(2, 4)), 5) - 0.5;
    s.a *= 1.0 + 0.16 * n1 + 0.10 * n2 + 0.05 * n3 + 0.05 * tone - 0.30 * max(jx, jy) - 0.45 * hole - 0.10 * pores;
    s.h = -0.006 * max(jx, jy) - 0.012 * hole - 0.002 * pores + 0.0012 * n2 + 0.001 * n3;
    s.r = 0.86 + 0.1 * n2; s.o = 1.0 - 0.3 * max(jx, jy) - 0.5 * hole;
  } else if (id == ${LAYER.RIB}) {
    float t = abs(fract(p.x / 0.4) - 0.5) * 2.0;                 // 0 on the crown, 1 in the groove
    float k = smoothstep(0.58, 0.80, t);
    s.h = 0.045 * (1.0 - k) + 0.0008 * n2;
    s.o = 1.0 - 0.42 * smoothstep(0.62, 0.95, t);
    s.a *= (1.0 + 0.05 * n1 + 0.03 * n3) * mix(1.0, 0.80, smoothstep(0.62, 0.95, t));
    s.r = 0.62 + 0.14 * n2;
  } else if (id == ${LAYER.PANEL}) {
    float jx = groove(edgeDist(p.x, 1.2), 0.014, 0.007), jy = groove(edgeDist(p.y, 3.6), 0.018, 0.009);
    float j = max(jx, jy);
    float tone = hash1(wrap(ivec2(floor(p / vec2(1.2, 3.6))), ivec2(2, 1)), 8) - 0.5;
    vec2 q = vec2(fract(p.x / 1.2) - 0.5, fract(p.y / 3.6) - 0.5);
    s.a *= (1.0 + 0.035 * tone + 0.045 * n1 + 0.02 * n3) * (1.0 - 0.55 * j);
    s.h = -0.012 * j + 0.004 * dot(q, q) + 0.0006 * n2; s.o = 1.0 - 0.6 * j; s.r = 0.58 + 0.12 * n2;
  } else if (id == ${LAYER.SEAM}) {
    float e = edgeDist(p.x, 0.5);
    float k = smoothstep(0.030, 0.010, e);
    s.h = 0.028 * k + 0.0012 * n1; s.a *= (1.0 + 0.06 * n1 + 0.04 * n2) * (1.0 - 0.22 * smoothstep(0.055, 0.02, e) * (1.0 - k));
    s.r = 0.55 + 0.16 * n2; s.o = 1.0 - 0.25 * smoothstep(0.06, 0.02, e) * (1.0 - k);
  } else if (id == ${LAYER.LOUVER}) {
    float t = fract(p.y / 0.15);
    s.h = 0.05 * (1.0 - t); s.o = mix(0.25, 1.0, smoothstep(0.98, 0.55, t)) * smoothstep(0.0, 0.10, t);
    s.a *= s.o * (1.0 + 0.04 * n1); s.r = 0.66;
  } else if (id == ${LAYER.TIMBER}) {
    float row = floor(p.y / 0.15); ivec2 pr = ivec2(1, 16);
    float off = hash1(wrap(ivec2(0, int(row)), pr), 3) * 2.4;
    float e = edgeDist(p.y, 0.15), ex = edgeDist(p.x + off, 2.4);
    float gap = max(groove(e, 0.010, 0.006), groove(ex, 0.008, 0.006));
    float tone = hash1(wrap(ivec2(0, int(row)), pr), 77) - 0.5;
    float grain = fbm(vec2(uv.x * 6.0 + tone * 40.0, uv.y * 120.0), ivec2(6, 120), 4, 7);
    s.a *= vec3(1.0 + 0.30 * tone + 0.38 * grain) * mix(vec3(1.0), vec3(1.06, 0.99, 0.9), hash1(wrap(ivec2(0, int(row)), pr), 91));
    s.a *= 1.0 - 0.75 * gap; s.h = -0.012 * gap + 0.0016 * grain; s.o = 1.0 - 0.7 * gap; s.r = 0.72 + 0.2 * grain;
  } else if (id == ${LAYER.ASPHALT}) {
    float g = hash1(ivec2(floor(uv * 512.0)), 9), g2 = vnoise(uv * 200.0, ivec2(200), 15);
    vec3 w = worley(uv * 170.0, ivec2(170), 33);
    float stone = smoothstep(0.42, 0.18, w.x);
    s.a *= 0.92 + 0.10 * n1 + 0.10 * n2 + 0.16 * (g - 0.5) + 0.24 * stone * (w.z - 0.35);
    float crack = smoothstep(0.012, 0.0, abs(fbm(uv * 3.0 + 0.3 * vec2(n1, n2), ivec2(3), 5, 61))) * smoothstep(0.05, 0.25, n1);
    s.a *= 1.0 - 0.35 * crack; s.h = 0.004 * stone + 0.002 * g2 - 0.004 * crack; s.r = 0.9 + 0.08 * n2;
  } else if (id == ${LAYER.SLABS}) {
    // random ashlar: rows of 0.6 m, slabs of 0.6 and 1.2 m
    float row = floor(p.y / 0.6);
    float x = p.x + 0.3 * mod(row, 2.0) + 0.6 * floor(3.0 * hash1(wrap(ivec2(1, int(row)), ivec2(8)), 2));
    float ix = floor(x / 0.6), pair = floor(ix / 2.0);
    bool big = hash1(wrap(ivec2(int(pair), int(row)), ivec2(4, 8)), 4) > 0.42;
    float id0 = big ? pair * 2.0 : ix;
    float ex = big ? edgeDist(x, 1.2) : edgeDist(x, 0.6), ey = edgeDist(p.y, 0.6);
    float j = max(groove(ex, 0.012, 0.007), groove(ey, 0.012, 0.007));
    ivec2 c = wrap(ivec2(int(id0), int(row)), ivec2(8));
    float t = hash1(c, 6), tone = t < 0.14 ? -0.075 : t < 0.42 ? -0.025 : t < 0.84 ? 0.01 : 0.05;
    float grit = hash1(ivec2(floor(uv * 512.0)), 12) - 0.5;
    s.a *= (0.96 + tone + 0.05 * n1 + 0.10 * n2 + 0.10 * grit) * (1.0 - 0.45 * j);
    s.h = -0.005 * j + 0.0012 * n3 + 0.003 * (hash1(c, 21) - 0.5); s.o = 1.0 - 0.35 * j; s.r = 0.82 + 0.1 * n2;
  } else if (id == ${LAYER.PAVERS}) {
    float row = floor(p.y / 0.3); float x = p.x + 0.3 * mod(row, 2.0);
    float j = max(groove(edgeDist(x, 0.6), 0.011, 0.007), groove(edgeDist(p.y, 0.3), 0.011, 0.007));
    ivec2 c = wrap(ivec2(int(floor(x / 0.6)), int(row)), ivec2(5, 10));
    float tone = hash1(c, 6) - 0.5, grit = hash1(ivec2(floor(uv * 512.0)), 12) - 0.5;
    s.a *= (0.98 + 0.16 * tone + 0.06 * n1 + 0.08 * n2 + 0.10 * grit) * (1.0 - 0.42 * j);
    s.h = -0.005 * j + 0.0014 * n3 + 0.003 * (hash1(c, 21) - 0.5); s.o = 1.0 - 0.35 * j; s.r = 0.86 + 0.08 * n2;
  } else if (id == ${LAYER.FLECK}) {
    float row = floor(p.y / 0.25); float x = p.x + 0.25 * mod(row, 2.0);
    float j = max(groove(edgeDist(x, 0.5), 0.008, 0.007), groove(edgeDist(p.y, 0.25), 0.008, 0.007));
    ivec2 c = wrap(ivec2(int(floor(x / 0.5)), int(row)), ivec2(12, 24));
    float t = hash1(c, 6), u = hash1(c, 16), tone = t < 0.12 ? mix(0.42, 0.68, u) : t < 0.20 ? 1.14 : mix(0.96, 1.05, u), grit = hash1(ivec2(floor(uv * 512.0)), 12) - 0.5;
    s.a *= tone * (1.0 + 0.04 * n1 + 0.06 * n2 + 0.10 * grit) * (1.0 - 0.30 * j);
    s.h = -0.004 * j + 0.0008 * n3 + 0.002 * (hash1(c, 21) - 0.5); s.o = 1.0 - 0.3 * j; s.r = 0.78 + 0.1 * n2;
  } else if (id == ${LAYER.STREWN}) {
    // half of the slabs are honed and even, the others coarse and speckled; a few have a vein of quartz. The joints are drawn in FRAG_COLOR
    vec4 q = strewn(p); q.z = abs(q.z); ivec2 c = wrap(ivec2(int(q.x), int(q.y)), ivec2(24));
    float t = hash1(c, 6), u = hash1(c, 16), i = mod(q.y, 3.0), grit = hash1(ivec2(floor(uv * 512.0)), 12) - 0.5, spot = vnoise(uv * 230.0, ivec2(230), 15) - 0.5;
    float coarse = t < (q.w > 0.5 ? 0.34 : i > 1.5 ? 0.80 : 0.24) ? 1.0 : 0.0;
    vec2 l = vec2(p.x + 0.1875 * mod(q.y, 2.0) - 0.375 * q.x, mod(p.y, 1.05) - 0.3 * i) - vec2(0.12 + 0.3 * u, 0.17);
    float a = 0.5 + 2.2 * u, vein = t > 0.955 ? smoothstep(0.013, 0.004, abs(l.x * cos(a) + l.y * sin(a) + 0.05 * n2)) * step(-0.2, n1 + n2) : 0.0;
    float rim = (1.0 - coarse) * smoothstep(0.07, 0.01, q.z + 0.05 * n2); // where water stood along the joints the stone has dried paler
    s.a *= (1.0 + 0.03 * n1 + 0.05 * n2 + mix(0.035, 0.12, coarse) * grit + mix(0.03, 0.12, coarse) * spot + 0.045 * rim) * mix(1.0, 0.955, coarse); s.a = mix(s.a, vec3(1.28), 0.55 * vein);
    s.h = 0.0010 * coarse * n3; s.r = mix(0.72, 0.90, coarse) + 0.06 * n2;
  } else if (id == ${LAYER.WORN}) {
    float n4 = fbm(uv * 26.0, ivec2(26), 5, 67), n5 = fbm(uv * 96.0, ivec2(96), 3, 69), fray = 0.09 * n2 + 0.05 * n4 + 0.03 * n5;
    float jx = edgeDist(p.x + 0.4 * fray, 4.0), jy = edgeDist(p.y + 0.4 * fray, 4.0), joint = min(jx, jy);
    vec3 w = worley(uv * 5.0 + 0.24 * vec2(n2, n4), ivec2(5), 5);
    float zone = smoothstep(-0.12, 0.22, fbm(uv * 2.0 + 0.2 * n2, ivec2(2), 4, 71)), curl = fbm(uv * 15.0 + 0.7 * vec2(n2, n1), ivec2(15), 5, 73);
    float gap = smoothstep(0.018, 0.006, joint), bleed = smoothstep(0.10, 0.02, joint + 0.5 * n4) * smoothstep(-0.15, 0.15, n2), line = smoothstep(0.022, 0.004, w.y - w.x) * smoothstep(-0.3, 0.1, n2);
    float chip = smoothstep(0.10, 0.16, curl + 0.35 * n5) * zone, vein = smoothstep(0.030, 0.008, abs(curl + 0.1 * n5)) * zone * smoothstep(-0.05, 0.2, n2);
    float lime = clamp(max(max(0.7 * bleed, 0.8 * line), max(chip, 0.8 * vein)), 0.0, 1.0) * (0.75 + 0.9 * n5);
    s.a = mix(vec3(0.76) * (1.0 + 0.26 * n1 + 0.26 * n2 + 0.16 * n4 + 0.14 * n5), vec3(1.16), clamp(lime, 0.0, 0.92)) * (1.0 - 0.45 * gap) * (1.0 + 0.06 * n3);
    s.h = 0.002 * n2 + 0.0015 * n5 - 0.003 * chip - 0.006 * gap; s.r = 0.88 + 0.08 * n2; s.o = 1.0 - 0.3 * gap;
  } else if (id == ${LAYER.SETTS}) {
    float row = floor(p.y / 0.1); float x = p.x + 0.1 * mod(row, 2.0);
    float j = max(groove(edgeDist(x, 0.2), 0.009, 0.006), groove(edgeDist(p.y, 0.1), 0.009, 0.006));
    ivec2 c = wrap(ivec2(int(floor(x / 0.2)), int(row)), ivec2(10, 20));
    float tone = hash1(c, 6) - 0.5;
    s.a *= (0.98 + 0.26 * tone + 0.06 * n1 + 0.08 * n2) * (1.0 - 0.40 * j);
    s.h = -0.004 * j + 0.002 * (hash1(c, 21) - 0.5); s.o = 1.0 - 0.3 * j; s.r = 0.88;
  } else if (id == ${LAYER.ROWS}) {
    vec3 row = courses(p.y); float x = p.x + 0.75 * row.z;
    float j = max(groove(edgeDist(x, 0.75), 0.005, 0.010), groove(row.y, 0.004, 0.006));
    ivec2 c = wrap(ivec2(int(floor(x / 0.75)), int(row.x)), ivec2(8, 9));
    float grit = hash1(ivec2(floor(uv * 512.0)), 12) - 0.5;
    s.a *= (1.0 + 0.05 * n1 + 0.07 * n2 + 0.10 * grit) * (1.0 - 0.36 * j);
    s.h = -0.003 * j + 0.001 * n3 + 0.0015 * (hash1(c, 21) - 0.5); s.o = 1.0 - 0.3 * j; s.r = 0.84 + 0.08 * n2;
  } else if (id == ${LAYER.GRASS}) {
    float cl = fbm(uv * 22.0, ivec2(22), 4, 41), bl = fbm(vec2(uv.x * 150.0, uv.y * 90.0), ivec2(150, 90), 3, 43), b2 = fbm(vec2(uv.x * 80.0, uv.y * 160.0), ivec2(80, 160), 3, 47);
    float v = 0.5 * n1 + 0.55 * cl + 0.55 * bl + 0.45 * b2;
    s.a = mix(vec3(0.62, 0.70, 0.62), vec3(1.28, 1.22, 1.16), clamp(0.5 + v, 0.0, 1.0));
    float dry = smoothstep(0.18, 0.42, fbm(uv * 9.0, ivec2(9), 4, 53));
    s.a *= mix(vec3(1.0), vec3(1.24, 1.12, 0.94), dry * 0.35);
    s.h = 0.030 * (bl + b2) + 0.03 * cl; s.r = 0.92; s.o = clamp(0.78 + 0.6 * (bl + b2), 0.5, 1.0);
  } else if (id == ${LAYER.MEADOW}) {                           // a mat of moss and straw with darker tussocks, here close together, there far apart
    float mid = fbm(uv * 23.0 + 0.3, ivec2(23), 4, 41), lump = fbm(uv * 9.0 + 0.10 * vec2(n2, n3), ivec2(9), 3, 53);
    float bl = fbm(vec2(uv.x * 250.0, uv.y * 130.0), ivec2(250, 130), 2, 43), b2 = fbm(vec2(uv.x * 120.0, uv.y * 256.0), ivec2(120, 256), 2, 47);
    vec3 w = worley(uv * 36.0 + 0.22 * vec2(n2, n3), ivec2(36), 23), w2 = worley(uv * 15.0 + 0.30 * vec2(n3, n2), ivec2(15), 27);
    float dens = clamp(0.42 + 0.9 * lump + 0.7 * mid, 0.0, 1.0), r1 = 0.16 + 0.44 * w.z * w.z, r2 = 0.12 + 0.36 * w2.z;
    float t1 = smoothstep(r1, r1 * 0.3, w.x + 0.30 * bl) * smoothstep(0.15, 0.75, dens), t2 = smoothstep(r2, r2 * 0.4, w2.x + 0.34 * mid) * step(0.55, w2.z) * smoothstep(0.35, 0.80, dens), t = max(t1, t2);
    float straw = smoothstep(-0.34, 0.34, 0.8 * mid - 0.9 * lump + 0.5 * bl + 0.4 * b2);
    s.a = mix(vec3(0.76, 0.84, 0.76), vec3(1.32, 1.20, 1.28), straw) * (1.0 + 0.62 * bl + 0.55 * b2);
    s.a = mix(s.a, vec3(0.52, 0.62, 0.50) * (0.85 + 0.9 * bl + 0.7 * b2), 0.80 * t) * vec3(1.0);
    s.h = 0.10 * t1 + 0.15 * t2 + 0.05 * mid + 0.035 * (bl + b2); s.o = clamp(0.84 - 0.22 * t + 0.6 * (bl + b2), 0.4, 1.0); s.r = 0.95;
  } else if (id == ${LAYER.FIELD}) {
    float r = abs(fract(p.y / 0.9 + 0.05 * n2) - 0.5) * 2.0, crop = smoothstep(0.75, 0.35, r + 0.35 * fbm(uv * 40.0, ivec2(40), 3, 71));
    vec3 w = worley(uv * 60.0, ivec2(60), 13);
    s.a = mix(vec3(1.10, 0.86, 0.66) * (0.80 + 0.3 * n2), mix(vec3(0.78, 0.86, 0.72), vec3(1.22, 1.20, 0.96), w.z), crop) * (1.0 + 0.2 * n1);
    s.h = 0.12 * crop * (1.0 - 0.5 * w.x) + 0.03 * n2; s.o = mix(0.6, 1.0, crop); s.r = 0.95;
  } else if (id == ${LAYER.SHRUB}) {
    vec3 w = worley(uv * 34.0 + 0.25 * vec2(n2, n3), ivec2(34), 13), w2 = worley(uv * 78.0, ivec2(78), 17);
    float dome = clamp(1.0 - w.x * 1.15, 0.0, 1.0), d2 = clamp(1.0 - w2.x * 1.2, 0.0, 1.0);
    s.h = 0.10 * dome + 0.03 * d2 + 0.05 * n1; s.o = clamp(0.30 + 0.75 * dome + 0.25 * d2, 0.0, 1.0);
    s.a = mix(vec3(0.72, 0.84, 0.66), vec3(1.24, 1.18, 0.92), w.z) * (0.62 + 0.62 * dome * (0.6 + 0.6 * d2));
    s.r = 0.72;
  } else if (id == ${LAYER.SOIL}) {
    vec3 w = worley(uv * 60.0, ivec2(60), 13);
    float clod = smoothstep(0.55, 0.1, w.x) * step(0.55, w.z);
    float tr = fbm(vec2(uv.x * 3.0 + 0.6 * n1, uv.y * 40.0), ivec2(3, 40), 3, 83);
    s.a = mix(vec3(0.80, 0.78, 0.76), vec3(1.18, 1.10, 1.02), clamp(0.5 + 0.8 * n1 + 0.6 * n2 + 0.3 * n3, 0.0, 1.0)) * (1.0 + 0.16 * clod + 0.12 * tr);
    s.h = 0.05 * n2 + 0.03 * clod + 0.03 * tr + 0.02 * n3; s.r = 0.96; s.o = 1.0;
  } else if (id == ${LAYER.RUBBLE}) {
    // angular pieces: cells of a warped Voronoi pattern, few on trodden earth, packed in drifts
    vec3 b = worley(uv * 27.0 + 0.5 * vec2(n2, n3), ivec2(27), 13), c = worley(uv * 63.0 + 0.6 * vec2(n3, n2), ivec2(63), 17), d = worley(uv * 150.0, ivec2(150), 23);
    float drift = smoothstep(0.0, 0.2, fbm(uv * 5.0 + 0.4 * vec2(n2), ivec2(5), 5, 101) + 0.12 * n2);
    float sb = step(0.965 - 0.3 * drift, b.z) * smoothstep(0.08, 0.2, b.y - b.x) * smoothstep(0.62, 0.5, b.x), sc = step(0.95 - 0.62 * drift, c.z) * smoothstep(0.08, 0.24, c.y - c.x) * smoothstep(0.66, 0.5, c.x) * (1.0 - sb), sd = step(0.8 - 0.66 * drift, d.z) * smoothstep(0.08, 0.3, d.y - d.x) * (1.0 - sb) * (1.0 - sc);
    float gap = drift * (1.0 - max(max(sb, sc), sd)); // shade between the pieces
    // drag marks and wheel ruts, here along x, there along y; clods
    float sx = fbm(vec2(uv.x * 5.0 + 0.6 * n1, uv.y * 74.0), ivec2(5, 74), 4, 83), sy = fbm(vec2(uv.x * 68.0, uv.y * 5.0 + 0.6 * n1), ivec2(68, 5), 4, 89), drag = mix(sx, sy, smoothstep(-0.05, 0.05, fbm(uv * 3.0, ivec2(3), 3, 97)));
    float clod = smoothstep(0.05, 0.3, fbm(uv * 90.0, ivec2(90), 3, 107)), rut = smoothstep(0.10, 0.34, drag) * (1.0 - drift);
    s.a = mix(vec3(0.44, 0.41, 0.39), vec3(1.20, 1.15, 1.10), clamp(0.55 + 0.5 * n1 + 0.9 * n2 + 0.95 * drag + 0.75 * n3 + 1.1 * fbm(uv * 8.0, ivec2(8), 3, 113), 0.0, 1.0)) * (1.0 - 0.62 * gap) * (1.0 - 0.3 * rut) * (1.0 - 0.3 * clod * (1.0 - drift));
    s.a = mix(s.a, mix(vec3(0.70, 0.72, 0.73), vec3(1.32, 1.38, 1.39), fract(b.z * 91.0)), sb);
    s.a = mix(s.a, mix(vec3(0.58, 0.59, 0.60), vec3(1.34, 1.38, 1.39), fract(c.z * 91.0)), sc);
    s.a = mix(s.a, mix(vec3(0.46, 0.46, 0.46), vec3(1.38, 1.39, 1.39), fract(d.z * 91.0)), 0.95 * sd);
    s.a = clamp(mix(vec3(0.8), s.a, 1.3), 0.16, 1.39);
    s.h = sb * (0.07 + 0.05 * fract(b.z * 53.0)) + sc * (0.03 + 0.03 * fract(c.z * 53.0)) + 0.018 * sd + 0.05 * n2 + 0.05 * drag + 0.012 * n3 - 0.02 * rut; s.o = clamp(1.0 - 0.45 * gap + 0.3 * n2, 0.4, 1.0); s.r = 0.96;
  } else if (id == ${LAYER.SCREED}) {
    float j = max(groove(edgeDist(p.x, 3.0), 0.020, 0.012), groove(edgeDist(p.y, 3.0), 0.020, 0.012));
    float stain = smoothstep(0.05, 0.45, fbm(uv * 3.0 + 0.4 * n2, ivec2(3), 5, 37));
    s.a *= (1.0 + 0.12 * n1 + 0.10 * n2 + 0.05 * n3 - 0.20 * stain) * (1.0 - 0.22 * j);
    s.h = -0.004 * j + 0.002 * n2; s.o = 1.0 - 0.15 * j; s.r = 0.9 + 0.08 * n2;
  } else if (id == ${LAYER.GRAVEL}) {
    vec3 w = worley(uv * 70.0, ivec2(70), 13);
    float d = clamp(1.0 - w.x * 1.25, 0.0, 1.0);
    s.a *= (0.55 + 0.5 * d) * (0.82 + 0.4 * w.z); s.h = 0.018 * d; s.o = 0.45 + 0.55 * d; s.r = 0.9;
  } else if (id == ${LAYER.POUR}) {
    float broom = fbm(vec2(uv.x * 24.0, uv.y * 260.0), ivec2(24, 260), 3, 81), grit = hash1(ivec2(floor(uv * 512.0)), 12) - 0.5;
    float damp = smoothstep(0.06, 0.40, fbm(uv * 5.0 + 0.3 * n2, ivec2(5), 5, 83));
    float crack = smoothstep(0.006, 0.0, abs(fbm(uv * 2.0 + 0.25 * vec2(n1, n2), ivec2(2), 5, 85))) * smoothstep(0.0, 0.2, n1);
    s.a *= 1.03 + 0.10 * n1 + 0.08 * n2 + 0.12 * broom + 0.09 * grit - 0.11 * damp - 0.28 * crack;
    s.h = 0.0012 * broom + 0.0006 * grit - 0.003 * crack; s.r = 0.9 + 0.06 * n2; s.o = 1.0 - 0.2 * crack;
  } else if (id == ${LAYER.RUBBER} || id == ${LAYER.COURT}) {
    float g = hash1(ivec2(floor(uv * 512.0)), 9), g2 = vnoise(uv * 220.0, ivec2(220), 15);
    s.a *= 0.98 + 0.05 * n1 + 0.14 * (g - 0.5) + 0.12 * (g2 - 0.5); s.h = 0.0016 * g2; s.r = 0.84 + 0.08 * n2;
  } else if (id == ${LAYER.TURF}) {
    float bl = fbm(vec2(uv.x * 160.0, uv.y * 60.0), ivec2(160, 60), 3, 43), b2 = fbm(vec2(uv.x * 70.0, uv.y * 170.0), ivec2(70, 170), 3, 47);
    s.a *= 1.0 + 0.10 * n1 + 0.42 * bl + 0.36 * b2; s.h = 0.012 * (bl + b2); s.r = 0.9; s.o = clamp(0.8 + 0.5 * (bl + b2), 0.5, 1.0);
  } else if (id == ${LAYER.STONE}) {
    float jx = groove(edgeDist(p.x, 1.2), 0.012, 0.007), jy = groove(edgeDist(p.y, 0.8), 0.012, 0.007), j = max(jx, jy);
    float tone = hash1(wrap(ivec2(floor(p / vec2(1.2, 0.8))), ivec2(2, 4)), 8) - 0.5;
    s.a *= (1.0 + 0.07 * tone + 0.05 * n1 + 0.06 * n2 + 0.05 * n3) * (1.0 - 0.34 * j);
    s.h = -0.006 * j + 0.0008 * n3; s.o = 1.0 - 0.35 * j; s.r = 0.8 + 0.08 * n2;
  } else if (id == ${LAYER.PLASTER}) {
    s.a *= 1.0 + 0.02 * n1 + 0.02 * n3; s.h = 0.0006 * n3 + 0.0008 * n2; s.r = 0.93;
  } else if (id == ${LAYER.EPOXY}) {
    float chip = smoothstep(0.86, 0.95, hash1(ivec2(floor(uv * 512.0)), 12)), scuff = smoothstep(0.10, 0.34, fbm(vec2(uv.x * 9.0 + n1, uv.y * 26.0), ivec2(9, 26), 4, 131));
    s.a *= 1.0 + 0.03 * n1 + 0.02 * n2 - 0.03 * chip; s.h = 0.0012 * n1 + 0.0002 * n2; s.r = 0.2 + 0.03 * n2 + 0.06 * scuff;
  } else if (id == ${LAYER.POWDER}) {
    s.a *= 1.0 + 0.015 * n1 + 0.02 * n3; s.h = 0.00012 * n3; s.r = 0.44 + 0.05 * n2;
  } else if (id == ${LAYER.BRUSHED}) {
    float b = fbm(vec2(uv.x * 6.0, uv.y * 250.0), ivec2(6, 250), 2, 137);
    s.a *= 1.0 + 0.16 * b + 0.03 * n1; s.h = 0.00016 * b; s.r = 0.33 + 0.12 * b + 0.05 * n1;
  } else if (id == ${LAYER.PERF}) {
    vec2 q = (fract(p / 0.04) - 0.5) * 0.04; float hole = smoothstep(0.0075, 0.0050, length(q));
    s.a *= (1.0 + 0.02 * n1) * (1.0 - 0.80 * hole); s.h = -0.004 * hole; s.r = 0.46; s.o = 1.0 - 0.7 * hole;
  } else if (id == ${LAYER.VENEER}) {
    float wave = fbm(uv * vec2(2.0, 5.0), ivec2(2, 5), 3, 149), g = fbm(vec2(uv.x * 5.0, uv.y * 90.0 + wave * 5.0), ivec2(5, 90), 4, 151), pore = smoothstep(0.16, 0.34, fbm(vec2(uv.x * 14.0, uv.y * 260.0), ivec2(14, 260), 2, 157));
    s.a *= vec3(1.0 + 0.10 * wave + 0.20 * g) * mix(vec3(1.0), vec3(1.03, 0.98, 0.9), 0.5 + g) * (1.0 - 0.10 * pore); s.h = 0.0003 * g - 0.0003 * pore; s.r = 0.50 + 0.08 * g + 0.08 * pore;
  } else if (id == ${LAYER.SIEVE}) {
    vec2 q = p / 0.016, r = fract(q) - 0.5; float hole = smoothstep(0.24, 0.16, length(r));
    s.a *= (1.0 + 0.02 * n1) * (1.0 - 0.72 * hole); s.h = -0.0012 * hole; s.r = 0.46; s.o = 1.0 - 0.6 * hole;
  } else if (id == ${LAYER.FABRIC}) {
    vec2 q = uv * 125.0; float over = mod(floor(q.x) + floor(q.y), 2.0), w = over > 0.5 ? sin(fract(q.x) * 3.14159) : sin(fract(q.y) * 3.14159);
    float yarn = vnoise(uv * 125.0, ivec2(125), 139) - 0.5;
    s.a *= 0.86 + 0.16 * w + 0.12 * yarn + 0.04 * n1; s.h = 0.0011 * w; s.r = 1.0; s.o = 0.75 + 0.25 * w;
  } else if (id == ${LAYER.GRC}) {
    float j = groove(edgeDist(p.x, 3.6), 0.016, 0.008), pore = smoothstep(0.30, 0.44, n3);
    s.a *= (1.0 + 0.030 * n1 + 0.045 * n2 + 0.030 * n3 - 0.05 * pore) * (1.0 - 0.62 * j);
    s.h = 0.0006 * n2 + 0.0005 * n3 - 0.0006 * pore - 0.010 * j; s.r = 0.80 + 0.07 * n2; s.o = 1.0 - 0.5 * j;
  } else if (id == ${LAYER.FLUTE}) {
    float x = p.x + 0.013 * sin(p.x * 9.8175) + 0.008 * sin(p.x * 24.5437 + 1.0), t = fract(x / 0.08), e = min(t, 1.0 - t); // canes of uneven width
    ivec2 c = wrap(ivec2(int(floor(x / 0.08)), 0), ivec2(16, 1));
    s.h = 0.017 * smoothstep(0.0, 0.34, e) + 0.0006 * n3; s.o = mix(0.42, 1.0, smoothstep(0.02, 0.26, e));
    s.a *= (1.0 + 0.03 * n1 + 0.04 * n2 + 0.05 * (hash1(c, 31) - 0.5)) * mix(0.80, 1.0, smoothstep(0.02, 0.18, e)); s.r = 0.80 + 0.07 * n2;
  } else if (id == ${LAYER.CANE}) {
    // half-round sections, five to a group of 0.96 m and a dark slot; each changes its tone at heights of its own, mostly darker downwards, and its tint between straw, olive and clay
    float g = floor(p.x / 0.96), q = p.x - 0.96 * g - 0.10, k = 5.0 * g + clamp(floor(q / 0.152), 0.0, 4.0), t = clamp(q / 0.152 - (k - 5.0 * g), 0.0, 1.0), e = min(t, 1.0 - t), down = 15.36 - p.y;
    float at = down * 0.36 + 2.4 * hash1(ivec2(int(k), 0), 3) - 0.6; at += 0.35 * sin(at * 2.6 + k);
    ivec2 piece = wrap(ivec2(int(k), int(floor(at))), ivec2(20, 32)); float own = hash1(piece, 17) - 0.5, hue = hash1(piece, 29) - 0.5, tone = mix(1.39, 0.52, clamp(floor(at) * 0.25 + 0.40 * own + 0.06, 0.0, 1.0));
    float slot = groove(edgeDist(p.x, 0.96), 0.165, 0.012), brush = fbm(vec2(uv.x * 440.0, uv.y * 7.0), ivec2(440, 7), 2, 141);
    s.a = tone * vec3(1.0 + 0.15 * hue, 1.0, 1.0 + 0.16 * (own + 0.5 * hue)) * (1.0 + 0.05 * brush + 0.03 * n1) * (1.0 - 0.72 * slot) * mix(0.72, 1.0, smoothstep(0.02, 0.16, e));
    s.h = 0.040 * smoothstep(0.0, 0.5, e) - 0.03 * slot; s.r = 0.46 + 0.08 * own + 0.05 * brush; s.o = (1.0 - 0.5 * slot) * mix(0.55, 1.0, smoothstep(0.0, 0.22, e));
  } else if (id == ${LAYER.ALU}) {
    float b = fbm(vec2(uv.x * 200.0, uv.y * 3.0), ivec2(200, 3), 2, 143);
    s.a *= 1.0 + 0.05 * b + 0.02 * n1; s.h = 0.00008 * b; s.r = 0.40 + 0.05 * b + 0.05 * n2;
  } else if (id == ${LAYER.GALV}) {
    vec3 w = worley(uv * 52.0 + 0.6 * vec2(n2, n3), ivec2(52), 7);
    s.a *= 0.90 + 0.16 * w.z + 0.05 * n1; s.h = 0.0; s.r = 0.44 + 0.16 * fract(w.z * 7.0) + 0.06 * n2;
  } else if (id == ${LAYER.SPRAY}) {
    vec3 w = worley(uv * 170.0 + 0.5 * n3, ivec2(170), 7); float dark = step(0.84, w.z), pale = step(w.z, 0.22), dot0 = smoothstep(0.60, 0.40, w.x);
    s.a *= (1.0 + 0.05 * n1 + 0.05 * n2) * (1.0 + dot0 * (0.10 * pale - 0.26 * dark)); s.h = 0.0011 * dot0 + 0.0006 * n2; s.r = 0.88 + 0.06 * n2;
  } else if (id == ${LAYER.MEMBRANE}) {
    float e = edgeDist(p.x, 1.5), seam = smoothstep(0.034, 0.028, e) - 0.6 * smoothstep(0.006, 0.0, e);
    s.a *= 1.0 + 0.03 * n1 + 0.02 * n2 - 0.07 * seam; s.h = 0.0016 * seam + 0.010 * n1 + 0.002 * n2; s.r = 0.52 + 0.06 * n2; s.o = 1.0 - 0.1 * seam;
  } else if (id == ${LAYER.MARK}) {
    float worn = smoothstep(0.10, 0.34, n1 * 0.7 + n2 * 0.8 + n3 * 0.5);
    float crack = smoothstep(0.016, 0.004, abs(fbm(uv * 11.0 + 0.15 * vec2(n1, n2), ivec2(11), 4, 151))) * smoothstep(-0.10, 0.20, n1 + 0.4 * n2);
    s.a *= (1.0 + 0.05 * n2 + 0.05 * n3) * mix(1.0, 0.66, 0.7 * worn) * (1.0 - 0.3 * crack); s.h = 0.0016 * (1.0 - worn) - 0.002 * crack; s.r = 0.80 + 0.12 * worn;
  } else if (id == ${LAYER.GLAZED}) {
    float row = floor(p.y / 0.143), x = p.x + 0.3 * mod(row, 2.0), j = max(groove(edgeDist(x, 0.6), 0.003, 0.003), groove(edgeDist(p.y, 0.143), 0.004, 0.003));
    float rib = smoothstep(0.98, 0.60, abs(fract(x / 0.0230769) - 0.5) * 2.0), tone = hash1(wrap(ivec2(int(floor(x / 0.6)), int(row)), ivec2(2, 8)), 21) - 0.5; // 26 ribs to a tile
    s.a *= (1.0 + 0.03 * tone + 0.015 * n1) * mix(0.955, 1.0, rib) * (1.0 - 0.07 * j); s.h = 0.0006 * rib * (1.0 - j) - 0.0003 * j; s.r = 0.27 + 0.04 * n2 + 0.4 * j; s.o = 1.0 - 0.10 * (1.0 - rib) - 0.14 * j;
  } else if (id == ${LAYER.FOIL}) {
    // pins some 0.3 m apart hold the foil down; creases run out from them, a net of finer ones fills the cushions between
    vec2 q = uv * 6.0, to = vec2(1.0); ivec2 cell = ivec2(floor(q)); float near = 9.0, own = 0.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      ivec2 c = cell + ivec2(x, y), w = wrap(c, ivec2(6)); vec2 v = vec2(c) + vec2(0.25 + 0.5 * float(w.y & 1), 0.5) + 0.40 * (hash2(w, 163) - 0.5) - q;
      float l = length(v); if (l < near) { near = l; to = v; own = hash1(w, 167); }
    }
    float m = near * 0.3, turn = atan(to.y, to.x) / 6.2831853 + 0.5, star = fbm(vec2(turn * 18.0, own * 60.0), ivec2(18, 64), 2, 171), ray = star * exp(-m / 0.075); // m: metres from the pin
    float fold = abs(fbm(uv * 10.0 + 0.6 * vec2(n2, n1), ivec2(10), 4, 173)), net = abs(fbm(uv * 27.0 + 0.5 * vec2(n1, n2), ivec2(27), 3, 177));
    s.h = 0.011 * (1.0 - exp(-m * m / 0.0014)) + 0.013 * smoothstep(0.0, 0.17, m) + 0.20 * m * ray + 0.0024 * min(fold * 4.0, 1.0) + 0.0006 * min(net * 5.0, 1.0);
    s.a *= (1.0 + 0.05 * n1 + 0.10 * ray) * (1.0 - 0.45 * exp(-m / 0.009)); s.r = 0.44 + 0.08 * n2; s.o = 1.0 - 0.35 * exp(-m / 0.03);
  } else if (id == ${LAYER.SKYLIGHT}) {
    float j = max(groove(edgeDist(p.x, 1.0), 0.07, 0.01), groove(edgeDist(p.y, 1.5), 0.06, 0.01));
    float tone = hash1(wrap(ivec2(floor(p / vec2(1.0, 1.5))), ivec2(3, 2)), 8) - 0.5;
    s.a = mix(vec3(0.80 + 0.10 * tone + 0.12 * n1), vec3(1.35), j); s.h = 0.02 * j; s.r = mix(0.28, 1.6, j);
  }
  return s;
}
`;

// What the eye sees from a few metres away: half a millimetre per texel's worth of grain, laid over the pattern close by.
const FINE_GLSL = /* glsl */`
uniform float uSize;
vec3 grain(int id, vec2 uv) { // height in metres, brightness, roughness (both around 1)
  float n1 = fbm(uv * 10.0, ivec2(10), 4, 3), n2 = fbm(uv * 60.0, ivec2(60), 3, 19), g = hash1(ivec2(floor(uv * uSize)), 9) - 0.5;
  if (id == ${FINE.STONE}) { // granite: pale feldspar, grey quartz, black mica
    vec3 w = worley(uv * 84.0 + 0.4 * n2, ivec2(84), 7), v = worley(uv * 130.0, ivec2(130), 11);
    float mica = step(0.80, v.z) * smoothstep(0.52, 0.30, v.x), pale = smoothstep(0.35, 0.95, w.z);
    return vec3(0.0004 * n2 + 0.0002 * pale - 0.0003 * mica, 0.94 + 0.20 * pale - 0.36 * mica + 0.10 * n2 + 0.05 * g, 1.04 - 0.22 * mica - 0.10 * pale);
  } else if (id == ${FINE.CEMENT}) { // sand, pores
    vec3 w = worley(uv * 40.0 + 0.3 * n2, ivec2(40), 5);
    float pore = step(0.74, w.z) * smoothstep(0.30, 0.14, w.x);
    return vec3(0.0006 * n2 + 0.0003 * g - 0.0014 * pore, 1.02 + 0.14 * n1 + 0.16 * n2 + 0.08 * g - 0.34 * pore, 1.0 + 0.1 * n1);
  } else if (id == ${FINE.PAINT}) { // sprayed paint: orange peel, a film of dust
    float peel = fbm(uv * 44.0, ivec2(44), 2, 5), dust = smoothstep(-0.1, 0.5, n1);
    return vec3(0.00016 * peel, 1.01 - 0.05 * dust + 0.02 * n2, 0.9 + 0.35 * dust);
  } else if (id == ${FINE.CHIPS}) { // chips set in a dark binder, worn smooth on top
    vec3 w = worley(uv * 62.0 + 0.5 * n2, ivec2(62), 9);
    float chip = smoothstep(0.50, 0.30, w.x);
    return vec3(0.0016 * chip + 0.0003 * n2, mix(0.74, 0.92 + 0.42 * w.z, chip) + 0.06 * g, mix(1.08, 0.82, chip));
  } // earth: crumbs and grit
  vec3 w = worley(uv * 30.0 + 0.8 * n2, ivec2(30), 13), v = worley(uv * 90.0, ivec2(90), 17);
  float crumb = smoothstep(0.55, 0.2, w.x) * w.z, grit = step(0.86, v.z) * smoothstep(0.5, 0.35, v.x);
  return vec3(0.003 * crumb + 0.0012 * grit + 0.0012 * n2, 0.94 + 0.24 * n1 + 0.22 * n2 + 0.16 * crumb + 0.30 * grit, 1.0);
}
vec4 texel(vec2 uv) {
  float e = 1.0 / uSize, k = 0.5 / (e * ${FINE_TILE});
  vec3 c = grain(uLayer, uv);
  float hx = grain(uLayer, fract(uv + vec2(e, 0.0))).x - grain(uLayer, fract(uv - vec2(e, 0.0) + 1.0)).x;
  float hy = grain(uLayer, fract(uv + vec2(0.0, e))).x - grain(uLayer, fract(uv - vec2(0.0, e) + 1.0)).x;
  return vec4(clamp(vec2(-hx, -hy) * k, -1.0, 1.0) * 0.5 + 0.5, clamp(c.yz * 0.5, 0.0, 1.0));
}`;

const two = (a = 0, b = 0) => Math.round(a * 1000) + 0.99 * b;
const uniforms = {
  uSurfA: { value: null }, uSurfN: { value: null }, uSurfF: { value: null },
  // twelve numbers per layer; four of them hold two values each, because phones allow a shader only 224 vectors in all
  uSurfP: { value: DEFS.map(([, d]) => new THREE.Vector4(1 / d.tile[0], 1 / d.tile[1], d.rough ?? 1, two(d.metal, d.dry))) },
  uSurfQ: { value: DEFS.map(([, d]) => new THREE.Vector4(d.bump ?? 1, two(d.macro, d.streak), d.hex ?? 0, (d.fine?.[0] ?? 0) + 0.99 * (d.fine?.[1] ?? 0))) },
  uSurfR: { value: DEFS.map(([, d]) => { const [w, h, shift, tone, tilt] = d.cell || [1, 1, 0, 0, 0]; return new THREE.Vector4(w, h, shift, two(tone, tilt)); }) },
};

export function bakeSurfaces(renderer, { size = 512, aniso = 8 } = {}) {
  const { colour, normal } = bakeSurf(renderer, SURF_GLSL, { size, tiles: TILE, aniso });
  uniforms.uSurfA.value = colour; uniforms.uSurfN.value = normal;
  uniforms.uSurfF.value = bakeTexture(renderer, FINE_GLSL, { size, layers: Object.keys(FINE).length, aniso: 4, uniforms: { uSize: { value: size } } });
}

const VERT_DECL = /* glsl */`
attribute vec4 aSurf;
varying vec2 vMuv;
varying vec3 vTint;
flat varying int vLayer;
flat varying int vWall;
`;
const VERT_BODY = /* glsl */`
  vMuv = uv;
  vTint = aSurf.rgb * aSurf.rgb;
  #ifdef USE_INSTANCING_COLOR
    vTint *= instanceColor.rgb;
  #endif
  vLayer = int(aSurf.a * 255.0 + 0.5); vWall = vLayer >> 6; vLayer &= 63;
`;
/**
 * Natural surfaces without a visible repeat: the plane is cut into hexagons, each of which shows another part of the pattern, turned
 * its own way, with narrow blends between them. After M. Mikkelsen, "Practical Real-Time Hex-Tiling", JCGT 11(2), 2022, and its
 * example code (github.com/mmikk/hextile-demo, MIT licence); here only the two strongest of the three hexagons are read, and
 * inside a hexagon only one.
 */
const HEX = /* glsl */`
vec3 hash32(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
void hexCell(vec2 v, vec2 st, vec2 dx, vec2 dy, float spin, out vec4 A, out vec4 N) {
  vec3 h = hash32(v + 0.5);
  float a = (h.z - 0.5) * 6.2831853 * spin, c = cos(a), s = sin(a);
  mat2 R = mat2(c, s, -s, c);
  vec2 mid = vec2(v.x + 0.5 * v.y, 0.8660254 * v.y) * 0.28867513;
  vec3 p = vec3(R * (st - mid) + mid + h.xy, float(vLayer));
  dx = R * dx; dy = R * dy;
  A = textureGrad(uSurfA, p, dx, dy); N = textureGrad(uSurfN, p, dx, dy);
  N.xy = ((N.xy * 2.0 - 1.0) * R) * 0.5 + 0.5;
}
void hexPattern(vec2 st, float spin, out vec4 A, out vec4 N) {
  vec2 dx = dFdx(st), dy = dFdy(st), q = st * 3.4641016;
  vec2 k = vec2(q.x - 0.57735027 * q.y, 1.15470054 * q.y), b = floor(k), f = k - b; // grid of triangles; their corners are the middles of the hexagons
  float z = 1.0 - f.x - f.y, s = step(z, 0.0), t = 2.0 * s - 1.0;
  vec3 w = vec3(-z * t, s - f.y * t, s - f.x * t);
  vec2 v1 = b + s, v2 = b + vec2(s, 1.0 - s), v3 = b + vec2(1.0 - s, s);
  if (w.x < w.y) { w.xy = w.yx; vec2 o = v1; v1 = v2; v2 = o; }
  if (w.y < w.z) { w.yz = w.zy; v2 = v3; }
  if (w.x < w.y) { w.xy = w.yx; vec2 o = v1; v1 = v2; v2 = o; }
  float r = w.y / w.x, m = r * r * r; m *= m * r; // strongly in favour of the nearer hexagon
  hexCell(v1, st, dx, dy, spin, A, N);
  if (m > 0.03) {
    vec4 A2, N2; hexCell(v2, st, dx, dy, spin, A2, N2);
    m *= (0.4 + 0.6 * A2.g) / (0.4 + 0.6 * A.g); m /= 1.0 + m;
    A = mix(A, A2, m); N = mix(N, N2, m);
  }
}`;
const FRAG_DECL = /* glsl */`
uniform mediump sampler2DArray uSurfA;
uniform mediump sampler2DArray uSurfN;
uniform sampler2D uNoise;
uniform sampler2D uTurf;
uniform vec4 uTurfRect;
uniform vec4 uSurfP[${N}];
uniform vec4 uSurfQ[${N}];
uniform vec4 uSurfR[${N}];
uniform mediump sampler2DArray uSurfF;
uniform vec3 uHighlight;
uniform float uNight;
uniform vec4 uBlades;
varying vec2 vMuv;
varying vec3 vTint;
flat varying int vLayer;
flat varying int vWall;
${COURSES}${HEX}
/** How much of a pixel of the width px is covered by a line of the half width w, its middle at the distance d. */
float line(float d, float px, float w) { d = abs(d); return max(0.0, min(d + 0.5 * px, w) - max(d - 0.5 * px, -w)) / max(px, 1e-5); }
mat3 campusTangentFrame(vec3 eye, vec3 N, vec2 st) {
  vec3 q0 = dFdx(eye), q1 = dFdy(eye);
  vec2 s0 = dFdx(st), s1 = dFdy(st);
  vec3 q1p = cross(q1, N), q0p = cross(N, q0);
  vec3 T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y;
  float det = max(dot(T, T), dot(B, B));
  float k = det == 0.0 ? 0.0 : inversesqrt(det);
  return mat3(T * k, B * k, N);
}
`;
/** Pattern of a layer at a place: sA albedo and cavity, sN normal and roughness (x, y, roughness, z); m1, m2 large-scale noise. */
const PATTERN = /* glsl */`
  vec4 sP = uSurfP[vLayer], sQ = uSurfQ[vLayer], sR = vec4(sQ.zw, 0.0, 0.0); // sP: 1/tile, roughness, metal · sQ: bump, macro, streak, dry · sR: hex, grain, its strength, tilt
  sQ = vec4(sQ.x, floor(sQ.y) * 0.001, fract(sQ.y) * 1.0101, fract(sP.w) * 1.0101); sP.w = floor(sP.w) * 0.001; sR.z = fract(sR.y) * 1.0101; sR.y = floor(sR.y);
  vec2 sUv = vMuv * sP.xy, sMp = sWp.xz + sWp.y * vec2(0.71, 0.37);
  vec4 sA, sN;
  if (sR.x > 0.0 && sR.x < 1.5) hexPattern(sUv, sR.x, sA, sN);
  else {
    sA = texture(uSurfA, vec3(sUv, float(vLayer))); sN = texture(uSurfN, vec3(sUv, float(vLayer)));
    if (sR.x > 0.0) { // a turned copy takes turns in patches: for patterns with joints, which hexagons would cut
      const mat2 R2 = mat2(0.7986, 0.6018, -0.6018, 0.7986);
      vec2 u2 = R2 * sUv * 0.87 + 0.37;
      float k = smoothstep(0.46, 0.54, texture(uNoise, sMp * 0.037).x);
      vec4 a2 = texture(uSurfA, vec3(u2, float(vLayer))), n2 = texture(uSurfN, vec3(u2, float(vLayer)));
      n2.xy = ((n2.xy * 2.0 - 1.0) * R2) * 0.5 + 0.5;
      sA = mix(sA, a2, k); sN = mix(sN, n2, k);
    }
  }
  vec4 m1 = texture(uNoise, sMp * 0.0137), m2 = texture(uNoise, sMp * 0.079 + 0.31);
  if (vLayer == ${LAYER.RUBBLE}) { // stony in places only, trodden smooth between them
    float k = mix(0.22, 1.0, smoothstep(0.44, 0.62, m1.y * 0.65 + m2.z * 0.35));
    sA.rgb = mix(vec3(0.594, 0.575, 0.555), sA.rgb, k); sN.xy = mix(vec2(0.5), sN.xy, mix(0.4, 1.0, k));
  }
`;
/** From tint and pattern to colour: measured tone of the unmown grass, large-scale variation, dry patches. */
const TONE = /* glsl */`
  float sMac = (m1.x - 0.5) * 1.3 + (m2.z - 0.5) * 0.9;
  vec3 sTint = vTint;
  if (vLayer == ${LAYER.MEADOW}) { // measured tone; its three-metre cells are stirred by the noise
    vec4 g = textureLod(uTurf, (vec2(sWp.x, -sWp.z) - uTurfRect.xy + (vec2(m2.y, m2.w) - 0.5) * 5.0 + (vec2(sN.x, sN.y) - 0.5) * 5.0) * uTurfRect.zw, 0.0);
    sTint = mix(sTint, g.rgb, g.a);
  }
  // plants as in the photographs from the air: rather olive than green, and darker than any paving
  if (vLayer == ${LAYER.MEADOW}) sTint *= vec3(mix(0.88, 0.82, smoothstep(0.85, 1.08, sTint.r / max(sTint.g, 0.001))), 0.82, 0.80);
  else if (vLayer == ${LAYER.GRASS} || vLayer == ${LAYER.SHRUB} || vLayer == ${LAYER.FIELD}) { sTint *= 0.80; sTint.r = max(sTint.r, mix(sTint.r, 0.87 * sTint.g, 0.85)); }
  vec3 sCol = sTint * sA.rgb * (1.0 / 0.72);
  sCol *= max(1.0 + sMac * sQ.y, 0.2);
  sCol *= mix(vec3(1.0), vec3(1.24, 1.02, 0.80), smoothstep(0.50, 0.80, m1.z * 0.7 + m2.x * 0.3) * 0.65 * sQ.w);
`;
const FRAG_COLOR = /* glsl */`
  vec3 sWp = campusWorldPos(-vViewPosition);
${PATTERN}
  float sEye = length(vViewPosition);
  vec2 sTilt = vec2(0.0);
  vec4 sC = uSurfR[vLayer]; // size of the cells, shift, tone
  sR.w = fract(sC.w) * 1.0101; sC.w = floor(sC.w) * 0.001;
  if (sC.w > 0.0) { // no two slabs or sheets have quite the same tone, or lie quite in one plane
    vec2 u = vec2(vMuv.x + sC.z * mod(floor(vMuv.y / sC.y), 2.0), vMuv.y) / sC.xy, fw = fwidth(vMuv) / sC.xy;
    float sLong = 0.0, sGap = 0.0; // sGap: how much of the pixel is joint
    if (vLayer == ${LAYER.ROWS}) { vec3 row = courses(vMuv.y); u = vec2(u.x + row.z, row.x); }
    else if (vLayer == ${LAYER.STREWN}) { vec4 q = strewn(vMuv); u = q.xy + 0.5; sLong = q.w; vec2 m = fw * sC.xy; sGap = line(q.z, q.z < 0.0 ? m.x : m.y, 0.0024); }
    vec3 h = (hash32(floor(u) + float(vLayer) * 7.0) - 0.5) * (1.0 - smoothstep(0.3, 1.1, max(fw.x, fw.y)));
    sA.rgb *= 1.0 + 2.0 * sC.w * h.x; sTilt = 2.0 * sR.w * h.yz;
    if (vLayer == ${LAYER.ROWS}) { // of every seven slabs of a narrow course two to five in a row are grey
      float n = floor(floor(u.x) / 7.0), i = floor(u.x) - 7.0 * n; vec3 g = hash32(vec2(n, u.y) + 0.5);
      float l = 2.0 + floor(4.0 * g.x), at = floor(g.y * (8.0 - l));
      bool grey = mod(u.y, 3.0) < 1.5 && i >= at && i < at + l;
      sA.rgb *= mix(grey ? mix(0.58, 0.74, g.z) : 1.04, 0.935, smoothstep(0.5, 1.6, max(fw.x * 0.3, fw.y)));
    } else if (vLayer == ${LAYER.STREWN}) { // the long slabs of the narrow courses are sand-coloured, in places nearly all of them, in others one in five; now and then a short one
      vec3 g = hash32(u + 0.37); vec2 at = u * vec2(0.375, 0.35); // one value for the whole slab
      float many = mix(0.2, 0.86, smoothstep(0.42, 0.60, 0.6 * textureLod(uNoise, at * 0.0137, 0.0).y + 0.4 * textureLod(uNoise, at * 0.079 + 0.31, 0.0).x)), deep = step(1.5, mod(u.y - 0.5, 3.0));
      bool sand = deep < 0.5 && g.x < (sLong > 0.5 ? many : 0.07);
      vec3 grey = mix(vec3(0.955, 0.975, 0.985), vec3(0.985, 0.97, 0.955), g.y), warm = mix(vec3(1.215, 1.12, 1.05), vec3(1.285, 1.193, 1.108), g.z), mean = mix(vec3(0.97), vec3(1.235, 1.148, 1.068), 0.30 * many);
      sA.rgb *= mix(sand ? warm : grey, mean, smoothstep(0.7, 1.8, max(fw.x * 0.5, fw.y))) * (1.0 - 0.68 * sGap);
      sR.z *= mix(0.4, 1.7, smoothstep(0.77, 0.85, sN.b)); // only the coarse ones are speckled
    }
  }
  float sFine = sR.z * (1.0 - smoothstep(4.0, 14.0, sEye));
  if (sFine > 0.0) {
    vec4 g = texture(uSurfF, vec3(mat2(0.8, 0.6, -0.6, 0.8) * vMuv * ${(1 / FINE_TILE).toFixed(4)}, sR.y));
    sA.rgb *= 1.0 + (g.z * 2.0 - 1.0) * sFine; sN.b *= 1.0 + (g.w * 2.0 - 1.0) * sFine; sTilt += ((g.xy * 2.0 - 1.0) * mat2(0.8, 0.6, -0.6, 0.8)) * sFine;
  }
${TONE}
  if (uBlades.w > 0.0 && (vLayer == ${LAYER.GRASS} || vLayer == ${LAYER.MEADOW} || vLayer == ${LAYER.TURF} || vLayer == ${LAYER.SHRUB})) sCol *= mix(0.78, 1.0, smoothstep(2.0, uBlades.w, distance(sWp, uBlades.xyz))); // in the shade of the blades that stand on it
  float sWall = 1.0 - smoothstep(0.15, 0.5, abs(campusWorldDir(normalize(vNormal)).y));
  if (sQ.z * sWall > 0.0) {
    float sStr = texture(uNoise, vec2(vMuv.x * 0.31, vMuv.y * 0.017 + 0.2)).z * 0.6 + texture(uNoise, vec2(vMuv.x * 1.07, vMuv.y * 0.035)).x * 0.4;
    sCol *= 1.0 - sQ.z * sWall * smoothstep(0.42, 0.86, sStr) * 1.5;
  }
  float sFlat = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); // 0 seen from straight above, 1 along the surface
  float sSlant = smoothstep(0.15, 0.6, sFlat) * smoothstep(15.0, 60.0, sEye) * (1.0 - sWall);
  if (vLayer == ${LAYER.COURT}) sCol = mix(sCol, vec3(0.40, 0.42, 0.44), min(0.5 * sFlat, 0.3)); // the paint mirrors the bright sky
  else if (vLayer == ${LAYER.TURF}) sCol = mix(sCol, vec3(0.33, 0.37, 0.34), 0.2 * sFlat);
  else if (vLayer == ${LAYER.MEADOW} || vLayer == ${LAYER.GRASS}) { // from the side one sees stems and their shade; where the grass has gone to seed, a haze of pale straw
    float sHay = vLayer == ${LAYER.MEADOW} ? smoothstep(0.82, 0.96, sTint.r / max(sTint.g, 0.001)) * (0.55 + 0.9 * m2.w) : 0.0;
    sCol *= mix(vec3(1.0), mix(vec3(0.62, 0.74, 0.64), vec3(1.16, 1.02, 0.78), min(sHay, 1.0)), sSlant);
  }
  else if (sWp.y < 1.5 && (${['POUR', 'CONCRETE', 'SLABS', 'PAVERS', 'SETTS', 'FLECK', 'WORN', 'ROWS', 'STREWN'].map((n) => `vLayer == ${LAYER[n]}`).join(' || ')})) sCol *= 1.0 - 0.16 * sSlant; // paving: its pores shade each other
  diffuseColor.rgb = sCol;
`;
/**
 * A fin or a ledge lies closer to its wall than a shadow map can tell. When the sun stands behind that wall, it asks for its shadow a
 * little further out, where that of the wall is certain; otherwise every façade in the shade has bright lines.
 */
const ASIDE = /* glsl */`
  if (vWall > 0) { // 1, 2: seen on the right or the left side of the thing, 3: on top of it; wT: out of the wall
    vec3 wN = normalize(vNormal), wT = vWall == 3 ? -campusWorldDir(campusTangentFrame(-vViewPosition, wN, vMuv)[1]) : (vWall == 1 ? 1.0 : -1.0) * cross(campusWorldDir(wN), vec3(0.0, 1.0, 0.0));
    sunAside = wT * 0.4 * smoothstep(0.0, 0.1, -dot(wT, uSunDirW));
  }
`;
const FRAG_NORMAL = /* glsl */`${ASIDE}
  {
    vec3 nT = vec3((sN.xy * 2.0 - 1.0) * sQ.x + sTilt, max(sN.a, 0.2));
    normal = normalize(campusTangentFrame(-vViewPosition, normal, vMuv) * nT);
  }
`;

/**
 * Picture of the ground from above for the blades of grass (render/blades.js): colour, and in alpha
 * 1000 × kind (1 mown, 2 unmown, 3 synthetic, 4 shrubs, 0 anything else) + 100 × how much of a tussock (0-9) + height + 20.
 */
export function probeMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { ...uniforms, uNoise: SHARED.uNoise, uTurf: SHARED.uTurf, uTurfRect: SHARED.uTurfRect },
    vertexShader: 'attribute vec4 aSurf;\nvarying vec2 vMuv;\nvarying vec3 vTint;\nvarying vec3 sWp;\nflat varying int vLayer;\nvoid main() { vec4 w = modelMatrix * vec4(position, 1.0); sWp = w.xyz; vMuv = uv; vTint = aSurf.rgb * aSurf.rgb; vLayer = int(aSurf.a * 255.0 + 0.5) & 63; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`
uniform mediump sampler2DArray uSurfA;
uniform mediump sampler2DArray uSurfN;
uniform sampler2D uNoise;
uniform sampler2D uTurf;
uniform vec4 uTurfRect;
uniform vec4 uSurfP[${N}];
uniform vec4 uSurfQ[${N}];
uniform vec4 uSurfR[${N}];
varying vec2 vMuv;
varying vec3 vTint;
varying vec3 sWp;
flat varying int vLayer;
${HEX}
void main() {
  float kind = vLayer == ${LAYER.GRASS} ? 1.0 : vLayer == ${LAYER.MEADOW} ? 2.0 : vLayer == ${LAYER.TURF} ? 3.0 : vLayer == ${LAYER.SHRUB} ? 4.0 : 0.0;
${PATTERN}${TONE}
  float dark = dot(sA.rgb, vec3(0.3, 0.6, 0.1)) / 0.70; // against the mean of the unmown grass
  gl_FragColor = vec4(sCol, 1000.0 * kind + 100.0 * floor(9.99 * smoothstep(1.0, 0.62, dark)) + clamp(sWp.y, -19.0, 70.0) + 20.0);
}`,
  });
}

/**
 * Roughness of the layer plus that of the relief too fine to be seen from here: the mean of diverging normals is shorter than 1
 * (Toksvig, "Mipmapping Normal Maps", 2004; as variance on GGX's alpha², Filament's normalFiltering). Ribs and joints far away
 * turn matt instead of glittering.
 */
const ROUGH = /* glsl */`
  float roughnessFactor = clamp(roughness * sN.b * sP.z * (1.0 + (m2.x - 0.5) * 0.25), 0.05, 1.0);
  {
    float l = clamp(length(vec3(sN.xy * 2.0 - 1.0, sN.a)), 0.3, 1.0), r2 = roughnessFactor * roughnessFactor;
    roughnessFactor = sqrt(sqrt(min(r2 * r2 + 2.0 * max(1.0 - l - 0.006, 0.0) / l * sQ.x * sQ.x, 1.0)));
  }
`;
/**
 * The sun reaches the bottom of a groove only when it stands steeply over it: micro-shadowing from the cavity (D. Chan, "Material
 * Advances in Call of Duty: WWII", 2018, in the form of Filament's computeMicroShadowing, Apache 2.0).
 */
const CAVITY = /* glsl */`
  reflectedLight.indirectDiffuse *= mix(1.0, sA.a, 0.8); reflectedLight.indirectSpecular *= sA.a;
  {
    float m = min(max(dot(campusWorldDir(normal), uSunDirW), 0.0) * inversesqrt(1.0 - min(sA.a, 0.999)), 1.0);
    m = mix(1.0, m * m, 0.7);
    reflectedLight.directDiffuse *= m; reflectedLight.directSpecular *= m;
  }`;

/** Every material made here has its own highlight colour, all share one compiled program. */
export function surfaceMaterial({ side = THREE.FrontSide, emissive = null, interior = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ side, roughness: 1, metalness: 1 }), hl = glow(m, () => surfaceMaterial({ side, emissive, interior }));
  if (emissive) m.emissive.set(emissive);
  campusLit(m, {
    key: interior ? 'surface-in' : 'surface', interior,
    patch(shader) {
      Object.assign(shader.uniforms, uniforms, { uNoise: SHARED.uNoise, uTurf: SHARED.uTurf, uTurfRect: SHARED.uTurfRect, uNight: SHARED.uNight, uBlades: SHARED.uBlades, uHighlight: hl });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${VERT_DECL}`)
        .replace('#include <uv_vertex>', `#include <uv_vertex>\n${VERT_BODY}`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\n${FRAG_DECL}`)
        .replace('#include <color_fragment>', FRAG_COLOR)
        .replace('#include <roughnessmap_fragment>', ROUGH)
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * sP.w;')
        .replace('#include <normal_fragment_maps>', FRAG_NORMAL)
        .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += uHighlight * HIGHLIGHT_RIM;\n  if (vLayer == ${LAYER.GLOW}) totalEmissiveRadiance += vTint * ${interior ? '1.6 * uRoomLamps' : 'uNight * 5.0'};`)
        .replace('#include <aomap_fragment>', CAVITY + (interior ? `\n  if (vLayer == ${LAYER.GLOW}) polish = -1.0;` : ''));
    },
  });
  return m;
}
