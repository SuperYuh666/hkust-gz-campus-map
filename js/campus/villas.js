// The two rows of villas beside the staff housing: an upper floor that stands out over the entrance, blank side walls, deep
// glazed fronts to the garden, and the gardens themselves. Outlines are traced (data/villa-plan.js); how the windows and
// panels are divided is read off two oblique views of the capture.
import * as THREE from 'three';
import { LAYER, ROOM, BACK, TOP, BOTTOM, Face, parapet, along } from '../build/facade.js';
import { spline, scatter } from '../build/shape.js';
import { ccw } from './campus.js';
import { boulder } from './site.js';
import { INK, RUST } from './faculty-fronts.js';
import { offsetRing, bbox } from '../geo-utils.js';
import { VILLAS, DRIVES, FLOORS, BENCHES, SLATS, WALLS, FENCES, HEDGES, STEPS, PARASOL, SHRUBS, GROVE, TREES, STONES } from '../data/villa-plan.js';

const H = 7.6, F2 = 3.7, WALL = '#cdc6c0', FRAME = '#cbc1ba', D2R = Math.PI / 180;

function house(P, [[nw, ne, se, sw], roof], i) {
  const M = P.M, ring = ccw([nw, sw, se, ne]), N = Face.between(P, ne, nw), S = Face.between(P, sw, se), L = N.len, K = S.len;
  // side walls between both fronts; on the street side the ground floor lies further back
  for (const [a, b, s0, s1] of [[nw, sw, 0, 2.4], [se, ne, 2.4, 0]]) { const F = Face.between(P, a, b); F.M.use(LAYER.STUCCO, WALL, 0.06).box(0, F.len, F2 - 0.1, H, -0.32, 0, 0).box(s0, F.len - s1, 0, F2 - 0.1, -0.32, 0, BOTTOM); F.M.use(LAYER.PLAIN, '#8d8b86').rect(0.4, F.len - 0.4, F2 - 0.02, F2 + 0.02, 0.006); }
  // garden side: a wide opening on each floor, sliding panels in front of the upper one
  N.glass(0.3, L - 0.3, 0.1, 3.1, -1.7, { room: ROOM.LOBBY, w: 5, sh: 3.4, base: 0, d: 7, tint: '#848e92', seed: i }).glass(0.3, L - 0.3, F2 + 0.1, H - 0.5, -1.2, { room: ROOM.DORM, w: L / 3, sh: H - 0.4 - F2, base: F2, d: 6, tint: '#7e888c', seed: i + 3 });
  N.M.use(LAYER.STUCCO, FRAME).box(-0.02, L + 0.02, 3.1, F2 + 0.42, -1.8, 0.1, BACK).box(-0.02, L + 0.02, H - 0.5, H, -1.6, 0.1, BACK).box(-0.02, 0.4, F2 + 0.42, H - 0.5, -1.3, 0.1, BACK | TOP | BOTTOM).box(L - 0.4, L + 0.02, F2 + 0.42, H - 0.5, -1.3, 0.1, BACK | TOP | BOTTOM);
  N.M.use(LAYER.STUCCO, '#a29f9c').box(L * 0.62, L - 0.3, 0, 3.1, -1.7, -1.4, BACK | TOP | BOTTOM).use(LAYER.PLAIN, INK);
  for (let k = 0; k <= 6; k++) { const s = 0.4 + ((L - 0.8) * k) / 6; N.M.box(s - 0.03, s + 0.03, 0.1, 3.1, -1.7, -1.6, BACK | TOP | BOTTOM).box(s - 0.03, s + 0.03, F2 + 0.1, H - 0.5, -1.2, -1.12, BACK | TOP | BOTTOM); }
  N.M.use(LAYER.STUCCO, RUST, 0.06).box(L * 0.18, L * 0.42, F2 + 0.42, H - 0.5, -1.2, -1, BACK | TOP | BOTTOM).box(L * 0.6, L * 0.86, F2 + 0.42, H - 0.5, -1.2, -1, BACK | TOP | BOTTOM);
  // street side: the upper floor stands out as a box with rust panels between tall windows, the entrance lies in its shade
  S.M.use(LAYER.STUCCO, FRAME).box(-0.02, K + 0.02, F2 - 0.1, F2 + 0.42, -1.6, 0.12, BACK).box(-0.02, K + 0.02, H - 0.5, H, -1.6, 0.12, BACK).box(-0.02, 0.4, F2 + 0.42, H - 0.5, -1.2, 0.12, BACK | TOP | BOTTOM).box(K - 0.4, K + 0.02, F2 + 0.42, H - 0.5, -1.2, 0.12, BACK | TOP | BOTTOM);
  S.glass(0.4, K - 0.4, F2 + 0.42, H - 0.5, -1.05, { room: ROOM.DORM, w: 2.7, sh: 3.4, base: F2, d: 5, tint: '#7e888c', seed: i });
  const wide = K - 0.8, order = i % 2 ? [['w', 0.2], ['r', 0.17], ['w', 0.12], ['r', 0.26], ['w', 0.1], ['r', 0.15]] : [['r', 0.12], ['w', 0.17], ['r', 0.3], ['w', 0.13], ['r', 0.18], ['w', 0.1]];
  let q = 0.4;
  for (const [kind, f] of order) { const e = q + wide * f; if (kind === 'r') S.M.use(LAYER.STUCCO, RUST, 0.06).box(q, e, F2 + 0.42, H - 0.5, -1.05, -0.86, BACK | TOP | BOTTOM); else S.M.use(LAYER.PLAIN, INK).box((q + e) / 2 - 0.03, (q + e) / 2 + 0.03, F2 + 0.42, H - 0.5, -1.05, -0.97, BACK | TOP | BOTTOM); q = e; }
  S.M.use(LAYER.STUCCO, '#6b6e70', 0.05).rect(0.3, K - 0.3, 0, F2 - 0.1, -2.5).use(LAYER.STUCCO, '#8b8884').box(0.3, K - 0.3, F2 - 0.34, F2 - 0.1, -2.6, 0.05, BACK | TOP);
  S.M.use(LAYER.TIMBER, '#5f4a3e').rect(K * 0.6, K * 0.6 + 1.2, 0.05, 2.5, -2.45); S.glass(0.8, K * 0.36, 0.1, 2.7, -2.45, { room: ROOM.LOBBY, w: 3, sh: 3.2, base: 0, d: 5, tint: '#6d787c' }).glass(K * 0.76, K - 0.7, 0.1, 2.6, -2.45, { room: ROOM.LOBBY, w: 3, sh: 3.2, base: 0, d: 5, tint: '#6d787c' });
  // roof with shallow basins behind the edges towards garden and street, each divided by a low wall
  M.use(LAYER.SCREED, roof).cap(offsetRing(ring, -0.1, 2), [], H - 0.18); parapet(M, ring, H - 0.18, H + 0.22, { w: 0.24, color: '#c3c1bf' });
  for (const [F, s0, s1, t] of [[N, 0.2, L * 0.62, 2.7], [N, L * 0.62, L - 0.2, 2.2], [S, 0.2, K * 0.42, 2.1], [S, K * 0.42, K - 0.2, 1.7]]) F.M.use(LAYER.SCREED, '#a3a4a6').box(s0, s1, H - 0.2, H - 0.14, -t, -0.22, BOTTOM).use(LAYER.STUCCO, '#c6c5c4').box(s0, s1, H - 0.2, H + 0.16, -t - 0.2, -t, BOTTOM).box(s1 - 0.1, s1 + 0.1, H - 0.2, H + 0.16, -t, -0.2, BOTTOM);
  return ring;
}

const LEAF = { green: '#5f7c37', lime: '#a9b04a', dark: '#4d3532', cane: '#8faa45', deep: '#6f8f35', light: '#8d9c40' }; for (const k in LEAF) LEAF[k] = new THREE.Color(LEAF[k]);

function gardens(C) {
  const P = C.part('', 'villa-gardens'), M = P.M, r = () => M.rand(); P.group = 'ground';
  const flat = { planks: LAYER.TIMBER, pavers: LAYER.PAVERS, plain: LAYER.POUR };
  for (const [kind, tint, line, deg] of FLOORS) {
    const ring = ccw(line), z = kind === 'planks' ? 0.16 : 0.085;
    M.use(flat[kind], tint).cap(ring, [], z, deg === undefined ? {} : { ang: deg * D2R }).use(LAYER.PLAIN, kind === 'planks' ? '#6d5f60' : '#a19d98').walls(ring, -0.08, z);
    C.paved.push({ ring, holes: [] });
  }
  for (const line of BENCHES) M.use(LAYER.STUCCO, '#dedcd8', 0.03).sweep(spline(line, { step: 0.4 }), [[0.36, 0.05], [0.36, 0.5], [-0.36, 0.5], [-0.36, 0.05]], { caps: true });
  for (const [[a, b, c, d], n] of SLATS) {
    const F = Face.between(P, a, b), deep = Math.hypot(d[0] - a[0], d[1] - a[1]), wide = F.len, side = F.ux * (d[1] - a[1]) - F.uy * (d[0] - a[0]) > 0 ? -1 : 1;
    M.use(LAYER.STUCCO, '#8d938c').cap(ccw([a, b, c, d]), [], 0.22).walls(ccw([a, b, c, d]), -0.05, 0.22);
    F.M.use(LAYER.PLAIN, '#dfe2dd'); for (let i = 0; i < n; i++) { const t = side * deep * ((i + 0.3) / n); F.M.box(0.1, wide - 0.1, 0.22, 0.34, Math.min(t, t + side * 0.2), Math.max(t, t + side * 0.2), BOTTOM); }
  }
  for (const [a, b] of WALLS) {
    const F = Face.between(P, a, b), L = F.len;
    F.M.use(LAYER.STUCCO, '#8d9092', 0.06).box(0, L, 0, 2.3, -0.13, 0.13, BOTTOM).box(L - 0.3, L + 0.14, 0, 2.52, -0.22, 0.22, BOTTOM).use(LAYER.PLAIN, '#e4e3de').box(L - 0.38, L + 0.22, 2.52, 2.68, -0.3, 0.3, 0);
    for (let s = 0.2; s < L - 0.5; s += 0.4) F.M.box(s, s + 0.14, 2.34, 2.44, -0.36, 0.36, 0);
    C.addBlocker(ccw([F.pt(0, -0.16), F.pt(L, -0.16), F.pt(L, 0.16), F.pt(0, 0.16)]), 0, C.walkBlockers, [], { top: 2.4 });
  }
  for (const line of FENCES) {
    M.use(LAYER.PLAIN, '#565b5c'); for (const z of [0.25, 0.62, 1.05]) M.sweep(line, [[0.02, z - 0.02], [0.02, z + 0.02], [-0.02, z + 0.02], [-0.02, z - 0.02]]);
    for (const p of along(line, 1.5)) M.at(p[0], p[1], p[2], p[3], 0).box(-0.03, 0.03, 0, 1.12, -0.03, 0.03, BOTTOM);
  }
  for (const [h, ring] of HEDGES) for (const [x, y] of scatter(ring, 0.2, r, { gap: 0.66 })) { // canes: a second tier above the first one where they are tall
    const tone = LEAF[r() < 0.4 ? 'cane' : 'deep'], low = Math.min(h, 2.2) * (0.85 + 0.3 * r()); C.tufts.push([x, y, 0.05, 0.9 + 0.35 * r(), 0, false, low, tone]);
    if (h > 2.6) C.tufts.push([x + 0.6 * (r() - 0.5), y + 0.6 * (r() - 0.5), h * 0.42, 0.95 + 0.45 * r(), 0, true, h * (0.5 + 0.16 * r()), LEAF[r() < 0.6 ? 'cane' : 'deep']]);
  }
  const b = bbox(GROVE); C.noTrees.insertBox(b.minX, b.minY, b.maxX, b.maxY, { ring: GROVE });
  for (const [x, y, h, q] of TREES) C.deckTrees.push([x, y, h, q, 'open', null, LEAF.light]);
  for (const [x, y, s] of STONES) { const a = 6.28 * r(); boulder(M.use(LAYER.STUCCO, '#d3d2cb', 0.06).at(x, y, Math.cos(a), Math.sin(a), 0), s, s * 0.8, s * (0.7 + 0.4 * r())); }
  for (const [x, y, q, kind] of SHRUBS) C.tufts.push([x, y, 0.1, q * 1.1, 2, false, q * 1.3, LEAF[kind]]);
  for (const line of STEPS) {
    const l = spline(line, { step: 0.5 }); M.use(LAYER.CONCRETE, '#a7a9aa').sweep(l, [[0.45, 0], [0.45, 0.125], [-0.45, 0.125], [-0.45, 0]], { caps: true });
    M.use(LAYER.STONE, '#f0efec'); for (const p of along(l, 0.68, { inset: 0.3 })) M.at(p[0], p[1], p[2], p[3], 0).box(-0.23, 0.23, 0.12, 0.155, -0.24, 0.24, BOTTOM);
    C.paved.push({ ring: ccw([...l.map((p) => [p[0] + 0.4, p[1]]), ...l.slice().reverse().map((p) => [p[0] - 0.4, p[1]])]), holes: [] });
  }
  const [x, y, R] = PARASOL; M.use(LAYER.PLAIN, '#8b8d8e').cyl(x, y, 0.08, 2.5, 0.04, 0.04, 8).use(LAYER.STUCCO, '#dcd3c9').cyl(x, y, 2.25, 2.75, R, 0.06, 8, { bottom: true });
  // lines of the parking bays (the drives belong to the street)
  const mix = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], z = 0.055, bar = (p, q) => M.sweep([p, q], [[0.06, z], [-0.06, z]]);
  M.use(LAYER.PLAIN, '#e6e6e0');
  for (const { pad: [a, b, c, d], bays } of DRIVES) { for (let k = 1; k < bays; k++) bar(mix(a, b, k / bays), mix(d, c, k / bays)); bar(d, c); }
}

export function buildVillas(C) {
  gardens(C);
  for (const [key, list] of Object.entries(VILLAS)) {
    const P = C.part(key), rings = list.map((q, i) => house(P, q, i)), all = rings.flat();
    for (const ring of rings) { C.solid(key, ring, 0, H); C.addFootprint(key, ring); }
    C.anchors.set(key, { x: all.reduce((s, p) => s + p[0], 0) / all.length, y: all.reduce((s, p) => s + p[1], 0) / all.length, h: 12 });
  }
}
