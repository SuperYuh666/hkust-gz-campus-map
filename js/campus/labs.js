// W2's corridor with the laboratories: from its portal of bronze-coloured steel opposite the second door of the High Bay past doors, screens and a roller shutter to where link.js goes on before
// the wall with the map, and the passage that leaves it southwards, bends with the wings, passes the glass front of the central laboratory and ends at the corridor of W1 (corridor.js).
// Plan: data/labs-plan.js. What lies behind doors and glass is not known; pictures on the screens are drawn for this map.
import { Interior, LAYER, BACK, LEFT, RIGHT, TOP, BOTTOM, FRONT, alarm, band, beside, cards, door, face, glassLeaf, rnd } from '../build/indoor.js';
import { FOOT, PANEL, panelled, portal } from '../build/panels.js';
import { Sheet, slide } from '../build/pictures.js';
import { LINK } from '../data/link-plan.js';
import { LABS as K, WESTWAY } from '../data/labs-plan.js';
import { ccw } from './campus.js';

const KEY = 'W2', { white: WHITE, skirt: SKIRT, edge: EDGE, seam: SEAM } = PANEL, PALE = '#c8c6c0', JOINT = '#6d7171', BEIGE = '#f0e8de', COPPER = '#dac6b7', DARK = '#3a332e', LAMP = '#fbfcff', STONE = `rgb(${PANEL.slabs})`;
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export function buildLabs(C) {
  const v = C.wings?.W2, w = C.wings?.W1, room = (n) => C.rooms?.find((r) => r.name === n), hall = room('highbay'), cor = room('corridor'), link = room('link'), west = room('westway'); if (!v || !w || !hall || !cor || !link || !west) return;
  const R = new Interior(C, KEY, 'labs', v), { I, top, T, plan } = R, { floor: F0, ceiling: Z1, south: tS, north: tN, end: E1, portal: G, passage: X } = K, E0 = G.s[2], Q = (s, t) => v.pt(s, t), A = (s, t) => w.pt(s, t), rect = (s0, s1, t0, t1) => [Q(s0, t0), Q(s1, t0), Q(s1, t1), Q(s0, t1)], mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  const box = (M, s0, s1, t0, t1, z0, z1, skip = 0) => M.at(v.x0, v.y0, v.ux, v.uy, 0).box(s0, s1, z0, z1, t0, t1, skip);
  /** The place on a line along the northern part of the passage, s in W2, that lies at t1 in W1. */
  const cross = (s2, t1) => { const u = w.st(Q(s2, 0))[1]; return Q(s2, (t1 - u) / (w.st(Q(s2, 1))[1] - u)); };
  // corners of the passage: its east wall turns in a curve, its west wall in an edge
  const [xE, yE] = X.east, [xW, yW] = X.west, B = X.bend, bE = cross(xE, B.east), bW = cross(xW, B.west), eE = A(yE, X.end), eW = A(yW, X.end), cN = cross(xE, B.round[0]), cS = beside(bE, eE, B.east - B.round[1]), curve = Array.from({ length: 9 }, (_, i) => mix(mix(cN, bE, i / 8), mix(bE, cS, i / 8), i / 8));

  // walls with the way on their right: both of the corridor; those of the passage, north and south of its bend, by t of W2 and of W1
  const tE = v.st(cN)[1], tW = v.st(bW)[1];
  const SIDE = { S: { a: Q(E0, tS), b: Q(E1, tS), d: (s) => s - E0 }, N: { a: Q(E1, tN), b: Q(E0, tN), d: (s) => E1 - s }, EN: { a: Q(xE, tS), b: cN, d: (t) => tS - t }, ES: { a: cS, b: eE, d: (t) => B.round[1] - t }, WN: { a: bW, b: Q(xW, tS), d: (t) => t - tW }, WS: { a: eW, b: bW, d: (t) => t - X.end } };
  const prints = new Sheet(1024, 800), lights = new Sheet(1024, 512, '#000000'), printed = [], shining = [];
  const poster = prints.add(170, 370, (d, x, y) => { const f = d.createLinearGradient(0, 0, 0, y); f.addColorStop(0, '#a9cbe6'); f.addColorStop(0.55, '#cfcfe6'); f.addColorStop(1, '#dcb6d2'); d.fillStyle = f; d.fillRect(0, 0, x, y); const r = rnd(14); d.fillStyle = '#3b5f9c'; d.fillRect(12, 18, 84, 9); d.fillRect(12, 34, 60, 9); d.fillStyle = '#5d6f92'; for (let i = 0; i < 10; i++) d.fillRect(12, 80 + i * 11, 142 - 50 * r(), 4); d.fillStyle = 'rgba(255,255,255,0.75)'; for (let i = 0; i < 4; i++) d.fillRect(12 + (i % 2) * 75, 205 + Math.floor(i / 2) * 50, 68, 42); });
  const kit = panelled(R, { floor: F0, ceiling: Z1, sides: SIDE, prints, lights, printed, shining, boxed: true, lamp: LAMP, ground: PALE }), { sub, lay, bar, card, stop, plain, setBack, niche, notice, exit, leaves } = kit;
  kit.cuts = K.screens.map(([k, s0, s1]) => [k, s0, s1, F0 + K.screen[0], F0 + K.screen[1]]);
  const PAGES = [6, 9, 3].map((n) => lights.add(300, 176, (g, x, y) => { slide(g, x, y, n); g.fillStyle = 'rgba(26, 18, 24, 0.4)'; g.fillRect(0, 0, x, y); }));

  // ---------------------------------------------------------------- floors: stone up to the doors of the portal, from there a pale coating
  const ways = [], corridor = rect(E0 - 0.02, E1 + 0.02, tS, tN), passage = ccw([Q(xE, tS), ...curve, eE, eW, bW, Q(xW, tS)]), [g0, g1] = G.s, gate = rect(g0, E0, ...G.t);
  I.use(LAYER.GLOSS, STONE).cap(rect(g0, g1 - 0.02, ...G.t), [], F0).use(LAYER.EPOXY, PALE).cap(rect(g1 - 0.02, E0, ...G.t), [], F0).cap(corridor, [], F0).cap(passage, [], F0); I.use(LAYER.PLASTER, '#dedcd5'); box(I, g1 - 0.05, g1 + 0.03, ...G.t, F0, F0 + 0.004, BOTTOM);
  { const [s0, s1, t0, t1] = K.hatch; I.use(LAYER.STUCCO, '#8f8d88'); for (const [p, q] of [[Q(s0, t0), Q(s1, t0)], [Q(s0, t1), Q(s1, t1)], [Q(s0, t0), Q(s0, t1)], [Q(s1, t0), Q(s1, t1)]]) I.sweep([p, q], [[0.003, F0 + 0.0036], [-0.003, F0 + 0.0036]]); }
  for (const [s, t] of K.lids) { I.use(LAYER.POWDER, '#55585a'); box(I, s - 0.085, s + 0.085, t - 0.065, t + 0.065, F0, F0 + 0.004, BOTTOM); }
  I.use(LAYER.STUCCO, '#a3a19b').sweep([Q(K.seam, tS), Q(K.seam, tN)], [[0.003, F0 + 0.0036], [-0.003, F0 + 0.0036]]); I.use(LAYER.BRUSHED, '#7d7a72'); for (const [s, t] of K.outlets) I.cyl(...Q(s, t), F0, F0 + 0.004, 0.06, 0.06, 18); // joint and outlets in the floor
  { // yellow tape on the stone where the leaves of the portal swing
    const [d0, d1] = G.door, r = (d1 - d0) / 2 - 0.03; I.use(LAYER.RUBBER, '#e2c231'); for (const [t, m] of [[d0, 1], [d1, -1]]) for (let i = 0; i < 9; i++) { const f = ((i + 0.2) / 9) * (Math.PI / 2), g = ((i + 0.75) / 9) * (Math.PI / 2), at = (u) => Q(g1 - 0.06 - Math.sin(u) * r, t + m * Math.cos(u) * r); I.sweep([at(f), at((f + g) / 2), at(g)], [[0.012, F0 + 0.0036], [-0.012, F0 + 0.0036]]); }
  }

  // ---------------------------------------------------------------- portal
  portal(R, { ...G, door: [G.door[0], G.door[1], G.door[2] + F0], soffit: G.soffit + F0 }, F0, [tS, tN, Z1]);
  { const a = Q(E0, G.t[1]), b = Q(g0, G.t[1]); face(I.use(LAYER.POWDER, '#17191b'), a, b).box(0.62, 0.7, F0 + 1.34, F0 + 1.44, 0, 0.022, BACK); } // reader before the doors

  kit.shutter(K.shutter.s, K.shutter.field, [tS, tN], K.shutter.face);

  // ---------------------------------------------------------------- walls
  const KIND = {
    glass: kit.glass,
    door(k, s0, s1, n, look, sign, deep) { // flush white leaves at the back of a recess: as high as it, or with a panel over them and a plate of steel at their foot, some with narrow panes, some with papers on them; a sign over it
      const [a, b, m, , z1] = setBack(k, s0, s1, deep, { bare: kit.bare }); leaves(a, b, z1, n, { lever: n > 1 ? 2 : 1, ...[{}, { pane: '#565b5c' }, { pane: '#d8c29c' }, {}][look], ...(look && { high: 2.1, kick: true }) }); if (look > 1) notice(a, b, m - 0.6);
      if (sign) { const s = sign; bar(k, I.use(LAYER.POWDER, '#8c918f'), s - 0.17, s + 0.17, Z1 - 0.155, Z1 - 0.01, 0, 0.02); card(shining, k, s - 0.155, s + 0.155, Z1 - 0.147, Z1 - 0.018, 0.0245, kit.EXIT[1]); }
    },
    leaf(k, s0, s1) { plain(k, s0, s1); const { a, b } = SIDE[k], [p, q] = kit.span(k, s0, s1); door(I, a, b, p + 0.01, q - 0.01, F0, 2.05, { back: -0.02, tone: '#e4e5e2', frame: '#d2d4d2' }); },
    way() {},
    bay(k, s0, s1, D) { recess(k, s0, s1, D, BEIGE); const m = (s0 + s1) / 2; R.strip(m, tN + D * 0.55, Z1 - 0.014, s1 - s0 - 0.5, 0.09, 14, '#ffe2c4'); },
  };
  /** Recess as high as the way itself, with the dark skirting round it. */
  function recess(k, s0, s1, D, tone = WHITE) { const [c, e] = niche(k, s0, s1, D, Z1 - 0.004, LAYER.POWDER, tone), [a, b] = sub(k, s0, s1); for (const l of [[a, c], [c, e], [e, b]]) band(I.use(LAYER.POWDER, SKIRT), l, 0, 0.013, F0, F0 + FOOT); ways.push([a, b, e, c]); return [c, e]; }
  /** One wall after another: what is listed for it, plain panels between. */
  const run = (k, from, to, list) => { let s = from; const glass = (q, j, x) => +(q?.[0] === 'glass' && Math.abs(q[j] - x) < 0.01); [...list].sort((a, b) => a[1] - b[1]).forEach((q, i, all) => { if (q[1] > s + 0.01) plain(k, s, q[1]); kit.bare = [glass(all[i - 1], 2, q[1]), glass(all[i + 1], 1, q[2])]; KIND[q[0]](k, q[1], q[2], ...q.slice(3)); s = q[2]; }); plain(k, s, to); };
  run('S', E0, E1, K.walls.S); run('N', E0, E1, K.walls.N);
  { // the box that stands out of the south wall; at the end the wall of link.js stands further in: a dark blue panel on the step
    const [s0, s1, d] = K.pier, l = [Q(s0, tS), Q(s0, tS + d), Q(s1, tS + d), Q(s1, tS)]; for (let i = 0; i < 3; i++) { R.wall(I.use(LAYER.POWDER, WHITE), l[i], l[i + 1], F0, Z1); band(I.use(LAYER.POWDER, SKIRT), [l[i], l[i + 1]], 0, 0.013, F0, F0 + FOOT); } lay('S', I.use(LAYER.STUCCO, SEAM), s0, s1, 0.858, 0.862, d + 0.0038);
    const D = K.walls.N.find((q) => q[0] === 'bay')[3], a = Q(E1, LINK.north), b = Q(E1, tN + D); R.wall(I.use(LAYER.POWDER, WHITE), a, b, F0, Z1); band(I.use(LAYER.POWDER, SKIRT), [a, b], 0, 0.013, F0, F0 + FOOT); face(I.use(LAYER.GLOSS, '#23365f'), a, b).box(0.06, 0.39, F0 + 0.4, F0 + 2.4, 0, 0.02, BACK); box(top.use(LAYER.POWDER, WHITE), E1 - 0.004, E1 + 0.05, tS, LINK.north, LINK.low - 0.002, Z1, TOP | RIGHT | FRONT | BACK);
  }

  // ---------------------------------------------------------------- walls of the passage
  {
    const N = X.north, M = X.south, glassy = (posts, draw) => { const { deep, kick } = kit; Object.assign(kit, { open: posts, deep: 0.028, kick: 0.1 }); draw(); Object.assign(kit, { open: [0, 0], deep, kick }); }, rim = (k, s0, s1, tone) => I.use(LAYER.STUCCO, tone).sweep(sub(k, s0, s1).slice(0, 2), [[0.003, F0 + 0.0036], [-0.003, F0 + 0.0036]]);
    for (let i = 1; i < curve.length; i++) R.wall(I.use(LAYER.POWDER, WHITE), curve[i - 1], curve[i], F0, Z1); band(I.use(LAYER.POWDER, SKIRT), curve, 0, 0.013, F0, F0 + FOOT); band(I.use(LAYER.STUCCO, SEAM), curve, 0, 0.0038, 0.858, 0.862);
    Object.assign(KIND, {
      deep(k, s0, s1, D) { recess(k, s0, s1, D, BEIGE); },
      shut(k, s0, s1, D, n, head, lever) { const [a, b, , , z1] = setBack(k, s0, s1, D, { head: head + 0.1 }); leaves(a, b, z1, n, { lever }); }, // recess whose back is a flush door as high as it
      steel(k, s0, s1, h) { // double door of painted steel in a shallow opening: a grey rail over it, hinges at its southern jamb, a lever and a lock where the leaves meet
        const [c, e, l] = niche(k, s0, s1, 0.05, F0 + h, LAYER.POWDER, WHITE), F = (tone) => face(I.use(LAYER.BRUSHED, tone), c, e), z = F0 + h - 0.045, m = l / 2; leaves(c, e, z, 2, { lever: 0, tone: '#e3e4e3' }); F('#a9abaa').box(0, l, z, F0 + h, 0, 0.03, BACK | TOP | LEFT | RIGHT); F('#7d7f7e'); for (const y of [0.26, 0.95, 1.43, 1.9]) I.box(0.004, 0.03, F0 + y - 0.07, F0 + y + 0.07, 0.003, 0.016, BACK);
        I.box(m - 0.075, m - 0.025, F0 + 0.895, F0 + 0.945, 0.004, 0.04, BACK).box(m - 0.17, m - 0.04, F0 + 0.91, F0 + 0.93, 0.04, 0.058).box(m - 0.07, m - 0.03, F0 + 1, F0 + 1.05, 0.004, 0.024, BACK);
      },
      first: (k, s0, s1) => glassy([1, 0], () => film(k, s0, s1)), front: (k, s0, s1) => glassy([0, 1], () => film(k, s0, s1)), blue: (k, s0, s1) => glassy([1, 1], () => kit.blue(k, s0, s1, X.name[0], 'OFFICE', X.name[1], X.name[2], '#1746ad', 0.31)), entrance,
    });
    run('EN', tE, tS, [['shut', N.recess[0], N.recess[1], N.recess[2], 2, Z1 - 0.1, 2], ['shut', N.door[0], N.door[1], 0.38, 1, F0 + N.door[2], -1]]); run('WN', tW, tS, [['deep', ...N.back], ['steel', ...N.steel], ['first', tW, X.glass]]);
    run('ES', X.end, B.round[1], [['shut', M.recess[0], M.recess[1], M.recess[2], 2, Z1 - 0.22, -1], ['shut', M.door[0], M.door[1], 0.34, 2, Z1 - 0.17, 1]]); run('WS', X.end, B.west, [['front', M.front, M.blue], ['blue', M.blue, M.entrance[0]], ['entrance', ...M.entrance]]);
    rim('EN', N.door[0], N.door[1], '#8f8e89'); rim('ES', M.recess[0], M.recess[1], '#55575a'); { const s = M.door[0] + 0.64, o = 0.022 - 0.34; bar('ES', I.use(LAYER.POWDER, '#8c918f'), s - 0.17, s + 0.17, Z1 - 0.34, Z1 - 0.2, -0.335, o - 0.005); card(shining, 'ES', s - 0.155, s + 0.155, Z1 - 0.333, Z1 - 0.207, o, kit.EXIT[0]); } // sign of the way out over the tall door
    for (const [k, l] of [['EN', N], ['ES', M]]) { kit.hidden(k, ...l.hydrant); kit.tablet(k, l.tablet); kit.bell(k, l.bell); } kit.tablet('WN', N.pad); kit.button('ES', ...M.switch); exit('ES', M.sign, F0 + 0.42, 0); exit('WS', M.west, F0 + 0.42, 0);
    alarm(I, SIDE.ES.a, SIDE.ES.b, SIDE.ES.d(M.siren[0]), F0, Z1 - F0 - 0.09, 1.395, SIDE.ES.d(M.button)); bar('ES', I.use(LAYER.POWDER, '#cfd1cf'), M.siren[1] - 0.09, M.siren[1] + 0.09, Z1 - 0.13, Z1 - 0.03, 0, 0.06);
    { // board of clear acrylic, of which only the edges and a heading in gold show; which rooms lie round the corner, keys over it
      const s = N.board; I.use(LAYER.STUCCO, '#a9aeac'); for (const z of [1.383, 2.193]) lay('WN', I, s - 0.2, s + 0.2, z, z + 0.004, 0.0075); for (const u of [s - 0.2, s + 0.196]) lay('WN', I, u, u + 0.004, 1.387, 2.193, 0.0075); bar('WN', I.use(LAYER.BRUSHED, '#b29a58'), s - 0.17, s + 0.17, 2, 2.055, 0.004, 0.012); kit.rooms('WN', N.rooms, 1); kit.keys('WN', ...N.keys);
    }
    across(M.across);
  }
  /** Sheets of glass with a film whose blue pales upwards, its colours read from the stills beside the white wall. */
  function film(k, s0, s1) {
    const { open, deep, kick } = kit, e = 0.025, M = (kit.frame(k, s0, s1), kit.pane(k, s0, s1, '#dde8e7'), face(I, SIDE[k].a, SIDE[k].b)), [p, q] = kit.span(k, s0 + (open[0] ? 0 : e), s1 - (open[1] ? 0 : e)), o = deep - 0.003, z = (f) => F0 + kick + (Z1 - 0.01 - e - F0 - kick) * f;
    const rows = [[0, '#306ab0'], [0.075, '#407ec0'], [0.18, '#6498cc'], [0.29, '#8cb2d4'], [0.4, '#b6d0de'], [0.46, '#cedbe0'], [1, '#d8e3e5']].map(([f, tone]) => { M.use(LAYER.GLOSS, tone); return [z(f), [M.cr, M.cg, M.cb]]; });
    for (let i = 1; i < rows.length; i++) { const [[h0, c0], [h1, c1]] = [rows[i - 1], rows[i]]; M.quad([p, h0, o], [q, h0, o], [q, h1, o], [p, h1, o]); [c0, c0, c1, c1].forEach((c, n) => M.surf.set(c, (M.nv - 4 + n) * 4)); }
  }
  /** Entrance of the central laboratory: a frame of dark bronze that stands out a little before the glass and reaches back behind it, a pale panel over it; then a recess lined with polished metal of the colour of copper, darker where it mirrors the floor, lines of warm light, two glass doors at its back. */
  function entrance(k, s0, s1) {
    const D = 1.15, W = 0.07, deep = 0.028, o = 0.036, r = 0.08, z1 = F0 + 2.5, zm = F0 + 0.5, [a, b, l] = sub(k, s0 + W, s1 - W), [c, e] = sub(k, s0 + W, s1 - W, -D), [a1, b1] = sub(k, s0 + W, s1 - W, -r), F = () => face(I, a, b), h = z1 - 0.25; stop(k, s0, s0 + W); stop(k, s1 - W, s1);
    I.use(LAYER.POWDER, DARK); bar(k, I, s0, s0 + W, F0, z1 + W, -r, o, BACK | BOTTOM); bar(k, I, s1 - W, s1, F0, z1 + W, -r, o, BACK | BOTTOM); bar(k, I, s0 + W, s1 - W, z1, z1 + W, -r, o, BACK | LEFT | RIGHT); bar(k, I.use(LAYER.POWDER, EDGE), s0, s1, Z1 - 0.035, Z1, 0, deep - 0.003, BACK | LEFT | RIGHT | TOP); lay(k, I.use(LAYER.GLOSS, '#e3e8e7'), s0, s1, z1 + W, Z1 - 0.035, deep - 0.007);
    for (const [u, v, tone] of [[F0, zm, '#c9b3a4'], [zm, z1, COPPER]]) { I.use(LAYER.BRUSHED, tone); F().quad([0, u, -r], [0, u, -D], [0, v, -D], [0, v, -r]).quad([l, u, -D], [l, u, -r], [l, v, -r], [l, v, -D]); } I.use(LAYER.BRUSHED, COPPER); F().rect(0, l, h, z1, -D); I.cap([a1, b1, e, c], [], z1, { up: false }); I.use(LAYER.STUCCO, '#8c7868').cap([beside(a, b, 0, o), beside(a, b, l, o), e, c], [], F0 + 0.002); plan.block([[a, c], 0.02], 0, z1).block([[b, e], 0.02], 0, z1).block([[c, e], 0.05], 0, z1); ways.push([a, b, e, c]);
    I.use(LAYER.GLOW, '#ffe6d0'); for (const x of [0.012, l - 0.028]) F().box(x, x + 0.016, F0, z1 - 0.03, -0.62, -0.604, BOTTOM); F().box(0.04, l - 0.04, z1 - 0.026, z1 - 0.01, -0.62, -0.604, TOP); const [s, t] = v.st(beside(a, b, l / 2, -0.55)); R.spot(s, t, z1 - 0.1, 0, 0, -1, 12, 2);
    const g = { tone: '#8d7a66', layer: LAYER.BRUSHED, pull: 1, w: 0.07 }, at = (x) => beside(c, e, x, 0.03); glassLeaf(I, T, at(0.02), at(l / 2 - 0.003), F0 + 0.012, h, g); glassLeaf(I, T, at(l - 0.02), at(l / 2 + 0.003), F0 + 0.012, h, g); face(I.use(LAYER.GLOSS, '#c9b9a5'), c, e).rect(0, l, F0, h, -0.02); face(I.use(LAYER.POWDER, '#17191b'), a, c).box(0.4, 0.49, F0 + 1.5, F0 + 1.69, 0, 0.02, BACK); // reader in its southern side
  }
  /** White glass door across the passage, as high as it: the western leaf is shut, the eastern one stands open southwards. */
  function across(t) {
    const end = (k) => beside(SIDE[k].a, SIDE[k].b, SIDE[k].d(t)), a = end('WS'), b = end('ES'), l = dist(a, b), f = 0.075, hl = Z1 - 0.155, m = l / 2, q = (x, n = 0) => beside(a, b, x, -n), F = (tone = '#eceeeb', layer = LAYER.POWDER) => face(I.use(layer, tone), a, b); // n: to the north of the line, which is its left
    F().box(0, f, F0, Z1, -0.05, 0.05, TOP | BOTTOM).box(l - f, l, F0, Z1, -0.05, 0.05, TOP | BOTTOM).box(f, l - f, hl + 0.01, Z1, -0.05, 0.05, LEFT | RIGHT | TOP); const o = { tone: '#eceeeb', w: 0.11, foot: 0.16, pull: 1, grip: [0.32, 2.62], ribbon: 1.29, stripe: '#1f3478' };
    const shut = [q(f + 0.004), q(m - 0.004)], free = [q(l - f - 0.03, -0.03), q(l - f - 0.1, -0.03 - (m - f - 0.01))]; for (const g of [shut, free]) { glassLeaf(I, T, ...g, F0 + 0.012, hl, o); plan.block([g, 0.03], 0, Z1); } for (const [x, y] of [[0, f], [l - f, l]]) plan.block([[q(x), q(y)], 0.05], 0, Z1);
    F('#15181a').box(l - f - 0.014, l - f, F0 + 0.02, hl, -0.03, 0.01, 0); F('#d9dad8'); for (const z of [0.36, 2.02, 2.32, 2.62]) for (const x of [0.03, l - f - 0.005]) I.box(x, x + 0.05, z - 0.04, z + 0.04, -0.054, -0.05, 0).box(x, x + 0.05, z - 0.04, z + 0.04, 0.05, 0.054, 0); // seal and hinges
    F('#c4c6c5', LAYER.BRUSHED).box(m - 0.31, m + 0.19, hl + 0.005, hl + 0.055, -0.09, -0.05, FRONT); F('#58c06a', LAYER.GLOW).box(m - 0.008, m + 0.008, hl - 0.005, hl + 0.005, -0.088, -0.07, TOP); // magnet that holds the leaves
    F('#8b8f90').box(l - f - 0.36, l - f - 0.33, hl + 0.012, hl + 0.03, 0, 0.05, 0); I.tube([[...q(l - f - 0.345, -0.03), hl + 0.02], [...q(l - f - 0.07, -0.36), hl + 0.012]], 0.009, 6); // closer of the open one
  }

  // ---------------------------------------------------------------- on the walls, across the corridor
  let lit = 0; for (const [k, s0, s1, on] of K.screens) kit.screen(k, s0, s1, F0 + K.screen[0], F0 + K.screen[1], on && PAGES[lit++ % 3]); for (const q of K.tablets) kit.tablet(...q); for (const [k, s] of K.readers) { const o = K.walls[k].some((q) => q[0] === 'glass' && s > q[1] && s < q[2]) ? 0.078 : 0; bar(k, I.use(LAYER.POWDER, '#17191b'), s - 0.045, s + 0.045, F0 + 1.33, F0 + 1.43, o, o + 0.03); }
  for (const [k, s] of K.signs) exit(k, s, F0 + 0.42, 1); for (const q of K.bells) kit.bell(...q); for (const q of K.hydrants) kit.hidden(...q); kit.hall(...K.name, 1); kit.keys(...K.keys);
  top.use(LAYER.BRUSHED, '#a9acab'); box(top, K.joint - 0.03, K.joint + 0.03, tS, tN, Z1 - 0.012, Z1 - 0.004, TOP); { const p = Q(...K.amber); top.use(LAYER.POWDER, '#3a3d3e').cyl(...p, Z1 - 0.032, Z1, 0.036, 0.036, 14, { top: false }).use(LAYER.GLOSS, '#c98544').cyl(...p, Z1 - 0.076, Z1 - 0.032, 0.03, 0.033, 14, { top: false }).cyl(...p, Z1 - 0.09, Z1 - 0.076, 0.014, 0.03, 14, { top: false, bottom: true }); } kit.hang(K.hung[0], K.hung[1], F0 + K.hung[2], 0, 1);

  // ---------------------------------------------------------------- ceilings: tiles, lines of light; the one of the passage bends with it
  {
    const disc = (p, r) => top.use(LAYER.POWDER, '#e2e1db').cyl(...p, Z1 - 0.012, Z1, r, r, 18, { top: false, bottom: true });
    top.use(LAYER.PLASTER, '#f5f4f1').cap(corridor, [], Z1, { up: false }).cap(passage, [], Z1, { up: false }); kit.tiles([E0, E1], K.joints, [[K.tiles[0], K.joint - 0.1], [K.joint + 0.22, K.shutter.face], [K.tiles[2], E1]], [tS, tN], K.tiles[1], K.narrow); kit.lines(K.lamps, ...K.lamp); kit.grilles(K.grilles);
    { const { t, smoke, discs, heads, domes } = K.above; for (const s of smoke) kit.smoke(Q(s, t)); for (const s of heads) kit.sprinkler(Q(s, t)); for (const [s, r] of discs) disc(Q(s, t), r); kit.domes(domes.map((s) => [s, t])); }
    // joints and the line of light run along it in both parts and bend on the joint that crosses it where its walls turn; heads of its lamps as in the other corridors
    const L = X.light, J = X.joints, far = B.east - X.end, knee = (n) => cross(xE + n, L.bend - 0.15 + 0.104 * n), seam = (p, q) => top.use(LAYER.STUCCO, JOINT).sweep([p, q], [[-0.0045, Z1 - 0.004], [0.0045, Z1 - 0.004]]);
    /** The part of a line through two places that lies within the walls. */
    const within = (p, q) => { const d = [q[0] - p[0], q[1] - p[1]], x = []; passage.forEach((a, i) => { const b = passage[(i + 1) % passage.length], e = [b[0] - a[0], b[1] - a[1]], n = d[0] * e[1] - d[1] * e[0], g = [a[0] - p[0], a[1] - p[1]], y = (g[0] * d[1] - g[1] * d[0]) / n; if (Math.abs(n) > 1e-6 && y >= 0 && y <= 1) x.push((g[0] * e[1] - g[1] * e[0]) / n); }); return [Math.min(...x), Math.max(...x)].map((f) => [p[0] + d[0] * f, p[1] + d[1] * f]); };
    for (const [n, s] of [[0, J.south[0]], [J.north[0], J.south[1]], [J.north[1], J.south[2]]]) { seam(n ? Q(xE + n, tS) : cN, knee(n)); seam(knee(n), beside(bE, eE, far, s)); } for (let t = J.last, z = v.st(knee(1.2))[1] + 0.5; t > z; t -= J.step) seam(...within(Q(xE, t), Q(xW, t))); seam(...within(knee(0), knee(2.3))); for (const t of J.cross) seam(...within(A(yE, t), A(yW, t)));
    const [o0, o1] = L.off, k0 = cross(xE + o0, L.bend), from = tS - 0.1, tK = v.st(k0)[1], path = [Q(xE + o0, from), k0, beside(bE, eE, far - 0.1, o1)], ahead = (p, q) => face(top.use(LAYER.GLOW, LAMP), p, q);
    for (const [layer, tone, w, z] of [[LAYER.POWDER, '#d3d4d2', 0.08, 0.008], [LAYER.STUCCO, '#4a4e50', 0.0725, 0.0118]]) top.use(layer, tone).sweep(path, [[-w, Z1 - z + 0.004], [-w, Z1 - z], [w, Z1 - z], [w, Z1 - z + 0.004]]); // without an upper side, which would stand before the lamps where the light is worked out (room.js)
    /** A straight piece of that line, lit in the stretches given [distance from p]; between them it shines from their ends only. */
    const shine = (p, q, lit) => {
      const l = dist(p, q); let x = 0;
      for (const [u, y] of lit) ahead(p, q).box(u, y, Z1 - 0.018, Z1 - 0.012, -0.062, 0.062, TOP);
      for (const [i, [u, y]] of [...lit, [l, l]].entries()) { if (u > x + 0.02) kit.dim(ahead(p, q), x, u, -0.062, 0.062, Z1 - 0.018, i, i < lit.length); x = y; }
    };
    shine(path[0], path[1], L.north.map(([t0, t1]) => [from - t1, from - (t0 ?? tK)])); shine(path[1], path[2], L.south.map(([t0, t1]) => [L.bend - (t0 ?? L.bend), L.bend - t1])); kit.grilles(X.grilles, 1); kit.domes([v.st(A(...X.dome))]);
    for (const [part, at] of [['north', Q], ['south', A]]) { for (const q of X.smoke[part]) kit.smoke(at(...q)); for (const q of X.heads[part]) kit.sprinkler(at(...q)); for (const [s, t, r] of X.discs[part]) disc(at(s, t), r); }
  }

  // ---------------------------------------------------------------- what stands about: a stand with a poster, a cleaner's cart
  {
    const [s, t, wide, deg] = K.stand, g = (deg * Math.PI) / 180, u = [v.ux * Math.cos(g) + v.uy * Math.sin(g), v.uy * Math.cos(g) - v.ux * Math.sin(g)], c = Q(s, t), e = wide / 2, q = (x, z) => [c[0] + u[0] * x, c[1] + u[1] * x, z], h = 2; I.use(LAYER.POWDER, '#9fb0c4').at(...c, ...u, 0).box(-e - 0.03, e + 0.03, F0, F0 + 0.035, -0.135, 0.135, BOTTOM); I.use(LAYER.ALU, '#b9c3cc').tube([q(-e, F0 + 0.03), q(-e, F0 + h - 0.1), q(-e + 0.1, F0 + h), q(e - 0.1, F0 + h), q(e, F0 + h - 0.1), q(e, F0 + 0.03)], 0.016, 8);
    I.use(LAYER.PLASTER, '#cfd2e2').at(...c, ...u, 0).box(-e + 0.02, e - 0.02, F0 + 0.1, F0 + h - 0.05, -0.006, 0.006, 0); for (const m of [1, -1]) { const o = [u[1] * m * 0.0105, -u[0] * m * 0.0105], a = q(-m * (e - 0.03), 0), b = q(m * (e - 0.03), 0); printed.push([[a[0] + o[0], a[1] + o[1]], [b[0] + o[0], b[1] + o[1]], F0 + 0.12, F0 + h - 0.07, poster]); } plan.block([[q(-e, 0), q(e, 0)].map((p) => p.slice(0, 2)), 0.06], 0, h);
  }
  { // yellow bag in a dark frame, blue lid, behind it bottles in a tray, yellow wheels; at its corner two poles, a pink broom and its shovel
    const [s0, s1, t0, t1] = X.cart, M = (m) => m.at(v.x0, v.y0, v.ux, v.uy, F0), b = (p, q, t, u, z, y, skip = 0) => M(I).box(p, q, z, y, t, u, skip); I.use(LAYER.POWDER, '#25282b'); b(s0, s1, t0, t1, 0.14, 0.2); b(s0 + 0.02, s1 - 0.02, t1 - 0.62, t1 - 0.58, 0.2, 0.9); b(s0 + 0.024, s1 - 0.024, t1 - 0.576, t1 - 0.014, 0.235, 0.25); b(s0 + 0.03, s1 - 0.03, t0 + 0.04, t0 + 0.34, 0.9, 0.95);
    I.use(LAYER.POWDER, '#7f8894'); for (const s of [s0 + 0.015, s1 - 0.04]) for (const t of [t0 + 0.01, t1 - 0.6]) b(s, s + 0.025, t, t + 0.025, 0.2, 0.9); I.use(LAYER.FABRIC, '#e3b31c'); b(s0 + 0.03, s1 - 0.03, t1 - 0.57, t1 - 0.02, 0.25, 0.9, TOP); I.use(LAYER.POWDER, '#2b3f88'); b(s0 - 0.01, s1 + 0.01, t1 - 0.6, t1 + 0.01, 0.9, 0.95); b(s0 + 0.01, s1 - 0.01, t1 - 0.58, t1 - 0.01, 0.95, 0.965, BOTTOM); b(s0 + 0.01, s1 - 0.01, t0, t1 - 0.6, 0.86, 0.9);
    ['#e4eaea', '#d9d94e', '#e8ecec', '#7fb59a', '#e8ecec', '#dfe5e6'].forEach((tone, i) => { const c = Q(s0 + 0.075 + 0.07 * i, t0 + 0.13 + 0.1 * (i % 2)); I.use(LAYER.GLOSS, tone).cyl(...c, F0 + 0.95, F0 + 1.06, 0.03, 0.029, 12).use(LAYER.GLOSS, i === 1 ? '#3f9a52' : tone).cyl(...c, F0 + 1.06, F0 + 1.1, 0.02, 0.008, 8); });
    for (const s of [s0 + 0.05, s1 - 0.05]) for (const t of [t0 + 0.12, t1 - 0.12]) { I.use(LAYER.RUBBER, '#1e2022').tube([[...Q(s - 0.015, t), F0 + 0.08], [...Q(s + 0.015, t), F0 + 0.08]], 0.08, 16); I.use(LAYER.POWDER, '#e3b31c').tube([[...Q(s - 0.019, t), F0 + 0.08], [...Q(s + 0.019, t), F0 + 0.08]], 0.05, 14); }
    for (const [d, z, tone] of [[0.02, 1.42, '#8d9396'], [0.09, 1.3, '#b8343c']]) I.use(LAYER.POWDER, tone).tube([[...Q(s0 - 0.09, t0 + 0.1 + d), F0 + 0.15], [...Q(s0 - 0.03, t0 + 0.1 + d), F0 + z]], 0.011, 7); I.use(LAYER.POWDER, '#c93a5c'); b(s0 - 0.2, s0 - 0.03, t0 + 0.16, t0 + 0.22, 0.11, 0.16); b(s0 - 0.2, s0 - 0.04, t0 + 0.26, t0 + 0.44, 0.02, 0.035); b(s0 - 0.2, s0 - 0.04, t0 + 0.245, t0 + 0.26, 0.02, 0.09); I.use(LAYER.FABRIC, '#ec6f8a'); b(s0 - 0.23, s0 - 0.01, t0 + 0.145, t0 + 0.235, 0.012, 0.11);
    plan.block([Q(s0 - 0.05, t0), Q(s1, t0), Q(s1, t1), Q(s0 - 0.05, t1)], 0, 1.2);
  }

  // ---------------------------------------------------------------- walking, light, what is seen of it from where
  for (const r of [corridor, gate, passage, ...ways].map((l) => ccw(l))) plan.floor(r, F0);
  R.picture(cards(printed), prints.texture, { cut: true }); R.screen(cards(shining), lights.texture, 1.8);
  const mG = (G.t[0] + G.t[1]) / 2, [yn, ym] = [(yE + yW) / 2, X.end], mL = (LINK.south + LINK.north) / 2, [d0, d1] = WESTWAY.doors[1], mD = (d0 + d1) / 2, view = (r, p, q, reach, only) => { const a = r.w.st(p), b = r.w.st(q); r.seen(a[0], a[1], b[0] - a[0], b[1] - a[1], reach, only); };
  R.beyond(Q(g0 + 0.03, G.t[1]), Q(g0 + 0.03, G.t[0]), F0, F0 + G.soffit, '#c9cbc9', 0.8).beyond(Q(E1 - 0.02, LINK.south), Q(E1 - 0.02, LINK.north), F0, LINK.low, '#dfe2e2', 1.1).beyond(A(yW, ym + 0.02), A(yE, ym + 0.02), F0, Z1, '#d9d8d3', 0.9);
  view(R, Q(g0, mG), Q(g0 - 1, mG), 20, 'westway'); view(R, Q(g0, mG), Q(g0 - 1, mG), 40, 'highbay'); view(west, Q(g0, mG), Q(g0 + 1, mG), 50, 'labs'); view(hall, Q(47.07, mD), Q(48.07, mD), 45, 'labs');
  view(R, Q(E1, mL), Q(E1 + 1, mL), 46, 'link'); view(link, Q(E1, mL), Q(E1 - 1, mL), 60, 'labs'); view(R, A(yn, ym), A(yn, ym - 1), 18, 'corridor'); view(cor, A(yn, ym), A(yn, ym + 1), 26, 'labs');
  R.finish({ box: [g0 - 0.1, E1 + 0.15, Math.min(v.st(eE)[1], v.st(eW)[1]) - 0.3, tN + 1.2], floor: -0.3, top: 3.25, slab: 3.05, seed: [60, -14.2, 1.5], rings: [corridor, gate, passage, ...ways].map((l) => ccw(l)), glow: 2.5, high: 12, dayLift: [9, 0.8] });
}
