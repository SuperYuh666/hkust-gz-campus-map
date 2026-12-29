// Café on the terraces between the hub's lobes and the channel: round tables on a post, black armchairs with woven backs round them (data/core-plan.js, CAFE).
import { Mesher, LAYER, BOTTOM } from '../build/mesher.js';
import { ellipse } from '../build/shape.js';
import { CAFE } from '../data/core-plan.js';

const BLACK = '#303437', STEEL = '#b9bdbf';

/** Armchair, its seat's middle at the origin, whoever sits in it looks along +t. */
function armchair() {
  const M = new Mesher({ cap: 512 }), F = () => M.at(0, 0, 1, 0, 0), tube = (pts, r = 0.011) => M.tube(pts.map(([s, h, t]) => [s, -t, h]), r, 5, { caps: false });
  M.use(LAYER.FABRIC, BLACK); F().box(-0.225, 0.225, 0.425, 0.445, -0.21, 0.22);
  for (let i = 0; i < 3; i++) { // back, a little hollow and leaning
    const z = (k) => 0.5 + 0.115 * k, t = (k) => -0.215 - 0.028 * k; for (const [s0, s1, a, b] of [[-0.225, -0.1, 0.03, 0], [-0.1, 0.1, 0, 0], [0.1, 0.225, 0, 0.03]]) F().quad([s0, z(i), t(i) + a], [s1, z(i), t(i) + b], [s1, z(i + 1), t(i + 1) + b], [s0, z(i + 1), t(i + 1) + a]).quad([s1, z(i), t(i) + b - 0.012], [s0, z(i), t(i) + a - 0.012], [s0, z(i + 1), t(i + 1) + a - 0.012], [s1, z(i + 1), t(i + 1) + b - 0.012]);
  }
  M.use(LAYER.POWDER, BLACK);
  for (const e of [-1, 1]) { tube([[e * 0.255, 0, 0.24], [e * 0.262, 0.635, 0.2], [e * 0.262, 0.655, 0.14], [e * 0.255, 0.655, -0.2], [e * 0.24, 0.85, -0.29]]); tube([[e * 0.258, 0.6, -0.17], [e * 0.255, 0, -0.3]]); tube([[e * 0.258, 0.43, 0.21], [e * 0.256, 0.43, -0.22]], 0.009); }
  tube([[-0.24, 0.85, -0.29], [-0.1, 0.852, -0.315], [0.1, 0.852, -0.315], [0.24, 0.85, -0.29]]); tube([[-0.255, 0.42, 0.21], [0.255, 0.42, 0.21]], 0.009);
  return M;
}

export function buildCafe(C, P) {
  const M = P.M, chair = armchair(), { top: r, h, tables } = CAFE;
  for (const [x, y, n] of tables) {
    M.use(LAYER.VENEER, '#a98d77').cyl(x, y, h - 0.028, h, r, r, 40, { bottom: true });
    M.use(LAYER.POWDER, BLACK).cyl(x, y, 0.02, h - 0.05, 0.034, 0.034, 10, { top: false }).cyl(x, y, h - 0.05, h - 0.028, 0.13, 0.16, 14, { top: false, bottom: true });
    M.use(LAYER.BRUSHED, STEEL).cyl(x, y, 0, 0.018, 0.27, 0.255, 22).cyl(x, y, 0.018, 0.045, 0.06, 0.036, 12);
    const a0 = M.rand() * Math.PI * 2;
    for (let i = 0; i < n; i++) { // pulled up to the table or left a little askew
      const a = a0 + ((i + 0.24 * (M.rand() - 0.5)) / Math.max(4, n)) * Math.PI * 2, d = 0.58 + 0.24 * M.rand(), w = a + Math.PI + 0.4 * (M.rand() - 0.5), c = Math.cos(w), s = Math.sin(w); // looks along (c, s): the s axis lies to its left
      M.at(x + Math.cos(a) * d, y + Math.sin(a) * d, -s, c, 0).stamp(chair);
    }
    C.addBlocker(ellipse(x, y, r - 0.04, r - 0.04, 0, 12), 0, C.walkBlockers, [], { top: h });
  }
}
