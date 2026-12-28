// The garden between the wings: lawns and beds in the pale paving, the water channel with its planted footbridges,
// timber benches along the water, white mushroom canopies, the small round amphitheatre. Traced: data/core-plan.js.
import * as THREE from 'three';
import { Face, LAYER, TONE, ROOM, BACK, TOP, BOTTOM, along, hedge } from '../build/facade.js';
import { spline, ellipse, shift, scatter } from '../build/shape.js';
import { waterMaterial } from '../materials/water.js';
import { ccw } from './campus.js';
import { pointInRing } from '../geo-utils.js';
import { lawn, seating } from './hub.js';
import { buildForecourt } from './forecourt.js';
import * as PLAN from '../data/core-plan.js';
import { GROUND } from './tones.js';

const WL = PLAN.LEVEL.water, GREEN = '#6b7f43', WHITE = '#f1f2f1', TIMBER = '#6a5650';
let traced = null;
/** Edge of the water with the shelves beside the deep channel, and the shelves themselves (deep edge, land edge). */
function channel() {
  if (traced) return traced;
  let ring = ccw(spline(PLAN.CHANNEL, { closed: true, step: 1, straight: 9 })); const shelves = [];
  for (const line of PLAN.SHELVES) {
    const near = (p) => ring.reduce((m, q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1], n = ring.length;
    let i = near(line[0]), j = near(line[line.length - 1]), land = line.slice(1, -1); if ((j - i + n) % n > n / 2) { [i, j] = [j, i]; land = land.slice().reverse(); }
    const deep = [], rest = []; for (let k = i; ; k = (k + 1) % n) { deep.push(ring[k]); if (k === j) break; } for (let k = j; ; k = (k + 1) % n) { rest.push(ring[k]); if (k === i) break; }
    shelves.push({ deep, land }); ring = [...rest, ...land];
  }
  return (traced = { ring, shelves });
}
export const channelRing = () => channel().ring;

/** Area where the hand-traced plan replaces the lawns of the automatic classification. */
export const GARDEN = [[-90, -52], [-109.6, -60], [-109.6, -85], [-92, -98], [-62, -103], [-30, -104], [-19, -106.5], [-8, -107], [-2, -100.5], [-8, -95], [12, -68], [30, -60], [44, -30], [58, -8], [64, 22], [60, 50], [90, 62], [98, 80], [84, 100], [62, 122], [20, 134], [-6, 116], [-18, 96], [-36, 70], [-62, 44], [-76, 16], [-84, -20]];

export function buildGarden(C) {
  const P = C.part('', 'garden'), M = P.M;
  P.group = 'ground';
  const ring = channelRing();

  // ---- water with a granite coping and dark walls
  const W = new THREE.ShapeGeometry(new THREE.Shape(ring.map((p) => new THREE.Vector2(p[0], p[1]))));
  W.rotateX(-Math.PI / 2); W.translate(0, WL, 0);
  const water = new THREE.Mesh(W, waterMaterial({ color: '#4a513f', deep: '#2d352c', ripple: 1.5, scale: 2 }));
  water.receiveShadow = true; water.matrixAutoUpdate = false;
  C.groups.water.add(water);
  if (C.featureByKey.has('CANAL')) { C.register('CANAL', water); C.addFootprint('CANAL', ring); C.pickGeometry('CANAL', W); C.anchors.set('CANAL', { x: -53, y: -62, h: 3 }); }
  M.use(LAYER.CONCRETE, '#d3d3cf').sweep(ring, [[0.42, -0.05], [0.42, 0.08], [0, 0.08]], { closed: true });
  M.use(LAYER.STONE, '#7d8079').sweep(ring, [[0, 0.08], [0, WL - 0.3]], { closed: true });
  C.addBlocker(ring, 0, C.walkBlockers, [], { top: 0.5 });
  C.channel = ring;
  for (const [from, to] of [[[-44.5, -51.4], [-6.3, 10.8]], [[-15.9, 13.8], [-54, -45]]]) C.shine.line(shift(pick(ring, from, to), -0.05).map(([x, y]) => [x, y, -0.16]), () => [0, 0, 1], 0.09, '#ffc872', 1.7); // under the hub a golden line follows both banks

  // broad coping of the pool and of the basin, frames level with the water
  for (const l of PLAN.COPINGS) M.use(LAYER.CONCRETE, '#d9d8d2').sweep(l, [[0.95, -0.05], [0.95, 0.085], [0, 0.085]], {});
  const basin = pick(ring, [55.6, 107.5], [47.3, 112.9]), rim = shift(basin, 1.05);
  M.sweep(basin, [[1.05, -0.05], [1.05, 0.085], [0, 0.085]], {});
  for (const { deep, land } of channel().shelves) { // olive gravel close under the surface, its edge towards the deep water dark
    M.use(LAYER.GLOSS, '#6f6b4b').cap(ccw([...deep, ...land.slice().reverse()]), [], WL + 0.012).use(LAYER.POWDER, '#3b4034').sweep(deep, [[0.06, WL + 0.02], [-0.06, WL + 0.02]], {});
  }
  for (const b of PLAN.WATER_BEDS) {
    const r = ccw(b);
    M.use(LAYER.GLOSS, '#3c4c33').cap(r, [], WL + 0.012).use(LAYER.POWDER, '#a9c0b1').sweep(r, [[0.07, WL - 0.1], [0.07, WL + 0.05], [-0.07, WL + 0.05], [-0.07, WL - 0.1]], { closed: true });
  }

  // ---- lawns
  for (const l of PLAN.LAWNS) lawn(M, spline(l, { closed: true, step: 1.2, straight: 14 }), -0.02, { tone: GREEN, kerb: 0.14, rise: 0.1, edge: '#e2e2dd' });
  const beds = [];
  for (const [l, dense] of PLAN.BEDS) {
    const r = ccw(spline(l, { closed: true, step: 1, straight: 14 }));
    lawn(M, r, -0.02, { tone: dense < 2 ? '#56663a' : '#68763f', kerb: 0.07, rise: 0.1, edge: '#6f7271' }); beds.push(r);
    if (dense) for (const [x, y] of scatter(r, dense, () => M.rand(), { gap: 0.7, margin: 0.3 })) C.tufts.push([x, y, 0.06, 0.3 + 0.4 * M.rand(), M.rand() < 0.35 ? 3 : 0]);
  }
  for (const [l, w, h, tint, closed] of PLAN.RIMS) M.use(LAYER.TIMBER, tint).sweep(spline(l, { closed: !!closed, step: 0.8 }), [[w / 2, -0.05], [w / 2, h], [-w / 2, h], [-w / 2, 0.02]], closed ? { closed: true } : { caps: true });
  { // rusty planter, the grass in it on a low mound
    const { ring: l, top, grass: [x, y, r] } = PLAN.PLANTER, o = ccw(spline(l, { closed: true, step: 0.6 })), g = ellipse(x, y, r, r * 0.8, 0, 26);
    M.use(LAYER.STUCCO, '#4f2f2a').sweep(o, [[0, -0.05], [-0.06, top - 0.5], [-0.2, top - 0.12], [-0.42, top]], { closed: true, smooth: true }).cap(shift(o, -0.42, { closed: true }), [g.slice().reverse()], top).use(LAYER.GRASS, '#6c7c3e').cap(g, [], top + 0.05);
    for (const [px, py] of scatter(g, 0.5, () => M.rand(), { gap: 0.4, margin: 0.1 })) C.tufts.push([px, py, top, 0.45 + 0.4 * M.rand(), M.rand() < 0.3 ? 3 : 0]);
    C.addBlocker(o, 0.1, C.walkBlockers, [], { top });
  }
  for (const [x, y, r, h] of PLAN.PEBBLES) { M.use(LAYER.BRUSHED, '#dfe3e6'); for (let i = 0; i < 14; i++) { const a = -1.1 + (i * 2.67) / 14, b = a + 2.67 / 14; M.cyl(x, y, (h / 1.9) * (0.9 + Math.sin(a)), (h / 1.9) * (0.9 + Math.sin(b)), r * Math.cos(a), Math.max(0.01, r * Math.cos(b)), 22, { top: i === 13 }); } }
  for (const [x, y, h, r] of PLAN.PALMS) C.deckTrees.push([x, y, h, r, 'date', null, null]);
  for (const [x, y, h, r, kind] of PLAN.TREES) C.deckTrees.push([x, y, h, r, kind, null, null]);
  // low ground cover beside the water, bed round the northern basin
  for (const [tint, l] of PLAN.COVERS) {
    const r = ccw(l), t = new THREE.Color(tint);
    lawn(M, r, -0.02, { tone: tint, kerb: 0.1, rise: 0.12, edge: '#d9d8d2' });
    for (const [x, y] of scatter(r, 0.55, () => M.rand(), { gap: 0.5, margin: 0.2 })) C.tufts.push([x, y, 0.06, 0.2 + 0.14 * M.rand(), M.rand() < 0.3 ? 3 : 2, false, 0.16 + 0.16 * M.rand(), t]);
  }
  lawn(M, [...rim, ...PLAN.BASIN_BED], -0.02, { tone: '#696d47', kerb: 0 });
  { const [l, w, h] = PLAN.CHANNEL_HEDGE; hedge(C, P, l, 0, h, -w / 2, w / 2, { tufts: 0.5, size: 0.34, color: '#4c6128' }); }
  for (const r of [PLAN.PALE_WALK, ...PLAN.TERRACES]) M.use(LAYER.SLABS, '#dcd9d3').cap(ccw(r), [], 0.012, { ang: 0.8 });
  for (const [l, w, h] of PLAN.SEAT_WALLS) M.use(LAYER.CONCRETE, '#d9d7d2').sweep(spline(l, { step: 0.8 }), [[w / 2, -0.05], [w / 2, h], [-w / 2, h], [-w / 2, -0.05]], { caps: true });
  for (const l of PLAN.RED_SEATS) M.use(LAYER.GLOSS, '#c5414b').sweep(spline(l, { step: 0.4 }), [[0.2, 0.36], [0.2, 0.46], [-0.2, 0.46], [-0.2, 0.36], [0.2, 0.36]], { caps: true }).use(LAYER.GLOSS, '#a8353f').sweep(spline(l, { step: 0.4 }), [[0.1, 0], [0.1, 0.36], [-0.1, 0.36], [-0.1, 0]], { caps: true });
  { const [x, y, l, w, deg] = PLAN.RAFT, a = (deg * Math.PI) / 180, F = M.at(x, y, Math.cos(a), Math.sin(a), WL); F.use(LAYER.STUCCO, '#8c4b43').box(-l / 2, l / 2, -0.2, 0.42, -w / 2, w / 2, BOTTOM).use(LAYER.POWDER, '#e3dedb').box(-l / 2, l / 2, 0.42, 0.44, -0.06, 0.06, BOTTOM); }
  for (const [x, y] of scatter(PLAN.REEDS, 1.7, () => M.rand(), { gap: 0.4 })) C.tufts.push([x, y, 0.06, 0.5 + 0.35 * M.rand(), 3, false, 0.7 + 0.6 * M.rand(), new THREE.Color(M.rand() < 0.5 ? '#7f9467' : '#6b8653')]);
  for (const s of PLAN.SETTS) M.use(LAYER.SETTS, '#6a6a6b').cap(ccw(spline(s, { closed: true, step: 1, straight: 14 })), [], 0.0);
  for (const t of PLAN.TIMBER_PATHS) {
    const r = ccw(t), a = Math.atan2(t[t[0][1] > t[3][1] ? 2 : 3][1] - t[0][1], t[2][0] - t[0][0]);
    M.use(LAYER.TIMBER, '#8a7570').cap(r, [], 0.12, { ang: a + Math.PI / 2 }).sweep(r, [[0, -0.02], [0, 0.12]], { closed: true });
  }

  // ---- small amphitheatre: granite oval, timber steps round its north-western half
  const [gx, gy, ga, gb, gr] = PLAN.ROUND_STAGE, arc = (k, q, n, a = 9, b = 189) => ellipse(gx, gy, ga * k, gb * q, gr, n, a, b);
  M.use(LAYER.SETTS, '#747475').cap(ellipse(gx, gy, ga, gb, gr, 56), [], 0.012);
  M.use(LAYER.TIMBER, '#8a7570').cap(arc(0.62, 0.55, 40, 7, 191), [], 0.03, { ang: 0.48 });
  seating(C, P, { front: arc(0.62, 0.55, 20), back: arc(1, 1, 20), top: 1.15 }, 0, { rows: 3, reach: 0.62, tone: '#6d5a55', n: 24, guard: false });

  // ---- footbridges with planted edges
  for (const [ax, ay, bx, by, w, left, right] of PLAN.FOOTBRIDGES) {
    const F = Face.between(P, [ax, ay], [bx, by]), L = F.len, h = w / 2;
    F.M.use(LAYER.STREWN, GROUND.court).box(-0.4, L + 0.4, -0.42, 0.09, -h, h, BOTTOM);
    F.M.use(LAYER.POWDER, WHITE).box(...right, -0.45, 0.08, h, h + 0.08, BACK).box(...left, -0.45, 0.08, -h - 0.08, -h, 0);
    for (const t of [-h + 0.22, h - 0.22]) {
      const [a, b] = t < 0 ? left : right;
      F.M.use(LAYER.POWDER, '#8f948e').box(a, b, 0.08, 0.27, t - 0.14, t + 0.14, BOTTOM);
      F.M.use(LAYER.SHRUB, '#5d6b2f').box(a + 0.06, b - 0.06, 0.27, 0.36, t - 0.1, t + 0.1, BOTTOM);
      for (let s = a + 0.3; s < b; s += 0.52) { const q = F.pt(s, t); C.tufts.push([q[0], q[1], 0.29, 0.2 + 0.08 * M.rand(), 2]); }
    }
    C.bridgesOver = [...(C.bridgesOver || []), ccw([F.pt(-0.6, h), F.pt(L + 0.6, h), F.pt(L + 0.6, -h), F.pt(-0.6, -h)])];
  }

  // ---- timber benches in two steps along the water
  for (const [l, w, h, plain] of PLAN.BENCHES) {
    const path = spline(l, { step: 1.4, straight: 30 });
    M.use(LAYER.TIMBER, TIMBER).sweep(path, [[w / 2, 0], [w / 2, h], [-w / 2, h], [-w / 2, 0]], { caps: true });
    if (!plain) M.use(LAYER.TIMBER, '#7b655d').sweep(shift(path, -w * 0.28), [[w * 0.2, h], [w * 0.2, h + 0.3], [-w * 0.2, h + 0.3], [-w * 0.2, h]], { caps: true });
  }

  // ---- white canopies
  for (const [i, m] of PLAN.MUSHROOMS.entries()) mushroom(C, P, m, i);
  for (const [ax, ay, bx, by, w] of PLAN.BARS) { const F = Face.between(P, [ax, ay], [bx, by]); for (let k = 0.05; k < F.len - 0.2; k += 0.43) F.M.use(LAYER.STONE, '#dcdcd6').box(k, k + 0.25, 0, 0.15, -w / 2, w / 2, BOTTOM); }
  { // ring canopy
    const [x, y, r1, r0] = PLAN.RING_BENCH, m = (r1 + r0) / 2, w = (r1 - r0) / 2;
    M.use(LAYER.POWDER, WHITE).sweep(ellipse(x, y, m, m, 0, 44), [[w - 0.1, 3.26], [w, 3.32], [w, 3.42], [w - 0.06, 3.46], [-w + 0.06, 3.46], [-w, 3.42], [-w, 3.32], [-w + 0.1, 3.26], [w - 0.1, 3.26]], { closed: true, smooth: true });
    for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2 + 0.3; M.use(LAYER.POWDER, WHITE).cyl(x + Math.cos(a) * m, y + Math.sin(a) * m, 0, 3.3, 0.06, 0.06, 10, { top: false }); }
    M.use(LAYER.POWDER, WHITE).sweep(ellipse(x, y, m, m, 0, 40, 20, 300), [[0.24, 0.4], [0.24, 0.46], [-0.24, 0.46], [-0.24, 0.4], [0.24, 0.4]], { smooth: true, caps: true });
    for (let k = 0; k < 9; k++) { const a = ((20 + k * 35) * Math.PI) / 180; M.cyl(x + Math.cos(a) * m, y + Math.sin(a) * m, 0, 0.42, 0.05, 0.05, 8, { top: false }); }
  }
  // roof lights of the basement: white collars with a glass box
  for (const [x, y, r] of PLAN.SKYLIGHTS) {
    M.use(LAYER.POWDER, WHITE).sweep(ellipse(x, y, r, r, 0, 36), [[0.12, 0], [0.12, 1.05], [-0.14, 1.05], [-0.14, 0]], { closed: true, smooth: true });
    M.use(LAYER.GRAVEL, '#6d6e6c').cap(ellipse(x, y, r - 0.1, r - 0.1, 0, 30), [], 0.3);
    M.at(x, y, 0.9, 0.44, 0).use(LAYER.SKYLIGHT, '#c9dada').box(-r * 0.42, r * 0.42, 0.3, 1.35, -r * 0.3, r * 0.3, BOTTOM);
    C.addBlocker(ellipse(x, y, r, r, 0, 12), 0, C.walkBlockers, [], { top: 1.1 });
  }

  // ---- planted beds in front of the garden ends of the wings
  for (const w of Object.values(C.wings || {})) for (const q of w.beds) {
    const r = Array.isArray(q[0]) ? ccw(q.map(([s, t]) => w.pt(s, t))) : w.rect(...q);
    if (r.some((p) => pointInRing(p[0], p[1], ring))) continue;
    lawn(M, r, -0.02, { tone: '#5e6e3a', kerb: 0.07, rise: 0.1, edge: '#6f7271' });
    for (const [x, y] of scatter(r, 1.5, () => M.rand(), { gap: 0.8 })) C.tufts.push([x, y, 0.08, 0.38 + 0.4 * M.rand(), M.rand() < 0.35 ? 3 : 0]);
  }
  buildForecourt(C, P);
  for (const line of PLAN.PURPLE) for (const p of along(line, 0.36)) for (const t of [-0.17, 0.17]) C.tufts.push([p[0] + p[3] * t + 0.1 * (M.rand() - 0.5), p[1] - p[2] * t, 0.05, 0.27 + 0.08 * M.rand(), 2, false, 0.3 + 0.12 * M.rand(), new THREE.Color('#6e2058')]);
}

/** White elliptical roof on slim posts, some with a kiosk underneath. */
function mushroom(C, P, [x, y, a, b, rot, h], i) {
  const M = P.M, e = ellipse(x, y, a, b, rot, 44);
  M.use(LAYER.POWDER, WHITE).sweep(e, [[-0.9, h - 0.26], [-0.2, h - 0.2], [0, h - 0.1], [0, h], [-0.25, h + 0.07]], { closed: true, smooth: true });
  M.use(LAYER.POWDER, '#f7f7f5').cap(shift(e, -0.25, { closed: true }), [], h + 0.07);
  M.use(LAYER.POWDER, '#e4e6e5').cap(shift(e, -0.9, { closed: true }), [], h - 0.26, { up: false });
  const r = (rot * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), at = (u, v) => [x + u * a * c - v * b * s, y + u * a * s + v * b * c];
  for (const [u, v] of [[0.62, 0.32], [0.62, -0.32], [-0.62, 0.32], [-0.62, -0.32], [0, 0.66], [0, -0.66]]) { const [px, py] = at(u, v); M.use(LAYER.POWDER, WHITE).cyl(px, py, 0, h - 0.2, 0.075, 0.075, 12, { top: false }); }
  const f = new Face(P, x, y, c, s);
  if (i !== 4 && i !== 5) M.use(LAYER.PAVERS, '#c4c2bc').cap(ellipse(x, y, a + 0.3, b + 0.3, rot, 36), [], 0.11); // two stand in the grass
  if (i % 3 !== 1) { f.M.use(LAYER.PANEL, WHITE).box(-a * 0.36, a * 0.28, 0, 2.7, -0.75, 0.75, BOTTOM); f.G.use(0, TONE.glass).roomType([40, 60, 40, ROOM.SHOP]).rect(-a * 0.3, a * 0.22, 0.9, 2.3, 0.77); }
  f.M.use(LAYER.TIMBER, TIMBER).box(-a * 0.5, a * 0.5, 0.38, 0.46, -b * 0.62, -b * 0.62 + 0.45, 0).box(-a * 0.42, -a * 0.42 + 0.1, 0, 0.38, -b * 0.6, -b * 0.6 + 0.4, BOTTOM | TOP).box(a * 0.42 - 0.1, a * 0.42, 0, 0.38, -b * 0.6, -b * 0.6 + 0.4, BOTTOM | TOP);
  C.lampSpots.push({ x, y, h: h - 0.4, r: 7, color: '#ffe3bd', power: 0.9 });
  C.solid('', e, h - 0.3, h, { pick: false, walk: false });
}

/** Stretch of the channel's edge between the points nearest to a and b, in ring order. */
function pick(ring, a, b) {
  const near = (p) => ring.reduce((m, q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1];
  let i = near(a), j = near(b);
  const n = ring.length, fwd = (j - i + n) % n;
  if (fwd > n / 2) [i, j] = [j, i];
  const out = [];
  for (let k = i; ; k = (k + 1) % n) { out.push(ring[k]); if (k === j) break; }
  return out;
}
