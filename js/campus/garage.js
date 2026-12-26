// Garage ramp north of W4 and the low annex in the corner of its podium. Traced plan and measured heights:
// data/yard-plan.js; below the white beams the capture shows nothing, the lower end is assumed.
import { LAYER, BOTTOM, Face } from '../build/facade.js';
import { shift } from '../build/shape.js';
import { ccw } from './campus.js';
import { bbox, pointInRing } from '../geo-utils.js';
import { GARAGE as G, ANNEX, PEN } from '../data/yard-plan.js';

const LEN = Math.hypot(G.b[0] - G.a[0], G.b[1] - G.a[1]), U = [(G.b[0] - G.a[0]) / LEN, (G.b[1] - G.a[1]) / LEN], W = G.w / 2, T = 0.3, DEEP = G.level[G.level.length - 1][1];
const pt = (s, t) => [G.a[0] + U[0] * s + U[1] * t, G.a[1] + U[1] * s - U[0] * t]; // t: to the right on the way down
const box4 = (s0, s1, t0, t1) => ccw([pt(s0, t0), pt(s1, t0), pt(s1, t1), pt(s0, t1)]);
/** Height of the carriageway s metres down the ramp. */
const level = (s) => { const L = G.level; for (let i = 1; i < L.length; i++) if (s <= L[i][0]) { const [a, x] = L[i - 1], [b, y] = L[i]; return x + ((y - x) * Math.max(0, s - a)) / (b - a); } return DEEP; };

/** What the ramp cuts out of the ground: up to the middle of its walls. */
export const RAMP_HOLE = box4(0, LEN + T / 2, -W - T / 2, W + T / 2);
/** Outline of the court with its edge moved outwards beside the ramp, so that the net of the land ends behind the ramp's wall. */
export const besideRamp = (ring) => ring.map((p) => { const s = (p[0] - G.a[0]) * U[0] + (p[1] - G.a[1]) * U[1], t = (p[0] - G.a[0]) * U[1] - (p[1] - G.a[1]) * U[0]; return s > -15 && s < LEN + 9 && Math.abs(t) < 12 ? [p[0] - U[1] * 6.3, p[1] + U[0] * 6.3] : p; });

/** Where the coarse net of the land would reach into the ramp. */
export const underRamp = (x, y) => { const s = (x - G.a[0]) * U[0] + (y - G.a[1]) * U[1], t = (x - G.a[0]) * U[1] - (y - G.a[1]) * U[0]; return s > -9 && s < LEN + 7 && t > -7.4 && t < 9; };

export function buildGarage(C) {
  ramp(C);
  annex(C); pen(C);
}

function ramp(C) {
  const P = C.part('', 'garage'), M = P.M; P.group = 'ground';
  const road = []; for (let s = -0.35; s < LEN; s += 1.4) road.push([...pt(s, 0), level(s)]); road.push([...pt(LEN, 0), level(LEN)]);
  const line = (a, b, t, w, h = 0.012) => { const l = []; for (let s = a; s < b; s += 1.4) l.push([...pt(s, t), level(s)]); l.push([...pt(b, t), level(b)]); M.sweep(l, [[w / 2, h], [-w / 2, h]], { smooth: true }); };
  M.use(LAYER.SCREED, '#77787b').sweep(road, [[W, 0], [-W, 0]], { smooth: true });
  M.use(LAYER.PLAIN, '#e6dcb4'); for (const t of [-W + 0.5, W - 0.5]) line(1, LEN - 3, t, 0.12);
  M.use(LAYER.PLAIN, '#e4ce7c'); line(1, G.beams[0] - 1.5, 0, 0.14);
  // arrows, tilted with the slope
  for (const [s, t, dir] of [[8.8, 1.8, 1], [12.2, -2.1, -1]]) {
    const F = M.use(LAYER.PLAIN, '#e9e9e4').at(...pt(s, t), U[0] * dir, U[1] * dir, 0), h = (q) => level(s + q * dir) + 0.014;
    F.quad([-1.5, h(-1.5), 0.075], [0.5, h(0.5), 0.075], [0.5, h(0.5), -0.075], [-1.5, h(-1.5), -0.075]).quad([0.4, h(0.4), 0.24], [1.5, h(1.5), 0.005], [1.5, h(1.5), -0.005], [0.4, h(0.4), -0.24]);
  }
  const F = () => M.at(G.a[0], G.a[1], U[0], U[1], 0);
  // drain across the mouth, walls with a coping, a round lamp every few metres
  F().use(LAYER.METAL, '#9da1a4').box(-0.3, 0.1, 0, 0.045, -W, W, BOTTOM).use(LAYER.PLAIN, '#3a3c3e').box(-0.2, 0, 0.04, 0.05, -W + 0.1, W - 0.1, BOTTOM);
  for (const q of [-1, 1]) {
    const [a, b] = q < 0 ? [-W - T, -W] : [W, W + T];
    F().use(LAYER.CONCRETE, '#c6c5c0').box(0, LEN + T, DEEP - 0.6, G.wall - 0.09, a, b, BOTTOM).use(LAYER.PLAIN, '#eceae6').box(-0.05, LEN + T + 0.05, G.wall - 0.09, G.wall, a - 0.05, b + 0.05);
    for (let s = 2.4; s < LEN - 1; s += 2.4) { const h = level(s) + 0.55, t = q * W; F().use(LAYER.PLAIN, '#d9d9d5').box(s - 0.1, s + 0.1, h - 0.1, h + 0.1, Math.min(t, t - q * 0.03), Math.max(t, t - q * 0.03)).use(LAYER.GLOW, '#ffe3b0').box(s - 0.07, s + 0.07, h - 0.07, h + 0.07, Math.min(t, t - q * 0.045), Math.max(t, t - q * 0.045)); }
    C.addBlocker(box4(-0.1, LEN + T, a, b), 0, C.walkBlockers, [], { top: G.wall });
  }
  F().use(LAYER.CONCRETE, '#c6c5c0').box(LEN, LEN + T, DEEP - 0.6, G.wall - 0.09, -W, W, BOTTOM).use(LAYER.PLAIN, '#eceae6').box(LEN - 0.05, LEN + T + 0.05, G.wall - 0.09, G.wall, -W, W);
  const E = Face.between(P, pt(LEN, -W), pt(LEN, W));
  E.M.use(LAYER.PLAIN, '#0f1113').rect(0.5, G.w - 0.5, DEEP, DEEP + 2.6, 0.02).use(LAYER.PLAIN, '#d8b04a').box(0.5, G.w - 0.5, DEEP + 2.6, DEEP + 2.85, 0, 0.08);
  C.addBlocker(box4(LEN - 0.3, LEN + T, -W, W), 0, C.walkBlockers, [], { top: G.wall });
  const [s0, gap, n] = G.beams;
  F().use(LAYER.STUCCO, '#eeeeec'); for (let i = 0; i < n; i++) F().box(s0 + i * gap - 0.29, s0 + i * gap + 0.29, -0.42, 0.15, -W, W);
  // walking: down the slope to the dark opening
  const inner = box4(0, LEN, -W, W);
  C.interiors.push({ key: 'garage', contains: (x, y) => pointInRing(x, y, inner), floorAt: (x, y) => level((x - G.a[0]) * U[0] + (y - G.a[1]) * U[1]) });
  const b = bbox(RAMP_HOLE); C.noTrees.insertBox(b.minX, b.minY, b.maxX, b.maxY, { ring: RAMP_HOLE });
  C.paved.push({ ring: RAMP_HOLE, holes: [] });
}

/** The annex: ribbed white walls below a parapet; half of its roof is dark, with vent pipes along the two free sides. */
/** Ribbed walls with a white coping round a sunken roof with cowls. */
function pen(C) {
  const { ring, top, floor, strip, cowls } = PEN, P = C.part('E3', 'pen'), M = P.M, r = ccw(ring), cope = (l, closed) => M.use(LAYER.PLAIN, '#eff0ee').sweep(l, [[0.05, top - 0.12], [0.05, top], [-0.3, top], [-0.3, top - 0.12]], { closed, caps: !closed });
  M.use(LAYER.RIB, '#cfd0ce').walls(r, 0.2, top - 0.1).walls(shift(r, -0.24, { closed: true }).reverse(), floor, top - 0.1).use(LAYER.CONCRETE, '#b5b4b0').walls(r, 0, 0.2); cope(r, true);
  const [a, b] = strip, west = ccw([ring[0], a, b, ring[3]]);
  M.use(LAYER.RIB, '#cfd0ce').walls([b, a], floor, top - 0.1, { closed: false }).use(LAYER.SCREED, '#a9a8a5').cap(west, [], top - 0.14); cope([b, a], false);
  M.use(LAYER.SCREED, '#5c5d5c').cap(r, [], floor);
  for (const [x, y, q, h] of cowls) M.use(LAYER.PLAIN, '#e8eae9', 0.1).cyl(x, y, floor, floor + h * 0.5, q * 0.8, q * 0.8, 20, { top: false }).cyl(x, y, floor + h * 0.45, floor + h * 0.62, q, q, 24, { bottom: true }).cyl(x, y, floor + h * 0.62, floor + h, q, q * 0.3, 24);
  C.solid('E3', r, 0, floor); C.solid('E3', west, 0, top); C.addBlocker(r, 0, C.walkBlockers, [], { top });
}

function annex(C) {
  const { ring, top, dark, vents } = ANNEX, P = C.part('W4', 'annex'), M = P.M, r = ccw(ring), roof = top - 0.32;
  M.use(LAYER.RIB, '#e6e7e8').walls(r, 0.22, top - 0.1).use(LAYER.CONCRETE, '#b5b4b0').walls(r.map((p) => p), 0, 0.22);
  M.use(LAYER.PLAIN, '#f0f0ee').sweep(r, [[0.05, top - 0.1], [0.05, top], [-0.27, top], [-0.27, top - 0.1]], { closed: true }).use(LAYER.STUCCO, '#d9dadb').sweep(r, [[-0.22, top - 0.1], [-0.22, roof]], { closed: true });
  M.use(LAYER.SCREED, '#d3d4d6').cap(r, [], roof).use(LAYER.SCREED, '#8f9092').cap(ccw(dark), [], roof + 0.02);
  const k = [dark[3], dark[2]]; M.use(LAYER.STUCCO, '#c4c7ca').sweep(k, [[0.22, roof], [0.22, roof + 0.2], [-0.22, roof + 0.2], [-0.22, roof]], { caps: true }); // kerb between the two halves
  for (const [x, y] of vents) M.use(LAYER.PLAIN, '#e4e6e7').cyl(x, y, roof, roof + 0.62, 0.075, 0.075, 8).tube([[x - 0.26, y - 0.24, roof + 0.62], [x + 0.26, y + 0.24, roof + 0.62]], 0.085, 8);
  C.solid('W4', r, 0, top);
}
