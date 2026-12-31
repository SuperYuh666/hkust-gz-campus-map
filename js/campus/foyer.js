// Corridor on the ground floor of W2, from the lifts past the north door of the High Bay, and the lounge at its end: ribbed glazed tiles, the
// door of the hall with its name on a board beside it, the glass wall between hall and lounge, a wide screen, figures of light on the ceiling, and
// a glass front that looks out under the podium into the court between W2 and W3. One can walk out there. Plan: data/highbay-plan.js.
import { Mesher } from '../build/mesher.js';
import { Face, ROOM, fins } from '../build/facade.js';
import { Interior, LAYER, BACK, LEFT, RIGHT, TOP, BOTTOM, band, beside, cards, curtain, door, face, hydrant, leaf, rnd } from '../build/indoor.js';
import { Sheet, canvasTexture, exitSign, line } from '../build/pictures.js';
import { spline } from '../build/shape.js';
import { FOYER as K } from '../data/highbay-plan.js';

const KEY = 'W2';
const TILE = '#e6e3db', WHITE = '#ecebe7', PALE = '#8f8988', STONE = '#6b6e6c', INK = '#1b1e20', STEEL = '#eceae6', ALU = '#c9cdce', NAVY = '#24406f';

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
  const ring = on(K.ring), [[W, tS], , [r0, rT], [r1]] = K.ring, [E1, , [c0, tN], [, tC]] = [K.ring[5][0], 0, K.ring[7], K.ring[8]];

  // everything printed shares one picture, everything that shines another
  const prints = new Sheet(1024, 1024), lights = new Sheet(512, 256, '#000000'), printed = [], shining = [];
  const EXIT = [false, true].map((turn) => lights.add(170, 78, (g, x, y) => exitSign(g, x, y, turn)));
  const FLOOR1 = [1, -1].map((m) => lights.add(170, 78, (g, x, y) => { // the way out on this floor, with an arrow to one side
    g.fillStyle = '#5b4a33'; g.fillRect(0, 0, x, y); const u = (q) => (m > 0 ? q : x - q); line(g, '1F', u(52), y / 2, 50, '#4dffa0', { align: 'center', weight: 800 }); g.fillStyle = '#4dffa0'; g.fillRect(Math.min(u(90), u(132)), y / 2 - 6, 42, 12); g.beginPath(); g.moveTo(u(124), y / 2 - 23); g.lineTo(u(154), y / 2); g.lineTo(u(124), y / 2 + 23); g.fill();
  }));
  const plate = (a, b, s0, s1, z0, z1, tone, layer = LAYER.POWDER, d = 0.02) => face(I.use(layer, tone), a, b).box(s0, s1, F0 + z0, F0 + z1, 0, d, BACK), pin = (list, a, b, s0, s1, z0, z1, off, field) => list.push([beside(a, b, s0, off), beside(a, b, s1, off), F0 + z0, F0 + z1, field]);
  const skirt = (a, b, tone = '#dcd9d1', h = 0.1) => band(I.use(LAYER.POWDER, tone), [a, b], 0, 0.013, F0, F0 + h);
  const wall = (a, b, layer, tone, o, deep) => { R.wall(I.use(layer, tone), a, b, F0, Z1, o, deep); return I; };

  // ---------------------------------------------------------------- floor: poured in the corridor, polished stone in the lounge
  I.use(LAYER.EPOXY, PALE).cap(on([[W, tS], [r0, tS], [r0, rT], [r1, rT], [r1, tS], [K.strip, tS], [K.strip, tC], [W, tC]]), [], F0).use(LAYER.GLOSS, STONE).cap(on([[K.strip, tS], [E1, tS], [E1, tN], [c0, tN], [c0, tC], [K.strip, tC]]), [], F0);
  box(I.use(LAYER.BRUSHED, '#a9aca9'), K.strip - 0.015, K.strip + 0.015, tS, tC, F0, F0 + 0.004, BOTTOM);
  at(I.use(LAYER.STUCCO, '#8f9894')); { const h = 0.0018, z = F0 + 0.0036; for (let s = K.strip + 1.2; s < E1; s += 1.2) { const e = s > c0 ? tN : tC; I.quad([s - h, z, e], [s + h, z, e], [s + h, z, tS], [s - h, z, tS]); } for (let t = tS + 0.6; t < tN; t += 0.6) { const p = t < tC ? K.strip : c0; I.quad([p, z, t + h], [E1, z, t + h], [E1, z, t - h], [p, z, t - h]); } }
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
    face(I.use(LAYER.POWDER, '#eff0ee'), a, b).box(0, l, z0 - 0.02, z0 + 0.003, -D, 0.03, BACK).box(l, p0, F0 + 0.1, Z1, 0, 0.012, BACK | TOP); face(I.use(LAYER.BRUSHED, '#9ba4a9'), a, b).box(p0, p1, F0, Z1, 0, 0.012, BACK | TOP | BOTTOM); I.use(LAYER.STUCCO, '#7d868b').rect(p0, p1, F0 + 1.24, F0 + 1.244, 0.0158); skirt(beside(a, b, l), beside(a, b, u0), INK); R.beyond(beside(a, b, u0, -0.03), beside(a, b, u1, -0.03), F0, Z1, '#cfcfca', 0.8); R.beyond(beside(a, b, 0, -D - 0.02), beside(a, b, l, -D - 0.02), z0, z1, '#d5dadb', 0.9);
    const c = b, d = Q(E1, tN), [s0, s1, q0, q1] = K.screen, k = (t) => t - tS; wall(c, d, LAYER.PLASTER, WHITE); skirt(c, d, INK);
    face(I.use(LAYER.POWDER, '#0c0e10'), c, d).box(k(s0), k(s1), F0 + q0, F0 + q1, 0, 0.05, BACK); R.screen(curtain([{ pts: [beside(c, d, k(s0) + 0.02, 0.0545), beside(c, d, k(s1) - 0.02, 0.0545)], z0: F0 + q0 + 0.02, z1: F0 + q1 - 0.02 }]), canvasTexture(1024, 584, court), 1.15);
    plan.block([[c, d], 0.06], 0, Z1);
  }

  // ---------------------------------------------------------------- glass front towards the court
  {
    const a = Q(E1, tN), b = Q(c0, tN), k = (s) => E1 - s, [q0, q1] = G.glass, [d0, d1] = G.door, o = { out: true, d: 0.1, t: 0.05, tone: STEEL }, z0 = F0 + G.sill, z1 = F0 + G.head, F = () => face(I, a, b);
    I.use(LAYER.POWDER, STEEL); F().rect(0, k(c0), z1, Z1, 0.02); plan.block([[a, beside(a, b, k(d1))], 0.05], 0, Z1); plan.block([[beside(a, b, k(d0)), b], 0.05], 0, Z1);
    for (const [s0, s1, cols] of [[k(q1), k(q0), G.panes], [k(G.side[1]), k(G.side[0]), 1]]) { R.glazing(a, b, s0, s1, z0, z1, { ...o, cols, w: 0.07 }); F(); I.use(LAYER.POWDER, STEEL).box(s0, s1, F0, z0, -0.04, 0.11, BACK | BOTTOM).use(LAYER.PLASTER, NAVY); const n = (s1 - s0) / cols; for (let i = 0; i < cols; i++) I.box(s0 + i * n + 0.05, s0 + (i + 1) * n - 0.05, F0 + G.strip[0], F0 + G.strip[1], 0.043, 0.057, LEFT | RIGHT | TOP | BOTTOM); }
    I.use(LAYER.POWDER, STEEL); F().box(k(G.post[1]), k(G.post[0]), F0, z1, -0.02, 0.14, BACK | BOTTOM).box(k(q0), k(c0), F0, z1, -0.02, 0.06, BACK | BOTTOM).box(k(G.side[0]) - 0.01, k(d1), F0, z1, -0.02, 0.12, BACK | BOTTOM).box(k(d1), k(d0), F0 + 2.3, z1, -0.02, 0.1, BACK); I.use(LAYER.BRUSHED, '#a9aca9').box(k(d1), k(d0), F0, F0 + 0.006, -0.1, 0.1, BOTTOM);
    R.gap(beside(a, b, k(d1)), beside(a, b, k(d0)), F0 - 0.1, F0 + 2.32); pin(shining, a, b, k(d1) + 0.3, k(d1) + 0.63, 2.42, 2.57, 0.1065, EXIT[0]);
    wall(b, Q(c0, tC), LAYER.PLASTER, WHITE); skirt(b, Q(c0, tC), INK);
  }

  // ---------------------------------------------------------------- north wall of the corridor
  {
    const a = Q(c0, tC), b = Q(W, tC), k = (s) => c0 - s, N = K.north, [d0, d1, dz, D] = N.door, [m0, m1] = [k(d1), k(d0)], c = beside(a, b, m0, -D), d = beside(a, b, m1, -D); wall(a, b, LAYER.GLAZED, TILE, [[m0, m1, F0, F0 + dz]], D); skirt(a, beside(a, b, m0)); skirt(beside(a, b, m1), b);
    I.use(LAYER.EPOXY, PALE).cap([beside(a, b, m0), beside(a, b, m1), d, c], [], F0); door(I, c, d, 0, m1 - m0, F0, dz, { leaves: 1, tone: '#e3e2dd', back: -0.02, frame: '#5b3a30' }); plan.block([[c, d], 0.06], 0, dz);
    plate(a, b, m0 + 0.2, m0 + 0.56, 2.52, 2.69, '#a9adaa', LAYER.POWDER, 0.012); pin(shining, a, b, m0 + 0.215, m0 + 0.545, 2.532, 2.678, 0.0165, EXIT[1]);
    { const [s0, s1, z0, z1] = N.board; plate(a, b, k(s1), k(s0), z0, z1, '#cbb98c', LAYER.POWDER, 0.03); face(I.use(LAYER.PLASTER, '#efe6c8'), a, b).rect(k(s1) + 0.025, k(s0) - 0.025, F0 + z0 + 0.025, F0 + z1 - 0.025, 0.0345); }
    { const [s0, s1, z0, z1] = N.hydrant; printed.push(...hydrant(I, prints, a, b, k(s1), k(s0), F0 + z0, F0 + z1, F0 + z0 + 0.52)); }
    plate(a, b, k(N.plate) - 0.1, k(N.plate) + 0.1, 1.5, 1.7, '#9fa5a6'); plate(a, b, k(N.bell) + 0.05, k(N.bell) + 0.15, 1.44, 1.54, '#c0342b', LAYER.POWDER, 0.045); { const p = beside(a, b, k(N.bell), 0), q = beside(a, b, k(N.bell), 0.06); I.use(LAYER.POWDER, '#b92f27').tube([[...p, F0 + 2.45], [...q, F0 + 2.45]], 0.085, 20); }
    R.beyond(beside(a, b, k(W)), Q(W, tS), F0, Z1, '#cfc6b8', 0.7); // towards the lifts
  }

  // ---------------------------------------------------------------- ceiling: panels of white metal, lamps, figures of light
  {
    top.use(LAYER.POWDER, '#c9cdce').cap(ring, [], Z1, { up: false }); const h = 0.002, z = Z1 - 0.0036; at(top.use(LAYER.STUCCO, '#aeaca6')); for (let s = W + 1.35; s < E1; s += 1.2) { const e = s < c0 ? tC : tN; top.quad([s - h, z, tS], [s + h, z, tS], [s + h, z, e], [s - h, z, e]); }
    for (const t of [tS + 0.02, tC - 0.02]) top.quad([W, z, t - 0.006], [t > 9 ? c0 : E1, z, t - 0.006], [t > 9 ? c0 : E1, z, t + 0.006], [W, z, t + 0.006]);
    for (const [s, t] of K.lamps) R.downlight(top, s, t, Z1, { r: 0.075, power: 13, tone: '#fff4e2', rim: '#f3f2ee' });
    for (const [s, t] of K.speakers) top.use(LAYER.PERF, '#d6d8d6').cyl(...Q(s, t), Z1 - 0.008, Z1, 0.13, 0.135, 24, { top: false, bottom: true });
    for (const [s, t] of [[29.6, 9.1], [32.1, 9.1], [34.4, 9.1], [36.8, 9.1], [41.2, 8.62], [45.4, 8.62]]) top.use(LAYER.POWDER, '#efeeea').cyl(...Q(s, t), Z1 - 0.045, Z1, 0.05, 0.06, 14, { top: false, bottom: true }); // detectors
    top.use(LAYER.POWDER, '#eceae5'); box(top, 36.35, 36.6, 8.98, 9.23, Z1 - 0.05, Z1, TOP); // access point
    // figure of light: a rounded loop on either side of a disc, on which both end
    const { s: [l0, l1], t: [n0, n1] } = K.loops, [ds, dt, dr] = K.disc, glow = (pts, w, tone) => { band(top.use(LAYER.POWDER, '#d9dbda'), pts, -w - 0.018, w + 0.018, Z1 - 0.016, Z1); top.use(LAYER.GLOW, tone).sweep(pts, [[-w, Z1 - 0.02], [w, Z1 - 0.02]]); };
    for (const [e, u] of [[l0, ds - 0.62 * dr], [l1, ds + 0.62 * dr]]) glow(on(rounded([[u, dt - 0.78 * dr], [u, n0], [e, n0], [e, n1], [u, n1], [u, dt + 0.78 * dr]], 0.42)), 0.065, '#ffffff');
    top.use(LAYER.GLOW, '#ffffff').cyl(...Q(ds, dt), Z1 - 0.03, Z1 - 0.024, dr, dr, 56, { top: false, bottom: true }).use(LAYER.POWDER, '#d9dbda').cyl(...Q(ds, dt), Z1 - 0.03, Z1, dr + 0.02, dr + 0.02, 56, { top: false });
    R.spot(ds, dt, Z1 - 0.12, 0, 0, -1, 26, 1); for (const s of [l0 + 0.9, l1 - 0.9]) for (const t of [n0 + 0.3, n1 - 0.3]) R.spot(s, t, Z1 - 0.12, 0, 0, -1, 8, 1);
    for (const l of K.arcs) glow(spline(on(l), { step: 0.12 }), 0.07, '#ffd9ae'); for (const [s, t] of [[48.3, 8.6], [47.9, 10.4], [48.2, 12]]) R.spot(s, t, Z1 - 0.12, 0.25, 0, -1, 9, 1);
    { const [x, y] = Q(K.post[0] - 0.1, tS + 0.24); top.use(LAYER.POWDER, '#3c4043').cyl(x, y, Z1 - 0.05, Z1, 0.07, 0.07, 18, { top: false }).use(LAYER.GLOSS, '#14171a').cyl(x, y, Z1 - 0.12, Z1 - 0.05, 0.035, 0.062, 18, { top: false, bottom: true }); }
    { // the way out, hanging across the corridor on two rods
      const [s, t] = K.sign, z0 = 2.5, H = 0.17; box(I.use(LAYER.BRUSHED, '#a89a86'), s - 0.014, s + 0.014, t - 0.19, t + 0.19, F0 + z0, F0 + z0 + H, 0); shining.push([Q(s - 0.018, t - 0.175), Q(s - 0.018, t + 0.175), F0 + z0 + 0.012, F0 + z0 + H - 0.012, FLOOR1[0]], [Q(s + 0.018, t + 0.175), Q(s + 0.018, t - 0.175), F0 + z0 + 0.012, F0 + z0 + H - 0.012, FLOOR1[1]]);
      for (const m of [-0.14, 0.14]) top.use(LAYER.BRUSHED, '#c5c8c8').tube([[...Q(s, t + m), F0 + z0 + H], [...Q(s, t + m), Z1]], 0.006, 5, { caps: false });
    }
  }

  // ---------------------------------------------------------------- light, views
  R.picture(cards(printed), prints.texture, { cut: true }); R.screen(cards(shining), lights.texture, 1.9);
  R.near = ['lobby', 'highbay']; hall.near.push('foyer');
  const m = (G.glass[0] + G.glass[1]) / 2, REACH = 36; R.seen(m, tN, 0, 1, REACH);
  { const p = hall.w.st(Q(m, tN)), q = hall.w.st(Q(m, tN + 1)); hall.seen(p[0], p[1], q[0] - p[0], q[1] - p[1], REACH); } // through both walls of glass one looks from the court into the hall
  R.finish({ box: [W - 0.25, E1 + 0.3, rT - 0.25, tN + 0.3], floor: -0.3, top: 4, slab: 3.6, seed: [40, 9, 1.5], rings: [ring, rect(K.door[0], K.door[1], tS - 0.25, tS + 0.02)], glow: 2.5, high: 4.5, dayLift: [20, 0.9] });
  outside(C, R, v);
}

/** The glass front from outside, at the back of the deep opening of the podium. Beyond the lounge other rooms lie behind it. */
function outside(C, R, v) {
  const G = K.front, P = C.part(KEY), tN = K.ring[6][1], [c0] = K.ring[7], [E1] = K.ring[5], F = Face.between(P, v.pt(c0, tN), v.pt(64.6, tN)), k = (s) => s - c0, M = () => F.M.use(LAYER.POWDER, STEEL), HEAD = 4, z0 = K.floor + G.sill, z1 = K.floor + G.head, n = (G.glass[1] - G.glass[0]) / G.panes, [s0, s1] = [k(G.glass[0]), k(G.glass[1])], [d0, d1] = G.door.map(k), strip = G.strip.map((z) => z + K.floor), rest = [k(E1) + 0.15, k(G.on)];
  // what stands for the lounge while nobody is near, and the painted rooms beside it
  const g = new Mesher({ rooms: true }), S = Face.between({ M: P.M, G: g, T: P.T }, v.pt(c0, tN), v.pt(64.6, tN)); S.glass(0, k(E1), K.floor, z1, -0.02, { room: ROOM.LOBBY, w: 5.2, sh: 3.4, d: 5.4, base: K.floor, tint: '#a9bab9', seed: 3 });
  const x = g.mesh(C.mats.glass, { cast: false, name: 'foyer:stand' }); C.groups.buildings.add(x); C.register(KEY, x); R.stand.push(x);
  F.glass(...rest, z0, z1, -0.02, { room: ROOM.OFFICE, w: 4.6, sh: 3.4, d: 7, base: K.floor, tint: '#93a2a3', seed: 9 });
  F.M.use(LAYER.PANEL, '#e9ebea').rect(0, F.len, z1, HEAD, 0.02); M().box(0, F.len, z1 - 0.06, z1 + 0.06, -0.04, 0.1, BACK | LEFT | RIGHT);
  for (const [p, q] of [[0, d0 - 0.01], [k(G.side[0]) - 0.08, F.len]]) M().box(p, q, 0, z0, -0.04, 0.12, BACK | BOTTOM);
  fins(M(), s0, s1, z0, z1, -0.04, 0.14, { step: n, w: 0.07, ends: true }); fins(M(), ...rest, z0, z1, -0.04, 0.14, { step: n, w: 0.07, ends: true });
  M().box(0, s0, z0, z1, -0.04, 0.06, BACK | TOP | BOTTOM).box(k(G.post[0]), k(G.post[1]), 0, z1, -0.04, 0.16, BACK | TOP | BOTTOM).box(d1, k(G.side[0]), 0, z1, -0.04, 0.14, BACK | TOP | BOTTOM).box(k(E1) - 0.06, rest[0], 0, z1, -0.04, 0.16, BACK | TOP | BOTTOM).box(rest[1], F.len, z0, z1, -0.04, 0.02, BACK | TOP | BOTTOM).box(d0, d1, K.floor + 2.3, z1, -0.04, 0.1, BACK);
  F.M.use(LAYER.PLASTER, NAVY); for (const [p, q] of [[s0, s1], rest]) for (let s = p; s < q - 0.2; s += n) F.M.rect(s + 0.045, Math.min(q, s + n) - 0.045, ...strip, 0.004); F.M.rect(k(G.side[0]) + 0.02, k(E1) - 0.08, ...strip, 0.004);
  F.M.use(LAYER.CONCRETE, '#c9c8c4').box(d0, d1, 0, K.floor, -0.1, 0.35, BACK | BOTTOM); // step before the door
  { // the door, a leaf of grey-brown metal, stands open outwards along the pane beside it
    const w = d1 - d0 - 0.04, h = v.pt(c0 + d1 - 0.02, tN + 0.12), e = v.pt(c0 + d1 + 0.06, tN + 0.12 + w), D = Face.between(P, h, e); D.M.use(LAYER.POWDER, '#8b857b').box(0, w, K.floor + 0.012, K.floor + 2.28, -0.022, 0.022, 0).use(LAYER.PLASTER, '#d8b63a').box(w * 0.42, w * 0.62, K.floor + 1.38, K.floor + 1.48, -0.025, 0.025, LEFT | RIGHT | TOP | BOTTOM).use(LAYER.BRUSHED, '#c5c8c8'); for (const m of [-1, 1]) D.M.box(w - 0.16, w - 0.06, K.floor + 1, K.floor + 1.02, m * 0.06 - 0.01, m * 0.06 + 0.01).box(w - 0.08, w - 0.06, K.floor + 1, K.floor + 1.02, Math.min(m * 0.022, m * 0.055), Math.max(m * 0.022, m * 0.055)); C.storeys.block([[h, e], 0.03], 0, 2.4);
  }
}

/** A path of [s, t] whose corners are rounded off with a radius r. */
function rounded(pts, r) {
  return pts.flatMap((p, i) => {
    const a = pts[i - 1], b = pts[i + 1]; if (!a || !b) return [p];
    const to = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(r, l / 2) / l; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }, u = to(a), v = to(b);
    return [0, 1, 2, 3, 4, 5, 6].map((n) => { const f = n / 6, g = 1 - f; return [g * g * u[0] + 2 * f * g * p[0] + f * f * v[0], g * g * u[1] + 2 * f * g * p[1] + f * f * v[1]]; });
  });
}
