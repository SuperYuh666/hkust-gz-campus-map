// Kit for rooms that are seen from inside: walls with openings, glazing, doors, light lines, railings of woven wire, screens and nets,
// furniture, and the plan one walks by. A room is outlined with itself on the right of the line (clockwise on the map).
//
// `Interior` collects one room: what stands in it, what hangs from its ceiling (taken away in the cutaway view), its glass, and all
// that its own light is worked out from (render/room.js). It is drawn only when somebody is inside, looks in through one of its
// openings from near by, or has the building cut open.
import * as THREE from 'three';
import { Mesher } from './mesher.js';
import { along } from './facade.js';
import { LAYER, FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM } from './mesher.js';
import { surfaceMaterial } from '../materials/surfaces.js';
import { clearMaterial, daylightMaterial } from '../materials/glass.js';
import { campusLit, roomUniforms } from '../render/chunks.js';
import { CASTERS } from '../render/sun.js';
import { line, netTexture } from './pictures.js';
import { pointInRing, distToRing, distToSegment, bbox, offsetRing } from '../geo-utils.js';

export const TINT = { white: '#ecebe8', shade: '#dcdcd9', alu: '#d3d7d8', steel: '#d6d8d7', dark: '#2b3035', black: '#1b1e21', grey: '#8d9599', timber: '#c79a62', orange: '#e8742a' };

export const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
/** Unit vector from a to b, and how far that is. */
const dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]; };
/** The writer set to the line from a to b: s along it, t to its right, into the room. */
export const face = (M, a, b, h = 0) => { const [x, y] = dir(a, b); return M.at(a[0], a[1], x, y, h); };
export const beside = (a, b, s, t = 0) => { const [x, y] = dir(a, b); return [a[0] + x * s + y * t, a[1] + y * s - x * t]; };

// ------------------------------------------------------------------ walls, glass, doors
/** Wall from a to b with openings [from, to, sill, head, bare] cut out of it, whose edges reach `deep` behind it, unless they are `bare`. */
export function wall(M, a, b, z0, z1, openings = [], deep = 0.2) {
  const l = dir(a, b)[2]; face(M, a, b);
  let s = 0;
  for (const [p, q, h0, h1, bare] of [...openings].sort((u, v) => u[0] - v[0])) {
    if (p > s + 1e-4) M.rect(s, p, z0, z1);
    if (h0 > z0 + 1e-3) M.rect(p, q, z0, h0);
    if (h1 < z1 - 1e-3) M.rect(p, q, h1, z1);
    if (deep && !bare) {
      M.quad([p, h0, 0], [p, h0, -deep], [p, h1, -deep], [p, h1, 0]).quad([q, h0, -deep], [q, h0, 0], [q, h1, 0], [q, h1, -deep]).quad([p, h1, -deep], [q, h1, -deep], [q, h1, 0], [p, h1, 0]);
      if (h0 > z0 + 1e-3) M.quad([p, h0, 0], [q, h0, 0], [q, h0, -deep], [p, h0, -deep]);
    }
    s = q;
  }
  if (s < l - 1e-4) M.rect(s, l, z0, z1);
  return M;
}

/** Glass between two places of a wall in a frame of slim sections: `cols` panes across, or a list of places where posts stand between them; level bars at `rows`. */
export function glazing(M, T, a, b, s0, s1, z0, z1, { cols = 4, rows = [], w = 0.06, d = 0.1, t = 0, tone = TINT.white, tint = '#dfeae9', pane = true } = {}) {
  const F = face(M.use(LAYER.POWDER, tone), a, b);
  for (const x of Array.isArray(cols) ? [s0, ...cols, s1] : Array.from({ length: cols + 1 }, (_, i) => s0 + ((s1 - s0) * i) / cols)) { const s = Math.min(s1 - w, Math.max(s0, x - w / 2)); F.box(s, s + w, z0, z1, t - d / 2, t + d / 2, TOP | BOTTOM); }
  for (const z of [z0, ...rows, z1 - w]) F.box(s0, s1, z, z + w, t - d / 2 + 0.006, t + d / 2 - 0.006, LEFT | RIGHT);
  if (pane && T) face(T.use(0, tint), a, b).rect(s0, s1, z0, z1, t);
  return M;
}

/** Closed door in a wall: leaves standing `back` behind its face in a frame, with pulls or levers. `lite`: a narrow window in each leaf; `kick`: a plate of steel at its foot, or the colour of it. */
export function door(M, a, b, s0, s1, z0, h, { leaves = s1 - s0 > 1.3 ? 2 : 1, tone = TINT.white, frame = '#c9cdce', back = 0.08, lite = false, layer = LAYER.POWDER, kick = false } = {}) {
  const F = face(M.use(LAYER.POWDER, frame), a, b), f = 0.05, z1 = z0 + h, w = (s1 - s0 - 2 * f) / leaves;
  F.box(s0, s0 + f, z0, z1, -back - 0.02, 0.015, BACK | BOTTOM | TOP).box(s1 - f, s1, z0, z1, -back - 0.02, 0.015, BACK | BOTTOM | TOP).box(s0, s1, z1 - f, z1, -back - 0.02, 0.016, BACK | TOP);
  M.use(layer, tone);
  for (let i = 0; i < leaves; i++) F.rect(s0 + f + i * w + 0.004, s0 + f + (i + 1) * w - 0.004, z0 + 0.008, z1 - f - 0.004, -back);
  M.use(LAYER.STUCCO, '#3a4044').rect(s0 + f, s1 - f, z0, z1 - f, -back - 0.012);
  for (let i = 0; i < leaves; i++) {
    const p = s0 + f + i * w, right = leaves > 1 ? i === 0 : true, x = right ? p + w - 0.09 : p + 0.09;
    M.use(LAYER.BRUSHED, '#c5c9ca').box(x - 0.022, x + 0.022, z0 + 0.96, z0 + 1.16, -back, -back + 0.012, BACK).box(right ? x - 0.13 : x - 0.01, right ? x + 0.01 : x + 0.13, z0 + 1.045, z0 + 1.065, -back + 0.035, -back + 0.055).box(x - 0.01, x + 0.01, z0 + 1.045, z0 + 1.065, -back + 0.012, -back + 0.04, BACK | FRONT);
    if (kick) { if (kick !== true) M.use(LAYER.BRUSHED, kick); M.rect(p + 0.03, p + w - 0.03, z0 + 0.03, z0 + 0.28, -back + 0.004); }
    if (lite) M.use(LAYER.GLOSS, '#3c484d').rect(right ? x - 0.32 : x + 0.16, right ? x - 0.16 : x + 0.32, z0 + 1.0, z0 + 1.95, -back + 0.004);
  }
  return M;
}

/** Door of a hydrant in the wall a→b, from u to v and from z0 to z1: two fields in a frame of light metal that meet at y, red writing on both; gives the two cards that have to be printed. */
export function hydrant(M, prints, a, b, u, v, z0, z1, y) {
  const F = face(M.use(LAYER.POWDER, '#b3b9ba'), a, b).box(u, v, z0, z1, 0, 0.024, BACK), red = '#c43328', cards = (prints.hydrant ||= [
    prints.add(190, 280, (g, x, h) => { g.clearRect(0, 0, x, h); g.fillStyle = '#a9b1b5'; g.fillRect(40, 6, x - 80, 34); for (let i = 0; i < 2; i++) { g.fillStyle = 'rgba(196, 51, 40, 0.7)'; g.fillRect(50, 14 + i * 11, 40 + 26 * i, 5); } line(g, '消火栓', x / 2, h * 0.41, 50, red, { align: 'center' }); line(g, 'FIRE HYDRANT', x / 2, h * 0.52, 15, red, { align: 'center' }); line(g, '火警119', x / 2, h * 0.68, 25, red, { align: 'center' }); g.fillStyle = red; g.fillRect(4, h * 0.8, x - 8, 50); g.fillStyle = '#f0c33a'; g.fillRect(4, h * 0.8 + 8, x - 8, 3); g.fillStyle = '#e9e6e0'; for (let i = 0; i < 5; i++) g.fillRect(11 + i * 34, h * 0.8 + 17, 29, 22); }),
    prints.add(190, 110, (g, x, h) => { g.clearRect(0, 0, x, h); line(g, '灭火器', x / 2, h * 0.42, 44, red, { align: 'center' }); line(g, 'FIRE EXTINGUISHER', x / 2, h * 0.72, 13, red, { align: 'center' }); }),
  ]);
  F.use(LAYER.POWDER, '#c6cccd').rect(u + 0.045, v - 0.045, y + 0.015, z1 - 0.045, 0.0282).rect(u + 0.045, v - 0.045, z0 + 0.04, y - 0.015, 0.0282).use(LAYER.STUCCO, '#2b2f31'); for (const z of [y + 0.34, z0 + 0.22]) F.box(u + 0.012, u + 0.034, z, z + 0.11, 0.024, 0.036, BACK);
  return [[beside(a, b, u + 0.05, 0.0325), beside(a, b, v - 0.05, 0.0325), y + 0.02, z1 - 0.05, cards[0]], [beside(a, b, u + 0.05, 0.0325), beside(a, b, v - 0.05, 0.0325), z0 + 0.05, y - 0.02, cards[1]]];
}

/** Fire alarm in the wall a→b at x: an oval sounder with a lens of grey glass in its lower half and, under it or at xb, a red button behind a white label. Heights of their middles over the floor f. */
export function alarm(M, a, b, x, f, zs = 2.3, zb = 1.395, xb = x) {
  const n = 16, out = (z) => 0.054 + 0.17 * (z - f - zs), at = (k, q, o = null) => { const g = (k / n) * Math.PI * 2, z = f + zs + 0.074 * q * Math.sin(g); return [x + 0.05 * q * Math.cos(g), z, o ?? out(z)]; }, F = face(M.use(LAYER.GLOSS, '#b02b32'), a, b);
  for (let k = 0; k < n; k++) F.quad(at(k, 1, 0.035), at(k, 1, 0), at(k + 1, 1, 0), at(k + 1, 1, 0.035)).quad(at(k, 0.84), at(k, 1, 0.035), at(k + 1, 1, 0.035), at(k + 1, 0.84)).quad(at(k, 0), at(k, 0.84), at(k + 1, 0.84), at(k + 1, 0));
  const lens = (k) => { const g = Math.PI * (1 + k / 8), z = f + zs - 0.004 + 0.036 * Math.sin(g); return [x + 0.036 * Math.cos(g), z, out(z) + 0.003]; }, c = [x, f + zs - 0.004, out(f + zs - 0.004) + 0.003]; F.use(LAYER.GLOSS, '#a3a5a4'); for (let k = 0; k < 8; k++) F.quad(c, lens(k), lens(k + 1), c);
  F.use(LAYER.POWDER, '#b02b32').box(xb - 0.045, xb + 0.045, f + zb - 0.045, f + zb + 0.045, 0, 0.042, BACK).use(LAYER.POWDER, '#ece9e2').rect(xb - 0.03, xb + 0.03, f + zb - 0.018, f + zb + 0.016, 0.0456);
}

/**
 * Heap under a sheet: an uneven mound, half as long as a and half as deep as b, h high over z. `at` gives the place on the map of one beside its middle, `r` random numbers;
 * steep: how upright its sides are (1: a dome); crease: depth of the sharp folds that run down foil or a tarpaulin, as a share of its size, instead of a smooth cover.
 */
export function mound(M, at, r, a, b, z, h, { steep = 1, crease = 0 } = {}) {
  const [n, m] = crease ? [40, 9] : [30, 9], wave = Array.from({ length: 6 }, (_, k) => [2 + k * 2, r() * 7, 0.09 / (1 + k * 0.5)]), fold = Array.from({ length: n }, (_, i) => (i % 2 ? 1 : -1) * crease * (0.3 + 0.7 * r()));
  const q = Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n }, (_, i) => {
    const g = ((i + (crease && j ? 0.7 * (r() - 0.5) : 0)) / n) * Math.PI * 2, f = j / m, o = Math.cos(f * Math.PI * 0.5) ** (0.7 / steep) * (1 + wave.reduce((x, [k, p, y]) => x + y * Math.sin(k * g + p + f * 3), 0) + fold[(i + (j >> 2)) % n]);
    return [...at(Math.cos(g) * a * o, Math.sin(g) * b * o), z + h * Math.sin(f * Math.PI * 0.5) ** 1.2 + (j && !(crease && j === m) ? (0.05 + crease * 0.6 * h) * (r() - 0.5) : 0)];
  }));
  if (!crease) { M.grid(n, m, (u, v) => q[Math.round(v * m)][Math.round(u * n) % n], { flip: true }); return; }
  const [cx, cy] = at(0, 0), p = (j, i) => { const [x, y, h2] = q[j][i % n]; return [x, h2, -y]; }; M.at(0, 0, 1, 0, 0);
  const facet = (A, B, D) => { const [u, v, w] = [B, D, A].map((c, k) => c.map((e, l) => e - (k < 2 ? A[l] : [cx, z, -cy][l]))); (u[1] * v[2] - u[2] * v[1]) * w[0] + (u[2] * v[0] - u[0] * v[2]) * w[1] + (u[0] * v[1] - u[1] * v[0]) * w[2] < 0 ? M.quad(A, D, B, A) : M.quad(A, B, D, A); };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const [A, B, D, E] = [p(j, i), p(j, i + 1), p(j + 1, i + 1), p(j + 1, i)]; if (j === m - 1) facet(A, B, D); else if ((i + j) % 2) { facet(A, B, E); facet(B, D, E); } else { facet(A, B, D); facet(A, D, E); } }
}

/** Leaf of a door from its hinge to its free edge, open or shut: painted metal round a narrow pane [width, sill, head], a plate of steel at the foot, a lever on either side (`lever`: its height, 0 for a leaf that has none). A plain one has neither pane nor plate. */
export function leaf(M, T, a, b, z0, z1, { tone = '#e9e8e4', share = 0.6, pane = [0.13, 0.36, 1.8], kick = 0.29, lever = 1.03 } = {}) {
  const l = dir(a, b)[2], F = () => face(M, a, b), lo = z0 + 0.012, u0 = l * share, out = (o, n0, n1) => (o > 0 ? [n0, n1] : [-n1, -n0]); M.use(LAYER.POWDER, tone);
  if (!pane) F().box(0, l, lo, z1, -0.022, 0.022, 0); else {
    const u1 = u0 + pane[0], [y0, y1] = [z0 + pane[1], z0 + pane[2]]; F().box(0, u0, lo, z1, -0.022, 0.022, 0).box(u1, l, lo, z1, -0.022, 0.022, 0).box(u0, u1, lo, y0, -0.022, 0.022, LEFT | RIGHT).box(u0, u1, y1, z1, -0.022, 0.022, LEFT | RIGHT); face(T.use(0, '#d9e3e2'), a, b).rect(u0, u1, y0, y1, 0);
  }
  M.use(LAYER.BRUSHED, '#bfc1bf'); if (kick) for (const o of [-1, 1]) F().box(0.02, l - 0.02, lo + 0.01, lo + kick, ...out(o, 0.022, 0.025)); if (lever) for (const o of [-1, 1]) F().box(l - 0.105, l - 0.045, z0 + lever - 0.17, z0 + lever + 0.09, ...out(o, 0.022, 0.034)).box(l - 0.2, l - 0.065, z0 + lever - 0.01, z0 + lever + 0.01, ...out(o, 0.061, 0.079)).box(l - 0.085, l - 0.065, z0 + lever - 0.01, z0 + lever + 0.01, ...out(o, 0.034, 0.065));
  return M;
}

/** Leaf of a glass door from its hinge to its free edge: frame of alloy or steel, a ribbon at the height of the hand, long pulls (`pull` < 0: at the hinge). Heights are those over the ground outside. */
export function glassLeaf(M, T, a, b, z0, z1, { tone = '#e3e6e5', layer = LAYER.POWDER, w = 0.075, foot = 0.12, pull = 0, grip: [g0, g1] = [0.75, 1.75], frost = false, ribbon = 1.12, stripe = '#155a9c' } = {}) {
  const l = dir(a, b)[2]; face(M.use(layer, tone), a, b).box(0, w, z0, z1, -0.024, 0.024, 0).box(l - w, l, z0, z1, -0.024, 0.024, 0).box(w, l - w, z0, z0 + foot, -0.024, 0.024, LEFT | RIGHT).box(w, l - w, z1 - w, z1, -0.024, 0.024, LEFT | RIGHT);
  const [film, over] = frost === true ? ['#eceae6', ribbon] : [frost, z1 - w]; if (frost) face(M.use(LAYER.PLASTER, film), a, b).box(w, l - w, z0 + foot, over, -0.005, 0.005, LEFT | RIGHT | TOP | BOTTOM); // `frost`: white film on the lower half, or film of this tone all over
  if (frost === true || !frost) face(T.use(0, '#e2ecea'), a, b).rect(w, l - w, frost ? ribbon : z0 + foot, z1 - w, 0);
  if (stripe) face(M.use(LAYER.PLASTER, stripe), a, b).box(w, l - w, ribbon, ribbon + 0.1, -0.006, 0.006, LEFT | RIGHT | TOP | BOTTOM);
  if (pull) { const x = l - w / 2 - (pull < 0 ? l - w : 0); face(M.use(LAYER.BRUSHED, '#c9cbca'), a, b); for (const m of [-1, 1]) { M.box(x - 0.014, x + 0.014, g0, g1, m * 0.07 - 0.014, m * 0.07 + 0.014); for (const z of [g0 + 0.12, g1 - 0.12]) M.box(x - 0.008, x + 0.008, z - 0.008, z + 0.008, Math.min(m * 0.024, m * 0.06), Math.max(m * 0.024, m * 0.06), FRONT | BACK); } }
  return M;
}

// ------------------------------------------------------------------ lines along a path
/** Band beside a line of map points: from n0 to n1 beside it (to its right), z0 to z1. */
export const band = (M, line, n0, n1, z0, z1, closed = false) => M.sweep(line, [[n0, z0], [n1, z0], [n1, z1], [n0, z1], [n0, z0]], { caps: !closed, closed });

/** Vertical strips along a line with texture coordinates in tiles of `tile` metres (nets, woven wire), or once across all of it (screens). `axis`: they stand round this place. */
export function curtain(lines, tile = 0, axis = null) {
  const pos = [], uv = [], idx = [];
  for (const { pts, z0, z1 } of lines) {
    let d = 0; const total = pts.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = pos.length / 3; if (l < 1e-4) continue;
      const lo = (j) => (Array.isArray(z0) ? z0[j] : z0), hi = (j) => (Array.isArray(z1) ? z1[j] : z1), u0 = tile ? d / tile : d / total, u1 = tile ? (d + l) / tile : (d + l) / total, v = (h) => (tile ? h / tile : 0);
      pos.push(a[0], lo(i - 1), -a[1], b[0], lo(i), -b[1], b[0], hi(i), -b[1], a[0], hi(i - 1), -a[1]);
      uv.push(u0, v(lo(i - 1)), u1, v(lo(i)), u1, tile ? v(hi(i)) : 1, u0, tile ? v(hi(i - 1)) : 1); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); d += l;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (axis) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i) - axis[0], z = p.getZ(i) + axis[1], l = Math.hypot(x, z); n.setXYZ(i, x / l, 0, z / l); } }
  return g;
}

/** Upright rectangles with fields of one sheet of pictures: [a, b, z0, z1, field], read from the right of the line from a to b; or [three corners from the lower left one round, field] in map coordinates and height. */
export function cards(list) {
  const pos = [], uv = [], idx = [];
  for (const q of list) {
    const flat = q.length === 2, [u0, v0, u1, v1] = q[q.length - 1], k = pos.length / 3; let p;
    if (flat) { const [a, b, c] = q[0]; p = [a, b, c, a.map((x, i) => x + c[i] - b[i])]; } else { const [a, b, z0, z1] = q; p = [[...a.slice(0, 2), z0], [...b.slice(0, 2), z0], [...b.slice(0, 2), z1], [...a.slice(0, 2), z1]]; }
    for (const [x, y, z] of p) pos.push(x, z, -y); uv.push(u0, v0, u1, v0, u1, v1, u0, v1); idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** Letters of a heavy sans serif, built from upright plates: each a list of four-cornered pieces in units of the letter height. */
const GLYPHS = (() => {
  const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], W = 0.23;
  // ring of an ellipse from angle a to angle b (degrees, counter-clockwise from the right)
  const ring = (cx, cy, rx, ry, w, a, b, n = 10) => Array.from({ length: n }, (_, i) => { const p = (t, k) => { const r = ((a + ((b - a) * t) / n) * Math.PI) / 180; return [cx + Math.cos(r) * (rx - k * w), cy + Math.sin(r) * (ry - k * w * 0.9)]; }; return [p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1)]; });
  const lean = (x0, y0, x1, y1, w = W) => [[x0, y0], [x0 + w, y0], [x1 + w, y1], [x1, y1]];
  return {
    H: [0.72, box(0, W, 0, 1), box(0.72 - W, 0.72, 0, 1), box(W, 0.72 - W, 0.39, 0.61)], I: [W, box(0, W, 0, 1)],
    G: [0.76, ...ring(0.39, 0.5, 0.39, 0.51, W, 42, 322, 18), box(0.5, 0.76, 0.32, 0.53), box(0.55, 0.76, 0.08, 0.34)],
    B: [0.68, box(0, W, 0, 1), box(W, 0.4, 0.8, 1), box(W, 0.42, 0, 0.2), box(W, 0.42, 0.42, 0.6), ...ring(0.38, 0.73, 0.27, 0.27, 0.21, -90, 90, 8), ...ring(0.4, 0.29, 0.28, 0.29, 0.21, -90, 90, 8)],
    A: [0.82, lean(0, 0, 0.29, 1), lean(0.82 - W, 0, 0.3, 1), box(0.22, 0.6, 0.18, 0.37)], Y: [0.78, box(0.275, 0.505, 0, 0.46), lean(0.275, 0.4, 0, 1), lean(0.275, 0.4, 0.55, 1)],
    S: [0.62, ...ring(0.31, 0.72, 0.31, 0.29, W * 0.95, 30, 270, 12), ...ring(0.31, 0.29, 0.31, 0.3, W * 0.95, -150, 90, 12)], U: [0.7, box(0, W, 0.34, 1), box(0.7 - W, 0.7, 0.34, 1), ...ring(0.35, 0.35, 0.35, 0.36, W, 180, 360, 12)],
    M: [0.94, box(0, W, 0, 1), box(0.94 - W, 0.94, 0, 1), lean(0.36, 0.25, 0.02, 1, 0.22), lean(0.36, 0.25, 0.7, 1, 0.22)], R: [0.7, box(0, W, 0, 1), box(W, 0.4, 0.8, 1), box(W, 0.4, 0.38, 0.57), ...ring(0.38, 0.69, 0.3, 0.31, 0.21, -90, 90, 9), lean(0.44, 0, 0.26, 0.42)],
    P: [0.68, box(0, W, 0, 1), box(W, 0.4, 0.8, 1), box(W, 0.4, 0.38, 0.57), ...ring(0.38, 0.69, 0.3, 0.31, 0.21, -90, 90, 9)], N: [0.74, box(0, W, 0, 1), box(0.74 - W, 0.74, 0, 1), lean(0.51, 0, 0, 1)], E: [0.58, box(0, W, 0, 1), box(W, 0.58, 0.8, 1), box(W, 0.55, 0.4, 0.59), box(W, 0.58, 0, 0.2)], W: [1.06, lean(0.2, 0, 0, 1, 0.22), lean(0.2, 0, 0.42, 1, 0.22), lean(0.64, 0, 0.42, 1, 0.22), lean(0.64, 0, 0.84, 1, 0.22)],
    1: [0.42, box(0.19, 0.42, 0, 1), lean(0, 0.68, 0.19, 0.99, 0.2)], 2: [0.62, ...ring(0.31, 0.7, 0.31, 0.31, W, -8, 165, 10), [[0, 0.2], [0.27, 0.2], [0.62, 0.62], [0.36, 0.6]], box(0, 0.62, 0, 0.21)],
    3: [0.62, ...ring(0.31, 0.73, 0.29, 0.27, W * 0.9, -80, 160, 11), ...ring(0.31, 0.29, 0.31, 0.29, W * 0.9, -160, 80, 11)], 4: [0.68, box(0.36, 0.36 + W, 0, 1), box(0, 0.68, 0.2, 0.4), lean(0, 0.4, 0.32, 1, 0.2)],
    O: [0.78, ...ring(0.39, 0.5, 0.39, 0.51, W, 0, 360, 20)], C: [0.74, ...ring(0.39, 0.5, 0.39, 0.51, W, 48, 312, 16)], D: [0.73, box(0, W, 0, 1), box(W, 0.37, 0.8, 1), box(W, 0.37, 0, 0.2), ...ring(0.35, 0.5, 0.38, 0.5, 0.22, -90, 90, 12)],
    F: [0.56, box(0, W, 0, 1), box(W, 0.56, 0.8, 1), box(W, 0.52, 0.4, 0.59)], 6: [0.64, ...ring(0.32, 0.31, 0.32, 0.31, W * 0.9, 0, 360, 16), lean(0.0, 0.32, 0.27, 1, 0.24)], 9: [0.64, ...ring(0.32, 0.69, 0.32, 0.31, W * 0.9, 0, 360, 16), lean(0.13, 0, 0.4, 0.68, 0.24)], '-': [0.36, box(0.03, 0.33, 0.4, 0.58)],
    '&': [0.76, ...ring(0.32, 0.76, 0.24, 0.24, 0.17, 0, 360, 16), ...ring(0.3, 0.27, 0.3, 0.27, 0.19, 60, 350, 14), lean(0.54, 0, 0.16, 0.72, 0.2)],
  };
})();
/** Raised letters standing on a wall. `at(s)` gives [x, y, ux, uy] for a distance along it (written from left to right for a reader before it); `glow`: their faces shine. */
export function letters(M, text, at, s, z, size, { depth = 0.1, off = 0.04, gap = 0.14, lean = 0, wide = 1, tone = '#fbfcfb', side = '#23282b', glow = true } = {}) { // lean, wide: slanting and broader letters
  for (const c of text) {
    const g = GLYPHS[c]; if (!g) { s += size * 0.35; continue; }
    const [w, ...parts] = g, [x, y, ux, uy] = at(s + (w * wide * size) / 2), F = M.at(x, y, ux, uy, z), t1 = off + depth, q = (p) => [((p[0] - w / 2) * wide + lean * p[1]) * size, p[1] * size];
    M.use(glow ? LAYER.GLOW : LAYER.POWDER, tone); for (const p of parts) F.quad(...(area2(p) > 0 ? p : [...p].reverse()).map((v) => [...q(v), t1]));
    M.use(LAYER.POWDER, side); for (const p of parts) { const r = (area2(p) > 0 ? p : [...p].reverse()).map(q); for (let i = 0; i < 4; i++) { const [u, v] = [r[i], r[(i + 1) % 4]]; if (Math.hypot(v[0] - u[0], v[1] - u[1]) > 1e-3) F.quad([...u, off], [...v, off], [...v, t1 - 0.004], [...u, t1 - 0.004]); } }
    s += (w * wide + gap) * size;
  }
  return s;
}
const area2 = (p) => p.reduce((a, q, i) => a + q[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * q[1], 0);
export const lettersWide = (text, size, gap = 0.14) => [...text].reduce((a, c) => a + (GLYPHS[c] ? GLYPHS[c][0] + gap : 0.35) * size, -gap * size);

// ------------------------------------------------------------------ furniture
/** Pieces that stand about in workshops. `P(a, b)` turns a place in the room into map coordinates; angles in radians against its first axis. */
export function furniture(R, P) {
  const { I, T } = R, O = P(0, 0), [ex, ey] = dir(O, P(1, 0));
  const turn = (a, b, deg, M = I, z = 0) => { const p = P(a, b), c = Math.cos(deg), s = Math.sin(deg), f = [P(0, 1)[0] - O[0], P(0, 1)[1] - O[1]]; return M.at(p[0], p[1], ex * c + f[0] * s, ey * c + f[1] * s, z); };
  const castor = (F, s, t, z) => { I.use(LAYER.RUBBER, '#24272a'); F().box(s - 0.022, s + 0.022, z, z + 0.075, t - 0.035, t + 0.035); };
  const kit = {
    /** Timber table on black legs with castors. */
    table(a, b, deg, z, { l = 1.8, w = 0.9, h = 0.76, top = TINT.timber, leg = TINT.black, wheels = true } = {}) {
      const F = () => turn(a, b, deg, I, z); I.use(LAYER.VENEER, top); F().box(-l / 2, l / 2, h - 0.045, h, -w / 2, w / 2);
      I.use(LAYER.POWDER, leg); for (const s of [-1, 1]) { F().box(s * (l / 2 - 0.2) - 0.03, s * (l / 2 - 0.2) + 0.03, h - 0.105, h - 0.045, -w / 2 + 0.06, w / 2 - 0.06, TOP); for (const t of [-1, 1]) { const x0 = s * (l / 2 - 0.2), x1 = s * (l / 2 - 0.06), y0 = t * (w / 2 - 0.12), y1 = t * (w / 2 - 0.02); F().quad([x1 - 0.028, 0.08, y1], [x1 + 0.028, 0.08, y1], [x0 + 0.028, h - 0.05, y0], [x0 - 0.028, h - 0.05, y0]).quad([x1 + 0.028, 0.08, y1 - t * 0.055], [x1 - 0.028, 0.08, y1 - t * 0.055], [x0 - 0.028, h - 0.05, y0 - t * 0.055], [x0 + 0.028, h - 0.05, y0 - t * 0.055]).quad([x1 + 0.028, 0.08, y1], [x1 + 0.028, 0.08, y1 - t * 0.055], [x0 + 0.028, h - 0.05, y0 - t * 0.055], [x0 + 0.028, h - 0.05, y0]).quad([x1 - 0.028, 0.08, y1 - t * 0.055], [x1 - 0.028, 0.08, y1], [x0 - 0.028, h - 0.05, y0], [x0 - 0.028, h - 0.05, y0 - t * 0.055]); } }
      I.use(LAYER.POWDER, leg); F().box(-l / 2 + 0.2, l / 2 - 0.2, h - 0.1, h - 0.05, -0.02, 0.02, LEFT | RIGHT | TOP);
      if (wheels) for (const s of [-1, 1]) for (const t of [-1, 1]) castor(F, s * (l / 2 - 0.06), t * (w / 2 - 0.045), 0);
      R.plan.block([P(a, b), Math.min(l, w) / 2 + 0.12], z, z + h);
      if (l > w * 1.5) for (const s of [-1, 1]) { const c = Math.cos(deg) * s * (l / 2 - w / 2), n = Math.sin(deg) * s * (l / 2 - w / 2); R.plan.block([P(a + c, b + n), w / 2 + 0.05], z, z + h); }
    },
    /** White shell chair with an orange seat on a cantilever of steel tube. */
    chair(a, b, deg, z, { shell = '#f1f1ee', seat = TINT.orange, far = false } = {}) {
      const F = () => turn(a, b, deg, I, z); I.use(LAYER.POWDER, shell);
      F().box(-0.22, 0.22, 0.43, 0.455, -0.21, 0.21); for (let i = 0; i < 3; i++) { const h0 = 0.47 + i * 0.125, h1 = h0 + 0.125, t0 = -0.2 - i * 0.02 - i * i * 0.012, t1 = -0.2 - (i + 1) * 0.02 - (i + 1) ** 2 * 0.012, w0 = 0.2 - i * 0.005, w1 = 0.2 - (i + 1) * 0.012; F().quad([-w0, h0, t0], [w0, h0, t0], [w1, h1, t1], [-w1, h1, t1]).quad([w0, h0, t0 - 0.018], [-w0, h0, t0 - 0.018], [-w1, h1, t1 - 0.018], [w1, h1, t1 - 0.018]); }
      I.use(LAYER.FABRIC, seat); F().box(-0.2, 0.2, 0.455, 0.485, -0.18, 0.2, BOTTOM);
      const p = P(a, b), g = [P(0, 1)[0] - O[0], P(0, 1)[1] - O[1]], c = Math.cos(deg), s = Math.sin(deg), q = (u, v, h) => { const x = [ex * c + g[0] * s, ey * c + g[1] * s], y = [x[1], -x[0]]; return [p[0] + x[0] * u + y[0] * v, p[1] + x[1] * u + y[1] * v, z + h]; };
      I.use(LAYER.BRUSHED, '#cfd2d3'); for (const e of [-0.2, 0.2]) I.tube([q(e, -0.2, 0.44), q(e, -0.25, 0.012), q(e, 0.02, 0.42), q(e, 0.25, 0.012)], 0.011, far ? 4 : 6, { caps: false });
    },
    /** Whiteboard on a black stand with castors; `ink`: something has been drawn on it. */
    board(a, b, deg, z, { w = 0.95, h0 = 0.75, h1 = 1.85, frame = TINT.black, face: tone = '#f4f5f3', ink = 1 } = {}) {
      const F = () => turn(a, b, deg, I, z), r = rnd(Math.round(a * 97 + b * 31 + 1000)); I.use(LAYER.POWDER, frame);
      for (const s of [-1, 1]) F().box(s * w / 2 - 0.02, s * w / 2 + 0.02, 0.07, h1, -0.02, 0.02).box(s * w / 2 - 0.025, s * w / 2 + 0.025, 0.05, 0.09, -0.3, 0.3); F().box(-w / 2, w / 2, 0.3, 0.33, -0.015, 0.015, LEFT | RIGHT).box(-w / 2, w / 2, h1 - 0.03, h1, -0.02, 0.02, LEFT | RIGHT).box(-w / 2, w / 2, h0 - 0.03, h0, -0.02, 0.02, LEFT | RIGHT);
      I.use(LAYER.GLOSS, tone); F().box(-w / 2 + 0.02, w / 2 - 0.02, h0, h1 - 0.03, -0.012, 0.012, LEFT | RIGHT | TOP | BOTTOM);
      if (ink) for (const [side, n] of [[1, 5], [-1, 3]]) for (let i = 0; i < n; i++) { const x0 = -w / 2 + 0.1 + r() * 0.1, x1 = x0 + 0.2 + r() * (w - 0.5), y = h1 - 0.16 - i * 0.14 - r() * 0.03, t = 0.0135 * side; I.use(LAYER.PLASTER, ['#33383c', '#2f5fae', '#b8453b'][Math.floor(r() * 3)]); F().quad(...(side > 0 ? [[x0, y, t], [x1, y - 0.01, t], [x1, y + 0.004, t], [x0, y + 0.014, t]] : [[x1, y, t], [x0, y - 0.01, t], [x0, y + 0.004, t], [x1, y + 0.014, t]])); }
      for (const s of [-1, 1]) for (const t of [-1, 1]) castor(F, s * w / 2, t * 0.28, 0);
      R.plan.block([[turnAt(a, b, deg, -w / 2), turnAt(a, b, deg, w / 2)], 0.1], z, z + h1);
    },
    /** Large screen on a stand with castors, switched off unless `on`; `legs`: a white rail below and above it, two pairs of white legs that stand astride. */
    screen(a, b, deg, z, { w = 1.65, h = 0.95, low = 0.95, on = null, legs = false } = {}) {
      const F = () => turn(a, b, deg, I, z); I.use(LAYER.POWDER, TINT.black);
      if (legs) {
        F().box(-w / 2, w / 2, low, low + h, -0.035, 0.035); I.use(LAYER.POWDER, '#eceeed'); for (const y of [low - 0.05, low + h]) F().box(-w / 2 - 0.01, w / 2 + 0.01, y, y + 0.05, -0.045, 0.045);
        for (const s of [-1, 1]) for (const t of [-1, 1]) { const p = turnAt(a, b, deg, s * w * 0.31, t * 0.06), q = turnAt(a, b, deg, s * w * 0.31, t * 0.42); I.use(LAYER.POWDER, '#eceeed').tube([[...p, z + low - 0.03], [...q, z + 0.09]], 0.03, 8, { caps: false }); castor(F, s * w * 0.31, t * 0.42, 0); }
        I.use(on ? LAYER.GLOW : LAYER.GLOSS, on || '#0c0f12'); F().rect(-w / 2 + 0.02, w / 2 - 0.02, low + 0.02, low + h - 0.02, 0.039);
        R.plan.block([[turnAt(a, b, deg, -w / 2), turnAt(a, b, deg, w / 2)], 0.34], z, z + low + h); return;
      }
      F().box(-w / 2, w / 2, low, low + h, -0.03, 0.03).box(-0.32, -0.27, 0.1, low + h * 0.7, -0.09, -0.03).box(0.27, 0.32, 0.1, low + h * 0.7, -0.09, -0.03).box(-0.45, 0.45, 0.55, 0.58, -0.25, 0.1);
      for (const s of [-1, 1]) { F().box(s * 0.5 - 0.03, s * 0.5 + 0.03, 0.07, 0.12, -0.38, 0.38); for (const t of [-1, 1]) castor(F, s * 0.5, t * 0.34, 0); I.use(LAYER.POWDER, TINT.black); }
      I.use(on ? LAYER.GLOW : LAYER.GLOSS, on || '#0c0f12'); F().rect(-w / 2 + 0.02, w / 2 - 0.02, low + 0.02, low + h - 0.02, 0.034);
      R.plan.block([[turnAt(a, b, deg, -w / 2), turnAt(a, b, deg, w / 2)], 0.3], z, z + low + h);
    },
    /** Free-standing partition, `picture` on its front and back. */
    partition(a, b, deg, z, w, h, picture, tone = '#2f6fb4') {
      const F = turn(a, b, deg, I.use(LAYER.POWDER, tone), z); F.box(-w / 2, w / 2, 0, h, -0.09, 0.09, BOTTOM | FRONT); const p = turnAt(a, b, deg, -w / 2, 0.093), q = turnAt(a, b, deg, w / 2, 0.093); R.picture(curtain([{ pts: [p, q], z0: z, z1: z + h }]), picture);
      R.plan.block([[turnAt(a, b, deg, -w / 2), turnAt(a, b, deg, w / 2)], 0.12], z, z + h);
    },
    bin(a, b, z, { r = 0.17, h = 0.7, tone = '#30373b' } = {}) { const p = P(a, b); I.use(LAYER.POWDER, tone).cyl(p[0], p[1], z, z + h, r * 0.92, r, 20).use(LAYER.STUCCO, '#14171a').cyl(p[0], p[1], z + h, z + h + 0.004, r * 0.7, r * 0.7, 20); R.plan.block([p, r], z, z + h); },
    /** Red cabinet for fire extinguishers. */
    red(a, b, deg, z, { w = 0.5, h = 0.72, d = 0.22 } = {}) { const F = () => turn(a, b, deg, I, z); I.use(LAYER.POWDER, '#c3332c'); F().box(-w / 2, w / 2, 0.02, h, -d / 2, d / 2); I.use(LAYER.GLOSS, '#8c2420'); F().rect(-w / 2 + 0.05, w / 2 - 0.05, 0.16, h - 0.08, d / 2 + 0.003); },
    boxes(a, b, deg, z, list) { for (const [u, v, w, d, h, tone] of list) { I.use(LAYER.POWDER, tone); turn(a, b, deg, I, z).boxAt(u, v, 0, h, w, d, 0); } },
    turn, T,
  };
  const turnAt = (a, b, deg, u, v = 0) => { const p = P(a, b), c = Math.cos(deg), s = Math.sin(deg), g = [P(0, 1)[0] - O[0], P(0, 1)[1] - O[1]], x = [ex * c + g[0] * s, ey * c + g[1] * s]; return [p[0] + x[0] * u + x[1] * v, p[1] + x[1] * u - x[0] * v]; };
  kit.at = turnAt;
  return kit;
}

// ------------------------------------------------------------------ the plan one walks by
export const BODY = 0.26; // half the width of whoever walks, metres
const loose = (b, h) => h < 0.72 && b.maxX - b.minX < 0.98 && b.maxY - b.minY < 0.98; // stools, bins, small boxes: nobody's feet are caught by them
/** Floors on several levels joined by stairs, and what stands in the way on each. Heights above the ground outside. */
export class Storeys {
  constructor({ body = BODY, step = 0.62 } = {}) { this.body = body; this.step = step; this.floors = []; this.things = []; }

  /** A floor one can stand on. `h`: its height, or a function of the place for stairs; `only`: near its height nothing else counts there (stairs over a floor). */
  floor(ring, h, { only = false } = {}) { this.floors.push({ ring, b: bbox(ring), h: typeof h === 'function' ? h : () => h, only }); return this; }

  /** In the way between the heights z0 and z1: an outline, [centre, radius], or [line of points, half its thickness]. */
  block(shape, z0 = -9, z1 = 99) {
    const round = shape.length === 2 && typeof shape[1] === 'number', pts = (!round ? shape : typeof shape[0][0] === 'number' ? [shape[0]] : shape[0]).map((p) => [p[0], p[1]]), r = round ? shape[1] : 0, b = bbox(pts), m = r + this.body; if (z0 > -9 && loose({ minX: b.minX - r, minY: b.minY - r, maxX: b.maxX + r, maxY: b.maxY + r }, z1 - z0)) return this;
    this.things.push({ pts, r, solid: !round, z0, z1, b: { minX: b.minX - m, minY: b.minY - m, maxX: b.maxX + m, maxY: b.maxY + m } }); return this;
  }

  hit(o, x, y) {
    const { b, pts, r, solid } = o; if (x < b.minX || x > b.maxX || y < b.minY || y > b.maxY) return false;
    if (solid) return pointInRing(x, y, pts) || distToRing(x, y, pts) < this.body;
    if (pts.length === 1) return Math.hypot(x - pts[0][0], y - pts[0][1]) < r + this.body;
    for (let i = 1; i < pts.length; i++) if (distToSegment(x, y, ...pts[i - 1], ...pts[i]) < r + this.body) return true;
    return false;
  }

  /** Floor under someone at (x, y) who stands at height z, or null where nobody can stand. */
  at(x, y, z) {
    let best = null, only = false;
    for (const f of this.floors) {
      const { b } = f; if (x < b.minX || x > b.maxX || y < b.minY || y > b.maxY || (only && !f.only) || !pointInRing(x, y, f.ring)) continue;
      const h = f.h(x, y); if (f.only && !only && Math.abs(h - z) < 2.4) { only = true; best = null; }
      if (Math.abs(h - z) <= this.step && (best === null || Math.abs(h - z) < Math.abs(best - z))) best = h;
    }
    if (best === null) return null;
    for (const o of this.things) if (o.z1 > best + 0.35 && o.z0 < best + 1.75 && this.hit(o, x, y)) return null;
    return best;
  }
}

// ------------------------------------------------------------------ a room
export class Interior {
  constructor(C, key, name, w) {
    Object.assign(this, { C, key, name, w, light: roomUniforms(), plan: (C.storeys ||= new Storeys()) });
    this.I = new Mesher(); this.top = new Mesher(); this.lines = new Mesher({ cap: 512 }); this.T = new Mesher({ cap: 256 }); this.W = new Mesher({ cap: 256 }); this.day = new Mesher({ cap: 64 });
    this.meshes = []; this.solids = []; this.screens = []; this.panels = []; this.lamps = []; this.panes = []; this.sight = []; this.near = []; this.wires = []; this.stand = [];
    this.group = new THREE.Group(); this.group.name = `room:${name}`; this.group.matrixAutoUpdate = false; C.groups.buildings.add(this.group);
    (C.rooms ||= []).push(this);
  }

  /** Box between two places of the wing's frame. */
  box(M, s0, s1, t0, t1, z0, z1, skip = 0) { const { w } = this; M.at(w.x0, w.y0, w.ux, w.uy, 0).box(Math.min(s0, s1), Math.max(s0, s1), z0, z1, Math.min(t0, t1), Math.max(t0, t1), skip); return this; }

  /** Wall from a to b like `wall`, which whoever walks about cannot pass except through its openings. */
  wall(M, a, b, z0, z1, openings = [], deep = 0.2) {
    wall(M, a, b, z0, z1, openings, deep);
    const l = dir(a, b)[2], stop = (p, q, h0, h1) => { if (q - p > 1e-3 && h1 - h0 > 1e-3) this.plan.block([[beside(a, b, p), beside(a, b, q)], 0.02], h0, h1); };
    let s = 0; for (const [p, q, h0, h1] of [...openings].sort((u, v) => u[0] - v[0])) { stop(s, p, z0, z1); stop(p, q, z0, h0); stop(p, q, h1, z1); s = q; }
    stop(s, l, z0, z1); return this;
  }

  /** Glazing that nobody can walk through; `free`: stretches of it that stand open. */
  glazing(a, b, s0, s1, z0, z1, o = {}, free = []) {
    glazing(this.I, o.out ? this.W : this.T, a, b, s0, s1, z0, z1, o);
    let s = s0; for (const [p, q] of [...free, [s1, s1]]) { if (p > s) this.plan.block([[beside(a, b, s), beside(a, b, p)], 0.06], z0, z1); s = q; }
    if (o.out) face(this.day, a, b).rect(s0, s1, z0, z1, 0);
    return this;
  }

  /** Railing of steel bars along a path, whose points may carry the height they stand at, with woven wire between them. */
  railing(path, z, { h = 1.1, tone = '#2191b4', step = 1.2, foot = 0.1, wire = true, post = 0.022, cap = 0.024 } = {}) {
    const { I } = this, p3 = path.map((p) => [p[0], p[1], (p[2] || 0) + z]); I.use(LAYER.POWDER, tone);
    for (const [a, b, w] of [[h - 0.045, h, cap], [h - 0.16, h - 0.135, 0.012], [foot, foot + 0.025, 0.012]]) I.sweep(p3, [[-w, a], [w, a], [w, b], [-w, b], [-w, a]], { caps: true });
    for (const [x, y, ux, uy, , hh] of along(p3, step)) I.at(x, y, ux, uy, hh).box(-post, post, 0, h - 0.045, -0.011, 0.011, TOP | BOTTOM);
    if (wire) this.wires.push({ pts: p3, z0: p3.map((p) => p[2] + foot + 0.025), z1: p3.map((p) => p[2] + h - 0.16), tone });
    for (let i = 1; i < p3.length; i++) this.plan.block([[p3[i - 1], p3[i]], 0.03], Math.min(p3[i - 1][2], p3[i][2]) - 0.3, Math.max(p3[i - 1][2], p3[i][2]) + h);
    return this;
  }

  /** A surface that only the light of the room knows: what lies beyond an opening it is not worked out for. */
  beyond(a, b, z0, z1, tone, glow) { const M = new Mesher({ cap: 8 }); face(M.use(LAYER.GLOW, tone), a, b).rect(0, dir(a, b)[2], z0, z1, 0); this.solids.push([M.geometry(), glow]); return this; }

  /** A door that stands open to the outside: its light comes in, but the air of the room ends there. */
  gap(a, b, z0, z1) { const M = new Mesher({ cap: 8 }); face(M.use(0, '#ffffff'), a, b).rect(0, dir(a, b)[2], z0, z1, 0); this.panes.push(M.geometry()); return this; }

  add(m, { hide = false } = {}) { m.castShadow = false; m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); this.C.register(this.key, m, { bounds: !hide }); if (hide) this.C.cutaway.push(m); this.meshes.push(m); return m; }

  /** Something that shines with a picture: `k` times as bright as a white wall in the light. */
  screen(geometry, tex, k = 1.7) {
    const m = campusLit(new THREE.MeshStandardMaterial({ color: '#05080c', roughness: 0.32, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: k }), { key: 'hall', interior: this.light, lamps: false });
    this.screens.push([geometry, tex.image, k]); this.panels.push([m, k]); return this.add(new THREE.Mesh(geometry, m));
  }

  /** A printed picture; `cut`: only what is drawn on it, straight on the wall. */
  picture(geometry, tex, { cut = false } = {}) { return this.add(new THREE.Mesh(geometry, campusLit(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, ...(cut && { transparent: true, depthWrite: false }) }), { key: 'print', interior: this.light, lamps: false }))); }

  /** Net or woven wire: a picture of its twine, see-through between. */
  net(geometry, tex, color, opacity = 0.95) {
    return this.add(new THREE.Mesh(geometry, campusLit(new THREE.MeshStandardMaterial({ map: tex, color, transparent: true, opacity, alphaTest: 0.02, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, roughness: 0.5 }), { key: 'hall', interior: this.light, lamps: false })));
  }

  /** Spotlight at (s, t, z) of the wing's frame shining along (ds, dt, dz); `narrow`: exponent of its cone. */
  spot(s, t, z, ds, dt, dz, power, narrow) { this.lamps.push([s, -t, z, ds, -dt, dz, power, narrow]); return this; }

  /** Round lamp in a ceiling, shining down. */
  downlight(M, s, t, z, { r = 0.09, power = 14, tone = '#fff3dd', rim = null } = {}) {
    const p = this.w.pt(s, t); if (rim) M.use(LAYER.POWDER, rim).cyl(...p, z - 0.012, z, r + 0.02, r + 0.03, 18, { top: false, bottom: true });
    M.use(LAYER.GLOW, tone).cyl(...p, z - 0.016, z - 0.012, r, r, 16, { top: false, bottom: true }); if (power) this.spot(s, t, z - 0.1, 0, 0, -1, power, 3); return this;
  }

  /**
   * Straight lamp under a ceiling, its middle at (s, t), its lower side at z, `l` long along s (`across`: along t) and `d` wide, `power` times as bright as a white wall in the light. What it
   * gives comes from spotlights along it: of thin lamps far away, the rays that look for light would meet too few, and leave blotches.
   */
  strip(s, t, z, l, d, power, tone = '#fff8ec', across = false) {
    const [a, b] = across ? [d, l] : [l, d], n = Math.max(1, Math.round(l / 0.9)); this.box(this.lines.use(LAYER.GLOW, tone), s - a / 2, s + a / 2, t - b / 2, t + b / 2, z, z + 0.006, TOP);
    for (let i = 0; i < n; i++) { const u = (l * (i + 0.5)) / n - l / 2; this.spot(s + (across ? 0 : u), t + (across ? u : 0), z - 0.06, 0, 0, -1, (power * l * d) / n, 1); } return this;
  }

  /** Something can be seen of this room from outside through an opening at [s, t] of the wing's frame that faces (ds, dt), up to `reach` metres away; `only`: by someone who stands in the room of that name; `across`: who sees it from another room does so over the open air. */
  seen(s, t, ds, dt, reach, only = null, across = false) { const p = this.w.pt(s, t), q = this.w.pt(s + ds, t + dt), [x, y] = dir(p, q); this.sight.push([p[0], p[1], x, y, reach, only, across]); return this; }

  /**
   * Everything written becomes meshes. `box` [s0, s1, t0, t1], `floor`, `top`: the space its light is worked out in; `slab`: middle of a
   * floor between two storeys; `seed` [s, t, z]: a place in its air; `rings`: outlines on the map in which somebody counts as inside.
   */
  finish({ box, floor = -0.3, top, slab, seed, rings, glow = 3.6, high = 13, dayLift = [1, 1], view = 1 }) {
    if (this.wires.length) this.net(curtain(this.wires, 0.3), netTexture(6, 3.2, true), this.wires[0].tone);
    const { C, w, name, light } = this, inner = surfaceMaterial({ interior: light }), [s0, s1, t0, t1] = box;
    const solid = (M, k, o) => { if (M.empty) return null; const m = this.add(M.mesh(inner, { name }), o); this.solids.push([m.geometry, k]); return m; };
    solid(this.I, glow); solid(this.top, high, { hide: true }); for (const [g] of this.solids.slice(-2)) this.shade(g, inner); if (solid(this.lines, high, { hide: true })) this.solids[this.solids.length - 1].push(true);
    if (!this.W.empty) this.panes.push(this.add(this.W.mesh(clearMaterial({ coated: light }), { name: `${name}:front` })).geometry);
    if (!this.T.empty) this.add(this.T.mesh(clearMaterial({ interior: light }), { name: `${name}:glass` }));
    if (!this.day.empty) { const m = (this.sky = this.day.mesh(daylightMaterial(), { cast: false, name: `${name}:day` })); m.visible = false; this.group.add(m); }
    this.field = { o: [w.x0, w.y0], a: [w.ux, w.uy], b: [-w.uy, w.ux], box: [s0, s1, -t1, -t0], floor, top, slab, seed: [seed[0], -seed[1], seed[2]], uniforms: light };
    this.rings = rings; this.dayLift = dayLift; this.view = view; // see DAYLIGHT in room.js; `view`: how much brighter than behind the windows of other rooms the day looks, where they face the shade under a roof
    this.I = this.top = this.lines = this.T = this.W = this.day = null;
    this.group.visible = false;
    return this;
  }

  /**
   * To the sun the building round a room is an empty shell: shadows are drawn from the faces turned away from the light, and a front in the sun has
   * none. So the walls and ceilings of the room, which are turned away from whatever comes in through them, throw their shadow themselves, seen or
   * not; only the panes let the sun pass. Where a wall meets a ceiling, the one lies so close before the other that the bias of the shadow maps would let
   * a line of sun through: whatever is larger than the leaf of a door throws its shadow a second time from 8 cm further out, within the thickness of the wall.
   */
  shade(g, mat) {
    const P = g.attributes.position.array, I = g.index.array, keep = [], planes = new Map(), big = [], out = [];
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
      if (l < 0.12 || n[1] > 0.5 * l) continue; // twice the area; what looks up never lies between a floor and the sun
      const k = [n[0] / l, n[1] / l, n[2] / l, (n[0] * P[a] + n[1] * P[a + 1] + n[2] * P[a + 2]) / l].map((v) => Math.round(v * 40)).join(); keep.push(I[i], I[i + 1], I[i + 2]); const [area, high] = planes.get(k) || [0, -1e9]; planes.set(k, [area + l, Math.max(high, P[a + 1], P[b + 1], P[c + 1])]); big.push([k, a, b, c, n.map((v) => (v / l) * 0.08)]);
    }
    for (const [k, a, b, c, n] of big) { const [area, high] = planes.get(k); if (area > 4.6) for (const q of [a, b, c]) out.push(P[q] - n[0], P[q + 1] - n[1] + (n[1] > -0.02 && P[q + 1] > high - 0.01 ? 0.18 : 0), P[q + 2] - n[2]); } // walls reach up into the ceiling
    const near = new THREE.BufferGeometry(), far = new THREE.BufferGeometry(); near.setAttribute('position', g.attributes.position); near.setIndex(keep); far.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
    for (const s of [near, far]) { const m = new THREE.Mesh(s, mat); m.name = `${this.name}:shade`; m.layers.set(CASTERS); m.castShadow = true; m.matrixAutoUpdate = false; this.C.groups.buildings.add(m); }
  }

  contains(x, y) { return this.rings.some((r) => pointInRing(x, y, r)); }

  /** Is anything of it to be seen by an eye at a place on the map, h metres high, in the room `here`? `more`: tolerance for a room that is shown already, or it would come and go on the limit; `over`: only through openings that look over the open air, or only through the others. */
  open(x, y, h, more = 1, here = null, over = null) { return this.sight.some(([px, py, nx, ny, reach, only, across]) => { if ((only && only !== here) || (over !== null && over !== across)) return false; const dx = x - px, dy = y - py; return dx * nx + dy * ny > -0.5 * more && dx * dx + dy * dy + h * h < (reach * more) ** 2; }); }
}

export { LAYER, FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM, along, offsetRing };
