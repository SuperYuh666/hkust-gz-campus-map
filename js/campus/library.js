// Library: six storeys behind white fins that grow towards the top of every storey and shift from storey to storey: the upper
// half of a storey is glass with slats before its head, the lower half a dark slatted panel; large lattice windows, and a parabolic arch through which the water channel passes. The roof is shown unfinished,
// as in the capture (data/core-plan.js, LIB_ROOF). Shapes and heights are read off the reference views; the rooms behind the
// glass are invented.
import { Face, LAYER, ROOM, BACK, TOP, BOTTOM, LEFT, RIGHT, along, fins } from '../build/facade.js';
import { spline, ellipse, shift, scatter, pathLength, fbm } from '../build/shape.js';
import { encodeColor } from '../build/mesher.js';
import { roomAttr, OPEN } from '../materials/glass.js';
import { LIB_ROOF } from '../data/core-plan.js';
import { ccw } from './campus.js';
import { lawn } from './hub.js';
import { boulder } from './site.js';

const Z = [0, 4.7, 9.3, 13.9, 18.6, 23.3, 27.1], ROOF = 27, TOP_H = 27.85, STEP = 1.2, D2R = Math.PI / 180;
const WHITE = '#eef0f0', FIN = '#e8eaea', SLATE = '#66717e';
const arch = (W, H, p) => (x) => (Math.abs(x) >= W ? -1 : H * (1 - (Math.abs(x) / W) ** p));

/** A façade along a curved line: positions by distance s, height and depth. */
class Curve {
  constructor(path) { this.path = path; this.pts = along(path, 0.4); this.L = pathLength(path); }
  at(s) { const i = Math.max(0, Math.min(this.pts.length - 1, Math.round((s / this.L) * (this.pts.length - 1)))), p = this.pts[i], d = s - p[4]; return [p[0] + p[2] * d, p[1] + p[3] * d, p[2], p[3]]; }
  p(s, t = 0) { const [x, y, ux, uy] = this.at(s); return [x + uy * t, y - ux * t]; }
  frame(M, s) { const [x, y, ux, uy] = this.at(s); return M.at(x, y, ux, uy, 0); }
  quad(M, ...c) { M.at(0, 0, 1, 0, 0).quad(...c.map(([s, h, t]) => { const [x, y] = this.p(s, t); return [x, h, -y]; })); }
}

// openings of a side: `oval` lattice windows, `bowl` half ellipses hanging from the roof line, `arcs` thin lines over a base
const SOUTH = { arch: 51.8, oval: { s: 29.3, h: 16.4, a: 10.4, b: 6.3 }, bowl: { s: 77.2, a: 16, b: 7.35 }, small: { s: 89.8, a: 5.1, b: 2.7 }, canopies: [] };
const NORTH = { arch: 47.3, oval: { s: 70.8, h: 15, a: 6.3, b: 3.6 }, bowl: { s: 30.5, a: 15.5, b: 7.15 }, canopies: [[6, 18], [66, 71.6], [81, 92]] };
const THIN = arch(20.6, 9.7, 2.4), OUTER = arch(15.2, 9.2, 2.5), INNER = arch(12.5, 7.7, 2.6);

function side(C, P, path, S) {
  const K = new Curve(path), L = K.L, M = P.M, G = P.G, x = (s) => s - S.arch;
  // lattice regions as height ranges at s
  const cuts = (s) => {
    const o = [], { oval, bowl, small } = S;
    if (Math.abs(s - oval.s) < oval.a) { const d = oval.b * Math.sqrt(1 - ((s - oval.s) / oval.a) ** 2); o.push([oval.h - d, oval.h + d]); }
    if (Math.abs(s - bowl.s) < bowl.a) o.push([TOP_H - bowl.b * (1 - Math.abs((s - bowl.s) / bowl.a) ** 2.3) ** 0.62, TOP_H + 1]);
    if (THIN(x(s)) > 0) o.push([-1, THIN(x(s))]);
    if (small && Math.abs(s - small.s) < small.a) o.push([-1, small.b * (1 - ((s - small.s) / small.a) ** 2)]);
    return o;
  };
  const rim = (s) => (Math.abs(s - S.bowl.s) < S.bowl.a ? TOP_H - S.bowl.b * (1 - Math.abs((s - S.bowl.s) / S.bowl.a) ** 2.3) ** 0.62 : 1e3); // lower edge of the half ellipse
  const floorTo = (s) => Math.max(0.05, INNER(x(s)) > 0 ? INNER(x(s)) + 0.35 : 0.05);

  for (let i = 0; i < 6; i++) {
    const z0 = Z[i], z1 = Z[i + 1];
    // glass in modules, cut out along the arch
    const n = Math.round(L / STEP), d = L / n, head = i === 0 ? z0 : i === 5 ? z1 : z0 + 0.52 * (z1 - z0); // the ground floor is all glass, the top storey only in the half ellipse
    G.use(0, i === 5 ? '#93a2a8' : '#9aa9ad').roomType(roomAttr(ROOM.LIBRARY, 7.2, z1 - z0, 12, i + 2));
    for (let k = 0; k < n; k++) {
      const h0 = Math.max(z0, Math.min(floorTo(k * d), floorTo((k + 1) * d)));
      if (h0 >= z1 - 0.05) continue;
      const [ax, ay] = K.p(k * d), [bx, by] = K.p((k + 1) * d), l = Math.hypot(bx - ax, by - ay);
      const ux = (bx - ax) / l, uy = (by - ay) / l, a = Math.max(h0, Math.min(head, rim(k * d))), b = Math.max(h0, Math.min(head, rim((k + 1) * d))), u = k * d;
      if (Math.max(a, b) > h0 + 0.02) M.at(ax, ay, ux, uy, 0).use(LAYER.LOUVER, SLATE).quad([0, h0, 0.03], [l, h0, 0.03], [l, b, 0.03], [0, a, 0.03]);
      if (Math.min(a, b) < z1 - 0.02) G.at(ax, ay, ux, uy, 0).quad([0, a, 0], [l, b, 0], [l, z1, 0], [0, z1, 0], [[u, a - z0], [u + l, b - z0], [u + l, z1 - z0], [u, z1 - z0]]);
      if (i && i < 5 && rim(u) > z1 && rim(u + d) > z1) P.T.at(ax, ay, ux, uy, 0).use(OPEN.SLATS, '#a9b2b8').quad([0, z1 - 1.35, 0.13], [l, z1 - 1.35, 0.13], [l, z1 - 0.42, 0.13], [0, z1 - 0.42, 0.13]);
    }
    // dark spandrel on the slab edge
    if (i) for (let k = 0; k < n; k++) if (floorTo((k + 0.5) * d) < z0) { const [ax, ay] = K.p(k * d), [bx, by] = K.p((k + 1) * d), l = Math.hypot(bx - ax, by - ay); M.at(ax, ay, (bx - ax) / l, (by - ay) / l, 0).use(LAYER.POWDER, '#4b5259').box(0, l, z0 - 0.42, z0 + 0.12, 0, 0.1, BACK | LEFT | RIGHT); }
    // fins: shallow at the foot, deep at the head of the storey
    M.use(LAYER.POWDER, FIN);
    const m = Math.floor((L - 0.6) / STEP), off = (L - m * STEP) / 2 + (i % 2 ? STEP / 2 : 0), H = z1 - z0;
    for (let k = 0; k <= m; k++) {
      const s = off + k * STEP;
      if (s > L - 0.1) continue;
      let seg = [[z0 + 0.1, z1 - 0.1 + (i === 5 ? 0.6 : 0)]];
      for (const [c0, c1] of cuts(s)) seg = seg.flatMap(([a, b]) => (c1 <= a || c0 >= b ? [[a, b]] : [[a, c0], [c1, b]].filter(([p, q]) => q - p > 0.12)));
      K.frame(M, s);
      for (const [a, b] of seg) {
        const ta = 0.2 + 0.62 * ((a - z0) / H), tb = 0.2 + 0.62 * ((b - z0) / H), w = 0.11;
        M.quad([-w, a, ta], [w, a, ta], [w, b, tb], [-w, b, tb]);
        M.quad([-w, a, 0], [-w, a, ta], [-w, b, tb], [-w, b, 0]);
        M.quad([w, a, ta], [w, a, 0], [w, b, 0], [w, b, tb]);
        M.quad([-w, b, tb], [w, b, tb], [w, b, 0], [-w, b, 0]);
      }
    }
  }

  // ---- lattices
  const bar = (s0, s1, h, t = 0.42, r = 0.035) => { // horizontal slat that follows the curve
    const n = Math.max(1, Math.round((s1 - s0) / 6)), pts = [];
    for (let k = 0; k <= n; k++) pts.push(K.p(s0 + ((s1 - s0) * k) / n));
    M.sweep(pts, [[t - 0.12, h - r], [t, h - r], [t, h + r], [t - 0.12, h + r]], {});
  };
  const post = (s, h0, h1, w = 0.05) => { if (h1 - h0 > 0.15) K.frame(M, s).box(-w, w, h0, h1, 0.05, 0.38, BACK | TOP | BOTTOM); };
  const { oval, bowl, small } = S;
  M.use(LAYER.POWDER, FIN);
  for (let s = oval.s - oval.a + 0.6; s < oval.s + oval.a; s += STEP) { const d = oval.b * Math.sqrt(1 - ((s - oval.s) / oval.a) ** 2); post(s, oval.h - d, oval.h + d, 0.08); }
  M.use(LAYER.POWDER, '#b4bbc0');
  for (let h = oval.h - oval.b + 0.35; h < oval.h + oval.b; h += h < oval.h ? 0.62 : 0.8) { const d = oval.a * Math.sqrt(Math.max(0, 1 - ((h - oval.h) / oval.b) ** 2)); if (d > 0.4) bar(oval.s - d, oval.s + d, h, 0.4, 0.025); }
  const rimO = [];
  for (let k = 0; k <= 60; k++) { const a = (k / 60) * Math.PI * 2, s = oval.s + Math.cos(a) * oval.a; const [x0, y0] = K.p(s, 0.42); rimO.push([x0, y0, oval.h + Math.sin(a) * oval.b]); }
  M.use(LAYER.POWDER, WHITE).tube(rimO, 0.2, 8, { caps: false });
  // after dark the outlines glow: a strip of light in front of every rim
  const LIGHT = '#ffedc4', glowing = (pts, w, power) => C.shine.line(pts, (p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], [, , ux, uy] = K.at(at[i]), s = (b[0] - a[0]) * ux + (b[1] - a[1]) * uy, h = b[2] - a[2], l = Math.hypot(s, h) || 1; return [(-h / l) * ux, (-h / l) * uy, s / l]; }, w, LIGHT, power);
  let at = [];
  { const o = []; for (let k = 0; k <= 72; k++) { const a = (k / 72) * Math.PI * 2, s = oval.s + Math.cos(a) * oval.a, [x0, y0] = K.p(s, 0.66); o.push([x0, y0, oval.h + Math.sin(a) * oval.b]); at.push(s); } o[72] = o[0]; glowing(o, 0.2, 1.7); }
  const bh = (s) => TOP_H - bowl.b * (1 - Math.abs((s - bowl.s) / bowl.a) ** 2.3) ** 0.62;
  M.use(LAYER.POWDER, FIN);
  for (let s = bowl.s - bowl.a + 0.6; s < bowl.s + bowl.a; s += STEP) post(s, bh(s), TOP_H, 0.09);
  M.use(LAYER.POWDER, '#c6ccd0');
  for (let h = TOP_H - bowl.b + 0.4; h < TOP_H; h += 0.54) { // widest at the top
    const f = (TOP_H - h) / bowl.b, d = bowl.a * (1 - f ** (1 / 0.62)) ** (1 / 2.3);
    if (d > 0.4) bar(bowl.s - d, bowl.s + d, h);
  }
  const rimB = [];
  for (let k = 0; k <= 40; k++) { const s = bowl.s - bowl.a + (2 * bowl.a * (0.5 - 0.5 * Math.cos((k / 40) * Math.PI))), [x0, y0] = K.p(s, 0.4); rimB.push([x0, y0, bh(s)]); }
  M.use(LAYER.POWDER, WHITE).tube(rimB, (f) => 0.14 + 0.26 * Math.sin(f * Math.PI), 8);
  { at = []; const o = []; for (let k = 0; k <= 56; k++) { const s = bowl.s - bowl.a + (2 * bowl.a * (0.5 - 0.5 * Math.cos((k / 56) * Math.PI))), [x0, y0] = K.p(s, 0.84); o.push([x0, y0, bh(s)]); at.push(s); } glowing(o, 0.2, 1.7); }

  // ---- thin arc and the lattice between it and the arch
  const line = (f, a, r, t) => { const o = []; for (let k = 0; k <= 48; k++) { const u = -Math.cos((k / 48) * Math.PI) * a, [x0, y0] = K.p(S.arch + u, t); o.push([x0, y0, Math.max(0, f(u))]); } M.use(LAYER.POWDER, WHITE).tube(o, r, 7); };
  line((u) => 9.7 * (1 - (Math.abs(u) / 20.6) ** 2.4), 20.6, 0.13, 0.5);
  M.use(LAYER.POWDER, FIN);
  for (let u = -20; u <= 20; u += STEP) { const a = Math.max(0, OUTER(u)), b = THIN(u); post(S.arch + u, a, b); }
  for (let h = 0.4; h < 8.6; h += 0.62) for (const sg of [-1, 1]) {
    const b = 20.6 * (1 - h / 9.7) ** (1 / 2.4), a = h < 9.2 ? 15.2 * (1 - h / 9.2) ** (1 / 2.5) : 0;
    if (b - a > 0.5) bar(S.arch + (sg < 0 ? -b : a), S.arch + (sg < 0 ? -a : b), h);
  }
  // white shell of the arch: face, outer edge, soffit three metres deep
  M.use(LAYER.STUCCO, '#f2f2ef');
  const N = 56, o = [], q = [];
  for (let k = 0; k <= N; k++) { const a = Math.PI * (1 - k / N), c = Math.cos(a); o.push([S.arch + c * 15.2, 9.2 * (1 - Math.abs(c) ** 2.5)]); q.push([S.arch + c * 12.5, 7.7 * (1 - Math.abs(c) ** 2.6)]); }
  for (let k = 0; k < N; k++) {
    const [a, b, c, d] = [q[k], q[k + 1], o[k + 1], o[k]], T = 0.62;
    K.quad(M, [a[0], a[1], T - 0.25], [b[0], b[1], T - 0.25], [c[0], c[1], T], [d[0], d[1], T]);
    K.quad(M, [d[0], d[1], T], [c[0], c[1], T], [c[0], c[1], 0], [d[0], d[1], 0]);
    K.quad(M, [a[0], a[1], -3.4], [b[0], b[1], -3.4], [b[0], b[1], T - 0.25], [a[0], a[1], T - 0.25]);
  }
  if (small) {
    const o2 = [];
    for (let k = 0; k <= 24; k++) { const u = -Math.cos((k / 24) * Math.PI), [x0, y0] = K.p(small.s + u * small.a, 0.5); o2.push([x0, y0, small.b * (1 - u * u)]); }
    M.use(LAYER.POWDER, WHITE).tube(o2, 0.11, 7);
    M.use(LAYER.POWDER, FIN);
    for (let u = -4.2; u <= 4.3; u += STEP) post(small.s + u, 0, small.b * (1 - (u / small.a) ** 2));
  }
  for (const [a, b] of S.canopies) {
    const n = Math.max(1, Math.round((b - a) / 5)), pts = [];
    for (let k = 0; k <= n; k++) pts.push(K.p(a + ((b - a) * k) / n));
    M.use(LAYER.POWDER, WHITE).sweep(pts, [[0, 3.0], [2.2, 3.05], [2.2, 3.3], [0, 3.35]], { caps: true });
    const m = (a + b) / 2; C.lampSpots.push({ x: K.p(m, 1.4)[0], y: K.p(m, 1.4)[1], h: 3, r: 8, color: '#ffe2b8', power: 1 });
  }
  M.use(LAYER.POWDER, '#dfe2e3').sweep(path, [[0.1, TOP_H - 0.3], [0.42, TOP_H - 0.26], [0.42, TOP_H], [-0.55, TOP_H], [-0.55, ROOF]], { smooth: true }); // parapet
  return K;
}

/** Rounded box for the plant: ribbed grey sheet, white rim, screed on top. */
function plantBox(M, [x, y, hl, hw, deg, r], h0, h1) {
  const c = Math.cos(deg * D2R), s = Math.sin(deg * D2R), ring = [];
  for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let k = 0; k <= 8; k++) {
    const a = (a0 + (k / 8) * 90) * D2R, u = sx * (hl - r) + Math.cos(a) * r, v = sy * (hw - r) + Math.sin(a) * r;
    ring.push([x + u * c - v * s, y + u * s + v * c]);
  }
  M.use(LAYER.SEAM, '#a0a6ab').walls(ring, h0, h1 - 0.4, { smooth: true });
  M.use(LAYER.POWDER, '#e3e7ea').sweep(ring, [[0.02, h1 - 0.4], [0.16, h1 - 0.36], [0.16, h1 + 0.5], [-0.42, h1 + 0.5], [-0.42, h1]], { closed: true, smooth: true });
  M.use(LAYER.SCREED, '#a7a3a0').cap(ring, [], h1, { ang: deg * D2R });
  return ring;
}

export function buildLibrary(C) {
  const key = 'LIB', b = C.buildingById.get(C.featureByKey.get(key).osm[0]), R = ccw(b.outer), P = C.part(key), M = P.M;
  const at = (x, y) => R.reduce((m, p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1];
  const run = (i, j) => { const o = []; for (let k = i; ; k = (k + 1) % R.length) { o.push(R[k]); if (k === j) break; } return o; };
  const sw = at(-1.1, 121.3), se = at(88.1, 70.3), ne = at(94.9, 91.2), nw = at(13.6, 137.6);
  const south = spline(run(sw, se), { step: 4, straight: 99 }), north = spline(run(ne, nw), { step: 4, straight: 99 });
  const KS = side(C, P, south, SOUTH), KN = side(C, P, north, NORTH);

  // ---- end walls of white panels
  for (const [a, c] of [[R[se], R[ne]], [R[nw], R[sw]]]) {
    const F = Face.between(P, a, c);
    F.M.use(LAYER.PANEL, '#cfd3d6').box(-0.3, F.len + 0.3, 0, TOP_H, -0.6, 0.45, BOTTOM);
    fins(F.M.use(LAYER.POWDER, '#eceeee'), 0, F.len, 0.2, TOP_H - 0.2, 0.45, 0.52, { step: 3, w: 0.06 });
    for (const z of Z.slice(1, 6)) F.M.use(LAYER.POWDER, '#a9afb4').box(0, F.len, z - 0.03, z + 0.03, 0.45, 0.47, BACK | LEFT | RIGHT);
  }

  // ---- passage under the building: glazed side walls, dark ceiling with light lines
  const H = 8.3, a0 = KS.p(SOUTH.arch - 14.6, -3), a1 = KN.p(NORTH.arch + 14.6, -3), b0 = KS.p(SOUTH.arch + 14.6, -3), b1 = KN.p(NORTH.arch - 14.6, -3);
  for (const F of [Face.between(P, a1, a0), Face.between(P, b0, b1)]) {
    F.glass(0, F.len, 0.1, 4.4, 0, { room: ROOM.LOBBY, w: 6, sh: 4.7, d: 12, base: 0, seed: 5, tint: '#b8c4c4' });
    F.glass(0, F.len, 4.8, H, 0, { room: ROOM.LIBRARY, w: 6, sh: 4.6, d: 12, base: 4.7, seed: 6, tint: '#a6b3b5' });
    fins(F.M.use(LAYER.POWDER, '#cfd4d6'), 0, F.len, 0, H, 0, 0.16, { step: 1.5, w: 0.06, ends: true });
    F.M.use(LAYER.POWDER, '#d9dddd').box(0, F.len, 4.4, 4.85, -0.1, 0.12, BACK | LEFT | RIGHT);
  }
  const hall = ccw([a0, b0, b1, a1]);
  M.use(LAYER.POWDER, '#8d9396').cap(shift(hall, 0.6, { closed: true }), [], H, { up: false });
  for (const [p, q] of [[KS.p(SOUTH.arch - 14.8, -3.1), KS.p(SOUTH.arch + 14.8, -3.1)], [KN.p(NORTH.arch - 14.8, -3.1), KN.p(NORTH.arch + 14.8, -3.1)]]) { // walls above the ceiling behind the shell
    const F = Face.between(P, p, q);
    F.M.use(LAYER.POWDER, '#7e858a').box(0, F.len, H - 0.4, 10, -0.2, 0.0, 0);
  }
  for (const f of [0.22, 0.5, 0.78]) { const p = [(a0[0] + b0[0]) / 2 + (a1[0] - a0[0]) * f, (a0[1] + b0[1]) / 2 + (a1[1] - a0[1]) * f]; C.lampSpots.push({ x: p[0], y: p[1], h: 7.8, r: 14, color: '#ffe6c4', power: 0.9 }); }

  // ---- roof
  const roof = ccw([...south, ...north]), boxes = buildRoof(C, P, roof);

  // ---- volumes: the passage stays open for walking
  const west = ccw([...south.filter((p) => dist(p, KS.p(0)) < dist(p, KS.p(SOUTH.arch)) + 0 && dist(p, KS.p(SOUTH.arch)) > 14.6), a0, a1, ...north.filter((p) => dist(p, KN.p(NORTH.arch)) > 14.6 && dist(p, KN.p(KN.L)) < dist(p, KN.p(0)))]);
  const east = ccw([b0, ...south.filter((p) => dist(p, KS.p(KS.L)) < dist(p, KS.p(0)) && dist(p, KS.p(SOUTH.arch)) > 14.6), ...north.filter((p) => dist(p, KN.p(0)) < dist(p, KN.p(KN.L)) && dist(p, KN.p(NORTH.arch)) > 14.6), b1]);
  C.solid(key, west, 0, H, { sky: true });
  C.solid(key, east, 0, H, { sky: true });
  C.solid(key, roof, H, TOP_H, { walk: false });
  for (const [r, h] of boxes) C.solid(key, r, ROOF, h, { walk: false });
  C.addFootprint(key, R);
  C.anchors.set(key, { x: 47.3, y: 102.5, h: 36 });
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Everything on the roof; returns the outlines and heights of the big pieces. */
function buildRoof(C, P, roof) {
  const M = P.M, R = LIB_ROOF, lie = (x, y, deg, h) => M.at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), h);
  const dust = R.screed.map(encodeColor), spots = R.stains.map(([x, y, r, tone]) => [x, y, 1 / (r * r), encodeColor(tone)]);
  M.use(LAYER.SCREED, R.screed[1]).terrain(roof, 1.2, () => ROOF, { paint: (x, y) => {
    const f = Math.min(0.999, Math.max(0, 0.5 + 1.7 * (fbm(x / 6 + 2, y / 5, 3) - 0.5) + 0.7 * (fbm(x / 1.4, y / 1.4 + 8, 2) - 0.5))) * (dust.length - 1), i = Math.floor(f), c = dust[i].map((v, k) => v + (dust[i + 1][k] - v) * (f % 1));
    for (const [a, b, k, t] of spots) { const w = Math.min(1, Math.exp(-((x - a) ** 2 + (y - b) ** 2) * k) * (0.7 + 0.9 * fbm(x / 1.6, y / 1.6, 2))); for (let j = 0; j < 3; j++) c[j] += (t[j] - c[j]) * w; }
    return [...c, LAYER.SCREED];
  } });
  lawn(M, R.lawn, ROOF + 0.32, { tone: '#5d6034', kerb: 0 });
  lie(11, 133.5, 48, ROOF).use(LAYER.STUCCO, '#cfcfcb').box(-0.45, 0.45, 0.3, 0.7, -0.45, 0.45, BOTTOM);

  // plant boxes with a raised light, a hatch, a fan and dark gutters on them
  const top = R.boxTop, boxes = R.boxes.map((b) => [plantBox(M, b, ROOF, top), top + 0.5]);
  { const [x, y, a, b, deg] = R.light; lie(x, y, deg, top).use(LAYER.POWDER, '#585d62').box(-a, a, 0, 1.1, -b, b, TOP | BOTTOM).use(LAYER.POWDER, '#b4b6b9').box(-a - 0.12, a + 0.12, 1.1, 1.28, -b - 0.12, b + 0.12, 0); }
  { const [x, y, a, b, deg] = R.panel; lie(x, y, deg, top).use(LAYER.POWDER, '#c9c8c9').box(-a, a, 0, 0.12, -b, b, BOTTOM); }
  { const [x, y, a, b, deg] = R.frame; lie(x, y, deg, top).use(LAYER.SCREED, '#a5a19e').box(-a, a, 0, 0.07, -b, b, BOTTOM); }
  M.use(LAYER.POWDER, '#8d9499').cyl(...R.fan, top, top + 0.55, 0.42, 0.42, 14).cyl(...R.fan, top + 0.55, top + 0.75, 0.3, 0.12, 14);
  for (const l of R.gutters) M.use(LAYER.POWDER, '#605b58').sweep(l, [[0.1, top], [0.1, top + 0.03], [-0.1, top + 0.03], [-0.1, top]], { caps: true });

  // oval platform with the lens of glass, and the oval beside it that was still being built
  const h = R.ovalTop, ov = ellipse(...R.oval, 64), lens = ellipse(...R.lens, 44), [lx, ly, la, lb, ld] = R.lens;
  M.use(LAYER.STUCCO, '#b3a89e').sweep(ov, [[0, ROOF], [0, h + 0.14], [-0.24, h + 0.14], [-0.24, h]], { closed: true, smooth: true }).use(LAYER.STUCCO, '#8e837a').sweep(shift(ov, -0.8, { closed: true }), [[0.05, h], [0.05, h + 0.08], [-0.05, h + 0.08], [-0.05, h]], { closed: true, smooth: true });
  M.use(LAYER.SCREED, '#c0aa95').cap(ov, [lens], h, { ang: 0.4 });
  M.use(LAYER.POWDER, '#6b757c').sweep(lens, [[0.16, h], [0.16, h + 0.22], [-0.1, h + 0.3], [-0.1, h + 0.2]], { closed: true, smooth: true });
  M.use(LAYER.GLOSS, '#66839c').cap(lens, [], h + 0.24);
  for (let u = -la + 0.5; u < la; u += 0.84) { const v = lb * Math.sqrt(Math.max(0, 1 - (u / la) ** 2)) - 0.05; lie(lx, ly, ld, h + 0.24).use(LAYER.POWDER, '#42525f').box(u - 0.035, u + 0.035, 0, 0.05, -v, v, BOTTOM); }
  for (const v of [-0.33, 0.33]) { const u = la * Math.sqrt(1 - v * v) - 0.05; lie(lx, ly, ld, h + 0.24).use(LAYER.POWDER, '#42525f').box(-u, u, 0, 0.045, v * lb - 0.03, v * lb + 0.03, BOTTOM); }
  const pit = ellipse(...R.ring, 40);
  M.use(LAYER.STUCCO, '#77675d').sweep(pit, [[0.13, ROOF], [0.13, ROOF + 0.34], [-0.13, ROOF + 0.34], [-0.13, ROOF + 0.2]], { closed: true, smooth: true }).use(LAYER.TIMBER, '#5f5049').cap(pit, [], ROOF + 0.24, { ang: 1.1 });
  for (const [x, y] of scatter(pit, 0.9, () => M.rand(), { gap: 0.6, margin: 0.9 })) lie(x, y, 30 + 50 * M.rand() + (M.rand() < 0.3 ? 90 : 0), ROOF + 0.24).use(LAYER.POWDER, ['#7a675b', '#5a4b44', '#9b8a7e'][Math.floor(3 * M.rand())]).box(-0.9, 0.9, 0, 0.06 + 0.08 * M.rand(), -0.09, 0.09, BOTTOM);

  // rows of stacked slabs, heaps, a dust net
  for (const [size, l] of R.rubble) for (const [x, y, ux, uy] of along(l, size * 1.02)) for (let k = M.rand() < 0.4 ? 2 : 1; k--;) {
    const a = Math.atan2(uy, ux) / D2R + 50 * (M.rand() - 0.5), q = size * (0.32 + 0.14 * M.rand()), e = 0.7 * (M.rand() - 0.5) * k * size;
    lie(x + uy * e, y - ux * e, a, ROOF).use(LAYER.STUCCO, ['#d0cdca', '#b4b0ac', '#c3bfbb', '#918c88'][Math.floor(4 * M.rand())], 0.1).box(-q, q, 0, 0.14 + 0.28 * M.rand(), -q * 0.55, q * 0.55, BOTTOM);
  }
  for (const [x, y, r, tone] of R.heaps) for (let k = 0; k < 7; k++) { const a = 6.28 * M.rand(), d = r * Math.sqrt(M.rand()) * 0.8, q = r * (0.3 + 0.3 * M.rand()); boulder(M.use(LAYER.STUCCO, tone, 0.2).at(x + Math.cos(a) * d, y + Math.sin(a) * d, Math.cos(a * 3), Math.sin(a * 3), ROOF - 0.05), q, q * 0.7, q * 0.8, 5); }
  const net = ccw(spline(R.net, { closed: true, step: 0.4 })), [cx, cy] = [59.8, 89];
  M.use(LAYER.STUCCO, '#4f9f9a').terrain(net, 0.4, (x, y) => ROOF + 0.05 + (0.35 + 0.95 * fbm(x / 0.9, y / 0.9, 2)) * Math.max(0, 1 - (Math.abs(x - cx) / 3.2) ** 3) * Math.max(0, 1 - (Math.abs(y - cy) / 2.1) ** 3), { tones: ['#2f7f78', '#4f9f9a', '#8cc4bd'], tint: (x, y) => fbm(x / 0.8 + 3, y / 0.8, 2) });

  // eastern end: grey felt, white ducts, a red crate and a black cover
  M.use(LAYER.STUCCO, '#3f4043').cap(ccw(R.dark), [], ROOF + 0.04);
  for (const [w, l] of R.ducts) M.use(LAYER.POWDER, '#eceded').sweep(l.length > 2 ? spline(l, { step: 0.7 }) : l, [[w / 2, ROOF + 0.25], [w / 2, ROOF + 0.85], [-w / 2, ROOF + 0.85], [-w / 2, ROOF + 0.25], [w / 2, ROOF + 0.25]], { caps: true });
  const crate = ccw(R.crate), cover = ccw(R.cover);
  M.use(LAYER.POWDER, '#c62f2a').walls(crate, ROOF, 28.5).cap(crate, [], 28.5);
  M.use(LAYER.STUCCO, '#3b3c40').walls(cover, ROOF + 0.5, 28.85).cap(cover, [], 28.85);
  return [...boxes, [ov, h]];
}
