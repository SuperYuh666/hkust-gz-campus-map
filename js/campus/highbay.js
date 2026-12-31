// 嗨呗天地 · High Bay: the two-storey hall of the Red Bird Maker Space (红鸟学创空间, reMIX studio, 2022). It reaches from the ground
// floor of W1 under the terrace of the court into W2; its upper floor is a gallery round a void of two storeys. Walls, levels, gallery,
// stair, column, screens, pool and net stand where they were measured (data/highbay-plan.js). Furniture and exhibits are generic, and
// the screens show pictures drawn for this map (build/pictures.js).
import { Mesher } from '../build/mesher.js';
import { Face, ROOM } from '../build/facade.js';
import { Interior, LAYER, TINT, FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM, along, band, beside, curtain, door, face, furniture, glazing, leaf, letters, lettersWide, rnd } from '../build/indoor.js';
import { collage, netTexture, poster, report } from '../build/pictures.js';
import { cut, pathLength, shift, spline } from '../build/shape.js';
import { clipHalfPlane, offsetRing, pointInRing } from '../geo-utils.js';
import { FOYER, HALL as H } from '../data/highbay-plan.js';
import { ccw } from './campus.js';

const KEY = 'HIGHBAY';
// Paint as the photographs show it: turquoise on everything that belongs to the gallery, a pale poured floor, brushed steel, grey panels.
const TURQ = '#1791b2', STEPS = '#1287bd', TREAD = '#86cbe4', RAIL = '#127a9b', SEA = '#3bc1d6', DEEP = '#2592bb', PALE = '#b5aba2', WHITE = TINT.white, PANEL = '#b3aca0', SLATE = '#3b4042', GREY = '#a9afac', INK = '#1c1f22', MATT = '#17191b', SEAWATER = '#1597c6';

export function buildHighBay(C) {
  const w = C.wings?.W1; if (!w || !C.featureByKey.get(KEY)) return;
  const R = new Interior(C, KEY, 'highbay', w), { I, top, T, plan } = R;
  const P = (s, t) => w.pt(s, t), on = (pts) => pts.map((p) => P(p[0], p[1])), at = (M) => M.at(w.x0, w.y0, w.ux, w.uy, 0);
  const box = (...q) => R.box(I, ...q), hung = (...q) => R.box(top, ...q); // s0, s1, t0, t1, z0, z1
  const { floor: F0, upper: Z2, membrane: UNDER, ceiling: CEIL, beams: BEAMS } = H, [LOW, CURB] = H.fascia, { mouth: MOUTH, lowered: SOFFIT } = H, Y0 = H.ring[0][1];
  const mix = (a, b, f) => a + (b - a) * f;

  // ---------------------------------------------------------------- outlines
  const ring = on(H.ring), edge = spline(on(H.edge), { step: 0.35, straight: 5 }), east = P(...H.cross), north = edge[edge.length - 1], rail = [...edge, east], head = P(MOUTH.s, H.edge[0][1]);
  const gallery = [...on(H.gallery), east, ...[...edge].reverse(), head], over = [...H.gallery, ...H.ring.slice(10, 17), [MOUTH.s, H.wall.t]], roof = on(over);
  const westLine = H.ring.slice(1, 9), west = (t) => { for (let i = 1; i < westLine.length; i++) if (t <= westLine[i][1] || i === westLine.length - 1) { const [a, b] = [westLine[i - 1], westLine[i]]; return mix(a[0], b[0], (t - a[1]) / (b[1] - a[1])); } };
  const along1 = (t0, t1) => on([[west(t0), t0], ...westLine.filter((p) => p[1] > t0 + 0.05 && p[1] < t1 - 0.05), [west(t1), t1]]); // stretch of the west wall
  const porch = on([[H.bay.s[0], H.bay.glass], [H.bay.s[1], H.bay.glass], [H.bay.s[1], Y0], [H.bay.s[0], Y0]]);

  // ---------------------------------------------------------------- ground floor: poured in two colours, the course of the vehicles on it
  const sea = on(H.turquoise), loop = spline(on(H.track), { closed: true, step: 0.4 });
  I.use(LAYER.EPOXY, PALE).cap(ring, [], F0).cap(porch, [], F0 - 0.01).use(LAYER.EPOXY, SEA).cap(sea, [], F0 + 0.005).use(LAYER.EPOXY, '#a8a49d').cap(on(H.grey), [], F0 + 0.005);
  { // a band a little darker than what it crosses, a white line in it
    const [bi, bo] = H.band, turn = Math.sign(loop.reduce((a, p, i) => { const q = loop[(i + 1) % loop.length]; return a + p[0] * q[1] - p[1] * q[0]; }, 0)), wide = shift([...loop, loop[0]], (turn * (bo - bi)) / 2), half = (bi + bo) / 2; let run = [], was = null;
    const lay = () => { if (run.length > 1) I.use(LAYER.EPOXY, was ? '#37a9bd' : '#a3988d').sweep(run, [[half, F0 + 0.0095], [-half, F0 + 0.0095]]); };
    for (const p of wide) { const k = pointInRing(p[0], p[1], sea); if (was !== null && k !== was) { run.push(p); lay(); run = [p]; } else run.push(p); was = k; } lay();
    I.use(LAYER.EPOXY, '#f1ece1').sweep(loop, [[0.028, F0 + 0.014], [-0.028, F0 + 0.014]], { closed: true });
  }

  // ---------------------------------------------------------------- the gallery: turquoise edge, a strip of metal under it, a luminous ceiling
  I.use(LAYER.EPOXY, SEA).cap(gallery, [], Z2);
  I.use(LAYER.PLASTER, TURQ).sweep(edge, [[0, LOW], [0, CURB], [-0.1, CURB], [-0.1, Z2]], { smooth: true }).use(LAYER.PLASTER, DEEP).sweep([north, east], [[0, LOW], [0, CURB], [-0.1, CURB], [-0.1, Z2]]);
  const WIDE = 0.42, strip = (() => { const a = edge[edge.length - 2], l = Math.hypot(north[0] - a[0], north[1] - a[1]); return [...edge, [0, 1].map((k) => north[k] + ((north[k] - a[k]) / l) * 0.12)]; })();
  I.use(LAYER.POWDER, '#3b3f41').sweep(strip, [[-WIDE, UNDER], [-WIDE, LOW + 0.02]]).use(LAYER.POWDER, '#a39c96').sweep(strip, [[-WIDE, LOW + 0.02], [0, LOW]]);
  { // under the edge of the cross gallery a channel of metal with a dark groove; it goes on through the ceiling to the west wall
    const [dx, dy] = [north[0] - east[0], north[1] - east[1]], l = Math.hypot(dx, dy), far = [north[0] + (dx / l) * 4.6, north[1] + (dy / l) * 4.6], line = [far, east]; I.use(LAYER.BRUSHED, '#a4a8a8').sweep(line, [[-0.24, UNDER], [-0.24, LOW - 0.012], [-0.16, LOW - 0.012]]).sweep(line, [[-0.09, LOW - 0.012], [0.004, LOW - 0.012], [0.004, LOW + 0.03]]).use(LAYER.POWDER, '#33383a').sweep(line, [[-0.16, LOW - 0.012], [-0.16, LOW + 0.025], [-0.09, LOW + 0.025], [-0.09, LOW - 0.012]]);
  }
  for (const [x, y, ux, uy, s] of along(shift(edge, -WIDE / 2), 2.3)) { const h = LOW + 0.01; I.use(LAYER.POWDER, WHITE).cyl(x, y, h - 0.03, h + 0.05, 0.05, 0.06, 14, { top: false, bottom: true }); if (Math.round(s / 2.3) % 3 === 1) { const q = [x + ux * 1.1, y + uy * 1.1]; I.use(LAYER.POWDER, '#e8eaea').cyl(...q, h - 0.12, h + 0.05, 0.07, 0.07, 16, { top: false }).use(LAYER.GLOSS, '#15191c').cyl(...q, h - 0.17, h - 0.12, 0.035, 0.066, 16, { top: false, bottom: true }); } } // sprinklers, cameras
  {
    const under = on([[MOUTH.s - 0.1, Y0 + 0.02], ...westLine.map(([s, t], i) => [s, i ? t : Y0 + 0.02]), H.ring[9]]), back = [...shift([north, east], -0.24).reverse(), ...shift(strip, -WIDE).reverse()];
    const lit = [...under, ...back, P(MOUTH.s - 0.1, H.edge[0][1])];
    I.use(LAYER.BRUSHED, '#8f9595').cap(lit, [], UNDER, { up: false });
    // panels of stretched membrane, lit from behind; dark joints between them, strips of metal with sprinklers under the north block, one more along the front of the west wall and before the white wall in the east
    const inset = offsetRing(lit, -0.06), panels = [];
    const axis = P(0, 1), n = [axis[0] - P(0, 0)[0], axis[1] - P(0, 0)[1]], e = [P(1, 0)[0] - P(0, 0)[0], P(1, 0)[1] - P(0, 0)[1]];
    const cutT = (r, t0, t1) => clipHalfPlane(clipHalfPlane(r, ...P(0, t0), n[0], n[1]), ...P(0, t1), -n[0], -n[1]), cutS = (r, s0, s1) => clipHalfPlane(clipHalfPlane(r, ...P(s0, 0), e[0], e[1]), ...P(s1, 0), -e[0], -e[1]);
    const J = H.joints; for (let i = 1; i < J.length; i++) panels.push(cutT(inset, J[i - 1] + 0.02, J[i] - 0.02));
    const cx = east[0] - north[0], cy = east[1] - north[1], cl = Math.hypot(cx, cy) * Math.sign(cy * n[0] - cx * n[1]), up = [cy / cl, -cx / cl], cross = (r, m) => clipHalfPlane(r, north[0] + up[0] * 0.12, north[1] + up[1] * 0.12, up[0] * m, up[1] * m); // before or beyond the channel
    panels.push(cross(cutT(inset, J[J.length - 1] + 0.02, 62), -1));
    const S = H.bands, bar = (s) => [P(s, 53), P(s - 0.1488 * 7, 60)], beyond = (r, s, m) => { const [a, b] = bar(s), l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], k = m * Math.sign(e[0] * d[1] - e[1] * d[0]), q = [d[1] * k, -d[0] * k]; return clipHalfPlane(r, a[0] + q[0] * 0.14, a[1] + q[1] * 0.14, ...q); }; // what lies on one side of a band
    for (let i = 0; i <= S.length; i++) { let r = cross(inset, 1); if (i) r = beyond(r, S[i - 1], 1); if (i < S.length) r = beyond(r, S[i], -1); panels.push(r); }
    I.use(LAYER.GLOW, '#fbfaf6'); for (const q of panels) if (q.length > 2) I.cap(q, [], UNDER - 0.014, { up: false });
    const [N0, N1] = [H.ring[9], H.ring[8]], [E0, E1] = [H.cross, H.edge[H.edge.length - 1]], level = (p, q, s) => mix(p[1], q[1], (s - p[0]) / (q[0] - p[0])), sprinkler = (x, y) => I.use(LAYER.POWDER, WHITE).cyl(x, y, UNDER - 0.075, UNDER - 0.03, 0.045, 0.055, 12, { top: false, bottom: true });
    for (const s of S) { const [a, b] = bar(s), k = (t) => [a[0] + ((b[0] - a[0]) * (t - 53)) / 7, a[1] + ((b[1] - a[1]) * (t - 53)) / 7], t0 = level(E0, E1, s) + 0.24, t1 = level(N0, N1, s - 0.1488 * (level(N0, N1, s - 1) - 53)); band(I.use(LAYER.BRUSHED, '#a4a8a8'), [k(t0), k(t1)], -0.125, 0.125, UNDER - 0.045, UNDER + 0.02); for (let t = t0 + 1; t < t1; t += 2.4) sprinkler(...k(t)); }
    { const l = along1(Y0 + 0.02, 60.86), n = H.blank.out, c = P(...N0), d = P(...H.cross); band(I.use(LAYER.POWDER, '#9a9e9e'), l, n - 0.02, n + H.trim, UNDER - 0.03, UNDER - 0.002); for (const [x, y] of along(shift(l, n + H.trim * 0.5), 3.1)) sprinkler(x, y); band(I.use(LAYER.BRUSHED, '#a4a8a8'), [c, d], 0, 0.2, UNDER - 0.03, UNDER - 0.002); }
  }

  // ---------------------------------------------------------------- walls of the ground floor
  const wl = (a, b, z0, z1, o, deep) => R.wall(I, P(...a), P(...b), z0, z1, o, deep);
  I.use(LAYER.PLASTER, WHITE);
  const S0 = H.ring[0], sd = H.south;
  wl(S0, H.ring[1], F0, UNDER, [[sd.s[0] - S0[0], sd.s[1] - S0[0], F0, F0 + sd.h]], 0); wl([MOUTH.s, H.edge[0][1]], S0, F0, UNDER);
  { // west wall: panels of brushed metal in two rows, a niche with a counter, two long screens over niches with shelves; the first one runs on over both doors into the corridor behind the wall (westway.js)
    const dr = H.west.t, L = H.strip, K = H.blank, zr = F0 + H.west.h;
    const [e0, e1, eh] = H.west.second, ez = F0 + eh;
    for (const [t0, t1, z0, z1, tone, layer] of [[Y0, dr[0], F0, UNDER, PANEL, LAYER.POWDER], [dr[0], dr[1], zr, UNDER, PANEL, LAYER.POWDER], [dr[1], e0, F0, UNDER, PANEL, LAYER.POWDER], [e0, e1, ez, UNDER, PANEL, LAYER.POWDER], [e1, K.t[1] + 0.05, F0, UNDER, PANEL, LAYER.POWDER], [K.t[1] + 0.05, 60.88, F0, UNDER, PANEL, LAYER.POWDER]]) I.use(layer, tone).walls(along1(t0, t1), z0, z1, { closed: false });
    for (const [t0, t1] of [[Y0, dr[0]], [dr[1], e0], [e1, 60.8]]) plan.block([along1(t0, t1), 0.02], 0, UNDER);
    const put = (t0, t1, n0, n1, z0, z1) => band(I, along1(t0, t1), n0, n1, z0, z1);
    const shelf = (t0, t1, z1, back, lit = '#eceeed', deep = 0.55) => { // counter, sheet with holes above it, a line of light under the header
      I.use(LAYER.BRUSHED, '#c9cccb'); put(t0, t1, 0, deep, 0.84, 0.9); I.use(LAYER.POWDER, '#aaa69e'); put(t0 + 0.05, t1 - 0.05, 0, deep - 0.08, F0, 0.84);
      I.use(back, lit || '#c3c7c6').sweep(along1(t0 + 0.02, t1 - 0.02), [[0.02, 0.9], [0.02, z1]]); if (lit) { I.use(LAYER.GLOW, '#fffaf0'); put(t0 + 0.1, t1 - 0.1, deep - 0.16, deep - 0.12, z1 - 0.02, z1 - 0.005); }
      I.use(LAYER.BRUSHED, '#c3c7c7'); for (const t of [t0, t1 - 0.04]) put(t, t + 0.04, 0, deep, 0.9, z1); plan.block([along1(t0, t1), deep], 0, 2.4);
    };
    { // south stretch: a front of tall panels half a metre before the wall, in it a niche under a dark header: counter, sheet with holes, shelves
      const { t: [n0, n1], z: [h0, h1], sheet } = H.niche, d = L.out, e = dr[0] - 0.12; shelf(n0 + 0.03, n1 - 0.03, h0, LAYER.PERF); I.use(LAYER.PLASTER, MATT); put(n0, n1, 0, d + 0.004, h0, h1); I.use(LAYER.BRUSHED, '#d3d6d5'); put(n0, n1, 0, d + 0.012, h0 - 0.035, h0);
      I.use(LAYER.POWDER, PANEL); put(Y0, n0, 0, d, F0, UNDER); put(n0, n1, 0, d, h1, UNDER); put(n1, e, 0, d, F0, UNDER); plan.block([along1(Y0, e), d], 0, UNDER); I.use(LAYER.POWDER, '#b4b9b9'); put(sheet, n1 - 0.05, 0.03, 0.05, 0.9, h0 - 0.04); put(sheet - 0.02, sheet + 0.02, 0, d - 0.03, 0.9, h0 - 0.035);
      I.use(LAYER.STUCCO, '#5a5b58'); for (let t = 0.98; t < e; t += 1.085) { const q = shift(along1(t - 0.007, t + 0.007), d + 0.003); I.sweep(q, t > n0 - 0.1 && t < n1 + 0.1 ? [[0, h1], [0, UNDER]] : [[0, F0], [0, UNDER]]); } for (const [p, q] of [[Y0, n0], [n1, e]]) I.sweep(shift(along1(p, q), d + 0.003), [[0, h0 - 0.014], [0, h0]]);
    }
    I.use(LAYER.GLOSS, '#e6ecea'); for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) put(12 + i * 0.54, 12.44 + i * 0.54, 0.06, 0.46, 0.93 + k * 0.45, 1.34 + k * 0.45); // boxes of frosted acrylic
    { // the screens lie flush in a front of grey panels half a metre before the wall, small projectors hang along its head
      const [a, b] = [L.t[0] - 0.04, K.t[1] + 0.04], [c, d] = [L.t[1] + 0.04, K.t[0] - 0.04], z1 = L.z[1] + 0.05, n = L.out - 0.012; I.use(LAYER.POWDER, PANEL); put(a, b, 0, n, z1, UNDER); put(c, d, 0, n, F0, z1); plan.block([along1(c, d), n], 0, UNDER);
      I.use(LAYER.STUCCO, '#6f7575').sweep(shift(along1(c, d), n + 0.003), [[0, 2.24], [0, 2.25]]); for (let i = 1; i < 3; i++) { const t = mix(c, d, i / 3); I.sweep(shift(along1(t - 0.004, t + 0.004), n + 0.003), [[0, F0], [0, z1]]); }
      I.use(LAYER.POWDER, INK); for (const t of H.beamers) { put(t - 0.18, t + 0.18, n + 0.06, n + 0.28, UNDER - 0.2, UNDER - 0.08); put(t - 0.03, t + 0.03, n + 0.12, n + 0.18, UNDER - 0.08, UNDER); }
    }
    for (const M of [L, K]) { I.use(LAYER.PLASTER, MATT); put(M.t[0] - 0.04, M.t[1] + 0.04, 0, M.out, M.z[0] - 0.06, M.z[1] + 0.05); }
    { // under them panels, open shelves over low cupboards and a niche with a counter: grey metal, darker inside, bright edges
      const [b0, b1, b2] = H.boards.map((z) => F0 + z), n = L.out - 0.012, OUT = '#9a9d9d', IN = '#84878a', X = (t, m, z) => [...P(west(t) - m, t), z];
      const lip = (t0, t1, z0, z1) => { I.use(LAYER.BRUSHED, '#c3c6c5'); put(t0, t1, n - 0.006, n + 0.004, z0, z1); }, line = (t0, t1, m, z0, z1) => I.sweep(shift(along1(t0, t1), m), [[0, z0], [0, z1]]), joint = (t, m, z0, z1) => line(t - 0.0035, t + 0.0035, m, z0, z1), back = (t0, t1, z0, z1, m = 0.02) => I.sweep(along1(t0, t1), [[m, z0], [m, z1]]);
      const rack = (M, a, b) => {
        const zh = M.z[0] - 0.06, [c, d] = [M.t[0] - 0.04, M.t[1] + 0.04], [[p0, p1], [q0, q1]] = M.runs.map((r) => [r[0], r[r.length - 1]]), [s0, s1] = M.sheet, bays = M.runs.flatMap((r) => r.slice(1).map((t, i) => [r[i], t])), full = bays.filter(([t]) => t !== M.bare), posts = M.runs.flat();
        I.use(LAYER.POWDER, OUT); put(c, d, 0, M.out, zh - 0.012, zh); put(a, p0, 0, n, F0, zh - 0.012); put(q1, b, 0, n, F0, zh - 0.012); put(p0, p1, 0, n, F0, b0); put(q0, q1, 0, n, F0, b0); I.use(LAYER.BRUSHED, '#d3d6d5'); put(c, d, M.out - 0.02, M.out + 0.01, zh - 0.014, M.z[0] - 0.004);
        I.use(LAYER.POWDER, IN); back(p0, p1, b0, zh); back(q0, q1, b0, zh); if (s1 < q0) back(s1, q0, b1, zh); for (const [t0, t1] of full) for (const z of [b1, b2]) put(t0, t1, 0, n - 0.006, z - 0.028, z); for (const t of posts) put(t - 0.014, t + 0.014, 0, n - 0.006, b0, zh); put(p1, q0, 0, n - 0.006, b1 - 0.05, b1); I.use(LAYER.POWDER, '#6c7073'); back(p1, q0, F0, b1 - 0.05);
        for (const [t0, t1] of full) for (const z of [b1, b2]) lip(t0, t1, z - 0.028, z); lip(p1, q0, b1 - 0.05, b1); for (const t of posts) lip(t - 0.014, t + 0.014, b0, zh);
        if (M.slats) { I.use(LAYER.POWDER, '#d2d5d3'); back(s0 + 0.014, s1 - 0.014, b1, zh, 0.035); I.use(LAYER.STUCCO, '#a5a9a8'); for (let z = b1 + M.slats; z < zh - 0.02; z += M.slats) line(s0 + 0.014, s1 - 0.014, 0.038, z - 0.004, z + 0.004); } else { I.use(LAYER.PERF, '#93979a'); back(s0 + 0.014, s1, b1, zh, 0.035); }
        I.use(LAYER.STUCCO, '#5b5f62'); for (const t of [...M.low, ...M.runs.flatMap((r) => r.slice(1, -1))]) joint(t, n + 0.003, F0, b0); for (const [t0, t1] of bays) { joint(mix(t0, t1, 0.51), 0.023, b0, zh); if (t0 === M.bare) { for (const k of [0.25, 0.5, 0.75]) joint(mix(t0, t1, k), n + 0.003, F0, b0); line(t0, t1, 0.023, b2 - 0.004, b2 + 0.004); } else if (!M.low.length) joint(mix(t0, t1, 0.5), n + 0.003, F0, b0); }
        for (let t = p1 + 1.22; t < q0 - 0.4; t += 1.22) joint(t, 0.023, F0, b1 - 0.05); for (const [t0, t1] of [[a, p1], [q0, b]]) line(t0, t1, n + 0.003, F0, F0 + 0.013); plan.block([...along1(a, b), ...shift(along1(a, b), M.out).reverse()], 0, UNDER);
      };
      rack(L, dr[1] + 0.16, e0); rack(K, K.t[0] - 0.04, K.t[1] + 0.04);
      { const [t0, t1, z0, z1] = L.word, text = H.letters.text, size = z1 - z0, l = shift(along1(t0, t1), 0.036), gap = (pathLength(l) - lettersWide(text, size, 0)) / (size * (text.length - 1)); letters(I, text, (s) => { const [a, b] = cut(l, s, s + 0.02), d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [...a, (b[0] - a[0]) / d, (b[1] - a[1]) / d]; }, 0, F0 + z0, size, { depth: 0.004, off: 0.002, gap, glow: false, tone: '#34383b', side: '#34383b' }); }
      I.use(LAYER.POWDER, '#eceeec'); put(38.48, 38.54, n, n + 0.006, F0 + 1.2, F0 + 1.68);
      // models and instruments on the boards, a few things on the counter, cases under it and in the empty bay
      const goods = (z, list) => { for (const [t0, t1, m0, m1, h0, h1, tone] of list) { I.use(LAYER.POWDER, tone); put(t0, t1, m0, m1, z + h0, z + h1); } }, DARK = '#24282c', PALE_ = '#dfe2e1';
      goods(b2, [[22.34, 22.62, 0.2, 0.34, 0, 0.05, '#a5754c'], [22.68, 22.84, 0.18, 0.32, 0, 0.13, '#b98a5e'], [23.42, 23.54, 0.24, 0.34, 0, 0.04, PALE_], [24.02, 24.24, 0.28, 0.42, 0, 0.1, '#d8463c'], [24.1, 24.42, 0.12, 0.27, 0, 0.21, DARK], [24.47, 24.57, 0.2, 0.3, 0, 0.17, '#2c5fb0'], [24.64, 25, 0.08, 0.11, 0, 0.3, DARK], [24.66, 24.98, 0.11, 0.114, 0.02, 0.28, '#eceeec'], [25.02, 25.3, 0.24, 0.38, 0, 0.11, PALE_], [25.1, 25.22, 0.26, 0.36, 0.11, 0.17, '#d8463c']]);
      goods(b1, [[22.36, 23.2, 0.17, 0.35, 0.1, 0.19, PALE_], [22.6, 22.95, 0.19, 0.33, 0.19, 0.25, DARK], [23.95, 24.28, 0.14, 0.4, 0, 0.19, DARK], [24.4, 24.72, 0.14, 0.38, 0, 0.26, '#b08a64'], [24.34, 24.76, 0.18, 0.34, 0.26, 0.31, DARK], [24.92, 24.95, 0.2, 0.23, 0, 0.4, PALE_], [25.22, 25.25, 0.2, 0.23, 0, 0.4, PALE_], [24.92, 25.25, 0.2, 0.23, 0.37, 0.4, PALE_], [25.34, 25.52, 0.24, 0.36, 0, 0.04, '#e9b93a'], [25.86, 26.12, 0.24, 0.4, 0, 0.09, PALE_], [25.9, 26.04, 0.26, 0.38, 0.09, 0.15, '#e8803a'], [26.4, 27.2, 0.14, 0.42, 0, 0.012, '#d3d6d5'], [27.6, 27.82, 0.2, 0.32, 0, 0.05, DARK], [31.72, 31.86, 0.2, 0.34, 0, 0.12, PALE_], [31.66, 31.92, 0.17, 0.37, 0.12, 0.19, '#4d7a45'], [32.3, 32.62, 0.1, 0.17, 0, 0.42, '#b3262e'], [32.8, 33.4, 0.14, 0.42, 0, 0.02, '#eceeec']]);
      goods(b0, [[22.42, 22.58, 0.2, 0.36, 0, 0.19, '#2f5a48'], [22.68, 23, 0.14, 0.4, 0, 0.29, '#5b6064'], [23.12, 23.36, 0.2, 0.34, 0, 0.06, '#b08a64'], [23.46, 23.7, 0.2, 0.3, 0, 0.05, PALE_], [24.3, 24.52, 0.12, 0.34, 0, 0.3, '#2b3a5c'], [24.66, 24.8, 0.2, 0.32, 0, 0.19, '#e58aa0'], [35.9, 36.9, 0.08, 0.42, 0, 0.2, DARK]]); goods(F0, [[31.5, 32.2, 0.1, 0.44, 0, 0.42, DARK], [32.5, 33.15, 0.1, 0.42, 0, 0.36, '#2f3438']]);
      I.use(LAYER.RUBBER, '#202326'); for (const t of [22.36, 22.66, 22.94, 23.22]) for (const [m0, m1] of [[0.09, 0.17], [0.35, 0.43]]) I.tube([X(t, m0, b1 + 0.11), X(t, m1, b1 + 0.11)], 0.11, 14); I.use(LAYER.POWDER, DARK).tube([X(23.12, 0.26, b2), X(23.12, 0.26, b2 + 0.2), X(23.04, 0.26, b2 + 0.36)], 0.055, 10).use(LAYER.POWDER, PALE_).tube([X(23.05, 0.26, b2 + 0.34), X(22.96, 0.26, b2 + 0.52)], 0.08, 14).use(LAYER.POWDER, '#2f7fc4').tube([X(24.08, 0.26, b0), X(24.08, 0.26, b0 + 0.27)], 0.11, 14);
      I.use(LAYER.PLASTER, '#c6383c'); for (const [t, m, h] of [[31.7, 0.3, 0.42], [31.84, 0.24, 0.5], [31.78, 0.33, 0.56], [31.9, 0.3, 0.38], [31.66, 0.22, 0.6]]) put(t, t + 0.07, m, m + 0.06, b1 + h, b1 + h + 0.06); I.use(LAYER.POWDER, '#5d8a4f').tube([X(31.79, 0.27, b1 + 0.15), X(31.8, 0.28, b1 + 0.6)], 0.008, 5);
      const PAPER = '#e6e8e6', CARD = '#b08a64'; // and under the second one: cartons, jars, white machines, on the counter clamps and a plant, below it a suitcase and a bag
      goods(b2, [[44.3, 45.1, 0.1, 0.42, 0, 0.05, '#3d6f6c'], [45.93, 46.2, 0.12, 0.42, 0, 0.4, CARD], [46.4, 46.56, 0.18, 0.32, 0, 0.03, '#c23d3a'], [46.95, 47.2, 0.2, 0.36, 0, 0.08, '#9aa0a2'], [53.7, 54.5, 0.08, 0.4, 0, 0.32, DARK], [55.55, 56, 0.1, 0.38, 0, 0.3, PAPER], [56.15, 56.55, 0.14, 0.4, 0, 0.34, PAPER], [56.7, 57.05, 0.1, 0.4, 0, 0.26, '#f0f1ef']]);
      goods(b1, [[45.35, 45.47, 0.24, 0.36, 0, 0.15, PAPER], [45.58, 45.7, 0.26, 0.38, 0, 0.13, '#cfe0d8'], [45.95, 46.06, 0.26, 0.38, 0, 0.22, PAPER], [46.12, 46.36, 0.12, 0.38, 0, 0.2, '#eceeec'], [46.6, 46.8, 0.26, 0.4, 0, 0.05, PAPER], [46.95, 47.28, 0.1, 0.36, 0, 0.24, DARK], [47.66, 47.8, 0.2, 0.36, 0, 0.09, DARK], [47.88, 47.98, 0.22, 0.34, 0, 0.12, DARK], [48.24, 48.42, 0.18, 0.36, 0, 0.14, '#3a2c2a'], [48.28, 48.4, 0.2, 0.34, 0.14, 0.26, '#b3262e'], [53.7, 54.3, 0.1, 0.42, 0, 0.36, '#33383c'], [55.55, 55.9, 0.08, 0.42, 0, 0.38, '#8a5a44'], [56, 56.4, 0.1, 0.38, 0, 0.26, '#4f8cc0'], [56.6, 57, 0.12, 0.4, 0, 0.3, CARD]]);
      goods(b0, [[44.4, 45.2, 0.08, 0.42, 0, 0.3, '#5b6064'], [54.2, 55, 0.08, 0.42, 0, 0.34, CARD], [55.7, 56.6, 0.08, 0.42, 0, 0.3, '#d3d6d5']]); goods(F0, [[47.62, 48.12, 0.14, 0.44, 0.04, 0.7, '#8b9195'], [47.7, 47.74, 0.44, 0.452, 0.04, 0.7, '#5c6266'], [47.98, 48.02, 0.44, 0.452, 0.04, 0.7, '#5c6266'], [48.25, 48.8, 0.1, 0.45, 0, 0.34, DARK], [50.2, 50.9, 0.08, 0.42, 0, 0.45, CARD], [51.4, 52.2, 0.08, 0.44, 0, 0.38, '#3b4146']]);
      I.use(LAYER.POWDER, '#e6b84a').tube([X(46.3, 0.26, b2), X(46.3, 0.26, b2 + 0.19)], 0.07, 16).use(LAYER.POWDER, PAPER).tube([X(46.42, 0.2, b1 + 0.17), X(46.42, 0.34, b1 + 0.17)], 0.12, 16).use(LAYER.POWDER, '#1f4f9e').tube([X(46.86, 0.27, b0), X(46.86, 0.27, b0 + 0.29)], 0.17, 18).tube([X(46.86, 0.27, b0 + 0.29), X(46.86, 0.27, b0 + 0.4)], 0.11, 18);
    }
    for (const [M, w, u, k] of [[L, 4096, 230, 5], [K, 2048, 180, 11]]) R.screen(curtain([{ pts: shift(along1(...M.t), M.out + 0.006), z0: M.z[0], z1: M.z[1] }]), collage(w, M === L ? 256 : 200, u, k));
    { // from there to the glass wall: two tall panels over flush doors of cupboards, the last of which stands ajar
      const p = K.t[1] + 0.04, q = 60.86, n = K.out - 0.012, z1 = F0 + K.head, [u1, u2, u3] = K.doors.map((x) => 60.88 - x * 0.989), joint = (t, z0, z1) => I.sweep(shift(along1(t - 0.004, t + 0.004), n + 0.003), [[0, z0], [0, z1]]);
      I.use(LAYER.BRUSHED, '#a9aeac'); put(p, q, 0, n, z1, UNDER); put(p, u2, 0, n, F0, z1); put(u3, q, 0, n, F0, z1); plan.block([along1(p, q), n], 0, UNDER); I.use(LAYER.PLASTER, '#26292b').sweep(along1(u2, u3), [[0.04, F0], [0.04, z1]]); I.use(LAYER.POWDER, '#8d9293'); for (const z of [0.5, 0.95, 1.4, 1.8]) put(u2, u3, 0.04, n - 0.06, F0 + z, F0 + z + 0.02);
      I.use(LAYER.STUCCO, '#6f7575'); joint(u1, F0, UNDER); I.sweep(shift(along1(p, u2), n + 0.003), [[0, z1 - 0.005], [0, z1 + 0.005]]); const h = P(west(u3) - n, u3), g = P(west(u2) - n, u2), l = Math.hypot(g[0] - h[0], g[1] - h[1]), c = Math.cos((K.ajar * Math.PI) / 180), s = Math.sin((K.ajar * Math.PI) / 180), [x, y] = [(g[0] - h[0]) / l, (g[1] - h[1]) / l], e = [h[0] + (x * c - y * s) * l, h[1] + (y * c + x * s) * l];
      face(I.use(LAYER.BRUSHED, '#a9aeac'), h, e).box(0, l, F0 + 0.02, z1 - 0.01, -0.012, 0.012); plan.block([[h, e], 0.03], 0, z1);
    }
    R.beyond(P(west(e0) + 0.12, e0 - 0.05), P(west(e1) + 0.12, e1 + 0.05), F0, ez, '#dcdad6', 0.9); // second door, opposite the portal of W2: its frame belongs to the corridor behind it, its two leaves, plain and cream, stand open
    { const a = P(west(e0), e0), b = P(west(e1), e1), l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const m of [0.024, l - 0.024]) { const c = beside(a, b, m, 0.01), e = beside(a, b, m, l / 2 - 0.05); leaf(I, T, c, e, F0, ez - 0.02, { tone: '#e2dfda', pane: null, kick: 0 }); plan.block([[c, e], 0.03], 0, ez); } }
    const r = rnd(41); for (let t = 4.8; t < 11.3; t += 0.35 + 1.3 * r()) { // tools and cases on the counter of the south niche
      const d = 0.12 + 0.25 * r(), h = 0.1 + 0.36 * r(); I.use(r() < 0.5 ? LAYER.POWDER : LAYER.PLASTER, ['#3b4348', '#d9dcdb', '#2d6fb7', '#d8623a', '#e9b93a', '#8f979b', '#23282c'][Math.floor(r() * 7)]); put(t, t + d, 0.12 + 0.1 * r(), 0.36, 0.9, 0.9 + h);
    }
    { // double door into the corridor of W1 (corridor.js): its white leaves stand open into the hall
      const [t0, t1] = dr, W = (t, s = 0) => P(west(t) + s, t), l = (t1 - t0) / 2 - 0.02; face(I.use(LAYER.POWDER, '#dfe0dd'), W(t0), W(t1)).box(-0.05, 0, F0, zr, -0.1, 0.02, BACK | BOTTOM).box(t1 - t0, t1 - t0 + 0.05, F0, zr, -0.1, 0.02, BACK | BOTTOM).box(-0.05, t1 - t0 + 0.05, zr - 0.05, zr, -0.1, 0.021, BACK);
      for (const [t, g] of [[t0, -1], [t1, 1]]) { const h = W(t + 0.03 * g, -0.03), e = W(t + 0.1 * g, -0.03 - l), F = face(I.use(LAYER.POWDER, '#e9eae7'), h, e); F.box(0, l, F0 + 0.012, zr - 0.06, -0.022, 0.022); I.use(LAYER.BRUSHED, '#c5c9ca'); for (const m of [-1, 1]) F.box(l - 0.12, l - 0.05, F0 + 0.95, F0 + 1.15, Math.min(m * 0.022, m * 0.034), Math.max(m * 0.022, m * 0.034)).box(l - 0.21, l - 0.075, F0 + 1.04, F0 + 1.06, m * 0.065 - 0.01, m * 0.065 + 0.01).box(l - 0.095, l - 0.075, F0 + 1.04, F0 + 1.06, Math.min(m * 0.034, m * 0.06), Math.max(m * 0.034, m * 0.06)); plan.block([[h, e], 0.03], 0, 2.2); }
      R.beyond(W(t0 - 0.05, 0.12), W(t1 + 0.05, 0.12), F0, zr, '#dcdad6', 0.9);
    }
  }
  { // north wall: a wall of glass from a low kerb to the luminous ceiling towards the corridor and the lounge of W2, between flat posts of metal, and a double door, whose leaves open into that corridor (foyer.js)
    const a = P(...H.ring[8]), b = P(...H.ring[9]), { glass: [g0, g1], panes, kerb, door: [d0, d1], head } = H.north, z0 = F0 + kerb, z1 = FOYER.ceiling, F = () => face(I, a, b);
    R.wall(I.use(LAYER.PLASTER, WHITE), a, b, F0, UNDER, [[g0, g1, z0, UNDER], [d0, d1, F0, F0 + head]], 0.1); R.glazing(a, b, g0, g1, z0, UNDER, { cols: [], w: 0.022, d: 0.05, t: -0.03, tone: INK, tint: '#d6e5df' });
    I.use(LAYER.PLASTER, '#c3cbc8'); F().rect(g0, g1, z1, UNDER, -0.098); for (let i = 0; i <= panes; i++) { const s = mix(g0 - 0.03, g1 + 0.03, i / panes); I.use(LAYER.STUCCO, INK); F().rect(s - 0.062, s + 0.062, z0, UNDER, -0.026); I.use(LAYER.BRUSHED, '#c3c8c8'); F().box(s - 0.047, s + 0.047, F0 + 0.02, UNDER, -0.05, 0.05, TOP | BOTTOM); } // over the ceiling of the lounge one sees its edge
    I.use(LAYER.POWDER, '#e3e4e1'); F().box(d0 - 0.07, d0, F0, F0 + head + 0.07, 0, 0.022, BACK | BOTTOM).box(d1, d1 + 0.07, F0, F0 + head + 0.07, 0, 0.022, BACK | BOTTOM).box(d0, d1, F0 + head, F0 + head + 0.07, 0, 0.022, BACK | LEFT | RIGHT);
    const m = (d0 + d1) / 2; I.use(LAYER.POWDER, '#8d9599'); F().box(m - 0.08, m + 0.24, F0 + 2.31, F0 + 2.45, 0, 0.03, BACK); I.use(LAYER.PLASTER, '#b98f6b'); F().box(m, m + 0.17, F0 + 2.3, F0 + 2.46, 0.03, 0.034, BACK); I.use(LAYER.POWDER, '#e8e8e4'); F().box(d1 + 0.24, d1 + 0.33, F0 + 1.34, F0 + 1.43, 0, 0.012, BACK); // sign over it with a card before it, switch
    I.use(LAYER.EPOXY, PALE).cap([beside(a, b, d0), beside(a, b, d1), beside(a, b, d1, -0.1), beside(a, b, d0, -0.1)], [], F0);
    R.beyond(beside(a, b, g0, -0.12), beside(a, b, g1, -0.12), z0, z1, '#d3dad8', 0.9).beyond(beside(a, b, d0, -0.09), beside(a, b, d1, -0.09), F0, F0 + head, '#d2cdc3', 0.8);
  }
  { // east wall by the pool: dark under a line of light that falls behind the pool, light grey above it where the hall rises, white under the gallery
    const a = P(...H.ring[9]), b = P(...H.ring[10]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), K = H.dark, x = l - Math.hypot(H.cross[0] - H.ring[10][0], H.cross[1] - H.ring[10][1]), q = spline(K.line, { step: 0.3, straight: 2 }).map(([d, z]) => [l - d, z]).reverse(), n = q.findIndex((p) => p[0] > x), DARK = '#76818a', ABOVE = '#d2dadc'; // x: where the gallery begins
    q.splice(n, 0, [x, mix(q[n - 1][1], q[n][1], (x - q[n - 1][0]) / (q[n][0] - q[n - 1][0]))]); face(I.use(LAYER.PLASTER, WHITE), a, b).rect(0, q[0][0], F0, UNDER);
    for (let i = 1; i < q.length; i++) { const [p, u] = [q[i - 1], q[i]], low = i <= n, head = low ? UNDER : CEIL; face(I.use(LAYER.PLASTER, DARK), a, b).quad([p[0], F0, 0], [u[0], F0, 0], [u[0], u[1], 0], [p[0], p[1], 0]); I.use(LAYER.PLASTER, low ? WHITE : ABOVE).quad([p[0], p[1], 0], [u[0], u[1], 0], [u[0], head, 0], [p[0], head, 0]); I.use(LAYER.GLOW, '#fdfcf6').quad([p[0], p[1] - 0.035, 0.03], [u[0], u[1] - 0.035, 0.03], [u[0], u[1] + 0.035, 0.03], [p[0], p[1] + 0.035, 0.03]).quad([u[0], u[1] - 0.035, 0.03], [p[0], p[1] - 0.035, 0.03], [p[0], p[1] - 0.035, 0], [u[0], u[1] - 0.035, 0]); }
    const size = K.z[1] - K.z[0], gap = 0.12, bare = lettersWide(K.text, size, 0), s0 = l - K.at[1]; letters(I, K.text, (s) => [...beside(a, b, s), (b[0] - a[0]) / l, (b[1] - a[1]) / l], s0, K.z[0], size, { depth: 0.05, off: 0.03, lean: K.lean, gap, wide: (K.at[1] - K.at[0] - gap * size * (K.text.length - 1)) / bare });
    plan.block([[a, b], 0.02], 0, CEIL); band(I.use(LAYER.BRUSHED, '#8e9494'), [beside(a, b, 2.9), beside(a, b, l - 5.2)], 0, 0.45, F0, 1.15);
  }
  { // workshop corner beside the lobby: a low platform with a curved edge, grey panels over a line of light; a white pier with a notice board
    const [a, b, c, d] = H.ring.slice(10, 14).map((p) => P(...p)), l = Math.hypot(b[0] - a[0], b[1] - a[1]), z1 = H.recess.h;
    R.wall(I.use(LAYER.PLASTER, '#d9dcda'), a, b, F0, 3.42).wall(I.use(LAYER.PLASTER, SLATE), a, b, 3.42, z1).wall(I.use(LAYER.PLASTER, GREY), a, b, z1, CEIL).wall(I.use(LAYER.PLASTER, '#6d7475'), b, c, F0, z1).wall(I.use(LAYER.PLASTER, GREY), b, c, z1, CEIL).wall(I.use(LAYER.PLASTER, WHITE), c, d, F0, CEIL);
    I.use(LAYER.STUCCO, '#6f7675'); face(I, a, b); for (let s = 1.45; s < l; s += 1.45) I.rect(s, s + 0.01, z1 + 0.05, CEIL, 0.003); for (const z of [6.1, 8]) I.rect(0, l, z, z + 0.01, 0.003);
    face(I.use(LAYER.GLOW, '#fdfcf6'), a, b).box(0, l, z1, z1 + 0.07, 0, 0.03, BACK | LEFT | RIGHT); face(I.use(LAYER.PERF, '#eef0ef'), a, b).rect(0.4, l - 0.3, 1.3, 3.36, 0.02); face(I.use(LAYER.BRUSHED, '#c6cac9'), a, b).box(0.4, l - 0.3, 1.18, 1.24, 0, 0.6, BACK);
    const step = [b, ...spline(on(H.recess.step), { step: 0.3 })], up = 0.42; I.use(LAYER.EPOXY, '#8f9291').cap(step, [], up).use(LAYER.PLASTER, '#7d8181').walls(ccw(step), F0, up, { smooth: false });
    plan.floor(step, up, { only: true }); face(I.use(LAYER.POWDER, '#2c62a8'), a, b); for (const s of [1, 1.7, 2.4, 3.6, 4.3]) I.box(s, s + 0.56, 1.24, 1.5, 0.08, 0.48, BOTTOM).box(s, s + 0.56, up, up + 0.32, 0.06, 0.5, BOTTOM); plan.block([[a, b], 0.6], 0, 1.3);
    door(I, b, c, 1.4, 2.5, up, 2.15, { tone: '#596062', frame: '#4c5254' }); face(I.use(LAYER.GLOW, '#fffaf0'), c, d).box(0, 0.05, F0, z1, 0, 0.02, BACK);
    face(I.use(LAYER.FABRIC, '#1f3f74'), c, d).box(0.14, 0.9, 1.25, 2.05, 0, 0.03, BACK); { const r = rnd(63); for (let i = 0; i < 12; i++) { I.use(LAYER.PLASTER, ['#f2f1ea', '#cfe3f4', '#f6d9a8', '#e9e6de'][Math.floor(r() * 4)]); const x = 0.2 + (i % 4) * 0.17, z = 1.32 + Math.floor(i / 4) * 0.24; face(I, c, d).box(x, x + 0.1 + 0.04 * r(), z, z + 0.14 + 0.05 * r(), 0.03, 0.034, BACK); } }
  }
  { // opening towards the lobby, framed by a line of light; above it a long window of dark glass, behind which the first floor of the lobby lies
    const G = H.gate, a = P(...H.ring[13]), b = P(...H.ring[14]), l = G.t[1] - G.t[0], g = [G.t[1] - G.glass[1], G.t[1] - G.glass[0], G.glass[2], G.glass[3]], g0 = P(G.s - 0.12, G.t[1]), g1 = P(G.s - 0.12, G.t[0]);
    R.wall(I.use(LAYER.PLASTER, WHITE), a, b, F0, 5, [[0, l, F0, G.h]], 0.1).wall(I, a, b, 5, CEIL, [g], 0.1).wall(I, b, P(...H.ring[15]), F0, CEIL).wall(I, P(...H.ring[15]), P(...H.ring[16]), F0, CEIL);
    R.glazing(a, b, g[0], g[1], g[2], g[3], { cols: 6, w: 0.05, d: 0.09, t: -0.05, tone: '#3b4246', pane: false }); face(T.use(120, '#1d282c'), a, b).rect(g[0], g[1], g[2], g[3], -0.05);
    face(I.use(LAYER.GLOW, '#fffaf0'), a, b).box(0, l, G.h - 0.03, G.h + 0.03, 0, 0.02, BACK).box(0, 0.05, F0, G.h, 0, 0.02, BACK).box(l - 0.05, l, F0, G.h, 0, 0.02, BACK).box(0, l, F0 + 0.004, F0 + 0.008, 0.02, 0.08, BACK | BOTTOM);
    R.beyond(g0, g1, F0, G.h, '#8d8478', 0.9).beyond(g0, g1, g[2] - 0.2, g[3] + 0.2, '#8d8a84', 0.5).seen(G.s, 29.4, -1, 0, 44);
  }

  // ---------------------------------------------------------------- stair, steps to sit on, the turquoise mouth over them
  const pav = (pts, z, tone = STEPS) => I.use(LAYER.PLASTER, tone).cap(on(pts), [], z);
  {
    for (const { t: [f, h], z: [z0, z1], n, w: we, e: ea } of H.flights) {
      const S = (i) => { const k = i / n; return [mix(f, h, k), mix(we[0], we[1], k), mix(ea[0], ea[1], k)]; };
      for (let i = 0; i < n; i++) {
        const [ta, wa, xa] = S(i), [tb, wb, xb] = S(i + 1), y0 = mix(z0, z1, i / n), y1 = mix(z0, z1, (i + 1) / n);
        pav([[xa, ta], [wa, ta], [wb, tb], [xb, tb]], y1); at(I).quad([xa, y0, ta], [wa, y0, ta], [wa, y1, ta], [xa, y1, ta]).quad([wa, F0, ta], [wb, F0, tb], [wb, y1, tb], [wa, y1, ta]).quad([xb, F0, tb], [xa, F0, ta], [xa, y1, ta], [xb, y1, tb]);
        I.use(LAYER.STUCCO, '#17708f'); at(I).quad([xa, y1 - 0.03, ta + 0.003], [wa, y1 - 0.03, ta + 0.003], [wa, y1 - 0.012, ta + 0.003], [xa, y1 - 0.012, ta + 0.003]);
      }
      plan.floor(on([[ea[0], f], [we[0], f], [we[1], h], [ea[1], h]]), (x, y) => { const t = w.st([x, y])[1]; return mix(z0, z1, Math.min(1, Math.max(0, (t - f) / (h - f)))); }, { only: true });
    }
    const [A, B, D] = H.flights, L1 = H.landings[0], L2 = H.landings[1]; pav(L1.ring, L1.z, TREAD); pav(L2.ring, L2.z, TREAD);
    for (const [p, q, z] of [[[A.w[1], A.t[1]], [B.w[0], B.t[0]], L1.z], [[B.w[1], B.t[1]], [D.w[0], D.t[0]], L2.z]]) at(I.use(LAYER.PLASTER, STEPS)).quad([p[0], F0, p[1]], [q[0], F0, q[1]], [q[0], z, q[1]], [p[0], z, p[1]]);
    { const t = D.t[1]; at(I.use(LAYER.PLASTER, WHITE)).quad([D.w[1], F0, t], [MOUTH.s, F0, t], [MOUTH.s, UNDER, t], [D.w[1], UNDER, t]).quad([MOUTH.s, F0, t], [D.w[1], F0, t], [D.w[1], UNDER, t], [MOUTH.s, UNDER, t]); }
    for (const l of [L1, L2]) plan.floor(on(l.ring), l.z, { only: true });
    // steps to sit on: their west end follows the stair
    const Q = H.bleachers, n = Q.t.length, rise = (Q.z - F0) / n, eAt = (t) => mix(A.e[0], A.e[1], (t - A.t[0]) / (A.t[1] - A.t[0]));
    for (let i = 0; i < n; i++) { const ta = Q.t[i], tb = i < n - 1 ? Q.t[i + 1] : Q.back, y0 = F0 + i * rise, y1 = y0 + rise, q = i < n - 1 ? [[Q.s[0], ta], [eAt(ta), ta], [eAt(tb), tb], [Q.s[0], tb]] : [[Q.s[0], ta], [MOUTH.s, ta], [MOUTH.s, tb], [Q.s[0], tb]]; pav(q, y1, TREAD); at(I.use(LAYER.PLASTER, STEPS)).quad([Q.s[0], y0, ta], [eAt(ta), y0, ta], [eAt(ta), y1, ta], [Q.s[0], y1, ta]); if (i < 2) I.quad([Q.s[0], F0, tb], [Q.s[0], F0, ta], [Q.s[0], y1, ta], [Q.s[0], y1, tb]); plan.floor(on(q), y1, { only: true }); }
    // nobody walks through the body of the stair
    plan.block(on([[MOUTH.s, B.t[0]], [B.w[0], B.t[0]], [B.w[1], B.t[1]], [D.w[0], D.t[0]], [D.w[1], D.t[1]], [MOUTH.s, D.t[1]]]), -9, 1.9);
    // a cheek along its open side; the rail stands on it and runs on into the rail of the gallery
    const side = [[A.w[0], A.t[0], F0 + 0.25], [A.w[1], A.t[1], L1.z + 0.03], [B.w[0], B.t[0], L1.z + 0.03], [B.w[1], B.t[1], L2.z + 0.03], [D.w[0], D.t[0], L2.z + 0.03], [D.w[1], D.t[1], Z2 + 0.03]].map(([s, t, z]) => [...P(s, t), z]);
    I.use(LAYER.PLASTER, '#2b9fba').sweep(side, [[-0.07, -0.24], [0.07, -0.24], [0.07, 0], [-0.07, 0], [-0.07, -0.24]], { caps: true }); box(A.w[0] - 0.07, A.w[0] + 0.07, A.t[0] - 0.25, A.t[0], F0, F0 + 0.262, BOTTOM); plan.block([side.map((p) => [p[0], p[1]]), 0.06], -9, 0.9);
    const up = shift(edge, -0.05).map((p) => [...p, CURB]), [p, q] = [side[4], side[5]].map((v) => v), a = [0, 1, 2].map((k) => mix(p[k], q[k], 0.84)), c = up[2], turn = []; for (let i = 0; i <= 6; i++) { const k = i / 6; turn.push([0, 1, 2].map((j) => (1 - k) ** 2 * a[j] + 2 * k * (1 - k) * (j < 2 ? q[j] : CURB) + k * k * c[j])); }
    R.railing([...side.slice(0, 5), ...turn, ...up.slice(3)], 0, { tone: RAIL, h: 1.06, foot: 0.06, step: 1, post: 0.036, cap: 0.032 });
  }
  R.railing([north, beside(north, east, Math.hypot(east[0] - north[0], east[1] - north[1]) - 0.05)], CURB, { tone: RAIL, h: 1.06, foot: 0.06, step: 1.1, post: 0.036, cap: 0.032 }); plan.block([rail, 0.12], Z2 - 0.5, CURB + 1);
  {
    const { s, t, top: z1, r } = MOUTH, far = 54.2, t0 = MOUTH.back, foot = H.edge[0][1], arc = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI / 2; arc.push([s + r * (1 - Math.cos(a)), z1 - r + r * Math.sin(a)]); }
    I.use(LAYER.PLASTER, TURQ); at(I).quad([s, F0, t], [s, F0, foot], [s, z1 - r, foot], [s, z1 - r, t]).quad([s, UNDER, foot], [s, UNDER, t0], [s, z1 - r, t0], [s, z1 - r, foot]).quad([arc[14][0], z1, t], [arc[14][0], z1, t0], [49.95, z1, t0], [49.95, z1, t]).quad([49.95, z1, 17.6], [49.95, z1, t0], [far, z1, t0], [far, z1, 17.6]); I.grid(14, 1, (i, j) => { const q = arc[Math.round(i * 14)]; return [...P(q[0], j ? t0 : t), q[1]]; }, { flip: true });
    // the white wall over it
    I.use(LAYER.PLASTER, WHITE); at(I); for (let i = 1; i < arc.length; i++) { const [p, q] = [arc[i - 1], arc[i]]; I.quad([p[0], p[1], t], [q[0], q[1], t], [q[0], CEIL, t], [p[0], CEIL, t]); } I.rect(arc[14][0], MOUTH.west, z1, CEIL, t); I.use(LAYER.PLASTER, '#33393b'); at(I).rect(MOUTH.west, 49.95, z1, CEIL, t);
    // the wall beside the stair is thin: its end and its outer face, up to the wall behind the topmost step, which lies further back
    const V = H.wall, tb = V.t, e = s - 0.15, zb = H.bleachers.z, W0 = [H.bleachers.s[0], tb], W1 = [e, tb], q = V.screen; at(I.use(LAYER.PLASTER, WHITE)).rect(e, s, F0, CEIL, t).quad([e, zb, tb], [e, zb, t], [e, CEIL, t], [e, CEIL, tb]); plan.block([[P(e + 0.07, t - 0.02), P(e + 0.07, t0)], 0.07], 0, CEIL);
    R.wall(I, P(...W0), P(...W1), zb, V.panel, [[V.door[0] - W0[0], V.door[1] - W0[0], V.door[2], V.door[3]]], 0).wall(I.use(LAYER.PLASTER, '#a9b8bd'), P(q[1], tb), P(...W1), V.panel, SOFFIT.z).wall(I.use(LAYER.PLASTER, WHITE), P(...W0), P(q[1], tb), V.panel, SOFFIT.z);
    door(I, P(...W0), P(...W1), V.door[0] - W0[0], V.door[1] - W0[0], V.door[2], V.door[3] - V.door[2], { tone: '#e4e6e4', back: 0.02 }); plan.block([[P(...W0), P(...W1)], 0.1], 0, 5);
    at(I.use(LAYER.STUCCO, '#7d8a8e')).rect(q[1], e, V.panel - 0.005, V.panel + 0.005, tb + 0.003).rect(q[1], e, 6.52, 6.53, tb + 0.003); I.use(LAYER.POWDER, '#3a4144'); box(34.62, 34.9, tb, tb + 0.02, 3.62, 3.78); I.use(LAYER.GLOSS, '#b8322b'); box(34.36, 34.48, tb, tb + 0.05, 4.32, 4.46); // sign, alarm
    const a = P(q[0], tb), b = P(q[1], tb); face(I.use(LAYER.POWDER, INK), a, b).box(-0.03, q[1] - q[0] + 0.03, q[2] - 0.03, q[3] + 0.03, 0, 0.06, BACK); R.screen(curtain([{ pts: [beside(a, b, 0, 0.066), beside(a, b, q[1] - q[0], 0.066)], z0: q[2], z1: q[3] }]), collage(640, 1340, 320, 23));
    I.use(LAYER.GLOW, '#fbfcff'); for (const [m, u, v] of MOUTH.bars) box(m - 0.13, m + 0.13, u, v, z1 - 0.012, z1 + 0.05, TOP);
    // the room behind the head of the stair: glass in dark frames, shelves before a wall painted yellow-green
    const [g0, g1, y0, y1] = MOUTH.window, A = P(s, t0), B = P(45.7, t0); R.wall(I.use(LAYER.PLASTER, TURQ), A, B, Z2, z1, [[g0 - s, g1 - s, y0, y1]], 0.12); R.glazing(A, B, g0 - s, g1 - s, y0, y1, { cols: 4, t: -0.06, tone: '#2c3437', w: 0.05 });
    const u0 = g0 - 0.6, u1 = g1 + 0.6, v = 3.4; I.use(LAYER.PLASTER, '#c3cb62'); at(I).quad([u0, Z2, v], [u1, Z2, v], [u1, z1, v], [u0, z1, v]).quad([u0, Z2, t0], [u0, Z2, v], [u0, z1, v], [u0, z1, t0]).quad([u1, Z2, v], [u1, Z2, t0], [u1, z1, t0], [u1, z1, v]); I.use(LAYER.EPOXY, '#bdb9ae').cap(on([[u0, v], [u1, v], [u1, t0], [u0, t0]]), [], Z2 + 0.002).use(LAYER.PLASTER, WHITE).cap(on([[u0, v], [u1, v], [u1, t0], [u0, t0]]), [], z1 - 0.02, { up: false });
    I.use(LAYER.GLOW, '#fff8e6'); for (const m of [39.7, 41.8, 43.9]) { box(m - 0.6, m + 0.6, 5.1, 5.3, z1 - 0.06, z1 - 0.02, TOP); R.spot(m, 5.2, z1 - 0.2, 0, -0.3, -1, 24, 1); }
    const rr = rnd(77); for (let m = g0; m < g1 - 0.5; m += 1.4) { I.use(LAYER.TIMBER, '#b98a55'); for (const z of [6.85, 7.4, 7.95]) box(m + 0.03, m + 1.31, v + 0.05, v + 0.45, z, z + 0.035); I.use(LAYER.POWDER, INK); for (const x of [m, m + 1.31]) box(x, x + 0.03, v + 0.06, v + 0.44, Z2, 8.3); for (const z of [6.2, 6.89, 7.44, 7.985]) for (let x = m + 0.08; x < m + 1.1; x += 0.2 + 0.2 * rr()) { I.use(LAYER.PLASTER, ['#4a5459', '#e2e4e2', '#b8553a', '#2f63a8', '#6d5a3f', '#d9a83e'][Math.floor(rr() * 6)]); box(x, x + 0.1 + 0.1 * rr(), v + 0.12, v + 0.36, z, z + 0.12 + 0.22 * rr(), BOTTOM); } }
  }

  // ---------------------------------------------------------------- upper walls
  {
    const [, , a1, a2, a3, a4, a5, a6, a7, a8] = H.gallery, z1 = MOUTH.top, up = (a, b, tone, z = CEIL, o) => R.wall(I.use(LAYER.PLASTER, tone), P(...a), P(...b), Z2, z, o, 0.15);
    up(H.gallery[1], a1, TURQ, z1); up(a1, a2, TURQ, z1); up(a2, a3, '#c6d3d6', z1); up(a3, a4, WHITE); up(a4, a5, '#a39f96'); up(a5, a6, WHITE); up(a6, a7, WHITE); up(a7, a8, WHITE);
    // north block: offices behind dark glass
    const a = P(...a8), b = P(...H.gallery[10]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); R.wall(I.use(LAYER.PLASTER, WHITE), a, b, Z2, CEIL, [[0.4, l - 0.4, Z2 + 0.05, 9.2]], 0.1); glazing(I, T, a, b, 0.4, l - 0.4, Z2 + 0.05, 9.2, { cols: 9, rows: [Z2 + 2.2], tone: '#444c50', t: -0.05 }); plan.block([[a, b], 0.05], Z2, CEIL);
    { // a strip of them can be seen
      const D = 3.6, c = (s, t) => beside(a, b, s, t), room = [c(0.2, -0.1), c(l - 0.2, -0.1), c(l - 0.2, -D), c(0.2, -D)], F = () => face(I, a, b), y1 = 9.3; I.use(LAYER.EPOXY, '#bab6ae').cap(room, [], Z2 + 0.004).use(LAYER.PLASTER, '#e8e7e3').cap(room, [], y1, { up: false }).use(LAYER.PLASTER, '#dedcd6');
      F().rect(0.2, l - 0.2, Z2, y1, -D).quad([0.2, Z2, 0], [0.2, Z2, -D], [0.2, y1, -D], [0.2, y1, 0]).quad([l - 0.2, Z2, -D], [l - 0.2, Z2, 0], [l - 0.2, y1, 0], [l - 0.2, y1, -D]); I.use(LAYER.GLOW, '#fff6e6'); for (let s = 1.6; s < l - 1; s += 2.4) F().box(s - 0.6, s + 0.6, y1 - 0.05, y1 - 0.02, -2, -1.85, TOP);
      for (const [s0, s1, t0, z0, z1, tone, layer] of [[2.2, 3.8, -D + 0.02, Z2, 8.2, '#d99b2b', LAYER.FABRIC], [6.2, 6.9, -2.4, Z2, 8, '#59646a', LAYER.POWDER], [8, 9.6, -2, Z2 + 0.7, Z2 + 0.75, TINT.timber, LAYER.TIMBER], [10.4, 12, -2, Z2 + 0.7, Z2 + 0.75, TINT.timber, LAYER.TIMBER], [4.3, 5.7, -D + 0.02, 7.2, 8.4, '#f3f4f2', LAYER.GLOSS]]) { I.use(layer, tone); F().box(Math.min(s0, l - 0.4), Math.min(s1, l - 0.3), z0, z1, t0, t0 + (z1 - z0 < 0.1 ? 0.8 : 0.06), z0 > Z2 ? 0 : BOTTOM); }
    }
    R.wall(I.use(LAYER.PLASTER, GREY), b, east, Z2, CEIL);
    // cupboards and open shelves along the west wall, ducts and two lines of light over them
    const c0 = P(...H.cupboards[0]), c1 = P(...H.cupboards[1]), L = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]), D = 0.75, hi = 8.62, r = rnd(9), F = () => face(I, c0, c1);
    F(); I.use(LAYER.POWDER, TURQ).box(0, L, hi - 0.24, hi, 0, D + 0.02, BACK).box(0, L, Z2, Z2 + 0.1, 0, D - 0.04, BACK);
    for (let i = 0, n = 12, u = L / n; i < n; i++) {
      const s0 = i * u, s1 = s0 + u, kind = 'cdcsswcdssdc'[i]; F(); I.use(LAYER.POWDER, TURQ).box(s0 - 0.03, s0 + 0.03, Z2, hi - 0.2, 0, D, BACK | TOP | BOTTOM);
      if (kind === 's' || kind === 'w') { // open: shelves with things on them, or a bay to sit in
        F(); I.use(LAYER.PLASTER, kind === 's' ? '#cfd6d5' : TURQ).rect(s0, s1, Z2, hi - 0.2, 0.02); if (kind === 'w') { I.use(LAYER.FABRIC, '#3f9fb8').box(s0 + 0.05, s1 - 0.05, Z2 + 0.1, Z2 + 0.5, 0.05, D - 0.03); I.use(LAYER.PLASTER, '#e9e6dd'); for (let k = 0; k < 4; k++) I.box(s0 + 0.25 + k * 0.4, s0 + 0.53 + k * 0.4, Z2 + 1.25, Z2 + 1.65, 0.02, 0.028, BACK); continue; }
        for (const z of [0.12, 0.62, 1.12, 1.62]) { F(); I.use(LAYER.POWDER, z > 0.2 ? '#d3dad9' : TURQ).box(s0 + 0.03, s1 - 0.03, Z2 + z - 0.03, Z2 + z, 0, D - 0.06, BACK); for (let x = s0 + 0.12; x < s1 - 0.35; x += 0.25 + 0.35 * r()) { I.use(LAYER.POWDER, ['#c23b2f', '#27303a', '#e0a92f', '#2f5fae', '#d9dcdb', '#5d666b'][Math.floor(r() * 6)]); I.box(x, x + 0.14 + 0.14 * r(), Z2 + z, Z2 + z + 0.12 + 0.26 * r(), 0.12, D - 0.2, BOTTOM); } }
      } else { F(); I.use(LAYER.POWDER, kind === 'd' ? '#1f86a8' : TURQ).box(s0 + 0.035, (s0 + s1) / 2 - 0.004, Z2 + 0.1, hi - 0.25, 0, D, BACK | BOTTOM).box((s0 + s1) / 2 + 0.004, s1 - 0.035, Z2 + 0.1, hi - 0.25, 0, D, BACK | BOTTOM); I.use(LAYER.BRUSHED, '#c9cccc'); for (const k of [-0.06, 0.06]) I.box((s0 + s1) / 2 + k - 0.008, (s0 + s1) / 2 + k + 0.008, Z2 + 1, Z2 + 1.3, D, D + 0.03, BACK); }
    }
    plan.block([[c0, c1], D], Z2 - 0.5, hi);
    const duct = (n0, n1, z0, z1) => band(top, [c0, c1], n0, n1, z0, z1); top.use(LAYER.GALV, '#9c9e9a'); duct(1.5, 2.7, 8.86, 9.4); face(top.use(LAYER.LOUVER, '#5f676a'), c0, c1); for (let s = 1.2; s < L - 1.4; s += 2.4) top.box(s, s + 1.1, 8.95, 9.31, 2.7, 2.712, BACK);
    top.use(LAYER.GLOW, '#cdc3b2'); duct(1.15, 1.2, 8.78, 8.82); duct(3.02, 3.07, 8.86, 8.9); top.use(LAYER.POWDER, '#d9dcdc'); duct(1.13, 1.22, 8.82, 8.86); duct(3.0, 3.09, 8.9, 8.94);
    const red = '#b8322b'; top.use(LAYER.GLOSS, red).tube([...on([[47, 18]]), ...on([[45.6, 44]])].map((p) => [...p, 9.28]), 0.055, 10);
  }

  { // the lower ceiling over the seats, the column and the opening to the lobby; its white edge shines under the spotlights beside it
    const { z, s } = SOFFIT, [n, m] = [H.ring[10], H.ring[11]], e = MOUTH.s - 0.15; top.use(LAYER.PLASTER, '#e2f2f7').cap(on([[30.3, H.wall.t], [e, H.wall.t], [e, MOUTH.t], [s, MOUTH.t], [s, n[1]], m, ...H.ring.slice(12, 16)]), [], z, { up: false });
    at(top.use(LAYER.PLASTER, WHITE)).quad([s, z, n[1]], [s, z, MOUTH.t], [s, CEIL, MOUTH.t], [s, CEIL, n[1]]).rect(n[0], s, z, CEIL, n[1]);
    for (const [u, v] of [[33.64, 22.3], [33.55, 19.8], [33.4, 26.4], [33.4, 36.8]]) R.downlight(top, u, v, z, { r: 0.12 }); top.use(LAYER.POWDER, WHITE); for (const [u, v] of [[33.55, 21], [35.2, 19.2], [35.1, 25], [34.6, 34.2]]) top.cyl(...P(u, v), z - 0.05, z, 0.05, 0.035, 12, { top: false, bottom: true });
  }

  // ---------------------------------------------------------------- column with its screen
  { const [s, t] = H.column.at, p = P(s, t), K = H.column, o = []; for (let i = 0; i <= 64; i++) { const a = -(i / 64) * Math.PI * 2 + 0.7; o.push([p[0] + Math.cos(a) * K.led, p[1] + Math.sin(a) * K.led]); }
    R.screen(curtain([{ pts: [...o].reverse(), z0: K.foot, z1: K.top }], 0, p), collage(1024, 920, 300, 11, true), 1.75); I.use(LAYER.PLASTER, '#c3d2d6').cyl(...p, K.top + 0.04, SOFFIT.z, K.r, K.r, 48, { top: false }).use(LAYER.BRUSHED, '#cfcfcc').cyl(...p, F0, K.foot, K.led + 0.03, K.led + 0.03, 56).use(LAYER.POWDER, TINT.alu).cyl(...p, K.top, K.top + 0.05, K.led + 0.015, K.led + 0.015, 56, { bottom: true }); plan.block([p, K.led + 0.02]); }

  // ---------------------------------------------------------------- HIGHBAY on the edge of the gallery: read from inside the void, north to the right
  { const L = H.letters, size = L.z[1] - L.z[0], gap = (L.t[1] - L.t[0] - lettersWide(L.text, size, 0)) / (size * (L.text.length - 1)), t0 = L.t[0], D = []; let d = 0; edge.forEach((p, i) => { if (i) d += Math.hypot(p[0] - edge[i - 1][0], p[1] - edge[i - 1][1]); D.push([w.st(p)[1], d]); });
    const at0 = (t) => { for (let i = 1; i < D.length; i++) if (D[i][0] >= t && D[i][0] > 14) return mix(D[i - 1][1], D[i][1], (t - D[i - 1][0]) / (D[i][0] - D[i - 1][0])); return d; }, s0 = at0(t0);
    letters(I, L.text, (s) => { const c = cut(edge, s, s + 0.02), [ux, uy] = [(c[1][0] - c[0][0]), (c[1][1] - c[0][1])], l = Math.hypot(ux, uy); return [...c[0], ux / l, uy / l]; }, s0, L.z[0], size, { depth: 0.16, off: 0.05, gap }); }

  // ---------------------------------------------------------------- glass pool for underwater robots
  {
    const Q = H.pool, z = Q.z, water = Q.water, line = ccw(spline(on(Q.rim), { closed: true, step: 0.4 })), post = P(...Q.post), [f0, fd, fw] = Q.fin, [q0, qh] = Q.kerb, k0 = line.reduce((b, p, i) => (Math.hypot(p[0] - post[0], p[1] - post[1]) < Math.hypot(line[b][0] - post[0], line[b][1] - post[1]) ? i : b), 0);
    const rim = [...line.slice(k0), ...line.slice(0, k0)], glass = offsetRing(rim, -Q.glass), north = (p) => w.st(p)[1] > Q.film[0], stops = along(glass, Q.apart, { closed: true }), r = rnd(29); // the ring starts at a post of its north front
    I.use(LAYER.POWDER, '#7b7f80').sweep(rim, [[-q0, F0], [-q0, F0 + qh - 0.008], [-q0 - 0.008, F0 + qh], [0.02 - Q.glass, F0 + qh], [0.02 - Q.glass, F0 + qh + 0.065], [-0.03 - Q.glass, F0 + qh + 0.065]], { closed: true, smooth: false });
    T.use(12, '#d2eef2').walls(glass, F0 + qh + 0.065, z - 0.1, { smooth: true }); I.use(LAYER.GLOSS, SEAWATER).cap(offsetRing(glass, -0.02), [], water);
    I.use(LAYER.POWDER, '#0a7996').sweep(glass, [[-0.03, F0 + qh + 0.07], [-0.03, water]], { closed: true, smooth: true }); // the water behind the glass
    { // along the dark wall its side is closed: sheet steel inside, black outside
      const [lo, hi] = Q.shut, all = [...glass, glass[0]].filter((p) => { const [s, t] = w.st(p); return t > lo && t < hi && s < 38; }); I.use(LAYER.POWDER, '#77706a').sweep(all, [[-0.056, z - 0.1], [-0.056, water]], { smooth: true }).use(LAYER.POWDER, '#1b1c1e').sweep(all, [[0.03, F0 + qh + 0.06], [0.03, z - 0.1]], { smooth: true });
    }
    { // joints of the tiles on its floor, as they show through the water
      const r1 = offsetRing(glass, -0.1).map((p) => w.st(p)), lines = (k) => { const o = [], v = r1.map((p) => p[k]); for (let u = Math.ceil(Math.min(...v) / 1.2) * 1.2; u < Math.max(...v); u += 1.2) { const c = []; r1.forEach((a, i) => { const b = r1[(i + 1) % r1.length]; if (a[k] > u !== b[k] > u) c.push(mix(a[1 - k], b[1 - k], (u - a[k]) / (b[k] - a[k]))); }); c.sort((a, b) => a - b); for (let i = 1; i < c.length; i += 2) o.push([u, c[i - 1], c[i]]); } return o; };
      const h = water + 0.004, e = 0.011; at(I.use(LAYER.GLOSS, '#0b79a4')); for (const [u, a, b] of lines(0)) I.quad([u - e, h, b], [u + e, h, b], [u + e, h, a], [u - e, h, a]); for (const [u, a, b] of lines(1)) I.quad([a, h, u + e], [b, h, u + e], [b, h, u - e], [a, h, u - e]);
    }
    I.use(LAYER.BRUSHED, '#c9cac8').sweep(rim, [[0, z - 0.12], [0, z - 0.01], [-0.01, z], [-0.35, z], [-0.36, z - 0.01], [-0.36, z - 0.12], [0, z - 0.12]], { closed: true, smooth: false });
    stops.forEach(([x, y, ux, uy, d], i) => { // posts like fins between floor and rim; round the north side black film on the glass between them, torn
      const n = north([x, y]), next = stops[(i + 1) % stops.length], e = fw / 2, end = d + Math.hypot(next[0] - x, next[1] - y) + 0.02, out = Q.glass - f0; I.use(LAYER.POWDER, '#82888a').at(x, y, ux, uy, 0).box(-e, e, F0, z - 0.11, out - fd - 0.02, out, TOP | BOTTOM);
      if (!n || !north(next)) return; const bit = cut([...glass, glass[0]], d + e, end - e), h = r() < 0.25 ? z - 0.12 : Q.film[1] + 0.1 * (r() - 0.5), l = pathLength(bit); I.use(LAYER.POWDER, '#1b1c1e').sweep(bit, [[0.02, F0 + qh + 0.06], [0.02, h]], { smooth: true }).sweep(bit, [[-0.012, h], [-0.012, water]], { smooth: true });
      I.use(LAYER.POWDER, '#2f9cc2'); for (let k = 0; k < 4; k++) { // tears: slivers of water that start at a post
        const right = k < 2, m = Math.min(l, 0.08 + 0.26 * r()), y0 = h - 0.08 - 0.6 * r(), th = 0.012 + 0.03 * r(), q = right ? cut(bit, l - m, l) : cut(bit, 0, m), rise = (right ? -0.07 : 0.05) * r(); let o = 0;
        q.forEach((p, j) => { if (!j) return; const c = q[j - 1], g = Math.hypot(p[0] - c[0], p[1] - c[1]), f = (d) => { const u = Math.min(1, d / m), v = right ? u : 1 - u; return [y0 + rise * (1 - v), y0 + rise * (1 - v) + th * v]; }, [a0, a1] = f(o), [b0, b1] = f((o += g)); I.at(...c, (p[0] - c[0]) / g, (p[1] - c[1]) / g, 0).quad([0, a0, 0.026], [g, b0, 0.026], [g, b1, 0.026], [0, a1, 0.026]); });
      }
    });
    plan.block(rim, -9, z);
    const tube = (a, b, r, tone, layer = LAYER.GLOSS) => I.use(layer, tone).tube([[...P(a[0], a[1]), a[2]], [...P(b[0], b[1]), b[2]]], r, 14);
    for (const [s, t] of [[37.7, 47.4], [39.7, 46.2], [41.7, 47.6], [37.3, 53.4], [40.9, 52.6]]) { tube([s, t, water - 0.1], [s, t, 1.92], 0.028, '#a3a9aa', LAYER.POWDER); } for (const [p, q] of [[[37.7, 47.4, 1.35], [39.7, 46.2, 1.35]], [[41.7, 47.6, 1.7], [40.4, 48.9, water - 0.1]], [[37.3, 53.4, 1.7], [38.8, 52.9, water - 0.1]]]) tube(p, q, 0.02, '#a3a9aa', LAYER.POWDER); // gates to dive through
    for (const [s, t, r, tone] of [[39.2, 50.2, 0.17, '#e4543c'], [40.4, 49.4, 0.14, '#f0eee6'], [36.6, 55.2, 0.15, '#f2b632']]) { const p = P(s, t); I.use(LAYER.GLOSS, tone).grid(12, 8, (i, j) => { const a = i * Math.PI * 2, b = (j - 0.5) * Math.PI; return [p[0] + Math.cos(a) * Math.cos(b) * r, p[1] + Math.sin(a) * Math.cos(b) * r, water + 0.05 + Math.sin(b) * r]; }); }
    { const s = 37.7, t = 50.9, h = water - 0.25; box((I.use(LAYER.GLOSS, '#2446b8'), s - 0.45), s + 0.45, t - 0.35, t + 0.35, h, h + 0.32); I.use(LAYER.POWDER, INK); for (const k of [-0.36, 0.36]) box(s - 0.5, s + 0.5, t + k - 0.03, t + k + 0.03, h - 0.12, h + 0.42); tube([s, t, h + 0.3], [s, t, h + 0.85], 0.16, '#2446b8'); }
    { const s = 39.2, t = 44.9, h = water; I.use(LAYER.GLOSS, '#f2c230'); tube([s - 0.45, t, h], [s + 0.45, t + 0.25, h], 0.12, '#f2c230'); for (const k of [-0.18, 0.18]) tube([s - 0.2, t + k, h - 0.12], [s + 0.25, t + k + 0.15, h - 0.12], 0.05, '#2b3035', LAYER.POWDER); }
  }

  // ---------------------------------------------------------------- the net over the void: two white frames that follow the walls of W2, hung on chain hoists; a lattice inside the upper one, pipes with lamps over it
  {
    const N = H.net, v = C.wings.W2, [s0, s1] = N.s, [t0, t1] = N.t, b = N.b, V = (s, t) => v.pt(s, t), m = (s0 + s1) / 2, c = (t0 + t1) / 2, bar = (a0, a1, c0, c1, z0, z1) => top.at(v.x0, v.y0, v.ux, v.uy, 0).box(a0, a1, z0, z1, c0, c1), steel = '#c5c9ca', black = '#1b1e20', r = [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map((p) => V(...p));
    for (const [z0, z1] of [N.low, N.high]) { top.use(LAYER.POWDER, '#e9eae7'); bar(s0, s1, t0, t0 + b, z0, z1); bar(s0, s1, t1 - b, t1, z0, z1); bar(s0, s0 + b, t0 + b, t1 - b, z0, z1); bar(s1 - b, s1, t0 + b, t1 - b, z0, z1); }
    R.nets = [{ pts: [...r, r[0]], z0: N.low[1], z1: N.high[0] }];
    { // lattice along the inner side of the upper frame
      const e = b + 0.05, z = N.high[0] + 0.02, h = 0.24, q = [[s0 + e, t0 + e], [s1 - e, t0 + e], [s1 - e, t1 - e], [s0 + e, t1 - e]]; q.forEach((a, i) => { const d = q[(i + 1) % 4], l = Math.hypot(d[0] - a[0], d[1] - a[1]), n = Math.round(l / 0.42), at2 = (k, y) => [...V(a[0] + ((d[0] - a[0]) * k) / n, a[1] + ((d[1] - a[1]) * k) / n), y]; top.use(LAYER.BRUSHED, steel).tube([at2(0, z), at2(n, z)], 0.02, 6).tube([at2(0, z + h), at2(n, z + h)], 0.02, 6); for (let k = 0; k < n; k++) top.tube([at2(k, k % 2 ? z : z + h), at2(k + 1, k % 2 ? z + h : z)], 0.01, 4, { caps: false }); });
    }
    for (const [s, t] of [[s0, t0], [m, t0], [s1, t0], [s0, c], [s1, c], [s0, t1], [m, t1], [s1, t1]]) { // chain hoists with red hooks; under the four at the corners a pole between the frames
      const p = V(s + (s < m ? b / 2 : s > m ? -b / 2 : 0), t + (t < c ? b / 2 : t > c ? -b / 2 : 0)), z = N.high[1] + 0.75; if (s !== m && t !== c) top.use(LAYER.POWDER, '#dfe1de').cyl(...p, N.low[1], N.high[0], 0.045, 0.045, 10, { top: false });
      top.use(LAYER.POWDER, black).tube([[...p, N.high[1]], [...p, z]], 0.014, 5, { caps: false }).cyl(...p, z, z + 0.3, 0.09, 0.12, 12, { bottom: true }).at(p[0], p[1], v.ux, v.uy, z + 0.28).box(-0.2, 0.2, 0, 0.17, -0.09, 0.09).use(LAYER.POWDER, '#c93a2c').box(-0.045, 0.045, 0.17, 0.3, -0.04, 0.04, BOTTOM); top.use(LAYER.BRUSHED, steel).tube([[...p, z + 0.56], [...p, CEIL]], 0.008, 4, { caps: false });
    }
    for (const t of [t0 + 2.2, t1 - 2.2]) { const z = N.high[1] + 0.12; top.use(LAYER.POWDER, black).tube([[...V(s0 + 0.1, t), z], [...V(s1 - 0.1, t), z]], 0.026, 8); for (const s of [s0 + 1.7, m, s1 - 1.7]) { const p = V(s, t), [a, d] = w.st(p); top.use(LAYER.POWDER, black).cyl(...p, z - 0.12, z + 0.1, 0.09, 0.09, 12, { bottom: true }).cyl(...p, z - 0.53, z - 0.12, 0.12, 0.15, 16, { bottom: true }).use(LAYER.GLOW, '#fff2dc').cyl(...p, z - 0.536, z - 0.53, 0.09, 0.09, 14, { top: false, bottom: true }); R.spot(a, d, z - 0.6, 0, 0, -1, 34, 5); } }
    for (const [s, t, a, d] of [[41.3, 43, -1, 0.1], [40.6, 48.5, -1, 0.15], [40.2, 46.5, 0.05, 1], [38, 46.5, 0, 1]]) R.spot(s, t, 8.9, a, d, -0.35, 20, 1); // daylight from the windows of the upper floor that reaches the walls round the pool
  }

  // ---------------------------------------------------------------- ceiling: white beams, hung panels, red pipes, spotlights on tracks (all taken away in the cutaway view)
  {
    top.use(LAYER.PLASTER, '#e4e4e1').cap(roof, [], CEIL, { up: false });
    const span = (t) => { const c = []; const q = over; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if (a[1] > t !== b[1] > t) c.push(mix(a[0], b[0], (t - a[1]) / (b[1] - a[1]))); }); return [Math.max(Math.min(...c), t < H.ring[10][1] ? SOFFIT.s : 0), Math.max(...c)]; }; // from the edge of the lower ceiling
    top.use(LAYER.PLASTER, WHITE); for (let t = 23.4; t < 54; t += 2.3) { const [a, b] = span(t); hung(a, b, t - 0.18, t + 0.18, BEAMS, CEIL, TOP); }
    { const [a, b] = span(20.5); hung(a, b, 18.9, 22.2, BEAMS - 0.06, CEIL, TOP); } // under the north front of W1, and under the south front of W2
    if (C.wings.W2) { const v = C.wings.W2, l = [v.pt(29.6, -12.25), v.pt(53.4, -12.25)]; band(top, l, -1.35, 1.35, BEAMS - 0.06, CEIL); }
    top.use(LAYER.PLASTER, '#f2f2ef'); for (let t = 24.55; t < 51; t += 2.3) { hung(38.4, 42.5, t - 0.8, t + 0.8, 9.2, 9.245); top.use(LAYER.BRUSHED, '#c5c9ca'); for (const s of [38.7, 42.2]) for (const k of [-0.65, 0.65]) top.tube([[...P(s, t + k), 9.24], [...P(s, t + k), CEIL]], 0.006, 5, { caps: false }); top.use(LAYER.PLASTER, '#f2f2ef'); }
    top.use(LAYER.GLOSS, '#b8322b'); for (let t = 25.7; t < 54; t += 4.6) { const [a, b] = span(t); top.tube([[...P(a + 0.3, t), 9.34], [...P(b - 2, t), 9.34]], 0.028, 8); for (let s = a + 2; s < b - 2.4; s += 3) top.tube([[...P(s, t), 9.34], [...P(s, t), 9.2]], 0.014, 6); }
    const lamp = (s, t, z, ds, dt, power) => { const l = Math.hypot(ds, dt, 1), d = [ds / l, dt / l, -1 / l], q = (k) => [...P(s + d[0] * k, t + d[1] * k), z + d[2] * k]; top.use(LAYER.POWDER, INK).tube([q(0), q(0.26)], 0.055, 12).use(LAYER.GLOW, '#fff0d8').tube([q(0.255), q(0.263)], 0.044, 12); R.spot(s, t, z - 0.35, ds, dt, -1, power, 4); };
    for (const [s, ds, t0, t1, z] of [[43.7, -0.25, 20.3, 34, 9.12], [44.3, -0.2, 45, 53, 9.12], [37.3, 0.3, 20.3, 40, 9.12], [32.7, -0.4, 20.6, 38, SOFFIT.z - 0.05]]) { top.use(LAYER.POWDER, INK); hung(s - 0.02, s + 0.02, t0, t1, z, z + 0.04); for (let t = t0 + 1.4; t < t1; t += 2.6) for (const k of [-0.14, 0.14]) lamp(s, t + k, z, ds, 0.12 * Math.sign(k), 24); }
    for (const [m, u, v] of MOUTH.bars) for (let t = u + 1.2; t < v; t += 2.2) R.spot(m, t, MOUTH.top - 0.4, 0, 0, -1, 26, 1); // what the bars in the mouth add under them
  }

  // ---------------------------------------------------------------- south door, the porch behind it and its glass front
  {
    const a = P(...S0), b = P(...H.ring[1]), k = (s) => s - S0[0], [d0, d1] = sd.s, [m0, m1] = sd.slide, z1 = F0 + sd.h, zt = F0 + sd.transom, F = () => face(I, a, b);
    F(); I.use(LAYER.POWDER, '#b4babc').box(k(d0) - 0.07, k(d0), F0, z1 + 0.07, -0.32, 0.03).box(k(d1), k(d1) + 0.07, F0, z1 + 0.07, -0.32, 0.03).box(k(d0), k(d1), z1, z1 + 0.07, -0.32, 0.03).box(k(d0), k(d1), zt, Math.min(z1, zt + 0.16), -0.24, -0.02); I.use(LAYER.GLOSS, '#15191b').box(k((m0 + m1) / 2) - 0.16, k((m0 + m1) / 2) + 0.16, zt + 0.03, zt + 0.11, -0.02, 0.02);
    for (const [p, q] of [[d0, m0], [m1, d1]]) { R.glazing(a, b, k(p), k(q), F0, zt, { cols: 1, t: -0.1, tone: '#aeb5b7', w: 0.05 }); glazing(I, T, a, b, k(p) + 0.04, k(q) - 0.02, F0, zt, { cols: 1, t: -0.19, tone: '#9fa7a9', w: 0.05 }); } if (z1 - zt > 0.3) glazing(I, T, a, b, k(d0), k(d1), zt + 0.16, z1, { cols: 5, t: -0.13, tone: '#aeb5b7', w: 0.04 });
    const [s0, s1] = H.bay.s, tg = H.bay.glass, h = F0 + 3.5; I.use(LAYER.PLASTER, WHITE).cap(porch, [], h, { up: false }); R.wall(I, P(s0, Y0 - 0.3), P(s0, tg), F0, h).wall(I, P(s1, tg), P(s1, Y0 - 0.3), F0, h).wall(I, P(s1, Y0 - 0.3), P(s0, Y0 - 0.3), F0, h, [[s1 - d1 - 0.07, s1 - d0 + 0.07, F0, z1 + 0.07]], 0);
    I.use(LAYER.GLOW, '#fffaf0'); for (const s of [38.5, 42, 45.5]) box(s - 0.6, s + 0.6, -2.3, -2.1, h - 0.03, h - 0.004, TOP);
    // front of the porch: outside on the right of the line
    const p = P(s1, tg), q = P(s0, tg), l = s1 - s0, o0 = s1 - 45, o1 = s1 - 42.6; R.glazing(p, q, 0, o0, F0, h, { cols: 2, rows: [2.7], out: true, tone: '#5a6468' }).glazing(p, q, o1, l, F0, h, { cols: 3, rows: [2.7], out: true, tone: '#5a6468' }).glazing(p, q, o0, o1, 2.7, h, { cols: 1, out: true, tone: '#5a6468' }).gap(beside(p, q, o0), beside(p, q, o1), F0 - 0.2, 2.75);
    const apron = on([[s0, -11.2], [s1, -11.2], [s1, tg + 0.3], [s0, tg + 0.3]]); (C.doorways ||= []).push(apron);
    plan.floor(porch, F0 - 0.01).floor(on([[m0 + 0.1, Y0 - 0.4], [m1 - 0.1, Y0 - 0.4], [m1 - 0.1, Y0 + 0.3], [m0 + 0.1, Y0 + 0.3]]), F0).floor(apron, 0);
    band(I.use(LAYER.FABRIC, '#4a4f52'), on([[m0, Y0 - 1.5], [m1, Y0 - 1.5]]), 0, 1.3, F0 - 0.01, F0 + 0.004); R.seen(43.5, tg, 0, -1, 70);
    // what stands for it while nobody is near: the same frames before a painted room
    const frames = new Mesher({ cap: 512 }), panes = new Mesher({ rooms: true, cap: 64 }), G = Face.between({ M: frames, G: panes }, p, q);
    for (const [u, v, h0, h1, cols, rows] of [[0, o0, F0, h, 2, [2.7]], [o1, l, F0, h, 3, [2.7]], [o0, o1, 2.7, h, 1, []], [o0, o1, F0, 2.7, 2, []]]) glazing(frames, null, p, q, u, v, h0, h1, { cols, rows, tone: '#5a6468' });
    G.glass(0, l, F0, h, 0, { room: ROOM.LOBBY, w: 4.7, sh: 3.6, d: 11, base: F0, tint: '#94a6a8', seed: 3, over: 4.6 });
    for (const m of [frames.mesh(C.mats.surface, { cast: false, name: 'hall:stand' }), panes.mesh(C.mats.glass, { cast: false, name: 'hall:stand' })]) { C.groups.buildings.add(m); C.register('W1', m); R.stand.push(m); }
  }

  // ---------------------------------------------------------------- furniture and exhibits
  const kit = furniture(R, P), J = rnd(17);
  for (const [s, t, a] of [[44.5, 33.6, 0.1], [40.9, 31.2, -0.05], [43.9, 29.2, 0.06], [40.6, 28.4, 0.02], [38.5, 29.7, 1.5]]) {
    kit.table(s, t, a, F0); const c = Math.cos(a), n = Math.sin(a);
    for (const [u, v, f] of [[-0.45, 0.82, Math.PI], [0.5, 0.86, Math.PI], [-0.5, -0.85, 0], [0.42, -0.9, 0]]) kit.chair(s + u * c - v * n, t + u * n + v * c, a + f + (J() - 0.5) * 0.5, F0, { far: true });
    kit.boxes(s, t, a, F0 + 0.76, [[-0.4, 0.1, 0.3, 0.22, 0.02, '#e9e7df'], [0.35, -0.12, 0.34, 0.24, 0.018, '#33393d'], [0.1, 0.2, 0.12, 0.12, 0.09, ['#d8463c', '#e9b93a', '#2f6fb4'][Math.floor(J() * 3)]], [-0.1, -0.22, 0.2, 0.14, 0.012, '#d9e4ec']]);
  }
  for (let i = 0; i < 6; i++) kit.chair(37.6 + i * 0.02, 28.5 - i * 0.045, 2.6, F0 + i * 0.09, { shell: TINT.orange, far: true }); plan.block([P(37.6, 28.45), 0.35], 0, 1.3); // a stack of them beside the column
  for (const [s, t, a] of [[42.4, 30, 0.5], [42.6, 33.2, -0.7], [38.9, 31.9, 0.2], [45.3, 35.3, 1.5], [47.4, 36.6, 1.5]]) kit.board(s, t, a, F0);
  { // the north end as the walk of 31 December 2026 shows it, in the frame of W2: whiteboards pushed into each other before the glass, warning tape on the floor before the shelves, cartons and cases beyond it, chairs, a ladder, a trolley
    const v = C.wings.W2, q = (s, t) => w.st(v.pt(s, t)), W = 0.1477, deg = Math.PI / 180, things = (s, t, a, list) => kit.boxes(...q(s, t), W + a * deg, F0, list), N = H.north, [ts, t0, t1] = N.tape, at2 = (M, s, t) => M.at(...v.pt(s, t), v.ux, v.uy, 0);
    N.boards.forEach(([s, t, a], i) => kit.board(...q(s, t), W + a * deg, F0, { w: 0.62, h0: 0.86, h1: 1.77, ink: i % 3 ? 1 : 0 }));
    for (let t = t0, i = 0; t < t1; t += 0.1, i++) { const M = I.use(LAYER.EPOXY, i % 2 ? '#23262a' : '#e3c02f').at(v.x0, v.y0, v.ux, v.uy, 0), z = F0 + 0.0125; M.quad([ts - 0.025, z, t + 0.13], [ts + 0.025, z, t + 0.08], [ts + 0.025, z, t - 0.02], [ts - 0.025, z, t + 0.03]); }
    const stand = (s, t, r) => plan.block([v.pt(s, t), r], 0, 1.2), pipe = (pts, r) => I.tube(pts.map(([s, t, z]) => [...v.pt(s, t), F0 + z]), r, 6, { caps: false }), CARD = '#b08a62';
    things(44.77, 2.27, 2, [[0, 0, 0.42, 0.45, 0.49, CARD]]); things(45.34, 2.3, -3, [[0, 0, 0.64, 0.44, 0.25, '#1d2023'], [0.01, -0.01, 0.62, 0.42, 0.5, '#24272b']]); things(45.95, 2.45, 8, [[0, 0, 0.5, 0.5, 0.42, CARD]]); stand(44.77, 2.27, 0.3); stand(45.34, 2.3, 0.3); stand(45.95, 2.45, 0.35); // cartons and cases
    for (const [s, t, a, n, tones] of [[45.42, 5.75, 6, 4, ['#d8433a', '#3a6bb8', '#3a4046']], [44.98, 6.38, -4, 3, ['#e6e8e6', '#dfe3e2', '#e9ebe9']]]) { for (let i = 0; i < n; i++) kit.boxes(...q(s, t), W + a * deg, F0 + i * 0.24, [[0, 0, 0.5, 0.36, 0.21, '#d5d9d8'], [0, 0, 0.43, 0.29, 0.232, tones[i % 3]]]); stand(s, t, 0.3); } // crates
    things(43.8, 6.98, 1, [[0, 0, 1.2, 0.42, 0.38, '#6d7376']]); kit.boxes(...q(43.68, 6.98), W, F0 + 0.38, [[0, 0, 0.78, 0.3, 0.11, '#e3a02c'], [0.02, 0, 0.5, 0.16, 0.18, '#d99526'], [-0.05, 0, 0.12, 0.1, 0.24, '#23272a']]); plan.block([[v.pt(43.3, 6.98), v.pt(44.3, 6.98)], 0.25], 0, 1.2); // a boat of yellow plastic on a grey case
    I.use(LAYER.BRUSHED, '#bcc2c4'); { const L = [44.4, 45.7, 45.05], T0 = [3.54, 4.09], h = 1.74; for (const [s, m] of [[L[0], -1], [L[1], 1]]) { for (const t of T0) pipe([[s, t, 0.02], [L[2] + 0.05 * m, t + (t < 3.8 ? 0.05 : -0.05), h]], 0.026); for (let i = 1; i < 6; i++) { const f = (i * 0.29) / h, x = mix(s, L[2] + 0.05 * m, f); pipe([[x, T0[0] + 0.05 * f, i * 0.29], [x, T0[1] - 0.05 * f, i * 0.29]], 0.016); } } pipe([[L[2], T0[0] + 0.02, h], [L[2], T0[1] - 0.02, h]], 0.055); plan.block([[v.pt(L[0] + 0.3, 3.8), v.pt(L[1] - 0.3, 3.8)], 0.32], 0, 1.9); } // ladder
    I.use(LAYER.POWDER, '#22262e'); at2(I, 46.02, 6.9).box(-0.4, 0.4, F0, F0 + 1.98, -0.02, 0.02); I.use(LAYER.PLASTER, '#a9b2bd'); at2(I, 46.02, 6.9); for (let i = 0; i < 9; i++) { const y = F0 + 1.72 - i * 0.18, x = -0.33 + 0.12 * (i % 3 === 2), e = 0.02 + 0.3 * ((i * 7) % 5) / 5; I.box(x, x + 0.34 + e, y, y + (i % 3 ? 0.035 : 0.09), -0.024, -0.02, FRONT | LEFT | RIGHT | TOP | BOTTOM); } plan.block([[v.pt(45.65, 6.9), v.pt(46.4, 6.9)], 0.1], 0, 2); // a printed sheet on a stand
    for (const [s, t, a] of [[43.62, -0.34, 82], [43.08, 3.42, 78], [43.18, 4.05, 172], [42.6, 3.9, 193]]) { kit.chair(...q(s, t), W + a * deg, F0); stand(s, t, 0.22); }
    things(35.32, 6.95, 0, [[0, 0, 0.5, 0.46, 0.79, CARD]]); kit.boxes(...q(34.68, 6.66), W, F0 + 0.11, [[0, 0, 0.86, 0.58, 0.05, '#2d5f98'], [0, 0, 0.82, 0.54, 0.056, '#737b78']]); I.use(LAYER.RUBBER, '#2a2d2f'); for (const s of [34.36, 35]) for (const t of [6.44, 6.88]) at2(I, s, t).box(-0.045, 0.045, F0, F0 + 0.11, -0.018, 0.018); I.use(LAYER.BRUSHED, '#8f979b'); pipe([[34.28, 6.42, 0.16], [34.24, 6.42, 0.86], [34.24, 6.48, 0.92], [34.24, 6.84, 0.92], [34.24, 6.9, 0.86], [34.28, 6.9, 0.16]], 0.014); plan.block([[v.pt(34.3, 6.8), v.pt(35.35, 6.8)], 0.32], 0, 1.2); // carton and trolley in the corner
  }
  { // what the walk of 31 December 2026 shows through the west door
    const { screen: [s, t, a], board: [u, v, g], arrow, boats, table, cart } = H.seen, rad = Math.PI / 180;
    kit.screen(s, t, a * rad, F0, { w: 1.88, h: 1.18, low: 0.87, legs: true }); kit.partition(u, v, g * rad, F0, 0.8, 1.95, poster(340, 780, 29, true), '#1f3158');
    for (const [x, y] of [arrow, H.start.arrow]) { // signs in the floor that point to the doors
      const q = P(x, y), h = F0 + 0.006; I.use(LAYER.RUBBER, '#454b4e').cap(Array.from({ length: 24 }, (_, i) => [q[0] + Math.cos((i / 12) * Math.PI) * 0.095, q[1] + Math.sin((i / 12) * Math.PI) * 0.095]), [], F0 + 0.003); at(I.use(LAYER.PLASTER, '#35d584')); I.quad([x - 0.055, h, y + 0.012], [x + 0.012, h, y + 0.012], [x + 0.012, h, y - 0.012], [x - 0.055, h, y - 0.012]).quad([x + 0.006, h, y + 0.04], [x + 0.055, h, y + 0.002], [x + 0.055, h, y - 0.002], [x + 0.006, h, y - 0.04]);
    }
    { // folding table at the pool with a carton and a black case, a stack of yellow and blue mats leaning at its end, a blue crate; a robot of plywood under construction on a dolly
      const off = (s, t, a, u, v) => [s + u * Math.cos(a) - v * Math.sin(a), t + u * Math.sin(a) + v * Math.cos(a)], [a0, b0, c0] = [table[0], table[1], table[2] * rad], [a1, b1] = off(a0, b0, c0, 0.79, 0.03); kit.table(a0, b0, c0, F0, { l: 1.4, w: 0.62, top: '#eceeec', leg: '#e3e6e5' }); kit.boxes(a0, b0, c0, F0 + 0.76, [[0.35, 0.04, 0.34, 0.3, 0.28, '#b98d62'], [-0.3, -0.02, 0.42, 0.3, 0.13, '#17191b']]); kit.boxes(...off(a0, b0, c0, -0.05, -0.45), c0, F0, [[0, 0, 0.5, 0.34, 0.17, '#2456c8']]);
      for (let i = 0; i < 5; i++) kit.turn(a1, b1, c0 + 1.48, I.use(LAYER.FABRIC, i % 2 ? '#2d4f94' : '#cbb233'), F0).box(-0.5, 0.5, 0, 0.98 - 0.01 * (i % 3), -0.03 * i - 0.012, -0.03 * i + 0.012);
      const [s2, t2, g2] = [cart[0], cart[1], cart[2] * rad], F = () => kit.turn(s2, t2, g2, I, F0), ply = () => (I.use(LAYER.VENEER, '#dcc09f'), F()), [w0, w1, d0, d1, y0, y1] = [0.24, 0.15, 0.21, 0.12, 0.17, 0.74]; ply().box(-0.38, 0.38, 0.1, 0.135, -0.27, 0.27); for (const m of [-0.31, 0.31]) for (const n of [-0.2, 0.2]) { I.use(LAYER.RUBBER, '#24272a'); F().box(m - 0.035, m + 0.035, 0, 0.09, n - 0.018, n + 0.018); }
      ply().box(-0.3, 0.26, 0.135, y0, -0.23, 0.23).quad([-w0, y0, d0], [w0, y0, d0], [w1, y1, d1], [-w1, y1, d1]).quad([w0, y0, -d0], [-w0, y0, -d0], [-w1, y1, -d1], [w1, y1, -d1]).quad([w0, y0, d0], [w0, y0, -d0], [w1, y1, -d1], [w1, y1, d1]).quad([-w0, y0, -d0], [-w0, y0, d0], [-w1, y1, d1], [-w1, y1, -d1]);
      I.use(LAYER.BRUSHED, '#c3c7c8'); for (const n of [-0.13, 0.1]) F().box(-0.34, 0.3, y1, y1 + 0.035, n, n + 0.03); for (const m of [-0.3, 0, 0.26]) F().box(m, m + 0.03, y1 + 0.035, y1 + 0.065, -0.16, 0.16); I.use(LAYER.POWDER, '#1d2022'); F().box(-0.2, -0.08, y1 + 0.065, y1 + 0.17, -0.06, 0.06).box(0.08, 0.16, y1 + 0.065, y1 + 0.15, -0.05, 0.05); { const c = kit.at(s2, t2, g2, -0.02, 0); I.use(LAYER.POWDER, '#e8843a').cyl(...c, F0 + y1 + 0.065, F0 + y1 + 0.1, 0.075, 0.075, 16); } plan.block([[kit.at(s2, t2, g2, -0.2, 0), kit.at(s2, t2, g2, 0.2, 0)], 0.3], 0, 1.1);
    }
    const line = on(boats), r = rnd(91), l = pathLength(line), z = H.pool.z, HULL = ['#eef0ee', '#dfe3e4', '#e8803a', '#eef0ee', '#d8463c'], TOP_ = ['#2b3a8c', '#e9b93a', '#e8803a', '#7fb7d8', '#2f6fd0', '#b8452f'];
    along(line, 0.72, {}).forEach(([bx, by, ux, uy], i) => { const F = (tone, layer = LAYER.POWDER) => I.use(layer, tone).at(bx, by, ux, uy, z), w1 = 0.32 + 0.14 * r(), c = TOP_[Math.floor(r() * 6)]; F(HULL[i % 5]).box(-w1 / 2, w1 / 2, 0, 0.055 + 0.03 * r(), -0.09, 0.09, BOTTOM); if (i % 3 === 0) I.use(LAYER.GLOSS, c).tube([[bx - ux * 0.13, by - uy * 0.13, z + 0.19], [bx + ux * 0.13, by + uy * 0.13, z + 0.19]], 0.105, 14); else if (i % 3 === 1) F(c).box(-0.13, 0.02, 0.06, 0.25, -0.08, 0.08, BOTTOM).box(0.05, 0.15, 0.06, 0.16 + 0.16 * r(), -0.06, 0.06, BOTTOM); else F('#dbe6ec').box(-0.008, 0.008, 0.06, 0.38, -0.008, 0.008, BOTTOM).box(-0.14, 0.11, 0.15, 0.37, -0.004, 0.004); });
  }
  { // what stands before the shelves of the second screen
    const A = H.aisle, rad = Math.PI / 180, on = ([s, t, d], z = 0) => kit.turn(s, t, d * rad, I, F0 + z), q = ([s, t, d], u, v, z) => [...kit.at(s, t, d * rad, u, v), F0 + z], bar = (o, list, r) => { for (const [u0, v0, z0, u1, v1, z1] of list) I.tube([q(o, u0, v0, z0), q(o, u1, v1, z1)], r, 6); };
    const wheels = (o, u, v, r, w = 0.02) => { I.use(LAYER.RUBBER, '#1f2224'); for (const m of [-u, u]) for (const n of [-v, v]) I.tube([q(o, m, n - w, r + 0.002), q(o, m, n + w, r + 0.002)], r, 12); }, stand = (o, l, r, h) => plan.block([[kit.at(o[0], o[1], o[2] * rad, -l, 0), kit.at(o[0], o[1], o[2] * rad, l, 0)], r], 0, h);
    { // work table of timber: packs of books, a case, green parts from the printer; a carton under it
      const b = A.bench, list = (z, l) => kit.boxes(b[0], b[1], b[2] * rad, F0 + z, l); kit.table(...b.slice(0, 2), b[2] * rad, F0, { l: 1.5, w: 0.75, h: 0.75 }); list(0.75, [[0.3, 0.12, 0.42, 0.3, 0.045, '#eceeec'], [0.3, 0.12, 0.4, 0.28, 0.075, '#c8343a'], [0.56, -0.02, 0.2, 0.3, 0.06, '#1f2326'], [0.42, -0.22, 0.3, 0.22, 0.02, '#f1f2f0'], [-0.02, -0.16, 0.16, 0.14, 0.07, '#8fd08a'], [0.12, -0.24, 0.14, 0.12, 0.05, '#a5dc9f'], [-0.2, -0.1, 0.15, 0.13, 0.09, '#8fd08a'], [-0.45, 0.05, 0.34, 0.24, 0.03, '#33383c']]); list(0, [[0.02, 0.02, 0.5, 0.42, 0.44, '#a98560']]); kit.chair(A.chair[0], A.chair[1], A.chair[2] * rad, F0);
    }
    { // folding wagon of beige cloth with bags in it, its handle drawn out
      const o = A.wagon, w = () => on(o); wheels(o, 0.28, 0.25, 0.09, 0.025); I.use(LAYER.FABRIC, '#a8977a'); w().box(-0.36, 0.36, 0.15, 0.17, -0.22, 0.22); for (const n of [-0.22, 0.22]) w().box(-0.36, 0.36, 0.17, 0.44, n - 0.008, n + 0.008); for (const m of [-0.36, 0.36]) w().box(m - 0.008, m + 0.008, 0.17, 0.44, -0.22, 0.22); I.use(LAYER.POWDER, INK); bar(o, [[-0.37, -0.23, 0.45, 0.37, -0.23, 0.45], [-0.37, 0.23, 0.45, 0.37, 0.23, 0.45], [-0.37, -0.23, 0.45, -0.37, 0.23, 0.45], [0.37, -0.23, 0.45, 0.37, 0.23, 0.45], ...[[-0.37, -0.23], [0.37, -0.23], [-0.37, 0.23], [0.37, 0.23]].map(([u, v]) => [u, v, 0.1, u, v, 0.45]), [0.37, 0, 0.2, 0.8, 0.08, 0.9], [0.78, -0.02, 0.9, 0.82, 0.18, 0.9]], 0.011);
      kit.boxes(o[0], o[1], o[2] * rad, F0 + 0.17, [[-0.16, -0.02, 0.3, 0.36, 0.42, '#24282b'], [0.15, 0.06, 0.24, 0.26, 0.3, '#b08a64'], [0.12, -0.13, 0.24, 0.12, 0.27, '#c8343a']]); stand(o, 0.14, 0.28, 0.75);
    }
    { // robot under construction: a frame of aluminium sections on four wheels, two posts with boards of electronics at its end, held by struts
      const o = A.frame, F = () => on(o); wheels(o, 0.55, 0.26, 0.062); I.use(LAYER.ALU, '#b9bec0'); for (const v of [-0.22, 0.22]) F().box(-0.62, 0.62, 0.14, 0.18, v - 0.02, v + 0.02); for (const u of [-0.55, -0.32, 0.55]) F().box(u - 0.02, u + 0.02, 0.14, 0.18, -0.24, 0.24); for (const v of [-0.19, 0.19]) F().box(-0.37, -0.33, 0.18, 0.96, v - 0.02, v + 0.02); F().box(-0.37, -0.33, 0.9, 0.94, -0.17, 0.17); bar(o, [[-0.3, -0.2, 0.18, 0.5, 0.2, 0.18], [-0.3, 0.2, 0.18, 0.5, -0.2, 0.18]], 0.012); bar(o, [[0.22, -0.19, 0.18, -0.33, -0.19, 0.66], [0.22, 0.19, 0.18, -0.33, 0.19, 0.66]], 0.018);
      for (const [v, g] of [[-0.24, -1], [0.24, 1]]) { I.use(LAYER.POWDER, '#b4babc'); F().box(-0.38, -0.06, 0.64, 0.94, v - 0.012, v + 0.012); I.use(LAYER.POWDER, '#2b2f32'); for (const [u, z, w, h] of [[-0.29, 0.66, 0.13, 0.25], [-0.15, 0.75, 0.12, 0.16], [-0.15, 0.66, 0.12, 0.06]]) F().box(u - w / 2, u + w / 2, z, z + h, Math.min(v + g * 0.012, v + g * 0.035), Math.max(v + g * 0.012, v + g * 0.035)); I.use(LAYER.POWDER, '#e0642e'); F().box(-0.16, -0.1, 0.86, 0.9, Math.min(v + g * 0.012, v + g * 0.03), Math.max(v + g * 0.012, v + g * 0.03)); } stand(o, 0.36, 0.29, 1);
    }
    A.posters.forEach((o, i) => { // posters in light frames on white platforms with castors
      const F = () => on(o), [p, e] = [-0.262, 0.262].map((u) => kit.at(o[0], o[1], o[2] * rad, u, 0.012)); I.use(LAYER.POWDER, '#eceeed'); F().box(-0.3, 0.3, 0.075, 0.105, -0.165, 0.165); I.use(LAYER.POWDER, '#c6cacb'); for (const m of [-0.275, 0.275]) F().box(m - 0.014, m + 0.014, 0.105, 1.62, -0.014, 0.014); F().box(-0.275, 0.275, 1.595, 1.62, -0.014, 0.014, LEFT | RIGHT).box(-0.275, 0.275, 0.205, 0.23, -0.014, 0.014, LEFT | RIGHT); I.use(LAYER.POWDER, '#2a3344'); F().box(-0.262, 0.262, 0.23, 1.595, -0.01, 0.01, LEFT | RIGHT | TOP | BOTTOM);
      wheels(o, 0.25, 0.13, 0.036, 0.012); R.picture(curtain([{ pts: [p, e], z0: F0 + 0.23, z1: F0 + 1.595 }]), i < 2 ? report(256, 667, 31 + i) : poster(256, 667, 47, true)); stand(o, 0.17, 0.17, 1.6);
    });
    kit.board(...A.glass.slice(0, 2), A.glass[2] * rad, F0, { w: 1.46, h0: 0.83, h1: 1.7, frame: '#cdd2d2', face: '#d3e0dd', ink: 0 }); kit.board(...A.board.slice(0, 2), A.board[2] * rad, F0, { w: 0.6, h0: 0.55, h1: 1.64, frame: '#9da2ab', ink: 0 }); I.use(LAYER.POWDER, '#eceeed'); on(A.board).box(-0.31, 0.31, 0.085, 0.11, -0.16, 0.16);
    { // trolley of orange tubes, cartons behind it
      const o = A.trolley, [s, t, d] = A.cartons; wheels(o, 0.3, 0.2, 0.05); I.use(LAYER.POWDER, '#e2632c'); bar(o, [...[[-0.33, -0.22], [0.33, -0.22], [-0.33, 0.22], [0.33, 0.22]].map(([u, v]) => [u, v, 0.1, u, v, 0.73]), ...[0.18, 0.72].flatMap((z) => [[-0.33, -0.22, z, 0.33, -0.22, z], [-0.33, 0.22, z, 0.33, 0.22, z], [-0.33, -0.22, z, -0.33, 0.22, z], [0.33, -0.22, z, 0.33, 0.22, z]])], 0.014); on(o).box(-0.32, 0.32, 0.175, 0.19, -0.21, 0.21); kit.boxes(o[0], o[1], o[2] * rad, F0 + 0.19, [[-0.08, 0, 0.36, 0.3, 0.24, '#8a7a5c'], [0.18, 0.02, 0.16, 0.28, 0.16, INK]]); stand(o, 0.14, 0.26, 0.75);
      for (const [z, h, list] of [[0, 0.35, [[0, 0, 0.62, 0.48]]], [0.355, 0.33, [[0.01, 0.01, 0.6, 0.46]]], [0.69, 0.34, [[0.02, 0, 0.62, 0.44]]], [1.035, 0.33, [[-0.17, 0, 0.34, 0.42], [0.18, 0.01, 0.34, 0.42]]]]) kit.boxes(s, t, d * rad, F0 + z, list.map(([u, v, w, e]) => [u, v, w, e, h, '#ab8660'])); kit.boxes(s, t, d * rad, F0 + 1.365, [[-0.2, 0.04, 0.16, 0.12, 0.07, INK], [0.08, -0.02, 0.2, 0.1, 0.05, INK]]); plan.block([P(s, t), 0.34], 0, 1.4);
    }
  }
  { // what stands before the west wall on both sides of W1's door
    const V = H.start, rad = Math.PI / 180, [a, b, sw, sh, low] = V.screen, [u, v, g, pw, ph] = V.partition; kit.screen(a, b, 90 * rad, F0, { w: sw, h: sh, low }); kit.partition(u, v, g * rad, F0, pw, ph, poster(1024, 794, 3), '#4f88b6');
    for (const [s, t, d] of V.boards) kit.board(s, t, d * rad, F0, { w: 0.9, h0: 0.78, h1: 1.68 }); for (const [s, t, d] of V.chairs) kit.chair(s, t, d * rad, F0);
    for (const [s, t, k] of V.crates) { for (let i = 0; i < k; i++) kit.boxes(s, t, 0.08, F0 + i * 0.076, [[0, 0, 0.32 - (i % 2) * 0.012, 0.42 - (i % 2) * 0.012, 0.07, i % 2 ? '#c23d2a' : '#dc4a33']]); plan.block([P(s, t), 0.22], 0, 0.76); }
    for (const [s, t] of V.belt) { const p = P(s, t); I.use(LAYER.POWDER, INK).cyl(...p, F0, F0 + 0.035, 0.165, 0.15, 24).cyl(...p, F0 + 0.035, F0 + 0.86, 0.03, 0.03, 12, { top: false }).cyl(...p, F0 + 0.86, F0 + 0.95, 0.036, 0.036, 14); plan.block([p, 0.16], 0, 0.95); }
    { const [s, t] = V.trolley, d = V.trolley[2] * rad; I.use(LAYER.RUBBER, '#202326'); for (const m of [-1, 1]) for (const o of [-1, 1]) kit.turn(s, t, d, I, F0).box(m * 0.5 - 0.05, m * 0.5 + 0.05, 0, 0.13, o * 0.2 - 0.02, o * 0.2 + 0.02); kit.boxes(s, t, d, F0 + 0.13, [[0, 0, 1.25, 0.56, 0.05, '#2b3550']]); kit.boxes(s, t, d, F0 + 0.18, [[-0.3, 0, 0.56, 0.42, 0.2, '#a3a8aa'], [-0.3, 0, 0.5, 0.36, 0.215, '#b4b9ba'], [0.22, 0.1, 0.2, 0.18, 0.09, '#6b6257'], [0.45, -0.08, 0.22, 0.2, 0.13, '#8a7a5c'], [0.2, -0.12, 0.12, 0.12, 0.06, '#e3b53a']]); plan.block([[P(s, t - 0.4), P(s, t + 0.4)], 0.28], 0, 0.76); }
    { // foam blocks for contests: a pillar of them, put together in the colours of the field, arches heaped behind it
      const [s, t] = V.foam, [s1, t1] = V.heap, RED = '#d8434a', BLUE = '#2450a8', BLACK = '#25282b'; for (const [z, list] of [[0, [[0, 0, 0.32, 0.32, 0.3, BLUE], [-0.09, 0.085, 0.15, 0.16, 0.16, BLACK]]], [0.3, [[0, 0, 0.32, 0.32, 0.42, BLACK]]], [0.72, [[0, 0, 0.32, 0.32, 0.16, BLUE]]], [0.88, [[0, 0, 0.32, 0.32, 0.185, RED]]], [1.07, [[0, 0, 0.32, 0.32, 0.18, RED]]], [1.25, [[0.08, 0, 0.16, 0.32, 0.18, RED], [-0.08, 0, 0.16, 0.32, 0.18, BLACK]]]]) kit.boxes(s, t, 0.05, F0 + z, list); I.use(LAYER.POWDER, RED);
      for (const [u, v, d, z, w1, d1, h, tone] of [[0, 0, 12, 0, 0.7, 0.42, 0.2, BLUE], [0.02, 0.02, -8, 0.2, 0.62, 0.4, 0.24, BLACK], [-0.02, 0, 20, 0.44, 0.6, 0.36, 0.16, RED], [0.03, 0.01, 4, 0.6, 0.58, 0.38, 0.22, BLACK], [0, 0.02, -14, 0.82, 0.6, 0.34, 0.2, BLUE], [0.02, 0, 8, 1.02, 0.5, 0.34, 0.26, BLACK]]) kit.boxes(s1 + u, t1 + v, d * rad, F0 + z, [[0, 0, w1, d1, h, tone]]); plan.block([P(s, t), 0.2], 0, 1.4); plan.block([P(s1, t1), 0.36], 0, 1.3);
    }
  }
  kit.screen(38.1, 32.3, 0.25, F0, { w: 1.1, h: 0.65, low: 1.05, on: '#8fb4d8' });
  for (const [s, t, a, k] of [[36.9, 33.6, -0.9, 21]]) { kit.partition(s, t, a, F0, 0.85, 1.95, poster(340, 780, k, true), '#2f8ea6'); }
  kit.table(48.5, 12.1, 1.56, F0); kit.table(48.5, 7.5, 1.58, F0); for (const [s, t, a] of [[47.72, 12.6, -1.4], [47.76, 11.5, -1.75], [48.45, 10.55, 0.2], [48.4, 9.7, -1.2], [47.75, 7.2, -1.5], [46.1, 8.6, 2.2]]) kit.chair(s, t, a, F0);
  kit.table(47.25, 35.1, 1.45, F0, { l: 1.5, w: 0.75, top: '#e6e7e4' }); for (const [s, t] of [[42.5, 22.7], [37.6, 0.5], [48.6, 0.6]]) kit.bin(s, t, F0);
  kit.red(48.85, 17.2, -1.57, F0); kit.red(48.8, 37.6, -1.5, F0);
  // robots: rovers, quadcopters, a field of foam blocks for contests
  const rbox = (s, t, a, z) => kit.turn(s, t, a, I, z);
  const rover = (s, t, a, k, tone) => { const z = F0 + 0.012, wheel = (u, v) => { const p = kit.at(s, t, a, u * k, (v - 0.05) * k), q = kit.at(s, t, a, u * k, (v + 0.05) * k); I.use(LAYER.RUBBER, '#24272a').tube([[...p, z + 0.11 * k], [...q, z + 0.11 * k]], 0.11 * k, 14); }; I.use(LAYER.POWDER, INK); rbox(s, t, a, z).box(-0.32 * k, 0.32 * k, 0.1 * k, 0.2 * k, -0.19 * k, 0.19 * k); I.use(LAYER.POWDER, tone); rbox(s, t, a, z).box(-0.27 * k, 0.22 * k, 0.2 * k, 0.31 * k, -0.16 * k, 0.16 * k); for (const u of [-0.21, 0.21]) for (const v of [-0.24, 0.24]) wheel(u, v); const p = P(s, t); I.use(LAYER.BRUSHED, '#c9cccd').cyl(...p, z + 0.31 * k, z + 0.44 * k, 0.05 * k, 0.05 * k, 12).use(LAYER.POWDER, INK).cyl(...p, z + 0.44 * k, z + 0.52 * k, 0.085 * k, 0.085 * k, 14); plan.block([p, 0.32 * k], 0, 0.6); };
  for (const [s, t, a, tone] of [[42.9, 13.4, 1.6, '#e2e5e5'], [39.2, 38.4, 0.4, '#e07a2c'], [44.6, 3.6, 2.2, '#3f6fd8'], [41.55, 26.6, 3.25, '#e9b93a']]) rover(s, t, a, 0.95, tone);
  const drone = (s, t, z, k, a) => { const q = (u, v, h) => [...kit.at(s, t, a, u * k, v * k), z + h * k]; for (const m of [-1, 1]) top.use(LAYER.POWDER, INK).tube([q(-0.3, -0.3 * m, 0.1), q(0.3, 0.3 * m, 0.1)], 0.016 * k, 6); const c = q(0, 0, 0); top.use(LAYER.POWDER, '#e2e5e5').cyl(c[0], c[1], c[2] + 0.05 * k, c[2] + 0.16 * k, 0.13 * k, 0.1 * k, 16, { bottom: true }); for (const [u, v] of [[0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]]) { const p = q(u, v, 0.15); top.use(LAYER.POWDER, '#4b5257').cyl(p[0], p[1], p[2], p[2] + 0.008, 0.15 * k, 0.15 * k, 18, { bottom: true }); } };
  drone(39.4, 38.6, 7, 1.1, 0.4); drone(42, 41, 7.3, 0.9, 1.1);
  { // foam blocks of a contest field under the gallery
    const f = (u0, u1, v0, v1, tone) => { I.use(LAYER.RUBBER, tone); box(u0, u1, v0, v1, F0, F0 + 0.3, BOTTOM); }, [s0, s1, t0, t1] = [37.5, 39.1, 4.4, 8.9]; I.use(LAYER.RUBBER, '#4a4f54'); box(s0, s1, t0, t1, F0, F0 + 0.012, BOTTOM);
    for (let t = t0, i = 0; t < t1 - 0.1; t += 0.65, i++) for (const [x, c] of [[s0 - 0.1, i % 2 ? INK : '#c9372f'], [s1 - 0.1, i % 2 ? '#2c55b0' : INK]]) f(x, x + 0.2, t, Math.min(t1, t + 0.65), c); for (let s = s0, i = 0; s < s1 - 0.1; s += 0.66, i++) for (const [y, c] of [[t0 - 0.1, i % 2 ? '#c9372f' : INK], [t1 - 0.1, i % 2 ? INK : '#2c55b0']]) f(s, Math.min(s1, s + 0.66), y, y + 0.2, c);
    f(38.2, 38.4, 4.5, 5.6, '#c9372f'); f(38.2, 38.4, 7.7, 8.8, '#2c55b0'); rover(38.6, 6.1, 1.2, 0.7, '#d8463c'); rover(38, 7.2, -1.3, 0.7, '#3f6fd8'); plan.block(on([[s0, t0], [s1, t0], [s1, t1], [s0, t1]]), 0, 0.45);
  }
  // upstairs: upholstered blocks and round tables
  const pill = (s, t, l, d, a, r = 0.12) => { const o = []; for (const [x, y, q] of [[l / 2 - r, d / 2 - r, 0], [r - l / 2, d / 2 - r, 90], [r - l / 2, r - d / 2, 180], [l / 2 - r, r - d / 2, 270]]) for (let i = 0; i <= 4; i++) { const k = ((q + i * 22.5) * Math.PI) / 180; o.push(kit.at(s, t, a, x + Math.cos(k) * r, y + Math.sin(k) * r)); } return ccw(o); };
  const cushion = (tone, o, h = 0.42, e = 0.05) => { I.use(LAYER.FABRIC, tone).sweep(o, [[-0.03, Z2], [0, Z2 + 0.03], [0, Z2 + h - e], [-0.35 * e, Z2 + h - 0.25 * e], [-e, Z2 + h]], { closed: true, smooth: true }).cap(offsetRing(o, -e), [], Z2 + h); plan.block(o, Z2 - 0.2, Z2 + h); };
  const round = (s, t, r) => { const p = P(s, t), o = pill(s, t, r * 2.3, r * 2, t, r * 0.98); I.use(LAYER.POWDER, '#efeeea').sweep(o, [[-0.03, Z2 + 0.68], [0, Z2 + 0.7], [0, Z2 + 0.715], [-0.01, Z2 + 0.725]], { closed: true, smooth: true }).cap(offsetRing(o, -0.01), [], Z2 + 0.725).cap(offsetRing(o, -0.03), [], Z2 + 0.68, { up: false }).use(LAYER.POWDER, '#4aa9bd').cyl(...p, Z2, Z2 + 0.68, 0.15, 0.15, 24, { top: false }).cyl(...p, Z2, Z2 + 0.015, 0.28, 0.28, 24); plan.block([p, r], Z2, Z2 + 0.8); };
  for (const [s, t, a] of [[47.2, 14.4, 0.2], [51.2, 11.9, 1.4], [51.4, 15.6, 0.3], [43.3, 9.35, 0], [48.8, 46.6, 1.2], [49, 50.2, 0.2], [45.9, 50.9, 0.4]]) { round(s, t, 0.5); const c = Math.cos(a), n = Math.sin(a), q = (u, v) => [s + u * c - v * n, t + u * n + v * c]; if (t > 10) cushion('#3fa0b8', pill(...q(0.35, -1.0), 1.8, 0.7, a, 0.14)); cushion('#a9b4b6', pill(...q(-0.98, 0.05), 0.52, 0.52, a + 0.3)); cushion('#4d9fb2', pill(...(t > 10 ? q(0.1, 0.98) : q(0.98, -0.05)), 0.52, 0.52, a - 0.2)); } // beside the head of the stair both stand along the wall: the way stays free

  // ---------------------------------------------------------------- walking, light, views
  plan.floor(ring, F0).floor(gallery, Z2);
  R.net(curtain(R.nets, 0.5), netTexture(6, 2.2), '#eef1f0', 0.9);
  R.near = ['lobby'];
  R.finish({ box: [28.8, 54.6, -6.6, 63.6], floor: -0.3, top: CEIL + 0.35, slab: (UNDER + Z2) / 2, seed: [44, 24, 1.5], rings: [ring, gallery, porch], glow: 2.5 });
  C.highbay = { ring, gallery, roof, porch, upper: Z2 };
  { // looked at from the side of the lobby, whose walls are left out: the gallery with its letters, the stair to the left, the pool to the right
    const spot = P(41, 29), a = P(43.4, 33.6), b = P(36, 16), label = P(41, 31); C.views.set(KEY, { x: spot[0], y: spot[1], h: 1.5, az: (66 * Math.PI) / 180, polar: (47 * Math.PI) / 180, dist: 100 });
    C.walkSpawns.set(KEY, { x: a[0], y: a[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), pitch: 0.03 });
    C.anchors.set(KEY, { x: label[0], y: label[1], h: 13 }); C.addFootprint(KEY, ccw(ring));
  }
}
