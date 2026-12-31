// Courts between the academic wings: a terrace on the podium along both façades, raised gardens with pale kerbs, winding
// walks and timber strips, a planted terrace one storey up beside the glazed blocks, and the white open bridges that cross
// them. The two courts that are open to the yard have their own module (stair-court.js). Plan: data/wing-plan.js (COURTS, COURT_BRIDGES).
import * as THREE from 'three';
import { Face, LAYER, TONE, ROOM, BACK, LEFT, RIGHT, TOP, BOTTOM, fins, railing } from '../build/facade.js';
import { spline, scatter } from '../build/shape.js';
import { LEVEL, COURTS, COURT_BRIDGES } from '../data/wing-plan.js';
import { lawn } from './hub.js';
import { podium } from './wing-bays.js';
import { stairCourt } from './stair-court.js';
import { ccw } from './campus.js';
import { shrubs } from './site.js';

const DENSE = new THREE.Color('#3f5a2c'), Z = LEVEL.first, UP = 11.4, PALE = '#ded8cd', PAVE = '#c6c5c0', KERB = '#e4e4e0', BANK = '#c2c1bd';

/** A line parallel to wing `v` (its t) as a function t(s) in the frame of wing `w`. */
export const facing = (w, v, t) => { const a = w.st(v.pt(20, t)), b = w.st(v.pt(100, t)), k = (b[1] - a[1]) / (b[0] - a[0]); return (s) => a[1] + k * (s - a[0]); };

export function buildCourts(C) {
  for (const c of COURTS) court(C, c);
  for (const b of COURT_BRIDGES) bridge(C, b);
}

function court(C, c) {
  const w = C.wings[c.of], v = C.wings[c.to], P = C.part(c.key, 'court'), M = P.M, G = w.plan(P), ang = Math.atan2(w.uy, w.ux);
  const A = w.bar[1], far = facing(w, v, v.bar[-1]), edgeA = w.sideOf(1).edge, edgeB = facing(w, v, v.sideOf(-1).edge);
  const s0 = w.linkOf(1)[2], s0v = w.st(v.pt(v.linkOf(-1)[2], v.bar[-1]))[0]; // court face of the glazed block
  const map = (r) => ccw(r.map(([s, t]) => w.pt(s, t))), smooth = (r) => (c.sharp ? map(r) : spline(map(r), { closed: true, step: 0.8, straight: 1e9 }));
  /** Greenery and small trees standing on a surface at height h. */
  const plants = (r, h, gap = 9) => { for (const [x, y] of scatter(r, gap, () => M.rand(), { gap: 1.5, margin: 0.5 })) C.tufts.push([x, y, h + 0.08, 0.4 + 0.55 * M.rand(), M.rand() < 0.35 ? 3 : 0, c.hall]); };
  const lines = (list, h) => { for (const { w: wd, line } of list || []) {
    const l = spline(line.map(([s, t]) => w.pt(s, t)), { step: 0.7, straight: 1e9 });
    if (wd > 2) M.use(LAYER.CONCRETE, KERB).sweep(l, [[wd / 2 + 0.16, h - 0.02], [wd / 2 + 0.16, h + 0.1], [-wd / 2 - 0.16, h + 0.1], [-wd / 2 - 0.16, h - 0.02]], { smooth: true, caps: true });
    M.use(LAYER.STUCCO, PALE).sweep(l, [[wd / 2, h + 0.115], [-wd / 2, h + 0.115]], { smooth: true });
  } };
  for (const [s, t, h, r, on] of c.trees || []) C.deckTrees.push([...w.pt(s, t), h, r, r / h > 0.46 ? 'round' : 'dense', on ?? null, null, c.hall]);

  if (c.stairs) { stairCourt(C, c, w, v, P, edgeB); for (const l of c.lawns || []) { const q = smooth(l); lawn(M, q, 0.03, { tone: '#6d8546', kerb: 0.14, rise: 0.12, edge: KERB }); plants(q, 0.1, 8); } return; }

  const [, e1, e2 = e1] = c.end, rim = (t) => e1 + ((e2 - e1) * (t - edgeA)) / (edgeB(e2) - edgeA), d0 = c.hall ? c.upper[1] - 0.1 : s0; // rim: s of the outer edge, which may run aslant
  const ring = map([[d0, A - 2.5], [rim(A - 2.5) - 0.3, A - 2.5], [rim(far(e2) + 2.5) - 0.3, far(e2) + 2.5], [c.hall ? d0 : s0v, far(c.hall ? d0 : s0v) + 2.5]]);
  M.use(LAYER.SLABS, TONE.deck).cap(ring, [], Z - 0.006, { ang });
  const body = C.solid(c.key, map([[s0, A - 1], [rim(A - 1), A - 1], [rim(far(e2) + 1), far(e2) + 1], [s0v, far(s0v) + 1]]), 0, Z, { pick: false });
  if (c.hall) C.walkItems.set('court', body);

  // raised gardens
  for (const d of c.decks) {
    const [a, b, b2 = b] = d.s, r = map([[a, A + d.in[0]], [b, A + d.in[0]], [b2, far(b2) - d.in[1]], [a, far(a) - d.in[1]]]), h = d.h;
    M.use(LAYER.PANEL, KERB).sweep(r, [[0, Z], [0, h + 0.24]], { closed: true }).use(LAYER.POWDER, TONE.slab).sweep(r, [[0, h + 0.24], [0.04, h + 0.24], [0.04, h + 0.34], [-0.34, h + 0.34], [-0.34, h]], { closed: true });
    if (d.turf) { M.use(LAYER.GRASS, '#6f8544').cap(r, [], h + 0.08, { ang }); plants(r, h, 15); } else M.use(c.traced ? LAYER.POUR : LAYER.SLABS, c.traced ? BANK : PAVE).cap(r, [], h, { ang: ang + 0.4 });
    if (h > Z + 1.4) railing(P, [...r, r[0]], h + 0.34, { t: -0.17, height: 0.9, post: 2, fill: 'bars' });
    C.solid(c.key, r, Z, h, { walk: false, pick: false });
    const own = (pts) => pts.some(([s]) => s >= a && s <= b);
    for (const l of (c.lawns || []).filter(own)) { const q = smooth(l); lawn(M, q, h, { tone: c.dense ? '#46582f' : '#6d8546', kerb: 0.12, rise: 0.12, edge: KERB }); if (c.dense) for (const [x, y] of scatter(q, 0.7, () => M.rand(), { gap: 0.7, margin: 0.3 })) C.tufts.push([x, y, h + 0.06, 0.6 + 0.4 * M.rand(), 2, c.hall, 0.7 + 0.5 * M.rand(), DENSE]); else plants(q, h + 0.1, 5); }
    for (const [kind, tint, l] of (c.plots || []).filter((q) => own(q[2]))) { // parts of the lawn with a growth of their own
      const t = new THREE.Color(tint), q = map(l), high = h + 0.08;
      if (kind === 'lawn') M.use(LAYER.GRASS, tint).cap(spline(q, { closed: true, step: 0.8, straight: 1e9 }), [], high + 0.012);
      else if (kind === 'grass') { shrubs(C, M, q, 0.16, t, () => M.rand(), 0.5, t, high); for (const [x, y] of scatter(q, 0.45, () => M.rand(), { gap: 0.5, margin: 0.2 })) { const k = 0.8 + 0.6 * M.rand(); C.tufts.push([x, y, high, 0.4 * k, 3, c.hall, 0.45 * k, M.rand() < 0.7 ? t : null]); } } else shrubs(C, M, q, kind === 'hedge' ? 0.8 : 0.5, t, () => M.rand(), 0.7, t, high);
    }
    for (const l of (c.patches || []).filter(own)) M.use(LAYER.PAVERS, '#b39aa0').cap(smooth(l), [], h + 0.112);
    lines((c.paths || []).filter((p) => own(p.line)), h);
  }
  if (c.traced) { // read off the registered top view, each part on the level it lies on
    const { floors, beds, rings, lantern, balls, bushes } = c.traced, level = ([x, y]) => { const s = w.st([x, y])[0]; return s < c.upper[1] ? UP : (c.decks.find((d) => s < d.s[1]) || c.decks[1]).h; };
    const line = (r, closed) => spline(closed ? ccw(r) : r, { closed, step: 0.6, straight: 3 });
    for (const r of floors) { const h = level(r[0]), l = line(r, true); M.use(LAYER.STUCCO, '#efe8dc').cap(l, [], h + 0.09).use(LAYER.CONCRETE, KERB).sweep(l, [[0.14, h - 0.02], [0.14, h + 0.1], [0, h + 0.1], [0, h + 0.05]], { closed: true, smooth: true }); }
    for (const [tint, r] of beds) { const h = level(r[0]), l = line(r, true); lawn(M, l, h, { tone: tint, kerb: 0.12, rise: 0.12, edge: KERB }); plants(l, h + 0.1, 6); }
    for (const r of rings) { const h = level(r[3]); M.use(LAYER.CONCRETE, '#eeeeea').sweep(line(r, false), [[0.1, h], [0.1, h + 0.34], [-0.1, h + 0.34], [-0.1, h]], { smooth: true, caps: true }); }
    { const [x, y, l, d, u, deg] = lantern, h = level([x, y]), a = (deg * Math.PI) / 180; M.at(x, y, Math.cos(a), Math.sin(a), h).use(LAYER.POWDER, '#dcdcd6').box(-l / 2 - 0.1, l / 2 + 0.1, 0, 0.3, -d / 2 - 0.1, d / 2 + 0.1, BOTTOM).use(LAYER.STUCCO, '#f4f6f5').box(-l / 2, l / 2, 0.3, u, -d / 2, d / 2, BOTTOM); }
    for (const [x, y, h, r, tint] of balls) C.deckTrees.push([x, y, h, r, 'dense', level([x, y]) + 0.1, new THREE.Color(tint)]);
    for (const [x, y, r, tint] of bushes) C.tufts.push([x, y, level([x, y]) + 0.1, r, 2, false, r * 1.15, new THREE.Color(tint)]);
  }
  if (c.strip) { // dark timber steps between the two levels
    const [a, b] = c.strip, h0 = c.decks[0].h, h1 = c.decks[1].h, n = 5, t0 = A + 1.6, t1 = far(a) - 1;
    for (let i = 0; i < n; i++) G.M.use(LAYER.TIMBER, i % 2 ? '#6a5650' : '#74605a').box(a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, Z, h0 + 0.1 + ((h1 - h0) * i) / (n - 1), t0, t1, BOTTOM);
  }

  // terrace beside the glazed block
  {
    const [, u] = c.upper, r = map([[s0, A - 1.4], [u, A - 1.4], [u, far(u) + 1.4], [s0v, far(s0v) + 1.4]]), f = w.across(P, 1, u, A, far(u)), L = f.len, back = 2.6;
    M.use(c.traced ? LAYER.POUR : LAYER.SLABS, c.traced ? BANK : PAVE).cap(r, [], UP, { ang }).use(LAYER.POWDER, '#dfe1e0').cap(r, [], UP - 1.3, { up: false });
    f.M.use(LAYER.PANEL, TONE.white).rect(0, L, UP - 1.3, UP - 0.1, 0);
    f.M.use(LAYER.POWDER, TONE.slab).box(0, L, UP - 0.1, UP + 0.12, -0.3, 0.05, 0);
    railing(P, [f.pt(0.1, -0.1), f.pt(L - 0.1, -0.1)], UP + 0.12, { height: 1.1, post: 1.8, fill: 'bars' });
    if (c.hall) { f.M.use(LAYER.PANEL, TONE.white).rect(0, L, Z, UP - 1.3, -0.35).use(LAYER.POWDER, TONE.slab).box(0, L, UP - 1.34, UP - 1.3, -0.35, 0, BACK | TOP); fins(f.M.use(LAYER.POWDER, TONE.frame), 0, L, Z, UP - 1.3, -0.35, -0.3, { step: 2.4, w: 0.05 }); } else {
      f.glass(0, L, Z, UP - 1.3, -back, { room: ROOM.LOBBY, w: 5, sh: 4.8, d: 10, base: Z, tint: '#a3b1b0', seed: 7 });
      fins(f.M.use(LAYER.POWDER, TONE.frame), 0, L, Z, UP - 1.3, -back, -back + 0.16, { step: 1.45, w: 0.06 });
      for (let s = 2.4; s < L - 1; s += 6.5) M.use(LAYER.STUCCO, TONE.pier).cyl(...f.pt(s, -0.7), Z, UP - 1.3, 0.28, 0.28, 14, { top: false });
    }
    for (const l of c.top || []) { const q = smooth(l); lawn(M, q, UP, { tone: '#71884a', kerb: 0.14, rise: 0.25, edge: KERB }); plants(q, UP + 0.25, 7); }
    C.solid(c.key, r, Z, UP, { walk: false, pick: false });
  }

  // wall at the street: the same planted band and openings as the podiums
  const F = Face.between(P, w.pt(e2, edgeB(e2)), w.pt(e1, edgeA)), un = c.under, d = (t) => ((edgeB(e2) - t) * F.len) / (edgeB(e2) - edgeA), set = w.sideOf(1).set || 0; // set: how far the wall that meets it there stands back
  if (un?.back) for (const [a, b] of [[w.pt(rim(edgeA) - 1, edgeA - set - 0.01), w.pt(rim(edgeA) + 0.01, edgeA - set - 0.01)], [w.pt(e2 + 0.01, edgeB(e2) + 0.01), w.pt(e2 - 1, edgeB(e2 - 1) + 0.01)]]) Face.between(P, a, b).M.use(LAYER.STUCCO, '#e4e2dd').rect(0, 1.01, 0, un.open, 0);
  podium(C, F, 0, F.len, { seed: w.seed + 21, depth: 0, glow: c.of[0] === 'E', flat: un?.flat, ribs: un?.ribs, open: un?.open, list: un ? [['set', 0, d(un.t[1]), un.back], ['under', d(un.t[1]), d(un.t[0]), un.posts.map(d), un.rim], ['set', d(un.t[0]), F.len + set, un.back]] : c.gates?.map(([p, q]) => ['garage', p * F.len, q * F.len]) });
}

/** Planted terrace on the garden side of a glazed block, open underneath: white edge with a glass rail, paving, shrubs towards the block. */
export function gardenDeck(C, P, key, [p, q], [a, b]) {
  const M = P.M, h = 10.45, r = ccw([p, q, b, a]), F = Face.between(P, p, q), L = F.len, mix = (u, v, f) => [u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f], bed = ccw([mix(p, a, 0.44), mix(q, b, 0.44), mix(q, b, 0.97), mix(p, a, 0.97)]);
  M.use(LAYER.SLABS, '#a3a2a4').cap(r, [], h, { ang: Math.atan2(q[1] - p[1], q[0] - p[0]) }).use(LAYER.POWDER, '#dfe1e0').cap(r, [], 9.5, { up: false });
  F.M.use(LAYER.PANEL, TONE.white).box(0, L, 9.4, h + 0.25, -0.3, 0, LEFT | RIGHT | TOP).use(LAYER.POWDER, TONE.slab).box(0, L, h + 0.25, h + 0.36, -0.36, 0.05, 0);
  railing(P, [F.pt(0.1, -0.15), F.pt(L - 0.1, -0.15)], h + 0.36, { height: 0.75, post: 1.8, fill: 'bars' });
  lawn(M, bed, h, { tone: '#4d6038', kerb: 0.14, rise: 0.2, edge: KERB });
  for (const [x, y] of scatter(bed, 1.7, () => M.rand(), { gap: 0.9, margin: 0.6 })) C.tufts.push([x, y, h + 0.15, 0.75 + 0.45 * M.rand(), M.rand() < 0.2 ? 3 : 2, false, 1.2 + 0.7 * M.rand(), new THREE.Color('#3a5030')]);
  C.solid(key, r, 9.5, h, { walk: false, pick: false });
}

/** Open white bridge at the second upper floor: solid parapets with a handrail. */
function bridge(C, b) {
  const w = C.wings[b.of], P = C.part(b.key), [p, q] = b.line.map(([s, t]) => w.pt(s, t)), l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  const F = Face.between(P, [p[0] - d[0] * 1.6, p[1] - d[1] * 1.6], [q[0] + d[0] * 1.6, q[1] + d[1] * 1.6]), L = F.len, h = b.w / 2, D = 16;
  F.M.use(LAYER.SLABS, '#c9cac8').box(0, L, D - 0.05, D, -h + 0.22, h - 0.22, BOTTOM | LEFT | RIGHT | BACK);
  F.M.use(LAYER.POWDER, '#dfe2e2').box(0, L, D - 0.86, D - 0.8, -h, h, TOP | LEFT | RIGHT);
  for (const g of [-1, 1]) {
    const t0 = Math.min(g * h, g * (h - 0.24)), t1 = Math.max(g * h, g * (h - 0.24));
    F.M.use(LAYER.PANEL, TONE.white).box(0, L, D - 0.86, D + 1.22, t0, t1, LEFT | RIGHT | BOTTOM | TOP);
    F.M.use(LAYER.POWDER, TONE.slab).box(0, L, D + 1.22, D + 1.32, t0 - 0.05, t1 + 0.05, LEFT | RIGHT);
    railing(P, [F.pt(0.1, g * (h - 0.12)), F.pt(L - 0.1, g * (h - 0.12))], D + 1.32, { height: 0.3, post: 2.2, fill: 'rails' });
  }
  C.solid(b.key, ccw([F.pt(1, h), F.pt(L - 1, h), F.pt(L - 1, -h), F.pt(1, -h)]), D - 0.9, D + 1.3, { walk: false });
}
