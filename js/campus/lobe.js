// Ground floor of the hub and its south-west lobe towards the pond, after a film from the garden path (data/core-plan.js, LOBE and HUB_FACES): the glass
// front that runs through both storeys beside the outer stair, the doors to the terrace, the stair on its curved cheek, and the beige panels, doors and
// dark glass along the passage of the channel.
import { LAYER, ROOM, OPEN, BACK, LEFT, RIGHT, TOP, BOTTOM, along } from '../build/facade.js';
import { spline, shift, resample, pathLength, ellipse, cut as piece } from '../build/shape.js';
import { roomAttr } from '../materials/glass.js';
import { ccw } from './campus.js';
import { LOBE, LEVEL, EDGE, HUB_WALLS, HUB_FACES, HUB_DOORS } from '../data/core-plan.js';

const F1 = LEVEL.first, CEILING = 9.72, PAVE = -0.03, WHITE = '#f1eee5', FRAME = '#eceeed', BEIGE = '#d9cfbb', FILM = '#9db5b2', DARK = '#4f5a59', PANEL = 0.88, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const S = LOBE.stair, UP = S.flights[1][1], END = S.lip.at(-1)[0]; // distances from the foot: last riser, where the cheek has become the edge of the slab
const LINE = spline(LOBE.cheek, { step: 0.6 }), LONG = pathLength(LINE), GLASS = [...LOBE.behind, ...LOBE.front];
const near = (path, p) => path.reduce((m, q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1];

// ------------------------------------------------------------------ the stair's own measure: metres from its foot
/** Height from a table of [distance, height], rounded. */
const curve = (table) => { const c = spline(table, { step: 0.4, straight: 1e3 }); return (d) => { let i = 1; while (i < c.length - 1 && d > c[i][0]) i++; const [a, p] = c[i - 1], [b, q] = c[i]; return p + (q - p) * clamp((d - a) / (b - a), 0, 1); }; };
const lip = curve(S.lip), grip = curve(S.rail), half = S.risers / 2, rise = (F1 - PAVE) / S.risers;
/** Place on the outer face of the cheek: x, y and the direction away from the stair. */
function place(d) {
  const s = LONG - d, a = piece(LINE, Math.max(0, s - 0.3), Math.max(0, s - 0.3) + 0.01)[0], b = piece(LINE, Math.min(LONG - 0.01, s + 0.29), LONG)[0], p = piece(LINE, Math.min(LONG - 0.01, s), LONG)[0], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [p[0], p[1], (b[1] - a[1]) / l, -(b[0] - a[0]) / l];
}
const off = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], t = clamp(((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y), 0, 1); return Math.hypot(a[0] + x * t - p[0], a[1] + y * t - p[1]); };
/** Width of the steps: beside the glass a little less. */
const width = (d) => { const p = place(d); let m = S.width; for (let i = 1; i < GLASS.length; i++) m = Math.min(m, off(p, GLASS[i - 1], GLASS[i]) - 0.07); return m; };
const riser = (i) => { const [a, b] = S.flights[i > half ? 1 : 0], k = i > half ? i - half : i; return a + ((b - a) * (k - 1)) / (half - 1); };
/** Line through the front edges of the steps, level over the landing. */
const pitch = (d) => { const [[a, b], [c, e]] = S.flights, z = (i) => PAVE + rise * i, f = (x, y) => (d - x) / (y - x); return d < b ? z(1) + (z(half) - z(1)) * f(a, b) : d < c - (c - b) * 0.12 ? z(half) : d < c ? z(half) + rise * (1 - (c - d) / ((c - b) * 0.12)) : Math.min(F1, z(half + 1) + (F1 - z(half + 1)) * f(c, e)); };

/** Edge of the first floor as far as the stair, the part before it with the band still level, and the end of the floor above the last step. */
export const landing = () => {
  const up = piece(LINE, 0, LONG - UP), w = width(UP), p = place(UP), q = [p[0] - p[2] * w, p[1] - p[3] * w];
  return { edge: up, level: piece(LINE, 0, LONG - END), step: [up.at(-1), q] };
};

/** Leaves of a glazed door in a white frame, hung before a front between two of its points. */
function leaves(M, a, b, head, { film = 2.36, stripe = 0, t = 0.05, sill = 0.02 } = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = l / 2, skip = BACK | BOTTOM;
  M.at(a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, 0).use(LAYER.POWDER, FRAME).box(-0.02, 0.09, 0, head, -0.06, t + 0.08, BOTTOM).box(l - 0.09, l + 0.02, 0, head, -0.06, t + 0.08, BOTTOM).box(0.09, l - 0.09, head - 0.1, head, -0.06, t + 0.08, LEFT | RIGHT);
  for (const [s0, s1] of [[0.1, m - 0.005], [m + 0.005, l - 0.1]]) {
    M.use(LAYER.POWDER, FRAME).box(s0, s0 + 0.075, sill, head - 0.11, t - 0.02, t + 0.035, skip).box(s1 - 0.075, s1, sill, head - 0.11, t - 0.02, t + 0.035, skip).box(s0 + 0.075, s1 - 0.075, sill, sill + 0.13, t - 0.02, t + 0.035, skip | LEFT | RIGHT).box(s0 + 0.075, s1 - 0.075, head - 0.19, head - 0.11, t - 0.02, t + 0.035, BACK | LEFT | RIGHT);
    if (film) M.use(LAYER.GLOSS, FILM).rect(s0 + 0.075, s1 - 0.075, sill + 0.13, film, t);
    if (stripe) M.use(LAYER.POWDER, '#2c63bd').rect(s0 + 0.075, s1 - 0.075, stripe - 0.05, stripe + 0.05, t + 0.004);
  }
  M.use(LAYER.BRUSHED, '#c3c6c7'); for (const s of [m - 0.075, m + 0.05]) M.box(s, s + 0.025, 0.95, 1.4, t + 0.05, t + 0.08, 0);
}

/** Bays of a row of uprights that hold a door: those nearest to the places read from pictures, between them about every eighth. */
function gates(U, places) {
  const n = U.length - 1, out = [];
  for (const [x, y] of places) { let best = [1.2, -1]; for (let k = 0; k < n; k++) { const d = Math.hypot((U[k][0] + U[k + 1][0]) / 2 - x, (U[k][1] + U[k + 1][1]) / 2 - y); if (d < best[0]) best = [d, k]; } if (best[1] >= 0) out.push(best[1]); }
  for (let k = 4; k < n - 4; k++) if (!out.some((q) => Math.abs(q - k) < HUB_DOORS.every)) out.push(k);
  return out.sort((a, b) => a - b);
}
/** Flat white strips before the joints of a glass front from h0 to h1, dark gaskets beside them, a glazed door of one leaf in some of its bays; `foot`: where the strips begin if not at h0. Returns the bays with doors as [from, to] along the path. */
export function uprights(M, path, h0, h1, places, head, half, foot = h0) {
  const U = along(path, EDGE.pane), deep = EDGE.upright[2], doors = gates(U, places), H = h0 + head;
  for (const p of U) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#1c1f21').rect(-half - 0.028, half + 0.028, foot, h1, 0.009).use(LAYER.POWDER, FRAME).box(-half, half, foot, h1, 0, deep, BACK | TOP | BOTTOM);
  for (const k of doors) {
    const a = U[k], b = U[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), s0 = half + 0.004, s1 = l - s0, z = h0 + 0.02, w = 0.075, T = [0.01, 0.038], skip = BACK | BOTTOM;
    M.at(a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, 0).use(LAYER.POWDER, FRAME).box(s0, s1, H - 0.055, H, 0, deep, BACK | LEFT | RIGHT)
      .box(s0 + 0.008, s0 + w, z, H - 0.062, ...T, skip).box(s1 - w, s1 - 0.008, z, H - 0.062, ...T, skip).box(s0 + w, s1 - w, z, z + 0.1, ...T, skip | LEFT | RIGHT).box(s0 + w, s1 - w, H - 0.13, H - 0.062, ...T, BACK | LEFT | RIGHT)
      .use(LAYER.BRUSHED, '#b4b8ba').box(s1 - 0.055, s1 - 0.024, h0 + 0.96, h0 + 1.15, T[1], T[1] + 0.008, BACK).box(s1 - 0.16, s1 - 0.03, h0 + 1.05, h0 + 1.07, T[1] + 0.035, T[1] + 0.053, 0).box(s1 - 0.048, s1 - 0.03, h0 + 1.05, h0 + 1.07, T[1], T[1] + 0.035, BACK);
  }
  return doors.map((k) => [U[k][4], U[k + 1][4]]);
}

/** Glass front of the lobe: white uprights on one line through both storeys, film on the panes, two double doors. */
function front(C, P) {
  const M = P.M, W = LOBE.front, n = W.length, [half, deep] = LOBE.upright, { head, joint, film: [high, low], open, milky, door: [d0, d1], doorHead } = LOBE, H = head + 0.1;
  P.G.use(0, '#c2cfcd').roomType(roomAttr(ROOM.LOBBY, 6, 4.5, 11, 6)).sweep(W.slice(milky[1]), [[0, 0.08], [0, H]], { smooth: true });
  const all = [...LOBE.behind, ...W], k = LOBE.behind.length; // the glass north of the stair is built like the front beside it
  for (let i = 0; i < all.length - 1; i++) {
    const a = all[i], b = all[i + 1], w = Math.hypot(b[0] - a[0], b[1] - a[1]), j = i - k; M.at(a[0], a[1], (b[0] - a[0]) / w, (b[1] - a[1]) / w, 0).use(LAYER.GLOSS, FILM, 0.03);
    if (j < open) { M.rect(0, w, 0.08, high, 0.012); continue; }
    if (j < d0 || j >= d1) M.rect(0, w, 0.08, j < milky[1] ? H : low, 0.012);
    M.rect(0, w, F1 + 0.04, high, 0.012);
  }
  const both = all.slice(0, k + open + 1), south = W.slice(open), line = (q, h, t, tone, e = 0.014) => M.use(LAYER.POWDER, tone).sweep(q, [[0.012, h - e], [t, h - e], [t, h + e], [0.012, h + e]], { smooth: true });
  for (const h of [joint, head, high]) line(both, h, 0.02, DARK);
  line(south, joint, 0.02, DARK); line(south, high, 0.02, DARK); line(south, head + 0.05, 0.07, FRAME, 0.05); line(all, 0.05, 0.09, FRAME, 0.055);
  for (const [i, p] of all.entries()) {
    const a = all[Math.max(0, i - 1)], b = all[Math.min(all.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), j = i - k; M.at(p[0], p[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, 0).use(LAYER.POWDER, FRAME);
    if (j <= open) { M.box(-half, half, 0, CEILING, 0, deep, BACK | TOP | BOTTOM); continue; }
    M.box(-half, half, j > d0 && j < d1 ? doorHead : 0, H, 0, deep, BACK | TOP | (j > d0 && j < d1 ? 0 : BOTTOM)).box(-half, half, F1, CEILING, 0, deep, BACK | TOP | BOTTOM);
  }
  for (let i = d0; i < d1; i += 2) leaves(M, W[i], W[i + 2], doorHead, { film: low, stripe: LOBE.stripe });
  const on = (i) => { const a = W[i], b = W[i + 1], w = Math.hypot(b[0] - a[0], b[1] - a[1]); return M.at(a[0], a[1], (b[0] - a[0]) / w, (b[1] - a[1]) / w, 0); };
  on(LOBE.board).use(LAYER.POWDER, '#c9cccc').box(0.24, 0.64, 0, joint, 0.18, 0.25, BOTTOM);
  on(LOBE.notice).use(LAYER.POWDER, '#f3f4f2').box(0.36, 0.69, 1.93, 2.16, 0.014, 0.02, BACK).box(0.7, 0.83, 1.52, 1.8, 0.014, 0.08, BACK);
  // pier at the passage
  { const p = W[n - 1], a = W[n - 2], l = Math.hypot(p[0] - a[0], p[1] - a[1]); M.at(p[0], p[1], (p[0] - a[0]) / l, (p[1] - a[1]) / l, 0).use(LAYER.GRC, WHITE).box(-0.02, 0.36, PAVE, LOBE.soffit, -0.5, 0.2, BOTTOM | TOP); }
}

/** Surface between two lines given over the distance along the stair: [offset from the cheek, height]. */
const skin = (M, d0, d1, f, g, flip = false) => M.grid(Math.max(1, Math.round((d1 - d0) / 0.45)), 1, (u, v) => {
  const d = d0 + (d1 - d0) * u, p = place(d), a = f(d), b = g(d), t = a[0] + (b[0] - a[0]) * v, h = a[1] + (b[1] - a[1]) * v;
  return [p[0] + p[2] * t, p[1] + p[3] * t, h, d, v * Math.hypot(b[0] - a[0], b[1] - a[1])];
}, { flip });

/** Stair from the terrace to the first floor: two flights on a cheek that grows out of the edge of the slab, bars on the cheek, none towards the glass, hollow below. */
function outerStair(C, P, band) {
  const M = P.M, T = P.T, IN = band(0, 0, 1).at(-1)[0], line = (z, d0, d1, step = 0.5) => { const n = Math.round((d1 - d0) / step), out = []; for (let i = n; i >= 0; i--) { const d = d0 + ((d1 - d0) * i) / n, p = place(d); out.push([p[0], p[1], z(d)]); } return out; };
  // cheek: the band of the first floor bends down
  const top = EDGE.first.top, foot = top - S.deep, su = 3.6 / EDGE.panel, sunk = line((d) => lip(d) - top, 0, END);
  M.use(LAYER.GRC, WHITE).sweep(sunk, [[-0.28, foot + 1.3], ...band(0, foot, top), [IN, top - 1]], { smooth: true, round: true, su, u0: (LONG - END) * su });
  { const end = band(-0.004, foot + 0.004, top - 0.004); M.sweep(sunk.slice(-2), [...end, end[0]], { caps: true }); }
  M.use(LAYER.STUCCO, '#5b564d').sweep(line(() => 0, 0, 4.6), [[0.012, PAVE - 0.02], [0.012, 0.03]], { smooth: true }); // joint at its foot
  // steps
  M.use(LAYER.SPRAY, '#d9d4c9');
  for (let i = 1; i <= S.risers; i++) {
    const z = PAVE + rise * i, d = riser(i), e = i < S.risers ? riser(i + 1) : d, a = place(d), w = width(d), O = [a[0] + a[2] * IN, a[1] + a[3] * IN], I = [a[0] - a[2] * w, a[1] - a[3] * w];
    M.at(0, 0, 1, 0, 0).quad([O[0], z - rise, -O[1]], [I[0], z - rise, -I[1]], [I[0], z, -I[1]], [O[0], z, -O[1]], [[0, 0], [w, 0], [w, rise], [0, rise]]);
    if (e > d) skin(M, d - 0.02, e, (q) => [IN, z], (q) => [-width(q), z], true);
  }
  // hollow below: level with the cheek's foot where it starts, then behind it; a white string towards the glass
  const low = (d) => pitch(d) - 0.42, side = (d) => -width(d);
  skin(M.use(LAYER.POWDER, '#cfd2d0'), 0, UP, (d) => [side(d), low(d)], (d) => [-0.27, low(d)], true);
  skin(M.use(LAYER.GRC, WHITE), 0, UP, (d) => [side(d), low(d)], (d) => [side(d), pitch(d) + 0.1]);
  skin(M, 0, UP, (d) => [side(d), pitch(d) + 0.1], (d) => [side(d) + 0.1, pitch(d) + 0.1]); skin(M, 0, UP, (d) => [side(d) + 0.1, pitch(d) + 0.1], (d) => [side(d) + 0.1, pitch(d) - 0.2]);
  { const [a, b] = landing().step, l = Math.hypot(b[0] - a[0], b[1] - a[1]); M.at(a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, 0).use(LAYER.GRC, WHITE).rect(0.3, l, EDGE.first.ceiling, F1 - rise, 0); } // end of the slab below the last step
  // guard: flat bars between the cheek and a handrail that keeps to the steps
  {
    const n = Math.round(END / 0.4), q = Array.from({ length: n + 1 }, (_, i) => { const d = (END * i) / n, p = place(d); return [p[0] - p[2] * EDGE.guard, p[1] - p[3] * EDGE.guard, lip(d) + 0.05, grip(d), d]; });
    T.use(OPEN.BARS, FRAME).at(0, 0, 1, 0, 0);
    for (let i = 1; i <= n; i++) { const a = q[i - 1], b = q[i]; T.quad([a[0], a[2], -a[1]], [b[0], b[2], -b[1]], [b[0], b[3], -b[1]], [a[0], a[3], -a[1]], [[a[4], a[2]], [b[4], b[2]], [b[4], b[3]], [a[4], a[3]]]); }
    const bar = (h, w, e) => M.use(LAYER.POWDER, FRAME).sweep(q.map((p) => [p[0], p[1], p[h]]), [[w, -e], [w, e], [-w, e], [-w, -e], [w, -e]], { caps: true });
    bar(3, 0.03, 0.024); bar(2, 0.02, 0.006);
    for (const p of along(q.map((p) => [p[0], p[1], p[2]]), EDGE.panel)) { const m = q[near(q, p)]; M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, FRAME).box(-0.009, 0.009, m[2] - 0.1, m[3] - 0.02, -0.03, 0.03, TOP | BOTTOM); }
  }
  // simplified volumes: massive as far as one can stand below it
  const ring = (d0, d1) => { const o = [], i = []; for (let d = d0; d <= d1 + 0.01; d += (d1 - d0) / 8) { const p = place(d), w = width(d); o.push([p[0], p[1]]); i.push([p[0] - p[2] * w, p[1] - p[3] * w]); } return ccw([...o, ...i.reverse()]); };
  for (const [a, b, h0, h1, walk] of [[0, 5, 0, 2, true], [5, 9.6, 0.4, 3.4, true], [9.6, UP, 2.6, 5.2, false]]) C.solid(P.key, ring(a, b), h0, h1, { walk, pick: false });
}

/** Beige panels, each a hand's breadth askew to the next; `gap`: height of the dark joint at their foot. */
function panels(M, path, { h = 4.35, gap = 0.1 } = {}) {
  const q = resample(path, Math.max(1, Math.round(pathLength(path) / PANEL)));
  for (let i = 1; i < q.length; i++) {
    const a = q[i - 1], b = q[i], w = Math.hypot(b[0] - a[0], b[1] - a[1]), e = w - 0.012, o = 0.045; M.at(a[0], a[1], (b[0] - a[0]) / w, (b[1] - a[1]) / w, 0);
    M.use(LAYER.GRC, BEIGE, 0.02).quad([0, gap, 0], [e, gap, o], [e, h, o], [0, h, 0], [[0.02, gap], [e + 0.02, gap], [e + 0.02, h], [0.02, h]]).quad([e, gap, o], [e, gap, -0.02], [e, h, -0.02], [e, h, o]);
    M.use(LAYER.STUCCO, '#3b3a37').rect(0, w, PAVE - 0.05, gap + 0.02, -0.02).rect(e - 0.03, w + 0.03, gap, h, -0.02);
  }
}
/** Plain white door in the row of panels. */
function plainDoor(M, path) {
  const a = path[0], b = path.at(-1), l = Math.hypot(b[0] - a[0], b[1] - a[1]); panels(M, [a, b], {});
  M.at(a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, 0).use(LAYER.STUCCO, '#8d877a').rect(-0.02, l + 0.02, 0, 2.2, 0.05).use(LAYER.POWDER, '#e9eae7').box(0.03, l - 0.03, 0.02, 2.14, 0.05, 0.065, BACK | BOTTOM).use(LAYER.BRUSHED, '#a9adae').box(l - 0.2, l - 0.08, 1, 1.03, 0.09, 0.105, 0).box(l - 0.1, l - 0.08, 1, 1.03, 0.065, 0.1, BACK);
}
/** Portal: a broad white frame with rounded upper corners before a dark porch. */
function portal(C, P, path) {
  const M = P.M, a = path[0], b = path.at(-1), l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], F = () => M.at(a[0], a[1], u[0], u[1], 0), t1 = 1.25, w = 0.62, H = 3.95, r = 0.7;
  const arch = (o, k = r) => { const q = [[w - o, PAVE]]; for (let i = 0; i <= 6; i++) { const f = (i / 6) * (Math.PI / 2); q.push([w - o + (k + o) * (1 - Math.cos(f)), H - 0.55 + o - (k + o) * (1 - Math.sin(f))]); } return [...q, ...q.map(([s, h]) => [l - s, h]).reverse()]; };
  const inner = arch(0), outer = [[0, PAVE], ...inner.slice(1, -1).map(([s]) => [s, H]), [l, PAVE]]; outer[1] = [0, H]; outer[outer.length - 2] = [l, H];
  F().use(LAYER.GRC, WHITE); for (let i = 1; i < inner.length; i++) M.quad([outer[i - 1][0], outer[i - 1][1], t1], [inner[i - 1][0], inner[i - 1][1], t1], [inner[i][0], inner[i][1], t1], [outer[i][0], outer[i][1], t1]);
  for (let i = 1; i < inner.length; i++) M.quad([inner[i - 1][0], inner[i - 1][1], t1], [inner[i - 1][0], inner[i - 1][1], 0.1], [inner[i][0], inner[i][1], 0.1], [inner[i][0], inner[i][1], t1]);
  M.quad([0, PAVE, 0], [0, PAVE, t1], [0, H, t1], [0, H, 0]).quad([l, PAVE, t1], [l, PAVE, 0], [l, H, 0], [l, H, t1]).quad([0, H, t1], [l, H, t1], [l, H, -0.6], [0, H, -0.6]);
  M.use(LAYER.PANEL, BEIGE).rect(0, l, H, 4.4, 0.3);
  P.G.use(0, '#aebcbb').roomType(roomAttr(ROOM.LOBBY, 6, 4.5, 9, 3)).at(a[0], a[1], u[0], u[1], 0).rect(0, l, PAVE, H, 0.1);
  F().use(LAYER.POWDER, FRAME); for (const s of [w + 0.75, l - w - 0.75]) M.box(s - 0.03, s + 0.03, 0, H - 0.6, 0.1, 0.2, BACK | TOP | BOTTOM); M.box(w, l - w, 2.42, 2.48, 0.1, 0.18, BACK | LEFT | RIGHT);
  const m = l / 2, at = (s) => [a[0] + u[0] * s, a[1] + u[1] * s]; leaves(M, at(m - 0.9), at(m + 0.9), 2.42, { film: 0, t: 0.16 });
  C.solid(P.key, ccw([at(0), at(l), [at(l)[0] + u[1] * t1, at(l)[1] - u[0] * t1], [at(0)[0] + u[1] * t1, at(0)[1] - u[0] * t1]]), 0, H, { pick: false });
}

/** Walls of the ground floor below both halves of the hub, the front of the lobe with its stair among them. `band`: profile of the slab's edge. */
export function groundFloor(C, P, band) {
  const M = P.M;
  for (const [i, w] of HUB_WALLS.entries()) {
    const f = HUB_FACES[i], n = LOBE.front.length, r = i ? spline(w, { closed: true, step: 1.3 }) : [...LOBE.front.slice(0, -1), ...spline([...w.slice(n - 1), w[0]], { step: 1.3 }).slice(0, -1)], k = near(r, f.from), line = i ? [...r.slice(k), ...r.slice(0, k + 1)] : r.slice(n - 1);
    if (!i) line.splice(near(line, LOBE.behind[0]) + 1); // from there on the glass belongs to the front
    const L = pathLength(line), back = r.reduce((m, p, j) => { const q = r[(j + 1) % r.length]; return m + p[0] * q[1] - q[0] * p[1]; }, 0) < 0; // a ring that runs clockwise is walked the other way, its outside on the right
    f.at.forEach(([s0, kind], j) => {
      const s1 = f.at[j + 1]?.[0] ?? L, q = piece(line, s0, s1); if (back) q.reverse(); const a = q[0], b = q.at(-1);
      if (kind === 'panels') return void panels(M, q);
      if (kind === 'door') return void plainDoor(M, q);
      if (kind === 'portal') return void portal(C, P, q);
      P.G.use(0, i ? '#aebcbb' : '#c2cfcd').roomType(roomAttr(ROOM.LOBBY, 6, 4.5, 11, 6 + i)).sweep(q, [[0, 0.1], [0, F1]], { smooth: true });
      if (kind === 'doors') { leaves(M, a, b, 2.5, { film: 0 }); return; }
      const head = EDGE.door, doors = uprights(M, q, 0, F1, HUB_DOORS.ground, head, EDGE.upright[0]);
      M.use(LAYER.POWDER, '#1c1f21').sweep(q, [[0.002, head], [0.011, head], [0.011, head + 0.028], [0.002, head + 0.028]], { smooth: true }); // joint of the panes above the heads of the doors
      M.use(LAYER.POWDER, FRAME); // sill, open at the doors
      for (let i = 0, s = 0; i <= doors.length; i++) { const e = doors[i]?.[0] ?? 1e3; if (e - s > 0.05) M.sweep(piece(q, s, e), [[0.1, PAVE - 0.05], [0.1, 0.1], [0, 0.1]], { caps: true }); s = doors[i]?.[1]; }
    });
    const item = C.solid(P.key, r, 0, 4.6, { pick: false });
    if (!i) C.walkItems.set(P.key, item);
  }
  front(C, P); outerStair(C, P, band);
}
