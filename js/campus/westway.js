// Corridor along the west wall of the High Bay: from the door of the hall before W1's portal northwards through a white glass door, past W2's portal, which faces the second door of the
// hall, to the glass door of W2's lounge. Walls of grey metal panels with long windows, two eight-sided recesses with posters, a printed wall with a showcase let into it, two lines of light that swing in and out.
// Plan: data/labs-plan.js. Pictures, posters and cards are drawn for this map and say nothing; what stands behind the windows is not known.
import { Interior, LAYER, FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM, band, beside, cards, face, glassLeaf, rnd } from '../build/indoor.js';
import { PANEL, panelled } from '../build/panels.js';
import { Sheet, canvasTexture } from '../build/pictures.js';
import { spline } from '../build/shape.js';
import { CORRIDOR } from '../data/highbay-plan.js';
import { LABS, WESTWAY as K } from '../data/labs-plan.js';
import { ccw } from './campus.js';

const KEY = 'HIGHBAY', { white: WHITE, ink: INK } = PANEL, METAL = '#787d81', SEAM = '#565c60', FRAME = '#e9ebe8', BRONZE = PANEL.bronze, WARM = '#ffb07c', CREAM = '#e4d8bf';
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export function buildWestway(C) {
  const v = C.wings?.W2, w = C.wings?.W1, room = (n) => C.rooms?.find((r) => r.name === n), hall = room('highbay'), cor = room('corridor'), foyer = room('foyer'); if (!v || !w || !hall || !cor || !foyer) return;
  const R = new Interior(C, KEY, 'westway', v), { I, top, T, plan } = R, { floor: F0, ceiling: Z1, across: X, end: E, thick: D } = K, Q = (s, t) => v.pt(s, t), A = (s, t) => w.pt(s, t), on = (l) => l.map((p) => Q(p[0], p[1])), B = CORRIDOR.lobby, G = CORRIDOR.portal, [[sW, tE], [sE]] = [K.west, K.east].map((l) => l[l.length - 1]), { s: [front], t: [pS, pN] } = LABS.portal;

  // the walls piece by piece from the south, W1 … and E1 …: lines with the corridor on their right; how far along them a place t lies
  const SIDE = {}, side = (p, q) => { const a = Q(...p), b = Q(...q), l = dist(a, b); return { a, b, l, from: Math.min(p[1], q[1]), to: Math.max(p[1], q[1]), d: (t) => ((t - p[1]) / (q[1] - p[1])) * l }; };
  K.west.slice(1).forEach((q, i) => { SIDE[`W${i + 1}`] = side(K.west[i], q); }); K.east.slice(1).forEach((q, i) => { SIDE[`E${i + 1}`] = side(q, K.east[i]); });
  const piece = (k, t) => Object.keys(SIDE).find((n) => n[0] === k && t >= SIDE[n].from - 1e-6 && t <= SIDE[n].to + 1e-6);
  const prints = new Sheet(2048, 768), lights = new Sheet(512, 256, '#000000'), printed = [], shining = [];
  const kit = panelled(R, { floor: F0, ceiling: Z1, sides: SIDE, prints, lights, printed, shining }), { span, sub, lay, bar, card } = kit, sheet = poster(prints, kit);

  /** Straight across the corridor at t: where it meets the west wall, the way over to the east one, how far that is. */
  const cross = (t) => { const k = piece('W', t), { a, b, d } = SIDE[k], p = beside(a, b, d(t)), q = beside(a, b, d(t), 1), n = [q[0] - p[0], q[1] - p[1]]; let wide = 9; for (const e of Object.keys(SIDE)) if (e[0] === 'E') { const { a: c, b: f } = SIDE[e], m = [f[0] - c[0], f[1] - c[1]], z = n[0] * m[1] - n[1] * m[0]; if (Math.abs(z) < 1e-6) continue; const x = ((c[0] - p[0]) * m[1] - (c[1] - p[1]) * m[0]) / z, y = ((c[0] - p[0]) * n[1] - (c[1] - p[1]) * n[0]) / z; if (x > 0.5 && y > -0.02 && y < 1.02) wide = Math.min(wide, x); } return { p, n, wide }; };
  /** A place y metres west (or, below zero, east) of the middle of the corridor. */
  const mid = (t, y) => { const { p, n, wide } = cross(t), x = wide / 2 - y; return [p[0] + n[0] * x, p[1] + n[1] * x]; };

  // ---------------------------------------------------------------- floor: grey slabs, 0.6 m deep, in bond
  const south = [[B.s[1], B.t[0]], [B.s[1], G.t[1]]].map((p) => A(...p)), [n0, n1] = E.to, wall0 = CORRIDOR.lobby.s[0], west = (t) => v.st(beside(SIDE.W3.a, SIDE.W3.b, SIDE.W3.d(t)))[0];
  const ring = [...south, ...on([...K.west.slice(1, 3), [front, pS], [front, pN], [west(pN), pN], K.west[3]]), ...on([[n1, tE], [n1, 7.55], [49.2, 7.55], [n0, 7.55], [n0, tE]]), ...on([...K.east].reverse())], steps = K.doors.map(([p, q]) => { const k = piece('E', (p + q) / 2), [a, b] = sub(k, p, q); return [a, b, sub(k, p, q, -D - 0.02)[1], sub(k, p, q, -D - 0.02)[0]]; });
  const g0 = rnd(3), stone = (f = 0.93 + 0.14 * g0()) => I.use(LAYER.GLOSS, `rgb(${PANEL.slabs.map((c) => Math.round(c * f)).join(',')})`); stone(1).cap(ring, [], F0 - 0.004); for (const r of steps) I.cap(r, [], F0);
  { const h = 0.0016, z = F0 + 0.0036, at = (p, q) => { I.use(LAYER.STUCCO, '#5f625f'); const l = dist(p, q); face(I, p, q, 0); I.quad([0, z, h], [l, z, h], [l, z, -h], [0, z, -h]); };
    for (let k = 1; k < K.west.length; k++) { const { from, to, l } = SIDE[`W${k}`], n = Math.round(l / 0.6); for (let i = k > 1 ? 0 : -4; i < n; i++) { const t = from + ((to - from) * i) / n, u = from + ((to - from) * (i + 1)) / n; if (t < SIDE.W1.from) { const s = B.t[0] + 0.25 + (i + 4) * 0.6, X = [wall0, ...(i % 2 ? [50.4, 51.6] : [51]), B.s[1]]; at(A(B.s[1], s), A(wall0, s)); for (let j = 1; j < X.length; j++) { stone().cap([A(X[j - 1], Math.max(B.t[0], s - 0.6)), A(X[j - 1], s), A(X[j], s), A(X[j], Math.max(B.t[0], s - 0.6))].reverse(), [], F0); if (j > 1) at(A(X[j - 1], Math.max(B.t[0], s - 0.6)), A(X[j - 1], s)); } continue; } const { p, n: m, wide: w0 } = cross(t), q = cross(Math.min(u, to)), jump = Math.abs(w0 - q.wide) > 0.06, wide = jump ? Math.max(w0, q.wide) : w0, o = (c, x) => [c.p[0] + c.n[0] * x, c.p[1] + c.n[1] * x]; at(p, o({ p, n: m }, wide)); const X = [0, ...((i + k) % 2 ? [0.42, 1.62] : [1.02, 2.22]).filter((x) => x < wide - 0.1), 0]; X.forEach((x, j) => { if (!j) return; const e = j === X.length - 1, [u0, u1] = e ? [wide, jump ? wide : q.wide] : [x, x]; stone().cap(ccw([o({ p, n: m }, X[j - 1]), o({ p, n: m }, u0), o(q, u1), o(q, X[j - 1])]), [], F0); if (!e) at(o({ p, n: m }, x), o(q, x)); }); } } }
  plan.floor(ccw(ring), F0); for (const r of steps) plan.floor(ccw(r), F0);

  // ---------------------------------------------------------------- walls of metal panels
  const skirt = (a, b, h = 0.1) => band(I.use(LAYER.POWDER, INK), [a, b], 0, 0.013, F0, F0 + h);
  /** Panels from t0 to t1 with openings [t0, t1, z0, z1]: joints upright and one as high as the sills, a black skirting. */
  const metal = (k, t0, t1, holes = []) => {
    const [a, b, l] = sub(k, t0, t1), o0 = span(k, t0, t1)[0], o = holes.map(([p, q, z0, z1, bare]) => { const [x, y] = span(k, p, q); return [x - o0, y - o0, z0, z1, bare]; }).sort((x, y) => x[0] - y[0]); R.wall(I.use(LAYER.GLOSS, METAL), a, b, F0, Z1, o, D);
    let x = 0; for (const [p, q] of [...o.filter((h) => h[2] < F0 + 0.1), [l, l]]) { if (p > x + 0.02) skirt(beside(a, b, x), beside(a, b, p)); x = q; } face(I.use(LAYER.STUCCO, SEAM), a, b); const zj = F0 + K.joint;
    x = 0; for (const [p, q] of [...o.filter((h) => h[2] < zj && h[3] > zj || Math.abs(h[2] - zj) < 0.05), [l, l]]) { if (p > x + 0.02) I.rect(x, p, zj - 0.002, zj + 0.002, 0.0036); x = q; }
    const n = Math.max(1, Math.round(l / 1.2)); for (let i = 1; i < n; i++) { const s = (l * i) / n, h = o.find((e) => s > e[0] - 0.02 && s < e[1] + 0.02); if (!h) I.rect(s - 0.0018, s + 0.0018, F0 + 0.1, Z1, 0.0036); else { if (h[2] > F0 + 0.2) I.rect(s - 0.0018, s + 0.0018, F0 + 0.1, h[2], 0.0036); if (h[3] < Z1 - 0.1) I.rect(s - 0.0018, s + 0.0018, h[3], Z1, 0.0036); } }
  };
  const hole = ({ t, z }) => [...t, F0 + z[0], F0 + z[1], 1], west1 = [...K.windows.map(([p, q, z0, z1]) => [p, q, F0 + z0, F0 + z1]), ...K.displays.map(hole)], east1 = [...K.doors.map(([p, q, h]) => [p, q, F0, F0 + h]), hole(K.showcase)];
  for (const k of Object.keys(SIDE)) if (SIDE[k].to > SIDE[k].from) { const { from, to } = SIDE[k], q = (k[0] === 'W' ? west1 : east1).filter((h) => h[0] >= from - 1e-6 && h[1] <= to + 1e-6); metal(k, k === 'W3' ? pN : from, to, q); }
  { // the lobby before W1's portal: its south wall with the glass door of an office, the front of the portal
    const a = A(wall0, B.t[0]), b = A(B.s[1], B.t[0]), [d0, d1] = B.door.map((s) => s - wall0), soffit = G.soffit, metal2 = () => I.use(LAYER.BRUSHED, BRONZE).at(w.x0, w.y0, w.ux, w.uy, 0); R.wall(I.use(LAYER.PLASTER, WHITE), a, b, F0, Z1, [[d0, d1, F0, 2.35]], 0.06); skirt(a, beside(a, b, d0));
    glassLeaf(I, T, beside(a, b, d0 + 0.02, -0.03), beside(a, b, d1 - 0.02, -0.03), F0 + 0.012, 2.3, { tone: '#e3e6e5', pull: 0.82 }); plan.block([[beside(a, b, d0), beside(a, b, d1)], 0.05], 0, 2.4); den(beside(a, b, d0), beside(a, b, d1), 1.6, F0, 2.35);
    const s = G.s[0], [t0, t1] = G.t; metal2().quad([s, soffit, t0], [s, soffit, t1], [s, Z1, t1], [s, Z1, t0]); if (t0 > B.t[0]) { metal2().quad([s, F0, B.t[0]], [s, F0, t0], [s, Z1, t0], [s, Z1, B.t[0]]); plan.block([[A(s, B.t[0]), A(s, t0)], 0.03], 0, Z1); }
  }
  { const s = front, z = F0 + LABS.portal.soffit; I.use(LAYER.BRUSHED, BRONZE).at(v.x0, v.y0, v.ux, v.uy, 0).quad([s, z, pS], [s, z, pN], [s, Z1, pN], [s, Z1, pS]); } // front of W2's portal
  for (const [p, q] of [[K.west[2], [front, pS]], [[front, pN], [west(pN), pN]], [K.east[5], K.east[4]]]) { const a = Q(...p), b = Q(...q); R.wall(I.use(LAYER.POWDER, '#dcdad6'), a, b, F0, Z1, [], 0); skirt(a, b); } // where the panels of the walls end: pale sheets across
  /** Shallow bright room behind a pane: all that can be told of the office beside the lobby. */
  function den(a, b, deep, z0, z1) { const l = dist(a, b), q = (s, t) => beside(a, b, s, t), r = [q(0, 0), q(l, 0), q(l, -deep), q(0, -deep)]; face(I.use(LAYER.PLASTER, '#dcdad4'), a, b).rect(0, l, z0, z1, -deep).quad([0, z0, 0], [0, z0, -deep], [0, z1, -deep], [0, z1, 0]).quad([l, z0, -deep], [l, z0, 0], [l, z1, 0], [l, z1, -deep]).cap(r, [], z1, { up: false }).use(LAYER.EPOXY, '#a9a59e').cap(r, [], z0); face(I.use(LAYER.GLOW, '#fff6e6'), a, b).box(l * 0.15, l * 0.85, z1 - 0.03, z1 - 0.01, -deep + 0.3, -deep + 0.42, TOP); }

  // ---------------------------------------------------------------- windows: white posts, a sill; behind the first a laboratory in cream, behind the second a blind
  for (const [t0, t1, sill, head, posts, blind] of K.windows) {
    const k = piece('W', t0), { a, b, d } = SIDE[k], z0 = F0 + sill, z1 = F0 + head, [p, q] = span(k, t0, t1); R.glazing(a, b, p, q, z0, z1, { cols: posts.map(d), w: 0.055, d: 0.07, t: -0.17, tone: FRAME });
    face(I.use(LAYER.POWDER, FRAME), a, b).box(p, q, z0 - 0.018, z0 + 0.004, -D, 0.006, BACK | LEFT | RIGHT); const F = (o) => face(I, a, b, o);
    if (blind) { I.use(LAYER.FABRIC, CREAM); F().rect(p, q, z0, z1, -0.225); I.use(LAYER.STUCCO, '#b9ab8c'); for (let s = p + 0.13; s < q; s += 0.13) F().rect(s - 0.003, s + 0.003, z0, z1, -0.2225); R.beyond(beside(a, b, p, -0.2), beside(a, b, q, -0.2), z0, z1, '#d8cbb0', 0.35); continue; }
    // the laboratory: walls, column, door, benches with cupboards, cabinets on the wall
    const r0 = 0.12, r1 = q + 0.75, deep = 4.4, h = 3.1, o = (s, n) => beside(a, b, s, -n), room4 = [o(r0, D), o(r1, D), o(r1, deep), o(r0, deep)]; I.use(LAYER.PLASTER, CREAM); F().rect(r0, r1, F0, h, -deep).quad([r0, F0, -D], [r0, F0, -deep], [r0, h, -deep], [r0, h, -D]).quad([r1, F0, -deep], [r1, F0, -D], [r1, h, -D], [r1, h, -deep]).cap(room4, [], h, { up: false });
    face(I, b, a); { const L = dist(a, b), m = (s) => L - s; I.rect(m(r1), m(q), F0, h, D).rect(m(p), m(r0), F0, h, D).rect(m(q), m(p), F0, z0, D).rect(m(q), m(p), z1, h, D); } // inner side of the wall
    I.use(LAYER.EPOXY, '#b9b4a8').cap(room4, [], F0); const N = (M) => M.at(...o(0, 0), (b[0] - a[0]) / dist(a, b), (b[1] - a[1]) / dist(a, b), F0), put = (s0, s1, n0, n1, h0, h1, skip = 0) => N(I).box(s0, s1, h0, h1, -n1, -n0, skip);
    I.use(LAYER.POWDER, '#eceae4'); put(r0 + 0.02, r1 - 1.5, deep - 0.4, deep, 1.45, 2.15); for (const [s0, s1, n0, n1] of [[r0 + 0.02, r1 - 1.5, deep - 0.75, deep], [r0 + 0.5, r1 - 1.3, 1.5, 2.3]]) { I.use(LAYER.POWDER, '#eceae4'); put(s0, s1, n0, n1, 0.08, 0.82, TOP | BOTTOM); I.use(LAYER.PLASTER, '#54585a'); put(s0 - 0.02, s1 + 0.02, n0 - 0.02, n1, 0.82, 0.86); I.use(LAYER.STUCCO, '#a5a39c'); for (let s = s0 + 0.6; s < s1; s += 0.6) put(s - 0.003, s + 0.003, n0 - 0.004, n0, 0.1, 0.8); }
    I.use(LAYER.PLASTER, '#ece3d0'); put(r1 - 1.05, r1 - 0.45, 2.3, 2.9, 0, h - F0, TOP | BOTTOM); I.use(LAYER.POWDER, '#dfd6c2'); put(r1 - 0.03, r1, 0.75, 1.75, 0, 2.1, RIGHT); const y = rnd(5); for (let s = r0 + 0.8; s < r1 - 1.6; s += 0.42 + 0.35 * y()) { I.use(LAYER.POWDER, ['#d8dadb', '#3b4348', '#8fa3b0', '#cfd2d1'][Math.floor(y() * 4)]); const e = y() < 0.5 ? 1.6 : deep - 0.6; put(s, s + 0.16 + 0.2 * y(), e, e + 0.3, 0.86, 1.02 + 0.3 * y()); }
    for (const n of [1.5, 3.2]) { const [s, t] = v.st(o((r0 + r1) / 2, n)); N(top.use(LAYER.GLOW, '#fff6e2')).box(r0 + 0.7, r1 - 0.7, h - F0 - 0.03, h - F0 - 0.012, -n - 0.05, -n + 0.05, TOP); for (const e of [-1.5, 0, 1.5]) R.spot(s + e * 0.137, t + e * 0.99, h - 0.12, 0, 0, -1, 8, 1); }
  }

  // ---------------------------------------------------------------- white glass door between the two parts, glass door of the lounge, whose panes are covered with a pale green film
  { const { p, n, wide } = cross(K.west[1][1]), q = [p[0] + n[0] * wide, p[1] + n[1] * wide]; gate(p, q, 0, wide, X, 0); } // from the west wall to the east one: the right of this line is the south
  gate(Q(n1, tE), Q(n0, tE), n1 - E.s[1], n1 - E.s[0], E, 1);
  /** Double glass door in a frame from u0 to u1 of the line a→b, a pane over it up to the ceiling. `both`: both leaves stand open to the left of the line, or only the far one, to the right. */
  function gate(a, b, u0, u1, { leaf: hl, head }, both) {
    const f = 0.07, m = (u0 + u1) / 2, l = dist(a, b), F = () => face(I.use(LAYER.POWDER, FRAME), a, b), z = F0 + head; for (const [s0, s1] of [[0, u0 + f], [u1 - f, l]]) { F().box(s0, s1, F0, Z1, -0.05, 0.05, TOP | BOTTOM); plan.block([[beside(a, b, s0), beside(a, b, s1)], 0.05], 0, Z1); } F().box(u0 + f, u1 - f, F0 + hl + 0.01, z, -0.05, 0.05, LEFT | RIGHT).box(u0 + f, u1 - f, Z1 - 0.06, Z1, -0.05, 0.05, LEFT | RIGHT | TOP); const film = both && '#c6d2cb'; if (both) face(I.use(LAYER.PLASTER, film), a, b).box(u0 + f, u1 - f, z, Z1 - 0.06, -0.004, 0.004, LEFT | RIGHT | TOP | BOTTOM); else face(T.use(0, '#dfeae9'), a, b).rect(u0 + f, u1 - f, z, Z1 - 0.06, 0);
    const o = { tone: FRAME, w: 0.1, foot: 0.12, pull: 1, grip: [0.55, 2.05], ribbon: F0 + 1.17, frost: film }, side2 = both ? -1 : 1, w2 = m - u0 - f - 0.006; for (const [h, e, shut] of [[u0 + f + 0.004, 1, !both], [u1 - f - 0.004, -1, false]]) { const c = beside(a, b, h + (shut ? 0 : 0.03 * e), shut ? 0 : 0.03 * side2), d = shut ? beside(a, b, h + w2, 0) : beside(a, b, h + 0.06 * e, side2 * (0.03 + w2)); glassLeaf(I, T, c, d, F0 + 0.01, F0 + hl, o); plan.block([[c, d], 0.03], 0, Z1); }
    I.use(LAYER.POWDER, '#8d9191'); for (const e of [-1, 1]) for (const g of [-1, 1]) face(I, a, b).box(m + e * 0.42 - 0.15, m + e * 0.42 + 0.15, F0 + hl + 0.015, F0 + hl + 0.075, Math.min(g * 0.05, g * 0.1), Math.max(g * 0.05, g * 0.1), g > 0 ? BACK : FRONT);
  }
  { // the short way behind the door of the lounge: a white wall on one side, the pier in metal on the other
    const a = Q(n1, tE + 0.05), b = Q(n1, 7.55), c = Q(49.2, 7.55); for (const [p, q] of [[a, b], [b, c]]) { R.wall(I.use(LAYER.PLASTER, '#ecebe7'), p, q, F0, Z1); skirt(p, q); }
    const e = Q(n0, 7.55), f = Q(n0, tE + 0.05); R.wall(I.use(LAYER.GLOSS, METAL), e, f, F0, Z1); skirt(e, f); face(I.use(LAYER.STUCCO, SEAM), e, f).rect(0, dist(e, f), F0 + K.joint - 0.002, F0 + K.joint + 0.002, 0.0036);
  }

  // ---------------------------------------------------------------- recesses with posters
  const oct = (d0, d1, z0, z1, [c, h]) => [[d0 + c, z0], [d1 - c, z0], [d1, z0 + h], [d1, z1 - h], [d1 - c, z1], [d0 + c, z1], [d0, z1 - h], [d0, z0 + h]];
  const inset = (d0, d1, z0, z1, [c, h], e) => { const k = 1 + e * (Math.hypot(1 / c, 1 / h) - 1 / c - 1 / h); return oct(d0 + e, d1 - e, z0 + e, z1 - e, [c * k, h * k]); }; // every side moves in as far
  for (const { t, z, panels } of K.displays) {
    const k = piece('W', t[0]), { a, b } = SIDE[k], [d0, d1] = span(k, ...t), z0 = F0 + z[0], z1 = F0 + z[1], c = K.cut, F = () => face(I, a, b), collar = (P1, n, P2, m) => { F(); P1.forEach((p, i) => { const j = (i + 1) % P1.length; I.quad([...p, n], [...P1[j], n], [...P2[j], m], [...P2[i], m]); }); };
    const fill = (q, n) => { F().quad([...q[7], n], [...q[0], n], [...q[5], n], [...q[6], n]).quad([...q[0], n], [...q[1], n], [...q[4], n], [...q[5], n]).quad([...q[1], n], [...q[2], n], [...q[3], n], [...q[4], n]); }, O = oct(d0, d1, z0, z1, c), n1 = K.deep, n2 = K.front, G3 = [0.05, 0.14].map((e) => inset(d0, d1, z0, z1, c, e));
    I.use(LAYER.GLOSS, METAL); F(); for (const [p, u, v] of [[[d0, z0], 0, 7], [[d1, z0], 2, 1], [[d1, z1], 4, 3], [[d0, z1], 6, 5]]) I.quad([...p, 0], [...O[u], 0], [...O[v], 0], [...p, 0]); // the wall in the corners that are cut
    for (const [layer, tone, n, m] of [[LAYER.BRUSHED, '#2b2927', 0, 0.066], [LAYER.BRUSHED, '#8f7c6e', 0.066, 0.092], [LAYER.GLOW, '#ffe9cf', 0.092, 0.106], [LAYER.GLOW, '#f0a474', 0.106, 0.16], [LAYER.GLOW, '#ffc08e', 0.16, n1]]) { I.use(layer, tone); collar(O, -n, O, -m); }
    I.use(LAYER.GLOW, '#7a5139'); collar(O, -n1, G3[0], -n1); I.use(LAYER.GLOW, '#46362d'); collar(G3[0], -n1, G3[1], -n1); I.use(LAYER.BRUSHED, '#8c8f91'); fill(G3[1], -n1); // the light runs out over the metal at the back
    for (const q of panels) {
      const [p0, p1] = span(k, ...q), y0 = z0 + 0.22, y1 = z1 - 0.22, e = c.map((x) => x * 0.8), W1 = oct(p0, p1, y0, y1, e), W2 = inset(p0, p1, y0, y1, e, 0.05); I.use(LAYER.PLASTER, '#eef0ee'); collar(W1, -n1, W1, -n2); collar(W1, -n2, W2, -n2); collar(W2, -n2, W2, -n2 - 0.02); I.use(LAYER.GLOSS, '#dde6e6'); fill(W2, -n2 - 0.02);
      const n = q[1] - q[0] > 5 ? 6 : 5, x0 = p0 + 0.16, w1 = (p1 - p0 - 0.32) / n, long = 2.4, h0 = p0 + e[0] + 0.02, over = (x) => Math.max(0, e[1] * (1 - Math.min(x - p0, p1 - x) / e[0])), pin = (s0, s1, y2, y3, f) => printed.push([beside(a, b, s0, -n2 - 0.017), beside(a, b, s1, -n2 - 0.017), y2, y3, f]); pin(h0, h0 + long, y1 - 0.44, y1 - 0.09, sheet.head());
      for (let i = 0; i < n; i++) { const u0 = x0 + i * w1, u1 = u0 + w1, cut = Math.max(over(u0 + 0.05), over(u1 - 0.05)); pin(u0 + 0.025, u1 - 0.025, y0 + 0.1 + cut, Math.min(y1 - 0.1 - cut, u0 < h0 + long - 0.1 && u1 > h0 + 0.05 ? y1 - 0.5 : 9), sheet.page()); }
    }
    for (let s = d0 + 0.8; s < d1; s += 1.6) { const [x, y] = v.st(beside(a, b, s, 0.14)); R.spot(x, y, z1 - 0.1, 1, 0, -0.4, 1.1, 1).spot(x, y, z0 + 0.1, 1, 0, 0.3, 0.8, 1); }
  }
  { // plan of the storey, tubs with plants
    const k = piece('W', K.plan[0]), [t0, t1, z0, z1] = K.plan; card(printed, k, t0, t1, F0 + z0, F0 + z1, 0.0135, kit.storeys()); bar(k, I.use(LAYER.POWDER, '#d9dcdc'), t0 - 0.01, t1 + 0.01, F0 + z0 - 0.01, F0 + z1 + 0.01, 0, 0.01);
    K.planters.forEach((o, i) => tub(o, 31 + i * 17));
  }
  /** White tub with facets, square to the wall, and what grows in it. */
  function tub({ at: [s, t], foot, belly, rim, plants }, seed) {
    const four = ([w, l], h) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const [e, n] = Q(s + (x * w) / 2, t + (y * l) / 2); return [e, F0 + h(x), -n]; }), rings = [four(foot, () => 0), four(belly, (x) => (x < 0 ? belly[2] : belly[3])), four(rim, () => rim[2])], h = rim[2]; I.use(LAYER.PLASTER, '#eff1f0').at(0, 0, 1, 0, 0);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const a = rings[j][i], b = rings[j][(i + 1) % 4], c = rings[j + 1][i], d = rings[j + 1][(i + 1) % 4]; if ((i + j) % 2) { I.quad(b, a, c, b); I.quad(b, c, d, b); } else { I.quad(b, a, d, b); I.quad(a, c, d, a); } }
    const box4 = (d) => [[s - d[0] / 2, t - d[1] / 2], [s + d[0] / 2, t - d[1] / 2], [s + d[0] / 2, t + d[1] / 2], [s - d[0] / 2, t + d[1] / 2]].map((p) => Q(...p)); I.use(LAYER.STUCCO, '#4a3d33').cap(ccw(box4([rim[0] + 0.02, rim[1] + 0.02])), [], F0 + h - 0.03); plan.block(ccw(box4(belly)), 0, h + 0.4);
    plants.forEach(([sort, u, w], i) => plant(...Q(s + u, t + w), F0 + h - 0.02, sort, seed + i * 7));
  }
  /** Leaves on a dome, the upper ones stand, the lower ones hang: 0 small striped ones, 1 broad green ones, 2 red ones; 3 long blades that stand. */
  function plant(x, y, z, sort, seed) {
    const g = rnd(seed), tones = [['#6f9a4d', '#4f7d3c', '#93b56a'], ['#3b6b38', '#54853f', '#2e5a2f'], ['#9c3440', '#b8505a', '#6b2733'], ['#26402c', '#355738', '#1f3325']][sort], [n, long, wide, rad, up] = [[74, 0.13, 0.034, 0.15, 0.1], [62, 0.17, 0.07, 0.17, 0.22], [64, 0.13, 0.045, 0.12, 0.2], [44, 0.5, 0.015, 0.07, 0.02]][sort], V = (p, o, q = 0) => [p[0] + o[0] * q, p[2], -(p[1] + o[1] * q)];
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, f = i * 2.4 + 0.6 * g(), c = [Math.cos(f), Math.sin(f)], q = rad * Math.sqrt(1 - 0.85 * k * k) * (0.35 + 0.65 * g()), l = long * (0.7 + 0.6 * g()), rise = sort === 3 ? 2 + 3 * g() : 0.75 * k + 0.25 * g(), tall = sort === 3 ? l / Math.hypot(1, rise) : l, b = [x + c[0] * q, y + c[1] * q, z + up * k * (0.75 + 0.35 * g())], m = [b[0] + c[0] * tall * 0.5, b[1] + c[1] * tall * 0.5, b[2] + tall * rise * 0.6], e = [b[0] + c[0] * tall, b[1] + c[1] * tall, b[2] + tall * (rise * 1.1 - (sort === 3 ? 0 : 0.45))], o = [-c[1] * wide, c[0] * wide]; I.use(LAYER.FABRIC, tones[i % 3]).at(0, 0, 1, 0, 0); for (const r of [1, -1]) I.quad(V(b, o), V(m, o, -r), V(e, o), V(m, o, r));
    }
  }

  // ---------------------------------------------------------------- east wall: printed film, the showcase
  {
    const [t0, t1] = K.mural, k = piece('E', t0), S = K.showcase, [s0, s1] = S.t, [z0, z1] = S.z.map((z) => z + F0), y0 = F0 + 0.1, y1 = Z1 - 0.02, u = (t) => (t1 - t) / (t1 - t0), w = (z) => (z - y0) / (y1 - y0), film1 = (p, q, h0, h1) => { const [a, b] = sub(k, p, q, 0.006); return [a, b, h0, h1, [u(q), w(h0), u(p), w(h1)]]; };
    R.picture(cards([film1(t0, s0, y0, y1), film1(s0, s1, z1, y1), film1(s1, t1, y0, y1)]), canvasTexture(1024, 256, film));
    // the showcase, a recess: sides that shine, a back of pale metal; in the south a board with small cards, a lit post, before it the ends of the shelves
    const d = S.deep, i0 = s0 + 0.02, i1 = s1 - 0.02, h0 = z0 + 0.02, h1 = z1 - 0.02, glow = (tone = '#ffe6cb') => I.use(LAYER.GLOW, tone), put = (p, q, a, b, n0, n1, skip = 0) => bar(k, I, p, q, a, b, n0, n1, skip);
    I.use(LAYER.BRUSHED, '#8d8680'); for (const [p, q, a, b] of [[s0, i0, z0, z1], [i1, s1, z0, z1], [i0, i1, z0, h0], [i0, i1, h1, z1]]) put(p, q, a, b, -d, 0.012, BACK); lay(k, I.use(LAYER.BRUSHED, '#d6cdc2'), i0, i1, h0, h1, -d); plan.block([sub(k, s0, s1).slice(0, 2), 0.03], 0, z1);
    glow('#ffd2a6'); for (const [p, q, a, b] of [[i0, i0 + 0.012, h0, h1], [i1 - 0.012, i1, h0, h1], [i0, i1, h1 - 0.012, h1], [i0, i1, h0, h0 + 0.012]]) put(p, q, a, b, -d, -0.05, BACK); glow('#fff3e0'); for (const [p, q, a, b] of [[i0, i0 + 0.03, h0, h1], [i1 - 0.03, i1, h0, h1], [i0, i1, h1 - 0.03, h1], [i0, i1, h0, h0 + 0.03]]) put(p, q, a, b, -0.05, -0.02);
    const [b0, b1] = S.board, [l0, l1] = S.lamp, [e0, ...levels] = S.shelves; glow('#fff1dd'); put(l0, l1, h0, h1, -d, -d + 0.05, BACK); I.use(LAYER.BRUSHED, '#d8cfc4'); for (const t of [l0 - 0.035, l1]) put(t, t + 0.035, h0, h1, -d, -d + 0.08, BACK); I.use(LAYER.POWDER, '#e9ebea'); put(b0, b1, h0 + 0.05, h1 - 0.05, -d, -d + 0.03, BACK);
    const g = rnd(9); for (const [j, z] of levels.entries()) { const y = F0 + z; I.use(LAYER.GLOSS, '#e7ecea'); put(e0, i1, y - 0.014, y, -d + 0.02, -0.01); glow(); put(e0, i1, y - 0.022, y - 0.014, -0.045, -0.02); for (let t = e0 + 0.14; t < i1 - 0.2; t += 0.24 + 0.16 * g()) { I.use(g() < 0.5 ? LAYER.GLOSS : LAYER.BRUSHED, ['#f0f2f1', '#c9a86a', '#7f97b5', '#b9bfc2'][Math.floor(g() * 4)]); put(t, t + 0.06 + 0.07 * g(), y, y + 0.1 + (j < 2 ? 0.16 : 0.3) * g(), -0.15, -0.07, BOTTOM); } }
    card(printed, k, b0 + 0.02, b1 - 0.02, h0 + 0.07, h1 - 0.07, 0.033 - d, prints.add(330, 440, (c, x, y) => { const q = c.createLinearGradient(0, 0, 0, y); q.addColorStop(0, '#2b5fae'); q.addColorStop(1, '#234b92'); c.fillStyle = q; c.fillRect(0, 0, x, y); c.fillStyle = '#eef3f4'; const all = (f) => { for (let j = 0; j < 6; j++) for (let i = 0; i < 3; i++) if (j < 5 || i > 0) f(22 + i * 98, 68 + j * 39); }; all((p, q) => c.fillRect(p, q, 87, 31)); c.fillStyle = '#8fa0b3'; all((p, q) => { c.fillRect(p + 7, q + 6, 15, 18); c.fillRect(p + 28, q + 8, 50, 3.5); c.fillRect(p + 28, q + 16, 36, 3.5); }); c.fillStyle = '#bcd0ea'; c.fillRect(22, 28, 170, 11); }));
    for (const [t, p] of [[(e0 + i1) / 2, 2.6], [(b0 + b1) / 2, 2]]) for (const z of [0.9, 2.2]) { const [x, y] = v.st(beside(SIDE[k].a, SIDE[k].b, SIDE[k].d(t), 0.3)); R.spot(x, y, z, 1, 0, -0.2, p, 1); }
  }

  // ---------------------------------------------------------------- what hangs on the walls
  for (const [k, t] of K.signs) kit.exit(piece(k, t), t, F0 + 0.53); for (const t of K.bells) kit.bell(piece('W', t), t); for (const [p, q] of K.hydrants) kit.hidden(piece('W', p), p, q);
  for (const t of K.handles) bar(piece('W', t), I.use(LAYER.POWDER, '#eff1ef'), t - 0.02, t + 0.02, F0 + 1.24, F0 + 1.47, 0, 0.03); { const [t, z] = K.switch; kit.button(piece('E', t), t, F0 + z); const [u, y] = K.box; bar(piece('E', u), I.use(LAYER.POWDER, '#d5d8d7'), u - 0.12, u + 0.12, F0 + y, F0 + y + 0.13, 0, 0.12); }

  // ---------------------------------------------------------------- doors of the hall: the metal of the wall goes on into their recesses; the frame of the second one, in cream, at the back of it; its leaves stand open in the hall (highbay.js)
  for (const [t0, t1] of K.doors) { const [a, b, l] = sub(piece('E', (t0 + t1) / 2), t0, t1); for (const [p, q] of [[a, beside(a, b, 0, -D)], [beside(a, b, l, -D), b]]) { skirt(p, q); face(I.use(LAYER.STUCCO, SEAM), p, q).rect(0, D, F0 + K.joint - 0.002, F0 + K.joint + 0.002, 0.0036); } }
  {
    const [t0, t1, h] = K.doors[1], k = piece('E', t0), [a, b, l] = sub(k, t0, t1), z = F0 + h, low = F0 + 2.05, F = () => face(I.use(LAYER.POWDER, '#e2ddcf'), a, b);
    F().box(0, 0.045, F0, z, -D - 0.02, 0.07 - D, BACK | BOTTOM).box(l - 0.045, l, F0, z, -D - 0.02, 0.07 - D, BACK | BOTTOM).box(0.045, l - 0.045, low, z, -D - 0.02, 0.07 - D, BACK | LEFT | RIGHT);
  }

  // ---------------------------------------------------------------- ceiling: white, two lines of light that swing in and out, round lamps, grilles, cameras
  top.use(LAYER.PLASTER, '#eceded').cap(ring, [], Z1, { up: false });
  {
    const glow = (pts) => { band(top.use(LAYER.POWDER, '#d3d6d6'), pts, -0.073, 0.073, Z1 - 0.012, Z1); top.use(LAYER.GLOW, '#fffaf2').sweep(pts, [[-0.055, Z1 - 0.017], [0.055, Z1 - 0.017]]); for (let i = 1; i < pts.length; i++) { const [p, q] = [pts[i - 1], pts[i]], l = dist(p, q), n = Math.max(1, Math.round(l / 1.25)); for (let j = 0; j < n; j++) { const f = (j + 0.5) / n, [s, t] = v.st([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); R.spot(s, t, Z1 - 0.1, 0, 0, -1, (3.3 * l) / n, 1); } } };
    const cut = K.west[1][1], at = (m) => { const l = K.light.map(([t, y]) => [t, y * m]), i = l.findIndex((p) => p[0] > cut), f = (cut - l[i - 1][0]) / (l[i][0] - l[i - 1][0]), y = l[i - 1][1] + (l[i][1] - l[i - 1][1]) * f; return [[...l.slice(0, i), [cut - 0.12, y]], [[cut + 0.12, y], ...l.slice(i)]].map((q) => q.map((p) => mid(...p))); };
    const [w1, w2] = at(1), [e1, e2] = at(-1), bend = spline([[49.95, 18.95], [50.35, 19.95], [51.05, 20.75], [51.42, 21.5]].map((p) => A(...p)), { step: 0.2 }); glow([...bend, ...w1]); glow(w2); glow(e1); glow(e2);
    for (const t of K.lamps) { const [s, u] = v.st(mid(t, -0.44)); R.downlight(top, s, u, Z1, { r: 0.075, power: 9, tone: '#fff0d8', rim: '#eceeed' }); }
    for (const t of K.domes) { const p = mid(t, -0.42); top.use(LAYER.POWDER, '#e6e8e7').cyl(...p, Z1 - 0.05, Z1, 0.07, 0.07, 16, { top: false }).use(LAYER.GLOSS, '#121517').cyl(...p, Z1 - 0.1, Z1 - 0.05, 0.03, 0.058, 16, { top: false, bottom: true }); }
    for (let t = -27.5, i = 0; t < 5; t += 1.9, i++) { const p = mid(t, i % 2 ? -0.1 : -0.42); if (i % 2) top.use(LAYER.POWDER, '#e6e7e4').cyl(...p, Z1 - 0.04, Z1, 0.05, 0.06, 14, { top: false, bottom: true }); else top.use(LAYER.BRUSHED, '#b9b9b2').cyl(...p, Z1 - 0.055, Z1, 0.012, 0.018, 8, { top: false, bottom: true }); } // detectors, heads of the sprinklers
    { const [t0, t1] = K.grilles; for (const y of [-0.46, 0, 0.46]) { const q = [mid(t0, y - 0.2), mid(t1, y - 0.2), mid(t1, y + 0.2), mid(t0, y + 0.2)]; top.use(LAYER.POWDER, '#8b9092').cap(ccw(q), [], Z1 - 0.006, { up: false }); for (let i = 1; i < 9; i++) { const f = i / 9, t = t0 + (t1 - t0) * f, a = mid(t, y - 0.19), b = mid(t, y + 0.19); band(top.use(LAYER.POWDER, '#c2c6c6'), [a, b], -0.008, 0.008, Z1 - 0.014, Z1 - 0.006); } } }
    { const [s, u] = [51.35, 20.15], z = Z1 - 0.62; const a = A(s, u - 0.19), b = A(s, u + 0.19); band(I.use(LAYER.POWDER, '#8c918f'), [a, b], -0.014, 0.014, z, z + 0.17); const e = 0.018; shining.push([beside(a, b, 0.015, e), beside(a, b, 0.365, e), z + 0.012, z + 0.158, kit.EXIT[1]], [beside(b, a, 0.015, e), beside(b, a, 0.365, e), z + 0.012, z + 0.158, kit.EXIT[0]]); for (const d of [0.06, 0.32]) { const p = beside(a, b, d); top.use(LAYER.BRUSHED, '#c5c8c8').tube([[...p, z + 0.17], [...p, Z1]], 0.006, 5, { caps: false }); } } // the way out, before W1's portal
  }

  // ---------------------------------------------------------------- light, views
  R.picture(cards(printed), prints.texture, { cut: true }); R.screen(cards(shining), lights.texture, 1.9);
  const view = (r, p, q, reach, only) => { const a = r.w.st(p), b = r.w.st(q); r.seen(a[0], a[1], b[0] - a[0], b[1] - a[1], reach, only); }, m1 = (B.hall[0] + B.hall[1]) / 2, m2 = (K.doors[1][0] + K.doors[1][1]) / 2, g2 = (G.t[0] + G.t[1]) / 2, sH = HALL_WEST;
  R.beyond(A(49.53, B.hall[1] + 0.05), A(49.53, B.hall[0] - 0.05), F0, B.hall[2], '#c5cfd1', 0.9).beyond(Q(sH, K.doors[1][1] + 0.05), Q(sH, K.doors[1][0] - 0.05), F0, F0 + K.doors[1][2], '#c5cfd1', 0.9);
  R.beyond(A(G.s[0] + 0.03, G.t[0]), A(G.s[0] + 0.03, G.t[1]), F0, G.soffit, '#d8d2c8', 0.8).beyond(Q(LABS.portal.s[0] + 0.03, pS), Q(LABS.portal.s[0] + 0.03, pN), F0, F0 + LABS.portal.soffit, '#d8d2c8', 0.8).beyond(Q(49.25, 7.58), Q(n0, 7.58), F0, Z1, '#d6d5d0', 0.9);
  view(R, A(49.5, m1), A(48.5, m1), 60, 'highbay'); view(R, Q(sH, m2), Q(sH - 1, m2), 45, 'highbay'); view(hall, A(49.5, m1), A(50.5, m1), 14, 'westway'); view(hall, Q(sH, m2), Q(sH + 1, m2), 14, 'westway');
  view(R, A(G.s[0], g2), A(G.s[0] + 1, g2), 82, 'corridor'); view(cor, A(G.s[0], g2), A(G.s[0] - 1, g2), 46, 'highbay'); view(cor, A(G.s[0], g2), A(G.s[0] - 1, g2), 16, 'westway');
  view(R, Q(48.3, 7.55), Q(48.3, 8.55), 26, 'foyer'); view(foyer, Q(48.3, 7.55), Q(48.3, 6.55), 48, 'westway');
  R.finish({ box: [44.2, 53.4, -36, 7.9], floor: -0.3, top: 3.75, slab: 3.58, seed: [48.4, -10, 1.5], rings: [ring, ...steps], glow: 2.5, high: 6, dayLift: [9, 0.8] });
}
/** West face of the hall at its second door, in the frame of W2. */
const HALL_WEST = 47.07;

/** Printed film of the east wall, from the lounge to the south: mauve under the ceiling with rays of pale rose, below it green like slate, in the south dark blue, faint white waves. */
function film(g, x, y) {
  const mix = (a, b, f) => `rgb(${a.map((c, i) => Math.round(c + (b[i] - c) * f)).join(',')})`, NORTH = [[126, 116, 121], [108, 104, 110], [76, 96, 99]], SOUTH = [[122, 112, 130], [76, 84, 108], [55, 68, 97]];
  for (let i = 0; i < x; i += 4) { const f = i / x, q = g.createLinearGradient(0, 0, 0, y); NORTH.forEach((c, j) => q.addColorStop([0.04, 0.45, 0.8][j], mix(c, SOUTH[j], Math.min(1, f * 1.5)))); g.fillStyle = q; g.fillRect(i, 0, 5, y); }
  const r = rnd(23); for (let i = 0; i < 20; i++) { const a = r() * x * 1.1 - 60, w = 26 + 60 * r(), l = y * (0.35 + 0.35 * r()), q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, `rgba(205,170,178,${(0.1 + 0.16 * r()).toFixed(3)})`); q.addColorStop(1, 'rgba(205,170,178,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(a, 0); g.lineTo(a + w, 0); g.lineTo(a + w - l * 1.1, l); g.lineTo(a - l * 1.1, l); g.fill(); }
  g.lineWidth = 1; for (let i = 0; i < 16; i++) { g.strokeStyle = `rgba(190,205,212,${(0.05 + 0.1 * r()).toFixed(3)})`; let u = r() * x, v = y * (0.68 + 0.26 * r()); g.beginPath(); g.moveTo(u, v); for (let j = 0; j < 14; j++) { u += 8 + 10 * r(); v += (r() - 0.5) * 9; g.lineTo(u, v); } g.stroke(); }
}

/** Posters for the displays without a word on them: a heading like a ribbon, coloured sheets with pictures, figures and lines. */
function poster(prints, kit) {
  const r = rnd(77), heads = [], pages = [], K = [['#dbeee3', '#3f8f86'], ['#d2d2ea', '#4c4f9c'], ['#f3e4ad', '#2f5fae'], ['#24458c', '#e8eef5'], ['#cde2f0', '#2a7ea8']]; let h = 0, p = 0;
  for (let i = 0; i < 10; i++) pages.push(prints.add(160, 300, (g, x, y) => {
    const k = i % 5, [ground, tone] = K[k], text = (y0, n, x0 = 12, x1 = x - 12) => { g.fillStyle = k === 3 ? 'rgba(232,238,245,0.7)' : 'rgba(70,84,104,0.62)'; for (let j = 0; j < n; j++) g.fillRect(x0, y0 + j * 9, (x1 - x0) * (j % 5 === 4 ? 0.45 : 0.86 + 0.14 * r()), 3.4); };
    g.clearRect(0, 0, x, y); g.fillStyle = ground; g.beginPath(); g.moveTo(i % 2 ? 22 : 0, 0); g.lineTo(x - (i % 3 ? 26 : 0), 0); g.lineTo(x, i % 3 ? 26 : 0); g.lineTo(x, y); g.lineTo(i % 4 ? 0 : 24, y); g.lineTo(0, y - (i % 4 ? 0 : 24)); g.lineTo(0, i % 2 ? 22 : 0); g.fill(); g.fillStyle = tone; g.fillRect(26, 12, x - 66, 13);
    const picture = (u, v, w, d, seed) => { const q = rnd(seed), f = g.createLinearGradient(u, v, u + w, v + d); f.addColorStop(0, '#1d3f7d'); f.addColorStop(1, '#69b3d6'); g.fillStyle = f; g.fillRect(u, v, w, d); for (let j = 0; j < 7; j++) { g.fillStyle = `rgba(${[200, 235, 250].map((c) => Math.round(c * (0.6 + 0.4 * q())))},${(0.25 + 0.5 * q()).toFixed(2)})`; const a = d * (0.2 + 0.6 * q()); g.fillRect(u + (w * j) / 7 + 2, v + d - a, w / 9, a); } };
    if (k === 0) { text(40, 14); picture(12, 172, x - 24, 50, 5 + i); text(232, 6); }
    else if (k === 1) { for (let j = 0; j < 4; j++) for (let e = 0; e < 3; e++) { g.fillStyle = ['#8d9cc0', '#aab4cf', '#6f7fae', '#f0f1f6'][Math.floor(r() * 4)]; g.fillRect(12 + e * 46, 40 + j * 46, 42, 32); g.fillStyle = 'rgba(70,84,104,0.6)'; g.fillRect(14 + e * 46, 75 + j * 46, 32, 3); } text(232, 6); }
    else if (k === 2) { picture(10, 36, x - 20, 130, 9 + i); text(178, 11); }
    else if (k === 3) { g.fillStyle = '#eaf0f6'; for (let j = 0; j < 7; j++) { const a = (j * Math.PI) / 3 + 0.52, d = j ? 45 : 0; g.beginPath(); for (let e = 0; e < 6; e++) g.lineTo(x / 2 + Math.cos(a) * d + 22 * Math.cos((e * Math.PI) / 3), 118 + Math.sin(a) * d + 22 * Math.sin((e * Math.PI) / 3)); g.fill(); } g.fillStyle = '#5f7fb8'; for (let j = 0; j < 7; j++) { const a = (j * Math.PI) / 3 + 0.52, d = j ? 45 : 0; g.fillRect(x / 2 + Math.cos(a) * d - 13, 118 + Math.sin(a) * d - 2, 26, 4); } text(206, 9); }
    else { text(38, 6); g.fillStyle = '#f4f7f9'; g.fillRect(12, 100, x - 24, 84); g.strokeStyle = tone; g.lineWidth = 3; for (let e = 0; e < 2; e++) { g.beginPath(); for (let j = 0; j < 9; j++) g.lineTo(20 + j * 15, 172 - 14 * e - (5 + 3 * e) * j * (0.6 + 0.6 * r())); g.stroke(); g.strokeStyle = '#d98a3d'; } picture(12, 196, x - 24, 44, 21 + i); text(250, 5); }
  }));
  kit.storeys(); // finds its place beside the sheets
  for (const [c0, c1] of [['#4b4a92', '#3aa9b2'], ['#2f8f9c', '#4e5aa6']]) heads.push(prints.add(720, 116, (g, x, y) => { const f = g.createLinearGradient(0, 0, x, 0); f.addColorStop(0, c0); f.addColorStop(1, c1); g.clearRect(0, 0, x, y); g.fillStyle = f; g.beginPath(); g.moveTo(30, 0); g.lineTo(x - 40, 0); g.lineTo(x, y * 0.45); g.lineTo(x - 36, y); g.lineTo(0, y); g.lineTo(0, 34); g.fill(); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(46, 30, x - 170, 17); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(46, 68, x - 260, 8); g.fillRect(46, 84, x - 330, 8); }));
  return { head: () => heads[h++ % heads.length], page: () => pages[p++ % pages.length] };
}
