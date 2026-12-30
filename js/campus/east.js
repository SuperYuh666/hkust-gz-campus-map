// Roads along the east and the north: the planted circle and the raised islands of the roundabout, beds with clipped
// hedges and trees between kerb and cycle lane, platform and shelter of the bus stop, bushes in the front gardens of the
// staff houses, the play areas between them. Plan: data/east-plan.js. The carriageways are drawn by ground.js, what lies beside them by yards.js, the
// paint by boulevard.js, the decks of the bridges by water.js.
import * as THREE from 'three';
import { LAYER, BACK, TOP, BOTTOM, Face, hedge, along } from '../build/facade.js';
import { spline, ellipse, edgeDistance, fbm, scatter } from '../build/shape.js';
import { bbox, offsetRing, pointInRing, ringArea } from '../geo-utils.js';
import { ccw, cw } from './campus.js';
import { boulder, shrubs } from './site.js';
import * as E from '../data/east-plan.js';
import * as W from '../data/river-plan.js';

const BASE = -0.06, ROAD = 0.03, D2R = Math.PI / 180;
const LEAF = [new THREE.Color('#5f7a34'), new THREE.Color('#4d6a2c'), new THREE.Color('#748a3c')], CREAM = new THREE.Color('#c6cb8a');
export const BUSH = { dark: new THREE.Color('#4a3330'), lime: new THREE.Color('#a9b62e'), pale: new THREE.Color('#a5b066'), green: new THREE.Color('#55702f'), red: new THREE.Color('#5e2c2b'), rust: new THREE.Color('#8a5a34'), wine: new THREE.Color('#5f3a35'), gold: new THREE.Color('#a3a53c'), moss: new THREE.Color('#3a4527'), cream: new THREE.Color('#c2cb9c') };

export function buildEast(C) {
  const P = C.part('', 'east'), M = P.M, r = () => M.rand();
  P.group = 'ground';
  islands(C, M, r);
  // beds: soil between two kerbs, a low clipped hedge on it
  for (const [w, pts] of E.BEDS) {
    const l = spline(pts, { step: 1.5, straight: 1e9 }), e = w / 2;
    if (l.length < 2) continue;
    M.use(LAYER.STONE, '#cfcdc6'); for (const s of [-1, 1]) M.sweep(l, [[s * e + 0.06, BASE], [s * e + 0.06, 0.12], [s * e - 0.06, 0.12], [s * e - 0.06, BASE]], { caps: true });
    M.use(LAYER.SOIL, '#5b4a3c').sweep(l, [[e, 0.068], [-e, 0.068]]);
    if (e > 0.4) hedge(C, P, l, 0.05, 0.42, -e + 0.14, e - 0.14, { color: '#5d7031', tufts: 0.8, size: 0.4, skipKerb: true });
  }
  for (const [x, y, h, q] of E.TREES) C.deckTrees.push([x, y, h, q, q < 1.7 ? 'open' : r() < 0.4 ? 'round' : r() < 0.5 ? 'open' : 'umbrella', null, LEAF[Math.floor(r() * 3)]]);
  for (const [x, y, q, kind] of E.BUSHES) C.tufts.push([x, y, 0.05, q * 1.05, 2, false, q * (kind === 'dark' ? 1.5 : 1.2), BUSH[kind]]);
  for (const [q, kind, step, line] of E.ROWS) for (const [x, y] of along(line, step)) { const j = Math.sin(x * 7.3 + y * 3.1); C.tufts.push([x + 0.09 * j, y - 0.07 * j, 0.05, q * (1.03 + 0.09 * j), 2, false, q * (1.5 + 0.12 * j), BUSH[kind]]); }
  for (const [x, y, h, q = h * 0.62, kind = 'date', tint] of E.PALMS) C.deckTrees.push([x, y, h, q, kind, null, tint ? new THREE.Color(tint) : LEAF[2]]);
  for (const [x, y, h, q, kind, tint] of E.PAVED_TREES) C.deckTrees.push([x, y, h, q, kind, null, new THREE.Color(tint)]);
  for (const [x, y, q, h] of E.CREAM) C.deckTrees.push([x, y, h, q * 1.04, 'round', null, CREAM]);
  for (const [x, y, h, q] of E.SLIM) C.deckTrees.push([x, y, h, q, 'open', null, LEAF[Math.floor(r() * 3)]]);
  for (const [x, y, size, tint] of E.ROCKS) { const a = 6.28 * r(); boulder(M.use(LAYER.STUCCO, tint, 0.06).at(x, y, Math.cos(a), Math.sin(a), 0), size * 0.62, size * 0.5, size * (0.42 + 0.2 * r()) + 0.1); }
  for (const [x, y, dark] of E.BOLLARDS) if (dark) M.use(LAYER.POWDER, '#2f2f30').cyl(x, y, 0, 0.72, 0.11, 0.11, 10); else M.use(LAYER.POWDER, '#e6e8e8').cyl(x, y, 0, 0.8, 0.09, 0.09, 10).use(LAYER.POWDER, '#a5473f').cyl(x, y, 0.6, 0.68, 0.094, 0.094, 10, { top: false });
  for (const [x, y, h] of E.MASTS) M.use(LAYER.POWDER, '#8f989c').cyl(x, y, 0, h, 0.12, 0.06, 9).at(x, y, 1, 0, 0).use(LAYER.PANEL, '#a4abae').box(-0.2, 0.2, 2.3, 3, 0.1, 0.36, 0);
  riverside(C, M, r);
  playgrounds(C, M);
  shelter(C);
}

/** Coloured shrubs, pale bands and stones between the paths beside the river. */
function riverside(C, M, r) {
  for (const [kind, h, o] of W.MASSES) {
    shrubs(C, M, o, h, BUSH[kind], r);
  }
  for (const [x, y, q, kind] of W.DOMES) C.tufts.push([x, y, 0.05, q * 1.05, 2, false, q * 1.15, BUSH[kind]]);
  for (const [x, y, h] of W.STRAPS) C.tufts.push([x, y, 0.04, h, 3, false, h * 0.8, BUSH.gold]);
  M.use(LAYER.STONE, '#dcdad4'); for (const [w, pts] of W.BANDS) M.sweep(spline(pts, { step: 1 }), [[w / 2, -0.05], [w / 2, 0.13], [-w / 2, 0.13], [-w / 2, -0.05]], { caps: true });
  for (const [w, pts] of W.STEPS) for (const p of along(spline(pts, { step: 0.6 }), 0.42)) M.at(p[0], p[1], p[2], p[3], 0).box(-0.11, 0.11, -0.05, 0.1, -w / 2, w / 2, BOTTOM);
  for (const [x, y, size] of W.ROCKS) { const a = 6.28 * r(); boulder(M.use(LAYER.STUCCO, '#d3d2c9', 0.06).at(x, y, Math.cos(a), Math.sin(a), 0), size * 0.56, size * 0.44, size * (0.3 + 0.15 * r()) + 0.08); }
}

/** Rubber play areas beside the staff houses: coloured rings and discs hardly higher than each other; a few springers and a see-saw. */
function playgrounds(C, M) {
  const laid = [], on = (a, b) => a.some((p) => pointInRing(p[0], p[1], b)); // what has been laid, and how many coats lie below it
  E.PLAY.forEach(([tint, o, ...hs]) => {
    const ring = ccw(o), n = laid.reduce((m, q) => (q.n >= m && (on(ring, q.ring) || on(q.ring, ring)) ? q.n + 1 : m), 0);
    laid.push({ ring, n });
    M.use(LAYER.RUBBER, tint).cap(ring, hs.map(cw), 0.09 + 0.004 * n);
    if (n || Math.abs(ringArea(ring)) < 30) return;
    M.use(LAYER.STONE, '#cfcdc6').sweep(ring, [[0.1, BASE], [0.1, 0.095], [0, 0.095]], { closed: true });
    C.paved.push({ ring, holes: [] });
  });
  for (const [x, y, deg, tint] of E.RIDERS) M.use(LAYER.POWDER, '#6d7378').cyl(x, y, 0.09, 0.42, 0.07, 0.07, 9).use(LAYER.POWDER, tint).at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), 0).box(-0.42, 0.42, 0.42, 0.6, -0.13, 0.13, 0).box(0.18, 0.4, 0.6, 0.95, -0.1, 0.1, BOTTOM);
  const [x, y, deg, l] = E.SEESAW, F = M.at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), 0);
  F.use(LAYER.POWDER, '#7b8287').box(-0.08, 0.08, 0.09, 0.5, -0.16, 0.16, BOTTOM).use(LAYER.POWDER, '#3f79b4').box(-l / 2, l / 2, 0.5, 0.58, -0.09, 0.09, 0).use(LAYER.POWDER, '#e2b43c'); for (const s of [-1, 1]) F.box(s * (l / 2 - 0.25) - 0.2, s * (l / 2 - 0.25) + 0.2, 0.58, 0.64, -0.17, 0.17, BOTTOM).box(s * (l / 2 - 0.55) - 0.03, s * (l / 2 - 0.55) + 0.03, 0.58, 0.82, -0.17, 0.17, BOTTOM);
}

/** Pale raised concrete between the arms of the roundabout, a low mound with grass and strap-leaved plants in its middle. */
function islands(C, M, r) {
  const slab = (ring, top, tint) => M.use(LAYER.CONCRETE, tint).cap(ring, [], top).use(LAYER.CONCRETE, '#e2e0da').sweep(ring, [[0.1, BASE], [0.1, top], [-0.12, top + 0.004]], { closed: true });
  for (const [ring, border] of E.ISLANDS) {
    const o = spline(ccw(ring), { closed: true, step: 0.8, straight: 4 });
    slab(border ? o : offsetRing(o, -0.3), ROAD + 0.13, '#d3cbc2');
    M.use(LAYER.MARK, '#e6e6e0').sweep(spline(ccw(border || ring), { closed: true, step: 0.8, straight: 3 }), [[0.07, 0.057], [-0.07, 0.057]], { closed: true, smooth: true });
  }
  const [x, y, R] = E.CIRCLE, o = ellipse(x, y, R - 0.28, R - 0.28, 0, 56), edge = edgeDistance([o], 4);
  M.use(LAYER.CONCRETE, '#e4e2dc').sweep(ellipse(x, y, R, R, 0, 56), [[0.02, BASE], [0.02, 0.26], [-0.3, 0.26], [-0.3, 0.1]], { closed: true, smooth: true });
  M.use(LAYER.MARK, '#e6e6e0').sweep(ellipse(x, y, R + 0.32, R + 0.32, 0, 56), [[0.06, 0.057], [-0.06, 0.057]], { closed: true, smooth: true });
  M.use(LAYER.SHRUB, '#66803a').terrain(o, 0.8, (a, b) => 0.16 + 0.5 * (edge(a, b) / 4) ** 0.8 + 0.22 * fbm(a / 1.7, b / 1.7, 2), { tones: ['#8b8a5c', '#6f8240', '#577532'], tint: (a, b) => 1.7 * fbm(a / 2.6 + 4, b / 2.6, 3) + 0.05 * (b - y) });
  C.addGrass(o);
  for (const [a, b] of scatter(o, 0.75, r, { gap: 0.7, margin: 0.5 })) if (fbm(a / 2.4, b / 2.4, 2) > 0.42) C.tufts.push([a, b, 0.3 + 0.4 * (edge(a, b) / 4), 0.4 + 0.35 * r(), r() < 0.3 ? 0 : 2, false, 0.5 + 0.5 * r(), LEAF[Math.floor(r() * 3)]]);
  for (const [a, b] of [[x - 1.4, y - 3.6], [x + 4.4, y - 0.1]]) C.tufts.push([a, b, 0.5, 1.5, 3, false, 1.5, new THREE.Color('#a8ae7c')]);
}

/** Bus stop beside 内七路: platform with a drain, white roof with a glazed strip along its back, white frames behind the seats. */
function shelter(C) {
  const P = C.part('', 'east-stop'), M = P.M, { at, deg, l: L, d: D, h, panes } = E.SHELTER, WHITE = '#e9e9e6', pad = ccw(E.PLATFORM);
  M.use(LAYER.PAVERS, '#ddd4cc').cap(pad, [], 0.15, { ang: deg * D2R }).use(LAYER.CONCRETE, '#e2e0da').sweep(pad, [[0.02, BASE], [0.02, 0.154], [-0.24, 0.154]], { closed: true });
  C.paved.push({ ring: pad, holes: [] });
  // the face runs along the front of the roof; the road lies in front of it (positive t)
  const u = [Math.cos(deg * D2R), Math.sin(deg * D2R)], F = Face.between(P, [at[0], at[1]], [at[0] + u[0] * L, at[1] + u[1] * L]);
  const t = (v) => -v; // v: metres from the front edge towards the back
  const box = (a, b, h0, h1, v0, v1, skip = 0) => F.M.box(a, b, h0, h1, Math.min(t(v0), t(v1)), Math.max(t(v0), t(v1)), skip);
  F.M.use(LAYER.PANEL, WHITE); box(0, L, h - 0.3, h, 0, 2, 0); box(0, L, h - 0.42, h + 0.02, D - 0.6, D, 0);
  const n = panes, w = (L - 0.7) / n;
  for (let i = 0; i <= n; i++) { F.M.use(LAYER.PANEL, WHITE); box(i * w, i * w + 0.7, h - 0.36, h + 0.01, 1.9, D - 0.5, 0); box(i * w + 0.05, i * w + 0.65, 0.04, h - 0.36, D - 0.62, D - 0.14, TOP | BOTTOM); }
  for (let i = 0; i < n; i++) {
    const a = i * w + 0.7, b = (i + 1) * w;
    F.M.use(LAYER.POWDER, '#7f878b'); for (const k of [1 / 3, 2 / 3]) { box(a + (b - a) * k - 0.03, a + (b - a) * k + 0.03, h - 0.2, h - 0.1, 2, D - 0.6, 0); box(a, b, h - 0.2, h - 0.1, 2 + (D - 2.6) * k - 0.03, 2 + (D - 2.6) * k + 0.03, 0); }
    P.T.use(120, '#5f6d72').cap(ccw([F.pt(a, t(2)), F.pt(b, t(2)), F.pt(b, t(D - 0.6)), F.pt(a, t(D - 0.6))]), [], h - 0.08);
    F.M.use(LAYER.PANEL, '#dcdcd8'); box(a, b, 0.04, 0.42, D - 0.46, D - 0.28, BOTTOM);
    P.T.use(40, '#c9d6d8'); F.T.rect(a, b, 0.42, h - 0.42, t(D - 0.37));
    F.M.use(LAYER.TIMBER, '#8a6a52'); box(a + 0.6, b - 0.6, 0.42, 0.48, D - 1.35, D - 0.9, 0); F.M.use(LAYER.POWDER, '#3f474b'); for (const q of [a + 0.9, b - 0.9]) box(q - 0.04, q + 0.04, 0.04, 0.42, D - 1.3, D - 0.95, TOP | BOTTOM);
  }
  F.M.use(LAYER.POWDER, '#3d4549'); for (let i = 0; i <= n; i++) box(i * w + 0.3, i * w + 0.42, 0.04, h - 0.3, 1.55, 1.67, TOP | BOTTOM);
  F.M.use(LAYER.PAVERS, '#d8cfc7'); box(-0.2, L + 0.2, 0, 0.045, 0.4, D, BOTTOM);
  const ring = ccw([F.pt(0, 0), F.pt(L, 0), F.pt(L, t(D)), F.pt(0, t(D))]), b = bbox(ring), back = ccw([F.pt(0, t(D - 0.7)), F.pt(L, t(D - 0.7)), F.pt(L, t(D)), F.pt(0, t(D))]);
  C.solid('', ring, h - 0.35, h, { walk: false, pick: false }); C.addBlocker(back, 0, C.walkBlockers, [], { top: h });
  C.noTrees.insertBox(b.minX, b.minY, b.maxX, b.maxY, { ring });
  for (const s of [L * 0.25, L * 0.75]) { const [x, y] = F.pt(s, t(2.4)); C.lampSpots.push({ x, y, h: h - 0.4, r: 9, color: '#eaf1ff', power: 1 }); }
  { const [x, y] = F.pt(L + 1.6, t(0.6)); M.use(LAYER.POWDER, '#3d4549').at(x, y, u[0], u[1], 0).box(-0.2, 0.2, 0, 3, -0.12, 0.12, BOTTOM).use(LAYER.POWDER, '#cfd8dd').box(-0.16, 0.16, 1.1, 2.6, -0.14, 0.14, BACK); } // column of the stop
}
