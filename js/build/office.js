// Furniture of offices and laboratories: swivel chairs, monitors, cabinets with drawers, double rows of desks with what lies about on them. A piece
// is written once around the origin and stamped wherever one stands. The models are generic and mean no maker. What stands in workshops: build/gear.js.
//
// Which way a piece looks is given as a bearing: 0 along +t of the wing, 90 along -s, clockwise on the map (in the W wings: 0 north, 90 east).
import { Mesher, LAYER, FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM } from './mesher.js';
import { FOOT, GEAR } from './gear.js';

const BLACK = '#1b1d1f', WHITE = '#efeeea', CHROME = '#c9cccd', TAU = Math.PI * 2;
const made = new Map(), once = (key, make) => { if (!made.has(key)) { const M = new Mesher({ cap: 512 }); make(M.at(0, 0, 1, 0, 0)); made.set(key, M); } return made.get(key); };
/** Rounded rectangle on the map, w along x and d along y. */
const rounded = (w, d, r) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([x, y], q) => [0, 1, 2].map((k) => { const a = (q + k / 2) * Math.PI / 2; return [x * (w / 2 - r) + r * Math.cos(a), y * (d / 2 - r) + r * Math.sin(a)]; }));

const MAKE = {
  ...GEAR,
  /** Swivel chair with a back of mesh; who sits on it looks along +t. `chrome`: its foot is of steel; `rest`: with a rest for the head; `shell`, `mesh`: colours of the frame and of the back. */
  chair(M, { chrome = false, rest = false, shell = BLACK, mesh = '#26282a' }) {
    const at = () => M.at(0, 0, 1, 0, 0), foot = chrome ? [LAYER.BRUSHED, CHROME] : [LAYER.POWDER, BLACK], P = ([s, t, h]) => [s, -t, h]; // tubes and caps are written in map coordinates
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3, c = Math.cos(a), n = Math.sin(a); M.use(...foot); at().boxAt(c * 0.165, n * 0.165, 0.065, 0.1, 0.29, 0.038, -a, 0); M.use(LAYER.RUBBER, '#1a1b1c'); at().boxAt(c * 0.3, n * 0.3, 0, 0.062, 0.055, 0.04, 0.8 - a, BOTTOM); }
    M.use(...foot).cyl(0, 0, 0.08, 0.24, 0.032, 0.03, 10, { top: false }).use(LAYER.POWDER, BLACK).cyl(0, 0, 0.24, 0.42, 0.02, 0.02, 8, { top: false }); at().box(-0.13, 0.13, 0.4, 0.43, -0.12, 0.12, TOP);
    const seat = rounded(0.49, 0.47, 0.09); M.use(LAYER.FABRIC, '#1f2123').sweep(seat, [[-0.03, 0.425], [0, 0.445], [0, 0.475], [-0.035, 0.505]], { closed: true, smooth: true }).cap(rounded(0.42, 0.4, 0.06), [], 0.505);
    // the back: mesh in a frame, bent a little
    const N = 4, back = (k, side) => { const f = k / N; return [side * (0.235 - 0.03 * Math.abs(f - 0.45)), -0.21 - 0.055 * f - 0.035 * Math.sin(f * Math.PI), 0.56 + f * 0.46]; };
    M.use(LAYER.SIEVE, mesh); at(); for (let k = 0; k < N; k++) { const [a, b, c, d] = [back(k, -1), back(k, 1), back(k + 1, 1), back(k + 1, -1)].map(([s, t, h]) => [s, h, t]); M.quad(a, b, c, d).quad(b, a, d, c); }
    M.use(LAYER.POWDER, shell); for (const side of [-1, 1]) M.tube([0, 1, 2, 3, 4].map((k) => P(back(k, side))), 0.016, 5); for (const k of [0, N]) M.tube([-1, 1].map((side) => P(back(k, side))), 0.016, 5);
    M.tube([[0, -0.1, 0.415], [0, -0.27, 0.45], [0, -0.3, 0.72]].map(P), 0.022, 6);
    for (const side of [-1, 1]) { M.use(LAYER.POWDER, shell).tube([[side * 0.2, 0, 0.42], [side * 0.28, 0, 0.47], [side * 0.285, 0, 0.655]].map(P), 0.016, 5, { caps: false }); at().box(side * 0.285 - 0.028, side * 0.285 + 0.028, 0.65, 0.68, -0.13, 0.13, 0); }
    if (rest) { M.use(LAYER.FABRIC, mesh === '#26282a' ? '#1f2123' : mesh); at().box(-0.14, 0.14, 1.11, 1.24, -0.32, -0.27, 0); M.use(LAYER.POWDER, shell); at().box(-0.02, 0.02, 1.0, 1.12, -0.31, -0.295, TOP | BOTTOM); }
  },
  /** Laptop, open; who uses it looks along +t. */
  laptop(M, { tone = '#b9bcbd' }) { const l = [[-0.16, 0.015, 0.11], [0.16, 0.015, 0.11], [0.16, 0.225, 0.175], [-0.16, 0.225, 0.175]]; M.use(LAYER.POWDER, tone).box(-0.16, 0.16, 0, 0.015, -0.11, 0.11, BOTTOM).quad(...l).use(LAYER.PLASTER, '#24272a').quad([-0.145, 0.0186, 0.085], [0.145, 0.0186, 0.085], [0.145, 0.0186, -0.01], [-0.145, 0.0186, -0.01]).use(LAYER.GLOSS, '#10141a').quad(...[1, 0, 3, 2].map((i) => [l[i][0], l[i][1], l[i][2] - 0.004])); },
  /** Monitor on a table; its face looks along +t. `foot`: colour of what holds it, null for one on an arm. */
  monitor(M, { w = 0.61, high: h = 0.36, low = 0.13, foot = BLACK }) {
    M.use(LAYER.POWDER, BLACK).box(-w / 2, w / 2, low, low + h, -0.014, 0.012, 0).box(-w * 0.36, w * 0.36, low + 0.02, low + h * 0.72, -0.032, -0.014, FRONT); if (foot) M.use(LAYER.POWDER, foot).box(-0.034, 0.034, 0.01, low + h * 0.72, -0.07, -0.056, BOTTOM).box(-0.045, 0.045, low + h * 0.42, low + h * 0.68, -0.056, -0.032, FRONT | BACK).box(-0.12, 0.12, 0, 0.014, -0.15, 0.07, BOTTOM);
    M.use(LAYER.GLOSS, '#0b0d0f').rect(-w / 2 + 0.01, w / 2 - 0.01, low + 0.018, low + h - 0.01, 0.0155);
  },
  /** White cabinet with drawers, which open along +t, `high` metres high. `top`: colour of a slab on it. */
  drawers(M, { w = 0.4, d = 0.5, high: h = 0.6, n = 3, top = null, wheels = true, tone = WHITE }) {
    const z0 = wheels ? 0.05 : 0; M.use(LAYER.POWDER, tone).box(-w / 2, w / 2, z0, h, -d / 2, d / 2, wheels ? 0 : BOTTOM);
    if (wheels) { M.use(LAYER.RUBBER, '#222527'); for (const s of [-1, 1]) for (const t of [-1, 1]) M.box(s * (w / 2 - 0.05) - 0.015, s * (w / 2 - 0.05) + 0.015, 0, z0, t * (d / 2 - 0.05) - 0.022, t * (d / 2 - 0.05) + 0.022, TOP | BOTTOM); }
    M.use(LAYER.STUCCO, '#a9aaa7'); for (let i = 1; i < n; i++) M.rect(-w / 2, w / 2, z0 + ((h - z0) * i) / n - 0.002, z0 + ((h - z0) * i) / n + 0.002, d / 2 + 0.0036);
    M.use(LAYER.BRUSHED, '#a9acad'); for (let i = 0; i < n; i++) { const z = z0 + ((h - z0) * (i + 0.62)) / n; M.box(-0.05, 0.05, z - 0.008, z + 0.008, d / 2, d / 2 + 0.02, BACK); }
    if (top) M.use(LAYER.PLASTER, top).box(-w / 2 - 0.01, w / 2 + 0.01, h, h + 0.03, -d / 2 - 0.01, d / 2 + 0.02, 0);
  },
};

/** The pieces for the room R in the frame of the wing w, whose finished floor lies at F0; `rnd`: numbers 0..1 that say what lies on which desk. */
export function office(R, w, F0, rnd) {
  const { I, T, plan } = R, rad = (deg) => (deg * Math.PI) / 180, pick = (l) => l[Math.floor(rnd() * l.length)];
  /** Writer set to [s, t], h above the floor, its t along the bearing `deg`. */
  const frame = (M, s, t, h = 0, deg = 0) => { const [x, y] = w.pt(s, t), c = Math.cos(rad(deg)), n = Math.sin(rad(deg)); return M.at(x, y, w.ux * c + w.uy * n, w.uy * c - w.ux * n, F0 + h); };
  /** Where [u, v] of a piece at [s, t] with the bearing `deg` lies in the frame of the wing. */
  const of = (s, t, deg, u, v) => { const c = Math.cos(rad(deg)), n = Math.sin(rad(deg)); return [s + u * c - v * n, t + u * n + v * c]; };
  const kit = {
    frame, of, pick,
    put(kind, s, t, deg = 0, { h = 0, ...o } = {}) { frame(I, s, t, h, deg).stamp(once(kind + JSON.stringify(o), (M) => MAKE[kind](M, o))); return kit; },
    /** Everything of a list [piece, s, t, bearing, options]; what stands on the floor (no option h) keeps people off. `lit(s, t, bearing, height)` lights the screens whose option `on` is set. */
    stand(list, lit = null) {
      for (const [kind, s, t, deg = 0, { on = false, ...o } = {}] of list) { kit.put(kind, s, t, deg, o); if (on && lit) lit(s, t, deg, (o.h || 0) + (o.low ?? 0.13)); const f = !o.h && FOOT[kind]?.(o); if (f) plan.block([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => w.pt(...of(s, t, deg, x * f[0], y * f[1]))), 0, f[2]); }
      return kit;
    },
    /** What lies about on a desk whose middle is at [s, t], h above the floor, in front of somebody who looks along `deg`; `on`: how many of the screens are lit. */
    things(s, t, deg, h, { wide = 1.4, two = 0.45, lit = null, on = 0.16 } = {}) {
      const F = () => frame(I, s, t, h, deg), n = rnd() < two ? 2 : 1, x0 = n > 1 ? -0.33 : (rnd() - 0.5) * 0.3;
      for (let i = 0; i < n; i++) { const turn = n > 1 ? (i ? 12 : -12) : (rnd() - 0.5) * 16, p = of(s, t, deg, x0 + i * 0.66, 0.16); const low = pick([0.13, 0.17]); kit.put('monitor', ...p, deg + 180 + turn, { h, low }); if (lit && rnd() < on) lit(...p, deg + 180 + turn, h + low); }
      I.use(LAYER.POWDER, pick([BLACK, BLACK, '#d8d8d4'])); F().box(x0 - 0.2, x0 + 0.22, 0, 0.018, -0.2, -0.07, BOTTOM); F().box(x0 - 0.34, x0 - 0.28, 0, 0.032, -0.19, -0.09, BOTTOM);
      const side = x0 > 0 ? -1 : 1, e = wide / 2;
      if (rnd() < 0.7) { const m = 0.01 + 0.07 * rnd(); I.use(LAYER.PLASTER, pick(['#f1efe9', '#e9e4d6', '#cfd9e4', '#5b7fa8', '#b9503f'])); F().boxAt(side * (e - 0.2), -0.12, 0, m, 0.21, 0.29, rnd() - 0.5); }
      if (rnd() < 0.55) { const [x, y] = w.pt(...of(s, t, deg, -side * (e - 0.14 - 0.1 * rnd()), 0.05 - 0.2 * rnd())), tall = rnd() < 0.5; I.use(tall ? LAYER.GLOSS : LAYER.PLASTER, tall ? pick(['#8fb7c4', '#3f6f8f', '#6f9a4f', '#c9ced0']) : pick(['#efece4', '#3c6a86', '#c7573f', '#2c2f31', '#d9b04a'])).cyl(x, y, F0 + h, F0 + h + (tall ? 0.21 : 0.095), tall ? 0.033 : 0.041, tall ? 0.03 : 0.041, 9); }
      if (rnd() < 0.2) { I.use(LAYER.PLASTER, '#c29a66'); F().boxAt(side * (e - 0.22), 0.17, 0, 0.12 + 0.1 * rnd(), 0.28, 0.2, rnd() - 0.5); }
      return kit;
    },
    laptop(s, t, deg, h, tone = '#b9bcbd') { return kit.put('laptop', s, t, deg, { h, tone }); },
    /** Desks in two rows back to back from s0 to s1, their common edge at t: white boards on black frames, a chair at most of them. */
    rows(s0, s1, t, [wide, deep], { h = 0.74, chairs = true, lit = null } = {}) {
      const n = Math.max(1, Math.round((s1 - s0) / wide)), W = (s1 - s0) / n, F = () => frame(I, 0, 0, 0, 0), box = (a, b, c, d, y0, y1, skip = 0) => F().box(a, b, y0, y1, c, d, skip);
      for (let i = 0; i < n; i++) for (const g of [1, -1]) {
        const a = s0 + i * W, m = a + W / 2, v = t + g * deep * 0.5, look = g > 0 ? 180 : 0; I.use(LAYER.POWDER, '#eceae5'); box(a + 0.003, a + W - 0.003, Math.min(t + g * 0.004, t + g * deep), Math.max(t + g * 0.004, t + g * deep), h - 0.026, h);
        kit.things(m, v, look, h, { wide: W, lit }); const seat = rnd();
        if (chairs && seat < 0.94) kit.put('chair', m + (rnd() - 0.5) * 0.3, v + g * (0.5 + 0.22 * rnd()), look + (rnd() - 0.5) * 70, { rest: seat < 0.6 });
        if (rnd() < 0.75) kit.put('drawers', a + (g > 0 ? 0.3 : W - 0.3), v + g * 0.06, look + 180); else if (rnd() < 0.7) { I.use(LAYER.POWDER, '#24272a'); box(a + W - 0.35, a + W - 0.15, v - 0.2, v + 0.2, 0, 0.42, BOTTOM); }
      }
      I.use(LAYER.POWDER, BLACK); for (let i = 0; i <= n; i++) { const m = Math.min(s1 - 0.03, Math.max(s0 + 0.03, s0 + i * W)); for (const g of [-1, 1]) box(m - 0.025, m + 0.025, t + g * (deep - 0.05) - 0.025, t + g * (deep - 0.05) + 0.025, 0, h - 0.026, TOP | BOTTOM); box(m - 0.02, m + 0.02, t - deep + 0.07, t + deep - 0.07, h - 0.076, h - 0.027, TOP); }
      for (const g of [-1, 1]) box(s0 + 0.05, s1 - 0.05, t + g * (deep - 0.05) - 0.015, t + g * (deep - 0.05) + 0.015, h - 0.066, h - 0.028, TOP | LEFT | RIGHT); box(s0 + 0.05, s1 - 0.05, t - 0.09, t + 0.09, h - 0.19, h - 0.15, LEFT | RIGHT);
      plan.block([[s0, t - deep], [s1, t - deep], [s1, t + deep], [s0, t + deep]].map((p) => w.pt(...p)), 0, h); return kit;
    },
    T,
  };
  return kit;
}
