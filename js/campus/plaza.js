// Circular plaza in front of the administration building with the Red Bird sundial, and the palm forecourt of the main gate. The plaza is a hollow:
// terraces climb from its open side to the sculpture, a lawn and a promenade run round them, stairs and planted slopes lead up to the drive.
// Traced and measured on the reference: data/south-plan.js.
import * as THREE from 'three';
import { LAYER, BOTTOM, Face } from '../build/facade.js';
import { spline, ellipse, arc, resample, scatter, strip } from '../build/shape.js';
import { ccw } from './campus.js';
import { shrubs } from './site.js';
import { lawn } from './hub.js';
import { PLAZA as Q, PLAZA_RELIEF as R, RED_BIRD, PLAZA_BEDS, PLAZA_WALKS, PLAZA_SHRUBS, CASCADE, PLAZA_TREES, PLAZA_COVER, GATE_LAWN, GATE_PITS, GATE_TREES, GATE_GROVES, GATE_SHRUBS, GATE_THICKET } from '../data/south-plan.js';
import { ADMIN_FOOT } from '../data/yard-plan.js';
import { bbox } from '../geo-utils.js';
import { PLAZA_DRIVE, run } from '../data/boulevard-plan.js';
import { GROUND } from './tones.js';

const GREEN = GROUND.lush, RING = '#5c7139', LOW = ['#4c5f34', '#5d6a3c', '#3d5130'].map((c) => new THREE.Color(c)), RED_LEAF = new THREE.Color('#8a4238');
const PALE = '#d2d3d0', EDGE = '#d6d6d0', DRIVE = '#adafb1', ROAD = 0.045, UNDER = -0.95, D2R = Math.PI / 180;
/** The disc the traced plan replaces in the automatic classification, and what is left out of the ground for the hollow. */
export const PLAZA_ZONE = ellipse(Q.x, Q.y, 36, 36, 0, 40), PLAZA_HOLE = ellipse(Q.x, Q.y, 29.5, 29.5, 0, 48);

// ------------------------------------------------------------------ levels
const turn = (a) => ((a % 360) + 360) % 360, within = (a, a0, a1) => turn(a - a0) < a1 - a0, at = (r, a) => [Q.x + Math.cos(a * D2R) * r, Q.y + Math.sin(a * D2R) * r];
const table = (L, x) => { let i = 1; while (i < L.length - 1 && (x - L[i][0]) * (L[1][0] - L[0][0]) > 0) i++; const [p, u] = L[i - 1], [q, v] = L[i], f = Math.min(1, Math.max(0, (x - p) / (q - p))); return u + (v - u) * f; };
const promenade = (a) => table(R.walk, turn(a)), sideAt = (a) => R.side.find(([a0, a1]) => within(a, a0, a1)) || R.side[0];
/** Level of what lies between the promenade and the drive: stairs, or a slope. */
function sideLevel(r, a) {
  const [, , r0, r1, n, foot] = sideAt(a), low = foot ?? promenade(a);
  if (!n) return low + (ROAD - low) * Math.min(1, Math.max(0, (r - r0) / (Q.edge - 0.3 - r0)));
  return r < r0 ? low : low + ((ROAD - low) * Math.min(n, 1 + Math.floor(((r - r0) / (r1 - r0)) * (n - 1) + 1e-6))) / n;
}
/** Height of the plaza's surface at a place on the map, null outside of it. */
export function plazaFloor(x, y) {
  const r = Math.hypot(x - Q.x, y - Q.y), a = Math.atan2(y - Q.y, x - Q.x) / D2R; if (r >= Q.edge) return null;
  if (r < Q.disc) { if (r < R.rings[0][1]) return R.rings[0][2]; const k = R.rings.find((q) => r < q[1]), s = [k, ...(k === R.rings[4] ? R.steps.map(([a0, a1, h]) => [0, 0, h, a0, a1]) : [])].find((q) => within(a, q[3], q[4])); return s ? s[2] : R.floor; }
  if (r < Q.rim) return [...R.lawn, ...R.paths].find((q) => within(a, q[0], q[1]))?.[2] ?? R.floor;
  return r < sideAt(a)[2] ? (sideAt(a)[5] !== undefined && r > Q.hedge[0] ? sideAt(a)[5] : promenade(a)) : sideLevel(r, a);
}
const slopeIn = (x, y) => { const r = Math.hypot(x - Q.x, y - Q.y), a = Math.atan2(y - Q.y, x - Q.x) / D2R; return r < Q.edge ? sideLevel(r, a) : ROAD; };

// ------------------------------------------------------------------ pieces between two radii and two angles
const V = (r, a, h) => { const [x, y] = at(r, a); return [x, h, -y]; }, parts = (r, a0, a1, step = 1.1) => Math.max(1, Math.ceil(((a1 - a0) * D2R * r) / step));
/** Floor; h: height, or a function of radius and angle; the radii may be functions of the angle. */
function floor(M, r0, r1, a0, a1, h, rows = 1) {
  const g = (r) => (typeof r === 'function' ? r : () => r), lo = g(r0), hi = g(r1), wide = hi(a0), n = parts(wide, a0, a1), f = typeof h === 'function' ? h : () => h, on = (a, j) => lo(a) + ((hi(a) - lo(a)) * j) / rows; M.at(0, 0, 1, 0, 0);
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n, u = a * D2R * wide, v = b * D2R * wide, [p, P, q, Q1] = [on(a, j), on(b, j), on(a, j + 1), on(b, j + 1)];
    M.quad(V(q, a, f(q, a)), V(Q1, b, f(Q1, b)), V(P, b, f(P, b)), V(p, a, f(p, a)), [[u, -q], [v, -Q1], [v, -P], [u, -p]]);
  }
  return M;
}
/** Upright face along the arc, seen from outside or from the centre. */
function face(M, r, a0, a1, h0, h1, inward = false) {
  const n = parts(r, a0, a1), g = (h) => (typeof h === 'function' ? h : () => h), lo = g(h0), hi = g(h1); M.at(0, 0, 1, 0, 0);
  for (let i = 0; i < n; i++) { let a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n; const u = a * D2R * r, v = b * D2R * r; if (inward) [a, b] = [b, a]; M.quad(V(r, a, lo(a)), V(r, b, lo(b)), V(r, b, hi(b)), V(r, a, hi(a)), [[u, lo(a)], [v, lo(b)], [v, hi(b)], [u, hi(a)]]); }
  return M;
}
/** Upright face along a radius, seen from where the angles are smaller (side -1) or larger (1). */
function end(M, a, r0, r1, h0, h1, side) { M.at(0, 0, 1, 0, 0); if (side > 0) [r0, r1] = [r1, r0]; const l = Math.abs(r1 - r0); return M.quad(V(r0, a, h0), V(r1, a, h0), V(r1, a, h1), V(r0, a, h1), [[0, h0], [l, h0], [l, h1], [0, h1]]); }
/** Band along a line on sloping ground; `prof`: [offset to the right, height over the ground], from the right-hand foot over the top. */
function band(M, line, prof, h, closed = false) {
  const n = line.length, m = closed ? n : n - 1, P = line.map((p, i) => {
    const a = line[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = line[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), s = lu ? [u[1] / lu, -u[0] / lu] : [v[1] / lv, -v[0] / lv], t = lv ? [v[1] / lv, -v[0] / lv] : s, k = 1 / Math.max(0.5, 1 + s[0] * t[0] + s[1] * t[1]);
    const o = [(s[0] + t[0]) * k, (s[1] + t[1]) * k], z = h(p[0], p[1]); return prof.map(([w, d]) => [p[0] + o[0] * w, z + d, -(p[1] + o[1] * w)]);
  }); M.at(0, 0, 1, 0, 0);
  for (let i = 0, s = 0; i < m; i++) { const p = P[i], q = P[(i + 1) % n], l = Math.hypot(q[0][0] - p[0][0], q[0][2] - p[0][2]); let w = 0; for (let k = 1; k < prof.length; k++) { const d = Math.hypot(prof[k][0] - prof[k - 1][0], prof[k][1] - prof[k - 1][1]); M.quad(p[k - 1], q[k - 1], q[k], p[k], [[s, w], [s + l, w], [s + l, w + d], [s, w + d]]); w += d; } s += l; }
  return M;
}
const sector = (r0, r1, a0, a1) => [...arc(Q.x, Q.y, r1, a0, a1, 1.1), ...(r0 ? arc(Q.x, Q.y, r0, a1, a0, 1.1) : [])];

export function buildPlaza(C) {
  const P = C.part('', 'plaza'), M = P.M; P.group = 'ground';
  const A = (r, a0, a1) => arc(Q.x, Q.y, r, a0, a1, 1.1), full = (r, n = 90) => ellipse(Q.x, Q.y, r, r, 0, n);
  const stop = (ring, top, wet = false) => C.addBlocker(ccw(ring), 0, C.walkBlockers, [], { top, wet });
  C.interiors.push({ key: 'plaza', contains: (x, y) => plazaFloor(x, y) !== null, floorAt: plazaFloor, land: plazaFloor });

  // ---- the disc: terraces round the sculpture, each a hand lower than the one inside it, and the open sector
  for (const [i, [r0, r1, h, a0, a1]] of [...R.rings, ...R.steps.map(([a, b, h]) => [R.rings[4][0], Q.disc, h, a, b])].entries()) {
    const slabs = i === 3, whole = a1 - a0 >= 360;
    floor(M.use(slabs ? LAYER.STONE : LAYER.SETTS, slabs ? '#c6c8c8' : GROUND.setts), r0, r1 - 0.2, a0, a1, h);
    floor(M.use(LAYER.STONE, PALE), r1 - 0.2, r1, a0, a1, h + 0.002); face(M, r1, a0, a1, UNDER, h + 0.002);
    if (!whole) { end(M, a0, r0, r1, UNDER, h, -1); end(M, a1, r0, r1, UNDER, h, 1); }
    if (h > 0) stop(whole ? full(r1, 60) : sector(r0, r1, a0, a1), h); else stop(sector(r0, r1, a0, a1), h);
  }
  M.use(LAYER.SETTS, GROUND.setts);
  for (const [r0, r1, a0, a1] of [[R.rings[0][1], R.rings[1][1], R.rings[1][4], R.rings[1][3] + 360], [R.rings[2][0], R.rings[2][1], R.rings[2][4], R.rings[2][3] + 360], [R.rings[3][0], R.rings[3][1], R.rings[3][4], R.rings[3][3] + 360], [R.rings[4][0], Q.disc, R.steps[1][1], R.steps[3][0] + 360]]) floor(M, r0, r1, a0, a1, R.floor);

  // ---- the lawn round it, once a ring of water: a rim of pale stone, low walls where it comes down, and three paths across
  for (const [a0, a1, h] of R.lawn) {
    lawn(M, ccw(sector(Q.disc, Q.lawn, a0, a1)), h - 0.06, { tone: RING, kerb: 0 });
    M.use(LAYER.STONE, '#c3c5c1'); floor(M, Q.lawn, Q.rim, a0, a1, h + 0.1); face(M, Q.lawn, a0, a1, h - 0.02, h + 0.1, true); face(M, Q.rim, a0, a1, UNDER, h + 0.1);
    stop(sector(Q.disc, Q.rim, a0, a1), h + 0.1);
  }
  for (const a of R.weirs) { const [x, y] = at(Q.disc, a), top = Math.max(...R.lawn.filter((q) => within(a + 0.5, q[0], q[1]) || within(a - 0.5, q[0], q[1])).map((q) => q[2])); M.use(LAYER.STONE, '#c3c5c3').at(x, y, Math.cos(a * D2R), Math.sin(a * D2R), 0).box(0, Q.rim - Q.disc, UNDER, top + 0.101, -0.13, 0.13, BOTTOM); }
  for (const [a0, a1, h] of R.paths) { floor(M.use(LAYER.SETTS, GROUND.setts), Q.disc, Q.rim, a0, a1, h, 2); M.use(LAYER.STONE, PALE); face(M, Q.rim, a0, a1, UNDER, h); for (const [a, s] of [[a0, -1], [a1, 1]]) { const w = (0.14 / 15.5 / D2R) * s, f = Math.max(...R.lawn.map((q) => (Math.abs(turn(q[s < 0 ? 1 : 0]) - turn(a)) < 0.2 ? q[2] : -9))) + 0.1; floor(M, Q.disc, Q.rim, Math.min(a, a + w), Math.max(a, a + w), Math.max(h, f) + 0.004); end(M, a + w, Q.disc, Q.rim, UNDER, Math.max(h, f) + 0.004, s); end(M, a, Q.disc, Q.rim, UNDER, Math.max(h, f) + 0.004, -s); } }

  // ---- the promenade, rising from the open side to the north-east, and what leads up from it to the drive
  for (const [a0, a1, r0, r1, n, foot] of R.side) {
    floor(M.use(LAYER.SETTS, DRIVE), Q.rim, foot === undefined ? r0 : Q.hedge[0], a0, a1, (r, a) => promenade(a), 2);
    if (!n && within(CASCADE.a[0], a0, a1)) { // round the basin
      const [b0, b1] = CASCADE.a, [q0, q1] = CASCADE.r, chord = (r) => (a) => (r * Math.cos(((b1 - b0) / 2) * D2R)) / Math.cos((a - (b0 + b1) / 2) * D2R); M.use(LAYER.SETTS, DRIVE);
      floor(M, r0, Q.edge, a0, b0, sideLevel, 3); floor(M, r0, Q.edge, b1, a1, sideLevel, 3); floor(M, r0, chord(q0), b0, b1, sideLevel); floor(M, chord(q1), Q.edge, b0, b1, sideLevel); continue;
    }
    if (!n) { floor(M.use(LAYER.SETTS, DRIVE), r0, Q.edge, a0, a1, sideLevel, 3); continue; }
    const w = (r1 - r0) / (n - 1), up = (k) => (r, a) => { const l = foot ?? promenade(a); return l + ((ROAD - l) * k) / n; };
    if (foot !== undefined) { floor(M, Q.hedge[0], r0, a0, a1, foot); for (const [a, s] of [[a0, -1], [a1, 1]]) end(M.use(LAYER.STONE, PALE), a, Q.hedge[0], r0, UNDER, foot, s); }
    for (let k = 1; k <= n; k++) {
      const r = r0 + w * (k - 1), out = k === n ? Q.edge : r + w; if (out - r < 0.02) continue;
      face(M.use(LAYER.STONE, PALE), r, a0, a1, (a) => up(k - 1)(r, a) - 0.02, (a) => up(k)(r, a), true); floor(M, r, Math.min(out, r + 0.3), a0, a1, up(k));
      if (out > r + 0.3) floor(M.use(LAYER.SETTS, DRIVE), r + 0.3, out, a0, a1, up(k));
    }
    for (const [a, s] of [[a0, 1], [a1, -1]]) { // low walls beside the stairs, rising with them
      const l = foot ?? promenade(a), F = M.use(LAYER.STONE, PALE).at(...at(r0 - 0.35, a), Math.cos(a * D2R), Math.sin(a * D2R), 0), L = Math.min(r1 + 0.35, Q.edge) - r0 + 0.35, h0 = l + 0.14, h1 = ROAD + 0.12, t = [-0.13, 0.13];
      F.quad([0, h0, t[1]], [L, h1, t[1]], [L, h1, t[0]], [0, h0, t[0]]).quad([0, l - 0.05, t[1]], [L, l - 0.05, t[1]], [L, h1, t[1]], [0, h0, t[1]]).quad([L, l - 0.05, t[0]], [0, l - 0.05, t[0]], [0, h0, t[0]], [L, h1, t[0]]).quad([0, l - 0.05, t[0]], [0, l - 0.05, t[1]], [0, h0, t[1]], [0, h0, t[0]]).quad([L, 0, t[1]], [L, 0, t[0]], [L, h1, t[0]], [L, h1, t[1]]);
    }
  }
  { // clipped hedge along the south-western side, on a bed of its own
    const [r0, r1, h, a0, a1] = Q.hedge, r = ccw(sector(r0, r1, a0 + 0.3, a1 - 0.3));
    M.use(LAYER.SHRUB, '#4b6a33').cap(r, [], h).sweep(r, [[0, UNDER], [0.05, 0.1], [0.04, h - 0.12], [0, h]], { closed: true });
    M.use(LAYER.CONCRETE, '#cfd0cc'); face(M, r0 - 0.06, a0, a1, UNDER, R.floor + 0.14, true); floor(M, r0 - 0.06, r0 + 0.2, a0, a1, R.floor + 0.14);
    stop(r, h);
  }
  for (const [kind, tint, b, h] of PLAZA_BEDS) {
    const r = ccw(b), bare = kind === 'mulch', green = new THREE.Color(tint);
    band(M.use(LAYER.CONCRETE, EDGE), r, [[0.16, -0.12], [0.16, 0.07], [0, 0.07], [0, 0.02]], slopeIn, true);
    if (kind === 'block') { M.use(LAYER.SHRUB, tint).cap(r, [], h).sweep(r, [[-0.06, 0], [0.02, 0.15], [0, h - 0.1], [-0.05, h]], { closed: true }); stop(r, h); continue; }
    const fine = spline(r, { closed: true, step: 1, straight: 1e9 }), top = (x, y) => slopeIn(x, y) + 0.055; // points along the straight edges, so that they follow the slope
    M.use(bare ? LAYER.SOIL : LAYER.GRASS, tint).terrain(fine, 0.9, top); if (!bare) M.onLawn?.(r, []);
    for (const [x, y] of scatter(r, bare ? 1.1 : 6, () => M.rand(), { gap: 0.7, margin: 0.4 })) { const q = M.rand(); C.tufts.push([x, y, top(x, y) - 0.02, 0.26 + 0.34 * q, M.rand() < 0.4 ? 3 : 2, false, 0.2 + 0.3 * q, bare ? LOW[Math.floor(M.rand() * 3)] : green]); }
  }
  { const hill = Object.create(C); hill.landAt = slopeIn; for (const [tint, h, o] of PLAZA_SHRUBS) shrubs(hill, M, o, h, new THREE.Color(tint), () => M.rand(), 1); }
  for (const w of PLAZA_WALKS) { const l = spline(w, { step: 0.8 }); band(M.use(LAYER.PAVERS, '#cfc7b2'), l, [[0.65, 0], [0.65, 0.09], [-0.65, 0.09], [-0.65, 0]], slopeIn); }
  for (const [x, y, q] of PLAZA_COVER) for (let i = 0, n = Math.round(9 * q); i < n; i++) { const d = q * Math.sqrt((i + 0.4) / n), a = i * 2.4; C.tufts.push([x + d * Math.cos(a), y + d * Math.sin(a), 0.08, 0.34, 2, false, 0.3, RED_LEAF]); }
  { // every tree here was traced one by one
    const free = (r) => { const b = bbox(r); C.noTrees.insertBox(b.minX, b.minY, b.maxX, b.maxY, { ring: r }); };
    free(ellipse(Q.x, Q.y, 33, 33, 0, 40)); [...ADMIN_FOOT, ...GATE_GROVES, ...GATE_SHRUBS.map((q) => q[2])].forEach((r) => free(ccw(r)));
    for (const [x, y, h, r, kind, tint] of [...PLAZA_TREES, ...GATE_TREES]) C.deckTrees.push([x, y, h, r, kind, plazaFloor(x, y), new THREE.Color(tint)]);
  }
  for (const [tint, h, o] of GATE_SHRUBS) shrubs(C, M, o, h, new THREE.Color(tint), () => M.rand(), 2.2);
  shrubs(C, M, GATE_THICKET.low[1], 0.42, new THREE.Color(GATE_THICKET.low[0]), () => M.rand(), 1.2);
  for (const [x, y, a, b, h, tint] of GATE_THICKET.masses) shrubs(C, M, ellipse(x, y, a, b, 0, 16), h, new THREE.Color(tint), () => M.rand(), 1.4);
  { // stepped basin of dark stone, its rim level with the paving
    const { a: [b0, b1], r: [q0, q1], floors, at: f } = CASCADE, ring = [at(q1, b1), at(q1, b0), at(q0, b0), at(q0, b1)], [p, q, u, v] = ring, on = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], r = ccw(ring), fine = r.flatMap((c, i) => [0, 0.25, 0.5, 0.75].map((k) => on(c, r[(i + 1) % 4], k)));
    band(M.use(LAYER.STONE, '#c4c6c3'), fine, [[0.2, -0.1], [0.2, 0.03], [0, 0.03]], slopeIn, true); band(M.use(LAYER.STONE, '#474c4d'), fine, [[0, 0.03], [0, -0.55]], slopeIn, true);
    floors.forEach((h, i) => {
      const a = on(p, v, f[i]), b = on(q, u, f[i]), c = on(q, u, f[i + 1]), d = on(p, v, f[i + 1]); M.use(LAYER.STONE, '#3e4344').cap(ccw([a, b, c, d]), [], h);
      if (i) { const F = Face.between(P, a, b); F.M.use(LAYER.STONE, '#a9adaa').box(0, F.len, h - 0.02, floors[i - 1] + 0.045, -0.06, 0.06, BOTTOM); }
    });
    stop(r, 0.1, true);
  }
  lawn(M, ccw([...A(39.2, -30, 13), ...A(37, 13, -30)]), 0, { tone: '#64773f', kerb: 0.14, rise: 0.1 }); // strip with the row of trees on the eastern side

  { // walkway, the drive round it and the one from the main gate: granite setts, up to a white kerb line
    const out = 34; M.use(LAYER.SETTS, DRIVE); // polar strips inside, so that the courses run round the centre
    floor(M, Q.edge, out, 0, 360, ROAD, 4);
    M.cap(ccw(PLAZA_DRIVE), [full(out - 0.05).reverse()], 0.043, { ang: -1.05 });
    const line = (l, w, h, tone) => M.use(LAYER.STONE, tone).sweep(l, [[w / 2, h], [-w / 2, h]], { smooth: true });
    line(full(Q.outer).concat([full(Q.outer)[0]]), 0.16, 0.05, '#8d8f90');
    // the kerb line, open where the streets and the gate run in
    const o = ccw(PLAZA_DRIVE), open = [[-151, -156, 9], [-71, -204, 9], [-155, -251.5, 7.8]], gone = o.map(([x, y]) => open.some(([a, b, r]) => Math.hypot(x - a, y - b) < r));
    for (let i = 0; i < o.length; i++) if (gone[i] && !gone[(i + 1) % o.length]) { const l = []; for (let k = i; ; k++) { l.push(o[k % o.length]); if (k > i && gone[k % o.length]) break; } M.use(LAYER.STONE, '#e9eaea').sweep(spline(l, { step: 1.2, straight: 14 }), [[0.13, -0.05], [0.13, 0.075], [-0.13, 0.075], [-0.13, 0.04]], { smooth: true, caps: true }); }
    // light bands where it passes into the two streets
    for (const [k, s, t0, t1, w] of [['G35', 8.3, -0.9, 9.4, 0.7], ['G68', 141.6, 1.4, 9.7, 1.5]]) { const F = Face.between(P, ...run(k, [[s, t0], [s, t1]], 99)); F.M.use(LAYER.STONE, '#cfcfcc').box(0, F.len, -0.03, 0.05, -w / 2, w / 2, BOTTOM); }
    // crossings of white stone: middle, direction and length of the bars, extent across them
    for (const [x, y, deg, l, w] of [[-136.7, -149, 97, 2.5, 4.8], [-145.8, -158.8, -27, 4.2, 8.6], [-137.5, -171.2, 98, 2, 4.2], [-127.8, -202.2, 60, 2.1, 14.2], [-96, -196.4, 8, 2.4, 4.2], [-78.1, -184, 48, 2.6, 5], [-81.2, -198.5, -29, 4.2, 9.8], [-88.5, -133.3, -29, 2.4, 5]]) {
      const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180), m = Math.round(w / 0.95), F = M.at(x, y, c, s, 0).use(LAYER.STONE, '#ecece8');
      for (let i = 0; i < m; i++) { const t = ((i + 0.5) / m - 0.5) * w; F.quad([-l / 2, 0.056, t + 0.24], [l / 2, 0.056, t + 0.24], [l / 2, 0.056, t - 0.24], [-l / 2, 0.056, t - 0.24]); }
    }
    C.paved.push({ ring: ccw(PLAZA_DRIVE), holes: [] });
  }
  redBird(C);
  forecourt(C, P);
  { // small lights on the outermost terrace
    const [r, a0, da, n] = R.posts; for (let i = 0; i < n; i++) { const [x, y] = at(r, a0 + da * i), z = plazaFloor(x, y); M.use(LAYER.POWDER, '#3f4548').cyl(x, y, z, z + 0.6, 0.06, 0.06, 8); C.lampSpots.push({ x, y, h: z + 0.62, r: 4, color: '#ffe0b0', power: 0.7 }); stop(ellipse(x, y, 0.09, 0.09, 0, 8), z + 0.6); }
  }
}

/**
 * Red Bird: two crossed crescents of red steel. The one in the north-south plane runs out into a tall S-shaped blade, the other, which leans to
 * the south, spreads like a pair of wings; both are full in the middle and sharp along their edges.
 */
function redBird(C) {
  const key = 'REDBIRD', P = C.part(key), M = P.M, { x, y } = Q, z = R.rings[0][2], RED = '#c21f39', { tall: T, wide: W } = RED_BIRD, N = 72;
  M.use(LAYER.STONE, '#dfe0de').sweep(ellipse(x, y, Q.basin, Q.basin, 0, 64), [[0.2, z - 0.1], [0.2, z + 0.05], [-0.02, z + 0.05], [-0.02, z - 0.3]], { closed: true, smooth: true });
  M.use(LAYER.GRAVEL, '#4a4c49').cap(ellipse(x, y, Q.basin, Q.basin, 0, 44), [], z - 0.08);
  M.use(LAYER.STONE, '#c9cac8').cyl(x, y, z - 0.1, z + 0.09, 1.6, 1.57, 44);
  /** Crescent between two edge lines; `half`: half its thickness where the middle of it is [out, height], `to`: point of its plane and thickness -> map. */
  const crescent = (outer, inner, half, to) => {
    const O = resample(spline(outer, { step: 0.04, straight: 99 }), N), I = resample(spline(inner, { step: 0.04, straight: 99 }), N);
    M.use(LAYER.POWDER, RED).grid(24, N, (u, v) => {
      const i = Math.round(v * N), a = u * Math.PI * 2, f = 0.5 - 0.5 * Math.cos(a), s = O[i][0] + (I[i][0] - O[i][0]) * f, h = O[i][1] + (I[i][1] - O[i][1]) * f;
      return to(s, h, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 1.1 * half((O[i][0] + I[i][0]) / 2, (O[i][1] + I[i][1]) / 2));
    }, {});
  };
  crescent(T.outer, T.inner, (n, h) => (n < -0.3 && h < 3 ? table(T.wing, n) : table(T.upper, h)), (n, h, k) => [x + T.east - T.turn * n + k, y + n, h]);
  const lean = Math.atan(W.lean), both = (l) => [...l, ...l.slice(0, -1).reverse().map(([e, h]) => [-e, h])];
  crescent(both(W.outer), both(W.inner), (e, h) => table(W.thick, h) * Math.cos(lean), (e, h, k) => [x + W.east + e, y + W.north + W.lean * (W.at - h) + k * Math.cos(lean), h + k * Math.sin(lean)]);
  C.lampSpots.push({ x, y, h: 1.2, r: 8, color: '#ffd9c0', power: 1.6 });
  C.solid(key, ellipse(x, y, 2.95, 2.95, 0, 20), 0, 1.4, { sky: false });
  C.solid(key, ccw([[x - 2.2, y - 3], [x + 2.2, y - 3], [x + 2.2, y + 1.5], [x - 2.2, y + 1.5]]), 1.4, 9.2, { walk: false, sky: false });
  C.addFootprint(key, ellipse(x, y, Q.disc, Q.disc, 0, 48));
  C.anchors.set(key, { x, y, h: 13 });
}

/** Between the main gate and the plaza: the lawn at the gate and the planted pits of the palms. */
function forecourt(C, P) {
  const M = P.M;
  lawn(M, ccw(GATE_LAWN), 0, { tone: GREEN, kerb: 0.2, rise: 0.16 });
  const { at: o, along: [ux, uy], rows, first, step, long, from, to, tint, h } = GATE_PITS, p = (s, t) => [o[0] + ux * s - uy * t, o[1] + uy * s + ux * t];
  for (const [t0, t1] of rows) for (let k = from; k <= to; k++) {
    const s = first + step * k, r = ccw([p(s, t0), p(s + long, t0), p(s + long, t1), p(s, t1)]);
    M.use(LAYER.CONCRETE, EDGE).sweep(r, [[0.14, 0], [0.14, 0.1], [0, 0.1]], { closed: true }).use(LAYER.SHRUB, tint).cap(r, [], h).sweep(r, [[0, 0.05], [0.03, 0.14], [0, h - 0.05], [-0.04, h]], { closed: true });
    C.addGrass(r); C.addBlocker(r, 0, C.walkBlockers, [], { top: h });
  }
}
