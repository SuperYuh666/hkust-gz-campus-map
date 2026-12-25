// Sports hall with its ribbon wall and planted roof, grandstand, athletics field and ball courts.
// Outlines, heights and colours from the reference (data/sports-plan.js); court markings are the usual ones.
import { LAYER, ROOM, BACK, TOP, BOTTOM, LEFT, RIGHT, Face, along, railing } from '../build/facade.js';
import { spline, ellipse, shift, scatter, fbm, arc, fray, edgeDistance } from '../build/shape.js';
import { clipHalfPlane } from '../geo-utils.js';
import { GYM_WALL, GYM_ROOF, GYM_HALL, GYM_VENTS, GYM_STAIR, GYM_PATHS, GYM_DECKS, TRACK, STAND, MASTS, TENNIS_E, COURTS, BASKET_N } from '../data/sports-plan.js';

const lerpTable = (T, v) => { if (v <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (v <= T[i][0]) { const [a, x] = T[i - 1], [b, y] = T[i]; return x + ((y - x) * (v - a)) / (b - a); } return T[T.length - 1][1]; };
const D2R = Math.PI / 180, step01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ zones the automatic ground classification leaves alone
const GW = GYM_WALL.map((p) => [p[0], p[1]]), TAIL = [[425.1, -373.1], [433.3, -375.5], [442.4, -376.7], [454.8, -375.7], [464.7, -372.6], [473, -368.1], [479.5, -364], [483, -358.6]];
const field = (s, t) => { const c = Math.cos(TRACK.dir * D2R), n = Math.sin(TRACK.dir * D2R); return [TRACK.x + c * s - n * t, TRACK.y + n * s + c * t]; };
const oval = (r, n = 40, h = TRACK.half) => [...ellipse(h, 0, r, r, 0, n, -90, 90), ...ellipse(-h, 0, r, r, 0, n, 90, 270)].map((p) => field(...p));
export const SPORT_ZONES = [[...GW, ...TAIL], oval(48, 24), COURTS.slab, TENNIS_E.fence, BASKET_N.ring];

export function buildSports(C) { hall(C); stand(C); athletics(C); tennisEast(C); courtGroup(C); basketNorth(C); }

// ------------------------------------------------------------------ sports hall
function hall(C) {
  const key = 'GYM', P = C.part(key), M = P.M, W = spline(GYM_WALL, { step: 2, straight: 99 }), n = W.length, ring = [...W.map((p) => [p[0], p[1]]), ...TAIL];
  const roof = (x, y) => {
    const e = x - (480.7 - (y + 354.4) * 0.518) + 22, lee = Math.max(0, e) * 0.05 * step01(-250, -300, y);
    return lerpTable(GYM_ROOF, y) - lee - 0.35 * step01(384, 366, x) + (0.75 * Math.exp(-(((x - 425) / 17) ** 2) - ((y + 292) / 24) ** 2) + 0.3 * (fbm(x / 9, y / 9) - 0.5)) * step01(-372, -350, y);
  };
  C.gymRoof = roof;
  // planted roof
  M.use(LAYER.MEADOW, '#6c783f').terrain(ring, 2, roof, { tones: ['#8a824e', '#707540', '#5b6d37', '#475f2f'], tint: (x, y) => 0.15 + 0.7 * fbm(x / 21 + 3, y / 21) + 0.35 * Math.exp(-(((x - 428) / 22) ** 2) - ((y + 296) / 30) ** 2) - 0.12 });
  for (const [w, pts] of GYM_PATHS) {
    const l = spline(pts, { step: 1, straight: 99 }).map(([x, y]) => [x, y, roof(x, y)]);
    M.use(LAYER.SLABS, w < 1 ? '#c5bfae' : '#b8b3a8').sweep(l, [[w / 2 + 0.05, -0.3], [w / 2, 0.09], [-w / 2, 0.09], [-w / 2 - 0.05, -0.3]], { smooth: true, caps: true });
  }
  for (const d of GYM_DECKS) { const r = spline(d, { closed: true, step: 1.2, straight: 99 }); M.use(LAYER.TIMBER, '#584a45').terrain(r, 1.5, (x, y) => roof(x, y) + 0.1); }
  for (const [x, y] of scatter(ring, 34, () => M.rand(), { gap: 2.5, margin: 2 })) { // wild shrubs
    if (y < -366 || Math.hypot((x - GYM_HALL.x) / 54, (y - GYM_HALL.y) / 32) < 1) continue;
    C.tufts.push([x, y, roof(x, y) - 0.1, 0.35 + 0.5 * M.rand() ** 2, M.rand() < 0.3 ? 3 : 0]);
  }
  for (const [x, y] of GYM_VENTS) {
    const z = roof(x, y), V = M.use(LAYER.STUCCO, '#4c5459').cyl(x, y, z - 0.4, z + 0.85, 2.08, 1.96, 32);
    V.use(LAYER.PLAIN, '#3b4247').cyl(x, y, z + 0.85, z + 1, 1.8, 1.74, 32).use(LAYER.LOUVER, '#555e64').cyl(x, y, z + 1, z + 2.95, 1.64, 1.24, 32).use(LAYER.PLAIN, '#a4abae').cyl(x, y, z + 2.95, z + 3.16, 1.36, 1.32, 32);
  }

  // ribbon wall: rust-coloured ribs outside, dark parapet inside, grey coping
  const u0 = W.findIndex((p) => p[1] > -311), sEnd = (() => { let k = n - 1; while (k > 0 && W[k][1] < -318) k--; return k; })(); // canopy between these points
  const under = (i) => i >= u0 && i <= sEnd, foot = (i) => (under(i) ? 3.55 : 0), T = 0.28;
  const off = (d) => { const o = W.map((p, i) => { const a = W[Math.max(0, i - 1)], b = W[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + ((b[1] - a[1]) / l) * d, p[1] - ((b[0] - a[0]) / l) * d, p[2]]; }); return o; };
  const O = off(T), I = off(-T), at = (u) => Math.round(u * (n - 1));
  const band = (i0, i1, A, ha, B, hb, o) => M.grid(i1 - i0, 1, (u, v) => { const i = i0 + Math.round(u * (i1 - i0)), p = A[i], q = B[i], a = ha(i, p), b = hb(i, q); return [p[0] + (q[0] - p[0]) * v, p[1] + (q[1] - p[1]) * v, a + (b - a) * v]; }, o);
  const tail = W.findIndex((p, i) => i > n / 2 && p[1] < -330);
  M.use(LAYER.RIB, '#a8694e'); band(0, tail, O, foot, O, (i, p) => p[2] - 0.12);
  M.use(LAYER.STONE, '#8d8e8b'); band(tail, n - 1, O, () => 0, O, (i, p) => p[2] - 0.12);
  M.use(LAYER.PLAIN, '#53595c'); band(0, n - 1, I, (i, p) => roof(p[0], p[1]) - 0.4, I, (i, p) => p[2] - 0.12, { flip: true });
  const O2 = off(T + 0.05), I2 = off(-T - 0.05);
  M.use(LAYER.PLAIN, '#868b8c'); band(0, n - 1, O2, (i, p) => p[2] - 0.14, O2, (i, p) => p[2]); band(0, n - 1, O2, (i, p) => p[2], I2, (i, p) => p[2]); band(0, n - 1, I2, (i, p) => p[2], I2, (i, p) => p[2] - 0.14); band(0, n - 1, I2, (i, p) => p[2] - 0.14, O2, (i, p) => p[2] - 0.14);
  for (const p of along(I.map((q) => [q[0], q[1], roof(q[0], q[1])]), 2.4)) M.at(p[0], p[1], p[2], p[3], p[5]).use(LAYER.PLAIN, '#454b4e').box(-0.03, 0.03, 0, 0.9, -0.12, -0.02, BOTTOM);

  // canopy running round the foot of the wall, dark glazing set back below it
  const L = sEnd - u0, wide = (i) => 0.35 + (2.55 + 0.7 * step01(-262, -285, W[i][1]) * step01(400, 350, W[i][0])) * step01(0, 7, i - u0) * step01(0, 9, sEnd - i);
  const edge = W.map((p, i) => { const a = W[Math.max(0, i - 1)], b = W[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = under(i) ? wide(i) + T : T; return [p[0] + ((b[1] - a[1]) / l) * d, p[1] - ((b[0] - a[0]) / l) * d]; });
  const glassEnd = W.findIndex((p, i) => i > u0 && p[1] > -238); // the north-east stretch is covered with ribbed glass
  M.use(LAYER.SEAM, '#c3ccd2'); band(u0, glassEnd, edge, () => 3.28, O, () => 3.78);
  M.use(LAYER.PLAIN, '#eceeed'); band(glassEnd, sEnd, edge, () => 3.28, O, () => 3.78);
  M.use(LAYER.PLAIN, '#e4e7e7'); band(u0, sEnd, edge, () => 2.95, edge, () => 3.28);
  M.use(LAYER.PLAIN, '#cfd3d4'); band(u0, sEnd, edge, () => 2.95, O, () => 3.3, { flip: true });
  const S = off(-1.5); M.use(LAYER.PLAIN, '#8d9294'); band(u0, sEnd, O, () => 3.4, S, () => 3.4, { flip: true });
  for (let i = u0; i < sEnd; i += 2) {
    const a = S[i], b = S[Math.min(sEnd, i + 2)], F = Face.between(P, a, b);
    F.glass(0, F.len, 0.35, 3.4, 0, { room: ROOM.HALL, w: 4, sh: 3.6, base: 0, d: 9, tint: '#78848b', seed: i & 7 });
    F.M.use(LAYER.PLAIN, '#3d4448').box(-0.04, 0.04, 0, 3.4, -0.05, 0.09, BACK | TOP | BOTTOM).box(0, F.len, 0, 0.36, -0.05, 0.05, BACK | LEFT | RIGHT | BOTTOM).box(0, F.len, 2.35, 2.42, -0.02, 0.05, BACK | LEFT | RIGHT);
  }
  for (const p of along(edge.slice(u0, sEnd + 1), 9, { inset: 4 })) C.lampSpots.push({ x: p[0] - p[3] * 1.2, y: p[1] + p[2] * 1.2, h: 2.9, r: 7, color: '#ffe6c4', power: 0.8 });

  // open stair drum
  { const [x, y, a, b, r, top] = GYM_STAIR, e = ellipse(x, y, a, b, r, 44), z = roof(x, y);
    M.use(LAYER.PLAIN, '#5c6367').sweep(e, [[0, z - 0.4], [0, top - 0.18]], { closed: true, smooth: true }).use(LAYER.PLAIN, '#d5d9da').sweep(e, [[0, top - 0.18], [0.06, top - 0.18], [0.06, top], [-0.42, top], [-0.42, top - 0.2]], { closed: true, smooth: true });
    M.use(LAYER.PLAIN, '#454b4f').sweep(ellipse(x, y, a - 0.36, b - 0.36, r, 44), [[0, top - 0.2], [0, z]], { closed: true, smooth: true }).use(LAYER.SCREED, '#7d8183').cap(e, [], z + 0.1);
    M.use(LAYER.PLAIN, '#e3e5e4').at(x, y, Math.cos(r * D2R), Math.sin(r * D2R), 0).box(-a + 0.5, a - 0.5, z + 1.5, z + 1.75, -0.7, 0.7, 0).box(-0.12, 0.12, z, top - 0.5, -0.12, 0.12, 0); }

  // oval hall: dark metal wall, standing-seam roof with four slopes
  const { x, y, a, b, rot, foot: h0, eaves, ridge, ends } = GYM_HALL, N = 144, E = ellipse(x, y, a, b, rot, N), [r1, r2] = ends;
  M.use(LAYER.PANEL, '#596167').sweep(E, [[0, h0 - 0.4], [0, eaves - 0.35]], { closed: true, smooth: true });
  M.use(LAYER.PLAIN, '#7f888d').sweep(E, [[0, eaves - 0.36], [0.24, eaves - 0.3], [0.24, eaves - 0.02], [-0.3, eaves + 0.02]], { closed: true, smooth: true });
  M.use(LAYER.PLAIN, '#6b7479').sweep(E, [[0.03, h0 + 1.5], [0.05, h0 + 1.5], [0.05, h0 + 1.58], [0.03, h0 + 1.58]], { closed: true, smooth: true });
  for (const [d0, d1] of [[-34, -21], [-13, 1], [9, 22], [152, 162], [57, 66]]) { // louvred openings, by angle round the oval
    const w = ellipse(x, y, a + 0.04, b + 0.04, rot, Math.round((d1 - d0) / 2.5), d0, d1);
    M.use(LAYER.LOUVER, '#2d3337').sweep(w, [[0, h0 + 1], [0, eaves - 0.9]], { smooth: true }).use(LAYER.PLAIN, '#7b858a').sweep(w, [[0, eaves - 0.9], [0.06, eaves - 0.9], [0.06, eaves - 0.8], [0, eaves - 0.8]], { caps: true });
  }
  const nearest = (p) => E.reduce((m, q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1], [sw, se, ne, nw] = [[292.4, -256.7], [365.7, -259.5], [367, -229.3], [295.3, -228]].map(nearest);
  const slope = (i0, i1, A, B, ang) => { // roof plane between part of the oval and the ridge
    const m = ((i1 - i0 + N) % N) || N, c = Math.cos(-ang), s = Math.sin(-ang), uv = (p) => [(p[0] * c - p[1] * s) * 0.44, (p[0] * s + p[1] * c) * 0.44], V = (p, h) => [p[0], h, -p[1]], R = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
    M.at(0, 0, 1, 0, 0);
    for (let k = 0; k < m; k++) { const p = E[(i0 + k) % N], q = E[(i0 + k + 1) % N], g = R(k / m), f = R((k + 1) / m); M.quad(V(p, eaves), V(q, eaves), V(f, ridge), V(g, ridge), [uv(p), uv(q), uv(f), uv(g)]); }
  };
  const dir = rot * D2R; M.use(LAYER.RIB, '#c0c7cc');
  slope(sw, se, r1, r2, dir); slope(ne, nw, r2, r1, dir); M.use(LAYER.RIB, '#b9c1c6'); slope(se, ne, r2, r2, dir + Math.PI / 2); slope(nw, sw, r1, r1, dir + Math.PI / 2);
  M.use(LAYER.PLAIN, '#c4cace'); M.tube([[...r1, ridge], [...r2, ridge]], 0.16, 6); for (const [r, i] of [[r1, sw], [r1, nw], [r2, se], [r2, ne]]) M.tube([[...r, ridge], [...E[i], eaves + 0.03]], 0.09, 6);
  // running track round the hall
  const TR = (d) => ellipse(x, y, a + d, b + d, rot, 96).map(([p, q]) => [p, q, roof(p, q)]);
  M.use(LAYER.RUBBER, '#a8503f').sweep(TR(2.7), [[0.95, 0.09], [-0.95, 0.09]], { closed: true, smooth: true }).use(LAYER.CONCRETE, '#b7b7b1').sweep(TR(2.7), [[1.08, 0.02], [1.08, 0.12], [0.95, 0.12]], { closed: true, smooth: true }).use(LAYER.GRAVEL, '#8c8b80').sweep(TR(0.85), [[0.9, 0.06], [-0.9, 0.06]], { closed: true, smooth: true });
  M.use(LAYER.PLAIN, '#e4ddd4').sweep(TR(2.7), [[0.03, 0.1], [-0.03, 0.1]], { closed: true, smooth: true });

  const flat = (x0, y0, d) => { const i = nearest([x0, y0]), e = ellipse(x, y, a - d, b - d, rot, N); return [...e.slice(i - N / 2 < 0 ? i - N / 2 + N : i - N / 2), ...e.slice(0, i - N / 2 < 0 ? i - N / 2 + N : i - N / 2)]; };
  const lid = (px, py) => { // height on the roof planes
    const c = Math.cos(dir), s = Math.sin(dir), u = (px - x) * c + (py - y) * s, v = -(px - x) * s + (py - y) * c, k = Math.hypot(u / a, v / b), hl = 23.6, f = Math.abs(u) <= hl ? Math.abs(v) / (b * Math.sqrt(Math.max(0.05, 1 - (u / a) ** 2))) : k; return ridge - (ridge - eaves) * Math.min(1, f) + 0.12;
  };
  C.lettering.path('HKUST(GZ)', flat(329, -271, 4.6), { h: lid, size: 6, flat: true, key, gap: 0.42, color: '#f3f5f5', font: 'light' }).path('香港科技大学(广州)', flat(331, -217, 4.6), { h: lid, size: 6.2, flat: true, key, gap: 0.3, color: '#f3f5f5' });
  for (const [px, py] of [[298.5, -213.8], [303.5, -280.4]]) { const i = W.reduce((m, q, k) => { const d = Math.hypot(q[0] - px, q[1] - py); return d < m[0] ? [d, k] : m; }, [1e9, 0])[1], w = O.slice(i - 7, i + 8); C.lettering.path('体育馆', w, { h: 9.6, size: 1.9, key, lift: 0.08, depth: 0.12, color: '#463a35' }).path('SPORTS HALL', w, { h: 7.7, size: 1.15, key, lift: 0.08, depth: 0.12, color: '#463a35' }); }

  // simplified volumes: the hall and slices of the rising roof
  const slices = [[-377, -361, 1.6], [-361, -345, 4], [-345, -329, 6], [-329, -313, 7.8], [-313, -295, 9.4], [-295, -200, 10.6]];
  for (const [y0, y1, h] of slices) { const r = clipHalfPlane(clipHalfPlane(ring, 0, y0, 0, 1), 0, y1, 0, -1); if (r.length > 2) C.solid(key, r, 0, h); }
  C.solid(key, ellipse(x, y, a, b, rot, 40), h0, eaves + 0.4, { walk: false });
  C.noTrees.insertBox(272, -380, 486, -204, { ring });
  C.addFootprint(key, ring); C.anchors.set(key, { x, y, h: 21 });
}

// ------------------------------------------------------------------ grandstand
function stand(C) {
  const key = 'STAND', P = C.part(key), M = P.M, c = Math.cos(TRACK.dir * D2R), s = Math.sin(TRACK.dir * D2R), F = new Face(P, TRACK.x, TRACK.y, c, s), WALL = '#cfd2d2', GREY = '#a3a8a9';
  const A = -38.6, B = 39.2, f0 = 53, H0 = 3.3, run = 0.86, rise = 0.46, rows = 8, back = f0 + 1.4 + rows * run + 0.9; // t runs away from the field in this frame
  const m = F.M; m.use(LAYER.CONCRETE, '#bfc1be').box(A - 2.5, B + 2.5, 0, 0.12, f0 - 1.6, 74, BOTTOM);
  m.use(LAYER.STUCCO, WALL).box(A, B, 0, H0, f0, back, BOTTOM);
  for (const [q, w, h] of [[36.8, 1.4, 2.2], [32.4, 1.5, 2.3], [27, 1.6, 2.3], [23.2, 0.7, 1.9], [19.6, 6, 2.4], [12.2, 0.7, 1.9], [7.8, 1.7, 2.3], [-6.8, 0.7, 1.9], [-9.4, 1.6, 2.4], [-18.4, 1.6, 2.4], [-22.4, 0.6, 1.8], [-27.2, 1.6, 2.4], [-31.2, 0.7, 1.9], [-37, 1.4, 2.2]]) {
    m.use(LAYER.PLAIN, '#51595d').box(q - w / 2, q + w / 2, 0.12, h, f0 - 0.03, f0 + 0.02, BOTTOM).use(LAYER.PLAIN, '#8e9699').box(q - w / 2 - 0.08, q + w / 2 + 0.08, h, h + 0.09, f0 - 0.06, f0 + 0.02, 0);
  }
  m.use(LAYER.STUCCO, '#dcdfde').box(A - 1.2, B + 1.2, H0 - 0.05, H0 + 0.42, f0 - 0.12, f0 + 0.06, 0);
  railing(P, [F.pt(B, f0), F.pt(A, f0)], H0 + 0.38, { height: 0.7, post: 2, glass: false, color: '#c5cbcd' });
  const tier = (i) => H0 + rise * i;
  for (let i = 0; i < rows; i++) F.M.use(LAYER.CONCRETE, GREY).box(A + 0.3, B - 0.3, H0 - 0.05, tier(i + 1), f0 + 1.4 + i * run, f0 + 1.4 + (i + 1) * run, BOTTOM);
  F.M.box(A + 0.3, B - 0.3, H0 - 0.05, tier(rows), f0 + 1.4 + rows * run, back, BOTTOM);
  const blocks = [[26.4, 34.8], [17.5, 25.8], [8.4, 16.3], [1.4, 6.9], [-9.8, -4.4], [-18.7, -11.3], [-27.5, -19.6], [-35.5, -28.2]];
  for (const [b0, b1] of blocks) {
    for (let i = 0; i < rows; i++) for (let q = b0 + 0.25; q < b1 - 0.2; q += 0.52) { const t0 = f0 + 1.4 + i * run + 0.3, h = tier(i + 1); F.M.use(LAYER.PLAIN, '#e6e8e6').box(q - 0.21, q + 0.21, h + 0.3, h + 0.38, t0, t0 + 0.42, 0).box(q - 0.21, q + 0.21, h + 0.38, h + 0.72, t0 + 0.36, t0 + 0.42, BOTTOM); }
    for (let i = 0; i < rows; i++) F.M.use(LAYER.CONCRETE, '#c3c6c4').box(b1 + 0.02, b1 + 0.75, tier(i), tier(i + 0.5), f0 + 1.4 + i * run - run * 0.5, f0 + 1.4 + i * run, BOTTOM);
  }
  for (const q of [0.9, -4]) F.M.use(LAYER.STUCCO, WALL).box(q - 0.15, q + 0.15, H0, H0 + 3.4, f0 + 0.4, back, BOTTOM); // stair well in the middle
  F.M.use(LAYER.PLAIN, '#454d51').box(-3.85, 0.75, H0, H0 + 2.7, f0 + 5.5, f0 + 5.6, BOTTOM);
  for (const [q, e] of [[A, -1], [B, 1]]) { // raking end walls and the stairs outside them
    const S = F.M.use(LAYER.STUCCO, WALL), a = q - 0.16, b = q + 0.16, top = 8.5, V = (x, h, t) => [x, h, t];
    S.quad(V(b, H0 - 0.05, back), V(b, H0 - 0.05, f0), V(b, 4.4, f0), V(b, top, back)).quad(V(a, H0 - 0.05, f0), V(a, H0 - 0.05, back), V(a, top, back), V(a, 4.4, f0)).quad(V(a, 4.4, f0), V(a, top, back), V(b, top, back), V(b, 4.4, f0)).box(a, b, H0 - 0.05, 4.4, f0 - 0.02, f0 + 0.05, TOP | BOTTOM);
    const Q = Face.between(P, F.pt(q + e * 1.15, back - 1.2), F.pt(q + e * 1.15, f0 + 1.4)), n = 20; for (let i = 0; i < n; i++) Q.M.use(LAYER.CONCRETE, '#b6b9b8').box((i * Q.len) / n, ((i + 1) * Q.len) / n, 0, (H0 * (i + 1)) / n, -0.85, 0.85, BOTTOM);
    Q.M.box(Q.len, Q.len + 1.6, 0, H0, -1, 1, BOTTOM);
    const w = e * -1; for (const t of [w * 0.95]) Q.M.use(LAYER.STUCCO, '#d6d9d8').quad(V(0, 0, t), V(Q.len, H0, t), V(Q.len, H0 + 1, t), V(0, 1, t)).quad(V(Q.len, H0, t - 0.02), V(0, 0, t - 0.02), V(0, 1, t - 0.02), V(Q.len, H0 + 1, t - 0.02)).quad(V(0, 0, t + 0.02), V(Q.len, 0, t + 0.02), V(Q.len, H0, t + 0.02), V(0, 0, t + 0.02)).quad(V(Q.len, 0, t - 0.02), V(0, 0, t - 0.02), V(Q.len, H0, t - 0.02), V(Q.len, H0, t - 0.02));
  }
  F.M.use(LAYER.STUCCO, WALL).box(A, B, H0, 8.3, back - 0.25, back, BOTTOM);
  for (let q = A + 4; q < B - 2; q += 8.1) { F.M.use(LAYER.PLAIN, '#4b5458').box(q, q + 1.8, 0.1, 2.4, back, back + 0.03, BOTTOM).box(q + 3, q + 6, 1.1, 2.3, back, back + 0.03, 0); F.M.use(LAYER.PLAIN, '#69747a').box(q + 0.4, q + 6.8, 5, 6.4, back, back + 0.03, 0); }

  // canopy: a thin white leaf, higher along the field, its front edge gently scalloped
  const at = (T, v) => lerpTable(T, v), X0 = STAND.front[0][0] + 0.02, X1 = STAND.front[STAND.front.length - 1][0] - 0.02, z = (t) => lerpTable(STAND.top, t), nu = 84, nv = 12;
  const pt = (u, v, d) => { const q = X0 + (X1 - X0) * (0.5 - 0.5 * Math.cos(u * Math.PI)), a = at(STAND.back, q), b = at(STAND.front, q), t = a + (b - a) * v, sc = 0.2 * Math.cos((q / 86.4) * Math.PI * 14) * step01(0.55, 1, v) * step01(0, 0.12, u) * step01(1, 0.88, u), p = field(q, t); return [p[0], p[1], z(t) + 0.35 * Math.sin(v * Math.PI) * Math.sin(u * Math.PI) + sc - d(u, v)]; };
  const thick = (u, v) => 0.22 + 0.6 * Math.sin(v * Math.PI) ** 0.7 * Math.min(1, Math.sin(u * Math.PI) * 2.5);
  M.use(LAYER.PLAIN, '#f3f4f2').grid(nu, nv, (u, v) => pt(u, v, () => 0)); M.use(LAYER.PLAIN, '#dfe3e3').grid(nu, nv, (u, v) => pt(u, v, thick), { flip: true });
  M.use(LAYER.PLAIN, '#e9ebea').grid(nu, 1, (u, v) => pt(u, 1, (a, b) => thick(a, b) * (1 - v)), { flip: true }).grid(nu, 1, (u, v) => pt(u, 0, (a, b) => thick(a, b) * (1 - v)));
  for (const v of [0.045, 0.955]) M.use(LAYER.PLAIN, '#b4babb').tube(Array.from({ length: 61 }, (_, i) => pt(0.02 + (0.96 * i) / 60, v, () => -0.01)), 0.05, 5);
  for (let i = 0; i < 9; i++) {
    const q = -33 + i * 8.3, t = Math.min(70.4, -at(STAND.back, q) - 2.6), p = F.pt(q, t), u = z(-t) - 0.4, k = F.pt(q, back - 0.2), g = F.pt(q, 55.6);
    M.use(LAYER.PLAIN, '#dfe2e2').cyl(p[0], p[1], 0, u, 0.3, 0.28, 16, { top: false }); M.tube([[k[0], k[1], 7.9], [g[0], g[1], z(-55.6) - 0.7]], 0.13, 8); M.tube([[k[0], k[1], 7.9], [p[0], p[1], u - 0.3]], 0.12, 8);
    C.addBlocker([[p[0] - 0.4, p[1] - 0.4], [p[0] + 0.4, p[1] - 0.4], [p[0] + 0.4, p[1] + 0.4], [p[0] - 0.4, p[1] + 0.4]], 0, C.walkBlockers, [], { top: 8 });
  }
  const body = [[A, f0], [B, f0], [B, back], [A, back]].map((p) => F.pt(...p)), leaf = [...STAND.front.map(([a, b]) => field(a, b)), ...STAND.back.slice(1, -1).reverse().map(([a, b]) => field(a, b))];
  C.solid(key, body, 0, 5.5); C.solid(key, leaf, 9, 10.4, { walk: false });
  C.addFootprint(key, leaf); C.anchors.set(key, { x: field(0, -61)[0], y: field(0, -61)[1], h: 14 });
  C.noTrees.insertBox(368, -212, 412, -118, { ring: leaf });
  for (let q = -32; q <= 32; q += 16) { const p = F.pt(q, 58); C.lampSpots.push({ x: p[0], y: p[1], h: 9, r: 12, color: '#f2f6ff', power: 0.8 }); }
}

// ------------------------------------------------------------------ markings
/** Painted ground in the frame of one court: s along it, t to the right. */
class Marks {
  constructor(M, x, y, deg, h) { Object.assign(this, { M, x, y, c: Math.cos(deg * D2R), s: Math.sin(deg * D2R), h }); }
  pt(s, t) { return [this.x + this.c * s + this.s * t, this.y + this.s * s - this.c * t]; }
  fill(layer, color, s0, s1, t0, t1, d = 0) { const h = this.h + d; this.M.use(layer, color).at(this.x, this.y, this.c, this.s, 0).quad([s0, h, t1], [s1, h, t1], [s1, h, t0], [s0, h, t0], [[s0, -t1], [s1, -t1], [s1, -t0], [s0, -t0]]); return this; }
  ink(color, w, d = 0.012) { this.color = color; this.w = w; this.d = d; return this; }
  bar(s0, t0, s1, t1) {
    const l = Math.hypot(s1 - s0, t1 - t0), a = ((s1 - s0) / l) * this.w * 0.5, b = ((t1 - t0) / l) * this.w * 0.5, h = this.h + this.d; s0 -= a; t0 -= b; s1 += a; t1 += b;
    this.M.use(LAYER.PLAIN, this.color).at(this.x, this.y, this.c, this.s, 0).quad([s0 - b, h, t0 + a], [s1 - b, h, t1 + a], [s1 + b, h, t1 - a], [s0 + b, h, t0 - a]); return this;
  }
  rect(s0, s1, t0, t1) { return this.bar(s0, t0, s1, t0).bar(s0, t1, s1, t1).bar(s0, t0, s0, t1).bar(s1, t0, s1, t1); }
  arc(s, t, r, a0, a1) { const n = Math.max(6, Math.round((Math.abs(a1 - a0) * D2R * r) / 0.7)); for (let i = 0; i < n; i++) { const a = (a0 + ((a1 - a0) * i) / n) * D2R, b = (a0 + ((a1 - a0) * (i + 1)) / n) * D2R; this.bar(s + Math.cos(a) * r, t + Math.sin(a) * r, s + Math.cos(b) * r, t + Math.sin(b) * r); } return this; }
  disc(layer, color, s, t, r, d = 0.006) { const [x, y] = this.pt(s, t); this.M.use(layer, color).cap(ellipse(x, y, r, r, 0, 32), [], this.h + d); return this; }
}
const INK = '#eef1ef';

function net(P, K, half, h, color = '#1f2a2c') {
  const F = new Face(P, ...K.pt(0, -half), K.s, -K.c, half * 2); // across the court
  F.M.use(LAYER.PLAIN, '#39444a'); for (const s of [0, half * 2]) F.M.box(s - 0.05, s + 0.05, K.h, K.h + h + 0.06, -0.05, 0.05, BOTTOM);
  P.T.use(120, color); F.T.rect(0, half * 2, K.h + 0.05, K.h + h, 0); F.M.use(LAYER.PLAIN, '#e8ebea').box(0, half * 2, K.h + h - 0.06, K.h + h + 0.01, -0.02, 0.02, 0);
}
function tennis(P, x, y, deg, h, tone) {
  const K = new Marks(P.M, x, y, deg, h).fill(LAYER.RUBBER, tone, -11.95, 11.95, -5.55, 5.55, 0.006).ink(INK, 0.08);
  K.rect(-11.885, 11.885, -5.485, 5.485).bar(-11.885, -4.115, 11.885, -4.115).bar(-11.885, 4.115, 11.885, 4.115).bar(-6.4, -4.115, -6.4, 4.115).bar(6.4, -4.115, 6.4, 4.115).bar(-6.4, 0, 6.4, 0).bar(-11.885, 0, -11.6, 0).bar(11.6, 0, 11.885, 0);
  net(P, K, 6.4, 1.05);
}
function basketball(P, x, y, deg, h, { floor, paint, line = INK, post = '#27395c', flip = false }) {
  const M = P.M, K = new Marks(M, x, y, deg, h).fill(LAYER.RUBBER, floor, -14.1, 14.1, -7.6, 7.6, 0.005); void flip;
  K.disc(LAYER.RUBBER, paint, 0, 0, 1.8, 0.009);
  for (const e of [-1, 1]) K.fill(LAYER.RUBBER, paint, e < 0 ? -14 : 8.2, e < 0 ? -8.2 : 14, -2.45, 2.45, 0.009);
  K.ink(line, 0.07, 0.016).rect(-14, 14, -7.5, 7.5).bar(0, -7.5, 0, 7.5).arc(0, 0, 1.8, 0, 360);
  for (const e of [-1, 1]) {
    K.rect(e < 0 ? -14 : 8.2, e < 0 ? -8.2 : 14, -2.45, 2.45).arc(e * 8.2, 0, 1.8, e < 0 ? -90 : 90, e < 0 ? 90 : 270).bar(e * 14, -6.6, e * 11.01, -6.6).bar(e * 14, 6.6, e * 11.01, 6.6).arc(e * 12.425, 0, 6.75, e < 0 ? -78 : 102, e < 0 ? 78 : 258).arc(e * 12.425, 0, 1.25, e < 0 ? -90 : 90, e < 0 ? 90 : 270);
    const F = new Face(P, ...K.pt(e * 15.2, 0), -e * K.c, -e * K.s), m = F.M; // stand: foot behind the line, arm reaching over the court
    m.use(LAYER.PLAIN, post).box(-0.5, 0.5, h, h + 0.25, -0.45, 0.45, BOTTOM).box(-0.11, 0.11, h, h + 2.5, -0.11, 0.11, BOTTOM);
    const Z = (s, z) => [...F.pt(s, 0), h + z]; P.M.tube([Z(0, 2.35), Z(0.25, 3), Z(0.9, 3.35), Z(2.3, 3.42)], 0.085, 8); P.M.tube([Z(0, 2.1), Z(0.9, 2.75), Z(2.3, 2.95)], 0.05, 6);
    F.M.use(LAYER.PLAIN, '#e9eef0').box(2.36, 2.41, h + 2.9, h + 3.95, -0.9, 0.9, 0).use(LAYER.PLAIN, '#c2402f').box(2.41, 2.42, h + 3.05, h + 3.5, -0.3, 0.3, 0);
    const rim = F.pt(2.41 + 0.38, 0); P.M.use(LAYER.PLAIN, '#d2562c').tube(ellipse(rim[0], rim[1], 0.23, 0.23, 0, 14).concat([ellipse(rim[0], rim[1], 0.23, 0.23, 0, 14)[0]]).map((p) => [...p, h + 3.05]), 0.018, 5, { caps: false });
    P.T.use(110, '#f4f4f0').cyl(rim[0], rim[1], h + 2.62, h + 3.05, 0.14, 0.23, 12, { top: false });
  }
}
function badminton(P, x, y, deg, h, tone) {
  const K = new Marks(P.M, x, y, deg, h).fill(LAYER.RUBBER, tone, -6.85, 6.85, -3.2, 3.2, 0.006).ink(INK, 0.05);
  K.rect(-6.7, 6.7, -3.05, 3.05).bar(-6.7, -2.59, 6.7, -2.59).bar(-6.7, 2.59, 6.7, 2.59).bar(-1.98, -3.05, -1.98, 3.05).bar(1.98, -3.05, 1.98, 3.05).bar(-5.94, -3.05, -5.94, 3.05).bar(5.94, -3.05, 5.94, 3.05).bar(-6.7, 0, -1.98, 0).bar(1.98, 0, 6.7, 0);
  net(P, K, 3.05, 1.52);
}

/** Wire fence with dark windscreen along a path of map points. */
export function meshFence(C, P, path, h0, { h = 4, closed = true, tone = '#24453a', opacity = 150, post = '#2f4a42', gates = [] } = {}) {
  const M = P.M.use(LAYER.PLAIN, post), bar = (z, r) => M.sweep(path, [[r, z - r], [r, z + r], [-r, z + r], [-r, z - r], [r, z - r]], { closed });
  bar(h0 + h, 0.035); bar(h0 + h * 0.5, 0.025); bar(h0 + 0.12, 0.025);
  for (const p of along(path, 3, { closed })) { M.at(p[0], p[1], p[2], p[3], 0).box(-0.04, 0.04, h0, h0 + h + 0.06, -0.04, 0.04, BOTTOM); }
  P.T.use(opacity, tone).sweep(path, [[0, h0 + 0.12], [0, h0 + h - 0.02]], { closed });
  if (C) for (let i = 0; i < path.length - (closed ? 0 : 1); i++) { const a = path[i], b = path[(i + 1) % path.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = ((b[1] - a[1]) / l) * 0.12, ny = (-(b[0] - a[0]) / l) * 0.12; const cuts = gates.filter((g) => g[0] === i).map((g) => [g[1], g[2]]); let s = 0; for (const [g0, g1] of [...cuts, [l, l]]) { if (g0 > s + 0.1) { const A = [a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l], B = [a[0] + ((b[0] - a[0]) * g0) / l, a[1] + ((b[1] - a[1]) * g0) / l]; C.addBlocker([[A[0] + nx, A[1] + ny], [B[0] + nx, B[1] + ny], [B[0] - nx, B[1] - ny], [A[0] - nx, A[1] - ny]], 0, C.walkBlockers, [], { top: h }); } s = g1; } }
}
/** Court light: mast with a cross arm carrying four lamps. */
function courtLight(C, P, x, y, h0, H = 8) {
  const M = P.M; M.use(LAYER.PLAIN, '#8f999c').cyl(x, y, h0, h0 + 0.3, 0.2, 0.16, 10).cyl(x, y, h0, H, 0.075, 0.05, 8);
  const a = (x * 7 + y) % 1; M.at(x, y, Math.cos(a), Math.sin(a), 0).box(-0.75, 0.75, H - 0.04, H + 0.04, -0.035, 0.035, 0);
  for (const [s, t] of [[-0.7, -0.35], [-0.7, 0.35], [0.7, -0.35], [0.7, 0.35]]) M.use(LAYER.PLAIN, '#d9dcdb').box(s - 0.22, s + 0.22, H + 0.02, H + 0.14, t - 0.3, t + 0.3, BOTTOM).use(LAYER.GLOW, '#f4f7ff').box(s - 0.19, s + 0.19, H, H + 0.03, t - 0.26, t + 0.26, TOP);
  C.lampSpots.push({ x, y, h: H, r: 13, color: '#eaf2ff', power: 1.5 });
}

// ------------------------------------------------------------------ athletics field
function athletics(C) {
  const key = 'TRACK', P = C.part(key), M = P.M; P.group = 'ground';
  const h = 0.12, K = new Marks(M, TRACK.x, TRACK.y, TRACK.dir, h), RED = '#b04843', DEEP = '#a5353a', TEAL = '#2f9c86', R = TRACK.r, L = TRACK.half, W = R + TRACK.lane * TRACK.lanes; // Marks: t to the right, so the grandstand lies at t > 0
  // apron, running surface, infield
  const apron = [...ellipse(L, 0, 1, 1, 0, 40, -90, 90).map(([a, b]) => { const g = Math.atan2(b, a - L) / D2R, r = 47.8 + 2.8 * step01(40, 90, Math.abs(g)); return field(L + (a - L) * r, b * r); }), ...ellipse(-L, 0, 1, 1, 0, 40, 90, 270).map(([a, b]) => { const r = 48.7 + 2.3 * step01(0.72, 0.98, Math.abs(b)); return field(-L + (a + L) * r, b * r); })];
  M.use(LAYER.RUBBER, TEAL).cap(apron, [], h).sweep(apron, [[0.12, -0.02], [0.12, h + 0.02], [0, h + 0.02]], { closed: true, smooth: true });
  for (const q of [[[-73, 50.6], [-40, 50.6], [-40, 38], [-80, 30]], [[40, 50.6], [63, 50.6], [77, 34], [40, 38]]]) M.cap(q.map(([s, t]) => field(s, -t)), [], h - 0.004);
  M.use(LAYER.RUBBER, RED).cap(oval(W), [], h + 0.012); K.fill(LAYER.RUBBER, RED, -67.4, 57, R - 0.3, 48.9, 0.014);
  M.use(LAYER.RUBBER, DEEP).cap(oval(R), [], h + 0.018);
  // pitch: 22 mown stripes
  for (let i = 0; i < 22; i++) K.fill(LAYER.TURF, i % 2 ? '#67874a' : '#3f6138', -52.2 + (i * 104.4) / 22, -52.2 + ((i + 1) * 104.4) / 22, -34.5, 34.5, 0.026);
  K.ink(INK, 0.09, 0.03);
  for (let k = 0; k <= TRACK.lanes; k++) { const r = R + k * TRACK.lane; M.use(LAYER.PLAIN, INK).sweep(oval(r), [[0.045, h + 0.03], [-0.045, h + 0.03]], { closed: true, smooth: true }); }
  for (let k = 0; k <= 10; k++) { const t = R + k * TRACK.lane; K.bar(-67.2, t, -L, t); K.bar(L, t, 57, t); if (k > 8) K.bar(-L, t, L, t); }
  for (const s of [-67.2, -58, L, 48.6]) K.bar(s, R, s, R + 10 * TRACK.lane);
  for (let k = 0; k < 8; k++) { // staggered starts and relay marks
    const r = R + (k + 0.5) * TRACK.lane, turn = ((k * TRACK.lane * Math.PI) / r) / D2R, mark = (cx, a) => { const x = Math.cos(a * D2R), y = Math.sin(a * D2R); K.bar(cx + x * (r - 0.55), y * (r - 0.55), cx + x * (r + 0.55), y * (r + 0.55)); };
    mark(L, 90 - turn * 0.98); mark(L, 28 - turn * 0.5); mark(-L, -90 - turn * 0.98 + 180 * 0); mark(-L, 206 - turn * 0.5); K.bar(-L + 11 - k * 0.12, -(r - 0.55), -L + 11 - k * 0.12, -(r + 0.55)); K.bar(L - 9 + k * 0.1, -(r - 0.55), L - 9 + k * 0.1, -(r + 0.55));
  }
  // football markings
  K.ink('#f2f5f0', 0.13, 0.036).rect(-50.7, 50.7, -33, 33).bar(0, -33, 0, 33).arc(0, 0, 9.15, 0, 360).disc(LAYER.PLAIN, '#f2f5f0', 0, 0, 0.16, 0.036);
  for (const e of [-1, 1]) {
    K.rect(Math.min(e * 50.7, e * 34.2), Math.max(e * 50.7, e * 34.2), -20.16, 20.16).rect(Math.min(e * 50.7, e * 45.2), Math.max(e * 50.7, e * 45.2), -9.16, 9.16).arc(e * 39.7, 0, 9.15, e < 0 ? -53 : 127, e < 0 ? 53 : 233).disc(LAYER.PLAIN, '#f2f5f0', e * 39.7, 0, 0.16, 0.036);
    for (const t of [-1, 1]) K.arc(e * 50.7, t * 33, 1, e < 0 ? (t < 0 ? 0 : -90) : t < 0 ? 90 : 180, e < 0 ? (t < 0 ? 90 : 0) : t < 0 ? 180 : 270);
    goal(P, K, e * 50.75, 0, e, 7.32, 2.44, 1.9);
  }
  K.ink('#c4d0bb', 0.08, 0.033); for (const t of [-16.6, 16.6]) K.rect(3, 47, t - 14.5, t + 14.5).bar(25, t - 14.5, 25, t + 14.5).arc(25, t, 5, 0, 360); // two small pitches on the southern half
  for (const [s, t, e] of [[-22, 35.6, 1], [27, 35.6, 1], [-31, -35.4, -1], [24, -35.4, -1]]) sideGoal(P, K, s, t, e);
  for (const s of [-46, -41, -33, -28.5, -17, -9, -6, 12, 15.4, 33, 38, 41.5]) { const F = new Face(P, ...K.pt(s, 35.3), K.c, K.s); F.M.use(LAYER.PLAIN, '#26463b').box(-1, 1, h + 0.35, h + 0.42, -0.24, 0.24, 0).box(-1, 1, h + 0.42, h + 0.85, 0.18, 0.24, 0).box(-0.9, -0.82, h, h + 0.35, -0.2, 0.2, 0).box(0.82, 0.9, h, h + 0.35, -0.2, 0.2, 0); }
  // jumping pits and runways in the northern segment
  for (const s of [-60.8, -57.3]) { for (const t of [-26.2, 26.2]) K.fill(LAYER.SOIL, '#dccdae', s - 1.45, s + 1.45, t - 4.1, t + 4.1, 0.03).ink(INK, 0.12, 0.034).rect(s - 1.45, s + 1.45, t - 4.1, t + 4.1); K.ink(INK, 0.07, 0.03).bar(s - 0.61, -22, s - 0.61, 22).bar(s + 0.61, -22, s + 0.61, 22); for (const t of [-13, -11, 11, 13]) K.ink(INK, 0.2, 0.031).bar(s - 0.6, t, s + 0.6, t); }
  C.lettering.line('HKUST(GZ)', { p: [...field(56.6, 0), h + 0.05], r: rot(1), u: rot(0), size: 5.2, color: '#f4efe9', key, gap: 0.12, font: 'light' }).line('香港科大(广州)', { p: [...field(62.2, 0), h + 0.05], r: rot(1), u: rot(0), size: 4.2, color: '#f4efe9', key, gap: 0.1 });
  // fence round the southern and eastern side
  const F0 = [...ellipse(L, 0, 1, 1, 0, 26, -74, 90).map(([a, b]) => field(L + (a - L) * (48.8 + 3.2 * step01(0.4, 0.95, b)), b * (48.8 + 3.2 * step01(0.4, 0.95, b)))), ...ellipse(-L, 0, 1, 1, 0, 26, 90, 254).map(([a, b]) => field(-L + (a + L) * (49.6 + 2.4 * step01(0.6, 0.98, b)), b * (49.6 + 2.4 * step01(0.6, 0.98, b))))];
  meshFence(null, P, F0, 0, { h: 2.2, closed: false, tone: '#2b4a40', opacity: 120 });
  { const F = new Face(P, ...field(-9, 53.4), K.c, K.s); F.M.use(LAYER.PLAIN, '#dfe2e0').box(-3.4, 3.4, 0, 0.25, -2, 1.6, BOTTOM).use(LAYER.STONE, '#c9ccc9').box(-1.6, 1.6, 0.25, 0.5, -1.4, 1, BOTTOM); } // rostrum opposite the stand
  for (const [x, y] of MASTS) mast(C, x, y);
  C.solid(key, oval(W, 20), -0.05, 0.16, { walk: false, sky: false });
  C.addFootprint(key, oval(W, 30)); C.anchors.set(key, { x: TRACK.x, y: TRACK.y, h: 6 });
  C.noTrees.insertBox(384, -242, 512, -56, { ring: oval(51.5, 24) });
  function rot(k) { const c = Math.cos(TRACK.dir * D2R), s = Math.sin(TRACK.dir * D2R); return k ? [s, -c, 0] : [c, s, 0]; } // writing direction to the west, feet towards the pitch
}

function goal(P, K, s, t, e, w, hh, d) {
  const M = P.M.use(LAYER.PLAIN, '#f0f2f2'), z = K.h + 0.03, q = (a, b, c) => [...K.pt(a, b), z + c], a = t - w / 2, b = t + w / 2;
  M.tube([q(s, a, 0), q(s, a, hh), q(s, b, hh), q(s, b, 0)], 0.06, 8); for (const g of [a, b]) M.tube([q(s, g, hh), q(s + e * d * 0.5, g, hh - 0.1), q(s + e * d, g, 0)], 0.03, 6);
  M.tube([q(s + e * d, a, 0.03), q(s + e * d, b, 0.03)], 0.03, 6);
  P.T.at(0, 0, 1, 0, 0).use(70, '#eef2f2'); const V = (p) => [p[0], p[2], -p[1]];
  P.T.quad(V(q(s + e * d, a, 0)), V(q(s + e * d, b, 0)), V(q(s + e * d * 0.5, b, hh - 0.1)), V(q(s + e * d * 0.5, a, hh - 0.1))).quad(V(q(s + e * d * 0.5, a, hh - 0.1)), V(q(s + e * d * 0.5, b, hh - 0.1)), V(q(s, b, hh)), V(q(s, a, hh)));
}
function sideGoal(P, K, s, t, e) { const m = P.M.use(LAYER.PLAIN, '#eceeee'), z = K.h + 0.03, q = (a, b, c) => [...K.pt(a, b), z + c]; m.tube([q(s - 1.5, t, 0), q(s - 1.5, t, 2), q(s + 1.5, t, 2), q(s + 1.5, t, 0)], 0.045, 6); for (const a of [-1.5, 1.5]) m.tube([q(s + a, t, 2), q(s + a, t + e * 1, 0)], 0.025, 5); m.tube([q(s - 1.5, t + e, 0.03), q(s + 1.5, t + e, 0.03)], 0.025, 5); }

/** Floodlight mast: tapered pole, two service rings, three rows of lamps facing the field. */
function mast(C, x, y) {
  const P = C.part('TRACK', 'masts'), M = P.M, H = 36, a = Math.atan2(TRACK.y - y, TRACK.x - x), F = new Face(P, x, y, -Math.sin(a), Math.cos(a)); // t towards the field
  M.use(LAYER.PLAIN, '#a9b2b6').cyl(x, y, 0, 0.5, 0.85, 0.8, 16).cyl(x, y, 0, H, 0.42, 0.2, 14); M.use(LAYER.PLAIN, '#8e989d').cyl(x, y, 1.1, 2.6, 0.5, 0.5, 14);
  const m = F.M.use(LAYER.PLAIN, '#7f898e'); for (let r = 0; r < 4; r++) { const h = H - 3.4 + r * 1.35; m.box(-2.2, 2.2, h - 0.05, h + 0.05, -0.05, 0.05, 0); for (let i = 0; i < 4; i++) { const s = -1.8 + i * 1.2; F.M.use(LAYER.PLAIN, '#3f474c').quad([s - 0.42, h - 0.1, 0.62], [s + 0.42, h - 0.1, 0.62], [s + 0.42, h + 0.62, 0.12], [s - 0.42, h + 0.62, 0.12]).box(s - 0.42, s + 0.42, h - 0.12, h + 0.6, 0, 0.12, 0).use(LAYER.GLOW, '#fbfdff').quad([s - 0.36, h - 0.05, 0.64], [s + 0.36, h - 0.05, 0.64], [s + 0.36, h + 0.55, 0.22], [s - 0.36, h + 0.55, 0.22]); } }
  F.M.use(LAYER.PLAIN, '#7f898e').box(-0.06, 0.06, H - 4, H + 1.4, -0.12, 0.0, 0).box(-1.5, 1.5, H - 4.6, H - 4.5, -0.8, 0.6, 0);
  C.lampSpots.push({ x: x + Math.cos(a) * 30, y: y + Math.sin(a) * 30, h: 30, r: 52, color: '#f3f8ff', power: 1.6 });
  C.addBlocker([[x - 0.9, y - 0.9], [x + 0.9, y - 0.9], [x + 0.9, y + 0.9], [x - 0.9, y + 0.9]], 0, C.walkBlockers, [], { top: H });
}

// ------------------------------------------------------------------ courts
const slab = (M, ring, h, tone) => M.use(LAYER.RUBBER, tone).cap(ring, [], h).use(LAYER.CONCRETE, '#bdbdb7').sweep(ring, [[0.16, -0.02], [0.16, h + 0.02], [0, h + 0.02], [0, h - 0.01]], { closed: true });
const ccwRing = (r) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a < 0 ? r.slice().reverse() : r; };
const mid = (r) => [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length];

function finish(C, key, ring, h = 5) { C.solid(key, ring, -0.05, 0.15, { walk: false, sky: false }); C.addFootprint(key, ring); const [x, y] = mid(ring); C.anchors.set(key, { x, y, h }); const X = ring.map((p) => p[0]), Y = ring.map((p) => p[1]); C.noTrees.insertBox(Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y), { ring }); }

function tennisEast(C) {
  const key = 'TENNIS', P = C.part(key), M = P.M, h = 0.12, r = ccwRing(TENNIS_E.fence); P.group = 'ground';
  slab(M, r, h, '#3f7a56'); for (const c of TENNIS_E.courts) tennis(P, ...c, h, '#3d66ae');
  meshFence(C, P, r, h, { gates: [[1, 20, 22]] });
  for (const [x, y] of TENNIS_E.poles) courtLight(C, P, x, y, h);
  for (const [x, y] of [[354.7, -152.2], [357.7, -172.1], [350.6, -134.6], [361, -190]]) { const F = new Face(P, x, y, 0.983, 0.184); F.M.use(LAYER.PLAIN, '#dfe3df').box(-1, 1, h + 1.95, h + 2.02, -0.7, 0.7, 0).use(LAYER.PLAIN, '#2c4b40').box(-0.9, 0.9, h + 0.42, h + 0.48, -0.25, 0.25, 0); for (const s of [-0.9, 0.9]) F.M.use(LAYER.PLAIN, '#7f8a8c').box(s - 0.03, s + 0.03, h, h + 1.95, -0.03, 0.03, 0); }
  finish(C, key, r);
}

function courtGroup(C) {
  const key = 'COURTS', P = C.part(key), M = P.M, h = 0.12, r = ccwRing(COURTS.slab); P.group = 'ground';
  slab(M, r, h, '#1f8a60');
  for (const c of COURTS.tennis) tennis(P, ...c, h, '#2f86cc');
  for (const c of COURTS.basketball) basketball(P, ...c, h, { floor: '#3a86bd', paint: '#c4393c' });
  for (const c of COURTS.badminton) badminton(P, ...c, h, '#3a8fca');
  for (const [x, y, d] of COURTS.volley) new Marks(M, x, y, d, h).fill(LAYER.RUBBER, '#5a9ac4', -9.05, 9.05, -4.55, 4.55, 0.006).ink(INK, 0.06).rect(-9, 9, -4.5, 4.5).bar(0, -4.5, 0, 4.5).bar(-3, -4.5, -3, 4.5).bar(3, -4.5, 3, 4.5);
  for (const q of COURTS.earth) { const o = fray(ccwRing(q), 0.8), edge = edgeDistance([o], 1.6); M.use(LAYER.RUBBLE, '#b39a86').terrain(o, 0.8, (x, y) => h + 0.02 + 0.3 * (edge(x, y) / 1.6) * fbm(x / 1.9, y / 1.9, 2), { paint: C.siteTone }); }
  COURTS.fences.forEach((f, i) => meshFence(C, P, ccwRing(f), h, { gates: [[1, 6, 8], [3, 6, 8]], h: i > 1 ? 3 : 4, tone: '#1c3a30', opacity: i === 1 ? 110 : 205 }));
  for (const [x, y] of COURTS.poles) courtLight(C, P, x, y, h); for (const [x, y] of [[255.4, -103.6], [268.4, -110.6], [246, -120], [262.6, -129.8], [287.6, -141]]) courtLight(C, P, x, y, h);
  // parking strip beside the courts
  M.use(LAYER.CONCRETE, '#bcbbb5').cap(ccwRing(COURTS.parking), [], 0.02);
  { const [a, b, , d] = COURTS.parking, F = Face.between(P, d, a), W = Math.hypot(b[0] - a[0], b[1] - a[1]), K = new Marks(M, d[0], d[1], Math.atan2(F.uy, F.ux) / D2R, 0.03); K.ink('#eceae4', 0.1, 0); for (let s = 4; s < F.len - 3; s += 2.7) K.bar(s, 0.8, s, 5.4); K.bar(4, 5.4, F.len - 3, 5.4); void W; }
  finish(C, key, r, 6);
}

function basketNorth(C) {
  const key = 'BBALL_N', P = C.part(key), M = P.M, h = 0.12, r = ccwRing(BASKET_N.ring); P.group = 'ground';
  slab(M, r, h, '#4a9a86'); basketball(P, ...BASKET_N.court, h, { floor: '#cf7484', paint: '#8f4b4c', post: '#2c7a68' });
  meshFence(C, P, r, h, { h: 3.6, tone: '#dfe5e2', opacity: 34, post: '#9aa9a4', gates: [[0, 8, 10]] });
  for (const p of [[469.6, 173], [484, 181.6], [496.4, 154.8], [482.6, 149]]) courtLight(C, P, ...p, h, 7);
  finish(C, key, r);
}
void shift; void arc;
