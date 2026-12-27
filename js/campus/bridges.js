// Covered walkways at first-floor level (data/walk-plan.js): a white deck beam with a guard of flat bars, slim square posts and
// a flat roof between white rims. Those of the library have a roof of white panels that ends in a frame of square
// openings. The hub's five arms belong to hub.js, the open bridges across the courts to courts.js.
import { Face, LAYER, ROOM, TOP, BOTTOM, BACK, LEFT, RIGHT, along, railing, fins } from '../build/facade.js';
import { shift, cut, pathLength, place } from '../build/shape.js';
import { ccw } from './campus.js';
import { WALKWAYS } from '../data/walk-plan.js';

const WHITE = '#eff1f0', SOFFIT = '#e4e6e5', POST = '#e9eceb';

export function buildBridges(C) {
  for (const w of WALKWAYS) walkway(C, w);
}

function walkway(C, { key, w, roof: [r0, r1], beam: [b0, b1], posts, tone, piers = [], open = 0, hang = false, panels = false, gap = null, from = null, line }) {
  const P = C.part(key), M = P.M, h = w / 2, L = pathLength(line), floor = b1 - 0.08, bed = r1 - (panels ? 0.1 : 0.46);
  const band = (a, b, d = 0) => { const c = cut(line, a, b); return ccw([...shift(c, h - d), ...shift(c, d - h).reverse()]); };
  const sides = [shift(line, h), shift(line, -h).reverse()], roofed = L - open;

  // ---- deck: floor, soffit, edge beams with a projecting lip and a joint at every post
  M.use(LAYER.SLABS, '#bdbfbd').cap(band(0, L), [], floor).use(LAYER.PANEL, SOFFIT).cap(band(0, L, 0.4), [], b0 + 0.02, { up: false });
  M.use(LAYER.PANEL, SOFFIT).cap(band(0, roofed, 0.5), [], r0 + 0.12, { up: false });
  for (const path of sides) {
    M.use(LAYER.PANEL, WHITE).sweep(path, [[-0.5, b0], [-0.05, b0], [0, b0 + 0.05], [0, b1 - 0.2], [0.08, b1 - 0.17], [0.08, b1], [-0.2, b1], [-0.2, floor]], { caps: true });
    M.use(LAYER.PANEL, WHITE).sweep(path, [[-0.6, r0 + 0.12], [-0.34, r0], [-0.02, r0], [0.03, r0 + 0.05], [0.03, r1 - 0.24], [0.12, r1 - 0.2], [0.12, r1], [-0.26, r1], [-0.26, bed]], { caps: true });
    const l = pathLength(path), g = gap ? place(path, gap) : 0, [q] = gap ? cut(path, g, l) : [];
    if (gap && Math.hypot(q[0] - gap[0], q[1] - gap[1]) < 1.6) { for (const [s0, s1] of [[0, g - gap[2] / 2], [g + gap[2] / 2, l]]) if (s1 - s0 > 0.4) railing(P, cut(path, s0, s1), b1, { t: -0.07, height: 1.12, post: posts / 3, fill: 'bars' }); }
    else railing(P, path, b1, { t: -0.07, height: 1.12, post: posts / 3, fill: 'bars' });
    for (const p of along(path, posts / 2)) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#c3c8c9').box(-0.012, 0.012, b0 + 0.06, b1 - 0.2, 0, 0.008, BACK | TOP | BOTTOM);
    for (const p of along(path, posts, { inset: 0.35 })) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, POST).box(-0.09, 0.09, floor, r0 + 0.12, -0.42, -0.24, TOP | BOTTOM);
  }
  // cross beams of the roof, lights between them
  for (const p of along(cut(line, 0, roofed), posts, { inset: 0.35 })) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#d9dcdb').box(-0.09, 0.09, r0 - 0.06, r0 + 0.12, 0.3 - h, h - 0.3, TOP);
  for (const p of along(cut(line, 0, roofed), posts, { inset: posts / 2 })) {
    M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.GLOW, '#fff3dd').box(-0.6, 0.6, r0 + 0.08, r0 + 0.115, -0.05, 0.05, TOP);
    C.lampSpots.push({ x: p[0], y: p[1], h: r0 - 0.1, r: 5.5, color: '#ffe6c4', power: 0.8 });
  }

  // ---- roof between the rims
  if (panels) {
    M.use(LAYER.POWDER, '#eceeed').cap(band(0, roofed, 0.24), [], bed);
    M.use(LAYER.POWDER, '#aab0b2').sweep(cut(line, 0.1, roofed), [[0.03, bed + 0.008], [-0.03, bed + 0.008]], {});
    for (const p of along(cut(line, 0, roofed), 1.35)) M.at(p[0], p[1], p[2], p[3], 0).box(-0.025, 0.025, bed, bed + 0.01, 0.26 - h, h - 0.26, BACK | BOTTOM);
  } else {
    M.use(LAYER.GRAVEL, tone).cap(band(0, L, 0.24), [], bed);
    for (const p of along(line, 9, { inset: 3 })) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#4b5053').box(-0.12, 0.12, bed, bed + 0.05, h - 0.62, h - 0.38, BOTTOM);
  }
  if (open) { // frame of two rows of square openings, vertical slats at the end
    const [p] = along(cut(line, roofed, L), open + 1), F = Face.between(P, p, line[line.length - 1]), n = 3, d = F.len / n, m = F.M.use(LAYER.PANEL, WHITE);
    m.box(0, F.len, r0, r1, -0.12, 0.12, 0);
    for (let i = 0; i <= n; i++) m.box(Math.max(0, i * d - 0.12), Math.min(F.len, i * d + 0.12), r0, r1, 0.2 - h, h - 0.2, 0);
    const e = Face.between(P, F.pt(F.len - 0.12, h - 0.3), F.pt(F.len - 0.12, 0.3 - h));
    fins(e.M.use(LAYER.POWDER, '#8b8583'), 0, e.len, floor, r0, -0.06, 0.06, { step: 0.24, w: 0.045, ends: true, skip: TOP | BOTTOM });
    e.M.use(LAYER.POWDER, POST).box(e.len / 2 - 0.08, e.len / 2 + 0.08, floor, r0, -0.09, 0.09, TOP | BOTTOM);
    P.G.use(0, '#9aa8aa'); e.glass(0, e.len, floor, r0, -0.1, { room: ROOM.LOBBY, w: 4, sh: 4, d: 5, base: floor, tint: '#93a1a4' });
    if (hang) { // box under the last bay on a round column
      const G = Face.between(P, line[0], line[line.length - 1]), a = G.len - 6.6, b = G.len - 0.7;
      G.M.use(LAYER.PANEL, WHITE).box(a, b, b0 - 1, b0 + 0.02, 0.5 - h, h - 0.5, TOP);
      const [x, y] = G.pt(G.len - 4.6);
      M.use(LAYER.STUCCO, WHITE).cyl(x, y, -0.05, b0 - 1, 0.33, 0.33, 20, { top: false });
      C.addBlocker([[x - 0.35, y - 0.35], [x + 0.35, y - 0.35], [x + 0.35, y + 0.35], [x - 0.35, y + 0.35]], 0, C.walkBlockers, [], { top: 3.4 });
    }
  }
  if (from) { // a glazed door where the deck meets the dark wall of the wing
    const W = C.wings[from], [s] = W.st(line[0]), D = W.side(C.part(from), W.hub.side, s - 1.3, s + 1.3, W.hub.gap[2]), n = D.len, m = n / 2, z = floor + 2.75;
    D.glass(0.1, n - 0.1, floor, z - 0.1, 0.16, { room: ROOM.LOBBY, w: 4, sh: 3.6, d: 9, base: floor, tint: '#b9c8c8', seed: 3 });
    D.M.use(LAYER.POWDER, WHITE).box(0, 0.1, floor, z, 0, 0.3, BACK | BOTTOM).box(n - 0.1, n, floor, z, 0, 0.3, BACK | BOTTOM).box(0.1, n - 0.1, z - 0.1, z, 0, 0.3, BACK | LEFT | RIGHT).box(m - 0.04, m + 0.04, floor, z - 0.1, 0.16, 0.22, BACK | TOP | BOTTOM);
    for (const x of [m - 0.13, m + 0.13]) D.M.use(LAYER.BRUSHED, '#8d9699').box(x - 0.018, x + 0.018, floor + 0.7, floor + 1.7, 0.2, 0.25, BACK);
  }
  for (const q of piers) { // two square columns below a cross head
    const [p] = along(line, 0.25).sort((a, b) => Math.hypot(a[0] - q[0], a[1] - q[1]) - Math.hypot(b[0] - q[0], b[1] - q[1])), F = new Face(P, p[0], p[1], p[2], p[3]);
    F.M.use(LAYER.CONCRETE, '#d9dbd9').box(-0.38, 0.38, b0 - 0.55, b0 + 0.02, 0.3 - h, h - 0.3, TOP);
    for (const t of [-1.45, 1.45]) {
      F.M.box(-0.3, 0.3, -0.05, b0 - 0.55, t - 0.3, t + 0.3, TOP | BOTTOM);
      const [x, y] = F.pt(0, t); C.addBlocker([[x - 0.35, y - 0.35], [x + 0.35, y - 0.35], [x + 0.35, y + 0.35], [x - 0.35, y + 0.35]], 0, C.walkBlockers, [], { top: 4 });
    }
  }
  C.solid(key, band(0, L), b0, b1, { walk: false });
  C.solid(key, band(0, roofed), r0, r1, { walk: false });
}
