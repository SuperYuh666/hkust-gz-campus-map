// Corridor on the ground floor of W2, from the lifts past the north door of the High Bay, and the lounge at its end: ribbed glazed tiles, the
// door of the hall with its name on a board beside it and opposite it one to the court, the glass wall between hall and lounge, a wide screen under bows
// of warm light, a front of sliding panes that looks out under the podium into the court between W2 and W3. One can walk out through two doors. Plan: data/highbay-plan.js.
import { Mesher } from '../build/mesher.js';
import { Face, ROOM, fins } from '../build/facade.js';
import { Interior, LAYER, BACK, LEFT, RIGHT, TOP, BOTTOM, band, beside, cards, curtain, door, face, glassLeaf, hydrant, leaf, rnd } from '../build/indoor.js';
import { Sheet, canvasTexture, exitSign, line } from '../build/pictures.js';
import { spline } from '../build/shape.js';
import { PANEL } from '../build/panels.js';
import { FOYER as K } from '../data/highbay-plan.js';

const KEY = 'W2';
const TILE = '#e6e3db', WHITE = '#ecebe7', PALE = '#8c8988', STONE = '#525250', DARK = `rgb(${PANEL.slabs.map((c) => Math.round(c * 0.72)).join(',')})`, INK = '#1b1e20', STEEL = '#eceae6', ALU = '#c9cdce', NAVY = '#24406f', METAL = '#9ba4a9', CREAM = '#dbd9d1';

/** Picture on the wide screen: a court between white houses in a curve, a round square with a red mark in a ring of water, trees. */
function court(g, w, h) {
  const r = rnd(61), cx = w * 0.5, f = g.createLinearGradient(0, 0, 0, h * 0.5); f.addColorStop(0, '#6f9fdc'); f.addColorStop(1, '#dfe9f4'); g.fillStyle = f; g.fillRect(0, 0, w, h); g.fillStyle = '#5c8a52'; g.fillRect(0, h * 0.42, w, h);
  const roof = (u) => h * (0.19 - 0.15 * u * u), foot = (u) => h * (0.47 + 0.2 * u * u), N = 7, S = 58; // both edges of the houses bend towards the viewer at the sides
  for (let i = 0; i < S; i++) { const u0 = (i / S) * 2 - 1, u1 = ((i + 1) / S) * 2 - 1, x0 = cx + u0 * cx, x1 = cx + u1 * cx; if (Math.abs(u0 + u1) < 0.17) continue;
    g.fillStyle = Math.floor(i / 5) % 2 ? '#eceff4' : '#dfe4ec'; g.beginPath(); g.moveTo(x0, roof(u0)); g.lineTo(x1 + 1, roof(u1)); g.lineTo(x1 + 1, foot(u1)); g.lineTo(x0, foot(u0)); g.fill(); if (i % 5 === 4) continue;
    for (let j = 0; j < N; j++) { const y = (u, k) => roof(u) + (foot(u) - roof(u)) * k, a = (j + 0.32) / N, b = (j + 0.86) / N; g.fillStyle = ['#41597c', '#34496a', '#5a769b', '#6c86a6'][Math.floor(r() * 4)]; g.beginPath(); g.moveTo(x0 + 2, y(u0, a)); g.lineTo(x1 - 2, y(u1, a)); g.lineTo(x1 - 2, y(u1, b)); g.lineTo(x0 + 2, y(u0, b)); g.fill(); } }
  const disc = (y, a, b, tone) => { g.fillStyle = tone; g.beginPath(); g.ellipse(cx, h * y, w * a, h * b, 0, 0, 7); g.fill(); }; disc(0.86, 0.4, 0.27, '#c9cbd0'); disc(0.86, 0.31, 0.2, '#1f3050'); disc(0.865, 0.25, 0.155, '#d5d6da'); disc(0.84, 0.045, 0.022, '#2a2c33');
  g.strokeStyle = 'rgba(120,126,136,0.5)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(cx, h * 0.865, w * 0.028 * i, h * 0.0174 * i, 0, 0, 7); g.stroke(); }
  for (let i = 0; i < 230; i++) { const a = Math.PI * (1.02 + 0.96 * r()), k = 1 + 0.32 * r(), x = cx + Math.cos(a) * w * 0.4 * k, y = h * 0.82 + Math.sin(a) * h * 0.25 * k, q = 9 + 15 * r(); if (Math.abs(x - cx) < 34) continue; g.fillStyle = ['#2f6b35', '#3f8042', '#2a5a2f', '#569150', '#b8402f'][Math.floor(r() * (y > h * 0.72 ? 5 : 4))]; g.beginPath(); g.ellipse(x, y, q, q * 0.8, 0, 0, 7); g.fill(); }
  g.fillStyle = '#d32a20'; g.beginPath(); g.moveTo(cx - 20, h * 0.84); g.quadraticCurveTo(cx - 8, h * 0.74, cx + 3, h * 0.62); g.quadraticCurveTo(cx + 8, h * 0.76, cx + 22, h * 0.845); g.quadraticCurveTo(cx, h * 0.82, cx - 20, h * 0.84); g.fill();
}

export function buildFoyer(C) {
  const v = C.wings?.W2, hall = C.rooms?.find((r) => r.name === 'highbay'); if (!v || !hall) return;
  const R = new Interior(C, KEY, 'foyer', v), { I, top, T, plan } = R, { floor: F0, ceiling: Z1, front: G, glass: [g0, g1, bays, sill, gh] } = K, Q = (s, t) => v.pt(s, t), on = (l) => l.map((p) => Q(p[0], p[1])), rect = (s0, s1, t0, t1) => on([[s0, t0], [s1, t0], [s1, t1], [s0, t1]]);
  const at = (M) => M.at(v.x0, v.y0, v.ux, v.uy, 0), box = (M, s0, s1, t0, t1, z0, z1, skip = 0) => at(M).box(s0, s1, z0, z1, t0, t1, skip), dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ring = on(K.ring), [[W, tS], , [r0, rT], [r1], , [E1], [, tD], , , [c0, tN], [, tC]] = K.ring;

  // everything printed shares one picture, everything that shines another
  const prints = new Sheet(1024, 1024), lights = new Sheet(512, 256, '#000000'), printed = [], shining = [];
  const EXIT = [false, true].map((turn) => lights.add(170, 78, (g, x, y) => exitSign(g, x, y, turn)));
  const FLOOR1 = [1, -1].map((m) => lights.add(170, 78, (g, x, y) => { // the way out on this floor, with an arrow to one side
    g.fillStyle = '#5b4a33'; g.fillRect(0, 0, x, y); const u = (q) => (m > 0 ? q : x - q); line(g, '1F', u(52), y / 2, 50, '#4dffa0', { align: 'center', weight: 800 }); g.fillStyle = '#4dffa0'; g.fillRect(Math.min(u(90), u(132)), y / 2 - 6, 42, 12); g.beginPath(); g.moveTo(u(124), y / 2 - 23); g.lineTo(u(154), y / 2); g.lineTo(u(124), y / 2 + 23); g.fill();
  }));
  const plate = (a, b, s0, s1, z0, z1, tone, layer = LAYER.POWDER, d = 0.02) => face(I.use(layer, tone), a, b).box(s0, s1, F0 + z0, F0 + z1, 0, d, BACK), pin = (list, a, b, s0, s1, z0, z1, off, field) => list.push([beside(a, b, s0, off), beside(a, b, s1, off), F0 + z0, F0 + z1, field]);
  const skirt = (a, b, tone = '#dcd9d1', h = 0.1) => band(I.use(LAYER.POWDER, tone), [a, b], 0, 0.013, F0, F0 + h);
  const wall = (a, b, layer, tone, o, deep) => { R.wall(I.use(layer, tone), a, b, F0, Z1, o, deep); return I; };

  // ---------------------------------------------------------------- floor: poured in the corridor, polished granite in the lounge, dark honed stone from the mouth of the corridor past the hall to the glass door
  const J = K.band, [pw0, pw1] = G.pier; I.use(LAYER.EPOXY, PALE).cap(on([[W, tS], [r0, tS], [r0, rT], [r1, rT], [r1, tS], [K.strip, tS], [K.strip, tC], [W, tC]]), [], F0);
  I.use(LAYER.GLOSS, STONE).cap(on([[K.strip, tS], [J, tS], [J, tN], [c0, tN], [c0, tC], [K.strip, tC]]), [], F0).use(LAYER.GLOSS, DARK).cap(on([[J, tS], [E1, tS], [E1, tD], [pw1, tD], [pw1, tN], [J, tN]]), [], F0);
  box(I.use(LAYER.POWDER, '#5d5f5e'), K.strip - 0.01, K.strip + 0.01, tS, tC, F0, F0 + 0.004, BOTTOM);
  { const [u, w, l, d] = K.slabs, h = 0.0017, z = F0 + 0.0036, line = (s0, s1, t0, t1) => { if (s1 > s0 && t1 > t0) I.quad([s0, z, t1], [s1, z, t1], [s1, z, t0], [s0, z, t0]); }; at(I.use(LAYER.STUCCO, '#3b3c3b'));
    for (let j = Math.floor((tS - w) / d); w + j * d < tN; j++) { const t0 = Math.max(tS, w + j * d), t1 = Math.min(tN, w + (j + 1) * d), from = t0 < tC - 0.01 ? K.strip : c0; if (t0 > tS) line(from, E1, t0 - h, t0 + h); for (let i = Math.ceil((from + 0.1 - u) / l - 1); ; i++) { const s = u + (i + (j & 1) / 2) * l; if (s > J - 0.1) break; if (s > from + 0.1) line(s - h, s + h, t0, t1); } }
    line(J - h, J + h, tS, tN); }
  for (const [s, t, r] of [[33.45, 8.7, 0.075], [33.85, 8.42, 0.055]]) I.use(LAYER.BRUSHED, '#b3b1ab').cyl(...Q(s, t), F0, F0 + 0.004, r, r, 18); // outlets
  plan.floor(ring, F0);

  // ---------------------------------------------------------------- south wall: tiles, the recess of the lavatories, the door of the hall and its name
  {
    const a = Q(W, tS), b = Q(r0, tS), c = Q(r0, rT), d = Q(r1, rT), e = Q(r1, tS), f = Q(K.post[0], tS), [d0, d1, dz] = K.door, [w0, w1, wz] = K.wc.door, l = d0 - r1;
    for (const [p, q] of [[a, b], [b, c], [c, d]]) { wall(p, q, LAYER.GLAZED, TILE); skirt(p, q); }
    wall(d, e, LAYER.GLAZED, TILE, [[w0 - rT, w1 - rT, F0, F0 + wz]], 0.08); door(I, d, e, w0 - rT, w1 - rT, F0, wz, { tone: '#c9956a', layer: LAYER.VENEER, back: 0.05, frame: '#dedbd2' }); plan.block([[beside(d, e, w0 - rT), beside(d, e, w1 - rT)], 0.08], 0, wz); skirt(beside(d, e, w1 - rT), e);
    { const s = K.wc.sign - rT; plate(d, e, s - 0.075, s + 0.075, 1.78, 2.06, NAVY, LAYER.POWDER, 0.012); pin(printed, d, e, s - 0.07, s + 0.07, 1.79, 2.05, 0.0165, prints.add(140, 260, (g, x, y) => { g.clearRect(0, 0, x, y); g.fillStyle = '#f2f4f4'; g.beginPath(); g.arc(x / 2, 42, 21, 0, 7); g.fill(); g.beginPath(); g.moveTo(x / 2 - 17, 70); g.lineTo(x / 2 + 17, 70); g.lineTo(x / 2 + 40, 168); g.lineTo(x / 2 - 40, 168); g.fill(); for (const m of [-1, 1]) { g.fillRect(x / 2 + m * 14 - 8, 166, 16, 70); g.save(); g.translate(x / 2 + m * 21, 74); g.rotate(-m * 0.36); g.fillRect(-6, 0, 12, 78); g.restore(); } })); }
    wall(e, f, LAYER.GLAZED, TILE, [[l, l + d1 - d0, F0, F0 + dz]], 0.1); skirt(e, beside(e, f, l));
    pin(shining, e, f, 0.5, 0.83, 0.27, 0.42, 0.0165, EXIT[1]); plate(e, f, 0.485, 0.845, 0.26, 0.43, '#a9adaa', LAYER.POWDER, 0.012); face(I.use(LAYER.POWDER, '#f1f0ec'), e, f).box(0.98, 1.05, F0 + 1.42, F0 + 1.49, 0, 0.045, BACK);

    // frame, sill and the two white leaves, which open into the corridor: a narrow pane, a plate of steel at the foot, levers
    face(I.use(LAYER.POWDER, '#dddcd6'), e, f).box(l, l + 0.05, F0, F0 + dz, -0.1, 0.018, BACK | BOTTOM).box(l + d1 - d0 - 0.05, l + d1 - d0, F0, F0 + dz, -0.1, 0.018, BACK | BOTTOM).box(l, l + d1 - d0, F0 + dz - 0.05, F0 + dz, -0.1, 0.019, BACK);
    I.use(LAYER.EPOXY, PALE).cap(rect(d0, d1, tS - 0.1, tS), [], F0); box(I.use(LAYER.BRUSHED, '#a9aca9'), d0, d1, tS - 0.12, tS - 0.08, F0, F0 + 0.005, BOTTOM); plan.floor(rect(d0, d1, tS - 0.3, tS + 0.05), F0);
    const wide = (d1 - d0) / 2 - 0.06;
    K.leaves.forEach((deg, i) => { // hinged at the outer edges of the opening; `deg` from shut
      const m = i ? -1 : 1, k = (deg * Math.PI) / 180, h = [(i ? d1 : d0) + m * 0.055, tS + 0.03], p = Q(...h), q = Q(h[0] + m * Math.cos(k) * wide, h[1] + Math.sin(k) * wide); leaf(I, T, p, q, F0, F0 + dz - 0.06);
      plan.block([[p, q], 0.03], 0, dz);
    });
    R.beyond(Q(d0, tS - 0.1), Q(d1, tS - 0.1), F0, F0 + dz, '#d3d8d8', 0.9);

    // post of steel, sheet of aluminium, and on it the board with the name of the hall, lit from behind
    const [p0, p1] = K.post, [s0, s1] = K.sheet, [b0, b1, bz0, bz1] = K.board, A = Q(p0, tS), B = Q(g0, tS), k = (s) => s - p0; plan.block([[A, B], 0.06], 0, Z1);
    face(I.use(LAYER.POWDER, '#a4a5a3'), A, B).box(0, p1 - p0, F0, Z1, 0, 0.07, BACK | BOTTOM | TOP).use(LAYER.BRUSHED, ALU).box(k(s0), k(s1), F0 + 0.16, Z1, 0, 0.03, BACK | BOTTOM | TOP).use(LAYER.POWDER, '#34383a').box(k(s0), k(s1), F0, F0 + 0.16, 0, 0.025, BACK | BOTTOM);
    face(I.use(LAYER.GLOW, '#ffdf9e'), A, B).box(k(b0) + 0.05, k(b1) - 0.05, F0 + bz0 - 0.014, F0 + bz1 + 0.014, 0.045, 0.06, BACK).use(LAYER.POWDER, '#7f858c').box(k(b0), k(b1), F0 + bz0, F0 + bz1, 0.06, 0.1, BACK);
    const n = 310, name = prints.add(n, Math.round((n * (bz1 - bz0)) / (b1 - b0)), (g, x, y) => { g.clearRect(0, 0, x, y); const bold = (f, e) => { for (const [u, w] of [[-e, 0], [e, 0], [0, -e], [0, e]]) { g.save(); g.translate(u, w); f(); g.restore(); } }; bold(() => [...'嗨呗天地'].forEach((c, i) => line(g, c, x * 0.43, y * (0.2 + i * 0.19), 138, '#101214', { align: 'center', weight: 900 })), 3.5); g.translate(x * 0.79, y * 0.575); g.rotate(Math.PI / 2); bold(() => line(g, 'HIGHBAY', 0, 0, 58, '#101214', { weight: 900, wide: y * 0.29 }), 2.5); });
    pin(printed, A, B, k(b0), k(b1), bz0, bz1, 0.1045, name); for (const z of [F0 + bz0 - 0.03, F0 + bz1 + 0.03]) { R.spot((b0 + b1) / 2, tS + 0.12, z, 0, -0.35, z > 1 ? 1 : -1, 2.2, 1); }
  }

  // ---------------------------------------------------------------- glass wall towards the hall between deep white fins, a pier, the end wall with its screen
  {
    const a = Q(g0, tS), b = Q(E1, tS), L = E1 - g0, l = g1 - g0, z0 = F0 + sill, z1 = F0 + gh, D = 0.13, [p0, p1] = K.pier.map((s) => s - g0), [u0, u1] = K.way.map((s) => s - g0); wall(a, beside(a, b, u0), LAYER.PLASTER, WHITE, [[0, l, z0, z1]], D); // beside the pier the way into the corridor past the hall (westway.js) stands open
    I.use(LAYER.POWDER, '#e9eae7'); face(I, a, b); for (let i = 0; i <= bays; i++) { const s = (l * i) / bays; I.box(Math.max(0, s - 0.04), Math.min(l, s + 0.04), z0, z1, -D, 0.02, BACK | TOP | BOTTOM); } I.use(LAYER.STUCCO, '#4b5355'); for (let i = 1; i <= bays; i++) I.rect((l * i) / bays - 0.075, (l * i) / bays - 0.04, z0, z1, -D + 0.012);
    face(I.use(LAYER.POWDER, '#eff0ee'), a, b).box(0, l, z0 - 0.02, z0 + 0.003, -D, 0.03, BACK).box(l, p0, F0 + 0.1, Z1, 0, 0.012, BACK | TOP); face(I.use(LAYER.BRUSHED, METAL), a, b).box(p0, p1, F0, Z1, 0, 0.012, BACK | TOP | BOTTOM); I.use(LAYER.STUCCO, '#7d868b').rect(p0, p1, F0 + 1.24, F0 + 1.244, 0.0158); skirt(beside(a, b, l), beside(a, b, u0), INK); R.beyond(beside(a, b, u0, -0.03), beside(a, b, u1, -0.03), F0, Z1, '#cfcfca', 0.8); R.beyond(beside(a, b, 0, -D - 0.02), beside(a, b, l, -D - 0.02), z0, z1, '#d5dadb', 0.9);
    const c = b, d = Q(E1, tD), [s0, s1, q0, q1] = K.screen, k = (t) => t - tS; wall(c, d, LAYER.PLASTER, WHITE); skirt(c, Q(E1, tN), INK); face(I.use(LAYER.POWDER, '#7f8485'), c, d).box(k(tN) + 0.02, k(tD), F0, Z1, 0, 0.012, BACK | TOP | BOTTOM);
    face(I.use(LAYER.POWDER, '#0c0e10'), c, d).box(k(s0), k(s1), F0 + q0, F0 + q1, 0, 0.05, BACK); R.screen(curtain([{ pts: [beside(c, d, k(s0) + 0.02, 0.0545), beside(c, d, k(s1) - 0.02, 0.0545)], z0: F0 + q0 + 0.02, z1: F0 + q1 - 0.02 }]), canvasTexture(1024, 584, court), 1.15);
    plan.block([[c, d], 0.06], 0, Z1);
  }

  // ---------------------------------------------------------------- glass front towards the court: an automatic door of eight panes that slide behind one another under a beam, a pier of brushed metal, a glass double door that stands back
  {
    const a = Q(E1, tN), b = Q(c0, tN), k = (s) => E1 - s, F = (M) => face(M, a, b), steel = () => F(I.use(LAYER.POWDER, STEEL)), D = G.door, [d0, d1] = D.s, [gz0, gz1] = G.glass.map((z) => F0 + z), [b0, b1] = G.beam.map((z) => F0 + z), [r0, r1] = G.ribbon.map((z) => F0 + z), pane = (s0, s1, z0, z1, n) => { F(R.W.use(0, '#e6eeec')).rect(s0, s1, z0, z1, n); F(R.day).rect(s0, s1, z0, z1, n); };
    sashes((u, w, n) => { const s0 = k(w), s1 = k(u), y = 0.055, e = 0.0225, f = F0 + G.foot, h = F0 + G.head;
      steel().box(s0, s0 + y, f, h, -n - e, -n + e, BOTTOM).box(s1 - y, s1, f, h, -n - e, -n + e, BOTTOM).box(s0 + y, s1 - y, f, gz0, -n - e, -n + e, LEFT | RIGHT).box(s0 + y, s1 - y, gz1, h, -n - e, -n + e, LEFT | RIGHT);
      pane(s0 + y, s1 - y, gz0, gz1, -n); F(I.use(LAYER.PLASTER, NAVY)).box(s0 + y, s1 - y, r0, r1, -n - 0.006, -n + 0.006, LEFT | RIGHT | TOP | BOTTOM); });
    const far = G.panes.reduce((p, q) => p + q), [e0, e1] = [G.mid - far, G.mid + far], back = -0.24; plan.block([[Q(c0, tN), Q(pw1, tN)], 0.05], 0, Z1).block(rect(pw0, pw1, tN - G.pier[2], tD), 0, Z1);
    F(I.use(LAYER.BRUSHED, '#a7abaa')).box(k(e1), k(e0), F0 - 0.02, F0 + 0.005, back, 0.05, BOTTOM | BACK); F(I.use(LAYER.STUCCO, '#4a4e50')); for (let i = 0; i < G.panes.length; i++) I.box(k(e1), k(e0), F0 + 0.005, F0 + 0.009, -(i + 0.5) * G.track - 0.004, -(i + 0.5) * G.track + 0.004, BOTTOM | LEFT | RIGHT); // rails in the floor
    steel().box(k(pw0), k(e1) + 0.02, F0, b0, back, 0, BACK | TOP | BOTTOM).box(k(pw0), k(pw0) + 0.045, F0, b0, 0, 0.05, BACK | TOP | BOTTOM | LEFT).box(k(e0) - 0.02, k(c0), F0, b0, back, 0, BACK | TOP | BOTTOM).box(k(pw0), k(c0), b0, b1, back, 0.04, BACK | LEFT | RIGHT);
    F(I.use(LAYER.STUCCO, '#5f6668')).box(k(e1), k(e0), F0 + G.head - 0.004, b0 + 0.01, back, 0.02, BACK | TOP | LEFT | RIGHT); skirt(beside(a, b, k(e0) - 0.02), b, INK);
    F(I.use(LAYER.GLOSS, '#3f4855')).rect(k(pw0), k(c0), b1, Z1 + 0.09, -0.085); steel(); for (const s of [pw0 - 0.05, ...G.ribs, c0 + 0.05]) I.box(k(s) - 0.05, k(s) + 0.05, b1, Z1, -0.085, 0.02, BACK | TOP | BOTTOM); // dark panes between white ribs
    F(I.use(LAYER.POWDER, '#3a3f42')).box(k(G.mid) - 0.05, k(G.mid) + 0.05, b0 + 0.1, b0 + 0.165, 0.04, 0.1, BACK).use(LAYER.GLOSS, '#15181a').rect(k(G.mid) - 0.035, k(G.mid) + 0.035, b0 + 0.108, b0 + 0.14, 0.1036); // eye of the drive
    { const [s, z] = G.switch, n = G.pier[2], x = k(s); F(I.use(LAYER.BRUSHED, METAL)).box(k(pw1), k(pw0), F0 + 0.1, Z1, back, n, BACK | TOP | BOTTOM).use(LAYER.STUCCO, INK).box(k(pw1), k(pw0), F0, F0 + 0.1, back, n + 0.003, BACK | TOP | BOTTOM).use(LAYER.STUCCO, '#7d868b').rect(k(pw1), k(pw0), F0 + G.pier[3], F0 + G.pier[3] + 0.004, n + 0.0036).use(LAYER.POWDER, '#eceeec').box(x - 0.043, x + 0.043, F0 + z - 0.043, F0 + z + 0.043, n, n + 0.01, BACK); }

    // the double door behind the line of the front: one leaf shut, the other stands open to the outside; two drives over them with the sign of the way out between, a pane up to the ceiling, white posts
    const n = -D.back, m = (d0 + d1) / 2, [q0, q1] = D.drives.map((z) => F0 + z), h = F0 + D.head, o = { tone: STEEL, w: 0.07, foot: 0.17, pull: 1, grip: [0.55, 1.84], ribbon: r0, stripe: NAVY }; glassLeaf(I, R.W, beside(a, b, k(d1) + 0.004, n), beside(a, b, k(m) - 0.003, n), F0 + 0.012, h - 0.008, o); F(R.day).rect(k(d1) + 0.07, k(m) - 0.07, F0 + 0.18, h - 0.08, n);
    steel().box(k(d0), k(pw1), F0, Z1, n - 0.05, n + 0.05, BACK | TOP | BOTTOM).box(k(D.post), k(d1), F0, Z1, n - 0.05, n + 0.05, BACK | TOP | BOTTOM).box(k(d1), k(d0), h, q1 + 0.01, n - 0.05, n + 0.05, BACK | LEFT | RIGHT).box(k(d1), k(D.lite), q1 + 0.01, Z1, n - 0.05, n + 0.03, BACK | LEFT | TOP | BOTTOM).box(k(D.lite), k(d0), Z1 - 0.06, Z1, n - 0.05, n + 0.03, BACK | LEFT | RIGHT | TOP);
    pane(k(D.lite), k(d0), q1 + 0.01, Z1 - 0.06, n); steel().box(k(d1) - 0.04, k(m) - 0.13, q0, q1, n + 0.05, n + 0.14, BACK).box(k(m) + 0.13, k(d0) - 0.005, q0, q1, n + 0.05, n + 0.14, BACK); plate(a, b, k(m) - 0.12, k(m) + 0.12, D.drives[0] - 0.005, D.drives[1] + 0.005, '#a9adaa', LAYER.POWDER, n + 0.12); pin(shining, a, b, k(m) - 0.112, k(m) + 0.112, D.drives[0] + 0.003, D.drives[1] - 0.003, n + 0.1245, EXIT[0]);
    F(I.use(LAYER.POWDER, '#6c7173')).rect(0, k(D.post), F0, Z1, n); F(I.use(LAYER.BRUSHED, '#a9aca9')).box(k(d1), k(d0), F0, F0 + 0.005, n - 0.08, n + 0.1, BOTTOM);
    plan.block([[Q(m, tD), Q(E1, tD)], 0.03], 0, Z1); R.gap(beside(a, b, k(m), n), beside(a, b, k(d0), n), F0 - 0.1, h); F(R.day).rect(k(m), k(d0), F0, h, n); // the open half shows the day as bright as the panes
    wall(b, Q(c0, tC), LAYER.PLASTER, WHITE); skirt(b, Q(c0, tC), INK);
  }

  // ---------------------------------------------------------------- north wall of the corridor, its double door to the court
  {
    const a = Q(c0, tC), b = Q(W, tC), k = (s) => c0 - s, N = K.north, [d0, d1, dz, D] = N.door, [m0, m1] = [k(d1), k(d0)], q = (x, n = 0) => beside(a, b, x, n), e = k(K.strip), f = 0.05, m = (m0 + m1) / 2, F = () => face(I, a, b); wall(a, b, LAYER.GLAZED, TILE, [[m0, m1, F0, F0 + dz]], D); skirt(q(e), q(m0)); skirt(q(m1), b);
    face(I.use(LAYER.POWDER, '#8b9295'), a, b).box(-0.018, e, F0 + 0.12, Z1, -0.05, 0.018, BACK | TOP | BOTTOM).use(LAYER.STUCCO, INK).box(-0.018, e, F0, F0 + 0.12, -0.05, 0.018, BACK | TOP | BOTTOM); // metal round the corner
    I.use(LAYER.EPOXY, PALE).cap([q(m0), q(m1), q(m1, -D - 0.02), q(m0, -D - 0.02)], [], F0); I.use(LAYER.POWDER, '#cfccc4'); F().box(m0, m0 + f, F0, F0 + dz, -D - 0.02, -D + 0.06, BACK | TOP | BOTTOM).box(m1 - f, m1, F0, F0 + dz, -D - 0.02, -D + 0.06, BACK | TOP | BOTTOM).box(m0 + f, m1 - f, F0 + dz - f, F0 + dz, -D - 0.02, -D + 0.06, BACK | TOP | LEFT | RIGHT);
    leaf(I, T, q(m1 - f - 0.004, -D + 0.01), q(m + 0.002, -D + 0.01), F0, F0 + dz - f - 0.004, { tone: CREAM, pane: null, kick: 0, lever: 0 }); I.use(LAYER.BRUSHED, '#8d979c'); F().box(m + 0.05, m + 0.17, F0 + 1.09, F0 + 1.3, -D + 0.032, -D + 0.036, BACK).use(LAYER.BRUSHED, '#bcc0c0').box(m - 0.36, m + 0.3, F0 + dz - f - 0.07, F0 + dz - f - 0.008, -D + 0.032, -D + 0.08, BACK);
    plan.block([[q(m, -D), q(m1, -D)], 0.03], 0, dz).floor([q(m0, 0.05), q(m1, 0.05), q(m1, -D - 0.03), q(m0, -D - 0.03)], F0); R.gap(q(m0 + f, -D), q(m, -D), F0 - 0.1, F0 + dz - f); face(R.day, a, b).rect(m0 + f, m, F0, F0 + dz - f, -D);
    plate(a, b, m - 0.2, m + 0.2, 2.36, 2.54, '#a9adaa', LAYER.POWDER, 0.012); pin(shining, a, b, m - 0.185, m + 0.185, 2.37, 2.53, 0.0165, EXIT[1]);
    { const [s0, s1, z0, z1] = N.board; plate(a, b, k(s1) + 0.02, k(s0) - 0.02, z0 + 0.015, z1 - 0.015, '#d0cfba', LAYER.PLASTER, 0.022); for (const s of [s0, s1 - 0.022]) plate(a, b, k(s + 0.022), k(s), z0, z1, '#ebe7da', LAYER.POWDER, 0.04); } // a board between two rails
    { const [s0, s1, z0, z1] = N.sign; plate(a, b, k(s1), k(s0), z0, z1, '#1f7a4c', LAYER.POWDER, 0.004); I.use(LAYER.PLASTER, '#dfe9e2'); for (const [u0, u1, y0, y1] of [[0.12, 0.88, 0.88, 0.91], [0.12, 0.88, 0.78, 0.8], [0.2, 0.42, 0.3, 0.62], [0.5, 0.86, 0.5, 0.53], [0.5, 0.86, 0.4, 0.43], [0.12, 0.88, 0.12, 0.15]]) face(I, a, b).rect(k(s1) + (s1 - s0) * u0, k(s1) + (s1 - s0) * u1, F0 + z0 + (z1 - z0) * y0, F0 + z0 + (z1 - z0) * y1, 0.0082); }
    { const [s0, s1, z0, z1] = N.hydrant; printed.push(...hydrant(I, prints, a, b, k(s1), k(s0), F0 + z0, F0 + z1, F0 + z0 + 0.52)); }
    { const [s, z] = N.switch, x = k(s); plate(a, b, x - 0.045, x + 0.045, z - 0.045, z + 0.045, '#f0efea', LAYER.POWDER, 0.01); I.use(LAYER.STUCCO, '#b9b8b2'); F().rect(x - 0.03, x + 0.03, F0 + z - 0.002, F0 + z + 0.002, 0.0138); }
    plate(a, b, k(N.plate) - 0.1, k(N.plate) + 0.1, 1.5, 1.7, '#9fa5a6'); plate(a, b, k(N.bell) + 0.05, k(N.bell) + 0.15, 1.44, 1.54, '#c0342b', LAYER.POWDER, 0.045); { const p = q(k(N.bell)), r = q(k(N.bell), 0.06); I.use(LAYER.POWDER, '#b92f27').tube([[...p, F0 + 2.45], [...r, F0 + 2.45]], 0.085, 20); }
    R.beyond(b, Q(W, tS), F0, Z1, '#cfc6b8', 0.7); // towards the lifts
  }

  // ---------------------------------------------------------------- ceiling: panels of white metal in the corridor, a smooth one in the lounge, lamps, figures of light
  {
    top.use(LAYER.POWDER, '#c0c5c9').cap(ring, [], Z1, { up: false }); const h = 0.002, z = Z1 - 0.0036; at(top.use(LAYER.STUCCO, '#aeaca6')); for (let s = W + 1.35; s < c0; s += 1.2) top.quad([s - h, z, tS], [s + h, z, tS], [s + h, z, tC], [s - h, z, tC]);
    for (const [t, e] of [[tS + 0.02, E1], [tC - 0.02, c0]]) top.quad([W, z, t - 0.006], [e, z, t - 0.006], [e, z, t + 0.006], [W, z, t + 0.006]);
    top.use(LAYER.STUCCO, '#4d5153').quad([K.joint - 0.009, z, tS + 0.03], [K.joint + 0.009, z, tS + 0.03], [K.joint + 0.009, z, tN], [K.joint - 0.009, z, tN]);
    for (const [s, t] of K.lamps) R.downlight(top, s, t, Z1, { r: 0.075, power: s < K.joint - 0.1 ? 13 : 6, tone: '#fff4e2', rim: '#f3f2ee' });
    for (const [s, t] of K.speakers) top.use(LAYER.PERF, '#c3c6c6').cyl(...Q(s, t), Z1 - 0.008, Z1, 0.14, 0.145, 24, { top: false, bottom: true });
    for (const [s, t] of K.detectors) top.use(LAYER.POWDER, '#efeeea').cyl(...Q(s, t), Z1 - 0.045, Z1, 0.05, 0.06, 14, { top: false, bottom: true });
    for (const [s, t] of K.sprinklers) top.use(LAYER.BRUSHED, '#9da1a1').cyl(...Q(s, t), Z1 - 0.06, Z1, 0.009, 0.012, 8, { top: false }).cyl(...Q(s, t), Z1 - 0.066, Z1 - 0.06, 0.024, 0.024, 10, { bottom: true });
    { const [s, t, w] = K.grille; box(top.use(LAYER.POWDER, '#dcdedd'), s - w, s + w, t - w, t + w, Z1 - 0.012, Z1, TOP); top.use(LAYER.STUCCO, '#50565a'); for (let i = 0; i < 6; i++) { const u = s - w + 0.045 + i * 0.058; box(top, u, u + 0.03, t - w + 0.03, t + w - 0.03, Z1 - 0.016, Z1 - 0.012, TOP); } }
    for (const [s, t, r] of K.cameras) { const [x, y] = Q(s, t); top.use(LAYER.POWDER, r > 0.05 ? '#3c4043' : '#e6e7e5').cyl(x, y, Z1 - 0.05, Z1, r, r, 18, { top: false, bottom: r < 0.05 }).use(LAYER.GLOSS, '#14171a').cyl(x, y, Z1 - 0.05 - r, Z1 - 0.05, r * 0.5, r * 0.88, 18, { top: false, bottom: true }); }
    top.use(LAYER.POWDER, '#eceae5'); box(top, 36.35, 36.6, 8.98, 9.23, Z1 - 0.05, Z1, TOP); // access point
    // figure of light: a rounded loop on either side of a disc, on which both end
    const { s: [l0, l1], t: [n0, n1], beside: bu } = K.loops, [ds, dt, dr] = K.disc, by = Math.sqrt(dr * dr - bu * bu) - 0.04, glow = (pts, w, tone) => { band(top.use(LAYER.POWDER, '#d9dbda'), pts, -w - 0.018, w + 0.018, Z1 - 0.016, Z1); top.use(LAYER.GLOW, tone).sweep(pts, [[-w, Z1 - 0.02], [w, Z1 - 0.02]]); };
    for (const [e, u] of [[l0, ds - bu], [l1, ds + bu]]) glow(on(rounded([[u, dt - by], [u, n0], [e, n0], [e, n1], [u, n1], [u, dt + by]], 0.34)), 0.068, '#ffffff');
    top.use(LAYER.GLOW, '#ffffff').cyl(...Q(ds, dt), Z1 - 0.03, Z1 - 0.024, dr, dr, 56, { top: false, bottom: true }).use(LAYER.POWDER, '#d9dbda').cyl(...Q(ds, dt), Z1 - 0.03, Z1, dr + 0.02, dr + 0.02, 56, { top: false });
    R.spot(ds, dt, Z1 - 0.12, 0, 0, -1, 26, 1); for (const s of [l0 + 0.9, l1 - 0.9]) for (const t of [n0 + 0.3, n1 - 0.3]) R.spot(s, t, Z1 - 0.12, 0, 0, -1, 8, 1);
    for (const l of K.bows) { const q = spline(on(l), { step: 0.12 }); glow(q, 0.07, '#e59c5c'); top.use(LAYER.GLOW, '#fff0d6').sweep(q, [[-0.04, Z1 - 0.024], [0.04, Z1 - 0.024]]); } for (const [s, t] of [[48.3, 8.6], [47.9, 10.4], [48.2, 12]]) R.spot(s, t, Z1 - 0.12, 0.25, 0, -1, 3, 1); // bright in the middle, warm beside it
    { const [x, y] = Q(K.post[0] - 0.1, tS + 0.24); top.use(LAYER.POWDER, '#3c4043').cyl(x, y, Z1 - 0.05, Z1, 0.07, 0.07, 18, { top: false }).use(LAYER.GLOSS, '#14171a').cyl(x, y, Z1 - 0.12, Z1 - 0.05, 0.035, 0.062, 18, { top: false, bottom: true }); }
    { // the way out, hanging across the corridor on two rods
      const [s, t] = K.sign, z0 = 2.5, H = 0.17; box(I.use(LAYER.BRUSHED, '#a89a86'), s - 0.014, s + 0.014, t - 0.19, t + 0.19, F0 + z0, F0 + z0 + H, 0); shining.push([Q(s - 0.018, t - 0.175), Q(s - 0.018, t + 0.175), F0 + z0 + 0.012, F0 + z0 + H - 0.012, FLOOR1[0]], [Q(s + 0.018, t + 0.175), Q(s + 0.018, t - 0.175), F0 + z0 + 0.012, F0 + z0 + H - 0.012, FLOOR1[1]]);
      for (const m of [-0.14, 0.14]) top.use(LAYER.BRUSHED, '#c5c8c8').tube([[...Q(s, t + m), F0 + z0 + H], [...Q(s, t + m), Z1]], 0.006, 5, { caps: false });
    }
  }

  // ---------------------------------------------------------------- light, views
  R.picture(cards(printed), prints.texture, { cut: true }); R.screen(cards(shining), lights.texture, 1.9);
  R.near = ['lobby', 'highbay']; hall.near.push('foyer');
  const m = G.mid, REACH = 36, N = K.north; R.seen(m, tN, 0, 1, REACH); R.seen((N.door[0] + 3 * N.door[1]) / 4, tC + N.door[3], 0, 1, 14);
  { const p = hall.w.st(Q(m, tN)), q = hall.w.st(Q(m, tN + 1)); hall.seen(p[0], p[1], q[0] - p[0], q[1] - p[1], REACH); } // through both walls of glass one looks from the court into the hall
  R.finish({ box: [W - 0.25, E1 + 0.3, rT - 0.25, tD + 0.3], floor: -0.3, top: 4, slab: 3.6, seed: [40, 9, 1.5], rings: [ring, rect(K.door[0], K.door[1], tS - 0.25, tS + 0.02), rect(N.door[0], N.door[1], tC - 0.02, tC + N.door[3] + 0.02)], glow: 2.5, high: 4.5, dayLift: [20, 0.9], view: 2.6 });
  outside(C, R, v);
}

/** The panes of the automatic door: from, to, how far outwards. The edge next to the middle lies behind the frame of the one before. */
function sashes(draw) {
  const { mid, panes, track } = K.front;
  for (const m of [-1, 1]) { let x = 0; panes.forEach((w, i) => { const p = mid + m * (x - (i ? 0.055 : 0)), q = mid + m * (x += w); draw(Math.min(p, q), Math.max(p, q), i * track); }); }
}

/** The glass front from outside, at the back of the deep opening of the podium, and the corner before the corridor's door. Beyond the lounge other rooms lie behind it. */
function outside(C, R, v) {
  const G = K.front, D = G.door, N = K.north, Y = N.corner, P = C.part(KEY), [, , , , , [E1], , , , [c0, tN]] = K.ring, F0 = K.floor, F = Face.between(P, v.pt(c0, tN), v.pt(G.on, tN)), k = (s) => s - c0, M = () => F.M.use(LAYER.POWDER, STEEL), HEAD = 4, OUT = 0.27, far = G.panes.reduce((p, q) => p + q), [pw0, pw1] = G.pier, [d0, d1] = D.s.map(k), m = (d0 + d1) / 2, n = D.back, [gz0, gz1, z1, h] = [...G.glass, G.head, D.head].map((z) => F0 + z), ribbon = G.ribbon.map((z) => z + F0), rest = [k(E1) + 0.15, F.len];
  // what stands for the lounge and for the door of the corridor while nobody is near, and the painted rooms beside the lounge
  const g = new Mesher({ rooms: true }), S = Face.between({ M: P.M, G: g, T: P.T }, v.pt(c0, tN), v.pt(G.on, tN)); S.glass(0, k(E1), F0, z1, -0.02, { room: ROOM.LOBBY, w: 5.2, sh: 3.4, d: 5.4, base: F0, tint: '#a9bab9', seed: 3 });
  const shut = new Mesher({ cap: 16 }), [n0, n1, dz, deep] = N.door, tW = Y.t[0]; Face.between({ M: shut }, v.pt(n0, tW - 0.03), v.pt(n1, tW - 0.03)).M.use(LAYER.POWDER, CREAM).rect(0, n1 - n0, F0, F0 + dz, 0);
  for (const x of [g.mesh(C.mats.glass, { cast: false, name: 'foyer:stand' }), shut.mesh(C.mats.surface, { cast: false, name: 'foyer:stand' })]) { C.groups.buildings.add(x); C.register(KEY, x); R.stand.push(x); }
  F.glass(...rest, gz0, z1, n - 0.03, { room: ROOM.OFFICE, w: 4.6, sh: 3.4, d: 7, base: F0, tint: '#93a2a3', seed: 9 });

  // white band up to the soffit, low plinth, smooth panels beside the automatic door, the pier
  const Z = K.ceiling - 0.06; F.M.use(LAYER.PANEL, '#e9ebea').box(0, k(pw1), z1, HEAD, 0, OUT, BACK | TOP | RIGHT).box(k(pw1), rest[0], Z, HEAD, n - 0.03, OUT, BACK | TOP | LEFT | RIGHT).box(rest[0], F.len, z1, HEAD, 0, OUT, BACK | TOP | RIGHT).use(LAYER.CONCRETE, '#b9b9b5').box(0, F.len, 0, F0, -0.1, OUT + 0.06, BACK | BOTTOM | RIGHT);
  M(); for (const [p, q] of [[0, k(G.mid - far) + 0.02], [k(G.mid + far) - 0.02, k(pw1)]]) F.M.box(p, q, F0, z1, 0, OUT, BACK | TOP | BOTTOM);
  // frames before those of the room, so that they show from afar too: the sliding panes, the double door, the panes that go on behind the other rooms
  const frame = (s0, s1, z0, z2, w, foot, head, t0, t1) => M().box(s0, s0 + w, z0, z2, t0, t1, BACK | TOP | BOTTOM).box(s1 - w, s1, z0, z2, t0, t1, BACK | TOP | BOTTOM).box(s0 + w, s1 - w, z0, foot, t0, t1 - 0.002, BACK | LEFT | RIGHT).box(s0 + w, s1 - w, head, z2, t0, t1 - 0.002, BACK | LEFT | RIGHT), blue = (s0, s1, t) => F.M.use(LAYER.PLASTER, NAVY).rect(s0, s1, ...ribbon, t);
  sashes((u, w, o) => { frame(k(u), k(w), F0 + G.foot, z1, 0.055, gz0, gz1, o + 0.0265, o + 0.038); blue(k(u) + 0.055, k(w) - 0.055, o + 0.0105); });
  M().box(k(pw1), d0, F0, Z, n - 0.03, OUT + 0.02, BACK | BOTTOM).box(k(D.lite), rest[0], h + 0.14, Z, n - 0.03, OUT + 0.02, BACK | BOTTOM).box(d1, rest[0], F0, h + 0.14, n - 0.03, OUT + 0.02, BACK | TOP | BOTTOM).box(d0, d1, h, h + 0.14, n - 0.03, OUT + 0.02, BACK | LEFT | RIGHT); frame(m + 0.003, d1 - 0.004, F0 + 0.012, h - 0.008, 0.07, F0 + 0.182, h - 0.078, n + 0.028, n + 0.036); blue(m + 0.073, d1 - 0.074, n + 0.0105);
  { const c = Math.round((rest[1] - rest[0]) / 0.95), w = (rest[1] - rest[0]) / c; for (let i = 0; i < c; i++) { const s = rest[0] + i * w; frame(s, s + w, F0 + G.foot, z1, 0.04, gz0, gz1, n - 0.03, n + 0.02); blue(s + 0.04, s + w - 0.04, n - 0.026); } }
  F.M.use(LAYER.CONCRETE, '#c9c8c4').box(d0, d1, 0, F0, 0.1, 0.62, BACK | BOTTOM); // step before the door
  { const l = (D.s[1] - D.s[0]) / 2 - 0.01, a = v.pt(D.s[0] + 0.03, tN + OUT + 0.03), b = v.pt(D.s[0] - 0.03, tN + OUT + 0.03 + l); glassLeaf(P.M, P.T, a, b, F0 + 0.012, h - 0.008, { tone: STEEL, w: 0.07, foot: 0.17, pull: 1, grip: [0.55, 1.84], ribbon: ribbon[0], stripe: NAVY }); } // the leaf that stands open

  // the corner before the door of the corridor: walls, soffit, paving, the leaf that stands open
  {
    const SKIN = '#c9cccb', wall = (a, b) => Face.between(P, v.pt(...a), v.pt(...b)), W0 = wall([Y.s, tW], [c0, tW]), x0 = n0 - Y.s, x1 = n1 - Y.s, l = (n1 - n0) / 2 - 0.05, U = [[Y.s, tW], [c0, tW], [c0, tN], [c0 + 0.12, tN], [c0 + 0.12, Y.t[1]], [Y.s, Y.t[1]]];
    W0.M.use(LAYER.STUCCO, SKIN).rect(0, x0, 0, HEAD, 0).rect(x1, W0.len, 0, HEAD, 0).rect(x0, x1, F0 + dz, HEAD, 0); for (const [a, b] of [[[c0, tW], [c0, tN + OUT]], [[Y.s, Y.t[1]], [Y.s, tW]], [[c0 + 0.12, Y.t[1]], [Y.s, Y.t[1]]]]) { const f = wall(a, b); f.M.use(LAYER.STUCCO, SKIN).rect(0, f.len, 0, HEAD, 0); }
    P.M.use(LAYER.POWDER, '#dfe2e1').cap(U.map((p) => v.pt(...p)), [], HEAD - 0.02, { up: false }); W0.M.use(LAYER.SLABS, '#a9a7a2').box(0, W0.len, 0, F0, 0, Y.paved - tW, BACK | BOTTOM | LEFT);
    W0.M.use(LAYER.POWDER, '#cfccc4').box(x0 - 0.05, x0, F0, F0 + dz + 0.05, 0, 0.02, BACK | BOTTOM).box(x1, x1 + 0.05, F0, F0 + dz + 0.05, 0, 0.02, BACK | BOTTOM).box(x0, x1, F0 + dz, F0 + dz + 0.05, 0, 0.02, BACK | LEFT | RIGHT);
    const h0 = v.pt(n1 - 0.055, tW + 0.03), e = v.pt(n1 - 0.01, tW + 0.03 + l), L = Face.between(P, h0, e); L.M.use(LAYER.POWDER, CREAM).box(0, L.len, F0 + 0.012, F0 + dz - 0.06, -0.022, 0.022, 0).use(LAYER.STUCCO, '#25292b'); for (const q of [-1, 1]) L.M.box(l - 0.17, l - 0.05, F0 + 0.99, F0 + 1.01, q * 0.05 - 0.01, q * 0.05 + 0.01).box(l - 0.07, l - 0.05, F0 + 0.99, F0 + 1.01, Math.min(q * 0.022, q * 0.045), Math.max(q * 0.022, q * 0.045), 0);
    { const c = v.pt((Y.s + c0) / 2, 12.5); C.lampSpots.push({ x: c[0], y: c[1], h: 3.5, r: 6, color: '#ffe9c8', power: 0.8 }); }
  }
  // joints of the soffit, a metre apart
  { const z = HEAD - 0.024, E = 0.006, q = (s0, s1, t0, t1) => P.M.cap([[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map((p) => v.pt(...p)), [], z, { up: false }); P.M.use(LAYER.STUCCO, '#8d9391'); for (let s = Math.ceil(Y.s + 0.3); s < G.on; s++) q(s - E, s + E, s < c0 + 0.1 ? tW : tN + OUT, Y.t[1]); for (const t of [15.2, 17.4]) q(Y.s, G.on, t - E, t + E); }
}

/** A path of [s, t] whose corners are rounded off with a radius r. */
function rounded(pts, r) {
  return pts.flatMap((p, i) => {
    const a = pts[i - 1], b = pts[i + 1]; if (!a || !b) return [p];
    const to = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(r, l / 2) / l; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }, u = to(a), v = to(b);
    return [0, 1, 2, 3, 4, 5, 6].map((n) => { const f = n / 6, g = 1 - f; return [g * g * u[0] + 2 * f * g * p[0] + f * f * v[0], g * g * u[1] + 2 * f * g * p[1] + f * f * v[1]]; });
  });
}
