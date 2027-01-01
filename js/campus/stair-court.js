// The two courts that are open to the yard, between W2 and W3 and between E2 and E3: granite level with the yard, a deck in front of the
// glazed block at the level of the podiums with the way underneath it open, and from the deck two stairs with landings that come down
// along the wings between white parapets. One can walk below it and up to it. Plan: data/wing-plan.js (COURTS, `stairs`).
import { Face, LAYER, TONE, ROOM, BACK, LEFT, RIGHT, TOP, BOTTOM, fins } from '../build/facade.js';
import { spline, scatter } from '../build/shape.js';
import { Storeys } from '../build/indoor.js';
import { bbox, pointInRing } from '../geo-utils.js';
import { LEVEL, LINKS } from '../data/wing-plan.js';
import { ccw } from './campus.js';
import { ribbon } from './ground.js';
import { lawn } from './hub.js';

const DECK = LEVEL.first + 0.1, DEPTH = 0.62, RAIL = 0.98, WALL = 0.2, FLIGHTS = 3, STEPS = 12, TREAD = 0.3, RUN = STEPS * TREAD, CLEAR = 2;
const WHITE = '#eceff0', STEP = '#cfcdc8', NOSE = '#8f8f8d', KERB = '#d6d5d0';

export function stairCourt(C, c, w, v, P, far) {
  const { edge, side, beside, heads, posts, beds, walks = [], open = [], box = null, pave: [stone, rim], bands: [tone, wide, slant, at] } = c.stairs, M = P.M;
  const podA = w.sideOf(1).edge, podB = -v.sideOf(-1).edge, inV = (s, off = 0) => v.st(w.pt(s, far(s) - off))[0]; // s of the first wing as s of the second one, beside its podium
  const [f0, ft0, f1, ft1] = LINKS[c.stairs.link][2].face, back = Math.min(f0, f1) - 0.4;
  // either stair in the frame of its own wing: along it, from its podium outwards
  const [A, B] = beside.map(([gap, width], i) => {
    const n0 = gap, n1 = gap + width, pt = i ? (s, n) => v.pt(s, -(podB + n)) : (s, n) => w.pt(s, podA + n), H = i ? heads.map((s) => inV(s, n0 + width / 2)) : heads;
    return { n0, n1, pt, heads: H, from: i ? inV(edge[1], n1) : edge[0], st: i ? (p) => { const [s, t] = v.st(p); return [s, -t - podB]; } : (p) => { const [s, t] = w.st(p); return [s, t - podA]; } };
  });
  const sideB = inV(side), plan = new Storeys(), key = c.key;

  // ---- the ground: granite like that of the yard, crossed by dark bands
  const e0 = rim[0][0], e1 = rim[rim.length - 1][0], ground = ccw([w.pt(back, podA - 0.1), w.pt(e0, podA - 0.1), ...rim.map(([s, t]) => w.pt(s, t)), w.pt(e1, far(e1) + 0.1), w.pt(back, far(back) + 0.1)]), mark = (s, t) => w.pt(s + slant * (t - 20), t);
  const [ax, ay] = mark(50, 20), [bx, by] = mark(50, 40), ang = Math.atan2(by - ay, bx - ax);
  const bays = open.map(({ round }) => ccw(round.filter(Boolean).map(([s, t]) => w.pt(s, Math.min(t, podA - 0.1))))); // where the podium of the first wing stands open the paving goes on under it
  for (const r of [ground, ...bays]) { M.use(LAYER.FLECK, stone).cap(r, [], 0.012, { ang }); C.paved.push({ ring: r, holes: [], b: bbox(r) }); }
  M.use(LAYER.STONE, tone); for (const q of at) { const [s, width] = Array.isArray(q) ? q : [q, wide]; ribbon(M, [mark(s, podA + 0.05), mark(s, far(s) - 0.05)], width, 0.024); }
  const on = ([s, t]) => w.pt(s, t < 0 ? far(s) + t : t); // a negative t counts from the podium of the second wing
  walks.forEach(([layer, tint, width, line], i) => { M.use(LAYER[layer], tint); ribbon(M, line.map(on), width, 0.036 + 0.004 * i); });

  // ---- the deck, with the level beginning of both stairs
  const [a1, b1] = [A.heads[0], B.heads[0]], ring = ccw([w.pt(back, podA), A.pt(A.from, 0), A.pt(A.from, A.n0), A.pt(a1, A.n0), A.pt(a1, A.n1), A.pt(A.from, A.n1), B.pt(B.from, B.n1), B.pt(b1, B.n1), B.pt(b1, B.n0), B.pt(sideB, B.n0), B.pt(sideB, 0), w.pt(back, far(back))]);
  M.use(LAYER.SLABS, TONE.deck).cap(ring, [], DECK, { ang }).use(LAYER.STUCCO, '#e3e5e4').cap(ring, [], DECK - DEPTH, { up: false });
  C.solid(key, ring, DECK - DEPTH, DECK, { walk: false, pick: false });
  plan.floor(ground, 0).floor(ring, DECK); for (const r of bays) plan.floor(r, 0); for (const { raised = [] } of open) for (const [s0, s1, t0, t1, h] of raised) plan.floor([w.pt(s0, t0), w.pt(s1, t0), w.pt(s1, t1), w.pt(s0, t1)], h);

  /** Parapet from a to b, seen from outside to its right, over steps that climb from za to zb. */
  const guard = (a, b, za, zb, { foot = null, ends = 0 } = {}) => {
    const F = Face.between(P, a, b), L = F.len, lo = foot ?? -DEPTH, hi = RAIL, q = foot === null ? [za + lo, zb + lo] : [foot, foot];
    F.M.use(LAYER.PANEL, WHITE).quad([0, q[0], 0], [L, q[1], 0], [L, zb + hi, 0], [0, za + hi, 0]).quad([L, zb - 0.24, -WALL], [0, za - 0.24, -WALL], [0, za + hi, -WALL], [L, zb + hi, -WALL]);
    if (ends & 1) F.M.quad([0, q[0], -WALL], [0, q[0], 0], [0, za + hi, 0], [0, za + hi, -WALL]); if (ends & 2) F.M.quad([L, q[1], 0], [L, q[1], -WALL], [L, zb + hi, -WALL], [L, zb + hi, 0]);
    const o = 0.025, z = [za + hi, zb + hi], top = 0.05; F.M.use(LAYER.POWDER, TONE.slab).quad([0, z[0] + top, o], [L, z[1] + top, o], [L, z[1] + top, -WALL - o], [0, z[0] + top, -WALL - o]).quad([0, z[0], o], [L, z[1], o], [L, z[1] + top, o], [0, z[0] + top, o]).quad([L, z[1], -WALL - o], [0, z[0], -WALL - o], [0, z[0] + top, -WALL - o], [L, z[1] + top, -WALL - o]);
    if (ends & 1) F.M.quad([0, z[0], -WALL - o], [0, z[0], o], [0, z[0] + top, o], [0, z[0] + top, -WALL - o]); if (ends & 2) F.M.quad([L, z[1], o], [L, z[1], -WALL - o], [L, z[1] + top, -WALL - o], [L, z[1] + top, o]);
    plan.block([[F.pt(0, -WALL / 2), F.pt(L, -WALL / 2)], WALL / 2], Math.min(za, zb) - DEPTH, Math.max(za, zb) + RAIL);
  };
  guard(B.pt(B.from, B.n1), A.pt(A.from, A.n1), DECK, DECK); guard(B.pt(sideB, 0), B.pt(sideB, B.n0), DECK, DECK); if (A.n0 > 0.3) guard(A.pt(A.from, A.n0), A.pt(A.from, 0), DECK, DECK);

  // ---- the stairs
  for (const [i, S] of [A, B].entries()) {
    const { n0, n1, pt } = S, drop = DECK / FLIGHTS, prof = [[i ? sideB : S.from, DECK]]; for (const [k, s] of S.heads.entries()) prof.push([s, DECK - k * drop], [s + RUN, DECK - (k + 1) * drop]);
    const foot = prof[prof.length - 1][0], height = (s) => { for (let k = 1; k < prof.length; k++) if (s <= prof[k][0]) { const [a, za] = prof[k - 1], [b, zb] = prof[k]; return za + ((zb - za) * Math.max(0, s - a)) / (b - a); } return 0; };
    // F runs with s of the wing; on the first stair n grows to its right, on the second one to its left
    const F = Face.between(P, pt(0, 0), pt(1, 0)), T = (n) => (i ? -n : n), t0 = Math.min(T(n0), T(n1)), t1 = Math.max(T(n0), T(n1)), rise = drop / STEPS;
    const closed = S.heads[1] + (RUN * (DECK - drop - DEPTH - CLEAR)) / drop; // from here on the space below is too low to pass and stands walled up
    for (let k = 1; k < prof.length; k++) {
      const [a, za] = prof[k - 1], [b, zb] = prof[k], flat = za === zb, m = F.M;
      if (flat && k > 1) m.use(LAYER.SLABS, TONE.deck).quad([a, za, t1], [b, za, t1], [b, za, t0], [a, za, t0]);
      if (!flat) for (let j = 0; j < STEPS; j++) {
        const p = a + j * TREAD, q = p + TREAD, z = za - (j + 1) * rise, u0 = t0 + WALL, u1 = t1 - WALL;
        F.M.use(LAYER.SLABS, STEP).quad([p, z, u1], [q - 0.05, z, u1], [q - 0.05, z, u0], [p, z, u0]).quad([p, z, u1], [p, z, u0], [p, z + rise, u0], [p, z + rise, u1]).use(LAYER.STONE, NOSE).quad([q - 0.05, z, u1], [q, z, u1], [q, z, u0], [q - 0.05, z, u0]);
      }
      if (k > 1) { // underside, as far as one can stand below it
        const e = Math.min(b, closed), ze = za + ((zb - za) * (e - a)) / (b - a); if (e > a) F.M.use(LAYER.STUCCO, '#e3e5e4').quad([a, za - DEPTH, t0], [e, ze - DEPTH, t0], [e, ze - DEPTH, t1], [a, za - DEPTH, t1]);
        C.solid(key, [pt(a, n0), pt(b, n0), pt(b, n1), pt(a, n1)], a >= closed - 1 ? 0 : Math.max(0, zb - DEPTH), Math.max(0.1, (za + zb) / 2), { walk: false, pick: false });
      }
      // parapets on both sides, each written with its outer face to the right of the way; that of the second stair towards the court begins at the edge of the deck
      for (const [p, q] of a < closed && b > closed ? [[a, closed], [closed, b]] : [[a, b]]) {
        const z = (s) => za + ((zb - za) * (s - a)) / (b - a), foot0 = p >= closed - 1e-6 ? 0 : null, last = q === foot, p1 = i && k === 1 ? S.from : p;
        for (const [n, r] of [[n0, p], [n1, p1]]) { const on = (n === n1) !== !!i; if (on) guard(pt(r, n), pt(q, n), z(p), z(q), { foot: foot0, ends: last ? 2 : 0 }); else guard(pt(q, n), pt(r, n), z(q), z(p), { foot: foot0, ends: last ? 1 : 0 }); }
      }
    }
    { const z = height(closed) - DEPTH; F.M.use(LAYER.PANEL, WHITE).quad([closed, 0, t0], [closed, 0, t1], [closed, z, t1], [closed, z, t0]); plan.block([[pt(closed, n0), pt(closed, n1)], 0.05], 0, z); }
    const way = [pt(S.heads[0], n0), pt(foot, n0), pt(foot, n1), pt(S.heads[0], n1)]; plan.floor(way, (x, y) => height(S.st([x, y])[0]), { only: true });
    for (const s of [S.heads[0] - 0.7, S.heads[1] - 0.6]) post(pt(s, (n0 + n1) / 2), height(s) - DEPTH);
    const l = pt(S.heads[1] - 2, (n0 + n1) / 2); C.lampSpots.push({ x: l[0], y: l[1], h: 3, r: 5, color: '#ffe9c8', power: 0.5 });
  }

  /** Square pier under the deck. */
  function post([x, y], h) { M.at(x, y, w.ux, w.uy, 0).use(LAYER.STUCCO, '#e4e5e2').box(-0.24, 0.24, 0, h, -0.24, 0.24, TOP | BOTTOM); plan.block([[x, y], 0.3], 0, h); }
  for (const [s, t] of posts) post(w.pt(s, t), DECK - DEPTH);

  // ---- under the deck: the glazed foot of the block, lamps
  {
    const line = [w.pt(back + 0.2, far(back + 0.2)), w.pt(f1, ft1), w.pt(f0, ft0), w.pt(f0, podA)], h = DECK - DEPTH, head = 3.1;
    for (let k = 1; k < 4; k++) {
      const F = Face.between(P, line[k - 1], line[k]), L = F.len; plan.block([[line[k - 1], line[k]], 0.05], 0, 9);
      if (L < 6) { F.M.use(LAYER.PANEL, TONE.white).rect(0, L, 0, h, 0); continue; }
      const m = L / 2; F.glass(0, L, 0.05, head, 0, { room: ROOM.LOBBY, w: 5, sh: 4.6, d: 9, base: 0, tint: '#a9b8b8', seed: 5 }); F.M.use(LAYER.PANEL, TONE.white).rect(0, L, head, h, 0.06).box(0, L, head - 0.02, head, 0, 0.06, BACK | LEFT | RIGHT | TOP).use(LAYER.CONCRETE, '#c9c8c4').box(0, L, 0, 0.08, 0, 0.1, BACK | LEFT | RIGHT | BOTTOM);
      fins(F.M.use(LAYER.POWDER, TONE.frame), 0, L, 0.08, head, 0, 0.12, { step: 1.5, w: 0.06, ends: true }); F.M.use(LAYER.BRUSHED, '#aab0b2'); for (const x of [m - 0.12, m + 0.12]) F.M.box(x - 0.015, x + 0.015, 0.8, 1.7, 0.12, 0.17, BACK);
      F.M.use(LAYER.POWDER, TONE.frame).box(m - 1, m + 1, 2.3, 2.38, 0, 0.12, BACK | LEFT | RIGHT);
    }
    for (const [s, k] of [[(back + edge[0]) / 2 + 0.6, 0.2], [(back + edge[0]) / 2 + 0.6, 0.5], [(back + edge[0]) / 2 + 0.6, 0.8]]) { const p = w.pt(s, podA + (far(s) - podA) * k); M.use(LAYER.GLOW, '#fff0d8').cyl(p[0], p[1], h - 0.015, h - 0.01, 0.1, 0.1, 14, { top: false, bottom: true }); C.lampSpots.push({ x: p[0], y: p[1], h: h - 0.4, r: 6.5, color: '#ffe9c8', power: 0.7 }); }
  }

  // ---- planting, and what stands in the way of whoever walks
  for (const [kind, o, sharp] of beds) {
    const q = ccw(o.map(on)), r = sharp ? q : spline(q, { closed: true, step: 0.7, straight: 5 }), bed = kind !== 'lawn'; lawn(M, r, bed ? 0.03 : 0.02, { tone: kind === 'shade' ? '#3b4a2b' : bed ? '#4d5c36' : '#66783f', kerb: 0.12, rise: 0.12, edge: KERB });
    for (const [x, y] of scatter(r, bed ? 0.8 : 6, () => M.rand(), { gap: bed ? 0.6 : 1.2, margin: 0.35 })) C.tufts.push([x, y, 0.1, (bed ? 0.5 : 0.3) + 0.35 * M.rand(), M.rand() < 0.25 ? 3 : bed ? 2 : 0]);
  }
  const wall = (...l) => plan.block([l.map(([s, t]) => w.pt(s, t)), 0.05], 0, 9);
  { let s = back; for (const { round: r } of open) { wall([s, podA], r[0]); s = r[r.length - 1][0]; } wall([s, podA], [e0, podA]); wall([back, far(back)], [e1, far(e1)]); }
  for (const { round, leaves = [] } of open) { let l = []; for (const p of [...round, null]) if (p) l.push(p); else { wall(...l); l = []; } for (const q of leaves) plan.block([q.map(([s, t]) => w.pt(s, t)), 0.03], 0, 3); } // doors at the back lead into the wing
  if (box) { // red cabinet of the fire service before the podium of the second wing
    const [s, off] = box, G = Face.between(P, w.pt(s + 0.3, far(s + 0.3)), w.pt(s - 0.3, far(s - 0.3))); G.M.use(LAYER.POWDER, '#b8302a').box(0.05, G.len - 0.05, 0.03, 0.86, off - 0.12, off + 0.12, BOTTOM).use(LAYER.GLOSS, '#8c2420').rect(0.1, G.len - 0.1, 0.2, 0.78, off + 0.124).use(LAYER.POWDER, '#d8d9d5').rect(0.16, G.len - 0.16, 0.5, 0.56, off + 0.128); plan.block([[G.pt(0, off), G.pt(G.len, off)], 0.14], 0, 0.9);
  }
  const all = [ground, ...bays]; (C.doorways ||= []).push(...bays); (C.recesses ||= []).push(...bays);
  C.interiors.push({ key: `court:${key}`, contains: (x, y) => all.some((r) => pointInRing(x, y, r)), floorAt: (x, y, z) => plan.at(x, y, z) });
  const b = bbox(ground); C.noTrees.insertBox(b.minX, b.minY, b.maxX, b.maxY, { ring: ground });
  return { A, B, ground, plan };
}
