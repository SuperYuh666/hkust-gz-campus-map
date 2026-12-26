// What lies around the campus: fields, tree rows along the public roads, the elevated metro line with Dongchong
// station, the few mapped buildings. Roads, water, land use and the railway come from OpenStreetMap; the division of
// the open land into fields and the trees outside the measured area are illustrative, the station is schematic.
import { LAYER, ROOM, BOTTOM, TOP, BACK, Face, along } from '../build/facade.js';
import { spline, shift, resample, fbm } from '../build/shape.js';
import { bbox, obb, pointInRing, tidyRing, distToSegment, SpatialGrid } from '../geo-utils.js';
import { LANDSCAPE, decodeRing } from '../data/landscape.js';
import { HALL, AREAS } from '../data/west-plan.js';
import { ccw } from './campus.js';
import { GROUND } from './tones.js';

export function buildSurroundings(C) {
  fields(C);
  treeRows(C);
  metro(C);
  neighbours(C);
}

const FINE = { x0: -640, y0: -1040, x1: 1010, y1: 740 }, YARD = AREAS.find((q) => pointInRing(...HALL.ring[0], q[2]))[2]; // the hall on the western bank stands beyond the measured area

/** Is this open land outside the campus, clear of roads, water and other uses? */
function openLand(C) {
  const block = new SpatialGrid(60), rings = [C.GEO.campus, ...C.GEO.areas.filter((a) => !a.inCampus).map((a) => a.outer), ...C.GEO.water.map((w) => w.outer), decodeRing(LANDSCAPE.extent[0]), YARD].map((r) => ({ r, b: bbox(r) }));
  const seg = (line, pad) => { for (let i = 1; i < line.length; i++) { const [ax, ay] = line[i - 1], [bx, by] = line[i]; block.insertBox(Math.min(ax, bx) - pad, Math.min(ay, by) - pad, Math.max(ax, bx) + pad, Math.max(ay, by) + pad, [ax, ay, bx, by, pad]); } };
  for (const r of C.GEO.roads) seg(r.line, r.hw === 'motorway' ? 24 : 13);
  for (const w of C.GEO.waterways) seg(w.line, 14);
  for (const r of C.GEO.rail) if (r.kind === 'subway') seg(r.line, 12);
  for (const b of C.GEO.context) rings.push({ r: b.outer, b: bbox(b.outer) });
  return (x, y) => !rings.some(({ r, b }) => x > b.minX && x < b.maxX && y > b.minY && y < b.maxY && pointInRing(x, y, r)) && !block.query(x, y).some((s) => distToSegment(x, y, s[0], s[1], s[2], s[3]) < s[4]);
}

function fields(C) {
  const P = C.part('', 'fields'), M = P.M, free = openLand(C); P.group = 'ground';
  const CROPS = [LAYER.FIELD, LAYER.FIELD, LAYER.FIELD, LAYER.FIELD, LAYER.MEADOW, LAYER.SOIL, LAYER.FIELD, LAYER.FIELD].map((l, i) => [l, GROUND.fields[i]]);
  const cell = 520;
  for (let I = -5; I < 6; I++) for (let J = -5; J < 6; J++) { // blocks of fields, each with its own direction
    const cx = I * cell + 100, cy = J * cell + 60, a = (-29 + (fbm(I * 0.7 + 3, J * 0.7, 2) > 0.55 ? 90 : 0) + 24 * (fbm(I * 1.3, J * 1.3 + 7, 2) - 0.5)) * (Math.PI / 180), c = Math.cos(a), n = Math.sin(a), h = cell / 2 - 5;
    for (let v = -cell; v < cell;) {
      const d = 22 + 26 * M.rand();
      for (let u = -cell + 60 * M.rand(); u < cell;) {
        const l = 70 + 90 * M.rand(), pt = (p, q) => [cx + p * c - q * n, cy + p * n + q * c], q = [pt(u, v), pt(u + l, v), pt(u + l, v + d), pt(u, v + d)], m = pt(u + l / 2, v + d / 2);
        u += l + 2.4;
        if (Math.abs(m[0] - cx) > h || Math.abs(m[1] - cy) > h || Math.hypot(m[0], m[1]) > 2600) continue;
        if (![...q, m, pt(u - l / 2 - 2.4, v), pt(u - l / 2 - 2.4, v + d)].every((p) => free(p[0], p[1])) || M.rand() < 0.1) continue;
        if (m[0] > FINE.x0 && m[0] < FINE.x1 && m[1] > FINE.y0 && m[1] < FINE.y1) continue; // rough grass around the campus
        const z = -0.14, w = M.rand();
        if (w < 0.09) { M.use(LAYER.POWDER, '#66756a').cap(q, [], z); continue; } // fish pond
        const [layer, tone] = CROPS[Math.floor(M.rand() * CROPS.length)];
        M.use(layer, tone, 0.16).cap(q, [], z, { ang: a });
        if (w > 0.72) for (let k = 0; k < l; k += 5.5 + 5 * M.rand()) { const p = pt(u - 2.4 - l + k, v + d + 0.8); if (free(p[0], p[1])) C.tufts.push([p[0], p[1], z, 1.4 + 1.6 * M.rand(), 2]); }
      }
      v += d + 1.8;
    }
  }
  C.flush(P);
  for (const m of P.meshes) m.castShadow = false;
}

/** Street trees along the public roads where the capture does not reach, and clumps along the creeks. */
function treeRows(C) {
  const extent = decodeRing(LANDSCAPE.extent[0]), free = openLand(C), rand = C.occluder.rand.bind(C.occluder), road = new SpatialGrid(60), wet = C.GEO.water.map((w) => ({ r: w.outer, b: bbox(w.outer) }));
  const half = (r) => (r.hw === 'motorway' ? 9.5 : /^(residential|service|track)$/.test(r.hw) ? 4 : /tertiary$/.test(r.hw) ? 7 : 5.5);
  for (const r of C.GEO.roads) { const w = half(r) + 1.5; for (let i = 1; i < r.line.length; i++) { const [ax, ay] = r.line[i - 1], [bx, by] = r.line[i]; road.insertBox(Math.min(ax, bx) - w, Math.min(ay, by) - w, Math.max(ax, bx) + w, Math.max(ay, by) + w, [ax, ay, bx, by, w]); } }
  const add = (x, y, s) => {
    if (pointInRing(x, y, extent) || pointInRing(x, y, YARD) || road.query(x, y).some((q) => distToSegment(x, y, q[0], q[1], q[2], q[3]) < q[4]) || wet.some(({ r, b }) => x > b.minX && x < b.maxX && y > b.minY && y < b.maxY && pointInRing(x, y, r))) return;
    if (Math.hypot(x - 120, y + 60) < 1150) C.farTrees.push([x, y, 4.2 + 1.7 * s * rand(), 1.6 + 0.75 * s * rand()]);
    else C.tufts.push([x, y, -0.15, s * 1.25, 2]);
  };
  for (const r of C.GEO.roads) {
    if (!/^(tertiary|secondary|primary|residential|motorway)$/.test(r.hw) || r.inCampus) continue;
    for (const s of [-1, 1]) for (const p of along(shift(spline(r.line, { step: 20, straight: 1e9 }), s * (half(r) + 3.4)), 9)) if (Math.hypot(p[0], p[1]) < 2400 && rand() < 0.86) add(p[0], p[1], 1.9 + 1.3 * rand());
  }
  for (const w of C.GEO.waterways) for (const s of [-1, 1]) for (const p of along(shift(w.line, s * (w.name === '沙湾水道' ? 215 : 21)), 8)) if (rand() < 0.62 && Math.hypot(p[0], p[1]) < 2600) add(p[0] + 7 * (rand() - 0.5), p[1] + 7 * (rand() - 0.5), 1.7 + 2.2 * rand());
  for (let i = 0; i < 900; i++) { const x = -2200 + 4600 * rand(), y = -2000 + 4000 * rand(); if (fbm(x / 210, y / 210, 2) < 0.56 || !free(x, y)) continue; for (let k = 0; k < 5; k++) add(x + 26 * (rand() - 0.5), y + 26 * (rand() - 0.5), 1.8 + 2.2 * rand()); }
}

function metro(C) {
  const key = 'METRO', P = C.part(key), M = P.M, rail = C.GEO.rail, [A, B] = rail.filter((r) => r.kind === 'subway' && r.line.length > 20).map((r) => r.line), H = 12.3;
  if (!A || !B) return;
  // one deck for both tracks: half way between them
  const near = (p) => { let d = 1e9, q = p; for (let i = 1; i < B.length; i++) { const [ax, ay] = B[i - 1], [bx, by] = B[i], dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy || 1))), x = ax + dx * t, y = ay + dy * t, e = Math.hypot(x - p[0], y - p[1]); if (e < d) { d = e; q = [x, y]; } } return q; };
  const mid = resample(spline(A, { step: 12, straight: 1e9 }), 260).map((p) => { const q = near(p); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(p[0] - q[0], p[1] - q[1])]; }), line = spline(mid.filter((_, i) => i % 6 === 0).map(([x, y]) => [x, y]), { step: 11, straight: 1e9 });
  const W = 4.9;
  P.M.use(LAYER.CONCRETE, '#bdbbb5').sweep(line, [[W, H - 0.5], [W, H + 0.9], [W - 0.22, H + 0.9], [W - 0.22, H]], { smooth: true }).sweep(line, [[-W + 0.22, H], [-W + 0.22, H + 0.9], [-W, H + 0.9], [-W, H - 0.5]], { smooth: true });
  M.use(LAYER.GRAVEL, '#8d8a83').sweep(line, [[W - 0.2, H], [-W + 0.2, H]], { smooth: true });
  M.use(LAYER.CONCRETE, '#aeaca6').sweep(line, [[-W, H - 0.5], [-2.3, H - 1], [-2, H - 2.1], [2, H - 2.1], [2.3, H - 1], [W, H - 0.5]], { smooth: true });
  M.use(LAYER.GALV, '#8d8a86');
  for (const t of [-2.95, -1.5, 1.5, 2.95]) M.sweep(shift(line, t), [[0.05, H], [0.05, H + 0.16], [-0.05, H + 0.16], [-0.05, H]], { smooth: true });
  for (const p of along(line, 30)) { // flared piers
    if (C.nearRoad(p[0], p[1], 0.5)) continue;
    M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.CONCRETE, '#b5b3ac').box(-0.95, 0.95, -0.2, H - 3.6, -1.1, 1.1, TOP | BOTTOM);
    for (let i = 0; i < 4; i++) M.box(-0.95 - i * 0.02, 0.95 + i * 0.02, H - 3.6 + i * 0.375, H - 3.6 + (i + 1) * 0.375, -1.1 - (i + 1) * 0.24, 1.1 + (i + 1) * 0.24, 0);
  }
  for (const p of along(line, 38)) for (const s of [-1, 1]) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#a5abac').box(-0.09, 0.09, H, H + 6, s * (W - 0.3) - 0.09, s * (W - 0.3) + 0.09, BOTTOM).box(-0.05, 0.05, H + 5.4, H + 5.5, Math.min(0.4 * s, s * (W - 0.3)), Math.max(0.4 * s, s * (W - 0.3)), 0);

  // station: concourse below the tracks, platforms with an arched roof
  const plats = rail.filter((r) => r.kind === 'platform').flatMap((r) => r.line), o = obb(plats), L = o.hl * 2 + 8, D = o.hw * 2 + 3, F = new Face(P, o.cx - o.ux * (L / 2), o.cy - o.uy * (L / 2), o.ux, o.uy, L);
  F.M.use(LAYER.PANEL, '#dfe2e2').box(L * 0.18, L * 0.82, 0, 7, -D / 2 + 1, D / 2 - 1, BOTTOM).use(LAYER.CONCRETE, '#c4c3be').box(0, L, H - 1.1, H + 0.1, -D / 2, D / 2, 0).box(0, L, H + 0.1, H + 1.1, -D / 2, -D / 2 + 3, BOTTOM).box(0, L, H + 0.1, H + 1.1, D / 2 - 3, D / 2, BOTTOM);
  for (const side of [1, -1]) {
    const Q = side > 0 ? new Face(P, ...F.pt(L * 0.18, D / 2 - 1), o.ux, o.uy, L * 0.64) : new Face(P, ...F.pt(L * 0.82, -D / 2 + 1), -o.ux, -o.uy, L * 0.64);
    Q.glass(1, Q.len - 1, 0.3, 3.6, 0.03, { room: ROOM.HALL, w: 4, sh: 3.6, base: 0, d: 9 }); Q.glass(1, Q.len - 1, 4.3, 6.4, 0.03, { room: ROOM.OFFICE, w: 4, sh: 3.4, base: 3.6, d: 6 });
    const S = side > 0 ? new Face(P, ...F.pt(0, D / 2), o.ux, o.uy, L) : new Face(P, ...F.pt(L, -D / 2), -o.ux, -o.uy, L);
    for (let s = 0; s <= L + 0.1; s += L / 12) S.M.use(LAYER.POWDER, '#e6e8e7').box(s - 0.2, s + 0.2, H, H + 5.6, -0.5, -0.1, BOTTOM).use(LAYER.CONCRETE, '#bcbab4').box(s - 0.45, s + 0.45, 0, H - 1, -1.1, -0.2, TOP | BOTTOM);
    S.M.use(LAYER.PANEL, '#e2e5e5').box(0, L, H + 1.1, H + 2.3, -0.2, -0.08, 0);
    P.T.use(0, '#bcd2d6').sweep([S.pt(0, -0.14), S.pt(L, -0.14)], [[0, H + 2.3], [0, H + 4.6]], {});
  }
  const arch = (t) => H + 5.5 + 2.6 * Math.cos((t / (D / 2 + 2)) * 1.45), nt = 14;
  for (const [dh, flip, tone] of [[0.22, false, '#dfe3e4'], [0, true, '#c9cdce']]) M.use(LAYER.SEAM, tone).grid(24, nt, (u, v) => { const s = -2.5 + u * (L + 5), t = -(D / 2 + 2) + v * (D + 4), p = F.pt(s, -t); return [p[0], p[1], arch(t) + dh]; }, { flip });
  for (const e of [-2.5, L + 2.5]) M.use(LAYER.POWDER, '#e9ecec').tube(Array.from({ length: nt + 1 }, (_, i) => { const t = -(D / 2 + 2) + (i / nt) * (D + 4), p = F.pt(e, -t); return [p[0], p[1], arch(t) + 0.1]; }), 0.22, 6);
  C.lettering.line('东涌站  Dongchong', { p: [...F.pt(L / 2, D / 2 + 0.02), H + 1.72], r: [o.ux, o.uy, 0], u: [0, 0, 1], size: 0.8, color: '#2f5f3a', depth: 0.04, key });
  const ring = ccw([F.pt(-2, D / 2 + 2), F.pt(L + 2, D / 2 + 2), F.pt(L + 2, -D / 2 - 2), F.pt(-2, -D / 2 - 2)]);
  C.solid(key, ring, 0, 20, { walk: true }); C.addFootprint(key, ring);
  C.anchors.set(key, { x: o.cx, y: o.cy, h: 24 });
  for (const id of [4809857420, 4809858121, 4809858122]) { // street entrances
    const p = C.GEO.pois.find((q) => q.id === id); if (!p) continue;
    const G = M.at(p.x, p.y, o.ux, o.uy, 0); G.use(LAYER.PANEL, '#dfe2e2').box(-3.4, 3.4, 0, 0.9, -2, 2, BOTTOM).box(-3.8, 3.8, 3.2, 3.5, -2.4, 2.4, 0); for (const s of [-3.3, 3.3]) for (const t of [-1.9, 1.9]) G.box(s - 0.1, s + 0.1, 0.9, 3.2, t - 0.1, t + 0.1, TOP | BOTTOM);
  }
}

/** Mapped buildings outside the campus: plain blocks with windows; the number of storeys is not mapped, six is assumed. */
function neighbours(C) {
  const P = C.part('', 'neighbours');
  for (const b of C.GEO.context) {
    if (b.tags.name === '东涌') continue;
    const ring = ccw(tidyRing(b.outer, 0.3)), n = b.tags.building === 'kindergarten' ? 3 : 6, h = n * 3.1 + 0.6;
    P.M.use(LAYER.STUCCO, b.tags.building === 'kindergarten' ? '#d9cdb4' : '#cfc6b8').walls(ring, 0, h + 0.9).walls(ring.slice().reverse(), h, h + 0.9).use(LAYER.SCREED, '#a5a39c').cap(ring, [], h);
    ring.forEach((a, i) => {
      const F = Face.between(P, a, ring[(i + 1) % ring.length]), k = Math.floor((F.len - 0.8) / 2.6);
      for (let f = 0; f < n; f++) for (let j = 0; j < k; j++) { const s = (F.len - k * 2.6) / 2 + j * 2.6 + 0.6; F.glass(s, s + 1.4, f * 3.1 + 1, f * 3.1 + 2.5, 0.02, { room: ROOM.DORM, w: 2.6, sh: 3.1, base: f * 3.1, d: 5, seed: f * 7 + j }); F.M.use(LAYER.POWDER, '#e6e3dc').box(s - 0.08, s + 1.48, f * 3.1 + 0.88, f * 3.1 + 1, 0, 0.14, BACK); }
    });
    C.solid('', ring, 0, h, { pick: false });
  }
}
