// Grounds outside the paved zones: park paths, play areas, the riverside track, small shelters, garage ramps.
// Traced plan: data/site-plan.js.
import { LAYER, BOTTOM, TOP, Face, along } from '../build/facade.js';
import { spline, ellipse, shift, edgeDistance, fbm, scatter } from '../build/shape.js';
import { bbox } from '../geo-utils.js';
import { ccw, cw } from './campus.js';
import { decodeRing } from '../data/landscape.js';
import { PARK } from '../data/park-plan.js';
import { ROCKS } from '../data/sports-plan.js';
import { H, ribbon, stretches } from './ground.js';
import { onPavement } from './yards.js';
import { openRamp } from './ramps.js';
import { PATHS, PADS, DOTS, SHEDS, SHELLS, RAMPS } from '../data/site-plan.js';

const D2R = Math.PI / 180;
// surface, tint, edging tint
const PATH = {
  sand: [LAYER.POUR, '#d3cabe', '#bcb4a8'], walk: [LAYER.SLABS, '#c3c2bc', '#cfcdc6'], dark: [LAYER.ASPHALT, '#7b7f82', '#c6c5bf'], brown: [LAYER.PAVERS, '#a48f87', '#c4bbb0'],
  blue: [LAYER.RUBBER, '#6f9bcb', '#d3dbdf'], red: [LAYER.RUBBER, '#a35c52', '#d6d3cc'], play: [LAYER.RUBBER, '#93b5d8', '#dfe3e4'], timber: [LAYER.TIMBER, '#a08d88', '#6b5f5a'],
};

/** The rubber paths north of the roundabout are newer and deeper in colour than those south of it. */
const DEEP = { blue: '#5086ba', red: '#9d4a42' }, tone = (kind, line) => (DEEP[kind] && line.reduce((m, p) => m + p[1], 0) / line.length > -120 ? DEEP[kind] : PATH[kind][1]);

export function buildSite(C) {
  const P = C.part('', 'site'), M = P.M; P.group = 'ground';
  // the edgings first and low, so that where paths meet none of them crosses the other's surface
  const LOW = H.path + 0.005, ways = PATHS.map(([kind, w, pts]) => [kind, w, spline(pts, { step: 1.4, straight: 1e9 })]), pads = PADS.map(([kind, ring]) => [kind, kind === 'walk' ? ccw(ring) : spline(ccw(ring), { closed: true, step: 0.9, straight: 1e9 })]);
  for (const [kind, w, line] of ways) if (kind !== 'steps') M.use(LAYER.CONCRETE, PATH[kind][2]).sweep(line, [[w / 2 + 0.13, H.base - 0.02], [w / 2 + 0.13, LOW], [-w / 2 - 0.13, LOW], [-w / 2 - 0.13, H.base - 0.02]], { smooth: true, caps: true });
  for (const [kind, r] of pads) M.use(LAYER.CONCRETE, PATH[kind][2]).sweep(r, [[0.14, H.base], [0.14, LOW], [-0.3, LOW]], { closed: true });
  ways.forEach(([kind, w, line], i) => {
    const z = H.path + 0.012 + (i % 11) * 0.0011;
    C.strip(line, w + 0.4);
    if (kind === 'steps') { // sleepers of pale concrete close together in the lawn
      for (const p of along(line, 0.41)) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.STONE, '#dedad4', 0.12).box(-0.14, 0.14, -0.05, 0.07, -w / 2, w / 2, BOTTOM);
      return;
    }
    M.use(PATH[kind][0], tone(kind, line)); ribbon(M, line, w, z);
    if (kind === 'timber') for (const p of along(line, 2.2)) for (const s of [-1, 1]) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.PLAIN, '#5a4a40').box(-0.05, 0.05, 0, 0.95, s * (w / 2 - 0.05) - 0.05, s * (w / 2 - 0.05) + 0.05, BOTTOM);
    if (kind === 'red') { M.use(LAYER.PLAIN, '#e6e0da'); for (const s of [-1, 1]) ribbon(M, shift(line, s * (w / 2 - 0.12)), 0.07, z + 0.006); }
  });
  for (const [kind, r] of pads) { M.use(PATH[kind][0], tone(kind, r)).cap(r, [], H.path + 0.0245, { ang: -0.5 }); C.paved.push({ ring: r, holes: [] }); }
  for (const [x, y, r, tint] of DOTS) M.use(LAYER.RUBBER, tint).cyl(x, y, 0.02, 0.075, r, r * 0.97, 30).use(LAYER.PLAIN, '#eceae4').sweep(ellipse(x, y, r * 0.62, r * 0.62, 0, 26), [[0.09, 0.08], [-0.09, 0.08]], { closed: true, smooth: true });
  park(C, M); sheds(C); shells(C); spiral(C);
  for (const r of RAMPS) openRamp(C, `ramp-${r.key}`, r);
}

/** The two parks beside the round plaza: paths as one area with rounded junctions, brown paved corners, boulders. */
function park(C, M) {
  // the paved corners lie lowest: they run on below the paths, whose edging ends them
  ['brown', 'dark', 'sand'].forEach((kind, i) => {
    const [layer, tint, edge] = PATH[kind], z = H.path + 0.004 + i * 0.012;
    PARK[kind].forEach(([o, ...hs], n) => {
      const ring = ccw(decodeRing(o)), holes = hs.map((h) => cw(decodeRing(h)));
      M.use(layer, { dark: '#858b96', brown: PARK.brownTones[n] }[kind] || tint).cap(ring, holes, z, { ang: -0.5 });
      M.use(LAYER.CONCRETE, edge);
      for (const r of [ring, ...holes]) {
        const runs = stretches([...r, r[0]], (p) => onPavement(p[0] + p[3] * 0.3, p[1] - p[2] * 0.3), 0.5), own = [[0.12, H.base - 0.02], [0.12, z + 0.01], [0, z + 0.01], [0, z - 0.01]];
        if (!runs.some((q) => q.k)) M.sweep(r, own, { closed: true }); // no edging where the path runs into a pavement
        else for (const q of runs) if (!q.k) M.use(LAYER.CONCRETE, edge).sweep(q.line, own, { caps: true }); else M.use(layer, tint).sweep(q.line, [[0, H.base - 0.02], [0, z]]);
      }
      C.paved.push({ ring, holes, b: bbox(ring), park: true });
    });
  });
  for (const [x, y, l, d, deg] of PARK.slabs) M.at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), 0).use(LAYER.STONE, '#cfccc4').box(-l / 2, l / 2, -0.05, 0.38, -d / 2, d / 2, BOTTOM);
  for (const list of [PARK.rocks, ROCKS]) for (let i = 0; i < list.length; i += 5) {
    const [x, y, r, a, e] = list.slice(i, i + 5).map((v, k) => v / [10, 10, 100, 10, 10][k]), long = r * Math.sqrt(e), wide = r / Math.sqrt(e);
    boulder(M.use(LAYER.STUCCO, ['#c6c5b8', '#b9b7a9', '#d0cfc6', '#aeab9b'][(i / 5) % 4], 0.08).at(x, y, Math.cos(a), Math.sin(a), 0), long, wide, wide * (0.75 + 0.6 * M.rand()));
  }
}

/** Mass of shrubs grown together: height, colour (THREE.Color), random numbers, distance from its edge over which it rises, tone its leaves are mixed with. */
export function shrubs(C, M, outline, h, t, r, rise = 0.8, leaf = t) {
  const ring = spline(ccw(outline), { closed: true, step: 0.8, straight: 1e9 }), rim = edgeDistance([ring], rise), tone = (k) => `#${t.clone().multiplyScalar(k).getHexString()}`;
  M.use(LAYER.SHRUB, tone(1)).terrain(ring, 0.8, (x, y) => 0.02 + h * 0.8 * Math.sqrt(rim(x, y) / rise) * (0.45 + 0.75 * fbm(x / 1.4, y / 1.4, 2)), { tones: [tone(0.5), tone(1.05)], tint: (x, y) => 1.5 * fbm(x / 1.9 + 3, y / 1.9, 3) - 0.25 });
  for (const [x, y] of scatter(ring, h > 0.5 ? 0.5 : 0.9, r, { gap: 0.62, margin: 0.15 })) { const k = rise > 1 ? 0.45 * h * Math.sqrt(rim(x, y) / rise) : 0; C.tufts.push([x, y, h * 0.12 + k, Math.min(1, h) * (0.95 + 0.5 * r()), 2, false, Math.min(1, h) * (0.8 + 0.5 * r()), leaf]); }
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
    C.solid('', box(x, y, l, d, deg), ['pavilion', 'slots'].includes(kind) ? h - 0.3 : 0, h, { pick: false, walk: !['pavilion', 'slots'].includes(kind) });
    if (kind === 'planter') { F.use(LAYER.STONE, wall).box(-a, a, -0.05, 0.62, -b, b, BOTTOM).use(LAYER.STONE, '#8f938f').box(-a + 0.35, a - 0.35, 0.6, h * 0.62, -b + 0.35, b - 0.35, BOTTOM).use(LAYER.SHRUB, '#5f7a3f').box(-a + 0.7, a - 0.7, 0.7, h, -b + 0.7, b - 0.7, BOTTOM); continue; }
    if (kind === 'pavilion') { // white frame; dark panes over its northern end, ribbed sheet over the rest
      F.use(LAYER.PANEL, wall).box(-a, a, h - 0.32, h, -b, b);
      for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) F.use(LAYER.GLOSS, roof).box(i ? 0.06 : -a + 0.3, i ? a - 0.3 : -0.06, h, h + 0.03, -b + 0.8 + k * 1.1, -b + 1.8 + k * 1.1, BOTTOM);
      for (let t = -b + 5.75; t < b - 0.3; t += 0.42) F.use(LAYER.PLAIN, '#dde1e2').box(-a + 0.25, a - 0.25, h, h + 0.05, t - 0.06, t + 0.06, BOTTOM);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) F.use(LAYER.PANEL, wall).box(s * (a - 0.16) - 0.13, s * (a - 0.16) + 0.13, 0, h - 0.3, -b + 0.2 + ((2 * b - 0.4) * i) / 3 - 0.13, -b + 0.2 + ((2 * b - 0.4) * i) / 3 + 0.13, TOP | BOTTOM);
      continue;
    }
    if (kind === 'slots') { // white roof with five dark panes in a row
      F.use(LAYER.PANEL, wall).box(-a, a, h - 0.26, h, -b, b);
      for (const [s, w, k] of [[-2.55, 0.5, 1.5], [-1.2, 0.75, 1.1], [-0.05, 0.95, 1.35], [1.25, 1.05, 1.35], [2.5, 0.85, 1.1]]) F.use(LAYER.GLOSS, roof).box(s - w / 2, s + w / 2, h, h + 0.02, -k / 2 - 0.15, k / 2 - 0.15, BOTTOM);
      for (const s of [-1, 0, 1]) for (const t of [-1, 1]) F.use(LAYER.PLAIN, '#dfe2e2').box(s * (a - 0.5) - 0.07, s * (a - 0.5) + 0.07, 0, h - 0.2, t * (b - 0.5) - 0.07, t * (b - 0.5) + 0.07, TOP | BOTTOM);
      F.use(LAYER.SLABS, '#c9c4ba').box(-a + 0.2, a - 0.2, -0.05, 0.04, -b + 0.2, b - 0.2, BOTTOM);
      continue;
    }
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
