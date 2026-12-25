// Library: six storeys of dark glass behind white fins that grow towards the top of every storey and shift from storey to
// storey; large lattice windows, and a parabolic arch through which the water channel passes. Two rounded plant boxes
// on the roof. Shapes and heights are read off the reference views; the rooms behind the glass are invented.
import { Face, LAYER, TONE, ROOM, BACK, TOP, BOTTOM, LEFT, RIGHT, along, railing, fins } from '../build/facade.js';
import { spline, ellipse, shift, scatter, resample, pathLength } from '../build/shape.js';
import { roomAttr } from '../materials/glass.js';
import { ccw } from './campus.js';
import { lawn } from './hub.js';

const Z = [0, 4.7, 9.3, 13.9, 18.6, 23.3, 27.1], ROOF = 27, TOP_H = 27.4, STEP = 1.2;
const WHITE = '#eef0f0', FIN = '#e8eaea';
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
const SOUTH = { arch: 51.8, oval: { s: 29.3, h: 16.4, a: 10.4, b: 6.3 }, bowl: { s: 77.2, a: 16, b: 6.9 }, small: { s: 89.8, a: 5.1, b: 2.7 }, canopies: [] };
const NORTH = { arch: 47.3, oval: { s: 70.8, h: 15, a: 6.3, b: 3.6 }, bowl: { s: 30.5, a: 15.5, b: 6.7 }, canopies: [[6, 18], [66, 71.6], [81, 92]] };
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
  const floorTo = (s) => Math.max(0.05, INNER(x(s)) > 0 ? INNER(x(s)) + 0.35 : 0.05);

  for (let i = 0; i < 6; i++) {
    const z0 = Z[i], z1 = Z[i + 1];
    // glass in modules, cut out along the arch
    const n = Math.round(L / STEP), d = L / n;
    G.use(0, i === 5 ? '#93a2a8' : '#9aa9ad').roomType(roomAttr(ROOM.LIBRARY, 7.2, z1 - z0, 12, i + 2));
    for (let k = 0; k < n; k++) {
      const h0 = Math.max(z0, Math.min(floorTo(k * d), floorTo((k + 1) * d)));
      if (h0 >= z1 - 0.05) continue;
      const [ax, ay] = K.p(k * d), [bx, by] = K.p((k + 1) * d), l = Math.hypot(bx - ax, by - ay);
      G.at(ax, ay, (bx - ax) / l, (by - ay) / l, 0).rect(0, l, h0, z1, 0, k * d, -z0);
    }
    // dark spandrel on the slab edge
    if (i) for (let k = 0; k < n; k++) if (floorTo((k + 0.5) * d) < z0) { const [ax, ay] = K.p(k * d), [bx, by] = K.p((k + 1) * d), l = Math.hypot(bx - ax, by - ay); M.at(ax, ay, (bx - ax) / l, (by - ay) / l, 0).use(LAYER.PLAIN, '#4b5259').box(0, l, z0 - 0.42, z0 + 0.12, 0, 0.1, BACK | LEFT | RIGHT); }
    // fins: shallow at the foot, deep at the head of the storey
    M.use(LAYER.PLAIN, FIN);
    const m = Math.floor((L - 0.6) / STEP), off = (L - m * STEP) / 2 + (i % 2 ? STEP / 2 : 0), H = z1 - z0;
    for (let k = 0; k <= m; k++) {
      const s = off + k * STEP;
      if (s > L - 0.1) continue;
      let seg = [[z0 + 0.1, z1 - 0.1 + (i === 5 ? 0.35 : 0)]];
      for (const [c0, c1] of cuts(s)) seg = seg.flatMap(([a, b]) => (c1 <= a || c0 >= b ? [[a, b]] : [[a, c0], [c1, b]].filter(([p, q]) => q - p > 0.12)));
      K.frame(M, s);
      for (const [a, b] of seg) {
        const ta = 0.2 + 0.62 * ((a - z0) / H), tb = 0.2 + 0.62 * ((b - z0) / H), w = 0.075;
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
  const post = (s, h0, h1) => { if (h1 - h0 > 0.15) K.frame(M, s).box(-0.05, 0.05, h0, h1, 0.05, 0.38, BACK | TOP | BOTTOM); };
  const { oval, bowl, small } = S;
  M.use(LAYER.PLAIN, FIN);
  for (let s = oval.s - oval.a + 0.6; s < oval.s + oval.a; s += STEP) { const d = oval.b * Math.sqrt(1 - ((s - oval.s) / oval.a) ** 2); post(s, oval.h - d, oval.h + d); }
  for (let h = oval.h - oval.b + 0.35; h < oval.h + oval.b; h += h < oval.h ? 0.62 : 0.8) { const d = oval.a * Math.sqrt(Math.max(0, 1 - ((h - oval.h) / oval.b) ** 2)); if (d > 0.4) bar(oval.s - d, oval.s + d, h); }
  const rimO = [];
  for (let k = 0; k <= 60; k++) { const a = (k / 60) * Math.PI * 2, s = oval.s + Math.cos(a) * oval.a; const [x0, y0] = K.p(s, 0.42); rimO.push([x0, y0, oval.h + Math.sin(a) * oval.b]); }
  M.use(LAYER.PLAIN, WHITE).tube(rimO, 0.2, 8, { caps: false });
  const bh = (s) => TOP_H - bowl.b * (1 - Math.abs((s - bowl.s) / bowl.a) ** 2.3) ** 0.62;
  M.use(LAYER.PLAIN, FIN);
  for (let s = bowl.s - bowl.a + 0.6; s < bowl.s + bowl.a; s += STEP) post(s, bh(s), TOP_H);
  for (let h = TOP_H - bowl.b + 0.4; h < TOP_H; h += 0.62) { // widest at the top
    const f = (TOP_H - h) / bowl.b, d = bowl.a * (1 - f ** (1 / 0.62)) ** (1 / 2.3);
    if (d > 0.4) bar(bowl.s - d, bowl.s + d, h);
  }
  const rimB = [];
  for (let k = 0; k <= 40; k++) { const s = bowl.s - bowl.a + (2 * bowl.a * (0.5 - 0.5 * Math.cos((k / 40) * Math.PI))), [x0, y0] = K.p(s, 0.4); rimB.push([x0, y0, bh(s)]); }
  M.use(LAYER.PLAIN, WHITE).tube(rimB, (f) => 0.14 + 0.26 * Math.sin(f * Math.PI), 8);

  // ---- thin arc and the lattice between it and the arch
  const line = (f, a, r, t) => { const o = []; for (let k = 0; k <= 48; k++) { const u = -Math.cos((k / 48) * Math.PI) * a, [x0, y0] = K.p(S.arch + u, t); o.push([x0, y0, Math.max(0, f(u))]); } M.use(LAYER.PLAIN, WHITE).tube(o, r, 7); };
  line((u) => 9.7 * (1 - (Math.abs(u) / 20.6) ** 2.4), 20.6, 0.13, 0.5);
  M.use(LAYER.PLAIN, FIN);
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
    M.use(LAYER.PLAIN, WHITE).tube(o2, 0.11, 7);
    M.use(LAYER.PLAIN, FIN);
    for (let u = -4.2; u <= 4.3; u += STEP) post(small.s + u, 0, small.b * (1 - (u / small.a) ** 2));
  }
  for (const [a, b] of S.canopies) {
    const n = Math.max(1, Math.round((b - a) / 5)), pts = [];
    for (let k = 0; k <= n; k++) pts.push(K.p(a + ((b - a) * k) / n));
    M.use(LAYER.PLAIN, WHITE).sweep(pts, [[0, 3.0], [2.2, 3.05], [2.2, 3.3], [0, 3.35]], { caps: true });
    const m = (a + b) / 2; C.lampSpots.push({ x: K.p(m, 1.4)[0], y: K.p(m, 1.4)[1], h: 3, r: 8, color: '#ffe2b8', power: 1 });
  }
  // parapet line, glass guard
  M.use(LAYER.PLAIN, '#dfe2e3').sweep(path, [[0.1, TOP_H - 0.3], [0.42, TOP_H - 0.26], [0.42, TOP_H], [-0.4, TOP_H], [-0.4, ROOF]], { smooth: true });
  railing(P, path, TOP_H, { t: 0.05, height: 1.05, post: 2.4 });
  return K;
}

function plantBox(P, x, y, hl, hw, ang, r, h0, h1) {
  const c = Math.cos(ang), s = Math.sin(ang), ring = [], M = P.M;
  for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let k = 0; k <= 8; k++) {
    const a = ((a0 + (k / 8) * 90) * Math.PI) / 180, u = sx * (hl - r) + Math.cos(a) * r, v = sy * (hw - r) + Math.sin(a) * r;
    ring.push([x + u * c - v * s, y + u * s + v * c]);
  }
  M.use(LAYER.SEAM, '#7c868e').walls(ring, h0, h1 - 0.5, { smooth: true });
  M.use(LAYER.PLAIN, '#cfd4d7').sweep(ring, [[0.02, h1 - 0.5], [0.16, h1 - 0.46], [0.16, h1 + 0.25], [-0.5, h1 + 0.25], [-0.5, h1 - 0.1]], { closed: true, smooth: true });
  M.use(LAYER.SCREED, '#c9c8c4').cap(ring, [], h1 - 0.1, { ang });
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
    F.M.use(LAYER.PANEL, '#dfe2e4').box(-0.3, F.len + 0.3, 0, TOP_H, -0.6, 0.45, BOTTOM);
    fins(F.M.use(LAYER.PLAIN, '#eceeee'), 0, F.len, 0.2, TOP_H - 0.2, 0.45, 0.52, { step: 3, w: 0.06 });
    for (const z of Z.slice(1, 6)) F.M.use(LAYER.PLAIN, '#a9afb4').box(0, F.len, z - 0.03, z + 0.03, 0.45, 0.47, BACK | LEFT | RIGHT);
    railing(P, [a, c], TOP_H, { t: 0.05, height: 1.05, post: 2.4 });
  }

  // ---- passage under the building: glazed side walls, dark ceiling with light lines
  const H = 8.3, a0 = KS.p(SOUTH.arch - 14.6, -3), a1 = KN.p(NORTH.arch + 14.6, -3), b0 = KS.p(SOUTH.arch + 14.6, -3), b1 = KN.p(NORTH.arch - 14.6, -3);
  for (const F of [Face.between(P, a1, a0), Face.between(P, b0, b1)]) {
    F.glass(0, F.len, 0.1, 4.4, 0, { room: ROOM.LOBBY, w: 6, sh: 4.7, d: 12, base: 0, seed: 5, tint: '#b8c4c4' });
    F.glass(0, F.len, 4.8, H, 0, { room: ROOM.LIBRARY, w: 6, sh: 4.6, d: 12, base: 4.7, seed: 6, tint: '#a6b3b5' });
    fins(F.M.use(LAYER.PLAIN, '#cfd4d6'), 0, F.len, 0, H, 0, 0.16, { step: 1.5, w: 0.06, ends: true });
    F.M.use(LAYER.PLAIN, '#d9dddd').box(0, F.len, 4.4, 4.85, -0.1, 0.12, BACK | LEFT | RIGHT);
  }
  const hall = ccw([a0, b0, b1, a1]);
  M.use(LAYER.PLAIN, '#8d9396').cap(shift(hall, 0.6, { closed: true }), [], H, { up: false });
  for (const [p, q] of [[KS.p(SOUTH.arch - 14.8, -3.1), KS.p(SOUTH.arch + 14.8, -3.1)], [KN.p(NORTH.arch - 14.8, -3.1), KN.p(NORTH.arch + 14.8, -3.1)]]) { // walls above the ceiling behind the shell
    const F = Face.between(P, p, q);
    F.M.use(LAYER.PLAIN, '#7e858a').box(0, F.len, H - 0.4, 10, -0.2, 0.0, 0);
  }
  for (const f of [0.22, 0.5, 0.78]) { const p = [(a0[0] + b0[0]) / 2 + (a1[0] - a0[0]) * f, (a0[1] + b0[1]) / 2 + (a1[1] - a0[1]) * f]; C.lampSpots.push({ x: p[0], y: p[1], h: 7.8, r: 14, color: '#ffe6c4', power: 0.9 }); }

  // ---- roof
  const roof = ccw([...south, ...north]);
  M.use(LAYER.SCREED, '#a99d8b').cap(roof, [], ROOF, { ang: -0.52 });
  const boxes = [plantBox(P, 19.6, 118.2, 11.5, 8, -0.652, 2.6, ROOF, 31.9), plantBox(P, 76.7, 86.6, 9.6, 6.9, -0.408, 2.4, ROOF, 31.9)];
  M.at(23.3, 115.6, 0.795, -0.607, 0).use(LAYER.SEAM, '#c3c7c9').box(-1.3, 1.3, 31.8, 32.9, -3.8, 3.8, BOTTOM);
  M.at(19.2, 123.6, 0.795, -0.607, 0).use(LAYER.SCREED, '#bdbdb9').box(-3.1, 3.1, 31.8, 32.05, -1.8, 1.8, BOTTOM);
  M.at(77.5, 88.6, 0.918, -0.397, 0).use(LAYER.PLAIN, '#a7adb1').box(-0.5, 0.5, 31.8, 32.6, -0.5, 0.5, BOTTOM);
  // oval roof light in a timber ring, planted ring beside it
  const ov = ellipse(46, 100.1, 10.1, 5.3, -31.7, 64);
  M.use(LAYER.PLAIN, '#c8c2b6').sweep(ov, [[0.4, ROOF], [0.4, ROOF + 0.55], [-0.4, ROOF + 0.55], [-0.4, ROOF]], { closed: true, smooth: true });
  M.use(LAYER.TIMBER, '#8f7a6a').cap(shift(ov, -0.4, { closed: true }), [], ROOF + 0.12, { ang: 0.6 });
  const li = ellipse(43.8, 102.6, 4.7, 2.9, -26, 44);
  M.use(LAYER.PLAIN, '#d5d8d8').sweep(li, [[0.2, ROOF], [0.2, ROOF + 0.95], [-0.15, ROOF + 0.95]], { closed: true, smooth: true });
  M.use(LAYER.SKYLIGHT, '#7f9fb5').cap(li, [], ROOF + 1);
  const bed = ellipse(61.6, 92.3, 5, 3.7, -20, 36);
  M.use(LAYER.TIMBER, '#7d675b').sweep(bed, [[0.15, ROOF], [0.15, ROOF + 0.5], [-0.15, ROOF + 0.5], [-0.15, ROOF + 0.2]], { closed: true, smooth: true });
  M.use(LAYER.SOIL, '#6c5a46').cap(bed, [], ROOF + 0.3);
  for (const [x, y] of scatter(bed, 2.2, () => M.rand(), { gap: 0.9, margin: 0.5 })) C.tufts.push([x, y, ROOF + 0.3, 0.5 + 0.4 * M.rand(), M.rand() < 0.4 ? 3 : 0]);
  for (const l of [[KS.p(1.5, -1.4), KS.p(13, -1.4), [6.4, 118], [2.6, 122.6]], [[8.2, 127.4], [15.6, 134.4], [13.4, 136], [1.4, 123]]]) lawn(M, ccw(l), ROOF, { tone: '#728450' });
  for (const [x, y] of [[30, 109], [36, 112], [57, 88.5], [64.5, 97.5], [68.4, 81.5]]) { M.at(x, y, 0.86, -0.5, 0).use(LAYER.PLAIN, '#b9bfc3').box(-0.7, 0.7, ROOF, ROOF + 1.05, -0.4, 0.4, BOTTOM); }

  // ---- volumes: the passage stays open for walking
  const west = ccw([...south.filter((p) => dist(p, KS.p(0)) < dist(p, KS.p(SOUTH.arch)) + 0 && dist(p, KS.p(SOUTH.arch)) > 14.6), a0, a1, ...north.filter((p) => dist(p, KN.p(NORTH.arch)) > 14.6 && dist(p, KN.p(KN.L)) < dist(p, KN.p(0)))]);
  const east = ccw([b0, ...south.filter((p) => dist(p, KS.p(KS.L)) < dist(p, KS.p(0)) && dist(p, KS.p(SOUTH.arch)) > 14.6), ...north.filter((p) => dist(p, KN.p(0)) < dist(p, KN.p(KN.L)) && dist(p, KN.p(NORTH.arch)) > 14.6), b1]);
  C.solid(key, west, 0, H, { sky: true });
  C.solid(key, east, 0, H, { sky: true });
  C.solid(key, roof, H, TOP_H, { walk: false });
  for (const r of boxes) C.solid(key, r, ROOF, 32, { walk: false });
  C.addFootprint(key, R);
  C.anchors.set(key, { x: 47.3, y: 102.5, h: 36 });
  void TONE; void resample; void TOP;
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
