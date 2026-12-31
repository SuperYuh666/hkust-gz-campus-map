// W2's corridor with the laboratories: from its portal of bronze-coloured steel opposite the second door of the High Bay past doors, screens and a roller shutter to where link.js goes on before
// the wall with the map, and the passage that leaves it southwards, bends with the wings, passes the glass front of the central laboratory and ends at the corridor of W1 (corridor.js).
// Plan: data/labs-plan.js. What lies behind doors and glass is not known; pictures on the screens are drawn for this map.
import { Interior, LAYER, BACK, LEFT, RIGHT, TOP, BOTTOM, FRONT, band, beside, cards, door, face, glassLeaf, rnd } from '../build/indoor.js';
import { PANEL, panelled, portal } from '../build/panels.js';
import { Sheet, slide } from '../build/pictures.js';
import { LINK } from '../data/link-plan.js';
import { LABS as K, WESTWAY } from '../data/labs-plan.js';
import { ccw } from './campus.js';

const KEY = 'W2', { white: WHITE, pale: PALE, ink: INK, seam: SEAM, joint: JOINT } = PANEL, COPPER = '#cfb29c', STONE = `rgb(${PANEL.slabs})`;
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export function buildLabs(C) {
  const v = C.wings?.W2, w = C.wings?.W1, room = (n) => C.rooms?.find((r) => r.name === n), hall = room('highbay'), cor = room('corridor'), link = room('link'), west = room('westway'); if (!v || !w || !hall || !cor || !link || !west) return;
  const R = new Interior(C, KEY, 'labs', v), { I, top, T, plan } = R, { floor: F0, ceiling: Z1, south: tS, north: tN, end: E1, portal: G, passage: X } = K, E0 = G.s[2], Q = (s, t) => v.pt(s, t), A = (s, t) => w.pt(s, t), rect = (s0, s1, t0, t1) => [Q(s0, t0), Q(s1, t0), Q(s1, t1), Q(s0, t1)], mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  const box = (M, s0, s1, t0, t1, z0, z1, skip = 0) => M.at(v.x0, v.y0, v.ux, v.uy, 0).box(s0, s1, z0, z1, t0, t1, skip);
  /** Where a line along the northern part of the passage, s in W2, meets the one along the southern part, s in W1. */
  const knee = (s2, s1) => { const p = Q(s2, 0), q = A(s1, 0), d = [Q(s2, 1)[0] - p[0], Q(s2, 1)[1] - p[1]], e = [A(s1, 1)[0] - q[0], A(s1, 1)[1] - q[1]], f = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / (d[0] * e[1] - d[1] * e[0]); return [p[0] + d[0] * f, p[1] + d[1] * f]; };
  const [xE, yE] = X.east, [xW, yW] = X.west, bE = knee(xE, yE), bW = knee(xW, yW), eE = A(yE, X.end), eW = A(yW, X.end);

  // walls with the way on their right: both of the corridor; those of the passage, north and south of its bend, by t of W2 and of W1
  const tE = v.st(bE)[1], tW = v.st(bW)[1], uE = w.st(bE)[1], uW = w.st(bW)[1];
  const SIDE = { S: { a: Q(E0, tS), b: Q(E1, tS), d: (s) => s - E0 }, N: { a: Q(E1, tN), b: Q(E0, tN), d: (s) => E1 - s }, EN: { a: Q(xE, tS), b: bE, d: (t) => tS - t }, ES: { a: bE, b: eE, d: (t) => uE - t }, WN: { a: bW, b: Q(xW, tS), d: (t) => t - tW }, WS: { a: eW, b: bW, d: (t) => t - X.end } };
  const prints = new Sheet(1024, 600), lights = new Sheet(1024, 512, '#000000'), printed = [], shining = [];
  const poster = prints.add(170, 370, (d, x, y) => { const f = d.createLinearGradient(0, 0, 0, y); f.addColorStop(0, '#a9cbe6'); f.addColorStop(0.55, '#cfcfe6'); f.addColorStop(1, '#dcb6d2'); d.fillStyle = f; d.fillRect(0, 0, x, y); const r = rnd(14); d.fillStyle = '#3b5f9c'; d.fillRect(12, 18, 84, 9); d.fillRect(12, 34, 60, 9); d.fillStyle = '#5d6f92'; for (let i = 0; i < 10; i++) d.fillRect(12, 80 + i * 11, 142 - 50 * r(), 4); d.fillStyle = 'rgba(255,255,255,0.75)'; for (let i = 0; i < 4; i++) d.fillRect(12 + (i % 2) * 75, 205 + Math.floor(i / 2) * 50, 68, 42); });
  const kit = panelled(R, { floor: F0, ceiling: Z1, sides: SIDE, prints, lights, printed, shining }), { sub, lay, bar, card, stop, plain, setBack, niche, notice, exit, FR } = kit;
  const PAGES = [6, 9, 3].map((n) => lights.add(300, 176, (g, x, y) => { slide(g, x, y, n); g.fillStyle = 'rgba(26, 18, 24, 0.4)'; g.fillRect(0, 0, x, y); }));

  // ---------------------------------------------------------------- floors: stone up to the doors of the portal, from there a pale coating
  const ways = [], corridor = rect(E0 - 0.02, E1 + 0.02, tS, tN), passage = ccw([Q(xE, tS), bE, eE, eW, bW, Q(xW, tS)]), [g0, g1] = G.s, gate = rect(g0, E0, ...G.t);
  I.use(LAYER.GLOSS, STONE).cap(rect(g0, g1 - 0.02, ...G.t), [], F0).use(LAYER.EPOXY, PALE).cap(rect(g1 - 0.02, E0, ...G.t), [], F0).cap(corridor, [], F0).cap(passage, [], F0); I.use(LAYER.PLASTER, '#dedcd5'); box(I, g1 - 0.05, g1 + 0.03, ...G.t, F0, F0 + 0.004, BOTTOM);
  { const [s0, s1, t0, t1] = K.hatch; I.use(LAYER.STUCCO, '#8f8d88'); for (const [p, q] of [[Q(s0, t0), Q(s1, t0)], [Q(s0, t1), Q(s1, t1)], [Q(s0, t0), Q(s0, t1)], [Q(s1, t0), Q(s1, t1)]]) I.sweep([p, q], [[0.003, F0 + 0.0036], [-0.003, F0 + 0.0036]]); }
  { // yellow tape on the stone where the leaves of the portal swing
    const [d0, d1] = G.door, r = (d1 - d0) / 2 - 0.03; I.use(LAYER.RUBBER, '#e2c231'); for (const [t, m] of [[d0, 1], [d1, -1]]) for (let i = 0; i < 9; i++) { const f = ((i + 0.2) / 9) * (Math.PI / 2), g = ((i + 0.75) / 9) * (Math.PI / 2), at = (u) => Q(g1 - 0.06 - Math.sin(u) * r, t + m * Math.cos(u) * r); I.sweep([at(f), at((f + g) / 2), at(g)], [[0.012, F0 + 0.0036], [-0.012, F0 + 0.0036]]); }
  }

  // ---------------------------------------------------------------- portal
  portal(R, { ...G, door: [G.door[0], G.door[1], G.door[2] + F0], soffit: G.soffit + F0 }, F0, [tS, tN, Z1]);
  { const a = Q(E0, G.t[1]), b = Q(g0, G.t[1]); face(I.use(LAYER.POWDER, '#17191b'), a, b).box(0.62, 0.7, F0 + 1.34, F0 + 1.44, 0, 0.022, BACK); } // reader before the doors

  kit.shutter(K.shutter.s, K.shutter.field, [tS, tN]);

  // ---------------------------------------------------------------- walls
  const KIND = {
    glass: kit.glass,
    door(k, s0, s1, n, look, sign) { // white doors in a recess, some with a narrow pane and a plate of steel at their foot, some with a yellow label; a sign over them
      const [a, b, m, u] = setBack(k, s0, s1), h = n > 1 ? u : Math.min(0.5, u); door(I, a, b, m - h, m + h, F0, 2.2, { leaves: n, lite: look === 1 && '#3c484d', kick: look > 0 && '#5f5750', back: -0.012, tone: '#e6e7e4', frame: '#d6d8d6' }); notice(a, b, m + h * 0.42);
      if (look === 2) { face(I.use(LAYER.GLOSS, '#c8b68c'), a, b); for (const e of [-1, 1]) I.rect(m + e * 0.36 - 0.05, m + e * 0.36 + 0.05, F0 + 0.75, F0 + 1.95, 0.0165); face(I.use(LAYER.PLASTER, '#e0b62c'), a, b).rect(m - 0.2, m - 0.1, F0 + 1.3, F0 + 1.62, 0.0165); }
      if (sign) { const s = (s0 + s1) / 2; bar(k, I.use(LAYER.POWDER, '#8c918f'), s - 0.18, s + 0.18, 2.72, 2.89, 0.03, 0.05); card(shining, k, s - 0.165, s + 0.165, 2.732, 2.878, 0.0545, kit.EXIT[1]); }
    },
    leaf(k, s0, s1) { plain(k, s0, s1); const { a, b } = SIDE[k], [p, q] = kit.span(k, s0, s1); door(I, a, b, p + 0.01, q - 0.01, F0, 2.05, { back: -0.02, tone: '#e4e5e2', frame: '#d2d4d2' }); },
    way() {},
    bay(k, s0, s1, D) { recess(k, s0, s1, D, '#ebe0d4'); const m = (s0 + s1) / 2; R.strip(m, tN + D * 0.55, Z1 - 0.014, s1 - s0 - 0.5, 0.09, 14, '#ffe2c4'); },
  };
  /** Recess as high as the way itself, with the black skirting round it. */
  function recess(k, s0, s1, D, tone = WHITE) { const [c, e] = niche(k, s0, s1, D, Z1 - 0.004, LAYER.POWDER, tone), [a, b] = sub(k, s0, s1); for (const l of [[a, c], [c, e], [e, b]]) band(I.use(LAYER.POWDER, INK), l, 0, 0.013, F0, F0 + 0.13); ways.push([a, b, e, c]); return [c, e]; }
  /** One wall after another: what is listed for it, plain panels between. */
  const run = (k, from, to, list) => { let s = from; for (const q of [...list].sort((a, b) => a[1] - b[1])) { if (q[1] > s + 0.01) plain(k, s, q[1]); KIND[q[0]](k, q[1], q[2], ...q.slice(3)); s = q[2]; } plain(k, s, to); };
  run('S', E0, E1, K.walls.S); run('N', E0, E1, K.walls.N);
  { // the box that stands out of the south wall; at the end the wall of link.js stands further in: a dark blue panel on the step
    const [s0, s1, d] = K.pier, l = [Q(s0, tS), Q(s0, tS + d), Q(s1, tS + d), Q(s1, tS)]; for (let i = 0; i < 3; i++) { R.wall(I.use(LAYER.POWDER, WHITE), l[i], l[i + 1], F0, Z1); band(I.use(LAYER.POWDER, INK), [l[i], l[i + 1]], 0, 0.013, F0, F0 + 0.13); } lay('S', I.use(LAYER.STUCCO, SEAM), s0, s1, 0.858, 0.862, d + 0.0038);
    const D = K.walls.N.find((q) => q[0] === 'bay')[3], a = Q(E1, LINK.north), b = Q(E1, tN + D); R.wall(I.use(LAYER.POWDER, WHITE), a, b, F0, Z1); band(I.use(LAYER.POWDER, INK), [a, b], 0, 0.013, F0, F0 + 0.13); face(I.use(LAYER.GLOSS, '#23365f'), a, b).box(0.06, 0.39, F0 + 0.4, F0 + 2.4, 0, 0.02, BACK); box(top.use(LAYER.POWDER, WHITE), E1 - 0.004, E1 + 0.05, tS, LINK.north, LINK.low - 0.002, Z1, TOP | RIGHT | FRONT | BACK);
  }

  // ---------------------------------------------------------------- walls of the passage
  {
    const N = X.north, M = X.south, glassy = (k, s0, s1, posts = [0, 0]) => { kit.open = posts; film(k, s0, s1); kit.open = [0, 0]; };
    Object.assign(KIND, { recess(k, s0, s1, D, shut) { const [c, e] = recess(k, s0, s1, D); if (shut) { const l = dist(c, e), m = l / 2, u = Math.min(0.8, m - 0.04); door(I, c, e, m - u, m + u, F0, 2.2, { back: -0.02, tone: '#e6e7e4', frame: '#d6d8d6' }); } }, steel(k, s0, s1, h) { plain(k, s0, s1); const { a, b } = SIDE[k], [p, q] = kit.span(k, s0, s1); door(I, a, b, p, q, F0, h, { leaves: 2, back: -0.02, tone: '#e4e5e2', frame: '#d2d4d2' }); I.use(LAYER.STUCCO, '#5f6466'); for (const z of [0.3, 1.05, 1.8]) face(I, a, b).box(q - 0.075, q - 0.045, F0 + z - 0.07, F0 + z + 0.07, 0.02, 0.036, BACK); },
      film: (k, s0, s1) => glassy(k, s0, s1), first: (k, s0, s1) => glassy(k, s0, s1, [1, 0]), last: (k, s0, s1) => glassy(k, s0, s1, [0, 1]), entrance, blue(k, s0, s1) { kit.blue(k, s0, s1, X.name[0], null, X.name[1], X.name[2], '#1746ad'); } });
    run('EN', tE, tS, [['recess', ...N.recess, 1], ['door', ...N.door, 1, 0]]); run('WN', tW, tS, [['recess', ...N.back, 0], ['steel', ...N.steel], ['first', tW, X.glass]]);
    run('ES', X.end, uE, [['recess', ...M.recess, 1], ['door', ...M.door, 2, 0]]); run('WS', X.end, uW, [['recess', ...M.bay, 0], ['film', M.front[0], M.blue], ['blue', M.blue, M.entrance[0]], ['entrance', ...M.entrance], ['last', M.entrance[1], uW]]);
    for (const [k, l] of [['EN', N], ['ES', M]]) { kit.hidden(k, ...l.hydrant); kit.tablet(k, l.tablet); for (const t of [l.bell ?? l.bells].flat()) kit.bell(k, t); } kit.tablet('WN', N.pad); kit.button('ES', M.switch, 1.4); exit('ES', M.sign, F0 + 0.42, 0); exit('WS', M.west, F0 + 0.42, 0);
    for (const z of [1.5, 1.86]) bar('WN', I.use(LAYER.BRUSHED, '#a58a62'), N.plates + 0.12, N.plates + 0.42, F0 + z - 0.03, F0 + z + 0.03, 0, 0.01); bar('WN', I.use(LAYER.POWDER, '#17191b'), -16.22, -16.14, F0 + 1.48, F0 + 1.62, 0, 0.022);
    { const a = SIDE.WN, l = a.d(tS); printed.push([beside(a.a, a.b, l - 1.34, 0.006), beside(a.a, a.b, l - 0.04, 0.006), 1.3, 1.66, kit.rooms(1)]); } // which rooms lie round the corner
    across(M.across);
  }
  /** Sheets of glass with a film whose blue pales upwards, in a black frame. */
  function film(k, s0, s1) {
    const { open } = kit, p = s0 + (open[0] ? 0 : FR), q = s1 - (open[1] ? 0 : FR), z0 = F0 + 0.16, z1 = Z1 - FR - 0.01, n = 32, C3 = [[0, [56, 110, 170]], [0.22, [86, 144, 192]], [0.45, [160, 200, 222]], [0.62, [212, 226, 229]], [1, [221, 232, 231]]]; kit.frame(k, s0, s1); kit.pane(k, s0, s1, '#dde8e7');
    for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, j = C3.findIndex((c) => c[0] > f), g = (f - C3[j - 1][0]) / (C3[j][0] - C3[j - 1][0]), c = C3[j][1].map((x, m) => Math.round(C3[j - 1][1][m] + (x - C3[j - 1][1][m]) * g)); lay(k, I.use(LAYER.GLOSS, `rgb(${c.join(',')})`), p, q, z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n, 0.018); }
  }
  /** Entrance of the central laboratory: a black frame, behind it a recess lined with metal of the colour of copper, lines of warm light, two glass doors at its back. */
  function entrance(k, s0, s1) {
    const D = 1.15, W = 0.07, z1 = F0 + 2.55, [a, b, l] = sub(k, s0 + W, s1 - W), [c, e] = sub(k, s0 + W, s1 - W, -D), F = () => face(I, a, b), h = z1 - 0.3; stop(k, s0, s0 + W); stop(k, s1 - W, s1);
    I.use(LAYER.POWDER, INK); bar(k, I, s0, s0 + W, F0, Z1 - 0.01, 0, 0.05, BACK | TOP | BOTTOM); bar(k, I, s1 - W, s1, F0, Z1 - 0.01, 0, 0.05, BACK | TOP | BOTTOM); bar(k, I, s0 + W, s1 - W, z1, z1 + W, 0, 0.05, BACK | LEFT | RIGHT); bar(k, I, s0 + W, s1 - W, Z1 - FR - 0.01, Z1 - 0.01, 0, 0.046, BACK | LEFT | RIGHT | TOP); lay(k, I.use(LAYER.GLOSS, '#dde8e7'), s0 + W, s1 - W, z1 + W, Z1 - FR - 0.01, 0.014);
    I.use(LAYER.BRUSHED, COPPER); F().quad([0, F0, 0.05], [0, F0, -D], [0, z1, -D], [0, z1, 0.05]).quad([l, F0, -D], [l, F0, 0.05], [l, z1, 0.05], [l, z1, -D]).rect(0, l, h, z1, -D); I.cap([beside(a, b, 0, 0.05), beside(a, b, l, 0.05), e, c], [], z1, { up: false }); I.use(LAYER.STUCCO, '#8b867f').cap([a, b, e, c], [], F0); plan.block([[a, c], 0.02], 0, z1).block([[b, e], 0.02], 0, z1).block([[c, e], 0.05], 0, z1); ways.push([a, b, e, c]);
    I.use(LAYER.GLOW, '#ffd2ac'); for (const x of [0.012, l - 0.037]) F().box(x, x + 0.025, F0, z1 - 0.03, -0.42, -0.395, BOTTOM); F().box(0.04, l - 0.04, z1 - 0.03, z1 - 0.01, -0.42, -0.395, TOP); const [s, t] = v.st(beside(a, b, l / 2, -0.55)); R.spot(s, t, z1 - 0.1, 0, 0, -1, 12, 2);
    const o = { tone: '#8d7a66', layer: LAYER.BRUSHED, pull: 1, w: 0.07 }, at = (x) => beside(c, e, x, 0.03); glassLeaf(I, T, at(0.02), at(l / 2 - 0.003), F0 + 0.012, h, o); glassLeaf(I, T, at(l - 0.02), at(l / 2 + 0.003), F0 + 0.012, h, o); face(I.use(LAYER.GLOSS, '#c9b9a5'), c, e).rect(0, l, F0, h, -0.02); face(I.use(LAYER.POWDER, '#17191b'), b, e).box(0.62, 0.7, F0 + 1.3, F0 + 1.44, 0, 0.02, BACK);
  }
  /** White glass door across the passage, nearly as high as it: the western leaf is shut, the eastern one stands open southwards. */
  function across(t) {
    const a = A(yW, t), b = A(yE, t), l = dist(a, b), f = 0.07, z = F0 + 2.62, hl = z - 0.07, m = l / 2, F = () => face(I.use(LAYER.POWDER, '#eceeeb'), a, b); // the right of this line is the north
    F().box(0, f, F0, z, -0.05, 0.05, TOP | BOTTOM).box(l - f, l, F0, z, -0.05, 0.05, TOP | BOTTOM).box(f, l - f, hl + 0.01, z, -0.05, 0.05, LEFT | RIGHT).box(0, l, z, Z1, -0.03, 0.03, TOP | LEFT | RIGHT); const o = { tone: '#eceeeb', w: 0.11, foot: 0.13, pull: 1, grip: [0.7, 2.1], ribbon: F0 + 1.05 };
    const shut = [beside(a, b, f + 0.004), beside(a, b, m - 0.004)], free = [beside(a, b, l - f - 0.03, -0.03), beside(a, b, l - f - 0.1, -0.03 - (m - f - 0.01))]; for (const q of [shut, free]) { glassLeaf(I, T, ...q, F0 + 0.012, hl, o); plan.block([q, 0.03], 0, Z1); } for (const [x, y] of [[0, f], [l - f, l]]) plan.block([[beside(a, b, x), beside(a, b, y)], 0.05], 0, Z1);
    F().box(m - 0.36, m + 0.02, hl - 0.05, hl + 0.01, 0.05, 0.09, BACK); I.use(LAYER.GLOW, '#58c06a'); face(I, a, b).box(m - 0.05, m - 0.035, hl - 0.045, hl - 0.03, 0.09, 0.092, BACK); // magnet that holds the leaves
  }

  // ---------------------------------------------------------------- on the walls, across the corridor
  let lit = 0; for (const [k, s0, s1, on] of K.screens) kit.screen(k, s0, s1, F0 + K.screen[0], F0 + K.screen[1], on && PAGES[lit++ % 3]); for (const q of K.tablets) kit.tablet(...q); for (const [k, s] of K.readers) bar(k, I.use(LAYER.POWDER, '#17191b'), s - 0.035, s + 0.035, F0 + 1.28, F0 + 1.42, 0, 0.024);
  for (const [k, s] of K.signs) exit(k, s, F0 + 0.42, 1); for (const q of K.bells) kit.bell(...q); for (const q of K.hydrants) kit.hidden(...q); kit.hall(...K.name);
  top.use(LAYER.BRUSHED, '#c9cccb'); box(top, K.joint - 0.07, K.joint + 0.07, tS, tN, Z1 - 0.012, Z1 - 0.004, TOP); kit.hang(K.hung[0], K.hung[1], F0 + K.hung[2]);

  // ---------------------------------------------------------------- ceilings: tiles, lines of light; the one of the passage bends with it
  {
    top.use(LAYER.PLASTER, '#f5f4f1').cap(corridor, [], Z1, { up: false }).cap(passage, [], Z1, { up: false }); kit.tiles([E0, E1], K.joints, [[K.tiles, K.joint], [K.joint + 1.05, K.shutter.s[0]], [K.shutter.s[1] + 0.45, E1]], [tS, tN]); kit.lines(K.lamps, ...K.lamp); kit.grilles(K.grilles); kit.heads(E0 + 2.2, E1 - 1, -14.2); kit.domes(K.domes);
    const { n, s, lit: near, turned } = X.lamps, seam = (p, q) => top.use(LAYER.STUCCO, JOINT).sweep([p, q], [[-0.0045, Z1 - 0.004], [0.0045, Z1 - 0.004]]), k0 = knee(n, s), end = A(s, X.end + 0.35), from = Q(n, tS - 0.9);
    for (const d of [-0.6, 0.6]) { const m = knee(n + d, s + d); seam(Q(n + d, tS), m); seam(m, A(s + d, X.end)); } for (let t = tS - 0.02; t > Math.min(tE, tW) + 0.3; t -= 1.2) seam(Q(xE, t), Q(xW, t)); for (let t = X.end + 0.55; t < Math.min(uE, uW) - 0.3; t += 1.2) seam(A(yE, t), A(yW, t)); seam(bE, bW);
    band(top.use(LAYER.POWDER, '#d3d4d2'), [from, k0, end], -0.08, 0.08, Z1 - 0.008, Z1); band(top.use(LAYER.STUCCO, '#8f9392'), [from, k0, end], -0.068, 0.068, Z1 - 0.0118, Z1 - 0.004); const glow = (p, q) => { const l = dist(p, q), k = Math.max(1, Math.round(l / 0.9)); face(top.use(LAYER.GLOW, '#fff8ec'), p, q).box(0, l, Z1 - 0.018, Z1 - 0.012, -0.062, 0.062, TOP); for (let i = 0; i < k; i++) { const [x, y] = v.st(mix(p, q, (i + 0.5) / k)); R.spot(x, y, Z1 - 0.07, 0, 0, -1, (3.8 * l) / k, 1); } };
    for (const [t0, t1] of near) glow(Q(n, t1), Q(n, t0)); for (const [t1, t0] of turned) glow(A(s, t1), A(s, t0)); { const p = Q(n + 0.85, -17.2), g = Q(n - 0.75, -24.4); kit.domes([v.st(p), v.st(g)].map(([x, y]) => [x, y])); }
    for (const [x, t, one] of [[n - 0.6, -18.1, 0], [n - 0.6, -21.4, 0], [s - 0.55, 30.4, 1], [s - 0.55, 25.2, 1]]) { const p = one ? A(x, t) : Q(x, t); top.use(LAYER.POWDER, '#eceae4').cyl(...p, Z1 - 0.022, Z1, 0.082, 0.085, 20, { top: false, bottom: true }).cyl(...p, Z1 - 0.036, Z1 - 0.022, 0.034, 0.046, 14, { top: false, bottom: true }); }
  }

  // ---------------------------------------------------------------- what stands about: a stand with a poster, a cleaner's cart
  {
    const [s, t, wide, deg] = K.stand, g = (deg * Math.PI) / 180, u = [v.ux * Math.cos(g) + v.uy * Math.sin(g), v.uy * Math.cos(g) - v.ux * Math.sin(g)], c = Q(s, t), e = wide / 2, q = (x, z) => [c[0] + u[0] * x, c[1] + u[1] * x, z], h = 2; I.use(LAYER.POWDER, '#9fb0c4').at(...c, ...u, 0).box(-e - 0.03, e + 0.03, F0, F0 + 0.035, -0.135, 0.135, BOTTOM); I.use(LAYER.ALU, '#b9c3cc').tube([q(-e, F0 + 0.03), q(-e, F0 + h - 0.1), q(-e + 0.1, F0 + h), q(e - 0.1, F0 + h), q(e, F0 + h - 0.1), q(e, F0 + 0.03)], 0.016, 8);
    I.use(LAYER.PLASTER, '#cfd2e2').at(...c, ...u, 0).box(-e + 0.02, e - 0.02, F0 + 0.1, F0 + h - 0.05, -0.006, 0.006, 0); for (const m of [1, -1]) { const o = [u[1] * m * 0.0105, -u[0] * m * 0.0105], a = q(-m * (e - 0.03), 0), b = q(m * (e - 0.03), 0); printed.push([[a[0] + o[0], a[1] + o[1]], [b[0] + o[0], b[1] + o[1]], F0 + 0.12, F0 + h - 0.07, poster]); } plan.block([[q(-e, 0), q(e, 0)].map((p) => p.slice(0, 2)), 0.06], 0, h);
  }
  { // yellow bag in a dark frame, blue lid, bottles on it, wheels, a broom at its end
    const [t1, t0] = X.cart, s1 = yW - 0.09, s0 = s1 - 0.52, M = (m) => m.at(w.x0, w.y0, w.ux, w.uy, F0), b = (p, q, t, u, z, y, skip = 0) => M(I).box(p, q, z, y, t, u, skip); I.use(LAYER.POWDER, '#25282b'); b(s0, s1, t0, t1, 0.14, 0.2); b(s0, s1, t0, t0 + 0.04, 0.2, 0.92); b(s0 + 0.02, s1 - 0.02, t1 - 0.62, t1 - 0.58, 0.2, 0.9); I.use(LAYER.FABRIC, '#e3b31c'); b(s0 + 0.03, s1 - 0.03, t1 - 0.57, t1 - 0.02, 0.24, 0.9, TOP); I.use(LAYER.POWDER, '#24408e'); b(s0 - 0.01, s1 + 0.01, t1 - 0.6, t1 + 0.01, 0.9, 0.96); b(s0 + 0.01, s1 - 0.01, t0, t1 - 0.6, 0.86, 0.9);
    const r = rnd(8); for (let i = 0; i < 6; i++) { const c = A(s0 + 0.1 + 0.32 * r(), t0 + 0.12 + 0.13 * i * (t1 - t0 - 0.2)); I.use(LAYER.GLOSS, ['#e8ecec', '#d9d34e', '#58a05a', '#e9eef0', '#7fa6cf', '#e2e4e2'][i]).cyl(...c, F0 + 0.9, F0 + 1.1, 0.04, 0.036, 12).cyl(...c, F0 + 1.1, F0 + 1.15, 0.016, 0.014, 8); }
    I.use(LAYER.RUBBER, '#1e2022'); for (const s of [s0 + 0.05, s1 - 0.05]) for (const t of [t0 + 0.12, t1 - 0.12]) I.tube([[...A(s - 0.015, t), F0 + 0.075], [...A(s + 0.015, t), F0 + 0.075]], 0.075, 14); I.use(LAYER.POWDER, '#2f6ab0').tube([[...A(s0 - 0.03, t0 + 0.14), F0 + 0.16], [...A(s0 - 0.05, t0 + 0.12), F0 + 1.32]], 0.012, 7); I.use(LAYER.PLASTER, '#d8436a'); b(s0 - 0.12, s0 - 0.005, t0 + 0.0, t0 + 0.28, 0.02, 0.16);
    plan.block([A(s0 - 0.05, t0), A(s1, t0), A(s1, t1), A(s0 - 0.05, t1)], 0, 1.2);
  }

  // ---------------------------------------------------------------- walking, light, what is seen of it from where
  for (const r of [corridor, gate, passage, ...ways].map((l) => ccw(l))) plan.floor(r, F0);
  R.picture(cards(printed), prints.texture, { cut: true }); R.screen(cards(shining), lights.texture, 1.8);
  const mG = (G.t[0] + G.t[1]) / 2, [yn, ym] = [(yE + yW) / 2, X.end], mL = (LINK.south + LINK.north) / 2, [d0, d1] = WESTWAY.doors[1], mD = (d0 + d1) / 2, view = (r, p, q, reach, only) => { const a = r.w.st(p), b = r.w.st(q); r.seen(a[0], a[1], b[0] - a[0], b[1] - a[1], reach, only); };
  R.beyond(Q(g0 + 0.03, G.t[1]), Q(g0 + 0.03, G.t[0]), F0, F0 + G.soffit, '#c9cbc9', 0.8).beyond(Q(E1 - 0.02, LINK.south), Q(E1 - 0.02, LINK.north), F0, LINK.low, '#dfe8e8', 1.8).beyond(A(yW, ym + 0.02), A(yE, ym + 0.02), F0, Z1, '#d9d8d3', 0.9);
  view(R, Q(g0, mG), Q(g0 - 1, mG), 20, 'westway'); view(R, Q(g0, mG), Q(g0 - 1, mG), 40, 'highbay'); view(west, Q(g0, mG), Q(g0 + 1, mG), 50, 'labs'); view(hall, Q(47.07, mD), Q(48.07, mD), 45, 'labs');
  view(R, Q(E1, mL), Q(E1 + 1, mL), 46, 'link'); view(link, Q(E1, mL), Q(E1 - 1, mL), 60, 'labs'); view(R, A(yn, ym), A(yn, ym - 1), 18, 'corridor'); view(cor, A(yn, ym), A(yn, ym + 1), 26, 'labs');
  R.finish({ box: [g0 - 0.1, E1 + 0.15, Math.min(v.st(eE)[1], v.st(eW)[1]) - 0.3, tN + 1.2], floor: -0.3, top: 3.25, slab: 3.05, seed: [60, -14.2, 1.5], rings: [corridor, gate, passage, ...ways].map((l) => ccw(l)), glow: 2.5, high: 12, dayLift: [9, 0.8] });
}
