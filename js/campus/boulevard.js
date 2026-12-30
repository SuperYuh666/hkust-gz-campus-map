// The boulevard 笃学路 along the south of the campus: markings, crossings, clipped hedges and trees beside it, bus stops,
// sign boards and signals, the way in at the residences and the open ramp down to their garage.
// Plan: data/boulevard-plan.js. Its carriageways are drawn by ground.js, its lanes, pavements, lawns and paths by yards.js.
import * as THREE from 'three';
import { LAYER, BACK, TOP, BOTTOM, Face, along, hedge } from '../build/facade.js';
import { spline, shift, hatchLines, scatter, fbm } from '../build/shape.js';
import { bbox } from '../geo-utils.js';
import { ccw } from './campus.js';
import { bar, arrow, digits, diamond } from './avenues.js';
import { booth, barrier } from './props.js';
import { scooter } from './vehicles.js';
import { boulder } from './site.js';
import { onLane } from './yards.js';
import { openRamp, rampHole } from './ramps.js';
import * as B from '../data/boulevard-plan.js';
import { RING_PAINT } from '../data/street-plan.js';
import * as E from '../data/east-plan.js';

const { run, onRoad, DESCENT } = B, WHITE = '#e6e6e0', YELLOW = '#dcb868', SLOT = '#56534f', D2R = Math.PI / 180;
const quadOn = (k, s0, s1, t0, t1) => ccw([onRoad(k, s0, t0), onRoad(k, s1, t0), onRoad(k, s1, t1), onRoad(k, s0, t1)].map((p) => [p[0], p[1]]));

/** Ends of the crossings, where the kerb is lowered. */
export const crossingDips = () => [
  ...B.ZEBRAS_ROAD.flatMap(([k, s0, s1, t0, t1]) => [quadOn(k, s0 - 0.3, s1 + 0.3, t0 - 2.2, t0 + 1), quadOn(k, s0 - 0.3, s1 + 0.3, t1 - 1, t1 + 2.2)]),
  ...[...B.ZEBRAS_SIDE, ...B.ZEBRAS_FREE, ...E.ZEBRAS_FREE].flatMap(([p, q, l]) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], w = l / 2 + 0.3; return [p, q].map((c) => ccw([[-1.6, -w], [1.6, -w], [1.6, w], [-1.6, w]].map(([a, b]) => [c[0] + u[0] * a - u[1] * b, c[1] + u[1] * a + u[0] * b]))); }),
];
const RAMP = { line: DESCENT.line, left: DESCENT.north, right: DESCENT.south, level: DESCENT.level, wall: DESCENT.wall, beam: [DESCENT.level[DESCENT.level.length - 1][1] + 2.75, DESCENT.wall], stripe: 'line', wet: [2.4, 7.6], arrows: [[13, 2.3, 1, -1], [15.5, -2.2, -1]] };
/** What the garage ramp cuts out of the paving: up to the middle of its walls. */
export const DESCENT_HOLE = rampHole(RAMP);

const flat = (M, l, w, h) => M.sweep(l, [[w / 2, h], [-w / 2, h]], { smooth: true });
/** Painted line: y yellow, yy two of them, w white; dash 0: solid. */
function stroke(M, z, kind, w, pts, dash = 0, gap = 0) {
  if (kind === 'ywy') { for (const d of [-0.33, 0, 0.33]) { M.use(LAYER.MARK, d ? YELLOW : WHITE); flat(M, d ? shift(pts, d) : pts, w, z); } return; }
  M.use(LAYER.MARK, kind[0] === 'y' ? YELLOW : WHITE);
  for (const d of kind === 'yy' ? [-0.04 - w, 0.04 + w] : [0]) {
    const l = d ? shift(pts, d) : pts;
    if (dash) for (const p of along(l, dash + gap, { inset: dash / 2 })) bar(M, p, dash / 2, w / 2, z); else flat(M, l, w, z);
  }
}
/** Paint that a plan gives in map coordinates: lines, stop lines, arrows, triangles, crossings, speed limits, diamonds. */
/** White bar of a crossing, as far as it lies on the carriageway. */
function stripe(C, M, [x, y, ux, uy], l, z) {
  const v = []; for (let u = -l; u <= l + 0.01; u += 0.1) if ([-0.2, 0.2].every((t) => { const a = x + ux * u + uy * t, b = y + uy * u - ux * t; return C.onRoad(a, b) || onLane(a, b) || C.onCity(a, b); })) v.push(u);
  if (v.length < 5) return;
  const m = (v[0] + v[v.length - 1]) / 2; bar(M, [x + ux * m, y + uy * m, ux, uy], (v[v.length - 1] - v[0]) / 2 + (v.length > 2 * l * 10 ? 0 : -0.08), 0.24, z + 0.002);
}
function signsOnRoad(C, M, z, { LINES_SIDE, STOP_LINES, ARROWS_SIDE, YIELDS, ZEBRAS_FREE = [], SPEED_SIDE = [], DIAMONDS_SIDE = [] }) {
  const at = (x, y, deg) => [x, y, Math.cos(deg * D2R), Math.sin(deg * D2R)];
  for (const [kind, w, pts, dash, gap] of LINES_SIDE) stroke(M, z, kind, w, spline(pts, { step: 1.5, straight: 1e9 }), dash, gap);
  for (const q of STOP_LINES) stroke(M, z, 'w', 0.34, q);
  for (const [x, y, deg, turn] of ARROWS_SIDE) arrow(M.use(LAYER.MARK, WHITE), at(x, y, deg), 1, z, turn);
  for (const [x, y, deg] of YIELDS) { const [, , c, s] = at(x, y, deg), o = [[-1.5, 0.75], [1.5, 0], [-1.5, -0.75]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]); M.use(LAYER.MARK, WHITE); o.forEach((p, i) => flat(M, [p, o[(i + 1) % 3]], 0.2, z)); }
  for (const [x, y, deg, text] of SPEED_SIDE) digits(M, at(x, y, deg), 1, text, z);
  for (const [x, y, deg] of DIAMONDS_SIDE) diamond(M, at(x, y, deg), z);
  M.use(LAYER.MARK, '#ecece7');
  for (const [p, q, l, deg] of ZEBRAS_FREE) { const n = Math.max(2, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.98)); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; stripe(C, M, at(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, deg), l / 2, z); } }
}

/** Painted bicycle, 1.5 m long. */
function bicycle(M, [x, y, ux, uy], dir, h, w = 0.09) {
  const at = (u, v) => [x + ux * u * dir + uy * v * dir, y + uy * u * dir - ux * v * dir], wheel = (u) => Array.from({ length: 13 }, (_, i) => at(u + 0.3 * Math.cos((i * Math.PI) / 6), 0.3 * Math.sin((i * Math.PI) / 6)));
  for (const l of [wheel(-0.48), wheel(0.48), [at(-0.48, 0), at(-0.14, -0.42), at(0.34, -0.42), at(0, 0), at(-0.14, -0.42)], [at(-0.48, 0), at(0, 0)], [at(0.48, 0), at(0.3, -0.6), at(0.46, -0.66)], [at(-0.3, -0.56), at(-0.04, -0.56)]]) flat(M, l, w, h);
}
/** Paint on the carriageways and the drainage slots behind the pavement. */
export function boulevard(C, M, H) {
  const z = H.mark, ribbon = (l, w, h = z) => flat(M, l, w, h), paint = (...q) => stroke(M, z, ...q);
  for (const plan of [B, E, RING_PAINT]) signsOnRoad(C, M, z, plan);
  M.use(LAYER.MARK, '#e8e7e2');
  for (const [k, kind, , ...rows] of B.BANDS) if (kind === 'cycle' && /^[AB]/.test(k) && rows[0][0] !== 60.4) ribbon(run(k, rows.map((q) => [q[0], q[2]])), 0.11, H.path + 0.026); // edge towards the pavement
  for (const [k, s, t, dir] of B.CYCLISTS) bicycle(M, onRoad(k, s, t), dir, H.path + 0.026);
  for (const [k, w, pts] of B.SLOTS) { const across = Math.abs(pts[0][0] - pts[pts.length - 1][0]) < 1; M.use(LAYER.STONE, SLOT); ribbon(run(k, pts), w, H.path + (across ? 0.03 : 0.005)); } // those across the pavement cross the cycle lane too
  for (const [k, kind, w, pts, dash, gap] of B.PAINT) paint(kind, w, run(k, pts), dash, gap);
  for (const q of B.GUIDES) paint('w', 0.2, q, 0.52, 0.4);
  M.use(LAYER.MARK, WHITE); for (const [x, y, deg] of B.BIKES) bicycle(M, [x, y, Math.cos(deg * D2R), Math.sin(deg * D2R)], 1, z, 0.13);
  for (const [k, tint, ring, ...families] of B.KEEP_CLEAR) { // under the white dashes of the lanes
    M.use(LAYER.MARK, tint); ribbon(run(k, [...ring, ring[0]]), 0.21, z - 0.006);
    for (const [deg, step, at] of families) for (const l of hatchLines(ring, deg, step, at)) ribbon(run(k, l), 0.14, z - 0.007);
  }
  for (const [text, k, t, dir, at] of B.WRITING) [...text].forEach((c, i) => { const [x, y, ux, uy] = onRoad(k, at[i], t); C.lettering.line(c, { p: [x, y, z + 0.003], r: [uy * dir, -ux * dir, 0], u: [ux * dir * 2.95, uy * dir * 2.95, 0], size: 1.03, color: WHITE }); }); // drawn out along the lane
  for (const [k, pts] of B.ZIGZAG) paint('y', 0.15, run(k, pts));
  for (const [k, s, t, dir, turn] of B.ARROWS) arrow(M.use(LAYER.MARK, WHITE), onRoad(k, s, t), dir, z, turn);
  for (const [k, s, t, dir, text] of B.SPEED) digits(M, onRoad(k, s, t), dir, text, z, k[0] === 'G' ? undefined : text === '40' ? [3.1, 0.88, 1.2] : [2.9, 0.97, 1.09]);
  for (const [k, s, t] of B.DIAMONDS) diamond(M, onRoad(k, s, t), z);
  for (const [text, x, y, deg, size, gap] of B.WORDS) { const c = Math.cos(deg * D2R), n = Math.sin(deg * D2R); C.lettering.line(text, { p: [x, y, z + 0.004], r: [c, n, 0], u: [-n, c, 0], size, gap, color: '#dfc08a', depth: 0.002 }); }
  M.use(LAYER.MARK, '#ecece7');
  for (const [k, s0, s1, t0, t1] of B.ZEBRAS_ROAD) for (let i = 0, n = Math.round(t1 - t0); i < n; i++) { const p = onRoad(k, (s0 + s1) / 2, t0 + ((i + 0.5) * (t1 - t0)) / n), l = (s1 - s0) / 2; if (k === 'G68') bar(M, p, l, 0.24, z + 0.002); else stripe(C, M, p, l, z); }
  for (const [p, q, l] of B.ZEBRAS_SIDE) for (const c of along([p, q], 1, { inset: 0.5 })) stripe(C, M, [c[0], c[1], -c[3], c[2]], l / 2, z);
  for (const [k, kind, , ...rows] of B.BANDS) if (kind === 'bay') { // bays divided by dark setts
    const n = Math.round((rows[rows.length - 1][0] - rows[0][0]) / 2.62), at = (s, c) => { let j = 1; while (j < rows.length - 1 && rows[j][0] < s) j++; const [p, q] = [rows[j - 1], rows[j]]; return p[c] + ((q[c] - p[c]) * (s - p[0])) / (q[0] - p[0]); };
    M.use(LAYER.STONE, '#8f8c88'); for (let i = 0; i <= n; i++) { const s = rows[0][0] + ((rows[rows.length - 1][0] - rows[0][0]) * i) / n; ribbon([onRoad(k, s, at(s, 1) + 0.15).slice(0, 2), onRoad(k, s, at(s, 2) - 0.1).slice(0, 2)], 0.13, H.path + 0.012); }
    ribbon(run(k, rows.map((q) => [q[0], q[1]])), 0.2, H.path + 0.013);
  }
  // low domes between the cycle lane and the road, striped yellow and black across the lane
  for (const [k, d, pts] of B.STUDS) for (const p of along(run(k, pts), d)) {
    M.at(p[0], p[1], p[2], p[3], 0);
    const R = 0.12, at = (i, j) => { const u = -1 + i / 2, a = (j / 4) * Math.PI, r = Math.sqrt(1 - u * u) * R; return [u * R, Math.sin(a) * r * 0.6, Math.cos(a) * r]; }; // [along, up, across]
    for (let i = 0; i < 4; i++) { M.use(LAYER.PLAIN, i % 2 ? '#e0b13c' : '#2f2d2b'); for (let j = 0; j < 4; j++) M.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); }
  }
  { // chevrons between two streams, their tips pointing with the traffic
    const { edge, tips, near, island, from, step, slope } = B.GORE, at = (l, s) => { let i = 1; while (i < l.length - 1 && l[i][0] < s) i++; const [a, b] = [l[i - 1], l[i]]; return a[1] + ((b[1] - a[1]) * (s - a[0])) / (b[0] - a[0]); };
    const arm = (s, t, q, u) => { const f = Math.max(0, Math.min(1, (at(island, u) + 0.3 - q) / (s - q))); if ((s - q) * (1 - f) > 0.4) ribbon(run('A', [[s, t], [q + (s - q) * f, u + (t - u) * f]], 9), 0.42); }; // as far as the island
    M.use(LAYER.MARK, WHITE); ribbon(run('A', near), 0.15);
    for (let q = from; q < near[near.length - 1][0]; q += step) {
      let s = q, d = 0; for (let i = 0; i < 9; i++) s = q + (at(tips, s) - at(edge, q)) / slope;
      const t = at(tips, s); for (let i = 0; i < 12; i++) d = Math.max(0, at(near, s - d) - t) / slope;
      arm(s, t, q, at(edge, q)); if (d) arm(s, t, s - d, at(near, s - d));
    }
  }
}

// ------------------------------------------------------------------ beside the road
const LIME = new THREE.Color('#9aae38'), GREEN = new THREE.Color('#4b6a2b'), PALE = new THREE.Color('#a9ae74'), DARK_GREEN = new THREE.Color('#3f5e2c'), RUST = new THREE.Color('#a4552b');

export function buildBoulevard(C) {
  const P = C.part('', 'boulevard'), M = P.M, r = () => M.rand();
  planting(C, r);
  stops(C);
  signs(C, P);
  fences(C, P);
  for (const [k, w, pts] of B.EDGING) M.use(LAYER.POUR, '#e3e0d9').sweep(run(k, pts), [[w / 2, -0.06], [w / 2, 0.145], [-w / 2, 0.145], [-w / 2, -0.06]], { caps: true });
  for (const [k, s0, s1, t] of B.PARKED) for (let s = s0; s <= s1; s += 0.66) if (r() < 0.8) { // scooters side by side on the cycle lane
    const p = onRoad(k, s, t + 0.35 * (r() - 0.5)), q = Math.atan2(-p[2], p[3]) + 0.22 * (r() - 0.5);
    scooter(M, p[0], p[1], q + (r() < 0.12 ? Math.PI : 0), s * 3.1 + s0);
  }
  for (const [x, y, l, w, h] of B.STONES) boulder(M.use(LAYER.STUCCO, '#dcdad2', 0.06).at(x, y, 0.9, 0.44, 0), l, w, h);
  openRamp(C, 'descent', RAMP);
}

/** Soil between two kerbs, a clipped hedge on it. */
export function verge(C, P, l, w, h, tint) {
  const M = P.M, base = -0.06, kerb = 0.123, e = w / 2 + 0.06; // a little lower than the kerb of the road
  M.use(LAYER.STONE, '#c9c7c0'); for (const s of [-1, 1]) M.sweep(l, [[s * e + 0.06, base], [s * e + 0.06, kerb], [s * e - 0.06, kerb], [s * e - 0.06, base]], { caps: true });
  M.use(LAYER.SOIL, '#5b4a3c').sweep(l, [[e, 0.07], [-e, 0.07]]);
  hedge(C, P, l, 0.06, h, -w / 2 + 0.06, w / 2 - 0.06, { color: tint, tufts: 0.75, size: 0.42, skipKerb: true });
}

/** Island between two bays: kerb, low growth, a flowering shrub at the end towards the road; the measured tree stands in it. */
function isle(C, M, k, s, tint) {
  const b = B.BANDS.find((q) => q[0] === k && q[1] === 'bay').slice(3), i = Math.max(1, b.findIndex((q) => q[0] >= s)), f = (s - b[i - 1][0]) / (b[i][0] - b[i - 1][0]), at = (c) => b[i - 1][c] + (b[i][c] - b[i - 1][c]) * f;
  const t0 = at(1) + 0.12, t1 = at(2) - 0.12, w = 0.95, ring = quadOn(k, s - w, s + w, t0, t1), inner = quadOn(k, s - w + 0.12, s + w - 0.12, t0 + 0.12, t1 - 0.12), t = new THREE.Color(tint), dark = `#${t.clone().multiplyScalar(0.6).getHexString()}`, r = () => M.rand();
  M.use(LAYER.STONE, '#c9c7c0').sweep(ring, [[0, -0.06], [0, 0.123], [-0.12, 0.123], [-0.12, 0.05]], { closed: true });
  M.use(LAYER.SHRUB, tint).terrain(inner, 0.6, (x, y) => 0.14 + 0.34 * fbm(x / 1.3, y / 1.3, 2), { tones: [dark, tint], tint: (x, y) => 1.5 * fbm(x / 1.9 + 3, y / 1.9, 3) - 0.25 });
  for (const [x, y] of scatter(inner, 0.3, r, { gap: 0.5, margin: 0.16 })) C.tufts.push([x, y, 0.1, 0.3 + 0.16 * r(), r() < 0.2 ? 0 : 2, false, 0.4 + 0.22 * r(), t]);
  const q = onRoad(k, s, t0 + 0.75); C.tufts.push([q[0], q[1], 0.08, 0.62, 0, false, 0.95, new THREE.Color('#5c6b36')]);
  C.addGrass(ring);
}

function planting(C, r) {
  const P = C.part('', 'verges'); P.group = 'ground';
  for (const q of B.ISLES) isle(C, P.M, ...q);
  for (const [k, w, h, tint, pts] of B.VERGES) verge(C, P, run(k, pts, 2.5), w, h, tint);
  const rows = (v, n, f) => { for (let i = 0; i < v.length; i += n) f(...v.slice(i, i + n)); };
  rows(B.TREES.lime, 4, (x, y, q, h) => C.deckTrees.push([x, y, h, q * 1.05, r() < 0.6 ? 'round' : 'open', null, LIME]));
  rows(B.TREES.green, 4, (x, y, q, h) => C.deckTrees.push([x, y, h, q * 1.02, r() < 0.45 ? 'round' : r() < 0.6 ? 'dense' : 'umbrella', null, GREEN]));
  for (const [x, y, q, kind] of B.TREES.grove) {
    const t = { dark: DARK_GREEN, green: GREEN, lime: LIME, pale: PALE, rust: RUST }[kind];
    if (q < 1.5 || kind === 'rust') C.tufts.push([x, y, 0.05, q * 1.05, 2, false, q * 1.4, t]); else C.deckTrees.push([x, y, Math.min(9.4, 1.4 + q * 2.05), q * 1.04, kind === 'pale' ? 'open' : kind === 'dark' ? 'dense' : 'round', null, t]);
  }
  rows(B.TREES.hedge, 3, (s, t, q) => { const p = onRoad('A', s, t); C.deckTrees.push([p[0], p[1], 5.6 + 1.2 * r(), q * 1.05, r() < 0.5 ? 'open' : 'round', null, GREEN]); });
  // far side: slender trees in the clipped hedges and behind the hoarding (a row is visible, their places are not measured)
  const row = (k, s0, s1, t, step) => { for (let s = s0; s <= s1; s += step * (0.85 + 0.3 * r())) { const p = onRoad(k, s, t(s)); C.deckTrees.push([p[0], p[1], 6.2 + 1.3 * r(), 1.55 + 0.6 * r(), r() < 0.6 ? 'open' : 'round', null, GREEN]); } };
  for (const [k, , , , pts] of B.VERGES) { const n = pts.length - 1; if (pts[0][1] > 0 && pts[n][0] - pts[0][0] > 15 && k !== 'B1') row(k, pts[0][0] + 2, pts[n][0] - 1, (s) => { let i = 1; while (i < n && pts[i][0] < s) i++; const [a, b] = [pts[i - 1], pts[i]]; return a[1] + ((b[1] - a[1]) * (s - a[0])) / (b[0] - a[0]); }, k === 'A' ? 6.2 : 9); }
  row('A', 44, 128, (s) => 4 + s / 90, 7.6);
  for (const [x, y, q] of B.BUSHES.balls) C.tufts.push([x, y, 0.06, q * 1.05, 2, false, q * 1.55, LIME]);
  for (const [x, y, q] of B.BUSHES.pale) C.tufts.push([x, y, 0.06, q * 1.05, 2, false, q * 1.25, PALE]);
  for (const [x, y, q, h] of B.BUSHES.clipped) for (let i = 0, n = Math.round(q * q * 9); i < n; i++) { const d = Math.sqrt((i + 0.5) / n), a = i * 2.39996; C.tufts.push([x + Math.cos(a) * d * q * 0.9, y + Math.sin(a) * d * q * 0.9, h * Math.sqrt(1 - d * d) * 0.62, 0.52, 2, false, 0.6, DARK_GREEN]); }
  for (const [x, y, q] of B.BUSHES.loose) for (let i = 0, n = Math.round(q * q * 2.2) + 2; i < n; i++) { const d = q * 0.8 * Math.sqrt((i + 0.5) / n), a = i * 2.4 + x; C.tufts.push([x + Math.cos(a) * d, y + Math.sin(a) * d, 0.04, 0.45 + 0.4 * r(), r() < 0.25 ? 0 : 2, false, 0.7 + 0.7 * r(), GREEN]); }
}

/** Bus stops: a thin roof on dark posts, open to the road, glass behind the seats, the stop's column at its western end. */
function stops(C) {
  const key = 'BUS', P = C.part(key), DARK = '#33393d';
  for (const [i, [k, s0, s1, back, front, h, roof]] of B.STOPS.entries()) {
    const near = front > back, F = Face.between(P, onRoad(k, near ? s0 : s1, back), onRoad(k, near ? s1 : s0, back)), L = F.len, d = Math.abs(front - back), u0 = near ? -1.6 : L + 1.2;
    F.M.use(LAYER.PANEL, roof).box(-0.4, L + 0.4, h - 0.16, h, -0.25, d + 0.1, 0).use(LAYER.POWDER, DARK).box(-0.4, L + 0.4, h - 0.3, h - 0.16, 0.02, 0.16, 0);
    const n = Math.round(L / 4); for (let j = 0; j <= n; j++) { const u = 0.3 + ((L - 0.6) * j) / n; F.M.use(LAYER.POWDER, DARK).box(u - 0.07, u + 0.07, 0, h - 0.16, 0.02, 0.16, TOP | BOTTOM).quad([u - 0.04, h - 0.3, 0.16], [u + 0.04, h - 0.3, 0.16], [u + 0.04, h - 0.17, d - 0.2], [u - 0.04, h - 0.17, d - 0.2]); }
    F.T.use(0, '#c9d6d8').rect(0.5, L - 0.5, 0.35, h - 0.45, 0.09);
    F.M.use(LAYER.TIMBER, '#8a6a52').box(L * 0.3, L * 0.72, 0.42, 0.5, 0.35, 0.78, 0).use(LAYER.POWDER, DARK); for (const f of [0.33, 0.51, 0.69]) F.M.box(L * f - 0.04, L * f + 0.04, 0, 0.42, 0.45, 0.7, TOP | BOTTOM);
    F.M.use(LAYER.POWDER, DARK).box(u0, u0 + 0.42, 0, 3.6, 0.35, 0.6, BOTTOM).use(LAYER.POWDER, '#cfd8dd').box(u0 + 0.05, u0 + 0.37, 1.2, 2.9, 0.33, 0.62, TOP | BOTTOM);
    F.M.use(LAYER.PAVERS, '#c3bfb6').box(-1.8, L + 1.8, -0.04, 0.1, -0.35, d + 0.5, BOTTOM);
    const ring = [F.pt(-0.4, -0.25), F.pt(L + 0.4, -0.25), F.pt(L + 0.4, d + 0.1), F.pt(-0.4, d + 0.1)], c = F.pt(L / 2, d / 2), b = bbox(ring);
    C.solid(key, ring, h - 0.2, h, { walk: false }); C.addBlocker([F.pt(0.3, 0), F.pt(L - 0.3, 0), F.pt(L - 0.3, 0.2), F.pt(0.3, 0.2)], 0, C.walkBlockers, [], { top: h });
    C.lampSpots.push({ x: c[0], y: c[1], h: h - 0.2, r: 8, color: '#eaf1ff', power: 1.1 });
    C.noTrees.insertBox(b.minX, b.minY, b.maxX, b.maxY, { ring: ccw(ring) });
    if (!i) C.anchors.set(key, { x: c[0], y: c[1], h: 6 });
  }
}

/** Blue boards on arms over the lanes (the capture does not show what they say), a gantry with cameras, traffic signals. */
function signs(C, P) {
  const M = P.M, STEEL = '#a4abaf';
  const post = (p, h, r = 0.13) => { M.use(LAYER.POWDER, STEEL).cyl(p[0], p[1], 0, 0.3, r * 2, r * 2, 10).cyl(p[0], p[1], 0.3, h, r, r * 0.8, 10); C.addBlocker(ccw([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [p[0] + a * r * 1.6, p[1] + b * r * 1.6])), 0, C.walkBlockers, [], { top: 3 }); };
  for (const [k, s, t0, t1] of B.BOARDS) {
    const east = t0 > 0, a = onRoad(k, s, t0), b = onRoad(k, s, t1), F = Face.between(P, east ? b : a, east ? a : b), L = F.len, w = Math.min(4.7, L - 0.5), [u0, u1] = east ? [0, w] : [L - w, L]; // seen by those who drive on this side
    const h = k === 'B1' ? 6.65 : 5.75;
    post(a, h + 2.5, 0.15);
    F.M.use(LAYER.POWDER, STEEL).box(0, L, h + 1.75, h + 1.87, -0.1, 0.02, 0).box(0, L, h + 0.6, h + 0.72, -0.1, 0.02, 0);
    F.M.use(LAYER.POWDER, '#eef1f3').box(u0, u1, h, h + 2.35, 0.02, 0.07, BACK).use(LAYER.POWDER, '#8f979c').box(u0, u1, h, h + 2.35, -0.02, 0.02, 0).use(LAYER.POWDER, '#4a86cf').box(u0 + 0.07, u1 - 0.07, h + 0.07, h + 2.28, 0.07, 0.08, BACK);
  }
  for (const [a, b] of B.MASTS) { const F = Face.between(P, a, b); for (const p of [a, b]) post(p, 7.55, 0.16);
    F.M.use(LAYER.POWDER, STEEL).box(0, F.len, 7.3, 7.52, -0.11, 0.11, 0); for (let u = 2; u < F.len; u += 2.9) F.M.use(LAYER.POWDER, '#dfe3e5').box(u - 0.07, u + 0.07, 7.52, 7.72, -0.24, 0.16, BOTTOM); }
  for (const [a, b] of B.SIGNALS) {
    const F = Face.between(P, a, b), L = F.len; post(a, 6.3);
    F.M.use(LAYER.POWDER, STEEL).box(0, L, 5.95, 6.07, -0.06, 0.06, 0);
    for (const u of [L - 0.6, L * 0.55]) { F.M.use(LAYER.POWDER, '#23272a').box(u - 0.55, u + 0.55, 5.5, 5.92, -0.13, 0.13, 0); [['#7a2622', -0.36], ['#7d6a2a', 0], ['#2f9a5c', 0.36]].forEach(([c, d]) => F.M.use(LAYER.GLOW, c).box(u + d - 0.12, u + d + 0.12, 5.59, 5.83, 0.13, 0.15, BACK)); }
  }
}

/** Grey mesh on posts, and the closed hoarding on the far side of the road. */
function fences(C, P) {
  for (const line of B.FENCES) {
    P.T.use(96, '#8b9698').sweep(line, [[0, 0.12], [0, 1.86]]);
    P.M.use(LAYER.POWDER, '#b7bdbf').sweep(line, [[0.03, 1.84], [0.03, 1.9], [-0.03, 1.9], [-0.03, 1.84], [0.03, 1.84]], { caps: true }).sweep(line, [[0.02, 0.1], [0.02, 0.15], [-0.02, 0.15], [-0.02, 0.1], [0.02, 0.1]], {});
    for (const p of along(line, 2.8)) P.M.at(p[0], p[1], p[2], p[3], 0).box(-0.035, 0.035, 0, 1.95, -0.035, 0.035, BOTTOM);
    for (let i = 1; i < line.length; i++) { const l = shift([line[i - 1], line[i]], 0.06), q = shift([line[i - 1], line[i]], -0.06); C.addBlocker(ccw([...l, ...q.reverse()]), 0, C.walkBlockers, [], { top: 1.9 }); }
  }
  for (const line of B.SCREENS) {
    P.M.use(LAYER.PANEL, '#98a4ab').sweep(line, [[0.03, 0], [0.03, 1.95], [-0.03, 1.95], [-0.03, 0]], { caps: true }).use(LAYER.POWDER, '#dfe4e6').sweep(line, [[0.07, 1.95], [0.07, 2.03], [-0.07, 2.03], [-0.07, 1.95]], { caps: true });
    for (let i = 1; i < line.length; i++) C.addBlocker(ccw([...shift([line[i - 1], line[i]], 0.12), ...shift([line[i - 1], line[i]], -0.12).reverse()]), 0, C.walkBlockers, [], { top: 2 });
  }
  { // two yellow tubes on short posts
    P.M.use(LAYER.GLOSS, '#d8ac3a'); for (const [d, h] of [[-0.13, 0.5], [0.13, 0.5], [0, 0.26]]) P.M.tube(shift(B.GUARD, d).map(([x, y]) => [x, y, h]), 0.045, 7);
    for (const p of along(B.GUARD, 1.25, { closed: false })) P.M.at(p[0], p[1], p[2], p[3], 0).box(-0.05, 0.05, 0, 0.5, -0.15, 0.15, BOTTOM);
  }
  // sheets on a frame round the idle meadow; beside the streets they stand on blocks with warning stripes
  for (const [side, line] of Object.entries(B.HOARDING)) {
    const l = spline(line, { step: 3, straight: 9 }), street = side === 'street', lane = side === 'lane', arm = side === 'arm', h = arm ? 2.2 : 2.6;
    if (lane) { // six pale boards one over the other between posts that stand higher; before them blocks of concrete, black and yellow
      P.M.use(LAYER.POWDER, '#e0e3e4').sweep(l, [[0.03, 0.1], [0.03, h], [-0.03, h], [-0.03, 0.1]], { caps: true }).use(LAYER.POWDER, '#8f9598'); for (let i = 1; i < 6; i++) P.M.sweep(l, [[0.034, 0.1 + i * 0.417 - 0.007], [0.034, 0.1 + i * 0.417 + 0.007]], {});
      for (const p of along(l, 3)) P.M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#d3d7d9').box(-0.05, 0.05, 0, h + 0.36, -0.09, 0.09, BOTTOM);
      const foot = shift(l, 0.62); P.M.use(LAYER.PLASTER, '#e4c27c').sweep(foot, [[0.27, 0], [0.24, 0.16], [0.14, 0.42], [0.1, 0.46], [-0.14, 0.46], [-0.24, 0.16], [-0.27, 0]], { caps: true });
      for (const p of along(foot, 0.62)) { const F = P.M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.PLASTER, '#484b50'), q = (s, k) => [[s + k * 0.02, 0.005, 0.2745], [s + 0.08 + k * 0.02, 0.16, 0.2445], [s + 0.2 + k * 0.02, 0.42, 0.1445], [s + 0.21, 0.4645, 0.1], [s + 0.21, 0.4645, -0.14]], a = q(-0.26, 0), b = q(0.06, 0); for (let i = 0; i < 4; i++) F.quad(a[i], b[i], b[i + 1], a[i + 1]); }
      for (let i = 1; i < l.length; i++) C.addBlocker(ccw([...shift([l[i - 1], l[i]], 0.9), ...shift([l[i - 1], l[i]], -0.2).reverse()]), 0, C.walkBlockers, [], { top: h });
      continue;
    }
    P.M.use(LAYER.PANEL, '#c3cbd1').sweep(l, [[0.03, 0.1], [0.03, h], [-0.03, h], [-0.03, 0.1]], { caps: true }).use(LAYER.POWDER, '#9aa3a9').sweep(l, [[0.05, h], [0.05, h + 0.07], [-0.05, h + 0.07], [-0.05, h]], { caps: true });
    for (const p of along(l, arm ? 6.2 : 3)) P.M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, street ? '#3f464b' : '#7d868c').box(-0.05, 0.05, 0, h + 0.25, -0.11, 0.11, BOTTOM);
    if (street) along(l, 0.62).forEach((p, i, a) => { if (i + 1 < a.length) P.M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, i % 2 ? '#3a3a38' : '#d9b655').box(0, 0.62, 0, 0.34, 0.08, 0.44, BOTTOM); });
    for (let i = 1; i < l.length; i++) C.addBlocker(ccw([...shift([l[i - 1], l[i]], 0.2), ...shift([l[i - 1], l[i]], -0.2).reverse()]), 0, C.walkBlockers, [], { top: h });
  }
  for (const [[a, b], pillars] of B.CLOSURES) { // sheets beside the road, a white gate between two square pillars
    const F = Face.between(P, a, b), L = F.len, [g0, g1] = pillars.map(([x, y]) => (x - a[0]) * F.ux + (y - a[1]) * F.uy);
    for (const [u0, u1] of [[0, g0 - 0.4], [g1 + 0.4, L]]) if (u1 - u0 > 0.5) { F.M.use(LAYER.PANEL, '#a9b5bf').box(u0, u1, 0.08, 1.9, -0.03, 0.03, 0).use(LAYER.POWDER, '#7f8a92').box(u0, u1, 1.9, 1.97, -0.05, 0.05, 0); for (let u = u0; u <= u1; u += (u1 - u0) / Math.max(1, Math.round((u1 - u0) / 2.6))) F.M.box(u - 0.05, u + 0.05, 0, 2.05, -0.09, 0.09, BOTTOM); }
    F.M.use(LAYER.POWDER, '#e4e8ea').box(g0, g1, 1.72, 1.8, -0.04, 0.04, 0).box(g0, g1, 0.12, 0.9, -0.03, 0.03, 0);
    for (let u = g0 + 0.5; u < g1; u += 0.2) F.M.box(u - 0.014, u + 0.014, 0.9, 1.72, -0.014, 0.014, TOP | BOTTOM);
    for (const [x, y] of pillars) P.M.at(x, y, F.ux, F.uy, 0).use(LAYER.PANEL, '#dfe5ec').box(-0.4, 0.4, 0, 3.3, -0.4, 0.4, BOTTOM).use(LAYER.POWDER, '#8d969c').box(-0.28, 0.28, 3.3, 3.33, -0.28, 0.28, BOTTOM);
    C.addBlocker(ccw([F.pt(0, 0.15), F.pt(L, 0.15), F.pt(L, -0.15), F.pt(0, -0.15)]), 0, C.walkBlockers, [], { top: 1.8 });
  }
  for (const [k, pts, h, tint] of B.PANELS) {
    const l = run(k, pts);
    P.M.use(LAYER.PANEL, tint).sweep(l, [[0.04, 0], [0.04, h], [-0.04, h], [-0.04, 0]], { caps: true });
    P.M.use(LAYER.POWDER, '#565f66'); for (const p of along(l, 3)) P.M.at(p[0], p[1], p[2], p[3], 0).box(-0.05, 0.05, 0, h + 0.12, -0.08, 0.08, BOTTOM);
    P.M.use(LAYER.CONCRETE, '#9c9b98').sweep(l, [[0.2, 0], [0.2, 0.3], [-0.2, 0.3], [-0.2, 0]], { caps: true });
    for (let i = 1; i < l.length; i++) C.addBlocker(ccw([...shift([l[i - 1], l[i]], 0.2), ...shift([l[i - 1], l[i]], -0.2).reverse()]), 0, C.walkBlockers, [], { top: h });
  }
  for (const [k, s0, s1, t, tint] of B.POSTERS) { // the pictures on them are not legible: plain sheets
    const F = Face.between(P, onRoad(k, s1, t), onRoad(k, s0, t)), L = F.len;
    F.M.use(LAYER.POWDER, tint).box(0, L, 0.55, 2.3, 0.05, 0.07, BACK).use(LAYER.POWDER, '#e4e9ee').box(0, L, 0.42, 0.55, 0.05, 0.07, BACK);
  }
}

// ------------------------------------------------------------------ the way in at the residences
/** Gate house between the entrance road and the boulevard, island with the housings of the barriers. */
export function entryGate(C, P, key) {
  const M = P.M, { booth: q, h, island: [a, b], arms } = B.ENTRY, c = q.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]), l = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), d = Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]), dir = Math.atan2(q[0][1] - q[1][1], q[0][0] - q[1][0]);
  booth(C, P, c[0] + (Math.sin(dir) * d) / 2, c[1] - (Math.cos(dir) * d) / 2, dir, { l: l - 0.6, d: d - 0.5, h, tone: '#c9cccb', key });
  const F = Face.between(P, a, b), L = F.len;
  F.M.use(LAYER.CONCRETE, '#cfccc4').box(0, L, 0, 0.17, -0.4, 0.4, BOTTOM);
  for (let i = 0; i < 9; i++) F.M.use(LAYER.POWDER, i % 2 ? '#2b2d2f' : '#e0b13c').box((i * L) / 9, ((i + 1) * L) / 9, 0.02, 0.176, -0.41, 0.41, BOTTOM);
  const u = Math.atan2(b[1] - a[1], b[0] - a[0]), m = [(arms[0][0] + arms[1][0]) / 2, (arms[0][1] + arms[1][1]) / 2];
  for (const [s, side, len] of [[0.2, 1, 4.1], [0.62, -1, 4.1]]) { const [x, y] = F.pt(L * s); barrier(M, x, y, u + (side * Math.PI) / 2, len); F.M.use(LAYER.POWDER, '#e0b13c').box(L * s + 0.5, L * s + 0.72, 0.17, 1.05, -0.12, 0.12, BOTTOM).use(LAYER.POWDER, '#24272a').box(L * s + 0.5, L * s + 0.72, 1.05, 1.3, -0.12, 0.12, BOTTOM); }
  C.noTrees.insertBox(m[0] - 14, m[1] - 10, m[0] + 12, m[1] + 10, { ring: ccw([[396, -566], [402, -574], [418, -576], [424, -564], [412, -556], [398, -558]]) });
}
