// Roofs of the residences: volumes of one height share one outline and parapet, stair slots are cut out of it. The cable
// channels, pipes, white fan boxes, planting beds and raised structures stand where the capture shows them
// (data/dorm-plan.js); valves, ducts and the joints of the roof surface are arranged to look like it.
//
// Everything is written in the frame of the building: `R.box(s0, s1, t0, t1, h0, h1)` with t to the left of the s axis.
import { LAYER, ROOM, BACK, TOP, BOTTOM, LEFT, RIGHT, Face, along } from '../build/facade.js';
import { rectUnion, scatter } from '../build/shape.js';
import { OPEN } from '../materials/glass.js';
import { pieces, storeys, panels, shaft, GREY, DROP } from './dorm-fronts.js';

const HIGH = 24.5; // the low roofs carry gravel and planting

class Flat {
  constructor(P, B) { this.P = P; this.B = B; this.F = Face.between(P, B.pt(0, 0), B.pt(1, 0)); }
  box(s0, s1, t0, t1, h0, h1, skip = BOTTOM) { this.F.M.box(s0, s1, h0, h1, -t1, -t0, skip); return this; }
  use(...a) { this.P.M.use(...a); return this; }
  pt(s, t, h = 0) { const p = this.B.pt(s, t); return [p[0], p[1], h]; }
}

const corners = ([s0, s1, t0, t1]) => [[s0, t0], [s1, t0], [s1, t1], [s0, t1]];
/** Ring of a box in map coordinates, optionally turned round its centre. */
export function ringOf(B, r, rot = 0) {
  const cs = (r[0] + r[1]) / 2, ct = (r[2] + r[3]) / 2, c = Math.cos((rot * Math.PI) / 180), n = Math.sin((rot * Math.PI) / 180);
  return corners(r).map(([s, t]) => B.pt(cs + c * (s - cs) - n * (t - ct), ct + n * (s - cs) + c * (t - ct)));
}

/** A rectangle without the slots cut into it. */
function without(rects, [a0, a1, b0, b1]) {
  return rects.flatMap((r) => {
    const s0 = Math.max(r[0], a0), s1 = Math.min(r[1], a1), t0 = Math.max(r[2], b0), t1 = Math.min(r[3], b1);
    if (s1 - s0 < 0.05 || t1 - t0 < 0.05) return [r];
    return [[r[0], s0, r[2], r[3]], [s1, r[1], r[2], r[3]], [s0, s1, r[2], t0], [s0, s1, t1, r[3]]].filter((q) => q[1] - q[0] > 0.05 && q[3] - q[2] > 0.05);
  });
}

/** Outlines (map coordinates) of touching boxes without the slots. */
export function outline(B, rects, slots) { let q = rects.map((r) => r.slice(0, 4)); for (const k of slots) q = without(q, k); return rectUnion(q).map((r) => r.map((p) => B.pt(...p))); }

/** Roof surface and parapet of one outline (map coordinates). */
function cover(P, ring, h, ang) {
  const M = P.M, z = h - DROP, high = h > HIGH;
  M.use(high ? LAYER.SCREED : LAYER.GRAVEL, high ? '#b2afac' : '#bdbdba', 0.05).cap(ring, [], z, { ang });
  M.use(LAYER.POWDER, high ? '#e3e6e8' : '#d3d3cf').sweep(ring, [[0.02, h - 0.1], [0.06, h - 0.1], [0.06, h], [-0.26, h], [-0.26, z]], { closed: true });
  if (!high) return;
  M.use(LAYER.POWDER, '#c9cdd0').sweep(ring, [[-0.86, z], [-0.86, z + 0.14], [-1.02, z + 0.14], [-1.02, z]], { closed: true }); // cable duct along the parapet
  // railing of dark upright rods on the parapet
  M.use(LAYER.POWDER, '#4a525a').sweep(ring, [[-0.09, h + 0.48], [-0.09, h + 0.52], [-0.14, h + 0.52], [-0.14, h + 0.48], [-0.09, h + 0.48]], { closed: true });
  P.T.use(OPEN.RODS, '#4a525a').sweep(ring, [[-0.115, h], [-0.115, h + 0.48]], { closed: true });
}

/** White fan on a base; a silver duct joins it to the channel at (s, t2) or (s2, t). */
function fan(R, s, t, z, to = null, w = 0.85) {
  const k = w / 2;
  R.use(LAYER.POWDER, '#9da1a4').box(s - k - 0.06, s + k + 0.06, t - k - 0.06, t + k + 0.06, z, z + 0.2);
  R.use(LAYER.POWDER, '#eef0f1').box(s - k, s + k, t - k, t + k, z + 0.2, z + 1.05);
  R.use(LAYER.POWDER, '#5b636a').box(s - k * 0.6, s + k * 0.6, t - k - 0.012, t + k + 0.012, z + 0.4, z + 0.85, TOP | BOTTOM | LEFT | RIGHT);
  if (!to) return;
  const [a, b] = to, g = 0.2;
  R.use(LAYER.GALV, '#c3cad0');
  if (Math.abs(a - s) < 0.3) { const l = Math.min(t, b), u = Math.max(t, b); if (u - l > k + 0.2) R.box(s - g, s + g, l + (l === t ? k : 0), u - (u === t ? k : 0), z + 0.3, z + 0.7); }
  else { const l = Math.min(s, a), u = Math.max(s, a); if (u - l > k + 0.2) R.box(l + (l === s ? k : 0), u - (u === s ? k : 0), t - g, t + g, z + 0.3, z + 0.7); }
}

/** Cable channel: two kerbs, a tray and pipes between them, orange-red valves where `v` says so. */
function channel(R, [s0, t0, s1, t1, v0 = 0, v1 = 0], z) {
  const alongS = Math.abs(s1 - s0) > Math.abs(t1 - t0), M = R.P.M, a = alongS ? Math.min(s0, s1) : Math.min(t0, t1), b = alongS ? Math.max(s0, s1) : Math.max(t0, t1), c = alongS ? t0 : s0;
  const put = (l0, l1, c0, c1, h0, h1, skip = BOTTOM) => (alongS ? R.box(l0, l1, c + c0, c + c1, h0, h1, skip) : R.box(c + c0, c + c1, l0, l1, h0, h1, skip));
  R.use(LAYER.STUCCO, '#c9cbcb'); put(a, b, -0.52, -0.38, z, z + 0.24); put(a, b, 0.38, 0.52, z, z + 0.24);
  R.use(LAYER.GALV, '#b9c0c5'); put(a + 0.2, b - 0.2, -0.3, 0.02, z + 0.12, z + 0.24);
  R.use(LAYER.POWDER, '#e2e5e6'); put(a + 0.2, b - 0.2, 0.1, 0.18, z + 0.1, z + 0.18); put(a + 0.2, b - 0.2, 0.24, 0.31, z + 0.1, z + 0.17);
  R.use(LAYER.POWDER, '#8d9397'); for (let q = a + 1; q < b; q += 2.4) put(q, q + 0.1, -0.38, 0.38, z, z + 0.1);
  for (let q = v0; q < v1; q += 0.7 + 1.5 * M.rand()) { R.use(LAYER.POWDER, M.rand() < 0.6 ? '#b5502f' : '#a7a29b'); put(q, q + 0.2 + 0.25 * M.rand(), -0.05, 0.36, z + 0.16, z + 0.34 + 0.12 * M.rand()); }
}

/** Pipe on low feet through [s, t] points; several colours follow each other along it. */
function line(R, pts, z, { r = 0.07, color = '#dfe2e3', h = 0.34 } = {}) {
  const M = R.P.M;
  M.use(LAYER.POWDER, color).tube(pts.map(([s, t]) => R.pt(s, t, z + h)), r, 6);
  for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let q = 0.8; q < l; q += 3) { const s = a[0] + ((b[0] - a[0]) * q) / l, t = a[1] + ((b[1] - a[1]) * q) / l; R.use(LAYER.POWDER, '#8f9599').box(s - 0.05, s + 0.05, t - 0.05, t + 0.05, z, z + h, TOP | BOTTOM); } }
}

/** Planting bed with a light kerb and dry sedum. */
function bed(C, P, ring, z) {
  const M = P.M;
  M.use(LAYER.STUCCO, '#c4c5c0').sweep(ring, [[0.14, z], [0.14, z + 0.26], [0, z + 0.26], [0, z + 0.1]], { closed: true });
  M.use(LAYER.GRASS, '#59573e', 0.12).cap(ring, [], z + 0.2);
  for (const [x, y] of scatter(ring, 5, () => M.rand(), { margin: 0.4, gap: 0.8 })) C.tufts.push([x, y, z + 0.18, 0.28 + 0.2 * M.rand(), 2, false, 0, { isColor: true, r: 0.11, g: 0.12, b: 0.05 }]);
}

/** Stair and lift tower: plain plaster; `sides` names the walls that have a brown panel (R), a glazed slot with the landings showing (s) or a dark shaft (f), and `sheet`: [wall, from, to, height from, to]. */
export function core(C, P, key, B, [s0, s1, t0, t1, top, sides = {}, green], low, color = GREY) {
  const M = P.M, r = [s0 - 0.006, s1 + 0.006, t0 - 0.006, t1 + 0.006], ring = ringOf(B, r), L = storeys(low), z = top - 1.4; // a little in front of the walls it is flush with
  M.use(LAYER.POWDER, '#bcc1c4').sweep(ring, [[0, top - 0.32], [0.06, top - 0.3], [0.06, top + 0.1], [-0.25, top + 0.1], [-0.25, top - 0.3]], { closed: true });
  M.use(green ? LAYER.GRASS : LAYER.SCREED, green ? '#75743a' : '#b3b0ad').cap(ring, [], top - 0.3);
  ring.forEach((p, i) => {
    const F = Face.between(P, p, ring[(i + 1) % 4]), list = pieces(sides['SENW'[i]] || 'T', F.len), n = Math.max(1, Math.round(F.len / 3.6)), whole = list.filter((q) => q.k !== 'f');
    for (const { a, b } of whole) { // plaster with its joints: one every three storeys, one or two upright
      F.M.use(LAYER.STUCCO, color).rect(a, b, 0, top - 0.3).use(LAYER.POWDER, '#7a7f82');
      for (let y = 14.9; y < top - 3; y += 9.9) F.M.rect(a, b, y - 0.02, y + 0.02, 0.006);
      for (let j = 1; j < n; j++) { const q = (F.len * j) / n; if (q > a + 0.1 && q < b - 0.1) F.M.rect(q - 0.02, q + 0.02, 0, top - 0.4, 0.006); }
    }
    for (const { k, a, b } of list) {
      if (k === 'R') panels(F.M, a, b, L, 0, low - 0.35, 0, 0.14);
      if (k === 'f') { shaft(F, a, b, L, 0, z, { lap: 0.4 }); F.M.use(LAYER.STUCCO, color).box(a, b, z, top - 0.3, -0.85, 0, BACK | TOP | LEFT | RIGHT); }
      if (k !== 's') continue;
      const w = b - a, h = top - 1.6;
      F.M.use(LAYER.POWDER, '#2b3034').box(a, b, 0.2, h, 0.01, 0.04, BACK | BOTTOM);
      F.glass(a + 0.1, b - 0.1, 0.2, h - 0.1, 0.05, { room: ROOM.STAIR, w, sh: L.fh, base: L.base, tint: '#77838b' });
      for (let y = L.base; y < h - 0.4; y += L.fh) F.M.use(LAYER.POWDER, '#7f888d').box(a, b, y - 0.09, y + 0.09, 0.04, 0.14, BACK);
      for (const q of [a - 0.12, b]) F.M.use(LAYER.POWDER, '#7c8488').box(q, q + 0.12, 0, h + 0.1, 0, 0.18, BACK);
    }
  });
  for (const [i, a, b, h0, h1] of sides.sheet ? [sides.sheet] : []) Face.between(P, ring[i], ring[(i + 1) % 4]).M.use(LAYER.POWDER, '#e4e7e8').box(a, b, h0, h1, 0, 0.05, BACK); // white sheet near the top
  C.solid(key, ring, 0, top, { walk: false });
}

/** White cabinet on steel legs on top of a stair tower. */
function cabinet(R, s, t, z) {
  R.use(LAYER.POWDER, '#6d7378'); for (const [a, b] of [[-0.4, -0.3], [0.4, -0.3], [0.4, 0.3], [-0.4, 0.3]]) R.box(s + a - 0.04, s + a + 0.04, t + b - 0.04, t + b + 0.04, z, z + 1.75, TOP | BOTTOM);
  R.box(s - 0.55, s + 0.55, t - 0.42, t + 0.42, z, z + 0.14).box(s - 0.5, s + 0.5, t - 0.38, t + 0.38, z + 1.7, z + 1.8, 0);
  R.use(LAYER.POWDER, '#eef0f1').box(s - 0.55, s + 0.55, t - 0.42, t + 0.42, z + 1.8, z + 3.7, 0).use(LAYER.POWDER, '#b9bfc3').box(s - 0.57, s + 0.57, t - 0.44, t + 0.44, z + 2.7, z + 2.74, TOP | BOTTOM);
}

/** Raised structure on a roof. */
function hut(P, B, [s0, s1, t0, t1, top, kind, rot], z) {
  const M = P.M, ring = ringOf(B, [s0, s1, t0, t1], typeof kind === 'number' ? kind : rot || 0), green = kind === 'green';
  M.use(LAYER.STUCCO, '#a5a9aa').walls(ring, z, top - 0.2).use(LAYER.POWDER, '#d5d8d9').sweep(ring, [[0, top - 0.22], [0.1, top - 0.2], [0.1, top + 0.06], [-0.18, top + 0.06], [-0.18, top - 0.1]], { closed: true });
  M.use(green ? LAYER.GRASS : LAYER.SCREED, green ? '#75743a' : '#b5b2af').cap(ring, [], top - 0.1);
  for (let i = 0; i < 4; i++) {
    const F = Face.between(P, ring[i], ring[(i + 1) % 4]); if (F.len < 3.4) continue;
    const c = F.len * (0.25 + 0.35 * M.rand());
    if (i % 2) F.M.use(LAYER.POWDER, '#d8dbdc').box(c, c + 1, z, z + 2.1, 0, 0.05, BACK | BOTTOM); else F.M.use(LAYER.LOUVER, '#9da5a9').box(c, c + 1.5, z + 0.9, Math.min(top - 0.5, z + 1.8), 0, 0.06, BACK);
  }
}

/** All roofs of one building. `slots`: rectangles cut out for the stair recesses. */
export function roofs(C, P, B, d, slots) {
  const R = new Flat(P, B), plain = d.bars.filter((b) => !b.rot), turned = d.bars.filter((b) => b.rot), hs = [...new Set(plain.map((b) => b.r[4]))];
  for (const h of hs) {
    for (const ring of outline(B, plain.filter((b) => b.r[4] === h).map((b) => b.r), slots)) cover(P, ring, h, Math.atan2(B.s, B.c));
  }
  if (turned.length) { // turned volumes of one building stand in one frame of their own
    const q = turned[0], T = B.turned(q.rot, (q.r[0] + q.r[1]) / 2, (q.r[2] + q.r[3]) / 2), a = (-q.rot * Math.PI) / 180, mid = (r) => [(r[0] + r[1]) / 2, (r[2] + r[3]) / 2], [cs, ct] = mid(q.r);
    const own = turned.map(({ r }) => { const [x, y] = mid(r), s = Math.cos(a) * (x - cs) - Math.sin(a) * (y - ct), t = Math.sin(a) * (x - cs) + Math.cos(a) * (y - ct), u = (r[1] - r[0]) / 2, v = (r[3] - r[2]) / 2; return [s - u, s + u, t - v, t + v]; });
    for (const ring of outline(T, own, [])) cover(P, ring, q.r[4], Math.atan2(T.s, T.c));
  }
  const inside = (s, t, r) => s > r[0] && s < r[1] && t > r[2] && t < r[3];
  const at = (s, t) => { // roof level at a point
    let z = 0; for (const b of plain) if (inside(s, t, b.r)) z = Math.max(z, b.r[4]);
    if (!z) for (const b of turned) { const cs = (b.r[0] + b.r[1]) / 2, ct = (b.r[2] + b.r[3]) / 2, a = (-b.rot * Math.PI) / 180, x = s - cs, y = t - ct; if (inside(cs + Math.cos(a) * x - Math.sin(a) * y, ct + Math.sin(a) * x + Math.cos(a) * y, b.r)) z = Math.max(z, b.r[4]); }
    return (z || 20) - DROP;
  };
  // joints of the high roofs: dark strips across the bar
  for (const b of plain) {
    const [s0, s1, t0, t1, h] = b.r; if (h < HIGH || Math.min(s1 - s0, t1 - t0) < 6) continue;
    const alongS = s1 - s0 > t1 - t0, l = alongS ? s1 - s0 : t1 - t0, n = Math.round(l / 6.2);
    R.use(LAYER.POWDER, '#8f9094');
    for (let i = 1; i < n; i++) { const q = (alongS ? s0 : t0) + (l * i) / n; if (slots.some((k) => (alongS ? q > k[0] - 0.3 && q < k[1] + 0.3 : q > k[2] - 0.3 && q < k[3] + 0.3))) continue; const [a, e] = alongS ? [t0 + 1.1, t1 - 1.1] : [s0 + 1.1, s1 - 1.1]; if (alongS) R.box(q - 0.1, q + 0.1, a, e, h - DROP, h - DROP + 0.035); else R.box(a, e, q - 0.1, q + 0.1, h - DROP, h - DROP + 0.035); }
  }
  const runs = d.runs || [];
  for (const r of runs) channel(R, r, at((r[0] + r[2]) / 2, (r[1] + r[3]) / 2));
  for (const [s0, t0, s1, t1, color] of d.pipes || []) line(R, [[s0, t0], [s1, t1]], at((s0 + s1) / 2, (t0 + t1) / 2), color ? { color, r: 0.1 } : {});
  for (const [s0, t0, s1, t1, w] of d.ducts || []) { const z = at((s0 + s1) / 2, (t0 + t1) / 2), k = w / 2, v = Math.abs(s1 - s0) < Math.abs(t1 - t0); R.use(LAYER.GALV, '#c6ccd1').box(...(v ? [s0 - k, s0 + k, Math.min(t0, t1), Math.max(t0, t1)] : [Math.min(s0, s1), Math.max(s0, s1), t0 - k, t0 + k]), z + 0.35, z + 0.95, 0); R.use(LAYER.POWDER, '#959da2'); const l = v ? Math.abs(t1 - t0) : Math.abs(s1 - s0); for (let q = 0.6; q < l; q += 1.6) { const e = (v ? Math.min(t0, t1) : Math.min(s0, s1)) + q; if (v) R.box(s0 - k - 0.03, s0 + k + 0.03, e, e + 0.06, z, z + 0.98); else R.box(e, e + 0.06, t0 - k - 0.03, t0 + k + 0.03, z, z + 0.98); } }
  for (const [s, t, w] of d.fans || []) { // every fan is joined to the nearest channel or duct
    let best = null, bd = 5;
    for (const r of [...runs, ...(d.ducts || [])]) { const alongS = Math.abs(r[2] - r[0]) > Math.abs(r[3] - r[1]), lo = alongS ? Math.min(r[0], r[2]) : Math.min(r[1], r[3]), hi = alongS ? Math.max(r[0], r[2]) : Math.max(r[1], r[3]), q = alongS ? s : t, e = Math.abs(alongS ? t - r[1] : s - r[0]); if (q > lo && q < hi && e < bd) { bd = e; best = alongS ? [s, r[1] + (t > r[1] ? 0.5 : -0.5)] : [r[0] + (s > r[0] ? 0.5 : -0.5), t]; } }
    fan(R, s, t, at(s, t), best, w);
  }
  for (const q of d.beds || []) { const cs = (q[0] + q[1]) / 2, ct = (q[2] + q[3]) / 2; bed(C, P, ringOf(B, q, q[4] || 0), at(cs, ct)); }
  for (const b of d.boxes || []) hut(P, B, b, Math.min(at((b[0] + b[1]) / 2, (b[2] + b[3]) / 2), b[4] - 1));
  for (const [s, t, z] of d.cabinets || []) cabinet(R, s, t, z - 0.3);
}
