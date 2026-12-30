// Pieces that recur on the campus buildings: glazing, fins, sun blades, railings, planters, roof edges.
// A `Face` is a stretch of wall: s runs along it, h up, t out of it. It wraps the writers of one building part,
// so a module can put opaque pieces (.M), glazing (.G) and clear glass (.T) into the same place.
import { LAYER, FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM } from './mesher.js';
import { ROOM, OPEN, roomAttr } from '../materials/glass.js';

export { LAYER, FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM, ROOM, OPEN };

/** Tints of the recurring materials, read off the reference views and corrected for daylight. */
export const TONE = {
  white: '#eef1f3', rib: '#e7ebee', panel: '#ebeef1', slab: '#f3f5f7', pier: '#eff2f4', frame: '#dee3e6', alu: '#b9c0c5',
  dark: '#343a40', core: '#23272b', plant: '#8d9399', plantDark: '#525c67', roof: '#b3b4b2', deck: '#b9b9b6', rail: '#e8ebec',
  glass: '#e6eeee', glassDark: '#8f9ba1', green: '#6f8f45', hedge: '#5d7f3c', timber: '#7d6456', rust: '#7a4a38',
};

export class Face {
  constructor(P, x, y, ux, uy, len = 0) {
    this.P = P; this.x = x; this.y = y; this.ux = ux; this.uy = uy; this.len = len;
    this.u0 = Math.abs(Math.round(x * 7.31 + y * 3.17)) % 61; // rooms behind different walls start at different numbers
  }

  static between(P, a, b) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return new Face(P, a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, l);
  }

  get M() { return this.P.M.at(this.x, this.y, this.ux, this.uy, 0); }
  get G() { return this.P.G.at(this.x, this.y, this.ux, this.uy, 0); }
  get T() { return this.P.T.at(this.x, this.y, this.ux, this.uy, 0); }

  /** Map position of (s, t). */
  pt(s, t = 0) { return [this.x + this.ux * s + this.uy * t, this.y + this.uy * s - this.ux * t]; }

  /** The same wall written into another part. */
  into(P) { const f = new Face(P, this.x, this.y, this.ux, this.uy, this.len); f.u0 = this.u0; return f; }

  /** Glazing with rooms behind it. `base` is the floor the rooms stand on, `sh` the storey height, `over` how far a box hangs out over it, `niche` how far the walls beside it reach out.
      A pane just above the ground gets a dark sill: under it one would see the sunlit ground beneath the building. */
  glass(s0, s1, h0, h1, t, { room = ROOM.OFFICE, w = 4.2, sh = null, d = 7, base = h0, tint = TONE.glass, seed = 0, deep = 0, over = 0, niche = 0 } = {}) {
    this.G.use(deep, tint).under(over || niche, { sides: !over, head: !niche }).roomType(roomAttr(room, w, sh ?? h1 - base, d, seed)).rect(s0, s1, h0, h1, t, this.u0 * w, -base);
    if (h0 > 0.005 && h0 < 0.4) this.P.M.aside((M) => M.at(this.x, this.y, this.ux, this.uy, 0).use(LAYER.POWDER, '#3a4045').rect(s0, s1, -0.06, h0, t - 0.004));
    return this;
  }
}

/** Upright members every `step` metres between s0 and s1, centred in the stretch. */
export function fins(M, s0, s1, h0, h1, t0, t1, { step = 0.8, w = 0.07, skip = BACK | TOP | BOTTOM, ends = false } = {}) {
  const n = Math.max(1, Math.round((s1 - s0) / step)), d = (s1 - s0) / n;
  for (let i = ends ? 0 : 1; i < (ends ? n + 1 : n); i++) M.box(s0 + i * d - w / 2, s0 + i * d + w / 2, h0, h1, t0, t1, skip);
}

/** Thin slab whose section is a slanted strip from (tA, hA) to (tB, hB): sun blades, canopies. */
export function plate(M, s0, s1, tA, hA, tB, hB, th = 0.08) {
  const dx = tB - tA, dh = hB - hA, l = Math.hypot(dx, dh) || 1, nx = (-dh / l) * th, nh = (dx / l) * th;
  M.quad([s0, hB + nh, tB + nx], [s1, hB + nh, tB + nx], [s1, hA + nh, tA + nx], [s0, hA + nh, tA + nx]);
  M.quad([s0, hA, tA], [s1, hA, tA], [s1, hB, tB], [s0, hB, tB]);
  M.quad([s0, hB, tB], [s1, hB, tB], [s1, hB + nh, tB + nx], [s0, hB + nh, tB + nx]);
  M.quad([s0, hA, tA], [s0, hB, tB], [s0, hB + nh, tB + nx], [s0, hA + nh, tA + nx]);
  M.quad([s1, hB, tB], [s1, hA, tA], [s1, hA + nh, tA + nx], [s1, hB + nh, tB + nx]);
  return M;
}

/** Points along a path at about `step` metres: [x, y, ux, uy, s, h]; h is the interpolated third value of the path points. */
export function along(path, step, { closed = false, inset = 0 } = {}) {
  const pts = closed ? [...path, path[0]] : path, out = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const n = Math.max(1, Math.round((total - 2 * inset) / step)), d = (total - 2 * inset) / n;
  let s = 0, k = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay, ah = 0] = pts[i - 1], [bx, by, bh = 0] = pts[i], l = Math.hypot(bx - ax, by - ay);
    if (l < 1e-6) continue;
    while (k <= n && inset + k * d <= s + l + 1e-6) {
      const f = Math.min(1, Math.max(0, (inset + k * d - s) / l));
      if (!(closed && k === n)) out.push([ax + (bx - ax) * f, ay + (by - ay) * f, (bx - ax) / l, (by - ay) / l, inset + k * d, ah + (bh - ah) * f]);
      k++;
    }
    s += l;
  }
  return out;
}

/**
 * Guard rail along a path of map points at height h. `fill`: 'glass' panes between the posts, clear or frosted (`milk`: opacity, up to 238),
 * 'bars' upright flat bars, 'fins' stouter ones (one sheet, see OPEN), 'rails' three thin rails. A railing of flat bars has flat posts and a flat handrail. `grip`: half width and
 * half height of the handrail.
 */
export function railing(P, path, h, { height = 1.1, t = 0, post = 1.8, closed = false, fill = 'glass', color = TONE.rail, tint = '#dcebee', milk = 0, grip = null } = {}) {
  const M = P.M, H = h + height, flat = { bars: OPEN.BARS, fins: OPEN.FINS }[fill], [w, e] = grip || (flat ? [0.028, 0.007] : [0.022, 0.022]);
  const bar = (y, r, k = r) => M.sweep(path, [[t + r, y - k], [t + r, y + k], [t - r, y + k], [t - r, y - k], [t + r, y - k]], { closed });
  M.use(LAYER.POWDER, color);
  bar(H, w, e);
  if (flat) bar(h + 0.09, 0.02, 0.006);
  if (fill === 'rails') for (const f of [0.3, 0.6]) bar(h + height * f, 0.016);
  for (const p of along(path, post, { closed })) M.at(p[0], p[1], p[2], p[3], p[5]).box(flat ? -0.009 : -0.022, flat ? 0.009 : 0.022, h, H, t - 0.03, t + 0.03, TOP | BOTTOM);
  if (flat) P.T.use(flat, color).sweep(path, [[t, h + 0.09], [t, H]], { closed });
  else if (fill === 'glass') P.T.use(milk, tint).sweep(path, [[t, h + 0.06], [t, H - 0.05]], { closed });
}

/** Planting along a path between offsets t0 and t1: a low hedge with an uneven top, plus tufts for the vegetation stage. */
export function hedge(C, P, path, h0, h1, t0, t1, { closed = false, color = TONE.hedge, tufts = 1.4, size = 0.55, skipKerb = false } = {}) {
  const M = P.M, w = t1 - t0, m = (t0 + t1) / 2;
  if (!skipKerb) M.use(LAYER.SOIL, '#7b6350').sweep(path, [[t1, h0], [t0, h0]], { closed });
  M.use(LAYER.SHRUB, color, 0.14).sweep(path, [[t1 - 0.04, h0], [t1 - 0.02, h0 + (h1 - h0) * 0.7], [m + w * 0.18, h1], [m - w * 0.18, h1], [t0 + 0.02, h0 + (h1 - h0) * 0.7], [t0 + 0.04, h0]], { closed, smooth: true });
  if (tufts && C) for (const p of along(path, tufts, { closed })) {
    const k = M.rand() - 0.5, q = m + k * w * 0.7;
    C.tufts.push([p[0] + p[3] * q, p[1] - p[2] * q, p[5] + h0 + (h1 - h0) * 0.45, size * (0.75 + 0.6 * M.rand()), 0, P.slot === 'upper' || P]);
  }
}

/** Parapet along a path: outer face at t, thickness w, from h0 to h1 with a coping. */
export function parapet(M, path, h0, h1, { t = 0, w = 0.28, closed = true, layer = LAYER.PANEL, color = TONE.white, inner = LAYER.STUCCO, cap = TONE.slab } = {}) {
  M.use(layer, color).sweep(path, [[t, h0], [t, h1 - 0.08]], { closed });
  M.use(LAYER.POWDER, cap).sweep(path, [[t, h1 - 0.08], [t + 0.05, h1 - 0.08], [t + 0.05, h1], [t - w - 0.05, h1], [t - w - 0.05, h1 - 0.08], [t - w, h1 - 0.08]], { closed });
  M.use(inner, color).sweep(path, [[t - w, h1 - 0.08], [t - w, h0]], { closed });
  return M;
}

/** Flight of open steps or a solid stair between two heights along +s. */
export function stairs(M, s0, s1, t0, t1, h0, h1, { solid = true, th = 0.22 } = {}) {
  const n = Math.max(2, Math.round(Math.abs(h1 - h0) / 0.165)), ds = (s1 - s0) / n, dh = (h1 - h0) / n;
  for (let i = 0; i < n; i++) {
    const a = s0 + ds * i, b = s0 + ds * (i + 1), top = h0 + dh * (i + 1);
    M.box(Math.min(a, b), Math.max(a, b), solid ? Math.min(h0, h1) : top - th, top, t0, t1, BOTTOM);
  }
}
