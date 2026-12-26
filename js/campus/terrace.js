// Where the deck in the bend of the river and the curved steps behind it lie below the land, and how the bank comes down
// to them. On its own, because the ground, the bank and the deck itself all need it. Plan: data/bend-plan.js.
import { spline, resample, blend, shift } from '../build/shape.js';
import { bbox, pointInRing, distToSegment } from '../geo-utils.js';
import { DECK } from '../data/bend-plan.js';

const N = 40, curve = (l) => resample(spline(l, { step: 0.4, straight: 1e9 }), N), { level: LOW, steps: STEPS } = DECK;
/** Inner edge of the deck and upper edge of the steps, N + 1 points each from west to east. */
export const FOOT = curve(DECK.inner), HEAD = curve(DECK.top), RIM = spline(DECK.outer, { step: 0.8, straight: 1e9 });
/** Front edge of step k (0 at the deck, STEPS at the path) and level of its tread. */
export const front = (k) => blend(FOOT, HEAD, k / STEPS), tread = (k) => LOW - (LOW / STEPS) * (k + 1);
/** Outline of deck and steps, clockwise from the west end of the deck: map point and level of the land beside it. */
const EDGE = [...RIM.map((p) => [...p, LOW - 0.17]), ...blend(FOOT, HEAD, 0).slice(-1).map((p) => [...p, LOW - 0.12]), [...HEAD[N], -0.04], ...HEAD.slice(0, N).reverse().map((p) => [...p, -0.04]), [...FOOT[0], LOW - 0.12]];
export const TERRACE = EDGE.map(([x, y]) => [x, y]).reverse(), BOX = bbox(TERRACE);
const REACH = 3.4, SLOPE = 0.52; // how far from the steps the land is lower, metre by metre

/** Level of deck or step at a place, null beside them. */
export function terraceFloor(x, y) {
  if (x < BOX.minX || x > BOX.maxX || y < BOX.minY || y > BOX.maxY || !pointInRing(x, y, TERRACE)) return null;
  for (let i = 0; i < N; i++) {
    const [a, b, c, d] = [FOOT[i], FOOT[i + 1], HEAD[i + 1], HEAD[i]];
    if (!pointInRing(x, y, [a, b, c, d])) continue;
    const p = distToSegment(x, y, ...a, ...b), q = distToSegment(x, y, ...c, ...d);
    return tread(Math.min(STEPS - 1, Math.floor((p / (p + q || 1)) * STEPS)));
  }
  return LOW;
}

/** Height `h` of the land, brought down towards the deck and the ends of the steps. */
export function dip(x, y, h) {
  if (x < BOX.minX - REACH || x > BOX.maxX + REACH || y < BOX.minY - REACH || y > BOX.maxY + REACH) return h;
  let best = [REACH, 0];
  for (let i = 0; i < EDGE.length; i++) {
    const a = EDGE[i], b = EDGE[(i + 1) % EDGE.length], d = distToSegment(x, y, a[0], a[1], b[0], b[1]);
    if (d >= best[0]) continue;
    const dx = b[0] - a[0], dy = b[1] - a[1], f = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    best = [d, a[2] + (b[2] - a[2]) * f];
  }
  return Math.min(h, best[0] < REACH ? best[1] + SLOPE * Math.max(0, best[0] - 0.25) : h);
}

/**
 * Round the deck the bank and the land behind it are one fine net. Of the river's outline: the rest, along which the bank
 * is drawn as usual; the outline of the net; the hole of the river in the coarse net of the land, wider here.
 */
export function bendNet(ring, hole, width) {
  const near = (l, p) => l.reduce((m, q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1], n = ring.length;
  const run = (l, i, j) => { const out = []; for (let k = i; ; k = (k + 1) % l.length) { out.push(l[k]); if (k === j) return out; } };
  const side = (p, q, at, d) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [at[0] + ((q[1] - p[1]) / l) * d, at[1] - ((q[0] - p[0]) / l) * d]; };
  const a = near(ring, [219.5, 402.6]), b = near(ring, [266.5, 405.3]), A = (d) => side(ring[(a + n - 1) % n], ring[a], ring[a], d), B = (d) => side(ring[b], ring[(b + 1) % n], ring[b], d), D = [0.7, 2.6, 4.9, width];
  const south = Math.min(A(width)[1], B(width)[1]) - 9, w = A(width)[0], e = B(width)[0];
  return {
    rest: run(ring, b, a), outline: [...D.map(A).reverse(), ...shift(run(ring, a, b), 0.7).slice(1, -1), ...D.map(B), [e + 1.5, south], [w - 1.5, south]].reverse(),
    hole: [...run(hole, near(hole, B(width - 0.5)), near(hole, A(width - 0.5))), [w + 2.5, south + 4.5], [e - 3, south + 4.5]],
  };
}
