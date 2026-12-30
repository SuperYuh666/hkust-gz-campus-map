// University activity centre: a leaf-shaped roof. One half is a lawn that comes down to the ground at the tip, held by a round white rim,
// the other a paved blade that rises above it to a sharp point; both edges are the same smooth band between two thin lips. The walls stand back below: metal sections in the colours of bamboo, painted
// in several tones, with tall bays of glass between them. The round north end hangs over a glazed foyer behind white ribs that reach lower
// towards the west; a stair under a sloping canopy leads down from the walkway along the east side. Outlines, heights, doors, paths and windows
// are measured (data/south-plan.js); the bays of the long glass wall follow the architects' photographs.
import { LAYER, ROOM, FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM, Face, along, stairs, railing } from '../build/facade.js';
import { spline, ellipse, shift, scatter, cut, pathLength, resample, place, meet } from '../build/shape.js';
import { roomAttr } from '../materials/glass.js';
import { ccw, cw } from './campus.js';
import { STAIRS } from './lakeside.js';
import { pointInRing } from '../geo-utils.js';
import { UAC_PLAN as U, UAC_PADS } from '../data/south-plan.js';
import { WALKWAYS } from '../data/walk-plan.js';

const WHITE = '#efede5', lerp = (a, b, f) => a + (b - a) * f;
/** Linear interpolation in a table sorted from north to south (y falling). */
const table = (T, y, i = 1, j = 0) => { if (y >= T[0][j]) return T[0][i]; for (let k = 1; k < T.length; k++) if (y >= T[k][j]) { const a = T[k - 1], b = T[k]; return lerp(a[i], b[i], (a[j] - y) / (a[j] - b[j])); } return T[T.length - 1][i]; };
/** Paving of the blade: it rises along the east side and falls a little towards the lawn. */
const [SE, NE] = U.east, UL = Math.hypot(NE[0] - SE[0], NE[1] - SE[1]), UX = (NE[0] - SE[0]) / UL, UY = (NE[1] - SE[1]) / UL;
const bladeH = (x, y) => { const dx = x - SE[0], dy = y - SE[1]; return table(U.blade, dx * UX + dy * UY - 0.17 * (dy * UX - dx * UY)); }, lift = (p) => [p[0], p[1], bladeH(p[0], p[1])];
/** The blade's edge: LIP above the paving, UNDER below it; the paving ends RIM within the outline, hidden by the lip. */
const RIM = 0.72, LIP = 0.56, UNDER = 1.1, inwards = (path) => shift(path, -RIM);
/** Line behind an outline, on its left; the distance goes over from d0 to d1. */
function behind(path, d0, d1 = d0) {
  const L = pathLength(path); let s = 0;
  return path.map((p, i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (i) s += Math.hypot(p[0] - a[0], p[1] - a[1]);
    const d = lerp(d0, d1, s / L); return [p[0] - ((b[1] - a[1]) / l) * d, p[1] + ((b[0] - a[0]) / l) * d, ...p.slice(2)];
  });
}
/** Where two lines cross near the southern tip, `a` from north to south, `b` from south to north; both are cut there. */
function cross(a, b) {
  const e = b.slice().reverse(); let y = a[a.length - 1][1], x;
  while ((x = table(a, y, 0, 1)) > table(e, y, 0, 1)) y += 0.02;
  a.splice(a.findIndex((p) => p[1] <= y), Infinity, [x, y]); b.splice(0, b.findIndex((p) => p[1] > y), [x, y]); return [x, y];
}

export function buildUAC(C) {
  const key = 'UAC', P = C.part(key), M = P.M;
  const west = spline(U.west, { step: 2, straight: 30 }), split = inwards(spline(U.split, { step: 2.2 })), head = inwards(spline(U.head, { step: 1 })), se = inwards(spline(U.se, { step: 1.6 })), [a0, E1] = inwards(U.east);
  const E0 = meet(se[se.length - 2], se[se.length - 1], a0, E1), east = [E0, E1]; se[se.length - 1] = E0; // shared corner in the south-east
  const [, yT] = cross(split, se);
  // building lines; the glass wall and the one in the south-east meet in a sharp corner below the overhanging tip
  const westLine = behind(west, U.behind.west), glass = behind(spline(U.split, { step: 2.2 }), U.behind.lawn), wallSE = behind(spline(U.se, { step: 1.6 }), ...U.behind.se);
  const e0 = meet(wallSE[wallSE.length - 2], wallSE[wallSE.length - 1], shift(U.east, -U.behind.east)[0], E1), wallE = [e0, E1]; wallSE[wallSE.length - 1] = e0;
  const corner = cross(glass, wallSE), sl = pathLength(wallE);
  const xW = (y) => table(west, y, 0, 1), xS = (y) => table(split, y, 0, 1), hW = (y) => table(west, y, 2, 1), hS = (y) => table(U.lawn, y);
  const seN = se.slice().reverse(), xR = (y) => (y > E0[1] ? E1[0] + ((y - E1[1]) * (E0[0] - E1[0])) / (E0[1] - E1[1]) : table(seN, y, 0, 1));
  const lawnH = (x, y) => { const v = Math.min(1, Math.max(0, (x - xW(y)) / (xS(y) - xW(y) || 1))), k = Math.min(1, (y + 245) / 40); return lerp(hW(y) + 0.3, hS(y), v) + 0.6 * k * Math.sin(Math.PI * v) ** 0.8; };

  // ---- lawn up to the foot of the glass wall, its paths and the concrete walk inside the round rim
  const Y0 = -131.2, Y1 = west[west.length - 1][1], xG = (y) => Math.max(xS(y), table(glass, y, 0, 1) + 0.05);
  M.use(LAYER.MEADOW, '#506a2e').grid(20, 96, (u, v) => { const y = lerp(Y0, Y1, v), x = lerp(xW(y), xG(y), u); return [x, y, lawnH(x, y)]; }, { flip: true });
  const ribbon = (line, w, rise) => {
    const n = Math.max(1, Math.ceil(pathLength(line) / 0.9)), c = resample(line, n), L = shift(c, -w / 2), R = shift(c, w / 2), m = Math.min(L.length, R.length), h = (p) => lawnH(p[0], p[1]) + rise;
    M.at(0, 0, 1, 0, 0);
    for (let i = 1; i < m; i++) { const [a, b, q, r] = [R[i - 1], R[i], L[i], L[i - 1]]; M.quad([a[0], h(a), -a[1]], [b[0], h(b), -b[1]], [q[0], h(q), -q[1]], [r[0], h(r), -r[1]], [[0, i], [0, i + 1], [w, i + 1], [w, i]]); }
  };
  for (const [w, tone, line] of U.paths) { M.use(LAYER.POUR, tone); ribbon(spline(line, { step: 1 }), w, 0.05); }
  M.use(LAYER.POUR, '#a3a49f'); ribbon(cut(shift(west.map((p) => [p[0], p[1]]), -0.85), 3, 110.5), 1.05, 0.045);
  M.use(LAYER.GRAVEL, '#6f6c66'); ribbon(shift(glass.filter((p) => p[1] < -186), 0.2), 0.5, 0.03);
  { // it ends at the tip above a low wall of dark upright slats
    const a = west[west.length - 1], b = [xG(Y1), Y1], n = 6; M.use(LAYER.FLUTE, '#565a5d').at(0, 0, 1, 0, 0);
    for (let i = 0; i < n; i++) { const p = [lerp(a[0], b[0], i / n), Y1], q = [lerp(a[0], b[0], (i + 1) / n), Y1], h = (r) => Math.max(0.02, lawnH(r[0], r[1])); M.quad([p[0], -0.05, -p[1]], [q[0], -0.05, -q[1]], [q[0], h(q), -q[1]], [p[0], h(p), -p[1]]); }
  }
  for (const [x, y] of scatter(ccw([...west.map((p) => [p[0] + 1.6, p[1]]), ...split.slice().reverse()]), 20, () => M.rand(), { gap: 1.6 })) C.tufts.push([x, y, lawnH(x, y), 0.2 + 0.2 * M.rand(), 0]);

  // ---- paved blade: stained concrete with faint joints and rows of small drains
  M.use(LAYER.POUR, '#cecbc8').at(0, 0, 1, 0, 0);
  const N = 46, row = (i) => { const y = lerp(-131, yT, i / N); return [[xS(y), y], [xR(y), y]]; };
  for (let i = 0; i < N; i++) {
    const [a, b] = row(i), [d, c] = row(i + 1), v0 = i * 2.47, v1 = v0 + 2.47;
    for (let k = 0; k < 4; k++) {
      const p = (A, B, f) => [lerp(A[0], B[0], f), A[1]], q = [p(d, c, k / 4), p(d, c, (k + 1) / 4), p(a, b, (k + 1) / 4), p(a, b, k / 4)];
      M.quad(...q.map(([x, y]) => [x, bladeH(x, y), -y]), [[q[0][0], -v1], [q[1][0], -v1], [q[2][0], -v0], [q[3][0], -v0]]);
    }
  }
  M.use(LAYER.POUR, '#cecbc8').cap(ccw([...head.map((p) => [p[0], p[1]]), [xR(-131), -131], E1]), [], bladeH);
  const seam = spline(U.gravel, { step: 1.2 }), near = (ring, p) => ring.reduce((m, q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1];
  M.use(LAYER.GRAVEL, '#a5a5a4').cap(ccw([...head.slice(near(head, seam[0])).map((p) => [p[0], p[1]]), split[near(split, seam[seam.length - 1])], ...seam.slice().reverse()]), [], (x, y) => bladeH(x, y) + 0.012);
  const ul = pathLength(east), ax = (E0[0] - E1[0]) / ul, ay = (E0[1] - E1[1]) / ul; // along the east edge, southwards
  const inBlade = (x, y) => y < -110 && y > -243.5 && x > (y > -134 ? table(U.gravel, y, 0, 1) : xS(y)) + 0.7 && x < xR(y) - 0.35;
  const lay = (s, t) => [E1[0] + ax * s + ay * t, E1[1] + ay * s - ax * t]; // t > 0: west of the edge
  for (let s = 4; s < 140; s += 6.1) { let run = null; for (let t = 0; t <= 46; t += 0.5) { const q = lay(s, t), ok = inBlade(...q); if (ok && !run) run = q; if ((!ok || t === 46) && run) { const e = lay(s, t - 0.5); joint(M, run, e); run = null; } } }
  for (let t = 5.6; t < 46; t += 5.6) { let run = null; for (let s = 0; s <= 140; s += 1.5) { const q = lay(s, t), ok = inBlade(...q); if (ok && run) joint(M, run, q); run = ok ? q : null; } }
  M.use(LAYER.POWDER, '#5f6466'); // a drain in most of the fields, flat
  for (let s = 7; s < 140; s += 6.1) for (let t = 2.8; t < 46; t += 5.6) { const q = lay(s + 3 * (M.rand() - 0.5), t + 2.4 * (M.rand() - 0.5)); if (M.rand() < 0.7 && inBlade(...q)) M.cyl(q[0], q[1], bladeH(...q), bladeH(...q) + 0.014, 0.1, 0.1, 10); }

  // ---- white edge of the blade, all round it and sharp at the tip: a pointed lip below, the face set back behind it, a dark groove, the band of the upper lip and a
  // coping behind that; the soffit reaches from there to the walls. Joints as in the architects' photograph N1244, 2.6 m apart
  const tip = U.se[0], far = (p) => Math.hypot(p[0] - tip[0], p[1] - tip[1]) > 3.4, rimSE = spline(U.se, { step: 1.6 }), corner0 = meet(rimSE[rimSE.length - 2], rimSE[rimSE.length - 1], SE, NE);
  const edgeS = spline(U.split, { step: 2.2 }).filter(far), edgeE = rimSE.filter(far).slice(0, -1), edgeN = spline(U.head, { step: 1 }).map((p) => [p[0], p[1]]);
  const lip = [[-0.35, -UNDER], [-0.03, -UNDER], [0, 0.015 - UNDER], [0, 0.03 - UNDER], [-0.07, 0.08 - UNDER], [-0.11, 0.17 - UNDER], [-0.12, 0.28 - UNDER], [-0.12, 0.05], [-0.02, 0.06], [0, 0.09], [0, 0.34], [-0.06, 0.36], [-0.06, 0.4], [-0.1, 0.41], [-0.1, LIP],
    [-0.88, LIP], [-0.94, LIP - 0.06], [-0.94, -0.02]];
  M.use(LAYER.GRC, WHITE).sweep([...edgeS, tip, ...edgeE, corner0, ...resample([corner0, NE], 58).slice(1, -1), ...edgeN].map(lift), lip, { su: 1.4 });
  const soffit = (outer, inner) => { // both lines from the same end
    const n = Math.max(2, Math.round(pathLength(outer) / 2.5)), a = resample(outer, n), b = resample(inner, n), P3 = (p) => [p[0], bladeH(p[0], p[1]) - UNDER + 0.02, -p[1]]; let u = 0;
    M.use(LAYER.PANEL, '#cfd0cc').at(0, 0, 1, 0, 0);
    for (let i = 1; i <= n; i++) { const l = Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]), w = Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]); M.quad(P3(a[i - 1]), P3(b[i - 1]), P3(b[i]), P3(a[i]), [[u, 0], [u, w], [u + l, w], [u + l, 0]]); u += l; }
  };
  const flatten = (path) => path.map((p) => [p[0], p[1]]);
  soffit(shift([tip, ...edgeE, corner0], -0.2), wallSE); soffit(shift([corner0, NE], -0.2), wallE); soffit(shift([...edgeS, tip], -0.2), glass);
  // the round rim: the same band, a metre and three quarters in front of the wall, rounded off towards the lawn
  M.use(LAYER.GRC, WHITE).sweep(west, [[-1.2, -1.22], [0.83, -1.22], [0.86, -1.205], [0.86, -1.19], [0.79, -1.14], [0.75, -1.05], [0.74, -0.94], [0.74, -0.28], [0.62, -0.26], [0.62, -0.21], [0.84, -0.2], [0.86, -0.17], [0.86, 0.2], [0.78, 0.36], [0.6, 0.52], [0.36, 0.62], [0.1, 0.66], [-0.16, 0.62], [-0.3, 0.55], [-0.36, 0.45], [-0.36, 0.05]],
    { smooth: true, round: true, caps: true, su: 1.4 });

  // ---- walls: metal sections, five to a group behind a dark slot; bays of glass; `slits`: small windows, each from the slot to the last but one section
  // of its group, and slots of glass up to the soffit (see the data). `unit`: width of a group
  const CANE = '#d5cab0', POST = '#b0a68c', BRONZE = '#4b4738'; // tone between the two photographs: khaki from above (N1101), champagne against the evening sky (N1244)
  const wall = (path, top, { from = () => 0, seed, bays = '', slits = [], unit = 1, sill = false } = {}) => {
    const L = pathLength(path), n = Math.max(1, Math.round(L / unit)), w = L / n, holes = new Map();
    for (const [at, ...o] of slits) { const s = at.length ? place(path, at) : (at + 0.5) * w, i = Math.floor(s / w); if (s > 0 && s < L) holes.set(i, [...(holes.get(i) || []), o]); }
    for (let i = 0; i < n; i++) {
      const c = cut(path, i * w, (i + 1) * w), m = c.length - 1, mid = [(c[0][0] + c[m][0]) / 2, (c[0][1] + c[m][1]) / 2], hi = top(mid), lo = from(mid), l = Math.hypot(c[m][0] - c[0][0], c[m][1] - c[0][1]) || 1;
      if (hi - lo < 0.15) continue;
      const ux = (c[m][0] - c[0][0]) / l, uy = (c[m][1] - c[0][1]) / l, dv = 15.2 - 2.4 * M.rand() - hi, u0 = 0.96 * ((i + Math.floor(3 * M.rand())) % 4) - 0.095, list = (holes.get(i) || []).sort((p, q) => p[0] - q[0]), slot = list.find((o) => !o[1]);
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
      const pane = (h0, h1, t, e = 0) => { // set back between its reveals; `e`: what is left of the metal beside it
        const a = 0, b = l - e;
        F().use(LAYER.POWDER, BRONZE).quad([a, h0, 0], [a, h0, t], [a, h1, t], [a, h1, 0]).quad([b, h0, t], [b, h0, 0], [b, h1, 0], [b, h1, t]).quad([a, h1, t], [b, h1, t], [b, h1, 0], [a, h1, 0]).quad([a, h0, 0], [b, h0, 0], [b, h0, t], [a, h0, t]);
        G.use(e ? 90 : 0, '#7d9793').roomType(roomAttr(ROOM.HALL, 7, 5.2, 13, seed)).rect(a, b, h0, h1, t, i * w);
        if (e) { const v = [u0 + (b / l) * 0.96, u0 + 0.96]; F().use(LAYER.CANE, CANE).quad([b, h0, 0], [l, h0, 0], [l, h1, 0], [b, h1, 0], [[v[0], h0 + dv], [v[1], h0 + dv], [v[1], h1 + dv], [v[0], h1 + dv]]); }
        if (e && sill) F().use(LAYER.POWDER, '#c3c4b8').box(-0.03, b + 0.03, h0 - 0.05, h0, -0.05, 0.07);
      };
      if (slot || (bays[bays.length - 1 - ((n - 1 - i) % bays.length)] === 'g' && hi - lo > 2)) {
        const h0 = slot ? slot[0] : Math.max(lo + 0.12, from(c[0]), from(c[m])) + 0.05, h1 = Math.min(top(c[0]), top(c[m])) - 0.42;
        pane(h0, h1, -0.05); clad((q) => Math.min(h1, top(q)), top);
        if (!slot) { if (h0 - lo > 0.04) M.use(LAYER.CONCRETE, '#cbc9c0').at(0, 0, 1, 0, 0).quad([c[0][0], from(c[0]), -c[0][1]], [c[m][0], from(c[m]), -c[m][1]], [c[m][0], h0, -c[m][1]], [c[0][0], h0, -c[0][1]], [[0, 0], [l, 0], [l, 1], [0, 1]]); } // pale sill, level in every bay above the falling lawn
        else if (slot[2]) { clad(from, () => slot[2]); F().use(LAYER.PANEL, '#c6c8b4').rect(0, l, slot[2], h0, -0.03); F().use(LAYER.POWDER, BRONZE); for (let h = h0 - 1; h > slot[2]; h -= 1) M.box(0, l, h - 0.03, h + 0.03, -0.03, 0, BACK); } else clad(from, () => h0);
        F().use(LAYER.POWDER, BRONZE); for (let h = h1 - 0.5; h > h0 + 0.5; h -= 2.35) M.box(0, l, h - 0.02, h + 0.02, -0.05, -0.02, BACK);
        M.use(LAYER.POWDER, POST, 0.1).cyl(c[0][0], c[0][1], Math.min(h0, h1), h1 + 0.1, 0.115, 0.115, 10, { top: false, bottom: false }); // round tubes between the bays
      } else {
        let z = from; for (const [h0, h] of list) { const h1 = Math.min(h, hi - 0.3); if (h1 < h0 + 0.5) continue; clad(z, () => h0); pane(h0, h1, -0.24, 0.27 * l); z = () => h1; }
        clad(z, top);
      }
    }
    M.use(LAYER.POWDER, '#b3965f').sweep(path.map((p) => [p[0], p[1], top(p)]), [[0, -0.2], [0.09, -0.2], [0.09, -0.02], [0, -0.02]], {}); // brass-coloured strip below the soffit
  };
  const under = (q) => bladeH(q[0], q[1]) - UNDER + 0.05, onLawn = (q) => lawnH(q[0] - 0.1, q[1]) - 0.1;
  wall(westLine, (q) => table(westLine, q[1], 2, 1) - 1.17, { seed: 3, slits: U.slits.west, unit: U.unit });
  wall(cut(wallE, 0, sl - 13), under, { seed: 6, slits: U.slits.east });
  const g0 = place(wallSE, U.recess[0]), g1 = place(wallSE, U.recess[1]), mouth = cut(wallSE, g0, g1), back = shift(mouth, -U.recess[2]), [aw0, aw1] = U.awningH, dim = { seed: 8, slits: U.slits.se, sill: true };
  wall(cut(wallSE, 0, g0), under, dim); wall(mouth, under, { ...dim, from: () => aw0 }); wall(cut(wallSE, g1, pathLength(wallSE)), under, dim);
  // after dark lamps under the roof edge draw a bright line round the outer side and wash the metal from above
  const lit = (path, top) => {
    const p = shift(path, 0.12), at = (d, least = 0) => p.map((q) => [q[0], q[1], Math.max(least, top(q) - d)]);
    C.shine.line(at(0.12), () => [0, 0, 1], 0.18, '#fff2d2', 2.6).fall(at(0.06), at(11, 0.05), '#ffe0a0', 0.9);
  };
  for (const p of [cut(wallE, 0, sl - 13), cut(wallSE, 0, g0), mouth, cut(wallSE, g1, pathLength(wallSE))]) lit(p, under);
  { // smooth sheets round the sharp corner below the tip
    const a = shift(glass, 0.075), b = shift(wallSE, 0.075), c = meet(a[a.length - 2], a[a.length - 1], b[0], b[1]), n = pathLength(a), p = cut(a, n - 0.62, n), foot = onLawn(p[0]) - 0.4;
    M.use(LAYER.PANEL, '#cfc6ae').sweep(flatten([...p.slice(0, -1), c, ...cut(b, 0, 0.75).slice(1)]), [[0, foot], [0, under(c) - 0.02]], {});
  }
  wall(glass, under, { from: onLawn, seed: 4, bays: '..g..gg.gggg..g...ggg..g..gg...ggg.gg......gg...g..ggg.g..gggggg.g..' });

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
  P.T.use(110, '#a9bcbf').sweep(low, [[2.6, zc], [-1.1, zc - 0.17]], {}).sweep(low, [[2.62, zc - 0.85], [2.62, zc - 0.05]], {});
  M.use(LAYER.POWDER, '#dfe5e5').sweep(low, [[2.56, zc - 0.06], [2.7, zc - 0.06], [2.7, zc + 0.08], [2.56, zc + 0.08], [2.56, zc - 0.06]], { caps: true }).sweep(low, [[2.58, zc - 0.92], [2.66, zc - 0.92], [2.66, zc - 0.84], [2.58, zc - 0.84], [2.58, zc - 0.92]], { caps: true });
  for (const q of along(low, 2)) M.at(q[0], q[1], q[2], q[3], 0).use(LAYER.POWDER, '#c8d0d0').box(-0.04, 0.04, zc - 0.25, zc - 0.03, -1.2, 2.6, BACK).box(-0.03, 0.03, zc - 0.9, zc - 0.04, 2.56, 2.64, TOP | BOTTOM);
  for (const q of along(low, 9, { inset: 4 })) C.lampSpots.push({ x: q[0] + q[3] * 1.4, y: q[1] - q[2] * 1.4, h: zc - 0.4, r: 6, color: '#ffe6c4', power: 0.6 });

  // ---- entrance at the south-east corner: a solid white canopy, dark glass set back below it
  const n1 = U.awning.length, brow = [U.awning[0], ...spline(U.awning.slice(1, n1 - 2), { step: 1.2 }), ...U.awning.slice(n1 - 2)], slab = ccw([...flatten(cut(wallSE, place(wallSE, brow[0]), pathLength(wallSE))), ...brow.slice().reverse()]);
  M.use(LAYER.GRC, WHITE).sweep(brow, [[-0.4, aw0], [-0.02, aw0], [0.05, aw0 + 0.08], [0.05, aw1 - 0.1], [0, aw1], [-0.3, aw1], [-0.3, aw1 - 0.12]], { caps: true });
  M.use(LAYER.MEMBRANE, '#c3c6c7').cap(slab, [], aw1 - 0.1).use(LAYER.PANEL, '#cfd0cc').cap(slab, [], aw0 + 0.02, { up: false });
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

  // ---- north end: white ribs before a round hall. They hang from the roof's edge to just below the first floor and are held together by short struts and one thin ring
  // near their feet, before dark glass; towards the west their feet sink almost to the ground. Strong columns stand between them and the glass
  const start = resample(cut(wallE, sl - 14, sl), 14).map((p) => [p[0], p[1], U.head[0][2]]), hd = [...start.slice(0, -1), ...head], flat = flatten(hd), top = 12.26 - UNDER, z1 = 6.24, inner = shift(flat, -3.2), len = pathLength(flat);
  // the two walkways run in between the ribs: where, how low and how high
  const ways = ['UAC', 'ADMIN'].map((k) => WALKWAYS.filter((w) => w.key === k).at(-1)).map(({ w, line, roof, beam }) => { const m = place(flat, line[1]); return { s0: m - w / 2, s1: m + w / 2, low: beam[0], high: roof[1] }; }).sort((a, b) => a.s0 - b.s0);
  const { step, w: rw, struts } = U.ribs, RIB = along(hd, step), way = (s) => ways.find((w) => s > w.s0 && s < w.s1);
  for (const [k, q] of RIB.entries()) {
    const gate = way(q[4]), R = M.at(q[0], q[1], q[2], q[3], 0).use(LAYER.POWDER, WHITE), v = rw / 2;
    for (const [h0, h1] of gate ? [[q[5], gate.low], [gate.high, top + 0.05]] : [[q[5], top + 0.05]]) if (h1 - h0 > 0.2) R.box(-v, v, h0, h1, 0.22, 0.4, TOP);
    const n = RIB[k + 1]; if (!n || gate || way(n[4])) continue;
    const l = Math.hypot(n[0] - q[0], n[1] - q[1]), F = M.at(q[0], q[1], (n[0] - q[0]) / l, (n[1] - q[1]) / l, 0).use(LAYER.POWDER, WHITE), z = struts[k % struts.length], low = struts[(k * 5 + 3) % struts.length] - 4.4;
    for (const h of [z, low]) if (h > 0 && h > Math.max(q[5], n[5]) + 0.35) F.box(v - 0.01, l - v + 0.01, h, h + 0.055, 0.25, 0.33, LEFT | RIGHT);
  }
  M.use(LAYER.PANEL, WHITE).sweep(flat, [[-0.3, top], [0.42, top], [0.42, top + 0.12], [-0.3, top + 0.12]], { smooth: true });
  // first floor and roof; the floor ends well behind the ribs, out of the light. The ring stops where a walkway comes in
  M.use(LAYER.POWDER, '#8d9294').sweep(flat, [[-3.25, 5.88], [-0.95, 5.88], [-0.95, z1]], { smooth: true }).sweep(flat, [[-3.25, top - 0.01], [-0.3, top - 0.01]], { smooth: true });
  M.use(LAYER.SCREED, '#b9b7b0').sweep(flat, [[-0.95, z1], [-3.25, z1]], { smooth: true });
  let from = 0.02; for (const g of [...ways, { s0: len - 0.02, s1: 0 }]) {
    if (g.s0 - from > 0.3) M.use(LAYER.POWDER, WHITE).sweep(cut(flat, from, g.s0), [[0.06, 6.4], [0.2, 6.4], [0.2, 6.56], [0.06, 6.56]], { smooth: true });
    if (g.s1) M.use(LAYER.PANEL, WHITE).sweep(cut(flat, Math.max(0.02, g.s0), Math.min(len - 0.02, g.s1)), [[-0.95, 5.87], [-0.12, 5.87], [-0.12, z1 + 0.004], [-0.95, z1 + 0.004]], { smooth: true }); // up to the walkway's floor
    from = g.s1;
  }
  const HEAD = 9.65; // the glass of the upper storey ends below a pale band
  P.G.use(0, '#7e8f8c').roomType(roomAttr(ROOM.HALL, 7, 4.9, 13, 5)).sweep(inner, [[0, z1 + 0.06], [0, HEAD]], { smooth: true, v0: 0 }).use(0, '#84958f').roomType(roomAttr(ROOM.LOBBY, 6, 5.6, 12, 5)).sweep(inner, [[0, 0.05], [0, 5.88]], { smooth: true });
  M.use(LAYER.POWDER, '#b4b5b0').sweep(inner, [[-0.02, HEAD], [0.06, HEAD], [0.06, top]], { smooth: true });
  for (const q of along(inner, 1.6)) M.at(q[0], q[1], q[2], q[3], 0).use(LAYER.ALU, '#8d9594').box(-0.035, 0.035, 0, 5.88, 0, 0.12, BACK | TOP | BOTTOM).box(-0.03, 0.03, z1, HEAD, 0, 0.1, BACK | TOP | BOTTOM);
  for (const h of [2.95, 4.4]) M.use(LAYER.ALU, '#8d9594').sweep(inner, [[0, h - 0.03], [0.08, h - 0.03], [0.08, h + 0.03], [0, h + 0.03]], { smooth: true });
  for (const [x, y] of U.columns) { M.use(LAYER.STUCCO, '#d5d6d2').cyl(x, y, 0, 5.88, 0.38, 0.38, 20, { top: false, bottom: false }).cyl(x, y, z1, top, 0.38, 0.38, 20, { top: false, bottom: false }); C.addBlocker(ellipse(x, y, 0.42, 0.42, 0, 8), 0, C.walkBlockers, [], { top: 4.8 }); }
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
  const { apron: q, hole } = STAIRS.at(-1), free = (a, b) => { const at = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; let k = 0; while (k < 1 && UAC_PADS.some(([, o]) => pointInRing(...at(k), o))) k += 0.01; return at(k); };
  M.use(LAYER.POUR, UAC_PADS[0][0]).cap(q, [cw(hole)], 0.12).use(LAYER.CONCRETE, '#d9d9d5').sweep([free(q[2], q[3]), q[3], q[0], free(q[1], q[0])], [[0.12, 0], [0.12, 0.14], [0, 0.14], [0, 0.11]]); C.paved.push({ ring: q, holes: [hole], park: true }); // round the garage's stair, up to the first of them

  // ---- simplified volumes
  const slice = (y0, y1) => ccw([[xW(y0), y0], [xS(y0), y0], [xS(y1), y1], [xW(y1), y1]]);
  C.solid(key, ccw([...head.map((p) => [p[0], p[1]]), ...split.slice(1, -1), ...se, E1]), 4.9, 13.2, { walk: false });
  C.solid(key, ccw(flatten([...glass, ...cut(wallSE, 0, g0).slice(1), ...back, ...cut(wallSE, g1, pathLength(wallSE)), edge(14, -RIM), [-24, -128]])), 0, 13, { pick: false, sky: false });
  for (let y = -131; y > Y1 + 1; y -= 14) { const y1 = Math.max(Y1, y - 14); C.solid(key, slice(y, y1), 0, Math.max(0.6, (hW(y) + hS(y1)) / 2 - 0.5)); }
  C.solid(key, ellipse(lx, ly, lr, lr, 0, 16), z, z + 2.2, { walk: false });
  C.addFootprint(key, ccw([...head.map((p) => [p[0], p[1]]), ...westLine, ...se, E1]));
  C.anchors.set(key, { x: 8, y: -170, h: 22 });
}
/** Thin joint on the blade, in short pieces so that it follows the curved surface; dirt has filled it unevenly. */
function joint(M, a, b) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.4) return;
  const nx = ((b[1] - a[1]) / l) * 0.075, ny = (-(b[0] - a[0]) / l) * 0.075, n = Math.ceil(l / 2), p = (f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], h = (q) => bladeH(...q) + 0.025;
  M.at(0, 0, 1, 0, 0);
  for (let i = 0; i < n; i++) { const [q, r] = [p(i / n), p((i + 1) / n)], f = M.rand(); if (f < 0.12) continue; M.use(LAYER.MARK, f < 0.4 ? '#b5afa8' : f < 0.8 ? '#a69f97' : '#958e86').quad([q[0] - nx, h(q), -(q[1] - ny)], [q[0] + nx, h(q), -(q[1] + ny)], [r[0] + nx, h(r), -(r[1] + ny)], [r[0] - nx, h(r), -(r[1] - ny)]); }
}
