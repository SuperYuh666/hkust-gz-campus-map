// Roofs of the academic wings: slab, penthouses, laboratory exhaust, ducts, pipes and cooling plant in their measured places
// (data/wing-plan.js, ROOFS). The shapes of the machines are simplified; small vents along the edges are filled in.
import * as THREE from 'three';
import { Face, LAYER, TONE } from '../build/facade.js';
import { spline, fbm } from '../build/shape.js';
import { distToSegment } from '../geo-utils.js';
import { ccw } from './campus.js';
import * as Plant from './plant.js';
import { ROOFS } from '../data/wing-plan.js';

const PIPE = { red: '#a8323a', blue: '#86a9c4', '': '#cfd4d7' };

/** Rectangles that touch and are equally high belong to one penthouse. */
function groups(rooms) {
  const id = rooms.map((_, i) => i), root = (i) => (id[i] === i ? i : (id[i] = root(id[i])));
  rooms.forEach((a, i) => rooms.forEach((b, j) => { if (j > i && Math.abs(a[4] - b[4]) < 0.16 && a[0] < b[1] + 0.05 && b[0] < a[1] + 0.05 && a[2] < b[3] + 0.05 && b[2] < a[3] + 0.05) id[root(j)] = root(i); }));
  const out = new Map();
  rooms.forEach((r, i) => { const k = root(i); if (!out.has(k)) out.set(k, []); out.get(k).push(r); });
  return [...out.values()];
}

export function roofs(C, w, P) {
  const R = ROOFS[w.key], F = w.plan(P), ang = Math.atan2(w.uy, w.ux), rooms = R.rooms || [];
  const roofAt = (s, t = 0) => w.roofAt(s, t), mid = (r) => roofAt((r[0] + r[1]) / 2, (r[2] + r[3]) / 2);
  /** What stands at (s, t): the top of a penthouse or the roof itself. */
  const baseAt = (s, t) => rooms.reduce((h, r) => (s > r[0] + 0.25 && s < r[1] - 0.25 && t > r[2] + 0.25 && t < r[3] - 0.25 ? Math.max(h, r[4]) : h), roofAt(s, t));
  /** Level under a line: taken in the middle of its longest stretch. */
  const under = (pts) => { let b = [-1]; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (l > b[0]) b = [l, (pts[i][0] + pts[i - 1][0]) / 2, (pts[i][1] + pts[i - 1][1]) / 2]; } return baseAt(b[1], b[2]); };
  const box = (r) => baseAt((r[0] + r[1]) / 2, (r[2] + r[3]) / 2);

  for (const [ring, h] of w.roofRings()) P.M.use(LAYER.SCREED, TONE.roof, 0.05).cap(ring, [], h, { ang });

  for (const r of R.dark || []) P.M.use(LAYER.SCREED, '#8d8780', 0.05).cap(w.rect(...r), [], mid(r) + 0.012, { ang });
  for (const r of R.cream || []) P.M.use(LAYER.SCREED, '#ded6c6', 0.05).cap(w.rect(...r), [], mid(r) + 0.012, { ang });

  for (const g of groups(rooms)) {
    const h0 = mid(g[0]), h1 = g[0][4];
    Plant.penthouse(F, g, h0, h1, { color: h1 - h0 < 4.4 ? '#9aa1a7' : TONE.plant });
    for (const [a, b, c, d] of g) C.solid(w.key, w.rect(a, b, c, d), h0 - 1, h1, { walk: false });
  }
  for (const r of R.open || []) { Plant.penthouse(F, [r], mid(r), r[4], { color: '#8a939a', open: true }); C.solid(w.key, w.rect(...r.slice(0, 4)), mid(r) - 1, r[4], { walk: false }); }
  for (const pts of R.silt || []) silt(P.M, w, pts, rooms, baseAt(pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length), ang);

  for (const r of R.sky || []) Plant.skylight(F, r, box(r));
  for (const r of R.mesh || []) Plant.grille(F, r, box(r));
  for (const [wd, h, ...pts] of R.ducts || []) Plant.airDuct(F, wd, h, pts, under(pts));
  for (const [wd, h, ...pts] of R.plenum || []) Plant.plenum(F, wd, h, pts, under(pts));
  for (const [wd, h, ...pts] of R.primed || []) Plant.primed(F, wd, h, pts, under(pts));
  for (const [a, b, c, d, top] of R.drops || []) Plant.primedDrop(F, a, b, c, d, roofAt(b, (c + d) / 2) + 0.9, top);
  for (const [wd, deck, ...pts] of R.rust || []) Plant.rustStair(F, wd, deck, pts, under(pts));
  for (const [s, t, top] of R.cabins || []) Plant.cabinet(F, s, t, baseAt(s, t), top);
  for (const [wd, ...pts] of R.racks || []) Plant.pipeRack(F, wd, pts, under(pts));
  for (const [r, h, c, ...pts] of R.pipes || []) { const b = under(pts); Plant.pipe(F, pts.map(([s, t]) => [s, t, b + h]), r, { color: PIPE[c], layer: c ? LAYER.POWDER : LAYER.GALV, posts: 3, base: b, seg: r > 0.15 ? 10 : 7 }); }
  for (const [a, b, c, d, kind] of R.lines || []) Plant.exhaustLine(F, [a, b], [c, d], baseAt((a + c) / 2, (b + d) / 2), kind);
  for (const pts of R.runs || []) Plant.exhaustRun(F, pts, under(pts));
  for (const r of R.units || []) (r[4] - box(r) > 5 ? Plant.hoods : Plant.chillers)(F, r, box(r));
  for (const r of R.coolers || []) Plant.cooler(F, r, box(r));
  for (const [a, b, c, d, n, h] of R.towers || []) towersAcross(F, a, b, c, d, n, roofAt(a, (c + d) / 2), h);
  for (const [s, t, n, dir] of R.fans || []) if (dir === 3) Plant.condensers(F, s, t, baseAt(s, t), n, { w: 0.87, d: 1.7, H: 2.9, gap: 0, stand: 1, color: '#dfe2e2', deep: true }); else for (let i = 0; i < n; i++) Plant.condensers(F, s + (dir === 1 ? i * 2.5 : 0), t + (dir === 2 ? i * 2.75 : 0), baseAt(s, t), 1, { w: 1.95, d: 1.3, H: 2.6, stand: 0.8, color: '#5f686e' });
  for (const [a, b, c, d, h] of R.hatches || []) { const z = box([a, b, c, d]); F.M.use(LAYER.STUCCO, '#cfd0cc').box(a, b, z, z + (h || 0.16), c, d, 0).use(LAYER.SCREED, '#7f817e').box(a + 0.12, b - 0.12, z + (h || 0.16), z + (h || 0.16) + 0.03, c + 0.12, d - 0.12, 0); }
  for (const [a, b, c, d, h, own] of R.boxes || []) {
    const z = box([a, b, c, d]);
    F.M.use(LAYER.PANEL, own || '#dfe2e3').box(a, b, z + 0.15, z + h, c, d, 0).use(LAYER.ALU, '#a4acb1').box(a - 0.05, b + 0.05, z + h, z + h + 0.07, c - 0.05, d + 0.05, 0).use(LAYER.CONCRETE, '#b9b7b1').box(a - 0.1, b + 0.1, z, z + 0.15, c - 0.1, d + 0.1, 0);
    F.M.use(LAYER.LOUVER, '#8c959b').box(a + 0.2, Math.min(b - 0.2, a + 2.2), z + 0.5, z + h - 0.3, d, d + 0.04, 0);
  }
  for (const [s, t, H] of R.stacks || []) {
    const z = baseAt(s, t);
    if (H < 3 || P.M.rand() < 0.4) Plant.outlet(F, s, t, z, { r: 0.2 + 0.045 * H, H: H - 0.4 });
    else Plant.gooseneck(F, s, t, z, { r: 0.3 + 0.1 * P.M.rand(), H, dir: P.M.rand() < 0.5 ? 1 : -1 });
  }
  for (const [s, t, r, H] of R.vessels || []) Plant.vessel(F, s, t, baseAt(s, t), { r, H: H - 1 });
  for (const [s, t, ...o] of R.octo || []) Plant.collector(F, s, t, baseAt(s, t), ...o);
  for (const [a, b, t, sg] of R.bays || []) { const z = roofAt(a, t); Plant.openBays(w.side(P, sg, a, b, t), z + 0.25, baseAt((a + b) / 2, t - sg) - 0.9); }

  // dark vent pipes at regular steps behind both parapets
  const taken = [...rooms, ...(R.open || []), ...(R.sky || []), ...(R.mesh || []), ...(R.units || []), ...(R.towers || [])];
  const free = (s, t) => !taken.some((r) => s > r[0] - 0.6 && s < r[1] + 0.6 && t > r[2] - 0.6 && t < r[3] + 0.6);
  for (let s = 16; s < w.end.tower[0] - 3; s += 9.4) for (const sg of [-1, 1]) for (const d of [3.1, 11.5]) { const t = w.bar[sg] - sg * d; if (free(s, t)) Plant.ventPipe(F, s, t, roofAt(s, t), 0.9 + 0.3 * P.M.rand()); }
}

/** Lattice cooling towers standing side by side across the wing. */
function towersAcross(F, s0, s1, t0, t1, n, h0, h1) {
  const G = new Face(F.P, ...F.pt(s0, t0), F.uy, -F.ux); // s across, t back along the wing
  Plant.coolingTowers(G, 0, t1 - t0, -(s1 - s0), 0, h0, h1, n);
}

const [BARE, CRUST, MUD, DAMP, MOSS] = [TONE.roof, '#b9b09f', '#7d7363', '#514a40', '#6d6a3a'].map((c) => new THREE.Color(c)), ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Mud where rain stood on a flat roof: a thin pale crust that runs out on the screed, thicker and darker against the parapet, moss on what stays damp. */
function silt(M, w, pts, rooms, h, ang) {
  const line = spline(pts, { closed: true, step: 0.5, straight: 3 }), n = line.length, r = ccw(line.map(([s, t]) => w.pt(s, t))), out = [0, 0, 0, LAYER.SCREED], c = new THREE.Color();
  // the sides that lie on open roof, not against its edge: there the crust runs out
  const open = line.map((p, i) => [p, line[(i + 1) % n]]).filter(([[a, b], [d, e]]) => { const l = Math.hypot(d - a, e - b) || 1, at = [-1, 1].map((k) => [(a + d) / 2 + (k * 0.6 * (e - b)) / l, (b + e) / 2 - (k * 0.6 * (d - a)) / l]); return at.every(([s, t]) => rooms.some((q) => s > q[0] + 0.1 && s < q[1] - 0.1 && t > q[2] + 0.1 && t < q[3] - 0.1)); }).map(([p, q]) => [...w.pt(...p), ...w.pt(...q)]);
  const rim = (x, y) => open.reduce((d, q) => Math.min(d, distToSegment(x, y, ...q)), 3);
  const deep = (x, y, d) => d + 1.1 * (fbm(x / 1.3, y / 1.3, 3) - 0.5) + 0.5 * (fbm(x / 0.32 + 3, y / 0.32, 2) - 0.5), film = (d, e) => ease(0.08, 0.28, e) * ease(0, 0.3, d);
  M.use(LAYER.SCREED, TONE.roof).terrain(r, 0.2, (x, y) => { const d = rim(x, y); return h + 0.015 + film(d, deep(x, y, d)) * (0.006 + 0.03 * fbm(x / 0.6, y / 0.6, 2)); }, { ang, paint: (x, y) => {
    const d = rim(x, y), e = deep(x, y, d), moss = ease(0.52, 0.66, fbm(x / 2.4 + 5, y / 2.4, 3)) * ease(0.5, 1.3, e);
    c.copy(CRUST).lerp(MUD, ease(0.3, 0.8, e)).lerp(DAMP, ease(0.7, 2, e + 0.8 * (fbm(x / 2.1, y / 2.1, 3) - 0.5))).lerp(MOSS, 0.75 * moss * (0.6 + 0.6 * fbm(x / 0.4, y / 0.4, 2)));
    c.lerp(BARE, 1 - film(d, e)); out[0] = Math.sqrt(c.r) * 255; out[1] = Math.sqrt(c.g) * 255; out[2] = Math.sqrt(c.b) * 255; out[3] = e > 0.9 ? LAYER.SOIL : LAYER.SCREED; return out;
  } });
}
