// Small 2D geometry helpers. Map coordinates are metres with x = east, y = north.
// World (three.js) coordinates: X = east, Y = up, Z = south (Z = -y).
import * as THREE from 'three';

export const toWorld = (x, y, h = 0) => new THREE.Vector3(x, h, -y);

export function ringArea(ring) {
  let a = 0;
  for (let i = 0, n = ring.length; i < n; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % n];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}

export function ringCentroid(ring) {
  const a = ringArea(ring);
  if (Math.abs(a) < 1e-9) {
    let sx = 0, sy = 0;
    for (const [x, y] of ring) { sx += x; sy += y; }
    return [sx / ring.length, sy / ring.length];
  }
  let cx = 0, cy = 0;
  for (let i = 0, n = ring.length; i < n; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % n];
    const f = x1 * y2 - x2 * y1;
    cx += (x1 + x2) * f;
    cy += (y1 + y2) * f;
  }
  return [cx / (6 * a), cy / (6 * a)];
}

/** A long outline that is asked for many points: its edges sorted into horizontal bands, so that a question meets only a few of them. */
class Bands {
  constructor(ring) {
    const n = (this.n = ring.length), rows = (this.rows = Math.min(160, Math.ceil(n / 3)));
    this.first = ring[0]; this.last = ring[n - 1];
    Object.assign(this, bbox(ring));
    this.per = rows / (this.maxY - this.minY || 1);
    const at = (this.at = new Uint32Array(rows + 1)), row = (y) => Math.min(rows - 1, Math.floor((y - this.minY) * this.per));
    const each = (fn) => { for (let i = 0, q = ring[n - 1]; i < n; q = ring[i++]) { const p = ring[i]; if (p[1] !== q[1]) for (let k = row(Math.min(p[1], q[1])), e = row(Math.max(p[1], q[1])); k <= e; k++) fn(k, p, q); } };
    each((k) => at[k + 1]++);
    for (let k = 0; k < rows; k++) at[k + 1] += at[k];
    const E = (this.edges = new Float64Array(at[rows] * 4)), next = at.slice();
    each((k, p, q) => { const j = next[k]++ * 4; E[j] = p[0]; E[j + 1] = p[1]; E[j + 2] = q[0]; E[j + 3] = q[1]; });
  }

  has(x, y) {
    if (!(x >= this.minX && x < this.maxX && y >= this.minY && y < this.maxY)) return false;
    const k = Math.min(this.rows - 1, Math.floor((y - this.minY) * this.per)), E = this.edges;
    let inside = false;
    for (let j = this.at[k] * 4, e = this.at[k + 1] * 4; j < e; j += 4) {
      const yi = E[j + 1], yj = E[j + 3];
      if ((yi > y) !== (yj > y) && x < ((E[j + 2] - E[j]) * (y - yi)) / (yj - yi || 1e-12) + E[j]) inside = !inside;
    }
    return inside;
  }
}
const asked = new WeakMap(); // long outlines: how often they were asked so far, then their bands

export function pointInRing(x, y, ring) {
  const n = ring.length;
  if (n > 20) {
    const a = asked.get(ring);
    if (a instanceof Bands && a.n === n && a.first === ring[0] && a.last === ring[n - 1]) return a.has(x, y);
    if (a > 5 || a instanceof Bands) { const b = new Bands(ring); asked.set(ring, b); return b.has(x, y); }
    asked.set(ring, (a || 0) + 1);
  }
  let inside = false;
  for (let i = 0, q = ring[n - 1]; i < n; i++) {
    const p = ring[i], yi = p[1], yj = q[1];
    if ((yi > y) !== (yj > y) && x < ((q[0] - p[0]) * (y - yi)) / (yj - yi || 1e-12) + p[0]) inside = !inside;
    q = p;
  }
  return inside;
}

export function pointInPolygon(x, y, outer, holes = []) {
  if (!pointInRing(x, y, outer)) return false;
  for (const h of holes) if (pointInRing(x, y, h)) return false;
  return true;
}

export function bbox(ring) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of ring) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return { minX, minY, maxX, maxY };
}

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy;
  let t = l2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = px - (ax + t * dx), ey = py - (ay + t * dy);
  return Math.sqrt(ex * ex + ey * ey);
}

export function distToRing(px, py, ring) {
  let d = Infinity;
  for (let i = 0, n = ring.length, a = ring[n - 1]; i < n; i++) {
    const b = ring[i], e = distToSegment(px, py, a[0], a[1], b[0], b[1]);
    if (e < d) d = e;
    a = b;
  }
  return d;
}

/** Remove vertices closer than `tol` metres to the previous one and nearly collinear points. */
export function tidyRing(ring, tol = 0.5) {
  const out = [];
  for (const p of ring) {
    const q = out[out.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > tol) out.push(p);
  }
  if (out.length > 2) {
    const a = out[0], b = out[out.length - 1];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) <= tol) out.pop();
  }
  // drop collinear vertices
  const res = [];
  for (let i = 0; i < out.length; i++) {
    const p0 = out[(i - 1 + out.length) % out.length], p1 = out[i], p2 = out[(i + 1) % out.length];
    const cross = (p1[0] - p0[0]) * (p2[1] - p1[1]) - (p1[1] - p0[1]) * (p2[0] - p1[0]);
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    if (len === 0 || Math.abs(cross) / len > 0.01) res.push(p1);
  }
  return res.length >= 3 ? res : out;
}

/**
 * Offset a ring by distance d (positive = outward for a CCW ring) using mitred joins,
 * with the mitre length clamped to `limit` x d. Good enough for building outlines.
 */
export function offsetRing(ring, d, limit = 2.5) {
  const n = ring.length;
  const ccw = ringArea(ring) > 0;
  const s = ccw ? d : -d;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p0 = ring[(i - 1 + n) % n], p1 = ring[i], p2 = ring[(i + 1) % n];
    let e1x = p1[0] - p0[0], e1y = p1[1] - p0[1];
    let e2x = p2[0] - p1[0], e2y = p2[1] - p1[1];
    const l1 = Math.hypot(e1x, e1y) || 1, l2 = Math.hypot(e2x, e2y) || 1;
    e1x /= l1; e1y /= l1; e2x /= l2; e2y /= l2;
    // right-hand normals (outward for CCW)
    const n1x = e1y, n1y = -e1x, n2x = e2y, n2y = -e2x;
    let mx = n1x + n2x, my = n1y + n2y;
    const ml = Math.hypot(mx, my);
    if (ml < 1e-6) { mx = n1x; my = n1y; } else { mx /= ml; my /= ml; }
    const cos = mx * n1x + my * n1y;
    let k = s / Math.max(cos, 1e-3);
    if (Math.abs(k) > Math.abs(limit * d)) k = Math.sign(k) * Math.abs(limit * d);
    out.push([p1[0] + mx * k, p1[1] + my * k]);
  }
  return out;
}

export function convexHull(points) {
  const pts = points.map((p) => [p[0], p[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return pts;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [], upper = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  upper.pop(); lower.pop();
  return lower.concat(upper);
}

/** Minimum-area oriented bounding box: {cx, cy, ux, uy (long axis), vx, vy, hl (half length), hw (half width), angle} */
export function obb(ring) {
  const hull = convexHull(ring);
  let best = null;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i + 1) % hull.length];
    let ux = b[0] - a[0], uy = b[1] - a[1];
    const l = Math.hypot(ux, uy);
    if (l < 1e-9) continue;
    ux /= l; uy /= l;
    const vx = -uy, vy = ux;
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (const p of hull) {
      const u = p[0] * ux + p[1] * uy, v = p[0] * vx + p[1] * vy;
      minU = Math.min(minU, u); maxU = Math.max(maxU, u);
      minV = Math.min(minV, v); maxV = Math.max(maxV, v);
    }
    const area = (maxU - minU) * (maxV - minV);
    if (!best || area < best.area) best = { area, ux, uy, vx, vy, minU, maxU, minV, maxV };
  }
  let { ux, uy, vx, vy, minU, maxU, minV, maxV } = best;
  let hl = (maxU - minU) / 2, hw = (maxV - minV) / 2;
  const cu = (maxU + minU) / 2, cv = (maxV + minV) / 2;
  const cx = cu * ux + cv * vx, cy = cu * uy + cv * vy;
  if (hw > hl) { // make u the long axis
    [ux, uy, vx, vy] = [vx, vy, -ux, -uy];
    [hl, hw] = [hw, hl];
  }
  return { cx, cy, ux, uy, vx, vy, hl, hw, angle: Math.atan2(uy, ux) };
}

/** Clip a ring with the half-plane {p : (p - o) . n >= 0} (Sutherland-Hodgman). */
export function clipHalfPlane(ring, ox, oy, nx, ny) {
  const out = [];
  const side = (p) => (p[0] - ox) * nx + (p[1] - oy) * ny;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const sa = side(a), sb = side(b);
    if (sa >= 0) out.push(a);
    if ((sa >= 0) !== (sb >= 0)) {
      const t = sa / (sa - sb);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
  }
  return out;
}

/** Intersections of the infinite line p = o + t*d with the ring; returns sorted t values. */
export function lineRingIntersections(ox, oy, dx, dy, ring) {
  const ts = [];
  for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i];
    const [bx, by] = ring[(i + 1) % ring.length];
    const ex = bx - ax, ey = by - ay;
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const t = ((ax - ox) * ey - (ay - oy) * ex) / den;
    const s = ((ax - ox) * dy - (ay - oy) * dx) / den;
    if (s >= 0 && s < 1) ts.push(t);
  }
  return ts.sort((a, b) => a - b);
}

export function polylineLength(line) {
  let L = 0;
  for (let i = 1; i < line.length; i++) L += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  return L;
}

/** Sample points every `step` metres along a polyline: [{x, y, dx, dy}] with unit direction. */
export function sampleAlong(line, step, start = step / 2) {
  const out = [];
  let carry = start;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1];
    const [bx, by] = line[i];
    const seg = Math.hypot(bx - ax, by - ay);
    if (seg < 1e-6) continue;
    const dx = (bx - ax) / seg, dy = (by - ay) / seg;
    let d = carry;
    while (d <= seg) {
      out.push({ x: ax + dx * d, y: ay + dy * d, dx, dy });
      d += step;
    }
    carry = d - seg;
  }
  return out;
}

/** Deterministic PRNG (mulberry32). */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Uniform grid for fast "which polygons/segments are near this point" queries. */
export class SpatialGrid {
  constructor(cell = 40) { this.cell = cell; this.map = new Map(); }
  _key(i, j) { return i * 100003 + j; }
  insertBox(minX, minY, maxX, maxY, item) {
    const c = this.cell;
    for (let i = Math.floor(minX / c); i <= Math.floor(maxX / c); i++)
      for (let j = Math.floor(minY / c); j <= Math.floor(maxY / c); j++) {
        const k = this._key(i, j);
        let arr = this.map.get(k);
        if (!arr) this.map.set(k, (arr = []));
        arr.push(item);
      }
  }
  query(x, y) {
    return this.map.get(this._key(Math.floor(x / this.cell), Math.floor(y / this.cell))) || NONE;
  }
}
const NONE = [];

/** Which entries of a list (outlines, or objects with a `ring`) have a place in their box? The list may go on growing. */
export function finder(list, cell = 20) {
  const grid = new SpatialGrid(cell); let n = 0;
  return (x, y) => {
    for (; n < list.length; n++) { const q = list[n], b = q.b || bbox(q.ring || q); grid.insertBox(b.minX, b.minY, b.maxX, b.maxY, q); }
    return grid.query(x, y);
  };
}
