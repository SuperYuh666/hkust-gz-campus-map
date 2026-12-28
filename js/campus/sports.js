// Grandstand, athletics field and ball courts; the sports hall is in gym.js.
// Outlines, heights and colours from the reference (data/sports-plan.js); court markings are the usual ones.
import { Color } from 'three';
import { LAYER, TOP, BOTTOM, Face, along, railing } from '../build/facade.js';
import { spline, ellipse, shift, fbm, arc, fray, edgeDistance } from '../build/shape.js';
import { clipHalfPlane, offsetRing, pointInRing } from '../geo-utils.js';
import { TRACK, FIELD, FLAGS, STAND, MASTS, TENNIS_E, COURTS, BASKET_N } from '../data/sports-plan.js';
import { GYM_RING, buildGym } from './gym.js';

const lerpTable = (T, v) => { if (v <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (v <= T[i][0]) { const [a, x] = T[i - 1], [b, y] = T[i]; return x + ((y - x) * (v - a)) / (b - a); } return T[T.length - 1][1]; };
const D2R = Math.PI / 180, step01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ zones the automatic ground classification leaves alone
const field = (s, t) => { const c = Math.cos(TRACK.dir * D2R), n = Math.sin(TRACK.dir * D2R); return [TRACK.x + c * s - n * t, TRACK.y + n * s + c * t]; };
const oval = (r, n = 40, h = TRACK.half) => [...ellipse(h, 0, r, r, 0, n, -90, 90), ...ellipse(-h, 0, r, r, 0, n, 90, 270)].map((p) => field(...p));
export const SPORT_ZONES = [GYM_RING, oval(48, 24), COURTS.slab, TENNIS_E.fence, BASKET_N.ring];

export function buildSports(C) { buildGym(C); stand(C); athletics(C); tennisEast(C); courtGroup(C); basketNorth(C); }

// ------------------------------------------------------------------ grandstand
function stand(C) {
  const key = 'STAND', P = C.part(key), M = P.M, c = Math.cos(TRACK.dir * D2R), s = Math.sin(TRACK.dir * D2R), F = new Face(P, TRACK.x, TRACK.y, c, s), WALL = '#cfd2d2', GREY = '#a3a8a9';
  const A = -38.6, B = 39.2, f0 = 53, H0 = 3.3, run = 0.86, rise = 0.46, rows = 8, back = f0 + 1.4 + rows * run + 0.9; // t runs away from the field in this frame
  { const base = [[A - 2.5, f0 - 1.6], [B + 2.5, f0 - 1.6], [B + 2.5, 68.7], [35.7, 70.6], [27.5, 73.1], [24.5, 74], [A - 2.5, 74]].map((p) => F.pt(...p)); M.use(LAYER.POUR, '#bfc1be').cap(base, [], 0.12).walls(ccwRing(base), 0, 0.12); }
  const m = F.M; m.use(LAYER.STUCCO, WALL).box(A, B, 0, H0, f0, back, BOTTOM);
  for (const [q, w, h] of [[36.8, 1.4, 2.2], [32.4, 1.5, 2.3], [27, 1.6, 2.3], [23.2, 0.7, 1.9], [19.6, 6, 2.4], [12.2, 0.7, 1.9], [7.8, 1.7, 2.3], [-6.8, 0.7, 1.9], [-9.4, 1.6, 2.4], [-18.4, 1.6, 2.4], [-22.4, 0.6, 1.8], [-27.2, 1.6, 2.4], [-31.2, 0.7, 1.9], [-37, 1.4, 2.2]]) {
    m.use(LAYER.POWDER, '#51595d').box(q - w / 2, q + w / 2, 0.12, h, f0 - 0.03, f0 + 0.02, BOTTOM).use(LAYER.POWDER, '#8e9699').box(q - w / 2 - 0.08, q + w / 2 + 0.08, h, h + 0.09, f0 - 0.06, f0 + 0.02, 0);
  }
  m.use(LAYER.STUCCO, '#dcdfde').box(A - 1.2, B + 1.2, H0 - 0.05, H0 + 0.42, f0 - 0.12, f0 + 0.06, 0);
  railing(P, [F.pt(B, f0), F.pt(A, f0)], H0 + 0.38, { height: 0.7, post: 2, fill: 'rails', color: '#c5cbcd' });
  const tier = (i) => H0 + rise * i;
  for (let i = 0; i < rows; i++) F.M.use(LAYER.CONCRETE, GREY).box(A + 0.3, B - 0.3, H0 - 0.05, tier(i + 1), f0 + 1.4 + i * run, f0 + 1.4 + (i + 1) * run, BOTTOM);
  F.M.box(A + 0.3, B - 0.3, H0 - 0.05, tier(rows), f0 + 1.4 + rows * run, back - 0.1, BOTTOM);
  const blocks = [[26.4, 34.8], [17.5, 25.8], [8.4, 16.3], [1.4, 6.9], [-9.8, -4.4], [-18.7, -11.3], [-27.5, -19.6], [-35.5, -28.2]];
  for (const [b0, b1] of blocks) {
    for (let i = 0; i < rows; i++) for (let q = b0 + 0.25; q < b1 - 0.2; q += 0.52) { const t0 = f0 + 1.4 + i * run + 0.3, h = tier(i + 1); F.M.use(LAYER.POWDER, '#e6e8e6').box(q - 0.21, q + 0.21, h + 0.3, h + 0.38, t0, t0 + 0.42, 0).box(q - 0.21, q + 0.21, h + 0.38, h + 0.72, t0 + 0.36, t0 + 0.42, BOTTOM); }
    for (let i = 0; i < rows; i++) F.M.use(LAYER.CONCRETE, '#c3c6c4').box(b1 + 0.02, b1 + 0.75, tier(i), tier(i + 0.5), f0 + 1.4 + i * run - run * 0.5, f0 + 1.4 + i * run, BOTTOM);
  }
  for (const q of [0.9, -4]) F.M.use(LAYER.STUCCO, WALL).box(q - 0.15, q + 0.15, H0, H0 + 3.4, f0 + 0.4, back, BOTTOM); // stair well in the middle
  F.M.use(LAYER.POWDER, '#454d51').box(-3.85, 0.75, H0, H0 + 2.7, f0 + 5.5, f0 + 5.6, BOTTOM);
  for (const [q, e] of [[A, -1], [B, 1]]) { // raking end walls and the stairs outside them
    const S = F.M.use(LAYER.STUCCO, WALL), a = q - 0.16, b = q + 0.16, top = 8.5, V = (x, h, t) => [x, h, t];
    S.quad(V(b, H0 - 0.05, back), V(b, H0 - 0.05, f0), V(b, 4.4, f0), V(b, top, back)).quad(V(a, H0 - 0.05, f0), V(a, H0 - 0.05, back), V(a, top, back), V(a, 4.4, f0)).quad(V(a, 4.4, f0), V(a, top, back), V(b, top, back), V(b, 4.4, f0)).box(a, b, H0 - 0.05, 4.4, f0 - 0.02, f0 + 0.05, TOP | BOTTOM);
    const Q = Face.between(P, F.pt(q + e * 1.15, back - 1.2), F.pt(q + e * 1.15, f0 + 1.4)), n = 20; for (let i = 0; i < n; i++) Q.M.use(LAYER.CONCRETE, '#b6b9b8').box((i * Q.len) / n, ((i + 1) * Q.len) / n, 0, (H0 * (i + 1)) / n, -0.85, 0.85, BOTTOM);
    Q.M.box(Q.len, Q.len + 1.6, 0, H0, -1, 1, BOTTOM);
    const w = e * -1; for (const t of [w * 0.95]) Q.M.use(LAYER.STUCCO, '#d6d9d8').quad(V(0, 0, t), V(Q.len, H0, t), V(Q.len, H0 + 1, t), V(0, 1, t)).quad(V(Q.len, H0, t - 0.02), V(0, 0, t - 0.02), V(0, 1, t - 0.02), V(Q.len, H0 + 1, t - 0.02)).quad(V(0, 0, t + 0.02), V(Q.len, 0, t + 0.02), V(Q.len, H0, t + 0.02), V(0, 0, t + 0.02)).quad(V(Q.len, 0, t - 0.02), V(0, 0, t - 0.02), V(Q.len, H0, t - 0.02), V(Q.len, H0, t - 0.02));
  }
  F.M.use(LAYER.STUCCO, WALL).box(A, B, H0, 8.3, back - 0.25, back, BOTTOM);
  for (let q = A + 4; q < B - 2; q += 8.1) { F.M.use(LAYER.POWDER, '#4b5458').box(q, q + 1.8, 0.1, 2.4, back, back + 0.03, BOTTOM).box(q + 3, q + 6, 1.1, 2.3, back, back + 0.03, 0); F.M.use(LAYER.POWDER, '#69747a').box(q + 0.4, q + 6.8, 5, 6.4, back, back + 0.03, 0); }

  // canopy: a thin white leaf, higher along the field, its front edge gently scalloped
  const smooth = (T) => spline(T, { step: 0.7 }).sort((a, b) => a[0] - b[0]), EDGE = { front: smooth(STAND.front), back: smooth(STAND.back) }, at = (T, v) => lerpTable(T === STAND.front ? EDGE.front : EDGE.back, v), X0 = STAND.front[0][0] + 0.02, X1 = STAND.front[STAND.front.length - 1][0] - 0.02, z = (t) => lerpTable(STAND.top, t), nu = 110, nv = 14;
  const pt = (u, v, d) => { const q = X0 + (X1 - X0) * (0.5 - 0.5 * Math.cos(u * Math.PI)), a = at(STAND.back, q), b = at(STAND.front, q), t = a + (b - a) * v, sc = 0.06 * Math.cos((q / 86.4) * Math.PI * 14) * step01(0.55, 1, v) * step01(0, 0.12, u) * step01(1, 0.88, u), p = field(q, t); return [p[0], p[1], z(t) + 0.35 * Math.sin(v * Math.PI) * Math.sin(u * Math.PI) + sc - d(u, v)]; };
  const thick = (u, v) => 0.22 + 0.6 * Math.sin(v * Math.PI) ** 0.7 * Math.min(1, Math.sin(u * Math.PI) * 2.5);
  M.use(LAYER.POWDER, '#f3f4f2').grid(nu, nv, (u, v) => pt(u, v, () => 0)); M.use(LAYER.POWDER, '#dfe3e3').grid(nu, nv, (u, v) => pt(u, v, thick), { flip: true });
  M.use(LAYER.POWDER, '#e9ebea').grid(nu, 1, (u, v) => pt(u, 1, (a, b) => thick(a, b) * (1 - v)), { flip: true }).grid(nu, 1, (u, v) => pt(u, 0, (a, b) => thick(a, b) * (1 - v)));
  for (const v of [0.045, 0.955]) M.use(LAYER.POWDER, '#b4babb').tube(Array.from({ length: 61 }, (_, i) => pt(0.02 + (0.96 * i) / 60, v, () => -0.01)), 0.05, 5);
  for (let i = 0; i < 9; i++) {
    const q = -33 + i * 8.3, t = Math.min(70.4, -at(STAND.back, q) - 2.6), p = F.pt(q, t), u = z(-t) - 0.4, k = F.pt(q, back - 0.2), g = F.pt(q, 55.6);
    M.use(LAYER.POWDER, '#dfe2e2').cyl(p[0], p[1], 0, u, 0.3, 0.28, 16, { top: false }); M.tube([[k[0], k[1], 7.9], [g[0], g[1], z(-55.6) - 0.7]], 0.13, 8); M.tube([[k[0], k[1], 7.9], [p[0], p[1], u - 0.3]], 0.12, 8);
    C.addBlocker([[p[0] - 0.4, p[1] - 0.4], [p[0] + 0.4, p[1] - 0.4], [p[0] + 0.4, p[1] + 0.4], [p[0] - 0.4, p[1] + 0.4]], 0, C.walkBlockers, [], { top: 8 });
  }
  const body = [[A, f0], [B, f0], [B, back], [A, back]].map((p) => F.pt(...p)), flat = [...STAND.front, ...STAND.back.slice(1, -1).reverse()], leaf = flat.map(([a, b]) => field(a, b));
  C.solid(key, body, 0, 5.5);
  // the leaf falls away from the field in four steps; over the seats it keeps clear of the layer of the visibility volume at 9 m
  for (const [t0, t1, h0, h1] of [[-76, -70, 5.6, 6.5], [-70, -66.5, 6.8, 7.8], [-66.5, -63, 7.9, 8.8], [-63, -47, 9.25, 10.6]]) C.solid(key, clipHalfPlane(clipHalfPlane(flat, 0, t0, 0, 1), 0, t1, 0, -1).map(([a, b]) => field(a, b)), h0, h1, { walk: false });
  C.addFootprint(key, leaf); C.anchors.set(key, { x: field(0, -61)[0], y: field(0, -61)[1], h: 14 });
  C.noTrees.insertBox(368, -212, 412, -118, { ring: leaf });
  for (let q = -32; q <= 32; q += 16) { const p = F.pt(q, 58); C.lampSpots.push({ x: p[0], y: p[1], h: 9, r: 12, color: '#f2f6ff', power: 0.8 }); }
}

// ------------------------------------------------------------------ markings
/** Painted ground in the frame of one court: s along it, t to the right. The coats lie further apart than paint would: seen from afar thinner ones flicker. */
const LIFT = 2.6;
class Marks {
  constructor(M, x, y, deg, h) { Object.assign(this, { M, x, y, c: Math.cos(deg * D2R), s: Math.sin(deg * D2R), h }); }
  pt(s, t) { return [this.x + this.c * s + this.s * t, this.y + this.s * s - this.c * t]; }
  fill(layer, color, s0, s1, t0, t1, d = 0) { const h = this.h + d * LIFT; this.M.use(layer, color).at(this.x, this.y, this.c, this.s, 0).quad([s0, h, t1], [s1, h, t1], [s1, h, t0], [s0, h, t0], [[s0, -t1], [s1, -t1], [s1, -t0], [s0, -t0]]); return this; }
  ink(color, w, d = 0.012) { this.color = color; this.w = w; this.d = d; return this; }
  bar(s0, t0, s1, t1) {
    const l = Math.hypot(s1 - s0, t1 - t0), a = ((s1 - s0) / l) * this.w * 0.5, b = ((t1 - t0) / l) * this.w * 0.5, h = this.h + this.d * LIFT; s0 -= a; t0 -= b; s1 += a; t1 += b;
    this.M.use(LAYER.PLAIN, this.color).at(this.x, this.y, this.c, this.s, 0).quad([s0 - b, h, t0 + a], [s1 - b, h, t1 + a], [s1 + b, h, t1 - a], [s0 + b, h, t0 - a]); return this;
  }
  rect(s0, s1, t0, t1) { return this.bar(s0, t0, s1, t0).bar(s0, t1, s1, t1).bar(s0, t0, s0, t1).bar(s1, t0, s1, t1); }
  arc(s, t, r, a0, a1) { const n = Math.max(6, Math.round((Math.abs(a1 - a0) * D2R * r) / 0.7)); for (let i = 0; i < n; i++) { const a = (a0 + ((a1 - a0) * i) / n) * D2R, b = (a0 + ((a1 - a0) * (i + 1)) / n) * D2R; this.bar(s + Math.cos(a) * r, t + Math.sin(a) * r, s + Math.cos(b) * r, t + Math.sin(b) * r); } return this; }
  disc(layer, color, s, t, r, d = 0.006) { const [x, y] = this.pt(s, t); this.M.use(layer, color).cap(ellipse(x, y, r, r, 0, 32), [], this.h + d * LIFT); return this; }
}
const INK = '#eef1ef';

function net(P, K, half, h, color = '#1f2a2c') {
  const F = new Face(P, ...K.pt(0, -half), K.s, -K.c, half * 2); // across the court
  F.M.use(LAYER.POWDER, '#39444a'); for (const s of [0, half * 2]) F.M.box(s - 0.05, s + 0.05, K.h, K.h + h + 0.06, -0.05, 0.05, BOTTOM);
  P.T.use(120, color); F.T.rect(0, half * 2, K.h + 0.05, K.h + h, 0); F.M.use(LAYER.PLAIN, '#e8ebea').box(0, half * 2, K.h + h - 0.06, K.h + h + 0.01, -0.02, 0.02, 0);
}
function tennis(P, x, y, deg, h, tone) {
  const K = new Marks(P.M, x, y, deg, h).fill(LAYER.COURT, tone, -11.95, 11.95, -5.55, 5.55, 0.006).ink(INK, 0.08);
  K.rect(-11.885, 11.885, -5.485, 5.485).bar(-11.885, -4.115, 11.885, -4.115).bar(-11.885, 4.115, 11.885, 4.115).bar(-6.4, -4.115, -6.4, 4.115).bar(6.4, -4.115, 6.4, 4.115).bar(-6.4, 0, 6.4, 0).bar(-11.885, 0, -11.6, 0).bar(11.6, 0, 11.885, 0);
  net(P, K, 6.4, 1.05);
}
function basketball(P, x, y, deg, h, { floor, paint, line = INK, post = '#27395c', flip = false }) {
  const M = P.M, K = new Marks(M, x, y, deg, h).fill(LAYER.COURT, floor, -14.1, 14.1, -7.6, 7.6, 0.005); void flip;
  K.disc(LAYER.COURT, paint, 0, 0, 1.8, 0.009);
  for (const e of [-1, 1]) K.fill(LAYER.COURT, paint, e < 0 ? -14 : 8.2, e < 0 ? -8.2 : 14, -2.45, 2.45, 0.009);
  K.ink(line, 0.07, 0.016).rect(-14, 14, -7.5, 7.5).bar(0, -7.5, 0, 7.5).arc(0, 0, 1.8, 0, 360);
  for (const e of [-1, 1]) {
    K.rect(e < 0 ? -14 : 8.2, e < 0 ? -8.2 : 14, -2.45, 2.45).arc(e * 8.2, 0, 1.8, e < 0 ? -90 : 90, e < 0 ? 90 : 270).bar(e * 14, -6.6, e * 11.01, -6.6).bar(e * 14, 6.6, e * 11.01, 6.6).arc(e * 12.425, 0, 6.75, e < 0 ? -78 : 102, e < 0 ? 78 : 258).arc(e * 12.425, 0, 1.25, e < 0 ? -90 : 90, e < 0 ? 90 : 270);
    const F = new Face(P, ...K.pt(e * 15.2, 0), -e * K.c, -e * K.s), m = F.M; // stand: foot behind the line, arm reaching over the court
    m.use(LAYER.POWDER, post).box(-0.5, 0.5, h, h + 0.25, -0.45, 0.45, BOTTOM).box(-0.11, 0.11, h, h + 2.5, -0.11, 0.11, BOTTOM);
    const Z = (s, z) => [...F.pt(s, 0), h + z]; P.M.tube([Z(0, 2.35), Z(0.25, 3), Z(0.9, 3.35), Z(2.3, 3.42)], 0.085, 8); P.M.tube([Z(0, 2.1), Z(0.9, 2.75), Z(2.3, 2.95)], 0.05, 6);
    F.M.use(LAYER.POWDER, '#e9eef0').box(2.36, 2.41, h + 2.9, h + 3.95, -0.9, 0.9, 0).use(LAYER.POWDER, '#c2402f').box(2.41, 2.42, h + 3.05, h + 3.5, -0.3, 0.3, 0);
    const rim = F.pt(2.41 + 0.38, 0); P.M.use(LAYER.POWDER, '#d2562c').tube(ellipse(rim[0], rim[1], 0.23, 0.23, 0, 14).concat([ellipse(rim[0], rim[1], 0.23, 0.23, 0, 14)[0]]).map((p) => [...p, h + 3.05]), 0.018, 5, { caps: false });
    P.T.use(110, '#f4f4f0').cyl(rim[0], rim[1], h + 2.62, h + 3.05, 0.14, 0.23, 12, { top: false });
  }
}
function badminton(P, x, y, deg, h, tone) {
  const K = new Marks(P.M, x, y, deg, h).fill(LAYER.COURT, tone, -6.85, 6.85, -3.2, 3.2, 0.006).ink(INK, 0.05);
  shuttle(K);
  net(P, K, 3.05, 1.52);
}
function shuttle(K) {
  K.rect(-6.7, 6.7, -3.05, 3.05).bar(-6.7, -2.59, 6.7, -2.59).bar(-6.7, 2.59, 6.7, 2.59).bar(-1.98, -3.05, -1.98, 3.05).bar(1.98, -3.05, 1.98, 3.05).bar(-5.94, -3.05, -5.94, 3.05).bar(5.94, -3.05, 5.94, 3.05).bar(-6.7, 0, -1.98, 0).bar(1.98, 0, 6.7, 0);
}

/** Wire fence with dark windscreen along a path of map points. `gates`: [side of the outline, from, to] in metres along it, where one walks in below a lintel. */
export function meshFence(C, P, path, h0, { h = 4, closed = true, tone = '#24453a', opacity = 150, post = '#2f4a42', gates = [] } = {}) {
  const M = P.M.use(LAYER.PLAIN, post), n = path.length, HEAD = h0 + 2.2, bar = (line, z, r, round = false) => M.sweep(line, [[r, z - r], [r, z + r], [-r, z + r], [-r, z - r], [r, z - r]], { closed: round });
  const at = (i, s) => { const p = path[i], q = path[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) * s) / l, p[1] + ((q[1] - p[1]) * s) / l]; };
  const G = [...gates].sort((p, q) => p[0] - q[0] || p[1] - q[1]), runs = G.map(([side, , to], k) => { // from one gate to the next
    const [end, from] = G[(k + 1) % G.length], line = [at(side, to)]; let i = side;
    for (let j = 0; j <= n && !(i === end && (j || from > to)); j++) line.push(path[(i = (i + 1) % n)]);
    return [...line, at(end, from)];
  });
  if (!G.length) runs.push(path);
  const round = closed && !G.length, sheet = P.T.use(opacity, tone);
  bar(path, h0 + h, 0.035, closed);
  for (const l of runs) {
    bar(l, h0 + h * 0.5, 0.025, round); bar(l, h0 + 0.12, 0.025, round);
    for (const p of along(l, 3, { closed: round })) M.at(p[0], p[1], p[2], p[3], 0).box(-0.04, 0.04, h0, h0 + h + 0.06, -0.04, 0.04, BOTTOM);
    sheet.sweep(l, [[0, h0 + 0.12], [0, G.length ? HEAD : h0 + h - 0.02]], { closed: round });
    if (C) for (let i = 1; i < l.length + (round ? 1 : 0); i++) C.addBlocker(ccwRing([...shift([l[i - 1], l[i % l.length]], 0.12), ...shift([l[i - 1], l[i % l.length]], -0.12).reverse()]), 0, C.walkBlockers, [], { top: h });
  }
  if (G.length) { sheet.sweep(path, [[0, HEAD], [0, h0 + h - 0.02]], { closed }); for (const [i, s0, s1] of G) bar([at(i, s0), at(i, s1)], HEAD, 0.03); }
}
/** Court light: mast with a cross arm carrying four lamps; row: they stand side by side on a longer arm in this direction. */
function courtLight(C, P, x, y, h0, H = 8, row = null) {
  const M = P.M; M.use(LAYER.POWDER, '#8f999c').cyl(x, y, h0, h0 + 0.3, 0.2, 0.16, 10).cyl(x, y, h0, H, 0.075, 0.05, 8);
  const a = row ?? (x * 7 + y) % 1, e = row === null ? 0.75 : 1.45; M.at(x, y, Math.cos(a), Math.sin(a), 0).box(-e, e, H - 0.04, H + 0.04, -0.035, 0.035, 0);
  for (const [s, t] of row === null ? [[-0.7, -0.35], [-0.7, 0.35], [0.7, -0.35], [0.7, 0.35]] : [[-1.2, 0.1], [-0.42, 0.1], [0.42, 0.1], [1.2, 0.1]]) M.use(LAYER.POWDER, '#d9dcdb').box(s - 0.22, s + 0.22, H + 0.02, H + 0.14, t - 0.3, t + 0.3, BOTTOM).use(LAYER.GLOW, '#f4f7ff').box(s - 0.19, s + 0.19, H, H + 0.03, t - 0.26, t + 0.26, TOP);
  C.lampSpots.push({ x, y, h: H, r: H > 10 ? 18 : 13, color: '#eaf2ff', power: 1.5 });
}

// ------------------------------------------------------------------ athletics field
function athletics(C) {
  const key = 'TRACK', P = C.part(key), M = P.M; P.group = 'ground';
  const h = 0.12, K = new Marks(M, TRACK.x, TRACK.y, TRACK.dir, h), RED = '#ae504d', DEEP = '#bb3f3d', TEAL = '#2fa38e', R = TRACK.r, L = TRACK.half, W = R + TRACK.lane * TRACK.lanes; // Marks: t to the right, so the grandstand lies at t > 0; the plan has t to the left
  // apron, running surface, infield
  const apron = [...ellipse(L, 0, 1, 1, 0, 40, -90, 90).map(([a, b]) => { const g = Math.atan2(b, a - L) / D2R, r = 47.8 + 2.8 * step01(40, 90, Math.abs(g)); return field(L + (a - L) * r, b * r); }), ...ellipse(-L, 0, 1, 1, 0, 40, 90, 270).map(([a, b]) => { const r = 48.4 + 2.4 * step01(0.72, 0.98, Math.abs(b)); return field(-L + (a + L) * r, b * r); })];
  M.use(LAYER.RUBBER, TEAL).cap(apron, [], h).sweep(apron, [[0.12, -0.02], [0.12, h + 0.02], [0, h + 0.02]], { closed: true, smooth: true });
  for (const q of [[[-73.9, 50.1], [-50, 50.7], [-40, 50.6], [-40, 38], [-77.8, 32.8], [-77.3, 45]], [[40, 50.6], [63.6, 50.3], [68.6, 39.8], [40, 38]], FIELD.corner.map(([s, t]) => [s, -t])]) M.cap(ccwRing(q.map(([s, t]) => field(s, -t))), [], h - 0.004);
  M.use(LAYER.RUBBER, RED).cap(oval(W), [], h + 0.012 * LIFT); K.fill(LAYER.RUBBER, RED, FIELD.sprint[0], FIELD.end, R - 0.3, R + 10 * TRACK.lane + 0.1, 0.014);
  M.use(LAYER.RUBBER, DEEP).cap(oval(R), [], h + 0.018 * LIFT);
  { // weathered paint in the southern segment, worst in its middle
    const D = [...ellipse(L, 0, R - 0.2, R - 0.2, 0, 26, -69, 69)].map((p) => field(...p)), a = new Color(DEEP), b = new Color('#74484a'), c = new Color(), o = [0, 0, 0, LAYER.RUBBER];
    M.use(LAYER.RUBBER, DEEP).terrain(D, 1.4, () => h + 0.021 * LIFT, { paint: (x, y) => { const k = step01(0.52, 0.74, fbm(x / 8 + 3, y / 8, 3) + 0.3 * (fbm(x / 2.3, y / 2.3, 2) - 0.5) + 0.42 * Math.exp(-((x - 456) ** 2 / 130 + (y + 214) ** 2 / 150)) - 0.03); c.copy(a).lerp(b, 0.62 * k); o[0] = Math.sqrt(c.r) * 255; o[1] = Math.sqrt(c.g) * 255; o[2] = Math.sqrt(c.b) * 255; return o; } });
  }
  // grass: mown stripes of four metres between two margins
  const [G0, G1, GW] = FIELD.grass, [S0, SW, SN] = FIELD.stripe, wide = (s) => (Math.abs(s) < L ? GW : Math.sqrt(GW * GW - (Math.abs(s) - L) ** 2)), PALE = '#728a62', DARK = '#495b51';
  const stripe = (tone, a, b) => { const z = h + 0.026 * LIFT, p = wide(a), q = wide(b); M.use(LAYER.TURF, tone).at(TRACK.x, TRACK.y, K.c, K.s, 0).quad([a, z, p], [b, z, q], [b, z, -q], [a, z, -p], [[a, -p], [b, -q], [b, q], [a, p]]); };
  stripe('#66794c', G0, S0); for (let i = 0; i < SN; i++) stripe(i % 2 ? PALE : DARK, S0 + i * SW, S0 + (i + 1) * SW); stripe('#435148', S0 + SN * SW, G1);
  // lanes
  K.ink(INK, 0.09, 0.03);
  for (let k = 0; k <= TRACK.lanes; k++) { const r = R + 0.1 + k * TRACK.lane; M.use(LAYER.PLAIN, INK).sweep(oval(r), [[0.045, h + 0.03 * LIFT], [-0.045, h + 0.03 * LIFT]], { closed: true, smooth: true }); }
  const T10 = R + 0.1 + 10 * TRACK.lane;
  for (let k = 0; k <= 10; k++) { const t = R + 0.1 + k * TRACK.lane; K.bar(FIELD.sprint[0], t, k > 8 ? FIELD.end : -L, t); }
  for (const s of FIELD.sprint) K.bar(s, R + 0.1, s, T10); K.bar(FIELD.end, W, FIELD.end, T10);
  for (let k = 0; k < 10; k++) { const t = -(R + 0.1 + (k + 0.5) * TRACK.lane), o = { size: 0.95, color: INK, key }; C.lettering.line(String(k + 1), { ...o, p: [...field(-67.05, t), h + 0.035 * LIFT], r: rot(1), u: rot(0) }).line(String(k + 1), { ...o, p: [...field(41.75, t), h + 0.035 * LIFT], r: rot(0), u: rot(2) }); }
  const curve = (p, w = 0.09) => { K.ink(INK, w, 0.031); const q = spline(p, { step: 0.8 }); for (let i = 1; i < q.length; i++) K.bar(q[i - 1][0], -q[i - 1][1], q[i][0], -q[i][1]); };
  FIELD.curves.forEach((p) => curve(p));
  for (let k = 0; k < 8; k++) { // staggered starts and relay marks
    const r = R + (k + 0.5) * TRACK.lane, turn = ((k * TRACK.lane * Math.PI) / r) / D2R, mark = (cx, a) => { const x = Math.cos(a * D2R), y = Math.sin(a * D2R); K.bar(cx + x * (r - 0.55), y * (r - 0.55), cx + x * (r + 0.55), y * (r + 0.55)); }; K.ink(INK, 0.07, 0.03);
    mark(L, 90 - turn * 0.98); mark(L, 28 - turn * 0.5); mark(-L, -90 - turn * 0.98); mark(-L, 206 - turn * 0.5); K.bar(-L + 11 - k * 0.12, -(r - 0.55), -L + 11 - k * 0.12, -(r + 0.55)); K.bar(L - 9 + k * 0.1, -(r - 0.55), L - 9 + k * 0.1, -(r + 0.55));
  }
  // football markings
  const [PL, PW] = FIELD.pitch, chalk = '#f2f5f0';
  K.ink(chalk, 0.13, 0.036).rect(-PL, PL, -PW, PW).bar(0, -PW, 0, PW).arc(0, 0, 9.15, 0, 360).disc(LAYER.PLAIN, chalk, 0, 0, 0.16, 0.036);
  for (const e of [-1, 1]) {
    const box = (d, w) => K.rect(Math.min(e * PL, e * (PL - d)), Math.max(e * PL, e * (PL - d)), -w, w);
    box(16.5, 20.16); box(5.5, 9.16); K.arc(e * (PL - 11), 0, 9.15, e < 0 ? -53 : 127, e < 0 ? 53 : 233).disc(LAYER.PLAIN, chalk, e * (PL - 11), 0, 0.16, 0.036);
    for (const t of [-1, 1]) K.arc(e * PL, t * PW, 1, e < 0 ? (t < 0 ? 0 : -90) : t < 0 ? 90 : 180, e < 0 ? (t < 0 ? 90 : 0) : t < 0 ? 180 : 270);
  }
  { // small pitch across the southern half
    const [a, b, m, w] = FIELD.cross; K.ink('#b3c2ae', 0.08, 0.033).bar(a, -w, a, w).bar(a, 0, b, 0).arc(m, 0, 6.05, 0, 360).disc(LAYER.PLAIN, '#b3c2ae', m, 0, 0.12, 0.033);
    for (const e of [-1, 1]) K.bar(m - 12.7, e * w, m - 12.7, e * (w - 10)).bar(m + 12.6, e * w, m + 12.6, e * (w - 10)).bar(m - 12.7, e * (w - 10), m + 12.6, e * (w - 10)).bar(m - 6.7, e * w, m - 6.7, e * (w - 4)).bar(m + 6.7, e * w, m + 6.7, e * (w - 4)).bar(m - 6.7, e * (w - 4), m + 6.7, e * (w - 4)).arc(m, e * (w - 9.1), 6.05, e > 0 ? 189 : 9, e > 0 ? 351 : 171).disc(LAYER.PLAIN, '#b3c2ae', m, e * (w - 9.1), 0.12, 0.033).arc(a, e * w, 1, e > 0 ? 270 : 0, e > 0 ? 360 : 90);
  }
  for (const [s, w, d] of FIELD.goals) for (const e of [-1, 1]) sideGoal(P, K, s, e * PW, e, w, d);
  for (const s of FIELD.benches) { const F = new Face(P, ...K.pt(s, 35.35), K.c, K.s); F.M.use(LAYER.POWDER, '#2c5f5a').box(-1, 1, h + 0.35, h + 0.42, -0.24, 0.24, 0).box(-1, 1, h + 0.42, h + 0.85, 0.18, 0.24, 0).box(-0.9, -0.82, h, h + 0.35, -0.2, 0.2, 0).box(0.82, 0.9, h, h + 0.35, -0.2, 0.2, 0); }
  // northern segment: long jump, pole vault, steeplechase
  for (const [s, t] of FIELD.pits) K.fill(LAYER.STUCCO, '#efe3da', s - 1.4, s + 1.4, -t - 3.9, -t + 3.9, 0.034).ink('#f3efe9', 0.12, 0.036).rect(s - 1.42, s + 1.42, -t - 3.92, -t + 3.92);
  for (const s of FIELD.runways) { K.ink(INK, 0.08, 0.031).bar(s - 0.61, -22.2, s - 0.61, 22.2).bar(s + 0.61, -22.2, s + 0.61, 22.2); for (const [t, w] of FIELD.boards) K.ink(INK, w, 0.032).bar(s - 0.6, -t, s + 0.6, -t); }
  { const [a, b, t0, t1] = FIELD.vault, m = (a + b) / 2; K.ink(INK, 0.08, 0.031).bar(a, -t0, a, -t1).bar(b, -t0, b, -t1).bar(m - 3, -14.9, m + 3, -14.9); K.fill(LAYER.PLAIN, '#e6dfd8', m - 0.3, m + 0.3, -14.4, -13.4, 0.034); }
  FIELD.chase.forEach((p) => curve(p));
  { const [a, b, t] = FIELD.hurdle, [w0, w1, u0, u1] = FIELD.water, F = new Face(P, ...K.pt(a, -t), K.c, K.s); K.fill(LAYER.CONCRETE, '#968a85', w0, w1, -u0, -u1, 0.034);
    for (let i = 0; i < 9; i++) F.M.use(LAYER.POWDER, i % 2 ? '#4a4f55' : '#eceeec').box((i * (b - a)) / 9, ((i + 1) * (b - a)) / 9, h + 0.78, h + 0.91, -0.07, 0.07, 0); for (const s of [0.3, b - a - 0.3]) F.M.use(LAYER.POWDER, '#dfe2e0').box(s - 0.05, s + 0.05, h, h + 0.8, -0.05, 0.05, BOTTOM).box(s - 0.05, s + 0.05, h, h + 0.07, -0.6, 0.6, BOTTOM); }
  C.lettering.line('HKUST(GZ)', { p: [...field(56.9, 0), h + 0.035 * LIFT], r: rot(1), u: rot(0), size: 4.35, color: '#f4efe9', key, gap: 0.24, font: 'light' }).line('香港科大(广州)', { p: [...field(61.2, -0.2), h + 0.035 * LIFT], r: rot(1), u: rot(0), size: 3.75, color: '#f4efe9', key, gap: 0.16 });
  // fence round the southern and eastern side
  const east = ([a, b]) => { const r = 48.2 + 2.75 * step01(0.88, 0.99, b); return field(L + (a - L) * r, b * r); };
  const F0 = [...ellipse(L, 0, 1, 1, 0, 20, -59, 40).map(east), field(78.5, 31.3), field(80.7, 35), field(68.7, 45.2), ...ellipse(L, 0, 1, 1, 0, 6, 64, 90).map(east), ...FLAGS.fence, ...ellipse(-L, 0, 1, 1, 0, 26, 90, 254).map(([a, b]) => field(-L + (a + L) * (49.6 + 1.35 * step01(0.6, 0.98, b)), b * (49.6 + 1.35 * step01(0.6, 0.98, b))))];
  meshFence(null, P, F0, 0, { h: 2.1, closed: false, tone: '#2b3a38', opacity: 150, post: '#66737a' });
  for (const e of [-1, 1]) goal(P, K, e * (PL + 0.05), 0, e, 7.32, 2.44, 2.1); // after the fence: seen from the field the nets hang in front of it
  flags(C, P, TEAL, h);
  for (const [x, y] of MASTS) mast(C, x, y);
  C.solid(key, oval(W, 20), -0.05, 0.16, { walk: false, sky: false });
  C.addFootprint(key, oval(W, 30)); C.anchors.set(key, { x: TRACK.x, y: TRACK.y, h: 6 });
  C.noTrees.insertBox(384, -242, 512, -56, { ring: oval(51.5, 24) });
  function rot(k) { const c = Math.cos(TRACK.dir * D2R), s = Math.sin(TRACK.dir * D2R); return k === 1 ? [s, -c, 0] : k ? [-s, c, 0] : [c, s, 0]; } // 0 along the axis, 1 to its right (west), 2 to its left
}

/** White platform of the flagpoles in a recess of the fence, with its three steps towards the track and pale cabinets behind it. */
function flags(C, P, teal, h) {
  const M = P.M, [a, , , d] = FLAGS.top, z = 0.68, dir = Math.atan2(-7.42, 2), c = Math.cos(dir), s = Math.sin(dir);
  M.use(LAYER.RUBBER, teal).cap(ccwRing(FLAGS.fence), [], h - 0.004);
  M.use(LAYER.STONE, '#dfe0dd').walls(ccwRing(FLAGS.top), h, z).cap(ccwRing(FLAGS.top), [], z, { ang: dir }).use(LAYER.POWDER, '#eef0ee');
  for (const [p, q] of [[a, FLAGS.top[1]], [d, FLAGS.top[2]]]) M.sweep([p, q], [[0.09, z], [0.09, z + 0.02], [-0.09, z + 0.02], [-0.09, z]], { caps: true }); // lighter rims along both sides
  const [p0, p1, p2, p3] = FLAGS.steps; // out to in
  for (let i = 0; i < 3; i++) { const k = i / 3, m = (u, v) => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k], r = ccwRing([m(p0, p3), m(p1, p2), p2, p3]), top = h + ((z - h) * (i + 1)) / 4; M.use(LAYER.STONE, '#e6e4e2').walls(r, h, top).cap(r, [], top); }
  for (const [x, y, l, w, up] of FLAGS.boxes) M.at(x, y, c, s, 0).use(LAYER.POWDER, '#eff1f1').box(-l / 2, l / 2, h, h + up - 0.12, -w / 2, w / 2, TOP | BOTTOM).quad([-l / 2, h + up - 0.12, w / 2], [l / 2, h + up - 0.12, w / 2], [l / 2 - 0.12, h + up, w / 2 - 0.12], [-l / 2 + 0.12, h + up, w / 2 - 0.12]).quad([l / 2, h + up - 0.12, -w / 2], [-l / 2, h + up - 0.12, -w / 2], [-l / 2 + 0.12, h + up, -w / 2 + 0.12], [l / 2 - 0.12, h + up, -w / 2 + 0.12]).quad([l / 2, h + up - 0.12, w / 2], [l / 2, h + up - 0.12, -w / 2], [l / 2 - 0.12, h + up, -w / 2 + 0.12], [l / 2 - 0.12, h + up, w / 2 - 0.12]).quad([-l / 2, h + up - 0.12, -w / 2], [-l / 2, h + up - 0.12, w / 2], [-l / 2 + 0.12, h + up, w / 2 - 0.12], [-l / 2 + 0.12, h + up, -w / 2 + 0.12]).quad([-l / 2 + 0.12, h + up, w / 2 - 0.12], [l / 2 - 0.12, h + up, w / 2 - 0.12], [l / 2 - 0.12, h + up, -w / 2 + 0.12], [-l / 2 + 0.12, h + up, -w / 2 + 0.12]);
  FLAGS.poles.forEach(([x, y, top, tint], i) => { // plain flags, hanging in light wind
    M.use(LAYER.GLOSS, '#d9dddd').cyl(x, y, z, top, 0.08, 0.045, 9).cyl(x, y, top, top + 0.14, 0.09, 0.02, 8).use(LAYER.STONE, '#c9ccc9').cyl(x, y, z, z + 0.12, 0.2, 0.16, 10).use(LAYER.STUCCO, tint);
    const w = (u) => 0.17 * Math.sin(u * 5.2 + i) * u; for (const flip of [false, true]) M.grid(8, 3, (u, v) => { const q = 0.05 + u * 1.7; return [x - q * 0.42 + w(u) * 0.8, y - q * 0.86 - w(u) * 0.4, top - 1.75 + v * (1.6 - 0.1 * u) - 0.75 * u * u]; }, { flip });
  });
  C.addBlocker(FLAGS.top, 0, C.walkBlockers, [], { top: z }); C.solid('TRACK', ccwRing(FLAGS.top), 0, z, { walk: false, pick: false });
}

function goal(P, K, s, t, e, w, hh, d) {
  const M = P.M.use(LAYER.POWDER, '#f0f2f2'), z = K.h + 0.03, q = (a, b, c) => [...K.pt(a, b), z + c], a = t - w / 2, b = t + w / 2;
  M.tube([q(s, a, 0), q(s, a, hh), q(s, b, hh), q(s, b, 0)], 0.06, 8); for (const g of [a, b]) M.tube([q(s, g, hh), q(s + e * d * 0.5, g, hh - 0.1), q(s + e * d, g, 0)], 0.03, 6);
  M.tube([q(s + e * d, a, 0.03), q(s + e * d, b, 0.03)], 0.03, 6);
  P.T.at(0, 0, 1, 0, 0).use(70, '#eef2f2'); const V = (p) => [p[0], p[2], -p[1]];
  P.T.quad(V(q(s + e * d, a, 0)), V(q(s + e * d, b, 0)), V(q(s + e * d * 0.5, b, hh - 0.1)), V(q(s + e * d * 0.5, a, hh - 0.1))).quad(V(q(s + e * d * 0.5, a, hh - 0.1)), V(q(s + e * d * 0.5, b, hh - 0.1)), V(q(s, b, hh)), V(q(s, a, hh)));
}
function sideGoal(P, K, s, t, e, w, d) { const m = P.M.use(LAYER.POWDER, '#eceeee'), z = K.h + 0.03, l = w / 2, q = (a, b, c) => [...K.pt(a, b), z + c]; m.tube([q(s - l, t, 0), q(s - l, t, 2), q(s + l, t, 2), q(s + l, t, 0)], 0.045, 6); for (const a of [-l, l]) m.tube([q(s + a, t, 2), q(s + a, t + e * d, 0)], 0.025, 5); m.tube([q(s - l, t + e * d, 0.03), q(s + l, t + e * d, 0.03)], 0.025, 5); }

/** Floodlight mast: tapered pole, two service rings, three rows of lamps facing the field. */
function mast(C, x, y) {
  const P = C.part('TRACK', 'masts'), M = P.M, H = 36, a = Math.atan2(TRACK.y - y, TRACK.x - x), F = new Face(P, x, y, -Math.sin(a), Math.cos(a)); // t towards the field
  M.use(LAYER.POWDER, '#a9b2b6').cyl(x, y, 0, 0.5, 0.85, 0.8, 16).cyl(x, y, 0, H, 0.42, 0.2, 14); M.use(LAYER.POWDER, '#8e989d').cyl(x, y, 1.1, 2.6, 0.5, 0.5, 14);
  const m = F.M.use(LAYER.POWDER, '#7f898e'); for (let r = 0; r < 4; r++) { const h = H - 3.4 + r * 1.35; m.box(-2.2, 2.2, h - 0.05, h + 0.05, -0.05, 0.05, 0); for (let i = 0; i < 4; i++) { const s = -1.8 + i * 1.2; F.M.use(LAYER.POWDER, '#3f474c').quad([s - 0.42, h - 0.1, 0.62], [s + 0.42, h - 0.1, 0.62], [s + 0.42, h + 0.62, 0.12], [s - 0.42, h + 0.62, 0.12]).box(s - 0.42, s + 0.42, h - 0.12, h + 0.6, 0, 0.12, 0).use(LAYER.GLOW, '#fbfdff').quad([s - 0.36, h - 0.05, 0.64], [s + 0.36, h - 0.05, 0.64], [s + 0.36, h + 0.55, 0.22], [s - 0.36, h + 0.55, 0.22]); } }
  F.M.use(LAYER.POWDER, '#7f898e').box(-0.06, 0.06, H - 4, H + 1.4, -0.12, 0.0, 0).box(-1.5, 1.5, H - 4.6, H - 4.5, -0.8, 0.6, 0);
  C.lampSpots.push({ x: x + Math.cos(a) * 30, y: y + Math.sin(a) * 30, h: 30, r: 52, color: '#f3f8ff', power: 1.6 });
  C.addBlocker([[x - 0.9, y - 0.9], [x + 0.9, y - 0.9], [x + 0.9, y + 0.9], [x - 0.9, y + 0.9]], 0, C.walkBlockers, [], { top: H });
}

// ------------------------------------------------------------------ courts
const slab = (M, ring, h, tone) => M.use(LAYER.COURT, tone).cap(ring, [], h).use(LAYER.CONCRETE, '#bdbdb7').sweep(ring, [[0.16, -0.02], [0.16, h + 0.02], [0, h + 0.02], [0, h - 0.01]], { closed: true });
const ccwRing = (r) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a < 0 ? r.slice().reverse() : r; };
const mid = (r) => [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length];

function finish(C, key, ring, h = 5) { C.solid(key, ring, -0.05, 0.15, { walk: false, sky: false }); C.addFootprint(key, ring); const [x, y] = mid(ring); C.anchors.set(key, { x, y, h }); const X = ring.map((p) => p[0]), Y = ring.map((p) => p[1]); C.noTrees.insertBox(Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y), { ring }); }

function tennisEast(C) {
  const key = 'TENNIS', P = C.part(key), M = P.M, h = 0.12, r = ccwRing(TENNIS_E.fence); P.group = 'ground';
  slab(M, r, h, '#477857'); for (const c of TENNIS_E.courts) tennis(P, ...c, h, '#3a77ba');
  meshFence(C, P, r, h, { gates: [[1, 20, 22]], tone: '#22433c', opacity: 200 });
  for (const [x, y] of TENNIS_E.poles) courtLight(C, P, x, y, h);
  for (const [x, y] of [[354.7, -152.2], [357.7, -172.1], [350.6, -134.6], [361, -190]]) { const F = new Face(P, x, y, 0.983, 0.184); F.M.use(LAYER.POWDER, '#dfe3df').box(-1, 1, h + 1.95, h + 2.02, -0.7, 0.7, 0).use(LAYER.POWDER, '#2c4b40').box(-0.9, 0.9, h + 0.42, h + 0.48, -0.25, 0.25, 0); for (const s of [-0.9, 0.9]) F.M.use(LAYER.POWDER, '#7f8a8c').box(s - 0.03, s + 0.03, h, h + 1.95, -0.03, 0.03, 0); }
  finish(C, key, r);
}

function courtGroup(C) {
  const key = 'COURTS', P = C.part(key), M = P.M, h = 0.12, r = ccwRing(COURTS.slab); P.group = 'ground';
  const GREEN = '#0a9866', VOLLEY = '#3fa3d5';
  slab(M, r, h, GREEN);
  for (const c of COURTS.tennis) tennis(P, ...c, h, '#0ea0e8');
  for (const c of COURTS.basketball) basketball(P, ...c, h, { floor: '#3c88bc', paint: '#d2353c' });
  for (const c of COURTS.badminton) badminton(P, ...c, h, '#2e7fb6');
  for (const [x, y, d] of COURTS.volley) new Marks(M, x, y, d, h).fill(LAYER.COURT, VOLLEY, -9.05, 9.05, -4.55, 4.55, 0.006).ink(INK, 0.06).rect(-9, 9, -4.5, 4.5).bar(0, -4.5, 0, 4.5).bar(-3, -4.5, -3, 4.5).bar(3, -4.5, 3, 4.5);
  { // earth washed over the northern courts, and its dust, which thins out towards the south
    const ring = ccwRing(COURTS.earth[0]), [A, B, , D] = COURTS.slab, l = Math.hypot(D[0] - A[0], D[1] - A[1]), u = [(D[0] - A[0]) / l, (D[1] - A[1]) / l], far = (p, d) => [p[0] + u[0] * d, p[1] + u[1] * d];
    const inside = COURTS.volley.map(([x, y, d]) => { const c = Math.cos(d * D2R), s = Math.sin(d * D2R); return (px, py) => Math.abs((px - x) * c + (py - y) * s) < 9.05 && Math.abs((py - y) * c - (px - x) * s) < 4.55; });
    const blue = new Color(VOLLEY), green = new Color(GREEN), dust = new Color('#c4a996'), c = new Color(), o = [0, 0, 0, LAYER.COURT];
    const away = (x, y) => { if (pointInRing(x, y, ring)) return 0; let m = 99; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dy = b[1] - a[1], f = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(x - a[0] - dx * f, y - a[1] - dy * f)); } return m; };
    M.use(LAYER.COURT, GREEN).terrain(ccwRing([far(A, 0.1), far(B, 0.1), far(B, 25), far(A, 25)]), 0.45, () => h + 0.009 * LIFT, { paint: (x, y) => { const d = away(x, y), k = step01(-0.1, 0.8, 0.28 - d / 6 + 1.15 * fbm(x / 3.4, y / 3.4, 3) + 0.4 * fbm(x / 0.9, y / 0.9, 2)); c.copy(inside.some((f) => f(x, y)) ? blue : green).lerp(dust, Math.min(0.97, k)); o[0] = Math.sqrt(c.r) * 255; o[1] = Math.sqrt(c.g) * 255; o[2] = Math.sqrt(c.b) * 255; return o; } });
    for (const q of COURTS.earth) { const e = fray(ccwRing(q), 1.2), edge = edgeDistance([e], 2.4); M.use(LAYER.STUCCO, '#c9ae9b').terrain(e, 0.8, (x, y) => h + 0.016 * LIFT + 0.13 * (edge(x, y) / 2.4) * (0.6 + 0.4 * fbm(x / 1.9, y / 1.9, 2)), { tones: ['#b89b87', '#c9ae9b', '#d8c1b0'], tint: (x, y) => 0.5 + 1.7 * (fbm(x / 3.1 + 4, y / 3.1, 3) - 0.5) }); }
  }
  COURTS.fences.forEach((f, i) => meshFence(C, P, ccwRing(f), h, { gates: [[1, 6, 8], [3, 6, 8]], h: i > 1 ? 3 : 4, tone: '#1c3a30', opacity: i === 1 ? 110 : 205 }));
  for (const [x, y] of COURTS.poles) courtLight(C, P, x, y, h); for (const [x, y] of [[255.4, -103.6], [268.4, -110.6], [246, -120], [262.6, -129.8], [287.6, -141]]) courtLight(C, P, x, y, h);
  // parking strip beside the courts
  M.use(LAYER.POUR, '#bcbbb5').cap(ccwRing(COURTS.parking), [], 0.02);
  { const [a, b, , d] = COURTS.parking, F = Face.between(P, d, a), W = Math.hypot(b[0] - a[0], b[1] - a[1]), K = new Marks(M, d[0], d[1], Math.atan2(F.uy, F.ux) / D2R, 0.03); K.ink('#eceae4', 0.1, 0); for (let s = 4; s < F.len - 3; s += 2.7) K.bar(s, 0.8, s, 5.4); K.bar(4, 5.4, F.len - 3, 5.4); void W; }
  finish(C, key, r, 6);
}

function basketNorth(C) {
  const key = 'BBALL_N', P = C.part(key), M = P.M, h = 0.12, r = ccwRing(BASKET_N.ring); P.group = 'ground';
  slab(M, r, h, '#c3cbc2'); M.use(LAYER.COURT, '#83b3a5').cap(offsetRing(r, -0.75), [], h + 0.003 * LIFT); basketball(P, ...BASKET_N.court, h, { floor: '#cf7484', paint: '#8f4b4c', post: '#2c7a68' });
  const [x, y, deg] = BASKET_N.court, along = new Marks(M, x, y, deg, h); // badminton across it: white with a net in the middle, faint towards both ends
  for (const [s, tone] of [[0, INK], [-9, '#ecc3b0'], [9, '#ecc3b0']]) { const K = new Marks(M, ...along.pt(s, 0), deg + 90, h).ink(tone, 0.06, 0.018); shuttle(K); if (!s) net(P, K, 3.05, 1.52); }
  meshFence(C, P, r, h, { h: 3.6, tone: '#dfe5e2', opacity: 34, post: '#9aa9a4', gates: [[0, 8, 10]] });
  for (const p of BASKET_N.lights) courtLight(C, P, ...p, h, 11.7, deg * D2R);
  finish(C, key, r);
}
void shift; void arc;
