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
    M.use(LAYER.SIEVE, mesh); at(); for (let k = 0; k < N; k++) { const [a, b, c, d] = [back(k, -1), back(k, 1), back(k + 1, 1), back(k + 1, -1)].map(([s, t, h]) => [s, h, t]); const fine = [[-0.8, k * 0.5], [0.8, k * 0.5], [0.8, k * 0.5 + 0.5], [-0.8, k * 0.5 + 0.5]]; M.quad(a, b, c, d, fine).quad(b, a, d, c, [fine[1], fine[0], fine[3], fine[2]]); }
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
  /** Low shelf for a monitor: a dark board on a frame of wire. */
  riser(M, { tone = '#4b362b' }) { M.use(LAYER.VENEER, tone).box(-0.2, 0.2, 0.112, 0.124, -0.12, 0.12, 0).use(LAYER.POWDER, BLACK).box(-0.2, 0.2, 0.012, 0.02, -0.12, 0.12, 0); for (const s of [-0.194, 0.194]) for (const t of [-0.114, 0.114]) M.box(s - 0.006, s + 0.006, 0, 0.112, t - 0.006, t + 0.006, TOP | BOTTOM); },
  /** Case of a computer, its front towards +t. */
  tower(M, { high: h = 0.42 }) { M.use(LAYER.POWDER, '#212426').box(-0.1, 0.1, 0, h, -0.21, 0.21, BOTTOM).use(LAYER.SIEVE, '#2d3134').rect(-0.085, 0.085, 0.04, h - 0.07, 0.2136).use(LAYER.STUCCO, '#8a9094').rect(-0.03, 0.03, h - 0.045, h - 0.035, 0.2136); },
  /** Pot with a tuft of leaves. */
  sprig(M, { tone = '#4f7340' }) {
    M.use(LAYER.PLASTER, '#e4e1d8').cyl(0, 0, 0, 0.075, 0.036, 0.046, 10, { top: false }).use(LAYER.STUCCO, '#4a3d31').cyl(0, 0, 0.06, 0.066, 0.043, 0.043, 10).use(LAYER.PLASTER, tone).at(0, 0, 1, 0, 0);
    for (let i = 0; i < 11; i++) { const a = i * 2.4, l = 0.05 + 0.007 * (i % 5), z = 0.13 + 0.013 * (i % 4), c = Math.cos(a), n = Math.sin(a), q = [[0.008 * n, 0.066, -0.008 * c], [c * l * 0.6 + 0.02 * n, z, n * l * 0.6 - 0.02 * c], [c * l * 1.25, z + 0.005, n * l * 1.25], [c * l * 0.6 - 0.02 * n, z, n * l * 0.6 + 0.02 * c]]; M.quad(...q).quad(...[...q].reverse()); }
  },
  /** Jacket hung over the back of a chair; goes with the chair at the same place and bearing. */
  coat(M, { tone = '#23272d' }) {
    const line = [[-0.335, 0.5], [-0.345, 0.72], [-0.33, 0.93], [-0.3, 1.045], [-0.262, 1.05], [-0.232, 0.98], [-0.215, 0.84], [-0.205, 0.7]], half = [0.2, 0.235, 0.26, 0.25, 0.24, 0.235, 0.21, 0.17], n = line.length - 1;
    M.use(LAYER.FABRIC, tone).grid(12, n, (u, v) => { const k = Math.round(v * n), x = (u * 2 - 1) * half[k], [t, h] = line[k], fold = 0.012 * Math.sin(u * 17 + k * 0.7) * (k > 2 && k < 5 ? 0.2 : 1); return [x, -(t + (k < 4 ? -1 : 1) * (0.012 + fold) + 0.05 * Math.abs(u * 2 - 1) ** 3 * (k < 4 ? 1 : -0.4)), h - 0.05 * Math.abs(u * 2 - 1) ** 2]; });
  },
  /** Bag of cloth that hangs from the back of a chair. */
  tote(M, { tone = '#d8d2c2' }) {
    M.use(LAYER.FABRIC, tone).grid(16, 6, (u, v) => { const a = u * TAU, z = [0.5, 0.505, 0.56, 0.66, 0.76, 0.84, 0.845][Math.round(v * 6)], k = [0.02, 0.8, 1, 1.02, 0.94, 0.86, 0.8][Math.round(v * 6)]; return [k * 0.17 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6, 0.385 - k * 0.055 * Math.sin(a) + 0.006 * Math.sin(3 * a + v * 9), z]; });
    for (const y of [0.355, 0.405]) M.tube([[-0.08, y, 0.84], [-0.07, y - 0.03, 0.98], [0, 0.33, 1.05], [0.07, y - 0.03, 0.98], [0.08, y, 0.84]], 0.008, 4, { caps: false });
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
    /** What lies about on a desk whose middle is at [s, t], h above the floor, in front of somebody who looks along `deg`; `on`: how many of the screens are lit; `clear`: places [s, t] where something else stands, so that no monitor is put there. On a narrow desk two monitors are smaller and stand closer. */
    things(s, t, deg, h, { wide = 1.4, two = 0.45, lit = null, on = 0.09, clear = [] } = {}) {
      const F = () => frame(I, s, t, h, deg), n = rnd() < two ? 2 : 1, half = Math.min(0.33, wide / 4), w1 = n > 1 ? Math.min(0.61, (wide - 0.02) / 1.956) : 0.61, x0 = n > 1 ? -half : (rnd() - 0.5) * 0.3, k0 = Math.max(x0, 0.36 - wide / 2), side = x0 > 0 ? -1 : 1, e = wide / 2, some = (p) => rnd() < p, spot = (u, v) => w.pt(...of(s, t, deg, u, v));
      const slab = (tone, u, v, z, a, b, k, turn, layer = LAYER.PLASTER) => { I.use(layer, tone); F().boxAt(u, v, z, z + k, a, b, turn, z > 0 ? 0 : BOTTOM); };
      for (let i = 0; i < n; i++) { // monitors, some of them on a shelf
        const turn = n > 1 ? (i ? 12 : -12) : (rnd() - 0.5) * 16, p = of(s, t, deg, x0 + i * 2 * half, 0.16), taken = clear.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.46), up = some(0.18) && !taken ? 0.124 : 0, low = pick([0.1, 0.13, 0.17]); if (up) { kit.put('riser', ...p, deg + 180 + turn, { h, tone: pick(['#4b362b', '#2a2c2e', '#c8c2b4']) }); if (some(0.6)) slab(pick(['#2f5597', '#e9e4d6', '#8c3b33']), x0 + i * 2 * half, 0.16, 0.02, 0.24, 0.17, 0.02 + 0.05 * rnd(), rnd() * 0.3); }
        const bright = lit && some(on); if (taken) continue;
        kit.put('monitor', ...p, deg + 180 + turn, { h: h + up, low, w: w1 }); if (bright) lit(...p, deg + 180 + turn, h + up + low, w1 / 2 - 0.013);
      }
      I.use(LAYER.POWDER, pick([BLACK, BLACK, '#d8d8d4'])); F().box(k0 - 0.2, k0 + 0.22, 0, 0.018, -0.2, -0.07, BOTTOM); F().box(k0 - 0.34, k0 - 0.28, 0, 0.032, -0.19, -0.09, BOTTOM);
      if (some(0.72)) { // books and papers, one on the other
        const u = side * (e - 0.2 - 0.04 * rnd()), v = -0.14 + 0.08 * rnd(), k = 1 + Math.floor(rnd() * 5); let z = 0; for (let i = 0; i < k; i++) { const m = 0.006 + 0.026 * rnd() ** 2; slab(pick(['#f1efe9', '#eeebe2', '#e9e4d6', '#cfd9e4', '#5b7fa8', '#24344f', '#b9503f', '#d9b86a', '#7d9a86']), u + 0.02 * rnd(), v + 0.02 * rnd(), z, 0.21 - 0.03 * rnd(), 0.29 - 0.04 * rnd(), m, (rnd() - 0.5) * 0.5); z += m; }
      }
      const tower = some(0.12), carton = some(0.1); // a computer, a box: where they stand there is no room for a mug
      for (const [p, u, v] of [[tower ? 0 : 0.62, -side * (e - 0.14 - 0.1 * rnd()), 0.05 - 0.2 * rnd()], [carton ? 0 : 0.4, side * (e - 0.1 - 0.12 * rnd()), 0.18 + 0.08 * rnd()]]) if (some(p)) { // mugs, bottles, a jar
        const [x, y] = spot(u, Math.abs(u - k0 - 0.01) < 0.27 || Math.abs(u - k0 + 0.31) < 0.1 ? Math.max(v, -0.02) : v), kind = rnd(), z = F0 + h, tube = (tone, z0, z1, a, b = a, layer = LAYER.GLOSS) => I.use(layer, tone).cyl(x, y, z + z0, z + z1, a, b, 10);
        if (kind < 0.36) tube(pick(['#efece4', '#3c6a86', '#c7573f', '#2c2f31', '#d9b04a', '#d79aa6']), 0, 0.095, 0.041, 0.041, LAYER.PLASTER); else if (kind < 0.7) { tube(pick(['#a9c3cb', '#8fb7c4', '#c9d3d4']), 0, 0.17, 0.032); tube(pick(['#e8e8e4', '#3f78ad']), 0.17, 0.205, 0.015); } else if (kind < 0.9) { tube(pick(['#3f6f8f', '#6f8f5f', '#d3cdbd', '#2b2e30']), 0, 0.2, 0.036, 0.034, LAYER.POWDER); tube('#c9cccd', 0.2, 0.225, 0.03, 0.028, LAYER.BRUSHED); } else { tube('#e4ddcb', 0, 0.07, 0.07, 0.068, LAYER.PLASTER); tube('#b9a98a', 0.07, 0.19, 0.062, 0.058); tube('#e4ddcb', 0.19, 0.215, 0.05, 0.03, LAYER.PLASTER); }
      }
      if (tower) kit.put('tower', ...of(s, t, deg, -side * (e - 0.13), 0.1), deg + 180, { h }); else if (some(0.14)) slab(pick(['#cfe0dc', '#ead9d3', '#dfe3ea', '#e8dfb8']), -side * (e - 0.17), 0.2, 0, 0.23, 0.12, 0.085, rnd() - 0.5);
      if (carton) slab(pick(['#b48a5e', '#d98a54', '#dcd6c6']), side * (e - 0.2), 0.2, 0, 0.18 + 0.06 * rnd(), 0.14, 0.08 + 0.08 * rnd(), rnd() - 0.5);
      if (some(0.14)) kit.put('sprig', ...of(s, t, deg, -side * (e - 0.32), 0.27), 360 * rnd(), { h, tone: pick(['#4f7340', '#66854a', '#3f6440']) });
      if (some(0.1)) for (let i = 0, m = 3 + Math.floor(3 * rnd()); i < m; i++) { const [x, y] = spot(side * (e - 0.12 - i * 0.055), 0.31), z = F0 + h, tone = pick(['#c8483a', '#e0b13c', '#7fae5a', '#d58fa0', '#5c86b5', '#ece7da']); I.use(LAYER.PLASTER, tone).cyl(x, y, z, z + 0.022, 0.014, 0.02, 7, { top: false }).cyl(x, y, z + 0.022, z + 0.045, 0.02, 0.01, 7); } // small figures in a row
      if (some(0.22)) { const u = x0 + 0.33, g = [[u, 0.02], [u + 0.09, 0.09], [u - 0.02, 0.2], [u + 0.12, 0.27]].map(([a, b]) => [...spot(a, b), F0 + h + 0.006]); slab('#e6e6e2', u, -0.01, 0, 0.17, 0.05, 0.034, 0.4 * (rnd() - 0.5), LAYER.POWDER); I.use(LAYER.PLASTER, pick(['#1d1f21', '#dcdad2'])).tube(g, 0.0045, 4, { caps: false }); } // sockets, a cable
      return kit;
    },
    laptop(s, t, deg, h, tone = '#b9bcbd') { return kit.put('laptop', s, t, deg, { h, tone }); },
    /** Desks in two rows back to back from u0 to u1, their common edge at v: white boards on black frames, a chair at most of them. They run along s, or along t with `turn`; `seats`: the sides with chairs, 1 where v grows; `left`: the drawers stand to the left of who sits there, not to the right (true, or the one side where they do); `chairs`: places [s, t] where chairs of their own stand, so that none is put there; `clear`: see things(). */
    rows(u0, u1, v0, [wide, deep], { h = 0.74, seats = [1, -1], lit = null, turn = false, two = 0.75, left = false, chairs = [], clear = [] } = {}) {
      const n = Math.max(1, Math.round((u1 - u0) / wide)), W = (u1 - u0) / n, F = () => frame(I, 0, 0, 0, 0), at = (u, v) => (turn ? [v, u] : [u, v]), other = (k) => (k & (TOP | BOTTOM)) | (k & (LEFT | RIGHT) ? FRONT | BACK : 0);
      const box = (a, b, c, d, y0, y1, skip = 0) => (turn ? F().box(c, d, y0, y1, a, b, other(skip)) : F().box(a, b, y0, y1, c, d, skip));
      for (let i = 0; i < n; i++) for (const g of [1, -1]) {
        const a = u0 + i * W, m = a + W / 2, v = v0 + g * deep * 0.5, look = turn ? (g > 0 ? 90 : 270) : g > 0 ? 180 : 0, used = seats.includes(g), turned = left === true || left === g; I.use(LAYER.POWDER, '#eceae5'); box(a + 0.003, a + W - 0.003, Math.min(v0 + g * 0.004, v0 + g * deep), Math.max(v0 + g * 0.004, v0 + g * deep), h - 0.026, h);
        if (used) kit.things(...at(m, v), look, h, { wide: W, lit, two, clear }); const seat = rnd();
        const p = at(m + g * (turned ? -1 : 1) * (0.06 + 0.16 * rnd()), v + g * (deep / 2 + 0.18 + 0.22 * rnd())), aim = look + (rnd() - 0.5) * 66, k = rnd(); /* beside the drawers, not in them */ if (used && seat < 0.94 && !chairs.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.75)) { kit.put('chair', ...p, aim, { rest: seat < 0.6 }); if (k < 0.2) kit.put('coat', ...p, aim, { tone: ['#23272d', '#1f2a3c', '#4a4f55', '#6d6a5f'][Math.floor(k * 20)] }); else if (k < 0.27) kit.put('tote', ...p, aim, { tone: k < 0.24 ? '#d8d2c2' : '#2b2f33' }); }
        if (!used) { if (rnd() < 0.7) { I.use(LAYER.PLASTER, pick(['#b48a5e', '#e6e3da', '#5b6f86'])); box(m - 0.18, m + 0.16, v - 0.13, v + 0.12, h, h + 0.14 + 0.16 * rnd(), BOTTOM); } } else { const e = g > 0 !== turned ? a + 0.3 : a + W - 0.3, c = a + W - (e - a), k = rnd(); if (k < 0.75) kit.put('drawers', ...at(e, v + g * (deep / 2 - 0.29)), look + 180, { high: Math.min(0.6, h - 0.13) }); if (left === true ? rnd() < 0.55 : k > 0.75 && k < 0.92) { I.use(LAYER.POWDER, '#24272a'); box(c - 0.1, c + 0.1, v - 0.2, v + 0.2, 0, 0.42, BOTTOM); } }
      }
      I.use(LAYER.POWDER, BLACK); for (let i = 0; i <= n; i++) { const m = Math.min(u1 - 0.03, Math.max(u0 + 0.03, u0 + i * W)); for (const g of [-1, 1]) box(m - 0.025, m + 0.025, v0 + g * (deep - 0.05) - 0.025, v0 + g * (deep - 0.05) + 0.025, 0, h - 0.026, TOP | BOTTOM); box(m - 0.02, m + 0.02, v0 - deep + 0.07, v0 + deep - 0.07, h - 0.076, h - 0.027, TOP); }
      for (const g of [-1, 1]) box(u0 + 0.05, u1 - 0.05, v0 + g * (deep - 0.05) - 0.015, v0 + g * (deep - 0.05) + 0.015, h - 0.066, h - 0.028, TOP | LEFT | RIGHT); box(u0 + 0.05, u1 - 0.05, v0 - 0.09, v0 + 0.09, h - 0.19, h - 0.15, LEFT | RIGHT);
      plan.block([[u0, v0 - deep], [u1, v0 - deep], [u1, v0 + deep], [u0, v0 + deep]].map((p) => w.pt(...at(...p))), 0, h); return kit;
    },
    T,
  };
  return kit;
}
