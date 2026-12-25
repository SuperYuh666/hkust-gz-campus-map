// Circular plaza in front of the administration building with the Red Bird sundial, and the palm forecourt of the main
// gate. Traced from the reference (data/south-plan.js); the profile of the sculpture is read off three close views.
import { LAYER, BOTTOM, TOP, Face } from '../build/facade.js';
import { spline, ellipse, arc, resample, scatter, strip } from '../build/shape.js';
import { ccw } from './campus.js';
import { lawn } from './hub.js';
import { PLAZA as Q, PLAZA_BREAKS, PLAZA_BEDS, PLAZA_TERRACES, PLAZA_CHANNELS, PLAZA_WALKS, CASCADE, COURT_TREES, GATE_LAWN, GATE_PAVING, RAMP } from '../data/south-plan.js';
import { GROUND } from './tones.js';

const GREEN = GROUND.lush, BASE = 0.58;
/** The disc the traced plan replaces in the automatic classification. */
export const PLAZA_ZONE = ellipse(Q.x, Q.y, 33, 33, 0, 40);

export function buildPlaza(C) {
  const P = C.part('', 'plaza'), M = P.M; P.group = 'ground';
  const A = (r, a0, a1) => arc(Q.x, Q.y, r, a0, a1, 1.1), full = (r, n = 90) => ellipse(Q.x, Q.y, r, r, 0, n);

  // ---- stone disc: one level with three low terraces round the sculpture, cut open towards the south-west
  const ringOf = (r0, r1, h, a0 = 0, a1 = 360) => {
    const whole = a1 - a0 >= 360, o = whole ? full(r1) : A(r1, a0, a1), i = whole ? full(r0) : arc(Q.x, Q.y, r0, a0, a1, (1.1 * r0) / r1), close = (p) => (whole ? p.concat([p[0]]) : p);
    M.use(LAYER.SETTS, GROUND.setts); strip(M, close(o), close(i), h);
    M.use(LAYER.STONE, '#d2d3d0').sweep(whole ? o : [...o, ...i.slice().reverse()], [[0, 0], [0, h], [-0.28, h + 0.004]], { closed: true, smooth: whole });
  };
  ringOf(5.6, Q.disc, 0.08); ringOf(Q.basin, 5.8, BASE);
  for (const [r0, r1, h, a0, a1] of PLAZA_TERRACES) ringOf(r0, r1, h, a0, a1);
  // ring lawn with a granite edge, cut by three paths
  const cuts = PLAZA_BREAKS.map(([a, w]) => [a - ((w / 2 / 15.4) * 180) / Math.PI, a + ((w / 2 / 15.4) * 180) / Math.PI]).sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < cuts.length; i++) {
    const a0 = cuts[i][1], a1 = i + 1 < cuts.length ? cuts[i + 1][0] : cuts[0][0] + 360;
    const r = [...A(Q.lawn, a0, a1), ...A(Q.disc + 0.25, a1, a0)];
    M.use(LAYER.GRASS, GREEN).cap(r, [], 0.12);
    M.use(LAYER.STONE, '#a9aba8').sweep(r, [[0.22, -0.03], [0.22, 0.2], [0, 0.2], [0, 0.1]], { closed: true });
  }
  for (const a of PLAZA_CHANNELS) { const t = (a * Math.PI) / 180, F = M.at(Q.x + Math.cos(t) * (Q.disc + 0.2), Q.y + Math.sin(t) * (Q.disc + 0.2), Math.cos(t), Math.sin(t), 0), L = Q.lawn - Q.disc; F.use(LAYER.STONE, '#8f918f').box(0, L, 0, 0.17, -0.24, 0.24, BOTTOM).use(LAYER.PLAIN, '#2e3231').box(0, L, 0.16, 0.176, -0.12, 0.12, BOTTOM); }
  for (const w of PLAZA_WALKS) M.use(LAYER.PAVERS, '#cfc7b2').sweep(spline(w, { step: 1 }), [[0.65, 0.15], [-0.65, 0.15]], { smooth: true });
  M.use(LAYER.SETTS, GROUND.settsDark); strip(M, full(Q.walk).concat([full(Q.walk)[0]]), full(Q.lawn + 0.22).concat([full(Q.lawn + 0.22)[0]]), 0.005);
  { // clipped hedge along the south-west side
    const [r0, r1, a0, a1] = Q.hedge, r = [...A(r1, a0, a1), ...A(r0, a1, a0)];
    M.use(LAYER.SHRUB, '#4b6a33').cap(r, [], 0.85).sweep(r, [[0.02, 0], [0.04, 0.6], [0, 0.85]], { closed: true });
    M.use(LAYER.CONCRETE, '#cfd0cc').sweep(r, [[0.18, -0.03], [0.18, 0.14], [0, 0.14]], { closed: true });
  }
  for (const b of PLAZA_BEDS) {
    const r = ccw(b); lawn(M, r, -0.02, { tone: '#6b7f4a', kerb: 0.16, rise: 0.12 });
    for (const [x, y] of scatter(r, 2.1, () => M.rand(), { gap: 0.9, margin: 0.6 })) C.tufts.push([x, y, 0.1, 0.36 + 0.4 * M.rand(), M.rand() < 0.25 ? 3 : 0]);
  }
  { // stepped basin of dark stone
    const r = ccw(CASCADE), F = Face.between(P, CASCADE[0], CASCADE[1]), L = F.len;
    M.use(LAYER.STONE, '#8f918f').sweep(r, [[0.35, -0.03], [0.35, 0.34], [0, 0.34], [0, 0.02]], { closed: true });
    M.use(LAYER.STONE, '#3e4344').cap(r, [], 0.03);
    for (let i = 0; i < 4; i++) F.M.use(LAYER.STONE, '#565b5c').box(0.4, L - 0.6, 0, 0.3 - i * 0.065, 0.3 + i * 1.05, 0.5 + i * 1.05, BOTTOM);
  }
  for (const [x, y] of COURT_TREES) { M.use(LAYER.CONCRETE, '#bdbfbb').cyl(x, y, 0, 0.12, 1.25, 1.25, 22); M.use(LAYER.SHRUB, '#506e36').cyl(x, y, 0.12, 0.45, 1.05, 0.95, 18); }

  { // the drive round the plaza is paved with granite setts like the plaza itself
    M.use(LAYER.SETTS, GROUND.settsDark);
    const n = 26; // polar strips, so that the courses run round the centre
    for (let r = Q.walk - 0.1, w = (43.6 - r) / 8; r < 43.5; r += w) for (let i = 0; i < n; i++) { const a0 = -32 + (i * 392) / n, a1 = a0 + 392 / n; if (r > 34 && a1 > 326 + 2) continue; strip(M, A(r + w, a0, Math.min(a1, 328)), arc(Q.x, Q.y, r, a0, Math.min(a1, 328), (1.1 * r) / (r + w)), 0.045); }
    for (const [a, r0, r1, n] of [[155.4, 33.4, 41.5, 7], [-36, 33.4, 41.5, 7], [58.6, 33.6, 38.2, 5]]) for (let k = 0; k < n; k++) { // crossings of white stone
      const t = (a * Math.PI) / 180, r = r0 + ((k + 0.25) * (r1 - r0)) / n; M.at(Q.x + Math.cos(t) * r, Q.y + Math.sin(t) * r, -Math.sin(t), Math.cos(t), 0).use(LAYER.STONE, '#ecece8').quad([-1.6, 0.056, 0.24], [1.6, 0.056, 0.24], [1.6, 0.056, -0.24], [-1.6, 0.056, -0.24]);
    }
    M.use(LAYER.STONE, '#d9dad7').sweep(A(33.4, -30, 210), [[0.09, 0.052], [-0.09, 0.052]], { smooth: true });
  }
  redBird(C);
  forecourt(C, P);
  // plaza lights
  for (let a = 0; a < 360; a += 30) { const t = (a * Math.PI) / 180, x = Q.x + Math.cos(t) * 12.2, y = Q.y + Math.sin(t) * 12.2; M.use(LAYER.PLAIN, '#3f4548').cyl(x, y, 0.1, 0.85, 0.06, 0.06, 8); C.lampSpots.push({ x, y, h: 0.9, r: 4, color: '#ffe0b0', power: 0.7 }); }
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
    M.use(LAYER.PLAIN, RED).grid(20, N, (u, v) => {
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

/** Avenue of palms between the main gate and the plaza, and the covered ramp beside it. */
function forecourt(C, P) {
  const M = P.M;
  M.use(LAYER.SLABS, GROUND.court).cap(ccw(GATE_PAVING), [], 0.004, { ang: -1.05 });
  lawn(M, ccw(GATE_LAWN), 0, { tone: GREEN, kerb: 0.2, rise: 0.14 });
  // ramp to the road under the park: walls, dark lower end, roof of white beams
  const L = spline(RAMP.left, { step: 1.6 }), R = spline(RAMP.right, { step: 1.6 }), ring = ccw([...L, ...R.slice().reverse()]);
  M.use(LAYER.ASPHALT, '#62666a').cap(ring, [], 0.05);
  M.use(LAYER.PLAIN, '#e4e4de').sweep(spline(RAMP.left.map((p, i) => [(p[0] + RAMP.right[i][0]) / 2, (p[1] + RAMP.right[i][1]) / 2]), { step: 1.5 }), [[0.07, 0.07], [-0.07, 0.07]], { smooth: true });
  for (const path of [L, R.slice().reverse()]) M.use(LAYER.CONCRETE, '#c9c9c4').sweep(path, [[0.35, -0.05], [0.35, 1.05], [0, 1.05], [0, 0]], { smooth: true, caps: true });
  C.addBlocker(ring, 0, C.walkBlockers, [], { top: 1 });
  const a = RAMP.left[0], b = RAMP.right[0], F = Face.between(P, a, b), W = F.len, D = 11;
  F.M.use(LAYER.PLAIN, '#15181a').box(0.3, W - 0.3, 0.05, 0.08, 0.2, D, BOTTOM).use(LAYER.CONCRETE, '#b9bab6').box(-0.2, W + 0.2, 0, 3.1, -0.3, 0.1, BOTTOM);
  for (let t = 0.4; t < D + 6; t += 2.1) F.M.use(LAYER.PLAIN, '#eceeed').box(-0.3, W + 0.3, 2.6 - Math.max(0, t - D) * 0.1, 3 - Math.max(0, t - D) * 0.1, t, t + 0.28, 0);
  for (const s of [-0.15, W + 0.15]) F.M.use(LAYER.PLAIN, '#e4e6e5').box(s - 0.12, s + 0.12, 2.35, 2.65, 0, D + 1, 0);
  for (const s of [-0.15, W + 0.15]) for (let t = 0.6; t < D + 1; t += 4.2) F.M.box(s - 0.1, s + 0.1, 0, 2.4, t, t + 0.2, TOP | BOTTOM);
  strip(P.T.use(0, '#c7dcdc'), [F.pt(-0.3, 0.2), F.pt(-0.3, D)], [F.pt(W + 0.3, 0.2), F.pt(W + 0.3, D)], 3.02);
}
