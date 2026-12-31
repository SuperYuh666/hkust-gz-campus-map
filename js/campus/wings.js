// The eight academic wings W1-W4 and E1-E4, the glazed blocks that join them and what lies between them.
//
// Everything follows the measured plan in data/wing-plan.js. A wing consists of the garden end (wing-ends.js), two long
// sides above a glazed storey and a planted podium (wing-bays.js), the outer end with tower, stair and balconies
// (wing-ends.js) and a roof full of plant (wing-roofs.js). The courts have their own module (courts.js).
import { Face, LAYER, TONE, ROOM, FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM, fins, railing } from '../build/facade.js';
import { ccw } from './campus.js';
import { LEVEL, BAYS, WINGS, LINKS, ENTRANCES, COURTS, DECK_PAINT } from '../data/wing-plan.js';
import { sideA, sideB, sideC, recess, podium, blank, curtain } from './wing-bays.js';
import { gardenEnd, hubSide, outerEnd } from './wing-ends.js';
import { roofs } from './wing-roofs.js';
import { buildCourts, facing, gardenDeck } from './courts.js';
import { entrance } from './entrances.js';

const Z1 = LEVEL.first, WALL = LEVEL.soffit, END = LEVEL.end, OVER = 10.2; // OVER: above the ceiling of the High Bay
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const box4 = (r) => [Math.min(...r.map((p) => p[0])), Math.min(...r.map((p) => p[1])), Math.max(...r.map((p) => p[0])), Math.max(...r.map((p) => p[1]))];

/** Window rows and sun blades: the usual ones, those of the lower wing W4 and those of the laboratories in E4. */
const ROWS = {
  std: { rows: LEVEL.floors.map((z) => [z + 1.1, z + 3.6]), blades: LEVEL.floors.map((z) => z + 3.6), court: { rows: LEVEL.floors.map((z) => [z + 1.1, z + 3.2]), blades: LEVEL.floors.map((z) => z + 3.4) } }, // court: those of the side towards it
  low: { rows: [[11.9, 14.5], [16.9, 19.4], [21.9, 24.4]], blades: [14.6, 19.6, 24.6] },
  labM: { rows: [[11.9, 14.5], [16.8, 18.4], [23.2, 24.6]], blades: [14.6, 18.5, 24.6] },
  labP: { rows: [[11.9, 14.6], [16.6, 18.7], [23, 24.7]], blades: [14.6, 21.2, 24.7] },
};

export class Wing {
  constructor(C, key, plan) {
    Object.assign(this, plan);
    this.C = C; this.key = key; this.seed = hash(key) % 97;
    const l = Math.hypot(...plan.dir);
    [this.x0, this.y0] = plan.at; this.ux = plan.dir[0] / l; this.uy = plan.dir[1] / l;
    this.roof = LEVEL.roof; this.top = LEVEL.parapet;
    this.bar = Object.fromEntries(plan.sides.map((q) => [q.side, q.t]));
    this.pods = Object.fromEntries(plan.sides.map((q) => [q.side, q.pod]));
  }

  // ---- frame
  pt(s, t) { return [this.x0 + this.ux * s + this.uy * t, this.y0 + this.uy * s - this.ux * t]; }
  st(p) { const x = p[0] - this.x0, y = p[1] - this.y0; return [x * this.ux + y * this.uy, x * this.uy - y * this.ux]; }
  rect(s0, s1, t0, t1) { return ccw([this.pt(s0, t0), this.pt(s1, t0), this.pt(s1, t1), this.pt(s0, t1)]); }
  /** Wall along the wing facing +t or -t. */
  side(P, sg, s0, s1, t) { return sg > 0 ? Face.between(P, this.pt(s0, t), this.pt(s1, t)) : Face.between(P, this.pt(s1, t), this.pt(s0, t)); }
  /** Wall across the wing facing outwards (dir 1) or the garden (-1). */
  across(P, dir, s, t0, t1) { return dir > 0 ? Face.between(P, this.pt(s, t1), this.pt(s, t0)) : Face.between(P, this.pt(s, t0), this.pt(s, t1)); }
  /** Plan of the wing as a face: s along it, t across, h up. */
  plan(P) { return new Face(P, this.x0, this.y0, this.ux, this.uy); }
  sideOf(sg) { return this.sides.filter((q) => q.side === sg)[0]; }
  linkOf(sg) { return this.link[0] === sg ? this.link : this.link2 && this.link2[0] === sg ? this.link2 : null; }

  /** Garden front of storey k at t. */
  frontAt(k, t) {
    const { s, bend, even, odd } = this.front, T = t < 0 ? Math.min(even[0], odd[0]) : Math.max(even[1], odd[1]);
    return s[k] + bend[t < 0 ? 0 : 1] * (t / T) ** 2;
  }

  /** Edge of the white slab under the garden boxes at t. */
  edgeAt(t) {
    const { ledge, lip, bend, even, odd } = this.front, T = t < 0 ? Math.min(even[0], odd[0]) : Math.max(even[1], odd[1]);
    return ledge + (lip || bend)[t < 0 ? 0 : 1] * (t / T) ** 2;
  }

  /** t-range of the glazed storeys under the garden boxes. */
  baseRange() {
    const { odd } = this.front, g = this.hub?.gap[2];
    return [this.hub?.side < 0 ? g + 0.33 : odd[0] + 0.7, this.hub?.side > 0 ? g - 0.33 : odd[1] - 0.7];
  }

  /** Garden glass of these storeys from its -t end to its +t end as straight or gently bent runs of [s, t] that meet in corners. */
  baseRuns(step = 1.6) {
    const { front: { glass, nook, porch }, hub } = this, [a, b] = this.baseRange(), sg = nook ? hub.side : 0, p = sg < 0 ? nook[1] : a, q = sg > 0 ? nook[1] : porch ? porch[1] : b, n = Math.round((q - p) / step), run = [];
    for (let i = 0; i <= n; i++) { const t = p + ((q - p) * i) / n; run.push([this.edgeAt(t) + glass, t]); }
    if (sg < 0) return [[[nook[0], a], [nook[0], p]], [[nook[0], p], run[0]], run, ...(porch ? [[run[n], [porch[0], q]], [[porch[0], q], [porch[0], b]]] : [])];
    return sg > 0 ? [run, [run[n], [nook[0], q]], [[nook[0], q], [nook[0], b]]] : [run];
  }

  /** Outline of the ground floor with the podium: garden glass, both sides, outer end. */
  outline() {
    const { front, hub, end } = this, [a, b] = this.baseRange(), o = this.baseRuns().flat();
    const line = (sg) => {
      const q = this.sideOf(sg), t = sg > 0 ? b : a, r = [], pod = this.pods[sg];
      if (hub?.side === sg) { const [p0, p1, pt] = hub.pier; r.push([front.s[0] + 7.2, t], [front.s[0] + 7.2, hub.gap[2]], [p0, hub.gap[2]], [p0, pt], [p1, pt], [p1, q.pre ? q.pre[2] : q.t]); } else { const s = this.linkOf(sg)[1]; r.push([s, t], [s, q.t]); }
      r.push([pod, q.pre && pod < q.pre[1] ? q.pre[2] : q.t], [pod, q.edge], [end.edge, q.edge]);
      return r;
    };
    return ccw([...o, ...line(1), ...line(-1).reverse()].filter((p, i, r) => !i || Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) > 0.05).map(([s, t]) => this.pt(s, t)));
  }

  /** Outline of the upper storeys from `from` to the outer end, round the stacked balconies. */
  body(from) {
    const { end } = this, outer = (q) => (end.path && this.sides.find((x) => x.kind === 'A') === q ? end.path : [[q.s[1], q.t]]);
    const M = outer(this.sideOf(-1)), N = outer(this.sideOf(1)), e = Math.max(...M.map((x) => x[0]), ...N.map((x) => x[0]));
    return ccw([[from, M[0][1]], ...M, [e, M[M.length - 1][1]], [e, N[N.length - 1][1]], ...N.slice().reverse(), [from, N[0][1]]].map(([s, t]) => this.pt(s, t)));
  }

  /** Level of the roof at (s, t). */
  roofAt(s, t) { const l = this.low; return l && s > (l.back && t < l.back[1] ? l.back[0] : l.from) ? l.roof : this.roof; }

  /** Roof areas as [outline, level]. The part over the garden boxes belongs to them. */
  roofRings() {
    const { hub, low } = this, [m, p] = [this.sideOf(-1), this.sideOf(1)], s0 = this.front.s[3] + 6.5, out = [];
    if (low) { const [b, t1] = low.back || [low.from, m.t], T = p.pre ? p.pre[2] : p.t; if (low.back) out.push([this.rect(b, low.from, m.t, t1), low.roof]); out.push([ccw([[s0, m.t], [b, m.t], [b, t1], [low.from, t1], [low.from, T], [s0, T]].filter((q, i, l) => !i || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 0.01).map(([s, t]) => this.pt(s, t))), this.roof], [this.body(low.from), low.roof]); } else out.push([this.body(s0), this.roof]);
    if (hub) { const b = hub.side > 0 ? (p.pre ? p.pre[2] : p.t) : m.t; out.push([this.rect(s0, hub.pier[0] + 0.2, Math.min(b, hub.gap[2]), Math.max(b, hub.gap[2])), this.roof + 0.003]); }
    return out;
  }

  build() {
    const { C, key, hub, low: step, end, hall } = this, low = C.part(key);
    const main = Object.assign(Object.create(this), { roof: step ? step.roof : LEVEL.roof, top: step ? step.top : LEVEL.parapet }, key === 'W4' ? ROWS.low : key === 'E4' ? ROWS.labM : ROWS.std);
    const [m, p] = [this.sideOf(-1), this.sideOf(1)];

    // dark lining behind all glass, so that no gap ever shows the sky. It leaves room for the High Bay
    const [t0, t1] = [Math.max(m.t, this.front.even[0]) + 4, Math.min(p.t, this.front.even[1]) - 4], inner = (a, b) => this.rect(a, b, t0, t1), s0 = this.front.s[3] + 9, s1 = Math.min(end.tower[0] + 1, (end.path?.[0][0] ?? 1e3) - 1);
    low.M.use(LAYER.STUCCO, TONE.core).walls(inner(s0, s1), hall ? OVER : 0.05, main.roof - 0.2);
    if (step) low.M.walls(inner(s0, (step.back?.[0] ?? step.from) - 1), main.roof - 0.3, this.roof - 0.2);
    if (hall) {
      const far = inner(hall.s[1], s1), z = LEVEL.first - 0.2; low.M.walls(inner(s0, hall.s[0]), 0.05, OVER).walls(far, hall.rooms ? z : 0.05, OVER);
      if (hall.rooms) low.M.walls(this.rect(hall.s[1], hall.rooms[1], t0, hall.rooms[0]), 0.05, z); // further back where rooms are shown: up to [t, s]
      for (const [sg, z, a, b] of hall.back) { const f = this.side(low, sg, a, b, sg < 0 ? t0 : t1); f.M.use(LAYER.STUCCO, TONE.core).rect(0, f.len, z, OVER, 0); }
    }

    gardenEnd(C, this, low, low);
    if (hub) hubSide(C, this, low, low);

    for (const q of this.sides) {
      const { side: sg, t, s: [a, b] } = q, F = this.side(low, sg, a, b, t), w = key === 'E4' ? Object.assign(Object.create(main), sg > 0 ? ROWS.labP : ROWS.labM) : main;
      const place = (x, y) => (sg > 0 ? [x - a, y - a] : [b - y, b - x]);
      const A = this.sides.find((x) => x.kind === 'A'), c0 = sg < 0 ? q.corner || 0 : 0, c1 = F.len - (sg > 0 ? q.corner || 0 : 0);
      const bays = BAYS.slice(0, -1), k = A ? (A.s[1] - A.s[0]) / bays.reduce((x, r) => x + r[1], 0) : 1; // the last narrow bay belongs to the stacked balconies
      if (q === A) sideA(F, place, a, bays.map(([n, l]) => [n, l * k]), w);
      else if (A) { let x = A.s[0]; sideC(F, c0, c1, Object.assign(Object.create(w), w.court), bays.map(([, l]) => place((x += l * k), x)[0]).sort((u, v) => u - v)); } // the axes go through the whole wing
      else sideB(F, c0, c1, w, { flip: sg < 0, line: key === 'E4' ? 0.5 : 0.24 });
      const under = hall?.side === sg, lo = under ? hall.from : a, r = this.side(low, sg, lo, b, t), [depth, last] = q.glazed || []; recess(r, 0, r.len, { seed: this.seed % 9, depth, ...(last && { end: last - lo, step: 1.6, rails: false }) });
      if (under && hall.plain) { const f = this.side(low, sg, hall.plain, hall.from, t); f.M.use(LAYER.PANEL, TONE.white).rect(0, f.len, Z1, WALL, 0); }
      if (q.pre) { // short recessed stretch before the long one
        const [c, d, u] = q.pre, f = this.side(low, sg, c, d, u), g = this.across(low, -1, d, Math.min(u, t), Math.max(u, t));
        blank(f, 0, f.len, WALL, w.top, { step: 0.9, d: 1 }); blank(g, 0, g.len, WALL, w.top, { step: 0.9, d: 1 }); const e = this.side(low, sg, c, d, u); recess(e, 0, e.len, { depth: 1 }); // in front of the dark lining
        const [i, o] = [u - sg, t - 2.6 * sg], h = this.across(low, -1, d, Math.min(i, o), Math.max(i, o)); h.M.use(LAYER.PANEL, TONE.white).rect(0, h.len, Z1, WALL, 0);
      }
      this.beside(low, q, w);
    }
    if (step) { // wall between the two roof levels
      const [b, t1] = step.back || [step.from, m.t], f = this.across(low, 1, step.from, t1, p.pre ? p.pre[2] : p.t);
      f.M.use(LAYER.PANEL, TONE.white).rect(0, f.len, step.roof, END, 0).use(LAYER.POWDER, TONE.slab).box(0, f.len, END, END + 0.12, -0.35, 0.06, 0);
      railing(low, [f.pt(0.2, -0.2), f.pt(f.len - 0.2, -0.2)], END + 0.1, { fill: 'rails', height: 0.9, post: 2.2 });
      if (step.back) { // towards the courtyard the plant rooms stand on the edge: their ribbed metal goes down to the lower roof
        const g = this.across(low, 1, b + 0.012, m.t, t1); // just in front of the white pier beside it
        for (const [q, z] of [[g, step.roof], [this.side(low, -1, b, step.from, t1), step.roof], [this.side(low, -1, this.linkOf(-1)[2], b, m.t), step.top]]) q.M.use(LAYER.RIB, TONE.plant, 0.08).rect(0, q.len, z, this.roof + 0.1, 0).use(LAYER.POWDER, TONE.plantDark).box(0, q.len, this.roof + 0.1, this.roof + 0.24, -0.3, 0.05, 0);
        for (const [s, w] of [[g.len - 11.8, 1], [g.len - 16.2, 1.7]]) g.M.use(LAYER.POWDER, '#e2e4e3').box(s, s + w, step.roof, step.roof + 2.2, 0, 0.06, BACK | BOTTOM);
      }
    }
    outerEnd(C, main, low);
    this.podiums(low);
    roofs(C, this, low);
    this.volumes(main);
  }

  /** White wall between the glazed block and the first bay of a side. */
  beside(P, q, w) {
    const L = this.linkOf(q.side), [a] = q.s;
    if (!L || a - L[2] < 0.15) return;
    const A = q.kind === 'A', from = L[2], f = this.side(P, q.side, from, a, q.t), g = this.side(P, q.side, from, a, q.t), h = A ? 34.1 : Math.max(w.top, this.low && from < this.low.from ? END : 0), out = q.shaft || 0.02;
    f.M.use(LAYER.PANEL, TONE.pier).box(0, f.len, q.shaft ? Z1 : WALL - 0.1, h, -3.2, out, BACK);
    if (f.len > 1.2) fins(f.M.use(LAYER.POWDER, TONE.white), 0, f.len, q.shaft ? Z1 : WALL - 0.1, h - 0.1, out, out + 0.1, { step: 0.62, w: 0.08, ends: true });
    f.M.use(LAYER.POWDER, TONE.slab).box(-0.04, f.len + 0.04, h, h + 0.1, -3.24, out + 0.12, BOTTOM);
    if (!q.shaft && this.hall?.side !== q.side) recess(g, 0, g.len, {});
  }

  podiums(P) {
    const { C, end } = this, [m, p] = [this.sideOf(-1), this.sideOf(1)], e = end.edge;
    for (const q of [m, p]) {
      const sg = q.side, a = this.pods[sg], F = this.side(P, sg, a, e, q.edge), t = q.pre && a < q.pre[1] ? q.pre[2] : q.t;
      podium(C, F, 0, F.len, { seed: this.seed + 3 * sg + 4, glow: this.key[0] === 'E', depth: Math.abs(q.edge - t), plants: Math.min(0.95, Math.abs(q.edge - t) * 0.4), flat: q.flat, ribs: q.ribs, open: q.open, list: q.base?.map(([k, x, y, m]) => [k, Math.max(0, sg > 0 ? x - a : e - y), Math.min(F.len, sg > 0 ? y - a : e - x), Array.isArray(m) ? [m[0], m[1], m[2].map(([u, v, o]) => (sg > 0 ? [u - a, v - a, o] : [e - v, e - u, o])), m[3] && (sg > 0 ? m[3] - a : e - m[3]), q.set] : m && { ...m, back: m.back && (sg > 0 ? m.back.map((x) => x - a) : m.back.map((x) => e - x).reverse()) }]) });
      const back = q.base?.some((b) => b[0] === 'yard') ? q.edge - sg * ((q.set || 0) + 0.3) : t - sg * 2.6, r = this.across(P, -1, a - 0.012, Math.min(back, q.edge), Math.max(back, q.edge)); // short return towards the garden; not through a corridor that is shown
      r.M.use(LAYER.RIB, TONE.rib).rect(0, r.len, 0, LEVEL.podium - 0.08, 0).use(LAYER.POWDER, TONE.slab).box(0, r.len, LEVEL.podium - 0.08, LEVEL.podium, -0.35, 0.06, 0).use(LAYER.STUCCO, TONE.white).box(0, r.len, Z1, LEVEL.podium - 0.08, -0.35, -0.3, FRONT | LEFT | RIGHT | TOP | BOTTOM);
      C.solid(this.key, this.rect(a, e, Math.min(t - sg, q.edge), Math.max(t - sg, q.edge)), 0, LEVEL.podium, { walk: false });
      const b = this.rect(a, e, Math.min(0, q.edge), Math.max(0, q.edge)); C.noTrees.insertBox(...box4(b), { ring: b });
    }
    const F = this.across(P, 1, e, m.edge, p.edge), [, , f0, f1] = end.flights || [0, 0, end.tower[3] + 1.2, end.tower[3] + 4.6];
    podium(C, F, 0, F.len, { seed: this.seed + 9, closed: true, depth: 0, gap: [p.edge - f1, p.edge - f0], list: end.base?.map(([k, a, b, m]) => [k, Math.max(0, p.edge - b), Math.min(F.len, p.edge - a), m]) });
    P.M.use(LAYER.SLABS, TONE.deck).cap(this.rect(end.tower[0] - 6, e - 0.4, m.edge + 0.4, p.edge - 0.4), [], Z1 - 0.004, { ang: Math.atan2(this.uy, this.ux) });
    for (const [tint, ring] of DECK_PAINT[this.key] || []) P.M.use(LAYER.RUBBER, tint).cap(ccw(ring), [], Z1 + 0.012);
    C.solid(this.key, this.rect(end.tower[0], e, m.edge, p.edge), 0, LEVEL.podium, { walk: false });
  }

  /** Simplified volumes for picking, walking, labels and the light in the courts. */
  volumes(main) {
    const { C, key, hub, front, end } = this, [m, p] = [this.sideOf(-1), this.sideOf(1)], f = front.s[1];
    this.ring = this.outline();
    C.walkItems.set(key, C.solid(key, this.ring, 0, Z1));
    C.addFootprint(key, this.ring);
    const { low } = this, split = low ? low.back?.[0] ?? low.from : 0, tp = p.pre ? p.pre[2] : p.t;
    C.solid(key, this.rect(f, split || f + 9, Math.min(front.even[0], front.odd[0]) + 1, Math.max(front.even[1], front.odd[1]) - 1), WALL, END, { walk: false });
    if (split) { C.solid(key, this.rect(f + 8, split, m.t, tp), WALL, END, { walk: false }); if (low.back) C.solid(key, this.rect(split, low.from, low.back[1], tp), WALL, END, { walk: false }); }
    C.solid(key, this.rect(f + 8, Math.min(m.s[1], p.s[1]), m.t, p.t), WALL, main.top, { walk: false });
    if (hub) { const [a, b, t] = hub.rear, g = hub.gap[2]; C.solid(key, this.rect(a, b, Math.min(t, g), Math.max(t, g)), WALL + 5, END, { walk: false }); C.solid(key, this.rect(front.s[0] + 4, hub.pier[1], Math.min(hub.pier[2], 0), Math.max(hub.pier[2], 0)), 0, END, { walk: false }); C.solid(key, this.rect(front.s[0] + 7.2, hub.pier[0] + 0.3, Math.min(hub.pier[2], g), Math.max(hub.pier[2], g)), 0, END, { walk: false }); }
    C.solid(key, this.rect(...end.tower), main.roof, end.top ?? LEVEL.tower, { walk: false });
    C.solid(key, this.rect(end.tower[0], end.tower[1], Math.min(end.tower[2], ...(end.shafts || []).map((q) => q[2])), Math.max(end.tower[3], ...(end.shafts || []).map((q) => q[3]))), Z1, main.top, { walk: false });
    const c = this.pt((this.front.s[0] + end.edge) * 0.5, (m.t + p.t) / 2);
    C.anchors.set(key, { x: c[0], y: c[1], h: 40 });
  }
}

// ------------------------------------------------------------------ glazed blocks between the wings
function link(C, key, [q0, q1, o = {}]) {
  const [a, b] = q0[1] > 0 ? [q0, q1] : [q1, q0], A = C.wings[a[0]], B = C.wings[b[0]], P = C.part(key), M = P.M; // A lies on the -t side
  const a0 = A.pt(a[2], A.bar[1]), a1 = A.pt(a[3], A.bar[1]), b0 = B.pt(b[2], B.bar[-1]), b1 = B.pt(b[3], B.bar[-1]), w = { roof: LEVEL.roof, top: END };
  const [f0, f1] = o.face ? [A.pt(o.face[0], o.face[1]), A.pt(o.face[2], o.face[3])] : [a1, b1], [n0, n1] = o.back || [], tB = o.back && facing(A, B, B.bar[-1]);
  const G = Face.between(P, a0, b0), H = Face.between(P, f1, f0), full = ccw([a0, a1, b1, b0]), ring = o.back ? ccw([a0, A.pt(n0, A.bar[1]), A.pt(n0, o.face[1]), f0, f1, A.pt(n1, o.face[3]), A.pt(n1, tB(n1)), b0]) : full, mid = [(a0[0] + b1[0]) / 2, (a0[1] + b1[1]) / 2];
  // towards the garden: dark glass between white uprights and strong rails, with a door to the terrace of the hub's arm
  const g = G.len, foot = o.door ? 11.15 : WALL + 1.6, n = Math.max(4, Math.round(g / 2.1)), d = g / n;
  G.glass(0, g, foot, END - 0.12, 0, { room: ROOM.CURTAIN, w: 4.4, sh: 5, d: 9, base: 11, tint: '#74878c', seed: 3 });
  fins(G.M.use(LAYER.POWDER, TONE.white), 0, g, foot, END - 0.12, 0, 0.24, { step: d, w: 0.1, ends: true });
  fins(G.M.use(LAYER.POWDER, '#9aa5a9'), d / 2, g - d / 2, foot, END - 0.12, 0, 0.07, { step: d, w: 0.04, ends: true });
  for (const z of [16.3, 21.3, 26]) G.M.use(LAYER.POWDER, TONE.white).box(0, g, z - 0.12, z + 0.12, 0, 0.2, BACK);
  const own = o.lobby || ENTRANCES[key]; // the lobby has its own front, further out (lobby.js, entrances.js)
  G.M.use(LAYER.PANEL, TONE.white).box(0, g, own ? (o.deck ? WALL - 0.3 : o.lobby ? 9.75 : 9.7) : WALL - 0.3, foot, -0.3, 0.06, BACK);
  if (o.door) {
    const x = Math.floor((o.door * g) / d) * d + 0.05, y = x + d - 0.1, m = (x + y) / 2;
    G.glass(x, y, 11.15, 13.55, 0.05, { room: ROOM.LOBBY, w: 5.2, sh: 5, d: 10, base: 11.1, tint: '#b3c1c2', seed: 2 });
    G.M.use(LAYER.POWDER, TONE.white).box(x, y, 13.55, 13.7, 0, 0.3, BACK).box(m - 0.03, m + 0.03, 11.15, 13.55, 0.05, 0.12, BACK | TOP | BOTTOM);
    for (const q of [m - 0.12, m + 0.12]) G.M.use(LAYER.POWDER, '#7d878b').box(q - 0.015, q + 0.015, 11.9, 12.7, 0.1, 0.14, BACK);
    const l = G.pt(m, 1.5); C.lampSpots.push({ x: l[0], y: l[1], h: 14, r: 6, color: '#ffe4bd', power: 0.6 });
  }
  if (ENTRANCES[key]) entrance(C, key, A, B, [a0, b0]);
  if (!own) {
    G.glass(0, g, Z1, WALL - 0.3, -1.6, { room: ROOM.LOBBY, w: 5, sh: 4.4, d: 9, base: Z1, tint: '#a9b8b8', seed: 8 });
    G.M.use(LAYER.PANEL, TONE.white).box(0, g, 4.4, Z1, -2.65, 0.06, BACK);
    G.glass(0, g, 0.05, 4.4, -2.6, { room: ROOM.LOBBY, w: 5, sh: 5, d: 11, base: 0, tint: '#a9b8b8', seed: 4 });
    fins(G.M.use(LAYER.POWDER, TONE.frame), 0, g, 0, 4.4, -2.6, -2.44, { step: 1.5, w: 0.06 });
  }
  if (o.deck) gardenDeck(C, P, key, o.deck, [a0, b0]);
  // towards the court: green glass in a strong white grid
  const h = H.len;
  curtain(H, 0, h, w, { base: o.lobby ? 11.1 : Z1, seed: 6, step: h / Math.max(3, Math.round(h / 1.55)), grid: 0.1, coping: false });
  for (const z of [13.4, 18.4, 23.4, 28.4]) H.M.use(LAYER.POWDER, TONE.slab).box(0, h, z, z + 0.1, -0.3, 0, BACK);
  for (const F of [G, H]) F.M.use(LAYER.POWDER, TONE.slab).box(-0.02, F.len + 0.02, END - 0.12, END + 0.1, -0.45, 0.26, 0);
  for (const F of [G, H]) railing(P, [F.pt(0.1, -0.6), F.pt(F.len - 0.1, -0.6)], LEVEL.roof, { fill: 'rails', height: 1.2, post: 2.2 });
  if (o.back) { // notches on both sides of the glass, with their floor
    for (const f of [A.across(P, 1, n0, A.bar[1], o.face[1]), A.across(P, 1, n1, o.face[3], tB(n1)), A.side(P, -1, n0, o.face[0], o.face[1]), A.side(P, 1, n1, o.face[2], o.face[3])]) {
      f.M.use(LAYER.PANEL, TONE.panel).rect(0, f.len, Z1, END, 0).use(LAYER.POWDER, TONE.slab).box(-0.02, f.len + 0.02, END, END + 0.12, -0.4, 0.06, 0);
      for (const z of [LEVEL.floors[1], LEVEL.floors[2], LEVEL.floors[3]]) f.M.use(LAYER.POWDER, '#b4bcc0').box(0, f.len, z, z + 0.05, 0, 0.02, BACK | LEFT | RIGHT);
    }
    for (const x of [0, h - 0.5]) H.M.use(LAYER.PANEL, TONE.white).box(x, x + 0.5, Z1, END, -0.6, 0.2, BACK | TOP | BOTTOM);
    M.use(LAYER.SLABS, TONE.deck).cap(full, [], Z1 + 0.094);
  }
  const well = o.well && A.rect(...o.well);
  if (well) { // light well with planting
    const lo = LEVEL.roof - 4.4;
    M.use(LAYER.PANEL, TONE.white).walls(well.slice().reverse(), lo, LEVEL.roof + 0.3).use(LAYER.POWDER, TONE.slab).sweep(well, [[0.3, LEVEL.roof], [0.3, LEVEL.roof + 0.45], [-0.02, LEVEL.roof + 0.45], [-0.02, LEVEL.roof + 0.2]], { closed: true });
    M.use(LAYER.SHRUB, '#5d7440').cap(well, [], lo); for (let i = 0; i < 16; i++) C.tufts.push([...A.pt(o.well[0] + 0.5 + M.rand() * 4, o.well[2] + 0.5 + M.rand() * 6.9), lo + 0.1, 0.6 + 0.7 * M.rand(), M.rand() < 0.3 ? 3 : 0]);
  }
  M.use(LAYER.SCREED, TONE.roof).cap(ring, well ? [well] : [], LEVEL.roof + 0.004, { ang: Math.atan2(A.uy, A.ux) });
  C.walkItems.set(key, C.solid(key, ring, 0, END));
  C.addFootprint(key, ring);
  C.anchors.set(key, { x: mid[0], y: mid[1], h: 36 });
}

export function buildWings(C) {
  C.hub = C.buildingById.get(C.featureByKey.get('HUB').osm[0]).c || [-7, -2];
  C.wings = {};
  for (const [key, plan] of Object.entries(WINGS)) C.wings[key] = new Wing(C, key, plan);
  // a podium begins where the end wall of the court beside it meets it
  for (const c of COURTS) if (c.end) { const w = C.wings[c.of], v = C.wings[c.to]; w.pods[1] = c.end[1]; const far = c.end[2] ?? c.end[1]; v.pods[-1] = v.st(w.pt(far, facing(w, v, v.sideOf(-1).edge)(far)))[0]; }
  for (const w of Object.values(C.wings)) w.build();
  for (const [key, q] of Object.entries(LINKS)) if (C.featureByKey.has(key)) link(C, key, q);
  buildCourts(C);
  // the High Bay lies in W1, in W2 and under the court between them: to look into it, all of them are taken away, and the bridge that would end in the air (the other courts stay)
  for (const p of C.parts.values()) if (['W1|', 'W1|court', 'W2|', 'LW1|', 'LW2|'].includes(`${p.key}|${p.slot}`)) { p.cut = true; p.onMeshes = (m) => C.cutaway.push(...m); }
}
