// The two ends of the academic wings. Towards the garden: dark glass boxes, one per storey, shifted sideways against each
// other and stepping back, with planted ledges and sun shades; on the hub side pairs of boxes hanging in front of a tall
// dark wall. At the outer end: a hollow ribbed tower, the open stair and stacked balconies round the corner.
import { Face, LAYER, TONE, ROOM, OPEN, FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM, fins, along, railing, hedge } from '../build/facade.js';
import * as Plant from './plant.js';
import { roomAttr } from '../materials/glass.js';
import { LEVEL } from '../data/wing-plan.js';
import { ccw } from './campus.js';
import { blank, corner, recess, cope } from './wing-bays.js';

const COPING = 0.72; // width of the white coping round the roof
const S = LEVEL.storey, DARK = '#687b8e', DARKER = '#5c6d7e', RIM = '#a9aeb2', SOFFIT = '#d3d3cd', UNDERSIDE = '#a9aaa6'; // blue-grey glass, pale rims, undersides of the boxes and of the slab
// The uprights of the garden end, measured in KPF's photograph N1473 of W1 (camera: see wing-plan.js): silver-grey, 7 cm wide, 13 cm deep, 0.81 m
// apart along the front and 0.865 m at the sides. Eight panes make a hanging box; dark joints divide them at the floor and at the ceiling.
const FIN = '#97999c', BLADE = 0.14, FIN_W = 0.07, PANE = 0.865, PANE_F = 0.812, BOX = 8 * PANE, SHADE = 3.72, HANG = 1.41; // SHADE: height of the sun shade above the floor; HANG: how far the boxes beside the hub reach below it
const Z = LEVEL.floors, END = LEVEL.end, WALL = LEVEL.soffit, SLAB = LEVEL.slab;
export const DOORS = 3.21, HEAD = 4.68, FLOOR = 6.2, MULLION = '#b4b8ba', JOINT = '#3d4851'; // joints of the glass under the slab, measured in the same photograph: head of the doors, underside and top of the floor; its uprights, all joints

/** Straight stretch of dark glass with grey uprights, which stand a little higher than the coping behind them, and a sill. `over`: how far a box hangs out over it, whose underside lies at `soffit`. */
export function pane(F, a, b, z0, z1, { step = PANE, fin = BLADE, w = FIN_W, tint = DARK, seed = 0, base = z0, cap = 0.05, sill = 0.08, t = 0, ends = true, lip = 0.26, over = 0, soffit = z1 } = {}) {
  if (b - a < 0.05) return;
  const room = { room: ROOM.CURTAIN, w: 4.4, sh: S, d: 8, base, tint, seed };
  F.glass(a, b, z0, soffit, t, { ...room, over }); if (soffit < z1) F.glass(a, b, soffit, z1, t, room);
  if (b - a > 0.5) fins(F.M.use(LAYER.POWDER, FIN), a, b, z0, cap && !over ? z1 + 0.12 : z1, t, t + fin, { step, w, ends, skip: cap && !over ? BOTTOM : BACK | TOP | BOTTOM });
  for (const z of [base + 0.15, base + 3.5]) if (z > z0 + 0.3 && z < z1 - 0.3) F.M.use(LAYER.STUCCO, JOINT).rect(a, b, z - 0.02, z + 0.02, t + 0.006);
  if (cap) F.M.use(LAYER.POWDER, TONE.slab).box(a, b, z1, z1 + cap - 0.005, t - lip, t + 0.02, 0); // the terraces of the hub lie at the full height
  if (sill) F.M.use(LAYER.POWDER, RIM).box(a - 0.04, b + 0.04, z0 - sill, z0, t - 0.3, t + fin + 0.02, BACK);
}

/** Glass box [s0, s1] x [t0, t1] standing out from a wall: `faces` names its glazed sides (g garden, o outer end, m -t, p +t). */
function glassBox(w, P, [s0, s1, t0, t1], z0, z1, faces, { seed = 0, base = z0, roof = null, step = PANE, lip = 0.26, over = 0, soffit = z1 } = {}) {
  for (const f of faces) {
    const F = f === 'g' ? w.across(P, -1, s0, t0, t1) : f === 'o' ? w.across(P, 1, s1, t0, t1) : w.side(P, f === 'p' ? 1 : -1, s0, s1, f === 'p' ? t1 : t0);
    pane(F, 0, F.len, z0, z1, { seed: seed + f.charCodeAt(0) % 7, base, step, lip, ...(f === 'm' || f === 'p' ? { over, soffit } : {}) });
  }
  const ring = w.rect(s0, s1, t0, t1);
  P.M.use(LAYER.PANEL, SOFFIT).cap(ring, [], z0 - 0.13, { up: false });
  P.M.use(LAYER.SCREED, TONE.roof).cap(ring, [], roof ?? z1 - 0.02);
}

/** Rail round three sides of a box roof, so far behind its garden side, its outer end and its long side; `inner`: the wall it starts from. */
function roofRail(w, P, [s0, s1, t0, t1], h, sg, { back: [g, e, l] = [0.12, 0.12, 0.12], inner = sg > 0 ? t0 : t1 } = {}) {
  const o = sg > 0 ? t1 - l : t0 + l, path = [w.pt(s0 + g, inner), w.pt(s0 + g, o), w.pt(s1 - e, o), w.pt(s1 - e, inner)];
  railing(P, sg > 0 ? path.reverse() : path, h, { height: 1.12, post: 1.6, fill: 'bars' });
}

// ------------------------------------------------------------------ garden end
export function gardenEnd(C, w, up, low) {
  const { front, hub } = w, M = up.M, last = Z.length - 1;
  const range = (k) => (k % 2 ? front.even : front.odd);
  const path = (k, d, a, b, step = 1.3) => { const n = Math.max(2, Math.round((b - a) / step)), o = []; for (let i = 0; i <= n; i++) { const t = a + ((b - a) * i) / n; o.push(w.pt(w.frontAt(k, t) + d, t)); } return o; };

  Z.forEach((z, k) => {
    const [a, b] = range(k), z0 = z + 0.14, z1 = k < last ? Z[k + 1] + 0.05 : END - 0.14, line = path(k, 0, a, b);
    const hs = z + SHADE, room = roomAttr(ROOM.CURTAIN, 5, S, 8, (k * 5 + w.seed) & 15); // below the shade the panes mirror its underside
    const hung = hub && k % 2 ? (hub.side < 0 ? [a, front.odd[0]] : [front.odd[1], b]) : null, zb = z0 - HANG; // the panes beside the gap belong to the hanging box and reach down to its bottom
    up.G.use(0, DARK).under(2.05).roomType(room).sweep(line, [[0, z0], [0, hs]], { smooth: true, u0: w.seed * 13 });
    up.G.use(0, DARK).under(BLADE).roomType(room).sweep(line, [[0, hs], [0, z1]], { smooth: true, u0: w.seed * 13, v0: hs - z0 });
    M.use(LAYER.STUCCO, JOINT).sweep(line, [[0.006, z + 3.5 - 0.02], [0.006, z + 3.5 + 0.02]]);
    M.use(LAYER.POWDER, FIN);
    for (const p of along(line, PANE_F)) M.at(p[0], p[1], p[2], p[3], 0).box(-FIN_W / 2, FIN_W / 2, hung && a + p[4] > hung[0] - 0.02 && a + p[4] < hung[1] + 0.02 ? zb : z0, z1 + 0.12, 0, BLADE, BOTTOM);
    M.use(LAYER.POWDER, TONE.slab).sweep(line, [[0.02, z1], [0.02, z1 + 0.06], [k < last ? -0.2 : -COPING, z1 + 0.1], [k < last ? -0.2 : -COPING, z1]], { caps: true });
    const rim = (q, h) => M.use(LAYER.POWDER, RIM).sweep(q, [[-0.3, h - 0.1], [BLADE + 0.01, h - 0.1], [BLADE + 0.01, h], [0, h]], { caps: true });
    rim(!hung ? line : hub.side < 0 ? path(k, 0, hung[1], b) : path(k, 0, a, hung[0]), z0);
    if (hung) {
      const q = path(k, 0, ...hung);
      up.G.use(0, DARK).roomType(room).sweep(q, [[0, zb], [0, z0]], { smooth: true, u0: w.seed * 13 + (hub.side < 0 ? 0 : hung[0] - a), v0: zb - z0 });
      M.use(LAYER.STUCCO, JOINT).sweep(q, [[0.006, z + 0.13], [0.006, z + 0.17]]); rim(q, zb);
    }
    // sun shade in front of the upper third, standing out level: blades between two rails on brackets
    const cut = path(k, 0, a + PANE_F, b - PANE_F), from = M.nv;
    up.T.use(OPEN.LOUVRE, '#d3d7d9').sweep(cut, [[2.05, hs], [0.42, hs]], {});
    M.use(LAYER.POWDER, '#a7b0ba').sweep(cut, [[0.4, hs - 0.03], [0.46, hs - 0.03], [0.46, hs + 0.04], [0.4, hs + 0.04], [0.4, hs - 0.03]], {}).lit(from);
    M.use(LAYER.POWDER, '#b4bcc4').sweep(cut, [[2.04, hs - 0.11], [2.09, hs - 0.11], [2.09, hs + 0.05], [2.04, hs + 0.05]]).lit(from);
    for (const p of along(cut, 2 * PANE_F)) { // a bracket at every other upright
      const m = M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#a7abab');
      m.box(-0.025, 0.025, hs - 0.11, hs - 0.02, 0.03, 2.04, BACK | FRONT | TOP).box(-0.022, 0.022, hs + 0.012, hs + 0.04, 0.42, 2.06, BACK | BOTTOM);
    }
    // the storey's floor over what steps back below it, and the ledge in front of the next one
    // (beside the hub the gap between the two pairs of boxes stays open down to the ground)
    const hs0 = hub?.side, hg = hub?.gap[2], deep = (t) => w.pt(w.frontAt(k, hs0 < 0 ? a : b) + BOX, t);
    const inner = !hub ? path(k, 9.5, a, b).reverse() : hs0 < 0 ? [...path(k, 9.5, hg, b).reverse(), deep(hg), deep(a)] : [deep(b), deep(hg), ...path(k, 9.5, a, hg).reverse()], ring = [...line, ...inner];
    M.use(LAYER.PANEL, SOFFIT).cap(ring, [], z0 - 0.135, { up: false });
    if (k < last) {
      M.use(LAYER.SCREED, TONE.deck).cap(ring, [], z1 + 0.02);
      const nx = range(k + 1), a2 = Math.max(a, nx[0] - 0.4) + 0.2, b2 = Math.min(b, nx[1] + 0.4) - 0.2;
      if (front.green) green(C, up, path(k, 0, a2, b2), z1 + 0.03, front.green);
      for (const [p, q] of [[a, a2], [b2, b]]) if (q - p > 1.5 && !(hung && (p === a) === (hub.side < 0))) railing(up, path(k, 0, p + 0.1, q - 0.1), z1 + 0.14, { t: -0.1, height: 1.05, post: 1.5, fill: 'bars' }); // terrace beside the next storey
    } else M.use(LAYER.SCREED, TONE.roof).cap(ring, [], w.roof + 0.006);

    // ---- sides
    for (const sg of [-1, 1]) {
      const T = sg < 0 ? a : b, f = w.frontAt(k, T), o = sg > 0 ? 'p' : 'm', box = (s0, s1, ta, tb) => [s0, s1, Math.min(ta, tb), Math.max(ta, tb)];
      if (hub && hub.side === sg) {
        const g = hub.gap[2], hang = k % 2 ? HANG : 0, odd = front.odd[sg < 0 ? 0 : 1];
        if (hang) { // box hanging over the storey below: the part beyond that storey reaches lower
          glassBox(w, up, box(f + 0.02, f + BOX, T, g), z0 - hang, z1, `${o}o`, { seed: k * 3, base: z, roof: k < last ? z1 : w.roof + 0.01, lip: k < last ? 0.26 : COPING });
          glassBox(w, up, box(hub.rear[0], hub.rear[1], hub.rear[2], g), z0 - hang, z1, `g${o}o`, { seed: k * 3 + 1, base: z, roof: k < last ? z1 : w.roof + 0.01, lip: k < last ? 0.26 : COPING });
          if (k < last) { // the rails stand well back from the edges, as KPF's photograph shows them; on the front box they end at the side of the next storey
            roofRail(w, up, box(f, f + BOX, T, g), z1 + 0.02, sg, { back: [1.4, 1.4, 0.75], inner: odd });
            roofRail(w, up, box(hub.rear[0], hub.rear[1], hub.rear[2], g), z1 + 0.02, sg, { back: [0.75, 0.05, 0.8] });
          }
        } else glassBox(w, up, box(f + 0.02, f + BOX, T, g), z0, z1, `${o}o`, { seed: k * 3, over: Math.abs(front.even[sg < 0 ? 0 : 1] - T), soffit: Z[k + 1] - HANG });
      } else {
        const B = w.bar[sg], n = T - 0.7 * sg, e = T + 2.9 * sg, x = f + 4.7, y = f + 6.2, q = f + 9.3, hang = 1.2, F = (s0, s1, t) => w.side(up, sg, s0, s1, t);
        pane(F(f, x, T), 0, 4.7, z0, z1, { seed: k + 2, base: z });
        pane(F(x, y, n), 0, 1.5, z0, z1, { seed: k + 4, base: z });
        glassBox(w, up, box(y, q, e, Math.abs(n) < Math.abs(B) ? n : B), z0 - hang, z1, `g${o}o`, { seed: k * 3 + 2, base: z, roof: k < last ? z1 : w.roof + 0.01, lip: k < last ? 0.26 : COPING });
        if (k < last) roofRail(w, up, box(y, q, e, n), z1 + 0.14, sg);
        const L = (w.link[0] === sg ? w.link : w.link2)[1] + 0.6;
        if (L > q) pane(F(q, L, B), 0, L - q, z0 - 0.14, z1 + 0.14, { seed: k + 6, base: z, cap: 0, sill: 0, step: 1.5 });
        const e2 = w.across(up, 1, x, Math.min(n, T), Math.max(n, T)); e2.M.use(LAYER.POWDER, TONE.frame).rect(0, e2.len, z0, z1, 0);
      }
    }
  });
  { // rail on the roof, a good metre behind the edge; beside the hub it follows the boxes and the gap
    const d = 1.4, [e0, e1] = front.even, rail = path(last, d, e0 + d, e1 - d);
    if (hub) {
      const sg = hub.side, g = hub.gap[2] - sg * d, r = hub.rear, f = w.frontAt(last, sg < 0 ? e0 : e1) + BOX - d, t = (sg < 0 ? e0 : e1) - sg * d, u = r[2] - sg * d, side = w.sideOf(sg), end = side.pre ? side.pre[2] : side.t;
      const round = [[f, t], [f, g], [r[0] + d, g], [r[0] + d, u], [r[1] - d, u], [r[1] - d, end - sg]].map(([s, q]) => w.pt(s, q));
      if (sg < 0) rail.unshift(...round.reverse()); else rail.push(...round);
    }
    railing(up, rail, w.roof, { fill: 'rails', post: 2.2, height: 1.2 });
  }

  // ---- white slab under the boxes, with an upstand along its edge; planted where the capture shows green
  const [a, b] = front.odd, run = (f, p, q) => { const n = Math.max(1, Math.ceil((q - p) / 1.6)), o = []; for (let i = 0; i <= n; i++) { const t = p + ((q - p) * i) / n; o.push(w.pt(f(t), t)); } return o; };
  const edge = run((t) => w.edgeAt(t), a - 0.35, b + 0.35), back = (sg) => (hub && hub.side === sg ? front.s[0] + 7.2 : (w.link[0] === sg ? w.link : w.link2)[1] + 0.4);
  const line = [w.pt(back(-1), a - 0.35), ...edge, w.pt(back(1), b + 0.35)];
  up.M.use(LAYER.PANEL, TONE.white).sweep(line, [[0, WALL], [0, SLAB - 0.1]]).use(LAYER.POWDER, TONE.slab).sweep(line, [[0, SLAB - 0.1], [0.05, SLAB - 0.1], [0.05, SLAB - 0.008], [-0.2, SLAB - 0.008], [-0.2, Z[0] - 0.3]]); // a hair below the paving of the hub's terrace
  for (const p of along(edge, 1.55)) up.M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#c5cacc').box(-0.012, 0.012, WALL, SLAB - 0.1, 0, 0.012, BACK | TOP | BOTTOM | LEFT | RIGHT);
  const slabRing = [...line, w.pt(front.s[0] + 7.2, b - 1), w.pt(front.s[0] + 7.2, a + 1)];
  up.M.use(LAYER.PANEL, UNDERSIDE).cap(ccw(slabRing), [], WALL, { up: false }).use(LAYER.SCREED, TONE.deck).cap(ccw(slabRing), [], Z[0] - 0.12);
  if (front.green) green(C, up, run((t) => w.edgeAt(t), a + 0.6, b - 0.6), Z[0] - 0.1, front.green);

  // ---- ledge below it: a white fascia as high as the floor behind it, whose ends run back to the glass, and a railing well behind its edge
  const mp = low, [m, t0, t1] = front.mid, out = (d) => (t) => m + w.edgeAt(t) - front.ledge + d, base = w.baseRuns().flat(), sg = front.nook ? hub.side : 0, front0 = run(out(0), t0, t1);
  const ring = [...front0, ...between(base, t0, t1).reverse().map(([s, t]) => w.pt(s - 0.03, sg && t === front.nook[1] ? t + sg * 0.03 : front.porch && t === front.porch[1] ? t + 0.03 : t))], n = ring.length, deep = front.ledge + front.glass - m;
  mp.M.use(LAYER.PANEL, TONE.white).sweep(ring, [[0, HEAD], [0, FLOOR]], { closed: true }).use(LAYER.POWDER, TONE.slab).sweep(ring, [[0, FLOOR], [-0.18, FLOOR], [-0.18, FLOOR - 0.2]], { closed: true });
  mp.M.use(LAYER.PANEL, UNDERSIDE).cap(ring, [], HEAD, { up: false }).use(LAYER.SCREED, TONE.deck).cap(ring, [], FLOOR - 0.18);
  for (const p of along([ring[n - 1], ...front0, ring[front0.length]], 1.55)) mp.M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#c5cacc').box(-0.012, 0.012, HEAD, FLOOR, 0, 0.012, BACK | TOP | BOTTOM | LEFT | RIGHT);
  if (deep > 1.2) { const d = Math.min(1.05, deep - 0.3), end = (t) => w.pt(between(base, t, t)[0][0] - 0.1, t); railing(mp, [end(t0 + d), ...run(out(d), t0 + d, t1 - d), end(t1 - d)], FLOOR - 0.18, { height: 1.4, fill: 'bars' }); }
  if (front.green) green(C, mp, run(out(0), t0 + 0.3, t1 - 0.3), FLOOR - 0.16, front.green);
  baseGlass(C, w, low);
}

/** The part of a line of [s, t] between two places across the wing; beyond its ends it runs straight on. */
function between(line, t0, t1) {
  const at = (t) => { const i = line.findIndex((p) => p[1] >= t); if (i < 1) return [line[i < 0 ? line.length - 1 : 0][0], t]; const [p, q] = [line[i - 1], line[i]]; return [p[0] + ((q[0] - p[0]) * (t - p[1])) / (q[1] - p[1]), t]; };
  return [at(t0), ...line.filter((p) => p[1] > t0 && p[1] < t1), at(t1)];
}

/** Planting behind the upstand of an edge: a low hedge, thinner where the capture shows little of it. */
function green(C, P, path, h, dense) {
  const full = dense === 1; hedge(C, P, path, h, h + (full ? 0.34 : 0.17), full ? -1.02 : -0.62, -0.24, { size: full ? 0.32 : 0.2, tufts: full ? 1.7 : 2.6, color: full ? '#4d6a38' : '#5b6f3f' });
}

/**
 * The two storeys under the white slab: one sheet of glass from the ground to its underside behind silver uprights, with dark joints at
 * the head of the doors and at both edges of the floor.
 */
function baseGlass(C, w, P) {
  const { front, hub } = w, foot = hub?.foot, runs = w.baseRuns(), [a, b] = w.baseRange(), M = P.M, walls = [];
  runs.forEach((r, i) => walls.push([r, runs.length < 2 || r.length > 2 ? front.glass : r[0][0] === r[1][0] ? 4.6 : 9]));
  for (const sg of [-1, 1]) {
    const t = sg < 0 ? a : b, s0 = (sg < 0 ? runs[0][0] : runs[runs.length - 1].slice(-1)[0])[0], s1 = hub && hub.side === sg ? foot?.s ?? front.s[0] + 7.2 : (w.link[0] === sg ? w.link : w.link2)[1] + 0.6;
    walls.push([sg < 0 ? [[s1, t], [s0, t]] : [[s0, t], [s1, t]], Math.abs(front.odd[sg < 0 ? 0 : 1] - t) + 0.35]);
    if (hub && hub.side === sg && !foot) { const G = w.across(P, -1, s1, Math.min(t, hub.gap[2]), Math.max(t, hub.gap[2])); G.glass(0, G.len, 0.05, WALL, 0, { room: ROOM.CURTAIN, w: 4, sh: S, d: 8, base: 0.6, tint: DARKER }); }
  }
  walls.forEach(([r, over], i) => {
    const q = r.map(([s, t]) => w.pt(s, t)), o = { smooth: true, u0: i * 31 };
    P.G.use(0, '#b9c8c8').under(over).roomType(roomAttr(ROOM.LOBBY, 6.4, HEAD, 12, 3 + i)).sweep(q, [[0, 0.05], [0, HEAD]], o);
    P.G.use(0, '#a9b8b9').under(over).roomType(roomAttr(ROOM.CURTAIN, 4.8, WALL - FLOOR + 0.2, 9, 7 + i)).sweep(q, [[0, FLOOR], [0, WALL]], o);
    M.use(LAYER.GLOSS, '#454d52').sweep(q, [[0, HEAD], [0, FLOOR]], { smooth: true }).use(LAYER.STUCCO, JOINT);
    for (const z of [DOORS, HEAD, FLOOR]) M.sweep(q, [[0.006, z - 0.02], [0.006, z + 0.02]]);
    M.use(LAYER.POWDER, MULLION); for (const p of along(q, 1.6)) M.at(p[0], p[1], p[2], p[3], 0).box(-0.035, 0.035, 0, WALL, 0, 0.15, BACK | TOP | BOTTOM);
  });
  const c = w.pt(front.ledge - 1.5, (a + b) / 2); C.lampSpots.push({ x: c[0], y: c[1], h: 4, r: 9, color: '#ffe4bd', power: 0.7 });
  if (foot) sideDoors(C, w, P);
}

/** W1 beside the hub: doors to the ground under a thin canopy, a white pier, and above them the door where the walkway from the administration building arrives. */
function sideDoors(C, w, P) {
  const { hub } = w, { s: far, doors: [d0, d1], canopy: [c0, c1], pier, gate: [g0, g1, z0, z1] } = hub.foot, sg = hub.side, F = w.side(P, sg, hub.gap[0] - 6, far, w.baseRange()[sg < 0 ? 0 : 1]), at = (s) => (sg > 0 ? s - hub.gap[0] + 6 : far - s), M = P.M;
  const put = (a, b, h0, h1, u0, u1, skip = 0) => F.M.box(Math.min(at(a), at(b)), Math.max(at(a), at(b)), h0, h1, u0, u1, skip), white = () => F.M.use(LAYER.POWDER, TONE.white), H = DOORS - 0.1;
  const stile = (s, h0, h1, k = 0.04, d = 0.17) => { white(); put(s - k, s + k, h0, h1, 0, d, BACK); }, pull = (s, h) => { F.M.use(LAYER.BRUSHED, '#8d9699'); put(s - 0.016, s + 0.016, h + 0.7, h + 1.6, 0.17, 0.22); };
  white(); put(g0 - 1.4, g1 + 1.4, HEAD, z0, 0, 0.18, BACK); put(...pier, 0, H + 0.1, 0, 0.34, BACK);
  for (const s of [g0, g1]) stile(s, z0, z1, 0.05, 0.28); stile((g0 + g1) / 2, z0, z1 - 0.1); white(); put(g0 - 0.05, g1 + 0.05, z1 - 0.1, z1, 0, 0.28, BACK); for (const k of [-0.12, 0.12]) pull((g0 + g1) / 2 + k, z0);
  const n = 4, d = (d1 - d0) / n; F.glass(Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1)), 0.05, H, 0.03, { room: ROOM.LOBBY, w: d1 - d0, sh: HEAD, d: 9, base: 0, tint: '#b9c8c8', seed: 5 });
  for (let i = 0; i <= n; i++) stile(d0 + i * d, 0.05, H, i % 2 ? 0.035 : 0.05, i % 2 ? 0.17 : 0.22); white(); put(d0 - 0.05, d1 + 0.05, H, H + 0.1, 0, 0.22, BACK); put(d0, d1, 0.05, 0.2, 0, 0.14, BACK);
  for (const i of [1, 3]) for (const k of [-0.1, 0.1]) pull(d0 + i * d + k, 0.2);
  white(); put(c0, c1, 4.36, 4.5, 0.02, 1.5); put(c0, c1, 4.3, 4.58, 1.44, 1.52); F.M.use(LAYER.GLOW, '#fff3dd'); for (let s = c0 + 0.9; s < c1 - 0.4; s += 1.5) put(s - 0.06, s + 0.06, 4.345, 4.36, 0.7, 0.82, TOP);
  const l = F.pt(at((d0 + d1) / 2 + 1), 0.9); C.lampSpots.push({ x: l[0], y: l[1], h: 4.2, r: 7, color: '#ffe8c4', power: 0.8 }); void M;
}

/** Tall dark wall behind the hanging boxes, the shades beside them and the white pier that ends the hub side. */
export function hubSide(C, w, up, low) {
  const { hub, front } = w, sg = hub.side, g = hub.gap[2], [p0, p1, pt] = hub.pier, s0 = front.s[0] + 3.2, s1 = hub.foot?.s ?? front.s[0] + 7.2, F = (P, a, b, t) => w.side(P, sg, a, b, t);
  // from the ground to the roof
  const T = F(up, s0, p0 + 0.3, g), D = F(low, s1, p0 + 0.3, g);
  if (hub.foot) up.M.use(LAYER.PANEL, SOFFIT).cap(w.rect(front.s[0] + 7, s1, Math.min(g, 0), Math.max(g, 0)), [], WALL - 0.004, { up: false });
  // at its outer end the wall turns back to the pier; in W1 a white pier stands between it and the glass of the lower storeys
  const turn = (P) => w.across(P, 1, p0 + 0.3, Math.min(g, pt), Math.max(g, pt)), K = turn(up);
  if (hub.foot) { const t = w.baseRange()[sg < 0 ? 0 : 1], f = w.across(low, -1, s1, Math.min(t, g), Math.max(t, g)); f.M.use(LAYER.PANEL, TONE.white).rect(0, f.len, 0, WALL, 0); }
  const span = (s, e) => (sg > 0 ? [s - s0, e - s0] : [p0 + 0.3 - e, p0 + 0.3 - s]), over = Math.abs(hub.rear[2] - g);
  for (const [fs, z0, z1] of [[[D, turn(low)], 0.05, WALL], [[T, K], WALL, END - 0.14]]) for (const f of fs) {
    const dark = { room: ROOM.CURTAIN, w: 4.5, sh: S, d: 8, base: 1, tint: DARKER, seed: 9 };
    if (f !== T) f.glass(0, f.len, z0, z1, 0, dark);
    else { // between the pairs of boxes it stands in a deep niche; behind the rear ones it shows below and between them and mirrors their undersides
      f.glass(...span(s0, hub.gap[0]), z0, z1, 0, dark).glass(...span(...hub.gap), z0, z1, 0, { ...dark, niche: over }).glass(...span(hub.rear[1], p0 + 0.3), z0, z1, 0, dark);
      for (const [a, b] of [[z0, Z[1] - HANG], [Z[2], Z[3] - HANG]]) f.glass(...span(...hub.rear), a, b, 0, { ...dark, over });
    }
    fins(f.M.use(LAYER.POWDER, '#a3aeb6'), 0, f.len, z0, z1, 0, 0.12, { step: 1.5, w: 0.05, ends: true });
    for (const z of [5.3, ...Z]) if (z > z0 && z < z1) f.M.use(LAYER.POWDER, '#8d979c').box(0, f.len, z - 0.04, z + 0.04, 0, 0.06, BACK);
  }
  K.M.use(LAYER.POWDER, TONE.slab).box(0, K.len, END - 0.14, END, -COPING, 0.25, 0);
  for (const [x, y] of [[hub.gap[0] - COPING, hub.gap[1] + COPING], [hub.rear[1] - COPING, p0 + 0.3]]) T.M.use(LAYER.POWDER, TONE.slab).box(...(sg > 0 ? [x - s0, y - s0] : [p0 + 0.3 - y, p0 + 0.3 - x]), END - 0.14, END, -COPING, 0.25, 0); // coping only where nothing is built in front
  if (hub.blades) { // shades along the outer side of the rear box
    const [a, b, t0, t1] = hub.blades;
    for (const z of [14.6, 19.6, 24.6, 29.6]) up.M.use(LAYER.POWDER, '#e9eef1').at(...w.pt(0, 0), w.ux, w.uy, 0).box(a, b, z, z + 0.09, Math.min(t0, t1), Math.max(t0, t1), 0);
  }
  // pier with two strips of louvred slits
  const L = p1 - p0, P = F(up, p0, p1, pt), Q = F(low, p0, p1, pt), slits = [[0.13, 0.27], [0.74, 0.88]].map(([x, y]) => (sg > 0 ? [x * L, y * L] : [(1 - y) * L, (1 - x) * L]));
  for (const [f, z0, z1] of [[Q, 0, WALL], [P, WALL, LEVEL.pier]]) {
    f.M.use(LAYER.PANEL, TONE.pier).box(0, L, z0, z1, -4.5, 0, BOTTOM | (z1 < 12 ? TOP : 0));
    fins(f.M.use(LAYER.POWDER, TONE.white), 0, L, z0, z1, 0, 0.1, { step: L / 5, w: 0.09, ends: true });
    for (const [x, y] of slits) {
      f.M.use(LAYER.GLOSS, '#4b565d').rect(x, y, Math.max(0.3, z0), z1 - (z1 > 12 ? 1.2 : 0), 0.012);
      const m = f.M.use(LAYER.POWDER, '#cfd5d8');
      for (let z = Math.max(0.6, z0); z < z1 - 1.4; z += 0.62) m.box(x, y, z, z + 0.1, 0.012, 0.1, BACK | LEFT | RIGHT);
    }
  }
  P.M.use(LAYER.POWDER, TONE.slab).box(-0.05, L + 0.05, LEVEL.pier, LEVEL.pier + 0.12, -4.55, 0.12, BOTTOM);
  // the pier reaches back to the long side; what is left between them is a strip of wall, of dark glass where it is wide
  const q = w.sideOf(sg), [qs, qt] = q.pre ? [q.pre[0], q.pre[2]] : [q.s[0], q.t], back = Math.abs(pt - qt) + 1.6, top = w.low && qs >= w.low.from ? w.low.top : w.top;
  if (back > 4.5) for (const [f, z0, z1] of [[Q, 0, WALL], [P, WALL, top]]) f.M.use(LAYER.PANEL, TONE.pier).box(0, L, z0, z1, -back, -4.5, FRONT | BOTTOM);
  if (qs - p1 > 0.02) {
    const f = F(up, p1, qs, qt), e = F(low, p1, qs, qt), l = f.len;
    if (l > 0.6) {
      f.glass(0, l, WALL - 0.1, top - 0.1, -0.5, { room: ROOM.CURTAIN, w: 4.5, sh: S, d: 6, base: 1, tint: DARKER, seed: 4 });
      for (const z of [...Z, top - 0.1]) if (z < top) f.M.use(LAYER.POWDER, TONE.slab).box(0, l, z - 0.1, z + 0.1, -0.5, -0.3, BACK | LEFT | RIGHT);
      recess(e, 0, l); cope(f, 0, l, { roof: top - 1.2, top }, 0);
    } else { f.M.use(LAYER.PANEL, TONE.pier).rect(0, l, WALL, top, -0.1); e.M.use(LAYER.PANEL, TONE.pier).rect(0, l, LEVEL.first, WALL, -0.1); }
  }
}

// ------------------------------------------------------------------ outer end
export function outerEnd(C, w, P) {
  const e = w.end, top = e.top ?? LEVEL.tower, core = e.core ?? top, A = w.sides.find((q) => q.kind === 'A'), [, , t0, t1] = e.tower, tone = e.pit;
  if (e.open) openTower(w, P, e, top); else shell(w, P, e.tower, top, { gap: e.gap, tone });
  if (e.slab) shell(w, P, e.slab, top, { ribs: 1.4, base: w.roof - 0.4, tone });
  for (const [t, z0, z1] of e.panes || []) { // small windows in the outer wall
    const f = w.across(P, 1, e.tower[1], t - 0.85, t + 0.85);
    f.glass(0, f.len, z0, z1, 0.05, { room: ROOM.OFFICE, w: 3, sh: 3.4, d: 4, base: z0 - 0.9, tint: '#8d9aa0' });
    f.M.use(LAYER.POWDER, '#dfe4e6').box(-0.07, 0, z0 - 0.07, z1 + 0.07, 0, 0.16, BACK).box(f.len, f.len + 0.07, z0 - 0.07, z1 + 0.07, 0, 0.16, BACK).box(0, f.len, z1, z1 + 0.07, 0, 0.16, BACK).box(0, f.len, z0 - 0.07, z0, 0, 0.16, BACK).box(f.len / 2 - 0.03, f.len / 2 + 0.03, z0, z1, 0.05, 0.12, BACK | TOP | BOTTOM);
  }
  // stair core: closed white walls up to the top of the tower, open above the roof; the outer stair stands free in front of it
  const last = (e.shafts || []).reduce((a, q) => (!a || Math.abs(q[2] - t0) > Math.abs(a[2] - t0) ? q : a), null);
  for (const q of e.shafts || []) shell(w, P, q, core, { ribs: 2.2, tone: core < top ? '#cfc8bc' : tone, floor: core < top ? 0.12 : PIT, windows: q === last && e.shafts.length > 1 });
  crown(w, P, e, top);
  if (e.flights) { openStair(C, w, P, e.flights, e.landing ?? LEVEL.roof - 0.6, core); openStair(C, w, P, e.flights, LEVEL.first + 0.01, core, 0); } // from the ground through the podium, and up from its terrace
  if (e.path) {
    const sg = A.side, [ps] = e.path[e.path.length - 1], near = sg > 0 ? Math.max(...e.shafts.map((q) => q[3])) : Math.min(...e.shafts.map((q) => q[2])), path = [...e.path, [ps, near]].map(([s, t]) => w.pt(s, t));
    balconies(P, sg < 0 ? path.reverse() : path, w);
  }
  // narrow ends of the straight sides beside the tower
  for (const q of w.sides) {
    if (q.kind !== 'B') continue;
    const near = q.side > 0 ? Math.max(t1, ...(e.shafts || []).map((x) => x[3])) : Math.min(t0, ...(e.shafts || []).map((x) => x[2])), lo = Math.min(q.t, near), hi = Math.max(q.t, near);
    if (hi - lo < 0.2) continue;
    if (q.corner) { const c = [[q.s[1] - q.corner, q.t], [q.s[1], q.t], [q.s[1], near]].map(([s, t]) => w.pt(s, t)); corner(P, q.side > 0 ? c : c.reverse(), Object.assign(Object.create(w), w.court), { reach: q.glazed ? 0.55 : 0.95 }); } else { const f = w.across(P, 1, q.s[1], lo, hi); blank(f, 0, f.len, WALL, w.top, { step: 0.9 }); }
  }
}

const PIT = 3.3; // depth of the hollow tops of towers and stair cores

/** White walls round a hollow that lies open to the sky; in the stretch `gap` the wall towards the garden ends at a deck. */
function shell(w, P, [s0, s1, t0, t1], top, { ribs = 1.35, floor = PIT, windows = false, base = LEVEL.first, tone = '#6d7175', gap = null } = {}) {
  const deck = gap?.[2] ?? top - floor + 0.1;
  for (const [dir, F] of [[1, w.across(P, 1, s1, t0, t1)], [-1, w.across(P, -1, s0, t0, t1)], [2, w.side(P, 1, s0, s1, t1)], [-2, w.side(P, -1, s0, s1, t0)]]) {
    const z0 = dir === -1 ? w.roof - 0.5 : base, [g0, g1] = dir === -1 && gap ? gap.map((t) => t - t0) : [0, 0];
    for (const [a, b, h] of [[0, g0, top], [g0, g1, deck], [g1, F.len, top]]) {
      if (b - a < 0.05) continue;
      F.M.use(LAYER.PANEL, TONE.white).rect(a, b, z0, h, 0);
      if (ribs) fins(F.M.use(LAYER.POWDER, TONE.pier), a, b, z0, h, 0, 0.13, { step: ribs, w: 0.1, ends: true });
      if (h === deck) { if (!gap[2]) F.M.use(LAYER.POWDER, TONE.slab).box(a, b, h - 0.04, h + 0.08, -0.3, 0.1, BOTTOM); continue; }
      F.M.use(LAYER.STUCCO, tone).box(a, b, top - floor, top, -0.36, -0.3, FRONT | LEFT | RIGHT | TOP | BOTTOM);
      if (a > 0 || b < F.len) F.M.use(LAYER.STUCCO, TONE.white).box(a, b, deck, top, -0.36, -0.01, FRONT | BACK | TOP | BOTTOM);
      F.M.use(LAYER.POWDER, TONE.slab).box(a - 0.03, b + 0.03, top - 0.02, top + 0.1, -0.38, 0.14, BOTTOM);
    }
    for (const h of [14, 23, 32]) if (h > z0 && h < top) F.M.use(LAYER.POWDER, '#aab2b6').box(0, F.len, h, h + 0.04, 0, 0.02, BACK | LEFT | RIGHT);
    if (windows && dir === 1 && F.len > 2.6) for (const h of [33.4, 36.6]) F.M.use(LAYER.GLOSS, '#8b969d').rect(F.len * 0.55, F.len * 0.55 + 1.1, h, h + 1.6, 0.015);
  }
  P.M.use(LAYER.SCREED, tone).cap(w.rect(s0, s1, t0, t1), [], top - floor);
  if (gap && !gap[2]) P.M.use(LAYER.SCREED, TONE.roof).cap(w.rect(s0, s1 - 0.3, ...gap), [], deck);
}

/** Thin white walls between the cells on top of the tower and the stair core, roofs over some of them. */
function crown(w, P, e, top) {
  const G = (l, c) => P.M.at(...w.pt(0, 0), w.ux, w.uy, 0).use(l, c);
  for (const [a, c, b, d] of e.walls || []) G(LAYER.STUCCO, TONE.white).box(a === b ? a - 0.13 : a, a === b ? a + 0.13 : b, top - PIT, top - 0.06, c === d ? c - 0.13 : c, c === d ? c + 0.13 : d, BOTTOM);
  for (const [a, b, c, d, tint] of e.lids || []) G(LAYER.SCREED, tint).box(a, b, top - 0.5, top - 0.12, c, d, BOTTOM);
  for (const [s, t] of e.flues || []) Plant.cabinet(w.plan(P), s, t, top - 0.12, top + 4.1);
}

/** Tower without a wall towards the garden (W4): white walls round a raised deck, a hollow pier at one end, steps up from the roof. */
function openTower(w, P, e, top) {
  const [s0, s1, t0, t1] = e.tower, d = 0.36, z = e.open, h0 = w.roof, G = (l, c) => P.M.at(...w.pt(0, 0), w.ux, w.uy, 0).use(l, c);
  for (const F of [w.across(P, 1, s1, t0, t1), w.side(P, 1, s0, s1, t1), w.side(P, -1, s0, s1, t0)]) {
    F.M.use(LAYER.PANEL, TONE.white).rect(0, F.len, LEVEL.first, top, 0);
    fins(F.M.use(LAYER.POWDER, TONE.pier), 0, F.len, LEVEL.first, top, 0, 0.13, { step: 1.35, w: 0.1, ends: true });
    for (const h of [14, 23, 32]) F.M.use(LAYER.POWDER, '#aab2b6').box(0, F.len, h, h + 0.04, 0, 0.02, BACK | LEFT | RIGHT);
  }
  // inside: plain walls with posts and rails
  for (const F of [w.across(P, -1, s1 - d, t0 + d, t1 - d), w.side(P, -1, s0, s1 - d, t1 - d), w.side(P, 1, s0, s1 - d, t0 + d)]) {
    F.M.use(LAYER.STUCCO, '#d3d8da').rect(0, F.len, h0, top, 0);
    fins(F.M.use(LAYER.POWDER, TONE.white), 0, F.len, z, top, 0, 0.26, { step: 2.7, w: 0.28 });
    for (const h of [35, 37.7, top - 0.3]) F.M.use(LAYER.POWDER, TONE.white).box(0, F.len, h, h + 0.3, 0, 0.26, BACK | LEFT | RIGHT);
  }
  G(LAYER.POWDER, TONE.slab).box(s1 - d, s1 + 0.14, top, top + 0.12, t0 - 0.14, t1 + 0.14, BOTTOM);
  for (const [a, b] of [[t0 - 0.14, t0 + d], [t1 - d, t1 + 0.14]]) G(LAYER.POWDER, TONE.slab).box(s0 - 0.05, s1 - d, top, top + 0.12, a, b, BOTTOM).box(s0 - 0.05, s0, h0, top, a + 0.1, b - 0.1, RIGHT);
  shell(w, P, [s0, s1 - 0.05, t0 + 0.012, t0 + 3.3], top + 0.02, { ribs: 0, base: h0, tone: e.pit });
  G(LAYER.STUCCO, TONE.white).box(s0 + 3.75, s0 + 4.15, top - PIT, top + 0.02, t0 + 0.3, t0 + 3, BOTTOM);
  // deck with a white balustrade over a dark glazed room
  const a = s0 - 1.4, t2 = t0 + 3.4;
  G(LAYER.SCREED, TONE.roof).box(a, s1 - d, z - 0.02, z, t2, t1 - d, BOTTOM | FRONT | BACK | LEFT | RIGHT);
  G(LAYER.POWDER, TONE.white).box(a, s1 - d, z - 0.55, z - 0.02, t2, t1 - d, 0).box(a, a + 0.12, z, z + 0.95, t2, t1 - d - 3.6, BOTTOM);
  G(LAYER.POWDER, '#dfe4e6').box(a + 0.02, a + 0.08, z + 1.08, z + 1.14, t2, t1 - d - 3.6, 0);
  const R = w.across(P, -1, s0 + 0.4, t2, t1 - d);
  R.M.use(LAYER.GLOSS, '#3f4b55').rect(0, R.len, h0, z - 0.55, 0); fins(R.M.use(LAYER.POWDER, '#8f999f'), 0, R.len, h0, z - 0.55, 0, 0.1, { step: 1.4, w: 0.06 });
  R.M.use(LAYER.POWDER, '#dfe3e4').box(R.len * 0.3, R.len * 0.3 + 1.1, h0, h0 + 2.2, 0, 0.12, BACK | BOTTOM);
  // two flights along the deck: up to a landing, back up to the deck
  const m = (h0 + z) / 2, q0 = t1 - d - 0.3, q1 = q0 - 4.4, F = w.plan(P), step = (c, za, zb, ta, tb) => { const n = 16; for (let i = 0; i < n; i++) { const u = ta + ((tb - ta) * i) / n, v = ta + ((tb - ta) * (i + 1)) / n, h = za + ((zb - za) * (i + 1)) / n; F.M.use(LAYER.CONCRETE, '#d2d5d5').box(c, c + 1.05, h - 0.24, h, Math.min(u, v), Math.max(u, v), 0); } for (const x of [c, c + 1.02]) F.M.use(LAYER.POWDER, TONE.white).quad([x, za, ta], [x, zb, tb], [x, zb + 1.05, tb], [x, za + 1.05, ta]).quad([x, zb, tb], [x, za, ta], [x, za + 1.05, ta], [x, zb + 1.05, tb]); };
  step(a - 2.3, h0, m, q0, q1); step(a - 1.15, m, z, q1, q0);
  F.M.use(LAYER.CONCRETE, '#d2d5d5').box(a - 2.3, a - 0.1, m - 0.24, m, q1 - 1.2, q1, 0).box(a - 1.15, a, z - 0.3, z, q0, q0 + 0.3, 0);
}

/**
 * Open fire stair in front of the core, free at the front and at one end: short flights that turn every 1.25 m, so that every
 * half storey a flight with a white edge and a railing of thin bars shows at the front, all of them rising the same way. A round pier carries the landings.
 */
function openStair(C, w, P, [s0, s1, t0, t1], last, core, z0 = LEVEL.first) {
  const F = w.across(P, 1, s1, t0, t1), L = F.len, D = s1 - s0, mid = -D / 2, R = (last - z0) / Math.round((last - z0) / 2.5) / 2;
  const flip = w.sides.find((q) => q.kind === 'A' || q.side > 0).side > 0; // the long landing lies towards the balconies
  const X = (x) => (flip ? L - x : x), lo = 1.15, hi = L * 0.52; // short landing 0..lo, flight, long landing hi..L
  F.M.use(LAYER.STUCCO, '#77797b').rect(0, L, z0, z0 ? Math.min(last + 1, core) : last, -D + 0.06);
  if (z0) { const at = (h) => [[...F.pt(0, 0.1 - D), h], [...F.pt(L, 0.1 - D), h]]; (/^W[12]$/.test(w.key) ? C.shineAbove : C.shine).pane(at(z0), at(last), ...(w.key === 'E2' ? ['#ff9c45', 0.7] : ['#ffeed2', 0.4])); } // lit after dark
  { const [x, y] = F.pt(X(hi + 0.3), mid); P.M.use(LAYER.STUCCO, '#e3e5e5').cyl(x, y, z0, last, 0.3, 0.3, 14, { top: false }); }
  const slab = (M, a, za, b, zb, u0, u1, th) => { // sloping plate between two points, seen from above, below and the front
    const [l, zl, q, zq] = X(a) < X(b) ? [X(a), za, X(b), zb] : [X(b), zb, X(a), za];
    M.quad([l, zl, u1], [q, zq, u1], [q, zq, u0], [l, zl, u0]).quad([l, zl - th, u0], [q, zq - th, u0], [q, zq - th, u1], [l, zl - th, u1]).quad([l, zl - th, u1], [q, zq - th, u1], [q, zq, u1], [l, zl, u1]).quad([q, zq - th, u0], [l, zl - th, u0], [l, zl, u0], [q, zq, u0]);
  };
  for (let z = z0 + 2 * R; z < last + 0.1; z += 2 * R) { // z: level of the long landing
    const low = z - R, tone = '#d2d5d5';
    slab(F.M.use(LAYER.CONCRETE, tone), lo, low, hi, z, mid, -0.12, 0.2); // front flight
    slab(F.M, 0, low, lo, low, -D + 0.1, -0.12, 0.2); slab(F.M, hi, z, L, z, -D + 0.1, -0.12, 0.2); // landings
    slab(F.M, lo, low, hi, z - 2 * R, -D + 0.1, mid - 0.1, 0.2); // back flight
    // white edge, bars and handrail along landing, flight, landing, and round the free end
    const P1 = [[0, low], [lo, low], [hi, z], [L, z]], layers = [[LAYER.POWDER, TONE.white, 0.06, 0.32, 0.14, 0], [LAYER.POWDER, '#e4e8ea', 1.1, 0.05, 0.1, 0.04]];
    for (const [layer, tint, h, th, u0, u1] of layers) {
      F.M.use(layer, tint);
      for (let i = 1; i < 4; i++) { const [a, za] = P1[i - 1], [b, zb] = P1[i]; slab(F.M, a, za + h, b, zb + h, -u0, -u1, th); }
      F.M.box(...[X(L - u0), X(L - u1)].sort((p, q) => p - q), z + h - th, z + h, -D + 0.1, -u1, 0);
    }
    for (let i = 1; i < 4; i++) { // the bars stay upright on the flight
      const [[p, zp], [q, zq]] = flip ? [P1[i], P1[i - 1]] : [P1[i - 1], P1[i]], g = 0.06, H = 1.06;
      F.T.use(OPEN.BARS, '#d5dadd').quad([X(p), zp + g, -0.07], [X(q), zq + g, -0.07], [X(q), zq + H, -0.07], [X(p), zp + H, -0.07], [[X(p), 0], [X(q), 0], [X(q), H - g], [X(p), H - g]]);
    }
    const side = Face.between(P, F.pt(X(L - 0.07), flip ? 0.1 - D : -0.07), F.pt(X(L - 0.07), flip ? -0.07 : 0.1 - D)); side.T.use(OPEN.BARS, '#d5dadd').rect(0, side.len, z + 0.06, z + 1.06, 0);
  }
}

/** Stacked balconies: below the windows of each storey a white band, before its lower part a box that stands out like a trough; the path steps back round the corner. */
function balconies(P, path, w) {
  const M = P.M, Bz = [LEVEL.first, ...Z], BACKSET = -0.72, HEAD = 1.4; // the wall behind the boxes; how far the head of the windows lies below the floor above
  Bz.forEach((z, i) => {
    const h0 = i ? z + 1.1 : LEVEL.first, h1 = i < Bz.length - 1 ? Bz[i + 1] - HEAD : w.top - 3;
    P.G.use(0, '#93a0a4').roomType(roomAttr(ROOM.OFFICE, 4, S, 6, i + 2)).sweep(path, [[BACKSET - 0.12, h0], [BACKSET - 0.12, h1]]);
    if (i) M.use(LAYER.STUCCO, TONE.white).sweep(path, [[-1, z - HEAD], [0.05, z - HEAD], [0.05, z + 0.24], [BACKSET, z + 0.24], [BACKSET, z + 1.1], [-1, z + 1.1]], { caps: true });
    M.use(LAYER.POWDER, TONE.frame);
    for (const p of along(path, 1.45)) M.at(p[0], p[1], p[2], p[3], 0).box(-0.03, 0.03, h0, h1, BACKSET - 0.12, BACKSET, BACK | TOP | BOTTOM);
    if (!i) M.sweep(path, [[BACKSET - 0.09, h1 - 0.9], [BACKSET - 0.05, h1 - 0.9], [BACKSET - 0.05, h1 - 0.83], [BACKSET - 0.09, h1 - 0.83]]);
  });
  M.use(LAYER.STUCCO, TONE.white).sweep(path, [[-1, w.top - 3], [0.05, w.top - 3], [0.05, w.top - 1.36], [BACKSET, w.top - 1.36], [BACKSET, w.top - 0.1]], { caps: true });
  M.use(LAYER.POWDER, TONE.slab).sweep(path, [[BACKSET + 0.05, w.top - 0.1], [BACKSET + 0.05, w.top], [BACKSET - 0.48, w.top], [BACKSET - 0.48, w.top - 0.1]], { caps: true });
  M.use(LAYER.STUCCO, '#dfe2e2').sweep(path, [[BACKSET - 0.46, w.top - 0.05], [BACKSET - 0.46, w.roof - 0.1]]);
  for (let i = 1; i < path.length - 1; i++) { // white posts at the corners
    const [a, p, b] = [path[i - 1], path[i], path[i + 1]], u = Math.hypot(p[0] - a[0], p[1] - a[1]), v = Math.hypot(b[0] - p[0], b[1] - p[1]), nx = (p[1] - a[1]) / u + (b[1] - p[1]) / v, ny = -(p[0] - a[0]) / u - (b[0] - p[0]) / v, k = 0.7 / Math.max(0.6, Math.hypot(nx, ny) ** 2 / 2);
    M.use(LAYER.POWDER, TONE.white).cyl(p[0] - nx * k, p[1] - ny * k, LEVEL.first, w.top - 3, 0.08, 0.08, 8, { top: false });
  }
}
