// University activity centre: a leaf-shaped roof. One half is a lawn that comes down to the ground at the tip, the other a
// paved blade that rises above it. The walls are metal sections in the colours of bamboo, painted in several tones, with
// tall bays of glass between them. The round north end hangs over a glazed foyer behind white ribs that reach lower
// towards the west; a stair under a sloping canopy leads down from the walkway along the east side. Outlines, heights,
// doors and paths are traced (data/south-plan.js); the bays of the long glass wall and the small windows of the west wall follow the
// architects' photographs, the small windows of the other sides are strewn at random.
import { LAYER, ROOM, FRONT, BACK, TOP, BOTTOM, Face, along, stairs, railing } from '../build/facade.js';
import { spline, ellipse, shift, scatter, cut, pathLength, resample, place, meet } from '../build/shape.js';
import { roomAttr } from '../materials/glass.js';
import { ccw } from './campus.js';
import { UAC_PLAN as U, UAC_PADS, UAC_CANOPY, UAC_PLANTER } from '../data/south-plan.js';

const WHITE = '#efede5', lerp = (a, b, f) => a + (b - a) * f;
/** Linear interpolation in a table sorted from north to south (y falling). */
const table = (T, y, i = 1, j = 0) => { if (y >= T[0][j]) return T[0][i]; for (let k = 1; k < T.length; k++) if (y >= T[k][j]) { const a = T[k - 1], b = T[k]; return lerp(a[i], b[i], (a[j] - y) / (a[j] - b[j])); } return T[T.length - 1][i]; };
const bladeH = (y) => table(U.blade, y), lift = (p) => [p[0], p[1], bladeH(p[1])];
/** Outer edges of the rims, walked counter-clockwise, and the building lines a little further in. */
const RIM = 0.72, inwards = (path) => shift(path, -RIM);

/** Upright strip along a path between two heights given per point; u0: where its texture starts. */
function drape(W, path, h0, h1, u0 = 0) {
  let u = u0; W.at(0, 0, 1, 0, 0);
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), a0 = h0(a), b0 = h0(b), a1 = h1(a), b1 = h1(b);
    if (l > 1e-4 && (a1 - a0 > 0.02 || b1 - b0 > 0.02)) W.quad([a[0], a0, -a[1]], [b[0], b0, -b[1]], [b[0], Math.max(b1, b0 + 0.001), -b[1]], [a[0], Math.max(a1, a0 + 0.001), -a[1]], [[u, a0], [u + l, b0], [u + l, b1], [u, a1]]);
    u += l;
  }
}

export function buildUAC(C) {
  const key = 'UAC', P = C.part(key), M = P.M;
  const west = spline(U.west, { step: 2 }), split = shift(spline(U.split, { step: 2.2 }), -0.38), head = inwards(spline(U.head, { step: 1 })), se = inwards(spline(U.se, { step: 1.6 })), [a0, E1] = inwards(U.east);
  const E0 = meet(se[se.length - 2], se[se.length - 1], a0, E1), east = [E0, E1]; se[se.length - 1] = E0; // shared corner in the south-east
  // near the southern tip the lines cross: both rims end there, and a solid nose fills what is left between their outer edges
  const outer = [spline(U.split, { step: 0.5 }), spline(U.se, { step: 0.5 })]; let yT = split[split.length - 1][1], xT;
  { const e = se.slice().reverse(); while ((xT = table(split, yT, 0, 1)) > table(e, yT, 0, 1)) yT += 0.02; }
  split.splice(split.findIndex((p) => p[1] <= yT), Infinity, [xT, yT]);
  const lost = place(se, [xT, yT]); se.splice(0, se.findIndex((p) => p[1] > yT), [xT, yT]);
  const xW = (y) => table(west, y, 0, 1), xS = (y) => table(split, y, 0, 1), hW = (y) => table(west, y, 2, 1), hS = (y) => table(U.lawn, y);
  const seN = se.slice().reverse(), xR = (y) => (y > E0[1] ? E1[0] + ((y - E1[1]) * (E0[0] - E1[0])) / (E0[1] - E1[1]) : table(seN, y, 0, 1));
  const lawnH = (x, y) => { const v = Math.min(1, Math.max(0, (x - xW(y)) / (xS(y) - xW(y) || 1))), k = Math.min(1, (y + 245) / 40); return lerp(hW(y) - 0.3, hS(y), v) + 0.9 * k * Math.sin(Math.PI * v) ** 0.8; };

  // ---- lawn, its paths and the gutter walk inside the west rim
  const Y0 = -131.2, Y1 = -243.8;
  M.use(LAYER.MEADOW, '#5b6a34').grid(20, 96, (u, v) => { const y = lerp(Y0, Y1, v), x = lerp(xW(y), xS(y), u); return [x, y, lawnH(x, y)]; }, { flip: true });
  const ribbon = (line, w, rise) => {
    const n = Math.max(1, Math.ceil(pathLength(line) / 0.9)), c = resample(line, n), L = shift(c, -w / 2), R = shift(c, w / 2), m = Math.min(L.length, R.length), h = (p) => lawnH(p[0], p[1]) + rise;
    M.at(0, 0, 1, 0, 0);
    for (let i = 1; i < m; i++) { const [a, b, q, r] = [R[i - 1], R[i], L[i], L[i - 1]]; M.quad([a[0], h(a), -a[1]], [b[0], h(b), -b[1]], [q[0], h(q), -q[1]], [r[0], h(r), -r[1]], [[0, i], [0, i + 1], [w, i + 1], [w, i]]); }
  };
  for (const [w, tone, line] of U.paths) { M.use(w > 0.8 ? LAYER.PAVERS : LAYER.CONCRETE, tone); ribbon(spline(line, { step: 1 }), w, 0.05); }
  M.use(LAYER.SLABS, '#9b9d98'); ribbon(cut(shift(west.map((p) => [p[0], p[1]]), -0.85), 3, 118), 1.05, 0.045);
  for (const [x, y] of scatter(ccw([...west.map((p) => [p[0] + 1.6, p[1]]), ...split.slice().reverse()]), 20, () => M.rand(), { gap: 1.6 })) C.tufts.push([x, y, lawnH(x, y), 0.2 + 0.2 * M.rand(), 0]);

  // ---- paved blade: stained concrete with faint joints and rows of small drains
  M.use(LAYER.POUR, '#cecbc8').at(0, 0, 1, 0, 0);
  const N = 46, row = (i) => { const y = lerp(-131, yT, i / N); return [[xS(y), y], [xR(y), y]]; };
  for (let i = 0; i < N; i++) {
    const [a, b] = row(i), [d, c] = row(i + 1), v0 = i * 2.47, v1 = v0 + 2.47;
    for (let k = 0; k < 4; k++) {
      const p = (A, B, f) => [lerp(A[0], B[0], f), A[1]], q = [p(d, c, k / 4), p(d, c, (k + 1) / 4), p(a, b, (k + 1) / 4), p(a, b, k / 4)];
      M.quad(...q.map(([x, y]) => [x, bladeH(y), -y]), [[q[0][0], -v1], [q[1][0], -v1], [q[2][0], -v0], [q[3][0], -v0]]);
    }
  }
  M.use(LAYER.POUR, '#cecbc8').cap(ccw([...head.map((p) => [p[0], p[1]]), [xR(-131), -131], E1]), [], (x, y) => bladeH(y));
  const seam = spline(U.gravel, { step: 1.2 }), near = (ring, p) => ring.reduce((m, q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1];
  M.use(LAYER.GRAVEL, '#a5a5a4').cap(ccw([...head.slice(near(head, seam[0])).map((p) => [p[0], p[1]]), split[near(split, seam[seam.length - 1])], ...seam.slice().reverse()]), [], (x, y) => bladeH(y) + 0.012);
  const ul = pathLength(east), ax = (E0[0] - E1[0]) / ul, ay = (E0[1] - E1[1]) / ul; // along the east edge, southwards
  const inBlade = (x, y) => y < -110 && y > -243.5 && x > (y > -134 ? table(U.gravel, y, 0, 1) : xS(y)) + 0.7 && x < xR(y) - 0.35;
  const lay = (s, t) => [E1[0] + ax * s + ay * t, E1[1] + ay * s - ax * t]; // t > 0: west of the edge
  for (let s = 4; s < 140; s += 6.1) { let run = null; for (let t = 0; t <= 46; t += 0.5) { const q = lay(s, t), ok = inBlade(...q); if (ok && !run) run = q; if ((!ok || t === 46) && run) { const e = lay(s, t - 0.5); joint(M, run, e); run = null; } } }
  for (let t = 5.6; t < 46; t += 5.6) { let run = null; for (let s = 0; s <= 140; s += 1.5) { const q = lay(s, t), ok = inBlade(...q); if (ok && run) joint(M, run, q); run = ok ? q : null; } }
  M.use(LAYER.POWDER, '#6d7274');
  for (let s = 5.5; s < 140; s += 3.05) for (let t = 1.4; t < 46; t += 2.8) { const q = lay(s, t); if (inBlade(...q)) M.cyl(q[0], q[1], bladeH(q[1]), bladeH(q[1]) + 0.05, 0.085, 0.07, 6); }

  // ---- white edges: a bright lip on top, a recessed band, a thin line below
  const rim = [[0.1, -1.32], [0.52, -1.32], [0.62, -1.24], [0.62, -1.1], [0.5, -1.04], [0.5, 0.04], [RIM, 0.12], [RIM, 0.42], [0.36, 0.42], [0.36, -0.02]];
  M.use(LAYER.GRC, WHITE).sweep([...se, ...resample(east, 58).slice(1, -1), ...head].map(lift), rim, {});
  M.sweep(west, [[0.1, -1.3], [0.56, -1.3], [0.66, -1.22], [0.66, -1.08], [0.54, -1.02], [0.54, -0.22], [0.76, -0.14], [0.76, 0.12], [0.3, 0.12], [0.24, -0.85]], {});
  M.sweep(split.map(lift), [[-0.2, -0.95], [0.3, -0.92], [0.36, -0.8], [0.3, -0.62], [0.3, 0], [0.38, 0.06], [0.38, 0.36], [0, 0.36], [0, -0.02]], {});

  // ---- walls: metal sections, five to a group with a dark slot between the groups; bays of glass, small dark windows. `unit`: width of a group
  const CANE = '#afada0', POST = '#a19f90', BRONZE = '#48463c';
  const wall = (path, top, { from = () => 0, seed, bays = '', vents = 0.16, windows = [], unit = 1 } = {}) => {
    const L = pathLength(path), n = Math.max(1, Math.round(L / unit)), w = L / n, small = new Map(windows.map(([x, y, z0, z1]) => [Math.min(n - 1, Math.floor(place(path, [x, y]) / w)), [z0, z1]]));
    for (let i = 0; i < n; i++) {
      const c = cut(path, i * w, (i + 1) * w), m = c.length - 1, mid = [(c[0][0] + c[m][0]) / 2, (c[0][1] + c[m][1]) / 2], hi = top(mid), lo = from(mid), l = Math.hypot(c[m][0] - c[0][0], c[m][1] - c[0][1]) || 1;
      if (hi - lo < 0.15) continue;
      const ux = (c[m][0] - c[0][0]) / l, uy = (c[m][1] - c[0][1]) / l, dv = 15.2 - 2.4 * M.rand() - hi, u0 = 0.96 * (i % 2);
      // one piece of cladding between two heights; the tones hang from the upper edge of the wall
      const clad = (h0, h1) => {
        M.use(LAYER.CANE, CANE, 0.06).at(0, 0, 1, 0, 0); let u = u0;
        for (let k = 1; k <= m; k++) {
          const a = c[k - 1], b = c[k], du = (Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.96) / w, [a0, b0, a1, b1] = [h0(a), h0(b), h1(a), h1(b)];
          if (du > 1e-4 && (a1 - a0 > 0.02 || b1 - b0 > 0.02)) M.quad([a[0], a0, -a[1]], [b[0], b0, -b[1]], [b[0], Math.max(b1, b0 + 0.001), -b[1]], [a[0], Math.max(a1, a0 + 0.001), -a[1]], [[u, a0 + dv], [u + du, b0 + dv], [u + du, b1 + dv], [u, a1 + dv]]);
          u += du;
        }
      };
      const F = () => M.at(c[0][0], c[0][1], ux, uy, 0), G = P.G.at(c[0][0], c[0][1], ux, uy, 0);
      const pane = (h0, h1, t, e = 0) => { // set back between its reveals; `e`: what is left of the metal at each side, so that the slots run on beside it
        const a = e, b = l - e;
        F().use(LAYER.POWDER, BRONZE).quad([a, h0, 0], [a, h0, t], [a, h1, t], [a, h1, 0]).quad([b, h0, t], [b, h0, 0], [b, h1, 0], [b, h1, t]).quad([a, h1, t], [b, h1, t], [b, h1, 0], [a, h1, 0]).quad([a, h0, 0], [b, h0, 0], [b, h0, t], [a, h0, t]);
        G.use(e ? 90 : 0, '#7d9793').roomType(roomAttr(ROOM.HALL, 7, 5.2, 13, seed)).rect(a, b, h0, h1, t, i * w);
        if (e) for (const [p, q] of [[0, a], [b, l]]) { const v = [u0 + (p / l) * 0.96, u0 + (q / l) * 0.96]; F().use(LAYER.CANE, CANE).quad([p, h0, 0], [q, h0, 0], [q, h1, 0], [p, h1, 0], [[v[0], h0 + dv], [v[1], h0 + dv], [v[1], h1 + dv], [v[0], h1 + dv]]); }
      };
      if (bays[bays.length - 1 - ((n - 1 - i) % bays.length)] === 'g' && hi - lo > 2) {
        const h0 = Math.max(lo + 0.12, from(c[0]), from(c[m])) + 0.05, h1 = Math.min(top(c[0]), top(c[m])) - 0.42;
        pane(h0, h1, -0.16); clad((q) => Math.min(h1, top(q)), top); if (h0 - lo > 0.04) clad(from, () => h0);
        F().use(LAYER.POWDER, BRONZE); for (let h = h1 - 0.5; h > h0 + 0.5; h -= 2.35) M.box(0, l, h - 0.02, h + 0.02, -0.16, -0.12, BACK);
        F().use(LAYER.POWDER, POST, 0.1).box(-0.06, 0.06, Math.min(h0, h1), h1 + 0.1, -0.16, 0.05, BACK | TOP | BOTTOM);
      } else if (small.has(i) || (hi - lo > 5 && M.rand() < vents)) {
        const [h0, h1] = small.get(i) || ((h) => [h, h + 2.05])(Math.min(hi - 3, lo + (hi - lo) * (0.3 + 0.42 * M.rand()))); clad(from, () => h0); clad(() => h1, top); pane(h0, h1, -0.24, 0.1 * l);
      } else clad(from, top);
    }
    M.use(LAYER.POWDER, '#b3965f').sweep(path.map((p) => [p[0], p[1], top(p)]), [[0, -0.2], [0.09, -0.2], [0.09, -0.02], [0, -0.02]], {}); // brass-coloured strip below the soffit
  };
  const westLine = west.map((p) => [p[0], p[1]]), under = (q) => bladeH(q[1]) - 1.25, onLawn = (q) => lawnH(q[0] - 0.1, q[1]) - 0.1;
  wall(westLine, (q) => table(west, q[1], 2, 1) - 1.15, { seed: 3, vents: 0, windows: U.windows, unit: 1.155 });
  wall(cut(east, 0, ul - 13), under, { seed: 6, vents: 0.1 });
  const g0 = place(se, U.recess[0]), g1 = place(se, U.recess[1]), mouth = cut(se, g0, g1), back = shift(mouth, -U.recess[2]), [aw0, aw1] = U.awningH;
  const tip = U.tip - lost;
  wall(cut(se, tip, g0), under, { seed: 8, vents: 0.16 }); wall(mouth, under, { seed: 8, vents: 0.3, from: () => aw0 }); wall(cut(se, g1, pathLength(se)), under, { seed: 8, vents: 0.1 });
  const root = cut(se, tip, tip + 0.1)[0], keel = split.filter((p) => p[1] > root[1]), heel = [xS(root[1]), root[1]];
  wall([heel, [root[0], root[1]]], under, { seed: 8, vents: 0, from: (q) => Math.max(0, onLawn(q)) }); // narrow end wall below the overhanging tip
  M.use(LAYER.PANEL, '#cfd0cc').cap(ccw([heel, [root[0], root[1]], ...shift(cut(se, 0, tip), 0.14).reverse().map((p) => [p[0], p[1]]), ...shift(split.filter((p) => p[1] <= root[1]), 0.3).reverse()]), [], bladeH(root[1]) - 1.31, { up: false });
  { // the nose, and below the band towards the lawn the edge of the soffit
    const z = bladeH(yT), nose = ccw([...outer[0].filter((p) => p[1] < yT + 0.4), ...outer[1].filter((p) => p[1] < yT + 0.4)].map((p) => [p[0], p[1]]));
    M.use(LAYER.GRC, WHITE).walls(nose, z - 1.32, z + 0.4); M.cap(nose, [], z + 0.4); M.cap(nose, [], z - 1.32, { up: false });
    drape(M, shift(split.filter((p) => p[1] <= root[1] + 2), 0.28), (p) => bladeH(p[1]) - 1.3, (p) => bladeH(p[1]) - 0.9);
  }
  // after dark lamps under the roof edge draw a bright line round the outer side and wash the metal from above
  const lit = (path, top) => {
    const p = shift(path, 0.12), at = (d, least = 0) => p.map((q) => [q[0], q[1], Math.max(least, top(q) - d)]);
    C.shine.line(at(0.12), () => [0, 0, 1], 0.18, '#fff2d2', 2.6).fall(at(0.06), at(11, 0.05), '#ffe0a0', 0.9);
  };
  for (const p of [cut(east, 0, ul - 13), cut(se, tip, g0), mouth, cut(se, g1, pathLength(se))]) lit(p, under);
  wall([...keel, heel], (q) => bladeH(q[1]) - 0.85, { from: onLawn, seed: 4, vents: 0, bays: '..g..gg.gggg..g...ggg..g..gg...ggg.gg......gg...g..ggg.g..gggggg.g..' });

  // ---- canopy along the east side: white and sloping over the stair, then glass round the south-east corner
  const rimE = [U.east[1], U.east[0]], edge = (s, t = 0) => [rimE[0][0] + ax * s - ay * t, rimE[0][1] + ay * s + ax * t]; // s southwards, t outwards
  const slope = spline(U.canopy.map(([s, z]) => [s, z]), { step: 1 }).map(([s, z]) => [...edge(s), z]).reverse();
  M.use(LAYER.GRC, WHITE).sweep(slope, [[0.85, -0.16], [2.5, -0.16], [2.56, -0.1], [2.56, 0.02], [0.85, 0.02], [0.85, -0.16]], { caps: true });
  M.use(LAYER.POWDER, '#aeb4b5'); for (const p of along(slope, 5)) M.at(p[0], p[1], p[2], p[3], p[5]).box(-0.02, 0.02, 0.02, 0.03, 0.85, 2.56, BACK | BOTTOM);
  const [s0, s1, rise] = U.stair, S = new Face(P, ...edge(s1, 1.55), -ax, -ay), run = s1 - s0;
  stairs(S.M.use(LAYER.CONCRETE, '#c9cac6'), 0, run, -0.85, 0.85, 0, rise, { solid: false, th: 0.2 });
  for (const t of [-0.92, 0.92]) { const l = [[...S.pt(0, t), 0], [...S.pt(run, t), rise]]; M.use(LAYER.PANEL, WHITE).sweep(l, [[0.05, -0.32], [0.05, 0.16], [-0.05, 0.16], [-0.05, -0.32], [0.05, -0.32]], { caps: true }); railing(P, l, 0.12, { height: 0.95, post: 1.3 }); }
  for (const s of [3, 6.4, 10, 14.2, 18.6, 23]) { const p = edge(s, 2.42), z = table(U.canopy.map(([a, b]) => [-a, b]), -s); M.use(LAYER.POWDER, WHITE).cyl(p[0], p[1], 0, z - 0.14, 0.07, 0.07, 10, { top: false }); }
  C.addBlocker(ccw([S.pt(0, -1), S.pt(run, -1), S.pt(run, 1), S.pt(0, 1)]), 0, C.walkBlockers, [], { top: 3 });
  const low = resample([U.east[0], edge(27)], 60), zc = 4.35; // along the east side, south to north
  P.T.use(110, '#a9bcbf').sweep(low, [[2.6, zc], [0.05, zc - 0.12]], {}).sweep(low, [[2.62, zc - 0.85], [2.62, zc - 0.05]], {});
  M.use(LAYER.POWDER, '#dfe5e5').sweep(low, [[2.56, zc - 0.06], [2.7, zc - 0.06], [2.7, zc + 0.08], [2.56, zc + 0.08], [2.56, zc - 0.06]], { caps: true }).sweep(low, [[2.58, zc - 0.92], [2.66, zc - 0.92], [2.66, zc - 0.84], [2.58, zc - 0.84], [2.58, zc - 0.92]], { caps: true });
  for (const q of along(low, 2)) M.at(q[0], q[1], q[2], q[3], 0).use(LAYER.POWDER, '#c8d0d0').box(-0.04, 0.04, zc - 0.2, zc - 0.02, 0, 2.6, BACK).box(-0.03, 0.03, zc - 0.9, zc - 0.04, 2.56, 2.64, TOP | BOTTOM);
  for (const q of along(low, 9, { inset: 4 })) C.lampSpots.push({ x: q[0] + q[3] * 1.4, y: q[1] - q[2] * 1.4, h: zc - 0.4, r: 6, color: '#ffe6c4', power: 0.6 });

  // ---- entrance at the south-east corner: a solid white canopy, dark glass set back below it
  const lip = spline(U.awning, { step: 1.2 }), inner1 = [...cut(se, place(se, lip[0]), pathLength(se))], slab = ccw([...inner1.map((p) => [p[0], p[1]]), ...lip.slice().reverse()]);
  M.use(LAYER.GRC, WHITE).sweep(lip, [[-0.4, aw0], [-0.02, aw0], [0.05, aw0 + 0.08], [0.05, aw1 - 0.1], [0, aw1], [-0.3, aw1], [-0.3, aw1 - 0.12]], { caps: true });
  M.use(LAYER.PANEL, '#b9bec0').cap(slab, [], aw1 - 0.1).use(LAYER.PANEL, '#cfd0cc').cap(slab, [], aw0 + 0.02, { up: false });
  for (const q of along(lip, 1.9, { inset: 0.9 })) M.at(q[0], q[1], q[2], q[3], 0).use(LAYER.POWDER, '#8b9295').box(-0.02, 0.02, aw1 - 0.1, aw1 - 0.085, -3.2, -0.32, BOTTOM);
  P.G.use(0, '#8d9da1').roomType(roomAttr(ROOM.LOBBY, 5, aw0 + 0.6, 12, 9)).sweep(back, [[0, 0.08], [0, aw0]], { smooth: true });
  for (const q of along(back, 1.45)) M.at(q[0], q[1], q[2], q[3], 0).use(LAYER.ALU, '#8b9094').box(-0.035, 0.035, 0, aw0, -0.02, 0.1, BACK | TOP | BOTTOM);
  M.use(LAYER.ALU, '#8b9094').sweep(back, [[0, 2.55], [0.09, 2.55], [0.09, 2.63], [0, 2.63]], {}).use(LAYER.PANEL, '#cfd0cc').cap(ccw([...mouth, ...back.slice().reverse()].map((p) => [p[0], p[1]])), [], aw0 + 0.02, { up: false });
  for (const [a, b] of [[mouth[0], back[0]], [back[back.length - 1], mouth[mouth.length - 1]]]) { const F = Face.between(P, a, b); F.M.use(LAYER.CANE, CANE).rect(0, F.len, 0, aw0, 0, 0, 14.6 - aw0); }
  for (const q of along(mouth, 5, { inset: 2 })) C.lampSpots.push({ x: q[0], y: q[1], h: aw0 - 0.2, r: 7, color: '#ffe3bd', power: 0.9 });
  C.solid(key, slab, aw0, aw1, { walk: false });

  // white portals of the garden side
  for (const [x, y, w] of U.doors) {
    const m = place(westLine, [x, y]), q = cut(westLine, m - w / 2, m + w / 2), a = q[0], b = q[q.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
    const t = 0.14 + Math.max(0, ...q.map((p) => (p[0] - a[0]) * uy - (p[1] - a[1]) * ux)); // the glass stands in front of the bulge of the wall
    const F = new Face(P, (a[0] + b[0] - ux * w) / 2, (a[1] + b[1] - uy * w) / 2, ux, uy, w), out = 1.3, H = 2.95;
    F.M.use(LAYER.POWDER, '#dcdedd').box(-0.16, 0, 0, H - 0.16, 0, out, BACK | BOTTOM).box(w, w + 0.16, 0, H - 0.16, 0, out, BACK | BOTTOM).box(-0.16, w + 0.16, H - 0.16, H, 0, out, BACK);
    F.M.use(LAYER.POWDER, '#8d9294').box(-0.165, w + 0.165, 1, 1.02, 0.02, out - 0.06, FRONT | BACK | TOP | BOTTOM); // joint in the cheeks
    F.glass(0, w, 0.05, H - 0.16, t, { room: ROOM.LOBBY, w: 4, sh: 3.6, d: 9, base: 0, tint: '#b3c2bd' });
    const n = Math.max(2, Math.round(w / 1.2)); for (let i = 1; i < n; i++) F.M.use(LAYER.ALU, '#a9aeb0').box((i * w) / n - 0.025, (i * w) / n + 0.025, 0, H - 0.16, t, t + 0.07, BACK | TOP | BOTTOM);
    const o = F.pt(w / 2, 1.6); C.lampSpots.push({ x: o[0], y: o[1], h: 2.6, r: 7, color: '#ffe3bd', power: 0.9 });
  }

  // ---- north end: white ribs over a recessed foyer; their feet sink towards the west
  const start = resample(cut(east, ul - 14, ul), 14).map((p) => [p[0], p[1], 5.6]), hd = [...start.slice(0, -1), ...head], flat = hd.map((p) => [p[0], p[1]]), top = 10.95, hem = (q) => q[5];
  M.use(LAYER.POWDER, '#c9cac5'); drape(M, hd.map((p) => [p[0], p[1], p[2]]), (p) => Math.min(top - 0.5, p[2] + 1.15), () => top);
  M.use(LAYER.PANEL, WHITE).sweep(flat, [[-0.3, top], [0.34, top], [0.34, top + 0.12], [-0.3, top + 0.12]], { smooth: true });
  for (const q of along(hd, 0.68)) M.at(q[0], q[1], q[2], q[3], 0).use(LAYER.POWDER, WHITE).box(-0.11, 0.11, hem(q), top + 0.05, -0.04, 0.42, BACK | TOP);
  const inner = shift(flat, -3.2), pick = (p) => hd[near(hd, p)];
  M.use(LAYER.POWDER, '#d9dad6'); // soffit: from the feet of the wall up to the ceiling of the foyer
  M.at(0, 0, 1, 0, 0);
  for (let i = 1; i < inner.length; i++) { const a = inner[i - 1], b = inner[i], p = pick(a), q = pick(b), h = (r) => Math.min(top - 0.5, r[2] + 1.15); M.quad([a[0], 5.2, -a[1]], [b[0], 5.2, -b[1]], [q[0], h(q), -q[1]], [p[0], h(p), -p[1]]).quad([p[0], h(p), -p[1]], [q[0], h(q), -q[1]], [b[0], 5.2, -b[1]], [a[0], 5.2, -a[1]]); }
  P.G.use(0, '#93a49f').roomType(roomAttr(ROOM.LOBBY, 6, 5, 12, 5)).sweep(inner, [[0, 0.05], [0, 5.25]], { smooth: true });
  for (const q of along(inner, 1.6)) M.at(q[0], q[1], q[2], q[3], 0).use(LAYER.ALU, '#b4babb').box(-0.035, 0.035, 0, 5.25, 0, 0.14, BACK | TOP | BOTTOM);
  for (const q of along(cut(shift(flat, -1.3), 12, 41), 7.4)) { M.use(LAYER.STUCCO, '#d9dbd9').cyl(q[0], q[1], 0, 5.6, 0.3, 0.3, 18, { top: false }); C.addBlocker(ellipse(q[0], q[1], 0.35, 0.35, 0, 8), 0, C.walkBlockers, [], { top: 4.8 }); }
  for (const c of U.crescents) { // planting under the ribs inside a dark kerb
    const r = ccw(spline(c, { closed: true, step: 0.8 }));
    M.use(LAYER.STONE, '#5f5049').sweep(r, [[0.42, -0.05], [0.42, 0.4], [0, 0.4], [0, 0.2]], { closed: true, smooth: true });
    M.use(LAYER.GRASS, '#5f7a3c').cap(r, [], 0.32);
    for (const [x, y] of scatter(r, 0.9, () => M.rand(), { gap: 0.6, margin: 0.25 })) C.tufts.push([x, y, 0.28, 0.32 + 0.35 * M.rand(), M.rand() < 0.3 ? 3 : 0]);
    C.addBlocker(r, 0.3, C.walkBlockers, [], { top: 0.5 });
  }

  // ---- round roof light: a pale cone with glass panes
  const [lx, ly, lr] = U.light, z = lawnH(lx, ly) - 0.2, r0 = ellipse(lx, ly, lr + 0.3, lr + 0.3, 0, 48);
  M.use(LAYER.POWDER, '#e6e7e3').sweep(r0, [[0, z], [-0.5, z + 2.1], [-0.62, z + 2.2], [-0.75, z + 2.2]], { closed: true, smooth: true });
  for (const q of along(r0, 1.35, { closed: true })) M.at(q[0], q[1], q[2], q[3], 0).use(LAYER.POWDER, '#f3f5f4').quad([-0.05, z, 0.05], [0.05, z, 0.05], [0.05, z + 2.12, -0.44], [-0.05, z + 2.12, -0.44]);
  M.use(LAYER.SKYLIGHT, '#b0c0be').cap(ellipse(lx, ly, lr - 0.42, lr - 0.42, 0, 40), [], z + 2.1);

  // ---- garden between building and road
  for (const [tint, o] of UAC_PADS) { const r = spline(ccw(o), { closed: true, step: 0.7, straight: 9 }); M.use(LAYER.POUR, tint).cap(r, [], 0.125).use(LAYER.CONCRETE, '#d9d9d5').sweep(r, [[0.12, 0], [0.12, 0.14], [0, 0.14], [0, 0.11]], { closed: true, smooth: true }); C.paved.push({ ring: r, holes: [], park: true }); }
  { const [x, y, a, b, rot, h] = UAC_CANOPY, el = ellipse(x, y, a, b, rot, 40); M.use(LAYER.POWDER, WHITE).sweep(el, [[-0.7, h - 0.24], [-0.15, h - 0.18], [0, h - 0.08], [0, h], [-0.2, h + 0.06]], { closed: true, smooth: true }).cap(shift(el, -0.2, { closed: true }), [], h + 0.06).cap(shift(el, -0.7, { closed: true }), [], h - 0.24, { up: false }); for (const [u, v] of [[0.6, 0.5], [-0.6, 0.5], [0.6, -0.5], [-0.6, -0.5]]) M.cyl(x + u * a, y + v * b, 0, h - 0.2, 0.07, 0.07, 10, { top: false }); }
  { const [x, y, r] = UAC_PLANTER, el = ellipse(x, y, r, r, 0, 30); M.use(LAYER.CONCRETE, '#e2e4e2').sweep(el, [[0.12, 0], [0.12, 1.1], [-0.12, 1.1], [-0.12, 0.8]], { closed: true, smooth: true }); M.use(LAYER.SOIL, '#5c4f40').cap(el, [], 0.85); for (let i = 0; i < 9; i++) C.tufts.push([x + (M.rand() - 0.5) * 2.4, y + (M.rand() - 0.5) * 2.4, 0.85, 0.5 + 0.3 * M.rand(), i % 2 ? 3 : 0]); }

  // ---- simplified volumes
  const slice = (y0, y1) => ccw([[xW(y0), y0], [xS(y0), y0], [xS(y1), y1], [xW(y1), y1]]);
  C.solid(key, ccw([...head.map((p) => [p[0], p[1]]), ...split.slice(1, -1), ...se, E1]), 4.9, 13.2, { walk: false });
  C.solid(key, ccw([...keel, heel, ...cut(se, tip, g0), ...back, ...cut(se, g1, pathLength(se)), edge(14, -RIM), [-24, -128]].map((p) => [p[0], p[1]])), 0, 13, { pick: false, sky: false });
  for (let y = -131; y > -244; y -= 14) { const y1 = Math.max(-244.4, y - 14); C.solid(key, slice(y, y1), 0, Math.max(0.6, (hW(y) + hS(y1)) / 2 - 0.5)); }
  C.solid(key, ellipse(lx, ly, lr, lr, 0, 16), z, z + 2.2, { walk: false });
  C.addFootprint(key, ccw([...head.map((p) => [p[0], p[1]]), ...westLine, ...se, E1]));
  C.anchors.set(key, { x: 8, y: -170, h: 22 });
}
/** Thin joint on the blade, in short pieces so that it follows the curved surface; dirt has filled it unevenly. */
function joint(M, a, b) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.4) return;
  const nx = ((b[1] - a[1]) / l) * 0.075, ny = (-(b[0] - a[0]) / l) * 0.075, n = Math.ceil(l / 2), p = (f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], h = (y) => bladeH(y) + 0.025;
  M.at(0, 0, 1, 0, 0);
  for (let i = 0; i < n; i++) { const [q, r] = [p(i / n), p((i + 1) / n)], f = M.rand(); if (f < 0.12) continue; M.use(LAYER.MARK, f < 0.4 ? '#a49d96' : f < 0.8 ? '#8f877f' : '#7a726a').quad([q[0] - nx, h(q[1]), -(q[1] - ny)], [q[0] + nx, h(q[1]), -(q[1] + ny)], [r[0] + nx, h(r[1]), -(r[1] + ny)], [r[0] - nx, h(r[1]), -(r[1] - ny)]); }
}
