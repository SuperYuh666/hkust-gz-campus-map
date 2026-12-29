// The garden between the wings: lawns and beds in the pale paving, the water channel with its planted footbridges,
// planted banks and timber steps along the water, white mushroom canopies, the small round amphitheatre. Traced: data/core-plan.js.
import * as THREE from 'three';
import { Face, LAYER, TONE, ROOM, FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM, along, hedge } from '../build/facade.js';
import { spline, ellipse, shift, scatter, resample, pathLength, place, cut, bite } from '../build/shape.js';
import { waterMaterial } from '../materials/water.js';
import { ccw } from './campus.js';
import { pointInRing } from '../geo-utils.js';
import { lawn, seating } from './hub.js';
import { buildCafe } from './cafe.js';
import { buildForecourt } from './forecourt.js';
import { buildLakeside, flushLawn, post, slabRoof, STAIRS } from './lakeside.js';
import * as PLAN from '../data/core-plan.js';
import { GROUND } from './tones.js';

const WL = PLAN.LEVEL.water, GREEN = '#6b7f43', WHITE = '#f1f2f1', TIMBER = '#6a5650', FRESH = new THREE.Color('#7c9444'), DENSE = new THREE.Color('#43582a');
let traced = null;
/** Edge of the paving along the water, the shelves before it (deep edge, land edge), the low banks before it, and the stretches of the edge that carry a coping: all but those of shelves and banks. */
function channel() {
  if (traced) return traced;
  let ring = ccw(spline(PLAN.CHANNEL, { closed: true, step: 1, straight: 9 })); const shelves = [], banks = [], bare = new Set(), coped = [];
  for (const line of PLAN.SHELVES) {
    const near = (p) => ring.reduce((m, q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1], n = ring.length;
    let i = near(line[0]), j = near(line[line.length - 1]), land = line.slice(1, -1); if ((j - i + n) % n > n / 2) { [i, j] = [j, i]; land = land.slice().reverse(); }
    const deep = [], rest = []; for (let k = i; ; k = (k + 1) % n) { deep.push(ring[k]); if (k === j) break; } for (let k = j; ; k = (k + 1) % n) { rest.push(ring[k]); if (k === i) break; }
    shelves.push({ deep, land }); ring = [...rest, ...land]; for (const p of land) bare.add(p);
  }
  for (const { from, parts } of PLAN.BANKS.runs) {
    const near = (p) => ring.reduce((m, q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1], n = ring.length, i = near(from), j = near(parts.at(-1)[1]), edge = [], rest = [], land = [];
    for (let k = i; ; k = (k + 1) % n) { edge.push(ring[k]); if (k === j) break; } for (let k = j; ; k = (k + 1) % n) { rest.push(ring[k]); if (k === i) break; }
    const L = pathLength(edge), at = (s) => cut(edge, Math.min(s, L - 1e-3), L)[0], off = (s, d) => { const a = at(Math.max(0, s - 0.7)), b = at(Math.min(L, s + 0.7)), p = at(s), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + ((b[1] - a[1]) / l) * d, p[1] - ((b[0] - a[0]) / l) * d]; };
    let s0 = 0;
    banks.push(parts.map(([kind, to, back, ...more], m) => {
      const a = s0, b = m < parts.length - 1 ? place(edge, to) : L, N = Math.max(2, Math.round((b - a) / 0.5)), S = Array.from({ length: N + 1 }, (_, k) => a + ((b - a) * k) / N); s0 = b;
      const depth = S.map((_, k) => { const q = (k / N) * (back.length - 1), c = Math.min(back.length - 2, Math.floor(q)); return back[c] + (back[c + 1] - back[c]) * (q - c); }), line = (d) => S.map((s, k) => off(s, typeof d === 'number' ? d : depth[k]));
      const behind = line(), dry = kind === 'bed' ? behind : line(more[0]); behind.forEach((p, k) => { p.wet = dry[k]; });
      land.push(...behind); return { kind, line, more, back: Math.max(...back) };
    }));
    ring = [...rest, ...land]; for (const p of land) bare.add(p);
  }
  for (let k = 0, n = ring.length, s = ring.findIndex((p) => bare.has(p)), run = []; k <= n; k++) { const p = ring[(s + k) % n]; if (!bare.has(p)) run.push(p); else { if (run.length > 1) coped.push(run); run = []; } }
  return (traced = { ring, shelves, banks, coped });
}
export const channelRing = () => channel().ring;
export const STAIR_HOLES = STAIRS.map((f) => f.hole);

/** Area where the hand-traced plan replaces the lawns of the automatic classification. */
export const GARDEN = [[-90, -52], [-109.6, -60], [-109.6, -85], [-92, -98], [-62, -103], [-30, -104], [-19, -106.5], [-8, -107], [-2, -100.5], [-8, -95], [12, -68], [30, -60], [44, -30], [58, -8], [64, 22], [60, 50], [90, 62], [98, 80], [84, 100], [62, 122], [20, 134], [-6, 116], [-18, 96], [-36, 70], [-62, 44], [-76, 16], [-84, -20]];

export function buildGarden(C) {
  const P = C.part('', 'garden'), M = P.M;
  P.group = 'ground';
  const ring = channelRing();

  // ---- water between dark walls, over which a pale coping juts out
  const NOSE = 0.13, W = new THREE.ShapeGeometry(new THREE.Shape(shift(ring, NOSE + 0.02, { closed: true }).map((p) => new THREE.Vector2(p[0], p[1]))));
  W.rotateX(-Math.PI / 2); W.translate(0, WL, 0);
  const water = new THREE.Mesh(W, waterMaterial({ color: '#4a513f', deep: '#2d352c', ripple: 1.5, scale: 2 }));
  water.receiveShadow = true; water.matrixAutoUpdate = false;
  C.groups.water.add(water);
  if (C.featureByKey.has('CANAL')) { C.register('CANAL', water); C.addFootprint('CANAL', ring); C.pickGeometry('CANAL', W); C.anchors.set('CANAL', { x: -53, y: -62, h: 3 }); }
  for (const l of channel().coped) M.use(LAYER.SPRAY, '#d6d6d1').sweep(l, [[0.42, -0.05], [0.42, 0], [0, 0], [0, -NOSE], [NOSE, -NOSE]], {}).use(LAYER.STONE, '#565c5e').sweep(l, [[NOSE, -NOSE], [NOSE, WL - 0.3]], {});
  for (const r of betweenBridges(ring.map((p) => p.wet || p))) C.addBlocker(r, 0, C.walkBlockers, [], { top: 0.5, wet: true }); // the top of the timber steps can be walked on, and so can the footbridges
  C.channel = ring;
  for (const [from, to] of [[[-44.5, -51.4], [-6.3, 10.8]], [[-16.1, 10.8], [-54, -45]]]) C.shine.line(shift(pick(ring, from, to), -0.05).map(([x, y]) => [x, y, -0.16]), () => [0, 0, 1], 0.09, '#ffc872', 1.7); // under the hub a golden line follows both banks

  for (const run of channel().banks) bank(C, M, run, NOSE);
  // broad coping of the basin, frames level with the water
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
  for (const l of PLAN.LAWNS) { const r = spline(l, { closed: true, step: 1.2, straight: 14 }); flushLawn(M, r, GREEN, 0.015, STAIRS.map((f) => f.apron).filter((q) => q.every((p) => pointInRing(...p, r)))); }
  M.use(LAYER.SPRAY, '#e2e3df').sweep(ccw(spline(PLAN.LAWNS[0], { closed: true, step: 1.2 })), [[0.17, -0.04], [0.17, 0.035], [0, 0.035], [0, 0.01]], { closed: true });
  const beds = [];
  for (const [l, dense] of PLAN.BEDS) {
    const r = STAIRS.reduce((o, f) => bite(o, f.apron), ccw(spline(l, { closed: true, step: 1, straight: 14 })));
    flushLawn(M, r, dense < 2 ? '#56663a' : '#6f7c42'); beds.push(r);
    if (dense) for (const [x, y] of scatter(r, dense, () => M.rand(), { gap: 0.7, margin: 0.3 })) C.tufts.push([x, y, 0, 0.3 + 0.4 * M.rand(), M.rand() < 0.35 ? 3 : 0]);
  }
  for (const [l, w, h, tint, closed] of PLAN.RIMS) M.use(LAYER.TIMBER, tint).sweep(spline(l, { closed: !!closed, step: 0.8 }), [[w / 2, -0.05], [w / 2, h], [-w / 2, h], [-w / 2, 0.02]], closed ? { closed: true } : { caps: true });
  { // rusty planter, the grass in it on a low mound
    const { ring: l, top, grass: [x, y, r] } = PLAN.PLANTER, o = ccw(spline(l, { closed: true, step: 0.6 })), g = ellipse(x, y, r, r * 0.8, 0, 26);
    M.use(LAYER.STUCCO, '#4f2f2a').sweep(o, [[0, -0.05], [-0.06, top - 0.5], [-0.2, top - 0.12], [-0.42, top]], { closed: true, smooth: true }).cap(shift(o, -0.42, { closed: true }), [g.slice().reverse()], top).use(LAYER.GRASS, '#6c7c3e').cap(g, [], top + 0.05);
    for (const [px, py] of scatter(g, 0.5, () => M.rand(), { gap: 0.4, margin: 0.1 })) C.tufts.push([px, py, top, 0.45 + 0.4 * M.rand(), M.rand() < 0.3 ? 3 : 0]);
    C.addBlocker(o, 0.1, C.walkBlockers, [], { top });
  }
  for (const [x, y, r, h] of PLAN.BOWLS) {
    M.use(LAYER.STUCCO, '#4f2f2a').sweep(ellipse(x, y, r, r, 0, 28), [[-0.2, 0], [-0.04, h * 0.45], [0, h], [-0.06, h], [-0.06, h - 0.1]], { closed: true, smooth: true }).use(LAYER.SOIL, '#544c3e').cap(ellipse(x, y, r - 0.05, r - 0.05, 0, 28), [], h - 0.08);
    for (let k = 0; k < 7; k++) { const a = k * 0.9 + M.rand(), q = k ? r * 0.6 : 0; C.tufts.push([x + q * Math.cos(a), y + q * Math.sin(a), h - 0.1, 0.3 + 0.12 * M.rand(), k % 3 ? 2 : 3, false, 0.3 + 0.12 * M.rand(), FRESH]); }
    C.addBlocker(ellipse(x, y, r, r, 0, 14), 0, C.walkBlockers, [], { top: h });
  }
  southBank(C, M);
  for (const [x, y, r, h] of PLAN.PEBBLES) { M.use(LAYER.BRUSHED, '#dfe3e6'); for (let i = 0; i < 14; i++) { const a = -1.1 + (i * 2.67) / 14, b = a + 2.67 / 14; M.cyl(x, y, (h / 1.9) * (0.9 + Math.sin(a)), (h / 1.9) * (0.9 + Math.sin(b)), r * Math.cos(a), Math.max(0.01, r * Math.cos(b)), 22, { top: i === 13 }); } }
  for (const [x, y, h, r, kind = 'date'] of PLAN.PALMS) C.deckTrees.push([x, y, h, r, kind, null, null]);
  for (const [x, y, h, r, kind] of PLAN.TREES) C.deckTrees.push([x, y, h, r, kind, null, null]);
  // bed round the northern basin
  lawn(M, [...rim, ...PLAN.BASIN_BED], -0.02, { tone: '#696d47', kerb: 0 });
  { const [l, w, h] = PLAN.CHANNEL_HEDGE; hedge(C, P, l, 0, h, -w / 2, w / 2, { tufts: 0.5, size: 0.34, color: '#4c6128' }); }
  for (const r of PLAN.PALE_WALKS) M.use(LAYER.SLABS, '#dcd9d3').cap(ccw(r), [], 0.012, { ang: 0.8 });
  { // path on the western bank
    const { water: [from, to], coping, land } = PLAN.BANK_WALK, e = pick(ring, to, from);
    M.use(LAYER.SPRAY, '#e0e1dd').sweep(e, [[coping, -0.05], [coping, 0.014], [0, 0.014]], {});
    laid(M, shift(e, coping).reverse(), spline(land, { step: 0.7 }), 0.012, '#dadcdb');
  }
  for (const s of PLAN.SETTS) M.use(LAYER.SETTS, '#6a6a6b').cap(ccw(spline(s, { closed: true, step: 1, straight: 14 })), [], 0.0);
  for (const t of PLAN.TIMBER_PATHS) {
    const r = ccw(t), a = Math.atan2(t[2][1] - t[1][1], t[2][0] - t[1][0]);
    M.use(LAYER.TIMBER, '#8a7570').cap(r, [], 0.12, { ang: a + Math.PI / 2 }).sweep(r, [[0, -0.02], [0, 0.12]], { closed: true });
  }

  // ---- small amphitheatre: granite oval, timber steps round its north-western half
  const [gx, gy, ga, gb, gr] = PLAN.ROUND_STAGE, arc = (k, q, n, a = 9, b = 189) => ellipse(gx, gy, ga * k, gb * q, gr, n, a, b);
  M.use(LAYER.SETTS, '#747475').cap(ellipse(gx, gy, ga, gb, gr, 56), [], 0.012);
  M.use(LAYER.TIMBER, '#8a7570').cap(arc(0.62, 0.55, 40, 7, 191), [], 0.03, { ang: 0.48 });
  seating(C, P, { front: arc(0.62, 0.55, 20), back: arc(1, 1, 20), top: 1.15 }, 0, { rows: 3, reach: 0.62, tone: '#6d5a55', n: 24, guard: false });

  // ---- footbridges with planted edges
  for (const [ax, ay, bx, by, w, left, right, boxes = 0] of PLAN.FOOTBRIDGES) {
    const F = Face.between(P, [ax, ay], [bx, by]), L = F.len, h = w / 2;
    F.M.use(LAYER.STREWN, GROUND.court).box(-0.4, L + 0.4, -0.05, 0.09, -h, h, BOTTOM); // thin deck on dark girders
    F.M.use(LAYER.POWDER, '#383b3d').box(-0.4, L + 0.4, boxes ? -0.5 : -0.42, -0.05, -h + 0.3, h - 0.3, BOTTOM);
    if (!boxes) { F.M.box(0, L, -0.19, -0.18, -h, h, FRONT | BACK | LEFT | RIGHT | TOP); for (const s of [L * 0.3, L * 0.7]) for (const t of [-h + 0.45, 0, h - 0.45]) F.M.box(s - 0.15, s + 0.15, WL - 0.3, -0.42, t - 0.15, t + 0.15, TOP | BOTTOM); } // stubs in the water
    else { // on its edge towards the pond a row of white boxes, two more round the corner
      for (let i = 0; i < boxes + 2; i++) {
        const [s, t] = i < boxes ? [0.12 + ((L - 0.2) * i) / (boxes - 1), h - 0.24] : [L + 0.1, h - 0.24 - 0.46 * (i - boxes + 1)], q = F.pt(s, t), a = 0.05 * (M.rand() - 0.5), u = [F.ux + F.uy * a, F.uy - F.ux * a];
        M.at(q[0], q[1], u[0], u[1], 0.09).use(LAYER.POWDER, '#eef0ef').box(-0.2, 0.2, 0, 0.45, -0.21, 0.21, BOTTOM).use(LAYER.SOIL, '#4b3f36').quad([-0.18, 0.453, 0.19], [0.18, 0.453, 0.19], [0.18, 0.453, -0.19], [-0.18, 0.453, -0.19]);
        for (const d of [-0.1, 0.1]) C.tufts.push([q[0] + u[0] * d, q[1] + u[1] * d, 0.6 + 0.05 * M.rand(), 0.34 + 0.08 * M.rand(), 2, false, 0.42 + 0.08 * M.rand(), FRESH]);
      }
    }
    F.M.use(LAYER.POWDER, boxes ? WHITE : '#d3d5d2').box(...left, boxes ? -0.05 : -0.19, 0.08, -h - 0.08, -h, 0); if (!boxes) F.M.box(...right, -0.19, 0.08, h, h + 0.08, BACK);
    for (const t of boxes ? [-h + 0.22] : [-h + 0.22, h - 0.22]) {
      const [a, b] = t < 0 ? left : right;
      F.M.use(LAYER.POWDER, '#8f948e').box(a, b, 0.08, 0.27, t - 0.14, t + 0.14, BOTTOM);
      F.M.use(LAYER.SHRUB, '#5d6b2f').box(a + 0.06, b - 0.06, 0.27, 0.36, t - 0.1, t + 0.1, BOTTOM);
      for (let s = a + 0.3; s < b; s += 0.52) { const q = F.pt(s, t); C.tufts.push([q[0], q[1], 0.29, 0.2 + 0.08 * M.rand(), 2]); }
    }
    C.addBlocker(ccw([F.pt(-0.4, h), F.pt(L + 0.4, h), F.pt(L + 0.4, -h), F.pt(-0.4, -h)]), 0, C.walkBlockers, [], { top: 0.09 });
  }

  for (const [l, w, h, plain] of PLAN.BENCHES) { // timber benches along the water
    const path = spline(l, { step: 1.4, straight: 30 });
    M.use(LAYER.TIMBER, TIMBER).sweep(path, [[w / 2, 0], [w / 2, h], [-w / 2, h], [-w / 2, 0]], { caps: true });
    if (!plain) M.use(LAYER.TIMBER, '#7b655d').sweep(shift(path, -w * 0.28), [[w * 0.2, h], [w * 0.2, h + 0.3], [-w * 0.2, h + 0.3], [-w * 0.2, h]], { caps: true });
  }

  // ---- beside the white canopies over the stairs of the garage (lakeside.js)
  for (const [ax, ay, bx, by, w] of PLAN.BARS) { const F = Face.between(P, [ax, ay], [bx, by]); for (let k = 0.05; k < F.len - 0.2; k += 0.43) F.M.use(LAYER.STONE, '#dcdcd6').box(k, k + 0.25, 0, 0.045, -w / 2, w / 2, BOTTOM); }
  hook(C, M);
  // openings of the garage: cylinders of white steel in plates, ribs inside, a glass box at the bottom
  for (const [x, y, r, h] of PLAN.SKYLIGHTS) {
    M.use(LAYER.POWDER, '#dde0e1').sweep(ellipse(x, y, r, r, 0, 48), [[0, 0], [0, h], [-0.07, h], [-0.07, 0.25]], { closed: true, smooth: true }).use(LAYER.STUCCO, '#8f9598');
    if (h > 1.5) for (let k = 0; k < 16; k++) { const a = ((k + 0.4) * Math.PI) / 8, c = Math.cos(a), s = Math.sin(a); if (k % 2) M.at(x + c * r, y + s * r, -s, c, 0).box(-0.004, 0.004, 0, h, -0.01, 0.0036, BACK | TOP | BOTTOM); M.at(x + c * (r - 0.07), y + s * (r - 0.07), s, -c, 0).box(-0.012, 0.012, 0.3, h - 0.02, 0, 0.014, BACK | TOP | BOTTOM); }
    M.use(LAYER.GRAVEL, '#6d6e6c').cap(ellipse(x, y, r - 0.1, r - 0.1, 0, 30), [], 0.3);
    M.at(x, y, 0.9, 0.44, 0).use(LAYER.SKYLIGHT, '#c9dada').box(-r * 0.42, r * 0.42, 0.3, 1.35, -r * 0.3, r * 0.3, BOTTOM);
    C.addBlocker(ellipse(x, y, r, r, 0, 16), 0, C.walkBlockers, [], { top: h });
  }

  // ---- planted beds in front of the garden ends of the wings
  for (const w of Object.values(C.wings || {})) for (const q of w.beds) {
    const r = Array.isArray(q[0]) ? ccw(q.map(([s, t]) => w.pt(s, t))) : w.rect(...q);
    if (r.some((p) => pointInRing(p[0], p[1], ring))) continue;
    lawn(M, r, -0.02, { tone: '#5e6e3a', kerb: 0.07, rise: 0.1, edge: '#6f7271' });
    for (const [x, y] of scatter(r, 1.5, () => M.rand(), { gap: 0.8 })) C.tufts.push([x, y, 0.08, 0.38 + 0.4 * M.rand(), M.rand() < 0.35 ? 3 : 0]);
  }
  buildCafe(C, P);
  buildForecourt(C, P);
  buildLakeside(C, P);
  for (const line of PLAN.PURPLE) for (const p of along(line, 0.36)) for (const t of [-0.17, 0.17]) C.tufts.push([p[0] + p[3] * t + 0.1 * (M.rand() - 0.5), p[1] - p[2] * t, 0.05, 0.27 + 0.08 * M.rand(), 2, false, 0.3 + 0.12 * M.rand(), new THREE.Color('#6e2058')]);
}

/** The water without the strips below the footbridges, whose planters and boxes still stop who walks there: what is left of its outline on both sides of each. */
function betweenBridges(water) {
  let parts = [water];
  for (const [ax, ay, bx, by, w, , , boxes] of PLAN.FOOTBRIDGES) {
    const L = Math.hypot(bx - ax, by - ay), u = [(bx - ax) / L, (by - ay) / L], half = w / 2 - (boxes ? 0.47 : 0.38);
    const split = (ring, t) => { // along the line t metres to the left of the bridge's axis: [left part, right part]
      const n = ring.length, side = ([x, y]) => u[0] * (y - ay) - u[1] * (x - ax) - t, X = [];
      ring.forEach((a, i) => { const b = ring[(i + 1) % n], p = side(a), q = side(b); if (p < 0 === q < 0) return; const f = p / (p - q), c = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], s = (c[0] - ax) * u[0] + (c[1] - ay) * u[1]; if (s > -2.5 && s < L + 2.5) X.push({ i, c, s }); });
      X.sort((a, b) => a.s - b.s); let k = -1; for (let j = 1; j < X.length; j++) if (k < 0 || X[j].s - X[j - 1].s > X[k].s - X[k - 1].s) k = j; // from bank to bank
      if (k < 0 || X[k].s - X[k - 1].s < L / 2) return null;
      const [a, b] = [X[k - 1], X[k]].sort((p, q) => p.i - q.i), one = [a.c, ...ring.slice(a.i + 1, b.i + 1), b.c], two = [b.c, ...ring.slice(b.i + 1), ...ring.slice(0, a.i + 1), a.c];
      return side(ring[(a.i + 1) % n]) > 0 ? [one, two] : [two, one];
    };
    parts = parts.flatMap((r) => { const a = split(r, half), b = a && split(a[1], -half); return b ? [a[0], b[1]] : [r]; });
  }
  return parts;
}

/** Low bank between water and paving: planted slopes behind a coping, and between them two broad timber steps or a deck with the coping before it. Every line of a part runs along the water, which lies on its left. */
function bank(C, M, parts, nose) {
  const { low, step, coping } = PLAN.BANKS, STONE = '#d6d6d1', at = ([x, y], h) => [x, h, -y];
  const wall = (line, w, h) => M.use(LAYER.SPRAY, STONE).sweep(line, [[w, h - 0.06], [w, h], [0, h], [0, h - nose], [nose, h - nose]], {}).use(LAYER.STONE, '#565c5e').sweep(line, [[nose, h - nose], [nose, WL - 0.3]], {});
  parts.forEach(({ kind, line, more, back }, k) => {
    const e = line(0), n = e.length - 1;
    if (kind === 'bed') {
      wall(e, coping, low);
      const F = [0, 0.3, 0.65, 1], H = [low + 0.05, low * 0.5, low * 0.14, 0.02], inner = line(coping - 0.02), land = line(), mix = (i, f) => inner[i].map((v, c) => v + (land[i][c] - v) * f), rise = (f) => { const c = f < F[1] ? 0 : f < F[2] ? 1 : 2; return H[c] + ((H[c + 1] - H[c]) * (f - F[c])) / (F[c + 1] - F[c]); };
      M.use(LAYER.GRASS, more[0]).at(0, 0, 1, 0, 0);
      for (let i = 1; i <= n; i++) for (let c = 1; c < 4; c++) M.quad(at(mix(i - 1, F[c - 1]), H[c - 1]), at(mix(i - 1, F[c]), H[c]), at(mix(i, F[c]), H[c]), at(mix(i, F[c - 1]), H[c - 1]));
      M.use(LAYER.SOIL, '#544c3e'); // its ends, where a step or a deck lies lower
      for (let c = 1; c < 4; c++) { const [p, q, r, s] = [mix(0, F[c - 1]), mix(0, F[c]), mix(n, F[c - 1]), mix(n, F[c])], a = H[c - 1], b = H[c]; M.quad(at(p, low - 0.1), at(q, low - 0.1), at(q, b), at(p, a)).quad(at(s, low - 0.1), at(r, low - 0.1), at(r, a), at(s, b)); }
      if (more[1]) M.use(LAYER.SPRAY, STONE).sweep(land, [[0, -0.05], [0, 0.035], [-more[1], 0.035], [-more[1], -0.1]], {});
      if (more[1]) C.shine.wash(inner.map(([x, y]) => [x, y, low + 0.12]), land.map(([x, y]) => [x, y, 0.12]), '#ffbf3c', 1.3);
      const t = new THREE.Color(more[0]);
      for (let i = 1; i <= n; i++) for (let w = Math.hypot(land[i][0] - inner[i][0], land[i][1] - inner[i][1]), j = M.rand(); j < w / 0.62; j++) { const f = Math.min(0.94, Math.max(0.08, ((j + 0.5 * M.rand()) * 0.62) / w)), a = mix(i - 1, f), b = mix(i, f), u = M.rand(); C.tufts.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, rise(f) - 0.03, 0.2 + 0.14 * M.rand(), M.rand() < 0.3 ? 3 : 2, false, 0.15 + 0.13 * M.rand(), t]); }
    } else if (kind === 'ledge') {
      const land = line(), lit = (l, h) => l.map(([x, y]) => [x, y, h]), foot = land.map(([x, y], i) => { const d = [x - e[i][0], y - e[i][1]], l = Math.hypot(...d); return [x + (d[0] / l) * nose, y + (d[1] / l) * nose]; }); // the wall stands back under the coping
      M.use(LAYER.SPRAY, STONE).sweep(land, [[0.42, -0.05], [0.42, 0], [0, 0], [0, -nose], [nose, -nose]], {}).use(LAYER.STONE, '#565c5e').sweep(land, [[nose, -nose], [nose, step - 0.02]], {});
      M.use(LAYER.SPRAY, '#c9c6bd').at(0, 0, 1, 0, 0); for (let i = 1; i <= n; i++) M.quad(at(e[i - 1], step), at(foot[i - 1], step), at(foot[i], step), at(e[i], step));
      M.use(LAYER.SPRAY, '#c9c6bd').sweep(e, [[0, step], [0, step - 0.07], [0.1, step - 0.07]], {}).use(LAYER.STONE, '#565c5e').sweep(e, [[0.1, step - 0.07], [0.1, WL - 0.3]], {});
      C.shine.line(lit(shift(e, -0.03), step - 0.1), () => [0, 0, 1], 0.05, '#ffc872', 2.2); C.shine.wash(lit(land, step + 0.012), lit(e, step + 0.012), '#ffc872', 0.8);
    } else {
      const [r, out] = more, deck = kind === 'deck', foot = deck ? low : step;
      M.use(LAYER.TIMBER, '#4a3833').sweep(e, [[back + 0.03, foot - 0.12], [back + 0.03, -0.012], [r, -0.012], [r, foot - 0.12]], { caps: true }).use(LAYER.TIMBER, '#8f7a72').sweep(e, [[back + 0.03, -0.012], [back + 0.03, 0.034], [r - 0.02, 0.034], [r - 0.02, -0.012]], { caps: true });
      if (deck) wall(e, r + 0.02, low);
      else M.use(LAYER.TIMBER, '#4a3833').sweep(e, [[r, WL - 0.3], [r, step - 0.045], [-out, step - 0.045], [-out, step - 0.12], [0.18 - out, step - 0.12], [0.18 - out, WL - 0.3]], { caps: true }).use(LAYER.TIMBER, '#8f7a72').sweep(e, [[r + 0.01, step - 0.045], [r + 0.01, step], [-out - 0.02, step], [-out - 0.02, step - 0.045]], { caps: true });
    }
    for (const [i, first] of [[0, true], [n, false]]) if (first ? !k : k === parts.length - 1) { // the bank ends against the paving
      const a = e[i], b = line()[i], q = [first ? b : a, first ? a : b]; M.use(LAYER.SPRAY, STONE).at(0, 0, 1, 0, 0).quad(at(q[0], WL - 0.3), at(q[1], WL - 0.3), at(q[1], 0), at(q[0], 0));
    }
  });
}

/** The bank south-east of the hub: a bed along the path, before it a terrace at the water with a pale kerb between them. */
function southBank(C, M) {
  const { bed, deck, kerb: [i, j], turn, seats } = PLAN.SOUTH_BANK, r = ccw(spline(bed, { closed: true, step: 0.8 })), d = ccw(deck), a = (turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  flushLawn(M, r, '#5f6d38'); C.noTrees.insertBox(-33, -41.3, -20, -32, { ring: d });
  M.use(LAYER.TIMBER, '#a08c74').cap(d, [], 0.055, { ang: a }).use(LAYER.TIMBER, '#6d5d4e').sweep(d, [[0, -0.05], [0, 0.055]], { closed: true });
  M.use(LAYER.SPRAY, '#dcdcd6').sweep(deck.slice(i, j + 1), [[0.14, -0.05], [0.14, 0.12], [0, 0.12], [0, 0.02]], { caps: true });
  for (const [x, y] of scatter(r, 0.34, () => M.rand(), { gap: 0.4, margin: 0.25 })) { // thick and dark along the path, thin and light towards the hub
    if (pointInRing(x, y, shift(d, 0.35, { closed: true }))) continue;
    const thick = y < -40.6 - 0.12 * (x + 31) && x < -21; if (!thick && M.rand() < 0.55) continue;
    C.tufts.push([x, y, 0, thick ? 0.42 + 0.22 * M.rand() : 0.24 + 0.16 * M.rand(), thick ? (M.rand() < 0.75 ? 2 : 0) : M.rand() < 0.4 ? 3 : 0, false, thick ? 0.55 + 0.25 * M.rand() : 0.28, thick ? DENSE : FRESH]);
  }
  for (const [x, y, l, w, h] of seats) {
    M.at(x, y, c, s, 0.055).use(LAYER.POWDER, '#3d3a3b').box(-l / 2 + 0.06, l / 2 - 0.06, 0, 0.08, -w / 2 + 0.06, w / 2 - 0.06, TOP | BOTTOM).use(LAYER.FABRIC, '#8a555a').box(-l / 2, l / 2, 0.08, h, -w / 2, w / 2, 0);
    C.addBlocker([[-l, -w], [l, -w], [l, w], [-l, w]].map(([p, q]) => [x + (p * c - q * s) / 2, y + (p * s + q * c) / 2]), 0, C.walkBlockers, [], { top: h });
  }
}

/** Slabs laid along a path between its two edges, the first on its right: strips about 0.65 m wide that follow it, in each of them slabs of uneven depth. */
function laid(M, A, B, h, tone) {
  const n = Math.max(2, Math.round(pathLength(A) / 0.6)), a = resample(A, n), b = resample(B, n), P = ([x, y]) => [x, h, -y], wide = (i) => 0.46 * Math.hypot(b[i][0] - a[i][0], b[i][1] - a[i][1]); let u = 0;
  M.use(LAYER.STREWN, tone).at(0, 0, 1, 0, 0);
  for (let i = 1; i <= n; i++) { const v = u + 2 * Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]); M.quad(P(a[i - 1]), P(a[i]), P(b[i]), P(b[i - 1]), [[u, 0], [v, 0], [v, wide(i)], [u, wide(i - 1)]]); u = v; }
}

/** Flat white roof bent like a hook, that begins under the northern canopy; within it shrubs round a white lid, and a small tree. */
function hook(C, M) {
  const { round: [cx, cy, R, from, to], end, wide, h, posts, lid: [x, y, r, top], shrubs: [far, high], tree: [tx, ty, th, tr], bed, kerb, side } = PLAN.HOOK, on = (deg, q = R) => { const a = (deg * Math.PI) / 180; return [cx + q * Math.cos(a), cy + q * Math.sin(a)]; };
  const line = [...Array.from({ length: 34 }, (_, k) => on(from + ((to - from) * k) / 33)), end], w = wide / 2, a = shift(line, w), b = shift(line, -w), arc = ([px, py], q, n = 9) => { const s = Math.atan2(q[1] - py, q[0] - px); return Array.from({ length: n }, (_, k) => { const t = s + (Math.PI * (k + 1)) / (n + 1); return [px + w * Math.cos(t), py + w * Math.sin(t)]; }); };
  slabRoof(C, M, [...a, ...arc(end, a.at(-1)), ...b.reverse(), ...arc(line[0], b.at(-1))], h);
  for (const [d, q] of posts) { const [px, py] = on(d, q), t = ((d + 90) * Math.PI) / 180; post(M.at(px, py, Math.cos(t), Math.sin(t), 0), 0, 0, h, 0.09); C.addBlocker(ellipse(px, py, 0.13, 0.13, 0, 6), 0, C.walkBlockers, [], { top: h }); }
  M.use(LAYER.POWDER, '#7f8587').cyl(x, y, 0, top - 0.16, r * 0.72, r * 0.72, 24, { top: false }).use(LAYER.POWDER, '#f1f2f1').cyl(x, y, top - 0.17, top - 0.14, r - 0.04, r, 36, { top: false }).cyl(x, y, top - 0.14, top - 0.05, r, r, 36, { top: false }).cyl(x, y, top - 0.05, top - 0.02, r, r - 0.05, 36, { top: false }).cyl(x, y, top - 0.02, top, r - 0.05, 0.12, 36);
  M.use(LAYER.STONE, '#cdcec7').sweep(spline(kerb, { step: 0.6 }), [[0.3, 0.012], [0, 0.012]]);
  const plants = (l, tone, soil, each, gap, size, tall, kind, keep = () => true) => { const g = ccw(spline(l, { closed: true, step: 0.5 })), c = new THREE.Color(tone); lawn(M, g, 0.008, { tone: soil, kerb: 0, rise: 0.012 }); for (const [px, py] of scatter(g, each, () => M.rand(), { gap, margin: 0.1 })) if (keep(px, py)) C.tufts.push([px, py, 0.02, size * (0.8 + 0.4 * M.rand()), kind(), false, tall * (0.75 + 0.5 * M.rand()), c]); };
  plants(bed, '#7f8a43', '#6b7040', 0.075, 0.17, 0.13, 0.2, () => (M.rand() < 0.6 ? 3 : 0), (px, py) => Math.hypot(px - x, py - y) > far); plants(side, '#6d6f45', '#5c5a3e', 0.2, 0.26, 0.26, 0.48, () => (M.rand() < 0.25 ? 3 : 2));
  const brown = new THREE.Color('#786544'); for (const [q, n] of [[1.06, 11], [1.48, 16], [1.88, 22]]) for (let k = 0; k < n; k++) { const t = ((k + 0.5 * M.rand()) / n) * Math.PI * 2, d = q + 0.12 * (M.rand() - 0.5); C.tufts.push([x + d * Math.cos(t), y + d * Math.sin(t), 0.02, 0.42 + 0.1 * M.rand(), 2, false, high * (0.84 + 0.2 * M.rand()), brown]); }
  C.addBlocker(ellipse(x, y, far - 0.15, far - 0.15, 0, 18), 0, C.walkBlockers, [], { top });
  C.noTrees.insertBox(cx - R - w, cy - R - w, cx + R + w, cy + R + w, { ring: ellipse(cx, cy, R + w, R + w, 0, 24) }); C.deckTrees.push([tx, ty, th, tr, 'round', null, new THREE.Color('#9aa04a')]);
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
