// Plane curves for the free-form parts of the campus: everything is a list of map points [x, y] (metres).
import { ccw } from '../campus/campus.js';
import { pointInRing, distToSegment, SpatialGrid } from '../geo-utils.js';

/**
 * An outline traced in steps of a metre or two: where it turns the same way in several small steps it goes round a bend, and gets points in between
 * that lie on the arc through the two beside them. Straight edges and sharp corners stay as they are.
 */
export function rounded(ring, { turns = 2, from = 0.1, to = 0.9, long = 5 } = {}) {
  const bend = (p, q, r) => { const a = q[0] - p[0], b = q[1] - p[1], c = r[0] - q[0], d = r[1] - q[1]; return Math.atan2(a * d - b * c, a * c + b * d); };
  for (let k = 0; k < turns; k++) ring = ring.flatMap((a, i) => {
    const n = ring.length, b = ring[(i + 1) % n], s = bend(ring[(i - 1 + n) % n], a, b), t = bend(a, b, ring[(i + 2) % n]), x = b[0] - a[0], y = b[1] - a[1], S = Math.abs(s), T = Math.abs(t);
    if (s * t <= 0 || Math.min(S, T) < from || Math.max(S, T) > to || Math.hypot(x, y) > long) return [a];
    const q = Math.tan((s + t) / 8) / 2; return [a, [a[0] + x / 2 + y * q, a[1] + y / 2 - x * q]];
  });
  return ring;
}

/** Smooth line through the points (centripetal Catmull-Rom, no loops). Stretches longer than `straight` stay straight up to
    a few metres before a gentle bend (less than 50°), which is then rounded; sharp corners stay sharp. */
export function spline(points, { step = 1, closed = false, straight = 9 } = {}) {
  const [pts, long] = eased(points, straight, closed);
  const n = pts.length, out = [], P = (i) => (closed ? pts[(i + n) % n] : pts[Math.min(n - 1, Math.max(0, i))]);
  const D = (a, b) => Math.sqrt(Math.max(1e-4, Math.hypot(b[0] - a[0], b[1] - a[1])));
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p1 = P(i), p2 = P(i + 1), l = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    let p0 = P(i - 1), p3 = P(i + 2);
    if (!closed && i === 0) p0 = p1.map((v, c) => 2 * v - p2[c]);
    if (!closed && i === n - 2) p3 = p2.map((v, c) => 2 * v - p1[c]);
    const m = long[i] ? 1 : Math.max(1, Math.round(l / step));
    const t1 = D(p0, p1), t2 = t1 + D(p1, p2), t3 = t2 + D(p2, p3);
    for (let k = 0; k < m; k++) {
      const t = t1 + ((t2 - t1) * k) / m, q = [];
      for (let c = 0; c < p1.length; c++) { // a third value (height) is smoothed along
        const a1 = (p0[c] * (t1 - t) + p1[c] * t) / t1, a2 = (p1[c] * (t2 - t) + p2[c] * (t - t1)) / (t2 - t1), a3 = (p2[c] * (t3 - t) + p3[c] * (t - t2)) / (t3 - t2);
        const b1 = (a1 * (t2 - t) + a2 * t) / t2, b2 = (a2 * (t3 - t) + a3 * (t - t1)) / (t3 - t1);
        q.push((b1 * (t2 - t) + b2 * (t - t1)) / (t2 - t1));
      }
      out.push(q);
    }
  }
  if (!closed) out.push(pts[n - 1].slice());
  return out;
}

/** The points of a line with one more on each long stretch where it nears a gentle bend, and which stretches are straight. */
function eased(pts, straight, closed) {
  const n = pts.length, at = (i) => (closed ? pts[(i + n) % n] : pts[i]), out = [], long = [];
  const bend = (a, b, c) => { if (!a || !c) return false; const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], t = Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])); return t > 0.03 && t < 0.87; };
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = at(i + 1), l = q ? Math.hypot(q[0] - p[0], q[1] - p[1]) : 0; out.push(p);
    if (!(l > straight)) { long.push(false); continue; }
    const e = Math.min(straight * 0.45, l / 3) / l, on = (k) => p.map((v, c) => v + (q[c] - v) * k), [a, b] = [bend(at(i - 1), p, q), bend(p, q, at(i + 2))];
    if (a) { out.push(on(e)); long.push(false); } long.push(true); if (b) { out.push(on(1 - e)); long.push(false); }
  }
  return [out, long];
}

/** Ellipse (or the arc between two angles in degrees, measured in its own axes), counter-clockwise. */
export function ellipse(cx, cy, a, b, rot = 0, n = 64, from = 0, to = 360) {
  const r = (rot * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), full = Math.abs(to - from) >= 360, out = [];
  for (let i = 0; i < (full ? n : n + 1); i++) {
    const t = ((from + ((to - from) * i) / n) * Math.PI) / 180, u = Math.cos(t) * a, v = Math.sin(t) * b;
    out.push([cx + u * c - v * s, cy + u * s + v * c]);
  }
  return out;
}

/** Path moved sideways (positive = to the right). Points that would fold back on tight inner curves are dropped. */
export function shift(path, d, { closed = false } = {}) {
  const n = path.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = closed ? path[(i + n - 1) % n] : path[Math.max(0, i - 1)], b = closed ? path[(i + 1) % n] : path[Math.min(n - 1, i + 1)], p = path[i];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = [p[0] + ((b[1] - a[1]) / l) * d, p[1] - ((b[0] - a[0]) / l) * d];
    if (p.length > 2) q.push(p[2]);
    const o = out[out.length - 1];
    if (o && (q[0] - o[0]) * (b[0] - a[0]) + (q[1] - o[1]) * (b[1] - a[1]) < 0.02) continue;
    out.push(q);
  }
  return out;
}

export function pathLength(path, closed = false) {
  let s = 0;
  for (let i = 1; i < path.length; i++) s += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  if (closed) s += Math.hypot(path[0][0] - path[path.length - 1][0], path[0][1] - path[path.length - 1][1]);
  return s;
}

/** Distance along the path of its point nearest to p. */
export function place(path, p) {
  let best = [1e9, 0], s = 0;
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1], dx = path[i][0] - ax, dy = path[i][1] - ay, l = Math.hypot(dx, dy) || 1e-9, t = Math.min(l, Math.max(0, ((p[0] - ax) * dx + (p[1] - ay) * dy) / l)), d = Math.hypot(ax + (dx * t) / l - p[0], ay + (dy * t) / l - p[1]);
    if (d < best[0]) best = [d, s + t];
    s += l;
  }
  return best[1];
}

/** Point where the lines through a, b and through c, d meet. */
export function meet(a, b, c, d) {
  const ux = b[0] - a[0], uy = b[1] - a[1], vx = d[0] - c[0], vy = d[1] - c[1], k = ux * vy - uy * vx, t = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / k;
  return [a[0] + ux * t, a[1] + uy * t];
}

/** The path as n + 1 points at equal distances. */
export function resample(path, n) {
  const L = pathLength(path), out = [path[0].slice()];
  let s = 0, k = 1;
  for (let i = 1; i < path.length && k < n; i++) {
    const [ax, ay] = path[i - 1], [bx, by] = path[i], l = Math.hypot(bx - ax, by - ay);
    while (k < n && (k * L) / n <= s + l) { const f = ((k * L) / n - s) / (l || 1); out.push([ax + (bx - ax) * f, ay + (by - ay) * f]); k++; }
    s += l;
  }
  while (out.length < n + 1) out.push(path[path.length - 1].slice());
  return out;
}

/** Between two paths with the same number of points. */
export const blend = (A, B, f) => A.map((p, i) => [p[0] + (B[i][0] - p[0]) * f, p[1] + (B[i][1] - p[1]) * f]);

/** Surface between two paths with the same number of points, at heights hA and hB; faces up, or towards A when upright. */
export function strip(M, A, B, hA, hB = hA) {
  M.at(0, 0, 1, 0, 0);
  // seen from above the quad a, a', b', b must run counter-clockwise
  const m = Math.floor(A.length / 2), q = Math.max(0, m - 1), o = (A[m][0] - A[q][0]) * (B[q][1] - A[q][1]) - (A[m][1] - A[q][1]) * (B[q][0] - A[q][0]);
  if (o < 0) { const t = A; A = B; B = t; const h = hA; hA = hB; hB = h; }
  let u = 0;
  for (let i = 1; i < A.length; i++) {
    const a = A[i - 1], b = A[i], c = B[i], d = B[i - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = Math.hypot(d[0] - a[0], d[1] - a[1], hB - hA);
    M.quad([a[0], hA, -a[1]], [b[0], hA, -b[1]], [c[0], hB, -c[1]], [d[0], hB, -d[1]], [[u, 0], [u + l, 0], [u + l, w], [u, w]]);
    u += l;
  }
  return M;
}

/** Outline with a torn edge: points every `step` metres, moved in and out by up to about `amp`. */
export function fray(ring, amp = 0.6, { step = 0.55, scale = 1.3 } = {}) {
  const l = spline(ring, { closed: true, step, straight: 1e9 }), n = l.length;
  return l.map(([x, y], i) => { const a = l[(i || n) - 1], b = l[(i + 1) % n], k = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r = 2.4 * amp * (fbm(x / scale + 31, y / scale + 7, 3) - 0.5); return [x + ((b[1] - a[1]) * r) / k, y - ((b[0] - a[0]) * r) / k]; });
}

/** Part of a closed ring from the point nearest to a to the point nearest to b, in ring order. */
export function ringPart(ring, a, b) {
  const near = (p) => ring.reduce((m, q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1];
  const i = near(a), j = near(b), out = [];
  for (let k = i; ; k = (k + 1) % ring.length) { out.push(ring[k]); if (k === j) break; }
  return out;
}

/** Repeatable scatter inside a ring: about one point per `area` square metres, `gap` metres apart at least. */
export function scatter(ring, area, rand, { gap = 0, holes = [], margin = 0 } = {}) {
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const out = [], n = Math.round(((x1 - x0) * (y1 - y0)) / area), set = gap && new SpatialGrid(Math.max(gap, 0.2) * 2), rim = margin && new SpatialGrid(Math.max(margin, 0.2) * 3), put = (grid, p, r) => grid.insertBox(p[0] - r, p[1] - r, p[0] + r, p[1] + r, p);
  if (margin) for (const p of ring) put(rim, p, margin);
  for (let i = 0; i < n; i++) {
    const x = x0 + rand() * (x1 - x0), y = y0 + rand() * (y1 - y0);
    if (!pointInRing(x, y, ring) || holes.some((h) => pointInRing(x, y, h))) continue;
    if (gap && set.query(x, y).some((p) => Math.hypot(p[0] - x, p[1] - y) < gap)) continue;
    if (margin && rim.query(x, y).some((p) => Math.hypot(p[0] - x, p[1] - y) < margin)) continue;
    const p = [x, y]; out.push(p); if (gap) put(set, p, gap);
  }
  return out;
}

/** Distance to the nearest of the closed outlines, cut off at R: only the edges close by are looked at. */
export function edgeDistance(rings, R) {
  const grid = new SpatialGrid(Math.max(3, R));
  for (const q of rings) q.forEach((a, i) => { const b = q[(i + 1) % q.length]; grid.insertBox(Math.min(a[0], b[0]) - R, Math.min(a[1], b[1]) - R, Math.max(a[0], b[0]) + R, Math.max(a[1], b[1]) + R, [a[0], a[1], b[0], b[1]]); });
  return (x, y) => { let d = R; for (const e of grid.query(x, y)) d = Math.min(d, distToSegment(x, y, e[0], e[1], e[2], e[3])); return d; };
}

export { ccw };

/** Stretch of a path between two distances from its start. */
export function cut(path, s0, s1) {
  const out = [];
  let s = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (d) => { const f = (d - s) / (l || 1); return a.map((v, k) => v + (b[k] - v) * f); };
    if (s + l >= s0 && s <= s1) {
      if (!out.length) out.push(at(Math.max(s0, s)));
      if (s + l < s1 - 1e-6) { if (s + l > s0 + 1e-6) out.push(b.slice()); } else { out.push(at(s1)); break; }
    }
    s += l;
  }
  return out;
}

/** Arc round (cx, cy) from angle a0 to a1 in degrees; `h` may give the points a height. */
export function arc(cx, cy, r, a0, a1, step = 1.6) {
  const n = Math.max(1, Math.ceil((Math.abs(a1 - a0) * Math.PI * r) / 180 / step)), out = [];
  for (let i = 0; i <= n; i++) { const t = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; out.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); }
  return out;
}

/** Parallel lines through an outline: [[from, to], …]; `at`: distance of one of them from the line through the origin. */
export function hatchLines(ring, deg, step, at = null) {
  const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180), q = ring.map(([x, y]) => [x * c + y * s, y * c - x * s]), lo = Math.min(...q.map((p) => p[1])), hi = Math.max(...q.map((p) => p[1])), out = [];
  for (let v = at === null ? lo + step / 2 : at + Math.ceil((lo - at) / step) * step; v < hi; v += step) {
    const cuts = [];
    for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > v !== q[j][1] > v) cuts.push(q[j][0] + ((v - q[j][1]) / (q[i][1] - q[j][1])) * (q[i][0] - q[j][0]));
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) if (cuts[i + 1] - cuts[i] > 0.3) out.push([[cuts[i] * c - v * s, cuts[i] * s + v * c], [cuts[i + 1] * c - v * s, cuts[i + 1] * s + v * c]]);
  }
  return out;
}

/** Smooth value noise 0..1 over the plane, one cell per unit; `fbm` adds finer octaves. */
export function noise2(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  const h = (a, b) => { let n = Math.imul(a, 374761393) + Math.imul(b, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
}
export function fbm(x, y, oct = 3) { let s = 0, a = 0.5, t = 0; for (let k = 0; k < oct; k++) { s += a * noise2(x, y); t += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 + 5.7; } return s / t; }

/** Outline of rectangles [x0, x1, y0, y1] that touch or overlap: rings of corner points, the inside on the left. */
export function rectUnion(rects) {
  const uniq = (v) => v.sort((a, b) => a - b).filter((x, i, a) => !i || x - a[i - 1] > 0.02);
  const X = uniq(rects.flatMap((r) => [r[0], r[1]])), Y = uniq(rects.flatMap((r) => [r[2], r[3]])), next = new Map(), rings = [];
  const on = (i, j) => { if (i < 0 || j < 0 || i > X.length - 2 || j > Y.length - 2) return false; const x = (X[i] + X[i + 1]) / 2, y = (Y[j] + Y[j + 1]) / 2; return rects.some((r) => x > r[0] && x < r[1] && y > r[2] && y < r[3]); };
  const edge = (a, b, c, d) => next.set(`${a},${b}`, [c, d]);
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Y.length - 1; j++) if (on(i, j)) {
    if (!on(i, j - 1)) edge(i, j, i + 1, j);
    if (!on(i + 1, j)) edge(i + 1, j, i + 1, j + 1);
    if (!on(i, j + 1)) edge(i + 1, j + 1, i, j + 1);
    if (!on(i - 1, j)) edge(i, j + 1, i, j);
  }
  while (next.size) {
    const r = [];
    let k = next.keys().next().value;
    while (next.has(k)) { const q = next.get(k), [i, j] = k.split(',').map(Number); next.delete(k); r.push([X[i], Y[j]]); k = `${q[0]},${q[1]}`; }
    rings.push(r.filter((p, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length]; return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-6; }));
  }
  return rings;
}

/** The outline without what the convex outline q, which reaches over its edge once, cuts out of it; both counter-clockwise. */
export function bite(ring, q) {
  const n = ring.length, m = q.length, X = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = ring[i], b = ring[(i + 1) % n], c = q[j], d = q[(j + 1) % m], ux = b[0] - a[0], uy = b[1] - a[1], vx = d[0] - c[0], vy = d[1] - c[1], k = ux * vy - uy * vx, wx = c[0] - a[0], wy = c[1] - a[1];
    if (Math.abs(k) < 1e-9) continue;
    const s = (wx * vy - wy * vx) / k, t = (wx * uy - wy * ux) / k; if (s >= 0 && s < 1 && t >= 0 && t < 1) X.push({ i, j, p: [a[0] + ux * s, a[1] + uy * s], into: k < 0 }); // k < 0: from the right of the side of q to its left
  }
  const from = X.find((e) => !e.into), to = X.find((e) => e.into); if (X.length !== 2 || !from || !to) return ring;
  const out = [from.p]; for (let i = (from.i + 1) % n; ; i = (i + 1) % n) { out.push(ring[i]); if (i === to.i) break; }
  out.push(to.p); for (let j = to.j; j !== from.j; j = (j + m - 1) % m) out.push(q[j]);
  return out;
}

/** What the outlines `adds` cover and the outlines `subs` do not, as quadrilaterals between two parallels each, corners counter-clockwise. */
export function difference(adds, subs = []) {
  const E = [...adds, ...subs].flatMap((r, id) => r.map((a, i) => ({ id, a, b: r[(i + 1) % r.length] }))), Y = new Set(E.map((e) => e.a[1])), out = [];
  for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
    const { id, a, b } = E[i], { id: other, a: c, b: d } = E[j]; if (id === other) continue;
    const ux = b[0] - a[0], uy = b[1] - a[1], vx = d[0] - c[0], vy = d[1] - c[1], n = ux * vy - uy * vx; if (Math.abs(n) < 1e-9) continue;
    const p = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / n, q = ((c[0] - a[0]) * uy - (c[1] - a[1]) * ux) / n; if (p > 0 && p < 1 && q > 0 && q < 1) Y.add(a[1] + uy * p);
  }
  const rows = [...Y].sort((a, b) => a - b), at = ({ a, b }, y) => a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
  for (let i = 1; i < rows.length; i++) {
    const y0 = rows[i - 1], y1 = rows[i], m = (y0 + y1) / 2, on = new Set(); if (y1 - y0 < 1e-4) continue;
    let from = null;
    for (const e of E.filter(({ a, b }) => a[1] > m !== b[1] > m).sort((p, q) => at(p, m) - at(q, m))) {
      if (on.has(e.id)) on.delete(e.id); else on.add(e.id);
      const ids = [...on], covered = ids.length > 0 && ids.every((id) => id < adds.length);
      if (covered && !from) from = e; else if (!covered && from) { out.push([[at(from, y0), y0], [at(e, y0), y0], [at(e, y1), y1], [at(from, y1), y1]]); from = null; }
    }
  }
  return out;
}
