// Rivers: the two that run along the campus lie in carved beds with planted banks, the wide ones further out are flat.
// Outlines from OpenStreetMap, and along the campus the water's edge read in the capture (river-plan.js, west-plan.js); depth and bank
// profile are typical values for the tidal creeks here, read off two reference views. Road bridges carry the streets across.
import { LAYER, BOTTOM, TOP } from '../build/facade.js';
import { spline, fbm, shift, pathLength } from '../build/shape.js';
import { bbox, obb, tidyRing, offsetRing, pointInRing, distToSegment, distToRing, finder, SpatialGrid } from '../geo-utils.js';
import { waterMaterial } from '../materials/water.js';
import { ccw, cw } from './campus.js';
import { GROUND } from './tones.js';
import { DECKS, DECK_WEST, GORE, run } from '../data/boulevard-plan.js';
import { DECKS as TRACED } from '../data/east-plan.js';
import { EDGES, MUD, BEAMS } from '../data/river-plan.js';
import { EDGES_WEST } from '../data/west-plan.js';
import { EDGE as BEND } from '../data/bend-plan.js';
import { terraceFloor, dip, bendNet, TERRACE, BOX } from './terrace.js';

export const LEVEL = -2.2, BANK = 6.6; // water level, width of the bank
const KEYS = { 1526136013: 'SILONG', 1526136014: 'ZHANTIAN', 65070: 'SHAWAN' };
const PROFILE = [[-3, -3.3], [-0.4, -2.55], [0.7, -2.02], [2.6, -1.2], [4.9, -0.32], [BANK, -0.07]]; // distance from the water's edge, height

/** A ring with the part between the ends of a traced line replaced by that line (both run the same way). */
function splice(ring, line) {
  const n = ring.length, ends = [line[0], line[line.length - 1]], at = ends.map(([x, y]) => {
    let k = 0, d = Infinity;
    ring.forEach((a, i) => { const b = ring[(i + 1) % n], q = distToSegment(x, y, a[0], a[1], b[0], b[1]); if (q < d) { d = q; k = i; } });
    return k;
  }), keep = [];
  for (let k = (at[1] + 1) % n, i = 0; i < n; k = (k + 1) % n, i++) { if (ends.every((e) => Math.hypot(ring[k][0] - e[0], ring[k][1] - e[1]) > 12)) keep.push(ring[k]); if (k === at[0]) break; }
  return [...line, ...keep];
}

const WATER = { SILONG: { color: '#625f4b', deep: '#53513f' }, ZHANTIAN: { color: '#56593f', deep: '#434a35' } }; // the western one is clear and green, the eastern one brown with silt

let cache = null;
/** Outlines of the two campus rivers and of the hole their banks leave in the ground. */
export function rivers(GEO) {
  if (cache?.GEO === GEO) return cache;
  const grid = new SpatialGrid(16), list = GEO.water.filter((w) => w.id === 1526136013 || w.id === 1526136014).map((w) => {
    let line = ccw(tidyRing(w.outer, 5));
    for (const e of w.id === 1526136013 ? [...EDGES, BEND] : EDGES_WEST) line = splice(line, e);
    const ring = spline(line, { closed: true, step: 7, straight: 1e9 });
    ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], p = BANK + 1; grid.insertBox(Math.min(a[0], b[0]) - p, Math.min(a[1], b[1]) - p, Math.max(a[0], b[0]) + p, Math.max(a[1], b[1]) + p, { ring, a, b }); });
    const hole = offsetRing(ring, BANK - 0.5), bend = w.id === 1526136013 ? bendNet(ring, hole, BANK) : null;
    return { key: KEYS[w.id], ring, bend, hole: bend?.hole || hole, b: bbox(ring) };
  });
  return (cache = { GEO, list, grid });
}

/** Distance from the nearest river edge (negative in the water), or null further than the bank. */
function shore(R, x, y) {
  let d = BANK + 0.5, ring = null;
  for (const e of R.grid.query(x, y)) { const q = distToSegment(x, y, e.a[0], e.a[1], e.b[0], e.b[1]); if (q < d) { d = q; ring = e.ring; } }
  if (ring) return pointInRing(x, y, ring) ? -d : d;
  for (const r of R.list) if (x > r.b.minX && x < r.b.maxX && y > r.b.minY && y < r.b.maxY && pointInRing(x, y, r.ring)) return -99;
  return null;
}

const bank = (d) => { if (d <= PROFILE[0][0]) return PROFILE[0][1]; for (let i = 1; i < PROFILE.length; i++) if (d <= PROFILE[i][0]) { const [a, x] = PROFILE[i - 1], [b, y] = PROFILE[i]; return x + ((y - x) * (d - a)) / (b - a); } return 0; };

/** Set C.groundAt(x, y), C.landAt(x, y) (the same without the deck in the bend) and C.shore(x, y); called first, because the ground and the trees need them. */
export function riverGround(C) {
  const R = rivers(C.GEO);
  C.shore = (x, y) => shore(R, x, y);
  C.landAt = (x, y) => { const d = shore(R, x, y); return dip(x, y, d === null ? 0 : bank(d)); };
  C.groundAt = (x, y) => terraceFloor(x, y) ?? C.landAt(x, y);
  return R;
}

export function buildWater(C) {
  const R = C.groundAt ? rivers(C.GEO) : riverGround(C), P = C.part('', 'banks'), M = P.M; P.group = 'ground';
  const surface = (key, ring, holes, h, o) => {
    const S = new M.constructor(); S.cap(ring, holes, h);
    const m = S.mesh(waterMaterial(o), { cast: false, name: key || 'water' });
    C.groups.water.add(m);
    if (key) { C.register(key, m, { bounds: false }); C.growBounds(key, m.geometry.boundingBox.clone()); C.pickGeometry(key, m.geometry); }
  };
  const deck = (x, y) => x > BOX.minX - 0.8 && x < BOX.maxX + 0.8 && y > BOX.minY - 0.8 && y < BOX.maxY + 0.8 && (pointInRing(x, y, TERRACE) || distToRing(x, y, TERRACE) < 0.7);
  for (const { key, ring, bend } of R.list) {
    const prof = (a, b) => PROFILE.slice(a, b + 1).reverse(); // from the outside to the water, so that it faces up
    M.use(LAYER.MEADOW, GROUND.bank).sweep(bend?.rest || ring, [[BANK + 3, -0.08], ...prof(2, 5)], { closed: !bend, smooth: true }); // it runs on below the land, whose net is coarse
    M.use(LAYER.SOIL, '#57583f').sweep(ring, prof(0, 2), { closed: true, smooth: true });
    surface(key, offsetRing(ring, 0.9), [], LEVEL, { ...WATER[key], ripple: 0.8, scale: 0.8 });
    // bushes on the slope, reeds at the water
    for (let i = 0; i < ring.length; i++) {
      const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length], l = Math.hypot(bx - ax, by - ay), nx = (by - ay) / l, ny = -(bx - ax) / l;
      if (ax < -500 || ax > 690 || ay < -620 || ay > 560) continue;
      for (let s = 0; s < l; s += 1.7) {
        const d = 0.2 + 5.6 * M.rand() ** 1.25, x = ax + ((bx - ax) * s) / l + nx * d, y = ay + ((by - ay) * s) / l + ny * d;
        if (fbm(x / 11, y / 11, 2) < 0.36 || deck(x, y)) continue;
        C.tufts.push([x, y, dip(x, y, bank(d)) - 0.12, d < 1.4 ? 0.7 + 0.5 * M.rand() : 0.5 + 0.8 * M.rand() ** 1.6, d < 1.4 || M.rand() < 0.2 ? 3 : 0]);
      }
    }
  }
  { // the outer bank of the western river is washed bare at the water, here more, there less
    const l = spline(EDGES_WEST[0], { step: 1.6, straight: 1e9 }), row = l.map(([x, y], i) => {
      const [a, b] = [l[Math.max(0, i - 1)], l[Math.min(l.length - 1, i + 1)]], q = Math.hypot(b[0] - a[0], b[1] - a[1]), w = 0.35 + 2.6 * Math.max(0, fbm(x / 9, y / 9, 3) - 0.22);
      return [0.05, 0.05 + w * 0.5, 0.05 + w].map((d) => [x + ((b[1] - a[1]) / q) * d, bank(d) + (d > 0.06 ? 0.035 : -0.02), -(y - ((b[0] - a[0]) / q) * d)]);
    });
    M.use(LAYER.SOIL, '#a08a76').at(0, 0, 1, 0, 0);
    for (let i = 1; i < row.length; i++) for (let k = 0; k < 2; k++) M.quad(row[i - 1][k], row[i - 1][k + 1], row[i][k + 1], row[i][k]);
  }
  M.use(LAYER.SOIL, '#7d6a5c').terrain(ccw(MUD), 1, (x, y) => Math.max(LEVEL - 0.1, C.groundAt(x, y) + 0.05)); // bare mud on the far bank
  for (const line of BEAMS) { // two rows of piles with a concrete beam on them, left from an older crossing or a landing stage
    M.use(LAYER.CONCRETE, '#a89f96').sweep(line, [[0.4, -0.75], [0.4, -0.3], [-0.4, -0.3], [-0.4, -0.75]], { caps: true });
    for (const [x, y] of line) M.cyl(x, y, LEVEL - 1, -0.22, 0.55, 0.55, 14);
  }
  // wide rivers, grey-green with silt as all water of the delta: open to the edges of the extract, carried on in their own direction
  for (const w of GEO_WIDE(C.GEO)) surface(KEYS[w.id] || '', w.outer, w.holes, -0.1, { color: '#7a7f6c', deep: '#676e5e', ripple: 1, scale: 0.35, flow: obb(w.outer).angle });
  M.use(LAYER.POWDER, '#76836f');
  for (const w of C.GEO.waterways) if (!w.name || w.name === '官坦涌') {
    if (w.line.every(([x, y]) => x > -500 && x < 680 && y > -650 && y < 560)) continue; // the ditch inside the campus is gone
    const half = w.name ? 5 : 2.4, line = spline(w.line, { step: 6, straight: 1e9 }), dry = line.map(([x, y]) => !C.GEO.water.some((q) => pointInRing(x, y, q.outer)));
    for (let i = 0; i < line.length; i++) { // the part inside a mapped river belongs to the river
      if (!dry[i]) continue;
      let j = i; while (j + 1 < line.length && dry[j + 1]) j++;
      if (j > i) M.sweep(line.slice(i, j + 1), [[half, -0.13], [-half, -0.13]], { smooth: true });
      i = j;
    }
  }
  bridges(C, P, R);
  C.flush(P);
  for (const m of P.meshes) m.castShadow = m.name.includes('banks');
  C.anchors.set('SILONG', { x: 545, y: -250, h: 6 }); C.anchors.set('ZHANTIAN', { x: -350, y: -60, h: 6 }); C.anchors.set('SHAWAN', { x: 200, y: 1000, h: 14 });
}

const GEO_WIDE = (GEO) => GEO.water.filter((w) => w.id === 65070 || w.id === 1418356862).map((w) => {
  const far = ([x, y]) => (y >= 1699 ? [x - 4600, y + (x < 0 ? 2300 : 5200)] : x >= 1799 ? [x + 4600, y - 1900] : x <= -1499 ? [x - 3000, y + (y > 0 ? 1500 : -5200)] : [x, y]);
  return { id: w.id, outer: ccw(w.outer.map(far)), holes: (w.holes || []).map((h) => cw(h.map(far))) };
});

/** Low kerb, rail and balusters (a thick one every fifth) along a line; `open`: where there are none. */
function parapet(M, e, open = () => false) {
  M.use(LAYER.STONE, '#e3e3df');
  for (let a = 0; a < e.length; a++) {
    if (open(e[a][0], e[a][1])) continue;
    let b = a; while (b + 1 < e.length && !open(e[b + 1][0], e[b + 1][1])) b++;
    const run = e.slice(a, b + 1); a = b;
    if (run.length > 1) M.sweep(run, [[0.12, 0], [0.12, 0.28], [-0.12, 0.28], [-0.12, 0]], { caps: true }).sweep(run, [[0.1, 0.98], [0.1, 1.14], [-0.1, 1.14], [-0.1, 0.98], [0.1, 0.98]], { caps: true });
  }
  let left = 0;
  for (let k = 1; k < e.length; k++) {
    if (open(e[k - 1][0], e[k - 1][1]) || open(e[k][0], e[k][1])) { left = 0; continue; }
    const [ax, ay] = e[k - 1], [bx, by] = e[k], l = Math.hypot(bx - ax, by - ay); let q = left;
    for (; q < l; q += 0.42) { const n = Math.round((k * 100 + q) / 0.42) % 6 === 0 ? 0.13 : 0.045; M.at(ax, ay, (bx - ax) / l, (by - ay) / l, 0).box(q - n, q + n, 0.28, n > 0.1 ? 1.24 : 0.98, -n, n, n > 0.1 ? BOTTOM : TOP | BOTTOM); }
    left = q - l;
  }
}

/** Deck between two traced edges, seen along the road: slab, parapets, piers. */
function deck(C, M, left, right) {
  const L = spline(left, { step: 2, straight: 1e9 }), R = spline(right, { step: 2, straight: 1e9 }), ring = ccw([...R, ...L.slice().reverse()]);
  C.decks.push(ring);
  M.use(LAYER.CONCRETE, '#c4c3bd').cap(ring, [], -0.012);
  for (const e of [R, L.slice().reverse()]) { // the open side lies to the right
    M.use(LAYER.CONCRETE, '#c4c3bd').sweep(e, [[0, -0.95], [0, -0.012]], { smooth: true }).use(LAYER.CONCRETE, '#a9a8a2').sweep(e, [[-1.4, -1.25], [0, -0.95]], { smooth: true });
    parapet(M, shift(e, -0.14));
  }
  M.use(LAYER.CONCRETE, '#a9a8a2').cap(offsetRing(ring, -1.4), [], -1.25, { up: false });
  const at = (l, f) => { const s = f * pathLength(l); let q = 0; for (let i = 1; i < l.length; i++) { const d = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); if (q + d >= s) { const k = (s - q) / d; return [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k]; } q += d; } return l[l.length - 1]; };
  for (let n = Math.round(pathLength(L) / 13), k = 1; k < n; k++) {
    const a = at(L, k / n), b = at(R, k / n), l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m = Math.max(1, Math.round((l - 4.4) / 4));
    if (C.shore((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) === null) continue;
    M.use(LAYER.CONCRETE, '#b4b2ac').at(a[0], a[1], u[0], u[1], 0).box(1.2, l - 1.2, -1.7, -1.24, -0.6, 0.6, TOP);
    for (let i = 0; i <= m; i++) { const t = 2.2 + ((l - 4.4) * i) / m; M.cyl(a[0] + u[0] * t, a[1] + u[1] * t, -4, -1.7, 0.5, 0.5, 14, { top: false }); }
  }
}

/** Decks under the streets where they cross a river: slab with sidewalks, parapets, piers. */
function bridges(C, P, R) {
  const M = P.M;
  C.decks = [];
  const decksAt = finder(C.decks); C.onDeck = (x, y) => decksAt(x, y).some((r) => pointInRing(x, y, r));
  const gore = offsetRing(ccw([...run('A', GORE.edge), ...run('A', GORE.near).reverse()]), 2.5); // painted area where the two carriageways meet: no parapet there
  for (const [, left, right] of TRACED) deck(C, M, left, right);
  deck(C, M, DECK_WEST.left, DECK_WEST.right);
  for (const L of C.roadLines) {
    if (!/^(residential|service|tertiary|unclassified)/.test(L.r.hw) || TRACED.some(([i]) => i === L.i) || DECK_WEST.lines.includes(L.i)) continue;
    const line = spline(L.line, { step: 2, straight: 1e9 }), hit = line.map(([x, y]) => { const d = C.shore(x, y); return d !== null && d < BANK; });
    for (let i = 0; i < line.length; i++) {
      if (!hit[i]) continue;
      let j = i; while (j + 1 < line.length && hit[j + 1]) j++;
      const ext = (k, e) => { const a = line[k], b = line[Math.max(0, Math.min(line.length - 1, k - e))], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + ((a[0] - b[0]) / l) * 5, a[1] + ((a[1] - b[1]) / l) * 5]; };
      const wet = line.slice(i, j + 1).some(([x, y]) => C.shore(x, y) < 0), p = [ext(i, -2), ...line.slice(i, j + 1), ext(j, 2)];
      i = j;
      if (!wet || p.length < 5) continue;
      const w = L.w / 2, [wl, wr] = DECKS[L.i] || [w, w].map((v) => v + (L.w > 8.5 ? 3.4 : 2.2)), top = DECKS[L.i] ? -0.012 : 0.02, W = (wl + wr) / 2; // edges to the left and right; traced pavements lie on top
      C.decks.push(ccw([...shift(p, wr), ...shift(p, -wl).reverse()]));
      M.use(LAYER.CONCRETE, '#c4c3bd').sweep(p, [[wr, -0.95], [wr, top], [w - 0.2, top]], {}).sweep(p, [[-w + 0.2, top], [-wl, top], [-wl, -0.95]], {});
      M.use(LAYER.CONCRETE, '#a9a8a2').sweep(p, [[-wl, -0.95], [-wl + 1.4, -1.25], [wr - 1.4, -1.25], [wr, -0.95]], {});
      M.use(LAYER.ASPHALT, GROUND.asphalt).sweep(p, [[w, 0.024], [-w, 0.024]], {});
      for (const s of [-1, 1]) {
        // no parapet between the two halves of a dual carriageway
        const open = (x, y) => C.nearRoad(x, y, 1.6, L) || pointInRing(x, y, gore), e = p.map((q, k) => { const a = p[Math.max(0, k - 1)], b = p[Math.min(p.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = s > 0 ? wr - 0.14 : 0.14 - wl; return [q[0] + ((b[1] - a[1]) / l) * d, q[1] - ((b[0] - a[0]) / l) * d]; });
        parapet(M, e, open);
      }
      const n = Math.max(1, Math.round((p.length * 2) / 13));
      for (let k = 1; k <= n; k++) { // piers with a cap beam
        const q = Math.round((k * (p.length - 1)) / (n + 1)), a = p[Math.max(0, q - 1)], b = p[Math.min(p.length - 1, q + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        M.use(LAYER.CONCRETE, '#b4b2ac').at(p[q][0], p[q][1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, 0).box(-0.6, 0.6, -1.7, -1.24, -wl + 1.2, wr - 1.2, TOP);
        for (let t = -wl + 2.2; t <= wr - 2.1; t += (2 * W - 4.4) / Math.max(1, Math.round((2 * W - 4.4) / 4))) { const F = M.at(p[q][0], p[q][1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, 0), x = p[q][0] + F.nx * t, y = p[q][1] - F.nz * t; M.cyl(x, y, -4, -1.7, 0.5, 0.5, 14, { top: false }); M.at(p[q][0], p[q][1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, 0); }
      }
    }
  }
}
