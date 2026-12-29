// Administration building: an arc of seven storeys round the circular plaza. Cream slab edges with two pointed lips over bronze
// soffits, fluted piers in an irregular rhythm, planted terraces stepping down at both ends, a passage through the lower storeys
// and above it a storey of glass under a roof that reaches far out. The architects call the piers "textured, bamboo-inspired
// panels"; their photographs show the materials and the profile of the edges. Plan, storey heights, terraces, piers and loggias
// are traced (data/south-plan.js); how a window is divided follows the photographs.
import { LAYER, TONE, ROOM, BACK, TOP, BOTTOM, Face, along, railing } from '../build/facade.js';
import { arc, cut, ellipse, pathLength, scatter, shift, spline, strip } from '../build/shape.js';
import { roomAttr } from '../materials/glass.js';
import { waterMaterial } from '../materials/water.js';
import { ccw } from './campus.js';
import { planted, shrubs } from './site.js';
import { ADMIN_PLAN as A, PASSAGE as W } from '../data/south-plan.js';
import * as THREE from 'three';

const [ox, oy] = A.o, { ri, ro, levels: Z, west, south, ends, gap, box } = A, [b0, b1] = box.inner;
const WHITE = '#eeece5', STONE = '#f6f3eb', GLASS = '#7f929c', BRONZE = '#b08d6b', RIM = '#6d5a4b', DARK = '#34363a', PLANTER = '#a9aaa8', FRAME = '#817d77', PALE = '#d3d6d3';
const RIMS = { 5: [-0.6, 1.15], 6: [0.1, 1.08], 7: [0.3, 0.92] }, rim = (k) => RIMS[k] || [0, 1.08]; // where the sloping rim of a slab's underside meets the flat soffit: offset, depth below the floor
const FINS = { fill: 'fins', color: '#e9e8e2', grip: [0.034, 0.024], post: 1.68 }; // balustrades of upright white fins under a flat rail
const at = (r, a) => [ox + Math.cos((a * Math.PI) / 180) * r, oy + Math.sin((a * Math.PI) / 180) * r];
const ar = (r, a0, a1) => arc(ox, oy, r, a0, a1, 1.9);

export function buildAdmin(C) {
  const key = 'ADMIN', P = C.part(key), M = P.M;
  const oE = (k) => gap.outE[k], oW = (k) => gap.outW[k], iE = (k) => gap.inE[k], iW = (k) => gap.inW[k];
  // the end walls of a storey stand behind the shorter of the slabs below and above
  const lo = (k) => Math.max(1, k), hi = (k) => Math.min(4, k + 1), wall = { oE: (k) => Math.min(oE(lo(k)), oE(hi(k))) - 0.7, oW: (k) => Math.max(oW(lo(k)), oW(hi(k))) + 0.7, iE: (k) => Math.min(iE(lo(k)), iE(hi(k))) - 0.9, iW: (k) => Math.max(iW(lo(k)), iW(hi(k))) + 0.9 };
  const rings = (k, [w, wi], [s, si]) => (k < 5
    ? [[...ar(ro, oW(k), w), ...ar(ri, wi, iW(k))], [...ar(ro, s, oE(k)), ...ar(ri, iE(k), si)]]
    : k === 5 ? [[...ar(ro, s, w), ...ar(ri, wi, si)]]
      : [[...ar(ro, s, box.from), ...ar((k > 6 ? box.roof : box.slab)[1], box.from, box.to), ...ar(ro, box.to, w), ...ar(ri, wi, b1), ...ar((k > 6 ? box.roof : box.slab)[0], b1, b0), ...ar(ri, b0, si)]]);

  // ---- slab edges: two pointed lips, the lower one furthest out, and a face set back between them. From its tip the underside falls
  // inwards to the level of the soffit, a strip of darker panels, widest over the passage. On the roof a low parapet stands behind
  // the upper lip.
  for (let k = 1; k <= 7; k++) for (const r of rings(k, west[k], south[k])) {
    const z = Z[k], roof = k === 7, [q, deep] = rim(k);
    M.use(LAYER.GRC, WHITE).sweep(r, [[0.68, z - 0.72], [0.68, z - 0.68], ...(roof ? [[0.28, z - 0.58], [0.22, z + 0.04], [0.46, z + 0.12], [0.46, z + 0.17], [0.02, z + 0.24], [0, z + A.roof.parapet], [-0.24, z + A.roof.parapet], [-0.24, z + A.roof.low]] : [[0.38, z - 0.6], [0.34, z + 0.02], [0.52, z + 0.09], [0.52, z + 0.15], [0.46, z + 0.2], [-0.2, z + 0.2]])], { closed: true });
    M.use(LAYER.PANEL, roof ? BRONZE : RIM).sweep(r, [[q - 0.02, z - deep - 0.006], [0.68, z - 0.72]], { closed: true });
    M.use(LAYER.PLAIN, BRONZE, 0.02).cap(shift(r, q, { closed: true }), [], z - deep, { up: false });
    if (!roof) M.use(LAYER.SLABS, '#a8a59d').cap(r, [], z);
  }
  // the soffits are large smooth sheets of bronze colour: a fine pale joint across every 2.8 m, one along the middle
  for (let k = 1; k <= 7; k++) {
    const h = Z[k] - rim(k)[1] - 0.005, step = (2.8 / ri) * (180 / Math.PI), cross = (a) => { const t = (a * Math.PI) / 180; M.at(ox, oy, Math.cos(t), Math.sin(t), 0).quad([ri + 0.62, h, -0.008], [ro - 0.62, h, -0.008], [ro - 0.62, h, 0.008], [ri + 0.62, h, 0.008]); };
    M.use(LAYER.POWDER, '#c4b49e');
    const w = Math.min(...west[k]) - 0.4, s = Math.max(...south[k]) + 0.4;
    for (const [a0, a1] of k < 5 ? [[Math.max(oW(k), iW(k)) + 0.4, w], [s, Math.min(oE(k), iE(k)) - 0.4]] : [[s, w]]) { for (let a = a0 + step / 2; a < a1; a += step) cross(a); M.sweep(ar((ri + ro) / 2, a0, a1), [[0.008, h], [-0.008, h]].reverse(), {}); }
  }
  { // roof: troughs with the boxes, the higher part between them with its joints and the rails of the window cradle, a kerb along its edge, glass rail
    const r = rings(7, west[7], south[7])[0], { high: h, up, low, kerb, parapet, rail } = A.roof, z = Z[7] + up, top = [], J = A.joints, edge = (l) => l.flatMap(([q, a], i) => (i && Math.abs(l[i - 1][0] - q) < 0.4 ? ar(q, l[i - 1][1], a).slice(1) : [at(q, a)]));
    for (const [i, [q, a]] of h.entries()) { const [q0, a0] = h[(i + h.length - 1) % h.length]; if (Math.abs(q0 - q) < 0.01) top.push(...ar(q, a0, a)); }
    M.use(LAYER.SCREED, TONE.roof).cap(r, [], Z[7] + low).cap(ccw(top), [], z);
    for (const [l, side] of [[[h[2], h[3], h[4]], 1], [[h[8], h[9], h[10], h[11]], 1]]) M.use(LAYER.STUCCO, '#c9ccca').sweep(edge(l), [[0, Z[7] + low], [0, Z[7] + kerb], [-0.2, Z[7] + kerb], [-0.2, z]].map(([d, y]) => [d * side, y]), { caps: true });
    M.use(LAYER.POWDER, '#8f9395');
    const line = (q, a0, a1, y) => a1 > a0 && M.sweep(ar(q, a0, a1), [[0.025, y], [-0.025, y]], {}), end = [south[7][0] + 1.2, west[7][0] - 1.2], ray = (a, q0, q1, y) => { const t = (a * Math.PI) / 180; M.at(ox, oy, Math.cos(t), Math.sin(t), 0).quad([q0, y, 0.025], [q1, y, 0.025], [q1, y, -0.025], [q0, y, -0.025]); }, a0 = 44.3, a1 = 76.2;
    for (const q of J.at) { line(q, end[0], h[10][1] - 0.4, Z[7] + low + 0.012); line(q, a0, a1, z + 0.012); line(q, h[3][1] + 0.4, end[1], Z[7] + low + 0.012); }
    for (let a = end[0] + J.step; a < end[1]; a += J.step) { const deep = a < a0 || a > a1; ray(a, ri + 0.6, ro - 0.5, deep ? Z[7] + low + 0.012 : z + 0.012); }
    for (const d of [-0.32, 0.32]) M.use(LAYER.POWDER, '#c3c8ca').sweep(ar(J.rail[0] + d, J.rail[1], a1), [[0.045, z], [0.045, z + 0.12], [-0.045, z + 0.12], [-0.045, z]], { caps: true });
    for (const p of along(ar(J.rail[0], J.rail[1], a1), 1.5)) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#7d8386').box(-0.07, 0.07, z, z + 0.05, -0.5, 0.5, BOTTOM);
    railing(P, r, Z[7] + parapet, { ...FINS, t: -0.12, height: rail - parapet, closed: true });
  }

  // ---- storeys
  for (let k = 0; k < 7; k++) {
    const z0 = Z[k] + (k ? 0.1 : 0), z1 = Z[k + 1] - 0.85, [w, wi] = ends.west[k], [s, si] = ends.south[k], opt = { seed: k * 3 + 1 }, out = (a0, a1, o = {}) => facade(C, P, k, true, a0, a1, z0, z1, { ...opt, ...o }), inn = (a0, a1, o = {}) => facade(C, P, k, false, a0, a1, z0, z1, { ...opt, ...o });
    if (k < 5) {
      const head = k ? 0 : 4.7; // towards the garden the piers of the ground floor end below a dark band
      out(wall.oW(k), w, { head }); inn(wi, wall.iW(k), { door: k ? null : A.doors[0] }); out(s, wall.oE(k), { head }); inn(wall.iE(k), si, { door: k ? null : A.doors[1] });
      glazed(P, [at(ri, wall.iW(k)), at(ro, wall.oW(k))], z0, z1, k + 4); glazed(P, [at(ro, wall.oE(k)), at(ri, wall.iE(k))], z0, z1, k + 7);
      if (k === 1 || k === 3) { // balconies along the passage where the slab below reaches out
        const b = Z[k] + 0.2, o = { ...FINS, height: 1.05, t: -0.1 };
        railing(P, [at(ro - 1, wall.oW(k)), at(ro + 0.4, oW(k) + 0.1), at(ri - 0.4, iW(k) + 0.1), at(ri + 1, wall.iW(k))].reverse(), b, o);
        railing(P, [at(ri + 1, wall.iE(k)), at(ri - 0.4, iE(k) - 0.1), at(ro + 0.4, oE(k) - 0.1), at(ro - 1, wall.oE(k))].reverse(), b, o);
      }
    } else if (k === 5) { out(s, w); inn(wi, si); } else {
      out(s, box.from); out(box.to, w); inn(wi, b1); inn(b0, si);
      const [gi, go] = box.glass, o = { step: 1.5, rails: [z1 - 2.2] }; glazed(P, ar(go, box.from, box.to), z0, z1, 3, { ...o, over: box.roof[1] - go + 0.68 }); glazed(P, ar(gi, b1, b0), z0, z1, 5, { ...o, over: gi - box.roof[0] + 0.68 });
      for (const [a, r0, r1] of [[box.from, ro, go], [box.to, go, ro], [b0, gi, ri], [b1, ri, gi]]) glazed(P, [at(r0, a), at(r1, a)], z0, z1, 6); // cheeks
    }
    // end walls: glass between pale posts; the corners are piers, but for those of the ground floor
    const o = { color: PALE, step: 1.5, rails: k === 6 ? [z0 + 0.5, z1 - 2.1, z1 - 1.7] : k ? [z0 + 0.55] : [z0 + 0.5, z1 - 1.45] };
    glazed(P, [at(ro, w), at(ri, wi)], z0, z1, k + 9, o); glazed(P, [at(ri, si), at(ro, s)], z0, z1, k + 2, o);
    if (k) for (const [r, a] of [[ro, w], [ri, wi], [ro, s], [ri, si]]) { const [x, y] = at(r, a), t = (a * Math.PI) / 180; M.at(x, y, -Math.sin(t), Math.cos(t), 0).use(LAYER.FLUTE, STONE).box(-0.45, 0.45, z0, z1, r === ro ? -0.6 : -0.3, r === ro ? 0.3 : 0.6, TOP | BOTTOM); }
    else for (const [a, b] of [[at(ri, si), at(ro, s)], [at(ro, w), at(ri, wi)]]) for (const d of [4.2, 13.2]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = (a[0] === at(ri, si)[0] ? d : l - d) / l; M.use(LAYER.GRC, WHITE).cyl(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 0, z1 + 0.1, 0.28, 0.28, 16, { top: false, bottom: false }); }
  }
  // columns under the slab ends and in the passage
  for (const [r, a] of [[ri + 3, iW(1) + 0.6], [ro - 2.4, oW(1) + 0.4], [ri + 3, iE(1) - 0.6], [ro - 2.4, oE(1) - 0.4], [ri + 10, oW(1) - 0.4], [ri + 10, oE(1) + 0.3]]) { const [x, y] = at(r, a); M.use(LAYER.GRC, WHITE).cyl(x, y, 0, Z[1] - rim(1)[1] + 0.02, 0.42, 0.42, 18, { top: false }); }

  // ---- terraces: over slab k, from the end wall of the storey above it to the edge
  for (const [k, side, beds] of [[1, 'west', A.beds[1]], [3, 'west', A.beds[3]], [5, 'west', A.beds[5]], [1, 'south', A.beds.south]]) terrace(C, P, k, ends[side][k], A[side][k], beds);

  // ---- roof boxes
  const foot = Z[7] + A.roof.low;
  for (const [i, [a0, a1, r0, r1, top]] of A.plant.entries()) {
    const r = ccw([...ar(r1, a0, a1), ...ar(r0, a1, a0)]);
    M.use(LAYER.SEAM, '#7e858a').walls(r, foot, top - 0.35);
    M.use(LAYER.POWDER, '#7f878d').sweep(r, [[0.02, top - 0.4], [0.18, top - 0.36], [0.18, top + 0.12], [-0.3, top + 0.12], [-0.3, top - 0.1]], { closed: true });
    M.use(LAYER.SCREED, TONE.roof).cap(r, [], top - 0.1);
    for (const p of along(ar(r0, a1 - 2, a0 + 2), 6.5)) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#dfe3e4').box(-0.55, 0.55, foot + 0.1, foot + 2.3, -0.05, 0.04, BACK | BOTTOM);
    if (i < 2) { // towards the garden a gutter that reaches out below the roof, plain pale doors, a round louvre
      M.use(LAYER.POWDER, '#69737a').sweep(ar(r1, a0 - 0.3, a1 + 0.3), [[0, top - 0.62], [1.2, top - 0.5], [1.2, top - 0.36], [1.05, top - 0.36], [1, top - 0.42], [0.1, top - 0.42]], { caps: true });
      for (const p of along(ar(r1, a0 + 2.4, a1 - 2), 4.3)) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#d9dddf').box(-0.46, 0.46, foot + 0.12, foot + 2.2, 0, 0.05, BACK | BOTTOM).use(LAYER.LOUVER, '#a8b0b5').box(-0.34, 0.34, foot + 1.35, foot + 2.05, 0.05, 0.065, BACK);
    }
    C.solid(key, r, foot, top, { walk: false });
  }
  { // open shaft in the roof of the longer box
    const [a0, a1, r0, r1] = A.shaft, r = ccw([...ar(r1, a0, a1), ...ar(r0, a1, a0)]), top = A.plant[1][4];
    M.use(LAYER.POWDER, '#3b4246').cap(r, [], top - 0.09);
    M.use(LAYER.POWDER, '#d5d9da').sweep(r, [[0.12, top - 0.1], [0.12, top + 0.32], [-0.1, top + 0.32], [-0.1, top - 0.1]], { closed: true });
  }
  for (const [x, y] of [[-118, -109.6], [-117.6, -111.4]]) { const t = Math.atan2(y - oy, x - ox); M.at(x, y, Math.cos(t), Math.sin(t), 0).use(LAYER.POWDER, '#e2e6e7').box(-0.55, 0.55, foot + 0.15, foot + 1.3, -0.3, 0.3, 0).use(LAYER.LOUVER, '#8d979e').box(-0.45, 0.45, foot + 0.4, foot + 1.2, 0.3, 0.31, BACK); }

  canopies(C, P);
  pool(C, P);

  // ---- volumes
  for (const [k, zz] of [[1, [0, Z[1]]], [2, [Z[1], Z[3]]], [4, [Z[3], Z[5]]]]) for (const r of rings(k, west[k], south[k])) C.solid(key, ccw(r), zz[0], zz[1]);
  C.solid(key, ccw(rings(5, west[6], south[5])[0]), Z[5], Z[7] + 1, { walk: false });
  C.addFootprint(key, ccw(rings(5, west[1], south[1])[0]));
  C.anchors.set(key, { x: -72, y: -112, h: 42 });
}

/**
 * Stone piers and windows between two slabs on one of the two curved fronts, from angle a0 to a1 (outside to the right). `head`: where the piers end if a
 * band runs above them; `door`: angle of the middle of an entrance in one of the windows.
 */
function facade(C, P, k, garden, a0, a1, z0, z1, { seed = 1, head = 0, door = null } = {}) {
  const M = P.M, path = ar(garden ? ro : ri, a0, a1), L = pathLength(path), turn = a1 > a0 ? 1 : -1, S = (a) => Math.min(L, Math.max(0, ((a - a0) * turn * L) / Math.abs(a1 - a0)));
  if (L < 1) return;
  const mid = (s) => { const c = cut(path, Math.max(0, s - 0.3), Math.min(L, s + 0.3)), a = c[0], b = c[c.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const span = ([a, b]) => [S(a), S(b)].sort((p, q) => p - q), top = head || z1, tall = k === 0 || k === 6, d = door === null ? -99 : S(door);
  const piers = A.piers[garden ? 'garden' : 'plaza'][k].map(span).filter(([a, b]) => b - a > 0.2).sort((p, q) => p[0] - q[0]), holes = garden ? [] : A.recess.filter((r) => r[0] === k).map((r) => [...span([r[1], r[2]]), r[3]]).filter(([a, b]) => b - a > 1).sort((p, q) => p[0] - q[0]);
  const G = P.G.use(0, GLASS).under(0.4).roomType(roomAttr(tall && z0 < 1 ? ROOM.LOBBY : ROOM.OFFICE, 5.4, Math.min(12, z1 - z0 + 0.3), 8, seed));
  for (let i = 0, s = 0; i <= holes.length; i++) { const e = i < holes.length ? holes[i][0] : L; if (e - s > 0.1) G.sweep(cut(path, s, e), [[-0.12, z0], [-0.12, top]], { smooth: true, u0: seed * 13 + s }); if (i < holes.length) s = holes[i][1]; }
  if (head) M.use(LAYER.LOUVER, '#3a3f43').sweep(path, [[0.03, head], [0.03, z1]], {}).use(LAYER.POWDER, DARK).sweep(path, [[-0.13, head], [0.03, head]], {});
  // after dark lamps behind the lip of the slab above draw a line round the storey and light the heads of the piers
  if (z0 > 1) { const at = (h) => shift(path, 0.17).map(([x, y]) => [x, y, h]); C.shine.line(at(z1 - 0.1), () => [0, 0, 1], 0.16, '#ffdf9a', 1.7).fall(at(z1 - 0.1), at(z1 - 3.6), '#ffd58c', 0.55); }
  for (const [a, b] of piers) { const [x, y, ux, uy] = mid((a + b) / 2), w = b - a; M.at(x, y, ux, uy, 0).use(LAYER.FLUTE, STONE, 0.05).box(-w / 2, w / 2, z0 - 0.1, top + (head ? 0 : 0.05), -0.14, 0.14, BACK | TOP | BOTTOM); }
  const bars = (a, b, h, half, t, layer, color) => M.use(layer, color).sweep(cut(path, a, b), [[-0.12, h - half], [t, h - half], [t, h + half], [-0.12, h + half]], {});
  for (let i = 0; i <= piers.length; i++) {
    const a = i ? piers[i - 1][1] : 0, b = i < piers.length ? piers[i][0] : L, w = b - a, n = Math.max(1, Math.round(w / 0.826)), hole = holes.find(([p, q]) => p < (a + b) / 2 && q > (a + b) / 2);
    if (w < 0.2) continue;
    if (hole) { recess(C, P, mid((a + b) / 2), w, z0, z1, hole[2], k === 0 && w > 4); continue; }
    const open = d > a && d < b ? 1.95 : 0, off = (h) => (open && h < 2.8 ? [[a, d - open], [d + open, b]] : [[a, b]]).filter(([p, q]) => q - p > 0.05);
    for (let j = 0; j <= n; j++) { const s = a + (w * j) / n, [x, y, ux, uy] = mid(s); M.at(x, y, ux, uy, 0).use(LAYER.ALU, FRAME).box(-0.028, 0.028, open && Math.abs(s - d) < open ? 2.8 : z0, top, -0.12, 0, BACK | TOP | BOTTOM); }
    for (const h of k === 0 ? [z0 + 1, top - 1.05] : [z0 + 0.9]) for (const [p, q] of off(h)) bars(p, q, h, 0.028, -0.02, LAYER.ALU, FRAME);
    // dark blades across the panes: three in the upper part of the top storey, one under the head of the others
    if (k) for (const h of k === 6 ? [1.25, 1.97, 2.69] : [0.42]) bars(a, b, z1 - h, 0.1, 0.05, LAYER.POWDER, DARK);
    if (k && w > 1.2) { const [x, y, ux, uy] = mid(a + 0.14); M.at(x, y, ux, uy, 0).use(LAYER.POWDER, DARK).box(-0.13, 0.12, z0, z1, -0.12, -0.05, BACK | TOP | BOTTOM); } // a narrow dark vent on the left
    if (open) doorway(C, M, mid(d));
  }
}

/** Entrance: two sliding leaves between two fixed ones in a frame of steel, a mat before them. */
function doorway(C, M, [x, y, ux, uy]) {
  const F = M.at(x, y, ux, uy, 0).use(LAYER.BRUSHED, '#a9afb2'); F.box(-1.95, 1.95, 2.62, 2.86, -0.1, 0.12, BACK); for (const q of [-1.95, 1.95]) F.box(q - 0.06, q + 0.06, 0, 2.62, -0.1, 0.1, BACK); for (const q of [-0.96, -0.03, 0.03, 0.96]) F.box(q - 0.025, q + 0.025, 0.02, 2.62, -0.06, 0.05, BACK);
  F.box(-1.95, 1.95, 0, 0.1, -0.06, 0.05, BACK); for (const q of [-0.14, 0.14]) F.box(q - 0.018, q + 0.018, 0.75, 1.65, 0.07, 0.1, 0); M.at(x, y, ux, uy, 0).use(LAYER.POWDER, '#8f9598').box(-1.52, 1.52, 0.03, 0.054, 0.28, 1.52, BOTTOM).use(LAYER.SCREED, '#45494b').box(-1.48, 1.48, 0.03, 0.058, 0.32, 1.48, BOTTOM);
  C.lampSpots.push({ x: x + uy * 0.9, y: y - ux * 0.9, h: 3.1, r: 7, color: '#fff0d8', power: 0.9 });
}

/** Opening w wide with a white splayed frame and a glazed back: a planted loggia behind a balustrade or, on the ground floor, a porch below a lintel. */
function recess(C, P, [x, y, ux, uy], w, z0, z1, head, door) {
  const M = P.M, porch = head > 0, D = porch ? 1.9 : 2.5, e = 0.34, h = w / 2, f0 = porch ? head : z1 - 0.02, f1 = porch ? head : z1 - 0.3, y0 = porch ? 0.012 : z0 - 0.1, F = M.at(x, y, ux, uy, 0), i = h - e;
  F.use(LAYER.GRC, WHITE).quad([-h, y0, 0.14], [-i, y0, -D], [-i, f1, -D], [-h, f0, 0.14]).quad([i, y0, -D], [h, y0, 0.14], [h, f0, 0.14], [i, f1, -D]).quad([-h, f0, 0.14], [-i, f1, -D], [i, f1, -D], [h, f0, 0.14]);
  if (porch) F.box(-h, h, head, Math.min(z1, head + 0.95), -0.12, 0.2, BACK | BOTTOM).use(LAYER.POWDER, DARK).box(-h, h, head + 0.95, z1 + 0.04, -0.12, 0.02, BACK | TOP | BOTTOM);
  const wall = [-i, i].map((s) => [x + ux * s - uy * D, y + uy * s + ux * D]);
  P.G.use(0, GLASS).under(D + 0.7).roomType(roomAttr(porch ? ROOM.LOBBY : ROOM.OFFICE, 5.4, Math.min(12, z1 - z0 + 0.3), 7, 3)).sweep(wall, [[-0.05, y0], [-0.05, f1]], { smooth: true, u0: x });
  const B = M.at(x - uy * D, y + ux * D, ux, uy, 0).use(LAYER.ALU, FRAME), n = Math.round((2 * i) / 0.95);
  for (let j = 0; j <= n; j++) { const s = -i + (2 * i * j) / n; B.box(s - 0.028, s + 0.028, door && Math.abs(s) < 1.95 ? 2.8 : y0, f1, -0.05, 0.04, BACK | TOP | BOTTOM); }
  if (!door) B.box(-i, i, z0 + 0.9, z0 + 0.96, -0.05, 0.02, BACK);
  if (door) doorway(C, M, [x - uy * (D - 0.02), y + ux * (D - 0.02), ux, uy]);
  if (porch) { C.lampSpots.push({ x: x - uy * 0.8, y: y + ux * 0.8, h: head - 0.2, r: 6, color: '#ffe9c8', power: 0.8 }); return; }
  // plants in a trough behind the balustrade
  F.use(LAYER.GRC, PLANTER).box(-h + 0.12, h - 0.12, y0, y0 + 0.42, -0.7, -0.12, BOTTOM).use(LAYER.SHRUB, '#33491f', 0.12).box(-h + 0.16, h - 0.16, y0 + 0.36, y0 + 0.85, -0.66, -0.16, BOTTOM);
  for (let s = -h + 0.4; s < h - 0.2; s += 0.42) { const t = -0.4 + 0.24 * (M.rand() - 0.5); C.tufts.push([x + ux * s + uy * t, y + uy * s - ux * t, y0 + 0.5, 0.42 + 0.16 * M.rand(), M.rand() < 0.25 ? 3 : 0, false, 0.6 + 0.35 * M.rand(), LEAF[M.rand() < 0.5 ? 0 : 1]]); }
  const rail = [-h, h].map((s) => [x + ux * s + uy * 0.06, y + uy * s - ux * 0.06]);
  railing(P, rail, y0 + 0.1, { ...FINS, height: 1.05, post: 9 });
}
const LEAF = [new THREE.Color('#3c5722'), new THREE.Color('#5a6c2b'), new THREE.Color('#7a8038')];

/** All-glass wall with slim posts and level rails; `over`: how far the slab above reaches out. */
function glazed(P, path, z0, z1, seed, { step = 1.55, over = 0.9, rails = [z0 + 0.96], color = FRAME } = {}) {
  const M = P.M;
  P.G.use(0, '#74889a').under(over).roomType(roomAttr(z0 < 1 ? ROOM.LOBBY : ROOM.OFFICE, 6.2, Math.min(12, z1 - z0 + 0.3), 9, seed)).sweep(path, [[-0.06, z0], [-0.06, z1]], { smooth: true, u0: seed * 7 });
  for (const p of along(path, step)) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.ALU, color).box(-0.035, 0.035, z0, z1, -0.06, 0.06, BACK | TOP | BOTTOM);
  for (const h of rails) M.use(LAYER.ALU, color).sweep(path, [[-0.05, h - 0.04], [0.04, h - 0.04], [0.04, h + 0.04], [-0.05, h + 0.04]], {});
}

/** Planted roof terrace over slab k, from the wall to the end of the slab (angles on the garden side and on the plaza side): along its edge a trough of
 * dense shrubs behind the balustrade, paving, raised beds. */
function terrace(C, P, k, [wo, wi], [eo, ei], beds) {
  const M = P.M, z = Z[k], edge = eo > 60 ? [...ar(ro, wo + 0.4, eo), ...ar(ri, ei, wi + 0.5)] : [...ar(ri, wi - 0.5, ei), ...ar(ro, eo, wo - 0.4)], deep = -0.72;
  railing(P, edge, z + 0.2, { ...FINS, t: 0.34, height: 1.05 });
  M.use(LAYER.GRC, PLANTER).sweep(edge, [[0.16, z + 0.12], [0.16, z + 0.5], [0.08, z + 0.5], [0.08, z + 0.4]], {}).use(LAYER.SOIL, '#4a4034').sweep(edge, [[0.08, z + 0.44], [deep, z + 0.44]], {}).use(LAYER.GRC, PLANTER).sweep(edge, [[deep, z + 0.4], [deep, z + 0.5], [deep - 0.09, z + 0.5], [deep - 0.09, z]], {});
  M.use(LAYER.SHRUB, '#30461f', 0.12).sweep(edge, [[0.12, z + 0.42], [0.1, z + 0.78], [-0.08, z + 1], [deep + 0.24, z + 1], [deep + 0.04, z + 0.75], [deep + 0.02, z + 0.42]], { smooth: true });
  // they grow through the balustrade, over its rail and here and there down over the edge
  let lush = 0.5;
  for (const p of along(edge, 0.3)) {
    lush = Math.min(1, Math.max(0, lush + 0.5 * (M.rand() - 0.5)));
    const q = M.rand(), t = 0.2 + (deep - 0.2) * M.rand(), leaf = LEAF[Math.floor(M.rand() * 2.25)];
    C.tufts.push([p[0] + p[3] * t, p[1] - p[2] * t, z + 0.62, 0.5 + 0.26 * M.rand(), q > 0.93 ? 3 : 0, false, 0.5 + 0.5 * lush + 0.2 * M.rand(), leaf]);
    if (lush > 0.7) for (const y of lush > 0.88 ? [1.2, 0.72] : [1.2]) C.tufts.push([p[0] + p[3] * 0.42, p[1] - p[2] * 0.42, z + y, 0.42 + 0.2 * M.rand(), 1, false, 0, leaf]);
  }
  for (const b of beds) {
    const r = ccw(b);
    M.use(LAYER.GRC, PLANTER).sweep(r, [[0.1, z], [0.1, z + 0.48], [-0.08, z + 0.48], [-0.08, z + 0.3]], { closed: true });
    planted(C, M, r, z + 0.44, { red: 0 });
  }
}

function canopies(C, P) {
  const M = P.M;
  // glass roofs on the plaza side, one on either side of the passage: a white beam round three edges, panes of milky glass on ribs just below its top
  for (const [a0, a1, r0] of A.canopies) {
    const h0 = 5.85, h1 = 6.52, z = 6.24, r1 = ri - 0.12, inner = ar(r0, a1, a0), rim = [at(r1, a1), ...inner, at(r1, a0)], n = Math.round((((a1 - a0) * Math.PI) / 180) * r0 / 1.47), wide = r1 - r0;
    M.use(LAYER.POWDER, WHITE).sweep(rim, [[0, h0], [0, h1], [-0.2, h1], [-0.2, h0], [0, h0]], { caps: true });
    strip(P.T.use(88, '#c0d2cf'), ar(r0 + 0.2, a1, a0), ar(r1, a1, a0), z, z + 0.07);
    M.use(LAYER.POWDER, '#c9cfce');
    for (let i = 1; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n, t = (a * Math.PI) / 180, F = M.at(ox + Math.cos(t) * r0, oy + Math.sin(t) * r0, -Math.sin(t), Math.cos(t), 0), w = i % 4 ? 0.035 : 0.07; F.box(-w, w, i % 4 ? z - 0.12 : z - 0.32, z, 0.2, wide, 0); }
    for (const f of [0.24, 0.44, 0.63, 0.82]) M.sweep(ar(r0 + wide * f, a1, a0), [[0.025, z - 0.07], [0.025, z + 0.075], [-0.025, z + 0.075], [-0.025, z - 0.07]], {});
    for (const p of along(inner, 12, { inset: 4 })) C.lampSpots.push({ x: p[0] - p[3] * 1.5, y: p[1] + p[2] * 1.5, h: z - 0.42, r: 9, color: '#ffe6c4', power: 1 });
  }
  // garden side: a canopy that continues the roofs of the walkways, a lower one over the doors beside the passage
  for (const [a0, a1, d, z] of [[73.8, 91.5, 3.5, 10.55], [28.5, 42.6, 3.5, 10.55], [72.4, 79.4, 3.3, 6.15], [37, 44, 3.3, 6.15]]) {
    const p = ar(ro, a0, a1);
    M.use(LAYER.GRC, WHITE).sweep(p, [[0.3, z - 0.122], [d - 0.1, z - 0.112], [d, z - 0.02], [d, z + 0.34], [d - 0.22, z + 0.34], [d - 0.22, z + 0.2]], { caps: true });
    M.use(LAYER.PANEL, BRONZE).sweep(p, [[0.2, z - 0.1], [d - 0.05, z - 0.1]], {});
    M.use(LAYER.SKYLIGHT, '#8fa0a4').sweep(p, [[d - 0.2, z + 0.2], [0.55, z + 0.24]], {});
    for (const q of along(p, 1.7, { inset: 1 })) M.at(q[0], q[1], q[2], q[3], 0).use(LAYER.POWDER, '#bfc7c7').box(-0.03, 0.03, z + 0.2, z + 0.27, 0.6, d - 0.2, BOTTOM);
    for (const q of [along(p, 60, { inset: 0.4 })[0], along(p.slice().reverse(), 60, { inset: 0.4 })[0]]) for (const s of [-1, 1]) M.at(q[0], q[1], q[2], q[3], 0).use(LAYER.PANEL, WHITE).box(-0.12, 0.12, z - 0.1, z + 0.34, s > 0 ? 0.4 : -d, s > 0 ? d : -0.4, 0);
  }
  // escalators from the garden up to the decks of the two walkways
  for (const [a0, a1] of [[43.8, 29.4], [75.8, 90.4]]) {
    const R = ro + 2.7, F = Face.between(P, at(R, a0), at(R, a1)), L = F.len, h1 = 6.22, line = (t, h = 0) => [[...F.pt(0, t), h], [...F.pt(L, t), h1 + h]];
    for (const c of [-0.82, 0.82]) {
      M.use(LAYER.SLABS, '#33393c').sweep(line(c), [[0.42, 0.02], [-0.42, 0.02]], {});
      for (let s = 0.36; s < L - 0.2; s += 0.36) F.M.use(LAYER.RIB, '#4a5155').box(s - 0.18, s + 0.18, (h1 * s) / L - 0.12, (h1 * s) / L + 0.12, c - 0.42, c + 0.42, BOTTOM);
      for (const e of [-0.56, 0.56]) M.use(LAYER.POWDER, '#aeb5b8').sweep(line(c + e), [[0.13, -0.3], [0.13, 0.2], [-0.13, 0.2], [-0.13, -0.3]], { caps: true }).use(LAYER.POWDER, '#24292b').sweep(line(c + e), [[0.05, 1], [0.05, 1.07], [-0.05, 1.07], [-0.05, 1]], { caps: true });
      for (const e of [-0.56, 0.56]) P.T.use(0, '#9fb0b3').sweep(line(c + e), [[0, 0.2], [0, 1]], {});
    }
    M.use(LAYER.PANEL, '#c9cdce').sweep(line(0), [[1.42, 0.2], [1.42, -0.9], [-1.42, -0.9], [-1.42, 0.2]].reverse(), {});
    for (const f of [0.02, 0.98]) { const h = f < 0.5 ? 0 : h1; F.M.use(LAYER.STUCCO, '#b9bfc1').box(f < 0.5 ? -0.9 : L - 0.4, f < 0.5 ? 0.4 : L + 0.9, h - (f < 0.5 ? 0.05 : 0.8), h + 0.03, -1.5, 1.5, 0); }
    C.addBlocker(ccw([F.pt(1.5, -1.7), F.pt(L, -1.7), F.pt(L, 1.7), F.pt(1.5, 1.7)]), 0, C.walkBlockers, [], { top: 3 });
  }
}

/** Passage: sunken basin with clumps of water plants, clipped hedge across its northern end, five beds of shrubs; the palms belong to trees.js. */
function pool(C, P) {
  const M = P.M, r = ccw(W.pool), wl = W.water, rand = () => M.rand(), DARK_STONE = '#4b5052', PALE = '#9a9c9a';
  const g = new THREE.ShapeGeometry(new THREE.Shape(shift(r, 0.05, { closed: true }).map((p) => new THREE.Vector2(p[0], p[1])))); g.rotateX(-Math.PI / 2); g.translate(0, wl, 0);
  const w = new THREE.Mesh(g, waterMaterial({ color: '#59635a', deep: '#39443c', ripple: 0.5, scale: 1.6 })); w.receiveShadow = true; w.matrixAutoUpdate = false; C.groups.water.add(w);
  M.use(LAYER.STONE, PALE).sweep(r, [[0.42, 0], [0.42, 0.055], [-0.02, 0.055], [-0.02, -0.06]], { closed: true }).use(LAYER.STONE, DARK_STONE).sweep(r, [[-0.02, -0.06], [-0.02, wl - 0.25]], { closed: true });
  { const b = ccw(W.bar); M.use(LAYER.STONE, PALE).cap(b, [], 0.05).use(LAYER.STONE, DARK_STONE).sweep(b, [[0, wl - 0.2], [0, 0.05]], { closed: true }); }
  { // slot of the overflow along the southern edge
    const [a, b] = W.pool, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], q = (p) => [p[0] + n[0] * 0.75, p[1] + n[1] * 0.75]; M.use(LAYER.STONE, '#34383a').sweep([q(a), q(b)], [[0.07, 0.052], [-0.07, 0.052]], {});
  }
  C.addBlocker(r, 0, C.walkBlockers, [], { top: 0.05, wet: true });
  for (const [x, y, q, h, tint] of W.clumps) {
    const leaf = new THREE.Color(tint);
    M.use(LAYER.STUCCO, '#5b5f5a').cyl(x, y, wl - 0.2, wl + 0.06, q * 0.62, q * 0.62, 14);
    for (let i = 0; i < 26; i++) { const d = q * 0.8 * Math.sqrt((i + 0.4) / 26), a = i * 2.4; C.tufts.push([x + d * Math.cos(a), y + d * Math.sin(a), wl + 0.02, 0.5 + 0.2 * M.rand(), i % 3 ? 3 : 2, false, h * (1 - 0.45 * (d / q) ** 2) * (0.85 + 0.3 * M.rand()), leaf]); }
  }
  const on = Object.create(C), leaf = (c) => new THREE.Color(c); on.landAt = () => 0.04;
  for (const [x, y, q] of W.pots) { // clipped balls
    M.use(LAYER.SHRUB, '#37512b').grid(16, 7, (u, v) => { const a = u * Math.PI * 2, f = Math.PI * (0.03 + 0.88 * (1 - v)), k = q * (1 + 0.07 * Math.sin(5 * a + 7 * f)); return [x + k * Math.sin(f) * Math.cos(a), y + k * Math.sin(f) * Math.sin(a), q * 0.92 + k * Math.cos(f)]; }, {});
    for (let i = 0; i < 22; i++) { const a = i * 2.4, f = Math.acos(1 - (1.7 * (i + 0.5)) / 22); C.tufts.push([x + 0.8 * q * Math.sin(f) * Math.cos(a), y + 0.8 * q * Math.sin(f) * Math.sin(a), q * (0.7 + 0.75 * Math.cos(f)), q * 0.55, 2, false, q * 0.5, leaf('#3f5c30')]); }
    C.addBlocker(ellipse(x, y, q * 0.85, q * 0.85, 0, 10), 0, C.walkBlockers, [], { top: 1 });
  }
  { const h = ccw(W.hedge); M.use(LAYER.SHRUB, '#45582a').cap(h, [], 0.72).sweep(h, [[-0.02, 0], [0.03, 0.12], [0, 0.66], [-0.05, 0.72]], { closed: true }); C.addBlocker(h, 0, C.walkBlockers, [], { top: 0.7 }); }
  on.landAt = () => 0.24;
  for (const [tint, b] of W.beds) {
    const q = spline(ccw(b), { closed: true, step: 0.8, straight: 11 });
    M.use(LAYER.STONE, '#5e5550').sweep(q, [[0.2, -0.05], [0.2, 0.33], [0, 0.33], [0, 0.2]], { closed: true }).use(LAYER.SOIL, '#54483c').cap(q, [], 0.26);
    shrubs(on, M, shift(q, -0.3, { closed: true }), 0.72, leaf(tint), rand, 1.1);
    C.addBlocker(q, 0.15, C.walkBlockers, [], { top: 0.9 });
  }
}
