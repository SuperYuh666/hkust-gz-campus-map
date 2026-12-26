// The ring roads whose cross-section is traced (data/street-plan.js): kerbs, mouths of the drives, cycle lanes that swing
// round planted verges and stopping bays, dark drainage slabs, crossings, arrows and painted speed limits.
import * as THREE from 'three';
import { asphalt } from './asphalt.js';
import { LAYER } from '../build/mesher.js';
import { spline, resample, pathLength, strip } from '../build/shape.js';
import { bbox, pointInRing } from '../geo-utils.js';
import { RINGS } from '../data/street-plan.js';
import { GROUND } from './tones.js';
import { ccw } from './campus.js';

const STEP = 1.5, LANE = '#a9bfb7', TRACK = '#a5473f', SLOT = '#56534f', WHITE = '#e6e6e0', YELLOW = '#d9b47c', KERB = 0.16, LIME = new THREE.Color('#75913a');
const smooth = (v, r) => v.map((_, i) => { let s = 0, n = 0; for (let k = Math.max(0, i - r); k <= Math.min(v.length - 1, i + r); k++) { s += v[k]; n++; } return s / n; });
const ramp = (s, a, b, l) => Math.max(0, Math.min(1, (s - a) / l, (b - s) / l)); // 0 outside a…b, 1 in its middle
const lerp = (tab, s) => { let i = 1; while (i < tab.length - 1 && tab[i][0] < s) i++; const [a, p] = tab[i - 1], [b, q] = tab[i]; return p + (q - p) * Math.max(0, Math.min(1, (s - a) / (b - a))); };
const xy = (p) => [p[0], p[1]];

/** Centre line with its normals (to the right), the kerbs, and the crossings and bays placed on it. */
function plan(C, L) {
  if (L.plan) return L.plan;
  const R = RINGS[L.i], raw = spline(L.line, { step: 2, straight: 1e9 }), n = Math.round(pathLength(raw) / STEP), c = resample(raw, n), d = pathLength(raw) / n;
  const nor = c.map((p, i) => { const a = c[Math.max(0, i - 2)], b = c[Math.min(n, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  const at = (s, t) => { const i = Math.max(0, Math.min(n - 1e-6, s / d)), k = Math.floor(i), f = i - k, x = c[k][0] + (c[k + 1][0] - c[k][0]) * f, y = c[k][1] + (c[k + 1][1] - c[k][1]) * f; return [x + nor[k][0] * t, y + nor[k][1] * t, -nor[k][1], nor[k][0]]; };
  const edge = (s, side) => (R.kerbs ? lerp(side > 0 ? R.kerbs.right : R.kerbs.left, s) : L.w / 2); // inner face of the kerb
  const bulge = (s, side) => R.bays.reduce((m, [a, b, q, w]) => (q === side ? Math.max(m, w * ramp(s, a, b, 5)) : m), 0), shelf = (s, side) => R.bays.reduce((m, [a, b, q, , p = 0]) => (q === side ? Math.max(m, p * ramp(s, a, b, 5)) : m), 0);
  return (L.plan = { R, c, d, n, at, edge, bulge, shelf, mid: (s) => (edge(s, 1) - edge(s, -1)) / 2, half: (s) => (edge(s, 1) + edge(s, -1)) / 2 });
}

/** The mouths of the drives as closed outlines on the map (they reach a little into the road), their kerbs and crossings. */
export function avenueMouths(C) {
  const out = [];
  for (const L of C.roadLines) if (RINGS[L.i]) {
    const { R, at } = plan(C, L);
    for (const { side, a, b, zebra, end } of R.mouths) {
      const put = (l) => l.map(([s, t]) => xy(at(s, t))), cut = (l) => { // the part of a kerb nearer to the road than `end`
        if (!end) return l;
        const i = l.findIndex((p) => Math.abs(p[1]) < end), [p, q] = [l[i - 1], l[i]], k = (end - Math.abs(p[1])) / (Math.abs(q[1]) - Math.abs(p[1])); return [[p[0] + (q[0] - p[0]) * k, side * end], ...l.slice(i)]; };
      const [A, B] = [cut(a), cut(b)], n = A.length - 1, m = B.length - 1, ring = put([...A, [A[n][0], A[n][1] - side * 1.4], [B[m][0], B[m][1] - side * 1.4], ...B.slice().reverse()]), whole = put([...a, ...b.slice().reverse()]), s = (a[0][0] + b[0][0]) / 2;
      const bars = zebra && Array.from({ length: zebra[2] }, (_, i) => { // cut off where the kerb swings through them
        const u = zebra[0] + ((zebra[1] - zebra[0]) * i) / (zebra[2] - 1), on = []; for (let t = Math.min(zebra[3], zebra[4]); t <= Math.max(zebra[3], zebra[4]); t += 0.1) { const p = at(u, t); if (pointInRing(p[0], p[1], whole)) on.push(t); }
        return on.length > 5 && [at(u, on[0]), at(u, on[on.length - 1])]; }).filter(Boolean);
      out.push({ ring: ccw(ring), b: bbox(ring), c: xy(at(s, side * 5)), sides: [put(a), put(b)], bars });
    }
  }
  return out;
}

/** Places where the kerb is lowered or gives way to a bay; called before the kerbs are drawn. */
export function avenueDips(C) {
  const out = [];
  for (const L of C.roadLines) {
    if (!RINGS[L.i]) continue;
    const { at, R, edge } = plan(C, L), put = (a, b, t0, t1) => { const ring = ccw([at(a, t0), at(b, t0), at(b, t1), at(a, t1)].map(xy)); out.push({ ring, b: bbox(ring), c: at((a + b) / 2, (t0 + t1) / 2) }); };
    for (const [s] of R.crossings) put(s - 2.1, s + 2.1, -edge(s, -1) - 0.8, edge(s, 1) + 0.8);
    for (const [a, b, side] of R.bays) for (let s = a + 0.3; s < b - 0.6; s += 8) put(s, Math.min(b - 0.3, s + 8.2), side * (edge(s, side) - 1), side * (edge(s, side) + 0.8));
  }
  return out;
}
export const isAvenue = (L) => !!RINGS[L.i];
/** Lamp posts in the planted verges: [x, y, direction of the arm]. */
export const avenueLamps = (C, L) => { const { R, at, edge } = plan(C, L); return R.lamps.map(([side, s]) => { const p = at(s, side * (edge(s, side) + KERB + 1.05)); return [p[0], p[1], Math.atan2(p[2] * side, -p[3] * side)]; }); };
/** Line beside ring road i: from … to along it, t metres to the right of its axis. */
export function besideAvenue(C, i, from, to, t) { const L = C.roadLines.find((q) => q.i === i), { at } = plan(C, L), out = []; for (let s = from; s <= to; s += 4) out.push(at(s, t).slice(0, 2)); return out; }

/** Everything beside and on one of these carriageways. z: tiny offset that keeps overlapping streets apart. */
export function avenue(C, M, L, H, z) {
  const { R, d, n, at, edge, bulge, shelf, mid, half } = plan(C, L), length = n * d;
  for (const [side, s, r] of R.trees || []) { const p = at(s, side * (edge(s, side) + KERB + 1)); C.deckTrees.push([p[0], p[1], 2.2 + r * 1.3, r, 'round', null, LIME]); }
  const ribbon = (line, w, h, layer, tone, v = 0) => line.length > 1 && M.use(layer, tone, v).sweep(line, [[w / 2, h], [-w / 2, h]], { smooth: true });
  for (const [side, sections] of [[1, R.right], [-1, R.left]]) for (const [from, to, P, on] of sections) {
    const m = Math.max(2, Math.round((Math.min(to, length) - from) / STEP)), S = Array.from({ length: m + 1 }, (_, k) => from + ((Math.min(to, length) - from) * k) / m), base = S.map((s) => edge(s, side) + KERB), swell = smooth(S.map((s) => bulge(s, side)), 1);
    // the lane keeps clear of the planted verges and of short gaps between them
    const beds = on.reduce((r, [a, b]) => { const l = r[r.length - 1]; if (l && a - l[1] < 15) l[1] = b; else r.push([a, b]); return r; }, []);
    const verge = P.out ? swell.map((q) => Math.max(0, P.verge - q)) : smooth(S.map((s) => (beds.some(([a, b]) => s > a - 2 && s < b + 2) ? P.verge : 0)), 3), total = P.verge + P.lane + P.walk, wide = P.out ? 0 : 1;
    const run = (t, own = null, share = wide) => S.map((s, k) => xy(at(s, side * (base[k] + swell[k] * share + t + (own ? own[k] : 0))))), band = (a, b, h, layer, tone) => { M.use(layer, tone); if (side > 0) strip(M, a, b, h); else strip(M, b, a, h); };
    band(run(0, null, 1), run(total), H.path - 0.014 + z, LAYER.PAVERS, GROUND.walk);
    if (P.slot > 0.5) { ribbon(run(total + P.slot / 2), P.slot, H.path + 0.004 + z, LAYER.STONE, SLOT); } else if (P.slot) ribbon(run(total + P.slot / 2), P.slot, H.path + 0.004 + z, LAYER.PLAIN, SLOT);
    let t = total + (P.slot || 0);
    if (P.rest) { ribbon(run(t + P.rest / 2), P.rest, H.path - 0.01 + z, LAYER.PAVERS, GROUND.walk); t += P.rest; }
    if (P.track) {
      ribbon(run(t + P.track / 2), P.track, H.path + z, LAYER.RUBBER, TRACK);
      for (const q of [0.04, P.track - 0.04]) ribbon(run(t + q), 0.08, H.path + 0.004 + z, LAYER.PLAIN, '#d9d3cb');
      for (const [q, a, b] of R.breaks || []) if (q === side && a > from && b < to) { const o = [a, b].map((s) => edge(s, side) + KERB + t); M.use(LAYER.PAVERS, '#d9cfc9').cap(ccw([at(a, side * (o[0] - 0.7)), at(b, side * (o[1] - 0.7)), at(b - 0.4, side * (o[1] + P.track + 0.1)), at(a - 0.9, side * (o[0] + P.track + 0.1))].map(xy)), [], H.path + 0.012 + z); }
      t += P.track;
    }
    M.use(LAYER.STONE, '#cfcdc6').sweep(run(t + 0.06), side > 0 ? [[0.07, H.base], [0.07, H.path + 0.025], [-0.07, H.path + 0.025]] : [[0.07, H.path + 0.025], [-0.07, H.path + 0.025], [-0.07, H.base]], { smooth: true });
    { // cycle lane, in pieces where it stops at a drive with a crossing
      const own = verge.map((v, k) => v + shelf(S[k], side)), mid = run(P.lane / 2 + 0.1, own, 1), inner = run(0.12, own, 1), outer = run(P.lane, own, 1), gap = (s) => (R.gaps || []).some(([q, a, b]) => q === side && s > a && s < b);
      for (let k = 0; k < S.length; k++) {
        if (gap(S[k])) continue;
        let e = k; while (e + 1 < S.length && !gap(S[e + 1])) e++;
        const cut = (l) => l.slice(k, e + 1), lane = cut(mid); k = e;
        if (lane.length < 2) continue;
        ribbon(lane, P.lane - 0.1, H.path + z, LAYER.RUBBER, P.red ? TRACK : LANE);
        (C.laneLines ||= []).push({ line: resample(lane, Math.max(1, Math.round(pathLength(lane) / 0.5))), w: P.lane - 0.1, h: z, tone: P.red ? TRACK : LANE });
        if (!P.red) for (const l of [inner, outer]) ribbon(cut(l), 0.09, H.path + 0.006 + z, LAYER.PLAIN, '#dfe3dd');
      }
    }
    C.strip(run(t / 2), t);
    // planted verges: a kerb round dark soil and a clipped hedge, open at the crossings and near junctions
    for (const [a, q] of on) {
      const line = [];
      const flush = () => { const l = line.splice(0); if (l.length < 4) return; const w = P.verge - 0.12, m = P.verge > 2.2 ? 0.55 : 0; // wide verges: hedge at the road, grass behind it
        M.use(LAYER.STONE, '#c9c7c0').sweep(l, [[w / 2, -0.03], [w / 2, H.kerb], [w / 2 - 0.1, H.kerb], [w / 2 - 0.1, 0.05]], { caps: true }).sweep(l, [[-w / 2 + 0.1, 0.05], [-w / 2 + 0.1, H.kerb], [-w / 2, H.kerb], [-w / 2, -0.03]], { caps: true });
        ribbon(l, w - 0.16, 0.07, m ? LAYER.GRASS : LAYER.SOIL, m ? GROUND.lawn : '#5b4a3c');
        const h = w / 2 - 0.2 - m / 2, inner = l.map((p, k) => { const j = Math.min(k, l.length - 2), x = l[j + 1][0] - l[j][0], y = l[j + 1][1] - l[j][1], f = Math.hypot(x, y) || 1, s = (-m / 2) * side; return [p[0] + (y / f) * s, p[1] - (x / f) * s]; });
        if (inner.length > 3) M.use(LAYER.SHRUB, ['#4c6a31', '#54703a', '#47632f'][Math.floor(M.rand() * 3)], 0.1).sweep(inner, [[h, 0.05], [h + 0.05, 0.4], [h - 0.12, 0.58], [-h + 0.12, 0.58], [-h - 0.05, 0.4], [-h, 0.05]], { smooth: true, caps: true }); };
      const k = Math.max(1, Math.round((q - a) / STEP)), near = P === R.right[0][2] || P === R.left[0][2]; // the profiles read with the kerbs give the beds exactly
      for (let i = 0; i <= k; i++) {
        const s = a + ((q - a) * i) / k, p = at(s, (edge(s, side) + KERB + bulge(s, side) + 0.12 + P.verge / 2) * side);
        if ((!near && (R.crossings.some(([x]) => Math.abs(x - s) < 3.4) || C.nearRoad(p[0], p[1], 2.2, L))) || C.mouths.some((m) => pointInRing(p[0], p[1], m.ring)) || C.groundAt(p[0], p[1]) < -0.05) flush(); else line.push(xy(p));
      }
      flush();
    }
  }
  // ---- stopping bays: the kerb swings out, a broad white line along the lane that is broken at both ends
  for (const [a, b, side] of R.bays) {
    const s = []; for (let q = a; q <= b + 0.01; q += (b - a) / Math.round(b - a)) s.push(q);
    const inner = s.map((q) => xy(at(q, side * (edge(q, side) - 0.3)))), outer = s.map((q) => xy(at(q, side * (edge(q, side) + bulge(q, side)))));
    M.use(LAYER.ASPHALT, GROUND.asphalt).tiles(ccw([...inner, ...outer.slice().reverse()]), [], H.road + 0.006, 3, asphalt(GROUND.asphalt));
    M.use(LAYER.CONCRETE, '#d2d0c9').sweep(side > 0 ? outer : outer.slice().reverse(), [[0.16, H.base], [0.16, H.kerb], [0, H.kerb], [0, H.road]], { caps: true, smooth: true });
    M.use(LAYER.PLAIN, WHITE);
    for (let q = a + 1; q < b - 1; q += 1.9) bar(M, at(q + 0.5, side * (edge(q, side) - 0.1)), q > a + 5 && q < b - 7 ? 0.96 : 0.5, 0.21, H.mark);
  }
  // ---- markings
  for (const [a, b] of R.line) ribbon(idxLine(at, a, b, mid), 0.13, H.mark, LAYER.PLAIN, YELLOW);
  M.use(LAYER.PLAIN, WHITE);
  for (const [s, skew = 0] of R.crossings) for (let w = half(s), t = -w + 0.45; t < w - 0.2; t += 0.97) bar(M, at(s + skew * t, mid(s) + t), skew ? 1.5 : 2, 0.23, H.mark);
  for (const [s, side] of R.stops) { const p = at(s, mid(s) + (side * half(s)) / 2), l = half(s) / 2 - 0.15; M.at(p[0], p[1], p[2], p[3], 0).quad([-0.15, H.mark, l], [0.15, H.mark, l], [0.15, H.mark, -l], [-0.15, H.mark, -l]); }
  for (const [s, t, dir, turn] of R.arrows) arrow(M, at(s, t), dir, H.mark, turn);
  for (const [s, t, dir, text = '25'] of R.digits) digits(M, at(s, t), dir, text, H.mark);
  for (const [s, t] of R.diamonds || []) diamond(M, at(s, t), H.mark);
  for (const [side, s] of R.drains || []) { // branches of the drainage slabs across the pavement
    const P = (side > 0 ? R.right : R.left).find(([a, b]) => s > a && s < b)[2], e = edge(s, side) + KERB, p = at(s, side * (e + (P.verge + P.lane + P.walk) / 2)), l = (P.verge + P.lane + P.walk) / 2 - 0.05;
    M.use(LAYER.PLAIN, SLOT).at(p[0], p[1], p[2], p[3], 0).quad([-0.13, H.path + 0.01 + z, l], [0.13, H.path + 0.01 + z, l], [0.13, H.path + 0.01 + z, -l], [-0.13, H.path + 0.01 + z, -l]);
  }
}
const idxLine = (at, a, b, t) => { const out = []; for (let s = a; s < b; s += STEP) out.push(xy(at(s, t(s)))); out.push(xy(at(b, t(b)))); return out; };
/** Painted bar centred on p: half length along the road, half width. */
export const bar = (M, p, l, w, h) => M.at(p[0], p[1], p[2], p[3], 0).quad([-l, h, w], [l, h, w], [l, h, -w], [-l, h, -w]);
/**
 * Outlines of a painted arrow after those in the capture, [metres along the direction of travel, metres to the right]. turn:
 * 0 straight on, 1 bends to the right, -1 to the left; 2 and -2 straight on with a branch to that side, 3 with both; 4 bends
 * to both sides. The heads that point sideways are flat: their long edge runs along the lane.
 */
export function arrowShape(turn = 0) {
  const out = [], n = Math.abs(turn), q = (s, ...c) => out.push((s > 0 ? c : c.reverse()).map(([a, b]) => [a, b * s]));
  if (n !== 1) q(1, [-1.5, 0.075], [n === 4 ? 0.1 : 0.5, 0.075], [n === 4 ? 0.1 : 0.5, -0.075], [-1.5, -0.075]);
  if (n !== 1 && n !== 4) q(1, [0.4, 0.24], [1.5, 0.005], [1.5, -0.005], [0.4, -0.24]);
  for (const s of n > 2 ? [1, -1] : turn ? [Math.sign(turn)] : []) {
    if (n === 1) { q(s, [-1.5, -0.2], [0.12, -0.2], [0.3, -0.35], [-1.5, -0.35]); q(s, [0.12, -0.2], [0.48, 0.22], [1, 0.16], [0.3, -0.35]); q(s, [-0.08, 0.16], [0.88, 0.47], [1.5, 0.27], [1.46, 0.22]); }
    else if (n === 4) { q(s, [-0.06, 0], [0.3, 0.5], [0.86, 0.5], [0.58, 0]); q(s, [-0.18, 0.48], [0.63, 0.67], [1.36, 0.54], [1.32, 0.48]); }
    else { q(s, [-1.42, 0], [-0.88, 0.49], [-0.24, 0.49], [-0.74, 0]); q(s, [-1.2, 0.46], [-0.6, 0.67], [0.14, 0.53], [0.12, 0.47]); }
  }
  return out;
}
/** Arrow on the road; dir 1 points along p, -1 against it. */
export function arrow(M, p, dir, h, turn = 0) {
  const F = M.at(p[0], p[1], p[2] * dir, p[3] * dir, 0);
  arrowShape(turn).forEach((q, i) => F.quad(...q.map(([a, b]) => [a, h + 0.0004 * (i > 1), b])));
}
/** White diamond ahead of a crossing. */
export function diamond(M, p, h) {
  const F = M.use(LAYER.PLAIN, '#e2e2dc').at(p[0], p[1], p[2], p[3], 0), o = [[1.5, 0], [0, 0.75], [-1.5, 0], [0, -0.75]], i = o.map(([s, t]) => [s * 0.76, t * 0.72]);
  for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; F.quad([o[n][0], h, o[n][1]], [o[k][0], h, o[k][1]], [i[k][0], h, i[k][1]], [i[n][0], h, i[n][1]]); }
}
const GLYPH = { m: [[0, 0], [0, 0.48], [0.5, 0.48], [0.5, 0], [0.5, 0.48], [1, 0.48], [1, 0]], 1: [[0.16, 0.8], [0.5, 1], [0.5, 0]], 0: [[0.5, 1], [0.12, 0.88], [0, 0.5], [0.12, 0.12], [0.5, 0], [0.88, 0.12], [1, 0.5], [0.88, 0.88], [0.5, 1]], 3: [[0.04, 0.96], [0.6, 1], [0.94, 0.8], [0.8, 0.56], [0.4, 0.52], [0.86, 0.46], [1, 0.22], [0.7, 0.01], [0, 0.06]], 4: [[0.72, 0], [0.72, 1], [0, 0.3], [1, 0.3]], 2: [[0, 0.78], [0.12, 0.95], [0.4, 1], [0.8, 0.97], [1, 0.8], [0.96, 0.6], [0, 0], [1, 0]], 5: [[0.95, 1], [0.12, 1], [0.02, 0.55], [0.5, 0.62], [0.92, 0.5], [1, 0.27], [0.85, 0.05], [0.4, 0], [0, 0.12]] };
/** Painted figures that read in the direction of travel. */
export function digits(M, p, dir, text, h, [long, wide, pitch] = [2.5, 0.76, 1.05]) {
  M.use(LAYER.PLAIN, YELLOW).at(p[0], p[1], p[2] * dir, p[3] * dir, 0);
  [...text].forEach((c, k) => { const g = GLYPH[c].map(([x, y]) => [(y - 0.5) * long, (k - (text.length - 1) / 2) * pitch + (x - 0.5) * wide]); // [along, right]
    for (let i = 1; i < g.length; i++) { const [a, b] = [g[i - 1], g[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = ((b[1] - a[1]) / l) * 0.065, y = (-(b[0] - a[0]) / l) * 0.065, q = h + 0.0008 * i; M.quad([a[0] + x, q, a[1] + y], [a[0] - x, q, a[1] - y], [b[0] - x, q, b[1] - y], [b[0] + x, q, b[1] + y]); } });
}
