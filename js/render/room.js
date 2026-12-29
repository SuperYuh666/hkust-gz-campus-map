// The light inside a room, worked out once from its own lamps, screens and windows and then read by every material in it. Each room
// has its own volumes and its own set of uniforms (roomUniforms in chunks.js).
//
// The room is cut into voxels of 20 cm that know their colour and the light they give off. From a grid of points, rays are followed
// through them in all directions: first for what comes straight from luminous ceilings, screens, spotlights and windows, then several
// times over for what the lit surfaces throw back. Two volumes come out of it:
//   soft   the light arriving at every point, as spherical harmonics of first order. A white wall beside the turquoise stair turns
//          bluish, the space under the gallery is lit by its luminous ceiling, the depth of the hall is darker than its front.
//   glow   the voxels with the light they send out, and blurred copies of them: a polished floor follows a cone through them.
// Voxel cone tracing: C. Crassin et al., "Interactive Indirect Illumination Using Voxel Cone Tracing", 2011; the walk along the cone
// is that of Godot's VoxelGI (MIT licence).
import * as THREE from 'three';
import { SHARED } from './chunks.js';
import { drawPass } from './bake.js';
import { LAYER } from '../materials/surfaces.js';

const VOX = 0.2; // edge of a voxel, metres
const CELL = [0.5, 0.5, 0.465]; // distance between the points of the soft light; see `levels`
const COLS = 7; // the levels of the volume lie side by side in a picture while it is being worked out
const LAMP = 12; // brightest light a voxel can give off
const FIRST = 4; // shares in which the light straight from the lamps is gathered, at least
const SHARE = 4.2e6; // points times rays that a graphics card follows between two pictures without holding them up

const VERT = 'in vec3 position;\nvoid main() { gl_Position = vec4(position.xy, 0.0, 1.0); }';
const HEAD = /* glsl */`
precision highp float;
precision highp int;
precision highp sampler3D;
const float PI = 3.14159265;
const int COLS = ${COLS};
uniform ivec3 uCells;  // number of points
uniform ivec3 uVoxels; // number of voxels
uniform vec3 uStep;    // distance of the points, in voxels
uniform mat3 uTurn;    // axes of the room → world
uniform sampler3D tSolid; // rgb: root of the colour; a: 0 solid, 1 free, 2 and 3: so are all in its block of 4³ and 16³
uniform sampler3D tLamp;  // rgb: root of the light given off; a: 1 air of the room, 0.25 a lamp whose light comes from spotlights instead
uniform sampler2D tBeam;  // what comes straight from the spotlights: kept apart, or a ceiling would lose light to the lamps in it
const vec3 WARM = vec3(1.0, 0.955, 0.89);
bool solid(ivec3 v) { return texelFetch(tSolid, clamp(v, ivec3(0), uVoxels - 1), 0).a < 0.001; }
vec4 at(sampler2D t, ivec3 c) { c = clamp(c, ivec3(0), uCells - 1); return texelFetch(t, c.xy + ivec2(c.z % COLS, c.z / COLS) * uCells.xy, 0); }
vec4 soft(sampler2D t, vec3 c) { // between the points; c in points
  c = clamp(c - 0.5, vec3(0.0), vec3(uCells) - 1.0);
  float k = floor(c.z); vec2 size = vec2(textureSize(t, 0)), p = c.xy + 0.5; ivec2 a = ivec2(int(k) % COLS, int(k) / COLS), b = min(int(k) + 1, uCells.z - 1) * ivec2(1, 0); b = ivec2(b.x % COLS, b.x / COLS);
  return mix(textureLod(t, (p + vec2(a * uCells.xy)) / size, 0.0), textureLod(t, (p + vec2(b * uCells.xy)) / size, 0.0), c.z - k);
}
`;

// One share of the rays of every point. Each target: direction of the light (world) and its sum, for red, green, blue and for daylight.
const GATHER_FRAG = /* glsl */`${HEAD}
layout(location = 0) out vec4 oR;
layout(location = 1) out vec4 oG;
layout(location = 2) out vec4 oB;
layout(location = 3) out vec4 oD;
uniform sampler2D tR;
uniform sampler2D tG;
uniform sampler2D tB;
uniform sampler2D tD;
uniform sampler2D tSpot; // spotlights: place (voxels) and strength; direction and narrowness
uniform ivec3 uRays;     // from, to, number
uniform ivec2 uSpots;    // from, to
uniform bool uFirst;     // straight from the lamps; else: thrown back by what they light
uint mixed(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; return v.x; }
bool walk(vec3 p, vec3 d, out ivec3 cell, out vec3 n, out float t) {
  t = 0.0; n = vec3(0.0);
  for (int k = 0; k < 72; k++) {
    vec3 q = p + d * t; cell = ivec3(floor(q));
    if (any(lessThan(cell, ivec3(0))) || any(greaterThanEqual(cell, uVoxels))) return false;
    float kind = floor(texelFetch(tSolid, cell, 0).a * 255.0 + 0.5);
    if (kind < 0.5) return true;
    float s = kind < 1.5 ? 1.0 : kind < 2.5 ? 4.0 : 16.0; // step out of the free block at once
    vec3 lo = floor(q / s) * s, e = (lo + s * step(vec3(0.0), d) - q) / d;
    float f = min(e.x, min(e.y, e.z));
    n = e.x == f ? vec3(-sign(d.x), 0.0, 0.0) : e.y == f ? vec3(0.0, -sign(d.y), 0.0) : vec3(0.0, 0.0, -sign(d.z));
    t += max(f, 0.0) + 0.002;
  }
  return true;
}
void main() {
  ivec2 g = ivec2(gl_FragCoord.xy), tile = g / uCells.xy;
  int z = tile.y * COLS + tile.x;
  oR = oG = oB = oD = vec4(0.0);
  if (z >= uCells.z) return;
  vec3 p = (vec3(ivec3(g - tile * uCells.xy, z)) + 0.5) * uStep;
  if (texelFetch(tLamp, ivec3(p), 0).a < 0.5) return; // inside a wall: filled afterwards
  float turn = float(mixed(uvec3(g, uFirst ? 7 : 3)) >> 8) * 3.7e-7; // every point looks in other directions; the neighbours are averaged afterwards
  for (int i = uRays.x; i < uRays.y; i++) {
    float y = 1.0 - (2.0 * float(i) + 1.0) / float(uRays.z), r = sqrt(1.0 - y * y), a = float(i) * 2.39996323 + turn;
    vec3 d = vec3(cos(a) * r, sin(a) * r, y) + 1e-5, w = uTurn * d, n, L = vec3(0.0);
    ivec3 cell; float t, day = 0.0;
    if (walk(p, d, cell, n, t)) {
      if (uFirst) { vec4 l = texelFetch(tLamp, cell, 0); L = l.a > 0.1 ? vec3(0.0) : l.rgb * l.rgb * ${LAMP.toFixed(1)}; }
      else {
        vec3 c = texelFetch(tSolid, cell, 0).rgb, q = (p + d * t + n * 1.3) / uStep; vec4 N = vec4(uTurn * n, 1.0);
        c *= c / PI;
        L = c * (max(vec3(dot(soft(tR, q), N), dot(soft(tG, q), N), dot(soft(tB, q), N)), 0.0) + max(dot(soft(tBeam, q), N), 0.0) * WARM);
        day = dot(c, vec3(0.3333)) * max(dot(soft(tD, q), N), 0.0);
      }
    } else if (uFirst) day = w.y > 0.0 ? 1.0 : 0.5;
    vec4 s = vec4(2.0 * w, 1.0) * PI / float(uRays.z);
    oR += s * L.r; oG += s * L.g; oB += s * L.b; oD += s * day;
  }
  if (uFirst) for (int i = uSpots.x; i < uSpots.y; i++) {
    vec4 S = texelFetch(tSpot, ivec2(i, 0), 0), T = texelFetch(tSpot, ivec2(i, 1), 0);
    vec3 v = S.xyz - p; float l = length(v); v /= l; v += 1e-5;
    float k = S.w * pow(max(-dot(v, T.xyz), 0.0), T.w) / max(l * l * ${(VOX * VOX).toFixed(3)}, 0.3);
    ivec3 cell; vec3 n; float t;
    if (k < 0.004 || (walk(p, v, cell, n, t) && t < l - 2.0)) continue;
    oR += vec4(0.5 * (uTurn * v), 0.25) * k;
  }
}`;

// The neighbours a point sees are averaged with it. Points inside walls take the mean of the free ones around them, or the walls
// would be dark where they are read close to their face. The rounds of thrown back light are added to the light from the lamps.
const FILL_FRAG = /* glsl */`${HEAD}
layout(location = 0) out vec4 oR;
layout(location = 1) out vec4 oG;
layout(location = 2) out vec4 oB;
layout(location = 3) out vec4 oD;
uniform sampler2D tR;
uniform sampler2D tG;
uniform sampler2D tB;
uniform sampler2D tD;
uniform sampler2D tR0;
uniform sampler2D tG0;
uniform sampler2D tB0;
uniform sampler2D tD0;
uniform bool uAdd;
bool air(ivec3 c) { return all(greaterThanEqual(c, ivec3(0))) && all(lessThan(c, uCells)) && texelFetch(tLamp, ivec3((vec3(c) + 0.5) * uStep), 0).a > 0.5; }
void main() {
  ivec2 g = ivec2(gl_FragCoord.xy), tile = g / uCells.xy; ivec3 c = ivec3(g - tile * uCells.xy, tile.y * COLS + tile.x);
  oR = oG = oB = oD = vec4(0.0);
  if (c.z >= uCells.z) return;
  bool here = air(c); float n = 0.0; vec3 p = (vec3(c) + 0.5) * uStep;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec3 o = ivec3(x, y, z), q = c + o; int far = x * x + y * y + z * z;
    if (!air(q) || (here && far > 1)) continue;
    if (here && far == 1 && (solid(ivec3(p + vec3(o) * uStep * 0.35)) || solid(ivec3(p + vec3(o) * uStep * 0.65)))) continue;
    float w = here ? (far == 0 ? 2.0 : 1.0) : 1.0 / float(far);
    oR += at(tR, q) * w; oG += at(tG, q) * w; oB += at(tB, q) * w; oD += at(tD, q) * w; n += w;
  }
  if (n > 0.0) { oR /= n; oG /= n; oB /= n; oD /= n; }
  if (uAdd) { oR += at(tR0, c); oG += at(tG0, c); oB += at(tB0, c); oD += at(tD0, c); }
}`;

// The lamps of a room are drawn as bright as someone among them sees them, whatever the day outside (main.js). Where daylight alone lights a deep
// room, that eye has got used to little of it as well: up to `uLift.x` times as much where only a small share of the sky is seen, unchanged where the share
// `uLift.y` or more is.
// Its colour: that of the sky where it comes down, that of the sunlit ground where it comes up (a ray that leaves downwards counts half, see above).
const DAYLIGHT = /* glsl */`
uniform vec4 uMix;   // colour of the sky in the windows, strength of the lamps
uniform vec3 uBelow; // colour of the ground outside, twice
uniform vec2 uLift;
vec3 daylight(vec4 d) { return mix(uBelow, uMix.rgb, 0.5 + 0.5 * clamp(d.y / (0.7 * max(d.w, 1e-4)), -1.0, 1.0)) * uLift.x / (1.0 + (uLift.x - 1.0) * min(d.w / (uLift.y * PI), 1.0)); }`;

// One level of the finished soft light: lamps and today's daylight together. The three colours lie behind each other, and behind them the spotlights.
const SOFT_FRAG = /* glsl */`${HEAD}
layout(location = 0) out vec4 oCol;
uniform sampler2D tR;
uniform sampler2D tG;
uniform sampler2D tB;
uniform sampler2D tD;
uniform int uSlice;
${DAYLIGHT}
void main() {
  int k = uSlice / uCells.z; ivec3 c = ivec3(ivec2(gl_FragCoord.xy), uSlice % uCells.z);
  if (k == 3) { oCol = at(tBeam, c) * uMix.w; return; }
  vec4 l = k == 0 ? at(tR, c) : k == 1 ? at(tG, c) : at(tB, c);
  vec4 d = at(tD, c);
  oCol = l * uMix.w + d * daylight(d)[k];
}`;

// One level of the glowing voxels.
const GLOW_FRAG = /* glsl */`${HEAD}
layout(location = 0) out vec4 oCol;
uniform sampler2D tR;
uniform sampler2D tG;
uniform sampler2D tB;
uniform sampler2D tD;
uniform int uSlice;
${DAYLIGHT}
void main() {
  ivec3 c = ivec3(ivec2(gl_FragCoord.xy), uSlice);
  vec4 s = texelFetch(tSolid, c, 0);
  if (s.a > 0.001) { oCol = vec4(0.0); return; }
  vec3 n = vec3(0.0); // towards the air of the room
  for (int k = 0; k < 6; k++) { ivec3 o = ivec3(0); o[k >> 1] = (k & 1) * 2 - 1; ivec3 q = c + o; if (all(greaterThanEqual(q, ivec3(0))) && all(lessThan(q, uVoxels)) && texelFetch(tLamp, q, 0).a > 0.5) n += vec3(o); }
  if (dot(n, n) > 0.0) n = normalize(n);
  vec3 q = (vec3(c) + 0.5 + n * 1.3) / uStep, e = texelFetch(tLamp, c, 0).rgb; vec4 N = vec4(uTurn * n, 1.0), D = soft(tD, q);
  vec3 E = max(vec3(dot(soft(tR, q), N), dot(soft(tG, q), N), dot(soft(tB, q), N)) * uMix.w + dot(D, N) * daylight(D), 0.0) + max(dot(soft(tBeam, q), N), 0.0) * uMix.w * WARM;
  oCol = vec4(min(e * e * ${LAMP.toFixed(1)} * uMix.w + s.rgb * s.rgb * E / PI, vec3(${LAMP.toFixed(1)})), 1.0);
}`;

/** A small copy of a picture, to read its colours from. */
function thumbnail(canvas) {
  const w = 64, h = Math.max(4, Math.round((w * canvas.height) / canvas.width)), c = document.createElement('canvas');
  c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(canvas, 0, 0, w, h);
  return { w, h, d: g.getImageData(0, 0, w, h).data };
}

export class RoomLight {
  /**
   * @param o map position of the room's origin · a, b: its axes on the map (unit vectors) · box: [a0, a1, b0, b1] in metres
   * levels: [height of the middle of a slab, …]: the points lie at that height and in even steps above and below, so that none of those
   * read from the two sides of the slab is mixed with the other side. a, b and up are right-handed. `uniforms`: what the materials of the room read.
   */
  constructor(renderer, { o, a, b, box, floor = -0.3, top = 9.4, slab = 4.575, seed, uniforms = SHARED }, { rays = 96, rounds = 4 } = {}) {
    this.renderer = renderer;
    this.seed = seed; this.uniforms = uniforms;
    const z0 = slab - CELL[2] * (Math.ceil((slab - floor) / CELL[2]) + 0.5), size = [box[1] - box[0], box[3] - box[2], top - z0];
    this.from = [box[0], box[2], z0];
    this.o = o; this.a = a; this.b = b;
    this.cells = size.map((l, i) => Math.ceil(l / CELL[i] + 0.3));
    this.n = this.cells.map((k, i) => Math.ceil((k * CELL[i]) / VOX));
    this.rays = rays; this.rounds = rounds;
    const load = (this.cells[0] * this.cells[1] * this.cells[2] * rays) / SHARE;
    this.first = Math.max(FIRST, Math.ceil(load * FIRST)); this.each = Math.max(1, Math.ceil(load)); // pictures it takes: for the light from the lamps, for every round of thrown back light
    this.parts = []; this.list = [];
    this.stage = 0;
    this.day = new THREE.Vector4(0, 0, 0, 1); this.below = { value: new THREE.Vector3() }; this.lift = { value: new THREE.Vector2(1, 1) };
    // map (x, y) = (world x, -world z)
    const da = o[0] * a[0] + o[1] * a[1] + box[0], db = o[0] * b[0] + o[1] * b[1] + box[2];
    uniforms.uRoom.value.set(a[0], 0, -a[1], -da, b[0], 0, -b[1], -db, 0, 1, 0, -z0, 0, 0, 0, 1);
    uniforms.uRoomSoftK.value.set(...this.cells.map((k, i) => 1 / (k * CELL[i])), 0.5 / this.cells[2]);
    uniforms.uRoomGlowK.value.set(...this.n.map((k) => 1 / (k * VOX)), 1 / VOX);
    this.turn = new THREE.Matrix3().set(a[0], b[0], 0, 0, 0, 1, -a[1], -b[1], 0);
    this.middle = new THREE.Vector3(o[0] + a[0] * (box[0] + size[0] / 2) + b[0] * (box[2] + size[1] / 2), 4, -(o[1] + a[1] * (box[0] + size[0] / 2) + b[1] * (box[2] + size[1] / 2)));
  }

  /** Surfaces of the room: a mesh of the campus surface material. `glow`: strength of its lamps; `told`: `spots` tells what they give, here they only show in polished floors. */
  add(geometry, { glow = 1.6, told = false } = {}) { this.parts.push({ g: geometry, glow, told }); return this; }

  /** Glass: light passes, but the air of the room ends there. */
  pane(geometry) { this.parts.push({ g: geometry, pane: true }); return this; }

  /** Something that shines with the colours of a picture (canvas), such as a screen. */
  screen(geometry, canvas, glow) { this.parts.push({ g: geometry, glow, canvas }); return this; }

  /** Spotlights: [a, b, height, direction (a, b, up), strength, narrowness]. */
  spots(list) { this.list = list; return this; }

  get done() { return this.stage > this.first + this.rounds * this.each; }

  // ------------------------------------------------------------------ voxels
  /** In shares: every `yield` is a place to stop until the next frame. */
  *voxelize() {
    const [nx, ny, nz] = this.n, n = nx * ny * nz, { o, a, b, from } = this, col = new Float32Array(n * 4), lamp = new Float32Array(n * 3), lit = new Float32Array(n), shut = new Uint8Array(n), spots = new Uint8Array(n), K = 1 / VOX; // shut: glass, and whatever is broader than a rail
    const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    for (const { g, glow, canvas, told, pane: isPane } of this.parts) {
      const pic = canvas && thumbnail(canvas), P = g.attributes.position.array, U = g.attributes.uv?.array, S = g.attributes.aSurf?.array, I = g.index.array;
      for (let t = 0; t < I.length; t += 3) {
        if (t % 6000 === 5997) yield;
        const c = [I[t], I[t + 1], I[t + 2]].map((v) => { const x = P[v * 3] - o[0], y = -P[v * 3 + 2] - o[1]; return [(x * a[0] + y * a[1] - from[0]) * K, (x * b[0] + y * b[1] - from[1]) * K, (P[v * 3 + 1] - from[2]) * K, U ? U[v * 2] : 0, U ? U[v * 2 + 1] : 0]; });
        const len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), e = [len(c[0], c[1]), len(c[1], c[2]), len(c[2], c[0])], s = e.indexOf(Math.min(...e));
        const A = c[s], B = c[(s + 1) % 3], C = c[(s + 2) % 3]; // AB is the short side; rows run from it to C
        let mx = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), my = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), mz = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
        const l = Math.hypot(mx, my, mz); if (l < 1e-9) continue;
        const area = l / 2; mx *= 0.15 / l; my *= 0.15 / l; mz *= 0.15 / l; // a little inwards, away from the borders of the voxels
        let r = 0.8, gr = 0.8, bl = 0.8, er = 0, eg = 0, eb = 0;
        if (S) {
          const q = I[t] * 4, layer = S[q + 3] & 63; r = (S[q] / 255) ** 2; gr = (S[q + 1] / 255) ** 2; bl = (S[q + 2] / 255) ** 2;
          if (layer === LAYER.GLOW) { er = r * glow; eg = gr * glow; eb = bl * glow; }
        }
        const broad = l > 0.5 * Math.max(...e), rows = Math.max(1, Math.ceil(Math.max(e[(s + 1) % 3], e[(s + 2) % 3]) / 0.6)), wide = e[s], slim = wide < 0.2 && Math.max(...e) > 4 * wide ? 0.4 : 1; // bars thinner than 4 cm, such as pulls, cover little of a voxel
        for (let i = 0; i < rows; i++) {
          const f = (i + 0.5) / rows, k = Math.max(1, Math.ceil((wide * (1 - f)) / 0.6)), w = ((area * 2 * (1 - f)) / rows / k) * (area > 20 ? 4 : slim); // walls and floors count more, or they would have gaps where they pass a corner of a voxel
          for (let j = 0; j < k; j++) {
            const u = ((j + 0.5) / k) * (1 - f), v = 1 - f - u, at = (d) => A[d] * v + B[d] * u + C[d] * f, X = Math.floor(at(0) - mx), Y = Math.floor(at(1) - my), Z = Math.floor(at(2) - mz);
            if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue;
            const q = (Z * ny + Y) * nx + X;
            if (isPane || broad) shut[q] = 1;
            if (isPane) continue;
            if (pic) { const d = (Math.min(pic.h - 1, Math.floor((1 - at(4)) * pic.h)) * pic.w + Math.min(pic.w - 1, Math.max(0, Math.floor(at(3) * pic.w)))) * 4; er = lin(pic.d[d]) * glow; eg = lin(pic.d[d + 1]) * glow; eb = lin(pic.d[d + 2]) * glow; r = gr = bl = 0.03; }
            col[q * 4] += r * w; col[q * 4 + 1] += gr * w; col[q * 4 + 2] += bl * w; col[q * 4 + 3] += w; lamp[q * 3] += er * w; lamp[q * 3 + 1] += eg * w; lamp[q * 3 + 2] += eb * w; if (er + eg + eb > 0) { lit[q] += w; if (told) spots[q] = 64; }
          }
        }
      }
    }
    const solid = new Uint8Array(n * 4), light = new Uint8Array(n * 4), root = (v) => Math.min(255, Math.round(Math.sqrt(Math.max(0, v)) * 255));
    const busy = [4, 16].map((s) => ({ s, w: Math.ceil(nx / s), h: Math.ceil(ny / s), f: new Uint8Array(Math.ceil(nx / s) * Math.ceil(ny / s) * Math.ceil(nz / s)) }));
    yield;
    for (let z = 0, q = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, q++) {
      if (!x && !y && z % 12 === 11) yield;
      const w = col[q * 4 + 3], e = lamp[q * 3] + lamp[q * 3 + 1] + lamp[q * 3 + 2];
      if (w < 0.45 && e <= 0) { solid[q * 4 + 3] = 1; continue; } // rails and posts let the light pass
      const k = 1 / Math.max(1, lit[q]); for (let j = 0; j < 3; j++) { solid[q * 4 + j] = root(col[q * 4 + j] / w); light[q * 4 + j] = root((lamp[q * 3 + j] * k) / LAMP); }
      light[q * 4 + 3] = spots[q];
      for (const m of busy) m.f[(((z / m.s) | 0) * m.h + ((y / m.s) | 0)) * m.w + ((x / m.s) | 0)] = 1;
    }
    yield;
    for (let z = 0, q = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, q++) if (solid[q * 4 + 3]) solid[q * 4 + 3] = 1 + busy.reduce((k, m) => k + (m.f[(((z / m.s) | 0) * m.h + ((y / m.s) | 0)) * m.w + ((x / m.s) | 0)] ? 0 : 1), 0);
    yield;
    // the air of the room: everything that can be reached from its middle
    const todo = new Int32Array(n), S0 = this.seed.map((v, i) => Math.floor((v - from[i]) * K)); let head = 0, tail = 0;
    const go = (q) => { if (solid[q * 4 + 3] && !light[q * 4 + 3] && !shut[q]) { light[q * 4 + 3] = 255; todo[tail++] = q; } };
    go((S0[2] * ny + S0[1]) * nx + S0[0]);
    while (head < tail) { const q = todo[head++], x = q % nx, y = ((q / nx) | 0) % ny; if (x) go(q - 1); if (x < nx - 1) go(q + 1); if (y) go(q - nx); if (y < ny - 1) go(q + nx); if (q >= nx * ny) go(q - nx * ny); if (q < n - nx * ny) go(q + nx * ny); }
    const tex = (d) => { const t = new THREE.Data3DTexture(d, nx, ny, nz); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
    this.air = tail / n;
    return [tex(solid), tex(light)];
  }

  // ------------------------------------------------------------------ light
  start([solid, light]) {
    const { cells, n, list, from } = this, half = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    const atlas = (count = 4) => new THREE.WebGLRenderTarget(cells[0] * COLS, cells[1] * Math.ceil(cells[2] / COLS), { ...half, count });
    this.sum = atlas(); this.direct = atlas(); this.all = [atlas(), atlas()]; this.beams = [atlas(1), atlas(1)];
    this.soft = new THREE.WebGL3DRenderTarget(cells[0], cells[1], cells[2] * 4, half);
    this.glow = new THREE.WebGL3DRenderTarget(...n, { ...half, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const m = Math.max(1, list.length), d = new Float32Array(m * 8);
    list.forEach(([a, b, z, da, db, dz, power, narrow], i) => { const l = Math.hypot(da, db, dz); d.set([(a - from[0]) / VOX, (b - from[1]) / VOX, (z - from[2]) / VOX, power], i * 4); d.set([da / l, db / l, dz / l, narrow], (m + i) * 4); });
    const spot = new THREE.DataTexture(d, m, 2, THREE.RGBAFormat, THREE.FloatType); spot.needsUpdate = true;
    const shared = { uCells: { value: cells }, uVoxels: { value: n }, uStep: { value: new THREE.Vector3(...CELL.map((c) => c / VOX)) }, uTurn: { value: this.turn }, tSolid: { value: solid }, tLamp: { value: light }, tBeam: { value: null }, uMix: { value: this.day }, uBelow: this.below, uLift: this.lift, uSlice: { value: 0 } };
    const from4 = (t, end = '') => Object.fromEntries(['tR', 'tG', 'tB', 'tD'].map((k, i) => [k + end, { value: t?.textures[i] || null }]));
    const pass = (frag, more) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: frag, uniforms: { ...shared, ...more }, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    this.gather = pass(GATHER_FRAG, { ...from4(null), tSpot: { value: spot }, uRays: { value: [0, 0, 1] }, uSpots: { value: [0, 0] }, uFirst: { value: true } });
    this.gather.blending = THREE.CustomBlending; this.gather.blendSrc = this.gather.blendDst = THREE.OneFactor; this.gather.transparent = true;
    this.fill = pass(FILL_FRAG, { ...from4(this.sum), ...from4(this.all[0], '0'), uAdd: { value: false } });
    this.mSoft = pass(SOFT_FRAG, from4(null)); this.mGlow = pass(GLOW_FRAG, from4(null));
  }

  read(mat, t, end = '') { ['tR', 'tG', 'tB', 'tD'].forEach((k, i) => { mat.uniforms[k + end].value = t.textures[i] || null; }); }

  /** A share of the work; returns true once the light is ready. */
  step() {
    if (this.done) return true;
    if (!this.stage && !this.sum) {
      this.work ||= this.voxelize();
      for (const t0 = performance.now(); performance.now() - t0 < 7;) { const { done, value } = this.work.next(); if (done) { this.work = null; this.start(value); break; } }
      return false;
    }
    const R = this.renderer, was = R.getRenderTarget(), auto = R.autoClear;
    R.autoClear = false; R.setClearColor(0x000000, 0);
    const { first: F, each: E, stage: k } = this, first = k < F, u = this.gather.uniforms, N = first ? this.rays * FIRST : this.rays, S = this.list.length;
    if (k < F + this.rounds * E) {
      const n = first ? F : E, i = first ? k : (k - F) % E, share = (all) => [Math.floor((all * i) / n), Math.floor((all * (i + 1)) / n)]; // share i of n
      if (!i) for (const t of first ? [this.sum, this.beams[0]] : [this.sum]) { R.setRenderTarget(t); R.clear(true, false, false); }
      u.uFirst.value = first; u.uRays.value = [...share(N), N]; u.uSpots.value = [0, 0]; u.tBeam.value = first ? null : this.beams[1].texture;
      this.read(this.gather, first ? this.all[1] : this.last);
      drawPass(R, this.gather, this.sum);
      if (first && S) { u.uRays.value = [0, 0, N]; u.uSpots.value = share(S); drawPass(R, this.gather, this.beams[0]); }
      if (i === n - 1 && first) {
        drawPass(R, this.fill, this.direct); this.last = this.direct;
        this.read(this.fill, this.beams[0]); drawPass(R, this.fill, this.beams[1]); this.read(this.fill, this.sum); this.read(this.fill, this.direct, '0');
      }
      else if (i === n - 1) { const to = this.last === this.all[0] ? this.all[1] : this.all[0]; this.fill.uniforms.uAdd.value = true; drawPass(R, this.fill, to); this.last = to; }
    } else this.publish();
    this.stage++;
    R.setRenderTarget(was); R.autoClear = auto;
    return this.done;
  }

  /** Today's light: radiance of sky and ground in the windows, strength of the lamps, and how far eyes in there have got used to little daylight. */
  set([sky, ground], lamps = 1, lift = 1, full = 1) {
    this.day.set(sky.r, sky.g, sky.b, lamps); this.below.value.set(ground.r, ground.g, ground.b).multiplyScalar(2); this.lift.value.set(lift, full);
    if (!this.done) return;
    const R = this.renderer, was = R.getRenderTarget(), auto = R.autoClear;
    R.autoClear = false; this.publish();
    R.setRenderTarget(was); R.autoClear = auto;
  }

  publish() {
    const R = this.renderer, D = this.cells[2] * 4, H = this.n[2];
    for (const m of [this.mSoft, this.mGlow]) { this.read(m, this.last); m.uniforms.tBeam.value = this.beams[1].texture; }
    for (let i = 0; i < D; i++) { this.mSoft.uniforms.uSlice.value = i; drawPass(R, this.mSoft, this.soft, i); }
    for (let i = 0; i < H; i++) { this.glow.texture.mipmapsAutoUpdate = i === H - 1; this.mGlow.uniforms.uSlice.value = i; drawPass(R, this.mGlow, this.glow, i); }
    this.uniforms.uRoomSoft.value = this.soft.texture; this.uniforms.uRoomGlow.value = this.glow.texture;
  }
}
