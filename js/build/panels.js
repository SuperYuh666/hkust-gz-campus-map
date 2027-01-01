// Kit for the corridors past the laboratories of W1 and W2 (campus/corridor.js, campus/labs.js): walls of glossy white panels with fine joints, sheets of glass in black frames that
// stand out of them a little, recesses with doors in white architraves, and what hangs on such walls: screens, black tablets with their readers, signs of the way out, bells over red
// buttons, hidden hydrants. A wall is a line with the corridor on its right; places along it are given in a coordinate of the plan, not by their distance. In W2 (`boxed`) the glass
// stands out as a box with dark sides and hardly any frame in front, the screens are let into its middle pane, and the panels turn into the recesses without an architrave.
import { LAYER, FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM, alarm, band, beside, face, glassLeaf, letters, lettersWide, rnd } from './indoor.js';
import { exitSign, line } from './pictures.js';

export const PANEL = { slabs: [107, 109, 110], white: '#eceded', pale: '#c4c2be', ink: '#1b1e20', skirt: '#484b4d', edge: '#54585b', old: '#aeb2b3', glass: '#e7eeed', seam: '#b7bab8', joint: '#54585a', bronze: '#b29c85', blue: '#0936d6', ribbon: '#155a9c' };
export const FOOT = 0.09; // height of the skirting
const { white: WHITE, pale: PALE, ink: INK, skirt: SKIRT, edge: EDGE, old: OLD, seam: SEAM, ribbon: RIBBON } = PANEL;

/**
 * `sides`: name → { a, b, d }: the wall from a to b, and how far along it the place s lies. What is printed and what shines goes into the two sheets of pictures and the lists of cards given.
 * `old`: from this place on the walls are plastered, with another skirting. `boxed`: the look of W2; `lamp`: colour of the lines of light; `ground`: that of the floor in the recesses.
 */
export function panelled(R, { floor: F0, ceiling: Z1, sides: SIDE, prints, lights, printed, shining, old: OLDER = Infinity, boxed = false, lamp = '#fff8ec', ground = PALE }) {
  const { I, top, plan, w } = R, P = (s, t) => w.pt(s, t), box = (M, s0, s1, t0, t1, z0, z1, skip = 0) => M.at(w.x0, w.y0, w.ux, w.uy, 0).box(s0, s1, z0, z1, t0, t1, skip), FR = 0.06, DEEP = 0.085, at = (M) => M.at(w.x0, w.y0, w.ux, w.uy, 0), rect = (s0, s1, t0, t1) => [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map((q) => P(...q)), dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const span = (k, s0, s1) => [SIDE[k].d(s0), SIDE[k].d(s1)].sort((a, b) => a - b), sub = (k, s0, s1, off = 0) => { const { a, b } = SIDE[k], [p, q] = span(k, s0, s1); return [beside(a, b, p, off), beside(a, b, q, off), q - p]; };
  const lay = (k, M, s0, s1, z0, z1, off = 0) => { const [p, q] = span(k, s0, s1); face(M, SIDE[k].a, SIDE[k].b).rect(p, q, z0, z1, off); };
  const bar = (k, M, s0, s1, z0, z1, o0, o1, skip = BACK) => { const [p, q] = span(k, s0, s1); face(M, SIDE[k].a, SIDE[k].b).box(p, q, z0, z1, o0, o1, skip); };
  const stop = (k, s0, s1, z1 = Z1) => { const [a, b] = sub(k, s0, s1); plan.block([[a, b], 0.03], 0, z1); };
  const card = (list, k, s0, s1, z0, z1, off, field) => { const [a, b] = sub(k, s0, s1, off); list.push([a, b, z0, z1, field]); };
  /** Raised letters spread over a width of a wall, with their middle at s. */
  const spread = (k, text, s, W, z, size, tone, opt) => { const { a, b, d } = SIDE[k], l = dist(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [...text].filter((c) => c !== ' ').length - 1, own = lettersWide(text, 1, 0) * (opt.wide ?? 1), tall = Math.min(size, W / (own + 0.08 * n)), gap = (W / tall - own) / n; letters(I, text, (x) => [...beside(a, b, x), ...u], d(s) - W / 2, z, tall, { depth: 0.014, glow: false, tone, gap, ...opt }); };
  const EXIT = [false, true].map((turn) => lights.add(170, 78, (g, x, y) => exitSign(g, x, y, turn, '#4a504d', '#6df0a3')));

  const kit = {
    span, sub, lay, bar, stop, card, EXIT, FR,
    /** The two sides of what stands now that have no post, because a portal or a wall takes its place; screens let into the glass [wall, s0, s1, z0, z1]. */
    open: [0, 0], cuts: [],
    /** How far glass stands out of the wall in W2 (its sheets 7 mm less), and how high its dark foot is. */
    deep: DEEP, kick: boxed ? 0.135 : 0.16,
    /** Sign of the way out low on a wall; `turned`: its arrow points to the right. */
    exit(k, s, z, turned = 0) { bar(k, I.use(LAYER.POWDER, '#8c918f'), s - 0.18, s + 0.18, z, z + 0.17, 0, 0.012); card(shining, k, s - 0.165, s + 0.165, z + 0.012, z + 0.158, 0.0165, EXIT[+turned]); },
    /** Sign of the way out hanging from the ceiling across the corridor; `floor`: a flatter one with the number of the storey, whose arrow points north, to the yard; `turned`: the arrow of the plain one points north. */
    hang(s, t, z, floor = 0, turned = 0) {
      const [w2, h, uv] = floor ? [0.17, 0.12, (kit.storey ||= [1, -1].map((m) => lights.add(170, 60, (g, x, y) => { g.fillStyle = '#555b58'; g.fillRect(0, 0, x, y); const c = x / 2 + m * 52; line(g, '1F', x / 2 + m * 8, y * 0.52, 44, '#74f3a4', { align: 'center' }); g.strokeStyle = '#74f3a4'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(c - m * 19, y / 2); g.lineTo(c + m * 17, y / 2); g.moveTo(c + m * 4, y * 0.28); g.lineTo(c + m * 18, y / 2); g.lineTo(c + m * 4, y * 0.72); g.stroke(); })))] : turned ? [0.172, 0.122, [EXIT[1], EXIT[0]]] : [0.19, 0.17, EXIT];
      box(I.use(LAYER.POWDER, floor ? '#4b504e' : '#8c918f'), s - 0.014, s + 0.014, t - w2, t + w2, z, z + h); shining.push([P(s - 0.018, t - w2 + 0.015), P(s - 0.018, t + w2 - 0.015), z + 0.012, z + h - 0.012, uv[0]], [P(s + 0.018, t + w2 - 0.015), P(s + 0.018, t - w2 + 0.015), z + 0.012, z + h - 0.012, uv[1]]); for (const d of turned ? [-0.155, 0.155] : [-0.13, 0.13]) top.use(LAYER.BRUSHED, '#c5c8c8').tube([[...P(s, t + d), z + h], [...P(s, t + d), Z1]], 0.007, 5, { caps: false });
    },
    /** Skirting of the plastered part: a grey board that begins 5 cm above the floor; below it the coating of the floor comes up the wall. */
    foot(a, b) { band(I.use(LAYER.POWDER, OLD), [a, b], 0, 0.016, F0 + 0.05, F0 + 0.2); band(I.use(LAYER.EPOXY, PALE), [a, b], 0, 0.007, F0, F0 + 0.05); },
    /** Plain wall: glossy panels with fine joints over a black skirting; from `old` on plaster over a grey one. */
    plain(k, s0, s1, holes = []) {
      for (const [p, q, old] of [[s0, Math.min(s1, OLDER), 0], [Math.max(s0, OLDER), s1, 1]]) {
        if (!(q - p >= 0.01)) continue; const [a, b, l] = sub(k, p, q), o = holes.filter((h) => h[0] >= p && h[1] <= q).map(([u, v, z0, z1]) => { const m = span(k, u, v), n = span(k, p, q)[0]; return [m[0] - n, m[1] - n, z0, z1]; });
        R.wall(I.use(old ? LAYER.PLASTER : LAYER.POWDER, WHITE), a, b, F0, Z1, o, 0.14); if (o.length) plan.block([[a, b], 0.02], 0, Z1);
        if (old) { kit.foot(a, b); continue; }
        band(I.use(LAYER.POWDER, SKIRT), [a, b], 0, 0.013, F0, F0 + FOOT); face(I.use(LAYER.STUCCO, SEAM), a, b); for (let x = 1.2; x < l - 0.35; x += 1.2) if (!o.some((h) => x > h[0] - 0.02 && x < h[1] + 0.02)) I.rect(x - 0.002, x + 0.002, F0 + FOOT, Z1, 0.0036);
        for (const [u, v] of [[0, o[0]?.[0] ?? l], ...o.map((h, i) => [h[1], o[i + 1]?.[0] ?? l])]) I.rect(u, v, 0.858, 0.862, 0.0038);
      }
    },
    /** Black frame from the floor to the ceiling, standing out of the wall a little. */
    frame(k, s0, s1, out = 0.05) {
      const { open, deep } = kit; if (boxed) { const e = 0.025; I.use(LAYER.POWDER, EDGE); if (!open[0]) bar(k, I, s0, s0 + e, F0, Z1, 0, deep, BACK | TOP | BOTTOM); if (!open[1]) bar(k, I, s1 - e, s1, F0, Z1, 0, deep, BACK | TOP | BOTTOM); bar(k, I, s0 + (open[0] ? 0 : e), s1 - (open[1] ? 0 : e), Z1 - 0.01 - e, Z1, 0, deep - 0.003, BACK | LEFT | RIGHT | TOP); return; }
      I.use(LAYER.POWDER, INK); if (!open[0]) bar(k, I, s0, s0 + FR, F0, Z1 - 0.01, 0, out, BACK | TOP | BOTTOM); if (!open[1]) bar(k, I, s1 - FR, s1, F0, Z1 - 0.01, 0, out, BACK | TOP | BOTTOM); bar(k, I, s0 + (open[0] ? 0 : FR), s1 - (open[1] ? 0 : FR), Z1 - FR - 0.01, Z1 - 0.01, 0, out - 0.004, BACK | LEFT | RIGHT | TOP);
    },
    /** What fills such a frame over its black foot. */
    pane(k, s0, s1, tone, out = 0.014) {
      const { open, deep, kick } = kit; if (boxed) {
        const e = 0.025, p = s0 + (open[0] ? 0 : e), q = s1 - (open[1] ? 0 : e), z0 = F0 + kick, sheet = deep - 0.007, z1 = Z1 - 0.01 - e, holes = kit.cuts.filter((c) => c[0] === k && c[1] > p && c[2] < q).sort((c, d) => c[1] - d[1]); let u = p; I.use(LAYER.GLOSS, tone);
        for (const [, a, b, g, h] of holes) { lay(k, I, u, a, z0, z1, sheet); lay(k, I, a, b, z0, g, sheet); lay(k, I, a, b, h, z1, sheet); u = b; } lay(k, I, u, q, z0, z1, sheet); bar(k, I.use(LAYER.POWDER, EDGE), p, q, F0, z0, 0, deep - 0.003, BACK | LEFT | RIGHT | BOTTOM); const [a, b] = sub(k, s0, s1, deep / 2); plan.block([[a, b], Math.max(0.02, deep / 2)], 0, Z1); return;
      }
      const p = s0 + (open[0] ? 0 : FR), q = s1 - (open[1] ? 0 : FR); lay(k, I.use(LAYER.GLOSS, tone), p, q, F0 + kick, Z1 - FR - 0.01, out); I.use(LAYER.POWDER, INK); bar(k, I, p, q, F0, F0 + kick, 0, 0.046, BACK | LEFT | RIGHT | BOTTOM); stop(k, s0, s1);
    },
    /** Sheets of white glass in a black frame; where a screen is let in, its pane is as wide as it. */
    glass(k, s0, s1) { kit.frame(k, s0, s1); kit.pane(k, s0, s1, PANEL.glass); const c = kit.cuts.find((q) => q[0] === k && q[1] > s0 && q[2] < s1), n = Math.max(1, Math.round((s1 - s0) / 1.35)), joints = c ? [c[1] - 0.002, c[2] + 0.002] : Array.from({ length: n - 1 }, (_, i) => s0 + ((s1 - s0) * (i + 1)) / n); I.use(LAYER.STUCCO, '#9da5a3'); for (const s of joints) lay(k, I, s - 0.002, s + 0.002, F0 + kit.kick, Z1 - FR - 0.01, boxed ? kit.deep - 0.0034 : 0.018); },
    /** Such a sheet in blue with the name of the office behind it, under that `office`, which shines in W2, a rail, and what the name stands for in small letters. */
    blue(k, s0, s1, name, office, zh, en, tone = PANEL.blue, wide = 0.67) {
      const o = boxed ? kit.deep - 0.007 : 0.02; kit.frame(k, s0, s1); kit.pane(k, s0, s1, tone, 0.02); const m = (s0 + s1) / 2 + (boxed ? 0 : 0.03), white = '#f0f1ef', side = { off: o + 0.002, side: '#dfe2e4' };
      spread(k, name, m, boxed ? 0.73 : 0.655, boxed ? 1.783 : 1.777, boxed ? 0.145 : 0.139, white, { ...side, wide: boxed ? 1.62 : 1 }); if (office) spread(k, office, m, wide, 1.674, 0.057, white, { ...side, glow: boxed }); bar(k, I.use(LAYER.POWDER, white), m - 0.37, m + 0.37, 1.632, 1.669, o, o + 0.03);
      if (zh) card(printed, k, m - 0.34, m + 0.34, 1.532, 1.63, o + 0.0045, prints.add(476, 68, (g, x, y) => { const n = zh.length, w1 = (x - 6) / (n * 1.63 - 0.63); [...zh].forEach((c, q) => line(g, c, 3 + w1 * (0.5 + q * 1.63), y * 0.27, w1, '#f4f6f6', { align: 'center' })); line(g, en, x / 2, y * 0.78, 23, '#f4f6f6', { align: 'center', wide: x - 6 }); }));
    },
    /** Recess for a door: its sides, its head and the wall over it; gives the line of its back. */
    niche(k, s0, s1, D, z1, layer, tone) { const [a, b, l] = sub(k, s0, s1), [c, e] = sub(k, s0, s1, -D); R.wall(I.use(layer, tone), a, b, F0, Z1, [[0, l, F0, z1]], D); I.use(LAYER.EPOXY, ground).cap([a, b, e, c], [], F0); face(I.use(layer, tone), c, e).rect(0, l, F0, z1); plan.block([[c, e], 0.04], 0, z1); return [c, e, l]; },
    /** Recess for a door in a white architrave of two steps, which goes up to just below the ceiling, or to `head`: line of its back, its middle, half the width of the door. `bare`: sides without the architrave, where glass stands. */
    setBack(k, s0, s1, D = 0.4, { head = Z1 - 0.07, bare = [0, 0] } = {}) {
      if (boxed) { // the panels turn into it as deep as the glass stands out, with their skirting; behind them the casing stands 2 cm further in
        const e = DEEP, f = 0.018, [a, b, l] = sub(k, s0, s1), q = (x, n) => beside(a, b, x, -n), z1 = head - 0.1, [u, v] = SIDE[k].d(s1) < SIDE[k].d(s0) ? [bare[1], bare[0]] : bare, line = [q(f, D), q(l - f, D)], M = () => I.use(LAYER.POWDER, WHITE);
        R.wall(M(), a, b, F0, Z1, [[0, l, F0, z1]], e); R.wall(M(), q(0, e), q(l, e), F0, z1, [[f, l - f, F0, z1 - f]], D - e); face(I.use(LAYER.POWDER, '#e6e7e4'), ...line).rect(0, l - 2 * f, F0, z1 - f); I.use(LAYER.EPOXY, ground).cap([a, b, q(l, D), q(0, D)], [], F0); plan.block([line, 0.04], 0, z1);
        for (const [glass, ...way] of [[u, a, q(0, e), q(f, e), q(f, 0.185)], [v, q(l - f, 0.185), q(l - f, e), q(l, e), b]]) if (glass) band(I.use(LAYER.POWDER, EDGE), way, 0, 0.004, F0, z1 - f); else band(I.use(LAYER.POWDER, SKIRT), way[0] === a ? way.slice(0, 2) : way.slice(2), 0, 0.013, F0, F0 + FOOT);
        return [...line, l / 2 - f, l / 2 - f, z1 - f];
      }
      const W = 0.1, z1 = head - W, [u, v] = bare.map((x) => (x ? 0 : W)), [a, b, l] = kit.niche(k, s0 + u, s1 - v, D, z1, LAYER.PLASTER, WHITE); if (u) stop(k, s0, s0 + W); if (v) stop(k, s1 - W, s1); for (const s of [u && s0, v && s1 - W]) if (s) lay(k, I.use(LAYER.POWDER, WHITE), s, s + W, head - 0.01, Z1);
      I.use(LAYER.POWDER, '#e9eae7'); for (const [p, q, o] of [[0, 0.055, 0.035], [0.055, W, 0.02]]) { if (u) bar(k, I, s0 + p, s0 + q, F0, head - p, 0, o, BACK | BOTTOM); if (v) bar(k, I, s1 - q, s1 - p, F0, head - p, 0, o, BACK | BOTTOM); bar(k, I, s0 + (u && q), s1 - (v && q), head - q, head - p, 0, o, BACK | LEFT | RIGHT); }
      return [a, b, l / 2, Math.min(0.85, l / 2 - 0.02), z1];
    },
    /**
     * White leaves that fill the back of a recess from a to b up to z1, flush, with dark joints round them. `high`: they are not as high as it, a panel stands over them; `pane`: colour of what
     * is seen through the narrow pane in each; `kick`: a plate of steel over their foot; `lever`: 0, or which leaf has one, -1 or 1, 2 for both; of a single leaf: on which side.
     */
    leaves(a, b, z1, n, { high = 0, pane = null, kick = false, lever = 2, tone = '#e9eae8', line = '#3a4044' } = {}) {
      const l = dist(a, b), m = l / 2, h = high ? F0 + high : z1, F = (layer, c) => face(I.use(layer, c), a, b), g = 0.003; F(LAYER.POWDER, tone).rect(0, l, F0, z1, 0.004); F(LAYER.STUCCO, line); for (const [p, q, z, y] of [[0, 2 * g, F0, h], [l - 2 * g, l, F0, h], [0, l, h - 2 * g, h], [0, l, F0, F0 + 0.012], ...(n > 1 ? [[m - g, m + g, F0, h]] : [])]) I.rect(p, q, z, y, 0.008);
      for (const e of n > 1 ? [-1, 1] : [lever || 1]) {
        const x = n > 1 ? m + e * 0.055 : e < 0 ? 0.09 : l - 0.09, in2 = n > 1 ? e : -e, [p, q] = n > 1 ? (e < 0 ? [0.012, m - 0.006] : [m + 0.006, l - 0.012]) : [0.012, l - 0.012]; if (kick) F(LAYER.BRUSHED, '#d6d7d5').rect(p, q, F0 + 0.014, F0 + 0.29, 0.012);
        if (pane) { const c = n > 1 ? m + e * 0.325 : m + 0.1; F(LAYER.STUCCO, '#8b8479').rect(c - 0.09, c + 0.09, F0 + 0.4, F0 + 1.69, 0.008); F(LAYER.GLOSS, pane).rect(c - 0.082, c + 0.082, F0 + 0.41, F0 + 1.68, 0.012); }
        if (lever === 2 || lever === e) F(LAYER.BRUSHED, '#7f8281').box(x - 0.024, x + 0.024, F0 + 0.83, F0 + 1, 0.004, 0.014, BACK).box(...(in2 < 0 ? [x - 0.13, x + 0.012] : [x - 0.012, x + 0.13]), F0 + 0.935, F0 + 0.955, 0.04, 0.058).box(x - 0.01, x + 0.01, F0 + 0.935, F0 + 0.955, 0.014, 0.042, BACK | FRONT);
      }
    },
    /** A sheet of paper and a yellow label on a door. */
    notice(a, b, x) { const uv = (kit.sheet ||= prints.add(90, 170, (g, w2, h) => { g.clearRect(0, 0, w2, h); g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w2, h * 0.66); g.fillStyle = '#9da3a6'; for (let i = 0; i < 6; i++) g.fillRect(10, 14 + i * 16, (w2 - 20) * (i % 3 === 2 ? 0.55 : 1), 4); g.fillStyle = '#e8b81f'; g.fillRect(6, h * 0.72, w2 - 12, h * 0.28); g.fillStyle = '#1d1f20'; g.fillRect(6, h * 0.86, w2 - 12, h * 0.14); })); printed.push([beside(a, b, x - 0.09, 0.018), beside(a, b, x + 0.09, 0.018), 1.36, 1.7, uv]); },
    /** Screen in a black case, or let into the glass in a dark frame level with it: with a picture, or dark. */
    screen(k, s0, s1, z0, z1, page = null) {
      if (boxed) {
        const ring = (tone, d, w, o) => { I.use(LAYER.POWDER, tone); const [p, q, g, h] = [s0 + d, s1 - d, z0 + d, z1 - d]; bar(k, I, p, p + w, g, h, 0.012, o); bar(k, I, q - w, q, g, h, 0.012, o); bar(k, I, p + w, q - w, g, g + w, 0.012, o, BACK | LEFT | RIGHT); bar(k, I, p + w, q - w, h - w, h, 0.012, o, BACK | LEFT | RIGHT); }, d = 0.08, at = [s0 + d, s1 - d, z0 + d, z1 - d];
        ring(EDGE, 0, 0.06, kit.deep - 0.005); ring('#0f1113', 0.06, 0.02, kit.deep - 0.011); if (page) card(shining, k, ...at, 0.02, page); else lay(k, I.use(LAYER.GLOSS, '#0b0d10'), ...at, 0.02); return;
      }
      I.use(LAYER.POWDER, '#101214'); bar(k, I, s0 - 0.03, s1 + 0.03, z0 - 0.03, z1 + 0.03, 0.012, 0.075); if (page) card(shining, k, s0, s1, z0, z1, 0.079, page); else lay(k, I.use(LAYER.GLOSS, '#0b0d10'), s0, s1, z0, z1, 0.079);
    },
    /** Black tablet, under it a reader for cards. */
    tablet(k, s) {
      if (boxed) { bar(k, I.use(LAYER.POWDER, '#33373a'), s - 0.16, s + 0.16, 1.57, 1.78, 0, 0.026); bar(k, I, s - 0.185, s + 0.185, 1.55, 1.805, 0.026, 0.058, 0); lay(k, I.use(LAYER.GLOSS, '#7c8386'), s - 0.165, s + 0.165, 1.575, 1.785, 0.0616); bar(k, I.use(LAYER.POWDER, '#17191b'), s - 0.045, s + 0.045, 1.445, 1.535, 0, 0.04); return; }
      bar(k, I.use(LAYER.POWDER, '#17191b'), s - 0.1, s + 0.1, 1.33, 1.6, 0, 0.022); lay(k, I.use(LAYER.GLOSS, '#0c0f12'), s - 0.088, s + 0.088, 1.35, 1.58, 0.026); bar(k, I.use(LAYER.POWDER, '#17191b'), s - 0.035, s + 0.035, 1.14, 1.3, 0, 0.03);
    },
    bell(k, s) { const { a, b, d } = SIDE[k]; alarm(I, a, b, d(s), F0); },
    /** White plate of a switch. */
    button(k, s, z) { bar(k, I.use(LAYER.POWDER, '#f3f3f0'), s - 0.043, s + 0.043, z - 0.043, z + 0.043, 0, 0.01); },
    /** Dark plate with six keys in a pale rim. */
    keys(k, s, z) { bar(k, I.use(LAYER.POWDER, '#b9bcbb'), s - 0.036, s + 0.036, z - 0.063, z + 0.063, 0, 0.009); lay(k, I.use(LAYER.GLOSS, '#25282a'), s - 0.029, s + 0.029, z - 0.054, z + 0.054, 0.0126); I.use(LAYER.PLASTER, '#aeb3b3'); for (const u of [-0.012, 0.012]) for (const v of [-0.026, 0, 0.026]) lay(k, I, s + u - 0.006, s + u + 0.006, z + v - 0.007, z + v + 0.007, 0.0162); },
    /** Hydrant behind a panel: only the joints round it show, and its name, high and low; in W2 in its middle with a small picture, and below it that of the extinguishers. */
    hidden(k, s0, s1) { const h = boxed ? 1.81 : 1.79; I.use(LAYER.STUCCO, boxed ? '#aeb2b0' : '#8f9391'); for (const [p, q, z0, z1] of [[s0, s0 + 0.006, 0.24, h], [s1 - 0.006, s1, 0.24, h], [s0, s1, h - 0.006, h], [s0, s1, 0.24, 0.246]]) lay(k, I, p, q, z0, z1, 0.0042); if (boxed) [[1.58, 0], [0.59, 1]].forEach(([z, i]) => card(printed, k, (s0 + s1) / 2 - 0.14, (s0 + s1) / 2 + 0.14, z, z + 0.1, 0.006, kit.fire()[i])); else for (const z of [1.555, 0.575]) kit.named(k, s0 + 0.12, z); },
    /** Plates of brown letters with a picture before them: a hydrant, an extinguisher. */
    fire() {
      return (kit.brown ||= ['消火栓', '灭火器'].map((name, i) => prints.add(168, 60, (g, x, y) => {
        g.clearRect(0, 0, x, y); g.fillStyle = g.strokeStyle = '#5f463e'; line(g, name, 54, 29, 32, '#5f463e', { wide: 110 }); g.fillRect(54, 50, 108, 6); g.lineWidth = 5; if (i) { g.fillRect(14, 16, 20, 42); g.fillRect(20, 6, 8, 12); g.beginPath(); g.moveTo(24, 8); g.quadraticCurveTo(44, 6, 42, 34); g.stroke(); return; }
        g.strokeRect(5, 5, 40, 48); g.beginPath(); g.arc(25, 28, 11, 0, 7); g.stroke(); g.fillRect(5, 44, 40, 9);
      })));
    },
    /** The word for a hydrant in red letters. */
    named(k, s, z) { card(printed, k, s, s + 0.24, z, z + 0.11, 0.006, (kit.red ||= prints.add(120, 56, (g, x, y) => { g.clearRect(0, 0, x, y); line(g, '消火栓', x / 2, y / 2, 34, '#a8352b', { align: 'center', wide: x * 0.95 }); }))); },
    /**
     * Roller shutter [s0, s1]: its case under the ceiling with a blue face over a pale sill, posts with its rails at the walls; on their sides a yellow strip that forbids to put things here, a switch with
     * a key; the field to keep clear marked in yellow and black. In W2 the posts are hardly thicker than the panels, and the case reaches from its `face` over both of them.
     */
    shutter([s0, s1], [f0, f1], [tS, tN], face0 = s0) {
      const z = Z1 - (boxed ? 0.055 : 0.145), sill = boxed ? 0.016 : 0.045, W1 = boxed ? 0.05 : 0.12, W2 = boxed ? 0.05 : 0.19, red = '#b3261d', ban = (g, w2, h, x, y, r) => { g.fillStyle = '#f0c419'; g.fillRect(0, 0, w2, h); g.strokeStyle = '#c3281f'; g.lineWidth = r / 4; g.beginPath(); g.arc(x, y, r, 0, 7); g.moveTo(x - r * 0.7, y - r * 0.7); g.lineTo(x + r * 0.7, y + r * 0.7); g.stroke(); };
      I.use(LAYER.POWDER, boxed ? '#2c529c' : '#2a68b2'); box(I, face0, boxed ? face0 + 0.02 : s0 + 0.27, tS, tN, z, Z1, TOP); I.use(LAYER.POWDER, '#d9d8cd'); if (boxed) box(I, face0 + 0.02, s1 + 0.06, tS, tN, z + 0.006, Z1, TOP | LEFT); else box(I, s0 + 0.004, s0 + 0.266, tS + W1, tN - W1, z - sill, z, TOP); I.use(LAYER.STUCCO, '#4a4f50'); box(I, s0 + 0.16, s0 + 0.2, tS + W1, tN - W1, boxed ? z + 0.002 : z - sill - 0.004, boxed ? z + 0.006 : z - sill, TOP);
      const strip = prints.add(44, 352, (g, x, y) => { ban(g, x, y, x / 2, 24, 15); [...'防火卷帘禁止堆物'].forEach((c, i) => line(g, c, x / 2, 66 + i * 37, 32, red, { align: 'center' })); });
      for (const [t, e, hide] of [[tS, 1, BACK], [tN, -1, FRONT]]) {
        const to = (d) => [Math.min(t, t + e * d), Math.max(t, t + e * d)], n = t + e * (W1 + 0.0025), l = [P(s0 + 0.05, n), P(s0 + 0.15, n)]; I.use(LAYER.POWDER, boxed ? '#dddcd6' : '#e4e4da'); for (const [p, q, d] of [[s0, s1 - 0.1, W1], [s1 - 0.1, s1, W2]]) box(I, p, q, ...to(d), F0, boxed ? z + 0.006 : z, BOTTOM | TOP | hide); plan.block(rect(s0, s1, ...to(W1 + 0.04)), 0, Z1); printed.push([...(e > 0 ? l : l.reverse()), ...(boxed ? [0.68, 1.42] : [0.55, 1.35]), strip]);
        if (e > 0 || boxed) { I.use(LAYER.BRUSHED, '#989e9d'); box(I, s0 + 0.07, s0 + 0.14, ...[t + e * W1, t + e * (W1 + 0.014)].sort((u, v) => u - v), boxed ? 1.56 : 1.53, boxed ? 1.65 : 1.64, hide); }
      }
      { const s = boxed ? s1 + 0.06 : s0 - 0.12; bar('S', I.use(LAYER.POWDER, '#2a2d2e'), s, s + 0.05, boxed ? 1.555 : 1.42, boxed ? 1.655 : 1.53, 0, 0.022); }
      const dash = (p, q, u, v, n) => { const l = Math.max(q - p, v - u), k = Math.max(1, Math.round(l / 0.11)); for (let i = 0; i < k; i++) { I.use(LAYER.RUBBER, i % 2 ? '#1d1f20' : '#e8b81f'); if (n) box(I, p + ((q - p) * i) / k, p + ((q - p) * (i + 1)) / k, u, v, F0, F0 + 0.004, BOTTOM | LEFT | RIGHT); else box(I, p, q, u + ((v - u) * i) / k, u + ((v - u) * (i + 1)) / k, F0, F0 + 0.004, BOTTOM | BACK | FRONT); } };
      const D = boxed ? 0.016 : 0.16; dash(f0, f0 + 0.05, tS + 0.03, tN - 0.03, 0); dash(f1 - 0.05, f1, tS + D, tN - D, 0); for (const [d, p, q] of [[0.03, f0 + 0.05, s0], [D, s1, f1 - 0.05]]) { dash(p, q, tS + d, tS + d + 0.05, 1); dash(p, q, tN - d - 0.05, tN - d, 1); }
      const tape = prints.add(420, 72, (g, x, y) => { ban(g, x, y, 38, y / 2, 22); line(g, '防火卷帘 禁止堆物', 74, y / 2, 38, red, { wide: x - 88 }); });
      { const h = F0 + 0.006, m = (tS + tN) / 2 - (boxed ? 0 : 0.045), u = (f0 + f1) / 2; printed.push([[[...P(u - 0.068, m - 0.395), h], [...P(u - 0.068, m + 0.395), h], [...P(u + 0.068, m + 0.395), h]], tape]); } // read on the way out
    },
    /** A piece of a line of light without a lamp, from p to q in the frame of `M`, between t0 and t1: it shines from those ends only that touch a lamp. */
    dim(M, p, q, t0, t1, z, before, behind) {
      const FADE = (kit.fade ||= ['#c6c2bb', '#a19e98', '#8c8985', '#7f7c78', '#767370', '#716e6b'].map((c) => { top.use(LAYER.GLOW, c); return [top.cr, top.cg, top.cb]; })), n = Math.ceil((q - p) / 0.096), d = (q - p) / n, tone = (j) => FADE[Math.min(before ? j : 9, behind ? n - j : 9, 5)];
      for (let k = 0; k < n; k++) { const u = p + k * d, v = u + d; M.quad([u, z, t0], [v, z, t0], [v, z, t1], [u, z, t1]); [k, k + 1, k + 1, k].forEach((j, e) => M.surf.set(tone(j), (M.nv - 4 + e) * 4)); }
    },
    /** Lines of light in the ceiling [t, from, to, first lamp, 1: without gaps]: lamps of a length L every `step` metres in channels of metal; or, instead of the first one, all of them as [from, to]. */
    lines(rows, L, step) {
      for (const [t, s0, s1, first, whole] of rows) { // a pane from end to end in a frame of aluminium; between the lamps it shines from its ends only
        top.use(LAYER.POWDER, '#d3d4d2'); box(top, s0, s1, t - 0.08, t + 0.08, Z1 - 0.008, Z1 - 0.004, TOP); top.use(LAYER.STUCCO, '#4a4e50'); box(top, s0, s1, t - 0.0725, t + 0.0725, Z1 - 0.0118, Z1 - 0.008, TOP); const lit = Array.isArray(first) ? first : [];
        if (lit !== first) for (let s = first - step; s < s1; s += step) { const p = Math.max(s0, s), q = Math.min(s1, s + (whole ? step - 0.012 : L)); if (q - p > 0.25) lit.push([p, q]); } top.use(LAYER.GLOW, lamp); for (const [p, q] of lit) box(top, p, q, t - 0.066, t + 0.066, Z1 - 0.018, Z1 - 0.012, TOP);
        if (!whole) [[s0, s0], ...lit, [s1, s1]].forEach(([, a], i, l) => { const b = l[i + 1]?.[0]; if (b > a + 0.02) kit.dim(at(top.use(LAYER.GLOW)), a, b, t - 0.066, t + 0.066, Z1 - 0.018, i, i + 1 < l.length - 1); });
      }
    },
    /** Joints of the ceiling: along it, and across it every `step` metres in each stretch between the walls [tS, tN]. `narrow` [s, t0, t1]: in the row between t0 and t1 a tile of half the length lies across such a joint. */
    tiles([s0, s1], along, list, [tS, tN], step = 1.2, narrow = []) {
      const [w1, w2] = boxed ? [0.004, 0.0035] : [0.005, 0.003], across = (s, t0, t1) => top.quad([s - w2, Z1 - 0.0042, t0], [s + w2, Z1 - 0.0042, t0], [s + w2, Z1 - 0.0042, t1], [s - w2, Z1 - 0.0042, t1]);
      at(top.use(LAYER.STUCCO, boxed ? '#6d7171' : PANEL.joint)); for (const t of along) top.quad([s0, Z1 - 0.004, t - w1], [s1, Z1 - 0.004, t - w1], [s1, Z1 - 0.004, t + w1], [s0, Z1 - 0.004, t + w1]);
      for (const [a, b] of list) for (let s = a; s < b - 0.12; s += step) { const n = narrow.find((q) => Math.abs(q[0] - s) < 0.1); if (!n) { across(s, tS, tN); continue; } across(s, tS, n[1]); across(s, n[2], tN); for (const d of [-0.3, 0.3]) across(n[0] + d, n[1], n[2]); }
    },
    /** Grilles [s0, s1, t0, t1], detectors and heads of the sprinklers in turn, cameras [s, t]. */
    grilles(list, across = 0) { for (const [s0, s1, t0, t1] of list) { top.use(LAYER.POWDER, '#c9cccb'); box(top, s0, s1, t0, t1, Z1 - 0.012, Z1 - 0.004, TOP); top.use(LAYER.STUCCO, '#5d6263'); const [a, b] = across ? [t0, t1] : [s0, s1], flat = TOP | LEFT | RIGHT | FRONT | BACK; for (let x = a + 0.04; x < b - 0.03; x += 0.035) across ? box(top, s0 + 0.03, s1 - 0.03, x, x + 0.02, Z1 - 0.0165, Z1 - 0.016, flat) : box(top, x, x + 0.02, t0 + 0.03, t1 - 0.03, Z1 - 0.0165, Z1 - 0.016, flat); } },
    smoke(p) { top.use(LAYER.POWDER, '#eceae4').cyl(...p, Z1 - 0.022, Z1, 0.082, 0.085, 20, { top: false, bottom: true }).cyl(...p, Z1 - 0.036, Z1 - 0.022, 0.034, 0.046, 14, { top: false, bottom: true }); },
    sprinkler(p) { top.use(LAYER.BRUSHED, '#b9b9b2').cyl(...p, Z1 - 0.05, Z1, 0.008, 0.012, 8, { top: false }).cyl(...p, Z1 - 0.054, Z1 - 0.05, 0.018, 0.018, 10, { bottom: true }); },
    heads(s0, s1, t) { for (let s = s0, i = 0; s < s1; s += 2.4, i++) i % 2 ? kit.smoke(P(s, t)) : kit.sprinkler(P(s, t)); },
    domes(list) { const k = boxed ? 0.75 : 1; for (const [s, t] of list) { const p = P(s, t); top.use(LAYER.POWDER, '#eceae4').cyl(...p, Z1 - 0.05 * k, Z1, 0.07 * k, 0.07 * k, 16, { top: false }).use(LAYER.GLOSS, '#121517').cyl(...p, Z1 - 0.1 * k, Z1 - 0.05 * k, 0.03 * k, 0.058 * k, 16, { top: false, bottom: true }); } },
    /** The name of the hall in blue over and under a line whose tip points to it: to the left, or to the right (`turned`). */
    hall(k, s, turned = 0) { card(printed, k, s - 0.2, s + 0.2, 1.265, 1.485, 0.005, prints.add(320, 176, (g, x, y) => { const u = (q) => (turned ? x - q : q), tone = '#1a3a86'; g.clearRect(0, 0, x, y); g.fillStyle = tone; line(g, '嗨呗天地', x / 2 + (turned ? -4 : 4), 44, 62, tone, { align: 'center', wide: 258 }); line(g, 'Highbay', x / 2 + (turned ? -4 : 4), 128, 56, tone, { align: 'center', wide: 250 }); g.fillRect(Math.min(u(14), u(310)), 82, 296, 10); g.beginPath(); g.moveTo(u(4), 87); g.lineTo(u(20), 76); g.lineTo(u(20), 98); g.closePath(); g.fill(); })); },
    /** Which rooms of W2 lie round the corner, beside the place s where the line under their numbers comes up from the name of the wing: to the north of it, or to the south with `turned`; z: height of the line. */
    rooms(k, s, turned = 0, z = 1.36) {
      const uv = prints.add(416, 184, (g, x, y) => { const u = (q) => (turned ? x - q : q), side = (l) => ({ align: turned === l ? 'right' : 'left' }); g.clearRect(0, 0, x, y); g.strokeStyle = '#17327f'; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(u(400), 72); g.lineTo(u(148), 72); g.arcTo(u(112), 72, u(112), 108, 36); g.lineTo(u(112), 165); g.stroke(); g.beginPath(); g.moveTo(u(410), 72); g.lineTo(u(392), 60); g.lineTo(u(392), 84); g.closePath(); g.fillStyle = '#17327f'; g.fill(); line(g, '133-136', x / 2 + (turned ? -56 : 56), 34, 56, '#22356f', { align: 'center', wide: 236 }); line(g, 'W2', turned ? x - 8 : 8, 126, 60, '#22356f', side(1)); });
      const d = turned ? -1 : 1; card(printed, k, Math.min(s - d * 0.14, s + d * 0.38), Math.max(s - d * 0.14, s + d * 0.38), z - 0.14, z + 0.09, 0.005, uv);
    },
    /** Plan of the storey that hangs on such walls: a generic one. */
    storeys() {
      return (kit.map ||= prints.add(384, 294, (g, x, y) => {
        g.fillStyle = '#f4f4f1'; g.fillRect(0, 0, x, y); g.fillStyle = RIBBON; g.fillRect(0, 0, x, 44); line(g, 'W2', 14, 23, 30, '#ffffff'); g.lineWidth = 2; const r = rnd(77);
        for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const u = 22 + i * 38, v = 84 + j * 92; g.fillStyle = ['#f4c7a2', '#f2b8b1', '#f8e2b0', '#cfe0ef', '#e9e6df'][Math.floor(r() * 5)]; g.fillRect(u, v, 36, 58); g.strokeStyle = '#8b9094'; g.strokeRect(u, v, 36, 58); } g.fillStyle = '#dfe7ea'; g.fillRect(22, 144, 340, 30); g.fillStyle = '#c3281f'; g.beginPath(); g.arc(70, 159, 7, 0, 7); g.fill(); for (let i = 0; i < 4; i++) { g.fillStyle = '#7f868a'; g.fillRect(24 + i * 88, 252, 60, 7); g.fillRect(24 + i * 88, 266, 44, 5); }
      }));
    },
  };
  return kit;
}

/**
 * Portal of brushed steel of the colour of bronze between a corridor and the way before it, in the frame of the room: s from its front over the plane of its doors to its back, t across, lines
 * of warm light along its sides and its soffit. A narrow fixed pane on either side; of the two glass doors between them the southern one stands open towards the front, the northern one if `both` says so.
 * `behind`: walls and ceiling of the corridor it opens into, to close what it leaves free there. What lies over it and beside it in front belongs to the room before it.
 */
export function portal(R, { s: [s0, s1, s2], t: [t0, t1], door: [d0, d1, dz], soffit: z1, both }, F0, [tS, tN, Z1]) {
  const { I, T, w, plan } = R, P = (s, t) => w.pt(s, t), at = (M) => M.at(w.x0, w.y0, w.ux, w.uy, 0), box = (M, p, q, t, u, z, y, skip = 0) => at(M).box(p, q, z, y, t, u, skip), metal = () => I.use(LAYER.BRUSHED, PANEL.bronze), STEEL = '#b1aca4', m = (d0 + d1) / 2, f = 0.05;
  for (const [p, q] of [[P(s0, t0), P(s2, t0)], [P(s2, t1), P(s0, t1)]]) { face(metal(), p, q).rect(0, s2 - s0, F0, z1); I.use(LAYER.STUCCO, '#4d4338').rect((s2 - s0) / 2 - 0.004, (s2 - s0) / 2 + 0.004, F0, z1, 0.0036); plan.block([[p, q], 0.03], 0, z1); }
  at(metal()).quad([s0, z1, t0], [s2, z1, t0], [s2, z1, t1], [s0, z1, t1]); box(metal(), s1 - 0.28, s1, t0, t1, dz, z1, TOP | BACK | FRONT);
  for (const [p, q] of [[t0, tS], [tN, t1]]) if (Math.abs(q - p) > 0.01) at(I.use(LAYER.POWDER, WHITE)).quad([s2, F0, Math.max(p, q)], [s2, F0, Math.min(p, q)], [s2, Z1, Math.min(p, q)], [s2, Z1, Math.max(p, q)]); at(I.use(LAYER.POWDER, WHITE)).quad([s2, z1, t1], [s2, z1, t0], [s2, Z1, t0], [s2, Z1, t1]);
  for (const t of [t0 + 0.4, t1 - 0.4]) R.spot(s1 - 0.5, t, z1 - 0.12, -0.2, 0, -1, 5, 1).spot(s0 + 0.4, t, z1 - 0.12, 0, 0, -1, 4, 1);
  I.use(LAYER.GLOW, '#ffdfbe'); for (const [p, q] of [[t0 + 0.02, t0 + 0.05], [t1 - 0.05, t1 - 0.02]]) box(I, s1 - 0.32, s1 - 0.29, p, q, F0, z1 - 0.02, BOTTOM); box(I, s1 - 0.31, s1 - 0.285, t0 + 0.05, t1 - 0.05, z1 - 0.045, z1 - 0.015); box(I, s0 + 0.02, s0 + 0.05, t0, t0 + 0.02, F0, z1 - 0.02, BOTTOM | BACK); box(I, s0 + 0.02, s0 + 0.05, t1 - 0.02, t1, F0, z1 - 0.02, BOTTOM | FRONT);
  I.use(LAYER.BRUSHED, '#867765'); for (const t of [d0 - f, d1]) box(I, s1 - 0.1, s1 + 0.02, t, t + f, F0, dz, BOTTOM | TOP);
  const o = { tone: STEEL, layer: LAYER.BRUSHED }, leaves = [both ? [P(s1 - 0.04, d1 - 0.03), P(s1 - 0.04 - (d1 - m - 0.013), d1 - 0.07), 1] : [P(s1 - 0.04, d1 - 0.01), P(s1 - 0.04, m + 0.003), 1], [P(s1 - 0.04, d0 + 0.03), P(s1 - 0.04 - (m - d0 - 0.013), d0 + 0.07), 1], [P(s1 - 0.04, t0), P(s1 - 0.04, d0 - f), 0], [P(s1 - 0.04, d1 + f), P(s1 - 0.04, t1), 0]]; for (const [a, b, pull] of leaves) { glassLeaf(I, T, a, b, F0 + 0.012, dz - 0.02, { ...o, pull, w: pull ? 0.075 : 0.04 }); plan.block([[a, b], 0.03], 0, dz); }
}
