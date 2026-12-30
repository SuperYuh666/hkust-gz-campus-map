// Sports hall: ribbon wall of rusty ribs with a canopy at its foot, a planted roof one can walk up from the southern
// lane, paved paths with stairs, strips of pebbles, drifts of tall grass and plank decks on it, and the oval hall on top.
// Lines, heights and the lean of the wall were measured (data/sports-plan.js); the glazing in the shade of the canopy is a guess.
import * as THREE from 'three';
import { LAYER, ROOM, BACK, TOP, BOTTOM, LEFT, RIGHT, Face, along, railing } from '../build/facade.js';
import { spline, ellipse, scatter, fbm, place } from '../build/shape.js';
import { grassTone } from './turf.js';
import { bbox, clipHalfPlane, distToSegment, finder, pointInRing, ringArea, SpatialGrid } from '../geo-utils.js';
import * as G from '../data/sports-plan.js';

const D2R = Math.PI / 180, step01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const table = (T, v) => { if (v <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (v <= T[i][0]) { const [a, x] = T[i - 1], [b, y] = T[i]; return x + ((y - x) * (v - a)) / (b - a); } return T[T.length - 1][1]; };
/** Outline with points at most `step` metres apart. */
const dense = (r, step) => r.flatMap(([x, y], i) => { const [a, b] = r[(i + 1) % r.length], k = Math.max(1, Math.ceil(Math.hypot(a - x, b - y) / step)); return Array.from({ length: k }, (_, j) => [x + ((a - x) * j) / k, y + ((b - y) * j) / k]); });
const ccwRing = (r) => (ringArea(r) < 0 ? r.slice().reverse() : r), cwRing = (r) => (ringArea(r) > 0 ? r.slice().reverse() : r);

// ------------------------------------------------------------------ the wall as a line with everything that changes along it
const W = spline(G.GYM_WALL.map(([x, y]) => [x, y]), { step: 2, straight: 99 }), n = W.length;
const S = [0]; for (let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1]));
const AT = G.GYM_WALL.map((p) => place(W, p)), row = (k) => { const T = G.GYM_WALL.map((p, i) => [AT[i], p[k]]); return S.map((s) => table(T, s)); };
const TOPS = row(2), LEAN = row(3), REACH = row(4), index = (j) => S.findIndex((s) => s > AT[j] - 0.02);
const N = W.map((p, i) => { const a = W[Math.max(0, i - 1)], b = W[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
const FOOT = 3.9, FACE = 0.5, COPING = 0.55, RECESS = -1; // height of the wall's lower edge over the canopy; distances from the middle of the coping
const C0 = index(G.GYM_CANOPY.from), CG = index(G.GYM_CANOPY.glass), C1 = index(G.GYM_CANOPY.to), C2 = index(G.GYM_CANOPY.strip);
/** Point d metres outside the middle of the coping at height h: lower down the wall leans in or out. */
const out = (i, d, h) => { const k = Math.min(1.1, Math.max(0, (TOPS[i] - h) / Math.max(1, TOPS[i] - FOOT))), e = d + LEAN[i] * k; return [W[i][0] + N[i][0] * e, W[i][1] + N[i][1] * e, h]; };
const line = (d, h, i0 = 0, i1 = n - 1) => { const o = []; for (let i = i0; i <= i1; i++) o.push(out(i, d, typeof h === 'function' ? h(i) : h)); return o; };

export const GYM_RING = [...W.map(([x, y]) => [x, y]), ...G.GYM_MOUND];
const INNER = [...W.map((p, i) => [p[0] - N[i][0] * FACE, p[1] - N[i][1] * FACE]), ...G.GYM_MOUND];

/** Height of the planted roof: a table by y, a dip towards the north-eastern wall, a low hump, and the bank at the southern lane. */
const FOOTING = Float64Array.from(G.GYM_MOUND.flat()), bank = (x, y) => { let b = 1e18; const E = FOOTING; for (let i = 2; i < E.length; i += 2) { const ax = E[i - 2], ay = E[i - 1], dx = E[i] - ax, dy = E[i + 1] - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))), u = ax + dx * t - x, v = ay + dy * t - y, d = u * u + v * v; if (d < b) b = d; } return Math.sqrt(b); };
export function gymRoof(x, y) {
  const e = x - (480.7 - (y + 354.4) * 0.518) + 22, lee = Math.max(0, e) * 0.05 * step01(-250, -300, y);
  const h = table(G.GYM_ROOF, y) - lee - 0.35 * step01(384, 366, x) + (0.75 * Math.exp(-(((x - 425) / 17) ** 2) - ((y + 292) / 24) ** 2) + 0.3 * (fbm(x / 15, y / 15) - 0.5)) * step01(-372, -350, y);
  if (y > -330) return h;
  const b = 0.1 + 0.46 * bank(x, y), k = Math.max(0, 1 - Math.abs(h - b) / 0.9); return Math.min(h, b) - k * k * 0.22; // rounded where the bank meets the slope
}

// what lies on the roof
const LAID = 0.07, PLANK = 0.14, H0 = G.GYM_HALL, track = (d) => ellipse(H0.x, H0.y, H0.a + d, H0.b + d, H0.rot, 90), TRACK_IN = track(1.32), TRACK_OUT = track(2.78); // paving and planks above the meadow
const BOX = bbox(G.GYM_PAVED[0]), paved = (x, y) => (x > BOX.minX && x < BOX.maxX && y > BOX.minY && y < BOX.maxY && pointInRing(x, y, G.GYM_PAVED[0]) && !pointInRing(x, y, G.GYM_PAVED[1])) || pointInRing(x, y, G.GYM_RAMP);
const planks = (x, y) => G.GYM_DECKS.some(([o, ...q]) => pointInRing(x, y, o) && !q.some((h) => pointInRing(x, y, h)));
/** Stairs in the paths: the edges of their steps from the top down, the level above the first one, the rise, the treads. */
const STAIRS = G.GYM_STAIRS.map((N) => {
  const h = ([a, b, c, d]) => gymRoof((a + c) / 2, (b + d) / 2) + LAID, top = h(N[0]), rise = (top - h(N[N.length - 1])) / N.length;
  const beyond = (k, m, d) => { const [a, b, c, f] = N[k], [p, q, r, s] = N[m], vx = a + c - p - r, vy = b + f - q - s, l = Math.hypot(vx, vy); return [a + (vx / l) * d, b + (vy / l) * d, c + (vx / l) * d, f + (vy / l) * d]; }, over = beyond(0, 1, 0.9), under = beyond(N.length - 1, N.length - 2, 0.6), N2 = [over, ...N, under]; // with the landings at both ends
  const wide = (d) => { // outline, d metres wider on all sides
    const e = N2.map(([a, b, c, f], i) => { const p = N2[Math.max(0, i - 1)], q = N2[Math.min(N2.length - 1, i + 1)], l = Math.hypot(c - a, f - b), ux = ((c - a) / l) * d, uy = ((f - b) / l) * d, k = (i ? 0 : -1) + (i === N2.length - 1 ? 1 : 0), vx = q[0] + q[2] - p[0] - p[2], vy = q[1] + q[3] - p[1] - p[3], m = (k * d) / Math.hypot(vx, vy); return [[a - ux + vx * m, b - uy + vy * m], [c + ux + vx * m, f + uy + vy * m]]; });
    return [...e.map((q) => q[0]), ...e.map((q) => q[1]).reverse()];
  };
  return { N, top, rise, over, under, wide, ring: wide(0), box: bbox(N.flatMap(([a, b, c, d]) => [[a, b], [c, d]])), treads: N.slice(1).map(([a, b, c, d], k) => ({ h: top - rise * (k + 1), ring: [[N[k][0], N[k][1]], [a, b], [c, d], [N[k][2], N[k][3]]] })) };
});
const tread = (x, y) => { for (const { box: b, treads } of STAIRS) if (x > b.minX && x < b.maxX && y > b.minY && y < b.maxY) for (const t of treads) if (pointInRing(x, y, t.ring)) return t.h; return null; };
/** Where the feet stand. */
const footing = (x, y) => tread(x, y) ?? gymRoof(x, y) + (paved(x, y) ? LAID : planks(x, y) ? PLANK : pointInRing(x, y, TRACK_OUT) && !pointInRing(x, y, TRACK_IN) ? 0.1 : 0);

export function buildGym(C) {
  const key = 'GYM', P = C.part(key), M = P.M, roof = gymRoof;
  ribbon(C, P, key); canopy(C, P); planting(C, P); paths(C, P); vents(C, P); hall(C, P, key); lettering(C, key); foot(C); forecourt(C);

  // simplified volumes: the hall and slices of the rising roof
  const H = G.GYM_HALL, slices = [[-377, -361, 1.2], [-361, -345, 4], [-345, -329, 6], [-329, -313, 7.8], [-313, -295, 9.4], [-295, -200, 10.6]], oval = (d, k = 40) => ellipse(H.x, H.y, H.a + d, H.b + d, H.rot, k);
  for (const [y0, y1, h] of slices) { const r = clipHalfPlane(clipHalfPlane(GYM_RING, 0, y0, 0, 1), 0, y1, 0, -1); if (r.length > 2) C.solid(key, r, 0, h, { walk: false }); }
  C.solid(key, oval(0), H.foot, H.eaves + 0.4, { walk: false });
  // the walker climbs the roof from the lane; the wall, the hall, the stair and the vents stand in the way
  C.addBlocker([...line(FACE + 0.1, 1).map(([x, y]) => [x, y]), ...line(-FACE - 0.3, 12).reverse().map(([x, y]) => [x, y])], 0, C.walkBlockers, [], { key, top: 12 });
  C.addBlocker(oval(0.1), 0, C.walkBlockers, [], { key, top: H.eaves });
  { const [x, y, a, b, r, top] = G.GYM_STAIR; C.addBlocker(ellipse(x, y, a, b, r, 20), 0, C.walkBlockers, [], { key, top }); }
  for (const [x, y] of G.GYM_VENTS) C.addBlocker(ellipse(x, y, 2.1, 2.1, 0, 12), 0, C.walkBlockers, [], { key, top: 14 });
  C.interiors.push({ key, contains: (x, y) => x > 270 && x < 486 && y > -376 && y < -205 && pointInRing(x, y, INNER), land: footing, floorAt: (x, y, z) => { const h = footing(x, y); return Math.abs(h - z) < 0.9 ? Math.max(0, h) : null; } });
  C.noTrees.insertBox(272, -380, 486, -204, { ring: GYM_RING });
  C.addFootprint(key, GYM_RING); C.anchors.set(key, { x: H.x, y: H.y, h: 21 });
}

// ------------------------------------------------------------------ ribbon wall
/** Surface between two rows of points along the wall. */
const band = (M, i0, i1, A, B, o) => M.grid(i1 - i0, 1, (u, v) => { const i = i0 + Math.round(u * (i1 - i0)); return v ? B(i) : A(i); }, o);
const V = (p) => [p[0], p[2], -p[1]]; // for M.quad after M.at(0, 0, 1, 0, 0)

function ribbon(C, P, key) {
  const M = P.M, RUST = '#a77661';
  for (const [a, b] of [[0, C0], [C0, C2], [C2, n - 1]]) { const f = a === C0 ? FOOT : -0.1; M.use(LAYER.RIB, RUST); band(M, a, b, (i) => out(i, FACE, f), (i) => out(i, FACE, TOPS[i] - 0.12), { uvScale: 2.5 }); }
  // parapet inside, coping
  M.use(LAYER.POWDER, '#565d62'); band(M, 0, n - 1, (i) => { const p = out(i, -FACE, TOPS[i]); return [p[0], p[1], gymRoof(p[0], p[1]) - 0.4]; }, (i) => out(i, -FACE, TOPS[i] - 0.1), { flip: true });
  const at = (d, h) => (i) => { const p = out(i, d, TOPS[i]); return [p[0], p[1], TOPS[i] + h]; };
  M.use(LAYER.POWDER, '#989ea3'); band(M, 0, n - 1, at(COPING, -0.16), at(COPING, 0)); band(M, 0, n - 1, at(COPING, 0), at(-COPING, 0)); band(M, 0, n - 1, at(-COPING, 0), at(-COPING, -0.16)); band(M, 0, n - 1, at(-COPING, -0.16), at(COPING, -0.16));
  for (let i = 3; i < n - 2; i += 3) { const a = out(i, COPING + 0.004, TOPS[i]), b = out(i, -COPING - 0.004, TOPS[i]), u = [N[i][1] * -0.012, N[i][0] * 0.012], z = TOPS[i] + 0.006; M.at(0, 0, 1, 0, 0).use(LAYER.POWDER, '#767c81').quad(V([a[0] - u[0], a[1] - u[1], z]), V([a[0] + u[0], a[1] + u[1], z]), V([b[0] + u[0], b[1] + u[1], z]), V([b[0] - u[0], b[1] - u[1], z])); } // joints of the coping
  // ends of the wall
  for (const [i, k] of [[0, -1], [n - 1, 1]]) { const a = out(i, FACE, -0.1), b = out(i, -FACE, -0.1), t = TOPS[i] - 0.1, q = [a, b, [b[0], b[1], t], [a[0], a[1], t]]; if (k > 0) M.at(0, 0, 1, 0, 0).use(LAYER.POWDER, '#8d9296').quad(...q.map(V)); else M.at(0, 0, 1, 0, 0).use(LAYER.POWDER, '#8d9296').quad(V(q[1]), V(q[0]), V(q[3]), V(q[2])); }
  // some ribs stand out, darker or paler, most of them on the north-western bend
  const pos = (s) => { let i = 1; while (i < n - 1 && S[i] < s) i++; return [i - 1, (s - S[i - 1]) / (S[i] - S[i - 1])]; }, mix = (a, b, f) => a.map((v, k) => v + (b[k] - v) * f);
  const on = (s, d, h) => { const [i, f] = pos(s); return mix(out(i, d, h), out(i + 1, d, h), f); }, taken = [...G.GYM_SLOTS.map(([a, b, c, d]) => [place(W, [a, b]), place(W, [c, d])]), [place(W, [326, -210.3]), place(W, [312, -211])], [place(W, [305, -280]), place(W, [320, -282.5])]];
  const fin = (s, w, tint, f0 = 0, f1 = 1) => {
    if (s < 1 || s > S[n - 1] - 1 || taken.some(([a, b]) => s > a - 0.5 && s < b + 0.5)) return;
    const [i] = pos(s), f = i >= C0 && i < C2 ? FOOT : 0, h = TOPS[i] - 0.25 - f; M.at(0, 0, 1, 0, 0).use(LAYER.POWDER, tint).quad(V(on(s - w, FACE + 0.012, f + h * f0)), V(on(s + w, FACE + 0.012, f + h * f0)), V(on(s + w, FACE + 0.012, f + h * f1)), V(on(s - w, FACE + 0.012, f + h * f1)));
  };
  const DARK = ['#6f4537', '#7d4e3e', '#653f33'], PALE = ['#cda58e', '#c0917b', '#d8b7a2'], one = (l) => l[Math.floor(M.rand() * l.length)];
  for (let k = 0; k < 90; k++) fin(4 + M.rand() * (S[n - 1] - 8), 0.022 + 0.03 * M.rand(), M.rand() < 0.7 ? '#8a5746' : '#b9907c', M.rand() < 0.7 ? 0 : 0.3 * M.rand(), 0.45 + 0.55 * M.rand());
  for (let s = 196; s < 346;) { // close-set groups: pale, dark or both in turn
    const m = 3 + Math.floor(M.rand() * 11), gap = 0.42 + 0.5 * M.rand(), kind = M.rand();
    for (let i = 0; i < m; i++, s += gap * (0.75 + 0.5 * M.rand())) fin(s, 0.02 + 0.022 * M.rand(), one(kind < 0.4 ? PALE : kind < 0.75 ? DARK : i % 2 ? PALE : DARK), M.rand() < 0.8 ? 0 : 0.12, M.rand() < 0.85 ? 1 : 0.6 + 0.4 * M.rand());
    s += 0.8 + 5.5 * M.rand() ** 1.6;
  }
  // barred openings
  for (const [x0, y0, x1, y1, h0, h1] of G.GYM_SLOTS) {
    const s0 = place(W, [x0, y0]), s1 = place(W, [x1, y1]), m = Math.max(2, Math.round((s1 - s0) / 0.34));
    M.at(0, 0, 1, 0, 0).use(LAYER.POWDER, '#3b2a27').quad(V(on(s0, FACE + 0.01, h0)), V(on(s1, FACE + 0.01, h0)), V(on(s1, FACE + 0.01, h1)), V(on(s0, FACE + 0.01, h1)));
    for (let i = 0; i <= m; i++) { const s = s0 + ((s1 - s0) * i) / m; M.use(LAYER.POWDER, '#8f5d4b').quad(V(on(s - 0.07, FACE + 0.03, h0)), V(on(s + 0.07, FACE + 0.03, h0)), V(on(s + 0.07, FACE + 0.03, h1)), V(on(s - 0.07, FACE + 0.03, h1))); }
  }
  // raised signs in the tone of the wall: they begin at the given point
  C.shine.wash(line(FACE + 0.05, (i) => (i < C1 ? FOOT : 3.6), C0, C2), line(FACE + 0.05, (i) => TOPS[i] - 0.16, C0, C2), '#ffab45', 0.6);
  const sign = (text, x, y, h, size) => { const s = place(W, [x, y]), l = []; for (let d = 0; d <= 16; d += 1) { const p = on(s + d, FACE, h); l.push([p[0], p[1]]); } C.lettering.path(text, l, { h, size, start: 0, key, lift: 0.1, depth: 0.2, color: '#7b6156', gap: 0.1 }); };
  sign('体育馆', 323.6, -210.3, 9.0, 2.1); sign('SPORTS HALL', 323.8, -210.3, 6.75, 1.22); sign('体育馆', 306.9, -280.1, 9.95, 2.1); sign('SPORTS HALL', 306.9, -280.1, 7.95, 1.22);
}

// ------------------------------------------------------------------ canopy round the foot of the wall
function canopy(C, P) {
  const M = P.M, d = (i) => (i <= C1 ? REACH[Math.min(i, C1)] : 1.2), WHITE = '#eef0ef', top = 3.98, tip = 3.55, low = 3.4, deep = 2.65;
  // wide part: a wedge, thin at its edge; the eastern third is covered with ribbed glass, the rest is white
  const rim = (h) => (i) => out(i, d(i) - LEAN[i], h).slice(0, 2).concat(h), wall = (e, h) => (i) => { const p = out(i, e, FOOT); return [p[0], p[1], h]; }, part = (f) => (i) => { const a = wall(FACE, top)(i), b = rim(tip)(i); return a.map((v, k) => v + (b[k] - v) * f); };
  M.use(LAYER.POWDER, '#c5cdd4'); band(M, C0, CG, part(0.34), part(0));
  M.use(LAYER.SEAM, '#bccad6'); band(M, C0, CG, rim(tip), part(0.34)); M.use(LAYER.POWDER, '#4a555e'); band(M, C0, CG, (i) => { const p = part(0.36)(i); return [p[0], p[1], p[2] + 0.02]; }, (i) => { const p = part(0.32)(i); return [p[0], p[1], p[2] + 0.02]; });
  M.use(LAYER.POWDER, WHITE); band(M, CG, C1, rim(tip), part(0));
  M.use(LAYER.POWDER, '#aeb6ba'); band(M, CG, C1, (i) => { const p = part(0.4)(i); return [p[0], p[1], p[2] + 0.02]; }, (i) => { const p = part(0.36)(i); return [p[0], p[1], p[2] + 0.02]; }); // gutter, joints of the sheets
  for (let i = CG; i < C1; i += 1) { const a = rim(tip)(i), b = part(0)(i), u = [N[i][1] * -0.018, N[i][0] * 0.018]; M.at(0, 0, 1, 0, 0).use(LAYER.POWDER, '#cfd5d6').quad(V([a[0] - u[0], a[1] - u[1], a[2] + 0.012]), V([a[0] + u[0], a[1] + u[1], a[2] + 0.012]), V([b[0] + u[0], b[1] + u[1], b[2] + 0.012]), V([b[0] - u[0], b[1] - u[1], b[2] + 0.012])); }
  M.use(LAYER.POWDER, '#e2e6e7'); band(M, C0, C1, rim(low), rim(tip));
  M.use(LAYER.POWDER, '#c9ced0'); band(M, C0, C1, rim(low), wall(0.35, deep), { flip: true }); band(M, C0, C1, wall(0.35, deep), wall(RECESS, deep), { flip: true });
  for (const [i, k] of [[C0, 1], [C1, -1]]) { // cut ends, a little in front of the pier that comes down there
    const e = wall(FACE, 0)(i), g = wall(FACE, 0)(i + k), n = 0.012 / Math.hypot(e[0] - g[0], e[1] - g[1]), out1 = (p) => [p[0] + (e[0] - g[0]) * n, p[1] + (e[1] - g[1]) * n, p[2]];
    const q = [wall(RECESS, deep)(i), wall(0.35, deep)(i), rim(low)(i), rim(tip)(i), wall(FACE, top)(i), wall(RECESS, top)(i)].map(out1), T = M.at(0, 0, 1, 0, 0).use(LAYER.POWDER, '#dfe3e4');
    for (const [a, b, c, e] of [[0, 1, 4, 5], [1, 2, 3, 4]]) { const v = [q[a], q[b], q[c], q[e]].map(V); T.quad(...(k > 0 ? v : v.reverse())); }
  }
  // narrow strip that carries on along the western wall
  M.use(LAYER.POWDER, WHITE); band(M, C1, C2, wall(1.2, 3.5), wall(FACE, 3.55)); M.use(LAYER.POWDER, '#dde1e2'); band(M, C1, C2, wall(1.2, 3.36), wall(1.2, 3.5)); M.use(LAYER.POWDER, '#b9bfc2'); band(M, C1, C2, wall(1.2, 3.36), wall(RECESS, 3.36), { flip: true });
  // glazing in the shade, a pier where the wall comes down to the ground
  for (let i = C0; i < C2; i += 2) {
    const j = Math.min(C2, i + 2), h = i < C1 ? deep : 3.36, a = wall(RECESS, 0)(i), b = wall(RECESS, 0)(j), F = Face.between(P, a, b);
    F.glass(0, F.len, 0.35, h, 0, { room: ROOM.HALL, w: 4, sh: 3.6, base: 0, d: 9, tint: '#78848b', seed: i & 7 });
    F.M.use(LAYER.POWDER, '#3d4448').box(-0.04, 0.04, 0, h, -0.05, 0.09, BACK | TOP | BOTTOM).box(0, F.len, 0, 0.36, -0.05, 0.05, BACK | LEFT | RIGHT | BOTTOM).box(0, F.len, 2.2, 2.27, -0.02, 0.05, BACK | LEFT | RIGHT);
  }
  for (const i of [C0, C2]) { const a = wall(FACE, 0)(i), b = wall(RECESS, 0)(i); for (const q of [[a, b], [b, a]]) M.use(LAYER.POWDER, '#7c5a4d').sweep(q.map(([x, y]) => [x, y]), [[0, -0.1], [0, FOOT]]); }
  for (const p of along(line(1.6, 0, C0 + 2, C1 - 2).map(([x, y]) => [x, y]), 9)) C.lampSpots.push({ x: p[0], y: p[1], h: 2.6, r: 7, color: '#ffe6c4', power: 0.8 });
  // lamps in the gap behind the canopy, a broken line; light falls out between the columns
  const L = C.shine, row = (f, e, i0 = C0, i1 = C1) => { const o = []; for (let i = i0; i <= i1; i++) { const [x, y, h] = f(i); o.push([x, y, h + e]); } return o; };
  for (const [x, y, ux, uy, , h] of along(row(part(0.17), 0.05, C0 + 1, C1 - 1), 1.15)) L.line([[x - ux * 0.42, y - uy * 0.42, h], [x + ux * 0.42, y + uy * 0.42, h]], () => [uy, -ux, 0], 0.09, '#fff6e6', 2.2);
  L.bars(row(wall(RECESS + 0.1, 0), 0.07), row((i) => out(i, d(i) + 3.2, FOOT), 0.07 - FOOT), 2.4, '#ffe2a6', 0.5).pane(row(wall(RECESS + 0.2, deep), -0.01), row(rim(low), -0.012), '#ffe9c2', 0.42, 0.1);
}

// ------------------------------------------------------------------ planted roof
function planting(C, P) {
  const M = P.M, r = () => M.rand(), H = G.GYM_HALL, near = (x, y, d) => Math.hypot((x - H.x) / (H.a + d), (y - H.y) / (H.b + d)) < 1;
  const drifts = finder(G.GYM_TALL, 8), tall = (x, y) => drifts(x, y).some((z) => pointInRing(x, y, z)), mown = (x, y) => pointInRing(x, y, G.GYM_MOWN);
  // straw in the open, deep green where the water runs, duller on the slope to the lane; beside the stairs the net is finer, so that it can stop at their edges
  const look = { tones: ['#8f8b5b', '#858650', '#717a42', '#5d6f34', '#4c632b'], tint: (x, y) => 0.12 + 0.66 * fbm(x / 21 + 3, y / 21) + 0.42 * Math.exp(-(((x - 428) / 24) ** 2) - ((y + 296) / 32) ** 2) - 0.1 * step01(-335, -360, y) };
  M.use(LAYER.MEADOW, '#6c783f').terrain(INNER, 1.4, gymRoof, { holes: STAIRS.map((s) => dense(s.wide(1.7), 0.7)), ...look }); for (const s of STAIRS) M.terrain(dense(s.wide(2.1), 0.7), 0.35, gymRoof, { holes: [dense(s.ring, 0.35)], ...look });
  // mown lawns, and the pale litter under the tall grass
  M.use(LAYER.GRASS, '#788052').terrain(dense(G.GYM_MOWN, 0.7), 0.8, (x, y) => gymRoof(x, y) + 0.02);
  for (const z of G.GYM_TALL) { const l = spline(z, { closed: true, step: 0.7 }), k = l.length; M.use(LAYER.GRASS, '#8f8e64').terrain(l.map(([x, y], i) => { const a = l[(i + k - 1) % k], b = l[(i + 1) % k], w = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = 1.1 * (fbm(x / 1.7, y / 1.7 + 3) - 0.5); return [x + ((b[1] - a[1]) / w) * d, y - ((b[0] - a[0]) / w) * d]; }), 0.7, (x, y) => gymRoof(x, y) + 0.034); }
  const [px, py, pr] = G.GYM_ISLE, bare = new SpatialGrid(4), free = (x, y) => !paved(x, y) && !planks(x, y) && tread(x, y) === null && !bare.query(x, y).some((e) => distToSegment(x, y, e[0], e[1], e[2], e[3]) < e[4]);
  for (const [d, l] of [...G.GYM_GRAVEL.map(([w, l]) => [w / 2 + 0.12, l]), ...G.GYM_BANKS.map((l) => [0.42, l])]) for (let i = 1; i < l.length; i++) { const [ax, ay] = l[i - 1], [bx, by] = l[i]; bare.insertBox(Math.min(ax, bx) - d, Math.min(ay, by) - d, Math.max(ax, bx) + d, Math.max(ay, by) + d, [ax, ay, bx, by, d]); }
  const lime = [0.2, 0.22, 0.055], dry = [0.27, 0.24, 0.1], leaf = [0.09, 0.15, 0.035], tone = (c, k = 0.8 + 0.45 * r()) => ({ isColor: true, r: c[0] * k, g: c[1] * k, b: c[2] * k }), mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
  for (const z of G.GYM_TALL) for (const [x, y] of scatter(z, 0.2, r, { gap: 0.34 })) if (free(x, y)) { // drifts of tall grass, in the tone measured there, a little paler
    const f = fbm(x / 5 + 5, y / 5), k = 0.7 + 0.6 * fbm(x / 2.3, y / 2.3 + 9), g = grassTone(x, y); C.tufts.push([x, y, gymRoof(x, y) - 0.13, 0.7 + 0.3 * r(), 14, false, (0.42 + 0.24 * r()) * k, tone(mix(g ? [g.r * 1.5, g.g * 1.4, g.b * 1.2] : lime, [0.44, 0.39, 0.19], 0.3 + 0.4 * f), 0.85 + 0.35 * r())]);
  }
  for (const [x, y] of scatter(INNER, 9, r, { gap: 1.2, margin: 1.2 })) { // weeds in drifts
    const f = fbm(x / 7 + 11, y / 7), low = y < -345;
    if (f < (low ? 0.56 : 0.44) || near(x, y, 3) || mown(x, y) || tall(x, y) || !free(x, y)) continue;
    C.tufts.push([x, y, gymRoof(x, y) - 0.08, 0.32 + 0.4 * r() ** 2, r() < 0.45 ? 3 : 0, false, 0.3 + 0.5 * r() ** 2, tone(fbm(x / 13, y / 13 + 7) > 0.52 ? lime : r() < 0.4 ? dry : leaf)]);
  }
  for (const [x, y] of scatter(INNER, 13, r, { gap: 1.3, margin: 1.5 })) if (!near(x, y, 4) && !(mown(x, y) && !tall(x, y)) && fbm(x / 11 + 21, y / 11) > 0.42 && free(x, y)) C.tufts.push([x, y, gymRoof(x, y) - 0.06, 0.22 + 0.2 * r() ** 2, 2, false, 0.4 + 0.4 * r() ** 2, tone([0.05, 0.085, 0.022], 0.8 + 0.5 * r())]); // single dark shrubs
  for (const [x, y] of scatter(ellipse(px, py, pr - 0.3, pr - 0.3, 0, 20), 0.8, r, { gap: 0.7 })) C.tufts.push([x, y, gymRoof(x, y), 0.55 + 0.45 * r(), r() < 0.25 ? 3 : 2, false, 0.6 + 0.6 * r(), tone(leaf, 0.7 + 0.4 * r())]); // planted ring round one vent
  for (const [o] of G.GYM_DECKS) for (const p of along(o, 0.9, { closed: true })) { const t = 0.4 + 0.9 * r(), x = p[0] + p[3] * t, y = p[1] - p[2] * t; if (free(x, y)) C.tufts.push([x, y, gymRoof(x, y) - 0.05, 0.4 + 0.35 * r(), r() < 0.5 ? 3 : 0, false, 0.45 + 0.4 * r(), tone(lime)]); }
  for (const p of along(ellipse(H.x, H.y, H.a + 0.85, H.b + 0.85, H.rot, 90), 0.55, { closed: true })) { const t = (r() - 0.5) * 0.7, x = p[0] + p[3] * t, y = p[1] - p[2] * t; if (r() < 0.86) C.tufts.push([x, y, gymRoof(x, y) - 0.05, 0.26 + 0.3 * r(), r() < 0.55 ? 3 : 0, false, 0.3 + 0.45 * r() ** 2, tone(r() < 0.5 ? lime : dry)]); } // strip between hall and track
}

// ------------------------------------------------------------------ paths, stairs, strips of pebbles, decks
function paths(C, P) {
  const M = P.M, z = (d) => (x, y) => gymRoof(x, y) + d, lift = (l, d = 0) => l.map(([x, y]) => [x, y, gymRoof(x, y) + d]), quad = (a, b, c, d, uv) => M.at(0, 0, 1, 0, 0).quad(V(a), V(b), V(c), V(d), uv);
  const [outer, ...lawns] = G.GYM_PAVED.map((r) => dense(r, 0.9)), ramp = dense(G.GYM_RAMP, 0.9), PAVE = '#c6bfbb', STEEL = '#6f6b64';
  // one surface for the junctions; on it the courses that follow every path and lie across it. At the edges some slabs are much paler
  M.use(LAYER.PAVERS, PAVE).terrain(outer, 0.8, z(LAID - 0.012), { ang: 0.6, holes: lawns }).terrain(ramp, 0.8, z(LAID - 0.012));
  const rim = new SpatialGrid(4); for (const r of [outer, ramp, ...lawns]) r.forEach(([x, y], i) => { const [a, b] = r[(i + 1) % r.length]; rim.insertBox(Math.min(x, a) - 1.6, Math.min(y, b) - 1.6, Math.max(x, a) + 1.6, Math.max(y, b) + 1.6, [x, y, a - x, b - y]); });
  for (const [w, l] of G.GYM_WAYS) {
    const q = along(l, 0.5), n = q.length - 1, side = q.map((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(n, i + 1)], k = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / k, (a[0] - b[0]) / k]; });
    /** From the middle of the path to its edge on one side; where another path joins there is none. */
    const reach = [-1, 1].map((sg) => q.map(([x, y], i) => { const nx = side[i][0] * sg, ny = side[i][1] * sg; let d = w / 2 + 0.35; for (const [ax, ay, dx, dy] of rim.query(x, y)) { const c = nx * dy - ny * dx; if (Math.abs(c) < 1e-6) continue; const s = ((ax - x) * dy - (ay - y) * dx) / c, f = ((ax - x) * ny - (ay - y) * nx) / c; if (s > 0.2 && f >= 0 && f <= 1 && s < d) d = s; } return d < w / 2 + 0.34 ? d - 0.012 : w / 2; }));
    const at = (i, t, d) => { const X = q[i][0] + side[i][0] * t, Y = q[i][1] + side[i][1] * t; return [X, Y, gymRoof(X, Y) + d]; };
    M.use(LAYER.PAVERS, PAVE).grid(1, n, (u, v) => { const i = Math.round(v * n), t = u ? reach[1][i] : -reach[0][i]; return [...at(i, t, LAID), t, q[i][4]]; });
    for (const sg of [-1, 1]) for (let s = 0.3 + 0.6 * M.rand(); s < q[n][4] - 0.6; s += 0.3 * (1 + Math.floor(6 * M.rand() ** 1.5))) {
      if (M.rand() < 0.3) continue;
      const i = Math.min(n - 1, Math.floor(s / (q[n][4] / n))), f = s / (q[n][4] / n) - i, R = Math.min(...[i, i + 1].map((k) => reach[(sg + 1) / 2][k])), t0 = sg * (R - 0.015), t1 = sg * (R - 0.3), g = 0.28 / (q[n][4] / n); if (f + g > 1) continue;
      const on = (t, e) => { const a = at(i, t, LAID + 0.007), b = at(i + 1, t, LAID + 0.007); return a.map((c, k) => c + (b[k] - c) * e); }, c = [on(t0, f), on(t1, f), on(t1, f + g), on(t0, f + g)];
      M.use(LAYER.STUCCO, ['#d9d4d0', '#e4e0dc', '#cfc9c5'][Math.floor(3 * M.rand())]); quad(...(sg < 0 ? c : c.reverse()));
    }
  }
  const doors = STAIRS.map((s) => s.wide(0.1)), runs = (e) => { // the edge without the stretches where a stair begins
    const q = dense(e, 0.25), n = q.length, shut = q.map(([x, y]) => doors.some((d) => pointInRing(x, y, d))), i0 = shut.indexOf(true), o = []; if (i0 < 0) return [[...q, q[0]]];
    for (let i = 1, l = null; i <= n; i++) { const k = (i0 + i) % n; if (shut[k]) { if (l?.length > 1) o.push(l); l = null; } else (l ||= []).push(q[k]); } return o;
  };
  for (const e of [ccwRing(outer), ccwRing(ramp), ...lawns.map(cwRing)]) for (const l of runs(e)) M.use(LAYER.POWDER, STEEL).sweep(lift(l), [[0.03, -0.25], [0.03, LAID + 0.012], [-0.01, LAID + 0.012], [-0.01, LAID - 0.02]], { smooth: true });
  // stairs: slabs between their edges, a landing at either end that closes the gap to the paving; a rail along the upper one
  STAIRS.forEach(({ N, top, rise, over, under, treads }, j) => {
    const L = (k) => N[k].slice(0, 2), R = (k) => N[k].slice(2), n = N.length, wide = Math.hypot(N[0][2] - N[0][0], N[0][3] - N[0][1]);
    const end = top - rise * n, on = (x, y, e) => [x, y, gymRoof(x, y) + LAID + e];
    M.use(LAYER.PAVERS, PAVE); quad(on(over[0], over[1], -0.02), [...L(0), top], [...R(0), top], on(over[2], over[3], -0.02), [[0, 0], [0, 0.9], [wide, 0.9], [wide, 0]]); quad([...L(n - 1), end], on(under[0], under[1], -0.006), on(under[2], under[3], -0.006), [...R(n - 1), end], [[0, 0], [0, 0.6], [wide, 0.6], [wide, 0]]);
    treads.forEach(({ h }, k) => { const g = Math.hypot(N[k + 1][0] - N[k][0], N[k + 1][1] - N[k][1]), f = k * 0.3; M.use(LAYER.PAVERS, '#cdc6c2'); quad([...L(k), h], [...L(k + 1), h], [...R(k + 1), h], [...R(k), h], [[f, 0.02], [f, 0.02 + g], [f + wide, 0.02 + g], [f + wide, 0.02]]); });
    for (let k = 0; k < n; k++) {
      const u = top - rise * k, l = u - rise; M.use(LAYER.STUCCO, '#aaa49f'); quad([...L(k), l], [...R(k), l], [...R(k), u], [...L(k), u]);
    }
    for (const side of [L, R]) { // steel plates that hold the ground on both sides
      const l = N.map((q, k) => [...side(k), Math.max(gymRoof(...side(k)), top - rise * (k + 0.5)) + 0.05]); M.use(LAYER.POWDER, STEEL).sweep(l, [[0.012, -0.5], [0.012, 0], [-0.012, 0], [-0.012, -0.5]], { smooth: true });
    }
    if (!j) railing(P, N.map((q, k) => { const l = Math.hypot(q[2] - q[0], q[3] - q[1]); return [q[0] - ((q[2] - q[0]) / l) * 0.07, q[1] - ((q[3] - q[1]) / l) * 0.07, top - rise * (k + 0.5)]; }), 0, { height: 0.92, post: 1.9, fill: '', color: '#4d5356' });
  });
  // pebbles between two steel edges; the slate round the tip of the lower lawn; low walls
  for (const [w, l] of G.GYM_GRAVEL) {
    const q = lift(spline(l, { step: 1.2, straight: 99 })), e = w / 2;
    M.use(LAYER.GRAVEL, '#b3b5b8').sweep(q, [[e - 0.01, 0.055], [0.01 - e, 0.055]], { smooth: true }).use(LAYER.POWDER, STEEL).sweep(q, [[e, -0.2], [e, 0.08], [e - 0.025, 0.08], [e - 0.025, 0.03]], { smooth: true }).sweep(q, [[0.025 - e, 0.03], [0.025 - e, 0.08], [-e, 0.08], [-e, -0.2]], { smooth: true });
  }
  { const [kerb, fill] = G.GYM_TIP; M.use(LAYER.GRAVEL, '#b3b5b8').cap(fill, [], z(LAID + 0.02)).use(LAYER.STUCCO, '#7b7a82').sweep(lift(spline(kerb, { step: 0.3 })), [[0.15, -0.1], [0.15, 0.1], [-0.15, 0.1], [-0.15, -0.1]], { smooth: true, caps: true }); }
  for (const l of G.GYM_BANKS) {
    const q = lift(spline(l, { step: 1.5, straight: 99 })); M.use(LAYER.STUCCO, '#cdc8bb').sweep(q, [[0.18, -0.35], [0.18, 0.37], [0.15, 0.4], [-0.15, 0.4], [-0.18, 0.37], [-0.18, -0.35]], { smooth: true, caps: true });
    for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], k = 0.2 / Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) * k, ny = -(b[0] - a[0]) * k; C.addBlocker([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], 0, C.walkBlockers, [], { key: 'GYM', top: Math.max(a[2], b[2]) + 0.4 }); }
  }
  for (const [o, ...h] of G.GYM_DECKS) M.use(LAYER.TIMBER, '#94877f').terrain(o, 1.2, z(PLANK), { holes: h }).use(LAYER.TIMBER, '#6d625c').sweep(lift(ccwRing(o)), [[0.03, -0.2], [0.03, 0.16], [-0.1, 0.16]], { closed: true, smooth: true });
  for (const [w, l] of G.GYM_LINKS) M.use(LAYER.POUR, '#bdb9ac').sweep(lift(spline(l, { step: 1, straight: 99 })), [[w / 2, -0.2], [w / 2, 0.08], [-w / 2, 0.08], [-w / 2, -0.2]], { smooth: true, caps: true });
  { const [x, y, a] = G.GYM_ISLE, e = ellipse(x, y, a, a, 0, 40), w = lift(e); M.use(LAYER.SOIL, '#6d6048').cap(e, [], z(0.1)).use(LAYER.POUR, '#a9a497').sweep(w, [[0.12, -0.2], [0.12, 0.26], [-0.06, 0.26], [-0.06, 0]], { closed: true, smooth: true }); }
}

// ------------------------------------------------------------------ vents and the open stair
function vents(C, P) {
  const M = P.M, L = C.shine, SLIM = '#2f3b42';
  G.GYM_VENTS.forEach(([x, y], q) => {
    const z = gymRoof(x, y), ring = (r, h, n = 36) => ellipse(x, y, r, r, 0, n).map(([a, b]) => [a, b, z + h]), loop = (r, h) => { const o = ring(r, h); return [...o, o[0]]; }, up = () => [0, 0, 1];
    if (q < 3) { // air outlets: a cone of dark slats, a gap with light in it under the lid
      M.use(LAYER.STUCCO, '#8b9396').cyl(x, y, z - 0.4, z + 0.14, 2.2, 2.16, 36).use(LAYER.RIB, '#454f57').cyl(x, y, z + 0.14, z + 2.62, 2.06, 1.64, 36).use(LAYER.POWDER, '#272e33').cyl(x, y, z + 2.62, z + 2.92, 1.5, 1.5, 36);
      for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a); M.use(LAYER.POWDER, '#586169').tube([[x + c * 2.08, y + d * 2.08, z + 0.14], [x + c * 1.66, y + d * 1.66, z + 2.66]], 0.028, 4); }
      M.use(LAYER.POWDER, '#b4bcc0').sweep(ring(1.64, 0), [[-0.16, 2.9], [0.02, 2.9], [0.02, 3.02], [-0.06, 3.03]], { closed: true, smooth: true }).cyl(x, y, z + 3.02, z + 3.09, 1.6, 0.05, 36);
      L.pane(loop(1.68, 2.64), loop(1.84, 1.7), '#fbf3bd', 0.5, 0).pane(loop(1.52, 2.9), loop(1.52, 2.62), '#fffad8', 1.6, 0.6);
      return;
    }
    // roof lights of the hall below: a plinth, a cone of glass, a lantern of slats under a flat lid
    const N = 16, at = (k, r, h) => { const a = ((k + 0.5) / N) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z + h]; };
    M.use(LAYER.STUCCO, '#666c70').cyl(x, y, z - 0.4, z + 0.84, 2.14, 2.03, 40).use(LAYER.POUR, '#9ea2a3').sweep(ring(2.03, 0, 40), [[0, 0.8], [0.02, 0.8], [0.02, 0.86], [-0.5, 0.88]], { closed: true, smooth: true });
    M.use(LAYER.EPOXY, '#4d7f94').cap(ring(1.52, 0).map(([a, b]) => [a, b]), [], z + 0.87); // the blue floor of the courts shines up
    M.use(LAYER.LOUVER, '#93988e').cyl(x, y, z + 2.26, z + 2.96, 1.24, 1.2, 36);
    P.T.use(118, '#4f616b');
    for (let k = 0; k < N; k++) P.T.at(0, 0, 1, 0, 0).quad(...[at(k, 1.54, 0.9), at(k + 1, 1.54, 0.9), at(k + 1, 1.41, 2.24), at(k, 1.41, 2.24)].map(V)).quad(...[at(k, 1.4, 2.3), at(k + 1, 1.4, 2.3), at(k + 1, 1.34, 2.95), at(k, 1.34, 2.95)].map(V));
    for (let k = 0; k < N; k++) M.use(LAYER.POWDER, SLIM).tube([at(k, 1.56, 0.86), at(k, 1.43, 2.26)], 0.038, 4).use(LAYER.POWDER, '#6d7776').tube([at(k, 1.42, 2.28), at(k, 1.35, 2.96)], 0.022, 4);
    const hoop = (r, h0, h1, tint) => M.use(LAYER.POWDER, tint).sweep(ring(r, 0, N * 2), [[-0.1, h0], [0.03, h0], [0.03, h1], [-0.1, h1]], { closed: true, smooth: true });
    hoop(1.55, 0.86, 0.95, SLIM); hoop(1.43, 2.2, 2.31, SLIM); hoop(1.37, 2.94, 3.01, '#9aa2a6');
    for (let k = 0; k < N; k += 2) M.use(LAYER.POWDER, '#b7bfc2').tube([at(k, 1.44, 2.2), at(k, 1.52, 2.36)], 0.03, 4); // brackets
    M.use(LAYER.POWDER, '#b9c0c4').cyl(x, y, z + 3.01, z + 3.09, 1.39, 0.04, 36);
    L.pane(loop(1.25, 2.94), loop(1.27, 2.28), '#fbf6c4', 0.62, 0.42).line(loop(1.36, 2.9), up, 0.05, '#fffbe2', 1.8);
    const c = ring(1.5, 0.89), f = [...c, c[0]]; L.pane(f, f.map(() => [x, y, z + 0.89]), '#b4e6f2', 0.85).pane(loop(1.5, 0.95), loop(1.39, 2.2), '#6d97a3', 0.12, 0.5);
  });
  const [x, y, a, b, r, top] = G.GYM_STAIR, e = ellipse(x, y, a, b, r, 48), i = ellipse(x, y, a - 0.7, b - 0.7, r, 48), z = gymRoof(x, y);
  M.use(LAYER.POWDER, '#6b747a').sweep(e, [[0, z - 0.5], [0, top - 0.16]], { closed: true, smooth: true }).use(LAYER.POWDER, '#a4acb1').sweep(e, [[0, top - 0.16], [0.05, top - 0.16], [0.05, top], [-0.72, top], [-0.72, top - 0.2]], { closed: true, smooth: true });
  M.use(LAYER.POWDER, '#828b90').sweep(i, [[0, top - 0.2], [0, z]], { closed: true, smooth: true }).use(LAYER.SCREED, '#a7abab').cap(i, [], z + 0.1);
  M.use(LAYER.POWDER, '#c3c9cc').at(x, y, Math.sin(r * D2R), -Math.cos(r * D2R), 0).box(-b + 0.5, b - 0.5, top - 0.34, top - 0.06, -0.16, 0.16, 0);
  { const F = new Face(P, x - Math.cos(r * D2R) * (a + 0.01), y - Math.sin(r * D2R) * (a + 0.01), Math.sin(r * D2R), -Math.cos(r * D2R)); F.M.use(LAYER.POWDER, '#2b3237').box(-0.6, 0.6, z, z + 2.25, -0.3, 0.05, BOTTOM | BACK).use(LAYER.POWDER, '#aab2b6').box(-0.7, -0.6, z, z + 2.3, -0.3, 0.09, BOTTOM).box(0.6, 0.7, z, z + 2.3, -0.3, 0.09, BOTTOM).box(-0.7, 0.7, z + 2.25, z + 2.35, -0.3, 0.09, 0); } // its door, towards the west
  void C;
}

// ------------------------------------------------------------------ oval hall
function hall(C, P) {
  const M = P.M, { x, y, a, b, rot, foot, eaves, ridge, gutter, ends } = G.GYM_HALL, K = 160, oval = (d, k = K) => ellipse(x, y, a + d, b + d, rot, k), E = oval(0), R = oval(-gutter), dir = rot * D2R, [r1, r2] = ends;
  for (const [x0, y0, x1, y1, h0, , kind] of G.GYM_OPENINGS) if (kind === 'door') { // a spot beside every door
    const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l, k = (x0 - x) * uy - (y0 - y) * ux > 0 ? 1 : -1;
    C.shine.cone([x0 - ux * 0.75 + uy * k * 0.09, y0 - uy * 0.75 - ux * k * 0.09, h0 - 0.05], [ux, uy], 1.7, 2.7, '#ffe08a', 0.9);
  }
  const angle = (px, py) => { const u = (px - x) * Math.cos(dir) + (py - y) * Math.sin(dir), v = -(px - x) * Math.sin(dir) + (py - y) * Math.cos(dir); return Math.atan2(v / b, u / a) / D2R; };
  const piece = (d, a0, a1) => ellipse(x, y, a + d, b + d, rot, Math.max(2, Math.round((a1 - a0) / 2.4)), a0, a1);
  // wall of grey panels with one joint half way up, rim, sunk gutter
  M.use(LAYER.PANEL, '#89939d').sweep(E, [[0, foot - 0.4], [0, eaves - 0.14]], { closed: true, smooth: true });
  M.use(LAYER.POWDER, '#6f7880').sweep(E, [[0.012, 13.42], [0.02, 13.44], [0.02, 13.5], [0.012, 13.52]], { closed: true, smooth: true });
  M.use(LAYER.POWDER, '#a9b1b8').sweep(E, [[0, eaves - 0.14], [0.05, eaves - 0.14], [0.05, eaves], [-0.14, eaves], [-0.14, eaves - 0.12]], { closed: true, smooth: true });
  M.use(LAYER.POWDER, '#474f56').sweep(E, [[-0.14, eaves - 0.12], [-gutter - 0.02, eaves - 0.14]], { closed: true, smooth: true }).sweep(R, [[0, eaves - 0.14], [0, eaves + 0.1]], { closed: true, smooth: true });
  M.use(LAYER.POWDER, '#737c83').sweep(oval(-gutter * 0.52), [[0.05, eaves - 0.11], [-0.05, eaves - 0.11]], { closed: true, smooth: true });
  for (const [x0, y0, x1, y1, h0, h1, kind] of G.GYM_OPENINGS) {
    const a0 = angle(x0, y0), a1 = angle(x1, y1), w = piece(0.03, a0, a1), sill = kind === 'door' ? gymRoof(x0, y0) + 0.05 : h0;
    M.use(kind === 'door' ? LAYER.POWDER : LAYER.LOUVER, kind === 'door' ? '#2f363c' : '#3a4249').sweep(w, [[0, sill], [0, h1]], { smooth: true }).use(LAYER.POWDER, '#a0a9b0').sweep(w, [[0, h1], [0.05, h1], [0.05, h1 + 0.07], [0, h1 + 0.07]], { caps: true });
    if (kind === 'door') { const q = w[w.length - 1], p = w[0], l = Math.hypot(q[0] - p[0], q[1] - p[1]); M.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (q[0] - p[0]) / l, (q[1] - p[1]) / l, 0).use(LAYER.POWDER, '#7d868d').box(-0.03, 0.03, sill, h1, 0, 0.05, BACK).use(LAYER.CONCRETE, '#a8aaa6').box(-l / 2 - 0.3, l / 2 + 0.3, sill - 0.35, sill, 0, 1.25, BOTTOM); }
  }
  // thin dark ribs in groups: most at the western end, a few in the north and east
  for (const [a0, a1, k] of [[168, 200, 24], [142, 150, 6], [92, 100, 7], [40, 62, 10], [6, 18, 7], [-14, -4, 5], [205, 216, 6]]) for (let i = 0; i < k; i++) { const t = a0 + ((a1 - a0) * (i + 0.3 + 0.4 * M.rand())) / k, w = piece(0.02, t, t + 0.12); M.use(LAYER.POWDER, '#5c656d').sweep(w, [[0, foot + 0.9 + M.rand() * 0.5], [0, eaves - 0.2]], { smooth: true }); }
  // ribbed roof with four slopes: ribs run down the slope, light covers on ridge and hips
  const nearest = (p) => R.reduce((m, q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1], [sw, se, ne, nw] = [[291.7, -257.4], [367, -262.5], [369.3, -233.6], [293.2, -228.8]].map(nearest), h0 = eaves + 0.1;
  const slope = (i0, i1, A, B, ang) => {
    const m = (i1 - i0 + K) % K || K, c = Math.cos(-ang), s = Math.sin(-ang), uv = (p) => [(p[0] * c - p[1] * s) * 0.94, (p[0] * s + p[1] * c) * 0.94], at = (p, h) => [p[0], h, -p[1]], T = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
    M.at(0, 0, 1, 0, 0);
    for (let k = 0; k < m; k++) { const p = R[(i0 + k) % K], q = R[(i0 + k + 1) % K], g = T(k / m), f = T((k + 1) / m); M.quad(at(p, h0), at(q, h0), at(f, ridge), at(g, ridge), [uv(p), uv(q), uv(f), uv(g)]); }
  };
  M.use(LAYER.RIB, '#b3bfc9'); slope(sw, se, r1, r2, dir); slope(ne, nw, r2, r1, dir); slope(se, ne, r2, r2, dir + Math.PI / 2); slope(nw, sw, r1, r1, dir + Math.PI / 2);
  for (const l of [[[...r1, ridge], [...r2, ridge]], [[...r1, ridge], [...R[sw], h0]], [[...r1, ridge], [...R[nw], h0]], [[...r2, ridge], [...R[se], h0]], [[...r2, ridge], [...R[ne], h0]]]) {
    M.use(LAYER.POWDER, '#ccd5dc').sweep(l, [[0.24, -0.03], [0.2, 0.09], [-0.2, 0.09], [-0.24, -0.03]], { caps: true });
    for (const p of along(l, 4.9)) M.at(p[0], p[1], p[2], p[3], p[5]).use(LAYER.POWDER, '#7b858d').box(-0.03, 0.03, 0.04, 0.11, -0.22, 0.22, BOTTOM);
  }
  // running track round the hall and its low lamps
  const T = (d, k = 120) => oval(d, k).map(([p, q]) => [p, q, gymRoof(p, q)]);
  M.use(LAYER.RUBBER, '#a9594e').sweep(T(2.05), [[0.73, -0.2], [0.73, 0.1], [-0.73, 0.1], [-0.73, -0.2]], { closed: true, smooth: true }).use(LAYER.CONCRETE, '#b5b5ae').sweep(T(0.22), [[0.24, -0.1], [0.24, 0.12], [-0.24, 0.12]], { closed: true, smooth: true });
  for (const p of along(T(1.15), 9.2, { closed: true })) {
    M.use(LAYER.POWDER, '#4c555b').cyl(p[0], p[1], p[5], p[5] + 2.86, 0.045, 0.035, 8).use(LAYER.POWDER, '#d7dcde').cyl(p[0], p[1], p[5] + 2.86, p[5] + 2.95, 0.3, 0.28, 18).use(LAYER.GLOW, '#fff0d8').cyl(p[0], p[1], p[5] + 2.835, p[5] + 2.86, 0.22, 0.22, 14);
    C.lampSpots.push({ x: p[0], y: p[1], h: p[5] + 2.8, r: 7, color: '#ffe6c4', power: 0.5 });
  }
}

/** Ground along the wall: paving in the shade of the canopy, a slot drain beside the free part of the wall in the east. */
function foot(C) {
  const M = C.part('', 'gym:foot').M, xy = (l) => l.map(([x, y]) => [x, y]);
  M.use(LAYER.SLABS, '#9b9c9c').cap([...xy(line(1.9, 0, C0, C2)), ...xy(line(RECESS - 0.2, 0, C0, C2)).reverse()], [], 0.045);
  M.use(LAYER.POWDER, '#39383a').sweep(xy(line(1.85, 0, 2, C0 + 1)), [[0.14, 0.05], [-0.14, 0.05]], { smooth: true });
}

/** Forecourt between hall and grandstand: guard booth, barrier wings, a small turquoise shelter; trees on the lawns beside the lane. */
function forecourt(C) {
  const P = C.part('', 'gym:forecourt'), M = P.M, c = Math.cos(-28.3 * D2R), s = Math.sin(-28.3 * D2R), pill = (d, k = 14) => { const o = [], r = 1.25 + d; for (let i = 0; i <= k; i++) { const a = -Math.PI / 2 + (Math.PI * i) / k; o.push([1.36 + Math.cos(a) * r, Math.sin(a) * r]); } for (let i = 0; i <= k; i++) { const a = Math.PI / 2 + (Math.PI * i) / k; o.push([-1.36 + Math.cos(a) * r, Math.sin(a) * r]); } return o.map(([u, v]) => [399.45 + u * c - v * s, -217.06 + u * s + v * c]); };
  const wall = pill(0), WHITE = '#dfe1e0';
  M.use(LAYER.STUCCO, WHITE).sweep(wall, [[0, 0], [0, 1.05]], { closed: true, smooth: true }).sweep(wall, [[0, 2.35], [0, 3.3], [-0.2, 3.3], [-0.2, 2.86]], { closed: true, smooth: true }).use(LAYER.SCREED, '#77787a').cap(pill(-0.18), [], 2.88);
  M.use(LAYER.POWDER, '#c9cccb').sweep(wall, [[0.03, 1], [0.03, 1.06], [-0.1, 1.06]], { closed: true, smooth: true });
  P.T.use(214, '#27313a').sweep(pill(-0.05), [[0, 1.05], [0, 2.36]], { closed: true, smooth: true });
  for (const p of along(wall, 1.05, { closed: true })) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.STUCCO, WHITE).box(-0.09, 0.09, 1.02, 2.38, -0.12, 0, TOP | BOTTOM);
  C.solid('', wall, 0, 3.3, { pick: false });
  for (const [x, y] of [[403.1, -222.1], [405, -223.3], [406.85, -224.4]]) { // open leaves of a barred gate, each with its taller post
    const F = new Face(P, x, y, Math.cos(55.6 * D2R), Math.sin(55.6 * D2R)); F.M.use(LAYER.POWDER, '#2f3539').box(-0.95, -0.85, 0, 1.85, -0.05, 0.05, BOTTOM).box(0.78, 0.88, 0, 1.85, -0.05, 0.05, BOTTOM).box(-0.05, 0.06, 0, 2.45, -0.05, 0.05, BOTTOM);
    for (const h of [0.16, 0.95, 1.72]) F.M.box(-0.9, 0.83, h, h + 0.07, -0.025, 0.025, 0); for (let i = 1; i < 14; i++) F.M.box(-0.9 + i * 0.124 - 0.012, -0.9 + i * 0.124 + 0.012, 0.2, 1.74, -0.012, 0.012, TOP | BOTTOM);
    C.addBlocker([[x - 0.5, y - 0.9], [x + 0.7, y + 0.6], [x + 0.4, y + 0.9], [x - 0.8, y - 0.6]], 0, C.walkBlockers, [], { top: 2.3 });
  }
  { const F = Face.between(P, [409.1, -225.6], [412, -227.4]); F.M.use(LAYER.POWDER, '#3a4247').box(0, F.len, 1, 1.06, -0.03, 0.03, 0).box(0, F.len, 0.12, 0.17, -0.02, 0.02, 0); for (let q = 0; q <= F.len; q += F.len / 14) F.M.box(q - 0.015, q + 0.015, 0, 1.02, -0.015, 0.015, TOP | BOTTOM); C.addBlocker([[409.1, -225.5], [412, -227.3], [411.9, -227.6], [409, -225.8]], 0, C.walkBlockers, [], { top: 1 }); }
  { const F = Face.between(P, [412, -227], [415.6, -224.7]); F.M.use(LAYER.POWDER, '#56cfd2').box(0, F.len, 2.5, 2.62, -1.5, 0.05, 0).use(LAYER.POWDER, '#dfe4e4'); for (const q of [0.25, F.len - 0.25]) for (const t of [-1.3, -0.15]) F.M.box(q - 0.05, q + 0.05, 0, 2.5, t - 0.05, t + 0.05, BOTTOM | TOP); F.M.use(LAYER.POWDER, '#8a5f3c').box(0.5, F.len - 0.5, 0.42, 0.48, -1.35, -0.95, 0); }
  for (const [x, y, r, h, k] of G.GYM_TREES) C.deckTrees.push([x, y, h, r, h / r > 4.6 ? 'oval' : 'tiered', null, new THREE.Color(k ? '#77853f' : '#4d6436')]);
}

/** White letters lying on the roof: each one at its measured place, turned along the line of its neighbours. */
function lettering(C, key) {
  const { x, y, a, b, rot, eaves, ridge, gutter, ends } = G.GYM_HALL, c = Math.cos(rot * D2R), s = Math.sin(rot * D2R), hl = Math.hypot(ends[1][0] - ends[0][0], ends[1][1] - ends[0][1]) / 2, A = a - gutter, B = b - gutter;
  const lid = (px, py) => { const u = (px - x) * c + (py - y) * s, v = -(px - x) * s + (py - y) * c, k = Math.abs(u) <= hl ? Math.abs(v) / (B * Math.sqrt(Math.max(0.05, 1 - (u / A) ** 2))) : Math.hypot(u / A, v / B); return ridge - (ridge - eaves - 0.1) * Math.min(1, k); };
  G.GYM_LETTERS.forEach((L, j) => L.forEach(([ch, px, py], i) => {
    const p = L[Math.max(0, i - 1)], q = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(q[1] - p[1], q[2] - p[2]), r = [(q[1] - p[1]) / l, (q[2] - p[2]) / l], u = [-r[1], r[0]], fall = (d) => (lid(px + d[0] * 2.5, py + d[1] * 2.5) - lid(px - d[0] * 2.5, py - d[1] * 2.5)) / 5;
    C.lettering.line(ch, { p: [px, py, lid(px, py) + 0.1], r: [...r, fall(r)], u: [...u, fall(u)], size: j ? 6.7 : 8.2, depth: 0.24, color: '#f6f8f8', key, font: 'sans' });
  }));
}
