// Lobby of W1 and W2 in front of the High Bay, with its glass front under the arm of the hub, the stair of three flights that climbs through the
// glazed block over it, and the corridor past the lifts into W2. Walls, stair, levels, lifts and doors stand where they were measured
// (data/highbay-plan.js); the first floor is only known where the stair shows it. Pictures on the walls are drawn for this map.
import { Mesher } from '../build/mesher.js';
import { Face, ROOM, fins } from '../build/facade.js';
import { Interior, LAYER, TINT, FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM, along, band, beside, curtain, door, face, furniture, letters, lettersWide, rnd } from '../build/indoor.js';
import { poster } from '../build/pictures.js';
import { LOBBY as L, HALL } from '../data/highbay-plan.js';
import { ccw, cw } from './campus.js';

const KEY = 'LW1';
// As the videos show it: pale polished stone, white walls and white steel, treads of orange-brown timber, bronze lifts, blades from ochre to teal.
const WHITE = TINT.white, STONE = '#d9d1c8', JOINT = '#a1968b', WOOD = '#bf9470', STEEL = '#eae9e4', BRONZE = '#a59a8c', SLATE = '#64696c', SKIRT = '#d9d9d6', VOID = '#17191a', INK = '#1c1f22', NAVY = '#1f3f7a';
const BLADES = [['#d2ab5c', '#c1965a', '#dab965', '#b5865a', '#c9b262', '#a3ab5c'], ['#9fb45e', '#d0b562', '#86a75e', '#b78d60', '#74a05e', '#adb966'], ['#68a062', '#46826a', '#98b460', '#33695f', '#b69263', '#57916c']];

export function buildLobby(C) {
  const w = C.wings?.W1, v = C.wings?.W2; if (!w || !v || !C.highbay) return;
  const R = new Interior(C, KEY, 'lobby', w), { I, top, plan } = R, { floor: F0, first: F1, ceiling: LOW, soffit: UNDER, void: DARK, upper: HIGH, second: F2 } = L, [B0, B1] = L.baffle, HEAD = B1 + 0.02;
  const P = (s, t) => w.pt(s, t), Q = (s, t) => v.pt(s, t), on = (l) => l.map((p) => P(p[0], p[1])), on2 = (l) => l.map((p) => Q(p[0], p[1]));
  const at = (M) => M.at(w.x0, w.y0, w.ux, w.uy, 0), at2 = (M) => M.at(v.x0, v.y0, v.ux, v.uy, 0), mix = (a, b, f) => a + (b - a) * f, dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const box = (M, s0, s1, t0, t1, z0, z1, skip = 0) => at(M).box(s0, s1, z0, z1, t0, t1, skip), box2 = (M, s0, s1, t0, t1, z0, z1, skip = 0) => at2(M).box(s0, s1, z0, z1, t0, t1, skip);
  /** Quad of [s, h, t] that faces along n, whichever way round it is given. */
  const flat = (M, n, a, b, c, d) => { const u = b.map((x, i) => x - a[i]), q = d.map((x, i) => x - a[i]), k = (u[1] * q[2] - u[2] * q[1]) * n[0] + (u[2] * q[0] - u[0] * q[2]) * n[1] + (u[0] * q[1] - u[1] * q[0]) * n[2]; return k > 0 ? at(M).quad(a, b, c, d) : at(M).quad(d, c, b, a); };

  // ---------------------------------------------------------------- outlines
  const { front: G, ends: E, corridor: K } = L, gate = HALL.gate, [g0, g1] = gate.t, [c0, c1] = K.t, [n1, n0] = E.north, north = (s) => n0[1] + ((s - n0[0]) * (n1[1] - n0[1])) / (n1[0] - n0[0]);
  const jamb = [[gate.s, g1], [gate.s - 1, g1], [gate.s - 1, g1 + 0.38]], lifts = [Q(K.west, c0), Q(K.west, c1)], east = on2(K.east);
  const way = K.wall.find((q) => q[0] === 'way'), stub = on2([[K.west, way[1]], [K.west + K.way, way[1]], [K.west + K.way, way[2]], [K.west, way[2]]]);
  const ring = [...on([[G.s, E.south], [E.west, E.south], [E.west, g0], [gate.s, g0], ...jamb]), ...lifts, ...east, ...on([n1, n0, [G.s, n0[1]]])];
  const upper = [[G.s + 0.01, E.south], [E.west, E.south], [E.west, north(E.west)], [G.s + 0.01, north(G.s)]], well = L.well, shaft = [20.62, 24.9, 23.4, 30.8];

  // ---------------------------------------------------------------- floor: polished slabs of 1.2 x 0.6 m, laid like bricks
  I.use(LAYER.GLOSS, STONE).cap(ring, [], F0).cap(stub, [], F0 - 0.004);
  const slabs = (M, poly, set, pt, a, b, z) => { // joints of a floor given as an outline in the frame `pt`
    M.use(LAYER.STUCCO, JOINT); const h = 0.0025, t0 = Math.min(...poly.map((p) => p[1])), t1 = Math.max(...poly.map((p) => p[1]));
    for (let t = t0 + b / 2, r = 0; t < t1; t += b, r++) for (const [p, q] of spans(poly, t)) { set(M).quad([p, z, t + h], [q, z, t + h], [q, z, t - h], [p, z, t - h]); for (let s = Math.ceil((p - (r % 2) * a * 0.5) / a) * a + (r % 2) * a * 0.5; s < q; s += a) { const u = Math.min(b, spans(poly, t + b - 0.05).some(([m, n]) => s > m && s < n) ? b : 0); if (u && s > p) set(M).quad([s - h, z, t + u], [s + h, z, t + u], [s + h, z, t], [s - h, z, t]); } }
  };
  const st1 = ring.map((p) => w.st(p)), st2 = ring.map((p) => v.st(p)), south = clip(st1, 1, 33.2, -1), far = clip(st2, 1, v.st(P(26, 33.2))[1], 1);
  slabs(I, south, at, P, 1.2, 0.6, F0 + 0.0036); slabs(I, far, at2, Q, 1.2, 0.6, F0 + 0.0038);
  I.use(LAYER.FABRIC, '#46494a').cap(on([[L.mat[0], G.doors[0]], [L.mat[1], G.doors[0]], [L.mat[1], G.doors[1]], [L.mat[0], G.doors[1]]]), [], F0 + 0.008);
  at(I.use(LAYER.STUCCO, '#2e3132')); for (let s = L.mat[0] + 0.03; s < L.mat[1]; s += 0.09) I.quad([s, F0 + 0.0125, G.doors[1]], [s + 0.03, F0 + 0.0125, G.doors[1]], [s + 0.03, F0 + 0.0125, G.doors[0]], [s, F0 + 0.0125, G.doors[0]]);
  I.use(LAYER.RUBBER, '#d2b52c'); box(I, gate.s - 0.3, gate.s - 0.2, g0 + 0.1, g1 - 0.1, F0, F0 + 0.004, BOTTOM); at(I.use(LAYER.STUCCO, INK)); for (let t = g0 + 0.3; t < g1 - 0.4; t += 0.34) I.quad([gate.s - 0.29, F0 + 0.0076, t + 0.17], [gate.s - 0.21, F0 + 0.0076, t + 0.1], [gate.s - 0.21, F0 + 0.0076, t], [gate.s - 0.29, F0 + 0.0076, t + 0.07]);

  // ---------------------------------------------------------------- walls of the ground floor
  const skirt = (a, b) => band(I.use(LAYER.POWDER, SKIRT), [a, b], 0, 0.014, F0, F0 + 0.1), white = (a, b, z1 = HEAD, o, deep) => { R.wall(I.use(LAYER.PLASTER, WHITE), a, b, F0, z1, o, deep); if (!o) skirt(a, b); return I; };
  const plate = (a, b, s0, s1, z0, z1, tone, layer = LAYER.POWDER, d = 0.02) => face(I.use(layer, tone), a, b).box(s0, s1, z0, z1, 0, d, BACK), exit = (a, b, s) => { plate(a, b, s - 0.17, s + 0.17, F0 + 0.38, F0 + 0.54, '#1b4a33'); face(I.use(LAYER.GLOW, '#39e08a'), a, b).rect(s - 0.06, s + 0.02, F0 + 0.41, F0 + 0.51, 0.022).quad([s + 0.05, F0 + 0.435, 0.022], [s + 0.13, F0 + 0.46, 0.022], [s + 0.05, F0 + 0.485, 0.022], [s + 0.05, F0 + 0.46, 0.022]); };
  const hang = (a, b, s, z, W, H, seed, dark) => { plate(a, b, s - W / 2 - 0.02, s + W / 2 + 0.02, z - 0.02, z + H + 0.02, '#d9dad7', LAYER.POWDER, 0.03); R.picture(curtain([{ pts: [beside(a, b, s - W / 2, 0.034), beside(a, b, s + W / 2, 0.034)], z0: z, z1: z + H }]), poster(Math.round(W * 400), Math.round(H * 400), seed, dark)); };
  {
    const a = P(G.s, E.south), b = P(E.west, E.south), [u0, u1] = L.green.south, k = (s) => s - G.s, d0 = k(13.4);
    { const m = P(L.step, E.south); white(a, m, LOW, [[d0, d0 + 1.7, F0, F0 + 2.4]], 0.15); R.wall(I, m, b, F0, HEAD); } door(I, a, b, d0, d0 + 1.7, F0, 2.4, { tone: '#dcddda' }); plan.block([[beside(a, b, d0), beside(a, b, d0 + 1.7)], 0.1], 0, 2.4); skirt(a, beside(a, b, d0)); skirt(beside(a, b, d0 + 1.7), b);
    hang(a, b, k(17), 1.0, 1.2, 1.7, 41); hang(a, b, k(18.7), 1.0, 1.2, 1.7, 57, true); exit(a, b, k(12.6));
    green(P(u0, E.south), P(u1, E.south), F0, LOW, 5); plan.block([[P(u0, E.south), P(u1, E.south)], 0.2], 0, LOW);
    const [p0, p1, pt] = L.green.pier; I.use(LAYER.PLASTER, '#e6dfcd'); box(I, p0, p1, E.south, pt, F0, LOW, TOP | BOTTOM); plan.block(on([[p0, E.south], [p1, E.south], [p1, pt], [p0, pt]]), 0, LOW);
  }
  white(P(E.west, E.south), P(E.west, g0)); R.wall(I.use(LAYER.PLASTER, WHITE), P(E.west, g0), P(gate.s, g0), F0, gate.h);
  R.wall(I.use(LAYER.PLASTER, WHITE), P(E.west, g0), P(E.west, g1), gate.h, HEAD); at(I).quad([E.west, gate.h, g0], [gate.s, gate.h, g0], [gate.s, gate.h, g1], [E.west, gate.h, g1]);
  I.use(LAYER.GLOW, '#fffaf0'); box(I, gate.s - 0.06, gate.s - 0.02, g0, g1, gate.h - 0.02, gate.h, TOP); box(I, gate.s - 0.06, gate.s - 0.02, g1 - 0.02, g1, F0, gate.h, TOP | BOTTOM);
  { const j = on(jamb); white(j[0], j[1]); white(j[1], j[2]); white(j[2], lifts[0]); }

  // ---- the wall of the lifts
  const [LA, LB] = lifts, d = (t) => t - c0, wallAt = (t, off = 0) => beside(LA, LB, d(t), off), sheet = { perf: [LAYER.SIEVE, '#eceae6'], plain: [LAYER.PLASTER, WHITE], dark: [LAYER.PLASTER, SLATE] };
  const disc = (a, b, s, z, r, tone, off, n = 24) => { const F = face(I.use(LAYER.POWDER, tone), a, b), p = (i) => [s + Math.cos((i / n) * Math.PI * 2) * r, z + Math.sin((i / n) * Math.PI * 2) * r, off]; for (let i = 0; i < n; i += 2) F.quad([s, z, off], p(i), p(i + 1), p(i + 2)); };
  const say = (a, b, text, s, z, size, tone, off = 0.004) => { const l = dist(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; letters(I, text, (x) => [...beside(a, b, x), ...u], s - lettersWide(text, size) / 2, z, size, { depth: 0.002, off, glow: false, tone, side: tone }); };
  for (const [kind, t0, t1] of K.wall) {
    const a = d(t0), b = d(t1);
    if (kind === 'way') continue;
    plan.block([[wallAt(t0), wallAt(t1)], 0.03], 0, 4);
    if (sheet[kind]) {
      face(I.use(...sheet[kind]), LA, LB).rect(a, b, F0, HEAD); skirt(wallAt(t0), wallAt(t1));
      if (kind !== 'plain') { face(I.use(LAYER.STUCCO, kind === 'dark' ? '#4c5154' : '#b9b8b4'), LA, LB); for (let x = a + 1.2; x < b - 0.3; x += 1.2) I.rect(x - 0.004, x + 0.004, F0 + 0.1, HEAD, 0.0036); }
      continue;
    }
    const D = 0.36, h = F0 + 2.3, m = (a + b) / 2; // lift: deep reveals of bronze steel, the same sheet above the door up to the ceiling
    face(I.use(LAYER.BRUSHED, BRONZE), LA, LB).rect(a - 0.03, b + 0.03, h, HEAD, 0.006).quad([a, F0, 0.006], [a, F0, -D], [a, h, -D], [a, h, 0.006]).quad([b, F0, -D], [b, F0, 0.006], [b, h, 0.006], [b, h, -D]).quad([a, h, -D], [b, h, -D], [b, h, 0.006], [a, h, 0.006]).rect(a - 0.03, a, F0, h, 0.006).rect(b, b + 0.03, F0, h, 0.006);
    face(I.use(LAYER.BRUSHED, '#8d8a84'), LA, LB).quad([a, F0 + 0.001, 0], [b, F0 + 0.001, 0], [b, F0 + 0.001, -D], [a, F0 + 0.001, -D]).use(LAYER.BRUSHED, '#93887b').rect(a, b, F0, h, -D); face(I.use(LAYER.STUCCO, '#191715'), LA, LB).rect(m - 0.006, m + 0.006, F0, h, -D + 0.004); face(I.use(LAYER.BRUSHED, '#a7a7a3'), LA, LB).rect(a, b, F0, F0 + 0.02, -D + 0.006);
    disc(LA, LB, m, F0 + 2.72, 0.17, NAVY, 0.011); say(LA, LB, String(kind), m, F0 + 2.67, 0.15, '#f1f3f3', 0.0145);
    plate(LA, LB, b + 0.13, b + 0.25, F0 + 0.95, F0 + 1.5, '#2b2f33', LAYER.GLOSS); face(I.use(LAYER.GLOW, '#bfe3ff'), LA, LB).rect(b + 0.165, b + 0.215, F0 + 1.38, F0 + 1.45, 0.022); disc(LA, LB, b + 0.19, F0 + 2.1, 0.06, '#f3f3f0', 0.012, 16); plate(LA, LB, b + 0.15, b + 0.23, F0 + 1.78, F0 + 1.88, '#9ba0a0');
  }
  { // sign with the names of the wings, a box with the plan, a double bin, the white door
    const s = d(-2.35), y = F0 + 1.5; for (const [x, W, tone, text, ink] of [[-0.42, 0.26, NAVY, 'W1', '#f2f4f4'], [-0.12, 0.26, '#e3bd3a', 'W2', INK], [0.18, 0.44, NAVY, 'W3 W4', '#f2f4f4']]) { plate(LA, LB, s + x, s + x + W, y, y + 0.15, tone, LAYER.POWDER, 0.012); say(LA, LB, text, s + x + W / 2, y + 0.045, 0.06, ink, 0.0155); }
    plate(LA, LB, d(4.05), d(4.6), F0 + 0.95, F0 + 1.75, '#dfe2df', LAYER.POWDER, 0.09); face(I.use(LAYER.GLOSS, '#cdd6d2'), LA, LB).rect(d(4.09), d(4.56), F0 + 0.99, F0 + 1.71, 0.092); say(LA, LB, '2', d(4.33), F0 + 1.28, 0.32, '#4d5a5f', 0.095);
    plate(LA, LB, d(7.95), d(8.2), F0 + 1.75, F0 + 2.25, NAVY); face(I.use(LAYER.PLASTER, '#f2f4f4'), LA, LB); for (const x of [8.02, 8.12]) I.rect(d(x) - 0.018, d(x) + 0.018, F0 + 1.98, F0 + 2.12, 0.024);
    for (const [t, tone] of [[-5.62, '#2f63b0'], [-5.24, '#33383b']]) { I.use(LAYER.POWDER, '#e9eae8'); box2(I, K.west - 0.4, K.west - 0.02, t, t + 0.36, F0, F0 + 0.92, BOTTOM); I.use(LAYER.POWDER, tone); box2(I, K.west - 0.38, K.west - 0.04, t + 0.02, t + 0.34, F0 + 0.92, F0 + 0.95, BOTTOM); I.use(LAYER.STUCCO, '#101214'); box2(I, K.west - 0.32, K.west - 0.1, t + 0.08, t + 0.28, F0 + 0.95, F0 + 0.953, BOTTOM); } plan.block([[Q(K.west - 0.21, -5.45), Q(K.west - 0.21, -5.05)], 0.22], 0, 1);
    door(I, LA, LB, d(K.door[0]), d(K.door[1]), F0, 2.15, { back: -0.012, tone: '#e4e5e3', frame: '#cfd1d0' }); exit(LA, LB, d(13.2));
  }
  { // the way into W2: tiles of pale yellow, a grey floor, a ceiling of metal mesh
    const z1 = F0 + 2.95, [a, b, c, e] = stub, tile = '#e5dfc6', side = (p, q, o) => { R.wall(I.use(LAYER.PANEL, tile), p, q, F0, z1, o, 0.1); I.use(LAYER.STUCCO, '#c6bfa4'); face(I, p, q); const l = dist(p, q); for (let z = F0 + 0.6; z < z1; z += 0.6) I.rect(0, l, z - 0.002, z + 0.002, 0.0036); for (let x = 0.3; x < l; x += 0.3) I.rect(x - 0.002, x + 0.002, F0, z1, 0.0036); };
    I.use(LAYER.EPOXY, '#92938f').cap(stub, [], F0 + 0.002); side(a, b); side(b, c, [[0.5, 1.8, F0, F0 + 2.2]]); door(I, b, c, 0.5, 1.8, F0, 2.2, { lite: true, tone: '#dfe0dd' }); side(c, e); plan.block([[b, c], 0.05], 0, z1);
    I.use(LAYER.PERF, '#b9bcb9').cap(stub, [], z1, { up: false }); face(I.use(LAYER.GLOW, '#fff9ec'), a, b); for (const x of [1.2, 3.4]) { I.box(x - 0.3, x + 0.3, z1 - 0.012, z1 - 0.004, 0.85, 1.45, TOP); const p = w.st(beside(a, b, x, 1.15)); R.spot(p[0], p[1], z1 - 0.1, 0, 0, -1, 27, 1); }
    face(I.use(LAYER.PLASTER, WHITE), LA, LB).rect(d(way[1]), d(way[2]), z1, HEAD).quad([d(way[1]), z1, -0.02], [d(way[2]), z1, -0.02], [d(way[2]), z1, 0], [d(way[1]), z1, 0]); I.use(LAYER.POWDER, '#d6d3c4'); for (const t of [way[1], way[2]]) box2(I, K.west - 0.01, K.west + 0.05, t - 0.03, t + 0.03, F0, z1, BOTTOM);
  }
  { // glass at the far end, and what shows behind it at any time: paving, bicycles, a wall of blue-green glass with bright panes
    const a = LB, b = east[0], l = dist(a, b), D = K.beyond, z = F0 - 0.08, s0 = K.east[0][0] - 1.2, s1 = K.west + 1.4; R.glazing(a, b, 0, l, F0, HEAD, { cols: 3, rows: [F0 + 2.35], w: 0.07, d: 0.16, t: -0.08 });
    I.use(LAYER.PAVERS, '#8e8f8c').cap(on2([[s0, c1], [s1, c1], [s1, c1 + D], [s0, c1 + D]]), [], z).use(LAYER.PLASTER, '#a9aaa6').cap(on2([[s0, c1], [s1, c1], [s1, c1 + D], [s0, c1 + D]]), [], 3.9, { up: false });
    I.use(LAYER.GLOSS, '#2c5a5c'); at2(I).quad([s1, z, c1 + D], [s0, z, c1 + D], [s0, 3.9, c1 + D], [s1, 3.9, c1 + D]).quad([s0, z, c1 + D], [s0, z, c1], [s0, 3.9, c1], [s0, 3.9, c1 + D]).quad([s1, z, c1], [s1, z, c1 + D], [s1, 3.9, c1 + D], [s1, 3.9, c1]);
    I.use(LAYER.PANEL, '#c9cdcd'); for (const [p, q] of [[s0, K.east[0][0]], [K.west, s1]]) box2(I, p, q, c1 - 0.2, c1, z, 3.9, BACK | LEFT | RIGHT | TOP | BOTTOM);
    for (let s = s0 + 0.5; s < s1; s += 1.1) { I.use(LAYER.POWDER, '#d3d7d6'); box2(I, s - 0.03, s + 0.03, c1 + D - 0.1, c1 + D, z, 3.9, BACK | TOP | BOTTOM); I.use(LAYER.GLOW, '#b9d6cf'); at2(I).quad([s + 0.85, 0.9, c1 + D - 0.02], [s + 0.25, 0.9, c1 + D - 0.02], [s + 0.25, 2.6, c1 + D - 0.02], [s + 0.85, 2.6, c1 + D - 0.02]); } I.use(LAYER.POWDER, '#3c4a4d'); box2(I, s0, s1, c1 + D - 0.12, c1 + D - 0.02, 1.2, 1.28, BACK);
    for (let i = 0; i < 6; i++) bicycle(s0 + 0.45 + i * 0.75, c1 + 1.5 + 0.12 * (i % 2), 1.35 + 0.14 * ((i * 7) % 3), i % 3 ? '#2f7fc4' : '#2b2f32', z);
  }
  // ---- the other side of the corridor, back to the lobby
  {
    const e = K.east, seg = (i, o, deep) => white(east[i], east[i + 1], HEAD, o, deep), [w0, w1] = K.doors.white, [t0, t1, t2] = K.doors.timber;
    for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 11]) seg(i);
    seg(9, [[e[9][0] - w1, e[9][0] - w0, F0, F0 + 2.15]], 0.1); door(I, east[9], east[10], e[9][0] - w1, e[9][0] - w0, F0, 2.15, { lite: true, back: 0.04 }); plan.block([[east[9], east[10]], 0.05], 0, 3);
    const k = (t) => e[10][1] - t; seg(10, [[k(t2), k(t0), F0, F0 + 2.4]], 0.1); door(I, east[10], east[11], k(t1), k(t0), F0, 2.4, { lite: true, tone: '#cfa678', layer: LAYER.VENEER, back: 0.04, frame: '#cfcfcb' }); face(I.use(LAYER.GLOSS, '#33464c'), east[10], east[11]).rect(k(t2), k(t1), F0, F0 + 2.4, -0.05); face(I.use(LAYER.POWDER, WHITE), east[10], east[11]).box(k(t2), k(t2) + 0.05, F0, F0 + 2.4, -0.05, 0.01, BACK); plan.block([[east[10], east[11]], 0.05], 0, 3);
    exit(east[4], east[5], 5.7); plate(east[4], east[5], 2.55, 3.05, F0 + 0.75, F0 + 1.65, '#b3b8b9', LAYER.BRUSHED, 0.03); plate(east[4], east[5], 4.1, 4.2, F0 + 2.05, F0 + 2.17, '#c2342b', LAYER.POWDER, 0.05); plate(east[0], east[1], 5.1, 5.75, F0 + 0.95, F0 + 1.75, '#dfe2df', LAYER.POWDER, 0.05); plate(east[9], east[10], 0.12, 0.25, F0 + 1.35, F0 + 1.6, '#d7d9d6');
    green(east[12], P(...n1), F0, HEAD, 9); plan.block([[east[12], P(...n1)], 0.2], 0, 4); // the wall of plants beside the opening
    const [p0, p1, q0, q1] = K.pier, c = on2([[p0, q1], [p0, q0], [p1, q0], [p1, q1]]); // free-standing pier; its south side holds the cabinet
    I.use(LAYER.PLASTER, WHITE); box2(I, p0, p1, q0, q1, F0, HEAD, TOP | BOTTOM); I.use(LAYER.POWDER, SKIRT); box2(I, p0 - 0.014, p1 + 0.014, q0 - 0.014, q1 + 0.014, F0, F0 + 0.1, BOTTOM); plan.block(c, 0, 4);
    const f0 = c[2], f1 = c[1]; plate(f0, f1, 0.32, 1.02, F0 + 0.12, F0 + 1.95, '#a9aeb0', LAYER.BRUSHED, 0.03); face(I.use(LAYER.POWDER, '#c8362c'), f0, f1).rect(0.42, 0.92, F0 + 0.78, F0 + 0.86, 0.034).rect(0.48, 0.86, F0 + 1.35, F0 + 1.45, 0.034); face(I.use(LAYER.STUCCO, '#6f7678'), f0, f1).rect(0.32, 1.02, F0 + 0.7, F0 + 0.71, 0.034); plate(f0, f1, 1.1, 1.3, F0 + 1.05, F0 + 1.9, '#dfe5de', LAYER.GLOSS, 0.03); exit(c[3], c[2], 0.55);
  }
  { // north side of the lobby
    const a = P(...n1), b = P(...n0), l = dist(a, b), s0 = 6.2; white(a, b, LOW, [[s0, s0 + 1.1, F0, F0 + 2.2]], 0.1); door(I, a, b, s0, s0 + 1.1, F0, 2.2, { tone: '#dcddda' }); plan.block([[beside(a, b, s0), beside(a, b, s0 + 1.1)], 0.1], 0, 2.3); skirt(a, beside(a, b, s0)); skirt(beside(a, b, s0 + 1.1), b); hang(a, b, 9.1, 1.0, 2.6, 1.5, 73); exit(a, b, 7.8); hang(a, b, 3.6, 1.1, 1.0, 1.4, 88, true); R.wall(I.use(LAYER.PLASTER, WHITE), b, P(G.s, n0[1]), F0, LOW);
  }

  /** A wall of living plants from a to b: a dark, uneven ground and leaves of several greens, in one place yellow ones. */
  function green(a, b, z0, z1, seed) {
    const l = dist(a, b), n = Math.round(l / 0.2), m = Math.round((z1 - z0) / 0.2), r = rnd(seed * 977 + 13), k = Array.from({ length: (n + 1) * (m + 1) }, r);
    I.use(LAYER.SHRUB, '#2a4420').grid(n, m, (i, j) => [...beside(a, b, i * l, 0.03 + (i < 0.001 || i > 0.999 ? 0 : 0.11) * k[Math.round(j * m) * (n + 1) + Math.round(i * n)]), z0 + j * (z1 - z0)]);
    const F = face(I, a, b), tones = ['#2f5023', '#3d6529', '#28431f', '#4b7330', '#35592c'], pale = ['#7d8a2c', '#94982f', '#5f7f2e'];
    for (let i = 0, N = Math.round(l * (z1 - z0) * 95); i < N; i++) {
      const s = 0.05 + (l - 0.1) * r(), z = z0 + 0.1 + (z1 - z0 - 0.2) * r(), y = Math.sin(s * 1.7 + seed) + 0.7 * Math.sin(z * 2.3 + s) > 1.12, q = 0.034 + 0.05 * r(), e = r() * Math.PI * 2, o = 0.1 + 0.1 * r(), c = Math.cos(e) * q, d = Math.sin(e) * q, x = 0.05 * (r() - 0.3), v = 0.05 * (r() - 0.5);
      I.use(LAYER.SHRUB, (y ? pale : tones)[Math.floor(r() * (y ? 3 : 5))]); F.quad([s - c, z - d, o], [s + d * 0.55, z - c * 0.55, o + 0.02 + v], [s + c, z + d, o + 0.03 + x], [s - d * 0.55, z + c * 0.55, o + 0.02 - v]);
    }
  }
  function bicycle(s, t, a, tone, z) {
    const c = Math.cos(a), n = Math.sin(a), q = (u, h) => [...Q(s + u * c, t + u * n), z + h], ringAt = (u) => { const o = []; for (let i = 0; i <= 14; i++) { const e = (i / 14) * Math.PI * 2; o.push(q(u + Math.cos(e) * 0.31, 0.33 + Math.sin(e) * 0.31)); } return o; };
    I.use(LAYER.RUBBER, '#1c1e20'); for (const u of [-0.5, 0.5]) I.tube(ringAt(u), 0.02, 5, { caps: false });
    I.use(LAYER.POWDER, tone); for (const l of [[[-0.5, 0.33], [-0.08, 0.3], [0.32, 0.72], [-0.2, 0.7], [-0.5, 0.33]], [[-0.08, 0.3], [-0.24, 0.84]], [[0.5, 0.33], [0.3, 0.95]]]) I.tube(l.map((p) => q(...p)), 0.018, 5, { caps: false }); I.use(LAYER.RUBBER, '#232628').tube([q(-0.34, 0.86), q(-0.14, 0.86)], 0.035, 6).tube([q(0.22, 0.99), q(0.36, 0.97)], 0.018, 6);
  }

  // ---------------------------------------------------------------- the front, seen from inside. Outside its frames belong to the building (below)
  {
    const a = P(G.s, G.t[1]), b = P(G.s, E.south), k = (t) => G.t[1] - t, l = k(E.south), [d1, d0] = G.doors.map(k), [o1, o0] = G.open.map(k), o = { out: true, t: 0.045, d: 0.07, tone: STEEL }, F = () => face(I, a, b);
    R.glazing(a, b, 0, d0, F0, G.soffit, { ...o, cols: 1 }).glazing(a, b, d1, l, F0, G.soffit, { ...o, cols: 3 }).glazing(a, b, d0, d1, G.head, G.soffit, { ...o, cols: 3 });
    for (const [p, q] of [[d0, o0], [o1, d1]]) { R.glazing(a, b, p, q, F0, G.leaf, { ...o, cols: 1, w: 0.09 }); F(); I.use(LAYER.POWDER, STEEL).box(p + 0.03, p + 0.11, F0, G.leaf, 0.09, 0.13, BOTTOM).box(q - 0.08, q, F0, G.leaf, 0.09, 0.13, BOTTOM).box(p + 0.11, q - 0.08, F0, F0 + 0.09, 0.09, 0.13).box(p + 0.11, q - 0.08, G.leaf - 0.09, G.leaf, 0.09, 0.13); }
    R.gap(beside(a, b, o0), beside(a, b, o1), F0 - 0.1, G.leaf + 0.1); F(); I.use(LAYER.POWDER, STEEL).box(d0 - 0.06, d1 + 0.06, G.leaf, G.head, 0.005, 0.17, BACK).box(d0 - 0.06, d0 + 0.02, F0, G.head, 0.005, 0.12, BACK).box(d1 - 0.02, d1 + 0.06, F0, G.head, 0.005, 0.12, BACK); I.use(LAYER.GLOSS, '#17191b').box((o0 + o1) / 2 - 0.12, (o0 + o1) / 2 + 0.12, G.head - 0.2, G.head - 0.12, 0.17, 0.21, BACK);
    F(); I.use(LAYER.PLASTER, '#2a5aa6'); for (const [p, q] of [[0.06, d0 - 0.06], [d0 + 0.12, o0 - 0.1], [o1 + 0.12, d1 - 0.1], [d1 + 0.08, l - 0.06]]) I.box(p, q, ...G.strip, 0.036, 0.054, LEFT | RIGHT | TOP | BOTTOM);
    I.use(LAYER.PLASTER, WHITE); F().rect(0, l, G.soffit, LOW, 0.03);
    face(top, a, b); R.glazing(a, b, 0, l, F1, HIGH, { ...o, cols: 7, rows: [F1 + 2.5] });
  }

  // ---------------------------------------------------------------- ceilings
  {
    const s1 = 24.95, ceil = [[G.s + 0.01, E.south], [s1, E.south], [s1, north(s1)], [G.s + 0.01, north(G.s)]], under = [[s1, E.south], [L.step, E.south], [L.step, north(L.step)], [s1, north(s1)]];
    top.use(LAYER.PLASTER, '#e9e8e4').cap(on(ceil), [cw(on(well))], LOW, { up: false }).cap(on(under), [cw(on(L.tray))], UNDER, { up: false }).cap(on(L.tray), [], UNDER + 0.32, { up: false }).walls(cw(on(L.tray)), UNDER, UNDER + 0.32);
    top.use(LAYER.PLASTER, WHITE); flat(top, [-1, 0, 0], [s1, UNDER, E.south], [s1, UNDER, north(s1)], [s1, LOW, north(s1)], [s1, LOW, E.south]); flat(top, [-1, 0, 0], [L.step, B0, E.south], [L.step, B0, north(L.step)], [L.step, UNDER, north(L.step)], [L.step, UNDER, E.south]);
    top.walls([P(L.step, north(L.step)), P(...n1)], B0, LOW, { closed: false }).use(LAYER.STUCCO, '#bdbcb8'); at(top);
    for (let s = 11.6; s < 20.2; s += 1.2) top.quad([s - 0.004, LOW - 0.0036, E.south], [s + 0.004, LOW - 0.0036, E.south], [s + 0.004, LOW - 0.0036, north(s)], [s - 0.004, LOW - 0.0036, north(s)]); for (let t = 23; t < 30.6; t += 1.2) top.quad([G.s + 0.05, LOW - 0.0038, t - 0.004], [20.2, LOW - 0.0038, t - 0.004], [20.2, LOW - 0.0038, t + 0.004], [G.s + 0.05, LOW - 0.0038, t + 0.004]);
    for (const s of [11.9, 14.3, 16.7, 19.1]) for (const t of [23.2, 25.6, 28, 30.2]) R.downlight(top, s, t, LOW, { r: 0.1, power: 19, tone: '#fff7ea', rim: '#f2f2ef' });
    for (const [s, t] of [[21.6, 22.6], [23.8, 22.6], [21.4, 31.4], [23.6, 31.6]]) R.downlight(top, s, t, LOW, { r: 0.1, power: 15, tone: '#fff7ea', rim: '#f2f2ef' });
    for (const [s, t, z] of [[25.6, 23.4, UNDER], [25.6, 24.6, UNDER], [25.6, 27.2, UNDER + 0.32], [25.6, 29.4, UNDER + 0.32], [25.6, 32.2, UNDER]]) R.downlight(top, s, t, z, { r: 0.05, power: 21, rim: '#24282a' });
    dome(...P(15.4, 29.2), LOW); dome(...P(19.6, 24.4), LOW);
  }
  function dome(x, y, z) { top.use(LAYER.POWDER, '#f0f0ee').cyl(x, y, z - 0.05, z, 0.075, 0.075, 16, { top: false }).use(LAYER.GLOSS, '#14171a').cyl(x, y, z - 0.11, z - 0.05, 0.035, 0.06, 16, { top: false, bottom: true }); }
  { // blades across the way out of the lobby and along the corridor, all of them parallel, before a dark void
    const r = rnd(311), area = [...on([[L.step, E.south], [E.west, E.south], [E.west, g1], ...jamb.slice(1)]), ...lifts, ...east, ...on([n1, [L.step, north(L.step)]])], poly = area.map((p) => v.st(p)), t0 = Math.min(...poly.map((p) => p[1]));
    top.use(LAYER.PLASTER, VOID).cap(area, [], DARK, { up: false }).walls(area, HEAD, DARK, { closed: true });
    for (let t = t0 + 0.12; t < c1 - 0.05; t += 0.285) for (const [p, q] of spans(poly, t)) { const f = (t - t0) / (c1 - t0), k = Math.min(2, Math.max(0, Math.floor(f * 3 + 1.1 * (r() - 0.5)))); top.use(LAYER.PLASTER, BLADES[k][Math.floor(r() * 6)]); box2(top, p + 0.015, q - 0.015, t - 0.026, t + 0.026, B0, B1); }
    const spot = (s, t, power = 22) => { const q = w.st(Q(s, t)); R.downlight(top, q[0], q[1], B1 - 0.02, { r: 0.045, power, rim: '#dfe0dd' }); };
    for (let t = -11.6; t < 15.6; t += 2.1) spot(25.95, t, 25); for (const [s, t] of [[27.9, 24.6], [27.9, 27.2], [27.9, 29.8], [27.9, 32.4], [27.2, 34.4]]) R.downlight(top, s, t, B1 - 0.02, { r: 0.045, power: 25, rim: '#dfe0dd' }); spot(22.2, -11.8, 20); spot(22.1, -14.9, 20); spot(25.4, -13.4, 20);
    for (const [s, t] of [[26.3, -10.2], [26.2, 1.2], [26.2, 9.2]]) { const q = Q(s, t); dome(...q, B0); } { const q = Q(25.7, 7.6); top.use(LAYER.POWDER, '#dfe0dd').tube([[...q, B0], [...q, 2.75]], 0.012, 6); face(top.use(LAYER.POWDER, '#1b4a33'), Q(25.95, 7.6), Q(25.45, 7.6)).box(0.05, 0.45, 2.6, 2.76, -0.012, 0.012); face(top.use(LAYER.GLOW, '#39e08a'), Q(25.95, 7.6), Q(25.45, 7.6)).rect(0.12, 0.38, 2.64, 2.72, 0.014); }
  }

  // ---------------------------------------------------------------- the stair: timber treads on white flights, white round bars. It goes on in the same way over the first floor
  const TH = 0.3; // depth of the flights under their steps
  const flight = (M, { s: [s0, s1], t: [t0, t1], z: [z0, z1], n }, up) => {
    const z = (f) => up + mix(z0, z1, f), t = (f) => mix(t0, t1, f), g = Math.sign(t1 - t0), f0 = up + z0 < F0 + 0.01 ? TH / (z1 - z0) : 0, r = (z1 - z0) / n;
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n, h = z(b), h0 = z(a);
      flat(M.use(LAYER.VENEER, WOOD), [0, 1, 0], [s0 - 0.012, h, t(a) - 0.02 * g], [s1 + 0.012, h, t(a) - 0.02 * g], [s1 + 0.012, h, t(b)], [s0 - 0.012, h, t(b)]); flat(M, [0, 0, -g], [s0 - 0.012, h0, t(a) - 0.02 * g], [s1 + 0.012, h0, t(a) - 0.02 * g], [s1 + 0.012, h, t(a) - 0.02 * g], [s0 - 0.012, h, t(a) - 0.02 * g]);
      for (const [s, d] of [[s0 - 0.012, -1], [s1 + 0.012, 1]]) flat(M, [d, 0, 0], [s, h0, t(a) - 0.02 * g], [s, h, t(a) - 0.02 * g], [s, h, t(b)], [s, h - r * 0.4, t(b)]);
    }
    M.use(LAYER.PLASTER, '#efeeea'); for (const [s, d] of [[s0, -1], [s1, 1]]) flat(M, [d, 0, 0], [s, z(0), t(0)], [s, f0 ? z(0) : z(0) - TH, t(f0)], [s, z(1) - TH, t(1)], [s, z(1), t(1)]);
    flat(M, [0, -1, 0], [s0, f0 ? z(0) : z(0) - TH, t(f0)], [s1, f0 ? z(0) : z(0) - TH, t(f0)], [s1, z(1) - TH, t(1)], [s0, z(1) - TH, t(1)]);
  };
  /** White rail of round bars along the edge of the stair, points [s, t, h], a lower handrail beside it. */
  const bars = (M, pts, { h = 1.08, hand = 0, step = 0.132 } = {}) => {
    const p = pts.flatMap((q, i) => { const o = pts[i + 1]; if (!o || Math.abs(o[2] - q[2]) < 0.2) return [q]; return [0, 0.25, 0.5, 0.75].map((f) => q.map((x, k) => mix(x, o[k], f))); }), line = p.map(([s, t, z]) => [...P(s, t), z]), thin = pts.map(([s, t, z]) => [...P(s, t), z]);
    M.use(LAYER.POWDER, STEEL).tube(thin.map((q) => [q[0], q[1], q[2] + h]), 0.02, 7); if (hand) M.tube(pts.map(([s, t, z]) => [...P(s + hand, t), z + 0.72]), 0.017, 6);
    for (const [x, y, , , , z] of along(thin, step)) M.tube([[x, y, z - 0.03], [x, y, z + h]], 0.0105, 5, { caps: false });
    for (let i = 1; i < line.length; i++) plan.block([[line[i - 1], line[i]], 0.03], Math.min(line[i - 1][2], line[i][2]) - 0.3, Math.max(line[i - 1][2], line[i][2]) + h);
  };
  const [A, B, D] = L.flights, [L1, L2] = L.landings, e = 0.04;
  for (const [M, up] of [[I, 0], [top, F1 - F0]]) {
    for (const f of L.flights) flight(M, f, up);
    for (const { s: [s0, s1], t: [t0, t1], z } of L.landings) { M.use(LAYER.VENEER, WOOD); box(M, s0, s1, t0, t1, up + z - 0.09, up + z, BOTTOM); M.use(LAYER.PLASTER, '#efeeea'); box(M, s0 + 0.012, s1 - 0.012, t0 + 0.012, t1 - 0.012, up + z - 0.42, up + z - 0.09, TOP); }
    const z = (l) => l.map(([s, t, h]) => [s, t, h + up]);
    bars(M, z([[A.s[0] + e, A.t[0], A.z[0]], [A.s[0] + e, A.t[1], L1.z], [A.s[0] + e, L1.t[0] + e, L1.z], [B.s[1] - e, L1.t[0] + e, L1.z], [B.s[1] - e, B.t[0], L1.z], [B.s[1] - e, B.t[1], L2.z]]));
    bars(M, z([[A.s[1] - e, A.t[0], A.z[0]], [A.s[1] - e, A.t[1] - 0.05, L1.z]]), { hand: -0.07 });
    bars(M, z([[B.s[0] + e, B.t[0] - 0.05, L1.z], [B.s[0] + e, B.t[1], L2.z], [B.s[0] + e, L2.t[1] - e, L2.z], [D.s[1] - e, L2.t[1] - e, L2.z], [D.s[1] - e, D.t[0], L2.z], [D.s[1] - e, D.t[1], D.z[1]]]));
    bars(M, z([[D.s[0] + e, D.t[0] + 0.05, L2.z], [D.s[0] + e, D.t[1], D.z[1]]]), { hand: 0.07 });
  }
  { // sign on the low landing: mind your head
    const a = P(L1.s[0], L1.t[0]), b = P(L1.s[0], L1.t[1]); I.use(LAYER.POWDER, '#e8c21f'); face(I, b, a).box(1.5, 1.85, L1.z - 0.3, L1.z - 0.18, -0.02, 0.006, BACK); face(I.use(LAYER.STUCCO, INK), b, a).rect(1.53, 1.61, L1.z - 0.28, L1.z - 0.2, 0.009);
  }
  for (const { s: [s0, s1], t: [t0, t1], z: [z0, z1] } of L.flights) plan.floor(on([[s0, t0], [s1, t0], [s1, t1], [s0, t1]]), (x, y) => { const t = w.st([x, y])[1]; return mix(z0, z1, Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))); }, { only: true });
  for (const { s: [s0, s1], t: [t0, t1], z } of L.landings) plan.floor(on([[s0, t0], [s1, t0], [s1, t1], [s0, t1]]), z, { only: true });

  // ---------------------------------------------------------------- first floor (taken away in the cutaway view): a landing round the well with a long window into the hall
  {
    const [s0, s1, t0, t1] = shaft, hole = cw(on(well)), rect = cw(on([[s0, t0], [s1, t0], [s1, t1], [s0, t1]])), U = on(upper), wg = gate.glass, W1 = P(E.west, E.south), W2 = P(E.west, north(E.west));
    top.use(LAYER.GLOSS, STONE).cap(U, [hole], F1).use(LAYER.PLASTER, WHITE).walls(hole, LOW, F1).cap(U, [rect], HIGH, { up: false }); band(top.use(LAYER.POWDER, '#dadbd8'), [...hole, hole[0]], 0, 0.02, LOW, LOW + 0.07);
    R.wall(top, U[0], U[1], F1, HIGH).wall(top, W1, W2, F1, HIGH, [[wg[0] - E.south, wg[1] - E.south, wg[2], wg[3]]], 0.1).wall(top, W2, U[3], F1, HIGH);
    bars(top, [[24.79, 24.65, F1], [24.79, 30.74, F1], [22, 30.74, F1], [22, 29.2, F1]].map((p) => p)); bars(top, [[20.26, 29.1, F1], [20.26, 23.46, F1], [23.38, 23.46, F1], [23.38, 24.65, F1]]);
    // the well goes on through the storeys above; towards the garden it has a tall window
    const a = P(s0, t1), b = P(s0, t0), z1 = L.top; R.wall(top.use(LAYER.PLASTER, WHITE), a, b, HIGH, z1, [[0.5, 6.9, F2 + 0.7, z1 - 0.4]], 0.02); R.wall(top, b, P(s1, t0), HIGH, z1).wall(top, P(s1, t0), P(s1, t1), HIGH, z1).wall(top, P(s1, t1), a, HIGH, z1); top.cap(rect, [], z1, { up: false });
    const keep = R.I; R.I = top; R.glazing(a, b, 0.5, 6.9, F2 + 0.7, z1 - 0.4, { out: true, cols: 5, rows: [F2 + 2.4], d: 0.06, t: 0.03, tone: STEEL }); R.I = keep;
    top.use(LAYER.VENEER, WOOD); box(top, D.s[0], s1, t0, D.t[1], F2 - 0.1, F2, BOTTOM); top.use(LAYER.PLASTER, WHITE); box(top, D.s[0], s1, t0, D.t[1], F2 - 0.42, F2 - 0.1, TOP); bars(top, [[D.s[0] + e, t0, F2], [D.s[0] + e, D.t[1], F2]]);
    top.use(LAYER.GLOW, '#fffaf0'); for (const s of [21.6, 23.8]) for (const t of [25, 27.2, 29.4]) { box(top, s - 0.6, s + 0.6, t - 0.08, t + 0.08, z1 - 0.02, z1 - 0.004, TOP); R.spot(s, t, z1 - 0.2, 0, 0, -1, 34, 1); }
    for (const s of [12.2, 15.2, 18.2, 26.4, 28.4]) for (const t of [23.4, 26.2, 29.2]) R.downlight(top, s, t, HIGH, { r: 0.09, power: 22, tone: '#fff7ea', rim: '#f2f2ef' });
    const kit = furniture({ I: top, T: R.T, plan }, P); for (const [s, t, a] of [[13.4, 24.2, 0.1], [13.6, 28.4, -0.2], [17, 26.4, 0.4]]) { kit.table(s, t, a, F1, { l: 1.2, w: 1.2, top: '#e9e7e1', wheels: false }); for (const [u, m, f] of [[0, 0.95, Math.PI], [0, -0.95, 0], [0.95, 0, Math.PI / 2], [-0.95, 0, -Math.PI / 2]]) kit.chair(s + u, t + m, f + a * 0.4, F1, { far: true, seat: '#4f8f9f' }); }
    for (const r of [[[G.s, E.south], [20.3, E.south], [20.3, north(20.3)], [G.s, north(G.s)]], [[20.3, E.south], [E.west, E.south], [E.west, 23.5], [20.3, 23.5]], [[24.75, 23.5], [E.west, 23.5], [E.west, north(E.west)], [24.75, north(24.75)]], [[20.3, 30.7], [24.75, 30.7], [24.75, north(24.75)], [20.3, north(20.3)]], [[20.3, 29.1], [22.03, 29.1], [22.03, 30.7], [20.3, 30.7]], [[23.42, 23.5], [24.75, 23.5], [24.75, 24.65], [23.42, 24.65]]]) plan.floor(on(r), F1);
  }

  // ---------------------------------------------------------------- what stands in the lobby
  {
    const [[ks, k0, k1, kh], [ss, u0, u1, sh]] = L.kiosk, a = P(ks, k0), b = P(ks, k1), a2 = P(ss, u0), b2 = P(ss, u1), wide = k1 - k0; // both face the front
    I.use(LAYER.POWDER, '#e9e8e1'); box(I, ks, ks + 0.2, k0, k1, F0, F0 + kh, BOTTOM); face(I.use(LAYER.GLOSS, '#0d1013'), a, b).rect(0.1, wide - 0.1, F0 + 0.75, F0 + 1.75, 0.004); face(I.use(LAYER.GLOSS, '#dfe5df'), a, b).rect(0.02, wide - 0.02, F0 + 0.2, F0 + 0.72, 0.003).rect(0.02, wide - 0.02, F0 + 1.78, F0 + kh - 0.06, 0.003);
    I.use(LAYER.POWDER, '#dedfd8'); box(I, ss, ss + 0.16, u0, u1, F0, F0 + sh, BOTTOM); face(I.use(LAYER.GLOSS, '#d5ddd6'), a2, b2).rect(0.05, u1 - u0 - 0.05, F0 + 0.18, F0 + sh - 0.12, 0.004); say(a2, b2, '1', 0.28, F0 + 0.45, 0.42, '#8f9a98', 0.008); say(a2, b2, 'W1&2', 0.27, F0 + sh - 0.3, 0.075, '#3d484b', 0.008); for (let i = 0; i < 4; i++) face(I.use(LAYER.PLASTER, '#6b7678'), a2, b2).rect(0.1, 0.13, F0 + sh - 0.5 - i * 0.11, F0 + sh - 0.47 - i * 0.11, 0.008).rect(0.17, 0.3 + 0.06 * (i % 2), F0 + sh - 0.5 - i * 0.11, F0 + sh - 0.47 - i * 0.11, 0.008);
    plan.block(on([[ks, k0], [ks + 0.2, k0], [ks + 0.2, k1], [ks, k1]]), 0, kh).block(on([[ss, u0], [ss + 0.16, u0], [ss + 0.16, u1], [ss, u1]]), 0, sh);
    for (const [s, t, a, seed, dark] of [[28.75, 23.75, 0.06, 101, true], [28.6, 24.75, -0.05, 117, false]]) { // two banners beside the opening
      const c = Math.sin(a), n = Math.cos(a), p = P(s - c * 0.4, t - n * 0.4), q = P(s + c * 0.4, t + n * 0.4); face(I.use(LAYER.POWDER, '#c9cccb'), p, q).box(0, 0.8, F0, F0 + 0.08, -0.12, 0.02).rect(0, 0.8, F0 + 0.08, F0 + 2, 0); face(I, q, p).rect(0, 0.8, F0 + 0.08, F0 + 2, 0); R.picture(curtain([{ pts: [beside(p, q, 0, 0.006), beside(p, q, 0.8, 0.006)], z0: F0 + 0.08, z1: F0 + 2 }]), poster(320, 768, seed, dark)); plan.block([[p, q], 0.1], 0, 2);
    }
    { // rack for leaflets beside the opening
      const s = gate.s - 1.18, t = g1 - 0.34; I.use(LAYER.POWDER, '#e4e6e4'); for (const y of [t - 0.26, t + 0.26]) I.tube([[...P(s - 0.1, y), F0], [...P(s + 0.12, y), F0 + 1.45]], 0.012, 6).tube([[...P(s + 0.3, y), F0], [...P(s + 0.1, y), F0 + 1.2]], 0.012, 6); const r = rnd(23); for (const [z, x] of [[0.45, 0], [0.75, 0.045], [1.05, 0.09]]) { I.use(LAYER.POWDER, '#e4e6e4'); box(I, s - 0.06 + x, s + 0.06 + x, t - 0.26, t + 0.26, F0 + z, F0 + z + 0.02); for (let y = t - 0.23; y < t + 0.18; y += 0.16) { I.use(LAYER.PLASTER, ['#c23f7a', '#2f8f5b', '#e3b23a', '#2f5fae', '#e9e7df'][Math.floor(r() * 5)]); box(I, s - 0.03 + x, s + 0.02 + x, y, y + 0.13, F0 + z + 0.02, F0 + z + 0.22, BOTTOM); } } plan.block([P(s + 0.1, t), 0.25], 0, 1.4);
    }
  }

  // ---------------------------------------------------------------- walking, light
  const apron = [[G.s - 1.7, G.open[0] - 0.4], [G.s + 0.4, G.open[0] - 0.4], [G.s + 0.4, G.open[1] + 0.4], [G.s - 1.7, G.open[1] + 0.4]];
  plan.floor(ring, F0).floor(stub, F0).floor(on(apron), 0);
  (C.doorways ||= []).push(on(apron));
  R.beyond(P(gate.s - 0.01, g0), P(gate.s - 0.01, g1), F0, gate.h, '#c3d2d6', 0.9).beyond(P(E.west + 0.12, gate.glass[0]), P(E.west + 0.12, gate.glass[1]), gate.glass[2], gate.glass[3], '#b9c6c8', 0.6);
  R.near = ['highbay'];
  R.seen(G.s, 28, -1, 0, 70);
  R.finish({ box: [G.s - 0.65, 29.95, 21.2, 70.6], floor: -0.3, top: L.top + 0.3, slab: (LOW + F1) / 2, seed: [15, 26, 1.5], rings: [ring, stub], glow: 2.5, high: 9 });
  outside(C, R, w);
  { const a = P(13.4, 28.3), b = P(29, 27.4); C.walkSpawns.set(KEY, { x: a[0], y: a[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), pitch: 0.05 }); }
}

/** Where a line of constant t crosses an outline of [s, t]: pairs of s between which it runs inside. */
function spans(poly, t) {
  const c = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (a[1] > t !== b[1] > t) c.push(a[0] + ((b[0] - a[0]) * (t - a[1])) / (b[1] - a[1])); });
  c.sort((a, b) => a - b); const o = []; for (let i = 1; i < c.length; i += 2) if (c[i] - c[i - 1] > 0.05) o.push([c[i - 1], c[i]]); return o;
}
/** Part of an outline on one side of a level in coordinate k (0 or 1); `keep`: 1 above it, -1 below. */
function clip(poly, k, level, keep) {
  const o = [], d = (p) => (p[k] - level) * keep;
  poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], u = d(a), v = d(b); if (u >= 0) o.push(a); if (u >= 0 !== v >= 0) { const f = u / (u - v); o.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } });
  return o;
}

/** The front from outside: white uprights, doors under a beam below the arm of the hub, and beside them glass two storeys high before a closed room. */
function outside(C, R, w) {
  const G = L.front, [t0, t1, t2] = G.t, P = C.part(KEY), a = w.pt(G.s, t0), b = w.pt(G.s, t2), F = Face.between(P, a, b), k = (t) => t - t0, l = k(t2), M = () => F.M.use(LAYER.POWDER, STEEL), TOP1 = 9.68, [d0, d1] = G.doors.map(k), [o0, o1] = G.open.map(k), z0 = 0.05;
  // glass that stands for the lobby while nobody is near enough to look into it
  const g = new Mesher({ rooms: true }), S = Face.between({ M: P.M, G: g, T: P.T }, a, b), lobby = { room: ROOM.LOBBY, w: 5.2, sh: 4.2, d: 14, tint: '#a9bab9', seed: 5 };
  S.glass(0, k(t1), z0, G.soffit, 0, { ...lobby, base: 0, over: 3 }); S.glass(0, k(t1), L.first + 0.08, TOP1, 0, { ...lobby, base: L.first, seed: 9, over: 2 });
  const m = g.mesh(C.mats.glass, { cast: false, name: 'lobby:stand' }); C.groups.buildings.add(m); C.register(KEY, m); R.stand.push(m);
  F.glass(k(t1), l, z0, TOP1, 0, { room: ROOM.CURTAIN, w: 5.2, sh: 4.9, d: 8, base: 0.1, tint: '#7f979b', seed: 11, over: 2 });
  // frames
  const up = (s, h0, h1, wide = 0.07, out = 0.13) => M().box(s - wide / 2, s + wide / 2, h0, h1, 0, out, BACK | TOP | BOTTOM), n = Math.round((l - k(t1)) / G.pane);
  for (let i = 0; i <= n; i++) up(k(t1) + ((l - k(t1)) * i) / n, 0, TOP1);
  for (let i = 0; i <= 3; i++) up((d0 * i) / 3, 0, G.soffit); for (let i = 0; i <= 7; i++) up((k(t1) * i) / 7, L.first, TOP1); for (const s of [d1 + 0.02, d0 + (d1 - d0) / 3, d0 + ((d1 - d0) * 2) / 3]) up(s, G.head, G.soffit);
  M().box(0, k(t1), G.soffit, L.first + 0.08, -0.05, 0.05, BACK).box(0, l, TOP1, TOP1 + 0.1, -0.1, 0.16, BACK).box(0, l, 0, z0, -0.05, 0.05, BACK | BOTTOM);
  F.M.use(LAYER.STUCCO, '#48555b'); for (const z of [2.95, 5.7]) F.M.rect(k(t1), l, z - 0.02, z + 0.02, 0.006); F.M.rect(0, k(t1), 8.1, 8.14, 0.006);
  F.M.use(LAYER.PLASTER, '#2a5aa6').rect(k(t1), l, ...G.strip, 0.007);
  M().box(d0 - 0.14, d0, 0, G.head + 0.06, 0, 0.24, BACK | BOTTOM).box(d1, d1 + 0.14, 0, G.head + 0.06, 0, 0.24, BACK | BOTTOM).box(d0, d1, G.leaf, G.head + 0.06, 0, 0.24, BACK).box(d0, d1, 0, 0.06, -0.05, 0.2, BACK | BOTTOM);
  for (const [p, q] of [[d0, o0], [o1, d1]]) M().box(p, p + 0.09, 0.06, G.leaf, 0, 0.05, BACK | TOP | BOTTOM).box(q - 0.09, q, 0.06, G.leaf, 0, 0.05, BACK | TOP | BOTTOM).box(p + 0.09, q - 0.09, 0.06, 0.15, 0, 0.05, BACK | LEFT | RIGHT).box(p + 0.09, q - 0.09, G.leaf - 0.09, G.leaf, 0, 0.05, BACK | LEFT | RIGHT);
  { const c = (o0 + o1) / 2; F.M.use(LAYER.GLOSS, '#d9dad6').box(c - 0.09, c + 0.09, G.head - 0.2, G.head - 0.09, 0.24, 0.32, BACK); }
  const [b0, b1, bs] = G.beam; M().box(k(b0), k(b1), G.soffit, G.soffit + 0.3, 0.14, G.s - bs, 0); for (let s = k(b0) + 1.9; s < k(b1) - 0.5; s += 1.9) F.M.use(LAYER.STUCCO, '#a9aaa6').box(s - 0.004, s + 0.004, G.soffit, G.soffit + 0.3, G.s - bs, G.s - bs + 0.003, BACK | TOP | BOTTOM);
  const c = F.pt((o0 + o1) / 2, 1.2); C.lampSpots.push({ x: c[0], y: c[1], h: 3.9, r: 7, color: '#ffe4bd', power: 0.7 });
  // nothing grows in the way to the doors; two trees stand in the lawn beside them
  const way = [[G.s, t0 - 3.5], [G.s, 30.6], [-7, 30.2], [-7, t0 - 3.5]].map(([s, t]) => w.pt(s, t)); C.noTrees.insertBox(...[0, 1].map((i) => Math.min(...way.map((p) => p[i]))), ...[0, 1].map((i) => Math.max(...way.map((p) => p[i]))), { ring: way });
  for (const [x, y, h, r, kind] of L.trees) C.deckTrees.push([x, y, h, r, kind, null, null]);
  // the block behind the front: where it is closed nobody walks
  const v = C.wings.W2, ring = ccw([w.pt(G.s - 0.05, t0 + 0.05), w.pt(20.6, t0 + 0.05), w.pt(20.2, 36), v.pt(17.9, -9.7), w.pt(G.s - 0.05, t2 - 0.1)]); C.walkItems.set('front', C.solid(KEY, ring, 0, 9.7, { pick: true })); C.addFootprint(KEY, ring);
}
