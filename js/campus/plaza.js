// Circular plaza in front of the administration building with the Red Bird sundial, and the palm forecourt of the main
// gate. Traced from the reference (data/south-plan.js); the profile of the sculpture is read off three close views.
import * as THREE from 'three';
import { LAYER, BOTTOM, Face } from '../build/facade.js';
import { spline, ellipse, arc, resample, scatter, strip } from '../build/shape.js';
import { ccw } from './campus.js';
import { shrubs } from './site.js';
import { lawn } from './hub.js';
import { PLAZA as Q, PLAZA_BREAKS, PLAZA_BEDS, PLAZA_TERRACES, PLAZA_CHANNELS, PLAZA_WALKS, CASCADE, PLAZA_TREES, PLAZA_COVER, GATE_LAWN, GATE_TREES, GATE_GROVES, GATE_SHRUBS, GATE_THICKET } from '../data/south-plan.js';
import { ADMIN_FOOT } from '../data/yard-plan.js';
import { bbox } from '../geo-utils.js';
import { PLAZA_DRIVE, run } from '../data/boulevard-plan.js';
import { GROUND } from './tones.js';

const GREEN = GROUND.lush, BASE = 0.58, RING = '#5c7139', LOW = ['#4c5f34', '#5d6a3c', '#3d5130'].map((c) => new THREE.Color(c)), RED_LEAF = new THREE.Color('#8a4238');
/** The disc the traced plan replaces in the automatic classification. */
export const PLAZA_ZONE = ellipse(Q.x, Q.y, 36, 36, 0, 40);

export function buildPlaza(C) {
  const P = C.part('', 'plaza'), M = P.M; P.group = 'ground';
  const A = (r, a0, a1) => arc(Q.x, Q.y, r, a0, a1, 1.1), full = (r, n = 90) => ellipse(Q.x, Q.y, r, r, 0, n);

  // ---- stone disc: one level with three low terraces round the sculpture, cut open towards the south-west
  const ringOf = (r0, r1, h, a0 = 0, a1 = 360) => {
    const whole = a1 - a0 >= 360, o = whole ? full(r1) : A(r1, a0, a1), i = whole ? full(r0) : arc(Q.x, Q.y, r0, a0, a1, (1.1 * r0) / r1), close = (p) => (whole ? p.concat([p[0]]) : p);
    M.use(LAYER.SETTS, GROUND.setts); strip(M, close(o), close(i), h);
    M.use(LAYER.STONE, '#d2d3d0').sweep(whole ? o : [...o, ...i.slice().reverse()], [[0, 0], [0, h + 0.004], [-0.28, h + 0.0045]], { closed: true, smooth: whole });
  };
  ringOf(5.6, Q.disc, 0.08); ringOf(Q.basin, 5.8, BASE);
  for (const [r0, r1, h, a0, a1] of PLAZA_TERRACES) ringOf(r0, r1, h, a0, a1);
  // ring lawn with a granite edge, cut by three paths
  const cuts = PLAZA_BREAKS.map(([a, w]) => [a - ((w / 2 / 15.4) * 180) / Math.PI, a + ((w / 2 / 15.4) * 180) / Math.PI]).sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < cuts.length; i++) {
    const a0 = cuts[i][1], a1 = i + 1 < cuts.length ? cuts[i + 1][0] : cuts[0][0] + 360;
    const r = [...A(Q.lawn, a0, a1), ...A(Q.disc + 0.25, a1, a0)];
    M.use(LAYER.GRASS, RING).cap(r, [], 0.12);
    M.use(LAYER.STONE, '#a9aba8').sweep(r, [[0.22, -0.03], [0.22, 0.2], [0, 0.2], [0, 0.1]], { closed: true });
  }
  for (const a of PLAZA_CHANNELS) { const t = (a * Math.PI) / 180, F = M.at(Q.x + Math.cos(t) * (Q.disc + 0.2), Q.y + Math.sin(t) * (Q.disc + 0.2), Math.cos(t), Math.sin(t), 0), L = Q.lawn - Q.disc; F.use(LAYER.STONE, '#8f918f').box(0, L, 0, 0.17, -0.24, 0.24, BOTTOM).use(LAYER.POWDER, '#2e3231').box(0, L, 0.16, 0.176, -0.12, 0.12, BOTTOM); }
  for (const w of PLAZA_WALKS) M.use(LAYER.PAVERS, '#cfc7b2').sweep(spline(w, { step: 1 }), [[0.65, 0.15], [-0.65, 0.15]], { smooth: true });
  M.use(LAYER.SETTS, GROUND.settsDark); strip(M, full(Q.walk).concat([full(Q.walk)[0]]), full(Q.lawn + 0.22).concat([full(Q.lawn + 0.22)[0]]), 0.005);
  { // clipped hedge along the south-west side
    const [r0, r1, a0, a1] = Q.hedge, r = [...A(r1, a0, a1), ...A(r0, a1, a0)];
    M.use(LAYER.SHRUB, '#4b6a33').cap(r, [], 0.85).sweep(r, [[0.02, 0], [0.04, 0.6], [0, 0.85]], { closed: true });
    M.use(LAYER.CONCRETE, '#cfd0cc').sweep(r, [[0.18, -0.03], [0.18, 0.14], [0, 0.14]], { closed: true });
  }
  for (const [kind, tint, b] of PLAZA_BEDS) {
    const r = ccw(b), bare = kind === 'mulch', green = new THREE.Color(tint);
    if (bare) M.use(LAYER.SOIL, tint).cap(r, [], 0.08).use(LAYER.CONCRETE, '#d6d6d0').sweep(r, [[0.16, -0.04], [0.16, 0.115], [0, 0.115], [0, 0.07]], { closed: true });
    else lawn(M, r, -0.02, { tone: tint, kerb: 0.16, rise: 0.12 });
    for (const [x, y] of scatter(r, bare ? 1.1 : 6, () => M.rand(), { gap: 0.7, margin: 0.4 })) { const q = M.rand(); C.tufts.push([x, y, 0.08, 0.26 + 0.34 * q, M.rand() < 0.4 ? 3 : 2, false, 0.2 + 0.3 * q, bare ? LOW[Math.floor(M.rand() * 3)] : green]); }
  }
  for (const [x, y, q] of PLAZA_COVER) for (let i = 0, n = Math.round(9 * q); i < n; i++) { const d = q * Math.sqrt((i + 0.4) / n), a = i * 2.4; C.tufts.push([x + d * Math.cos(a), y + d * Math.sin(a), 0.08, 0.34, 2, false, 0.3, RED_LEAF]); }
  { // every tree here was traced one by one
    const free = (r) => { const b = bbox(r); C.noTrees.insertBox(b.minX, b.minY, b.maxX, b.maxY, { ring: r }); };
    free(ellipse(Q.x, Q.y, 33, 33, 0, 40)); [...ADMIN_FOOT, ...GATE_GROVES, ...GATE_SHRUBS.map((q) => q[2])].forEach((r) => free(ccw(r)));
    for (const [x, y, h, r, kind, tint] of [...PLAZA_TREES, ...GATE_TREES]) C.deckTrees.push([x, y, h, r, kind, null, new THREE.Color(tint)]);
  }
  for (const [tint, h, o] of GATE_SHRUBS) shrubs(C, M, o, h, new THREE.Color(tint), () => M.rand(), 2.2);
  shrubs(C, M, GATE_THICKET.low[1], 0.42, new THREE.Color(GATE_THICKET.low[0]), () => M.rand(), 1.2);
  for (const [x, y, a, b, h, tint] of GATE_THICKET.masses) shrubs(C, M, ellipse(x, y, a, b, 0, 16), h, new THREE.Color(tint), () => M.rand(), 1.4);
  for (const [r, a0, a1, w] of [[24.8, 198, 243, 0.09]]) { const l = A(r, a0, a1); M.use(LAYER.STONE, '#5b5e60'); strip(M, A(r + w, a0, a1), l, 0.052); }
  { // stepped basin of dark stone
    const r = ccw(CASCADE), F = Face.between(P, CASCADE[0], CASCADE[1]), L = F.len;
    M.use(LAYER.STONE, '#8f918f').sweep(r, [[0.35, -0.03], [0.35, 0.34], [0, 0.34], [0, 0.02]], { closed: true });
    M.use(LAYER.STONE, '#3e4344').cap(r, [], 0.03);
    for (let i = 0; i < 4; i++) F.M.use(LAYER.STONE, '#565b5c').box(0.4, L - 0.6, 0, 0.3 - i * 0.065, 0.3 + i * 1.05, 0.5 + i * 1.05, BOTTOM);
  }
  lawn(M, ccw([...A(39.2, -30, 13), ...A(37, 13, -30)]), 0, { tone: '#64773f', kerb: 0.14, rise: 0.1 }); // strip with the row of trees on the eastern side

  { // walkway, the drive round it and the one from the main gate: granite setts, up to a white kerb line
    const n = 26, R = 34, TONE = '#adafb1'; // polar strips inside, so that the courses run round the centre
    M.use(LAYER.SETTS, TONE);
    for (let r = Q.walk - 0.1, w = (R - r) / 5; r < R - 0.1; r += w) for (let i = 0; i < n; i++) { const a0 = (i * 360) / n, a1 = a0 + 360 / n; strip(M, A(r + w, a0, a1), arc(Q.x, Q.y, r, a0, a1, (1.1 * r) / (r + w)), 0.045); }
    M.cap(ccw(PLAZA_DRIVE), [full(R - 0.05).reverse()], 0.043, { ang: -1.05 });
    const line = (l, w, h, tone) => M.use(LAYER.STONE, tone).sweep(l, [[w / 2, h], [-w / 2, h]], { smooth: true });
    line(full(Q.outer).concat([full(Q.outer)[0]]), 0.16, 0.05, '#8d8f90');
    // the kerb line, open where the streets and the gate run in
    const o = ccw(PLAZA_DRIVE), open = [[-151, -156, 9], [-71, -204, 9], [-155, -251.5, 7.8]], out = o.map(([x, y]) => open.some(([a, b, r]) => Math.hypot(x - a, y - b) < r));
    for (let i = 0; i < o.length; i++) if (out[i] && !out[(i + 1) % o.length]) { const l = []; for (let k = i; ; k++) { l.push(o[k % o.length]); if (k > i && out[k % o.length]) break; } M.use(LAYER.STONE, '#e9eaea').sweep(spline(l, { step: 1.2, straight: 14 }), [[0.13, -0.05], [0.13, 0.075], [-0.13, 0.075], [-0.13, 0.04]], { smooth: true, caps: true }); }
    // light bands where it passes into the two streets
    for (const [k, s, t0, t1, w] of [['G35', 8.3, -0.9, 9.4, 0.7], ['G68', 141.6, 1.4, 9.7, 1.5]]) { const F = Face.between(P, ...run(k, [[s, t0], [s, t1]], 99)); F.M.use(LAYER.STONE, '#cfcfcc').box(0, F.len, -0.03, 0.05, -w / 2, w / 2, BOTTOM); }
    // crossings of white stone: middle, direction and length of the bars, extent across them
    for (const [x, y, deg, l, w] of [[-136.7, -149, 97, 2.5, 4.8], [-145.8, -158.8, -27, 4.2, 8.6], [-137.5, -171.2, 98, 2, 4.2], [-127.8, -202.2, 60, 2.1, 14.2], [-96, -196.4, 8, 2.4, 4.2], [-78.1, -184, 48, 2.6, 5], [-81.2, -198.5, -29, 4.2, 9.8], [-88.5, -133.3, -29, 2.4, 5]]) {
      const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180), m = Math.round(w / 0.95), F = M.at(x, y, c, s, 0).use(LAYER.STONE, '#ecece8');
      for (let i = 0; i < m; i++) { const t = ((i + 0.5) / m - 0.5) * w; F.quad([-l / 2, 0.056, t + 0.24], [l / 2, 0.056, t + 0.24], [l / 2, 0.056, t - 0.24], [-l / 2, 0.056, t - 0.24]); }
    }
    C.paved.push({ ring: ccw(PLAZA_DRIVE), holes: [] });
  }
  redBird(C);
  forecourt(C, P);
  // plaza lights
  for (let a = 0; a < 360; a += 30) { const t = (a * Math.PI) / 180, x = Q.x + Math.cos(t) * 12.2, y = Q.y + Math.sin(t) * 12.2; M.use(LAYER.POWDER, '#3f4548').cyl(x, y, 0.1, 0.85, 0.06, 0.06, 8); C.lampSpots.push({ x, y, h: 0.9, r: 4, color: '#ffe0b0', power: 0.7 }); }
}

/**
 * Red Bird: two crossed crescents of red steel. The one in the north-south plane runs out into a tall S-shaped blade,
 * the other spreads like a pair of wings; both have a lens-shaped section with sharp edges.
 */
function redBird(C) {
  const key = 'REDBIRD', P = C.part(key), M = P.M, { x, y } = Q, z = BASE, RED = '#c21f39';
  M.use(LAYER.STONE, '#dfe0de').sweep(ellipse(x, y, Q.basin, Q.basin, 0, 64), [[0.26, z - 0.1], [0.26, z + 0.1], [-0.02, z + 0.1], [-0.02, z - 0.3]], { closed: true, smooth: true });
  M.use(LAYER.GRAVEL, '#4a4c49').cap(ellipse(x, y, Q.basin, Q.basin, 0, 44), [], z - 0.08);
  M.use(LAYER.STONE, '#c9cac8').cyl(x, y, z - 0.1, z + 0.22, 1.5, 1.44, 44);
  const b = z + 0.2, N = 64;
  /** Crescent between two edge lines [out, height] in the vertical plane through (dx, dy); T: half thickness. */
  const crescent = (dx, dy, outer, inner, T) => {
    const O = resample(spline(outer, { step: 0.05, straight: 99 }), N), I = resample(spline(inner, { step: 0.05, straight: 99 }), N), th = spline(T.map((t, i) => [i, t]), { step: 0.05, straight: 99 });
    M.use(LAYER.POWDER, RED).grid(20, N, (u, v) => {
      const i = Math.round(v * N), a = u * Math.PI * 2, f = 0.5 - 0.5 * Math.cos(a), k = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 1.15 * th[Math.min(th.length - 1, Math.round(v * (th.length - 1)))][1];
      const s = O[i][0] + (I[i][0] - O[i][0]) * f, h = O[i][1] + (I[i][1] - O[i][1]) * f;
      return [x + dx * s - dy * k, y + dy * s + dx * k, b + h];
    }, {});
  };
  crescent(0, 1, // north is positive
    [[1.52, 9.05], [1.15, 8.25], [0.97, 7.3], [0.92, 6.4], [0.96, 5.5], [1.1, 4.5], [1.3, 3.4], [1.36, 2.4], [1.16, 1.4], [0.62, 0.52], [-0.2, 0.02], [-1.1, 0.14], [-1.85, 0.56], [-2.4, 1.18], [-2.72, 1.9]],
    [[1.52, 9.05], [0.95, 8.3], [0.56, 7.4], [0.28, 6.5], [0.12, 5.6], [0.08, 4.6], [0.16, 3.6], [0.2, 2.6], [0.02, 1.8], [-0.32, 1.24], [-0.8, 0.98], [-1.35, 0.96], [-1.85, 1.1], [-2.32, 1.42], [-2.72, 1.9]],
    [0.01, 0.05, 0.08, 0.105, 0.125, 0.14, 0.16, 0.19, 0.23, 0.26, 0.27, 0.22, 0.15, 0.08, 0.01]);
  crescent(1, 0,
    [[2.13, 3.05], [2.24, 2.4], [2.02, 1.62], [1.6, 0.94], [0.95, 0.34], [0, 0.04], [-0.95, 0.34], [-1.6, 0.94], [-2.02, 1.62], [-2.24, 2.4], [-2.13, 3.05]],
    [[2.13, 3.05], [1.9, 2.5], [1.55, 2.04], [1.1, 1.7], [0.55, 1.48], [0, 1.42], [-0.55, 1.48], [-1.1, 1.7], [-1.55, 2.04], [-1.9, 2.5], [-2.13, 3.05]],
    [0.01, 0.09, 0.16, 0.22, 0.27, 0.3, 0.27, 0.22, 0.16, 0.09, 0.01]);
  C.lampSpots.push({ x, y, h: 1.2, r: 8, color: '#ffd9c0', power: 1.6 });
  C.solid(key, ellipse(x, y, 2.9, 2.9, 0, 20), 0, 1, { sky: false });
  C.solid(key, ccw([[x - 2.1, y - 2.6], [x + 2.1, y - 2.6], [x + 2.1, y + 1.5], [x - 2.1, y + 1.5]]), 1, 9.6, { walk: false, sky: false });
  C.addFootprint(key, ellipse(x, y, Q.disc, Q.disc, 0, 48));
  C.anchors.set(key, { x, y, h: 13 });
}

/** Lawn beside the drive between the main gate and the plaza. */
function forecourt(C, P) {
  const M = P.M;
  lawn(M, ccw(GATE_LAWN), 0, { tone: GREEN, kerb: 0.2, rise: 0.16 });
}
