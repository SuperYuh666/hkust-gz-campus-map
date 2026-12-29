// The pond west of the hub and the garden path along it, after a film of a walk (data/core-plan.js, LAKE): lids with slots beside the path, a narrow lawn and its
// kerb, quays of slabs that slope into the water, timber steps down to it on the far bank, the bed of water plants with the hut of the ducks, folded planters,
// the canopy over the stair of the garage, and the screen of fins round the vent in the lawn.
import * as THREE from 'three';
import { LAYER, FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM, along } from '../build/facade.js';
import { spline, shift, scatter, strip, ellipse, resample, blend, pathLength } from '../build/shape.js';
import { ccw } from './campus.js';
import { bbox } from '../geo-utils.js';
import { lawn } from './hub.js';
import { clippedMass, drain } from './forecourt.js';
import { LAKE, LEVEL, SHELVES, MUSHROOMS, GARAGE_STAIRS } from '../data/core-plan.js';

const PAVE = -0.03, WL = LEVEL.water, D2R = Math.PI / 180, STEEL = '#b3b9be', FENCE = '#e4e1dc', col = (c) => new THREE.Color(c);
const off = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(a[0] + x * t - p[0], a[1] + y * t - p[1]); };
const near = (p, path) => { let d = 1e9; for (let i = 1; i < path.length; i++) d = Math.min(d, off(p, path[i - 1], path[i])); return d; };
/** The path turned so that the point q lies to its right. */
const facing = (path, q) => { const m = path.length >> 1, a = path[m - 1], b = path[m]; return (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0 ? path.slice().reverse() : path; };

/** The stairs down to the garage; frame: s along the long side, n across it to the left. `hole`: opening in the paving, `apron`: paving round it, `clear`: ground without trees and bushes. */
export const STAIRS = [[0, {}], ...GARAGE_STAIRS].map(([canopy, own], i, all) => {
  const S = { ...LAKE.stair, ...own }, u = [Math.cos(S.ang * D2R), Math.sin(S.ang * D2R)], onStair = (s, n) => [S.at[0] + u[0] * s - u[1] * n, S.at[1] + u[1] * s + u[0] * n], [a, b, c, d] = S.well, area = (s0, s1, n0, n1) => ccw([onStair(s0, n0), onStair(s1, n0), onStair(s1, n1), onStair(s0, n1)]);
  return { S, SU: u, onStair, half: !S.kerb[1], high: MUSHROOMS[canopy][5] - (S.z || 0), roof: all.findIndex((q) => q[0] === canopy) === i && MUSHROOMS[canopy], hole: area(a, b, c, d), apron: area(-0.35, b + (S.mouth || 2), -0.6, d + 0.55), clear: area(-1.2, b + 2, -1.7, d + 1.3) };
});

/** Lawn level with the paving, a finger of dark earth at its edge. */
export function flushLawn(M, ring, tone, h = 0.015, holes = []) {
  const inner = holes.map((q) => ccw(q).slice().reverse()); lawn(M, ring, h, { tone, kerb: 0, rise: 0, holes: inner });
  for (const r of [ccw(ring), ...inner]) M.use(LAYER.SOIL, '#544c3e').sweep(r, [[0, -0.08], [0, h - 0.003]], { closed: true });
}

/** Sloping surface between two lines with the same number of points, `h`: height at each of them. */
function slope(M, A, B, h, uv = null) {
  M.at(0, 0, 1, 0, 0);
  if ((A[1][0] - A[0][0]) * (B[0][1] - A[0][1]) - (A[1][1] - A[0][1]) * (B[0][0] - A[0][0]) < 0) [A, B] = [B, A];
  for (let i = 1, u = 0; i < A.length; i++) {
    const a = A[i - 1], b = A[i], c = B[i], d = B[i - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = Math.hypot(d[0] - a[0], d[1] - a[1]);
    M.quad([a[0], h[i - 1], -a[1]], [b[0], h[i], -b[1]], [c[0], h[i], -c[1]], [d[0], h[i - 1], -d[1]], uv || [[u, 0], [u + l, 0], [u + l, w], [u, w]]); u += l;
  }
}
/** Dark joint from a to b on a level or sloping surface; `under`: seen from below. */
function joint(M, a, b, ha, hb, w = 0.007, under = false) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (-(b[1] - a[1]) / l) * (w / 2), y = ((b[0] - a[0]) / l) * (w / 2);
  const q = [[a[0] - x, ha, -(a[1] - y)], [b[0] - x, hb, -(b[1] - y)], [b[0] + x, hb, -(b[1] + y)], [a[0] + x, ha, -(a[1] + y)]]; M.at(0, 0, 1, 0, 0).quad(...(under ? q.reverse() : q));
}

/** Quay that slopes into the water: small slabs in stack bond, their long joints bent like the shore, some of dark granite, a broad coping. Returns the height at a point. */
function quay(M, { land, edge, step }) {
  const n = Math.round(pathLength(edge) / 0.3), A = resample(spline(land, { step: 0.4 }), n), B = resample(spline(edge, { step: 0.4 }), n), h = A.map((_, i) => PAVE + 0.004 + (WL - PAVE - 0.03) * (1 - i / n) ** 1.25);
  const R = B.map((p, i) => { const l = Math.hypot(A[i][0] - p[0], A[i][1] - p[1]); return [p[0] + ((A[i][0] - p[0]) / l) * 0.44, p[1] + ((A[i][1] - p[1]) / l) * 0.44]; }), at = (i, f, g = 0) => { const k = Math.min(n - 1, i), a = A[k], b = R[k], c = A[k + 1], d = R[k + 1], q = i - k + g; return [(a[0] + (b[0] - a[0]) * f) * (1 - q) + (c[0] + (d[0] - c[0]) * f) * q, (a[1] + (b[1] - a[1]) * f) * (1 - q) + (c[1] + (d[1] - c[1]) * f) * q]; };
  slope(M.use(LAYER.STUCCO, '#4b4d50'), A, R, h.map((v) => v - 0.006));
  for (let c = 0; c < 4; c++) for (let i = 0, dark = 0; i < n; i++) {
    const d = !dark && M.rand() < 0.24; dark = d; const f0 = c / 4 + 0.0018, f1 = (c + 1) / 4 - 0.0018, a = at(i, f0, 0.014), b = at(i, f0, 0.986), e = at(i, f1, 0.986), g = at(i, f1, 0.014), u = c * 1.7 + 0.31 * i;
    slope(M.use(LAYER.SPRAY, d ? '#83888e' : M.rand() < 0.3 ? '#c4beb4' : '#bab8b4', 0.09), [a, b], [g, e], [h[i], h[i + 1]], [[u, 0], [u + 0.3, 0], [u + 0.3, 0.6], [u, 0.6]]);
  }
  slope(M.use(LAYER.SPRAY, '#c9c7c2'), R, B, h.map((v) => v + 0.002));
  M.use(LAYER.STUCCO, '#8d8c89'); for (let i = 2; i < n; i += 4) joint(M, R[i], B[i], h[i] + 0.006, h[i] + 0.006);
  M.use(LAYER.STONE, '#a5a5a1').sweep(facing(B, [2 * B[n >> 1][0] - A[n >> 1][0], 2 * B[n >> 1][1] - A[n >> 1][1]]).map((p) => [p[0], p[1], h[B.indexOf(p)] + 0.002]), [[0, -0.8], [0, 0]]);
  if (!step) M.use(LAYER.STONE, '#a5a5a1').sweep(facing(A, B[n >> 1]), [[0, WL - 0.1], [0, PAVE]]);
  if (step) { // ledge of concrete along the wall of the band
    const [s0, s1, w, up] = step, i0 = Math.max(0, n - Math.round(s1 / 0.3)), i1 = n - Math.round(s0 / 0.3), q = A.slice(i0, i1 + 1).map((p, k) => [p[0], p[1], h[i0 + k] + up]);
    M.use(LAYER.WORN, '#a2a4a4').sweep(facing(q, B[(i0 + i1) >> 1]), [[w, -up - 0.05], [w, 0], [0, 0]], { caps: false });
    const a = q[q.length - 1], b = R[i1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [a[0] + ((b[0] - a[0]) / l) * w, a[1] + ((b[1] - a[1]) / l) * w], v = [e[0] - a[0], e[1] - a[1]], flip = v[0] * (q[0][1] - a[1]) - v[1] * (q[0][0] - a[0]) < 0; // its end, towards the dry side
    M.at(...(flip ? [e[0], e[1], -v[0] / w, -v[1] / w] : [a[0], a[1], v[0] / w, v[1] / w]), 0).use(LAYER.WORN, '#8f9191').rect(0, w, a[2] - up - 0.05, a[2], 0);
  }
  return (p) => { let k = 0, d = 1e9; A.forEach((a, i) => { const m = Math.hypot((a[0] + B[i][0]) / 2 - p[0], (a[1] + B[i][1]) / 2 - p[1]); if (m < d) [d, k] = [m, i]; }); return h[k]; };
}

/** Folded planter with six corners, 0.6 m high, widest a third of the way up. */
function planter(C, M, x, y, h, tone, plant) {
  const R = [[0.2, 0, 0], [0.315, 0.22, 0.5], [0.235, 0.6, 0]].map(([r, z, o]) => Array.from({ length: 6 }, (_, i) => { const a = (i + o) * (Math.PI / 3); return [r * Math.cos(a), z, -r * Math.sin(a)]; }));
  M.at(x, y, 1, 0, h).use(LAYER.POWDER, tone);
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; for (const [a, b, c] of [[R[0][i], R[0][j], R[1][i]], [R[0][j], R[1][j], R[1][i]], [R[1][i], R[2][j], R[2][i]], [R[1][i], R[1][j], R[2][j]]]) M.quad(a, b, c, c); }
  const rim = Array.from({ length: 6 }, (_, i) => [x + 0.215 * Math.cos((i * Math.PI) / 3), y + 0.215 * Math.sin((i * Math.PI) / 3)]); M.cap(rim, [], h + 0.55);
  M.use(LAYER.SOIL, '#4b3f36').cap(rim, [], h + 0.553);
  if (plant === 'grass') for (let i = 0; i < 3; i++) C.tufts.push([x + 0.1 * (M.rand() - 0.5), y + 0.1 * (M.rand() - 0.5), h + 0.52, 0.4, 3, false, 0.36, col('#4f7a34')]);
  else for (let i = 0; i < 2; i++) C.tufts.push([x + 0.12 * (M.rand() - 0.5), y + 0.12 * (M.rand() - 0.5), h + 0.5, 0.42, i ? 0 : 4, false, 0.55, col(i ? '#5b5a3c' : '#4d2f33')]);
}

/** White roof with a rounded rim over the closed outline e, its top about h. */
export function slabRoof(C, M, e, h) {
  const H = h - 0.19;
  M.use(LAYER.POWDER, '#eceded').sweep(e, [[-0.3, H], [-0.14, H + 0.01], [-0.04, H + 0.05], [0, H + 0.1], [-0.02, H + 0.15], [-0.09, h], [-0.4, h + 0.035]], { closed: true, smooth: true }).cap(shift(e, -0.4, { closed: true }), [], h + 0.035);
  M.use(LAYER.POWDER, '#dfe0df').cap(shift(e, -0.3, { closed: true }), [], H, { up: false });
  C.solid('', e, h - 0.3, h, { pick: false, walk: false });
}
/** Round one: its rim in lengths, below it a groove near the rim, an inner oval and joints between the two. */
export function canopyRoof(C, M, [x, y, a, b, rot, h]) {
  const e = ellipse(x, y, a, b, rot, 56), inner = ellipse(x, y, a * 0.6, b * 0.56, rot, 40), H = h - 0.19, line = (r, t, w) => M.sweep(r, [[t - w, H - 0.004], [t, H - 0.004]], { closed: true });
  slabRoof(C, M, e, h);
  M.use(LAYER.STUCCO, '#8a8c8d'); line(e, -0.3, 0.012); line(inner, 0, 0.01);
  for (let i = 0; i < 8; i++) { const k = i * 5 + 2, p = inner[k % 40], q = shift(e, -0.31, { closed: true })[(i * 7 + 3) % 56]; joint(M, q, p, H - 0.004, H - 0.004, 0.012, true); }
  M.use(LAYER.STUCCO, '#bdbfbf'); for (let i = 0; i < 56; i += 7) { const p = e[i], c = [x - p[0], y - p[1]], l = Math.hypot(...c); M.at(p[0], p[1], -c[1] / l, c[0] / l, 0).box(-0.006, 0.006, H + 0.05, H + 0.15, -0.01, 0.0035, BACK); }
  C.lampSpots.push({ x, y, h: h - 0.4, r: 7, color: '#ffe3bd', power: 0.9 });
}
/** Square post of the roof with a thinner neck. */
export const post = (F, s, t, h, w = 0.14) => F.use(LAYER.POWDER, STEEL).box(s - w, s + w, 0, h - 0.33, t - w, t + w, BOTTOM).box(s - w * 0.62, s + w * 0.62, h - 0.33, h - 0.18, t - w * 0.62, t + w * 0.62, TOP | BOTTOM);

/** Stair to the garage: opening with plastered walls, kerb faced with odd stones, white fence of flat bars on three sides, rails, and the canopy on five posts. */
function garageStair(C, P, { S, SU, onStair, roof, high, half, clear }) {
  const M = P.M, [W0, W1, N0, N1] = S.well, wall = S.fence[2], z0 = S.z || 0, F = () => M.at(S.at[0], S.at[1], SU[0], SU[1], z0), [ks, kn] = S.kerb, deep = -2.75, out = 0.28, top = S.top;
  F().use(LAYER.PLASTER, '#b9bcbc').rect(W0, W1, deep, top, -N1); // northern wall; then the southern and the western one
  M.quad([W1, deep, -N0], [W0, deep, -N0], [W0, top, -N0], [W1, top, -N0]).quad([W0, deep, -N0], [W0, deep, -N1], [W0, top, -N1], [W0, top, -N0]);
  M.use(LAYER.SLABS, '#b4b2ad'); const rise = 0.165, run = 0.27, count = 16, door = Math.min(0.5, (N1 - N0 - 1) / 2);
  for (let i = -1; i < count; i++) M.box(W1 - run * (i + 1), W1 - run * i + 0.02, PAVE - rise * (i + 1) - 0.2, PAVE - rise * (i + 1), -N1, -N0, FRONT | BACK | RIGHT | BOTTOM | (i < 0 ? TOP : 0)); // the first only closes the edge of the paving
  M.box(W0, W1 - run * count + 0.02, deep, PAVE - rise * count, -N1, -N0, FRONT | BACK | LEFT | RIGHT | BOTTOM).use(LAYER.POWDER, '#3b4044').box(W0, W0 + 0.05, PAVE - rise * count, PAVE - rise * count + 2.1, -N1 + door, -N0 - door, LEFT | BOTTOM);
  M.use(LAYER.STONE, '#cfd2d3'); // kerb: south, north, west
  M.box(-out, ks, -0.08, top, -N0, 0.14, BACK | BOTTOM).box(-out, W0, -0.08, top, half ? -wall : -N1, -N0, FRONT | (half ? 0 : BACK) | RIGHT | BOTTOM); if (half) M.box(W0, W1, 0, top, -wall, -N1, FRONT | BACK | LEFT | BOTTOM); else M.box(-out, kn, -0.08, top, -N1 - 0.3, -N1, FRONT | BOTTOM); // between two flights a thin wall
  M.quad([ks, -0.08, -N0], [W1, -0.08, -N0], [W1, top, -N0], [ks, top, -N0]); if (!half) M.rect(W1, kn, -0.08, top, -N1);
  M.use(LAYER.STUCCO, '#8f9599'); // joints between the stones of its face
  for (let s = -0.1, i = 0; s < ks - 0.1; i++) { M.quad([s - 0.004, 0.02, 0.143], [s + 0.004, 0.02, 0.143], [s + 0.03, 0.12, 0.143], [s + 0.022, 0.12, 0.143]); const q = s + 0.13 + 0.1 * M.rand(); M.quad([q - 0.004, 0.12, 0.143], [q + 0.004, 0.12, 0.143], [q - 0.012, top - 0.02, 0.143], [q - 0.02, top - 0.02, 0.143]); s += 0.3 + 0.22 * M.rand(); }
  M.box(-out, ks, 0.117, 0.123, 0.13, 0.143, BACK).box(-out, ks, top - 0.022, top - 0.017, 0.13, 0.143, BACK);
  // fence: flat bars, a flat rail above and below, thicker ends
  const [fs, , wide] = S.fence, fn = half ? (roof ? W1 : 0) : S.fence[1], r = S.rail, bars = (k, a, b, side) => { for (let q = a + 0.1; q < b - 0.05; q += 0.11) side ? M.box(k - 0.006, k + 0.006, top + 0.05, r, -q - 0.022, -q + 0.022, TOP | BOTTOM) : M.box(q - 0.022, q + 0.022, top + 0.05, r, -k - 0.006, -k + 0.006, TOP | BOTTOM); };
  M.use(LAYER.POWDER, FENCE); bars(0, 0, fs, false); bars(wide, 0, fn, false); bars(0, 0, wide, true);
  for (const h of [top + 0.04, r]) { M.box(0, fs, h, h + 0.014, -0.024, 0.024, 0).box(-0.024, 0.024, h, h + 0.014, -wide, 0, 0); if (fn) M.box(0, fn, h, h + 0.014, -wide - 0.024, -wide + 0.024, 0); }
  for (const [s, n] of [[0, 0], [fs, 0], [0, wide], [fn, wide]].slice(0, fn ? 4 : 3)) M.box(s - 0.045, s + 0.045, top, r + 0.02, -n - 0.045, -n + 0.045, BOTTOM);
  for (const n of [N0 + 0.09, N1 - 0.09]) { // handrails down both walls
    const at = (s, h) => [...onStair(s, n), h + z0], k = rise / run, down = 1.06 - rise * count; M.use(LAYER.POWDER, '#4a4e52').tube([at(W1 + 0.3, 1.06), at(W1, 1.06), at(W1 - run * count, down), ...(half ? [at(W0 + 0.4, down)] : [])], 0.022, 6);
    for (let s = W1; s > 1; s -= 1.35) { const q = onStair(s, n), h = z0 + PAVE - Math.min(k * (W1 - s), rise * count); M.cyl(q[0], q[1], h - 0.1, h + 1.08, 0.015, 0.015, 6, { top: false }); }
  }
  for (const [s, n] of S.posts) { F(); if (n < 0 || n > N1) M.use(LAYER.STONE, '#c6cacc').box(s - 0.21, s + 0.21, -0.08, top, -n - 0.21, -n + 0.21, BOTTOM); post(M, s, -n, high); }
  if (roof) canopyRoof(C, M, roof);
  C.addBlocker(ccw([onStair(-out, -0.2), onStair(ks, -0.2), onStair(ks, N1 + 0.35), onStair(-out, N1 + 0.35)]), 0, C.walkBlockers, [], { top: r + z0 });
  const [px, py] = onStair(...S.posts.at(-1)); C.addBlocker(ellipse(px, py, 0.2, 0.2, 0, 6), 0, C.walkBlockers, [], { top: 3 });
  const b = bbox(clear); C.noTrees.insertBox(b.minX, b.minY, b.maxX, b.maxY, { ring: clear });
}

/** Timber hut of the ducks: lapped boards, a gable at both ends, a roof of boards that reaches out. */
function hut(M, [x, y, w, l, deg, eaves, up]) {
  const a = deg * D2R, F = () => M.at(x, y, Math.cos(a), Math.sin(a), WL), h = w / 2, e = l / 2, wall = '#c3b2a8', dark = '#75625a';
  F().use(LAYER.TIMBER, wall).rect(-e, e, -0.1, eaves, h).quad([e, -0.1, -h], [-e, -0.1, -h], [-e, eaves, -h], [e, eaves, -h]);
  for (const [s, k] of [[e, 1], [-e, -1]]) { M.quad([s, -0.1, h * k], [s, -0.1, -h * k], [s, eaves, -h * k], [s, eaves, h * k]).quad([s, eaves, h * k], [s, eaves, -h * k], [s, eaves + up, 0], [s, eaves + up, 0]); }
  M.use(LAYER.TIMBER, dark); // shadow under every board
  for (let z = 0.04; z < eaves + up - 0.05; z += 0.128) { const q = z < eaves ? h : (h * (eaves + up - z)) / up; for (const [s, k] of [[e, 1], [-e, -1]]) M.quad([s + 0.004 * k, z, q * k], [s + 0.004 * k, z, -q * k], [s + 0.004 * k, z + 0.012, -q * k], [s + 0.004 * k, z + 0.012, q * k]); if (z < eaves) for (const k of [1, -1]) M.box(-e, e, z, z + 0.012, k > 0 ? h : -h - 0.004, k > 0 ? h + 0.004 : -h, k > 0 ? BACK : FRONT); }
  M.use(LAYER.POWDER, '#2f2622').box(-e - 0.006, -e, 0.62, 0.86, 0.1, 0.5, RIGHT).box(-0.3, 0.12, 0.05, 0.5, h, h + 0.006, BACK);
  for (const s of [-e, e]) for (const t of [-h, h]) M.use(LAYER.TIMBER, dark).box(s - 0.045, s + 0.045, -0.5, eaves, t - 0.045, t + 0.045, BOTTOM | TOP);
  const o = 0.16, k = up / h, z = eaves - k * o; for (const g of [1, -1]) { const p = [-e - o, z, (h + o) * g], q = [e + o, z, (h + o) * g], c = [e + o, eaves + up, 0], d = [-e - o, eaves + up, 0], T = (v) => [v[0], v[1] + 0.07, v[2]]; M.use(LAYER.TIMBER, '#7d5d50'); if (g > 0) M.quad(T(p), T(q), T(c), T(d)); else M.quad(T(q), T(p), T(d), T(c)); M.use(LAYER.TIMBER, '#5d4035'); if (g > 0) M.quad(q, p, d, c).quad(p, q, T(q), T(p)); else M.quad(p, q, c, d).quad(q, p, T(p), T(q)); }
  for (const [s, g] of [[e + o, 1], [-e - o, -1]]) for (const m of [1, -1]) { const p = [s, z, (h + o) * m], d = [s, eaves + up, 0], T = (v) => [v[0], v[1] + 0.07, v[2]]; if (g * m > 0) M.quad(p, d, T(d), T(p)); else M.quad(d, p, T(p), T(d)); }
}

export function buildLakeside(C, P) {
  const M = P.M, K = LAKE.kerb;
  // ---- lawn along the path, its lids and kerb
  flushLawn(M, ccw(LAKE.lawn), '#86834a');
  const lids = { lid: '#a3a7ab', slot: '#2c2e30', rim: null, h: PAVE + 0.012, slots: [-0.2, -0.1, 0, 0.1, 0.2], joint: '#5c5f62', half: 0.1 };
  LAKE.lids.forEach((l, i) => drain(M, shift(i ? spline(l, { step: 0.6 }) : l, i < 2 ? 0.2 : 0), lids));
  for (const [a, b, h, layer, tone] of [[0, K.concrete + 1, K.top[0], LAYER.SPRAY, '#b2afa9'], [K.concrete, 99, K.top[1], LAYER.WORN, '#9c9fa1']]) {
    const w = spline(K.west.slice(a, b), { step: 0.5 }), e = spline(K.east.slice(a, b), { step: 0.5 }), n = Math.round(pathLength(w) / 0.5), W = resample(w, n), E = resample(e, n);
    strip(M.use(layer, tone), W, E, h); M.use(layer, tone).sweep(facing(E, [E[1][0] + 5, E[1][1]]), [[0, -0.75], [0, h]]).sweep(facing(W, [W[1][0] - 5, W[1][1]]), [[0, -0.05], [0, h]]);
    if (!a) { M.use(LAYER.STUCCO, '#7f7d79'); for (let i = 1; i < n; i += 2) joint(M, W[i], E[i], h + 0.004, h + 0.004); }
  }
  // ---- quays, timber steps, planters
  const level = LAKE.quays.map((q) => quay(M, q));
  { const edge = spline(LAKE.steps.edge, { step: 0.5 }), part = (a, b) => edge.filter((p) => p[1] < a + 0.26 && p[1] > b - 0.26), tiers = LAKE.steps.tiers, [y0, y1] = LAKE.steps.flight;
    const tier = (p, t0, t1, h, foot) => M.use(LAYER.TIMBER, '#4a3833').sweep(p, [[t1, foot], [t1, h - 0.045], [t0, h - 0.045], [t0, foot]], { caps: true }).use(LAYER.TIMBER, '#8f7a72').sweep(p, [[t1, h - 0.045], [t1 + 0.022, h - 0.045], [t1 + 0.022, h], [t0, h], [t0, h - 0.045]], { caps: true }).use(LAYER.TIMBER, '#3b2c28').sweep(p, [[t1 + 0.026, h - 0.044], [t1 + 0.026, h - 0.007]]); // riser, boards, their dark front
    tiers.forEach(([t, h, a, b], i) => tier(part(a, b), i ? tiers[i - 1][0] : -1, t, h, i < 2 ? tiers[i + 1][1] - 0.03 : WL - 0.3));
    for (const [i, [t, h]] of tiers.entries()) tier(part(y0, y1), t, t + (i < 2 ? (tiers[i + 1][0] - t) / 2 : 0.32), (h + (i < 2 ? tiers[i + 1][1] : WL)) / 2, i < 2 ? tiers[i + 1][1] - 0.03 : WL - 0.3);
  }
  for (const [i, [x, y, tone, plant]] of LAKE.planters.entries()) planter(C, M, x, y, level[i >> 1]([x, y]), tone, plant);
  // ---- bed of water plants behind a low kerb, dense as a meadow, the hut at its shore
  const land = SHELVES[0].slice(1, 18), { ground: [g0, g1], tall, shore } = LAKE.plants, bed = ccw([...land, ...shore.slice(1, -1).reverse()]), lie = (x, y) => { const a = near([x, y], land), b = near([x, y], shore); return g0 + ((g1 - g0) * a) / (a + b || 1); };
  M.use(LAYER.SHRUB, '#4e6230').cap(bed, [], lie);
  M.use(LAYER.SPRAY, '#b2afa9').sweep(facing(land.slice(0, 5), [-61, -48]), [[0, -0.75], [0, 0.05], [-0.18, 0.05], [-0.18, -0.05]], { caps: true });
  M.use(LAYER.SPRAY, '#b2afa9').sweep(facing(land.slice(4, 8), [-62, -52]), [[0, -0.75], [0, PAVE + 0.004], [-0.12, PAVE + 0.004]]);
  const [hx, hy] = LAKE.hut;
  for (const [x, y] of scatter(bed, 0.105, () => M.rand(), { gap: 0.2, margin: 0.12 })) {
    if (Math.abs(x - hx) < 1.05 && Math.abs(y - hy) < 1.15) continue;
    C.tufts.push([x, y, lie(x, y) - 0.02, 0.5 + 0.22 * M.rand(), 13, false, tall * (0.78 + 0.36 * M.rand()), null]);
  }
  hut(M, LAKE.hut);
  for (const f of STAIRS) garageStair(C, P, f);
  clippedMass(C, P, LAKE.shrubs[0], LAKE.shrubs[1], 0.35, 0.45);
  // ---- lawn west of the path
  const [fx, fy, fr] = LAKE.fins; M.use(LAYER.POWDER, '#c3c9cd');
  for (let i = 0, n = 2 * Math.round((Math.PI * 2 * fr) / 0.22); i < n; i++) { // tall and short ones in turn, their tops in slow waves
    const a = (i / n) * Math.PI * 2, tallOne = i % 2 === 0, r = tallOne ? fr : fr - 0.1, h = tallOne ? 2.32 + 0.12 * Math.sin(a * 2 + 0.6) : 1.42 + 0.28 * Math.sin(a * 3 + 1);
    M.at(fx + r * Math.cos(a), fy + r * Math.sin(a), -Math.sin(a), Math.cos(a), 0).box(-0.05, 0.05, 0, h, -0.018, 0.018, BOTTOM);
  }
  C.addBlocker(ellipse(fx, fy, fr + 0.05, fr + 0.05, 0, 16), 0, C.walkBlockers, [], { top: 2 });
  clippedMass(C, P, LAKE.leafy, 0.46, 0.5, 0, true); // broad-leaved shrubs, clipped knee-high
  for (const [x, y] of LAKE.ginger) C.tufts.push([x, y, 0, 0.8 + 0.25 * M.rand(), 12, false, 0.95 + 0.3 * M.rand(), null]);
  for (const [x, y, h] of LAKE.lamps) { M.use(LAYER.POWDER, '#24272a').cyl(x, y, 0, h - 0.07, 0.032, 0.032, 10).cyl(x, y, h - 0.07, h, 0.05, 0.05, 12, { bottom: true }); C.lampSpots.push({ x, y, h: h - 0.06, r: 2.4, color: '#ffe0b4', power: 0.35 }); }
  // ---- trees of the film, with bark round their feet, props, a wrapped trunk
  for (const r of LAKE.clear) { const X = r.map((p) => p[0]), Y = r.map((p) => p[1]); C.noTrees.insertBox(Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y), { ring: ccw(r) }); }
  for (const [x, y, h, r, kind, bark, props, cloth] of LAKE.trees) {
    C.deckTrees.push([x, y, h, r, kind, null, null]);
    if (bark) { const e = ellipse(x, y, 0.56, 0.56, 0, 20); M.use(LAYER.SOIL, '#54423a').cap(e, [], 0.035).use(LAYER.POWDER, '#1f6b4c').sweep(e, [[0.012, 0], [0.012, 0.055], [-0.012, 0.055], [-0.012, 0.03]], { closed: true, smooth: true }); for (let i = 0; i < 70; i++) { const q = M.rand() * 6.283, k = 0.51 * Math.sqrt(M.rand()), t = M.rand() * 3; M.at(x + k * Math.cos(q), y + k * Math.sin(q), Math.cos(t), Math.sin(t), 0.035).use(LAYER.WORN, ['#8b756a', '#6b564c', '#a08a7d'][i % 3], 0.3).box(-0.045, 0.045, 0, 0.022, -0.02, 0.02, BOTTOM); } }
    if (cloth) M.use(LAYER.FABRIC, '#2b5b66').cyl(x, y, 0.2, 1.78, 0.2, 0.185, 16, { top: false });
    if (props) for (let i = 0; i < 3; i++) { const a = 0.55 + i * 2.094, u = Math.cos(a), v = Math.sin(a); M.use(LAYER.GLOSS, '#1d8a5c').tube([[x + 1.85 * u, y + 1.85 * v, 0], [x + 0.2 * u, y + 0.2 * v, 2.35]], 0.03, 8); if (!i) M.cyl(x, y, 2.24, 2.32, 0.215, 0.215, 16, { top: false }); }
  }
  for (const [x, y] of LAKE.spots) { const a = M.rand() * 6; M.at(x, y, Math.cos(a), Math.sin(a), 0).use(LAYER.STUCCO, '#e3e1db').box(-0.09, 0.07, 0, 0.13, -0.06, 0.06, BOTTOM).use(LAYER.POWDER, '#3a3d40').box(-0.03, 0.05, 0.02, 0.1, 0.06, 0.064, BACK); }
}
