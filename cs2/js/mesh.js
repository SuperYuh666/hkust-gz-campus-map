// Solid geometry for the CS2 (Source 2 Hammer) export, in map metres: x = east, y = north, z = up.
// Primitives are closed solids whose polygons face outward. Their faces are filed into nodes by part and material
// slot ("W1__glass"), so that a whole slot can be selected in Hammer and given one material. Vertices are only shared
// inside one primitive, which keeps every edge manifold for the importer.
import * as THREE from 'three';

export class GameScene {
  constructor() {
    this.nodes = new Map(); // "part__slot" -> { name, part, slot, polys: [{ pts, pid }] }
    this.pid = 0; // primitive id: vertices are welded inside one primitive only
    this.markers = []; // named points (spawn suggestions, callouts), map metres
  }

  node(part, slot) {
    const name = `${part}__${slot}`;
    let n = this.nodes.get(name);
    if (!n) { n = { name, part, slot, polys: [] }; this.nodes.set(name, n); }
    return n;
  }

  /** Adds one polygon (3D points, counter-clockwise seen from the side it faces). */
  poly(part, slot, pts, pid = this.pid) {
    if (pts.length < 3) return;
    this.node(part, slot).polys.push({ pts, pid });
  }

  next() { return ++this.pid; }

  stats() {
    let polys = 0, tris = 0;
    for (const n of this.nodes.values()) for (const p of n.polys) { polys++; tris += p.pts.length - 2; }
    return { nodes: this.nodes.size, polys, tris };
  }

  /** Bounding box of everything, map metres. */
  bounds() {
    const b = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (const n of this.nodes.values()) for (const p of n.polys) for (const q of p.pts)
      for (let k = 0; k < 3; k++) { b.min[k] = Math.min(b.min[k], q[k]); b.max[k] = Math.max(b.max[k], q[k]); }
    return b;
  }
}

// ---------------------------------------------------------------- 2D helpers
export const area2 = (r) => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
export const ccw = (r) => (area2(r) > 0 ? r : r.slice().reverse());
export const cw = (r) => (area2(r) < 0 ? r : r.slice().reverse());

/** Drops repeated points (and a closing point equal to the first). */
export function clean(ring, tol = 1e-3) {
  const out = [];
  for (const p of ring) { const q = out[out.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > tol) out.push(p); }
  while (out.length > 2 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) <= tol) out.pop();
  return out;
}

/** Triangles of a polygon with holes (2D), each counter-clockwise. Returns triangles as point triples. */
export function triangulate(outer, holes = []) {
  const o = ccw(clean(outer)), hs = holes.map((h) => cw(clean(h))).filter((h) => h.length >= 3);
  const all = [o, ...hs].flat();
  const faces = THREE.ShapeUtils.triangulateShape(o.map((p) => new THREE.Vector2(p[0], p[1])), hs.map((h) => h.map((p) => new THREE.Vector2(p[0], p[1]))));
  const tris = [];
  for (const [i, j, k] of faces) {
    const t = [all[i], all[j], all[k]];
    if (Math.abs(area2(t)) < 1e-7) continue;
    tris.push(area2(t) > 0 ? t : [t[0], t[2], t[1]]);
  }
  return tris;
}

// ---------------------------------------------------------------- solids
/**
 * Extruded polygon (with optional holes) between z0 and z1.
 * slots: { side, top, bottom } (a slot of null leaves those faces out, e.g. a floor that lies on the ground).
 */
export function prism(S, part, ring, z0, z1, slots, holes = []) {
  if (z1 - z0 < 1e-4) return;
  const pid = S.next();
  const o = ccw(clean(ring));
  if (o.length < 3 || Math.abs(area2(o)) < 1e-6) return;
  const hs = holes.map((h) => cw(clean(h))).filter((h) => h.length >= 3);
  const side = (r) => {
    for (let i = 0; i < r.length; i++) {
      const p = r[i], q = r[(i + 1) % r.length];
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-5) continue;
      S.poly(part, slots.side, [[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]], pid);
    }
  };
  if (slots.side) { side(o); hs.forEach(side); }
  if (slots.top || slots.bottom) {
    const tris = triangulate(o, hs);
    for (const t of tris) {
      if (slots.top) S.poly(part, slots.top, t.map((p) => [p[0], p[1], z1]), pid);
      if (slots.bottom) S.poly(part, slots.bottom, [t[0], t[2], t[1]].map((p) => [p[0], p[1], z0]), pid);
    }
  }
}

/** Box with all faces in one slot, or per-face slots {side, top, bottom}. ring: 4 corners. */
export function boxRing(S, part, ring, z0, z1, slots) {
  const s = typeof slots === 'string' ? { side: slots, top: slots, bottom: slots } : slots;
  prism(S, part, ring, z0, z1, s);
}

/** Ring of a box along direction (ux, uy) from point (ox, oy): t in [t0, t1] along it, n in [n0, n1] to its left. */
export function boxAlongRing(ox, oy, ux, uy, t0, t1, n0, n1) {
  const vx = -uy, vy = ux;
  const P = (t, n) => [ox + ux * t + vx * n, oy + uy * t + vy * n];
  return [P(t0, n0), P(t1, n0), P(t1, n1), P(t0, n1)];
}

/** Band between an outer ring and an inner ring (both CCW, inner inside outer): trays, parapets, fascias. */
export function band(S, part, outer, inner, z0, z1, slots) {
  const s = typeof slots === 'string' ? { side: slots, top: slots, bottom: slots } : slots;
  prism(S, part, outer, z0, z1, s, [inner]);
}

/** Regular polygon ring (cylinders, round tables). */
export function circleRing(cx, cy, r, n = 16, rot = 0) {
  const out = [];
  for (let i = 0; i < n; i++) { const t = rot + (i / n) * Math.PI * 2; out.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); }
  return out;
}

export function ellipseRing2(cx, cy, ra, rb, rot = 0, n = 32) {
  const out = [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, x = Math.cos(t) * ra, y = Math.sin(t) * rb; out.push([cx + x * c - y * s, cy + x * s + y * c]); }
  return out;
}

/**
 * A profile drawn in a vertical plane and extruded horizontally: the profile's points are (s, z), s measured from
 * (ox, oy) along the unit direction (hx, hy); the solid spans d in [d0, d1] along the left normal of (hx, hy).
 * Used for walls with arches or rounded corners and for sloping stair rails.
 */
export function extrudeProfile(S, part, profile, ox, oy, hx, hy, d0, d1, slot) {
  const pid = S.next();
  const pr = ccw(clean(profile)); // counter-clockwise in (s, z)
  const nx = -hy, ny = hx;
  const W = (s, z, d) => [ox + hx * s + nx * d, oy + hy * s + ny * d, z];
  // (s, z, d) is a left-handed frame when (h, n) is right-handed in plan: a counter-clockwise (s, z) polygon faces -d
  const tris = triangulate(pr);
  for (const t of tris) {
    S.poly(part, slot, t.map(([s, z]) => W(s, z, d0)), pid); // faces -d (toward d0)
    S.poly(part, slot, [t[0], t[2], t[1]].map(([s, z]) => W(s, z, d1)), pid); // faces +d
  }
  for (let i = 0; i < pr.length; i++) {
    const a = pr[i], b = pr[(i + 1) % pr.length];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-5) continue;
    S.poly(part, slot, [W(a[0], a[1], d1), W(b[0], b[1], d1), W(b[0], b[1], d0), W(a[0], a[1], d0)], pid);
  }
}

/**
 * Wall along segment p -> q, `thick` metres across (from n0 to n1 relative to the segment's left normal), between z0
 * and z1, with openings [{ t0, t1, z0, z1 }] measured along the segment. Split into the fewest boxes.
 */
export function wall(S, part, p, q, n0, n1, z0, z1, slot, openings = []) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  if (len < 1e-3) return;
  const ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len;
  const ops = openings.map((o) => ({ t0: Math.max(0, o.t0), t1: Math.min(len, o.t1), z0: Math.max(z0, o.z0 ?? z0), z1: Math.min(z1, o.z1 ?? z1) }))
    .filter((o) => o.t1 - o.t0 > 1e-3 && o.z1 - o.z0 > 1e-3);
  const ts = [...new Set([0, len, ...ops.flatMap((o) => [o.t0, o.t1])])].sort((a, b) => a - b);
  const pieces = []; // [t0, t1, z0, z1]
  for (let i = 0; i < ts.length - 1; i++) {
    const a = ts[i], b = ts[i + 1], m = (a + b) / 2;
    if (b - a < 1e-4) continue;
    let solid = [[z0, z1]];
    for (const o of ops) {
      if (m < o.t0 || m > o.t1) continue;
      solid = solid.flatMap(([s0, s1]) => [[s0, Math.min(s1, o.z0)], [Math.max(s0, o.z1), s1]]).filter(([s0, s1]) => s1 - s0 > 1e-3);
    }
    for (const [s0, s1] of solid) {
      const prev = pieces.find((pc) => Math.abs(pc[1] - a) < 1e-6 && Math.abs(pc[2] - s0) < 1e-6 && Math.abs(pc[3] - s1) < 1e-6);
      if (prev) prev[1] = b; else pieces.push([a, b, s0, s1]);
    }
  }
  for (const [a, b, s0, s1] of pieces) boxRing(S, part, boxAlongRing(p[0], p[1], ux, uy, a, b, n0, n1), s0, s1, slot);
}
