// Grounds outside the paved zones: park paths, play areas, the riverside track, small shelters, garage ramps.
// Traced plan: data/site-plan.js.
import { LAYER, BOTTOM, TOP, Face, along } from '../build/facade.js';
import { spline, ellipse, shift } from '../build/shape.js';
import { bbox } from '../geo-utils.js';
import { ccw, cw } from './campus.js';
import { decodeRing } from '../data/landscape.js';
import { PARK } from '../data/park-plan.js';
import { H, ribbon } from './ground.js';
import { PATHS, PADS, DOTS, SHEDS, SHELLS, RAMPS } from '../data/site-plan.js';

const D2R = Math.PI / 180;
// surface, tint, edging tint
const PATH = {
  sand: [LAYER.CONCRETE, '#d3cabe', '#bcb4a8'], walk: [LAYER.SLABS, '#c3c2bc', '#cfcdc6'], dark: [LAYER.ASPHALT, '#7b7f82', '#c6c5bf'], brown: [LAYER.PAVERS, '#a48f87', '#c4bbb0'],
  blue: [LAYER.RUBBER, '#6f9bcb', '#d3dbdf'], red: [LAYER.RUBBER, '#a35c52', '#d6d3cc'], timber: [LAYER.TIMBER, '#80695a', '#5c4c42'],
};

export function buildSite(C) {
  const P = C.part('', 'site'), M = P.M; P.group = 'ground';
  PATHS.forEach(([kind, w, pts], i) => {
    const line = spline(pts, { step: 1.4, straight: 1e9 }), z = H.path + 0.012 + (i % 11) * 0.0011;
    C.strip(line, w + 0.4);
    if (kind === 'steps') { // single slabs in the lawn
      for (const p of along(line, 0.72)) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.STONE, '#d5d4cd', 0.1).box(-0.24, 0.24, -0.05, 0.05, -w / 2, w / 2, BOTTOM);
      return;
    }
    const [layer, tint, edge] = PATH[kind], e = w / 2 + 0.13;
    M.use(LAYER.CONCRETE, edge).sweep(line, [[e, H.base - 0.02], [e, z - 0.007], [-e, z - 0.007], [-e, H.base - 0.02]], { smooth: true, caps: true });
    M.use(layer, tint); ribbon(M, line, w, z);
    if (kind === 'timber') for (const p of along(line, 2.2)) for (const s of [-1, 1]) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.PLAIN, '#5a4a40').box(-0.05, 0.05, 0, 0.95, s * (w / 2 - 0.05) - 0.05, s * (w / 2 - 0.05) + 0.05, BOTTOM);
    if (kind === 'red') { M.use(LAYER.PLAIN, '#e6e0da'); for (const s of [-1, 1]) ribbon(M, shift(line, s * (w / 2 - 0.12)), 0.07, z + 0.006); }
  });
  for (const [kind, ring] of PADS) {
    const [layer, tint, edge] = PATH[kind], r = kind === 'walk' ? ccw(ring) : spline(ccw(ring), { closed: true, step: 0.9, straight: 1e9 });
    M.use(layer, tint).cap(r, [], H.path + 0.03, { ang: -0.5 });
    M.use(LAYER.CONCRETE, edge).sweep(r, [[0.14, H.base], [0.14, H.path + 0.036], [-0.02, H.path + 0.036]], { closed: true });
    C.paved.push({ ring: r, holes: [] });
  }
  for (const [x, y, r, tint] of DOTS) M.use(LAYER.RUBBER, tint).cyl(x, y, 0.02, 0.075, r, r * 0.97, 30).use(LAYER.PLAIN, '#eceae4').sweep(ellipse(x, y, r * 0.62, r * 0.62, 0, 26), [[0.09, 0.08], [-0.09, 0.08]], { closed: true, smooth: true });
  park(C, M); sheds(C); shells(C); ramps(C, P); spiral(C);
}

/** The two parks beside the round plaza: paths as one area with rounded junctions, brown paved corners, boulders. */
function park(C, M) {
  ['dark', 'sand', 'brown'].forEach((kind, i) => {
    const [layer, tint, edge] = PATH[kind], z = H.path + 0.012 + i * 0.008;
    for (const [o, ...hs] of PARK[kind]) {
      const ring = ccw(decodeRing(o)), holes = hs.map((h) => cw(decodeRing(h)));
      M.use(layer, kind === 'dark' ? '#858b96' : tint).cap(ring, holes, z, { ang: -0.5 });
      M.use(LAYER.CONCRETE, edge);
      for (const r of [ring, ...holes]) M.sweep(r, [[0.12, H.base - 0.02], [0.12, z + 0.01], [0, z + 0.01], [0, z - 0.01]], { closed: true });
      C.paved.push({ ring, holes, b: bbox(ring), park: true });
    }
  });
  for (const [x, y, l, d, deg] of PARK.slabs) M.at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), 0).use(LAYER.STONE, '#cfccc4').box(-l / 2, l / 2, -0.05, 0.38, -d / 2, d / 2, BOTTOM);
  for (let i = 0; i < PARK.rocks.length; i += 5) {
    const [x, y, r, a, e] = PARK.rocks.slice(i, i + 5).map((v, k) => v / [10, 10, 100, 10, 10][k]), long = r * Math.sqrt(e), wide = r / Math.sqrt(e);
    boulder(M.use(LAYER.STUCCO, ['#c6c5b8', '#b9b7a9', '#d0cfc6', '#aeab9b'][(i / 5) % 4], 0.08).at(x, y, Math.cos(a), Math.sin(a), 0), long, wide, wide * (0.75 + 0.6 * M.rand()));
  }
}

/** Broken stone: an uneven prism with a smaller, tilted top; flat faces. Written in the frame set on the mesher. */
export function boulder(M, long, wide, up, n = 6) {
  const a0 = M.rand() * 6.28, tilt = (M.rand() - 0.5) * 0.5, lean = (M.rand() - 0.5) * 0.5, rings = [[-0.06, 1.02], [up * 0.55, 1], [up, 0.6]].map(([h, k], l) => Array.from({ length: n }, (_, i) => {
    const a = a0 + ((i + 0.5 * (M.rand() - 0.5)) / n) * 6.283, q = k * (0.84 + 0.32 * M.rand()), s = Math.cos(a) * q, t = Math.sin(a) * q;
    return [s * long, l ? h * (1 + (l === 2 ? tilt * s + lean * t : 0.35 * (M.rand() - 0.5))) : h, -t * wide];
  }));
  for (let l = 0; l < 2; l++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; M.quad(rings[l][i], rings[l][j], rings[l + 1][j], rings[l + 1][i]); }
  const q = rings[2];
  for (let i = 1; i + 2 < n; i += 2) M.quad(q[0], q[i], q[i + 1], q[i + 2]);
  return M;
}

/** Outline of a rectangle given by centre, length, depth and direction. */
const box = (x, y, l, d, deg) => { const c = Math.cos(deg * D2R), n = Math.sin(deg * D2R); return [[-l / 2, -d / 2], [l / 2, -d / 2], [l / 2, d / 2], [-l / 2, d / 2]].map(([u, v]) => [x + u * c - v * n, y + u * n + v * c]); };

function sheds(C) {
  const P = C.part('', 'sheds'), M = P.M;
  for (const [x, y, l, d, deg, h, wall, roof, kind] of SHEDS) {
    const F = M.at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), 0), a = l / 2, b = d / 2;
    C.solid('', box(x, y, l, d, deg), 0, h, { pick: false });
    if (kind === 'planter') { F.use(LAYER.STONE, wall).box(-a, a, -0.05, 0.62, -b, b, BOTTOM).use(LAYER.STONE, '#8f938f').box(-a + 0.35, a - 0.35, 0.6, h * 0.62, -b + 0.35, b - 0.35, BOTTOM).use(LAYER.SHRUB, '#5f7a3f').box(-a + 0.7, a - 0.7, 0.7, h, -b + 0.7, b - 0.7, BOTTOM); continue; }
    if (kind === 'canopy') {
      F.use(LAYER.PANEL, roof).box(-a - 0.3, a + 0.3, h - 0.28, h, -b - 0.3, b + 0.3).use(LAYER.PLAIN, '#c9cccc').box(-a, a, h - 0.36, h - 0.28, -b, b, TOP);
      const long = l > d, n = Math.max(1, Math.round((long ? l : d) / 4.6));
      for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const u = -1 + (2 * i) / n; F.use(LAYER.PLAIN, wall).box((long ? u * (a - 0.4) : s * (a - 0.4)) - 0.1, (long ? u * (a - 0.4) : s * (a - 0.4)) + 0.1, 0, h - 0.3, (long ? s * (b - 0.4) : u * (b - 0.4)) - 0.1, (long ? s * (b - 0.4) : u * (b - 0.4)) + 0.1, TOP | BOTTOM); }
      F.use(LAYER.SLABS, '#bdbcb6').box(-a, a, -0.05, 0.04, -b, b, BOTTOM);
      continue;
    }
    F.use(l * d > 100 ? LAYER.RIB : LAYER.PANEL, wall).box(-a, a, 0, h, -b, b, TOP | BOTTOM).use(LAYER.SEAM, roof).box(-a - 0.25, a + 0.25, h, h + 0.24, -b - 0.25, b + 0.25);
    F.use(LAYER.PLAIN, '#6b7478').box(a - 0.02, a + 0.03, 0.1, Math.min(h - 0.4, 2.3), -0.8, 0.8, 0);
  }
}

function shells(C) {
  const P = C.part('', 'shells'), M = P.M;
  for (const [x, y, a, b, rot, h] of SHELLS) {
    const e = ellipse(x, y, a, b, rot, 48);
    M.use(LAYER.PLAIN, '#f0f1f0').sweep(e, [[-0.5, h - 0.2], [0, h - 0.05], [0, h + 0.08], [-0.5, h + 0.24]], { closed: true, smooth: true }).cap(ellipse(x, y, a - 0.5, b - 0.5, rot, 40), [], h + 0.24).cap(ellipse(x, y, a - 0.5, b - 0.5, rot, 40), [], h - 0.2, { up: false });
    for (const t of [40, 160, 280]) { const c = Math.cos((t + rot) * D2R), n = Math.sin((t + rot) * D2R); M.tube([[x + c * a * 0.4, y + n * b * 0.4, 0], [x + c * a * 0.56, y + n * b * 0.56, h - 0.15]], 0.11, 10); }
    C.solid('', ellipse(x, y, a, b, rot, 20), h - 0.2, h + 0.2, { pick: false, walk: false });
  }
  { // round pavilion with a kidney-shaped court north of the villas
    const x = 270.6, y = 378.4, O = ellipse(x, y, 11.4, 8.6, -28, 64), I = spline([[265, 382.6], [269.6, 384], [273.4, 381], [272.6, 377.6], [276.8, 374.6], [274.6, 371.8], [269.6, 373.4], [265.4, 377.6]], { closed: true, step: 0.7, straight: 99 }), h = 3.4;
    M.use(LAYER.PLAIN, '#eff0ee').cap(O, [I.slice().reverse()], h + 0.3).cap(O, [I.slice().reverse()], h, { up: false }).sweep(O, [[0, h], [0.12, h + 0.15], [0, h + 0.3]], { closed: true, smooth: true }).sweep(ccw(I), [[0, h + 0.3], [0, h]], { closed: true, smooth: true });
    for (let k = 0; k < 14; k++) { const [px, py] = ellipse(x, y, 10.2, 7.5, -28, 14)[k]; M.use(LAYER.PLAIN, '#e2e4e2').cyl(px, py, 0, h, 0.13, 0.13, 10, { top: false }); }
    M.use(LAYER.SLABS, '#c9c7c0').cap(ellipse(x, y, 11, 8.3, -28, 48), [], 0.05);
    M.use(LAYER.PLAIN, '#3a4c5c').at(274.4, 370.4, 0.94, 0.34, 0).box(-2.2, 2.2, h + 0.3, h + 0.42, -1.3, 1.3, BOTTOM);
    C.solid('', O, h, h + 0.3, { pick: false, walk: false });
    C.paved.push({ ring: O, holes: [] });
  }
}

/** Play spiral beside the river: blue ground between white curling walls. */
function spiral(C) {
  const P = C.part('', 'spiral'), M = P.M, x = 235.6, y = 387.6;
  M.use(LAYER.RUBBER, '#74a0cd').cap(ellipse(x, y, 9.4, 8.6, 0, 48), [], 0.03);
  M.use(LAYER.RUBBER, '#cfdbe2').cap(ellipse(x + 0.6, y - 0.4, 4, 3.6, 0, 36), [], 0.045).use(LAYER.GRASS, '#6f8747').cap(ellipse(x + 6.2, y + 1.6, 1.8, 2.6, 20, 26), [], 0.09);
  const curl = (r0, r1, a0, a1, h) => { const l = []; for (let i = 0; i <= 40; i++) { const t = (a0 + ((a1 - a0) * i) / 40) * D2R, r = r0 + ((r1 - r0) * i) / 40; l.push([x + Math.cos(t) * r, y + Math.sin(t) * r * 0.94]); } M.use(LAYER.PLAIN, '#f0f1ef').sweep(l, [[0.16, 0], [0.16, h], [-0.16, h], [-0.16, 0]], { smooth: true, caps: true }); C.addBlocker([...shift(l, 0.2), ...shift(l, -0.2).reverse()], 0, C.walkBlockers, [], { top: h }); };
  curl(10.4, 9, 140, 330, 1.1); curl(3.2, 4.4, 200, 470, 0.6); curl(13, 15.5, 262, 348, 0.7);
  C.paved.push({ ring: ellipse(x, y, 10, 9, 0, 24), holes: [] });
}

function ramps(C, P) {
  const M = P.M;
  for (const { left, right } of RAMPS) {
    const L = spline(left, { step: 1.6 }), R = spline(right, { step: 1.6 }), n = Math.min(L.length, R.length), a = L.slice(0, n), b = R.slice(0, n), ring = ccw([...a, ...b.slice().reverse()]);
    M.use(LAYER.ASPHALT, '#6a6e72').cap(ring, [], 0.05);
    for (const path of [a, b.slice().reverse()]) M.use(LAYER.CONCRETE, '#cfcfca').sweep(path, [[-0.32, -0.05], [-0.32, 1.05], [0, 1.05], [0, 0]].map(([t, h]) => [-t, h]), { smooth: true, caps: true });
    const p = a[n - 1], q = b[n - 1], F = Face.between(P, p, q), W = F.len;
    F.M.use(LAYER.CONCRETE, '#d5d5d0').box(-0.4, W + 0.4, 2.7, 3.2, -0.3, 6.5, 0).use(LAYER.PLAIN, '#15181a').box(0, W, 0, 2.7, -0.3, 0.1, BOTTOM);
    for (const s of [-0.2, W + 0.2]) F.M.use(LAYER.CONCRETE, '#cfcfca').box(s - 0.18, s + 0.18, 0, 2.7, 0, 6.4, TOP | BOTTOM);
    C.addBlocker(ring, 0, C.walkBlockers, [], { top: 1 });
    C.paved.push({ ring, holes: [] });
  }
}
