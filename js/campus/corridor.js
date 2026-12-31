// Corridor on the ground floor of W1, from the west door of the High Bay to the outer end of the wing: a small lobby, a portal of bronze-coloured
// steel, white glossy walls with glass panels and screens, two glass doors across it, and behind the second one the plain part with the glass door to W2
// (link.js), the doors to the yard, the bare hall under the raised court and the passage to the laboratory. Where doors, panels and passages stand was measured
// (data/highbay-plan.js); what lies behind closed doors is not known. Mural and screens show pictures drawn for this map.
import { Mesher } from '../build/mesher.js';
import { Face, ROOM } from '../build/facade.js';
import { Interior, LAYER, FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM, alarm, band, beside, cards, curtain, door, face, glassLeaf as paneLeaf, hydrant, leaf, letters, lettersWide, mound, rnd } from '../build/indoor.js';
import { Sheet, exitSign, line, slide, whirl } from '../build/pictures.js';
import { pathLength, resample, spline } from '../build/shape.js';
import { CORRIDOR as K } from '../data/highbay-plan.js';
import { bicycle } from './vehicles.js';
import { ccw } from './campus.js';

const KEY = 'W1';
const WHITE = '#eceded', PALE = '#c4c2be', GRANITE = '#aeb3b0', INK = '#1b1e20', OLD = '#aeb2b3', STEEL = '#b1aca4', BRONZE = '#a08f7a', DARK = '#86817a', BLUE = '#0936d6', GLASS = '#e7eeed', ALU = '#e3e6e5', RIBBON = '#155a9c', SEAM = '#b7bab8', CONCRETE = '#7b716c';

export function buildCorridor(C) {
  const w = C.wings?.W1, hall = C.rooms?.find((r) => r.name === 'highbay'); if (!w || !hall) return;
  const R = new Interior(C, KEY, 'corridor', w), { I, top, T, plan } = R, { floor: F0, ceiling: Z1, t: [tS, tN], end: E1, lobby: B, portal: G, under: U, outer: V } = K, E0 = G.s[2], OUT = U.door;
  const P = (s, t) => w.pt(s, t), on = (l) => l.map((p) => P(p[0], p[1])), rect = (s0, s1, t0, t1) => on([[s0, t0], [s1, t0], [s1, t1], [s0, t1]]);
  const at = (M) => M.at(w.x0, w.y0, w.ux, w.uy, 0), box = (M, s0, s1, t0, t1, z0, z1, skip = 0) => at(M).box(s0, s1, z0, z1, t0, t1, skip), dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

  // the two long walls: a line with the corridor on its right, and how far along it a place s lies
  const SIDE = { N: { a: P(E1, tN), b: P(E0, tN), d: (s) => E1 - s }, S: { a: P(E0, tS), b: P(E1, tS), d: (s) => s - E0 } };
  const span = (k, s0, s1) => [SIDE[k].d(s0), SIDE[k].d(s1)].sort((a, b) => a - b), sub = (k, s0, s1, off = 0) => { const { a, b } = SIDE[k], [p, q] = span(k, s0, s1); return [beside(a, b, p, off), beside(a, b, q, off), q - p]; };
  const lay = (k, M, s0, s1, z0, z1, off = 0) => { const [p, q] = span(k, s0, s1); face(M, SIDE[k].a, SIDE[k].b).rect(p, q, z0, z1, off); };
  const bar = (k, M, s0, s1, z0, z1, o0, o1, skip = BACK) => { const [p, q] = span(k, s0, s1); face(M, SIDE[k].a, SIDE[k].b).box(p, q, z0, z1, o0, o1, skip); };
  const stop = (k, s0, s1, z1 = Z1) => { const [a, b] = sub(k, s0, s1); plan.block([[a, b], 0.03], 0, z1); };
  /** Raised letters in the middle of a stretch of wall. */
  const write = (a, b, text, s, z, size, tone, { depth = 0.018, off = 0.014, side = tone } = {}) => { const l = dist(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; letters(I, text, (x) => [...beside(a, b, x), ...u], s - lettersWide(text, size) / 2, z, size, { depth, off, glow: false, tone, side }); };

  /** The same spread over a width, with its middle at s. */
  const spread = (k, text, s, W, z, size, tone, opt) => { const { a, b, d } = SIDE[k], l = dist(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [...text].filter((c) => c !== ' ').length - 1, tall = Math.min(size, W / (lettersWide(text, 1, 0) + 0.08 * n)), gap = (W / tall - lettersWide(text, 1, 0)) / n; letters(I, text, (x) => [...beside(a, b, x), ...u], d(s) - W / 2, z, tall, { depth: 0.014, glow: false, tone, gap, ...opt }); };

  // everything printed shares one picture, everything that shines another
  const prints = new Sheet(1024, 1440), lights = new Sheet(1024, 768, '#000000'), printed = [], shining = [];
  const card = (list, k, s0, s1, z0, z1, off, field) => { const [a, b] = sub(k, s0, s1, off); list.push([a, b, z0, z1, field]); };
  const EXIT = [false, true].map((turn) => lights.add(170, 78, (g, x, y) => exitSign(g, x, y, turn))), PAGES = [4, 11, 7, 2].map((n) => lights.add(384, 216, (g, x, y) => { slide(g, x, y, n); g.fillStyle = 'rgba(26, 18, 24, 0.45)'; g.fillRect(0, 0, x, y); }));
  const exit = (k, s, z) => { bar(k, I.use(LAYER.POWDER, '#8c918f'), s - 0.18, s + 0.18, z, z + 0.17, 0, 0.012); card(shining, k, s - 0.165, s + 0.165, z + 0.012, z + 0.158, 0.0165, EXIT[0]); };
  /** Sign of the way out hanging from the ceiling across the corridor; `floor`: a flatter one with the number of the storey, whose arrow points north, to the yard. */
  const hang = (s, t, z, floor = 0) => { const [w2, h, uv] = floor ? [0.17, 0.12, (hang.uv ||= [1, -1].map((m) => lights.add(170, 60, (g, x, y) => { g.fillStyle = '#555b58'; g.fillRect(0, 0, x, y); const c = x / 2 + m * 52; line(g, '1F', x / 2 + m * 8, y * 0.52, 44, '#74f3a4', { align: 'center' }); g.strokeStyle = '#74f3a4'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(c - m * 19, y / 2); g.lineTo(c + m * 17, y / 2); g.moveTo(c + m * 4, y * 0.28); g.lineTo(c + m * 18, y / 2); g.lineTo(c + m * 4, y * 0.72); g.stroke(); })))] : [0.19, 0.17, EXIT];
    box(I.use(LAYER.POWDER, floor ? '#4b504e' : '#8c918f'), s - 0.014, s + 0.014, t - w2, t + w2, z, z + h); shining.push([P(s - 0.018, t - w2 + 0.015), P(s - 0.018, t + w2 - 0.015), z + 0.012, z + h - 0.012, uv[0]], [P(s + 0.018, t + w2 - 0.015), P(s + 0.018, t - w2 + 0.015), z + 0.012, z + h - 0.012, uv[1]]); for (const d of [-0.13, 0.13]) top.use(LAYER.BRUSHED, '#c5c8c8').tube([[...P(s, t + d), z + h], [...P(s, t + d), Z1]], 0.007, 5, { caps: false }); };

  // ---------------------------------------------------------------- floors
  const lobby = [[B.s[0] - 0.19, B.hall[0]], [B.s[0], B.hall[0]], [B.s[0], B.t[0]], [B.s[1], B.t[0]], [B.s[1], G.t[0]], [G.s[1], G.t[0]], [G.s[1], G.t[1]], [B.s[1], G.t[1]], [B.s[1], B.t[1]], [B.s[0], B.t[1]], [B.s[0], B.hall[1]], [B.s[0] - 0.19, B.hall[1]]];
  const [s8, t8] = V.south, [s9, t9] = V.pier, main = [[G.s[1], G.t[0]], [E0, G.t[0]], [E0, tS], [s8, tS], [s8, t8], [E1, t8], [E1, t9], [s9, t9], [s9, tN], [E0, tN], [E0, G.t[1]], [G.s[1], G.t[1]]];
  I.use(LAYER.GLOSS, GRANITE).cap(on(lobby), [], F0).use(LAYER.EPOXY, PALE).cap(on(main), [], F0);
  at(I.use(LAYER.STUCCO, '#8a8f8c')); for (let s = B.s[0] + 0.55; s < G.s[1]; s += 0.6) { const [a, b] = s < B.s[1] ? B.t : G.t; I.quad([s - 0.002, F0 + 0.0036, b], [s + 0.002, F0 + 0.0036, b], [s + 0.002, F0 + 0.0036, a], [s - 0.002, F0 + 0.0036, a]); } for (let t = B.t[0] + 0.3; t < B.t[1]; t += 0.6) { const e = t > G.t[0] && t < G.t[1] ? G.s[1] : B.s[1]; I.quad([B.s[0], F0 + 0.0036, t + 0.002], [e, F0 + 0.0036, t + 0.002], [e, F0 + 0.0036, t - 0.002], [B.s[0], F0 + 0.0036, t - 0.002]); }
  I.use(LAYER.BRUSHED, '#a9aca9'); box(I, G.s[1] - 0.02, G.s[1] + 0.02, ...G.t, F0, F0 + 0.004, BOTTOM);
  for (const [s, t, square] of K.outlets) { I.use(LAYER.BRUSHED, '#9d9a92'); if (square) box(I, s - 0.06, s + 0.06, t - 0.065, t + 0.065, F0, F0 + 0.004, BOTTOM); else I.cyl(...P(s, t), F0, F0 + 0.004, 0.06, 0.06, 18); } // outlets in the floor

  // ---------------------------------------------------------------- lobby behind the door of the hall
  const white = (a, b, z1, o, deep) => { R.wall(I.use(LAYER.PLASTER, WHITE), P(...a), P(...b), F0, z1, o, deep); return [P(...a), P(...b)]; }, skirt = (a, b, h = 0.13, tone = INK) => band(I.use(LAYER.POWDER, tone), [a, b], 0, 0.013, F0, F0 + h);
  {
    const [s0, s1] = B.s, [t0, t1] = B.t, [h0, h1, hz] = B.hall, d = (t) => t1 - t;
    const e = white([s0, t1], [s0, t0], Z1, [[d(h1), d(h0), F0, hz]], 0.22); skirt(e[0], beside(...e, d(h1))); skirt(beside(...e, d(h0)), e[1]);
    const v = white([s0, t0], [s1, t0], Z1, [[B.door[0] - s0, B.door[1] - s0, F0, 2.35]], 0.06); skirt(v[0], beside(...v, B.door[0] - s0)); // glass door to an office
    glassLeaf(P(B.door[0] + 0.02, t0 - 0.03), P(B.door[1] - 0.02, t0 - 0.03), 2.3, { tone: ALU, pull: 0.82 }); plan.block([[P(B.door[0], t0), P(B.door[1], t0)], 0.05], 0, 2.4); nook(P(B.door[0], t0), P(B.door[1], t0), 1.6, F0, 2.35);
    const n = white([s1, t1], [s0, t1], Z1, [[s1 - B.window[1], s1 - B.window[0], B.window[2], B.window[3]]], 0.1); skirt(...n); R.glazing(...n, s1 - B.window[1], s1 - B.window[0], B.window[2], B.window[3], { cols: 2, w: 0.05, t: -0.05, tone: ALU }); nook(beside(...n, s1 - B.window[1]), beside(...n, s1 - B.window[0]), 1.8, B.window[2], B.window[3]);
    top.use(LAYER.PLASTER, '#e8e7e2').cap(rect(s0, s1, t0, t1), [], Z1, { up: false }); const l = spline(on([[49.95, 18.9], [50.35, 19.9], [51.2, 20.5], [51.75, 21.3], [51.85, 21.8]]), { step: 0.15 }); top.use(LAYER.GLOW, '#fff8ea').sweep(l, [[-0.05, Z1 - 0.006], [0.05, Z1 - 0.006]]); // a curved line of light
    hang(51.6, 19.95, 2.42);
  }
  /** Shallow bright room behind a pane: all that can be told of the offices beside the way. */
  function nook(a, b, D, z0, z1) {
    const l = dist(a, b), q = (s, t) => beside(a, b, s, t), room = [q(0, 0), q(l, 0), q(l, -D), q(0, -D)], F = face(I.use(LAYER.PLASTER, '#dcdad4'), a, b).rect(0, l, z0, z1, -D).quad([0, z0, 0], [0, z0, -D], [0, z1, -D], [0, z1, 0]).quad([l, z0, -D], [l, z0, 0], [l, z1, 0], [l, z1, -D]); F.cap(room, [], z1, { up: false }).use(LAYER.EPOXY, '#a9a59e').cap(room, [], z0); face(I.use(LAYER.GLOW, '#fff6e6'), a, b).box(l * 0.15, l * 0.85, z1 - 0.03, z1 - 0.01, -D + 0.3, -D + 0.42, TOP);
  }
  /** Leaf of a glass door from its hinge to its free edge, with a blue ribbon at the height of the hand. */
  function glassLeaf(a, b, z1, o) { paneLeaf(I, T, a, b, F0 + 0.012, z1, { tone: ALU, stripe: RIBBON, ...o }); }

  // ---------------------------------------------------------------- portal: brushed steel of the colour of bronze, lines of warm light
  {
    const [s0, s1, s2] = G.s, [t0, t1] = G.t, [d0, d1, dz] = G.door, z1 = G.soffit, a = P(s0, t0), b = P(s2, t0), c = P(s2, t1), e = P(s0, t1), metal = () => I.use(LAYER.BRUSHED, BRONZE);
    for (const [p, q] of [[a, b], [c, e]]) { face(metal(), p, q).rect(0, s2 - s0, F0, z1); I.use(LAYER.STUCCO, '#4d4338').rect((s2 - s0) / 2 - 0.004, (s2 - s0) / 2 + 0.004, F0, z1, 0.0036); plan.block([[p, q], 0.03], 0, z1); }
    at(metal()).quad([s0, z1, t0], [s2, z1, t0], [s2, z1, t1], [s0, z1, t1]).quad([s0, z1, t0], [s0, z1, t1], [s0, Z1, t1], [s0, Z1, t0]);
    for (const [p, q] of [[B.t[0], t0], [t1, B.t[1]]]) { at(metal()).quad([s0, F0, p], [s0, F0, q], [s0, Z1, q], [s0, Z1, p]); plan.block([[P(s0, p), P(s0, q)], 0.03], 0, Z1); }
    for (const [p, q] of [[t0, tS], [tN, t1]]) if (Math.abs(q - p) > 0.01) at(I.use(LAYER.POWDER, WHITE)).quad([s2, F0, Math.max(p, q)], [s2, F0, Math.min(p, q)], [s2, Z1, Math.min(p, q)], [s2, Z1, Math.max(p, q)]); at(I.use(LAYER.POWDER, WHITE)).quad([s2, z1, t1], [s2, z1, t0], [s2, Z1, t0], [s2, Z1, t1]);
    box(metal(), s1 - 0.28, s1, t0, t1, dz, z1, TOP | BACK | FRONT); I.use(LAYER.BRUSHED, '#867765'); box(I, s1 - 0.1, s1 + 0.02, t0, d0, F0, dz, BOTTOM | TOP | BACK); box(I, s1 - 0.1, s1 + 0.02, d1, t1, F0, dz, BOTTOM | TOP | FRONT);
    I.use(LAYER.GLOW, '#ffe2b4'); for (const [p, q] of [[t0 + 0.02, t0 + 0.05], [t1 - 0.05, t1 - 0.02]]) box(I, s1 - 0.32, s1 - 0.29, p, q, F0, z1 - 0.02, BOTTOM); box(I, s1 - 0.31, s1 - 0.285, t0 + 0.05, t1 - 0.05, z1 - 0.045, z1 - 0.015); box(I, s0 + 0.02, s0 + 0.05, t0, t0 + 0.02, F0, z1 - 0.02, BOTTOM | BACK); box(I, s0 + 0.02, s0 + 0.05, t1 - 0.02, t1, F0, z1 - 0.02, BOTTOM | FRONT);
    { const p = P(s1 - 0.28, t0), q = P(s1 - 0.28, t1); write(p, q, G.text, (t1 - t0) / 2, dz + 0.07, 0.25, '#4b4138', { depth: 0.03, off: 0.012, side: '#3a322a' }); }
    G.names.forEach((n, i) => write(a, b, n, 0.62, 1.86 - i * 0.24, 0.12, '#e6ddcf', { depth: 0.02, off: 0.01, side: '#6d6152' }));
    for (const [t, m] of [[d0, 1], [d1, -1]]) { const h = P(s1 - 0.03, t + m * 0.03), f = P(s1 - 0.03 - (d1 - d0) / 2 + 0.02, t + m * 0.07); glassLeaf(h, f, dz - 0.02, { tone: STEEL, layer: LAYER.BRUSHED, pull: 1 }); plan.block([[h, f], 0.03], 0, dz); }
  }

  // ---------------------------------------------------------------- the two long walls
  /** Skirting of the plastered part: a grey board that begins 5 cm above the floor; below it the coating of the floor comes up the wall. */
  const foot = (a, b) => { band(I.use(LAYER.POWDER, OLD), [a, b], 0, 0.016, F0 + 0.05, F0 + 0.2); band(I.use(LAYER.EPOXY, PALE), [a, b], 0, 0.007, F0, F0 + 0.05); };
  /** Plain wall: glossy panels with fine joints over a black skirting; from the steel door on plaster over a grey one. */
  const plain = (k, s0, s1, holes = []) => {
    for (const [p, q, old] of [[s0, Math.min(s1, K.steel.s), 0], [Math.max(s0, K.steel.s), s1, 1]]) {
      if (q - p < 0.01) continue; const [a, b, l] = sub(k, p, q), o = holes.filter((h) => h[0] >= p && h[1] <= q).map(([u, v, z0, z1]) => { const m = span(k, u, v), n = span(k, p, q)[0]; return [m[0] - n, m[1] - n, z0, z1]; });
      R.wall(I.use(old ? LAYER.PLASTER : LAYER.POWDER, WHITE), a, b, F0, Z1, o, 0.14); if (o.length) plan.block([[a, b], 0.02], 0, Z1);
      if (old) { foot(a, b); continue; }
      band(I.use(LAYER.POWDER, INK), [a, b], 0, 0.013, F0, F0 + 0.13); face(I.use(LAYER.STUCCO, SEAM), a, b); for (let x = 1.2; x < l - 0.35; x += 1.2) if (!o.some((h) => x > h[0] - 0.02 && x < h[1] + 0.02)) I.rect(x - 0.002, x + 0.002, F0 + 0.13, Z1, 0.0036);
      for (const [u, v] of [[0, o[0]?.[0] ?? l], ...o.map((h, i) => [h[1], o[i + 1]?.[0] ?? l])]) I.rect(u, v, 0.858, 0.862, 0.0038);
    }
  };
  const ways = [], FR = 0.06; let open = [0, 0]; // a side where a portal takes the place of the post
  /** Black frame from the floor to the ceiling, standing out of the wall a little. */
  const frame = (k, s0, s1, out = 0.05) => { I.use(LAYER.POWDER, INK); if (!open[0]) bar(k, I, s0, s0 + FR, F0, Z1 - 0.01, 0, out, BACK | TOP | BOTTOM); if (!open[1]) bar(k, I, s1 - FR, s1, F0, Z1 - 0.01, 0, out, BACK | TOP | BOTTOM); bar(k, I, s0 + (open[0] ? 0 : FR), s1 - (open[1] ? 0 : FR), Z1 - FR - 0.01, Z1 - 0.01, 0, out - 0.004, BACK | LEFT | RIGHT | TOP); };
  const pane = (k, s0, s1, tone, out = 0.014) => { const p = s0 + (open[0] ? 0 : FR), q = s1 - (open[1] ? 0 : FR); lay(k, I.use(LAYER.GLOSS, tone), p, q, F0 + 0.16, Z1 - FR - 0.01, out); I.use(LAYER.POWDER, INK); bar(k, I, p, q, F0, F0 + 0.16, 0, 0.046, BACK | LEFT | RIGHT | BOTTOM); stop(k, s0, s1); };
  /** Recess for a door: its sides, its head and the wall over it; gives the line of its back. */
  const niche = (k, s0, s1, D, z1, layer, tone) => { const [a, b, l] = sub(k, s0, s1), [c, e] = sub(k, s0, s1, -D); R.wall(I.use(layer, tone), a, b, F0, Z1, [[0, l, F0, z1]], D); I.use(LAYER.EPOXY, PALE).cap([a, b, e, c], [], F0); face(I.use(layer, tone), c, e).rect(0, l, F0, z1); plan.block([[c, e], 0.04], 0, z1); return [c, e, l]; };
  /** Recess for a door in a white architrave of two steps, which goes up to just below the ceiling: line of its back, its middle, half the width of the door. */
  const setBack = (k, s0, s1, D = 0.4) => {
    const W = 0.1, z1 = 2.75, [a, b, l] = niche(k, s0 + W, s1 - W, D, z1, LAYER.PLASTER, WHITE); stop(k, s0, s0 + W); stop(k, s1 - W, s1); for (const s of [s0, s1 - W]) lay(k, I.use(LAYER.POWDER, WHITE), s, s + W, z1 + W - 0.01, Z1);
    I.use(LAYER.POWDER, '#e9eae7'); for (const [p, q, o] of [[0, 0.055, 0.035], [0.055, W, 0.02]]) { bar(k, I, s0 + p, s0 + q, F0, z1 + W - p, 0, o, BACK | BOTTOM); bar(k, I, s1 - q, s1 - p, F0, z1 + W - p, 0, o, BACK | BOTTOM); bar(k, I, s0 + q, s1 - q, z1 + W - q, z1 + W - p, 0, o, BACK | LEFT | RIGHT); }
    return [a, b, l / 2, Math.min(0.85, l / 2 - 0.02)];
  };
  /** A sheet of paper and a yellow label on a door. */
  const notice = (a, b, x) => { const uv = (notice.uv ||= prints.add(90, 170, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h * 0.66); g.fillStyle = '#9da3a6'; for (let i = 0; i < 6; i++) g.fillRect(10, 14 + i * 16, (w - 20) * (i % 3 === 2 ? 0.55 : 1), 4); g.fillStyle = '#e8b81f'; g.fillRect(6, h * 0.72, w - 12, h * 0.28); g.fillStyle = '#1d1f20'; g.fillRect(6, h * 0.86, w - 12, h * 0.14); })); printed.push([beside(a, b, x - 0.09, 0.018), beside(a, b, x + 0.09, 0.018), 1.36, 1.7, uv]); };
  const KIND = {
    glass(k, s0, s1) { frame(k, s0, s1); pane(k, s0, s1, GLASS); const n = Math.max(1, Math.round((s1 - s0) / 1.35)); I.use(LAYER.STUCCO, '#9da5a3'); for (let i = 1; i < n; i++) { const s = s0 + ((s1 - s0) * i) / n; lay(k, I, s - 0.002, s + 0.002, F0 + 0.16, Z1 - FR - 0.01, 0.018); } },
    blue(k, s0, s1, name, office, zh, en) {
      frame(k, s0, s1); pane(k, s0, s1, BLUE, 0.02); const m = (s0 + s1) / 2 + 0.03, white = '#f0f1ef', side = { off: 0.022, side: '#dfe2e4' };
      spread(k, name, m, 0.655, 1.777, 0.139, white, side); spread(k, office, m, 0.67, 1.674, 0.057, white, side); bar(k, I.use(LAYER.POWDER, white), m - 0.37, m + 0.37, 1.632, 1.669, 0.02, 0.05);
      if (zh) card(printed, k, m - 0.34, m + 0.34, 1.532, 1.63, 0.0245, prints.add(476, 68, (g, x, y) => { const n = zh.length, w1 = (x - 6) / (n * 1.63 - 0.63); [...zh].forEach((c, q) => line(g, c, 3 + w1 * (0.5 + q * 1.63), y * 0.27, w1, '#f4f6f6', { align: 'center' })); line(g, en, x / 2, y * 0.78, 23, '#f4f6f6', { align: 'center', wide: x - 6 }); }));
    },
    door(k, s0, s1) { const [a, b, m, u] = setBack(k, s0, s1); door(I, a, b, m - u, m + u, F0, 2.2, { leaves: 2, back: -0.012, tone: '#e6e7e4', frame: '#d6d8d6' }); notice(a, b, m + u * 0.42); },
    doors(k, s0, s1) { const [a, b, m, u] = setBack(k, s0, s1); door(I, a, b, m - u, m + u, F0, 2.2, { leaves: 2, lite: true, kick: '#5f5750', back: -0.012, tone: '#e6e7e4', frame: '#d6d8d6' }); notice(a, b, m - u * 0.72); if (k === 'S') { const s = (s0 + s1) / 2; bar(k, I.use(LAYER.POWDER, '#8c918f'), s - 0.18, s + 0.18, 2.72, 2.89, 0.03, 0.05); card(shining, k, s - 0.165, s + 0.165, 2.732, 2.878, 0.0545, EXIT[1]); } },
    closet(k, s0, s1, d) { // it stands out of the wall as far as the glass door: flush doors, small plates of brass; its end is a wall of the passage beside it
      const [a, b, l] = sub(k, s0, s1, d), g = k === 'S' ? 1 : -1, t0 = k === 'S' ? tS : tN, end = (g > 0 ? [t0, t0 + d] : [t0 - d, t0]).map((t) => P(s0, t)); R.wall(I.use(LAYER.POWDER, WHITE), a, b, F0, Z1); R.wall(I.use(LAYER.POWDER, WHITE), ...end, F0, Z1); band(I.use(LAYER.POWDER, INK), [a, b], 0, 0.013, F0, F0 + 0.13); band(I.use(LAYER.POWDER, INK), end, 0, 0.013, F0, F0 + 0.13);
      I.use(LAYER.STUCCO, SEAM); for (const s of [s0 + 0.2, (s0 + s1) / 2 + 0.05, s1 - 0.12]) lay(k, I, s - 0.003, s + 0.003, F0 + 0.13, 2.45, d + 0.0042); lay(k, I, s0 + 0.2, s1 - 0.12, 2.447, 2.453, d + 0.0042); I.use(LAYER.BRUSHED, '#a58a62'); for (const s of [s1 - 0.84, s1 - 0.66, s1 - 0.42]) bar(k, I, s - 0.045, s + 0.045, 1.42, 1.51, d, d + 0.012);
    },
    leaf(k, s0, s1) { plain(k, s0, s1); const { a, b } = SIDE[k], [p, q] = span(k, s0, s1); door(I, a, b, p + 0.01, q - 0.01, F0, 2.05, { back: -0.02, tone: '#e4e5e2', frame: '#d2d4d2' }); bar(k, I.use(LAYER.BRUSHED, '#a89c8c'), s0 - 0.22, s0 - 0.12, 1.34, 1.46, 0, 0.012); },
    steel(k, s0, s1, D, top) { // portal of black steel, behind it a recess lined with stainless steel; over it the glass and the frame of the wall go on
      const [a, b, l] = sub(k, s0 + 0.09, s1 - 0.09), [c, e] = sub(k, s0 + 0.09, s1 - 0.09, -D), F = () => face(I, a, b), G = () => face(I, c, e), z1 = top - 0.06, zd = 2.195, m = l / 2; stop(k, s0, s0 + 0.09); stop(k, s1 - 0.09, s1);
      lay(k, I.use(LAYER.GLOSS, GLASS), s0, s1, top - 0.02, Z1 - FR - 0.01, 0.014); I.use(LAYER.POWDER, INK); bar(k, I, s0, s1, Z1 - FR - 0.01, Z1 - 0.01, 0, 0.046, BACK | LEFT | RIGHT | TOP);
      bar(k, I, s0, s0 + 0.09, F0, top, 0, 0.056, BACK | BOTTOM); bar(k, I, s1 - 0.09, s1, F0, top, 0, 0.056, BACK | BOTTOM); bar(k, I, s0 + 0.09, s1 - 0.09, z1, top, 0, 0.056, BACK | LEFT | RIGHT); I.use(LAYER.BRUSHED, '#b4b7b8'); for (const [p, q, u, v] of [[s0, s0 + 0.007, F0, top], [s1 - 0.007, s1, F0, top], [s0, s1, top - 0.007, top]]) lay(k, I, p, q, u, v, 0.0598);
      I.use(LAYER.BRUSHED, DARK); F().quad([0, F0, 0.05], [0, F0, -D], [0, z1, -D], [0, z1, 0.05]).quad([l, F0, -D], [l, F0, 0.05], [l, z1, 0.05], [l, z1, -D]).rect(0, l, zd, z1, -D); I.cap([beside(a, b, 0, 0.05), beside(a, b, l, 0.05), e, c], [], z1, { up: false }); G().box(0, l, z1 - 0.063, z1, 0, 0.014, BACK | TOP | LEFT | RIGHT); F(I.use(LAYER.GLOSS, '#15181a')).box(l - 0.014, l, F0 + 1.28, F0 + 1.405, 0.22 - D, 0.305 - D, RIGHT); // reader for cards
      I.use(LAYER.EPOXY, PALE).cap([a, b, e, c], [], F0); I.use(LAYER.BRUSHED, '#c4bfb2'); G().box(0, 0.09, F0, zd, 0, 0.075, BACK | BOTTOM).box(l - 0.09, l, F0, zd, 0, 0.075, BACK | BOTTOM).box(0.09, l - 0.09, zd - 0.045, zd, 0, 0.075, BACK | LEFT | RIGHT);
      I.use(LAYER.STUCCO, '#26231f'); for (const [p, q] of [[s0 - 0.2, s0 + 0.05], [s1 - 0.05, s1 + 0.2]]) box(I, p, q, k === 'S' ? tS - D : tN + 0.04, k === 'S' ? tS - 0.04 : tN + D, F0, z1, 0); // keeps the light of what hangs beside the recess out of it
      // glass door of the office behind it: the west leaf is shut, the east one stands open along the side of the recess
      const q = (x, n = 0.045) => beside(c, e, x, n), wing = [q(0.12), q(0.13, 0.045 + m - 0.1)], fixed = [q(l - 0.095), q(m + 0.003)]; for (const [h, f] of [wing, fixed]) glassLeaf(h, f, zd - 0.05, { tone: '#c4bfb2', layer: LAYER.BRUSHED, w: 0.12, foot: 0.12, pull: 1, grip: [0.71, 1.48], ribbon: 1.257 });
      I.use(LAYER.POWDER, '#8d9191'); for (const [x, y] of [[0.15, 0.34], [l - 0.34, l - 0.15]]) G().box(x, y, zd - 0.11, zd - 0.052, 0.07, 0.12, BACK); for (const [x, y] of [[0.3, 0.5], [l - 0.3, l - 0.5]]) I.tube([[...beside(c, e, x, 0.1), zd - 0.045], [...beside(c, e, y, 0.13), zd - 0.02], [...beside(c, e, (x + y) / 2 + (y - x), 0.08), zd - 0.015]], 0.007, 5);
      const pull = prints.add(60, 60, (g, x, y) => { g.fillStyle = '#c3c8cb'; g.fillRect(0, 0, x, y); line(g, '拉', x / 2, y * 0.42, 32, '#23282b', { align: 'center' }); line(g, 'PULL', x / 2, y * 0.84, 12, '#4a5054', { align: 'center' }); }), s = (s0 + s1) / 2; card(printed, k, s + 0.152, s + 0.228, 1.355, 1.431, 0.0745 - D, pull);
      plan.block([fixed, 0.05], 0, z1).block([wing, 0.03], 0, z1).block([[a, c], 0.02], 0, z1).block([[b, e], 0.02], 0, z1); ways.push([a, b, e, c]); R.beyond(c, e, F0, zd, '#dcdad4', 0.9);
    },
    way(k, s0, s1, D) { passage(k, s0, s1, D); },
    rear() { rear(); },
    mural(k, s0, s1) { stop(k, s0, s1); band(I.use(LAYER.POWDER, INK), sub(k, s0, s1).slice(0, 2), 0, 0.013, F0, F0 + 0.13); lay(k, I.use(LAYER.POWDER, WHITE), s0, s1, F0, Z1); const [a, b] = sub(k, s0, s1, 0.006); R.picture(curtain([{ pts: [a, b], z0: F0 + 0.13, z1: Z1 - 0.03 }]), whirl(1280, 736, 29)); },
    hall(k, s0, s1) { // opening of the hall under the court: a white frame, a white panel over it; its leaves lie folded back on the far side
      const [a, b, l] = sub(k, s0, s1), D = U.t - tN, z1 = 2.8, F = () => face(I, a, b); R.wall(I.use(LAYER.PLASTER, WHITE), a, b, F0, Z1, [[0, l, F0, z1]], D); I.use(LAYER.POWDER, '#e2e3df'); F().box(-0.12, 0, F0, z1 + 0.1, 0, 0.02, BACK | BOTTOM).box(l, l + 0.12, F0, z1 + 0.1, 0, 0.02, BACK | BOTTOM).box(0, l, z1, z1 + 0.1, 0, 0.02, BACK | LEFT | RIGHT);
      I.use(LAYER.GLOSS, '#dfe7e6'); F().box(0.02, l - 0.02, 2.33, z1 - 0.02, -0.2, -0.17, 0); I.use(LAYER.GALV, '#8f9392').tube([[...beside(a, b, l * 0.4, -0.14), z1], [...beside(a, b, l * 0.4, -0.14), 2.25]], 0.012, 6); I.use(LAYER.POWDER, '#c9ccca'); F().box(l * 0.4 - 0.24, l * 0.4 + 0.24, 2.23, 2.27, -0.19, -0.12);
      I.use(LAYER.POUR, '#a39e98').cap(rect(s0, s1, tN, U.t + 0.02), [], F0);
    },
    turn(k, s0, s1, t1, z1) { // bay before the glass door to W2 (link.js): its ceiling lies higher than that of the corridor
      const W1 = [P(s1, tN), P(s1, t1)], E = [P(s0, t1), P(s0, tN)]; for (const [a, b] of [W1, E]) { R.wall(I.use(LAYER.PLASTER, WHITE), a, b, F0, z1); foot(a, b); }
      I.use(LAYER.EPOXY, PALE).cap(rect(s0, s1, tN, t1), [], F0); top.use(LAYER.PLASTER, '#f5f4f1').cap(rect(s0, s1, tN, t1), [], z1, { up: false }); face(top.use(LAYER.PLASTER, WHITE), P(s0, tN), P(s1, tN)).rect(0, s1 - s0, Z1, z1, 0); at(top.use(LAYER.STUCCO, '#54585a')); for (const s of [s0 + 0.65, s0 + 1.85]) top.quad([s - 0.003, z1 - 0.004, tN], [s + 0.003, z1 - 0.004, tN], [s + 0.003, z1 - 0.004, t1], [s - 0.003, z1 - 0.004, t1]);
      bar(k, I.use(LAYER.POWDER, INK), s0 - 0.02, s0, F0, Z1, 0, 0.004); R.beyond(P(s1, t1 + 0.06), P(s0, t1 + 0.06), F0, z1, '#dcdbd6', 0.95); ways.push(rect(s0, s1, tN - 0.02, t1 + 0.02));
    },
    yard(k, s0, s1, open) { // glass door in the north front in a casing of white alloy; its leaves and their pulls belong to the building (wing-bays.js), the glass of a shut one to this room
      const [a, b, l] = sub(k, s0, s1), D = OUT - tN, H = U.head, m = (s0 + s1) / 2, F = () => face(I, a, b); R.wall(I.use(LAYER.PLASTER, WHITE), a, b, F0, Z1, [[0, l, F0, H]], D); I.use(LAYER.EPOXY, PALE).cap(rect(s0, s1, tN, OUT + 0.02), [], F0); exit(k, m, 2.53);
      I.use(LAYER.POWDER, '#e6e8e5'); F().box(0, 0.035, F0, H, -D, 0.012, BACK | BOTTOM | LEFT).box(l - 0.035, l, F0, H, -D, 0.012, BACK | BOTTOM | RIGHT).box(0.035, l - 0.035, H - 0.035, H, -D, 0.012, BACK | TOP | LEFT | RIGHT); I.use(LAYER.STUCCO, '#8d8378').cap(rect(s0 + 0.04, s1 - 0.04, OUT - 0.17, OUT - 0.03), [], F0 + 0.003); // the floor has broken away along the sill
      if (open) { R.gap(P(s0, OUT), P(s1, OUT), F0 - 0.1, H + 0.1); return; }
      R.glazing(P(s0, OUT), P(s1, OUT), 0, l, F0, H, { out: true, cols: 2, w: 0.1, d: 0.05, t: 0.03, tone: ALU }); I.use(LAYER.RUBBER, '#1b1e1f'); for (const [p, q] of [[s0 + 0.16, m - 0.095], [m + 0.095, s1 - 0.16]]) for (const [u, v, z0, z1] of [[p - 0.014, p, 0.16, H - 0.17], [q, q + 0.014, 0.16, H - 0.17], [p - 0.014, q + 0.014, 0.146, 0.16], [p - 0.014, q + 0.014, H - 0.17, H - 0.156]]) lay(k, I, u, v, z0, z1, 0.012 - D); // black seals round the panes
      for (const g of [-1, 1]) { I.use(LAYER.POWDER, '#9a9f9e'); F().box(l / 2 + g * 0.42 - 0.13, l / 2 + g * 0.42 + 0.13, H - 0.13, H - 0.075, -D, 0.05 - D, BACK).box(l / 2 + g * 0.6 - 0.012, l / 2 + g * 0.6 + 0.012, H - 0.09, H - 0.075, 0.03 - D, 0.2 - D, 0); } // closers
    },
  };
  /** Passage that leaves the corridor at a right angle: walls, floor, ceiling, lamps lying across it. */
  function passage(k, s0, s1, D) {
    const g = k === 'S' ? -1 : 1, t0 = k === 'S' ? tS : tN, t1 = t0 + g * D, q = k === 'S' ? [[s0, t0], [s0, t1], [s1, t1], [s1, t0]] : [[s1, t0], [s1, t1], [s0, t1], [s0, t0]], old = s0 > K.steel.s, tone = old || k === 'N' ? WHITE : '#e6ddca', ring = q.map((p) => P(...p));
    for (let i = 0; i < 3; i++) { R.wall(I.use(LAYER.PLASTER, tone), ring[i], ring[i + 1], F0, Z1); if (old) foot(ring[i], ring[i + 1]); else band(I.use(k === 'S' ? LAYER.BRUSHED : LAYER.POWDER, k === 'S' ? OLD : INK), [ring[i], ring[i + 1]], 0, 0.014, F0, F0 + 0.13); }
    I.use(LAYER.EPOXY, old ? '#b9b2a6' : PALE).cap(ring, [], F0); top.use(LAYER.PLASTER, '#e6e5e0').cap(ring, [], Z1, { up: false }); const m = (s0 + s1) / 2, half = Math.min(0.62, (s1 - s0) / 2 - 0.15);
    for (let x = 1.7; x < D - 0.5; x += 2.4) { const t = t0 + g * x; top.use(LAYER.GLOW, '#fff8ea'); box(top, m - half, m + half, t - 0.05, t + 0.05, Z1 - 0.014, Z1 - 0.006, TOP); top.use(LAYER.STUCCO, '#54585a'); box(top, s0, s1, t + 0.6, t + 0.61, Z1 - 0.0045, Z1 - 0.004, TOP); }
    ways.push(k === 'S' ? rect(s0, s1, t1, t0 + 0.02) : rect(s0, s1, t0 - 0.02, t1));
    return ring;
  }
  /** Blue sign of the lavatories: a man, a woman and an arrow which way to go, to the left and to the right. */
  const LAVATORY = () => (LAVATORY.uv ||= [1, -1].map((m) => prints.add(110, 168, (g, x, y) => { g.fillStyle = '#16245c'; g.fillRect(0, 0, x, y); g.fillStyle = g.strokeStyle = '#f3f6f8'; for (const [c, wide] of [[32, 7], [76, 16]]) { g.beginPath(); g.arc(c, 24, 10, 0, 7); g.fill(); g.beginPath(); g.moveTo(c - 9, 38); g.lineTo(c + 9, 38); g.lineTo(c + wide, 74); g.lineTo(c - wide, 74); g.closePath(); g.fill(); g.fillRect(c - 7, 74, 5, 26); g.fillRect(c + 2, 74, 5, 26); } g.lineWidth = 6; g.beginPath(); g.moveTo(x / 2 + 20 * m, 134); g.lineTo(x / 2 - 18 * m, 134); g.moveTo(x / 2 - 3 * m, 119); g.lineTo(x / 2 - 19 * m, 134); g.lineTo(x / 2 - 3 * m, 149); g.stroke(); })));
  /** One that stands square out of the side of a passage at s, t and reaches 0.25 m along s; turned: whoever walks south sees the arrow point to the right. */
  const flag = (s, t, g, turned) => { const uv = LAVATORY(), [a0, a1] = [Math.min(s, s + g * 0.25), Math.max(s, s + g * 0.25)], z0 = F0 + 2, z1 = z0 + 0.4, n = 0.018; box(I.use(LAYER.POWDER, '#16245c'), a0, a1, t - 0.014, t + 0.014, z0, z1, 0); printed.push([P(a0, t + n), P(a1, t + n), z0, z1, uv[turned]], [P(a1, t - n), P(a0, t - n), z0, z1, uv[1 - turned]]); };
  /** The passage at the outer end, bent like a Z, past the lavatories to the door of the laboratory. */
  function rear() {
    const { ring: q, doors, wc, lamps, cabinets, red: [rs, rt], hydrant: [h0, h1] } = K.rear, ring = on(q), num = (a, b) => a - b, piece = (i) => { const [p, r] = [q[i], q[i + 1]], j = Math.abs(r[1] - p[1]) > Math.abs(r[0] - p[0]) ? 1 : 0; return { a: ring[i], b: ring[i + 1], l: dist(ring[i], ring[i + 1]), d: (u) => Math.abs(u - p[j]) }; };
    const N = q.length - 1, floor = (r) => { I.use(LAYER.EPOXY, '#bdb8af').cap(r, [], F0 - 0.001); ways.push(r); };
    for (let i = 0; i < N; i++) {
      const { a, b, l, d } = piece(i), o = doors.filter((x) => x[0] === i).map(([, u, v, h]) => [...[d(u), d(v)].sort(num), F0, F0 + h]), way = i === 8; if (way) o.push([d(wc[0]), d(wc[1]), F0, F0 + wc[2]]); R.wall(I.use(LAYER.PLASTER, WHITE), a, b, F0, Z1, o, way ? 0.3 : 0.05);
      let x = 0; for (const [u, v] of [...o, [l, l]]) { if (u > x + 0.02) foot(beside(a, b, x), beside(a, b, u)); x = v; }
      for (const [u, v, , h] of o) { // frames; the lavatories stay dark
        const F = face(way ? I.use(LAYER.VENEER, '#7d6146') : I.use(LAYER.POWDER, '#dcd9d0'), a, b); F.box(u, u + 0.05, F0, h, -0.05, 0.018, BACK | BOTTOM).box(v - 0.05, v, F0, h, -0.05, 0.018, BACK | BOTTOM).box(u, v, h - 0.05, h, -0.05, 0.019, BACK);
        if (way) { face(I.use(LAYER.STUCCO, '#3b352f'), a, b).rect(u, v, F0, h, -0.3); plan.block([[beside(a, b, u, -0.1), beside(a, b, v, -0.1)], 0.04], 0, Z1); } else R.beyond(beside(a, b, u, -0.05), beside(a, b, v, -0.05), F0, h, '#d3d1ca', 0.8);
        floor([[u, 0.02], [v, 0.02], [v, way ? -0.3 : -0.05], [u, way ? -0.3 : -0.05]].map(([y, n]) => beside(a, b, y, n)));
      }
    }
    I.use(LAYER.EPOXY, '#bdb8af').cap(ring, [], F0); top.use(LAYER.PLASTER, '#e6e5e0').cap(ring, [], Z1, { up: false }); ways.push([...ring.slice(0, -1), P(q[N][0], q[N][1] + 0.02), P(q[0][0], q[0][1] + 0.02)]);
    top.use(LAYER.STUCCO, '#8d908e'); for (const [s0, s1, t0, t1] of [[q[0][0], q[N][0], q[1][1], tS], [q[N][0], q[8][0], q[8][1], q[9][1]], [q[N][0], q[4][0], q[1][1], q[5][1]], [q[3][0], q[4][0], q[3][1], q[1][1]]]) { for (let s = Math.ceil(s0 / 0.6) * 0.6; s < s1; s += 0.6) box(top, s - 0.004, s + 0.004, t0, t1, Z1 - 0.0045, Z1 - 0.004, TOP); for (let t = Math.ceil(t0 / 0.6) * 0.6; t < t1; t += 0.6) box(top, s0, s1, t - 0.004, t + 0.004, Z1 - 0.0045, Z1 - 0.004, TOP); }
    for (const [s, t, h, along] of lamps) R.strip(s, t, Z1 - 0.014, h * 2, 0.1, 34, '#fff8ea', !along);
    flag(q[N][0], q[9][1] + 0.14, -1, 1);
    cabinets.forEach(([s0, s1, t0, t1], i) => { // grey bodies with turquoise edges, the lower half of the front turquoise as well
      const z = F0 + 0.95, teal = '#2f8f97'; I.use(LAYER.POWDER, '#bfc1bb'); box(I, s0, s1, t0, t1, F0 + 0.07, z, TOP); I.use(LAYER.POWDER, teal); box(I, s0 - 0.004, s1 + 0.004, t0 - 0.004, t1 + 0.004, z - 0.05, z, BOTTOM | TOP); I.use(LAYER.POWDER, '#cfd1cb'); box(I, s0, s1, t0, t1, z, z + 0.012, BOTTOM); I.use(LAYER.POWDER, teal); if (i) box(I, s0, s1, t0 + 0.7, t1 + 0.002, z + 0.012, z + 0.016, BOTTOM); else box(I, s0 + 0.02, s1 - 0.02, t1, t1 + 0.004, F0 + 0.1, F0 + 0.5, BACK);
      I.use(LAYER.STUCCO, '#3a3e3f'); if (i) box(I, s1, s1 + 0.006, t0 + 0.12, t0 + 0.16, F0 + 0.5, F0 + 0.62, LEFT); else box(I, (s0 + s1) / 2 - 0.03, (s0 + s1) / 2 + 0.03, t1 + 0.004, t1 + 0.01, F0 + 0.58, F0 + 0.62, BACK); for (const s of [s0 + 0.05, s1 - 0.05]) for (const t of [t0 + 0.05, t1 - 0.05]) box(I, s - 0.03, s + 0.03, t - 0.03, t + 0.03, F0, F0 + 0.07, TOP | BOTTOM); plan.block(rect(s0, s1, t0, t1), 0, 1);
    });
    box(I.use(LAYER.GLOSS, '#c0281f'), rs - 0.17, rs + 0.17, rt - 0.24, rt + 0.24, F0, F0 + 0.6, BOTTOM); box(I.use(LAYER.POWDER, '#8f1d17'), rs - 0.18, rs + 0.18, rt - 0.25, rt + 0.25, F0 + 0.5, F0 + 0.53); plan.block([[P(rs, rt - 0.1), P(rs, rt + 0.1)], 0.16], 0, 0.7);
    { const [, y, , z] = cabinets[0], dash = (s, t, a) => { const [x, yy] = P(s, t); for (const e of [-1, 1]) { I.use(LAYER.RUBBER, e > 0 ? '#1d1f20' : '#e8b81f'); I.at(x, yy, w.ux * Math.cos(a) + w.uy * Math.sin(a), w.uy * Math.cos(a) - w.ux * Math.sin(a), F0).box(e > 0 ? 0 : -0.06, e > 0 ? 0.06 : 0, 0, 0.004, -0.025, 0.025, BOTTOM); } }; for (let t = z - 0.4; t < rt + 0.6; t += 0.36) dash(y + 0.2, t, Math.PI / 2); for (let s = q[0][0] + 0.2; s < y + 0.1; s += 0.36) dash(s, rt + 0.55, 0); } // tape on the floor round what stands in the corner
    { // hydrant in the west wall, a button and a bell; signs of the way out near the floor
      const { a, b, d } = piece(4), u = d(h1), v = d(h0), m = (v < u ? v : u) - 0.3; printed.push(...hydrant(I, prints, a, b, Math.min(u, v), Math.max(u, v), F0 + 0.13, F0 + 1.72, F0 + 0.68)); alarm(I, a, b, m, F0);
      for (const [i, y, turn] of [[5, 124.85, 1], [6, 13, 0]]) { const { a: e, b: f, d: g } = piece(i), x = g(y); face(I.use(LAYER.POWDER, '#8c918f'), e, f).box(x - 0.18, x + 0.18, 0.42, 0.59, 0, 0.012, BACK); shining.push([beside(e, f, x - 0.165, 0.0165), beside(e, f, x + 0.165, 0.0165), 0.432, 0.578, EXIT[turn]]); }
    }
  }
  for (const [k, list] of [['N', K.north], ['S', K.south]]) {
    let s = E0; const holes = k === 'S' ? [K.wash] : [];
    [...list].sort((a, b) => a[1] - b[1]).forEach((q, i, all) => { if (q[1] > s + 0.01) plain(k, s, q[1], holes); const by = (n, d) => all[n]?.[0] === 'steel' && d < 0.01; open = [by(i - 1, q[1] - s), by(i + 1, all[i + 1]?.[1] - q[2])]; KIND[q[0]](k, q[1], q[2], ...q.slice(3)); s = q[2]; });
    plain(k, s, k === 'S' ? s8 : s9, holes);
  }

  // ---------------------------------------------------------------- on the walls
  K.screens.forEach(([k, s0, s1, z0, z1, lit], i) => { I.use(LAYER.POWDER, '#101214'); bar(k, I, s0 - 0.03, s1 + 0.03, z0 - 0.03, z1 + 0.03, 0.012, 0.075); if (lit) card(shining, k, s0, s1, z0, z1, 0.079, PAGES[i % 4]); else lay(k, I.use(LAYER.GLOSS, '#0b0d10'), s0, s1, z0, z1, 0.079); });
  for (const [k, s] of K.tablets) { bar(k, I.use(LAYER.POWDER, '#17191b'), s - 0.1, s + 0.1, 1.33, 1.6, 0, 0.022); lay(k, I.use(LAYER.GLOSS, '#0c0f12'), s - 0.088, s + 0.088, 1.35, 1.58, 0.026); bar(k, I.use(LAYER.POWDER, '#17191b'), s - 0.035, s + 0.035, 1.14, 1.3, 0, 0.03); }
  for (const [k, s, z] of K.signs) exit(k, s, z);
  for (const [k, s] of K.bells) { const { a, b, d } = SIDE[k]; alarm(I, a, b, d(s), F0); }
  for (const [k, s, z] of K.switches) bar(k, I.use(LAYER.POWDER, '#f3f3f0'), s - 0.043, s + 0.043, z - 0.043, z + 0.043, 0, 0.01);
  for (const [k, s, z] of K.plates) { bar(k, I.use(LAYER.BRUSHED, '#8d9698'), s - 0.1, s + 0.1, z - 0.065, z + 0.065, 0, 0.01); card(printed, k, s - 0.095, s + 0.095, z - 0.06, z + 0.06, 0.0136, (K.plates.uv ||= prints.add(150, 95, (g, x, y) => { g.clearRect(0, 0, x, y); g.fillStyle = '#e8ecec'; g.fillRect(14, 30, 62, 8); g.fillRect(14, 50, 44, 6); g.lineWidth = 6; g.strokeStyle = '#c3281f'; g.beginPath(); g.arc(112, 47, 24, 0, 7); g.moveTo(95, 30); g.lineTo(129, 64); g.stroke(); }))); }
  for (const [k, s0, s1] of K.hydrants) { I.use(LAYER.STUCCO, '#8f9391'); for (const [p, q, z0, z1] of [[s0, s0 + 0.006, 0.24, 1.79], [s1 - 0.006, s1, 0.24, 1.79], [s0, s1, 1.784, 1.79], [s0, s1, 0.24, 0.246]]) lay(k, I, p, q, z0, z1, 0.0042); for (const z of [1.555, 0.575]) card(printed, k, s0 + 0.12, s0 + 0.36, z, z + 0.11, 0.006, red()); }
  for (const z of [1.395, 0.445]) card(printed, 'S', K.hose, K.hose + 0.24, z, z + 0.11, 0.006, red()); // a third one beside the blue panel, without a visible door
  function red() { return (red.uv ||= prints.add(120, 56, (g, x, y) => { g.clearRect(0, 0, x, y); line(g, '消火栓', x / 2, y / 2, 34, '#a8352b', { align: 'center', wide: x * 0.95 }); })); }
  { // niche for rinsing the eyes, its green sign, the shower hanging before it
    const [s0, s1, z0, z1] = K.wash, s = (s0 + s1) / 2; bar('S', I.use(LAYER.PLASTER, '#dfe1dd'), s0, s1, z0, z1, -0.14, -0.13, BACK); bar('S', I.use(LAYER.POWDER, '#2f8f5b'), s - 0.1, s + 0.06, z0 + 0.06, z0 + 0.42, -0.12, -0.03); I.use(LAYER.GLOSS, '#e4efe9').cyl(...beside(SIDE.S.a, SIDE.S.b, SIDE.S.d(s + 0.13), -0.07), z0, z0 + 0.24, 0.04, 0.04, 14);
    card(printed, 'S', s0 + 0.09, s1 - 0.09, z1 + 0.01, z1 + 0.29, 0.006, prints.add(140, 160, (g, x, y) => { g.fillStyle = '#1f8a4c'; g.fillRect(0, 0, x, y); g.strokeStyle = g.fillStyle = '#f2f6f2'; g.lineWidth = 6; g.beginPath(); g.ellipse(x / 2, y * 0.32, 34, 17, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(x / 2, y * 0.32, 8, 0, 7); g.fill(); for (const d of [-26, 0, 26]) { g.beginPath(); g.moveTo(x / 2 + d, y * 0.5); g.lineTo(x / 2 + d * 0.6, y * 0.62); g.stroke(); } line(g, '洗眼器', x / 2, y * 0.82, 30, '#f2f6f2', { align: 'center' }); }));
    const [u, v, h] = K.shower, p = P(u, v); I.use(LAYER.BRUSHED, '#7c8182').tube([[...p, Z1], [...p, h + 0.05]], 0.011, 8).cyl(...p, h, h + 0.05, 0.115, 0.05, 20, { bottom: true });
  }
  box(I.use(LAYER.GLOSS, '#c0281f'), K.red - 0.23, K.red + 0.23, tS + 0.03, tS + 0.29, F0, F0 + 0.62, BOTTOM); box(I.use(LAYER.POWDER, '#8f1d17'), K.red - 0.24, K.red + 0.24, tS + 0.02, tS + 0.3, F0 + 0.5, F0 + 0.53); plan.block([[P(K.red - 0.1, tS + 0.16), P(K.red + 0.1, tS + 0.16)], 0.16], 0, 0.7);
  card(printed, 'N', ...K.plan, 1.36, 2.08, 0.012, prints.add(384, 294, (g, x, y) => { // plan of W2: a generic one
    g.fillStyle = '#f4f4f1'; g.fillRect(0, 0, x, y); g.fillStyle = RIBBON; g.fillRect(0, 0, x, 44); line(g, 'W2', 14, 23, 30, '#ffffff'); g.lineWidth = 2; const r = rnd(77);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const u = 22 + i * 38, v = 84 + j * 92; g.fillStyle = ['#f4c7a2', '#f2b8b1', '#f8e2b0', '#cfe0ef', '#e9e6df'][Math.floor(r() * 5)]; g.fillRect(u, v, 36, 58); g.strokeStyle = '#8b9094'; g.strokeRect(u, v, 36, 58); } g.fillStyle = '#dfe7ea'; g.fillRect(22, 144, 340, 30); g.fillStyle = '#c3281f'; g.beginPath(); g.arc(70, 159, 7, 0, 7); g.fill(); for (let i = 0; i < 4; i++) { g.fillStyle = '#7f868a'; g.fillRect(24 + i * 88, 252, 60, 7); g.fillRect(24 + i * 88, 266, 44, 5); }
  }));
  card(printed, 'S', K.label - 0.42, K.label + 0.3, 1.36, 1.52, 0.005, prints.add(300, 66, (g, x, y) => { g.clearRect(0, 0, x, y); line(g, '嗨呗天地', 4, y * 0.34, 32, RIBBON); line(g, 'Highbay', 4, y * 0.78, 22, RIBBON); g.strokeStyle = RIBBON; g.lineWidth = 5; g.beginPath(); g.moveTo(292, y / 2); g.lineTo(196, y / 2); g.moveTo(212, y / 2 - 13); g.lineTo(197, y / 2); g.lineTo(212, y / 2 + 13); g.stroke(); }));
  { // on the wall of the passage to the north: which rooms lie there
    const q = K.north.find((x) => x[0] === 'way'); const t = tN - (K.north.find((x) => x[0] === 'closet')?.[3] ?? 0); printed.push([P(q[2] - 0.006, t + 0.02), P(q[2] - 0.006, t + 1.32), 1.3, 1.66, prints.add(400, 110, (g, x, y) => { g.clearRect(0, 0, x, y); line(g, 'W2', 4, y * 0.72, 40, RIBBON); g.strokeStyle = RIBBON; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(76, y * 0.72); g.lineTo(104, y * 0.72); g.lineTo(104, y * 0.52); g.lineTo(396, y * 0.52); g.stroke(); line(g, '133-136', 128, y * 0.24, 40, RIBBON); })]);
  }

  // ---------------------------------------------------------------- across the corridor
  top.use(LAYER.BRUSHED, '#c9cccb'); box(top, K.joint - 0.07, K.joint + 0.07, tS, tN, Z1 - 0.012, Z1 - 0.004, TOP); for (const q of K.hung) hang(...q); // aluminium joint, signs
  { // white glass door, almost as high as the corridor: a fixed panel on the north side, one leaf shut, the other open; before it a place to keep clear
    const { s, shut: [c0, c1], free, panel, leaf, head } = K.glass, tone = '#eceeeb', o = { pull: 1, tone, w: 0.12, foot: 0.13, grip: [0.7, 2], ribbon: 1.23 }; I.use(LAYER.POWDER, tone); box(I, s - 0.05, s + 0.05, tS, c0, F0, head, BOTTOM | TOP | BACK); box(I, s - 0.05, s + 0.05, c0, free + 0.02, leaf + 0.01, head, TOP | BACK | FRONT); box(I, s - 0.05, s + 0.05, free + 0.02, panel, F0, head, BOTTOM | TOP);
    for (const [g, m] of [[-1, 1], [1, 0]]) { const e = s + g * 0.03, q = (t0, t1, z0, z1) => (m ? I.quad([e, z0, t0], [e, z0, t1], [e, z1, t1], [e, z1, t0]) : I.quad([e, z0, t1], [e, z0, t0], [e, z1, t0], [e, z1, t1])); at(I.use(LAYER.POWDER, WHITE)); q(tS, tN, head, Z1); q(panel, tN, F0, head); at(I.use(LAYER.POWDER, INK)); const f = s + g * 0.043; if (m) I.quad([f, F0, panel], [f, F0, tN], [f, F0 + 0.13, tN], [f, F0 + 0.13, panel]); else I.quad([f, F0, tN], [f, F0, panel], [f, F0 + 0.13, panel], [f, F0 + 0.13, tN]); }
    at(I.use(LAYER.POWDER, tone)).quad([s - 0.05, head, tN], [s + 0.05, head, tN], [s + 0.05, head, tS], [s - 0.05, head, tS]);
    const a = [P(s, c0), P(s, c1)], b = [P(s + 0.03, free), P(s + 0.97, free + 0.1)]; glassLeaf(...a, leaf, o); glassLeaf(...b, leaf, o); plan.block([a, 0.04], 0, Z1).block([b, 0.03], 0, Z1).block([[P(s, panel - 0.03), P(s, tN)], 0.05], 0, Z1);
    I.use(LAYER.STUCCO, '#25292b'); const [p, q, u, v] = [s - 1.95, s - 0.2, 20.35, 21.2]; for (const [a, b, c, d] of [[p, q, u, u + 0.02], [p, q, v - 0.02, v], [p, p + 0.02, u, v], [q - 0.02, q, u, v]]) at(I).quad([a, F0 + 0.004, d], [b, F0 + 0.004, d], [b, F0 + 0.004, c], [a, F0 + 0.004, c]);
  }
  { // door in dark steel in a white wall: one leaf shut, the other open, the lower half of their glass frosted; a sign over it
    const { s, t: [c0, c1], leaf, head } = K.steel, f = 0.12, m = (c0 + c1) / 2, metal = () => I.use(LAYER.BRUSHED, '#a5a29b'), wall = (e, t0, t1, z0, z1, g) => (g < 0 ? I.quad([e, z0, t0], [e, z0, t1], [e, z1, t1], [e, z1, t0]) : I.quad([e, z0, t1], [e, z0, t0], [e, z1, t0], [e, z1, t1]));
    for (const g of [-1, 1]) { at(I.use(LAYER.POWDER, WHITE)); const e = s + g * 0.06; wall(e, tS, c0 + 0.01, F0, Z1, g); wall(e, c1 - 0.01, tN, F0, Z1, g); wall(e, c0 + 0.01, c1 - 0.01, head - 0.01, Z1, g); }
    metal(); box(I, s - 0.09, s + 0.09, c0, c0 + f, F0, head, BOTTOM | TOP); box(I, s - 0.09, s + 0.09, c1 - f, c1, F0, head, BOTTOM | TOP); box(I, s - 0.09, s + 0.09, c0 + f, c1 - f, leaf + 0.01, head, TOP); at(metal()).quad([s - 0.09, head, c1], [s + 0.09, head, c1], [s + 0.09, head, c0], [s - 0.09, head, c0]);
    const o = { tone: '#adaba5', layer: LAYER.BRUSHED, w: 0.1, foot: 0.12, pull: 1, grip: [0.72, 2.08], ribbon: 1.255, frost: true }, a = [P(s, c0 + f), P(s, m - 0.004)], b = [P(s + 0.1, c1 - f - 0.01), P(s + 1.2, c1 - f + 0.05)]; for (const l of [a, b]) { glassLeaf(...l, leaf, o); plan.block([l, 0.03], 0, head); } plan.block([[P(s, tS), P(s, c0 + f)], 0.06], 0, head).block([[P(s, c1 - f), P(s, tN)], 0.06], 0, head);
    I.use(LAYER.POWDER, '#8d9191'); for (const [t0, t1] of [[m - 0.42, m - 0.04], [m + 0.04, m + 0.42]]) box(I, s - 0.14, s - 0.09, t0, t1, leaf + 0.02, leaf + 0.085, 0); hang(s - 0.45, m, 2.58); box(I.use(LAYER.POWDER, '#e2e4e1'), s - 0.075, s - 0.06, tS + 0.1, tS + 0.19, 1.4, 1.49, FRONT);
  }
  { // roller shutter: its case under the ceiling with a blue face over a pale sill, posts with its rails at the walls; on their sides a yellow strip that forbids to put things here, a switch with a key; the field to keep clear marked in yellow and black
    const [s0, s1] = K.shutter, [f0, f1] = K.field, z = Z1 - 0.145, red = '#b3261d', ban = (g, w2, h, x, y, r) => { g.fillStyle = '#f0c419'; g.fillRect(0, 0, w2, h); g.strokeStyle = '#c3281f'; g.lineWidth = r / 4; g.beginPath(); g.arc(x, y, r, 0, 7); g.moveTo(x - r * 0.7, y - r * 0.7); g.lineTo(x + r * 0.7, y + r * 0.7); g.stroke(); };
    I.use(LAYER.POWDER, '#2a68b2'); box(I, s0, s0 + 0.27, tS, tN, z, Z1, TOP); I.use(LAYER.POWDER, '#d9d8cd'); box(I, s0 + 0.004, s0 + 0.266, tS + 0.12, tN - 0.12, z - 0.045, z, TOP); I.use(LAYER.STUCCO, '#4a4f50'); box(I, s0 + 0.16, s0 + 0.2, tS + 0.12, tN - 0.12, z - 0.049, z - 0.045, TOP);
    const strip = prints.add(44, 352, (g, x, y) => { ban(g, x, y, x / 2, 24, 15); [...'防火卷帘禁止堆物'].forEach((c, i) => line(g, c, x / 2, 66 + i * 37, 32, red, { align: 'center' })); });
    for (const [t, e, hide] of [[tS, 1, BACK], [tN, -1, FRONT]]) {
      const to = (d) => [Math.min(t, t + e * d), Math.max(t, t + e * d)], n = t + e * 0.1225, l = [P(s0 + 0.05, n), P(s0 + 0.15, n)]; I.use(LAYER.POWDER, '#e4e4da'); box(I, s0, s1 - 0.1, ...to(0.12), F0, z, BOTTOM | TOP | hide); box(I, s1 - 0.1, s1, ...to(0.19), F0, z, BOTTOM | TOP | hide); plan.block(rect(s0, s1, ...to(0.16)), 0, Z1); printed.push([...(e > 0 ? l : l.reverse()), 0.55, 1.35, strip]);
    }
    I.use(LAYER.BRUSHED, '#989e9d'); box(I, s0 + 0.07, s0 + 0.14, tS + 0.12, tS + 0.134, 1.53, 1.64, BACK); bar('S', I.use(LAYER.POWDER, '#2a2d2e'), s0 - 0.12, s0 - 0.07, 1.42, 1.53, 0, 0.022);
    const dash = (p, q, u, v, n) => { const l = Math.max(q - p, v - u), k = Math.max(1, Math.round(l / 0.11)); for (let i = 0; i < k; i++) { I.use(LAYER.RUBBER, i % 2 ? '#1d1f20' : '#e8b81f'); if (n) box(I, p + ((q - p) * i) / k, p + ((q - p) * (i + 1)) / k, u, v, F0, F0 + 0.004, BOTTOM | LEFT | RIGHT); else box(I, p, q, u + ((v - u) * i) / k, u + ((v - u) * (i + 1)) / k, F0, F0 + 0.004, BOTTOM | BACK | FRONT); } };
    dash(f0, f0 + 0.05, tS + 0.03, tN - 0.03, 0); dash(f1 - 0.05, f1, tS + 0.16, tN - 0.16, 0); for (const [d, p, q] of [[0.03, f0 + 0.05, s0], [0.16, s1, f1 - 0.05]]) { dash(p, q, tS + d, tS + d + 0.05, 1); dash(p, q, tN - d - 0.05, tN - d, 1); }
    const tape = prints.add(420, 72, (g, x, y) => { ban(g, x, y, 38, y / 2, 22); line(g, '防火卷帘 禁止堆物', 74, y / 2, 38, red, { wide: x - 88 }); });
    { const h = F0 + 0.006, m = 20.115, u = (f0 + f1) / 2; printed.push([[[...P(u - 0.068, m - 0.395), h], [...P(u - 0.068, m + 0.395), h], [...P(u + 0.068, m + 0.395), h]], tape]); } // read on the way out
  }
  { // behind the shutter: hydrant, bell, a sign of frosted glass between two posts, doors; then the wall steps back; an end wall with a door for goods, a pier beside it
    const { a, b, d } = SIDE.S, [h0, h1, z0, z1, zm] = V.hydrant, wall = (...l) => { for (let i = 1; i < l.length; i++) { const p = P(...l[i - 1]), q = P(...l[i]); R.wall(I.use(LAYER.PLASTER, WHITE), p, q, F0, Z1); foot(p, q); } };
    wall([s8, tS], [s8, t8], [E1, t8], [E1, t9], [s9, t9], [s9, tN]); printed.push(...hydrant(I, prints, a, b, d(h0), d(h1), F0 + z0, F0 + z1, F0 + zm)); alarm(I, a, b, d(V.bell), F0);
    { // sign of the lavatories at the corner of their passage: a plate bent to an edge
      const s = K.rear.ring[K.rear.ring.length - 1][0] + 0.01, l = [P(s, tS), P(s + 0.065, tS + 0.14), P(s + 0.13, tS)], uv = LAVATORY(); I.use(LAYER.POWDER, '#16245c'); for (const i of [0, 1]) { const m = dist(l[i], l[i + 1]); face(I, l[i], l[i + 1]).rect(0, m, 2.08, 2.38, 0); printed.push([beside(l[i], l[i + 1], 0, 0.004), beside(l[i], l[i + 1], m, 0.004), 2.08, 2.38, uv[i]]); } I.cap(ccw(l), [], 2.38).cap(ccw(l), [], 2.08, { up: false });
    }
    { const [s0, s1, y0, y1] = V.sign; I.use(LAYER.POWDER, '#e3dcbd'); for (const s of [s0, s1 - 0.075]) bar('S', I, s, s + 0.075, F0 + y0 - 0.02, F0 + y1 + 0.03, 0, 0.06); bar('S', I.use(LAYER.GLOSS, '#cdd8d4'), s0 + 0.07, s1 - 0.07, F0 + y0, F0 + y1, 0.03, 0.036);
      card(printed, 'S', s0 + 0.09, s1 - 0.09, F0 + y0 + 0.32, F0 + y1 - 0.18, 0.04, prints.add(110, 172, (g, x, y) => { g.clearRect(0, 0, x, y); g.fillStyle = g.strokeStyle = '#5a6266'; g.lineWidth = 4; [-Math.PI / 2, 0, Math.PI].forEach((q, i) => { const m = 24 + i * 44, u = Math.cos(q), v = Math.sin(q); g.beginPath(); g.moveTo(26 - 13 * u, m - 13 * v); g.lineTo(26 + 13 * u, m + 13 * v); g.moveTo(26 + 5 * u - 8 * v, m + 5 * v + 8 * u); g.lineTo(26 + 13 * u, m + 13 * v); g.lineTo(26 + 5 * u + 8 * v, m + 5 * v - 8 * u); g.stroke(); if (i % 2) g.strokeRect(60, m - 13, 26, 26); else for (const c of [64, 82]) { g.beginPath(); g.arc(c, m - 11, 4.5, 0, 7); g.fill(); g.fillRect(c - 5, m - 5, 10, 19); } }); for (const [u, l] of [[14, 40], [60, 34]]) g.fillRect(u, 150, l, 5); })); }
    { const [s0, s1, y0, y1] = V.plate; bar('S', I.use(LAYER.BRUSHED, '#8f9596'), s0, s1, F0 + y0, F0 + y1, 0, 0.012); }
    door(I, a, b, d(V.wood[0]), d(V.wood[1]), F0, V.wood[2], { back: -0.02, tone: '#cda883', layer: LAYER.VENEER, frame: '#c9ccca' }); door(I, a, b, d(V.metal[0]), d(V.metal[1]), F0, V.metal[2], { back: -0.02, tone: '#dfe2e2', frame: '#c4c9c9' });
    { // end wall: door with its closer, papers on and beside it, a bell on a conduit, a grille, two cameras; one plain notice asks to keep the place free
      const [p, q, h] = V.door, e = P(E1, t8), f = P(E1, t9), x = (t) => t - t8, F = () => face(I, e, f), sheet = (t, w2, y0, y1, uv) => printed.push([beside(e, f, x(t) - w2 / 2, 0.026), beside(e, f, x(t) + w2 / 2, 0.026), F0 + y0, F0 + y1, uv]), page = prints.add(120, 84, (g, w2, y) => { g.fillStyle = '#e9ecee'; g.fillRect(0, 0, w2, y); g.fillStyle = '#7f97b8'; g.fillRect(6, 6, w2 - 12, 9); g.fillStyle = '#a8aeb2'; for (let i = 0; i < 5; i++) g.fillRect(8, 23 + i * 11, (w2 - 16) * (i % 3 === 2 ? 0.5 : 0.92), 4); });
      door(I, e, f, x(p), x(q), F0, h, { back: -0.02, tone: '#e4e8e8', frame: '#cfd4d4' }); I.use(LAYER.POWDER, '#8d9191'); F().box(x(q) - 0.36, x(q) - 0.12, F0 + h - 0.1, F0 + h - 0.03, 0.02, 0.07, BACK); sheet((p + q) / 2, 0.34, 1.44, 1.67, page); sheet((p + q) / 2, 0.34, 1.02, 1.25, prints.add(120, 84, (g, w2, y) => { g.fillStyle = '#2f5f9b'; g.fillRect(0, 0, w2, y); g.fillStyle = '#c93a2c'; g.fillRect(7, 7, w2 - 14, y - 14); g.fillStyle = '#e4a08f'; for (let i = 0; i < 4; i++) g.fillRect(14, 18 + i * 14, 40 + 14 * (i % 3), 5); }));
      sheet(18.74, 0.3, 1.44, 1.66, prints.add(100, 74, (g, w2, y) => { g.fillStyle = '#ead64a'; g.fillRect(0, 0, w2, y); g.fillStyle = '#4c4a30'; for (const [i, l] of [[0, 70], [1, 48]]) g.fillRect((w2 - l) / 2, 22 + i * 20, l, 9); })); sheet(18.74, 0.42, 0.98, 1.27, page); sheet(20.5, 0.4, 0.93, 1.25, prints.add(150, 120, (g, w2, y) => { g.fillStyle = '#eef3f5'; g.fillRect(0, 0, w2, y); line(g, '禁止堆', w2 / 2, y * 0.3, 40, '#2b4f63', { align: 'center' }); line(g, '放物品', w2 / 2, y * 0.72, 40, '#2b4f63', { align: 'center' }); })); F().box(x(20.41), x(20.5), F0 + 1.31, F0 + 1.4, 0, 0.03, BACK);
      { const [t0, t1, y0, y1] = V.grille; I.use(LAYER.POWDER, '#c9cccb'); F().box(x(t0), x(t1), F0 + y0, F0 + y1, 0, 0.012, BACK); I.use(LAYER.STUCCO, '#6b7172'); for (let y = y0 + 0.05; y < y1 - 0.04; y += 0.04) F().rect(x(t0) + 0.03, x(t1) - 0.03, F0 + y, F0 + y + 0.018, 0.0155); }
      { const m = x((p + q) / 2), o = (n, z) => [...beside(e, f, m, n), z]; I.use(LAYER.GALV, '#a4a8a8').tube([o(0.02, F0 + 2.36), o(0.02, Z1)], 0.011, 6).use(LAYER.GLOSS, '#b9bdb8').tube([o(0, F0 + 2.32), o(0.05, F0 + 2.32)], 0.075, 18).use(LAYER.POWDER, '#b3352b').tube([o(0.05, F0 + 2.32), o(0.062, F0 + 2.32)], 0.04, 14); top.use(LAYER.POWDER, '#dfe2df'); for (const t of [20.12, 20.36]) top.cyl(...P(E1 - 0.4, t), Z1 - 0.045, Z1, 0.05, 0.05, 14, { top: false }).use(LAYER.GLOSS, '#15181a').cyl(...P(E1 - 0.4, t), Z1 - 0.08, Z1 - 0.045, 0.02, 0.042, 14, { top: false, bottom: true }).use(LAYER.POWDER, '#dfe2df'); }
    }
    { // red cabinet in the corner before the pier, its place marked on the floor; boards that lean at the wall
      const [s0, s1, t0, h] = V.cabinet; I.use(LAYER.POWDER, '#9c211c'); box(I, s0, s1, t0, tN - 0.03, F0, F0 + h, BOTTOM); I.use(LAYER.POWDER, '#7c1814'); box(I, s0 - 0.003, s0, t0 + 0.02, tN - 0.05, F0 + 0.06, F0 + h - 0.03, RIGHT); plan.block(rect(s0, s1, t0, tN), 0, 1.8); I.use(LAYER.RUBBER, '#b99f35'); box(I, s0 - 0.12, s0 - 0.08, t0 - 0.2, tN - 0.04, F0, F0 + 0.004, BOTTOM); box(I, s0 - 0.12, s1, t0 - 0.24, t0 - 0.2, F0, F0 + 0.004, BOTTOM);
      const lean = (p, q, n, z, tone, d = 0.02) => { const c = [[tN - n, F0], [tN - 0.03, F0 + z]], m = (dn, dz) => c.map(([t, h2]) => [t + dn, h2 + dz]), [u, v] = m(0, 0), [x, y] = m(-d, d * 0.2); I.use(LAYER.PLASTER, tone); at(I).quad([q, x[1], x[0]], [p, x[1], x[0]], [p, y[1], y[0]], [q, y[1], y[0]]).quad([p, x[1], x[0]], [p, u[1], u[0]], [p, v[1], v[0]], [p, y[1], y[0]]).quad([q, u[1], u[0]], [q, x[1], x[0]], [q, y[1], y[0]], [q, v[1], v[0]]).quad([p, y[1], y[0]], [p, v[1], v[0]], [q, v[1], v[0]], [q, y[1], y[0]]); };
      const [[b0, b1], [c0, c1]] = V.boards; lean(c0, c1, 0.35, 1.65, '#eceeec', 0.02); lean(c0 + 0.004, c1, 0.22, 1.6, '#868b86', 0.12); for (const [i, tone] of [[0, '#b7a98f'], [1, '#c3b69c'], [2, '#bdb096']]) lean(b0 + i * 0.03, b1 - 0.06 + i * 0.03, 0.17 + i * 0.05, 1.16 + i * 0.012, tone); plan.block([[P(b0, tN - 0.17), P(c1, tN - 0.17)], 0.17], 0, 1.7);
    }
  }

  // ---------------------------------------------------------------- ceiling: white tiles between dark joints, lines of light, grilles, detectors
  top.use(LAYER.PLASTER, '#f5f4f1').cap(on(main.slice(1, -1)), [], Z1, { up: false }); at(top.use(LAYER.STUCCO, '#54585a'));
  for (const t of K.joints) top.quad([E0, Z1 - 0.004, t - 0.005], [E1, Z1 - 0.004, t - 0.005], [E1, Z1 - 0.004, t + 0.005], [E0, Z1 - 0.004, t + 0.005]);
  for (const [a, b] of K.tiles) for (let s = a; s < b - 0.12; s += 1.2) top.quad([s - 0.003, Z1 - 0.0042, tS], [s + 0.003, Z1 - 0.0042, tS], [s + 0.003, Z1 - 0.0042, tN], [s - 0.003, Z1 - 0.0042, tN]);
  {
    const [L, step] = K.lamp, [a, b] = [K.lamps[0][0], K.lamps[1][0]], rows = [...K.lamps, [a, 120.2, V.light[0], 120.3, 1], [b, 120.2, V.light[1], 120.3, 1]]; // behind the shutter without gaps
    const FADE = ['#c6c2bb', '#a19e98', '#8c8985', '#7f7c78', '#767370', '#716e6b'].map((c) => { top.use(LAYER.GLOW, c); return [top.cr, top.cg, top.cb]; });
    for (const [t, s0, s1, first, whole] of rows) { // a pane from end to end in a frame of aluminium; between the lamps it shines from its ends only
      top.use(LAYER.POWDER, '#d3d4d2'); box(top, s0, s1, t - 0.08, t + 0.08, Z1 - 0.008, Z1 - 0.004, TOP); top.use(LAYER.STUCCO, '#4a4e50'); box(top, s0, s1, t - 0.0725, t + 0.0725, Z1 - 0.0118, Z1 - 0.008, TOP); const lit = [];
      for (let s = first - step; s < s1; s += step) { const p = Math.max(s0, s), q = Math.min(s1, s + (whole ? step - 0.012 : L)); if (q - p > 0.25) lit.push([p, q]); } top.use(LAYER.GLOW, '#fff8ec'); for (const [p, q] of lit) box(top, p, q, t - 0.066, t + 0.066, Z1 - 0.018, Z1 - 0.012, TOP);
      if (!whole) [[s0, s0], ...lit, [s1, s1]].forEach(([, a], i, l) => { const b = l[i + 1]?.[0]; if (!(b > a + 0.02)) return; const n = Math.ceil((b - a) / 0.096), d = (b - a) / n; const shine = (j) => FADE[Math.min(i ? j : 9, i + 1 < l.length - 1 ? n - j : 9, 5)]; at(top.use(LAYER.GLOW)); for (let k = 0; k < n; k++) { const p = a + k * d, q = p + d, z = Z1 - 0.018; top.quad([p, z, t - 0.066], [q, z, t - 0.066], [q, z, t + 0.066], [p, z, t + 0.066]); [k, k + 1, k + 1, k].forEach((j, e) => top.surf.set(shine(j), (top.nv - 4 + e) * 4)); } });
    }
    for (const [s0, s1, t0, t1] of K.grilles) { top.use(LAYER.POWDER, '#c9cccb'); box(top, s0, s1, t0, t1, Z1 - 0.012, Z1 - 0.004, TOP); top.use(LAYER.STUCCO, '#5d6263'); for (let s = s0 + 0.04; s < s1 - 0.03; s += 0.035) box(top, s, s + 0.02, t0 + 0.03, t1 - 0.03, Z1 - 0.0165, Z1 - 0.016, TOP | LEFT | RIGHT | FRONT | BACK); }
    for (let s = E0 + 2.75, i = 0; s < E1 - 1; s += 2.4, i++) { const p = P(s, 20.2); if (i % 2) top.use(LAYER.POWDER, '#eceae4').cyl(...p, Z1 - 0.022, Z1, 0.082, 0.085, 20, { top: false, bottom: true }).cyl(...p, Z1 - 0.036, Z1 - 0.022, 0.034, 0.046, 14, { top: false, bottom: true }); else top.use(LAYER.BRUSHED, '#b9b9b2').cyl(...p, Z1 - 0.05, Z1, 0.008, 0.012, 8, { top: false }).cyl(...p, Z1 - 0.054, Z1 - 0.05, 0.018, 0.018, 10, { bottom: true }); }
    for (const [s, t] of K.domes) { const p = P(s, t); top.use(LAYER.POWDER, '#eceae4').cyl(...p, Z1 - 0.05, Z1, 0.07, 0.07, 16, { top: false }).use(LAYER.GLOSS, '#121517').cyl(...p, Z1 - 0.1, Z1 - 0.05, 0.03, 0.058, 16, { top: false, bottom: true }); }
  }

  const [under, slab] = bareHall();
  /** The hall under the raised court, open to the yard: grey floor, white walls, column and beams, red pipes and trays for cables; rooms behind its east wall, a closed one beside the door, another before W2. */
  function bareHall() {
    const { t: v0, h: z1, east, room: [b, c, e0], box: B2, north, shutter, edge, rim, column, beams, spine, main: pipe, branches, trays } = U, q = K.north.find((x) => x[0] === 'hall'), pale = '#e6e4df', FLOOR = '#a39e98', BASE = '#a3a19d', line3 = (l) => l.map(([s, t, z]) => [...P(s, t), z]);
    const to = ([p, q], d) => on([east[0], [b, v0], [b, c], [e0, c], [p[0] - d, c], [q[0] - d, q[1]], ...B2, ...north.slice(1)]), ring = to(edge, 0.02), slab = to(rim, 0), chip = rnd(97), broken = resample([[rim[0][0], c], rim[1]], 60).map(([s, t], i) => [s + (i % 60 ? 0.055 * (chip() - 0.5) : 0), t]), wl = (...l) => { for (let i = 1; i < l.length; i++) { const p = P(...l[i - 1]), r = P(...l[i]); R.wall(I.use(LAYER.PLASTER, pale), p, r, F0, z1, [], 0); band(I.use(LAYER.PLASTER, BASE), [p, r], 0, 0.01, F0, F0 + 0.13); } };
    I.use(LAYER.EPOXY, FLOOR).cap(on([east[0], [b, v0], [b, c], [e0, c], ...broken, ...B2, ...north.slice(1)]), [], F0); wl([b, v0], [b, c], [e0, c]); wl(...B2); top.use(LAYER.PLASTER, '#dddbd6').cap(ring, [], z1, { up: false });
    { // joints, cracks that wander a little, places by the rim where its top has come off
      const r = rnd(41), w2 = 0.004; I.use(LAYER.STUCCO, '#75726d'); for (const l of U.joints) I.sweep(on(l), [[w2, F0 + 0.0036], [-w2, F0 + 0.0036]]);
      I.use(LAYER.STUCCO, '#74706c'); for (const l of U.cracks) I.sweep(on(resample(l, Math.round(pathLength(l) / 0.12)).map(([s, t], i, q) => (i && i < q.length - 1 ? [s + (r() - 0.5) * 0.03, t + (r() - 0.5) * 0.03] : [s, t]))), [[0.0045, F0 + 0.004], [-0.0045, F0 + 0.004]]);
      I.use(LAYER.SCREED, '#b2a293'); for (const q of U.worn) I.cap(on(q), [], F0 + 0.0044);
    }
    // ---- column, beams: the grid follows the east wall
    const N = P(...east[1]), S = P(...east[0]), L = dist(N, S), dn = (t) => ((east[1][1] - t) * L) / (east[1][1] - east[0][1]), E = () => face(I, N, S), Er = (d, t) => beside(N, S, d, t);
    const f0 = P(...edge[0]), f1 = P(...edge[1]), fl = dist(f0, f1), inside = ([x, y]) => ((f1[0] - f0[0]) * (y - f0[1]) - (f1[1] - f0[1]) * (x - f0[0])) / fl; // how far a place lies before (-) or behind (+) the line of the front
    for (const t of beams) { const p = Er(dn(t), 0), g = [inside(p), inside(Er(dn(t), 1))], l = (Math.abs(g[0]) - 0.6) / Math.abs(g[1] - g[0]); face(top.use(LAYER.PLASTER, '#e4e2dd'), p, Er(dn(t), l)).box(0, l, z1 - 0.56, z1, -0.22, 0.22, TOP | LEFT | RIGHT); }
    face(top, N, S).box(0, L, z1 - 0.55, z1, spine - 0.22, spine + 0.22, TOP | LEFT | RIGHT); face(top, f0, f1).box(-0.1, fl + 0.1, 4.42, z1, 0.34, 0.8, TOP);
    { const [s, t, d] = column, p = P(s, t), x = [(S[0] - N[0]) / L, (S[1] - N[1]) / L]; I.at(...p, ...x, 0).use(LAYER.PLASTER, pale).box(-d / 2, d / 2, F0, z1 - 0.5, -d / 2, d / 2, TOP | BOTTOM).use(LAYER.PLASTER, '#c4c1bc').box(-d / 2 - 0.018, d / 2 + 0.018, F0, F0 + 0.14, -d / 2 - 0.018, d / 2 + 0.018, BOTTOM); I.use(LAYER.PLASTER, '#d8c04a').box(-0.12, 0.12, 1.55, 1.85, d / 2, d / 2 + 0.004, BACK).box(-0.12, 0.08, 1.2, 1.42, d / 2, d / 2 + 0.004, BACK); plan.block([p, d * 0.52], 0, z1); }
    { // water for the sprinklers: a main into the depth, which turns east before W2, branches across it with upright heads; trays for cables on hangers
      top.use(LAYER.GLOSS, '#c0342b').tube(line3(pipe.map((p) => [...p, 4.25])), 0.06, 10); const m = (t) => pipe[0][0] + ((pipe[1][0] - pipe[0][0]) * (t - pipe[0][1])) / (pipe[1][1] - pipe[0][1]);
      for (const t of branches) { const w0 = Er(dn(t), 0.6), far = t < c + 0.4 ? b - 0.2 : 113.1, l = far - 106; top.use(LAYER.GLOSS, '#c0342b').tube([[...w0, 4.62], [...Er(dn(t), l), 4.62]], 0.022, 7).tube(line3([[m(t), t + 0.18, 4.25], [m(t), t + 0.18, 4.62]]), 0.03, 7); for (let d = 1.3, i = 0; d < l - 0.2; d += 1.65, i++) { const [x, y] = Er(dn(t), d); top.tube([[x, y, 4.62], [x, y, 4.84]], 0.013, 5); top.use(LAYER.STUCCO, '#5c5f60').tube([[x, y, 4.64], [x, y, z1]], 0.006, 4, { caps: false }).use(LAYER.GLOSS, '#c0342b'); } }
      for (const [d, z, w2] of trays) { top.use(LAYER.GALV, '#9da19f'); face(top, N, S).box(1.2, L - 0.5, z, z + 0.09, d - w2 / 2, d + w2 / 2, LEFT | RIGHT); top.use(LAYER.STUCCO, '#5c5f60'); for (let x = 2; x < L - 1; x += 1.9) for (const e of [-1, 1]) top.tube([[...Er(x, d + (e * w2) / 2), z], [...Er(x, d + (e * w2) / 2), z1]], 0.006, 4, { caps: false }); }
      I.use(LAYER.RUBBER, '#3a3d3e').tube([[...Er(dn(37), 0.03), 4.42], [...Er(L - 0.06, 0.03), 4.42], [...P(b - 0.05, v0 + 0.03), 4.42]], 0.016, 6);
    }
    // ---- signs that come more than once
    const pin = (a, e, x, w2, z0, z3, uv, off = 0.006) => printed.push([beside(a, e, x - w2 / 2, off), beside(a, e, x + w2 / 2, off), z0, z3, uv]);
    const WARN = prints.add(140, 130, (g, x, y) => { g.clearRect(0, 0, x, y); const h = y * 0.72; g.fillStyle = '#f0c21b'; g.fillRect(0, 0, x / 2 - 2, h); g.fillStyle = '#f5f4f0'; g.fillRect(x / 2 + 2, 0, x / 2 - 2, h); g.lineWidth = 6; g.strokeStyle = '#1e2022'; g.beginPath(); g.moveTo(x * 0.25, h * 0.16); g.lineTo(x * 0.41, h * 0.72); g.lineTo(x * 0.09, h * 0.72); g.closePath(); g.stroke(); g.fillStyle = '#1e2022'; g.fillRect(x * 0.25 - 2, h * 0.36, 5, h * 0.2); g.strokeStyle = '#c3281f'; g.beginPath(); g.arc(x * 0.75, h * 0.45, h * 0.3, 0, 7); g.moveTo(x * 0.75 - h * 0.21, h * 0.24); g.lineTo(x * 0.75 + h * 0.21, h * 0.66); g.stroke(); g.fillStyle = '#f0c21b'; g.fillRect(0, y * 0.76, x / 2 - 2, y * 0.24); g.fillStyle = '#c3281f'; g.fillRect(x / 2 + 2, y * 0.76, x / 2 - 2, y * 0.24); });
    const SHEET = prints.add(110, 120, (g, x, y) => { g.fillStyle = '#5b6a90'; g.fillRect(0, 0, x, y); g.fillStyle = '#f6f5f2'; g.fillRect(6, 6, x - 12, y - 12); g.fillStyle = '#8f8c90'; for (let k = 0; k < 7; k++) g.fillRect(16, 20 + k * 12, (x - 32) * (k % 3 === 2 ? 0.6 : 1), 3); }), STRIP = prints.add(130, 27, (g, x, y) => { g.fillStyle = '#e9a59a'; g.fillRect(0, 0, x, y); g.fillStyle = '#b3261d'; for (let k = 0; k < 7; k++) g.fillRect(8 + k * 17, 8, 12, 11); });
    const KEEP = [['禁止', '堆放', '物品'], ['禁止堆', '放物品']].map((l) => prints.add(l[0].length * 55, l.length * 62, (g, x, y) => { g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, x, y); l.forEach((w2, i) => line(g, w2, x / 2, (y * (i + 0.5)) / l.length, 46, '#24282a', { align: 'center' })); }));
    /** Lamp that warns, on a conduit from the ceiling. */
    const beacon = (a, e, x, z, high) => { I.use(LAYER.POWDER, '#3b3e40').tube([[...beside(a, e, x, 0.03), z + 0.1], [...beside(a, e, x, 0.03), high]], 0.012, 7); face(I, a, e).box(x - 0.07, x + 0.07, z - 0.03, z + 0.1, 0, 0.09, BACK); I.use(LAYER.GLOSS, '#d8542a').tube([[...beside(a, e, x + 0.06, 0.08), z + 0.03], [...beside(a, e, x + 0.24, 0.08), z + 0.03]], 0.05, 14); };

    // ---- east wall: two doors under warning lamps, two windows of the rooms behind it, three outdoor units over the cupboard
    {
      const w2 = U.windows.map(([t0, t1, z0, , z2]) => [dn(t1), dn(t0), F0 + z0, F0 + z2]); R.wall(I.use(LAYER.PLASTER, pale), N, S, F0, z1, w2, 0.12); band(I.use(LAYER.PLASTER, BASE), [N, S], 0, 0.01, F0, F0 + 0.13);
      for (const [t0, t1, h] of U.doors) { const [u, v] = [dn(t1), dn(t0)]; door(I, N, S, u, v, F0, h, { back: -0.03, tone: '#d3cab0', frame: '#c4bca6' }); I.use(LAYER.BRUSHED, '#8f8a7c'); for (const z of [0.35, 1.05, 1.85]) E().box(v - 0.03, v + 0.02, F0 + z - 0.06, F0 + z + 0.06, 0.03, 0.05, BACK); I.use(LAYER.POWDER, '#6c7072'); E().box(v - 0.34, v - 0.1, F0 + h - 0.12, F0 + h - 0.05, 0.03, 0.1, BACK); pin(N, S, (u + v) / 2, 0.24, 1.36, 1.62, SHEET, 0.036); pin(N, S, (u + v) / 2, 0.34, F0 + h + 0.05, F0 + h + 0.13, STRIP); pin(N, S, v + 0.24, 0.36, 1.86, 2.16, WARN); pin(N, S, v + 0.24, 0.3, 1.42, 1.68, KEEP[1]); beacon(N, S, (u + v) / 2 - 0.1, F0 + h + 0.24, 4.42); }
      U.windows.forEach(([t0, t1, z0, zm, z2, kind], i) => { // cream frames; below a fixed pane, above a sash that stands open or is shut
        const awning = kind === 1, dark = kind > 0, [u, v, h0, h2] = w2[i], hm = F0 + zm, tone = '#dbd6c4', F = () => face(I.use(LAYER.POWDER, tone), N, S); F().box(u - 0.04, v + 0.04, h0 - 0.05, h0, -0.1, 0.03, BACK).box(u - 0.04, v + 0.04, h2, h2 + 0.05, -0.1, 0.03, BACK).box(u - 0.04, u, h0, h2, -0.1, 0.03, BACK).box(v, v + 0.04, h0, h2, -0.1, 0.03, BACK).box(u, v, hm - 0.04, hm + 0.04, -0.1, 0.03, BACK).box(u, u + 0.05, h0, h2, -0.09, 0.01, BACK).box(v - 0.05, v, h0, h2, -0.09, 0.01, BACK);
        if (awning) { // the lower pane is frosted, the upper sash hangs out at its foot
          face(I.use(LAYER.GLOSS, '#b7c3bd'), N, S).rect(u + 0.05, v - 0.05, h0, hm - 0.04, -0.05); const y0 = 0.36, a = [h2 - 0.03, 0.03], e = [hm - 0.06, y0], G = (m, n, layer, tint) => { const M = I.use(layer, tint); face(M, N, S); return M.quad([m, e[0], e[1]], [n, e[0], e[1]], [n, a[0], a[1]], [m, a[0], a[1]]).quad([n, e[0], e[1] - 0.03], [m, e[0], e[1] - 0.03], [m, a[0], a[1] - 0.03], [n, a[0], a[1] - 0.03]); };
          G(u + 0.02, u + 0.08, LAYER.POWDER, tone); G(v - 0.08, v - 0.02, LAYER.POWDER, tone); face(T.use(0, '#c9d6d2'), N, S).quad([u + 0.08, e[0], e[1]], [v - 0.08, e[0], e[1]], [v - 0.08, a[0], a[1]], [u + 0.08, a[0], a[1]]); face(I.use(LAYER.POWDER, tone), N, S).box(u + 0.02, v - 0.02, e[0] - 0.03, e[0] + 0.05, e[1] - 0.035, e[1] + 0.005, 0);
        } else face(T.use(0, '#cfe3df'), N, S).rect(u + 0.05, v - 0.05, h0, h2, -0.05);
        { // the room behind: lit in a cold white, with shelves of instruments
          const D = awning ? 2.6 : 1.9, u2 = u - (kind === 2 ? 0.1 : 0.5), v2 = v + (kind ? 0.9 : 0.4), o = (x2, y) => beside(N, S, x2, y), G = face(I.use(LAYER.PLASTER, dark ? '#454f50' : '#6f9a98'), N, S).rect(u2, v2, F0, 3, -D).quad([u2, F0, -0.13], [u2, F0, -D], [u2, 3, -D], [u2, 3, -0.13]).quad([v2, F0, -D], [v2, F0, -0.13], [v2, 3, -0.13], [v2, 3, -D]); G.cap([o(u2, -0.13), o(v2, -0.13), o(v2, -D), o(u2, -D)], [], 3, { up: false }); if (dark) return; I.use(LAYER.GLOW, '#eafcf8'); face(I, N, S).box(u, v, 2.96, 2.98, -1.2, -1.05, TOP);
          const r = rnd(7 + i), kit = ['#e8efed', '#3f6f7a', '#1f2628', '#23343a', '#cfdcda', '#2e5f78'], pick = () => kit[Math.floor(r() * 6)]; for (const z of [0.95, 1.38, 1.8]) { // along the back and along the side one sees from the hall
            face(I.use(LAYER.POWDER, '#8fa3a2'), N, S).box(u2, v2, z - 0.03, z, -D, -D + 0.45, BACK).box(v2 - 0.42, v2, z - 0.03, z, -D + 0.45, -0.25, RIGHT); for (let y = u2 + 0.05; y < v2 - 0.5; y += 0.27 + 0.15 * r()) face(I.use(LAYER.POWDER, pick()), N, S).box(y, y + 0.16 + 0.16 * r(), z, z + 0.16 + 0.2 * r(), -D + 0.05, -D + 0.42, BACK | BOTTOM);
            for (let y = -D + 0.5; y < -0.45; y += 0.24 + 0.12 * r()) face(I.use(LAYER.POWDER, pick()), N, S).box(v2 - 0.38, v2 - 0.05, z, z + 0.15 + 0.22 * r(), y, y + 0.14 + 0.1 * r(), RIGHT | BOTTOM); }
        }
      });
      { const [t, z] = U.grille, d = dn(t); I.use(LAYER.POWDER, '#8f8b80'); E().box(d - 0.18, d + 0.18, F0 + z - 0.13, F0 + z + 0.13, 0, 0.014, BACK); I.use(LAYER.STUCCO, '#4a4843'); for (let k = 0; k < 6; k++) E().rect(d - 0.15, d + 0.15, F0 + z - 0.105 + k * 0.037, F0 + z - 0.085 + k * 0.037, 0.018); }
      { const [t, z] = U.switches, d = dn(t); I.use(LAYER.PLASTER, '#f1f0ec'); E().box(d - 0.09, d + 0.07, F0 + z - 0.15, F0 + z + 0.15, 0, 0.006, BACK); I.use(LAYER.POWDER, '#17191b'); E().box(d + 0.14, d + 0.23, F0 + z - 0.09, F0 + z + 0.01, 0, 0.025, BACK); }
      const [mids, foot] = U.units; for (const t of mids) { // white cases, a round guard before the fan, on brackets
        const d = dn(t), z = foot, F = () => E(); I.use(LAYER.POWDER, '#dedcd3'); F().box(d - 0.45, d + 0.45, z, z + 0.62, 0.2, 0.52, 0); const [x0, y0] = Er(d - 0.1, 0.525), [x3, y3] = Er(d - 0.1, 0.53); I.use(LAYER.STUCCO, '#3d4140').tube([[x0, y0, z + 0.31], [x3, y3, z + 0.31]], 0.255, 26); I.use(LAYER.POWDER, '#d5d3ca');
        for (const r of [0.25, 0.19, 0.13, 0.07]) I.tube(Array.from({ length: 25 }, (_, k) => { const g = (k / 24) * Math.PI * 2, [x, y] = Er(d - 0.1 + Math.cos(g) * r, 0.545); return [x, y, z + 0.31 + Math.sin(g) * r]; }), 0.006, 4, { caps: false }); for (let k = 0; k < 6; k++) { const g = (k / 6) * Math.PI * 2 + 0.3, [x, y] = Er(d - 0.1 + Math.cos(g) * 0.25, 0.545), [u, v] = Er(d - 0.1, 0.545); I.tube([[u, v, z + 0.31], [x, y, z + 0.31 + Math.sin(g) * 0.25]], 0.005, 4, { caps: false }); }
        I.use(LAYER.STUCCO, '#8a8c86'); for (let k = 0; k < 7; k++) F().rect(d + 0.22, d + 0.4, z + 0.1 + k * 0.06, z + 0.125 + k * 0.06, 0.5235); I.use(LAYER.GALV, '#8d8f8c'); for (const e of [-0.33, 0.33]) F().box(d + e - 0.02, d + e + 0.02, z - 0.05, z, 0, 0.6, BACK).box(d + e - 0.02, d + e + 0.02, z - 0.35, z - 0.05, 0, 0.04, BACK);
      }
      I.use(LAYER.RUBBER, '#232628').tube([[...Er(dn(mids[2] + 0.5), 0.06), foot - 0.1], [...Er(dn(mids[2] + 0.5), 0.06), foot - 0.42], [...Er(L - 0.3, 0.06), foot - 0.52]], 0.035, 7);
    }

    // ---- south wall: the opening towards the corridor under a fixed panel, its two leaves open, neither quite to the wall; a grille, a camera under the ceiling
    {
      const a = P(...east[0]), e = P(b, v0), k = (s) => s - east[0][0], s0 = q[1], s1 = q[2]; R.wall(I.use(LAYER.PLASTER, pale), a, e, F0, z1, [[k(s0), k(s1), F0, 2.9]], 0); for (const [u, v] of [[0, k(s0)], [k(s1), k(b)]]) band(I.use(LAYER.PLASTER, BASE), [beside(a, e, u), beside(a, e, v)], 0, 0.01, F0, F0 + 0.13);
      I.use(LAYER.POWDER, '#d8d5ce'); face(I, a, e).box(k(s0) - 0.06, k(s0), F0, 2.96, -0.02, 0.03, BACK | BOTTOM).box(k(s1), k(s1) + 0.06, F0, 2.96, -0.02, 0.03, BACK | BOTTOM).box(k(s0), k(s1), 2.9, 2.96, -0.02, 0.03, BACK).box(k(s0), k(s1), 2.33, 2.9, -0.04, 0.008, 0); I.use(LAYER.STUCCO, '#a89f93'); for (const z of [2.345, 2.885]) face(I, a, e).rect(k(s0) + 0.01, k(s1) - 0.01, z - 0.005, z + 0.005, 0.0095); for (const x of [k(s0) + 0.015, k(s1) - 0.015]) face(I, a, e).rect(x - 0.005, x + 0.005, 2.345, 2.885, 0.0095);
      const o = { tone: '#dcdad4', share: 0.5, pane: [0.14, 0.4, 1.9], kick: 0.32 }; leaf(I, T, P(s1 + 0.02, v0 + 0.05), P(s1 + 0.84, v0 + 0.5), F0, 2.32, o); plan.block([[P(s1 + 0.02, v0 + 0.05), P(s1 + 0.84, v0 + 0.5)], 0.04], 0, 2.4); leaf(I, T, P(s0 - 0.02, v0 + 0.05), P(s0 - 0.42, v0 + 0.8), F0, 2.32, o); plan.block([[P(s0 - 0.02, v0 + 0.05), P(s0 - 0.42, v0 + 0.8)], 0.04], 0, 2.4);
      I.use(LAYER.POWDER, '#d5d2ca'); face(I, a, e).box(k(107.35), k(107.72), 3.58, 4, 0, 0.012, BACK); I.use(LAYER.STUCCO, '#8d8982'); for (let z = 3.62; z < 3.97; z += 0.042) face(I, a, e).rect(k(107.38), k(107.69), z, z + 0.02, 0.0155);
      { const [x, y] = P(106.75, v0 + 0.22); I.use(LAYER.POWDER, '#d9d9d4').cyl(x, y, 4.02, 4.2, 0.085, 0.075, 16).use(LAYER.GLOSS, '#14171a').cyl(x, y, 3.86, 4.02, 0.045, 0.082, 16, { bottom: true }).use(LAYER.POWDER, '#d9d9d4').tube([[...P(106.75, v0), 4.16], [x, y, 4.2]], 0.03, 8); }
    }

    { // face of the closed room: a grey door with a round dial, a notice and small signs, beside it a box for switches and a black post, over it a lamp that warns
      const [a, e] = [P(b, v0), P(b, c)], F = () => face(I, a, e); door(I, a, e, 1.75, 2.7, F0, 2.15, { back: -0.02, tone: '#c3bbb3', frame: '#a9a29b' }); const m = beside(a, e, 2.02, 0.03), n = beside(a, e, 2.02, 0.075);
      I.use(LAYER.POWDER, '#e6e2dd').tube([[...m, 1.02], [...n, 1.02]], 0.085, 20).use(LAYER.POWDER, '#8f9391').tube([[...m, 1.02], [...beside(a, e, 2.02, 0.05), 1.02]], 0.098, 20); for (const x of [1.98, 2.09]) I.tube([[...beside(a, e, x, 0.02), 1.21], [...beside(a, e, x, 0.05), 1.21]], 0.022, 10); I.use(LAYER.POWDER, '#6c7072'); for (const z of [0.42, 1.98]) F().box(2.6, 2.74, z - 0.05, z + 0.05, 0, 0.05, BACK);
      I.use(LAYER.POWDER, '#e4dfda'); F().box(1.22, 1.58, 1.42, 1.76, 0, 0.12, BACK); I.use(LAYER.POWDER, '#5a2522'); F().box(1.6, 1.66, 1.4, 1.48, 0, 0.05, BACK); I.use(LAYER.GLOSS, '#c0281f'); F().box(2.95, 3.33, F0, F0 + 0.62, 0.04, 0.3, BOTTOM); F().box(2.93, 3.35, F0 + 0.55, F0 + 0.58, 0.02, 0.32); beacon(a, e, 2.27, 2.4, 4.42);
      I.use(LAYER.RUBBER, '#1d1f20').tube([[...beside(a, e, 1.66, 0.22), F0], [...beside(a, e, 1.66, 0.22), 1.02]], 0.022, 8); { const [x, y] = beside(a, e, 1.66, 0.22); I.cyl(x, y, F0 + 0.92, F0 + 0.99, 0.03, 0.045, 12).cyl(x, y, F0 + 0.99, F0 + 1.05, 0.045, 0.015, 12); } F().box(1.6, 1.72, 0.55, 0.74, 0.245, 0.255); I.use(LAYER.POWDER, '#c9a51f'); F().box(1.54, 1.78, F0, F0 + 0.008, 0.12, 0.32, BOTTOM);
      pin(a, e, 2.9, 0.28, 1.78, 2.04, WARN); pin(a, e, 2.24, 0.24, 1.36, 1.62, SHEET, 0.024); pin(a, e, 2.27, 0.34, 2.2, 2.27, STRIP, 0.03);
      // its north side: a dark window high up, two grilles, notices; a small box over the larger one
      const f = P(e0, c), G = () => face(I, e, f), k = (s) => s - b; I.use(LAYER.POWDER, '#d8d5cc'); G().box(k(113.05), k(114.1), 2.9, 3.78, 0, 0.03, BACK); I.use(LAYER.GLOSS, '#262b2d').rect(k(113.12), k(114.03), 2.97, 3.71, 0.034); for (const s of [112.75, 113.75]) { I.use(LAYER.POWDER, '#aaa79f'); G().box(k(s) - 0.2, k(s) + 0.2, 4.12, 4.4, 0, 0.012, BACK); I.use(LAYER.STUCCO, '#5b5753'); for (let z = 4.15; z < 4.38; z += 0.042) G().rect(k(s) - 0.17, k(s) + 0.17, z, z + 0.02, 0.0155); }
      pin(e, f, k(113.75), 0.24, 1.3, 1.72, KEEP[0]); pin(e, f, k(111.35), 0.36, 1.3, 1.94, KEEP[0]); I.use(LAYER.POWDER, '#d9d6cd'); G().box(k(111.12), k(111.26), 2.02, 2.16, 0, 0.09, BACK); I.use(LAYER.PLASTER, '#d2cfc8'); G().box(k(112.28), k(112.31), F0 + 0.13, z1, 0, 0.012, BACK | TOP | BOTTOM);
    }
    { // closed rooms before W2: a window with bars high up, a grille, the same notice, a roll of film and a black carton at the corner; behind it the roller door of W2's corridor under its casing
      const p = B2.map((x) => P(...x)), G = (i) => face(I, p[i], p[i + 1]), l0 = dist(p[0], p[1]), l2 = dist(p[2], p[3]); I.use(LAYER.POWDER, '#d8d5cc'); G(0).box(l0 - 1.05, l0 - 0.2, 2.75, 3.45, 0, 0.03, BACK); I.use(LAYER.GLOSS, '#6f7f7f').rect(l0 - 0.99, l0 - 0.26, 2.81, 3.39, 0.034); I.use(LAYER.POWDER, '#d8d5cc'); for (const x of [0.76, 0.51]) G(0).box(l0 - x - 0.012, l0 - x + 0.012, 2.81, 3.39, 0.034, 0.046, BACK); G(0).box(l0 - 1, l0 - 0.6, 3.82, 4.1, 0, 0.012, BACK);
      pin(p[2], p[3], l2 * 0.52, 0.36, 1.3, 1.94, KEEP[0]); I.use(LAYER.POWDER, '#d9d6cd'); G(2).box(l2 * 0.52 - 0.07, l2 * 0.52 + 0.07, 2.02, 2.16, 0, 0.09, BACK);
      I.use(LAYER.MEMBRANE, '#dfe1e0').cyl(...beside(p[2], p[3], l2 - 0.16, 0.2), F0, F0 + 1.1, 0.13, 0.13, 18); I.use(LAYER.VENEER, '#c8b18c').cyl(...beside(p[2], p[3], l2 - 0.16, 0.2), F0 + 1.1, F0 + 1.28, 0.05, 0.05, 12); I.use(LAYER.RUBBER, '#1c1e20'); G(3).box(0.12, 0.72, F0, F0 + 0.95, 0.08, 0.62, BOTTOM); plan.block([[beside(p[2], p[3], l2 - 0.3, 0.2), beside(p[3], p[4], 0.7, 0.35)], 0.28], 0, 1.1);
      const a = p[4], e = P(...north[1]), [s0, s1, z] = shutter, F = () => face(I, a, e); wl(B2[4], north[1]); const o = 0.28; I.use(LAYER.POWDER, '#e2e2de'); F().rect(o + s0, o + s1, F0, z, 0.03).box(o + s0 - 0.12, o + s1 + 0.12, z, z + 0.42, 0, 0.4, BACK); for (const x of [o + s0, o + s1]) F().box(x - 0.06, x + 0.06, F0, z, 0, 0.09, BACK | TOP | BOTTOM); I.use(LAYER.STUCCO, '#a5a8a6'); for (let h = F0 + 0.09; h < z; h += 0.095) F().rect(o + s0 + 0.06, o + s1 - 0.06, h, h + 0.009, 0.034);
      I.use(LAYER.GLOSS, '#c0342b').tube([[...beside(p[3], p[4], 3.6, 0.1), F0], [...beside(p[3], p[4], 3.6, 0.1), 4.25]], 0.055, 10); I.use(LAYER.POWDER, '#d2cfca'); for (const [x, h] of [[2.9, 3.6], [3.1, 3.3]]) I.tube([[...beside(p[3], p[4], x, 0.06), F0 + 1.2], [...beside(p[3], p[4], x, 0.06), h], [...beside(p[3], p[4], x + 1.1, 0.06), h]], 0.028, 8); I.use(LAYER.PLASTER, '#d8c04a'); G(3).box(3.25, 3.45, 1.75, 2, 0, 0.006, BACK);
    }

    // ---- what stands there
    { // fume cupboard on castors: its end bolted on, two panes in frames of blue tape with covers over the ports for the hands; clear film hangs over it, held by a tape in black and yellow and a string
      const { box: [s0, s1, t0, t1, h], panes, ports: [pz, pr, ...ports], frame: [y0, y1] } = U.hood, a = P(s1, t1), e = P(s1, t0), g = P(s0, t1), l = t1 - t0, d = s1 - s0, F = () => face(I, a, e), E2 = () => face(I, g, a), CASE = '#e4e2dc';
      I.use(LAYER.POWDER, CASE); box(I, s0 + 0.07, s1 - 0.01, t0, t1 - 0.012, F0 + 0.12, h, 0); E2().box(0, d, 1, h, -0.012, 0.004, 0); I.use(LAYER.STUCCO, '#9b9a94'); for (let z = 1.05; z < h; z += 0.09) for (const x of [0.02, d - 0.02]) E2().rect(x - 0.005, x + 0.005, z - 0.005, z + 0.005, 0.0055);
      I.use(LAYER.STUCCO, '#a7a69f'); for (let z = 0.39; z < 0.57; z += 0.03) E2().rect(0.24, 0.44, z, z + 0.018, -0.0095); I.use(LAYER.RUBBER, '#24272a'); E2().rect(0.31, 0.38, 0.29, 0.315, -0.0095).rect(0.29, 0.32, 1.16, 1.18, 0.0055);
      for (const y of [0.1, l * 0.46, l - 0.24]) for (const s of [s0 + 0.13, s1 - 0.08]) { const p = P(s - 0.018, t1 - y), q = P(s + 0.018, t1 - y); I.use(LAYER.RUBBER, '#2b2e30').tube([[...p, F0 + 0.045], [...q, F0 + 0.045]], 0.045, 14).use(LAYER.POWDER, '#d3d3ce'); box(I, s - 0.03, s + 0.03, t1 - y - 0.045, t1 - y + 0.045, F0 + 0.06, F0 + 0.12, 0); }
      for (const [u, v] of panes) { face(I.use(LAYER.GLOSS, '#8ba59f'), a, e).rect(u, v, y0, y1, 0.002); I.use(LAYER.PLASTER, '#3c64a8'); F().box(u, v, y1 - 0.045, y1, 0, 0.006, BACK).box(u, v, y0, y0 + 0.045, 0, 0.006, BACK).box(u, u + 0.045, y0 + 0.045, y1 - 0.045, 0, 0.006, BACK).box(v - 0.045, v, y0 + 0.045, y1 - 0.045, 0, 0.006, BACK); }
      I.use(LAYER.PLASTER, '#dfe3de'); for (const x of ports) I.tube([[...beside(a, e, x, 0.002), pz], [...beside(a, e, x, 0.014), pz]], pr, 20);
      { // the film: a sheet round three sides whose folds run down it; it stands away at the foot, most of all at the end towards the door, and lies on the floor at the other
        const r = rnd(213), W = Array.from({ length: 7 }, (_, k) => [5 + k * 4.3, r() * 7, (r() - 0.5) * 3, 0.011 / (1 + k * 0.25)]), C2 = [], way = [P(s0, t1 - 0.35), g, a, e, P(s0, t0)], foot = [0.16, 0.12, 0.05, 0.34], low = [0.01, 0.01, 0.12, 0.2]; let run = 0;
        for (let i = 0; i < 4; i++) { // columns [x, y, away from the case, run, how far the foot stands off, how high its hem hangs]; round a corner they fan out
          const [p, q] = [way[i], way[i + 1]], n2 = dist(p, q), [ux, uy] = [(q[0] - p[0]) / n2, (q[1] - p[1]) / n2], N3 = [uy, -ux], k = Math.max(2, Math.round(n2 / 0.075)); for (let j = 0; j <= k; j++) { const x = (n2 * j) / k; C2.push([p[0] + ux * x, p[1] + uy * x, ...N3, run + x, foot[i], i === 2 ? low[i] * Math.min(1, x / 0.7) : low[i]]); }
          run += n2; if (i < 3) { const [m2, o] = [way[i + 1], way[i + 2]], l2 = dist(m2, o), M2 = [(o[1] - m2[1]) / l2, -(o[0] - m2[0]) / l2]; for (let j = 1; j < 5; j++) { const f = j / 5, v = [N3[0] * (1 - f) + M2[0] * f, N3[1] * (1 - f) + M2[1] * f], l3 = Math.hypot(...v); run += 0.03; C2.push([...q, v[0] / l3, v[1] / l3, run, foot[i] * (1 - f) + foot[i + 1] * f, low[i] * (1 - f)]); } }
        }
        const nv = 16, at3 = (i, z, off = 0) => { const [x, y, nx, ny, q, k] = C2[i], w3 = Math.max(0, 1 - (z - F0) / 0.95), o = 0.022 + off + W.reduce((v, [f, p, c, m2]) => v + m2 * Math.sin(f * q + p + c * z), 0) * (0.35 + 1.3 * w3) + k * w3 ** 1.6 * (1 + 0.35 * Math.sin(q * 7)); return [x + nx * Math.max(0.012, o), y + ny * Math.max(0.012, o), z]; }, hem = (i) => F0 + 0.004 + C2[i][6] + 0.02 * (1 + Math.sin(C2[i][4] * 9)) * Math.min(1, C2[i][6] * 20);
        T.use(0, '#eef2ef').grid(C2.length - 1, nv, (u, v) => { const i = Math.round(u * (C2.length - 1)), z = hem(i); return at3(i, z + (h + 0.012 - z) * v); });
        I.use(LAYER.PLASTER, '#f6f8f5').at(0, 0, 1, 0, 0); const top3 = C2.length - 1, on3 = (i, z) => { const k = Math.min(top3 - 1, Math.floor(i)), p = at3(k, z, 0.002), q = at3(k + 1, z, 0.002); return [p[0] + (q[0] - p[0]) * (i - k), z, -p[1] - (q[1] - p[1]) * (i - k)]; }; // where a fold catches the light: thin pale streaks down the film
        for (let k = 0; k < 90; k++) { let i = 1 + r() * (top3 - 2), z = F0 + 0.3 + (h - 0.45) * r(), turn = (r() - 0.5) * 0.9; const w3 = 0.02 + 0.045 * r(); for (let j = 0, n3 = 3 + Math.floor(6 * r()), last = [on3(i - w3, z), on3(i + w3, z)]; j < n3; j++) { z -= 0.05 + 0.04 * r(); turn += (r() - 0.5) * 0.3; i = Math.min(top3 - 0.2, Math.max(0.2, i + turn)); if (z < hem(Math.round(i)) + 0.02) break; const next = [on3(i - w3, z), on3(i + w3, z)]; I.quad(next[0], next[1], last[1], last[0]); last = next; } }
      }
      { const o = 0.055, stripes = (p, q, x0, x1, z0, z3, n, k) => { for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = x0 + ((x1 - x0) * (i + 1)) / n, z = (v) => z0 + ((z3 - z0) * (v - x0)) / (x1 - x0); face(I.use(LAYER.RUBBER, (i + k) % 2 ? '#1d1f20' : '#e8b81f'), p, q).quad([x, z(x), o], [y, z(y), o], [y, z(y) + 0.05, o], [x, z(x) + 0.05, o]); } }; stripes(g, a, 0.33, d + o, 0.94, 1.04, 4, 0); stripes(a, e, -o, 0.47, 1.04, 1.15, 6, 0);
        I.use(LAYER.PLASTER, '#c4a63e').tube([[...beside(g, a, 0.33, o), 0.97], [...beside(g, a, 0.2, o + 0.03), 0.7], [...beside(g, a, 0.15, o + 0.1), 0.42]], 0.005, 5).tube(spline([[0.47, 1.17], [0.95, 1], [1.5, 0.91], [2.1, 0.89], [2.7, 1], [l + 0.06, 1.19]], { step: 0.12 }).map(([x, z]) => [...beside(a, e, x, o + 0.01), z]), 0.005, 5); }
      plan.block(rect(s0 - 0.1, s1 + 0.05, t0 - 0.3, t1 + 0.12), 0, h);
    }
    for (const [p0, p1] of U.boards) { // whiteboards of light alloy on castors
      const p = P(...p0), e = P(...p1), l = dist(p, e), z0 = F0 + 0.16, z2 = F0 + 1.63, F = () => face(I, p, e), LIGHT = '#dadbd7'; I.use(LAYER.GLOSS, '#f3f1ec'); F().box(0.015, l - 0.015, z0, z2 - 0.02, -0.016, 0.016, 0); I.use(LAYER.POWDER, LIGHT); for (const x of [0, l]) F().box(x - 0.016, x + 0.016, F0 + 0.08, z2, -0.02, 0.02, BOTTOM).box(x - 0.02, x + 0.02, F0 + 0.075, F0 + 0.105, -0.21, 0.21, 0); for (const z of [z0 - 0.015, F0 + 0.88, z2 - 0.02]) F().box(0.016, l - 0.016, z, z + 0.02, -0.019, 0.019, LEFT | RIGHT); I.use(LAYER.RUBBER, '#24272a'); for (const x of [0, l]) for (const n of [-0.2, 0.2]) F().box(x - 0.02, x + 0.02, F0, F0 + 0.075, n - 0.03, n + 0.03, BOTTOM); plan.block([[p, e], 0.08], 0, z2);
    }
    { // a heap under tarpaulins, silver below, blue on top, a line round it; a bicycle at the wall
      const [s, t, l, d, h] = U.heap, r = rnd(77), at2 = (ds, dt) => (x, y) => P(s + ds + x, t + dt + y); for (const [layer, tint, ds, dt, a, e, k, o] of [[LAYER.MEMBRANE, '#aeb2b3', 0.05, 0, 0.46, 0.46, 0.4, { crease: 0.12 }], [LAYER.MEMBRANE, '#b9bdbd', 0.42, 0.06, 0.24, 0.32, 0.56, { steep: 1.4, crease: 0.14 }], [LAYER.FABRIC, '#2d4f9a', -0.22, -0.1, 0.16, 0.27, 1, { steep: 2.2, crease: 0.13 }], [LAYER.FABRIC, '#31559f', -0.66, 0.05, 0.14, 0.24, 0.5, { steep: 1.6, crease: 0.14 }]]) mound(I.use(layer, tint, 0.05), at2(ds, dt), r, l * a, d * e, F0 + 0.004, h * k, o); plan.block(on([[s - l / 2, t - d / 2], [s + l / 2, t - d / 2], [s + l / 2, t + d / 2], [s - l / 2, t + d / 2]]), 0, h);
    }
    { const [bs, bt, deg] = U.bike, a2 = Math.atan2(w.uy, w.ux) + (deg * Math.PI) / 180, p = P(bs, bt); bicycle(I, ...p, a2, 5, '#3b3f42', F0); plan.block([[[p[0] - Math.cos(a2) * 0.8, p[1] - Math.sin(a2) * 0.8], [p[0] + Math.cos(a2) * 0.8, p[1] + Math.sin(a2) * 0.8]], 0.2], 0, 1.1); }
    R.gap(P(edge[0][0] - 0.05, c), P(edge[1][0] - 0.05, edge[1][1]), F0 - 0.1, 4.45); { const m = [(edge[0][0] + edge[1][0]) / 2, (edge[0][1] + edge[1][1]) / 2]; R.seen(m[0] + 0.05, m[1], 1, 0.08, 62, null, true); }
    return [ring, slab];
  }

  // ---------------------------------------------------------------- walking, light
  const doors = K.north.filter((q) => q[0] === 'yard'), sill = [...doors.filter((q) => q[3]), K.north.find((q) => q[0] === 'hall')].map((q) => rect(q[1], q[2], tN - 0.02, OUT + 0.05)), porch = doors.map((q) => rect(q[1] - 0.05, q[2] + 0.05, OUT - 0.05, OUT + 0.9)), all = on([...lobby.slice(1, 6), ...main.slice(1, -1), ...lobby.slice(6, 11), [49.45, B.hall[1]], [49.45, B.hall[0]]]);
  plan.floor(all, F0).floor(slab, F0); for (const r of porch) plan.floor(r, 0); for (const r of [...ways, ...sill]) plan.floor(r, F0); plan.floor(on([[U.rim[0][0] - 0.05, U.rim[0][1]], [U.edge[0][0] + 1.6, U.edge[0][1]], [U.edge[1][0] + 1.6, U.edge[1][1]], [U.rim[1][0] - 0.05, U.rim[1][1]]]), 0);
  (C.doorways ||= []).push(...porch);
  R.beyond(P(49.5, B.hall[1] + 0.05), P(49.5, B.hall[0] - 0.05), F0, B.hall[2], '#c5cfd1', 0.9);
  R.picture(cards(printed), prints.texture, { cut: true }); R.screen(cards(shining), lights.texture, 1.9);
  // from the hall one looks through its open door along the corridor, and the other way into the hall
  const m = (B.hall[0] + B.hall[1]) / 2; R.seen(49.5, m, -1, 0, 46); hall.seen(49.5, m, 1, 0, 82, 'corridor');
  for (const q of doors) R.seen((q[1] + q[2]) / 2, OUT, 0, 1, 55, null, true);
  R.finish({ box: [49.4, E1 + 0.3, K.rear.ring[3][1] - 0.35, U.box[4][1] + 0.35], floor: -0.3, top: 5.4, slab: 3.15, seed: [60, 20.2, 1.5], rings: [all, under, ...ways, ...sill], glow: 2.5, high: 12, dayLift: [9, 0.8, 2.2] });

  // what stands for them while nobody is near: painted rooms behind the doors to the yard, a bare space under the court, about as bright as the hall is by day
  {
    const S = new Mesher({ cap: 256 }), panes = new Mesher({ rooms: true, cap: 64 }), z1 = U.h, u1 = doors[0][1] - 1, a = P(u1, OUT - 0.04), b = P(E1, OUT - 0.04), F = Face.between({ M: S, G: panes }, a, b), hollow = under, wall = (p, q) => face(S, p, q).rect(0, dist(p, q), F0, z1, 0);
    for (const [, p, q] of doors) F.glass(p - u1, q - u1, 0.05, U.head - 0.02, 0, { room: ROOM.LOBBY, w: 3.4, sh: 2.9, d: 4, base: F0, tint: '#a3b0b0', seed: 7 });
    S.use(LAYER.POUR, '#676562').cap(slab, [], F0).use(LAYER.STUCCO, '#989a97').cap(hollow, [], z1, { up: false }); S.use(LAYER.STUCCO, '#9a9c99'); hollow.forEach((p, i) => { if (i !== 4) wall(p, hollow[(i + 1) % hollow.length]); });
    { const [s, t, a2] = U.column, r = a2 / 2; S.use(LAYER.STUCCO, '#d9dbd9').at(...P(s, t), w.ux, w.uy, 0).box(-r, r, F0, z1, -r, r, BOTTOM | TOP); }
    for (const x of [S.mesh(C.mats.surface, { cast: false, name: 'corridor:stand' }), panes.mesh(C.mats.glass, { cast: false, name: 'corridor:stand' })]) { C.groups.buildings.add(x); C.register(KEY, x); R.stand.push(x); }
  }
  C.corridor = { ring: ccw(all) };
}
