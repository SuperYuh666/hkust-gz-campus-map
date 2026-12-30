// Grounds outside the paved zones: park paths, play areas, the riverside track, small shelters, garage ramps.
// Traced plan: data/site-plan.js.
import { LAYER, BOTTOM, TOP, along } from '../build/facade.js';
import { spline, ellipse, shift, edgeDistance, fbm, scatter } from '../build/shape.js';
import { bbox, obb, pointInRing, distToSegment, SpatialGrid } from '../geo-utils.js';
import { ccw, cw } from './campus.js';
import { decodeRing } from '../data/landscape.js';
import { PARK } from '../data/park-plan.js';
import { ROCKS } from '../data/sports-plan.js';
import { H, ribbon, stretches } from './ground.js';
import { onPavement } from './yards.js';
import { openRamp } from './ramps.js';
import { PATHS, PADS, DOTS, SHEDS, SHELLS, RAMPS } from '../data/site-plan.js';
import * as THREE from 'three';

const D2R = Math.PI / 180;
// surface, tint, edging tint
const PATH = {
  sand: [LAYER.POUR, '#d3cabe', '#bcb4a8'], walk: [LAYER.SLABS, '#c3c2bc', '#cfcdc6'], dark: [LAYER.ASPHALT, '#7b7f82', '#c6c5bf'], brown: [LAYER.PAVERS, '#a48f87', '#c4bbb0'],
  blue: [LAYER.RUBBER, '#668dba', '#d3dbdf'], red: [LAYER.RUBBER, '#a35c52', '#d6d3cc'], play: [LAYER.RUBBER, '#93b5d8', '#dfe3e4'], timber: [LAYER.TIMBER, '#a08d88', '#6b5f5a'],
};

/** The rubber paths north of the roundabout are newer and deeper in colour than those south of it. */
const DEEP = { blue: '#4f77aa', red: '#9d4a42' }, tone = (kind, line) => (DEEP[kind] && line.reduce((m, p) => m + p[1], 0) / line.length > -120 ? DEEP[kind] : PATH[kind][1]);

export function buildSite(C) {
  const P = C.part('', 'site'), M = P.M; P.group = 'ground';
  // the edgings first and low, so that where paths meet none of them crosses the other's surface
  const LOW = H.path + 0.005, ways = PATHS.map(([kind, w, pts]) => [kind, w, spline(pts, { step: 0.8, straight: 1e9 })]), pads = PADS.map(([kind, ring]) => [kind, kind === 'walk' ? ccw(ring) : spline(ccw(ring), { closed: true, step: 0.9, straight: 1e9 })]);
  for (const [kind, w, line] of ways) if (kind !== 'steps') M.use(LAYER.CONCRETE, PATH[kind][2]).sweep(line, [[w / 2 + 0.13, H.base - 0.02], [w / 2 + 0.13, LOW], [-w / 2 - 0.13, LOW], [-w / 2 - 0.13, H.base - 0.02]], { smooth: true, caps: true });
  for (const [kind, r] of pads) M.use(LAYER.CONCRETE, PATH[kind][2]).sweep(r, [[0.14, H.base], [0.14, LOW], [-0.3, LOW]], { closed: true });
  const laid = new SpatialGrid(6);
  ways.forEach(([kind, w, line], i) => {
    const met = new Set(); // where paths cross, each lies in a layer of its own
    for (const [x, y] of line) for (const q of laid.query(x, y)) if (q.i !== i && distToSegment(x, y, q.a[0], q.a[1], q.b[0], q.b[1]) < (w + q.w) / 2) met.add(q.n);
    const n = [0, 1, 2].find((k) => !met.has(k)) ?? 2, z = H.path + 0.012 + 0.0038 * n;
    for (let k = 1; k < line.length; k++) { const a = line[k - 1], b = line[k]; laid.insertBox(Math.min(a[0], b[0]) - 3, Math.min(a[1], b[1]) - 3, Math.max(a[0], b[0]) + 3, Math.max(a[1], b[1]) + 3, { i, n, w, a, b }); }
    C.strip(line, w + 0.4);
    if (kind === 'steps') { // sleepers of pale concrete close together in the lawn
      for (const p of along(line, 0.41)) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.STONE, '#dedad4', 0.12).box(-0.14, 0.14, -0.05, 0.07, -w / 2, w / 2, BOTTOM);
      return;
    }
    M.use(PATH[kind][0], tone(kind, line)); ribbon(M, line, w, z);
    if (kind === 'timber') for (const p of along(line, 2.2)) for (const s of [-1, 1]) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#5a4a40').box(-0.05, 0.05, 0, 0.95, s * (w / 2 - 0.05) - 0.05, s * (w / 2 - 0.05) + 0.05, BOTTOM);
    if (kind === 'red') { M.use(LAYER.MARK, '#e6e0da'); for (const s of [-1, 1]) ribbon(M, shift(line, s * (w / 2 - 0.12)), 0.07, z + 0.006); }
  });
  pads.forEach(([kind, r], i) => { // a later one lies on the earlier ones it meets
    const n = pads.slice(0, i).filter(([, q]) => r.some((p) => pointInRing(p[0], p[1], q)) || q.some((p) => pointInRing(p[0], p[1], r))).length;
    M.use(PATH[kind][0], tone(kind, r)).cap(r, [], H.path + 0.0245 + 0.0036 * Math.min(3, n), { ang: -0.5 }); C.paved.push({ ring: r, holes: [] });
  });
  for (const [x, y, r, tint] of DOTS) M.use(LAYER.RUBBER, tint).cyl(x, y, 0.02, 0.075, r, r * 0.97, 30).use(LAYER.POWDER, '#eceae4').sweep(ellipse(x, y, r * 0.62, r * 0.62, 0, 26), [[0.09, 0.08], [-0.09, 0.08]], { closed: true, smooth: true });
  park(C, M); sheds(C); shells(C);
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

/**
 * A planter filled from edge to edge: tufts of pale-edged grass, dark-red coleus towards one end (`red`: share of the length), a green
 * bush here and there. After KPF's photograph of a roof terrace of the administration building; which plant stands where is a guess.
 */
export function planted(C, M, ring, z, { red = 0.3, high = 0.46 } = {}) {
  const o = obb(ring), turn = M.rand() < 0.5 ? 0.5 : -0.5;
  M.use(LAYER.SOIL, '#54463a').cap(ring, [], z - 0.04);
  for (const [x, y] of scatter(ring, 0.09, () => M.rand(), { gap: 0.33, margin: 0.13 })) {
    const s = 0.5 + (turn * ((x - o.cx) * o.ux + (y - o.cy) * o.uy)) / o.hl + 0.12 * (M.rand() - 0.5), q = M.rand(), k = 0.8 + 0.4 * M.rand();
    if (red && s < red) C.tufts.push([x, y, z - 0.06, 0.27 + 0.08 * q, 4, false, high * k, COLEUS]);
    else if (q < 0.05) C.tufts.push([x, y, z - 0.06, 0.34, 0, false, high * 1.7 * k]);
    else C.tufts.push([x, y, z - 0.06, 0.48 + 0.14 * q, 5, false, high * k]);
  }
}
const COLEUS = new THREE.Color('#58222e');

/** Mass of shrubs grown together: height, colour (THREE.Color), random numbers, distance from its edge over which it rises, tone its leaves are mixed with; level of the deck it grows on (else the ground). */
export function shrubs(C, M, outline, h, t, r, rise = 0.8, leaf = t, level = null) {
  const ring = spline(ccw(outline), { closed: true, step: 0.8, straight: 1e9 }), rim = edgeDistance([ring], rise), tone = (k) => `#${t.clone().multiplyScalar(k).getHexString()}`, ground = level === null ? (x, y) => C.landAt(x, y) : () => level;
  M.use(LAYER.SHRUB, tone(1)).terrain(ring, 0.8, (x, y) => ground(x, y) + 0.02 + h * 0.8 * Math.sqrt(rim(x, y) / rise) * (0.45 + 0.75 * fbm(x / 1.4, y / 1.4, 2)), { tones: [tone(0.5), tone(1.05)], tint: (x, y) => 1.5 * fbm(x / 1.9 + 3, y / 1.9, 3) - 0.25 });
  for (const [x, y] of scatter(ring, h > 0.5 ? 0.5 : 0.9, r, { gap: 0.62, margin: 0.15 })) { const k = rise > 1 ? 0.45 * h * Math.sqrt(rim(x, y) / rise) : 0; C.tufts.push([x, y, ground(x, y) + h * 0.12 + k, Math.min(1, h) * (0.95 + 0.5 * r()), 2, false, Math.min(1, h) * (0.8 + 0.5 * r()), leaf]); }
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
    if (kind === 'well') { // covered light well: pale rim, the cover a little lower
      F.use(LAYER.CONCRETE, wall); for (const s of [-1, 1]) F.box(-a, a, -0.05, h, s * (b - 0.16) - 0.16, s * (b - 0.16) + 0.16, BOTTOM).box(s * (a - 0.16) - 0.16, s * (a - 0.16) + 0.16, -0.05, h, -b + 0.32, b - 0.32, BOTTOM);
      F.use(LAYER.STUCCO, roof).box(-a + 0.32, a - 0.32, 0, h - 0.17, -b + 0.32, b - 0.32, BOTTOM); continue;
    }
    if (kind === 'pavilion') { // white frame; dark panes over its northern end, ribbed sheet over the rest
      F.use(LAYER.PANEL, wall).box(-a, a, h - 0.32, h, -b, b);
      for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) F.use(LAYER.GLOSS, roof).box(i ? 0.06 : -a + 0.3, i ? a - 0.3 : -0.06, h, h + 0.03, -b + 0.8 + k * 1.1, -b + 1.8 + k * 1.1, BOTTOM);
      for (let t = -b + 5.75; t < b - 0.3; t += 0.42) F.use(LAYER.POWDER, '#dde1e2').box(-a + 0.25, a - 0.25, h, h + 0.05, t - 0.06, t + 0.06, BOTTOM);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) F.use(LAYER.PANEL, wall).box(s * (a - 0.16) - 0.13, s * (a - 0.16) + 0.13, 0, h - 0.3, -b + 0.2 + ((2 * b - 0.4) * i) / 3 - 0.13, -b + 0.2 + ((2 * b - 0.4) * i) / 3 + 0.13, TOP | BOTTOM);
      continue;
    }
    if (kind === 'slots') { // white roof with five dark panes in a row
      F.use(LAYER.PANEL, wall).box(-a, a, h - 0.26, h, -b, b);
      for (const [s, w, k] of [[-2.55, 0.5, 1.5], [-1.2, 0.75, 1.1], [-0.05, 0.95, 1.35], [1.25, 1.05, 1.35], [2.5, 0.85, 1.1]]) F.use(LAYER.GLOSS, roof).box(s - w / 2, s + w / 2, h, h + 0.02, -k / 2 - 0.15, k / 2 - 0.15, BOTTOM);
      for (const s of [-1, 0, 1]) for (const t of [-1, 1]) F.use(LAYER.POWDER, '#dfe2e2').box(s * (a - 0.5) - 0.07, s * (a - 0.5) + 0.07, 0, h - 0.2, t * (b - 0.5) - 0.07, t * (b - 0.5) + 0.07, TOP | BOTTOM);
      F.use(LAYER.SLABS, '#c9c4ba').box(-a + 0.2, a - 0.2, -0.05, 0.04, -b + 0.2, b - 0.2, BOTTOM);
      continue;
    }
    F.use(l * d > 100 ? LAYER.RIB : LAYER.PANEL, wall).box(-a, a, 0, h, -b, b, TOP | BOTTOM).use(LAYER.SEAM, roof).box(-a - 0.25, a + 0.25, h, h + 0.24, -b - 0.25, b + 0.25);
    F.use(LAYER.POWDER, '#6b7478').box(a - 0.02, a + 0.03, 0.1, Math.min(h - 0.4, 2.3), -0.8, 0.8, 0);
  }
}

function shells(C) {
  const P = C.part('', 'shells'), M = P.M;
  for (const [x, y, a, b, rot, h] of SHELLS) {
    const e = ellipse(x, y, a, b, rot, 48);
    M.use(LAYER.POWDER, '#f0f1f0').sweep(e, [[-0.5, h - 0.2], [0, h - 0.05], [0, h + 0.08], [-0.5, h + 0.24]], { closed: true, smooth: true }).cap(ellipse(x, y, a - 0.5, b - 0.5, rot, 40), [], h + 0.24).cap(ellipse(x, y, a - 0.5, b - 0.5, rot, 40), [], h - 0.2, { up: false });
    for (const t of [40, 160, 280]) { const c = Math.cos((t + rot) * D2R), n = Math.sin((t + rot) * D2R); M.tube([[x + c * a * 0.4, y + n * b * 0.4, 0], [x + c * a * 0.56, y + n * b * 0.56, h - 0.15]], 0.11, 10); }
    C.solid('', ellipse(x, y, a, b, rot, 20), h - 0.2, h + 0.2, { pick: false, walk: false });
  }
}
