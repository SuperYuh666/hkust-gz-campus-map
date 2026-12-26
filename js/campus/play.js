// Playground between the residences D5A, D5B and DX3: a round square under a ring pergola, the children's garden with a
// two-lane track, rubber floor with a green ramp, and the striped lane beside DX3. Plan: data/play-plan.js.
import * as THREE from 'three';
import { LAYER, BOTTOM, TOP, BACK, Face } from '../build/facade.js';
import { ellipse, arc, spline, shift, hatchLines } from '../build/shape.js';
import { ccw } from './campus.js';
import { H, ribbon } from './ground.js';
import { boulder } from './site.js';
import { WALKS } from '../data/dorm-plan.js';
import * as D from '../data/play-plan.js';

const D2R = Math.PI / 180, TAU = Math.PI * 2;
/** Height of a flat layer; the floor lies just above the paving of the courts. */
const Z = (k) => 0.053 + 0.006 * k;
const YELLOW = '#dcb842', PALE = '#ece7df';

/** The path of a band: points, pairs in one flat list, or an arc. */
const path = (p) => (p.arc ? arc(...p.arc, 0.7) : spline(typeof p[0] === 'number' ? p.flatMap((v, i) => (i % 2 ? [] : [[v, p[i + 1]]])) : p, { step: 0.7, straight: 1e9 }));
/** Band with round ends between two points. */
const pill = ([x0, y0], [x1, y1], w) => { const a = Math.atan2(y1 - y0, x1 - x0) / D2R, l = Math.hypot(x1 - x0, y1 - y0), k = Math.min(w / 2, l / 2) / l, dx = (x1 - x0) * k, dy = (y1 - y0) * k; return [...arc(x1 - dx, y1 - dy, w / 2, a - 90, a + 90, 0.25), ...arc(x0 + dx, y0 + dy, w / 2, a + 90, a + 270, 0.25)]; };

/** The square ends at the glass walk along the street: part of an outline, or of a circle, in front of it. */
const EDGE = shift(WALKS.find((w) => w.play).line, -2.6), side = ([x, y]) => { const [a, b] = EDGE; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); };
function before(ring) {
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length], a = side(p), b = side(q);
    if (a >= 0) out.push(p);
    if (a >= 0 !== b >= 0) { const f = a / (a - b); out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); }
  }
  return out;
}
function round(x, y, r) {
  const [a, b] = EDGE, up = Math.atan2(b[1] - a[1], b[0] - a[0]) / D2R + 90, at = (d) => [x + Math.cos((up + d) * D2R) * r, y + Math.sin((up + d) * D2R) * r];
  let k = 180; while (k > 0 && side(at(k)) < 0) k -= 0.5;
  return k > 179 ? { line: ellipse(x, y, r, r, 0, Math.max(40, Math.round(r * 9))), closed: true } : { line: arc(x, y, r, up - k, up + k, 0.7), closed: false };
}

/** Flat floors, bands, painted lines, slabs. */
function floors(C, M) {
  for (const [k, tint, ring] of D.FLOORS) { M.use(LAYER.RUBBER, tint).cap(ccw(ring), [], Z(k)); C.paved.push({ ring: ccw(ring), holes: [] }); }
  M.use(LAYER.SCREED, '#e6d6c4').cap(ccw(spline(D.SAND, { closed: true, step: 0.8 })), [], Z(3));
  for (const [k, tint, w, p] of D.BANDS) ribbon(M.use(LAYER.RUBBER, tint), path(p), w, Z(k));
  for (const line of D.TRACK.lines) for (const t of D.TRACK.at) ribbon(M.use(LAYER.PLAIN, D.TRACK.tint), shift(line, t), 0.09, Z(3));
  const S = D.STRIPED, zone = ccw(S.ring);
  M.use(LAYER.POUR, '#b9b4b4').cap(zone, [], Z(0)); C.paved.push({ ring: zone, holes: [] });
  for (const [i, [a, b]] of hatchLines(zone, S.deg, S.step).entries()) { // stronger colours towards the south
    const south = Math.min(1, Math.max(0, (-404 - (a[1] + b[1]) / 2) / 16)), far = (a[1] + b[1]) / 2 > -399.5;
    if (far && i % 3 === 0) M.use(LAYER.POWDER, '#dccb84'); else M.use(LAYER.PLAIN, i % 2 ? mix('#c9a18c', '#e08d5c', south) : mix('#a5b6ca', '#6ea6d4', south));
    ribbon(M, [a, b], 0.16 + 0.12 * south, Z(1));
  }
  // slabs of the small square, kerbs between the beds, sunken round seat
  const P = D.PLAZA, r = ccw(P.ring), [sx, sy, sr, si] = P.seat;
  M.use(LAYER.POUR, P.tint).cap(r, [], Z(2)); C.paved.push({ ring: r, holes: [] });
  for (const l of P.joints) ribbon(M.use(LAYER.PLAIN, '#6f6a67'), l, 0.07, Z(3));
  for (const l of P.bars) M.use(LAYER.STUCCO, PALE).sweep(l, [[0.18, 0], [0.18, 0.22], [-0.18, 0.22], [-0.18, 0]], { caps: true });
  M.use(LAYER.POWDER, '#8b8582').cap(ellipse(sx, sy, sr + 0.06, sr + 0.06, 0, 48), [], Z(4)).use(LAYER.POUR, '#f4eee9').cap(ellipse(sx, sy, sr, sr, 0, 48), [], Z(5));
  M.use(LAYER.STUCCO, '#f1ece7').sweep(ellipse(sx, sy, si, si, 0, 40), [[0.16, 0], [0.16, 0.38], [0.12, 0.42], [-0.2, 0.42], [-0.24, 0.38], [-0.24, 0]], { closed: true, smooth: true }).use(LAYER.RUBBER, '#b5a5a4').cap(ellipse(sx, sy, si - 0.2, si - 0.2, 0, 36), [], Z(6));
  M.at(sx + 0.35, sy + 0.1, 0.62, -0.78, 0).use(LAYER.TIMBER, '#6a4c40').box(-0.95, 0.95, 0.06, 0.34, -0.11, 0.11, BOTTOM);
  C.addBlocker(ellipse(sx, sy, si + 0.16, si + 0.16, 0, 16), 0, C.walkBlockers, [], { top: 0.42 });
  // small things in the garden: stepped arcs, boulders, white bench and brown seat, small trees and shrubs
  for (const [q, h] of D.STEPS) M.use(LAYER.STUCCO, '#7a6e67').sweep(path({ arc: q }), [[0.2, 0], [0.2, h], [-0.2, h], [-0.2, 0]], { smooth: true, caps: true });
  for (const [x, y, l, w, h] of D.ROCKS) boulder(M.use(LAYER.STUCCO, '#c3c2ba', 0.08).at(x, y, 0.8, 0.6, 0.04), l * 0.55, w * 0.55, h);
  { const [a, b, w, h] = D.BENCH, F = Face.between({ M }, a, b); F.M.use(LAYER.STUCCO, PALE).box(0, F.len, 0, h, -w / 2, w / 2, BOTTOM); }
  { const [a, b, w, h] = D.LOG, F = Face.between({ M }, a, b); F.M.use(LAYER.TIMBER, '#6a5446').box(0, F.len, 0, h, -w / 2, w / 2, BOTTOM); }
  for (const [x, y, h, r, kind, tint] of D.TREES) C.deckTrees.push([x, y, h, r, kind, null, new THREE.Color(tint)]);
  for (const [x, y, q, h, tint] of D.SHRUBS) C.tufts.push([x, y, H.lawn - 0.05, q, 2, false, h, new THREE.Color(tint)]);
  for (const [x, y, q] of D.HOOPS) M.use(LAYER.STUCCO, PALE).sweep(ellipse(x, y, q, q, 0, 64), [[0.13, 0], [0.13, 0.16], [-0.13, 0.16], [-0.13, 0]], { closed: true, smooth: true });
}
const mix = (a, b, f) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - f) + parseInt(b.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('')}`;

/** Round square with its rings, the pergola on broad piers, the mound with the ribbed dome. */
function square(C, M) {
  const Q = D.SQUARE, [x, y] = Q.c, { r: R, w, top, piers, from, arches, benches } = Q.pergola, turn = 360 / piers;
  Q.discs.forEach(([r, tint], i) => M.use(LAYER.RUBBER, tint).cap(before(ellipse(x, y, r, r, 0, 96)), [], Z(2 * i)));
  Q.lines.forEach(([r, lw], i) => { const q = round(x, y, r), l = q.closed ? [...q.line, q.line[0]] : q.line; ribbon(M.use(LAYER.PLAIN, '#e6e4e1'), l, lw, Z([1, 3, 7][i])); });
  M.use(LAYER.RUBBER, '#ede6e2').cap(ellipse(Q.spot[0], Q.spot[1], Q.spot[2], Q.spot[2], 0, 28), [], Z(8));
  C.paved.push({ ring: before(ellipse(x, y, 14.4, 14.4, 0, 48)), holes: [] });
  for (const [a, b, pw, tint] of D.PILLS) M.use(LAYER.RUBBER, tint).cap(pill(a, b, pw), [], Z(2));
  for (const [bx, by] of D.BUTTONS) M.use(LAYER.POWDER, '#2e3234').cyl(bx, by, 0.05, 0.12, 0.17, 0.13, 12);
  // pergola: ring with rounded edges, broad piers, yellow on the inside; arches and low benches between some of them
  const at = (deg, r = R) => [x + Math.cos(deg * D2R) * r, y + Math.sin(deg * D2R) * r], h = top - 0.46, k = w / 2;
  M.use(LAYER.STUCCO, '#efeadf').sweep(ellipse(x, y, R, R, 0, 90), [[k - 0.1, h], [k, h + 0.1], [k, top - 0.12], [k - 0.12, top], [0.12 - k, top], [-k, top - 0.12], [-k, h + 0.1], [0.1 - k, h], [k - 0.1, h]], { closed: true, smooth: true });
  for (let i = 0; i < piers; i++) {
    const d = from + i * turn, p = at(d), c = Math.cos(d * D2R), s = Math.sin(d * D2R);
    M.at(p[0], p[1], -s, c, 0).use(LAYER.STUCCO, '#e0d6ab').box(-0.31, 0.31, 0, h + 0.02, 0, 0.17, TOP | BOTTOM | BACK).use(LAYER.STUCCO, '#dcc268').box(-0.31, 0.31, 0, h + 0.02, -0.17, 0, TOP | BOTTOM);
    C.addBlocker([[-0.31, 0.17], [-0.31, -0.17], [0.31, -0.17], [0.31, 0.17]].map(([a, t]) => [p[0] - s * a + c * t, p[1] + c * a + s * t]), 0, C.walkBlockers, [], { top });
  }
  for (const i of arches) { const F = Face.between({ M }, at(from + (i + 1) * turn), at(from + i * turn)); arch(F, 0.32, F.len - 0.32, 2.15, -0.15, 0.15, 0.16); }
  for (const i of benches) {
    const l = arc(x, y, R, from + i * turn + 2.7, from + (i + 1) * turn - 2.7, 0.4);
    M.use(LAYER.POWDER, YELLOW).sweep(l, [[0.24, 0], [0.26, 0.4], [0.2, 0.46], [-0.2, 0.46], [-0.26, 0.4], [-0.24, 0]], { caps: true, smooth: true });
  }
  C.solid('', ellipse(x, y, R + k, R + k, 0, 40), h, top, { walk: false, pick: false, sky: false });
  // mound of soft rubber, white ribbed dome on top
  const [r0, r1, up, pink] = Q.mound, [dx, dy, dr, dh] = Q.dome, z0 = Z(9);
  M.use(LAYER.RUBBER, pink).grid(40, 6, (u, v) => { const a = u * TAU, q = r0 + (r1 - r0) * v, f = v * v * (3 - 2 * v); return [x + (dx - x) * v + Math.cos(a) * q, y + (dy - y) * v + Math.sin(a) * q, z0 + (up - z0) * f]; }, {});
  const base = up - 0.04;
  M.use(LAYER.STUCCO, '#eeeceb').grid(112, 12, (u, v) => {
    const a = u * TAU, t = v * 0.985 * (Math.PI / 2), q = dr * Math.pow(Math.cos(t), 0.62) * (1 + 0.075 * Math.cos(a * 14) * (1 - 0.4 * v));
    return [dx + Math.cos(a) * q, dy + Math.sin(a) * q, base + (dh - base) * Math.pow(Math.sin(t), 0.92)];
  }, {}).cyl(dx, dy, dh - 0.05, dh + 0.03, 0.2, 0.12, 14);
  C.addBlocker(ellipse(dx, dy, dr + 0.05, dr + 0.05, 0, 18), 0, C.walkBlockers, [], { top: dh });
}

/** Round-headed arch in the plane of a wall: legs up to `hs`, a band `th` thick between the offsets t0 and t1. */
function arch(F, s0, s1, hs, t0, t1, th) {
  const M = F.M.use(LAYER.POWDER, YELLOW), c = (s0 + s1) / 2, r = (s1 - s0) / 2, P = [[-1, 0, 0]], n = 14;
  for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n); P.push([Math.cos(a), Math.sin(a), 1]); }
  P.push([1, 0, 0]);
  const p = ([a, b, k], q, t) => [c + a * (r - q), k ? hs + b * (r - q) : 0, t];
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i];
    M.quad(p(a, th, t1), p(b, th, t1), p(b, 0, t1), p(a, 0, t1)); M.quad(p(a, 0, t0), p(b, 0, t0), p(b, th, t0), p(a, th, t0));
    M.quad(p(a, 0, t1), p(b, 0, t1), p(b, 0, t0), p(a, 0, t0)); M.quad(p(a, th, t0), p(b, th, t0), p(b, th, t1), p(a, th, t1));
  }
}

/** Planters, pinwheels, curved seats, spinners, the green ramp with its hoop. */
function pieces(C, M) {
  for (const [x, y, r] of D.BOWLS) {
    M.use(LAYER.STUCCO, '#5f4a47').sweep(ellipse(x, y, r, r, 0, 36), [[-0.04, 0.03], [0, 0.32], [-0.09, 0.32], [-0.1, 0.12]], { closed: true, smooth: true }).use(LAYER.SHRUB, '#4d5a34').cap(ellipse(x, y, r - 0.08, r - 0.08, 0, 30), [], 0.22);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * 0.72 * Math.sqrt((i + 0.5) / 9); C.tufts.push([x + Math.cos(a) * q, y + Math.sin(a) * q, 0.16, 0.3 + 0.12 * M.rand(), i % 3 ? 2 : 3, false, 0.35 + 0.25 * M.rand()]); }
    C.addBlocker(ellipse(x, y, r, r, 0, 16), 0, C.walkBlockers, [], { top: 0.4 });
  }
  for (const [i, [x, y, r, h]] of D.WHEELS.entries()) {
    const hoop = ellipse(x, y, r, r, 0, 30).map((p) => [...p, h]), n = 7;
    M.use(LAYER.POWDER, '#474c4e').cyl(x, y, 0, h, 0.05, 0.04, 10).use(LAYER.POWDER, '#f2f2f0').tube([...hoop, hoop[0]], 0.036, 6, { caps: false }).cyl(x, y, h - 0.06, h + 0.07, 0.12, 0.09, 14);
    for (let k = 0; k < n; k++) { const a = ((k + i * 0.3) / n) * TAU; M.tube([0.06, 0.35, 0.68, 1].map((f) => [x + Math.cos(a + 0.5 * f * f) * r * f, y + Math.sin(a + 0.5 * f * f) * r * f, h + 0.03 * Math.sin(f * 3.1)]), 0.026, 5, { caps: false }); }
  }
  for (const s of D.SEATS) {
    M.use(LAYER.POWDER, YELLOW).sweep(spline(s, { step: 0.35, straight: 1e9 }), [[0.26, 0], [0.31, 0.42], [0.22, 0.52], [-0.22, 0.52], [-0.31, 0.42], [-0.26, 0]], { smooth: true, caps: true });
    C.addBlocker(ccw([...shift(s, 0.3), ...shift(s, -0.3).reverse()]), 0, C.walkBlockers, [], { top: 0.52 });
  }
  for (const [x, y, r] of D.SPINNERS) M.use(LAYER.POWDER, '#43474a').cyl(x, y, 0.03, 0.12, r, r - 0.03, 26).use(LAYER.POWDER, '#e9e3d2').cyl(x, y, 0.12, 0.15, r * 0.68, r * 0.66, 22).use(LAYER.POWDER, YELLOW).at(x, y, 0.8, 0.6, 0).box(-0.2, 0.2, 0.15, 0.2, -0.17, 0.17, BOTTOM);
  { const [a, b, c] = D.FAN, m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3]; M.use(LAYER.POWDER, '#f5eff0').at(0, 0, 1, 0, 0); for (const [p, q] of [[a, b], [b, c], [c, a]]) M.quad([p[0], 0.06, -p[1]], [q[0], 0.06, -q[1]], [m[0], 0.42, -m[1]], [m[0], 0.42, -m[1]]); }
  const W = D.WAVE, l = resampled(W.line), L = offset(l, -W.w / 2), R = offset(l, W.w / 2), v = (p, h) => [p[0], h, -p[1]];
  M.at(0, 0, 1, 0, 0);
  for (let i = 1; i < l.length; i++) {
    const h0 = l[i - 1][2], h1 = l[i][2], a = R[i - 1], b = R[i], c = L[i], d = L[i - 1];
    M.use(LAYER.RUBBER, i < l.length * 0.56 ? W.dark : W.light).quad(v(a, h0), v(b, h1), v(c, h1), v(d, h0)).quad(v(a, 0.04), v(b, 0.04), v(b, h1), v(a, h0)).quad(v(c, 0.04), v(d, 0.04), v(d, h0), v(c, h1));
  }
  for (const [i, j, n] of [[0, 0, -1], [l.length - 1, l.length - 1, 1]]) { const a = n > 0 ? R[i] : L[j], b = n > 0 ? L[j] : R[i], h = l[i][2]; M.quad(v(a, 0.04), v(b, 0.04), v(b, h), v(a, h)); }
  C.addBlocker(ccw([...R, ...L.slice().reverse()].map((p) => p.slice(0, 2))), 0, C.walkBlockers, [], { top: 0.8 });
  const [a, b, h] = W.hoop, pts = [[...a, 0]]; for (let i = 0; i <= 12; i++) { const f = 0.5 - 0.5 * Math.cos((i / 12) * Math.PI); pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, h - 0.75 + 0.75 * Math.sin((i / 12) * Math.PI)]); }
  M.use(LAYER.POWDER, '#e6d24e').tube([...pts, [...b, 0]], 0.055, 8);
}
const resampled = (line) => { const p = spline(line.map((q) => q.slice(0, 2)), { step: 0.4, straight: 1e9 }); return p.map(([x, y]) => { let s = 0, w = 0; for (const q of line) { const k = 1 / (0.02 + (q[0] - x) ** 2 + (q[1] - y) ** 2) ** 2; s += k * q[2]; w += k; } return [x, y, s / w]; }); };
const offset = (l, d) => l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], k = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] + ((b[1] - a[1]) / k) * d, p[1] - ((b[0] - a[0]) / k) * d]; });

/** Slatted roof on slim posts, with panes over the slats. */
function slats(C, P, { line, w, h }) {
  const F = Face.between(P, ...line), M = F.M, k = w / 2;
  M.use(LAYER.POWDER, '#e4e3de').box(0, F.len, h - 0.3, h, k - 0.16, k, 0).box(0, F.len, h - 0.3, h, -k, 0.16 - k, 0);
  const n = Math.round(F.len / 0.56);
  for (let i = 0; i <= n; i++) { const s = 0.05 + ((F.len - 0.1) * i) / n; M.box(s - 0.045, s + 0.045, h - 0.2, h - 0.04, 0.16 - k, k - 0.16, 0); }
  F.T.use(26, '#dfe7e8').box(0, F.len, h - 0.03, h - 0.015, 0.16 - k, k - 0.16, BOTTOM);
  const m = Math.max(1, Math.round((F.len - 1) / 5.8));
  for (let i = 0; i <= m; i++) for (const t of [k - 0.1, 0.1 - k]) {
    const s = 0.5 + ((F.len - 1) * i) / m, p = F.pt(s, t); F.M.use(LAYER.POWDER, '#6d7071').box(s - 0.09, s + 0.09, 0, h - 0.3, t - 0.09, t + 0.09, TOP | BOTTOM);
    C.addBlocker([[p[0] - 0.12, p[1] - 0.12], [p[0] + 0.12, p[1] - 0.12], [p[0] + 0.12, p[1] + 0.12], [p[0] - 0.12, p[1] + 0.12]], 0, C.walkBlockers, [], { top: h });
  }
}

export function buildPlay(C) {
  const P = C.part('', 'play'), M = P.M; P.group = 'ground';
  floors(C, M); square(C, M); pieces(C, M);
  const S = C.part('', 'playroofs'); S.group = 'buildings';
  for (const s of D.SLATS) slats(C, S, s);
  const box = (ring) => C.noTrees.insertBox(...[0, 1].map((i) => Math.min(...ring.map((q) => q[i]))), ...[0, 1].map((i) => Math.max(...ring.map((q) => q[i]))), { ring });
  box(ellipse(D.SQUARE.c[0], D.SQUARE.c[1], 14.4, 14.4, 0, 40)); box(D.PLAZA.ring); box(D.STRIPED.ring);
  for (const [x, y, r] of D.WHEELS) box(ellipse(x, y, r + 0.6, r + 0.6, 0, 12));
}
