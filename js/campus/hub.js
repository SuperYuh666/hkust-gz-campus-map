// The hub (嗨呗天地 stands beside it): one curving slab on two levels with white bands, planting between their lips,
// a glazed storey behind, five arms that widen into terraces between the wings, and the roof garden with its drum, tent
// and stepped seating.
// Outlines are traced from the reference views (data/core-plan.js); storey heights and the glazing are fitted to them.
import * as THREE from 'three';
import { Face, LAYER, TONE, ROOM, BACK, LEFT, RIGHT, TOP, BOTTOM, along, railing, hedge } from '../build/facade.js';
import { spline, ellipse, shift, strip, blend, resample, scatter, pathLength, edgeDistance, fbm, cut as piece } from '../build/shape.js';
import { roomAttr } from '../materials/glass.js';
import { ccw } from './campus.js';
import { pointInRing } from '../geo-utils.js';
import * as PLAN from '../data/core-plan.js';
import { GROUND } from './tones.js';

const { roof: RF, first: F1, drum: DR, lantern: LT, canopy: CN, seats: ST } = PLAN.LEVEL, { EDGE } = PLAN;
const WHITE = '#f1eee5', SOFFIT = '#d6d9d8', MULLION = '#e8eaea', PAVE = '#c6c7c5', DECK = '#5f5457', DECK_PALE = '#958983', GRASS = GROUND.roof;
const RED = new THREE.Color('#8fa565'), MAGENTA = new THREE.Color('#6b8f4e'); // leaves of the climbers; how red they are sets the colour of the flowers (materials/foliage.js)

// the lower slab arches up where the channel passes under the building
const ARCHES = [[-28.5, -23.5, 8.5, 1.35], [-12.6, 8.6, 7, 1.0]];
const lift = (x, y) => ARCHES.reduce((s, [a, b, r, h]) => s + h * Math.exp(-(((x - a) ** 2 + (y - b) ** 2) / (r * r))), 0);
const lifted = (path) => path.map((p) => [p[0], p[1], lift(p[0], p[1])]);

/** Lawn on the roof or in the garden: grass with a narrow pale edge. */
export function lawn(M, ring, h, { tone = GRASS, holes = [], kerb = 0.09, rise = 0.06, edge = '#d6d6d0' } = {}) {
  const r = ccw(ring);
  M.use(LAYER.GRASS, tone).cap(r, holes, h + rise);
  if (h < 0.5) M.onLawn?.(r);
  if (kerb) M.use(LAYER.CONCRETE, edge).sweep(r, [[kerb, h - 0.02], [kerb, h + rise + 0.015], [0, h + rise + 0.015], [0, h + rise - 0.01]], { closed: true });
}

/** Stepped seating between a front and a back line. `bed` [f0, f1, u0, u1]: planting box across and along the rows. */
export function seating(C, P, { front, back, bed = null, rails = [], top = ST }, base, { rows = 4, tone = DECK, n = 28, reach = 0.46, guard = true } = {}) {
  const M = P.M, A = resample(spline(front, { step: 0.6 }), n), B = resample(spline(back, { step: 0.6 }), n), d = (top - base) / rows;
  const cut = (f) => blend(A, B, f);
  M.use(LAYER.TIMBER, tone);
  for (let i = 0; i < rows; i++) {
    const f0 = (reach * i) / (rows - 1), f1 = i === rows - 1 ? 1 : (reach * (i + 1)) / (rows - 1), a = cut(f0), h = base + d * (i + 1);
    M.use(LAYER.TIMBER, tone);
    strip(M, a, cut(f1), h);
    const o = (B[0][0] - A[0][0]) * (A[1][1] - A[0][1]) - (B[0][1] - A[0][1]) * (A[1][0] - A[0][0]) > 0; // B lies to the right of A: the riser faces left
    M.use(LAYER.TIMBER, '#4d3f3c').sweep(o ? a.slice().reverse() : a, [[0, h - d], [0, h]], {});
    M.use(LAYER.POWDER, '#a4958c').sweep(o ? a.slice().reverse() : a, [[0.02, h - 0.035], [0.02, h + 0.004], [-0.04, h + 0.004]], {});
  }
  // white outer wall and cheeks
  const right = (B[0][0] - A[0][0]) * (A[1][1] - A[0][1]) - (B[0][1] - A[0][1]) * (A[1][0] - A[0][0]) > 0, out = right ? B : B.slice().reverse();
  M.use(LAYER.GRC, WHITE).sweep(out, [[0.05, base - 0.05], [0.05, top + 0.12], [-0.1, top + 0.12], [-0.1, top]], { smooth: true });
  for (const [p, q, flip] of [[A[0], B[0], right], [A[n], B[n], !right]]) {
    const f = flip ? Face.between(P, p, q) : Face.between(P, q, p), L = f.len, at = (k) => (flip ? k * L : (1 - k) * L);
    for (let i = 0; i < rows; i++) {
      const k0 = (reach * i) / (rows - 1), k1 = i === rows - 1 ? 1 : (reach * (i + 1)) / (rows - 1), s0 = Math.min(at(k0), at(k1)), s1 = Math.max(at(k0), at(k1));
      f.M.use(LAYER.GRC, WHITE).box(s0, s1, base - 0.05, base + d * (i + 1) + 0.12, -0.06, 0.06, BOTTOM);
    }
  }
  if (guard) railing(P, spline([cutEnd(A[0], B[0], reach), ...B, cutEnd(A[n], B[n], reach)], { step: 9 }), top + 0.1, { height: 1.05, post: 1.7, fill: 'bars' });
  for (const u of rails) { // handrails down the steps
    const i = Math.round(u * n), a = A[i], b = cut(reach)[i];
    M.use(LAYER.POWDER, WHITE).tube([[a[0], a[1], base + d + 0.9], [b[0], b[1], top + 0.95]], 0.03, 6);
    for (let k = 0; k <= 3; k++) { const x = a[0] + ((b[0] - a[0]) * k) / 3, y = a[1] + ((b[1] - a[1]) * k) / 3, h = base + d + 0.9 + ((top + 0.05 - base - d) * k) / 3; M.cyl(x, y, h - 0.95, h, 0.022, 0.022, 6, { top: false }); }
  }
  if (bed) {
    const [f0, f1, u0, u1] = bed, a = cut(f0).slice(Math.round(u0 * n), Math.round(u1 * n) + 1), b = cut(f1).slice(Math.round(u0 * n), Math.round(u1 * n) + 1), ring = ccw([...a, ...b.slice().reverse()]);
    M.use(LAYER.TIMBER, '#5a4b46').sweep(ring, [[0.04, base + d], [0.04, top + 0.22], [-0.05, top + 0.22], [-0.05, top + 0.1]], { closed: true });
    M.use(LAYER.SHRUB, '#5e7d3d').cap(ring, [], top + 0.5).sweep(ring, [[-0.05, top + 0.1], [0.02, top + 0.3], [0, top + 0.5]], { closed: true });
    for (const p of along(blend(a, b, 0.5), 0.8)) C.tufts.push([p[0], p[1], top + 0.35, 0.5, 0]);
  }
  C.solid(P.key, ccw([...A, ...B.slice().reverse()]), base, top, { walk: false });
}
const cutEnd = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];

/**
 * Edge of a slab: cast panels, hollow-cheeked, their foot turned in; behind it a level soffit with spotlights and a board that comes down to the
 * ceiling. On top a guard of thin flat bars, where it is `planted` with white boxes of bougainvillea behind it.
 */
function slabEdge(C, P, path, { foot, top, deck, soffit, ceiling, at }, { planted = false, out: o = 0, ends = false } = {}) {
  const M = P.M, low = soffit - ceiling < 0.5;
  M.use(LAYER.GRC, WHITE).sweep(path, [[o - 0.28, foot + 0.03], [o + 0.02, foot], [o + 0.03, foot + 0.05], [o - 0.005, foot + 0.5], [o - 0.04, foot + 1], [o - 0.05, top], [o - 0.2, top], [o - 0.2, deck]], { smooth: true, su: 3.6 / EDGE.panel });
  M.use(LAYER.POWDER, SOFFIT).sweep(path, [[o - at - (low ? 0 : 0.12), ceiling], [o - at, soffit], [o - 0.28, soffit]], { smooth: true });
  if (low) M.use(LAYER.POWDER, '#eff1f0').sweep(path, [[o - at - 0.1, ceiling - 0.006], [o - at + 0.07, ceiling - 0.006], [o - at + 0.07, ceiling + 0.055], [o - at, ceiling + 0.055]], { smooth: true });
  if (ends) M.use(LAYER.POWDER, WHITE).sweep([path[0], path[1]], [[o - 0.62, foot], [o, foot], [o, top], [o - 0.62, top], [o - 0.62, foot]], { caps: true });
  for (const p of along(path, EDGE.spots)) {
    const x = p[0] + p[3] * (o - 0.34), y = p[1] - p[2] * (o - 0.34), h = p[5] + soffit;
    M.use(LAYER.POWDER, '#222425').cyl(x, y, h - 0.05, h, 0.026, 0.026, 5, { top: false }).use(LAYER.POWDER, '#f0f2f2').cyl(x, y, h - 0.21, h - 0.05, 0.042, 0.042, 7, { bottom: true });
  }
  railing(P, path, top, { t: o - 0.13, height: EDGE.rail, post: EDGE.panel, fill: 'bars', grip: [0.03, 0.024] });
  if (!planted) return;
  if (top - deck > 0.3) M.use(LAYER.CONCRETE, '#d8d8d3').sweep(path, [[o - 0.2, top - 0.02], [o - 1, top - 0.02], [o - 1, deck]], {});
  for (const p of along(path, 2.15)) M.at(p[0], p[1], p[2], p[3], p[5]).use(LAYER.POWDER, '#eef0ef').box(-0.68, 0.68, top - 0.03, top + 0.43, o - 0.76, o - 0.32, BOTTOM);
  const put = (p, t, h, ...rest) => C.tufts.push([p[0] + p[3] * t, p[1] - p[2] * t, p[5] + h, ...rest]), front = (p) => Math.atan2(p[3], p[2]), tone = low ? RED : MAGENTA;
  for (const p of along(path, 0.62)) put(p, o - 0.2 - 0.12 * M.rand(), top + 0.44 + 0.2 * M.rand(), 0.86 + 0.3 * M.rand(), low || M.rand() < 0.3 ? 6 : 10, false, 0, tone, front(p) + 0.5 * (M.rand() - 0.5)); // over the boxes and through the bars
  for (const p of along(path, 0.9)) if (M.rand() < 0.84) put(p, o + 0.05, top + 0.06, 0.4 + 0.9 * M.rand() ** 2, 7 + Math.floor(2 * M.rand()), false, 0, tone, front(p) + 0.24 * (M.rand() - 0.5)); // shoots over the edge, a few of them long
}

/** Where a path passes the line across the direction (ux, uy) at the distance `s` from the point `o`. */
function passing(path, [ox, oy], [ux, uy], s) {
  for (let i = path.length - 1; i > 0; i--) {
    const a = (path[i][0] - ox) * ux + (path[i][1] - oy) * uy - s, b = (path[i - 1][0] - ox) * ux + (path[i - 1][1] - oy) * uy - s;
    if (a >= 0 !== b >= 0) { const f = a / (a - b); return [path[i][0] + (path[i - 1][0] - path[i][0]) * f, path[i][1] + (path[i - 1][1] - path[i][1]) * f]; }
  }
  return null;
}
/**
 * Ceiling of an arm: white slats square across it, dark above them. `a`, `b`: its two edges, both from the hub outwards; `d`: how far it stays away
 * from them. It ends where the arm widens towards the hub. Returns the outline of the opening.
 */
function slatted(M, a, b, h, d) {
  const [step, w, deep] = EDGE.slats, A = shift(a, -d), B = shift(b, d), mid = (k) => { const p = piece(A, k, k + 0.1)[0], q = piece(B, k + pathLength(B) - pathLength(A), 1e3)[0]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; };
  const l = pathLength(A), o = mid(l - 0.2), i = mid(l - 9), k = Math.hypot(o[0] - i[0], o[1] - i[1]), u = [(o[0] - i[0]) / k, (o[1] - i[1]) / k], p = [], q = []; let wide = 0;
  for (let s = 3; s > -40; s -= step) {
    const x = passing(A, o, u, s), y = passing(B, o, u, s), g = x && y && Math.hypot(x[0] - y[0], x[1] - y[1]);
    if (!g) { if (p.length) break; continue; }
    wide ||= g; if (g > 1.3 * wide) break;
    p.push(x); q.push(y);
  }
  const hole = ccw([...p, ...q.slice().reverse()]), n = p.length;
  M.use(LAYER.PLASTER, '#26292a').cap(hole, [], h + 0.42, { up: false }).sweep(hole.slice().reverse(), [[0, h], [0, h + 0.42]], { closed: true });
  M.use(LAYER.POWDER, '#7c4a43'); for (const f of [0.24, 0.7]) M.tube(blend(p, q, f).filter((_, i) => i % 12 === 0 || i === n - 1).map((c) => [c[0], c[1], h + 0.27]), 0.05, 5);
  M.use(LAYER.POWDER, '#f0f1f0');
  for (let i = 1; i < n - 1; i++) { const [x, y] = p[i], u = q[i][0] - x, v = q[i][1] - y, k = Math.hypot(u, v); M.at(x, y, u / k, v / k, h).box(0, k, 0, deep, -w / 2, w / 2, TOP | LEFT | RIGHT); }
  return hole;
}

export function buildHub(C) {
  const key = 'HUB', P = C.part(key), M = P.M;
  const water = PLAN.CHANNEL;

  // ---- outlines
  const runs = PLAN.HUB_RUNS.map((r) => {
    const path = spline(r.pts, { step: 1.05 }), near = (p) => path.reduce((m, q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1];
    const i0 = near(r.body[0]), i1 = near(r.body[1]);
    return { ...r, path, body: path.slice(i0, i1 + 1), head: path.slice(0, i0 + 1), tail: path.slice(i1) };
  });
  const OUTLINE = runs.flatMap((r) => [r.ends[0], ...r.path, r.ends[1], ...r.to]), BODY = runs.flatMap((r) => r.body);
  // the terrace over the lobby of W1 is a piece of its own, taken away when the building is shown cut open
  const L = C.part(key, 'lobby'), over = runs.findIndex((r) => r.front), next = runs[over + 1], own = (r, i) => (r.front && i ? L : r === next && !i ? L : P); L.onMeshes = (m) => C.cutaway.push(...m);
  const TERRACE = [runs[over].path.at(-1), runs[over].ends[1], ...runs[over].to, next.ends[0], next.path[0]], ROOF = runs.flatMap((r) => [...(r === next ? [] : [r.ends[0]]), ...r.path, ...(r.front ? [] : [r.ends[1], ...r.to])]);
  const G2 = shift(BODY, -2.3, { closed: true });

  // the south-west lobe has no first-floor band where the outer stair climbs round it
  const R3 = runs[2], up = R3.path.findIndex((p) => Math.hypot(p[0] + 62.4, p[1] + 19.1) < 0.8), low = R3.path.findIndex((p) => Math.hypot(p[0] + 57.4, p[1] + 38.2) < 0.9);
  const stairLine = R3.path.slice(up, low + 1);
  const F1EDGE = runs.flatMap((r) => [r.ends[0], ...(r === R3 ? [...r.path.slice(0, up), ...shift(stairLine, -2.2), ...r.path.slice(low)] : r.path), ...(r.front || [r.ends[1], ...r.to])]);

  // ---- slabs
  const oculus = ellipse(PLAN.OCULUS.x, PLAN.OCULUS.y, PLAN.OCULUS.a, PLAN.OCULUS.b, PLAN.OCULUS.rot, 56);
  const oc1 = ellipse(PLAN.OCULUS.x, PLAN.OCULUS.y, PLAN.OCULUS.a - 0.5, PLAN.OCULUS.b - 0.5, PLAN.OCULUS.rot, 56), cwise = (r) => r.slice().reverse();
  M.use(LAYER.SLABS, PAVE).cap(ROOF, [cwise(oculus)], RF, { ang: -0.5 }); L.M.use(LAYER.SLABS, PAVE).cap(TERRACE, [], RF, { ang: -0.5 });
  M.use(LAYER.SLABS, '#bdbebc').cap(F1EDGE, [cwise(oc1)], F1);
  // ceilings: their outlines keep behind the boards of the edges and end on the walls of the wings; those of the arms are slatted
  const on = (p, q, d) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] + ((q[0] - p[0]) / l) * d, p[1] + ((q[1] - p[1]) / l) * d]; };
  const under = (d, first) => runs.flatMap((r, i) => {
    const prev = runs[(i + 4) % 5], line = first && r === R3 ? [...shift(r.path.slice(0, up + 1), -d), ...shift(stairLine, -2.2 - d), ...shift(r.path.slice(low), -d)] : shift(r.path, -d);
    return [...(prev.front ? [] : [on(r.ends[0], prev.to[1], d)]), ...line, ...(!r.front ? [on(r.ends[1], r.to[0], d), ...r.to] : first ? [on(r.front[0], r.front[1], d), on(r.front[1], r.front[0], d)] : [])];
  });
  const arms = (z, skip) => runs.flatMap((r, i) => (skip && r.glazed ? [] : [cwise(slatted(M, r.tail, runs[(i + 1) % 5].head.slice().reverse(), z.ceiling, z.at + 0.3))]));
  M.use(LAYER.PANEL, SOFFIT).cap(under(EDGE.roof.at + 0.11), [cwise(oculus), ...arms(EDGE.roof, true)], EDGE.roof.ceiling, { up: false }); L.M.use(LAYER.PANEL, SOFFIT).cap(TERRACE, [], 9.72, { up: false });
  { const holes = arms(EDGE.first); M.use(LAYER.PANEL, SOFFIT).cap(under(EDGE.first.at - 0.02, true), [cwise(oc1), ...holes], (x, y) => EDGE.first.ceiling + lift(x, y), { up: false }); }
  M.use(LAYER.POWDER, SOFFIT).sweep([runs[over].path.at(-1), next.path[0]], [[0, EDGE.roof.ceiling], [0, 9.72]], {}); // the ceiling over the lobby is higher
  M.use(LAYER.GRC, WHITE).sweep(lifted(shift(stairLine, -2.2)), [[-0.9, EDGE.first.ceiling], [0, EDGE.first.ceiling], [0, F1]], { smooth: true, su: 3.6 / EDGE.panel }); // beside the outer stair
  for (const r of runs) {
    slabEdge(C, P, r.path, EDGE.roof, { planted: r.planted });
    const l = lifted(r.path);
    if (r !== R3) slabEdge(C, P, l, EDGE.first, { out: 0.12 });
    else {
      slabEdge(C, P, l.slice(0, up + 1), EDGE.first, { planted: true, out: 0.12 });
      slabEdge(C, P, l.slice(low), EDGE.first, { planted: true, out: 0.12, ends: true });
    }
    for (const [i, [t, u]] of [[[r.ends[0], r.path[0]]], [[r.path[r.path.length - 1], r.ends[1]], r.front && [r.path[r.path.length - 1], r.front[0]]]].entries()) { slabEdge(C, own(r, i), t, EDGE.roof); slabEdge(C, P, u || t, EDGE.first, { out: 0.12 }); } // short returns to the wings
  }
  for (const l of PLAN.ROOF_DRAINS) M.use(LAYER.POWDER, '#aab0cb').sweep(spline(l, { step: 0.8 }), [[0.08, RF + 0.075], [-0.08, RF + 0.075]], {}); // drains in the lawns, parallel to the edge

  // ---- glazed first floor
  P.G.use(0, '#cbd8d6').roomType(roomAttr(ROOM.LOBBY, 5, 4.1, 9, 4)).sweep(G2, [[0, F1], [0, 9.72]], { closed: true, smooth: true });
  M.use(LAYER.POWDER, MULLION);
  for (const p of along(G2, 1.22, { closed: true })) M.at(p[0], p[1], p[2], p[3], 0).box(-0.055, 0.055, F1, 9.72, 0, 0.24, BACK | TOP | BOTTOM);
  M.sweep(G2, [[0, 8.82], [0.1, 8.82], [0.1, 8.9], [0, 8.9]], { closed: true });

  // ---- ground floor: glass walls set back under the slab, round columns outside
  for (const [i, w] of PLAN.HUB_WALLS.entries()) {
    const r = spline(w, { closed: true, step: 1.3 });
    P.G.use(0, '#c2cfcd').roomType(roomAttr(ROOM.LOBBY, 6, 4.5, 11, 6 + i)).sweep(r, [[0, 0.12], [0, 5.6]], { closed: true, smooth: true });
    M.use(LAYER.POWDER, MULLION);
    for (const p of along(r, 1.5, { closed: true })) M.at(p[0], p[1], p[2], p[3], 0).box(-0.045, 0.045, 0, 5.6, 0, 0.17, BACK | TOP | BOTTOM);
    M.use(LAYER.CONCRETE, '#cfcfca').sweep(r, [[0.2, -0.05], [0.2, 0.14], [0, 0.14]], { closed: true });
    const item = C.solid(key, r, 0, 4.6, { pick: false });
    if (i === 0) C.walkItems.set(key, item);
  }
  const post = (x, y, r, h0, h1, tone = WHITE) => { if (!pointInRing(x, y, water) && !PLAN.HUB_WALLS.some((w) => pointInRing(x, y, w))) M.use(LAYER.GRC, tone).cyl(x, y, h0, h1, r, r, 16, { top: false }); };
  for (const p of along(shift(BODY, -1.5, { closed: true }), 8.4, { closed: true })) post(p[0], p[1], 0.34, -0.03, 4.4 + lift(p[0], p[1]));

  // ---- arms: they span the ways between the wings without a column (capture, video of the approach); two of them are glazed corridors on the first floor
  for (const [i, r] of runs.entries()) {
    const next = runs[(i + 1) % runs.length], a = r.path[r.path.length - 1], b = next.path[0], back = r.to;
    own(r, 1).M.use(LAYER.POWDER, '#7b7f80').sweep([a, b], [[0.05, RF + 0.012], [-0.05, RF + 0.012]], {}); // joint where the terrace begins
    if (!r.front) for (const f of [0.12, 0.88]) for (const g of [0.3, 0.8]) { // columns below the terrace
      const p = [0, 1].map((k) => a[k] + (b[k] - a[k]) * f + (back[f < 0.5 ? 0 : 1][k] - (f < 0.5 ? a : b)[k]) * g);
      post(p[0], p[1], 0.3, -0.03, 4.3);
      M.use(LAYER.POWDER, WHITE).cyl(p[0], p[1], F1, 9.75, 0.15, 0.15, 10, { top: false });
    }
    if (!r.glazed) continue;
    const far = (p, q) => { const l = Math.hypot(back[1][0] - back[0][0], back[1][1] - back[0][1]), n = [(back[1][1] - back[0][1]) / l, -(back[1][0] - back[0][0]) / l], d = (p[0] - back[0][0]) * n[0] + (p[1] - back[0][1]) * n[1], v = [q[0] - p[0], q[1] - p[1]], m = Math.hypot(...v) || 1, k = d / Math.min(-0.5 * m, v[0] * n[0] + v[1] * n[1]); return [p[0] - v[0] * k, p[1] - v[1] * k]; };
    for (const [line, flip] of [[r.tail, false], [next.head, true]]) {
      const e = flip ? line.slice().reverse() : line, m = e.length, g = shift([...e, far(e[m - 1], e[m - 4])], flip ? 1.05 : -1.05), w = flip ? g.slice().reverse() : g;
      P.T.use(0, '#c9d8da').sweep(w, [[0, F1 + 0.08], [0, 9.7]], { smooth: true });
      M.use(LAYER.POWDER, WHITE);
      for (const p of along(w, 1.2)) M.at(p[0], p[1], p[2], p[3], 0).box(-0.045, 0.045, F1, 9.72, -0.09, 0.09, TOP | BOTTOM);
      for (const h of [F1 + 0.04, 8.75]) M.sweep(w, [[0.06, h - 0.05], [0.06, h + 0.05], [-0.06, h + 0.05], [-0.06, h - 0.05], [0.06, h - 0.05]], { smooth: true });
    }
  }
  outerStair(P, stairLine);
  roofGarden(C, P);
  drum(C, P);
  tent(C, P);

  // ---- oculus: white ring through both slabs with a guard rail
  M.use(LAYER.GRC, WHITE).sweep(cwise(oculus), [[-0.4, EDGE.roof.ceiling], [0, 9], [0, 11.3], [-0.35, 11.3], [-0.35, RF]], { closed: true, smooth: true });
  M.use(LAYER.GRC, WHITE).sweep(cwise(oc1), [[-0.4, EDGE.first.ceiling], [0, 4.3], [0, 6.1], [-0.3, 6.1], [-0.3, F1]], { closed: true, smooth: true });
  railing(P, cwise(oculus), 11.3, { closed: true, t: -0.18, height: 1.15, post: 1.3, fill: 'bars' });
  railing(P, cwise(oc1), 6.1, { closed: true, t: -0.18, height: 0.95, post: 1.3, fill: 'bars' });
  const oc2 = shift(oculus, 2.4, { closed: true });
  P.G.use(0, '#b9c6c5').roomType(roomAttr(ROOM.LOBBY, 5, 4.1, 8, 9)).sweep(cwise(oc2), [[0, F1], [0, 9.72]], { closed: true, smooth: true });
  M.use(LAYER.POWDER, MULLION);
  for (const p of along(cwise(oc2), 1.3, { closed: true })) M.at(p[0], p[1], p[2], p[3], 0).box(-0.05, 0.05, F1, 9.72, 0, 0.2, BACK | TOP | BOTTOM);

  // ---- simplified volumes
  C.solid(key, ROOF, 4.1, RF, { holes: [oculus], walk: false }); { const n = C.pickables.length; C.solid(key, TERRACE, 9.6, RF, { walk: false }); C.cutaway.push(...C.pickables.slice(n)); }
  const D = PLAN.DRUM, N = PLAN.LANTERN, T = PLAN.TENT;
  C.solid(key, ellipse(D.x, D.y, D.a, D.b, D.rot, 32), RF, DR, { walk: false });
  C.solid(key, ellipse(N.x, N.y, N.a, N.b, N.rot, 28), DR, LT, { walk: false });
  C.solid(key, ellipse(T.x, T.y, T.a * 0.8, T.b * 0.8, T.rot, 20), 14.8, 16.4, { walk: false });
  C.addFootprint(key, OUTLINE);
  C.anchors.set(key, { x: 4, y: 4, h: 25 });
}

/** Stair that winds round the south-west lobe from the first floor to the ground, between white parapets. */
function outerStair(P, line) {
  const M = P.M, n = 34, W = 2.1, inner = resample(line, n), outer = resample(shift(line, W), n), dh = F1 / n;
  const h = (i) => F1 - dh * i;
  for (let i = 0; i < n; i++) {
    const a = inner[i], b = inner[i + 1], c = outer[i + 1], d = outer[i], z = h(i + 1) + dh;
    const ring = [d, c, b, a];
    M.use(LAYER.CONCRETE, i % 12 === 11 ? '#d6d6d1' : '#c7c7c3').at(0, 0, 1, 0, 0);
    M.quad(...ring.map((p) => [p[0], z, -p[1]])); // tread
    M.quad([c[0], z - dh, -c[1]], [c[0], z, -c[1]], [b[0], z, -b[1]], [b[0], z - dh, -b[1]]); // riser towards the lower step
    M.quad([b[0], z - dh, -b[1]], [b[0], z, -b[1]], [c[0], z, -c[1]], [c[0], z - dh, -c[1]]);
  }
  const lo = outer.map((p, i) => [p[0], p[1], h(i)]), li = inner.map((p, i) => [p[0], p[1], h(i)]);
  M.use(LAYER.GRC, WHITE).sweep(lo, [[-0.55, -0.62], [-0.1, -0.55], [0.04, -0.3], [0.04, 1.02], [-0.14, 1.02], [-0.14, -0.1]], { smooth: true, caps: true });
  M.sweep(li.slice().reverse(), [[-0.5, -0.62], [0.0, -0.5], [0.0, 0.1]], { smooth: true });
  M.use(LAYER.POWDER, SOFFIT);
  strip2(M, li, lo, -0.6);
  M.use(LAYER.POWDER, WHITE).tube(lo.filter((_, i) => i % 2 === 0 || i === n).map((p) => [p[0], p[1], p[2] + 1.12]), 0.03, 6);
}
/** Underside between two rising lines. */
function strip2(M, A, B, off) {
  M.at(0, 0, 1, 0, 0);
  for (let i = 1; i < A.length; i++) { const a = A[i - 1], b = A[i], c = B[i], d = B[i - 1]; M.quad([a[0], a[2] + off, -a[1]], [b[0], b[2] + off, -b[1]], [c[0], c[2] + off, -c[1]], [d[0], d[2] + off, -d[1]]); M.quad([d[0], d[2] + off, -d[1]], [c[0], c[2] + off, -c[1]], [b[0], b[2] + off, -b[1]], [a[0], a[2] + off, -a[1]]); }
}

/** Mass of clipped shrubs in the lawn near the western rim. */
function roofShrubs(C, M) {
  const r = ccw(spline(PLAN.ROOF_HEDGE, { closed: true, step: 0.7 })), rim = edgeDistance([r], 0.7), leaf = new THREE.Color('#46552c');
  M.use(LAYER.SHRUB, '#46552c').terrain(r, 0.7, (x, y) => RF + 0.08 + 0.7 * Math.sqrt(rim(x, y) / 0.7) * (0.6 + 0.6 * fbm(x / 1.3, y / 1.3, 2)), { tones: ['#28331a', '#46552c'], tint: (x, y) => 1.5 * fbm(x / 1.9 + 3, y / 1.9, 3) - 0.25 });
  for (const [x, y] of scatter(r, 0.55, () => M.rand(), { gap: 0.6, margin: 0.2 })) C.tufts.push([x, y, RF + 0.3, 0.45 + 0.2 * M.rand(), 2, false, 0.5 + 0.2 * M.rand(), leaf]);
}

function roofGarden(C, P) {
  const M = P.M, S = (r, step = 1) => ccw(spline(r, { closed: true, step }));
  for (const l of PLAN.ROOF_LAWNS) lawn(M, S(l), RF);
  for (const b of PLAN.ROOF_BEDS) M.use(LAYER.SOIL, '#75654d').cap(S(b), [], RF + 0.09);
  for (const b of PLAN.ARM_SOIL) M.use(LAYER.SOIL, '#8f7866').cap(S(b), [], RF + 0.068);
  terraces(C, P);
  // timber decks
  const deck = (r, h, tone, ang, holes = []) => M.use(LAYER.TIMBER, tone).cap(r, holes, h, { ang }).sweep(r, [[0, RF - 0.02], [0, h]], { closed: true });
  deck(S(PLAN.DECK_W), RF + 0.07, DECK, 1.1);
  lawn(M, S(PLAN.DECK_W_LAWN), RF + 0.06, {});
  deck(S(PLAN.DECK_O), RF + 0.035, DECK_PALE, 0.5, [ellipse(PLAN.OCULUS.x, PLAN.OCULUS.y, PLAN.OCULUS.a, PLAN.OCULUS.b, PLAN.OCULUS.rot, 56).reverse()]);
  deck(S(PLAN.DECK_SE), RF + 0.07, DECK_PALE, 0.2);
  lawn(M, S(PLAN.DECK_SE_LAWN), RF + 0.06, {});
  for (const [x, y, r] of PLAN.DECK_SE_ISLES) deck(ellipse(x, y, r, r, 0, 28), RF + 0.16, x > 2 ? DECK : DECK_PALE, x);
  M.use(LAYER.SLABS, '#d6d3ca').sweep(spline(PLAN.DECK_W_PATH, { step: 0.7 }), [[0.6, RF + 0.1], [0.6, RF + 0.15], [-0.6, RF + 0.15], [-0.6, RF + 0.1]], { smooth: true });
  for (const [i, s] of PLAN.SEATS.entries()) seating(C, P, s, RF + 0.05, { rows: i === 3 ? 3 : 4, reach: i === 1 ? 0.42 : 0.56 });
  // white drums (roof lights over the hall below) and a service box
  for (const [x, y] of PLAN.VENTS) {
    M.use(LAYER.POWDER, WHITE).cyl(x, y, RF, RF + 1.35, 0.95, 0.95, 28, { top: false });
    M.use(LAYER.POWDER, WHITE).sweep(ellipse(x, y, 0.95, 0.95, 0, 28), [[0.05, RF + 1.25], [0.05, RF + 1.35], [-0.12, RF + 1.35], [-0.12, RF + 0.95]], { closed: true, smooth: true });
    M.use(LAYER.POWDER, '#59636a').cyl(x, y, RF + 0.9, RF + 1.0, 0.84, 0.84, 20);
    for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; M.use(LAYER.POWDER, '#e2e4e3').at(x + Math.cos(a) * 0.95, y + Math.sin(a) * 0.95, -Math.sin(a), Math.cos(a), 0).box(-0.025, 0.025, RF + 0.1, RF + 1.25, -0.02, 0.04, BACK | TOP | BOTTOM); }
  }
  const hatch = [[-56.5, -24.5], [-54, -24.15], [-53.75, -22.9], [-56, -22.85]];
  M.use(LAYER.POWDER, WHITE).sweep(hatch, [[0, RF], [0, RF + 1.5], [-0.13, RF + 1.5], [-0.13, RF + 1.3]], { closed: true }).use(LAYER.STUCCO, '#a2a694').cap(hatch, [], RF + 1.36);
  // planting
  M.use(LAYER.MEADOW, '#8b7d57').cap(S(PLAN.ROOF_DRY), [], RF + 0.072);
  roofShrubs(C, M);
  const olive = new THREE.Color('#2d3618'), leaf = new THREE.Color('#35501d');
  for (const [x, y, h, r] of PLAN.ROOF_SHRUBS) C.tufts.push([x, y, RF + 0.05, Math.max(r, h * 0.62), 2, false, h, olive]);
  for (const t of PLAN.ROOF_THICKETS) for (const [x, y] of scatter(S(t), 0.55, () => M.rand(), { gap: 0.6, margin: 0.1 })) C.tufts.push([x, y, RF + 0.06, 0.6 + 0.45 * M.rand(), M.rand() < 0.2 ? 3 : 2, false, 0.5 + 0.7 * M.rand(), leaf]);
  for (const b of PLAN.ROOF_BEDS) for (const [x, y] of scatter(S(b), 1.6, () => M.rand(), { gap: 0.7 })) C.tufts.push([x, y, RF + 0.1, 0.34 + 0.25 * M.rand(), 0]);
  for (const l of [PLAN.DECK_W_LAWN, PLAN.DECK_SE_LAWN]) for (const [x, y] of scatter(S(l), 14, () => M.rand(), { gap: 1.4, margin: 0.8 })) C.tufts.push([x, y, RF + 0.1, 0.4 + 0.3 * M.rand(), M.rand() < 0.5 ? 3 : 0]);
  for (const l of PLAN.ROOF_LAWNS.slice(0, 7)) for (const [x, y] of scatter(S(l), 26, () => M.rand(), { gap: 2.4, margin: 0.5 })) C.tufts.push([x, y, RF + 0.08, 0.32 + 0.3 * M.rand(), 0]);
  // small round lights along the paths
  for (const l of PLAN.ROOF_LAWNS.slice(0, 8)) for (const p of along(shift(S(l), -0.45, { closed: true }), 9.5, { closed: true })) {
    if (C.wings && Object.values(C.wings).some((w) => pointInRing(p[0], p[1], w.ring))) continue;
    M.use(LAYER.POWDER, '#e8dcae').cyl(p[0], p[1], RF + 0.05, RF + 0.3, 0.12, 0.09, 8);
    C.lampSpots.push({ x: p[0], y: p[1], h: RF + 0.4, r: 3.2, color: '#ffdca0', power: 0.5 });
  }
}

/** Planting on the terraces at the ends of the arms. */
function terraces(C, P) {
  const M = P.M;
  for (const [a, b, w] of PLAN.TERRACE_BEDS) {
    const line = resample([a, b], Math.max(2, Math.round(pathLength([a, b]) / 1.2))), h = w / 2;
    M.use(LAYER.CONCRETE, '#c9cac6').sweep(ccw([...shift(line, h), ...shift(line, -h).reverse()]), [[0.06, RF], [0.06, RF + 0.36], [-0.06, RF + 0.36], [-0.06, RF + 0.2]], { closed: true });
    hedge(C, P, line, RF + 0.3, RF + 0.72, -h + 0.05, h - 0.05, { tufts: 0.7, size: 0.5 });
  }
  for (const [x, y, a, b] of PLAN.TERRACE_SHRUBS) {
    M.use(LAYER.SOIL, '#7d6a58').cap(ellipse(x, y, a + 0.15, b + 0.15, 0, 20), [], RF + 0.03);
    for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2, r = i % 2 ? 0.55 : 0.3; C.tufts.push([x + Math.cos(t) * a * r, y + Math.sin(t) * b * r, RF + 0.02, Math.min(a, b) * 0.85 + 0.15 * M.rand(), 2]); }
  }
  for (const [i, q] of PLAN.TERRACE_PLANTERS.entries()) { // the second one stands on the terrace over the lobby of W1
    const M = C.part(P.key, i ? 'lobby' : '').M, r = ccw(q), c = [0, 1].map((k) => r.reduce((s, p) => s + p[k], 0) / r.length);
    M.use(LAYER.STONE, '#5f6263').sweep(r, [[0.2, RF], [0.2, RF + 0.42], [-0.02, RF + 0.42], [-0.02, RF + 0.2]], { closed: true });
    M.use(LAYER.GRASS, '#56683a').cap(r, [], RF + 0.3);
    for (const [x, y] of scatter(r, 0.9, () => M.rand(), { gap: 0.6, margin: 0.3 })) C.tufts.push([x, y, RF + 0.28, 0.5 + 0.45 * M.rand(), M.rand() < 0.35 ? 3 : 0, i > 0]);
    for (const [u, v, h] of i ? [[1.6, 1.5, 2.6], [-1.7, -1.2, 2.9]] : [[0.9, 0.5, 3.4], [-1, -0.6, 2.9]]) C.deckTrees.push([c[0] + u, c[1] + v, h, 1.6, i ? 'open' : 'date', RF + 0.3, null, i > 0]);
  }
}

function drum(C, P) {
  const M = P.M, D = PLAN.DRUM, L = PLAN.LANTERN, ring = (d, n = 120) => ellipse(D.x, D.y, D.a + d, D.b + d, D.rot, n), wall = ring(-0.35);
  // glazing in two heights with close white fins
  P.G.use(0, '#c9d8d3').roomType(roomAttr(ROOM.HALL, 6, 5.4, 14, 5)).sweep(wall, [[0, RF], [0, DR - 0.5]], { closed: true, smooth: true });
  for (const p of along(wall, 1.12, { closed: true })) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, MULLION).box(-0.05, 0.05, RF, DR - 0.5, 0, 0.36, BACK | TOP | BOTTOM);
  M.use(LAYER.ALU, TONE.alu).sweep(wall, [[0, CN - 0.1], [0.14, CN - 0.1], [0.14, CN + 0.06], [0, CN + 0.06]], { closed: true, smooth: true });
  // roof edge, guard rail, lawn with a drain line
  M.use(LAYER.GRC, WHITE).sweep(wall, [[0, DR - 0.55], [0.5, DR - 0.5], [0.62, DR - 0.3], [0.62, DR + 0.28], [0.3, DR + 0.28], [0.3, DR - 0.05]], { closed: true, smooth: true });
  railing(P, wall, DR + 0.28, { closed: true, t: 0.46, height: 1.1, post: 1.12, fill: 'bars' });
  M.use(LAYER.GRASS, GROUND.roof).cap(ring(-0.05), [ellipse(L.x, L.y, L.a - 0.4, L.b - 0.4, L.rot, 40).reverse()], DR + 0.02);
  M.use(LAYER.POWDER, '#a9aeba').sweep(spline([[8.6, -2.2], [6.6, 3], [6, 9], [7.4, 15], [10.6, 20], [15.4, 23.8], [21, 25.6], [26.6, 25], [31.4, 22.4]], { step: 1 }), [[0.08, DR + 0.045], [-0.08, DR + 0.045]], { smooth: true });
  for (const [x, y] of scatter(ring(-2), 16, () => M.rand(), { gap: 2, holes: [ellipse(L.x, L.y, L.a + 0.8, L.b + 0.8, L.rot, 24)] })) C.tufts.push([x, y, DR + 0.05, 0.3 + 0.35 * M.rand(), 0]);

  // canopy of white blades on three quarters of the drum
  const out = ring(0, 200), i0 = near(out, [35.2, 9.6]), i1 = near(out, [11.6, -4.9]), arc = [];
  for (let i = i0; i !== i1; i = (i + 1) % out.length) arc.push(out[i]);
  M.use(LAYER.POWDER, WHITE).sweep(arc, [[2.34, CN - 0.05], [2.42, CN - 0.02], [2.42, CN + 0.1], [2.3, CN + 0.1]], { smooth: true, caps: true });
  M.sweep(arc, [[-0.1, CN - 0.14], [0.1, CN - 0.14], [0.1, CN + 0.02], [-0.1, CN + 0.02]], { smooth: true });
  for (const p of along(arc, 0.9)) {
    const m = M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, WHITE);
    m.quad([-0.5, CN + 0.02, 2.34], [0.46, CN + 0.08, 2.34], [0.42, CN + 0.08, 0.05], [-0.45, CN + 0.02, 0.05]).quad([-0.45, CN - 0.02, 0.05], [0.42, CN + 0.04, 0.05], [0.46, CN + 0.04, 2.34], [-0.5, CN - 0.02, 2.34]);
    m.box(-0.03, 0.03, CN - 0.16, CN - 0.02, 0, 2.3, BACK | TOP);
  }

  // lantern: folded white metal, a grey rim and the ribbed lid
  const fold = ellipse(L.x, L.y, L.a, L.b, L.rot, 104).map((p, i) => { const d = i % 2 ? 0.1 : -0.1, l = Math.hypot(p[0] - L.x, p[1] - L.y); return [p[0] + ((p[0] - L.x) / l) * d, p[1] + ((p[1] - L.y) / l) * d]; });
  M.use(LAYER.POWDER, '#f0f0eb').sweep(fold, [[0, DR - 0.1], [0, LT - 0.4]], { closed: true });
  const lid = ellipse(L.x, L.y, L.a, L.b, L.rot, 84);
  M.use(LAYER.POWDER, '#c9cbca').sweep(lid, [[0.02, LT - 0.45], [0.16, LT - 0.45], [0.16, LT], [-0.95, LT], [-0.95, LT - 0.4]], { closed: true, smooth: true });
  M.use(LAYER.SCREED, '#7e8385').cap(ellipse(L.x, L.y, L.a - 0.9, L.b - 0.9, L.rot, 60), [], LT - 0.38);
  const f = new Face(P, L.x, L.y, Math.cos((L.rot * Math.PI) / 180), Math.sin((L.rot * Math.PI) / 180));
  for (let t = -(L.b - 1.1); t <= L.b - 1.1; t += 0.42) { const w = (L.a - 1) * Math.sqrt(Math.max(0, 1 - (t / (L.b - 1)) ** 2)); if (w > 0.5) f.M.use(LAYER.ALU, '#dcdedd').box(-w, w, LT - 0.36, LT - 0.12, t - 0.07, t + 0.07, BOTTOM); }
  { // door in the lantern's south-east side
    const a = -62, r = (a * Math.PI) / 180, u = Math.cos(r) * L.a, v = Math.sin(r) * L.b, k = (L.rot * Math.PI) / 180, x = L.x + u * Math.cos(k) - v * Math.sin(k), y = L.y + u * Math.sin(k) + v * Math.cos(k);
    const nx = Math.cos(r) / L.a, ny = Math.sin(r) / L.b, l = Math.hypot(nx, ny), n = [(nx * Math.cos(k) - ny * Math.sin(k)) / l, (nx * Math.sin(k) + ny * Math.cos(k)) / l];
    M.at(x, y, -n[1], n[0], 0).use(LAYER.POWDER, '#4d443e').box(-0.95, 0.95, DR, DR + 2.3, -0.6, 0.2, BACK | BOTTOM);
  }
  // letters lie on the rim: written with their feet outwards on both long sides
  for (const [text, x, y, size] of [['香港科技大学（广州）', 16.6, 16.6, 1.75], ['HKUST(GZ)', 27.8, 6, 1.9]]) {
    const e = ellipse(L.x, L.y, L.a - 1.9, L.b - 1.9, L.rot, 180), i = (near(e, [x, y]) + 90) % 180;
    C.lettering.path(text, [...e.slice(i), ...e.slice(0, i)], { h: LT + 0.05, size, flat: true, key: 'HUB', color: '#f4f5f3' });
  }
}
const near = (ring, p) => ring.reduce((m, q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1];

/** White membrane over the north-east lobe: one mast, twelve edge points on raking struts, scalloped edges between them. */
function tent(C, P) {
  const M = P.M, T = PLAN.TENT, N = 12, c = Math.cos((T.rot * Math.PI) / 180), s = Math.sin((T.rot * Math.PI) / 180), E = PLAN.LEVEL.tentEdge, H = PLAN.LEVEL.tent + 0.4;
  const [dx, dy, da, db, dr] = T.deck, deck = ellipse(dx, dy, da, db, dr, 56);
  M.use(LAYER.TIMBER, DECK).cap(deck, [], RF + 0.07, { ang: 0.3 }).sweep(deck, [[0.12, RF - 0.02], [0.12, RF + 0.08], [0, RF + 0.08]], { closed: true, smooth: true });
  const rim = (a, r) => { const u = Math.cos(a) * T.a * r, v = Math.sin(a) * T.b * r; return [T.x + u * c - v * s, T.y + u * s + v * c]; };
  const skin = (off) => (i, j) => {
    const a = i * Math.PI * 2, k = Math.abs(Math.cos((a * N) / 2)), sc = 1 - 0.13 * (1 - k ** 1.6) * j ** 3, r = 0.035 + 0.965 * j, p = rim(a, r * sc);
    const z = E + (H - E) * (0.62 * (1 - j) ** 3.2 + 0.38 * (1 - j) ** 1.35) - 0.32 * (1 - k) * j ** 4 + off;
    return [p[0], p[1], z];
  };
  M.use(LAYER.MEMBRANE, '#f6f2e8').grid(N * 8, 12, skin(0), { flip: true });
  M.use(LAYER.MEMBRANE, '#e9e4d8').grid(N * 8, 12, skin(-0.03));
  M.use(LAYER.POWDER, WHITE).cyl(T.x, T.y, RF, H + 0.25, 0.16, 0.1, 12);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, tip = rim(a, 1), foot = rim(a, 1.1), g1 = rim(a - 0.09, 1.2), g2 = rim(a + 0.09, 1.2);
    M.tube([[foot[0], foot[1], RF + 0.05], [tip[0], tip[1], E + 0.45]], 0.085, 8);
    M.use(LAYER.BRUSHED, '#c9c6c2');
    for (const g of [g1, g2]) M.tube([[g[0], g[1], RF + 0.08], [tip[0], tip[1], E + 0.4]], 0.022, 5, { caps: false });
    M.use(LAYER.POWDER, WHITE).cyl(foot[0], foot[1], RF, RF + 0.14, 0.26, 0.22, 10);
  }
  M.at(33.9, 49.1, 0.95, -0.3, 0).use(LAYER.POWDER, WHITE).box(-2, 2, RF + 0.07, RF + 0.55, -0.5, 0.5, BOTTOM);
}

