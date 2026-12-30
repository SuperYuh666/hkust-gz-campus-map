// The park in the bend of the river north of the staff houses: pale blue play area between curling white walls, a white
// court under a C-shaped canopy, a timber deck at the water with curved steps, shrubs and trees. Plan: data/bend-plan.js.
// The blue paths are drawn by site.js, land and bank by ground.js and water.js (the cut for the deck: terrace.js).
import * as THREE from 'three';
import { LAYER, BOTTOM, TOP, along, railing } from '../build/facade.js';
import { spline, ellipse, shift, blend, resample, scatter, fbm, pathLength } from '../build/shape.js';
import { bbox, offsetRing, pointInRing } from '../geo-utils.js';
import { ccw, cw } from './campus.js';
import { H } from './ground.js';
import { shrubs, boulder } from './site.js';
import { BUSH } from './east.js';
import { FOOT, HEAD, RIM, TERRACE, front, tread, terraceFloor } from './terrace.js';
import * as B from '../data/bend-plan.js';

const D2R = Math.PI / 180, WHITE = '#efeeea', LEAF = ['#5f7a34', '#476329', '#7d9142', '#c6cb8a', '#5e2c2b'].map((c) => new THREE.Color(c));
const TONES = { ...BUSH, blue: new THREE.Color('#77897f') };
const round = (pts, step = 0.5) => spline(ccw(pts), { closed: true, step, straight: 1e9 });

export function buildBend(C) {
  const P = C.part('', 'bend'), M = P.M, r = () => M.rand();
  P.group = 'ground';
  for (const ring of [B.ZONE, B.FAR_BANK.zone]) { const b = bbox(ring); C.noTrees.insertBox(b.minX, b.minY, b.maxX, b.maxY, { ring: ccw(ring) }); }
  play(C, M);
  court(C, M);
  terrace(C, P);
  walls(C, M);
  planting(C, M, r);
  C.flush(P);
  canopy(C);
}

/** Solid along a line of [x, y, h, w]: crown at height h with softened edges, w wide; closed at both ends unless it is a ring. */
function loft(M, line, foot = -0.05, ring = false) {
  const n = line.length, rows = line.map(([x, y, h, w], i) => {
    const a = line[ring ? (i + n - 1) % n : Math.max(0, i - 1)], b = line[ring ? (i + 1) % n : Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, e = Math.min(0.05, w * 0.2);
    return [[w / 2, foot], [w / 2, h - e], [w / 2 - e, h], [e - w / 2, h], [-w / 2, h - e], [-w / 2, foot]].map(([t, z]) => [x + nx * t, y + ny * t, z]);
  });
  if (ring) rows.push(rows[0]);
  for (let k = 1; k < 6; k++) M.grid(rows.length - 1, 1, (u, v) => rows[Math.round(u * (rows.length - 1))][v ? k : k - 1]);
  if (ring) return M;
  M.at(0, 0, 1, 0, 0);
  const v = (p) => [p[0], p[2], -p[1]], [s, e] = [rows[0].map(v), rows[n - 1].map(v)];
  return M.quad(s[0], s[1], s[4], s[5]).quad(s[1], s[2], s[3], s[4]).quad(e[5], e[4], e[1], e[0]).quad(e[4], e[3], e[2], e[1]);
}

/** Play area: rubber in two blues and brown between pale kerbs, planted patches in it, the ring seats in its middle. */
function play(C, M) {
  const { PLAY } = B, z = H.path + 0.014, ring = round(PLAY.ring), island = round(PLAY.island), brown = round(PLAY.brown), beds = PLAY.beds.map((q) => round(q, 0.35));
  const kerb = (q, w = 0.1, h = z + 0.012) => M.use(LAYER.CONCRETE, '#e2e4e2').sweep(q, [[w, H.base], [w, h], [0, h], [0, H.base]], { closed: true, smooth: true });
  M.use(LAYER.RUBBER, '#648dae').cap(ring, [cw(island), ...beds.map(cw)], z); kerb(ring);
  M.use(LAYER.GRASS, '#5d7440').cap(island, [cw(brown)], z + 0.02).use(LAYER.RUBBER, '#6a5854').cap(brown, [], z + 0.006); kerb(offsetRing(island, -0.1)); kerb(offsetRing(brown, -0.06), 0.06, z + 0.03);
  for (const q of beds) { M.use(LAYER.GRASS, '#5d7440').cap(q, [], z + 0.03); kerb(offsetRing(q, -0.1), 0.1, z + 0.06); }
  C.paved.push({ ring, holes: [island, ...beds] });
  const [x, y, R] = B.TREE_SEAT; // seat round the tree: a ring of white, soil and low plants inside
  M.use(LAYER.GRC, WHITE); loft(M, ellipse(x, y, R - 0.2, R - 0.2, 0, 40).map((p) => [...p, 0.42, 0.42]), -0.05, true);
  M.use(LAYER.SOIL, '#6a5445').cap(ellipse(x, y, R - 0.38, R - 0.38, 0, 28), [], 0.3);
  C.addBlocker(ellipse(x, y, R, R, 0, 20), 0, C.walkBlockers, [], { top: 0.42 });
}

/** The low walls to sit on, the ribbed walls round the play area. */
function walls(C, M) {
  const bar = (l, w) => C.addBlocker([...shift(l, w), ...shift(l, -w).reverse()], 0, C.walkBlockers, [], { top: Math.max(...l.map((p) => p[2])) });
  M.use(LAYER.GRC, WHITE);
  for (const [w, h, pts] of B.SEATS) { const l = spline(pts, { step: 0.4, straight: 1e9 }).map(([x, y, k]) => [x, y, h * (0.72 + 0.28 * k), w * k]); loft(M, l); bar(l, w / 2); }
  { const l = round(B.PEBBLE); loft(M, l.map((p) => [...p, 0.38, 0.5]), -0.05, true); C.addBlocker(offsetRing(l, 0.25), 0, C.walkBlockers, [cw(offsetRing(l, -0.25))], { top: 0.38 }); }
  B.WALLS.forEach(([w, pts], i) => {
    const l = spline(pts, { step: 0.5, straight: 1e9 });
    if (!i) { // solid, rising from a seat to more than a man's height; ribs where it is high enough
      M.use(LAYER.GRC, WHITE); loft(M, l.map((p) => [p[0], p[1], p[2], w]));
      M.use(LAYER.POWDER, '#e3e3de'); for (const p of along(l, 0.36)) if (p[5] > 0.75) M.at(p[0], p[1], p[2], p[3], 0).box(-0.035, 0.035, 0.08, p[5] - 0.1, w / 2 - 0.01, w / 2 + 0.11, BOTTOM);
    } else { // upright slabs side by side with a gap between them, held by a rail at head and foot
      for (const p of along(l, 0.46, { inset: 0.1 })) M.use(LAYER.GRC, '#eae9e4').at(p[0], p[1], p[2], p[3], 0).box(-0.14, 0.14, 0.12, p[5] - 0.1, -w / 2, w / 2, BOTTOM);
      const flat = l.map((p) => [p[0], p[1]]), top = l[0][2];
      M.use(LAYER.GRC, WHITE).sweep(flat, [[w / 2 + 0.02, top - 0.12], [w / 2 + 0.02, top], [-w / 2 - 0.02, top], [-w / 2 - 0.02, top - 0.12], [w / 2 + 0.02, top - 0.12]], { smooth: true, caps: true }).sweep(flat, [[w / 2 + 0.05, -0.05], [w / 2 + 0.05, 0.14], [-w / 2 - 0.05, 0.14], [-w / 2 - 0.05, -0.05]], { smooth: true, caps: true });
    }
    bar(l, w / 2);
    C.occluder.sweep(l.map((p) => [p[0], p[1]]), [[0, 0], [0, 1.6]]);
  });
  for (const o of B.SLABS) { const q = round(o, 0.3); M.use(LAYER.GRC, '#e6e4de').cap(q, [], 0.05).sweep(q, [[0.02, H.base], [0.02, 0.04], [0, 0.05]], { closed: true, smooth: true }); }
  for (const [x, y, l, d, deg] of B.STONES) M.use(LAYER.STONE, '#d9d7d0', 0.06).at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), 0).box(-l / 2, l / 2, -0.05, 0.05, -d / 2, d / 2, BOTTOM);
  for (const [x, y, size] of B.ROCKS) { const a = 6.28 * M.rand(); boulder(M.use(LAYER.STUCCO, '#cfcec4', 0.06).at(x, y, Math.cos(a), Math.sin(a), 0), size * 0.6, size * 0.48, size * 0.5); }
}

/** Parts of a straight line that lie inside an outline with holes. */
function inside(p, u, rings, reach = 40) {
  const at = [];
  for (const q of rings) q.forEach(([ax, ay], i) => {
    const [bx, by] = q[(i + 1) % q.length], a = (ax - p[0]) * u[1] - (ay - p[1]) * u[0], b = (bx - p[0]) * u[1] - (by - p[1]) * u[0];
    if (a > 0 === b > 0) return;
    const f = a / (a - b); at.push((ax + (bx - ax) * f - p[0]) * u[0] + (ay + (by - ay) * f - p[1]) * u[1]);
  });
  at.sort((a, b) => a - b);
  const out = []; for (let i = 0; i + 1 < at.length; i += 2) if (at[i + 1] - at[i] > 0.05 && Math.abs(at[i]) < reach) out.push([at[i], at[i + 1]]);
  return out;
}

/** White court: lozenge slabs with grey joints, an island of plants with a white seat round it. */
function court(C, M) {
  const z = H.path + 0.02, ring = round(B.COURT.ring), island = round(B.COURT.island), seat = offsetRing(island, 0.02), hole = cw(island);
  M.use(LAYER.STUCCO, '#e6e4de').cap(ring, [hole], z).use(LAYER.CONCRETE, '#d9d8d3').sweep(ring, [[0.12, H.base], [0.12, z + 0.004], [0, z + 0.004]], { closed: true, smooth: true });
  M.use(LAYER.MARK, '#a7a7a3');
  const c = [272, 379];
  for (const deg of [-14, 54]) {
    const u = [Math.cos(deg * D2R), Math.sin(deg * D2R)], n = [-u[1], u[0]];
    for (let k = -22; k <= 22; k++) { const p = [c[0] + n[0] * k * 0.74, c[1] + n[1] * k * 0.74]; for (const [a, b] of inside(p, u, [ring, seat])) M.at(p[0], p[1], u[0], u[1], 0).quad([a, z + 0.006, 0.045], [b, z + 0.006, 0.045], [b, z + 0.006, -0.045], [a, z + 0.006, -0.045]); }
  }
  M.use(LAYER.SOIL, '#6a5445').cap(island, [], 0.2);
  M.use(LAYER.GRC, WHITE); loft(M, seat.map((p) => [...p, 0.42, 0.46]), -0.05, true);
  C.addBlocker(offsetRing(island, 0.25), 0, C.walkBlockers, [], { top: 0.42 });
  C.paved.push({ ring, holes: [island] });
}

/** Canopy of the court: white C with soft edges on slim posts, closed towards the road and the east by upright panels. */
function canopy(C) {
  const P = C.part('', 'bend-roof'), M = P.M, { top, panel, screen } = B.CANOPY, low = top - 0.3, line = (l) => spline(l, { step: 0.5, straight: 1e9 }), out = line(B.CANOPY.outer), inn = line(B.CANOPY.inner), ring = ccw([...out, ...inn]);
  const inset = offsetRing(ring, -0.09);
  M.use(LAYER.GRC, '#f1f0ec').cap(inset, [], top).cap(inset, [], low, { up: false }).sweep(ring, [[-0.09, low], [-0.02, low + 0.05], [0, low + 0.12], [0, top - 0.12], [-0.02, top - 0.05], [-0.09, top]], { closed: true, smooth: true });
  C.solid('', ring, low, top, { pick: false, walk: false });
  M.use(LAYER.POWDER, '#e9eae8'); for (const p of along(shift(inn, 0.3), 2.6, { inset: 0.35 })) M.cyl(p[0], p[1], 0, low, 0.06, 0.06, 10, { top: false });
  const wall = shift(out, -0.32), L = pathLength(wall), run = along(wall, 0.62).filter((p) => p[4] > L * screen[0] && p[4] < L * screen[1] - 0.2);
  for (const p of run) M.use(LAYER.GRC, '#e7e6e1').at(p[0], p[1], p[2], p[3], 0).box(-0.25, 0.25, 0.1, low + 0.02, -0.03, 0.03, TOP | BOTTOM);
  M.use(LAYER.POWDER, '#d5d6d3'); for (const h of [0.1, 2.5]) M.sweep(run.map((p) => [p[0], p[1]]), [[-0.03, h - 0.04], [-0.03, h + 0.04], [-0.08, h + 0.04], [-0.08, h - 0.04], [-0.03, h - 0.04]], { smooth: true, caps: true });
  C.addBlocker([...shift(run, 0.12), ...shift(run, -0.12).reverse()], 0, C.walkBlockers, [], { top: low });
  const [x, y, l, d, deg] = panel, F = M.at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), 0);
  for (const s of [-1, 1]) { const m = (s * l) / 4; F.use(LAYER.POWDER, '#9aa0a3').box(m - l / 4 + 0.02, m + l / 4 - 0.02, top, top + 0.05, -d / 2, d / 2, BOTTOM).use(LAYER.GLOSS, '#26324a'); for (let i = 0; i < 3; i++) F.box(m - l / 4 + 0.05 + (i * (l / 2 - 0.08)) / 3, m - l / 4 + 0.02 + ((i + 1) * (l / 2 - 0.08)) / 3, top + 0.05, top + 0.062, -d / 2 + 0.04, d / 2 - 0.04, BOTTOM); }
  C.flush(P);
}

/** Deck at the water with its rail, the curved steps up to the path, planted strips at their ends, two trees in square pits. */
function terrace(C, P) {
  const M = P.M, low = B.DECK.level, n = FOOT.length - 1, S = B.DECK.steps, outer = RIM, at = (l, h) => l.map((p) => [...p, h]);
  const face = (a, b) => M.grid(a.length - 1, 1, (u, v) => (v ? b : a)[Math.round(u * (a.length - 1))]); // seen from the side where a → b turns left of the line
  M.use(LAYER.TIMBER, '#80695e'); face(at(FOOT, low), at(resample(outer, n), low)); // planks along the curve
  M.use(LAYER.CONCRETE, '#d3d1ca').sweep([FOOT[0], ...outer, FOOT[n]].reverse(), [[0.06, low - 0.34], [0.06, low + 0.03], [-0.12, low + 0.03], [-0.12, low - 0.01]], { caps: true });
  for (let i = 0; i < S; i++) {
    const h = tread(i), a = front(i), b = front(i + 1), nose = a.map((p, j) => { const q = b[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, f = Math.min(1, 0.42 / l); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; });
    M.use(LAYER.STONE, '#d9d5c9'); face(at(a, h), at(a, h - 0.2)); face(at(nose, h), at(a, h)); // riser and front slab
    const w = [Math.round(n * (0.17 - 0.012 * i)), Math.round(n * (0.9 + 0.01 * i))], part = (l, i0, i1, z) => at(l.slice(i0, i1 + 1), z);
    M.use(LAYER.SLABS, '#bfbab0'); face(part(b, w[0], w[1], h - 0.004), part(nose, w[0], w[1], h - 0.004));
    M.use(LAYER.GRASS, '#66793f'); for (const [i0, i1] of [[0, w[0]], [w[1], n]]) face(part(b, i0, i1, h - 0.015), part(nose, i0, i1, h - 0.015));
    for (const [i0, i1] of [[0, w[0]], [w[1], n]]) for (let j = i0; j <= i1; j++) for (let q = 0; q < 2; q++) { const f = 0.25 + 0.55 * M.rand(), p = nose[j], e = b[j]; C.tufts.push([p[0] + (e[0] - p[0]) * f, p[1] + (e[1] - p[1]) * f, h - 0.05, 0.26 + 0.2 * M.rand(), M.rand() < 0.4 ? 3 : 2, false, 0.2 + 0.2 * M.rand(), M.rand() < 0.3 ? TONES.gold : TONES.green]); }
    M.at(0, 0, 1, 0, 0).use(LAYER.STONE, '#cfcbbf'); // ends of the steps
    const v = (p, z) => [p[0], z, -p[1]]; M.quad(v(b[0], h - 0.4), v(a[0], h - 0.4), v(a[0], h), v(b[0], h)).quad(v(a[n], h - 0.4), v(b[n], h - 0.4), v(b[n], h), v(a[n], h));
  }
  for (const [x, y, deg] of B.DECK.pits) {
    const h = terraceFloor(x, y) + 0.12, a = 0.85, F = M.use(LAYER.STONE, '#d2cec3').at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), 0);
    for (const s of [-1, 1]) F.box(-a, a, h - 0.6, h, s * (a - 0.07) - 0.07, s * (a - 0.07) + 0.07, BOTTOM).box(s * (a - 0.07) - 0.07, s * (a - 0.07) + 0.07, h - 0.6, h, -a + 0.14, a - 0.14, BOTTOM);
    F.use(LAYER.SOIL, '#5f4c3e').box(-a + 0.14, a - 0.14, h - 0.3, h - 0.05, -a + 0.14, a - 0.14, BOTTOM);
    for (let i = 0; i < 12; i++) { const q = 6.28 * M.rand(), d = 0.28 + 0.4 * M.rand(); C.tufts.push([x + d * Math.cos(q), y + d * Math.sin(q), h - 0.08, 0.3 + 0.15 * M.rand(), i % 3 ? 2 : 3, false, 0.3 + 0.12 * M.rand(), TONES.green]); }
    C.addBlocker([[-a, -a], [a, -a], [a, a], [-a, a]].map(([s, t]) => [x + s * Math.cos(deg * D2R) - t * Math.sin(deg * D2R), y + s * Math.sin(deg * D2R) + t * Math.cos(deg * D2R)]), 0, C.walkBlockers, [], { top: 0.3 });
  }
  const rail = [blend(FOOT, HEAD, 0.06)[0], ...outer, FOOT[n]];
  railing(P, rail, low, { height: 1.12, t: 0.03, post: 1.7, fill: 'bars', color: '#e6e6e1' });
  C.addBlocker([...shift(rail, 0.12), ...shift(rail, -0.12).reverse()], 0, C.walkBlockers, [], { top: 0.3 });
  C.decks.push(TERRACE); // one may walk there although it lies below the path
  C.interiors.push({ key: 'terrace', contains: (x, y) => pointInRing(x, y, TERRACE), floorAt: terraceFloor });
}

/** Masses of coloured shrubs, round ones on their own, plants in the beds, a closed band along the water, trees. */
function planting(C, M, r) {
  for (const [kind, h, o] of B.MASSES) shrubs(C, M, o, h, TONES[kind], r, h > 1.5 ? 1.4 : 0.8);
  for (const [x, y, q, kind] of B.BALLS) C.tufts.push([x, y, 0.05, q * 1.05, 2, false, q * (q > 1.5 ? 1.25 : 1.5), TONES[kind]]);
  const bed = (o, z, tones, area, size) => { for (const [x, y] of scatter(o, area, r, { gap: size * 0.8, margin: 0.2 })) C.tufts.push([x, y, z, size * (0.8 + 0.5 * r()), r() < 0.25 ? 3 : 2, false, size * (0.7 + 0.5 * r()), TONES[tones[Math.floor(r() * tones.length)]]]); };
  bed(round(B.COURT.island), 0.16, ['green', 'moss', 'green', 'gold'], 0.22, 0.45);
  B.PLAY.beds.forEach((q, i) => bed(offsetRing(round(q), -0.12), 0, [['green', 'moss', 'green', 'gold'], ['green', 'moss'], ['wine', 'moss', 'green', 'green']][i], 0.3, 0.42));
  { const o = offsetRing(round(B.PLAY.island), -0.3), brown = round(B.PLAY.brown); for (const [x, y] of scatter(o, 0.5, r, { gap: 0.42, holes: [brown], margin: 0.1 })) C.tufts.push([x, y, 0.02, 0.36 + 0.2 * r(), r() < 0.3 ? 3 : 2, false, 0.26 + 0.22 * r(), TONES[fbm(x / 2, y / 2, 2) > 0.55 ? 'wine' : r() < 0.25 ? 'lime' : 'green']]); }
  bed(ellipse(B.TREE_SEAT[0], B.TREE_SEAT[1], 1.05, 1.05, 0, 20), 0.26, ['green', 'moss'], 0.2, 0.32);
  // yellow-green band between the deck and the water, dark hedge along the straight bank further east
  const water = spline(B.EDGE, { step: 0.7, straight: 1e9 }).filter(([x]) => x > 224 && x < 262);
  for (const p of along(water, 0.42)) for (let q = 0; q < 3; q++) { const d = 0.5 + 2.9 * r(), x = p[0] + p[3] * d, y = p[1] - p[2] * d; if (terraceFloor(x, y) !== null || RIM.some((e) => Math.hypot(e[0] - x, e[1] - y) < 0.45)) continue; C.tufts.push([x, y, C.groundAt(x, y) - 0.05, 0.6 + 0.35 * r(), r() < 0.2 ? 0 : 2, false, 0.55 + 0.4 * r(), q ? TONES.lime.clone().lerp(TONES.green, 0.35 + 0.4 * r()) : TONES.green]); }
  for (const p of along(spline(B.EDGE, { step: 0.7, straight: 1e9 }).filter(([x]) => x > 298 && x < 339), 0.5)) for (let q = 0; q < 2; q++) { const d = 0.3 + 1.3 * r(), x = p[0] + p[3] * d, y = p[1] - p[2] * d; C.tufts.push([x, y, C.groundAt(x, y) - 0.1, 0.7 + 0.4 * r(), 2, false, 0.7 + 0.4 * r(), TONES.moss.clone().lerp(TONES.green, 0.5 * r())]); }
  for (const [h, q, area, kind, leaf, ring] of B.FAR_BANK.belts) for (const [x, y] of scatter(ccw(ring), area * 0.45, r, { gap: Math.sqrt(area) * 0.8, margin: 0.3 })) { const k = 0.82 + 0.36 * r(); C.deckTrees.push([x, y, h * k, q * (0.85 + 0.35 * r()), kind, null, LEAF[leaf].clone().lerp(LEAF[0], 0.6 * r())]); }
  for (const [x, y, h, q, kind, leaf] of B.TREES) {
    C.deckTrees.push([x, y, h, q, kind, null, LEAF[leaf]]);
    if (kind !== 'open' || h < 5) continue; // the taller ones are still held by three poles each
    const z = C.groundAt(x, y), a = 6.28 * r(), up = h * 0.27, d = 0.75 + h * 0.075;
    M.use(LAYER.STUCCO, '#a3937a'); for (let i = 0; i < 3; i++) { const c = Math.cos(a + i * 2.094), s = Math.sin(a + i * 2.094); M.tube([[x + c * d, y + s * d, Math.min(z, C.groundAt(x + c * d, y + s * d)) - 0.1], [x - c * 0.06, y - s * 0.06, z + up]], 0.032, 5); }
  }
}
