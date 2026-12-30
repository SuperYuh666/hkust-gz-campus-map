// The street 内八路 between the residences: pale granite laid in rows, cycle lanes flush with it, drainage slots, parking
// bays, clipped hedges; café tables, long seats and small canopies in the courts beside it. Plan: data/court-plan.js.
// The areas, paths, lawns and crossings of the same plan are drawn by yards.js.
import { Color } from 'three';
import { LAYER, TOP, BOTTOM, Face, along, hedge } from '../build/facade.js';
import { spline, shift, ellipse, strip } from '../build/shape.js';
import { ccw } from './campus.js';
import { H, ribbon } from './ground.js';
import { lawn } from './hub.js';
import { boulder, shrubs } from './site.js';
import { STREET, HEDGES, TABLES, SEATS, KERBS, CLIPPED, CANOPIES, RED, STONES, TREES, STRAPS } from '../data/court-plan.js';
import { TURN } from '../data/dorm-plan.js';

const D2R = Math.PI / 180;
export const GRANITE_ROWS = '#dfdad5';
const GREY = '#b9b6b2', BEIGE = '#dfd6ce', LANE = '#b0c8c3', DARK = '#8b8682', SLOT = '#4f4a46', WHITE = '#e6e3dd';
const Z = 0.046; // top of the carriageway

/** Flat plate of length l and width w round a place, along (ux, uy). */
const plate = (M, x, y, ux, uy, l, w, h) => M.at(x, y, ux, uy, 0).quad([-l / 2, h, w / 2], [l / 2, h, w / 2], [l / 2, h, -w / 2], [-l / 2, h, -w / 2]);

export function buildStreet(C) {
  const P = C.part('', 'street'), M = P.M; P.group = 'ground';
  carriageway(C, M);
  lanes(M);
  for (const [w, h, tint, line] of HEDGES) hedge(C, P, spline(line, { step: 1.2 }), H.lawn - 0.02, h, -w / 2, w / 2, { color: tint, tufts: 0.9, size: 0.42, skipKerb: true });
  for (const [x, y] of CLIPPED) C.tufts.push([x, y, H.lawn - 0.05, 0.86 + 0.12 * M.rand(), 2, false, 1.3 + 0.15 * M.rand(), BALL]);
  for (const [x, y, h, r, kind, tint] of TREES) C.deckTrees.push([x, y, h, r, kind, null, new Color(tint)]);
  for (const [x, y, h] of STRAPS) C.tufts.push([x, y, H.lawn - 0.05, h * 0.95, 3, false, h, STRAP]);
  for (const l of KERBS) M.use(LAYER.STONE, WHITE).sweep(spline(l, { step: 1 }), [[0.11, H.base], [0.11, 0.3], [-0.11, 0.3], [-0.11, H.base]], { caps: true, smooth: true });
  for (const [x, y, r, h] of RED) shrubs(C, M, ellipse(x, y, r, r * 0.94, 0, 18), h, new Color('#5a3335'), () => M.rand(), 0.6, new Color(0.15, 0, 0.045));
  for (const [x, y, l, w, h, deg] of STONES) boulder(M.use(LAYER.STUCCO, '#d9d8d2', 0.05).at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), 0), l / 2, w / 2, h, 8);
  cafe(C, M);
  for (const [x, y, l, deg] of SEATS) { // long white seats lying across each other
    const c = Math.cos(deg * D2R), s = Math.sin(deg * D2R), F = M.at(x, y, c, s, 0);
    F.use(LAYER.POWDER, '#8f8c88').box(-l / 2 + 0.1, l / 2 - 0.1, 0, 0.1, -0.2, 0.2, TOP | BOTTOM).use(LAYER.STUCCO, '#eceae6', 0.03).box(-l / 2, l / 2, 0.1, 0.44, -0.28, 0.28, 0);
    C.addBlocker([[-l / 2, -0.28], [l / 2, -0.28], [l / 2, 0.28], [-l / 2, 0.28]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]), 0, C.walkBlockers, [], { top: 0.44 });
  }
  const Q = C.part('', 'canopies'); Q.group = 'buildings';
  for (const q of CANOPIES) canopy(C, Q, q);
}
const BALL = { isColor: true, r: 0.27, g: 0.39, b: 0.035 }, STRAP = new Color('#4d6338'); // the first yellow-green, linear

function carriageway(C, M) {
  M.use(LAYER.ROWS, GRANITE_ROWS);
  for (const [deg, ring] of STREET.road) M.cap(ccw(ring), [], Z, { ang: deg * D2R });
  M.cap(ccw(STREET.junction), [], Z + 0.002, { ang: -30.5 * D2R });
  const [x, y, r] = TURN, clear = (p, d) => STREET.zebras.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > d) && Math.hypot(x - p[0], y - p[1]) > 21;
  M.use(LAYER.STONE, DARK);
  for (const p of along(spline(STREET.axis, { step: 3, straight: 1e9 }), 6.3, { inset: 2 })) if (clear(p, 4.4)) plate(M, p[0], p[1], p[2], p[3], 2.9, 0.24, Z + 0.007);
  // parking bays: larger grey stones beyond a dark band, divided by dark bars; a strip of slabs up to the drain
  for (const line of STREET.bays) {
    const l = spline(line, { step: 2, straight: 1e9 }), far = shift(l, 2.2);
    M.use(LAYER.ROWS, GREY); strip(M, l, far, Z + 0.004);
    M.use(LAYER.SLABS, BEIGE); strip(M, far, shift(l, 3.45), Z + 0.004);
    M.use(LAYER.STONE, DARK); ribbon(M, l, 0.34, Z + 0.009);
    for (const p of along(l, 5.9, { inset: 1.4 })) plate(M, p[0] + p[3] * 1.15, p[1] - p[2] * 1.15, p[3], -p[2], 2, 0.17, Z + 0.009);
  }
  // island of the turning circle: lawn under one broad tree, three clipped bushes towards the south-east
  lawn(M, ellipse(x, y, r, r, 0, 60), 0.04, { tone: '#64783a', kerb: 0.24, rise: 0.2 });
  C.addBlocker(ellipse(x, y, r, r, 0, 24), 0, C.walkBlockers, [], { top: 0.5 });
  C.deckTrees.push([x + 0.5, y - 0.6, 11, 5.3, 'round', null, new Color('#46603a')]);
  for (const [dx, dy, size, h, tone] of [[4.2, -2.4, 1.35, 2.3, BALL], [2.2, -5, 1.3, 2.1, BALL], [0, -6, 0.75, 1.2, new Color('#4a3a2c')]]) C.tufts.push([x + dx, y + dy, 0.15, size, 2, false, h, tone]);
}

function lanes(M) {
  for (const [w, line] of STREET.lanes) {
    const l = spline(line, { step: 1.2 });
    M.use(LAYER.RUBBER, LANE); ribbon(M, l, w, Z + 0.0125);
    M.use(LAYER.PLAIN, '#7f8a86'); for (const d of [-1, 1]) ribbon(M, shift(l, (d * w) / 2), 0.05, Z + 0.0163);
  }
  for (const p of along(spline(STREET.lanes[3][1], { step: 1 }), 0.95)) { const d = p[4] < 10.5 ? 0.95 : p[4] > 13 ? -0.95 : 0; if (d) M.use(LAYER.PLAIN, '#33312f').cyl(p[0] + p[3] * d, p[1] - p[2] * d, Z, Z + 0.045, 0.08, 0.06, 9); } // studs, first on the side of the circle, then on the other
  for (const [w, line, kerb] of STREET.drains) {
    const l = spline(line, { step: 1.2 }), n = l.length - 1;
    M.use(LAYER.PLAIN, SLOT); ribbon(M, l, w, Z + 0.0201);
    if (kerb) { M.use(LAYER.STONE, WHITE).sweep(shift(l, kerb * 0.45), [[0.15, H.base], [0.15, 0.1], [-0.15, 0.1], [-0.15, H.base]], { caps: true, smooth: true }); continue; }
    for (const [a, b] of [[l[0], l[1]], [l[n], l[n - 1]]]) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); plate(M, a[0], a[1], (b[1] - a[1]) / d, -(b[0] - a[0]) / d, 0.72, 0.2, Z + 0.0201); }
  }
  for (const [x, y, deg] of STREET.signs) { // blue plates: bicycle and pedestrian
    const c = Math.cos(deg * D2R), s = Math.sin(deg * D2R);
    M.use(LAYER.MARK, '#6db4e4'); plate(M, x, y, c, s, 1.7, 0.6, Z + 0.0163);
    M.use(LAYER.MARK, '#1f58a4'); for (const u of [-0.42, 0.42]) plate(M, x + u * c, y + u * s, c, s, 0.46, 0.36, Z + 0.0201);
  }
  for (const [x, y] of STREET.balls) M.use(LAYER.STUCCO, '#2f2d2b').grid(14, 8, (u, v) => { const a = u * 6.28319, e = -0.9 + v * 2.47; return [x + Math.cos(a) * Math.cos(e) * 0.26, y + Math.sin(a) * Math.cos(e) * 0.26, 0.26 * (0.95 + Math.sin(e))]; });
}

/** Tables with their chairs in front of the café. */
function cafe(C, M) {
  const chair = (x, y, a) => {
    const F = M.at(x, y, Math.cos(a), Math.sin(a), 0).use(LAYER.POWDER, '#3b3633');
    F.box(-0.2, 0.2, 0.42, 0.46, -0.21, 0.21, 0).box(-0.23, -0.19, 0.46, 0.83, -0.2, 0.2, BOTTOM);
    for (const s of [-0.18, 0.18]) for (const t of [-0.18, 0.18]) F.box(s - 0.014, s + 0.014, 0, 0.42, t - 0.014, t + 0.014, TOP | BOTTOM);
  };
  const table = ([x, y], round) => {
    const a = -0.9 + 0.5 * (M.rand() - 0.5), c = Math.cos(a), s = Math.sin(a), k = round ? 0.62 : 0.76;
    if (round) M.use(LAYER.TIMBER, '#bb8f69').cyl(x, y, 0.72, 0.76, 0.36, 0.36, 18, { bottom: true });
    else M.at(x, y, c, s, 0).use(LAYER.TIMBER, '#bb8f69').box(-0.44, 0.44, 0.72, 0.76, -0.44, 0.44, 0);
    M.use(LAYER.POWDER, '#34302e').cyl(x, y, 0.02, 0.72, 0.035, 0.035, 7, { top: false }).cyl(x, y, 0, 0.03, 0.24, 0.22, 12);
    for (let i = 0; i < (round ? 3 : 4); i++) { const b = a + (i / (round ? 3 : 4)) * Math.PI * 2 + 0.3 * (M.rand() - 0.5), d = k + 0.16 * M.rand(); chair(x - Math.cos(b) * d, y - Math.sin(b) * d, b + 0.4 * (M.rand() - 0.5)); }
    C.addBlocker(ellipse(x, y, 0.4, 0.4, 0, 8), 0, C.walkBlockers, [], { top: 0.76 });
  };
  for (const p of TABLES.square) table(p, false);
  for (const p of TABLES.round) table(p, true);
}

/** Small roof on a frame, glass or sheet; the longest side of the outline carries the beams. */
function canopy(C, P, [kind, h, tone, outline, posts]) {
  if (kind === 'ring') { // oval roof with a round opening, on thin posts
    const [x, y, a, b, deg] = outline, o = ellipse(x, y, a, b, deg, 40), hole = ellipse(x, y, posts, posts, 0, 24), M = P.M.use(LAYER.STUCCO, tone);
    M.cap(o, [hole], h).cap(o, [hole], h - 0.24, { up: false }).sweep(o, [[0, h - 0.24], [0, h]], { closed: true, smooth: true }).sweep([...hole].reverse(), [[0, h - 0.24], [0, h]], { closed: true, smooth: true });
    for (const [p, q] of ellipse(x, y, a * 0.8, b * 0.8, deg, 6)) { M.use(LAYER.POWDER, '#a5a8a9').cyl(p, q, 0, h - 0.2, 0.05, 0.05, 10, { top: false }); C.addBlocker(ellipse(p, q, 0.1, 0.1, 0, 6), 0, C.walkBlockers, [], { top: h }); }
    C.solid('', o, h - 0.24, h, { walk: false, pick: false, sky: true }); C.noTrees.insertBox(x - a, y - a, x + a, y + a, { ring: o }); return;
  }
  const r = ccw(outline), len = (i) => Math.hypot(r[(i + 1) % 4][0] - r[i][0], r[(i + 1) % 4][1] - r[i][1]);
  while (len(0) < len(1)) r.push(r.shift());
  const M = P.M, at = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], n = Math.max(2, Math.round(len(0) / 1.5)), steel = '#4a4f52';
  M.use(LAYER.POWDER, kind === 'roof' ? tone : steel).sweep(r, [[0.05, h - 0.168], [0.05, h + 0.06], [-0.07, h + 0.06], [-0.07, h - 0.168], [0.05, h - 0.168]], { closed: true });
  if (kind === 'glass') P.T.use(0, tone).cap(r, [], h + 0.02);
  if (kind === 'roof') M.use(LAYER.SEAM, tone).cap(r, [], h + 0.03, { ang: Math.atan2(r[1][1] - r[0][1], r[1][0] - r[0][0]) }).use(LAYER.POWDER, '#d9d7d3').cap(r, [], h - 0.1, { up: false });
  if (kind !== 'roof') for (let i = 1; i < n; i++) { const F = Face.between(P, at(r[0], r[1], i / n), at(r[3], r[2], i / n)); F.M.use(LAYER.POWDER, steel).box(0, F.len, h - 0.14, h + 0.01, -0.035, 0.035, 0); }
  if (posts) for (const [a, b] of [[r[0], r[1]], [r[3], r[2]]]) for (let i = 0, m = Math.max(1, Math.round(len(0) / 5)); i <= m; i++) {
    const [x, y] = at(a, b, 0.03 + 0.94 * (i / m)); M.use(LAYER.POWDER, steel).cyl(x, y, 0, h - 0.12, 0.06, 0.06, 10, { top: false });
    C.addBlocker(ellipse(x, y, 0.1, 0.1, 0, 6), 0, C.walkBlockers, [], { top: h });
  }
  C.solid('', r, h - 0.12, h + 0.05, { walk: false, pick: false, sky: kind === 'roof' });
  C.noTrees.insertBox(...[0, 1].map((i) => Math.min(...r.map((q) => q[i]))), ...[0, 1].map((i) => Math.max(...r.map((q) => q[i]))), { ring: r });
}
