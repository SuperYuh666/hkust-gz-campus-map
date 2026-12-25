// The ring roads whose cross-section is traced (data/street-plan.js): cycle lanes that swing round planted verges and
// stopping bays, dark drainage slabs, crossings, arrows and painted speed limits.
import { LAYER } from '../build/mesher.js';
import { spline, resample, pathLength } from '../build/shape.js';
import { bbox } from '../geo-utils.js';
import { RINGS } from '../data/street-plan.js';
import { GROUND } from './tones.js';
import { ccw } from './campus.js';

const STEP = 1.5, LANE = '#a9bfb7', TRACK = '#a5473f', SLOT = '#56534f', WHITE = '#e6e6e0', YELLOW = '#d9b47c', KERB = 0.16;
const smooth = (v, r) => v.map((_, i) => { let s = 0, n = 0; for (let k = Math.max(0, i - r); k <= Math.min(v.length - 1, i + r); k++) { s += v[k]; n++; } return s / n; });
const ramp = (s, a, b, l) => Math.max(0, Math.min(1, (s - a) / l, (b - s) / l)); // 0 outside a…b, 1 in its middle

/** Centre line with its normals (to the right) and the crossings and bays placed on it. */
function plan(C, L) {
  if (L.plan) return L.plan;
  const R = RINGS[L.i], raw = spline(L.line, { step: 2, straight: 1e9 }), n = Math.round(pathLength(raw) / STEP), c = resample(raw, n), d = pathLength(raw) / n;
  const nor = c.map((p, i) => { const a = c[Math.max(0, i - 2)], b = c[Math.min(n, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  const at = (s, t) => { const i = Math.max(0, Math.min(n - 1e-6, s / d)), k = Math.floor(i), f = i - k, x = c[k][0] + (c[k + 1][0] - c[k][0]) * f, y = c[k][1] + (c[k + 1][1] - c[k][1]) * f; return [x + nor[k][0] * t, y + nor[k][1] * t, -nor[k][1], nor[k][0]]; };
  const crossings = R.crossings.map(([x, y, kind, side]) => { const i = c.reduce((m, p, k) => { const e = Math.hypot(p[0] - x, p[1] - y); return e < m[0] ? [e, k] : m; }, [1e9, 0])[1], [px, py] = c[i], s = i * d + (x - px) * -nor[i][1] + (y - py) * nor[i][0]; return { s, kind, side }; });
  return (L.plan = { R, c, d, n, nor, at, crossings, e: L.w / 2 + KERB, bulge: (s, side) => R.bays.reduce((m, [a, b, q, w]) => (q === side ? Math.max(m, w * ramp(s, a, b, 6)) : m), 0) });
}

/** Places where the kerb is lowered or gives way to a bay; called before the kerbs are drawn. */
export function avenueDips(C) {
  const out = [];
  for (const L of C.roadLines) {
    if (!RINGS[L.i]) continue;
    const { at, crossings, R } = plan(C, L), w = L.w / 2, put = (a, b, t0, t1) => { const ring = ccw([at(a, t0), at(b, t0), at(b, t1), at(a, t1)].map((p) => [p[0], p[1]])); out.push({ ring, b: bbox(ring), c: at((a + b) / 2, (t0 + t1) / 2) }); };
    for (const q of crossings) put(q.s - 2.1, q.s + 2.1, -w - 0.8, w + 0.8);
    for (const [a, b, side] of R.bays) for (let s = a + 0.8; s < b - 1; s += 8) put(s, Math.min(b - 0.8, s + 8.2), side * (w - 1), side * (w + 0.8));
  }
  return out;
}
export const isAvenue = (L) => !!RINGS[L.i];
/** Line beside ring road i: from … to along it, t metres to the right of its axis. */
export function besideAvenue(C, i, from, to, t) { const L = C.roadLines.find((q) => q.i === i), { at } = plan(C, L), out = []; for (let s = from; s <= to; s += 4) out.push(at(s, t).slice(0, 2)); return out; }

/** Everything beside and on one of these carriageways. z: tiny offset that keeps overlapping streets apart. */
export function avenue(C, M, L, H, z) {
  const { R, c, d, n, nor, at, crossings, e, bulge } = plan(C, L), w2 = L.w / 2;
  const ribbon = (line, w, h, layer, tone, v = 0) => line.length > 1 && M.use(layer, tone, v).sweep(line, [[w / 2, h], [-w / 2, h]], { smooth: true });
  for (const [side, sections] of [[1, R.right], [-1, R.left]]) for (const [from, to, P, on] of sections) {
    const i0 = Math.max(0, Math.round(from / d)), i1 = Math.min(n, Math.round(to / d)), idx = Array.from({ length: i1 - i0 + 1 }, (_, k) => i0 + k);
    const verge = smooth(idx.map((i) => (on.some(([a, b]) => i * d > a - 2 && i * d < b + 2) ? P.verge : 0)), 3), total = P.verge + P.lane + P.walk, b = idx.map((i) => bulge(i * d, side)), soft = smooth(b, 2);
    // beside a bay the cycle lane swings out with the kerb, the drainage slabs only half as far
    const run = (t, own = null, share = 0.55) => idx.map((i, k) => { const q = (e + soft[k] * share + t + (own ? own[k] : 0)) * side; return [c[i][0] + nor[i][0] * q, c[i][1] + nor[i][1] * q]; });
    ribbon(run(total / 2), total, H.path - 0.014 + z, LAYER.PAVERS, GROUND.walk);
    if (P.slot > 0.5) { ribbon(run(total + P.slot / 2), P.slot, H.path + 0.004 + z, LAYER.STONE, SLOT); } else if (P.slot) ribbon(run(total + P.slot / 2), P.slot, H.path + 0.004 + z, LAYER.PLAIN, SLOT);
    let t = total + (P.slot || 0);
    if (P.rest) { ribbon(run(t + P.rest / 2), P.rest, H.path - 0.01 + z, LAYER.PAVERS, GROUND.walk); t += P.rest; }
    if (P.track) { ribbon(run(t + P.track / 2), P.track, H.path + z, LAYER.RUBBER, TRACK); t += P.track; }
    M.use(LAYER.STONE, '#cfcdc6').sweep(run(t + 0.06), side > 0 ? [[0.07, H.base], [0.07, H.path + 0.025], [-0.07, H.path + 0.025]] : [[0.07, H.path + 0.025], [-0.07, H.path + 0.025], [-0.07, H.base]], { smooth: true });
    const lane = run(P.lane / 2 + 0.1, verge, 1);
    ribbon(lane, P.lane - 0.1, H.path + z, LAYER.RUBBER, P.red ? TRACK : LANE);
    (C.laneLines ||= []).push({ line: resample(lane, Math.max(1, Math.round(pathLength(lane) / 0.5))), w: P.lane - 0.1, h: z, tone: P.red ? TRACK : LANE });
    if (!P.red) for (const q of [0.12, P.lane]) ribbon(run(q, verge, 1), 0.09, H.path + 0.006 + z, LAYER.PLAIN, '#dfe3dd');
    C.strip(run(t / 2), t);
    // planted verges: a kerb round dark soil and a clipped hedge, open at the crossings and near junctions
    for (const [a, q] of on) {
      const line = [];
      const flush = () => { const l = line.splice(0); if (l.length < 4) return; const w = P.verge - 0.12, m = P.verge > 2.2 ? 0.55 : 0; // wide verges: hedge at the road, grass behind it
        M.use(LAYER.STONE, '#c9c7c0').sweep(l, [[w / 2, -0.03], [w / 2, H.kerb], [w / 2 - 0.1, H.kerb], [w / 2 - 0.1, 0.05]], { caps: true }).sweep(l, [[-w / 2 + 0.1, 0.05], [-w / 2 + 0.1, H.kerb], [-w / 2, H.kerb], [-w / 2, -0.03]], { caps: true });
        ribbon(l, w - 0.16, 0.07, m ? LAYER.GRASS : LAYER.SOIL, m ? GROUND.lawn : '#5b4a3c');
        const h = w / 2 - 0.2 - m / 2, inner = l.map((p, k) => { const j = Math.min(k, l.length - 2), x = l[j + 1][0] - l[j][0], y = l[j + 1][1] - l[j][1], f = Math.hypot(x, y) || 1, s = (-m / 2) * side; return [p[0] + (y / f) * s, p[1] - (x / f) * s]; });
        if (inner.length > 3) M.use(LAYER.SHRUB, ['#4c6a31', '#54703a', '#47632f'][Math.floor(M.rand() * 3)], 0.1).sweep(inner, [[h, 0.05], [h + 0.05, 0.4], [h - 0.12, 0.58], [-h + 0.12, 0.58], [-h - 0.05, 0.4], [-h, 0.05]], { smooth: true, caps: true }); };
      for (let s = a; s <= q; s += STEP) {
        const p = at(s, (e + bulge(s, side) + 0.12 + P.verge / 2) * side), o = at(s, 0);
        if (crossings.some((x) => Math.abs(x.s - s) < 3.4) || C.nearRoad(p[0], p[1], 2.2, L) || C.mouths.some((m) => Math.hypot(m.c[0] - p[0], m.c[1] - p[1]) < 13 && (m.c[0] - o[0]) * (p[0] - o[0]) + (m.c[1] - o[1]) * (p[1] - o[1]) > 0) || C.groundAt(p[0], p[1]) < -0.05) flush(); else line.push([p[0], p[1]]);
      }
      flush();
    }
  }
  // ---- stopping bays: the kerb swings out, broad white dashes along the lane
  for (const [a, b, side, depth] of R.bays) {
    const s = []; for (let q = a; q <= b + 0.01; q += 1) s.push(q);
    const inner = s.map((q) => at(q, side * (w2 - 0.3))), outer = s.map((q) => at(q, side * (e + bulge(q, side) - KERB))), xy = (p) => [p[0], p[1]];
    M.use(LAYER.ASPHALT, GROUND.asphalt).cap(ccw([...inner.map(xy), ...outer.map(xy).reverse()]), [], H.road + 0.006);
    M.use(LAYER.CONCRETE, '#d2d0c9').sweep((side > 0 ? outer : outer.slice().reverse()).map(xy), [[0.16, H.base], [0.16, H.kerb], [0, H.kerb], [0, H.road]], { caps: true, smooth: true });
    M.use(LAYER.PLAIN, WHITE);
    for (let q = a + 1; q < b - 1; q += 1.9) bar(M, at(q + 0.5, side * (w2 - 0.25)), depth > 3 && q > a + 7 && q < b - 9 ? 0.96 : 0.5, 0.21, H.mark);
  }
  // ---- markings
  const solid = crossings.filter((q) => q.kind).map((q) => (q.side > 0 ? [q.s + 4.4, q.s + 24] : [q.s - 24, q.s - 4.4])), clear = (p, pad) => !C.nearRoad(p[0], p[1], pad, L);
  M.use(LAYER.PLAIN, YELLOW);
  for (let s = 4; s < n * d - 6; s += 10) { const p = at(s + 2, 0); if (clear(p, 1) && !crossings.some((q) => Math.abs(q.s - s - 2) < 4.4) && !solid.some(([a, b]) => s + 4 > a && s < b)) bar(M, p, 2, 0.065, H.mark); }
  for (const [a, b] of solid) ribbon(idxLine(at, a, b, 0), 0.13, H.mark, LAYER.PLAIN, YELLOW);
  for (const { s, kind, side } of crossings) {
    M.use(LAYER.PLAIN, WHITE);
    for (let t = -w2 + 0.62; t < w2 - 0.4; t += 0.97) bar(M, at(s, t), 1.72, 0.23, H.mark);
    if (kind) for (const q of [-1, 1]) { const p = at(s + q * 4.2, -q * (w2 / 2 - 0.05)); M.at(p[0], p[1], p[2], p[3], 0).quad([-0.15, H.mark, w2 / 2 - 0.2], [0.15, H.mark, w2 / 2 - 0.2], [0.15, H.mark, -w2 / 2 + 0.2], [-0.15, H.mark, -w2 / 2 + 0.2]); } // stop lines: traffic keeps to the right
    for (const q of [-1, 1]) for (const lane of [-1, 1]) { const p = at(s + q * (kind ? 7.4 : 7), lane * (w2 / 2)); if (clear(p, 1.5)) arrow(M, p, lane, H.mark); }
    if (kind) digits(M, at(s + side * 12.5, side * (w2 / 2)), side, '25', H.mark);
    for (const q of [-1, 1]) { // branch of the drainage slabs along the crossing
      const S = (q > 0 ? R.right : R.left).find(([a, b]) => s > a && s < b), p = at(s + q * 2.5, 0); if (!S) continue;
      const T = S[2].verge + S[2].lane + S[2].walk, F = M.use(LAYER.PLAIN, SLOT).at(p[0], p[1], p[2], p[3], 0), [t0, t1] = q > 0 ? [e + 0.1, e + T] : [-e - T, -e - 0.1];
      F.quad([-0.14, H.path + 0.01 + z, t1], [0.14, H.path + 0.01 + z, t1], [0.14, H.path + 0.01 + z, t0], [-0.14, H.path + 0.01 + z, t0]);
    }
  }
}
const idxLine = (at, a, b, t) => { const out = []; for (let s = a; s < b; s += STEP) out.push(at(s, t).slice(0, 2)); out.push(at(b, t).slice(0, 2)); return out; };
/** Painted bar centred on p: half length along the road, half width. */
const bar = (M, p, l, w, h) => M.at(p[0], p[1], p[2], p[3], 0).quad([-l, h, w], [l, h, w], [l, h, -w], [-l, h, -w]);
/** Straight-on arrow; dir 1 points along the road, -1 against it. */
function arrow(M, p, dir, h) {
  const F = M.at(p[0], p[1], p[2] * dir, p[3] * dir, 0);
  F.quad([-1.5, h, 0.075], [0.5, h, 0.075], [0.5, h, -0.075], [-1.5, h, -0.075]).quad([0.4, h, 0.24], [1.5, h, 0.005], [1.5, h, -0.005], [0.4, h, -0.24]);
}
const GLYPH = { 2: [[0, 0.78], [0.12, 0.95], [0.4, 1], [0.8, 0.97], [1, 0.8], [0.96, 0.6], [0, 0], [1, 0]], 5: [[0.95, 1], [0.12, 1], [0.02, 0.55], [0.5, 0.62], [0.92, 0.5], [1, 0.27], [0.85, 0.05], [0.4, 0], [0, 0.12]] };
/** Painted figures that read in the direction of travel. */
function digits(M, p, dir, text, h) {
  M.use(LAYER.PLAIN, YELLOW).at(p[0], p[1], p[2] * dir, p[3] * dir, 0);
  [...text].forEach((c, k) => { const g = GLYPH[c].map(([x, y]) => [(y - 0.5) * 2.5, (k - (text.length - 1) / 2) * 1.05 + (x - 0.5) * 0.76]); // [along, right]
    for (let i = 1; i < g.length; i++) { const [a, b] = [g[i - 1], g[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = ((b[1] - a[1]) / l) * 0.065, y = (-(b[0] - a[0]) / l) * 0.065, q = h + 0.0008 * i; M.quad([a[0] + x, q, a[1] + y], [a[0] - x, q, a[1] - y], [b[0] - x, q, b[1] - y], [b[0] + x, q, b[1] + y]); } });
}
