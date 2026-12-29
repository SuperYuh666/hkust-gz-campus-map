// The forecourt before the doors of W1 and W2, after a film of a walk across it (data/core-plan.js): paving that turns along the front of W1, the guiding
// strip and the slotted lids of the drain beside it, clipped hedges, brown benches, light bollards, the stele with the numbers of both buildings, bicycles.
import * as THREE from 'three';
import { LAYER, BACK, TOP, BOTTOM, along } from '../build/facade.js';
import { spline, shift, scatter, strip } from '../build/shape.js';
import { ccw } from './campus.js';
import { lawn } from './hub.js';
import { bicycle } from './vehicles.js';
import { GROUND } from './tones.js';
import { FORECOURT as F } from '../data/core-plan.js';
import { ENTRANCES } from '../data/wing-plan.js';

const COURT = 0.012, LEAF = ['#66704a', '#92a24e'].map((c) => new THREE.Color(c)), BODY = ['#5b6440', '#7f8f45'].map((c) => new THREE.Color(c)), DRY = new THREE.Color('#84604a'), D2R = Math.PI / 180;

/** Clipped mass of shrubs like a loaf: level on top, round shoulders, flanks that turn under. Small twigs roughen its surface. `sunny`: 0 dark green to 1 lime; `dry`: share of reddish brown. */
export function clippedMass(C, P, ring, h, sunny = 0.3, dry = 0, broad = false) {
  const M = P.M, r = ccw(spline(ring, { closed: true, step: 0.5, straight: 2.5 })), tone = LEAF[0].clone().lerp(LEAF[1], sunny).lerp(DRY, dry), young = tone.clone().lerp(new THREE.Color('#8a6648'), 0.4), old = tone.clone().lerp(new THREE.Color('#4a3f2a'), 0.5); // new leaves come out brownish; the flanks are half bare
  const skin = [[-0.2, 0], [-0.08, 0.22], [-0.02, 0.45], [-0.03, 0.62], [-0.1, 0.8], [-0.21, 0.92], [-0.36, 0.97]].map(([t, z]) => [t, z * h]), put = (x, y, z, c) => C.tufts.push([x, y, z, 0.4 + 0.22 * M.rand(), broad ? 11 : 9, false, 0, broad ? null : c]);
  M.use(LAYER.SHRUB, `#${BODY[0].clone().lerp(BODY[1], sunny).lerp(DRY, dry * 0.8).getHexString()}`).sweep(r, skin, { closed: true, smooth: true, su: 2.2, sv: 2.2 }).cap(shift(r, -0.36, { closed: true }), [], h * 0.97, { zoom: 2.2 });
  for (const [x, y] of scatter(r, 0.055, () => M.rand(), { gap: 0.15, margin: 0.3 })) put(x, y, h * 0.96 + 0.02 * (M.rand() - 0.5), M.rand() < 0.3 ? young : tone);
  for (const [k, d, z] of [[0.3, 0.1, 0.34], [0.22, 0.09, 0.62], [0.2, 0.19, 0.86]]) for (const p of along(r, k, { closed: true })) { const q = d + 0.05 * (M.rand() - 0.5), a = 0.1 * (M.rand() - 0.5); put(p[0] - p[3] * q + p[2] * a, p[1] + p[2] * q + p[3] * a, h * (z + 0.12 * (M.rand() - 0.5)), z < 0.5 ? old : M.rand() < 0.4 ? young : tone); }
  C.addBlocker(r, 0.05, C.walkBlockers, [], { top: h });
}

/** Guiding slabs for the blind, 0.3 m wide: four bars in each, along the way. */
function guide(M, path) {
  const h = COURT + 0.012, r = 0.15;
  strip(M.use(LAYER.STUCCO, '#bebbb4'), shift(path, -r), shift(path, r), h);
  for (const p of along(path, 0.3)) {
    M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.STUCCO, '#8b8984').quad([0.147, h + 0.004, r], [0.153, h + 0.004, r], [0.153, h + 0.004, -r], [0.147, h + 0.004, -r]).use(LAYER.STUCCO, '#696866');
    for (const t of [-0.108, -0.036, 0.036, 0.108]) M.quad([-0.128, h + 0.005, t + 0.022], [0.128, h + 0.005, t + 0.022], [0.128, h + 0.005, t - 0.022], [-0.128, h + 0.005, t - 0.022]);
  }
}
/** Lids of a drain, 0.4 m wide and 0.6 m long, with short slots across: colours of lid, slots, edge and of the joint between two lids; places of the slots in a lid, half their length. */
export function drain(M, path, { lid = '#a9a5a0', slot = '#d6d1c7', rim = '#cdc8bd', joint = null, h = COURT + 0.008, slots = [-0.21, -0.09, 0.03, 0.15], half = 0.086 } = {}) {
  strip(M.use(LAYER.SPRAY, lid), shift(path, -0.195), shift(path, 0.195), h);
  if (rim) for (const t of [-0.195, 0.195]) strip(M.use(LAYER.STUCCO, rim), shift(path, t - 0.007), shift(path, t + 0.007), h + 0.004);
  for (const p of along(path, 0.6)) {
    const bar = (s, w, k) => M.quad([s - w, h + 0.004, k], [s + w, h + 0.004, k], [s + w, h + 0.004, -k], [s - w, h + 0.004, -k]);
    M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.STUCCO, slot); for (const s of slots) bar(s, 0.009, half);
    if (joint) { M.use(LAYER.STUCCO, joint); bar(0.3, 0.004, 0.19); }
  }
}

/** Low lamp: a post, a cone that throws the light down, a cap. */
function bollard(C, M, x, y, h, tone, glow) {
  M.use(LAYER.POWDER, tone).cyl(x, y, 0, h - 0.24, 0.098, 0.098, 14).cyl(x, y, h - 0.24, h - 0.22, 0.104, 0.104, 14).use(LAYER.POWDER, '#c6cacb').cyl(x, y, h - 0.22, h - 0.13, 0.085, 0.022, 12, { top: false });
  M.use(LAYER.POWDER, tone).cyl(x, y, h - 0.12, h - 0.075, 0.1, 0.1, 14, { top: false, bottom: true }).cyl(x, y, h - 0.075, h - 0.025, 0.1, 0.066, 14, { top: false }).cyl(x, y, h - 0.025, h, 0.066, 0.012, 14);
  if (glow) C.lampSpots.push({ x, y, h: h - 0.15, r: 3.6, color: '#ffe6c0', power: 0.4 });
  C.addBlocker([[x - 0.12, y - 0.12], [x + 0.12, y - 0.12], [x + 0.12, y + 0.12], [x - 0.12, y + 0.12]], 0, C.walkBlockers, [], { top: h });
}

/** Stele with the numbers of two buildings: metal sheet with a stone-coloured head, the same on both faces. `u`: direction of its long side. */
function stele(C, M, [x, y], u, letter, digits) {
  const { size: [l, d], foot, metal, top, plate, line } = F.stele, B = M.at(x, y, u[0], u[1], 0), n = [u[1], -u[0]], a = l / 2, on = (s, h, k) => [x + u[0] * s + n[0] * (d / 2 + k), y + u[1] * s + n[1] * (d / 2 + k), h];
  B.use(LAYER.POWDER, '#565b5f').box(-a + 0.03, a - 0.03, 0, foot, -d / 2 + 0.03, d / 2 - 0.03, BOTTOM).use(LAYER.POWDER, '#b3b7bc').box(-a, a, foot, metal, -d / 2, d / 2, 0).use(LAYER.POWDER, '#cfc9bb').box(-a - 0.006, -a + 0.03, foot, metal, -d / 2 - 0.006, d / 2 + 0.006, 0).box(a - 0.03, a + 0.006, foot, metal, -d / 2 - 0.006, d / 2 + 0.006, 0);
  B.use(LAYER.STUCCO, '#a19a8f').box(-a + 0.01, a - 0.01, metal, top, -d / 2 + 0.01, d / 2 - 0.01, BOTTOM);
  for (const g of [1, -1]) { // both faces
    const S = M.at(x, y, u[0] * g, u[1] * g, 0), r = [u[0] * g, u[1] * g, 0], put = (t, s, h, size, color, k, bars = 0) => { const q = on(s * g, h, 0); C.lettering.line(t, { p: g > 0 ? on(s, h, k) : [q[0] - n[0] * (d + 2 * k) + n[0] * k, q[1] - n[1] * (d + 2 * k) + n[1] * k, h], r, u: [0, 0, 1], size, color, font: 'light', bars }); };
    S.use(LAYER.POWDER, '#26292c').box(-0.082, 0.082, plate - 0.085, plate + 0.085, d / 2, d / 2 + 0.006, BACK).box(-0.34, 0.35, line - 0.004, line + 0.004, d / 2, d / 2 + 0.004, BACK);
    put(letter, 0, plate, 0.15, '#f1f2f2', 0.01); for (const [t, s, h, size] of digits) put(t, s, h, size, '#2b2e32', 0.004, 0.0175); // cut into the sheet as rows of slots
  }
  C.addBlocker(ccw([[-a, -d / 2], [a, -d / 2], [a, d / 2], [-a, d / 2]].map(([s, t]) => [x + u[0] * s + n[0] * t, y + u[1] * s + n[1] * t])), 0, C.walkBlockers, [], { top });
}

export function buildForecourt(C, P) {
  const w = C.wings?.W1; if (!w) return;
  const M = P.M, on = (l) => l.map(([s, t]) => w.pt(s, t)), o = w.pt(0, 0), e = w.pt(-1, 0), u = [e[0] - o[0], e[1] - o[1]]; // u: along the front towards the court, for someone who looks at W2 to the right

  // ---- ground
  M.use(LAYER.STREWN, GROUND.court).cap(ccw(on(F.apron)), [], COURT + 0.005, { ang: Math.atan2(u[1], u[0]) });
  const main = spline(on(F.guide.main), { step: 1.5, straight: 30 });
  guide(M, main); guide(M, on(F.guide.beyond)); for (const l of F.guide.cross) guide(M, on(l));
  drain(M, spline(on([...F.guide.main.slice(0, -1), F.guide.beyond[1]].map(([s, t]) => [s + F.guide.drain, t])), { step: 1.5, straight: 30 }));
  for (const [s, t] of F.guide.knobs) { // knobs where strips meet
    const [x, y] = w.pt(s, t), h = COURT + 0.012; M.at(x, y, u[0], u[1], 0).use(LAYER.STUCCO, '#bebbb4').quad([-0.15, h, 0.15], [0.15, h, 0.15], [0.15, h, -0.15], [-0.15, h, -0.15]).use(LAYER.STUCCO, '#696866');
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const a = -0.108 + 0.072 * i, b = -0.108 + 0.072 * k; M.quad([a - 0.017, h + 0.005, b + 0.017], [a + 0.017, h + 0.005, b + 0.017], [a + 0.017, h + 0.005, b - 0.017], [a - 0.017, h + 0.005, b - 0.017]); }
  }

  // ---- lawn, hedges, benches
  lawn(M, on(F.lawn), -0.02, { tone: '#5f7a35', kerb: 0, rise: 0.05 });
  M.use(LAYER.GRAVEL, '#e9e9e4').cap(ccw(on(F.pebbles)), [], 0.05);
  for (const [r, h, sunny] of F.hedges) clippedMass(C, P, on(r), h, sunny);
  for (const [s, t] of F.shrubs) { const [x, y] = w.pt(s, t); C.tufts.push([x, y, 0.02, 0.8 + 0.3 * M.rand(), 3, false, 1 + 0.35 * M.rand(), new THREE.Color('#4f7a34')]); }
  for (const [s, t] of F.red) { const [x, y] = w.pt(s, t); C.tufts.push([x, y, 0, 0.42 + 0.14 * M.rand(), 4, false, 0, new THREE.Color('#40211f')]); }
  for (const [s, t, h, r] of F.trees) C.deckTrees.push([...w.pt(s, t), h, r, 'vase', null, null]);
  for (const [s, t0, t1] of F.benches) {
    const [x, y] = w.pt(s, t1), l = t1 - t0, B = M.at(x, y, -(w.pt(0, 1)[0] - o[0]), -(w.pt(0, 1)[1] - o[1]), 0); // runs south: its right side is the west, where the hedge is
    B.use(LAYER.VENEER, '#5b3f35').box(0, l, 0.37, 0.43, -0.02, 0.56, 0).box(0.05, l - 0.05, 0.02, 0.37, 0.05, 0.5, TOP | BOTTOM);
    for (let k = 0.05; k < l - 0.05; k += 0.105) B.box(k, k + 0.07, 0.03, 0.37, 0, 0.05, TOP | BOTTOM);
    C.addBlocker(ccw(on([[s, t0], [s, t1], [s + 0.56, t1], [s + 0.56, t0]])), 0, C.walkBlockers, [], { top: 0.43 });
  }

  { // ---- open stair to the door in the end of the glazed front: runs south, its right side is the building
    const { s: [s0, s1], landing: [end, top], foot, level, steps } = F.stair, [x, y] = w.pt(s0, foot), d = [o[0] - w.pt(0, 1)[0], o[1] - w.pt(0, 1)[1]], W = s1 - s0, L = foot - end - 0.02, run = foot - top, rise = level / steps, B = () => M.at(x, y, d[0], d[1], 0), slope = (s) => Math.min(level, 0.1 + ((level - 0.1) * s) / run);
    B().use(LAYER.SLABS, '#b9b7b1'); for (let i = 0; i < steps; i++) M.box((run * i) / steps, L, rise * i, rise * (i + 1), 0.1, W - 0.1, BOTTOM);
    for (const t of [0, W - 0.1]) {
      B().use(LAYER.PLASTER, '#d9dbd9'); for (const [a, b] of [[0, run], [run, L]]) { const p = slope(a), q = slope(b); M.quad([b, 0, t], [a, 0, t], [a, p, t], [b, q, t]).quad([a, 0, t + 0.1], [b, 0, t + 0.1], [b, q, t + 0.1], [a, p, t + 0.1]).quad([a, p, t + 0.1], [b, q, t + 0.1], [b, q, t], [a, p, t]); }
      M.quad([0, 0, t], [0, 0, t + 0.1], [0, 0.1, t + 0.1], [0, 0.1, t]).use(LAYER.POWDER, '#c3c7c7'); const m = t + 0.05;
      for (let s = 0.12; s < L; s += 0.11) M.box(s - 0.008, s + 0.008, slope(s), slope(s) + 1.12, m - 0.01, m + 0.01, TOP | BOTTOM); M.box(-0.01, 0.04, 0, 1.24, m - 0.025, m + 0.025, BOTTOM);
      const at = (s, h) => [x + d[0] * s + d[1] * m, y + d[1] * s - d[0] * m, h]; M.tube([[0.01, 1.22], [run, level + 1.12], [L, level + 1.12]].map(([s, h]) => at(s, h)), 0.024, 6);
    }
    const D = M.at(...w.pt(s0 + 0.12, end), -u[0], -u[1], 0).use(LAYER.POWDER, '#c9cdce'); // the door, facing north
    for (const s of [0.1, 1.42]) D.box(s - 0.04, s + 0.04, level, level + 2.3, 0.01, 0.09, BOTTOM); D.box(0.06, 1.46, level + 2.22, level + 2.3, 0.01, 0.09, 0).use(LAYER.BRUSHED, '#8d9699').box(0.24, 0.27, level + 0.8, level + 1.6, 0.05, 0.12, 0);
    C.addBlocker(w.rect(s0, s1, end, foot), 0, C.walkBlockers, [], { top: level });
  }

  // ---- lamps, stele, bicycles
  for (const [s, t, h] of F.lights) bollard(C, M, ...w.pt(s, t), h, '#9aa1a5', true);
  for (const [s, t, h] of F.posts) bollard(C, M, ...w.pt(s, t), h, '#3a3f44', true);
  stele(C, M, w.pt(...F.stele.at), u, 'W', F.stele.digits);
  for (const { stele: q } of Object.values(ENTRANCES)) if (q) stele(C, M, q.at, [Math.cos(q.deg * D2R), Math.sin(q.deg * D2R)], q.text[0], F.stele.digits.map(([t, ...o], i) => [q.text[1][i], ...(q.text[1][0] === '1' ? o : F.stele.wide[i])]));
  for (const [s, t, deg, tint] of F.bikes) { const [x, y] = w.pt(s, t), a = deg * D2R; bicycle(M, x, y, a, s * 3.1 + t, tint); C.addBlocker(ccw([[-0.8, -0.2], [0.8, -0.2], [0.8, 0.2], [-0.8, 0.2]].map(([p, q]) => [x + p * Math.cos(a) - q * Math.sin(a), y + p * Math.sin(a) + q * Math.cos(a)])), 0, C.walkBlockers, [], { top: 1 }); }
}
