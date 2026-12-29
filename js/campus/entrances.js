// Glazed fronts of the entrance lobbies between two wings, set far back under the terrace over the court: glass two storeys high between white uprights,
// the doors in a white frame below a beam, a blue strip across the closed panes beside them. The one of W1 and W2 was filmed and stands in lobby.js, it is
// the model for the others; where they stand was measured (data/wing-plan.js, ENTRANCES).
import { Face, LAYER, ROOM, BACK, LEFT, RIGHT, TOP, BOTTOM } from '../build/facade.js';
import { LOBBY } from '../data/highbay-plan.js';
import { ENTRANCES } from '../data/wing-plan.js';
import { ccw } from './campus.js';

const STEEL = '#eae9e4', DARK = '#48555b', BLUE = '#2a5aa6', G = LOBBY.front;

/** White frame of the lobby doors in the face `F` from d0 to d1: posts and head, narrow panes beside the double door (o0 to o1), a sensor over it. `leaves`: both leaves stand closed in it. */
export function doorFrame(F, [d0, d1], [o0, o1], leaves = false) {
  const M = () => F.M.use(LAYER.POWDER, STEEL), c = (o0 + o1) / 2;
  const leaf = (p, q) => M().box(p, p + 0.09, 0.06, G.leaf, 0, 0.05, BACK | TOP | BOTTOM).box(q - 0.09, q, 0.06, G.leaf, 0, 0.05, BACK | TOP | BOTTOM).box(p + 0.09, q - 0.09, 0.06, 0.15, 0, 0.05, BACK | LEFT | RIGHT).box(p + 0.09, q - 0.09, G.leaf - 0.09, G.leaf, 0, 0.05, BACK | LEFT | RIGHT);
  M().box(d0 - 0.14, d0, 0, G.head + 0.06, 0, 0.24, BACK | BOTTOM).box(d1, d1 + 0.14, 0, G.head + 0.06, 0, 0.24, BACK | BOTTOM).box(d0, d1, G.leaf, G.head + 0.06, 0, 0.24, BACK).box(d0, d1, 0, 0.06, -0.05, 0.2, BACK | BOTTOM);
  for (const [p, q] of [[d0, o0], [o1, d1]]) if (q - p > 0.3) leaf(p, q);
  F.M.use(LAYER.GLOSS, '#d9dad6').box(c - 0.09, c + 0.09, G.head - 0.2, G.head - 0.09, 0.24, 0.32, BACK);
  if (!leaves) return;
  leaf(o0, c); leaf(c, o1); F.M.use(LAYER.STUCCO, DARK).rect(c - 0.004, c + 0.004, 0.06, G.leaf, 0.054);
  for (const s of [c - 0.15, c + 0.15]) F.M.use(LAYER.BRUSHED, '#b9bec0').box(s - 0.014, s + 0.014, 0.85, 1.45, 0.085, 0.113, 0).box(s - 0.01, s + 0.01, 0.92, 0.94, 0.05, 0.085, BACK | TOP | BOTTOM).box(s - 0.01, s + 0.01, 1.36, 1.38, 0.05, 0.085, BACK | TOP | BOTTOM);
}

/** Front of the lobby before the glazed block `key`. A and B are the wings on its -t and +t side, a0 and b0 the corners of its garden face. */
export function entrance(C, key, A, B, [a0, b0]) {
  const E = ENTRANCES[key], P = C.part(key), l = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]), n = [(b0[1] - a0[1]) / l, (a0[0] - b0[0]) / l], out = (p) => (p[0] - a0[0]) * n[0] + (p[1] - a0[1]) * n[1];
  const meet = (w, t, d) => { const p = out(w.pt(0, t)), q = out(w.pt(1, t)); return w.pt((d - p) / (q - p), t); }, ta = A.baseRange()[1], tb = B.baseRange()[0]; // on the glass along the flank of a wing
  const F = Face.between(P, meet(A, ta, E.out[0]), meet(B, tb, E.out[1])), L = F.len, [m0, m1] = E.mid, [d0, d1] = E.doors, open = E.open || [d0 + 0.95, d1 - 0.95], LOW = G.soffit, z0 = 0.05, top = E.top;
  const M = () => F.M.use(LAYER.POWDER, STEEL), up = (s, h0, h1, wide = 0.07, reach = 0.13) => M().box(s - wide / 2, s + wide / 2, h0, h1, 0, reach, BACK | TOP | BOTTOM);
  const row = (p, q, h0, h1, step) => { const k = Math.max(1, Math.round((q - p) / step)); for (let i = 1; i < k; i++) up(p + ((q - p) * i) / k, h0, h1); };
  // ---- the lobby: doors and panes below, a white band before its first floor, glass above
  const lobby = { room: ROOM.LOBBY, w: 5.2, sh: 4.2, d: 14, tint: '#a9bab9' };
  F.glass(m0, m1, z0, LOW, 0, { ...lobby, base: 0, seed: 5, over: 3 }).glass(m0, m1, E.band, top, 0, { ...lobby, base: E.band - 0.1, seed: 9, over: 2 });
  if (d0 - 0.14 - m0 > 0.5) row(m0, d0 - 0.14, 0, LOW, 1.5); if (m1 - d1 - 0.14 > 0.5) row(d1 + 0.14, m1, 0, LOW, 1.5);
  for (let i = 1; i < 3; i++) up(d0 + ((d1 - d0) * i) / 3, G.head, LOW);
  row(m0, m1, E.band, top, (m1 - m0) / 5);
  M().box(m0, m1, LOW, E.band, -0.05, 0.05, BACK).box(0, L, top, top + 0.1, -0.1, 0.16, BACK).box(0, L, 0, z0, -0.05, 0.05, BACK | BOTTOM);
  doorFrame(F, [d0, d1], open, true);
  const beam = E.beam ?? 0.3; M().box(m0, m1, LOW, LOW + beam, 0.14, 0.65, 0); F.M.use(LAYER.STUCCO, '#a9aaa6'); for (let s = m0 + 1.9; s < m1 - 0.5; s += 1.9) F.M.box(s - 0.004, s + 0.004, LOW, LOW + beam, 0.65, 0.653, BACK | TOP | BOTTOM);
  // ---- on both sides tall panes before closed rooms
  for (const [p, q, seed] of [[0, m0, 11], [m1, L, 17]]) {
    if (q - p < 0.25) { M().box(p, q, 0, top, -0.05, 0.05, BACK | TOP | BOTTOM); continue; }
    F.glass(p, q, z0, top, 0, { room: ROOM.CURTAIN, w: 5.2, sh: 4.9, d: 8, base: 0.1, tint: '#7f979b', seed, over: 2 });
    row(p, q, 0, top, 1.5); F.M.use(LAYER.STUCCO, DARK); for (const z of [2.95, 5.7]) F.M.rect(p, q, z - 0.02, z + 0.02, 0.006);
    F.M.use(LAYER.PLASTER, BLUE).rect(p, q, ...G.strip, 0.007);
  }
  for (const s of [m0, m1]) if (!E.posts?.some(([q]) => Math.abs(q - s) < 0.3)) up(s, 0, top, 0.1, 0.18);
  for (const [s, r] of E.posts || []) P.M.use(LAYER.GRC, '#f1f3f2').cyl(...F.pt(s, 0.02), 0, top + 0.1, r, r, 18, { top: false });
  if (E.sill) { const [p, q, h] = E.sill; F.M.use(LAYER.CONCRETE, '#e9e8e3').box(p, q, 0, h, 0.02, 0.32, BACK | BOTTOM); }

  const c = F.pt((open[0] + open[1]) / 2, 1.2); C.lampSpots.push({ x: c[0], y: c[1], h: LOW - 0.05, r: 7, color: '#ffe4bd', power: 0.7 });
  // ---- nobody walks behind it, nothing grows in the way to the doors
  const back = (w, sg, t) => w.pt(w.linkOf(sg)[1] + 0.7, t), ring = ccw([F.pt(-0.05, -0.05), F.pt(L + 0.05, -0.05), back(B, -1, tb + 0.05), back(A, 1, ta - 0.05)]);
  C.walkItems.set(`front:${key}`, C.solid(key, ring, 0, top, { pick: true })); C.addFootprint(key, ring);
  const way = ccw([F.pt(d0 - 1.2, 0), F.pt(d1 + 1.2, 0), F.pt(d1 + 1.2, 9), F.pt(d0 - 1.2, 9)]), box = (k, f) => f(...way.map((p) => p[k])); C.noTrees.insertBox(box(0, Math.min), box(1, Math.min), box(0, Math.max), box(1, Math.max), { ring: way });
}
