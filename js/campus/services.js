// Service buildings in the east: data centre, energy centre and the laboratory building that OpenStreetMap calls the
// fire service centre; plus the clinic beside residence 1A. White rendered boxes with few windows, terraces full of
// plant under open white frames. Outlines from OpenStreetMap, levels measured in the capture, openings read off
// oblique views (±1 m); the machines are generic.
import { LAYER, ROOM, BACK, TOP, BOTTOM, LEFT, RIGHT, Face, railing, parapet, stairs } from '../build/facade.js';
import { ccw } from './campus.js';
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

/** White open frame: posts on a grid, beams both ways at the top, a lower ring beam. */
function frame(L, [a0, a1, b0, b1], h0, h1, { na, nb, mid = null, inner = true, w = 0.42, th = 0.6 } = {}) {
  const F = L.F, at = (i, n, p, q) => p + ((q - p) * i) / n, B = (s0, s1, y0, y1, t0, t1, skip = 0) => F.M.use(LAYER.STUCCO, FRAME).box(s0, s1, y0, y1, -t1, -t0, skip);
  for (let i = 0; i <= na; i++) B(at(i, na, a0, a1) - w / 2, at(i, na, a0, a1) + w / 2, h1 - th, h1, b0, b1, 0);
  for (let j = 0; j <= nb; j++) B(a0, a1, h1 - th + 0.04, h1 - 0.02, at(j, nb, b0, b1) - w / 2, at(j, nb, b0, b1) + w / 2, 0);
  for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) { if (!inner && i % na && j % nb) continue; const a = at(i, na, a0, a1), b = at(j, nb, b0, b1); B(a - w / 2, a + w / 2, h0, h1 - th, b - w / 2, b + w / 2, TOP | BOTTOM); }
  if (mid) for (const [p0, p1, q0, q1] of [[a0, a1, b0 - w / 2, b0 + w / 2], [a0, a1, b1 - w / 2, b1 + w / 2], [a0 - w / 2, a0 + w / 2, b0, b1], [a1 - w / 2, a1 + w / 2, b0, b1]]) B(p0, p1, mid - 0.45, mid, q0, q1, 0);
}

/** Cooling cell: dark box with louvred sides and a round fan with blades on top. */
function cell(L, a, b, s, h0, h1) {
  const M = L.F.M, r = s * 0.4, [x, y] = L.pt(a, b);
  M.use(LAYER.LOUVER, '#6e767b').box(a - s / 2, a + s / 2, h0, h1 - 0.9, -b - s / 2, -b + s / 2, TOP | BOTTOM).use(LAYER.PLAIN, '#53595d').box(a - s / 2, a + s / 2, h1 - 0.9, h1 - 0.7, -b - s / 2, -b + s / 2, 0);
  M.use(LAYER.PLAIN, '#7b8286').cyl(x, y, h1 - 0.7, h1 + 0.35, r, r * 1.04, 28, { top: false }).use(LAYER.PLAIN, '#1e2225').cyl(x, y, h1 - 0.3, h1 - 0.24, r * 0.99, r * 0.99, 28).use(LAYER.PLAIN, '#6d7478').cyl(x, y, h1 - 0.24, h1 + 0.1, r * 0.16, r * 0.16, 12);
  for (let k = 0; k < 8; k++) { const g = (k / 8) * Math.PI * 2 + a; M.at(x, y, Math.cos(g), Math.sin(g), 0).box(0, r * 0.95, h1 - 0.16, h1 - 0.1, -0.2, 0.2, BOTTOM); }
}

function dataCentre(C) {
  const key = 'DATA', P = C.part(key), L = new Plan(P, [361.7, 41], [393.9, 32.9]), M = P.M, A = 33.2, B = 57.3, D = 22.4, S = 17.6;
  // body, with the plant terrace in the south-west and the yard in the north-east let into it
  const roof = ccw([L.pt(0, D), L.pt(24.4, D), L.pt(24.4, 40.6), L.pt(24.4, 53), L.pt(A, 53), L.pt(A, B), L.pt(0, B)]);
  M.use(LAYER.SCREED, '#cfcfcb').cap(roof, [], 18.5).cap(L.ring(S, A, 0, D), [], 18.5).use(LAYER.SCREED, '#a5a6a3').cap(L.ring(0, S, 0, D), [], 12.8).cap(L.ring(24.4, A, 40.6, 53), [], 13.6).cap(L.ring(24.4, A, D, 40.6), [], 17.4);
  const wall = (p, q, h0, h1) => { const F = L.wall(p, q); F.M.use(LAYER.STUCCO, WALL).rect(0, F.len, h0, h1, 0); return F; };
  const south = wall([0, 0], [A, 0], 0, 12.8), east = wall([A, 0], [A, B], 0, 14.6), north = wall([A, B], [0, B], 0, 19.2), west = wall([0, B], [0, 0], 0, 12.8);
  south.M.use(LAYER.STUCCO, WALL).rect(S, A, 12.8, 22.9, 0).box(S, A, 12.8, 22.9, -0.4, -0.001, 1); // free-standing upper wall with the lettering
  east.M.use(LAYER.STUCCO, WALL).rect(0, D, 14.6, 19.2, 0).rect(D, 40.6, 14.6, 18.2, 0).rect(53, B, 14.6, 22.4, 0); west.M.use(LAYER.STUCCO, WALL).rect(0, B - D, 12.8, 19.2, 0);
  M.use(LAYER.STUCCO, WALL); for (const [p, q, h0, h1] of [[[S, D], [0, D], 12.8, 19.1], [[S, 0], [S, D], 12.8, 18.5], [[24.4, 53], [24.4, 40.6], 13.6, 18.5], [[A, 53], [24.4, 53], 13.6, 18.5], [[24.4, 40.6], [A, 40.6], 13.6, 18.2]]) { const F = L.wall(q, p); F.M.use(LAYER.STUCCO, WALL).rect(0, F.len, h0, h1, 0); }
  box(C, key, L, [28.8, A, 52.8, B], 18.5, 22.4, { roof: '#8f9268', lip: 0.35, solid: false });
  M.use(LAYER.STUCCO, WALL).sweep([L.pt(24.2, D), L.pt(24.2, 52.8)], [[0.12, 18.5], [0.12, 19.1], [-0.12, 19.1], [-0.12, 18.5]], { caps: true });
  parapet(M, [L.pt(28.8, B), L.pt(0, B), L.pt(0, D)], 18.5, 19.2, { closed: false, w: 0.24, color: WALL, layer: LAYER.STUCCO });
  frame(L, [0.3, A - 0.2, 0.3, D], 12.8, 24.2, { na: 6, nb: 4, mid: 18.4, inner: false });
  railing(P, [L.pt(S - 0.3, D - 0.4), L.pt(S - 0.3, 0.4), L.pt(0.4, 0.4), L.pt(0.4, D - 0.4)], 12.8, { height: 1.2, glass: false, color: RAIL, post: 1.6 });
  // generators and coolers on the terrace
  const F = L.F;
  for (const [a, b] of [[2, 3], [2, 9], [2, 15], [10, 4], [10, 12.6]]) { M.at(F.x, F.y, F.ux, F.uy, 0).use(LAYER.PANEL, '#9ea5a8').box(a, a + 5.4, 13.2, 17.6, -b - 5, -b, 0).use(LAYER.LOUVER, '#757d82').box(a + 0.3, a + 5.1, 13.8, 17, -b - 0.02, -b + 0.05, BACK).use(LAYER.LOUVER, '#6a7277').box(a + 0.6, a + 4.8, 17.6, 18.6, -b - 4.4, -b - 0.6, BOTTOM); pipe(F, [[a + 2.7, -b - 2.5, 18.6], [a + 2.7, -b - 2.5, 21.2]], 0.36, { color: '#8a9195' }); }
  condensers(F, 25, -39.6, 17.4, 8, { along: false, w: 3.2, d: 1.5, H: 2.2, gap: 0.5 }); condensers(F, 20, -29.6, 18.5, 2, { w: 1.9, d: 1.4 }); airHandler(F, 19, 23.4, -34.6, -32.8, 18.5); condensers(F, 26.6, -51.6, 13.6, 7, { along: false, w: 3, d: 1.2, H: 1.9, gap: 0.35 });
  for (let k = 0; k < 9; k++) ventPipe(F, 19 + ((k * 5.3) % 13), -2 - ((k * 7.7) % 19), 18.5, 1.1);
  frame(L, [24.8, A - 0.3, 41, 52.4], 13.6, 18.2, { na: 2, nb: 3, inner: false, w: 0.3, th: 0.4 }); P.T.use(0, '#cfdfe0').cap(L.ring(24.8, 28.4, 41, 52.4), [], 18.24);
  // openings
  win(south, 10.2, 17, 9, 12, { frame: BRONZE, nu: 4, nv: 2, tint: '#5e5136' }); panel(south, 0.8, 3.6, 5, 6.1, '#8a6335', LAYER.LOUVER); canopy(south, 15.6, 30.2, 5.4, 2.4); win(south, 21, 25.4, 1.5, 4.6, { nu: 3, room: ROOM.LOBBY }); ramp(south, 1, A - 0.6, 1.45, 2.2);
  win(west, 19, 24, 0.9, 4.4, { frame: BRONZE, nu: 4, nv: 2, tint: '#5e5136' }); panel(west, 24.6, 26.6, 2.9, 4.1, '#8d2b3a'); panel(west, 6.2, 8.2, 2.9, 4, '#8d2b3a');
  for (const [s, h] of [[8.4, 14.6], [18.4, 14.6], [6.8, 8.6], [18.4, 8.6], [31.4, 8.6]]) win(west, s, s + 1.05, h, h + 1.1, { nu: 1 });
  win(east, 18, 22.4, 7, 11.2, { frame: BRONZE, nu: 2, nv: 2, tint: '#5e5136' }); win(east, 23.4, 27.8, 7, 11.2, { frame: BRONZE, nu: 2, nv: 2, tint: '#5e5136' }); panel(east, 50, 53.8, 0.3, 4.6, '#c08a3e', LAYER.RIB); for (const s of [35, 38, 41]) panel(east, s, s + 2.5, 4.2, 5.3, '#8d979c', LAYER.LOUVER); for (const [s, h] of [[55, 4], [55, 8.6], [55, 13]]) win(east, s, s + 1.2, h, h + 1.3); for (const s of [15, 27]) panel(east, s, s + 3, 1.2, 2.2, '#8a8f90', LAYER.LOUVER);
  for (const [s, h] of [[2, 4], [2, 9], [12, 14.4], [22, 14.4]]) win(north, s, s + 1.1, h, h + 1.2);
  C.lettering.line('DATA CENTER', { p: [...south.pt(28.4, 0.02), 19.7], r: [L.u[0], L.u[1], 0], u: [0, 0, 1], size: 1.12, color: '#3c4048', depth: 0.1, key });
  [...'数据中心'].forEach((c, i) => C.lettering.line(c, { p: [...south.pt(29.4, 0.02), 17.4 - i * 2.75], r: [L.u[0], L.u[1], 0], u: [0, 0, 1], size: 1.9, color: '#26356b', depth: 0.12, key }));
  C.solid(key, L.ring(0, A, 0, B), 0, 12.8); C.solid(key, L.ring(0, 24.4, D, B), 12.8, 18.5, { walk: false }); C.solid(key, L.ring(S, A, 0, 40.6), 12.8, 18.4, { walk: false }); C.solid(key, L.ring(0, S, 0, D), 23.4, 24.2, { walk: false, sky: false });
  C.addFootprint(key, L.ring(0, A, 0, B)); C.anchors.set(key, { x: 384.9, y: 64.7, h: 27 });
}

function energyCentre(C) {
  const key = 'ENERGY', P = C.part(key), M = P.M, L = new Plan(P, [454.4, -20], [506.9, 32.8]); // a along the south-east front, b towards the north-west
  // parts: [a0, a1, b0, b1], height
  const A = Math.hypot(52.5, 52.8);
  box(C, key, L, [0, 56.8, 0, 35.5], 0, 8.9, { lip: 0, roof: '#cfcfcb' }); box(C, key, L, [56.8, A, 0, 35.5], 0, 14.2, { lip: 0.6 }); box(C, key, L, [7.6, 60.8, 35.5, 57.9], 0, 13.7, { lip: 0.6, roof: '#cbcbc7' });
  M.use(LAYER.SCREED, '#8e9092').cap(L.ring(60.4, 71, 6, 31), [], 14.26);
  // open deck with small vents, the row of cooling cells behind louvres, the great frame above both
  const F = L.F, frameA = [3.4, 57.6];
  frame(L, [frameA[0], frameA[1], 2.2, 27.6], 8.9, 19.8, { na: 10, nb: 3, inner: false, mid: 12.6, w: 0.5, th: 0.75 });
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const [x, y] = L.pt(5.4 + i * 1.75, 4.2 + j * 2.7); M.use(LAYER.PLAIN, '#eff0ee').cyl(x, y, 8.9, 9.7, 0.2, 0.2, 9).cyl(x, y, 9.5, 9.78, 0.32, 0.26, 9); }
  for (const [p, q] of [[[21, 4], [57, 4]], [[57, 26.4], [21, 26.4]], [[21, 26.4], [21, 4]]]) { const W = L.wall(p, q); W.M.use(LAYER.LOUVER, '#3d4347').rect(0, W.len, 9.4, 17.6, 0).use(LAYER.PLAIN, '#5e6569'); for (let s = 0; s <= W.len + 0.1; s += 3) W.M.box(s - 0.07, s + 0.07, 8.9, 17.7, 0, 0.12, BACK | TOP | BOTTOM); const O = L.wall(q, p); O.M.use(LAYER.PLAIN, '#30363a').rect(0, O.len, 8.9, 17.6, 0); }
  for (let i = 0; i < 6; i++) for (const b of [8.2, 15.4, 22.4]) if (b !== 15.4) cell(L, 24.4 + i * 5.7, b, 5.2, 9, 18.2);
  M.at(F.x, F.y, F.ux, F.uy, 0).use(LAYER.PLAIN, '#4c5358').box(21.4, 56.6, 12, 15.6, -17.2, -13.6, BOTTOM);
  railing(P, [L.pt(56.6, 0.5), L.pt(0.5, 0.5), L.pt(0.5, 35)], 8.9, { height: 1.15, glass: false, color: RAIL, post: 1.6 });
  parapet(M, L.ring(0, 56.8, 0, 35.5), 8.9, 9.25, { w: 0.24, color: WALL, layer: LAYER.STUCCO });
  // roof of the north-west part: joints, pipes, two small frames
  M.use(LAYER.PLAIN, '#6b6f70'); for (const a of [20, 31, 42]) M.at(F.x, F.y, F.ux, F.uy, 0).box(a, a + 0.18, 13.72, 13.8, -57.4, -36, BOTTOM);
  frame(L, [8, 17, 47, 57.5], 13.7, 17.8, { na: 3, nb: 2, inner: false, w: 0.34, th: 0.45 }); frame(L, [50, 60.4, 36, 57.4], 13.7, 19.8, { na: 3, nb: 4, inner: false, w: 0.4, th: 0.55 });
  box(C, key, L, [52, 58, 44, 56], 13.7, 17.4, { lip: 0.2, solid: false }); box(C, key, L, [9.5, 12.5, 49, 56], 13.7, 16.4, { lip: 0.2, solid: false });
  pipe(F, [[22, -34, 9.4], [40, -34, 9.4], [41, -33, 9.4], [41, -30.5, 9.4], [41, -30.5, 15.4], [41, -27.6, 15.4]], 0.36, { color: '#d3d6d6', posts: 4, base: 8.9 }); pipe(F, [[24, -32.6, 9.2], [54, -32.6, 9.2]], 0.24, { posts: 4, base: 8.9 }); duct(F, [[14, -31, 9.1], [38, -31, 9.1]], 0.9, 0.7);
  hatch(F, 63, -33.4, 14.2, 2, 2); airHandler(F, 25, 30, -42, -40, 13.7); condensers(F, 34, -54, 13.7, 4); for (let k = 0; k < 8; k++) ventPipe(F, 10 + ((k * 8.7) % 46), -38 - ((k * 5.1) % 17), 13.7);
  // south-east front: loading doors, bronze window, steps to a raised walk
  const S = L.wall([0, 0], [A, 0]); S.M.use(LAYER.CONCRETE, '#c8c7c1').box(6, A - 3, 0, 1.1, 0, 2.4, BACK); stairs(S.M.use(LAYER.CONCRETE, '#c8c7c1'), 3.6, 6, 0.2, 2.2, 0, 1.1); railing(P, [S.pt(6, 2.3), S.pt(A - 3, 2.3)], 1.1, { height: 1.05, glass: false, color: RAIL });
  panel(S, 21, 27, 1.2, 6.2, '#9aa1a5', LAYER.LOUVER); win(S, 30.4, 33.2, 4.4, 7, { nu: 1 }); win(S, 38, 48.4, 1.6, 7.4, { frame: BRONZE, nu: 7, nv: 3, tint: '#5e5136' }); panel(S, 52.6, 54.8, 4.6, 6.4, '#8d2b3a'); panel(S, 57, 61, 1.2, 5, '#9aa1a5', LAYER.LOUVER); win(S, 66, 67.3, 8, 9.4);
  // south-west end, north-west and north-east sides
  const W = L.wall([0, 35.5], [0, 0]); win(W, 26.4, 27.9, 4, 5.4); win(W, 10.4, 11.4, 3.4, 5); canopy(W, 14, 18, 3.4, 1.8); panel(W, 15, 17, 0.2, 2.8, INK); W.M.use(LAYER.CONCRETE, '#c8c7c1').box(8, 20, 0, 0.5, 0, 2.6, BACK);
  const W2 = L.wall([7.6, 57.9], [7.6, 35.5]); win(W2, 9, 10.2, 7, 8.3); canopy(W2, 12, 17, 3.2, 1.8); panel(W2, 13.2, 15.8, 0.2, 2.7, INK);
  const N = L.wall([60.8, 57.9], [7.6, 57.9]); for (const [s, h] of [[6, 4], [6, 9], [20, 9.4], [34, 9.4], [48, 9.4], [48, 4]]) win(N, s, s + 1.2, h, h + 1.3); panel(N, 24, 30, 0.2, 4.6, '#9aa1a5', LAYER.LOUVER); win(N, 36, 43, 1, 4.4, { nu: 5, nv: 2, frame: BRONZE, tint: '#5e5136' });
  const E = L.wall([A, 0], [A, 35.5]); win(E, 6, 7.2, 9, 10.3); panel(E, 14, 19, 0.2, 4.4, '#9aa1a5', LAYER.LOUVER); win(E, 26, 27.2, 9, 10.3);
  C.solid(key, L.ring(21, 57, 4, 26.4), 8.9, 18, { walk: false });
  C.addFootprint(key, ccw([[418.5, 26], [434.5, 10.3], [429.1, 4.8], [454.4, -20], [506.9, 32.8], [481.6, 57.7], [471.9, 47.9], [455.9, 63.6]])); C.anchors.set(key, { x: 462, y: 24, h: 23 });
}

function laboratory(C) {
  const key = 'FIRE', P = C.part(key), M = P.M, L = new Plan(P, [487.7, -49.8], [516.6, -47.1]), F = L.F, A = 29, B = 45.9, D = 29.4;
  box(C, key, L, [0, A, D, B], 0, 7.1, { roof: '#aeb0b2', lip: 0.5 }); box(C, key, L, [0, A, 0, D], 0, 13.4, { lip: 0, roof: '#c9c9c5' });
  parapet(M, L.ring(0, A, 0, D), 13.4, 13.75, { w: 0.22, color: WALL, layer: LAYER.STUCCO });
  box(C, key, L, [9, A - 0.8, 9, D], 13.4, 18.2, { lip: 0.3, roof: '#bdbebc' }); box(C, key, L, [0, 9, 22, D], 13.4, 18.2, { lip: 0, roof: '#a9abac' }); box(C, key, L, [21.4, A - 0.8, 20.4, D], 18.2, 21.8, { lip: 0.3 }); box(C, key, L, [15, 20, 23.4, 27.4], 18.2, 20.6, { lip: 0.2, solid: false });
  railing(P, [L.pt(A - 0.4, D), L.pt(A - 0.4, 0.4), L.pt(0.4, 0.4), L.pt(0.4, 21.6)], 13.6, { height: 1.1, glass: false, color: RAIL }); railing(P, [L.pt(A - 1.1, 20), L.pt(A - 1.1, 9.4), L.pt(9.3, 9.4), L.pt(9.3, D - 0.4)], 18.3, { height: 1.1, glass: false, color: RAIL }); railing(P, [L.pt(8.8, 22.3), L.pt(0.3, 22.3), L.pt(0.3, D - 0.3), L.pt(9, D - 0.3)], 18.2, { height: 1.1, glass: false, color: RAIL });
  tanks(F, 23, -19, 18.2, 2, { r: 1.05, H: 2.3 });
  // blue scrubbers and their duct on the west tower
  for (const b of [24, 26.4]) { const [x, y] = L.pt(2.6, b); M.use(LAYER.PLAIN, '#2f9fb4').cyl(x, y, 18.6, 19.9, 0.75, 0.75, 16).cyl(x, y, 19.9, 20.3, 0.75, 0.3, 16); } M.use(LAYER.PLAIN, '#2f9fb4').tube([[...L.pt(2.6, 24), 20.3], [...L.pt(2.6, 24), 21], [...L.pt(4.6, 25), 21], [...L.pt(4.6, 27), 19.4], [...L.pt(4.6, 28), 18.4]], 0.28, 10);
  pipe(F, [[2.6, -4, 13.9], [2.6, -17.6, 13.9], [8, -17.6, 13.9]], 0.1, { color: '#7fa0b8', posts: 2.4, base: 13.4 }); pipe(F, [[2.6, -4, 13.9], [27, -4, 13.9]], 0.1, { color: '#7fa0b8', posts: 2.4, base: 13.4 }); pipe(F, [[10.4, -11, 18.7], [27, -11, 18.7]], 0.1, { color: '#7fa0b8', posts: 2.4, base: 18.2 });
  for (let k = 0; k < 8; k++) ventPipe(F, 3 + k * 3.3, -1.6, 13.4, 1.1); for (const [a, b, h] of [[4.4, 17, 13.4], [14.6, 14.6, 18.2], [18.6, 19.6, 18.2]]) M.use(LAYER.PLAIN, '#7d4a33').at(F.x, F.y, F.ux, F.uy, 0).box(a, a + 1.2, h, h + 0.9, -b - 1.2, -b, BOTTOM);
  condensers(F, 11, -27, 18.2, 2); airHandler(F, 11, 15, -21, -19.4, 18.2); hatch(F, 17, -14, 18.2);
  // stair between the terrace and the upper roofs
  stairs(new Face(P, ...L.pt(8, 14), -L.u[1], L.u[0]).M.use(LAYER.PLAIN, '#aab1b4'), 0, 7.6, -0.5, 0.6, 13.4, 18.2, { solid: false, th: 0.1 });
  const S = L.wall([0, 0], [A, 0]), S2 = L.wall([9, 9], [A - 0.8, 9]), W2 = L.wall([9, 22], [9, 9]), W = L.wall([0, B], [0, 0]), E = L.wall([A, 0], [A, B]), N = L.wall([A, B], [0, B]);
  win(S, 11.6, 18.8, 0.8, 5.4, { frame: BRONZE, nu: 6, nv: 3, room: ROOM.LOBBY, tint: '#5e5136' }); canopy(S, 13, 17.6, 3, 1.6); panel(S, 7.6, 9.8, 10, 11.4, '#8d2b3a'); ramp(S, 0.4, A - 0.4, 0.9, 2);
  win(S2, 0.8, 7.4, 14.4, 15.2, { nu: 6 }); win(S2, 9.4, 18, 14.4, 15.2, { nu: 8 }); panel(S2, 7.7, 9, 13.5, 15.6, '#6b5a48');
  C.lettering.line('可持续大气环境中央实验室', { p: [...S2.pt(9.8, 0.02), 16.9], r: [L.u[0], L.u[1], 0], u: [0, 0, 1], size: 1.15, color: '#3a5f9b', depth: 0.1, key });
  C.lettering.line('Sustainable Atmospheric Environment Research Facility', { p: [...S2.pt(9.8, 0.02), 15.85], r: [L.u[0], L.u[1], 0], u: [0, 0, 1], size: 0.42, color: '#3a5f9b', depth: 0.05, key });
  C.lettering.line('SAERF', { p: [...W2.pt(6.4, 0.02), 16.6], r: [W2.ux, W2.uy, 0], u: [0, 0, 1], size: 1.7, color: '#4b6fb0', depth: 0.12, gap: 0.5, key });
  win(W, 14, 15.2, 5.6, 6.9); win(W, 18, 19.4, 8.3, 9.6); win(W, 18, 19.4, 3.8, 5); win(W, 18, 19.4, 0.8, 2.8); win(W, 31, 32.6, 10.4, 11.8); canopy(W, 32, 39, 4, 1.5); panel(W, 33, 35.4, 0.9, 3.4, '#d6c79d'); panel(W, 36.4, 38, 0.9, 3.4, '#8d2b3a'); canopy(W, 42, 45, 4, 1.4); win(W, 42.6, 44.4, 0.9, 3.4); win(W, 6, 8.6, 1.4, 4, { nu: 2 });
  W.M.use(LAYER.CONCRETE, '#cfcec8').box(16, B, 0, 0.8, 0, 2, BACK); railing(P, [W.pt(20.4, 1.9), W.pt(B - 0.2, 1.9)], 0.8, { height: 1.05, glass: false, color: RAIL }); stairs(new Face(P, ...W.pt(18.2, 4), W.uy, -W.ux).M.use(LAYER.CONCRETE, '#cfcec8'), 2, 0, -0.9, 0.9, 0.8, 0);
  for (const [s, h] of [[4, 4], [4, 9], [14, 9], [23, 9], [23, 4]]) win(E, s, s + 1.3, h, h + 1.3); panel(E, 33, 37.4, 0.2, 4.4, '#9aa1a5', LAYER.LOUVER); panel(E, 39, 43.4, 0.2, 4.4, '#9aa1a5', LAYER.LOUVER); win(N, 6, 8, 3.4, 4.8, { nu: 2 }); win(N, 20, 22, 3.4, 4.8, { nu: 2 });
  C.addFootprint(key, L.ring(0, A, 0, B)); C.anchors.set(key, { x: 501, y: -30, h: 26 });
}

/** One-storey pavilion with a dark roof behind a parapet and a canopy of smooth pale panels on its street sides. */
function clinic(C) {
  const key = 'CLINIC', P = C.part(key), M = P.M, ring = ccw([[90.1, -220.2], [110.2, -242.4], [122.6, -216.5], [105.8, -207]]);
  M.use(LAYER.SCREED, '#948b85').cap(ring, [], 4.1); parapet(M, ring, 3.4, 4.75, { w: 0.4, color: '#c9cac7', layer: LAYER.STUCCO });
  const o = obb(ring), F0 = new Face(P, o.cx, o.cy, o.ux, o.uy); for (let k = 0; k < 5; k++) ventPipe(F0, -7 + k * 3.6, ((k * 5) % 9) - 4, 4.1); condensers(F0, -6, -8, 4.1, 3);
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], F = Face.between(P, p, q), n = Math.round(F.len / 2.3);
    if (i === 0) { F.M.use(LAYER.STUCCO, '#d5d6d3').rect(0, F.len, 0, 3.4, 0); return; }
    F.glass(0.5, F.len - 0.5, 0.25, 3, -0.1, { room: ROOM.LOBBY, w: 4.6, sh: 3.6, base: 0, d: 7, tint: '#93a0a3', seed: i });
    F.M.use(LAYER.STUCCO, '#dcdedb').box(0, 0.5, 0, 3.4, -0.4, 0, BACK).box(F.len - 0.5, F.len, 0, 3.4, -0.4, 0, BACK).box(0, F.len, 3, 3.4, -0.4, 0, BACK).use(LAYER.STONE, '#a7a6a0').box(0, F.len, 0, 0.25, -0.3, 0.02, BACK).use(LAYER.PLAIN, INK);
    for (let k = 1; k < n; k++) F.M.box((F.len * k) / n - 0.035, (F.len * k) / n + 0.035, 0.25, 3, -0.1, 0, BACK | TOP | BOTTOM); F.M.box(0.5, F.len - 0.5, 2.3, 2.36, -0.1, -0.01, BACK | LEFT | RIGHT);
    const d = 2.7, s0 = i === 3 ? 0.4 : -d * 0.55, s1 = F.len + (i === 1 ? d * 0.4 : i === 2 ? d * 0.4 : -0.2); // canopy on slim posts
    F.M.use(LAYER.PANEL, '#eceeed').box(s0, s1, 3.3, 3.5, d - 0.2, d, 0).box(s0, s1, 3.3, 3.5, 0, 0.16, BACK).use(LAYER.GLOSS, '#d5dadd').box(s0, s1, 3.36, 3.46, 0.16, d - 0.2, LEFT | RIGHT).use(LAYER.PLAIN, '#8f979b'); for (let s = s0 + 1.9; s < s1; s += 1.9) F.M.box(s - 0.02, s + 0.02, 3.46, 3.468, 0.16, d - 0.2, BOTTOM);
    for (let s = s0 + 1.4; s < s1; s += 4.4) { const [x, y] = F.pt(s, d - 0.5); M.use(LAYER.PLAIN, '#d4d8d8').cyl(x, y, 0, 3.32, 0.09, 0.09, 10, { top: false }); }
  });
  C.solid(key, ring, 0, 4.2); C.addFootprint(key, ring); C.anchors.set(key, { x: o.cx, y: o.cy, h: 8 });
}

export function buildServices(C) {
  dataCentre(C); energyCentre(C); laboratory(C); clinic(C);
}
