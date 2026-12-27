// Administration building: an arc of seven storeys round the circular plaza. Cream slab edges with two pointed lips over bronze
// soffits, fluted piers in an irregular rhythm, planted terraces stepping down at both ends, a passage through the lower storeys
// and above it a storey of glass under a roof that reaches far out. The architects call the piers "textured, bamboo-inspired
// panels"; their photographs show the materials and the profile of the edges. Plan, storey heights and terraces are traced
// (data/south-plan.js); the rhythm of piers and windows is made up.
import { LAYER, TONE, ROOM, BACK, TOP, BOTTOM, LEFT, RIGHT, Face, along, railing } from '../build/facade.js';
import { arc, cut, ellipse, pathLength, scatter, shift, spline, strip } from '../build/shape.js';
import { roomAttr } from '../materials/glass.js';
import { waterMaterial } from '../materials/water.js';
import { ccw } from './campus.js';
import { planted } from './site.js';
import { ADMIN_PLAN as A, KIOSK, PASSAGE_BEDS } from '../data/south-plan.js';
import * as THREE from 'three';

const [ox, oy] = A.o, { ri, ro, levels: Z, west, south, gap, box } = A, [b0, b1] = box.inner;
const WHITE = '#eeece5', STONE = '#f6f3eb', GLASS = '#7f929c', BRONZE = '#b08d6b', RIM = '#6d5a4b', DARK = '#34363a', PLANTER = '#a9aaa8', FRAME = '#817d77';
const RIMS = { 5: [-0.6, 1.15], 6: [0.1, 1.08], 7: [0.3, 0.92] }, rim = (k) => RIMS[k] || [0, 1.08]; // where the sloping rim of a slab's underside meets the flat soffit: offset, depth below the floor
const PANE = { fill: 'glass', color: '#6f7070', tint: '#e4e6e2', milk: 105 }; // balustrades of frosted glass under a dark rail
const at = (r, a) => [ox + Math.cos((a * Math.PI) / 180) * r, oy + Math.sin((a * Math.PI) / 180) * r];
const ar = (r, a0, a1) => arc(ox, oy, r, a0, a1, 1.9);

export function buildAdmin(C) {
  const key = 'ADMIN', P = C.part(key), M = P.M;
  const oE = (k) => gap.outE[k], oW = (k) => gap.outW[k], iE = (k) => gap.inE[k], iW = (k) => gap.inW[k];
  // the end walls of a storey stand behind the shorter of the slabs below and above
  const lo = (k) => Math.max(1, k), hi = (k) => Math.min(4, k + 1), wall = { oE: (k) => Math.min(oE(lo(k)), oE(hi(k))) - 0.7, oW: (k) => Math.max(oW(lo(k)), oW(hi(k))) + 0.7, iE: (k) => Math.min(iE(lo(k)), iE(hi(k))) - 0.9, iW: (k) => Math.max(iW(lo(k)), iW(hi(k))) + 0.9 };
  const rings = (k, w, s, d = 0) => (k < 5
    ? [[...ar(ro + d, oW(k), w), ...ar(ri - d, w, iW(k))], [...ar(ro + d, s, oE(k)), ...ar(ri - d, iE(k), s)]]
    : k === 5 ? [[...ar(ro + d, s, w), ...ar(ri - d, w, s)]]
      : [[...ar(ro + d, s, box.from), ...ar((k > 6 ? box.roof : box.slab)[1] + d, box.from, box.to), ...ar(ro + d, box.to, w), ...ar(ri - d, w, b1), ...ar((k > 6 ? box.roof : box.slab)[0] - d, b1, b0), ...ar(ri - d, b0, s)]]);

  // ---- slab edges: two pointed lips, the lower one furthest out, and a face set back between them. From its tip the underside falls
  // inwards to the level of the soffit, a strip of darker panels, widest over the passage. On the roof a low parapet stands behind
  // the upper lip.
  for (let k = 1; k <= 7; k++) for (const r of rings(k, west[k], south[k])) {
    const z = Z[k], roof = k === 7, [q, deep] = rim(k);
    M.use(LAYER.GRC, WHITE).sweep(r, [[0.68, z - 0.72], [0.68, z - 0.68], ...(roof ? [[0.28, z - 0.58], [0.22, z + 0.04], [0.46, z + 0.12], [0.46, z + 0.17], [0.02, z + 0.24], [0, z + 0.87], [-0.24, z + 0.87], [-0.24, z]] : [[0.38, z - 0.6], [0.34, z + 0.02], [0.52, z + 0.09], [0.52, z + 0.15], [0.46, z + 0.2], [-0.2, z + 0.2]])], { closed: true });
    M.use(LAYER.PANEL, roof ? BRONZE : RIM).sweep(r, [[q - 0.02, z - deep - 0.006], [0.68, z - 0.72]], { closed: true });
    M.use(LAYER.PLAIN, BRONZE, 0.02).cap(shift(r, q, { closed: true }), [], z - deep, { up: false });
    M.use(LAYER.SLABS, roof ? TONE.roof : '#a8a59d').cap(r, [], z);
  }
  // the soffits are large smooth sheets of bronze colour: a fine pale joint across every 2.8 m, one along the middle
  for (let k = 1; k <= 7; k++) {
    const h = Z[k] - rim(k)[1] - 0.005, step = (2.8 / ri) * (180 / Math.PI), cross = (a) => { const t = (a * Math.PI) / 180; M.at(ox, oy, Math.cos(t), Math.sin(t), 0).quad([ri + 0.62, h, -0.008], [ro - 0.62, h, -0.008], [ro - 0.62, h, 0.008], [ri + 0.62, h, 0.008]); };
    M.use(LAYER.POWDER, '#c4b49e');
    for (const [a0, a1] of k < 5 ? [[oW(k), west[k]], [south[k], oE(k)]] : [[south[k], west[k]]]) { for (let a = a0 + step / 2; a < a1; a += step) cross(a); M.sweep(ar((ri + ro) / 2, a0, a1), [[0.008, h], [-0.008, h]].reverse(), {}); }
  }
  { // roof: joints, glass rail
    const r = rings(7, west[7], south[7])[0];
    M.use(LAYER.SCREED, TONE.roof).cap(r, [], Z[7] + 0.02);
    const J = A.joints, z = Z[7] + 0.032, a0 = south[7] + 1.2, a1 = west[7] - 1.2;
    M.use(LAYER.POWDER, '#8f9395'); // joints of the roofing, then the rails of the window cradle
    for (const q of J.at) M.sweep(ar(q, a0, a1), [[0.025, z], [-0.025, z]], {});
    for (let a = a0 + J.step; a < a1; a += J.step) { const [x, y] = at(0, 0), t = (a * Math.PI) / 180; M.at(x, y, Math.cos(t), Math.sin(t), 0).quad([ri + 0.6, z, 0.025], [ro - 0.5, z, 0.025], [ro - 0.5, z, -0.025], [ri + 0.6, z, -0.025]); }
    for (const d of [-0.32, 0.32]) M.use(LAYER.POWDER, '#c3c8ca').sweep(ar(J.rail[0] + d, J.rail[1], J.rail[2]), [[0.045, z], [0.045, z + 0.12], [-0.045, z + 0.12], [-0.045, z]], { caps: true });
    for (const p of along(ar(J.rail[0], J.rail[1], J.rail[2]), 1.5)) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#7d8386').box(-0.07, 0.07, z, z + 0.05, -0.5, 0.5, BOTTOM);
    railing(P, r, Z[7] + 0.87, { t: -0.12, height: 1.1, post: 2.2, closed: true, ...PANE });
    for (const [a, b] of [[b0, box.from], [b1, box.to]]) { const F = Face.between(P, at(ri + 0.2, a), at(ro - 0.2, b)); F.M.use(LAYER.STUCCO, '#d5d7d5').box(0, F.len, Z[7], Z[7] + 0.45, -0.12, 0.12, BOTTOM); }
  }

  // ---- storeys
  const wEnd = [west[1] - 0.9, west[2] - 3.4, west[2] - 0.7, west[4] - 3.2, west[4] - 0.7, west[6] - 3.2, west[7] - 0.7], sEnd = [south[1] + 0.9, south[2] + 0.8, south[2] + 0.8, south[4] + 0.7, south[4] + 0.7, south[5] + 0.7, south[6] + 0.7];
  for (let k = 0; k < 7; k++) {
    const z0 = Z[k] + (k ? 0.1 : 0), z1 = Z[k + 1] - 0.85, w = wEnd[k], s = sEnd[k], opt = { seed: k * 3 + 1, tall: k === 0 || k === 6 };
    if (k < 5) {
      facade(C, P, ar(ro, wall.oW(k), w), z0, z1, opt); facade(C, P, ar(ri, w, wall.iW(k)), z0, z1, opt);
      facade(C, P, ar(ro, s, wall.oE(k)), z0, z1, opt); facade(C, P, ar(ri, wall.iE(k), s), z0, z1, opt);
      glazed(P, [at(ri, wall.iW(k)), at(ro, wall.oW(k))], z0, z1, k + 4); glazed(P, [at(ro, wall.oE(k)), at(ri, wall.iE(k))], z0, z1, k + 7);
      if (k === 1 || k === 3) { // balconies along the passage where the slab below reaches out
        const b = Z[k] + 0.2;
        railing(P, [at(ro - 1, wall.oW(k)), at(ro + 0.4, oW(k) + 0.1), at(ri - 0.4, iW(k) + 0.1), at(ri + 1, wall.iW(k))].reverse(), b, { height: 1.05, post: 2, t: -0.1, ...PANE });
        railing(P, [at(ri + 1, wall.iE(k)), at(ri - 0.4, iE(k) - 0.1), at(ro + 0.4, oE(k) - 0.1), at(ro - 1, wall.oE(k))].reverse(), b, { height: 1.05, post: 2, t: -0.1, ...PANE });
      }
    } else if (k === 5) { facade(C, P, ar(ro, s, w), z0, z1, opt); facade(C, P, ar(ri, w, s), z0, z1, opt); } else {
      facade(C, P, ar(ro, s, box.from), z0, z1, opt); facade(C, P, ar(ro, box.to, w), z0, z1, opt); facade(C, P, ar(ri, w, b1), z0, z1, opt); facade(C, P, ar(ri, b0, s), z0, z1, opt);
      const [gi, go] = box.glass; glazed(P, ar(go, box.from, box.to), z0, z1, 3, 1.5, box.roof[1] - go + 0.68, z1 - 2.2); glazed(P, ar(gi, b1, b0), z0, z1, 5, 1.5, gi - box.roof[0] + 0.68, z1 - 2.2);
      for (const [a, r0, r1] of [[box.from, ro, go], [box.to, go, ro], [b0, gi, ri], [b1, ri, gi]]) glazed(P, [at(r0, a), at(r1, a)], z0, z1, 6); // cheeks
    }
    glazed(P, [at(ro, w), at(ri, w)], z0, z1, k + 9); glazed(P, [at(ri, s), at(ro, s)], z0, z1, k + 2);
    for (const [r, a] of [[ro, w], [ri, w], [ro, s], [ri, s]]) { const [x, y] = at(r, a), t = (a * Math.PI) / 180; M.at(x, y, -Math.sin(t), Math.cos(t), 0).use(LAYER.FLUTE, STONE).box(-0.45, 0.45, z0, z1, r === ro ? -0.6 : -0.3, r === ro ? 0.3 : 0.6, TOP | BOTTOM); }
  }
  // columns under the slab ends and in the passage
  for (const [r, a] of [[ri + 3, iW(1) + 0.6], [ro - 2.4, oW(1) + 0.4], [ri + 3, iE(1) - 0.6], [ro - 2.4, oE(1) - 0.4], [ri + 10, oW(1) - 0.4], [ri + 10, oE(1) + 0.3]]) { const [x, y] = at(r, a); M.use(LAYER.GRC, WHITE).cyl(x, y, 0, Z[1] - rim(1)[1] + 0.02, 0.42, 0.42, 18, { top: false }); }

  // ---- terraces
  for (const [k, a0, a1, beds] of [[1, wEnd[1] + 0.3, west[1], A.beds[1]], [3, wEnd[3] + 0.3, west[3], A.beds[3]], [5, wEnd[5] + 0.3, west[5], A.beds[5]], [1, south[1], sEnd[1] - 0.3, A.beds.south]]) terrace(C, P, k, a0, a1, beds);

  // ---- roof boxes
  for (const [a0, a1, r0, r1, top] of A.plant) {
    const r = ccw([...ar(r1, a0, a1), ...ar(r0, a1, a0)]);
    M.use(LAYER.SEAM, '#929494').walls(r, Z[7], top - 0.35);
    M.use(LAYER.POWDER, '#7f878d').sweep(r, [[0.02, top - 0.4], [0.18, top - 0.36], [0.18, top + 0.12], [-0.3, top + 0.12], [-0.3, top - 0.1]], { closed: true });
    M.use(LAYER.SCREED, TONE.roof).cap(r, [], top - 0.1);
    for (const p of along(ar(r1, a0 + 2, a1 - 2), 5.5)) { M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.LOUVER, '#8d979e').box(-1.1, 1.1, Z[7] + 1.4, top - 1.1, -0.05, 0.05, BACK); }
    for (const p of along(ar(r0, a1 - 2, a0 + 2), 6.5)) { M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#dfe3e4').box(-0.55, 0.55, Z[7] + 0.1, Z[7] + 2.3, -0.05, 0.04, BACK | BOTTOM); }
    C.solid(key, r, Z[7], top, { walk: false });
  }
  { // open shaft in the roof of the longer box
    const [a0, a1, r0, r1] = A.shaft, r = ccw([...ar(r1, a0, a1), ...ar(r0, a1, a0)]), top = A.plant[1][4];
    M.use(LAYER.POWDER, '#3b4246').cap(r, [], top - 0.09);
    M.use(LAYER.POWDER, '#d5d9da').sweep(r, [[0.12, top - 0.1], [0.12, top + 0.32], [-0.1, top + 0.32], [-0.1, top - 0.1]], { closed: true });
  }
  for (const [x, y] of [[-118, -109.6], [-117.6, -111.4]]) { const t = Math.atan2(y - oy, x - ox); M.at(x, y, Math.cos(t), Math.sin(t), 0).use(LAYER.POWDER, '#e2e6e7').box(-0.55, 0.55, Z[7] + 0.15, Z[7] + 1.3, -0.3, 0.3, 0).use(LAYER.LOUVER, '#8d979e').box(-0.45, 0.45, Z[7] + 0.4, Z[7] + 1.2, 0.3, 0.31, BACK); }

  canopies(C, P);
  pool(C, P);

  // ---- volumes
  for (const [k, zz] of [[1, [0, Z[1]]], [2, [Z[1], Z[3]]], [4, [Z[3], Z[5]]]]) for (const r of rings(k, west[k], south[k])) C.solid(key, ccw(r), zz[0], zz[1]);
  C.solid(key, ccw(rings(5, west[6], south[5])[0]), Z[5], Z[7] + 1.2, { walk: false });
  C.addFootprint(key, ccw(rings(5, west[1], south[1])[0]));
  C.anchors.set(key, { x: -72, y: -112, h: 42 });
}

/** Stone piers and windows of changing width between two slabs, on a curved wall. */
function facade(C, P, path, z0, z1, { seed = 1, tall = false } = {}) {
  const M = P.M, L = pathLength(path), mid = (s) => { const c = cut(path, Math.max(0, s - 0.3), Math.min(L, s + 0.3)), a = c[0], b = c[c.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  if (L < 1) return;
  P.G.use(0, GLASS).under(0.4).roomType(roomAttr(tall && z0 < 1 ? ROOM.LOBBY : ROOM.OFFICE, 5.4, Math.min(12, z1 - z0 + 0.3), 8, seed)).sweep(path, [[-0.12, z0], [-0.12, z1]], { smooth: true, u0: seed * 13 });
  // after dark lamps behind the lip of the slab above draw a line round the storey and light the heads of the piers
  if (z0 > 1) { const at = (h) => shift(path, 0.17).map(([x, y]) => [x, y, h]); C.shine.line(at(z1 - 0.1), () => [0, 0, 1], 0.16, '#ffdf9a', 1.7).fall(at(z1 - 0.1), at(z1 - 3.6), '#ffd58c', 0.55); }
  let s = 0;
  const pier = (w) => { const [x, y, ux, uy] = mid(s + w / 2); M.at(x, y, ux, uy, 0).use(LAYER.FLUTE, STONE, 0.05).box(-w / 2, w / 2, z0 - 0.1, z1 + 0.05, -0.14, 0.14, BACK | TOP | BOTTOM); s += w; };
  while (s < L - 0.2) {
    const left = L - s;
    if (left < 2.4) { pier(left); break; }
    pier([0.8, 1.1, 1.5, 2.1, 0.7][Math.floor(M.rand() * 5)]);
    let w = [1.05, 1.05, 2.1, 2.1, 3.15, 4.2, 5.25][Math.floor(M.rand() * 7)] * (tall ? 1.15 : 1);
    if (s + w > L - 0.9) w = Math.max(0.6, L - s - 0.9);
    const n = Math.max(1, Math.round(w / 1.05)), d = w / n, [x, y, ux, uy] = mid(s + w / 2), F = M.at(x, y, ux, uy, 0).use(LAYER.ALU, FRAME);
    for (let i = 0; i <= n; i++) F.box(-w / 2 + i * d - 0.03, -w / 2 + i * d + 0.03, z0, z1, -0.12, 0, BACK | TOP | BOTTOM);
    for (const h of tall && z0 < 1 ? [z0 + 1, z1 - 2, z1 - 0.95] : [z0 + 0.9]) F.box(-w / 2, w / 2, h - 0.028, h + 0.028, -0.12, -0.02, BACK | LEFT | RIGHT);
    // dark blades across the panes: three in the upper part of the top storey, one under the head of the others
    if (z0 > 1) for (const h of tall ? [1.25, 1.97, 2.69] : [0.42]) F.use(LAYER.POWDER, DARK).box(-w / 2, w / 2, z1 - h - 0.1, z1 - h + 0.1, -0.12, 0.05, BACK | LEFT | RIGHT);
    if (w > 2 && z0 > 3 && M.rand() < 0.1) { // loggia with a planter
      M.use(LAYER.POWDER, '#3a4146').box(-w / 2, w / 2, z0, z1, -0.13, -0.09, BACK).use(LAYER.SHRUB, '#58773a').box(-w / 2 + 0.05, w / 2 - 0.05, z0, z0 + 0.7, -0.12, 0.3, BACK | BOTTOM);
      for (let q = -w / 2 + 0.4; q < w / 2; q += 0.7) C.tufts.push([x + ux * q + uy * 0.2, y + uy * q - ux * 0.2, z0 + 0.45, 0.34, 0]);
    }
    s += w;
  }
}

/** All-glass wall with slim posts and one rail; `over`: how far the slab above reaches out. */
function glazed(P, path, z0, z1, seed, step = 1.55, over = 0.9, rail = z0 + 0.96) {
  const M = P.M;
  P.G.use(0, '#74889a').under(over).roomType(roomAttr(z0 < 1 ? ROOM.LOBBY : ROOM.OFFICE, 6.2, Math.min(12, z1 - z0 + 0.3), 9, seed)).sweep(path, [[-0.06, z0], [-0.06, z1]], { smooth: true, u0: seed * 7 });
  for (const p of along(path, step)) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.ALU, FRAME).box(-0.035, 0.035, z0, z1, -0.06, 0.06, BACK | TOP | BOTTOM);
  M.use(LAYER.ALU, FRAME).sweep(path, [[-0.05, rail - 0.04], [0.04, rail - 0.04], [0.04, rail + 0.04], [-0.05, rail + 0.04]], {});
}

/** Planted roof terrace over slab k between two angles. */
function terrace(C, P, k, a0, a1, beds = null) {
  const M = P.M, z = Z[k], end = a1 > 60 ? a1 : a0, wall = a1 > 60 ? a0 : a1, deep = beds ? -0.5 : -0.3;
  const edge = a1 > 60 ? [...ar(ro, wall, end), ...ar(ri, end, wall)] : [...ar(ri, wall, end), ...ar(ro, end, wall)];
  M.use(LAYER.GRC, WHITE).sweep(edge, [[0.44, z + 0.18], [0.44, z + 0.62], [0.28, z + 0.62], [0.28, z]], {});
  railing(P, edge, z + 0.62, { t: 0.36, height: 0.7, post: 2.1, ...PANE });
  M.use(LAYER.SOIL, '#5c4f40').sweep(edge, [[0.28, z + 0.45], [deep, z + 0.45]], {}).use(LAYER.GRC, PLANTER).sweep(edge, [[deep, z + 0.5], [deep - 0.1, z + 0.5], [deep - 0.1, z]], {});
  M.use(LAYER.SHRUB, '#414d26', 0.1).sweep(edge, [[0.26, z + 0.45], [0.2, z + 0.75], [deep + 0.22, z + 0.85], [deep + 0.02, z + 0.45]], { smooth: true });
  for (const p of along(edge, 0.62)) { const h = M.rand(), t = h < 0.4 ? 0.46 : -0.08; C.tufts.push([p[0] + p[3] * t, p[1] - p[2] * t, z + (h < 0.4 ? 0.62 : 0.7), 0.42 + 0.3 * M.rand(), h < 0.4 ? 1 : h > 0.86 ? 3 : 0]); }
  if (beds) {
    for (const [i, b] of beds.entries()) {
      const r = ccw(b);
      M.use(LAYER.GRC, PLANTER).sweep(r, [[0.1, z], [0.1, z + 0.5], [-0.1, z + 0.5], [-0.1, z + 0.3]], { closed: true });
      planted(C, M, r, z + 0.46, { red: [0.4, 0, 0.25][i % 3] });
    }
    return;
  }
  // raised beds across the terrace
  const span = Math.abs(end - wall), n = Math.max(1, Math.round((span * Math.PI * 54) / 180 / 4.2));
  for (let i = 0; i < n; i++) for (const [q0, q1] of i % 2 ? [[0.16, 0.42], [0.62, 0.86]] : [[0.3, 0.72]]) {
    const c = Math.min(wall, end) + (span * (i + 0.6)) / (n + 0.25), da = 0.95, r0 = ri + (ro - ri) * q0, r1 = ri + (ro - ri) * q1, r = ccw([...ar(r1, c - da, c + da), ...ar(r0, c + da, c - da)]);
    M.use(LAYER.GRC, PLANTER).sweep(r, [[0.1, z], [0.1, z + 0.5], [-0.08, z + 0.5], [-0.08, z + 0.3]], { closed: true });
    planted(C, M, r, z + 0.46, { red: [0, 0.35, 0.2][i % 3] });
  }
}

function canopies(C, P) {
  const M = P.M, z = Z[1] - 0.62;
  // long glass roof over the drive on the plaza side, a short one east of the passage
  for (const [a0, a1, r0, r1] of [[72.4, 141.6, 40, ri - 0.7], [23.2, 26.6, 40, ri - 0.7]]) {
    const inner = ar(r0, a1, a0), outer = ar(r1, a1, a0);
    M.use(LAYER.POWDER, WHITE).sweep(inner, [[0.02, z - 0.2], [0.12, z - 0.2], [0.12, z + 0.1], [-0.1, z + 0.1], [-0.1, z - 0.2], [0.02, z - 0.2]], { caps: true });
    strip(P.T.use(0, '#b9d6d4'), inner, outer, z + 0.02, z + 0.2);
    for (const p of along(inner, 1.5)) { const F = M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#dfe2e0'); F.box(-0.04, 0.04, z - 0.14, z + 0.02, -(r1 - r0), 0, 0); }
    for (const f of [0.33, 0.66]) M.sweep(ar(r0 + (r1 - r0) * f, a1, a0), [[0.03, z - 0.06], [0.03, z + 0.05], [-0.03, z + 0.05], [-0.03, z - 0.06]], {});
    for (const p of along(inner, 12, { inset: 4 })) C.lampSpots.push({ x: p[0] - p[3] * 1.5, y: p[1] + p[2] * 1.5, h: z - 0.3, r: 9, color: '#ffe6c4', power: 1 });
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

/** Long basin with water plants in the passage. */
function pool(C, P) {
  const M = P.M, r = ccw([[-75.8, -124.4], [-80.6, -121.6], [-70.8, -99.9], [-67, -102.3]]);
  const g = new THREE.ShapeGeometry(new THREE.Shape(r.map((p) => new THREE.Vector2(p[0], p[1])))); g.rotateX(-Math.PI / 2); g.translate(0, 0.16, 0);
  const w = new THREE.Mesh(g, waterMaterial({ color: '#3f4a3d', deep: '#28312a', scale: 1.6 })); w.receiveShadow = true; w.matrixAutoUpdate = false; C.groups.water.add(w);
  M.use(LAYER.STONE, '#8b8d8b').sweep(r, [[0.35, -0.05], [0.35, 0.36], [0, 0.36], [0, 0.1]], { closed: true });
  for (const [f, q] of [[0.2, 0.3], [0.34, 0.65], [0.5, 0.35], [0.62, 0.7], [0.8, 0.4], [0.88, 0.62]]) {
    const x = -78.2 + 9.4 * f + (q - 0.5) * 3, y = -123 + 17.8 * f - (q - 0.5) * 1.6;
    M.use(LAYER.STUCCO, '#6f726c').cyl(x, y, 0, 0.3, 0.62, 0.62, 14); M.use(LAYER.SOIL, '#4d4236').cyl(x, y, 0.3, 0.31, 0.54, 0.54, 12);
    C.tufts.push([x, y, 0.28, 0.62, 3], [x + 0.3, y - 0.2, 0.28, 0.5, 3]);
  }
  C.addBlocker(r, 0.2, C.walkBlockers, [], { top: 0.4 });
  const row = ccw([[-70.9, -99.5], [-65.5, -102.7], [-65.2, -102.2], [-70.6, -99]]); // clipped hedge across its northern end
  M.use(LAYER.SHRUB, '#4a5a2a').cap(row, [], 0.75).sweep(row, [[0.02, 0], [0, 0.75]], { closed: true });
  // beds with dark edges; the palms belong to trees.js
  for (const b of PASSAGE_BEDS) {
    const q = spline(ccw(b), { closed: true, step: 0.8, straight: 11 });
    M.use(LAYER.STONE, '#6d605a').sweep(q, [[0.22, -0.05], [0.22, 0.36], [0, 0.36], [0, 0.2]], { closed: true });
    M.use(LAYER.GRASS, '#5f7a3c').cap(q, [], 0.26);
    for (const [x, y] of scatter(q, 1.5, () => M.rand(), { gap: 0.8, margin: 0.4 })) C.tufts.push([x, y, 0.22, 0.4 + 0.4 * M.rand(), M.rand() < 0.4 ? 3 : 0]);
    C.addBlocker(q, 0.1, C.walkBlockers, [], { top: 0.4 });
  }
  { // kiosk
    const [x, y, k] = KIOSK;
    M.use(LAYER.PANEL, '#f4f5f4').cyl(x, y, 3.05, 3.2, k, k + 0.12, 40, { bottom: true }).cyl(x, y, 3.2, 3.32, k + 0.12, k - 0.3, 40);
    for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2 + 0.3; M.cyl(x + Math.cos(t) * (k - 0.75), y + Math.sin(t) * (k - 0.75), 0, 3.05, 0.09, 0.09, 10, { top: false }); }
    P.G.use(0, '#a9b8b8').roomType(roomAttr(ROOM.SHOP, 4, 3, 4, 5)).sweep(ellipse(x, y, k - 0.95, k - 0.95, 0, 24, 40, 320), [[0, 0.1], [0, 2.95]], { smooth: true });
    M.use(LAYER.POWDER, '#e9ebea').sweep(ellipse(x, y, k - 0.9, k - 0.9, 0, 24, 40, 320), [[0.05, 0], [0.05, 1.05], [-0.1, 1.05], [-0.1, 0]], {});
    C.addBlocker(ellipse(x, y, k - 0.8, k - 0.8, 0, 16), 0, C.walkBlockers, [], { top: 3 });
    C.solid('ADMIN', ellipse(x, y, k, k, 0, 20), 2.9, 3.3, { walk: false, pick: false });
  }
}
