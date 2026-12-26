// West side of the campus: the strips of park on both banks of the river 占田涌: the terrace in a ring, the timber platforms,
// small buildings, the hedge along the public road, the trees with pale crowns. Plan: data/west-plan.js; its paths and
// paving are drawn by yards.js, the banks by water.js.
import * as THREE from 'three';
import { LAYER, TOP, BOTTOM, BACK, Face, along, railing } from '../build/facade.js';
import { spline, ellipse } from '../build/shape.js';
import { pointInRing } from '../geo-utils.js';
import { ccw, cw } from './campus.js';
import { verge } from './boulevard.js';
import * as W from '../data/west-plan.js';

const D2R = Math.PI / 180, CREAM = new THREE.Color('#c6cb8a'), YELLOW = new THREE.Color('#b6b752'), GREEN = new THREE.Color('#4f6b30');

export function buildWest(C) {
  const P = C.part('', 'west'), M = P.M, r = () => M.rand();
  terrace(C, P); hall(C, P); pavilion(C, P);
  for (const ring of W.PLATFORMS) { // planks in a frame, on posts in the bank, open towards the path
    const z = 0.12, [a, b, c, d] = ring, l = Math.hypot(c[0] - b[0], c[1] - b[1]);
    M.use(LAYER.TIMBER, '#8f7f7a').cap(ccw(ring), [], z, { ang: Math.atan2(b[1] - a[1], b[0] - a[0]) });
    M.use(LAYER.POWDER, '#cdbfae').sweep(ccw(ring), [[0.05, -0.22], [0.05, z + 0.05], [-0.13, z + 0.05], [-0.13, z - 0.02]], { closed: true });
    for (const p of along([a, b, c, d], 2.4, { inset: 0.3 })) M.use(LAYER.CONCRETE, '#a5a39b').cyl(p[0], p[1], C.groundAt(p[0], p[1]) - 0.4, -0.1, 0.13, 0.13, 10, { top: false });
    railing(P, [a, b, c, d], z + 0.05, { height: 1.05, color: '#c9bba6', post: l / Math.round(l / 1.6) });
    C.paved.push({ ring: ccw(ring), holes: [] });
  }
  for (const [p, q] of W.STEPS) for (const s of along([p, q], 0.62, { inset: 0.2 })) M.at(s[0], s[1], s[2], s[3], 0).use(LAYER.STONE, '#dedcd4', 0.06).box(-0.2, 0.2, -0.05, 0.05, -0.55, 0.55, BOTTOM);
  for (const [x, y, l, w, deg, h, wall, roof] of W.HUTS) {
    const F = M.at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), 0), a = l / 2, b = w / 2, o = h > 2 ? 0.12 : 0.03;
    if (wall) F.use(LAYER.STUCCO, wall).box(-a, a, 0, h - 0.12, -b, b, TOP | BOTTOM); else for (const s of [-1, 1]) for (const t of [-1, 1]) F.use(LAYER.POWDER, '#cfd2d0').box(s * (a - 0.2) - 0.07, s * (a - 0.2) + 0.07, 0, h - 0.12, t * (b - 0.2) - 0.07, t * (b - 0.2) + 0.07, TOP | BOTTOM);
    F.use(LAYER.SEAM, roof).box(-a - o, a + o, h - 0.14, h, -b - o, b + o);
    const c = Math.cos(deg * D2R), s = Math.sin(deg * D2R), ring = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]);
    if (wall) C.solid('', ring, 0, h, { pick: false }); else C.paved.push({ ring, holes: [] });
  }
  verge(C, P, spline(W.VERGE, { step: 2.5, straight: 1e9 }), 1.1, 0.7, '#5a7434');
  for (const [x, y, q, h] of W.VERGE_TREES) C.deckTrees.push([x, y, h, q, 'open', null, GREEN]);
  for (const [x, y, q, h] of W.CREAM) C.deckTrees.push([x, y, h, q * 1.04, 'round', null, CREAM]);
  for (const [x, y, q, h] of W.YELLOW) C.deckTrees.push([x, y, h, q * 1.05, r() < 0.5 ? 'umbrella' : 'round', null, YELLOW]);
}

/** Closed hall: metal cladding over a set-back base, boxes and an open slot with beams on the roof; long low roofs beside its yard and thin arcs in the lawn. */
function hall(C, P) {
  const M = P.M, { ring, base, roof, top, foot, boxes, slot, sheds, arcs } = W.HALL, D = '#3f484d', [S, E, N, Q] = ring.map((p, i) => Face.between(P, p, ring[(i + 1) % 4]));
  M.use(LAYER.CONCRETE, '#98a1a5').walls(base, -0.1, foot).use(LAYER.POWDER, '#737b7f').cap(ring, [], foot, { up: false });
  M.use(LAYER.SEAM, '#b7c2c9').walls(ring, foot, top - 0.3).use(LAYER.POWDER, '#cad2d6').sweep(ring, [[0.05, top - 0.3], [0.05, top], [-0.35, top], [-0.35, roof]], { closed: true }).use(LAYER.SCREED, '#cbc9c4').cap(ring, [], roof);
  Q.M.use(LAYER.SEAM, '#8d9fac').box(0, Q.len, -0.1, 10, -0.1, 0.06, BACK | BOTTOM); // the west side is closed down to the ground, its lower part darker
  S.M.use(LAYER.POWDER, D).box(35.6, 36.5, foot, top - 0.3, 0, 0.03, BACK).use(LAYER.POWDER, '#a9b4bb').box(34.5, 40.6, 11, 12.3, 0, 1.3, BACK).use(LAYER.POWDER, D).box(35, 36.4, 12.3, 14.4, 0, 0.05, BACK);
  E.M.use(LAYER.POWDER, D).box(24.2, 25, foot, top - 0.3, 0, 0.03, BACK); N.M.box(32.6, 33.4, foot, top - 0.3, 0, 0.03, BACK).box(6, 18, 1.2, 5, -1, -0.9, BACK).use(LAYER.CONCRETE, '#a9aeaf').box(5, 19, -0.1, 1.2, -1, 2.6, BACK | BOTTOM).use(LAYER.POWDER, '#c5cdd2').box(5, 19, 5.2, 5.6, 0, 3, BACK);
  M.use(LAYER.POWDER, '#6f7b83').cap(slot, [], roof + 0.02); const F = Face.between(P, slot[1], slot[2]);
  F.M.use(LAYER.POWDER, '#c3cacd').box(0, F.len, roof, roof + 1.1, -0.2, 0.2, BOTTOM).box(0, F.len, roof, roof + 1.1, -6.6, -6.2, BOTTOM); for (let i = 0; i <= 11; i++) { const s = Math.min(F.len - 0.4, (i * F.len) / 11); F.M.box(s, s + 0.4, roof + 0.5, roof + 1.1, -6.2, -0.2, 0); }
  for (const [x, y, l, w, h] of boxes) M.at(x, y, 0.9983, 0.0576, 0).use(LAYER.PANEL, '#dadbd7').box(-l / 2, l / 2 - 2.4, roof, h, -w / 2, w / 2, BOTTOM).use(LAYER.POWDER, '#7e888d').box(l / 2 - 2.4, l / 2, roof, h - 0.5, -w / 2 + 0.6, w / 2 - 0.6, BOTTOM);
  C.solid('', ring, 0, top, { pick: false });
  for (const [a, b, w, h, tone] of sheds) { const G = Face.between(P, a, b); G.M.use(LAYER.PANEL, '#a3afb8').box(0, G.len, -0.1, h - 0.25, -w / 2 + 0.25, w / 2 - 0.25, BOTTOM | TOP).use(LAYER.POWDER, tone).box(-0.2, G.len + 0.2, h - 0.25, h, -w / 2, w / 2, 0); C.solid('', ccw([G.pt(0, -w / 2), G.pt(G.len, -w / 2), G.pt(G.len, w / 2), G.pt(0, w / 2)]), 0, h, { pick: false }); }
  const [x, y, radii] = arcs; M.use(LAYER.POUR, '#d9d4c8'); for (const q of radii) M.sweep(ellipse(x, y, q, q, 0, 30, 78, 246), [[0.14, 0.02], [0.14, 0.13], [-0.14, 0.13], [-0.14, 0.02]], { caps: true });
}

/** Low white pavilion in an open ring: closed walls, a roof laid in wedges with a raised edge. */
function pavilion(C, P) {
  const M = P.M, { x, y, R, r, from, to, h, wedges } = W.PAVILION, at = (q, a) => [x + q * Math.cos(a * D2R), y + q * Math.sin(a * D2R)], n = 48, step = (to - from) / n;
  const part = (a, b, q0, q1) => { const l = Array.from({ length: b - a + 1 }, (_, i) => from + (a + i) * step); return [...l.map((g) => at(q1, g)), ...l.reverse().map((g) => at(q0, g))]; }, ring = part(0, n, r, R);
  M.use(LAYER.POWDER, '#e4e7e7').walls(ring, -0.1, h).use(LAYER.POWDER, '#aab1b3').sweep(ring, [[0.02, 2.56], [0.02, 2.66]], { closed: true });
  M.use(LAYER.STUCCO, '#ecebe6').cap(ring, [], h - 0.12).use(LAYER.POWDER, '#eef0ef').sweep(ring, [[0.07, h - 0.28], [0.07, h + 0.12], [-0.22, h + 0.12], [-0.22, h - 0.14]], { closed: true });
  M.use(LAYER.STUCCO, '#bdbdb7').cap(part(0, n / wedges, r + 0.25, R - 0.25), [], h - 0.1); // one wedge is greyer
  M.use(LAYER.POWDER, '#b7bbb9'); for (let i = 1; i < wedges; i++) { const a = from + ((to - from) * i) / wedges; M.sweep([at(r + 0.2, a), at(R - 0.2, a)], [[0.07, h - 0.12], [0.07, h - 0.03], [-0.07, h - 0.03], [-0.07, h - 0.12]], {}); }
  C.solid('', ring, 0, h, { pick: false });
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
