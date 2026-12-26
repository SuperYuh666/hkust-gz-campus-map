// Service buildings in the east: data centre, energy centre and the laboratory building that OpenStreetMap calls the
// fire service centre; plus the clinic beside residence 1A. White rendered boxes with few windows, terraces full of
// plant under open white frames. Outlines, levels, openings and roof plans of the three large ones are read off
// orthographic views of the capture (about 0.3 m); what stands on the roofs is simplified, its hidden parts are generic.
import { LAYER, ROOM, FRONT, BACK, TOP, BOTTOM, LEFT, RIGHT, Face, railing, parapet, stairs, hedge } from '../build/facade.js';
import { ccw } from './campus.js';
import { ribbon } from './ground.js';
import { obb } from '../geo-utils.js';
import { airHandler, condensers, duct, pipe, tanks, ventPipe, hatch } from './plant.js';

const WALL = '#eceeee', FRAME = '#f3f4f3', DECK = '#c6c6c2', BRONZE = '#8b6c42', INK = '#33393e', RAIL = '#9ba1a5';

/** Local frame of a building: a along the south front, b to the north. */
class Plan {
  constructor(P, o, x) { const l = Math.hypot(x[0] - o[0], x[1] - o[1]); this.P = P; this.o = o; this.u = [(x[0] - o[0]) / l, (x[1] - o[1]) / l]; this.F = new Face(P, o[0], o[1], this.u[0], this.u[1], l); }
  pt(a, b) { return this.F.pt(a, -b); }
  ring(a0, a1, b0, b1) { return [this.pt(a0, b0), this.pt(a1, b0), this.pt(a1, b1), this.pt(a0, b1)]; }
  /** Wall running from one point to another, outside on the right. */
  wall(p, q) { return Face.between(this.P, this.pt(...p), this.pt(...q)); }
  /** Box between a0…a1 and b0…b1. */
  slab(a0, a1, b0, b1, h0, h1, skip = 0) { return this.P.M.at(this.F.x, this.F.y, this.F.ux, this.F.uy, 0).box(a0, a1, h0, h1, -b1, -b0, skip); }
  /** Solid steps filling the rectangle p…q, from height h down to the ground; way: 1 towards +a, -1 towards -a, 2 towards +b, 0 towards -b. */
  steps(p, q, h, way) {
    const [a0, a1] = [Math.min(p[0], q[0]), Math.max(p[0], q[0])], [b0, b1] = [Math.min(p[1], q[1]), Math.max(p[1], q[1])], n = Math.max(2, Math.round(h / 0.16)), along = Math.abs(way) === 1, d = (along ? a1 - a0 : b1 - b0) / n;
    this.P.M.use(LAYER.CONCRETE, '#c2c0bb');
    for (let i = 0; i < n; i++) { const z = h * (1 - (i + 1) / (n + 1)), k = way === 1 ? a0 + i * d : way === -1 ? a1 - (i + 1) * d : way === 2 ? b0 + i * d : b1 - (i + 1) * d; if (along) this.slab(k, k + d, b0, b1, 0, z, BOTTOM); else this.slab(a0, a1, k, k + d, 0, z, BOTTOM); }
  }
  local(x, y) { const dx = x - this.o[0], dy = y - this.o[1]; return [dx * this.u[0] + dy * this.u[1], -dx * this.u[1] + dy * this.u[0]]; }
}

function box(C, key, L, [a0, a1, b0, b1], h0, h1, { roof = DECK, lip = 0.6, color = WALL, solid = true, pick = true } = {}) {
  const M = L.P.M, r = L.ring(a0, a1, b0, b1);
  M.use(LAYER.STUCCO, color).walls(r, h0, h1).use(LAYER.SCREED, roof).cap(r, [], h1);
  if (lip) parapet(M, r, h1, h1 + lip, { w: 0.24, color, layer: LAYER.STUCCO });
  if (solid) C.solid(key, r, h0, h1, { pick });
}

function win(F, s0, s1, h0, h1, { frame = INK, nu = 1, nv = 1, room = ROOM.OFFICE, sill = true, tint = '#7f8b90' } = {}) {
  F.glass(s0, s1, h0, h1, 0.02, { room, w: Math.max(2.4, (s1 - s0) / nu), sh: Math.max(3, h1 - h0 + 0.8), base: h0 - 0.6, d: 5, tint });
  const M = F.M.use(LAYER.PLAIN, frame), w = 0.07;
  M.box(s0 - w, s1 + w, h1, h1 + w, 0, 0.12, BACK).box(s0 - w, s1 + w, h0 - w, h0, 0, sill ? 0.18 : 0.12, BACK).box(s0 - w, s0, h0, h1, 0, 0.12, BACK | TOP | BOTTOM).box(s1, s1 + w, h0, h1, 0, 0.12, BACK | TOP | BOTTOM);
  for (let i = 1; i < nu; i++) M.box(s0 + ((s1 - s0) * i) / nu - w / 2, s0 + ((s1 - s0) * i) / nu + w / 2, h0, h1, 0, 0.1, BACK | TOP | BOTTOM);
  for (let j = 1; j < nv; j++) M.box(s0, s1, h0 + ((h1 - h0) * j) / nv - w / 2, h0 + ((h1 - h0) * j) / nv + w / 2, 0, 0.09, BACK | LEFT | RIGHT);
}
const panel = (F, s0, s1, h0, h1, color, layer = LAYER.PLAIN) => F.M.use(layer, color).box(s0, s1, h0, h1, 0, 0.06, BACK);
const canopy = (F, s0, s1, h, d) => { F.T.use(0, '#cfe0e0').box(s0, s1, h, h + 0.04, 0, d, BACK); F.M.use(LAYER.PLAIN, '#a9b0b3'); for (let s = s0; s <= s1 + 0.01; s += (s1 - s0) / Math.max(1, Math.round((s1 - s0) / 2.4))) F.M.box(s - 0.04, s + 0.04, h - 0.12, h, 0, d, BACK); F.M.box(s0, s1, h - 0.1, h, d - 0.08, d, 0); };

/** Raised walk with a ramp and rails along a wall. */
function ramp(F, s0, s1, h, d) {
  F.M.use(LAYER.STUCCO, '#dfe1df').quad([s0, 0, d], [s1, 0, d], [s1, h, d], [s0, 0.02, d]).use(LAYER.CONCRETE, '#c6c5bf').quad([s0, 0.02, d], [s1, h, d], [s1, h, 0], [s0, 0.02, 0]);
  F.M.use(LAYER.STUCCO, '#dfe1df').quad([s1, 0, d], [s1, 0, 0], [s1, h, 0], [s1, h, d]);
  F.M.use(LAYER.PLAIN, RAIL); for (let s = s0; s <= s1 + 0.01; s += (s1 - s0) / Math.round((s1 - s0) / 1.5)) { const q = (h * (s - s0)) / (s1 - s0); F.M.box(s - 0.025, s + 0.025, q, q + 1.05, d - 0.12, d - 0.07, TOP | BOTTOM); }
  const A = F.pt(s0, d - 0.1), B = F.pt(s1, d - 0.1); for (const y of [0.55, 1.05]) F.P.M.tube([[...A, y], [...B, h + y]], 0.03, 6);
}

/** Railing of thin bars standing close together, as on all roofs and walks here: from a few metres it reads as a grey veil. */
function grille(P, path, h, H) {
  railing(P, path, h, { height: H, glass: false, color: '#767d82', post: 1.5 });
  P.T.use(105, '#5f666b').sweep(path, [[0, h + 0.08], [0, h + H - 0.06]]);
}

/** Raised walk: pieces [corner, corner, corner, corner, height or four heights], counter-clockwise from above, with their outer faces. */
function walkway(L, pieces) {
  for (const [p, q, r, s, h] of pieces) {
    const c = [p, q, r, s].map(([a, b], i) => [a, Array.isArray(h) ? h[i] : h, -b]), M = L.F.M;
    M.use(LAYER.POUR, '#c4c2be').quad(...c).use(LAYER.STUCCO, '#dcdedd');
    for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; M.quad([a[0], 0, a[2]], [b[0], 0, b[2]], b, a); }
  }
}

/** White open frame: posts on a grid, beams both ways at the top, a lower ring beam. */
function frame(L, [a0, a1, b0, b1], h0, h1, { na, nb, mid = null, inner = true, w = 0.42, th = 0.6 } = {}) {
  const F = L.F, at = (i, n, p, q) => p + ((q - p) * i) / n, B = (s0, s1, y0, y1, t0, t1, skip = 0) => F.M.use(LAYER.STUCCO, FRAME).box(s0, s1, y0, y1, -t1, -t0, skip);
  for (let i = 0; i <= na; i++) B(at(i, na, a0, a1) - w / 2, at(i, na, a0, a1) + w / 2, h1 - th, h1, b0, b1, 0);
  for (let j = 0; j <= nb; j++) B(a0, a1, h1 - th + 0.04, h1 - 0.02, at(j, nb, b0, b1) - w / 2, at(j, nb, b0, b1) + w / 2, 0);
  for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) { if (!inner && i % na && j % nb) continue; const a = at(i, na, a0, a1), b = at(j, nb, b0, b1); B(a - w / 2, a + w / 2, h0, h1 - th, b - w / 2, b + w / 2, TOP | BOTTOM); }
  if (mid) for (const [p0, p1, q0, q1] of [[a0, a1, b0 - w / 2, b0 + w / 2], [a0, a1, b1 - w / 2, b1 + w / 2], [a0 - w / 2, a0 + w / 2, b0, b1], [a1 - w / 2, a1 + w / 2, b0, b1]]) B(p0, p1, mid - 0.45, mid, q0, q1, 0);
}

/** Round fan with blades in a low ring, lying on height h. */
function fan(L, a, b, r, h) {
  const M = L.F.M, [x, y] = L.pt(a, b);
  M.use(LAYER.PLAIN, '#7b8286').cyl(x, y, h, h + 0.55, r, r * 1.03, 28, { top: false }).use(LAYER.PLAIN, '#1e2225').cyl(x, y, h + 0.08, h + 0.12, r * 0.99, r * 0.99, 28).use(LAYER.PLAIN, '#6d7478').cyl(x, y, h + 0.1, h + 0.4, r * 0.14, r * 0.14, 12);
  for (let k = 0; k < 8; k++) { const g = (k / 8) * Math.PI * 2 + a; M.at(x, y, Math.cos(g), Math.sin(g), 0).box(0, r * 0.95, h + 0.2, h + 0.26, -0.2, 0.2, BOTTOM); }
}

/** Cooling cell: dark box with louvred sides and a round fan with blades on top. */
function cell(L, a, b, s, h0, h1) {
  const M = L.F.M, r = s * 0.4, [x, y] = L.pt(a, b);
  M.use(LAYER.LOUVER, '#6e767b').box(a - s / 2, a + s / 2, h0, h1 - 0.9, -b - s / 2, -b + s / 2, TOP | BOTTOM).use(LAYER.PLAIN, '#53595d').box(a - s / 2, a + s / 2, h1 - 0.9, h1 - 0.7, -b - s / 2, -b + s / 2, 0);
  M.use(LAYER.PLAIN, '#7b8286').cyl(x, y, h1 - 0.7, h1 + 0.35, r, r * 1.04, 28, { top: false }).use(LAYER.PLAIN, '#1e2225').cyl(x, y, h1 - 0.3, h1 - 0.24, r * 0.99, r * 0.99, 28).use(LAYER.PLAIN, '#6d7478').cyl(x, y, h1 - 0.24, h1 + 0.1, r * 0.16, r * 0.16, 12);
  for (let k = 0; k < 8; k++) { const g = (k / 8) * Math.PI * 2 + a; M.at(x, y, Math.cos(g), Math.sin(g), 0).box(0, r * 0.95, h1 - 0.16, h1 - 0.1, -0.2, 0.2, BOTTOM); }
}

function dataCentre(C) {
  // outline, levels, openings and roof plan read off orthographic views of the capture; the mapped outline is 2.3 m narrower
  const key = 'DATA', P = C.part(key), L = new Plan(P, [359.47, 41.56], [393.85, 32.91]), M = P.M, F = L.F, A = 35.45, B = 57.9;
  const TER = 14.4, ROOF = 19.5, YARD = 14.7, HIGH = 25.4, D = 22.9, S = 19.5, E1 = 23.3, Y = 27.3, Y0 = 39.8, Y1 = 54.3;
  const slab = (...a) => L.slab(...a);
  // roofs and floors
  M.use(LAYER.SCREED, '#dbdad8').cap(ccw([L.pt(0, D), L.pt(A, D), L.pt(A, Y0), L.pt(E1, Y0), L.pt(E1, Y1), L.pt(Y, Y1), L.pt(Y, B), L.pt(0, B)]), [], ROOF).cap(L.ring(Y, A, 8.6, D), [], ROOF);
  M.use(LAYER.SCREED, '#adaca7').cap(L.ring(0, S, 0, D), [], TER).cap(L.ring(Y, A, Y0, Y1), [], YARD).use(LAYER.SCREED, '#c9c9c5').cap(L.ring(S, E1, 0, 8.6), [], 18.1).cap(L.ring(S, Y, 8.6, D), [], 18.1).cap(L.ring(E1, Y, 0, 8.6), [], 17.8).cap(L.ring(Y, A, 0, 8.6), [], 23.3);
  M.use(LAYER.SOIL, '#7d7450').cap(L.ring(Y + 0.3, A - 0.3, Y1 + 0.3, B - 0.3), [], 23.62);
  // walls: outer faces, the walls round the terrace, the yard and the raised parts
  const wall = (p, q, h0, h1) => { const W = L.wall(p, q); W.M.use(LAYER.STUCCO, WALL).rect(0, W.len, h0, h1, 0); return W; }, up = (W, s0, s1, h0, h1, back = 0) => { W.M.use(LAYER.STUCCO, WALL).rect(s0, s1, h0, h1, 0); if (back) W.M.box(s0, s1, back, h1, -0.4, -0.001, 1 | BOTTOM); };
  const south = wall([0, 0], [A, 0], 0, 14.8), east = wall([A, 0], [A, B], 0, 14.8), north = wall([A, B], [0, B], 0, 19.7), west = wall([0, B], [0, 0], 0, 15);
  up(south, S, A, 14.8, HIGH, 18); up(east, 0, 9.2, 14.8, HIGH, 23.3); up(east, 9.2, Y0, 14.8, 19.7); up(east, Y1, B, 14.8, 23.8); up(north, 0, A - Y, 19.7, 23.8); up(west, 0, B - D, 15, 19.7);
  for (const [p, q, h0, h1] of [[[S, D], [0, D], TER, ROOF], [[S, 0], [S, D], TER, 18.1], [[E1, 8.6], [E1, 0], 17.8, 18.1], [[Y, 8.6], [E1, 8.6], 17.8, 18.1], [[Y, D], [S, D], 18.1, ROOF], [[Y, 8.6], [Y, D], 18.1, ROOF], [[Y, 0], [Y, 8.6], 17.8, 23.3], [[Y, 8.6], [A, 8.6], ROOF, 23.3], [[Y, Y1], [Y, Y0], YARD, ROOF], [[Y, Y0], [A, Y0], YARD, ROOF], [[A, Y1], [Y, Y1], YARD, 23.8], [[Y, Y1], [Y, B], ROOF, 23.8]]) wall(q, p, h0, h1);
  M.use(LAYER.STUCCO, WALL); slab(0, S + 0.1, -0.02, 0.3, TER, 14.8, BOTTOM | 1); slab(0, 0.3, 0, D, TER, 15, BOTTOM | LEFT); slab(A - 0.3, A, Y0, Y1, YARD, 14.8, BOTTOM | RIGHT); // upstands round the terrace and the yard
  slab(0, 0.3, D, B, ROOF, 19.7, BOTTOM | LEFT); slab(0, Y, B - 0.3, B, ROOF, 19.7, BOTTOM | BACK); slab(A - 0.3, A, 9.2, Y0, ROOF, 19.7, BOTTOM | RIGHT); slab(E1 - 0.15, E1 + 0.15, Y0, B - 0.3, ROOF, 19.72, BOTTOM); slab(E1, Y, Y1 - 0.12, Y1 + 0.12, ROOF, 19.8, BOTTOM);
  M.use(LAYER.PLAIN, '#4a453a'); for (const [a0, a1, b0, b1] of [[Y, A, Y1, Y1 + 0.3], [Y, A, B - 0.3, B], [Y, Y + 0.3, Y1, B], [A - 0.3, A, Y1, B]]) slab(a0, a1, b0, b1, 23.6, 23.8, BOTTOM);
  // open white frame over the terrace and the rooms beside it
  const rows = [0.24, 8.6, 19.1, 22.7], cols = [0.24, 4.9, 9.8, 14.7, 19.5, 23.5, 27.4, 31.3, A - 0.24];
  M.use(LAYER.STUCCO, FRAME); for (const b of rows) slab(0, A, b - 0.24, b + 0.24, 24.75, HIGH); for (const a of cols) slab(a - 0.22, a + 0.22, 0, 22.9, 24.77, HIGH - 0.02);
  for (const a of [0.24, 9.8, 19.5]) for (const b of rows) slab(a - 0.24, a + 0.24, b - 0.24, b + 0.24, b > 22 ? ROOF : TER, 24.75, TOP | BOTTOM);
  slab(27.2, 27.6, 22.5, 22.9, ROOF, 24.75, TOP | BOTTOM); slab(A - 0.45, A, 22.5, 22.9, ROOF, 24.75, TOP | BOTTOM); slab(A - 0.45, A, 18.8, 19.4, ROOF, 24.75, TOP | BOTTOM);
  slab(0, S, 0, 0.46, 18.35, 19.25); slab(0, 0.46, 0.46, D, 18.35, 19.25);
  railing(P, [L.pt(S - 0.2, 0.2), L.pt(0.2, 0.2), L.pt(0.2, D - 0.3)], 14.9, { height: 1, glass: false, color: RAIL, post: 1.6 }); railing(P, [L.pt(A - 0.2, Y0), L.pt(A - 0.2, Y1)], 14.8, { height: 1.1, glass: false, color: RAIL, post: 1.6 });
  slab(A - 0.45, A, Y0, Y1, 18.35, 19.7, 0); slab(A - 0.45, A, 49.3, 49.8, 14.8, 18.35, TOP | BOTTOM); slab(Y, A - 0.45, 46.5, 46.95, 18.7, 19.4, 0); M.use(LAYER.STUCCO, WALL);
  // grey glass between the wings of the roof: panes in thin bars
  M.use(LAYER.PANEL, '#93a2a2').cap(L.ring(E1 + 0.15, Y, Y0, Y1), [], ROOF + 0.12).cap(L.ring(E1, Y - 0.1, 8.6, 21.8), [], 18.85).use(LAYER.PANEL, '#a7a8a8'); slab(E1 + 0.2, Y - 0.1, Y1 + 0.2, B - 0.4, ROOF, 19.9, BOTTOM);
  M.use(LAYER.PLAIN, '#737e7f'); for (const a of [E1 + 0.2, (E1 + Y) / 2 + 0.1, Y - 0.05]) { slab(a - 0.04, a + 0.04, Y0, Y1, ROOF, ROOF + 0.2, BOTTOM); slab(a - 0.04, a + 0.04, 8.6, 21.8, 18.1, 18.93, BOTTOM); } for (let b = Y0; b < Y1 + 0.1; b += 1.45) slab(E1, Y, b - 0.03, b + 0.03, ROOF, ROOF + 0.18, BOTTOM); for (let b = 8.7; b < 21.9; b += 1.64) slab(E1, Y, b - 0.03, b + 0.03, 18.1, 18.92, BOTTOM);
  // terrace: three generator sets under white ducts, two chillers with four fans each
  for (const b of [16.4, 11.2, 5]) {
    M.use(LAYER.LOUVER, '#6a7277'); slab(2.4, 9, b - 1.9, b + 1.9, 14.7, 18.9, TOP | BOTTOM); M.use(LAYER.PANEL, '#82898c'); slab(2.3, 9.1, b - 2, b + 2, 18.9, 19.2); slab(2.6, 4, b - 1.5, b + 1.5, 19.2, 20.2, BOTTOM); slab(8, 8.8, b - 1.5, b + 1.5, 19.2, 20.4, BOTTOM);
    cell(L, 6.1, b, 3.4, 19.2, 20.4); M.use(LAYER.PLAIN, '#e6e8e8'); slab(1.9, 9.3, b - 0.24, b + 0.24, 21.1, 21.5); for (const a of [2.1, 9.1]) slab(a - 0.12, a + 0.12, b - 0.12, b + 0.12, 14.4, 21.1, TOP | BOTTOM);
  }
  for (const b of [14.8, 5]) { M.use(LAYER.PANEL, '#7d878d'); slab(12.7, 18.1, b - 2.05, b + 2.05, 14.7, 17.6, BOTTOM); for (const a of [14.2, 16.6]) for (const k of [-1, 1]) cell(L, a, b + k * 1.02, 2, 17.6, 19.4); }
  pipe(F, [[9.9, -1.7, 15.3], [19, -1.7, 15.3]], 0.16, { color: '#dfe2e2', posts: 2.6, base: TER }); pipe(F, [[9.9, -2.2, 15.3], [19, -2.2, 15.3]], 0.16, { color: '#dfe2e2' }); pipe(F, [[1.4, -1.4, 15], [1.4, -21.9, 15], [18.8, -21.9, 15]], 0.17, { color: '#dfe2e2', posts: 2.6, base: TER });
  // yard: outdoor units along the open side
  condensers(F, 31.4, -52.15, YARD, 4, { along: false, w: 2.7, d: 1.1, H: 1.6, gap: 0.83 }); for (const [a, b] of [[32.1, 43.6], [33.7, 43.6], [33.7, 41.4]]) cell(L, a, b, 1.45, YARD, 16);
  // roof: coolers on stands along a cable tray, a flue, four drums on a duct
  const dark = '#2f3336';
  for (const b of [37.8, 35.6, 33.4, 31.1, 29, 26.8]) {
    const [x, y] = L.pt(31.5, b), tall = b === 29; M.use(LAYER.PLAIN, dark); slab(30.4, 32.4, b - 0.06, b + 0.06, 19.75, 19.87, 0); slab(30.4, 30.5, b - 0.4, b + 0.4, 19.5, 20.1, BOTTOM);
    M.use(LAYER.METAL, tall ? '#9aa1a4' : '#5b6165').cyl(x, y, 19.8, 20.6, 0.2, 0.46, 14, { top: false }).cyl(x, y, 20.6, tall ? 22.8 : 21.4, tall ? 0.62 : 0.5, tall ? 0.62 : 0.5, 16).use(LAYER.PLAIN, '#17191b').cyl(x, y, tall ? 22.8 : 21.4, tall ? 22.84 : 21.44, tall ? 0.52 : 0.42, tall ? 0.52 : 0.42, 16);
  }
  M.use(LAYER.PLAIN, dark).cyl(...L.pt(31.9, 26.2), 19.5, 26.1, 0.13, 0.13, 8).cyl(...L.pt(31.9, 26.2), 25.2, 25.9, 0.3, 0.3, 10); // flue
  slab(32.35, 32.7, 25, 39.6, 19.55, 19.85, BOTTOM); slab(32.35, 34.8, 39.45, 39.8, 19.55, 19.85, BOTTOM); slab(E1 - 0.1, E1 + 0.1, D, Y0, ROOF, 19.62, BOTTOM); slab(27.9, 28.1, D, 39.6, ROOF, 19.62, BOTTOM); slab(28.75, 28.85, D, 39.6, ROOF, 19.6, BOTTOM); slab(29.15, 29.25, D, 39.6, ROOF, 19.6, BOTTOM); slab(E1, 33.8, 39.55, 39.7, ROOF, 19.62, BOTTOM);
  M.use(LAYER.LOUVER, '#5c6468'); slab(30.2, 32.8, 24.4, 25.2, 19.6, 20.3, BOTTOM); M.use(LAYER.PANEL, '#eceeee'); slab(34.4, 35.35, 38.3, 39.7, ROOF, 21.1, BOTTOM);
  duct(F, [[19.2, -29.25, 19.9], [27.8, -29.25, 19.9]], 1.25, 0.85, { color: '#7c8286', flange: 1.4 }); duct(F, [[20.3, -28.6, 19.8], [20.3, -23.4, 19.8]], 0.55, 0.5, { color: '#a8adaf', flange: 1.3 }); duct(F, [[20.3, -27.5, 19.8], [25.8, -27.5, 19.8]], 0.4, 0.4, { color: '#8d9396', flange: 1.6 });
  for (const [a, h] of [[20.1, 21.5], [22.2, 21.5], [25.1, 22.5], [27.1, 22.6]]) { const [x, y] = L.pt(a, 29.3); M.use(LAYER.METAL, '#cdd0d1').cyl(x, y, 20.7, h, 0.62, 0.62, 18).use(LAYER.PLAIN, '#a4a9ab').cyl(x, y, h, h + 0.05, 0.4, 0.4, 14); }
  // openings: south
  const bronze = { frame: BRONZE, tint: '#4b4433' }, box1 = (W, s, h, k = 0.62) => win(W, s - k, s + k, h - k, h + k, { nu: 1 });
  win(south, 10.5, 17.6, 8.95, 12.85, { ...bronze, nu: 4, nv: 2 }); panel(south, 0.9, 4, 5.2, 6.6, '#b98d72', LAYER.LOUVER); win(south, 19.95, 23.5, 14.9, 17.2, { nu: 2 }); panel(south, 19.95, 24.9, 18.2, 18.4, '#8e979c');
  canopy(south, 16.3, 31.6, 5.2, 2.4); for (let s = 16.7; s < 31.5; s += 2.95) M.tube([[...south.pt(s, 0.02), 6.8], [...south.pt(s, 2.2), 5.25]], 0.025, 5);
  win(south, 22, 26.5, 1.8, 4.7, { nu: 3, room: ROOM.LOBBY }); ramp(south, 0.4, 21.5, 1.8, 2.2);
  south.M.use(LAYER.STUCCO, '#dfe1df').box(21.5, 32.4, 0, 1.8, 0, 2.2, BACK | TOP | BOTTOM).use(LAYER.CONCRETE, '#c6c5bf').box(21.5, 32.4, 1.78, 1.8, 0, 2.2, BACK | FRONT | LEFT | RIGHT | BOTTOM); railing(P, [south.pt(21.5, 2.1), south.pt(32.4, 2.1)], 1.8, { height: 1.05, glass: false, color: RAIL, post: 1.5 }); stairs(south.M.use(LAYER.CONCRETE, '#c6c5bf'), 35.4, 32.4, 0.1, 2.2, 0, 1.8);
  // east and north: raised walk to the orange doors, louvred units on the wall
  for (const h of [17.3, 11.2, 5]) { box1(east, 1.77, h); box1(east, 56.3, h === 5 ? 4.75 : h, 0.66); }
  for (const s of [23.4, 29.6]) win(east, s, s + 5.3, 7.9, 12.9, { ...bronze, nu: 3, nv: 3 });
  for (const s of [19, 35.6]) east.M.use(LAYER.LOUVER, '#aeb3b3').box(s, s + 4.2, 1.8, 3.95, 0.05, 1.1, 0).use(LAYER.PLAIN, '#7f8688').box(s - 0.05, s + 4.25, 3.95, 4.05, 0, 1.15, 0).box(s + 1.35, s + 1.45, 1.8, 3.95, 1.08, 1.13, 0).box(s + 2.75, s + 2.85, 1.8, 3.95, 1.08, 1.13, 0);
  for (const [s0, s1] of [[41.4, 42.8], [43, 46.4], [46.7, 49.3]]) panel(east, s0, s1, 5.5, 6.65, '#767f88', LAYER.LOUVER);
  panel(east, 50, 54.2, 1.8, 6.65, '#cf9a55', LAYER.RIB); box1(north, 20.65, 16.85); box1(north, 20.65, 10.6); for (const s of [25.9, 29.9]) panel(north, s, s + 1.2, 17.3, 18.5, s < 27 ? '#b07a4e' : '#9b6a63', LAYER.LOUVER); panel(north, 13.4, 15.9, 5.4, 6.7, '#c08e5f', LAYER.LOUVER);
  {
    const Z = 1.7, ring = ccw([L.pt(0.4, B), L.pt(A, B), L.pt(A, 52.6), L.pt(A + 2.8, 52.6), L.pt(A + 2.8, B + 2.8), L.pt(0.4, B + 2.8)]);
    M.use(LAYER.STUCCO, '#dddfdd').walls(ring, 0, Z).use(LAYER.POUR, '#c3c0bc').cap(ring, [], Z); railing(P, [L.pt(0.5, B + 0.1), L.pt(0.5, B + 2.7), L.pt(A + 2.7, B + 2.7), L.pt(A + 2.7, 52.7)], Z, { height: 1.05, glass: false, color: RAIL, post: 1.6 });
    const E = L.wall([A + 1.4, 49.2], [A + 1.4, 52.6]); stairs(E.M.use(LAYER.CONCRETE, '#bdbab4'), 0, 3.4, -1.3, 1.3, 0, Z); for (const t of [-1.25, 1.25]) M.use(LAYER.PLAIN, RAIL).tube([[...E.pt(0.1, t), 1.05], [...E.pt(3.4, t), Z + 1.05]], 0.03, 6);
    C.addFootprint(key, ring); C.solid(key, ring, 0, Z, { walk: true });
  }
  hedge(C, P, [L.pt(A + 1.5, 42), L.pt(A + 1.5, 0.6)], 0, 1.35, -1, 1, { color: '#4f5f38' });
  // west
  box1(west, 12.7, 16.7); box1(west, 26.6, 16.7); box1(west, 26.6, 10.6); box1(west, 45.2, 10.6); win(west, 29.3, 35.5, 1.9, 6.5, { ...bronze, nu: 4, nv: 2 }); panel(west, 35.9, 38.5, 4.7, 6.5, '#96404a', LAYER.LOUVER); panel(west, 8.8, 11.2, 5.1, 6.5, '#c79aa0', LAYER.LOUVER);
  const r = [L.u[0], L.u[1], 0], u = [0, 0, 1];
  C.lettering.line('DATA CENTER', { p: [...south.pt(30.1, 0.02), 22.3], r, u, size: 1.12, color: '#9aa2ab', depth: 0.1, key });
  [...'数据中心'].forEach((c, i) => C.lettering.line(c, { p: [...south.pt(31.6, 0.02), 20.15 - i * 2.88], r, u, size: 1.95, color: '#6d7690', depth: 0.12, key }));
  C.solid(key, L.ring(0, A, 0, B), 0, TER); C.solid(key, L.ring(0, Y, D, B), TER, ROOF, { walk: false }); C.solid(key, L.ring(S, A, 0, Y0), TER, ROOF, { walk: false }); C.solid(key, L.ring(Y, A, Y1, B), TER, 23.8, { walk: false }); C.solid(key, L.ring(Y, A, 0, 8.6), ROOF, 23.3, { walk: false }); C.solid(key, L.ring(0, S, 0, D), 24.7, HIGH, { walk: false, sky: false });
  C.addFootprint(key, L.ring(0, A, 0, B)); C.anchors.set(key, { x: 383.4, y: 65.6, h: 29 });
}

function energyCentre(C) {
  // outline, levels, openings and roof plan read off orthographic views of the capture, 1.6° off the mapped outline
  const key = 'ENERGY', P = C.part(key), M = P.M, L = new Plan(P, [452.74, -19.76], [507.99, 32.76]), F = L.F; // a along the south-east front, b towards the north-west
  const A = 76.2, E0 = 57.2, B = 36.2, N0 = 6.3, N1 = 60.2, BN = 56.7, DECK = 9.75, NR = 14.2, ER = 14.9, HIGH = 20.35, slab = (...a) => L.slab(...a);
  box(C, key, L, [0, E0, 0, B], 0, DECK, { lip: 0, roof: '#cbc9c6' }); box(C, key, L, [E0, A, 0, B], 0, ER, { lip: 0.3, roof: '#d3d0cc' }); box(C, key, L, [N0, N1, B, BN], 0, NR, { lip: 0.12, roof: '#bab6b4' });
  M.use(LAYER.PANEL, '#6c6c6d'); slab(60.2, 72.6, 5.9, 30.5, ER, ER + 0.14, BOTTOM); M.use(LAYER.PLAIN, '#8f9090'); for (let b = 5.9; b < 31; b += 6.15) slab(60.2, 72.6, b - 0.03, b + 0.03, ER, ER + 0.17, BOTTOM); slab(66.4, 66.46, 5.9, 30.5, ER, ER + 0.17, BOTTOM);
  M.use(LAYER.PLAIN, '#3c3a37'); for (const [a, b] of [[57.9, 31.6], [58.1, 0.7]]) slab(a, a + 1.7, b, b + 2, ER, ER + 0.35, BOTTOM);
  M.use(LAYER.PLAIN, '#4d4b4a'); for (const a of [20.3, 33.6, 47]) slab(a - 0.08, a + 0.08, B, BN, NR, NR + 0.05, BOTTOM); M.use(LAYER.STUCCO, WALL); slab(7, E0, 28.4, 28.6, DECK, DECK + 0.3, BOTTOM); slab(0, 0.25, 26.2, B, DECK, DECK + 0.35, BOTTOM); slab(6.4, 6.65, 26.2, B, DECK, DECK + 0.35, BOTTOM);
  // great frame over the deck: beams both ways, cantilevered to the front, posts in two rows
  const cols = [0.24, 7.15, 14.05, 20.85, 27.35, 33.85, 40.45, 46.95, 53.55, 56.9];
  M.use(LAYER.STUCCO, FRAME); for (const [b0, b1] of [[0, 0.42], [3.25, 3.8], [25.3, 25.9]]) slab(0, 57.2, b0, b1, 19.05, HIGH); slab(46.95, 57, 14.2, 14.6, 19.3, HIGH - 0.03); for (const a of cols) slab(a - 0.24, a + 0.24, 0.1, 25.8, 19.1, HIGH - 0.02);
  for (const a of cols) for (const b of [3.52, 25.6]) slab(a - 0.28, a + 0.28, b - 0.28, b + 0.28, a > 56 ? ER : DECK, 19.05, TOP | BOTTOM); slab(0, 0.52, 14.6, 15.2, DECK, 19.05, TOP | BOTTOM);
  for (const b of [3.52, 25.6]) slab(0, 53.8, b - 0.2, b + 0.2, 13.1, 13.95); slab(0.02, 0.44, 3.5, 25.6, 13.1, 13.95);
  // cooling cells: two rows of six behind dark mesh with thin bracing, white frames below them, a lower roof between the rows
  for (const [b0, b1, m, as, k] of [[4, 12.2, 8.1, [22.9, 28.1, 33.5, 39, 44.9, 50.6], -1], [16.7, 24.5, 20.9, [22.7, 28, 33.3, 38.9, 44.5, 50.2], 1]]) {
    M.use(LAYER.LOUVER, '#33383b'); slab(19.7, 53.4, b0, b1, DECK, 18.7, TOP | BOTTOM); M.use(LAYER.PLAIN, '#565a5c'); slab(19.6, 53.5, b0 - 0.1, b1 + 0.1, 18.7, 18.95);
    as.forEach((a, i) => fan(L, a, m, i < 5 ? 2.3 : 2.65, 18.95));
    const f = k < 0 ? b0 - 0.06 : b1 + 0.06, line = (a0, h0, a1, h1) => M.tube([[...L.pt(a0, f), h0], [...L.pt(a1, f), h1]], 0.035, 4, { caps: false }); M.use(LAYER.PLAIN, '#9da2a4');
    for (let i = 3; i < 8; i++) { const a = cols[i] + 0.4, z = cols[i + 1] - 0.4, c = (a + z) / 2; line(a, 14.1, z, 18.6); line(a, 18.6, z, 14.1); line(c, 14.1, c, 18.6); line(a, 16.35, z, 16.35); }
    M.use(LAYER.STUCCO, '#e4e6e5'); for (let i = 3; i < 8; i++) for (let j = 0; j < 6; j++) { const a = cols[i] + 0.55 + ((cols[i + 1] - cols[i] - 1.1) * j) / 5; slab(a - 0.11, a + 0.11, f - 0.12, f + 0.12, DECK, 12.7, TOP | BOTTOM); if (j < 5 && j !== 2) slab(a, a + (cols[i + 1] - cols[i] - 1.1) / 5, f - 0.12, f + 0.12, 12.45, 12.7, 0); }
  }
  M.use(LAYER.SCREED, '#565b5e'); slab(19.7, 53.4, 12.2, 16.7, DECK, 11.7, BOTTOM);
  // deck: small vents, a few flat ducts, two big pipes from the hall behind
  for (const a of [3.1, 5.1, 8.9, 10.7, 12.5, 16, 18]) for (const b of [5.2, 7.9, 10.3, 12.7, 18.2, 21, 23, 24.9]) { const [x, y] = L.pt(a, b); if (a > 17 && b > 11) continue; M.use(LAYER.PLAIN, '#eff0ee').cyl(x, y, DECK, DECK + 0.6, 0.18, 0.18, 9).cyl(x, y, DECK + 0.5, DECK + 0.8, 0.3, 0.25, 9); }
  M.use(LAYER.PLAIN, '#e9eae8'); for (const [a, b] of [[2.9, 14.6], [12.3, 14.2]]) slab(a - 0.2, a + 0.2, b - 1.6, b + 1.6, DECK + 0.15, DECK + 0.5, 0);
  M.use(LAYER.PLAIN, '#5a5550'); slab(1, 18.6, 17.05, 17.15, DECK, DECK + 0.03, BOTTOM);
  const silver = { color: '#d3d6d6', seg: 14 }; pipe(F, [[32.3, -36, 10.8], [32.3, -24.4, 10.8]], 0.55, silver); pipe(F, [[33.4, -36, 10.8], [33.7, -34.7, 10.8], [35.4, -33.5, 10.8], [35.6, -32.4, 10.8], [35.6, -24.4, 10.8]], 0.55, silver); pipe(F, [[18.5, -24, 11.2], [18.5, -12.8, 11.2], [17.2, -11.8, 11.2], [16.6, -11.8, 10.1]], 0.28, silver); pipe(F, [[19.2, -24, 11.2], [19.2, -12.4, 11.2]], 0.2, silver);
  grille(P, [L.pt(0.12, 26.2), L.pt(0.12, 0.12), L.pt(57, 0.12)], DECK, 1.15);
  // stair towers of the hall, each under an open frame
  box(C, key, L, [N0, 10.2, 46.4, BN], NR, 18.3, { lip: 0.2 }); box(C, key, L, [54, N1, 48.5, BN], NR, 19.3, { lip: 0.2 }); M.use(LAYER.STUCCO, WALL); slab(10.2, 13.75, BN - 0.35, BN, NR, 18.3); slab(N1 - 0.3, N1, B, 48.5, NR, 15.3);
  for (const [as, bs, h] of [[[N0 + 0.2, 10, 13.75, 16.2], [46.6, BN - 0.2], NR], [[50.3, 53.5, 56.6, N1 - 0.2], [B + 0.2, 45.8, BN - 0.2], NR]]) {
    M.use(LAYER.STUCCO, FRAME); for (const b of bs) slab(as[0] - 0.2, as[as.length - 1] + 0.2, b - 0.2, b + 0.2, 19.55, HIGH - 0.05); for (const a of as) slab(a - 0.18, a + 0.18, bs[0], bs[bs.length - 1], 19.6, HIGH - 0.07);
    for (const a of [as[0], as[2], as[3]]) for (const b of bs) slab(a - 0.2, a + 0.2, b - 0.2, b + 0.2, h, 19.55, TOP | BOTTOM);
  }
  // south-east front
  const S = L.wall([0, 0], [A, 0]), bronze = { frame: '#9a6f35', tint: '#33352f' }, louvre = '#aeb4b6';
  panel(S, 14.9, 20.7, 1.5, 8.15, louvre, LAYER.LOUVER); S.M.use(LAYER.PLAIN, '#e8eaea').box(14.9, 20.7, 6.4, 6.6, 0, 0.1, BACK); win(S, 23.5, 26.1, 5.75, 8.15, { nu: 2 }); win(S, 34.2, 45.5, 1.5, 8.15, { ...bronze, nu: 7, nv: 3 }); panel(S, 47.2, 52.9, 1.5, 8.15, louvre, LAYER.LOUVER); panel(S, 53.4, 56.2, 5.55, 7.95, '#a53a42', LAYER.LOUVER);
  canopy(S, 12.4, 17.4, 4.55, 1.5); canopy(S, 29.5, 33.3, 4.45, 1.4);
  walkway(L, [[[9.2, -3], [54.3, -3], [54.3, 0], [9.2, 0], 1.5]]); L.steps([9.2, -3], [6.9, 0], 1.5, -1); L.steps([54.3, -3], [56.5, 0], 1.5, 1); grille(P, [L.pt(9.2, -2.9), L.pt(54.3, -2.9)], 1.5, 1.05);
  // hall: north-east, north-west and south-west sides, with the raised walk round it
  const N = L.wall([N1, BN], [N0, BN]), E = L.wall([N1, B], [N1, BN]), W = L.wall([N0, BN], [N0, B]), W2 = L.wall([0, B], [0, 0]), sq = (f, s, h, k = 0.6, o = {}) => win(f, s - k, s + k, h - k, h + k, { nu: 1, ...o });
  for (const h of [16.4, 12.55, 5.95]) sq(N, 1.5, h, 0.6); for (const h of [12.05, 6]) sq(N, 51.9, h, 0.6); sq(N, 17.25, 12.7, 0.6); panel(N, 29.8, 31, 12.2, 13.4, '#b58a68', LAYER.LOUVER); win(N, 20.5, 23, 6.4, 7.3, { nu: 2 }); win(N, 4, 6.25, 6.9, 7.8, { nu: 2 }); panel(N, 4.6, 6.05, 1.5, 3.8, '#6f7679'); panel(N, 48.5, 49.9, 1.5, 3.8, '#6f7679'); canopy(N, 47.4, 51, 4.3, 1.3); panel(N, 24, 27.4, 1.5, 4.2, louvre, LAYER.LOUVER); canopy(N, 22, 33, 4.35, 1.4);
  sq(E, 18.6, 12.4, 0.55); win(W, 4.8, 6.05, 10.1, 11.45, { nu: 2 }); win(W, 10.95, 12.1, 2.5, 3.7, { nu: 1 });
  walkway(L, [[[6.9, BN], [N1 + 2.8, BN], [N1 + 2.8, BN + 2.8], [6.9, BN + 2.8], 1.5], [[N1, B], [N1 + 2.8, B], [N1 + 2.8, BN], [N1, BN], 1.5], [[N0 - 2.9, B], [N0, B], [N0, 44.6], [N0 - 2.9, 44.6], 1.5]]);
  L.steps([6.9, BN], [4.4, BN + 2.8], 1.5, -1); L.steps([N0 - 2.9, 44.6], [N0, 47], 1.5, 2); grille(P, [L.pt(6.9, BN + 2.7), L.pt(N1 + 2.7, BN + 2.7), L.pt(N1 + 2.7, B + 0.1)], 1.5, 1.05); grille(P, [L.pt(N0 - 2.8, 44.6), L.pt(N0 - 2.8, B + 0.1)], 1.5, 1.05);
  for (const [x, y, c] of [[428, 14.8, '#eceded'], [428.9, 13.9, '#7f9fc4'], [429.7, 12.9, '#eceded']]) M.use(LAYER.PLAIN, c).cyl(x, y, 1.5, 3, 0.42, 0.42, 16).cyl(x, y, 3, 3.2, 0.42, 0.2, 16).cyl(x, y, 3.2, 3.32, 0.12, 0.12, 8);
  // south-west end: door on a small landing with steps
  win(W2, 12.55, 13.8, 2.4, 3.7, { nu: 1 }); panel(W2, 19.4, 20.4, 1.5, 3.65, '#8a7560'); sq(W2, 24.6, 3.4, 0.65); canopy(W2, 17.8, 21.5, 4.2, 1.3); panel(W2, 11.5, 12.4, 7.45, 7.85, '#a08478', LAYER.LOUVER);
  walkway(L, [[[-2.9, 14.4], [0, 14.4], [0, 22.8], [-2.9, 22.8], 1.5]]); L.steps([-2.9, 22.8], [0, 25.2], 1.5, 2); grille(P, [L.pt(-2.8, 22.8), L.pt(-2.8, 14.5), L.pt(0, 14.5)], 1.5, 1.05);
  C.solid(key, L.ring(19.7, 53.4, 4, 24.5), DECK, 18.9, { walk: false }); C.solid(key, L.ring(0, 57.2, 0, 25.9), 19.1, HIGH, { walk: false, sky: false });
  C.addFootprint(key, ccw([[0, 0], [A, 0], [A, B], [N1, B], [N1, BN], [N0, BN], [N0, B], [0, B]].map((p) => L.pt(...p)))); C.anchors.set(key, { x: 462, y: 24, h: 24 });
}

function laboratory(C) {
  // outline from OpenStreetMap (it fits); levels, openings and roof plan read off orthographic views of the capture
  const key = 'FIRE', P = C.part(key), M = P.M, L = new Plan(P, [487.7, -49.8], [516.6, -47.1]), F = L.F, A = 29.2, B = 46.4, D = 29.4, LOW = 7.7, ONE = 13.95, TWO = 18.9, HIGH = 22.6, slab = (...a) => L.slab(...a), r = [L.u[0], L.u[1], 0], u = [0, 0, 1];
  box(C, key, L, [0, A, D, B], 0, LOW - 0.35, { roof: '#aca9ab', lip: 0 }); parapet(M, L.ring(0, A, D, B), LOW - 0.35, LOW, { w: 0.85, color: WALL, layer: LAYER.STUCCO, cap: '#d2d3d2' });
  box(C, key, L, [0, A, 0, D], 0, ONE, { lip: 0, roof: '#cfccca' }); box(C, key, L, [10, A, 7.7, D], ONE, TWO, { lip: 0, roof: '#bfbcbd' }); box(C, key, L, [0, 10, 25.3, D], ONE, TWO, { lip: 0, roof: '#bfbcbd' });
  M.use(LAYER.STUCCO, WALL); slab(0, 10, 23.9, 25.3, 17.45, TWO - 0.01, BACK | TOP); M.use(LAYER.SCREED, '#bfbcbd').cap(L.ring(0, 10, 23.9, 25.3), [], TWO); // slab over the head of the stair
  box(C, key, L, [20, A, 26, D], TWO, HIGH, { lip: 0.12, roof: '#b7b5b6' }); box(C, key, L, [22.3, 24.5, 22.6, 26], TWO, 21.9, { lip: 0, roof: '#ececec' }); M.use(LAYER.STUCCO, WALL); slab(19.9, 20.15, 22.5, 26, TWO, 20, BOTTOM); slab(20.15, 22.3, 22.45, 22.7, TWO, 20, BOTTOM);
  // open stair from the terrace to the upper roof
  stairs(M.at(F.x, F.y, F.ux, F.uy, 0).use(LAYER.PLAIN, '#d9d6cb'), 2.2, 9.9, -23.75, -22.45, ONE, TWO, { solid: false, th: 0.08 }); M.use(LAYER.STUCCO, WALL); for (const b of [22.38, 23.82]) M.sweep([[...L.pt(2, b), ONE], [...L.pt(9.95, b), TWO]], [[0.05, -0.18], [0.05, 0.3], [-0.05, 0.3], [-0.05, -0.18], [0.05, -0.18]], { caps: true });
  // rails: dark bars close together
  grille(P, [L.pt(19.9, D - 0.12), L.pt(0.12, D - 0.12), L.pt(0.12, 24), L.pt(9.9, 24)], TWO, 1.25); grille(P, [L.pt(10.1, 22.3), L.pt(10.1, 7.8), L.pt(A - 0.12, 7.8), L.pt(A - 0.12, 25.9)], TWO, 1.25); grille(P, [L.pt(0.12, 22.3), L.pt(0.12, 0.12), L.pt(A - 0.12, 0.12), L.pt(A - 0.12, 7.6)], ONE, 1.15);
  // roof: joint, blue pipes, hoods, three white tanks, silver vents, three blue fans linked by white ducts, a mast
  M.use(LAYER.PLAIN, '#7d6c5e'); slab(13.85, 14.1, 13.6, D, TWO, TWO + 0.05, BOTTOM); const blue = { color: '#86a5c9', posts: 2.2 };
  pipe(F, [[10, -12.6, 14.4], [2.6, -12.5, 14.4], [2.5, -2.6, 14.4], [28.5, -2.8, 14.4]], 0.1, { ...blue, base: ONE }); pipe(F, [[10.2, -13.5, 19.3], [28.8, -13.3, 19.3]], 0.1, { ...blue, base: TWO }); pipe(F, [[20.1, -22.4, 19.3], [20, -13.6, 19.3]], 0.1, { ...blue, base: TWO });
  for (const [a0, a1, b0, b1, h, t] of [[5.3, 6.5, 11.5, 13.6, ONE, '#84492b'], [16.05, 17.15, 12.7, 14.5, TWO, '#62443f'], [18.9, 21.3, 18.8, 20, TWO, '#4d3735']]) { M.use(LAYER.LOUVER, t); slab(a0, a1, b0, b1, h + 0.15, h + 1.15, TOP | BOTTOM); M.use(LAYER.PLAIN, t); slab(a0 - 0.12, a1 + 0.12, b0 - 0.12, b1 + 0.12, h + 1.15, h + 1.3, 0); }
  for (const [a0, a1, b0, b1] of [[24.75, 28.05, 21.45, 23.95], [24.55, 26.85, 18.2, 20.6], [24.7, 26.9, 14.9, 17.3]]) { M.use(LAYER.PLAIN, '#7b8084'); slab(a0 + 0.1, a1 - 0.1, b0 + 0.1, b1 - 0.1, TWO, TWO + 0.4, TOP | BOTTOM); M.use(LAYER.PLAIN, a1 > 28 ? '#ebe2de' : '#ebecec'); slab(a0, a1, b0, b1, TWO + 0.4, 21.3, 0); slab(a0 + 0.14, a1 - 0.14, b0 + 0.14, b1 - 0.14, 21.3, 21.45, BOTTOM); M.use(LAYER.PLAIN, '#6d6a69'); for (const q of [0.35, 0.68]) M.cyl(...L.pt(a0 + (a1 - a0) * q, (b0 + b1) / 2 + (q - 0.5) * 1.2), 21.45, 21.6, 0.2, 0.2, 10); }
  for (const [h, l] of [[TWO, [[14.3, 12.1], [13.8, 9.9], [21.7, 10.1], [23.7, 12.2], [25.1, 12.3], [27, 12.7], [25.6, 10.1], [15, 9.3], [17.4, 18.6]]], [ONE, [[0.7, 8.8], [0.7, 7.4], [0.7, 2.6], [0.9, 1], [6.8, 0.9], [12.6, 1], [19.1, 1], [21.1, 1.4], [25, 1.1]]]]) for (const [a, b] of l) M.use(LAYER.METAL, '#d6d9d9').cyl(...L.pt(a, b), h, h + 0.85, 0.2, 0.2, 10).cyl(...L.pt(a, b), h + 0.85, h + 1.1, 0.28, 0.28, 10);
  hatch(F, 28, -11.4, TWO, 1, 1, true); M.use(LAYER.PLAIN, '#54585a'); slab(5.4, 6.2, 17.3, 18.6, ONE, ONE + 0.95, BOTTOM); M.use(LAYER.METAL, '#a6abad'); slab(12, 13, 24.6, 25.6, TWO, TWO + 0.6, BOTTOM);
  for (const [b, t, w, c] of [[28.4, 34, 1.5, '#2f9db0'], [27.55, -34, 1, '#e6ecec'], [26.7, 34, 1.5, '#2f9db0'], [25.8, -34, 1, '#e6ecec'], [24.95, 34, 1.5, '#2f9db0']]) { const q = Math.atan2(L.u[1], L.u[0]) + (t * Math.PI) / 180; M.at(...L.pt(1.75, b), Math.cos(q), Math.sin(q), 0).use(LAYER.PLAIN, c).box(-w / 2, w / 2, TWO + 0.75, TWO + 1.65, -0.27, 0.27, 0); if (w > 1.2) M.use(LAYER.PLAIN, '#7f878b').box(-w / 2 + 0.1, w / 2 - 0.1, TWO, TWO + 0.75, -0.22, 0.22, TOP | BOTTOM); }
  M.use(LAYER.PLAIN, '#c9cccd').tube([[...L.pt(15.9, 18), TWO], [...L.pt(15.9, 18), 30.4]], 0.05, 6); for (const h of [29.2, 30]) M.tube([[...L.pt(15.5, 18), h], [...L.pt(16.3, 18), h]], 0.03, 5);
  // south front and the storey set back above it
  const S = L.wall([0, 0], [A, 0]), S2 = L.wall([10, 7.7], [A, 7.7]), W2 = L.wall([10, 23.9], [10, 7.7]), W = L.wall([0, B], [0, 0]), E = L.wall([A, 0], [A, B]), N = L.wall([A, B], [0, B]), N2 = L.wall([A, D], [0, D]), sq = (f, s, h, k = 0.6, o = {}) => win(f, s - k, s + k, h - k, h + k, { nu: 1, ...o }), glass = { frame: '#565c60', tint: '#59666b' };
  win(S, 10.7, 18.2, 1.45, 6.95, { frame: '#a8762f', nu: 5, nv: 2, room: ROOM.LOBBY, tint: '#3a3a36' }); canopy(S, 10, 15.6, 4.35, 1.3); panel(S, 7.3, 9.4, 11.25, 12.65, '#a4343c', LAYER.LOUVER);
  win(S2, 0.7, 6.5, 14.85, 15.95, { nu: 6 }); win(S2, 9, 18.1, 14.85, 15.95, { nu: 7 }); panel(S2, 6.7, 7.9, ONE, 16.05, '#6b4a3c');
  C.lettering.line('可持续大气环境中央实验室', { p: [...S2.pt(9.35, 0.02), 18.2], r, u, size: 1.12, gap: 0.27, color: '#6c7fa8', depth: 0.1, key });
  C.lettering.line('Sustainable Atmospheric Environment Research Facility', { p: [...S2.pt(9.35, 0.02), 17.25], r, u, size: 0.44, gap: 0.12, color: '#7285aa', depth: 0.05, key });
  C.lettering.line('SAERF', { p: [...W2.pt(9.65, 0.02), 17.95], r: [W2.ux, W2.uy, 0], u, size: 1.75, color: '#5077a6', depth: 0.12, gap: 1.05, key });
  win(W2, 2.5, 5.6, 15.25, 16.05, { nu: 2 }); panel(W2, 6.4, 7.6, ONE, 16.1, '#c3c7c7'); canopy(W2, 5.4, 8.6, 16.5, 1.2);
  // west: glazed corner, doors under canopies along the raised walk
  win(W, 0.3, 8.4, 1.45, 6.25, { ...glass, nu: 5, nv: 2, room: ROOM.LOBBY }); sq(W, 19.1, 8.65); win(W, 18.2, 20, 4.65, 5.85, { nu: 2 }); win(W, 18.3, 19.65, 1.45, 3.85); canopy(W, 17.3, 20.8, 4.15, 1.4); sq(W, 30.5, 11.85, 0.75);
  canopy(W, 31.4, 37.1, 4.1, 1.5); panel(W, 32.1, 34.5, 1.45, 3.85, '#d5d6d2'); panel(W, 36.5, 38, 1.45, 3.85, '#a03038'); canopy(W, 42.6, 45.6, 4.05, 1.4); win(W, 43.2, 44.7, 1.45, 3.85);
  // east and north
  panel(E, 8.6, 14.75, 15.3, 15.95, '#8b8f8c', LAYER.LOUVER); panel(E, 15.2, 17.4, 17, 17.6, '#aab0b1', LAYER.LOUVER); for (const h of [15.65, 11.55, 8.65]) sq(E, 27.4, h, 0.65); canopy(E, 15, 18.6, 4.15, 1.3); panel(E, 16.2, 17.4, 1.45, 3.85, '#9a7f74'); canopy(E, 29, 31.9, 4.1, 1.3); win(E, 29.8, 31.2, 1.45, 3.85); win(E, 38.2, 46.2, 1.45, 6.25, { ...glass, nu: 5, nv: 2, room: ROOM.LOBBY });
  win(N, 0.4, 9.4, 1.5, 6.35, { ...glass, tint: '#66777f', nu: 6, nv: 2, room: ROOM.LOBBY }); win(N2, 15.9, 17.4, 12.1, 13, { nu: 1 }); panel(N2, 22.5, 23.6, 16.4, 17.5, '#c98a55', LAYER.LOUVER);
  // raised walk round three sides, sloping down to the south-east corner
  walkway(L, [[[-2.9, 0], [0, 0], [0, B], [-2.9, B], 1.45], [[-2.9, -2.9], [17, -2.9], [17, 0], [-2.9, 0], 1.45], [[17, -2.9], [A, -2.9], [A, 0], [17, 0], [1.45, 0.45, 0.45, 1.45]], [[A, -2.9], [A + 2.9, -2.9], [A + 2.9, 0], [A, 0], 0.45], [[A, 0], [A + 2.9, 0], [A + 2.9, 15], [A, 15], [0.45, 0.45, 1.45, 1.45]], [[A, 15], [A + 2.9, 15], [A + 2.9, B], [A, B], 1.45]]);
  L.steps([-2.9, 26.3], [-5.3, 28.8], 1.45, -1); L.steps([A + 0.3, B], [A + 2.9, B + 2.6], 1.45, 2);
  grille(P, [[...L.pt(-2.8, B - 0.1), 1.45], [...L.pt(-2.8, 28.8), 1.45]], 0, 1.05); grille(P, [[...L.pt(-2.8, 26.3), 1.45], [...L.pt(-2.8, -2.8), 1.45], [...L.pt(17, -2.8), 1.45], [...L.pt(A, -2.8), 0.45]], 0, 1.05); grille(P, [[...L.pt(A + 2.8, 0), 0.45], [...L.pt(A + 2.8, 15), 1.45], [...L.pt(A + 2.8, B), 1.45]], 0, 1.05);
  C.addFootprint(key, L.ring(0, A, 0, B)); C.anchors.set(key, { x: 501, y: -30, h: 27 });
}

/**
 * One-storey pavilion before the flank of residence 1A: a flat roof behind a parapet, and round its three street sides a
 * canopy of smooth pale panels, two rows deep, that hangs on rods from the parapet. The hut on the lawn beside it, too.
 */
function clinic(C) {
  const key = 'CLINIC', P = C.part(key), M = P.M, RIM = 4.6, ROOF = 4.2, LID = 3.28;
  const inner = [[109.5, -240.4], [122.6, -216.7], [105.7, -206.9], [91.8, -218.9]], outer = [[111.8, -242], [126.8, -215.7], [105.6, -203.2], [89.3, -215.7]]; // southern end, east, north and west corner
  const ring = [...inner, [90.9, -219.9], [93.4, -225.4], [108, -242.9]], mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], lid = ccw([...inner, ...outer.slice().reverse()]);
  M.use(LAYER.SCREED, '#aaa4a1').cap(ring, [], ROOF, { ang: 0.71 }).use(LAYER.STUCCO, '#cfcfcc').sweep([...inner, ring[4]], [[0, 3.05], [0, RIM], [-0.36, RIM], [-0.36, ROOF - 0.02]], { caps: true });
  for (let i = 0; i < 3; i++) {
    const F = Face.between(P, inner[i], inner[i + 1]), n = Math.round(F.len / 2.3), at = (t, d) => mix(mix(inner[i], inner[i + 1], t), mix(outer[i], outer[i + 1], t), d);
    F.glass(0.5, F.len - 0.5, 0.25, 2.9, -0.1, { room: ROOM.LOBBY, w: 4.6, sh: 3.4, base: 0, d: 7, tint: '#93a0a3', seed: i });
    F.M.use(LAYER.STUCCO, '#dcdedb').box(0, 0.5, 0, 3.06, -0.4, 0, BACK).box(F.len - 0.5, F.len, 0, 3.06, -0.4, 0, BACK).box(0.5, F.len - 0.5, 2.9, 3.06, -0.4, 0, BACK).use(LAYER.STONE, '#a7a6a0').box(0, F.len, 0, 0.25, -0.3, 0.02, BACK).use(LAYER.PLAIN, INK);
    for (let k = 1; k < n; k++) F.M.box((F.len * k) / n - 0.035, (F.len * k) / n + 0.035, 0.25, 2.9, -0.1, 0, BACK | TOP | BOTTOM);
    F.M.box(0.5, F.len - 0.5, 2.25, 2.31, -0.1, -0.01, BACK | LEFT | RIGHT).use(LAYER.STUCCO, '#dcdedb'); for (let s = 4.6; s < F.len - 3; s += 4.6) F.M.box(s - 0.2, s + 0.2, 0.25, 2.9, -0.2, 0.03, BACK);
    M.use(LAYER.PLAIN, '#6d7477'); for (let k = i ? 1 : 0, m = Math.round(F.len / 1.42); k <= m; k++) ribbon(M, [at(k / m, 0), at(k / m, 1)], 0.07, LID + 0.006);
    M.use(LAYER.PLAIN, '#eef0f0'); for (let k = 0, m = Math.round(F.len / 3.3); k < m; k++) M.tube([[...at((k + 0.5) / m, 0), RIM - 0.08], [...at((k + 0.5) / m, 0.86), LID]], 0.026, 5);
  }
  M.use(LAYER.GLOSS, '#e2e6e8').cap(lid, [], LID).use(LAYER.PLAIN, '#e9ebeb').walls(lid, LID - 0.14, LID).cap(lid, [], LID - 0.14, { up: false }).use(LAYER.PLAIN, '#6d7477'); ribbon(M, inner.map((p, i) => mix(p, outer[i], 0.5)), 0.04, LID + 0.005);
  C.solid(key, ring, 0, ROOF); C.solid('', lid, LID - 0.14, LID, { walk: false, pick: false }); C.addFootprint(key, ring); C.anchors.set(key, { x: 106.5, y: -223, h: 8 });
  // white hut with a low grey gable
  const [a, b] = [[119.35, -233.55], [122.05, -229.25]], u = [(b[0] - a[0]) / 5.08, (b[1] - a[1]) / 5.08], hut = [[-2.35, 1.15], [2.35, 1.15], [2.35, -1.15], [-2.35, -1.15]].map(([s, t]) => [120.7 + s * u[0] + t * u[1], -231.4 + s * u[1] - t * u[0]]);
  M.at(120.7, -231.4, u[0], u[1], 0).use(LAYER.CONCRETE, '#b9b7b1').box(-2.5, 2.5, 0, 0.12, -1.3, 1.3, BOTTOM).use(LAYER.PANEL, '#eceeed').box(-2.35, 2.35, 0.12, 2.34, -1.15, 1.15, TOP | BOTTOM).use(LAYER.PLAIN, '#c3c8ca').box(-0.45, 0.45, 0.14, 2.1, 1.15, 1.19, BACK);
  M.use(LAYER.SEAM, '#a4abb4').sweep([a, b], [[1.38, 2.3], [1.38, 2.36], [0, 2.7], [-1.38, 2.36], [-1.38, 2.3], [1.38, 2.3]], { caps: true });
  C.solid('', ccw(hut), 0, 2.4, { pick: false });
}

export function buildServices(C) {
  dataCentre(C); energyCentre(C); laboratory(C); clinic(C);
}
