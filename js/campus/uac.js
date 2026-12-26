// University activity centre: a leaf-shaped roof. One half is a lawn that comes down to the ground at the tip, the other a
// paved blade that rises above it; between them runs a glass wall. The round north end hangs over a glazed foyer behind
// white ribs that reach lower towards the west; a stair under a sloping canopy leads down from the walkway along the east
// side. Outlines, heights, doors and paths are traced (data/south-plan.js); the rhythm of the glass is made up.
import { LAYER, ROOM, BACK, TOP, BOTTOM, Face, along, stairs, railing } from '../build/facade.js';
import { spline, ellipse, shift, scatter, cut, pathLength, resample, place, meet } from '../build/shape.js';
import { roomAttr } from '../materials/glass.js';
import { ccw } from './campus.js';
import { UAC_PLAN as U, UAC_PADS, UAC_CANOPY, UAC_PLANTER } from '../data/south-plan.js';
import { GROUND } from './tones.js';

const WHITE = '#f1f2f0', lerp = (a, b, f) => a + (b - a) * f;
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
  const xW = (y) => table(west, y, 0, 1), xS = (y) => table(split, y, 0, 1), hW = (y) => table(west, y, 2, 1), hS = (y) => table(U.lawn, y);
  const seN = se.slice().reverse(), xR = (y) => (y > E0[1] ? E1[0] + ((y - E1[1]) * (E0[0] - E1[0])) / (E0[1] - E1[1]) : table(seN, y, 0, 1));
  const lawnH = (x, y) => { const v = Math.min(1, Math.max(0, (x - xW(y)) / (xS(y) - xW(y) || 1))), k = Math.min(1, (y + 245) / 40); return lerp(hW(y) - 0.3, hS(y), v) + 0.9 * k * Math.sin(Math.PI * v) ** 0.8; };

  // ---- lawn, its paths and the gutter walk inside the west rim
  const Y0 = -131.2, Y1 = -243.8;
  M.use(LAYER.GRASS, '#516134').grid(20, 96, (u, v) => { const y = lerp(Y0, Y1, v), x = lerp(xW(y), xS(y), u); return [x, y, lawnH(x, y)]; }, { flip: true });
  const ribbon = (line, w, rise) => {
    const n = Math.max(1, Math.ceil(pathLength(line) / 0.9)), c = resample(line, n), L = shift(c, -w / 2), R = shift(c, w / 2), m = Math.min(L.length, R.length), h = (p) => lawnH(p[0], p[1]) + rise;
    M.at(0, 0, 1, 0, 0);
    for (let i = 1; i < m; i++) { const [a, b, q, r] = [R[i - 1], R[i], L[i], L[i - 1]]; M.quad([a[0], h(a), -a[1]], [b[0], h(b), -b[1]], [q[0], h(q), -q[1]], [r[0], h(r), -r[1]], [[0, i], [0, i + 1], [w, i + 1], [w, i]]); }
  };
  for (const [w, tone, line] of U.paths) { M.use(w > 0.9 ? LAYER.PAVERS : LAYER.CONCRETE, tone); ribbon(spline(line, { step: 1 }), w, 0.05); }
  M.use(LAYER.SLABS, '#9b9d98'); ribbon(cut(shift(west.map((p) => [p[0], p[1]]), -0.85), 3, 118), 1.05, 0.045);
  for (const [x, y] of scatter(ccw([...west.map((p) => [p[0] + 1.6, p[1]]), ...split.slice().reverse()]), 9, () => M.rand(), { gap: 1.6 })) C.tufts.push([x, y, lawnH(x, y), 0.26 + 0.26 * M.rand(), 0]);

  // ---- paved blade: panels with dark joints and rows of small drains
  M.use(LAYER.SCREED, '#c3c4c2').at(0, 0, 1, 0, 0);
  const N = 46, row = (i) => { const y = lerp(-131, -244.6, i / N); return [[xS(y), y], [xR(y), y]]; };
  for (let i = 0; i < N; i++) {
    const [a, b] = row(i), [d, c] = row(i + 1), v0 = i * 2.47, v1 = v0 + 2.47;
    for (let k = 0; k < 4; k++) {
      const p = (A, B, f) => [lerp(A[0], B[0], f), A[1]], q = [p(d, c, k / 4), p(d, c, (k + 1) / 4), p(a, b, (k + 1) / 4), p(a, b, k / 4)];
      M.quad(...q.map(([x, y]) => [x, bladeH(y), -y]), [[q[0][0], -v1], [q[1][0], -v1], [q[2][0], -v0], [q[3][0], -v0]]);
    }
  }
  M.use(LAYER.SCREED, '#c3c4c2').cap(ccw([...head.map((p) => [p[0], p[1]]), [xR(-131), -131], E1]), [], (x, y) => bladeH(y));
  const seam = spline(U.gravel, { step: 1.2 }), near = (ring, p) => ring.reduce((m, q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1];
  M.use(LAYER.GRAVEL, '#a5a5a4').cap(ccw([...head.slice(near(head, seam[0])).map((p) => [p[0], p[1]]), split[near(split, seam[seam.length - 1])], ...seam.slice().reverse()]), [], (x, y) => bladeH(y) + 0.012);
  const ul = pathLength(east), ax = (E0[0] - E1[0]) / ul, ay = (E0[1] - E1[1]) / ul; // along the east edge, southwards
  const inBlade = (x, y) => y < -110 && y > -243.5 && x > (y > -134 ? table(U.gravel, y, 0, 1) : xS(y)) + 0.7 && x < xR(y) - 0.35;
  const lay = (s, t) => [E1[0] + ax * s + ay * t, E1[1] + ay * s - ax * t]; // t > 0: west of the edge
  for (let s = 4; s < 140; s += 6.1) { let run = null; for (let t = 0; t <= 46; t += 0.5) { const q = lay(s, t), ok = inBlade(...q); if (ok && !run) run = q; if ((!ok || t === 46) && run) { const e = lay(s, t - 0.5); joint(M, run, e); run = null; } } }
  for (let t = 5.6; t < 46; t += 5.6) { let run = null; for (let s = 0; s <= 140; s += 1.5) { const q = lay(s, t), ok = inBlade(...q); if (ok && run) joint(M, run, q); run = ok ? q : null; } }
  M.use(LAYER.PLAIN, '#4d5255');
  for (let s = 5.5; s < 140; s += 3.05) for (let t = 1.4; t < 46; t += 1.4) { const q = lay(s, t); if (inBlade(...q)) M.cyl(q[0], q[1], bladeH(q[1]), bladeH(q[1]) + 0.07, 0.11, 0.09, 6); }

  // ---- white edges: a bright lip on top, a recessed band, a thin line below
  const rim = [[0.1, -1.32], [0.52, -1.32], [0.62, -1.24], [0.62, -1.1], [0.5, -1.04], [0.5, 0.04], [RIM, 0.12], [RIM, 0.42], [0.36, 0.42], [0.36, -0.02]];
  M.use(LAYER.PANEL, WHITE).sweep([...se, ...resample(east, 58).slice(1, -1), ...head].map(lift), rim, {});
  M.sweep(west, [[0.1, -1.3], [0.56, -1.3], [0.66, -1.22], [0.66, -1.08], [0.54, -1.02], [0.54, -0.22], [0.76, -0.14], [0.76, 0.12], [0.3, 0.12], [0.24, -0.85]], {});
  M.sweep(split.map(lift), [[-0.2, -0.95], [0.3, -0.92], [0.36, -0.8], [0.3, -0.62], [0.3, 0], [0.38, 0.06], [0.38, 0.36], [0, 0.36], [0, -0.02]], {});

  // ---- walls: strips of green-grey glass of changing width, thin posts, pale streaks and small dark windows
  const TINTS = ['#6b7a72', '#76857d', '#7f8e86', '#617068', '#717f78'], COOL = ['#67757b', '#737f85', '#7d898e', '#5d6a71', '#6d7a80'];
  const wall = (path, top, { from = () => 0, seed, tints = TINTS, vents = 0.26, pale = '#a3b0aa', clear = 0.2 }) => { // most strips are coated, the others clear
    const L = pathLength(path);
    for (let s = 0; s < L - 0.01;) {
      const w = Math.min(L - s, 0.7 + 2.2 * M.rand() ** 2), c = cut(path, s, s + w);
      const tone = tints[Math.floor(M.rand() * tints.length)];
      if (M.rand() < clear) { P.G.use(0, tone).roomType(roomAttr(ROOM.HALL, 7, 5.2, 13, seed)); drape(P.G, c, from, top, s); } else { M.use(LAYER.GLOSS, tone, 0.08); drape(M, c, from, top, s); }
      s += w;
    }
    for (const q of along(path, 1.18)) {
      const t = top(q), b = from(q), r = M.rand(), f = M.at(q[0], q[1], q[2], q[3], 0);
      if (t - b < 0.6) continue;
      f.use(LAYER.PLAIN, '#7c8883').box(-0.025, 0.025, b, t, 0, 0.09, BACK | TOP | BOTTOM);
      if (r < 0.5) { const h = b + (t - b) * (0.25 + 0.6 * M.rand()), x = 0.2 + 0.7 * M.rand(); f.use(LAYER.PLAIN, pale, 0.2).box(x, x + 0.05 + 0.12 * M.rand(), h, t, 0, 0.05, BACK | TOP); }
      if (t - b > 7 && M.rand() < vents) { const h = Math.min(t - 2.6, b + 6.6 + 1.8 * M.rand()); f.use(LAYER.PLAIN, '#2b3334').box(0.12, 1.04, h, h + 1.6, 0, 0.04, BACK).use(LAYER.PLAIN, '#a9b5ae').box(0.12, 1.04, h - 0.7, h - 0.64, 0, 0.07, BACK); }
    }
  };
  const westLine = west.map((p) => [p[0], p[1]]), under = (q) => bladeH(q[1]) - 1.25, onLawn = (q) => lawnH(q[0] - 0.1, q[1]) - 0.1;
  wall(westLine, (q) => table(west, q[1], 2, 1) - 1.15, { seed: 3 });
  wall(cut(east, 0, ul - 13), under, { seed: 6, tints: COOL });
  const g0 = place(se, U.recess[0]), g1 = place(se, U.recess[1]), mouth = cut(se, g0, g1), back = shift(mouth, -U.recess[2]), [aw0, aw1] = U.awningH, cool = { seed: 8, tints: COOL, vents: 0.12, pale: '#b3bfc0' };
  wall(cut(se, U.tip, g0), under, cool); wall(mouth, under, { ...cool, from: () => aw0 }); wall(cut(se, g1, pathLength(se)), under, cool);
  const root = cut(se, U.tip, U.tip + 0.1)[0], keel = split.filter((p) => p[1] > root[1]), heel = [xS(root[1]), root[1]];
  wall([heel, [root[0], root[1]]], under, { ...cool, from: (q) => Math.max(0, onLawn(q)) }); // narrow end wall below the overhanging tip
  M.use(LAYER.PLAIN, '#dfe2e0').cap(ccw([heel, [root[0], root[1]], ...cut(se, 0, U.tip).reverse().slice(1).map((p) => [p[0], p[1]]), ...split.filter((p) => p[1] <= root[1]).reverse()]), [], bladeH(root[1]) - 1.2, { up: false });
  wall([...keel, heel], (q) => bladeH(q[1]) - 0.85, { from: onLawn, seed: 4, vents: 0, tints: ['#66746f', '#76847f', '#5a6863', '#808e88'], pale: '#aab6b2' });

  // ---- canopy along the east side: white and sloping over the stair, then glass round the south-east corner
  const rimE = [U.east[1], U.east[0]], edge = (s, t = 0) => [rimE[0][0] + ax * s - ay * t, rimE[0][1] + ay * s + ax * t]; // s southwards, t outwards
  const slope = spline(U.canopy.map(([s, z]) => [s, z]), { step: 1 }).map(([s, z]) => [...edge(s), z]).reverse();
  M.use(LAYER.PANEL, '#f3f4f3').sweep(slope, [[0.85, -0.16], [2.5, -0.16], [2.56, -0.1], [2.56, 0.02], [0.85, 0.02], [0.85, -0.16]], { caps: true });
  M.use(LAYER.PLAIN, '#aeb4b5'); for (const p of along(slope, 5)) M.at(p[0], p[1], p[2], p[3], p[5]).box(-0.02, 0.02, 0.02, 0.03, 0.85, 2.56, BACK | BOTTOM);
  const [s0, s1, rise] = U.stair, S = new Face(P, ...edge(s1, 1.55), -ax, -ay), run = s1 - s0;
  stairs(S.M.use(LAYER.CONCRETE, '#c9cac6'), 0, run, -0.85, 0.85, 0, rise, { solid: false, th: 0.2 });
  for (const t of [-0.92, 0.92]) { const l = [[...S.pt(0, t), 0], [...S.pt(run, t), rise]]; M.use(LAYER.PANEL, WHITE).sweep(l, [[0.05, -0.32], [0.05, 0.16], [-0.05, 0.16], [-0.05, -0.32], [0.05, -0.32]], { caps: true }); railing(P, l, 0.12, { height: 0.95, post: 1.3 }); }
  for (const s of [3, 6.4, 10, 14.2, 18.6, 23]) { const p = edge(s, 2.42), z = table(U.canopy.map(([a, b]) => [-a, b]), -s); M.use(LAYER.PLAIN, WHITE).cyl(p[0], p[1], 0, z - 0.14, 0.07, 0.07, 10, { top: false }); }
  C.addBlocker(ccw([S.pt(0, -1), S.pt(run, -1), S.pt(run, 1), S.pt(0, 1)]), 0, C.walkBlockers, [], { top: 3 });
  const low = resample([U.east[0], edge(27)], 60), zc = 4.35; // along the east side, south to north
  P.T.use(110, '#a9bcbf').sweep(low, [[2.6, zc], [0.05, zc - 0.12]], {}).sweep(low, [[2.62, zc - 0.85], [2.62, zc - 0.05]], {});
  M.use(LAYER.PLAIN, '#dfe5e5').sweep(low, [[2.56, zc - 0.06], [2.7, zc - 0.06], [2.7, zc + 0.08], [2.56, zc + 0.08], [2.56, zc - 0.06]], { caps: true }).sweep(low, [[2.58, zc - 0.92], [2.66, zc - 0.92], [2.66, zc - 0.84], [2.58, zc - 0.84], [2.58, zc - 0.92]], { caps: true });
  for (const q of along(low, 2)) M.at(q[0], q[1], q[2], q[3], 0).use(LAYER.PLAIN, '#c8d0d0').box(-0.04, 0.04, zc - 0.2, zc - 0.02, 0, 2.6, BACK).box(-0.03, 0.03, zc - 0.9, zc - 0.04, 2.56, 2.64, TOP | BOTTOM);
  for (const q of along(low, 9, { inset: 4 })) C.lampSpots.push({ x: q[0] + q[3] * 1.4, y: q[1] - q[2] * 1.4, h: zc - 0.4, r: 6, color: '#ffe6c4', power: 0.6 });

  // ---- entrance at the south-east corner: a solid white canopy, dark glass set back below it
  const lip = spline(U.awning, { step: 1.2 }), inner1 = [...cut(se, place(se, lip[0]), pathLength(se))], slab = ccw([...inner1.map((p) => [p[0], p[1]]), ...lip.slice().reverse()]);
  M.use(LAYER.PANEL, WHITE).sweep(lip, [[-0.4, aw0], [-0.02, aw0], [0.05, aw0 + 0.08], [0.05, aw1 - 0.1], [0, aw1], [-0.3, aw1], [-0.3, aw1 - 0.12]], { caps: true });
  M.use(LAYER.PANEL, '#b9bec0').cap(slab, [], aw1 - 0.1).use(LAYER.PLAIN, '#dcdfde').cap(slab, [], aw0 + 0.02, { up: false });
  for (const q of along(lip, 1.9, { inset: 0.9 })) M.at(q[0], q[1], q[2], q[3], 0).use(LAYER.PLAIN, '#8b9295').box(-0.02, 0.02, aw1 - 0.1, aw1 - 0.085, -3.2, -0.32, BOTTOM);
  P.G.use(0, '#8d9da1').roomType(roomAttr(ROOM.LOBBY, 5, aw0 + 0.6, 12, 9)).sweep(back, [[0, 0.08], [0, aw0]], { smooth: true });
  for (const q of along(back, 1.45)) M.at(q[0], q[1], q[2], q[3], 0).use(LAYER.PLAIN, '#4e585c').box(-0.035, 0.035, 0, aw0, -0.02, 0.1, BACK | TOP | BOTTOM);
  M.use(LAYER.PLAIN, '#4e585c').sweep(back, [[0, 2.55], [0.09, 2.55], [0.09, 2.63], [0, 2.63]], {}).use(LAYER.PLAIN, '#d3d7d6').cap(ccw([...mouth, ...back.slice().reverse()].map((p) => [p[0], p[1]])), [], aw0 + 0.02, { up: false });
  for (const [a, b] of [[mouth[0], back[0]], [back[back.length - 1], mouth[mouth.length - 1]]]) { const F = Face.between(P, a, b); F.M.use(LAYER.GLOSS, COOL[3]).rect(0, F.len, 0, aw0, 0); }
  for (const q of along(mouth, 5, { inset: 2 })) C.lampSpots.push({ x: q[0], y: q[1], h: aw0 - 0.2, r: 7, color: '#ffe3bd', power: 0.9 });
  C.solid(key, slab, aw0, aw1, { walk: false });

  // white portals of the garden side
  for (const [x, y, w] of U.doors) {
    const s = near(westLine, [x, y]), a = westLine[Math.max(0, s - 1)], b = westLine[Math.min(westLine.length - 1, s + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, d = (x - a[0]) * ux + (y - a[1]) * uy;
    const F = new Face(P, a[0] + ux * (d - w / 2), a[1] + uy * (d - w / 2), ux, uy, w), out = 0.9;
    F.M.use(LAYER.PANEL, WHITE).box(-0.14, 0, 0, 2.62, 0, out, BACK | BOTTOM).box(w, w + 0.14, 0, 2.62, 0, out, BACK | BOTTOM).box(-0.14, w + 0.14, 2.6, 2.78, 0, out, BACK);
    F.glass(0, w, 0.05, 2.6, 0.2, { room: ROOM.LOBBY, w: 4, sh: 3.6, d: 9, base: 0, tint: '#b3c2bd' });
    const n = Math.max(2, Math.round(w / 1.2)); for (let i = 1; i < n; i++) F.M.use(LAYER.PLAIN, '#a5b0ab').box((i * w) / n - 0.025, (i * w) / n + 0.025, 0, 2.6, 0.2, 0.27, BACK | TOP | BOTTOM);
    const q = F.pt(w / 2, 1.6); C.lampSpots.push({ x: q[0], y: q[1], h: 2.6, r: 7, color: '#ffe3bd', power: 0.9 });
  }

  // ---- north end: white ribs over a recessed foyer; their feet sink towards the west
  const start = resample(cut(east, ul - 14, ul), 14).map((p) => [p[0], p[1], 5.6]), hd = [...start.slice(0, -1), ...head], flat = hd.map((p) => [p[0], p[1]]), top = 10.95, hem = (q) => q[5];
  M.use(LAYER.PLAIN, '#c6cac9'); drape(M, hd.map((p) => [p[0], p[1], p[2]]), (p) => Math.min(top - 0.5, p[2] + 1.15), () => top);
  M.use(LAYER.PANEL, WHITE).sweep(flat, [[-0.3, top], [0.34, top], [0.34, top + 0.12], [-0.3, top + 0.12]], { smooth: true });
  for (const q of along(hd, 0.68)) M.at(q[0], q[1], q[2], q[3], 0).use(LAYER.PANEL, WHITE).box(-0.11, 0.11, hem(q), top + 0.05, -0.04, 0.42, BACK | TOP);
  const inner = shift(flat, -3.2), pick = (p) => hd[near(hd, p)];
  M.use(LAYER.PLAIN, '#dfe1df'); // soffit: from the feet of the wall up to the ceiling of the foyer
  M.at(0, 0, 1, 0, 0);
  for (let i = 1; i < inner.length; i++) { const a = inner[i - 1], b = inner[i], p = pick(a), q = pick(b), h = (r) => Math.min(top - 0.5, r[2] + 1.15); M.quad([a[0], 5.2, -a[1]], [b[0], 5.2, -b[1]], [q[0], h(q), -q[1]], [p[0], h(p), -p[1]]).quad([p[0], h(p), -p[1]], [q[0], h(q), -q[1]], [b[0], 5.2, -b[1]], [a[0], 5.2, -a[1]]); }
  P.G.use(0, '#93a49f').roomType(roomAttr(ROOM.LOBBY, 6, 5, 12, 5)).sweep(inner, [[0, 0.05], [0, 5.25]], { smooth: true });
  for (const q of along(inner, 1.6)) M.at(q[0], q[1], q[2], q[3], 0).use(LAYER.PLAIN, '#aeb8b5').box(-0.035, 0.035, 0, 5.25, 0, 0.14, BACK | TOP | BOTTOM);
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
  M.use(LAYER.PANEL, '#e2e6e4').sweep(r0, [[0, z], [-0.5, z + 2.1], [-0.62, z + 2.2], [-0.75, z + 2.2]], { closed: true, smooth: true });
  for (const q of along(r0, 1.35, { closed: true })) M.at(q[0], q[1], q[2], q[3], 0).use(LAYER.PLAIN, '#f3f5f4').quad([-0.05, z, 0.05], [0.05, z, 0.05], [0.05, z + 2.12, -0.44], [-0.05, z + 2.12, -0.44]);
  M.use(LAYER.SKYLIGHT, '#b9cfc9').cap(ellipse(lx, ly, lr - 0.42, lr - 0.42, 0, 40), [], z + 2.1);

  // ---- garden between building and road
  for (const [tint, o] of UAC_PADS) { const r = spline(ccw(o), { closed: true, step: 0.7, straight: 9 }); M.use(LAYER.POUR, tint).cap(r, [], 0.125).use(LAYER.CONCRETE, '#d9d9d5').sweep(r, [[0.12, 0], [0.12, 0.14], [0, 0.14], [0, 0.11]], { closed: true, smooth: true }); C.paved.push({ ring: r, holes: [], park: true }); }
  { const [x, y, a, b, rot, h] = UAC_CANOPY, el = ellipse(x, y, a, b, rot, 40); M.use(LAYER.PLAIN, WHITE).sweep(el, [[-0.7, h - 0.24], [-0.15, h - 0.18], [0, h - 0.08], [0, h], [-0.2, h + 0.06]], { closed: true, smooth: true }).cap(shift(el, -0.2, { closed: true }), [], h + 0.06).cap(shift(el, -0.7, { closed: true }), [], h - 0.24, { up: false }); for (const [u, v] of [[0.6, 0.5], [-0.6, 0.5], [0.6, -0.5], [-0.6, -0.5]]) M.cyl(x + u * a, y + v * b, 0, h - 0.2, 0.07, 0.07, 10, { top: false }); }
  { const [x, y, r] = UAC_PLANTER, el = ellipse(x, y, r, r, 0, 30); M.use(LAYER.CONCRETE, '#e2e4e2').sweep(el, [[0.12, 0], [0.12, 1.1], [-0.12, 1.1], [-0.12, 0.8]], { closed: true, smooth: true }); M.use(LAYER.SOIL, '#5c4f40').cap(el, [], 0.85); for (let i = 0; i < 9; i++) C.tufts.push([x + (M.rand() - 0.5) * 2.4, y + (M.rand() - 0.5) * 2.4, 0.85, 0.5 + 0.3 * M.rand(), i % 2 ? 3 : 0]); }

  // ---- simplified volumes
  const slice = (y0, y1) => ccw([[xW(y0), y0], [xS(y0), y0], [xS(y1), y1], [xW(y1), y1]]);
  C.solid(key, ccw([...head.map((p) => [p[0], p[1]]), ...split.slice(1), ...se, E1]), 4.9, 13.2, { walk: false });
  C.solid(key, ccw([...keel, heel, ...cut(se, U.tip, g0), ...back, ...cut(se, g1, pathLength(se)), edge(14, -RIM), [-24, -128]].map((p) => [p[0], p[1]])), 0, 13, { pick: false, sky: false });
  for (let y = -131; y > -244; y -= 14) { const y1 = Math.max(-244.4, y - 14); C.solid(key, slice(y, y1), 0, Math.max(0.6, (hW(y) + hS(y1)) / 2 - 0.5)); }
  C.solid(key, ellipse(lx, ly, lr, lr, 0, 16), z, z + 2.2, { walk: false });
  C.addFootprint(key, ccw([...head.map((p) => [p[0], p[1]]), ...westLine, ...se, E1]));
  C.anchors.set(key, { x: 8, y: -170, h: 22 });
}
/** Thin dark joint on the blade, in short pieces so that it follows the curved surface. */
function joint(M, a, b) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.4) return;
  const nx = ((b[1] - a[1]) / l) * 0.045, ny = (-(b[0] - a[0]) / l) * 0.045, n = Math.ceil(l / 2), p = (f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], h = (y) => bladeH(y) + 0.025;
  M.use(LAYER.PLAIN, '#54585a').at(0, 0, 1, 0, 0);
  for (let i = 0; i < n; i++) { const [q, r] = [p(i / n), p((i + 1) / n)]; M.quad([q[0] - nx, h(q[1]), -(q[1] - ny)], [q[0] + nx, h(q[1]), -(q[1] + ny)], [r[0] + nx, h(r[1]), -(r[1] + ny)], [r[0] - nx, h(r[1]), -(r[1] - ny)]); }
}
