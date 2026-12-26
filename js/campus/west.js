// West side of the campus: the strips of park on both banks of the river 占田涌: the terrace in a ring, the timber platforms,
// small buildings, the hedge along the public road, the trees with pale crowns. Plan: data/west-plan.js; its paths and
// paving are drawn by yards.js, the banks by water.js.
import * as THREE from 'three';
import { LAYER, TOP, BOTTOM, along, railing } from '../build/facade.js';
import { spline } from '../build/shape.js';
import { pointInRing } from '../geo-utils.js';
import { ccw, cw } from './campus.js';
import { verge } from './boulevard.js';
import * as W from '../data/west-plan.js';

const D2R = Math.PI / 180, CREAM = new THREE.Color('#c6cb8a'), YELLOW = new THREE.Color('#b6b752'), GREEN = new THREE.Color('#4f6b30');

export function buildWest(C) {
  const P = C.part('', 'west'), M = P.M, r = () => M.rand();
  terrace(C, P);
  for (const ring of W.PLATFORMS) { // planks in a frame, on posts in the bank, open towards the path
    const z = 0.12, [a, b, c, d] = ring, l = Math.hypot(c[0] - b[0], c[1] - b[1]);
    M.use(LAYER.TIMBER, '#8f7f7a').cap(ccw(ring), [], z, { ang: Math.atan2(b[1] - a[1], b[0] - a[0]) });
    M.use(LAYER.PLAIN, '#cdbfae').sweep(ccw(ring), [[0.05, -0.22], [0.05, z + 0.05], [-0.13, z + 0.05], [-0.13, z - 0.02]], { closed: true });
    for (const p of along([a, b, c, d], 2.4, { inset: 0.3 })) M.use(LAYER.CONCRETE, '#a5a39b').cyl(p[0], p[1], C.groundAt(p[0], p[1]) - 0.4, -0.1, 0.13, 0.13, 10, { top: false });
    railing(P, [a, b, c, d], z + 0.05, { height: 1.05, color: '#c9bba6', post: l / Math.round(l / 1.6) });
    C.paved.push({ ring: ccw(ring), holes: [] });
  }
  for (const [p, q] of W.STEPS) for (const s of along([p, q], 0.62, { inset: 0.2 })) M.at(s[0], s[1], s[2], s[3], 0).use(LAYER.STONE, '#dedcd4', 0.06).box(-0.2, 0.2, -0.05, 0.05, -0.55, 0.55, BOTTOM);
  for (const [x, y, l, w, deg, h, wall, roof] of W.HUTS) {
    const F = M.at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), 0), a = l / 2, b = w / 2, o = h > 2 ? 0.12 : 0.03;
    if (wall) F.use(LAYER.STUCCO, wall).box(-a, a, 0, h - 0.12, -b, b, TOP | BOTTOM); else for (const s of [-1, 1]) for (const t of [-1, 1]) F.use(LAYER.PLAIN, '#cfd2d0').box(s * (a - 0.2) - 0.07, s * (a - 0.2) + 0.07, 0, h - 0.12, t * (b - 0.2) - 0.07, t * (b - 0.2) + 0.07, TOP | BOTTOM);
    F.use(LAYER.SEAM, roof).box(-a - o, a + o, h - 0.14, h, -b - o, b + o);
    const c = Math.cos(deg * D2R), s = Math.sin(deg * D2R), ring = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]);
    if (wall) C.solid('', ring, 0, h, { pick: false }); else C.paved.push({ ring, holes: [] });
  }
  verge(C, P, spline(W.VERGE, { step: 2.5, straight: 1e9 }), 1.1, 0.7, '#5a7434');
  for (const [x, y] of W.VERGE_TREES) C.deckTrees.push([x, y, 4 + 0.9 * r(), 1.05 + 0.3 * r(), 'round', null, GREEN]);
  for (const [x, y, q] of W.CREAM) C.deckTrees.push([x, y, 6.9 + 1.3 * r(), q * 1.04, 'round', null, CREAM]);
  for (const [x, y, q] of W.YELLOW) C.deckTrees.push([x, y, 3.9 + 1.1 * r(), q * 1.05, r() < 0.5 ? 'umbrella' : 'round', null, YELLOW]);
}

/** Ring of concrete slabs with planks along the river, on a wall in the bank. */
function terrace(C, P) {
  const M = P.M, O = spline(ccw(W.RING.outer), { closed: true, step: 0.8 }), I = spline(ccw(W.RING.inner), { closed: true, step: 0.8 }), z = 0.07;
  M.use(LAYER.POUR, '#a7abaa').cap(O, [cw(I)], z);
  M.use(LAYER.CONCRETE, '#c9c5bb').sweep(O, [[0.02, -3], [0.02, z + 0.02], [-0.16, z + 0.02], [-0.16, z - 0.02]], { closed: true, smooth: true });
  M.use(LAYER.STONE, '#dcdad2').sweep(cw(I), [[0.02, -0.1], [0.02, z + 0.06], [-0.14, z + 0.06], [-0.14, z - 0.02]], { closed: true, smooth: true });
  /** The part of an outline on which the planks lie. */
  const part = (l) => { const n = l.length, on = l.map(([x, y]) => pointInRing(x, y, W.RING.planks)), i = on.findIndex((q, k) => q && !on[(k + n - 1) % n]), q = []; for (let k = i; on[k % n] && q.length < n; k++) q.push(l[k % n]); return q; };
  const o = part(O), i = part(I), at = (l, f) => { const k = f * (l.length - 1), a = Math.floor(k), b = Math.min(l.length - 1, a + 1); return [l[a][0] + (l[b][0] - l[a][0]) * (k - a), l[a][1] + (l[b][1] - l[a][1]) * (k - a)]; }, n = 14;
  for (let k = 0; k < n; k++) { // boards across the way, laid in short bays round the bend
    const a = at(o, k / n), b = at(o, (k + 1) / n), c = at(i, (k + 1) / n), d = at(i, k / n);
    M.use(LAYER.TIMBER, '#93837e', 0.05).cap(ccw([a, b, c, d]), [], z + 0.02, { ang: Math.atan2(d[1] - a[1], d[0] - a[0]) });
  }
  railing(P, o, z, { height: 1.1, color: '#cbbd98', post: 1.5 });
  C.paved.push({ ring: O, holes: [cw(I)] });
}
