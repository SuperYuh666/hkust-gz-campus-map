// Lanes, yards and paths traced outside the wings and between the residences, and the unmown field between the ring road
// and the ball courts. Plans: data/yard-plan.js, data/court-plan.js, data/boulevard-plan.js, data/east-plan.js, data/west-plan.js.
import * as THREE from 'three';
import { LAYER, BOTTOM, along } from '../build/facade.js';
import { spline, shift, resample, edgeDistance, ellipse, fbm, fray, hatchLines, pathLength, scatter } from '../build/shape.js';
import { bbox, distToRing, finder, offsetRing, pointInRing } from '../geo-utils.js';
import { ccw, cw } from './campus.js';
import { boulder } from './site.js';
import { H, ribbon, stretches } from './ground.js';
import { arrow } from './avenues.js';
import { buildGarage } from './garage.js';
import { STAIRS } from './lakeside.js';
import { UAC_PADS } from '../data/south-plan.js';
import * as Y from '../data/yard-plan.js';
import * as K from '../data/court-plan.js';
import * as S from '../data/boulevard-plan.js';
import * as E from '../data/east-plan.js';
import * as W from '../data/west-plan.js';
const { LANES, BAYROWS, STONES, POLES, FIELD, POTS } = Y;
const ZONES = [...Y.ZONES, ...K.ZONES], GRIDS = [...Y.GRIDS, ...K.GRIDS, ...S.GRIDS], LINES = [...Y.LINES, ...K.LINES, ...S.LINES, ...E.LINES], HUMPS = [...Y.HUMPS, ...K.STREET.humps, ...S.HUMPS, ...E.HUMPS], ZEBRAS = [...Y.ZEBRAS, ...K.STREET.zebras.map((q) => [...q.slice(0, 5), '#fbfbf8', q[5]]), ...S.ZEBRAS], BLOCKS = [...Y.BLOCKS, ...K.BOXES.map((q) => ['box', ...q]), ...S.BLOCKS, ...E.BLOCKS];

/** Outline of a stain: it wanders, with a fine fringe. */
const blot = (o) => fray(spline(fray(spline(o, { closed: true }), 0.7, { step: 0.7, scale: 1.1 }), { closed: true, step: 0.2, straight: 0 }), 0.22, { step: 0.13, scale: 0.26 });

export { ZONES as YARD_ZONES };
const D2R = Math.PI / 180, SPARSE = ['#4f6034', '#6a6f42', '#3e5030'].map((c) => new THREE.Color(c));
/** Surface, height of its top, colour of its edging, height of a kerb. A patch lies on another area. */
const kinds = () => ({
  lane: [LAYER.POUR, H.road, '#dbd9d1'], pale: [LAYER.POUR, H.road + 0.012, '#dedcd5'], slab: [LAYER.SLABS, H.path + 0.012, '#cfcdc6'], flag: [LAYER.SLABS, H.path + 0.011, null], walk: [LAYER.POUR, H.path + 0.02, '#cfcdc6'],
  deck: [LAYER.PAVERS, H.path + 0.019, '#b7aca4'], pebble: [LAYER.GRAVEL, H.path + 0.006, '#c9c6bd'], patch: [LAYER.SCREED, H.road + 0.016, null],
  fleck: [LAYER.FLECK, H.path + 0.012, null], worn: [LAYER.WORN, H.path + 0.012, '#c4c3bf'], sand: [LAYER.SCREED, H.path + 0.016, '#cfcdc6'], road: [LAYER.ASPHALT, H.road, null], tarmac: [LAYER.ASPHALT, H.road + 0.006, null], drive: [LAYER.ASPHALT, H.road, '#dcdad3', H.kerb], way: [LAYER.ASPHALT, H.path + 0.014, '#c6c5bf'], lot: [LAYER.ASPHALT, H.path + 0.012, null], stain: [LAYER.ASPHALT, H.path + 0.0155, null], apron: [LAYER.ASPHALT, H.road + 0.012, null], band: [LAYER.POUR, H.road + 0.014, null], rubber: [LAYER.RUBBER, H.road + 0.014, null],
  cycle: [LAYER.RUBBER, H.path + 0.006, null], pave: [LAYER.POUR, H.path - 0.006, null],
  rows: [LAYER.ROWS, H.path + 0.007, null], cast: [LAYER.POUR, H.path + 0.012, '#c4c3bf'], bay: [LAYER.ROWS, H.path + 0.002, null], sett: [LAYER.SETTS, H.path + 0.004, null],
});
// the courts between the residences lie above the classified road that runs through them
const RAISED = { slab: 0.036, lane: 0.04, tarmac: 0.04, road: 0.04, pale: 0.041, patch: 0.045, deck: 0.045, walk: 0.047, rubber: 0.047, apron: 0.0445 };
const SOFT = new Set(['lawn', 'sward', 'bed', 'thicket', 'rough', 'scant', 'verge', 'earth', 'plot']), LAID = new Set(['fleck', 'slab', 'flag', 'deck', 'worn', 'cast']); // planted; paved with slabs that follow the longest side
const COAT = 0.0038; // the least height between two of them that overlap
const LANE_TINT = { 65: '#a3a29f', 66: '#bdbbb6', 67: '#bdbbb6' };

const hard = [], soft = []; // everything paved, everything planted
/** Direction of the longest side of an outline. */
const grain = (r) => r.reduce((m, p, i) => { const q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return l > m[0] ? [l, Math.atan2(q[1] - p[1], q[0] - p[0])] : m; }, [0, 0])[1];
/** The slabs of the granite courts lie along the dark bands that cross them. */
const across = (r) => { const q = LINES.find(([k, w, , [a, b]]) => k === 'inlay' && w > 0.8 && pointInRing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, r))?.[3]; return q ? Math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]) : grain(r) + Math.PI / 2; };
{
  for (const [i, { a, b }] of Object.entries(LANES)) hard.push({ kind: 'lane', tint: LANE_TINT[i], ring: ccw([...a, ...b.slice().reverse()]), holes: [], lane: { a, b } });
  for (const [k, kind, tint, ...rows] of S.BANDS) hard.push({ kind, tint, ring: ccw([...S.run(k, rows.map(([s, a]) => [s, a]), 3), ...S.run(k, rows.map(([s, , b]) => [s, b]), 3).reverse()]), holes: [], ang: -0.52 }); // beside the boulevard
  for (const [plan, court] of [[Y, false], [K, true], [S, true], [E, false], [W, false]]) {
    for (const [kind, tint, o, ...hs] of plan.AREAS) if (kind === 'stain') { // it fades into the ground it lies on
      const under = hard.filter((q) => q.kind === 'lot' && pointInRing(o[0][0], o[0][1], q.ring)).pop()?.tint || tint; for (const [k, out] of [[0.5, 0.28], [1, 0]]) hard.push({ kind, tint: `#${new THREE.Color(under).lerp(new THREE.Color(tint), k).getHexString()}`, ring: ccw(blot(offsetRing(ccw(o), out))), holes: [], ang: -0.52 });
    } else (SOFT.has(kind) ? soft : hard).push({ kind, tint, ring: ccw(o), holes: hs.map(cw), court: court && RAISED[kind] !== undefined, ang: kind === 'fleck' ? across(o) : LAID.has(kind) ? grain(o) : -0.52 });
    for (const [kind, tint, w, pts] of plan.WALKS || []) { const l = spline(pts, { step: 1.2 }); hard.push({ kind, tint, ring: ccw([...shift(l, w / 2), ...shift(l, -w / 2).reverse()]), holes: [], court, park: plan === W, way: court }); }
  }
  for (const q of [...hard, ...soft]) q.b = bbox(q.ring);
}
/** Is the place paved by one of these areas (other than `not`)? */
const hardAt = finder(hard), softAt = finder(soft);
const inside = (x, y, not) => hardAt(x, y).some((q) => q !== not && q.kind !== 'patch' && x > q.b.minX && x < q.b.maxX && y > q.b.minY && y < q.b.maxY && pointInRing(x, y, q.ring) && !q.holes.some((h) => pointInRing(x, y, h)));
export const onYard = (x, y) => inside(x, y, null);
const waysAt = finder(hard.filter((q) => q.kind === 'pave' || q.kind === 'cycle'));
/** Is it a pavement or a cycle lane? */
export const onPavement = (x, y) => waysAt(x, y).some((q) => x > q.b.minX && x < q.b.maxX && y > q.b.minY && y < q.b.maxY && pointInRing(x, y, q.ring) && !q.holes.some((h) => pointInRing(x, y, h)));
const drivenAt = finder(hard.filter((q) => ['drive', 'tarmac', 'lane', 'road', 'apron'].includes(q.kind)));
/** Is it a lane, a drive or the mouth of one in one of the plans? */
export const onLane = (x, y) => drivenAt(x, y).some((q) => x > q.b.minX && x < q.b.maxX && y > q.b.minY && y < q.b.maxY && pointInRing(x, y, q.ring) && !q.holes.some((h) => pointInRing(x, y, h)));
/** Do two outlines overlap? */
const meets = (a, b) => {
  if (a.b.minX > b.b.maxX || b.b.minX > a.b.maxX || a.b.minY > b.b.maxY || b.b.minY > a.b.maxY) return false;
  const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), cross = (p, q, r, s) => side(p, q, r) * side(p, q, s) < 0 && side(r, s, p) * side(r, s, q) < 0, next = (r, i) => r[(i + 1) % r.length];
  return a.ring.some((p) => pointInRing(p[0], p[1], b.ring)) || b.ring.some((p) => pointInRing(p[0], p[1], a.ring)) || a.ring.some((p, i) => b.ring.some((r, j) => cross(p, next(a.ring, i), r, next(b.ring, j))));
};
/** Does the outline reach over a place that `on` knows? */
const covers = ({ ring }, on) => ring.some((p, i) => { const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = Math.ceil(l / 3); for (let k = 0; k < n; k++) { const s = (l * (k + 0.5)) / n; if (on(p[0] + u[0] * s - u[1] * 0.5, p[1] + u[1] * s + u[0] * 0.5)) return true; } return false; });
/** Is the place planted by one of these areas? */
export const onBed = (x, y) => softAt(x, y).some((q) => x > q.b.minX && x < q.b.maxX && y > q.b.minY && y < q.b.maxY && pointInRing(x, y, q.ring));

export function yards(C, M) {
  const KIND = kinds();
  for (const [i, q] of hard.entries()) {
    const [layer, z1, edge, kerb] = KIND[q.kind], z0 = q.court ? RAISED[q.kind] : z1, near = (h) => Math.abs(h - q.z) < COAT * 0.95;
    // where two of them overlap the later one lies on top, by enough not to flicker when seen from afar; so does one that covers a road
    q.z = z0; if (near(H.road) && covers(q, C.onRoad)) q.z = H.road + COAT;
    for (const o of hard.slice(0, i).filter((o) => o.z > q.z - COAT && o.z < z0 + 4 * COAT && meets(o, q)).sort((a, b) => a.z - b.z)) if (near(o.z)) q.z = o.z + COAT;
    const { z } = q;
    M.use(q.kind === 'patch' && new THREE.Color(q.tint).r < 0.12 ? LAYER.ASPHALT : layer, q.tint).cap(q.ring, q.holes, z, { ang: q.ang ?? -0.52 });
    if (q.kind !== 'patch') C.paved.push({ ring: q.ring, holes: q.holes, b: q.b, park: q.park || q.way, open: q.park }); // no crown covers the open paths; trees stand beside the ways of the courts
    if (!edge) continue;
    M.use(LAYER.CONCRETE, edge);
    for (const r of [q.ring, ...q.holes]) for (const s of stretches([...r, r[0]], (p) => inside(p[0] + p[3] * 0.4, p[1] - p[2] * 0.4, q) || C.nearRoad(p[0], p[1], 0.3) || S.BARE_EDGES.some((r) => pointInRing(p[0], p[1], r)) || ((!!q.court || !!kerb) && onBed(p[0] + p[3] * 0.3, p[1] - p[2] * 0.3)), 0.7)) if (!s.k && s.line.length > 1) M.sweep(s.line, [[0.15, H.base - 0.01], [0.15, kerb || z + 0.018], [0, kerb || z + 0.018], [0, z - 0.01]], { caps: true, tol: 0.008 });
  }
  const patches = hard.filter((q) => q.kind === 'patch');
  for (const [i, { a, b }] of Object.entries(LANES)) { // joints: 体育南路 has a few broad dark ones
    const [gap, w, tone, f] = +i === 65 ? [12, 0.2, '#4a4846', 0.45] : [5, 0.035, '#8d8b85', 0], n = Math.round(pathLength(a) / gap), A = resample(a, n * 20), B = resample(b, n * 20);
    M.use(LAYER.MARK, tone);
    for (let k = f ? 0 : 1; k < n; k++) { const [p, q] = [A, B].map((l) => l[Math.round((k + f) * 20)]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (!patches.some((o) => inside(m[0], m[1], o))) ribbon(M, [p, q], w, H.road + 0.0145); }
  }
  planted(C, M);
  marks(C, M);
  field(C, M);
}

/** Lawns with a kerb (sward: without one), beds full of shrubs (thicket: without a kerb), strips of rough grass (verge: with a ragged edge; scant: also with bare ground between it). */
function planted(C, M) {
  for (const { kind, tint, ring, court } of soft) {
    const r = kind === 'earth' || kind === 'plot' ? ring : kind === 'scant' || kind === 'verge' ? fray(ring, 0.26, { scale: 0.8 }) : spline(ring, { closed: true, step: 0.9, straight: 7 }), t = new THREE.Color(tint), slim = Math.abs(area(r)) / pathLength(r);
    const wells = STAIRS.map((f) => f.apron).filter((q) => q.every((p) => pointInRing(...p, r))).map(cw); // paving round a stair of the garage
    C.addGrass(r, wells);
    if (kind === 'rough' || kind === 'scant' || kind === 'verge') {
      const bare = kind === 'scant', dry = (x, y) => 1.9 * fbm(x / 3.1 + 2, y / 3.1, 3) - 0.42;
      const pads = [...UAC_PADS.map((q) => q[1]), ...wells], pad = (x, y) => pads.some((o) => pointInRing(x, y, o) || distToRing(x, y, o) < 0.8); // the ground stays below the paved places in it
      M.use(LAYER.MEADOW, tint).terrain(r, 1, (x, y) => 0.05 + (pad(x, y) ? 0.01 : 0.16 * fbm(x / 1.9, y / 1.9, 2)), { holes: wells, tones: [tint, `#${t.clone().lerp(new THREE.Color('#8f8a55'), 0.35).getHexString()}`, ...(bare ? ['#a89a80', '#c0b29f'] : [])], tint: bare ? dry : (x, y) => 1.6 * fbm(x / 3.7, y / 3.7, 3) - 0.3 }).sweep(r, [[0.12, H.base], [0, 0.08]], { closed: true, smooth: true });
      for (const [x, y] of scatter(r, 1.1, () => M.rand(), { gap: 0.55, holes: wells })) if ((bare ? dry(x, y) < 0.45 : fbm(x / 2.6, y / 2.6, 2) > 0.42) && !pad(x, y)) C.tufts.push([x, y, 0.02, 0.3 + 0.35 * M.rand(), M.rand() < 0.7 ? 3 : 2, false, 0.25 + 0.4 * M.rand(), t]);
      continue;
    }
    const e = court ? 0.07 : 0.12;
    if (kind === 'earth') { // bare soil within a kerb, a few plants on it
      M.use(LAYER.SOIL, tint).cap(r, [], H.lawn - 0.02).use(LAYER.CONCRETE, '#c9c7c0').sweep(r, [[0.12, H.base], [0.12, H.kerb], [0, H.kerb], [0, H.lawn - 0.03]], { closed: true });
      for (const [x, y] of scatter(r, 0.7, () => M.rand(), { gap: 0.5, margin: 0.25 })) { const q = M.rand(); if (fbm(x / 1.4, y / 1.4, 2) > 0.48) C.tufts.push([x, y, H.lawn - 0.04, 0.24 + 0.3 * q, q < 0.4 ? 3 : 2, false, 0.24 + 0.34 * q, SPARSE[Math.floor(M.rand() * 3)]]); }
      continue;
    }
    if (kind === 'sward' || kind === 'thicket') M.use(LAYER.GRASS, tint).sweep(r, [[0.25, H.base], [0, H.lawn]], { closed: true, smooth: true });
    else M.use(LAYER.CONCRETE, court ? '#aeaba4' : '#c9c7c0').sweep(r, [[e, H.base], [e, H.kerb], [0, H.kerb], [0, H.lawn - 0.01]], { closed: true, tol: 0.008 });
    if (kind === 'lawn' || kind === 'sward' || kind === 'plot') { M.use(LAYER.GRASS, tint).cap(r, [], H.lawn); for (const [x, y] of scatter(r, 14, () => M.rand(), { gap: 1.2, margin: 0.4 })) C.tufts.push([x, y, H.lawn - 0.04, 0.24 + 0.2 * M.rand(), 3, false, 0.16 + 0.14 * M.rand(), t]); continue; }
    const rim = edgeDistance([r], 0.5), deep = `#${t.clone().multiplyScalar(0.55).getHexString()}`; // low growth that closes the ground, bushes standing in it
    M.use(LAYER.SHRUB, tint).terrain(r, 0.8, (x, y) => H.lawn - 0.03 + 0.34 * Math.sqrt(rim(x, y) / 0.5) * (0.25 + 1.2 * fbm(x / 1.7, y / 1.7, 2)), { tones: [deep, tint], tint: (x, y) => 1.5 * fbm(x / 2.3 + 3, y / 2.3, 3) - 0.25 });
    for (const [x, y] of scatter(r, 0.42, () => M.rand(), { gap: 0.62, margin: 0.22 })) { const k = 0.75 + 0.5 * fbm(x / 2.1, y / 2.1, 2), q = M.rand(); C.tufts.push([x, y, H.lawn - 0.06, (0.36 + 0.2 * M.rand()) * Math.min(1.25, 0.8 + 0.4 * slim) * k, q < 0.12 ? 3 : q < 0.3 ? 0 : 2, false, (0.5 + 0.38 * M.rand()) * k, t]); }
  }
}

/** The parts of a stroke outside a frame. */
function besideFrame([p, q], ring) {
  const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.08), at = (i) => [p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n], out = [];
  for (let i = 0, from = -1; i <= n; i++) { const free = !pointInRing(...at(i), ring); if (free && from < 0) from = i; if (from >= 0 && (!free || i === n)) { if (i - from > 2) out.push([at(from), at(free ? i : i - 1)]); from = -1; } }
  return out;
}

/** Yellow grids, crossings, raised crossings, edge lines, parking bays, low walls and small things lying about. */
function marks(C, M) {
  for (const [ring, deg, step = 1.1, gap, tint = '#e8c566'] of GRIDS) {
    const z = H.mark + 0.004;
    M.use(LAYER.MARK, tint);
    ribbon(M, [...ring, ring[0]], 0.15, z);
    for (const a of [deg + 45, deg - 45]) for (const l of hatchLines(ring, a, step)) for (const q of gap ? besideFrame(l, gap) : [l]) ribbon(M, q, 0.15, z);
  }
  const bars = ([x, y, long, wide, deg], step, w, each) => { const F = M.at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), 0), n = Math.round(wide / step); for (let i = 0; i < n; i++) each(F, long / 2, ((i + 0.5) / n - 0.5) * wide, w / 2, i); };
  for (const q of ZEBRAS) bars(q, q[6] || 0.95, 0.5, (F, l, t, w) => F.use(LAYER.MARK, q[5] || '#e6e6e0').quad([-l, H.mark, t + w], [l, H.mark, t + w], [l, H.mark, t - w], [-l, H.mark, t - w]));
  for (const [x, y, deg, turn] of Y.ARROWS) arrow(M.use(LAYER.MARK, '#e6b552'), [x, y, Math.cos(deg * D2R), Math.sin(deg * D2R)], 1, H.mark, turn);
  for (const q of HUMPS) bars(q, q[5] || 0.86, q[5] || 0.86, (F, l, t, w, i) => F.use(LAYER.POWDER, (i + (q[6] || 0)) % 2 ? '#f0eee8' : '#e8c35c').box(-l, l, 0, H.road + 0.05, t - w, t + w, BOTTOM));
  for (const [kind, w, tint, line] of LINES) {
    const l = kind === 'slot' || kind === 'frame' ? line : spline(line, { step: 1.4 }); // these have sharp corners
    if (kind === 'wall') { M.use(LAYER.CONCRETE, tint).sweep(l, [[w / 2, H.base - 0.1], [w / 2, 0.42], [-w / 2, 0.42], [-w / 2, H.base - 0.1]], { caps: true }); continue; }
    if (kind === 'strip') { M.use(LAYER.POWDER, tint).sweep(l, [[w / 2, 0], [w * 0.3, 0.11], [-w * 0.3, 0.11], [-w / 2, 0]], { smooth: true, caps: true }); continue; }
    if (kind === 'inlay') { M.use(LAYER.STONE, tint); ribbon(M, l, w, H.path + 0.024); continue; }
    if (kind === 'gully') { // two rows of small dark bricks
      M.use(LAYER.PLAIN, '#3f3e3d'); ribbon(M, l, w, H.path + 0.024); for (const p of along(l, 0.21, { closed: false })) for (const e of [-1, 1]) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.STONE, tint, 0.1).quad([-0.098, H.path + 0.028, e * w * 0.25 + w * 0.225], [0.098, H.path + 0.028, e * w * 0.25 + w * 0.225], [0.098, H.path + 0.028, e * w * 0.25 - w * 0.225], [-0.098, H.path + 0.028, e * w * 0.25 - w * 0.225]); continue;
    }
    if (kind === 'drain' || kind === 'slot') { M.use(LAYER.PLAIN, tint); ribbon(M, l, w, H.path + 0.028); continue; }
    M.use(LAYER.MARK, tint); ribbon(M, l, w, H.mark);
  }
  for (const [line, d, len] of BAYROWS) {
    const far = shift(line, d); M.use(LAYER.MARK, '#e9e7e1');
    ribbon(M, line, 0.1, H.mark); ribbon(M, far, 0.1, H.mark);
    for (const p of along(line, len)) ribbon(M, [[p[0], p[1]], [p[0] + p[3] * d, p[1] - p[2] * d]], 0.1, H.mark);
  }
  for (const [line, gap] of [...STONES, ...E.STONES]) for (const p of along(line, gap)) M.use(LAYER.STUCCO, '#e9e7e1', 0.05).cyl(p[0], p[1], 0, 0.24 + 0.08 * M.rand(), 0.19, 0.12, 7);
  for (const [x0, y0, x1, y1] of POLES) M.use(LAYER.POWDER, '#e8eaea').tube([[x0, y0, 0.12 + 0.1 * M.rand()], [x1, y1, 0.12 + 0.1 * M.rand()]], 0.085, 7);
}

/** Band of uneven width along a line. */
function ragged(line, w, wild = 0.5) {
  const l = spline(line, { step: 0.8, straight: 1e9 }), side = (s) => l.map(([x, y], i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], k = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r = (w / 2) * (1 + wild * 2 * (fbm(x / 1.7 + s * 9, y / 1.7, 2) - 0.5)) * (i === 0 || i === l.length - 1 ? 0.3 : 1); return [x + (s * (b[1] - a[1]) * r) / k, y - (s * (b[0] - a[0]) * r) / k]; });
  return ccw([...side(1), ...side(-1).reverse()]);
}

/** Low bank of broken stone or spoil. */
function mound(C, M, ring, h, tones) {
  const w = Math.min(1.4, Math.sqrt(Math.abs(area(ring))) / 3), edge = edgeDistance([ring], w);
  M.use(LAYER.RUBBLE, tones[1]).terrain(ring, 0.5, (x, y) => H.base - 0.02 + h * Math.sqrt(edge(x, y) / w) * (0.25 + 1.4 * fbm(x / 0.8, y / 0.8, 2)), { tones, tint: (x, y) => 1.7 * fbm(x / 0.9 + 3, y / 0.9, 3) - 0.35 });
  C.paved.push({ ring, holes: [] });
}
/** Cut stems thrown together: they lie every way, close in the middle and scattered at the edge. */
function brush(M, x, y, r, tones) {
  for (let i = 0, n = Math.round(34 * r * r); i < n; i++) {
    const d = r * M.rand() ** 0.75 * (0.7 + 0.6 * fbm(x + i, y, 1)), a = i * 2.39996, X = x + Math.cos(a) * d * 1.15, Y = y + Math.sin(a) * d * 0.85, l = 0.3 + 0.7 * M.rand(), w = 0.012 + 0.02 * M.rand() ** 2, z = 0.04 + 0.22 * M.rand() * Math.max(0, 1 - d / r);
    M.use(LAYER.POWDER, tones[i % tones.length]).at(X, Y, 1, 0, 0).boxAt(0, 0, z - 0.03, z + 0.015, l, w * 1.6, fbm(X / 2, Y / 2, 1) * 9 + (M.rand() - 0.5) * 1.6);
  }
}
/** Loose stones: many small, a few larger. */
function stones(M, x, y, r, tones) {
  for (let i = 0, n = Math.round(9 * r * r) + 4; i < n; i++) {
    const d = r * M.rand() ** 0.7, a = i * 2.39996, q = 0.1 + 0.3 * M.rand() ** 3;
    boulder(M.use(LAYER.STUCCO, tones[i % tones.length], 0.08).at(x + Math.cos(a) * d, y + Math.sin(a) * d, Math.cos(i), Math.sin(i), 0), q * (1 + 0.4 * M.rand()), q * 0.8, q * (0.5 + 0.4 * M.rand()), 4);
  }
}
const area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

function field(C, M) {
  for (const [gauge, w, pts] of FIELD.tracks) { // worn grass, broken where it has closed again
    const l = spline(pts, { step: 1.2, straight: 1e9 });
    M.use(LAYER.GRASS, '#908a63');
    for (const s of gauge ? [-0.5, 0.5] : [0]) for (const q of stretches(shift(l, s * gauge), (p) => fbm(p[0] / 3.1 + s * 9, p[1] / 3.1, 2) > 0.4, 0.8)) if (q.k && pathLength(q.line) > 2) M.cap(ragged(q.line, w, 1.1), [], H.base + 0.012);
    C.strip(l, gauge + 1);
  }
  for (const [w, pts, tint] of FIELD.worn) { const r = ragged(pts, w, 1); M.use(LAYER.RUBBLE, tint).cap(r, [], H.base + 0.014); C.paved.push({ ring: r, holes: [] }); }
  for (const [w, h, pts, tones] of FIELD.stone) mound(C, M, ragged(pts, w, 0.8), h, tones);
  for (const [ring, h, tones] of FIELD.heaps) mound(C, M, fray(ccw(ring), 0.7), h, tones);
  for (const [x, y, r] of FIELD.brush) brush(M, x, y, r, ['#8f8272', '#a89b8e', '#b9aea4', '#75695b']);
  for (const [x, y, r] of FIELD.stones) stones(M, x, y, r, ['#a19a8c', '#c2bcae', '#dcd8cd', '#86806f']);
  for (const [x, y, r, h, tint] of FIELD.bushes) for (let i = 0, n = Math.round(r * r * 1.5), t = new THREE.Color(tint); i < n; i++) { // a clump: tall in the middle
    const d = Math.sqrt((i + 0.5) / n), a = i * 2.4 + x, k = 1 - 0.55 * d * d;
    C.tufts.push([x + Math.cos(a) * d * r, y + Math.sin(a) * d * r * 0.85, H.base - 0.05, (0.5 + 0.5 * M.rand()) * (0.6 + 0.5 * k), M.rand() < 0.25 ? 3 : 2, false, h * k * (0.75 + 0.5 * M.rand()), t]);
  }
}

/** What stands in the yards: round planters, benches, cabinets, plinths and mats; the garage ramp and the annex beside W4. */
export function buildYards(C) {
  const P = C.part('', 'yards'), M = P.M; P.group = 'ground';
  for (let i = 0; i < POTS.length; i += 2) {
    const [x, y] = [POTS[i], POTS[i + 1]];
    M.use(LAYER.STUCCO, '#6b645e', 0.12).cyl(x, y, 0, 0.5, 0.29, 0.35, 14, { top: false }).use(LAYER.STUCCO, '#7a736c').sweep(ellipse(x, y, 0.35, 0.35, 0, 14), [[0, 0.44], [0.025, 0.44], [0.025, 0.5], [-0.05, 0.5], [-0.05, 0.42]], { closed: true, smooth: true }).use(LAYER.SOIL, '#4c4033').cyl(x, y, 0.4, 0.43, 0.3, 0.3, 12).cyl(x, y, 0.1, 0.11, 0.27, 0.27, 12, { top: false, bottom: true }); // the last one only for the shadow at its foot
    C.tufts.push([x, y, 0.36, 0.3 + 0.12 * M.rand(), i % 3 ? 0 : 3, false, 0.4 + 0.35 * M.rand()]);
    C.addBlocker(ellipse(x, y, 0.35, 0.35, 0, 8), 0, C.walkBlockers, [], { top: 0.5 });
  }
  for (const [kind, x, y, long, wide, h, deg, tint] of BLOCKS) {
    const F = () => M.at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), 0), l = long / 2, w = wide / 2;
    if (kind === 'box' && h > 1) F().use(LAYER.CONCRETE, '#b4b2ac').box(-l - 0.08, l + 0.08, 0, 0.12, -w - 0.08, w + 0.08, BOTTOM).use(LAYER.PANEL, tint).box(-l, l, 0.12, h - 0.08, -w, w, BOTTOM).use(LAYER.POWDER, tint).box(-l - 0.05, l + 0.05, h - 0.08, h, -w - 0.05, w + 0.05);
    else if (kind === 'box') F().use(LAYER.STUCCO, tint).box(-l, l, 0, h, -w, w, BOTTOM);
    if (kind === 'pad') F().use(LAYER.STONE, tint).box(-l, l, 0, H.path + 0.012 + h, -w, w, BOTTOM);
    if (kind === 'rim') { F().use(LAYER.POWDER, '#3f4f47').box(-l, l, 0, H.path + 0.02, -w, w, BOTTOM).use(LAYER.CONCRETE, tint); for (const q of [-1, 1]) F().box(-l, l, 0, H.path + h, q * (w - 0.09) - 0.09, q * (w - 0.09) + 0.09, BOTTOM).box(q * (l - 0.09) - 0.09, q * (l - 0.09) + 0.09, 0, H.path + h - 0.002, -w, w, BOTTOM); } // inspection chamber in a lawn: a pale rim round the cover
    if (kind === 'round') M.use(LAYER.STONE, tint).cyl(x, y, 0, H.path + 0.012 + h, long, long, 20);
    if (kind === 'mat') F().use(LAYER.RUBBER, tint).box(-l, l, 0, H.path + 0.03 + h, -w, w, BOTTOM);
    if (kind === 'bench') { // boards on two blocks
      const n = Math.max(3, Math.round(wide / 0.14)); F().use(LAYER.TIMBER, tint); for (let i = 0; i < n; i++) F().box(-l, l, h - 0.05, h, -w + (i * wide) / n + 0.01, -w + ((i + 1) * wide) / n - 0.01);
      F().use(LAYER.CONCRETE, '#a9a7a1'); for (const s of [-l + 0.35, l - 0.35]) F().box(s - 0.14, s + 0.14, 0, h - 0.05, -w + 0.05, w - 0.05, BOTTOM);
    }
    if (kind === 'frame') { F().use(LAYER.POWDER, tint); for (const s of [-1, 1]) { F().box(-l, l, h - 0.1, h, s > 0 ? w - 0.1 : -w, s > 0 ? w : -w + 0.1).box(s > 0 ? l - 0.1 : -l, s > 0 ? l : -l + 0.1, h - 0.1, h, -w, w); for (const q of [-1, 1]) F().box(s * (l - 0.05) - 0.05, s * (l - 0.05) + 0.05, 0, h - 0.1, q * (w - 0.05) - 0.05, q * (w - 0.05) + 0.05, BOTTOM); } }
    if (kind === 'post') M.use(LAYER.POWDER, tint).cyl(x, y, 0, h - 0.05, long, long, 12, { top: false }).cyl(x, y, h - 0.05, h, long, long * 0.6, 12);
    if (kind === 'drum') M.use(LAYER.CONCRETE, tint).cyl(x, y, 0, h, long, long, 26).use(LAYER.GALV, '#7d8184').cyl(x, y, h, h + 0.05, 0.36, 0.36, 18);
    if (kind === 'tank') M.use(LAYER.POWDER, tint, 0.12).cyl(x, y, 0, h - 0.3, long, long, 28, { top: false }).cyl(x, y, h - 0.3, h, long, long * 0.3, 28).cyl(x, y, h - 0.02, h + 0.08, long * 0.28, long * 0.28, 16).use(LAYER.POWDER, '#c9cbc9'), [0.8, 1.6, 2.4].forEach((z) => M.sweep(ellipse(x, y, long, long, 0, 28), [[0, z], [0.03, z + 0.03], [0, z + 0.06]], { closed: true }));
    if (kind === 'ball') M.use(LAYER.STUCCO, tint).grid(16, 9, (u, v) => { const a = u * 6.28319, e = -0.9 + v * 2.47; return [x + Math.cos(a) * Math.cos(e) * long, y + Math.sin(a) * Math.cos(e) * long, long * (0.78 + Math.sin(e))]; });
    if (h > 0.3 || kind === 'ball') C.addBlocker(kind === 'ball' || kind === 'drum' || kind === 'post' || kind === 'tank' ? ellipse(x, y, long, long, 0, 10) : [[-l, -w], [l, -w], [l, w], [-l, w]].map(([s, t]) => [x + s * Math.cos(deg * D2R) - t * Math.sin(deg * D2R), y + s * Math.sin(deg * D2R) + t * Math.cos(deg * D2R)]), 0, C.walkBlockers, [], { top: Math.max(h, 0.5) });
  }
  buildGarage(C);
}
