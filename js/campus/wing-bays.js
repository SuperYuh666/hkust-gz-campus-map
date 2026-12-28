// Façade bays of the academic wings: the mixed and the straight long side, the glazed storey behind the podium
// terrace, the ribbed podium. All writers take a Face; `w` carries the levels of the wing:
//   rows   window rows of the white upper storeys [sill, head], from the lowest up
//   blades heights of the sun blades      top    upper edge of the parapet      roof   level of the roof behind it
import { Face, LAYER, TONE, ROOM, FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM, fins, along, railing, hedge } from '../build/facade.js';
import { roomAttr } from '../materials/glass.js';
import { LEVEL } from '../data/wing-plan.js';

const S = LEVEL.storey, Z1 = LEVEL.first, WALL = LEVEL.soffit, PANE = '#b9c5cb';

/** Roof edge: inner face of the parapet and a pale coping. */
export function cope(F, a, b, w, t, { th = 0.42 } = {}) {
  F.M.use(LAYER.STUCCO, '#dfe2e2').box(a, b, w.roof - 0.1, w.top - 0.1, t - th - 0.02, t - th + 0.02, FRONT | LEFT | RIGHT | TOP | BOTTOM);
  F.M.use(LAYER.POWDER, TONE.slab).box(a, b, w.top - 0.1, w.top, t - th - 0.05, t + 0.05, 0);
}

/** Wide bay between two white piers: ribbed spandrels, ribbon windows, thin fins the full height, a sun blade over each row. */
export function wide(F, a, b, w, { t = 0, step = 0.66, finW = 0.05, blade = 0.9, pier = 0.9, seed = 0 } = {}) {
  const x0 = a + pier, x1 = b - pier;
  let h = WALL;
  w.rows.forEach(([zs, zh], i) => {
    F.M.use(LAYER.RIB, TONE.rib).rect(x0, x1, h, zs, t - 0.24);
    F.M.use(LAYER.POWDER, TONE.slab).box(x0, x1, zs - 0.07, zs, t - 0.62, t - 0.14, BACK | LEFT | RIGHT);
    F.glass(x0, x1, zs, zh, t - 0.56, { w: step * 6, sh: S, base: zs - 0.9, tint: PANE, seed: seed + i * 3 });
    h = zh;
  });
  F.M.use(LAYER.RIB, TONE.rib).rect(x0, x1, h, w.top - 0.1, t - 0.24);
  fins(F.M.use(LAYER.POWDER, TONE.pier), x0, x1, WALL, w.top - 0.1, t - 0.5, t - 0.06, { step, w: finW });
  for (const z of w.blades) {
    F.M.use(LAYER.POWDER, TONE.slab).box(x0 + 0.1, x1 - 0.1, z, z + 0.09, t - 0.3, t + blade, BACK);
    fins(F.M.use(LAYER.ALU, TONE.alu), x0 + 0.1, x1 - 0.1, z - 0.22, z, t - 0.06, t + blade * 0.7, { step: 2.75, w: 0.05, skip: BACK | TOP });
  }
  // piers with a thin fin standing out at the outer edge of the bay
  for (const [p, q, e] of [[a, x0, a], [x1, b, b - 0.22]]) {
    F.M.use(LAYER.PANEL, TONE.pier).box(p, q, WALL - 0.1, w.top, t - 2.2, t + 0.02, BACK);
    F.M.use(LAYER.POWDER, TONE.slab).box(e, e + 0.22, WALL - 0.2, w.top + 0.05, t, t + 0.62, BACK);
  }
  cope(F, x0, x1, w, t);
}

/** Narrow bay set back between the wide ones: smooth white bands and plain windows. */
export function narrow(F, a, b, w, { t = 0, r = 1.8, seed = 0 } = {}) {
  const f = t - r;
  let h = WALL;
  w.rows.forEach(([zs, zh], i) => {
    F.M.use(LAYER.PANEL, TONE.panel).box(a, b, h, zs, f - 0.4, f + 0.28, BACK | LEFT | RIGHT);
    F.glass(a, b, zs, zh, f - 0.34, { w: (b - a) / 2, sh: S, base: zs - 0.9, tint: PANE, seed: seed + i * 5 + 1 });
    fins(F.M.use(LAYER.ALU, TONE.alu), a, b, zs, zh, f - 0.34, f - 0.14, { step: 1.5, w: 0.06 });
    F.M.use(LAYER.POWDER, TONE.slab).box(a, b, zh - 0.08, zh, f - 0.34, f + 0.3, BACK | LEFT | RIGHT | TOP);
    h = zh;
  });
  F.M.use(LAYER.PANEL, TONE.panel).box(a, b, h, w.top - 0.45, f - 0.4, f + 0.28, BACK | LEFT | RIGHT | TOP);
  cope(F, a, b, { roof: w.roof, top: w.top - 0.35 }, f + 0.28);
}

/** Dark curtain wall the height of all upper storeys, with strong white lines at the floors. */
export function curtain(F, a, b, w, { t = 0, seed = 0, base = WALL - 0.05, step = 1.5, room = ROOM.CURTAIN, coping = true, grid = 0.42 } = {}) {
  const n = LEVEL.floors.length, f = t - 0.3;
  LEVEL.floors.forEach((z, i) => {
    const z1 = i < n - 1 ? LEVEL.floors[i + 1] : w.top - 0.12;
    if (z > w.top - 2) return;
    F.glass(a, b, i ? z + 0.85 : base, Math.min(z1, w.top - 0.12), f, { room, w: step * 3, sh: S, base: z, d: 9, tint: '#b4c2c3', seed: seed + i });
    if (i < n - 1) F.M.use(LAYER.GLOSS, '#93b0a8').rect(a, b, z1, z1 + 0.85, f); else F.M.use(LAYER.GLOSS, '#93b0a8').rect(a, b, z + 3.72, w.top - 0.12, f + 0.01); // glass painted on its back
    F.M.use(LAYER.POWDER, TONE.slab).box(a, b, z + 3.6, z + 3.72, f, t + grid, BACK);
    F.M.use(LAYER.ALU, TONE.alu).box(a, b, z + 0.82, z + 0.9, f, f + 0.1, BACK | LEFT | RIGHT);
  });
  fins(F.M.use(LAYER.POWDER, '#d3d9dc'), a, b, base, w.top - 0.12, f, f + 0.2, { step, w: 0.065 });
  if (coping) cope(F, a, b, w, t);
}

const BAY = { w: wide, n: narrow, c: (F, a, b, w, o) => { // between two broad white piers
  const p = 1.75; curtain(F, a + p, b - p, w, { ...o, t: -0.9 });
  for (const x of [a, b - p]) { F.M.use(LAYER.PANEL, TONE.pier).box(x, x + p, WALL - 0.1, w.top - 0.1, -2.2, 0, BACK); F.M.use(LAYER.POWDER, TONE.slab).box(x, x + p, w.top - 0.1, w.top, -2.2, 0.05, BACK); }
} };

/** Mixed side. `place(s0, s1)` turns a range of the wing into one of the Face; bays are listed from the garden end. */
export function sideA(F, place, s0, bays, w) {
  let s = s0;
  bays.forEach(([kind, len], i) => { const [a, b] = place(s, s + len); BAY[kind](F, a, b, w, { seed: i }); s += len; });
  return s;
}

/** Straight side: fields with fins and plain fields in turn, thin upright lines between them, sun blades running through. */
export function sideB(F, a, b, w, { flip = false, line = 0.3 } = {}) {
  const seq = [], L = b - a;
  for (let x = 0; x < L - 1; ) { seq.push(['fins', 11.6], ['line', 0.36], ['plain', 5.8], ['line', 0.36]); x += 18.12; }
  while (seq.length > 1 && seq.reduce((q, r) => q + r[1], 0) - seq[seq.length - 1][1] * 0.5 > L) seq.pop();
  const k = L / seq.reduce((q, r) => q + r[1], 0);
  if (flip) seq.reverse();
  let x = a;
  seq.forEach(([kind, len], i) => {
    const y = x + len * k;
    if (kind === 'line') F.M.use(LAYER.POWDER, TONE.slab).box(x, y, WALL - 0.2, w.top + 0.06, -0.5, line, 0);
    else {
      const ribbed = kind === 'fins', layer = ribbed ? LAYER.RIB : LAYER.PANEL, tone = ribbed ? TONE.rib : TONE.panel;
      let h = WALL;
      w.rows.forEach(([zs, zh], j) => {
        F.M.use(layer, tone).box(x, y, h, zs, -0.45, -0.06, BACK | LEFT | RIGHT | (j ? 0 : BOTTOM));
        F.glass(x, y, zs, zh, -0.42, { w: ribbed ? 3.9 : 2.9, sh: S, base: zs - 0.9, tint: PANE, seed: i + j * 3 });
        if (!ribbed) fins(F.M.use(LAYER.ALU, TONE.alu), x, y, zs, zh, -0.42, -0.26, { step: 1.45, w: 0.06 });
        h = zh;
      });
      F.M.use(layer, tone).box(x, y, h, w.top - 0.1, -0.45, -0.06, BACK | LEFT | RIGHT | TOP | BOTTOM);
      if (ribbed) fins(F.M.use(LAYER.POWDER, TONE.pier), x, y, WALL, w.top - 0.12, -0.42, 0.1, { step: 0.97, w: 0.075 });
      cope(F, x, y, w, 0);
    }
    x = y;
  });
  for (const z of w.blades) F.M.use(LAYER.POWDER, TONE.slab).box(a, b, z - 0.012, z + 0.09, -0.4, 0.62, BACK); // a little below the head of the windows
}

/** Windows round an outer corner: white bands and dark glass along `path`, with a blade over each row. */
export function corner(P, path, w) {
  const M = P.M, band = (z0, z1) => M.use(LAYER.PANEL, TONE.panel).sweep(path, [[-0.5, z0], [0.02, z0], [0.02, z1], [-0.5, z1]], { caps: true });
  let h = WALL;
  w.rows.forEach(([zs, zh], i) => {
    band(h, zs); h = zh;
    P.G.use(0, '#8d9aa0').roomType(roomAttr(ROOM.OFFICE, 4, S, 6, i + 5)).sweep(path, [[-0.4, zs], [-0.4, zh]]);
    M.use(LAYER.POWDER, TONE.frame); for (const p of along(path, 1.6)) M.at(p[0], p[1], p[2], p[3], 0).box(-0.03, 0.03, zs, zh, -0.4, -0.26, BACK | TOP | BOTTOM);
  });
  band(h, w.top - 0.1);
  M.use(LAYER.POWDER, TONE.slab).sweep(path, [[0.08, w.top - 0.1], [0.08, w.top], [-0.5, w.top], [-0.5, w.top - 0.1]], { caps: true });
  M.use(LAYER.STUCCO, '#dfe2e2').sweep(path, [[-0.48, w.top - 0.05], [-0.48, w.roof - 0.1]]);
  for (const z of w.blades) M.use(LAYER.POWDER, TONE.slab).sweep(path, [[-0.4, z], [0.95, z - 0.05], [0.95, z + 0.05], [-0.4, z + 0.1]], { caps: true });
}

/** Smooth white wall with a joint per storey and optional ribs. */
export function blank(F, a, b, h0, h1, { t = 0, step = 1.2, rib = true, d = 0.5, tone = TONE.white } = {}) {
  F.M.use(LAYER.PANEL, tone).box(a, b, h0, h1, t - d, t, BACK | BOTTOM);
  if (rib) fins(F.M.use(LAYER.POWDER, TONE.pier), a, b, h0, h1, t, t + 0.1, { step, w: 0.085 });
  F.M.use(LAYER.POWDER, TONE.slab).box(a, b, h1, h1 + 0.1, t - d, t + 0.1, BACK | BOTTOM);
}

/** Glazed storey behind the podium terrace under a white soffit, with a few framed doors. */
export function recess(F, a, b, { depth = 2.6, z0 = Z1, seed = 2 } = {}) {
  F.M.use(LAYER.PANEL, TONE.white).box(a, b, WALL - 0.14, WALL, -depth - 0.2, -0.05, BACK | TOP | LEFT | RIGHT);
  F.glass(a, b, z0, WALL - 0.14, -depth, { room: ROOM.OFFICE, w: 4.5, sh: WALL - Z1 + 0.6, d: 8, base: z0, seed, tint: '#98a7ac' });
  const M = F.M.use(LAYER.POWDER, TONE.frame);
  fins(M, a, b, z0, WALL - 0.14, -depth, -depth + 0.15, { step: 1.5, w: 0.06 });
  M.box(a, b, z0 + 0.95, z0 + 1.0, -depth, -depth + 0.1, BACK | LEFT | RIGHT).box(a, b, WALL - 1.05, WALL - 0.98, -depth, -depth + 0.1, BACK | LEFT | RIGHT);
  for (let s = a + 5.4; s < b - 3; s += 18.2) M.box(s, s + 0.1, z0, z0 + 2.7, -depth, -depth + 0.24, BACK | BOTTOM).box(s + 1.9, s + 2, z0, z0 + 2.7, -depth, -depth + 0.24, BACK | BOTTOM).box(s, s + 2, z0 + 2.7, z0 + 2.82, -depth, -depth + 0.24, BACK).box(s + 0.96, s + 1.04, z0, z0 + 2.7, -depth, -depth + 0.2, BACK | TOP | BOTTOM);
}

/**
 * Podium front: ribbed band with planting on top, garage openings, fin screens and doors below. F lies in its outer face.
 * `gap`: a range without band (the stair and the passage at the outer end); `list`: measured openings [kind, from, to], of which `rest` is
 * filled at random like a whole front without a list; `glow`: a line of lamps under the coping lights the band after dark; `flat`: [layer,
 * colour] of a smooth front instead of a ribbed one.
 */
export function podium(C, F, a, b, { seed = 1, inner = 2.6, closed = false, gap = null, list = null, depth = 3.4, plants = 0.95, glow = false, flat = null } = {}) {
  const P = F.P, OPEN = 4.0, H = LEVEL.podium;
  let k = seed * 9301 + 49297;
  const R = () => { k = (k * 16807) % 2147483647; return k / 2147483647; };
  for (const [p, q] of gap ? [[a, gap[0]], [gap[1], b]] : [[a, b]]) {
    F.M.use(...(flat ? [LAYER[flat[0]], flat[1]] : [LAYER.RIB, TONE.rib])).box(p, q, OPEN, H - 0.08, -0.35, 0, BACK | TOP);
    if (!flat) fins(F.M.use(LAYER.POWDER, TONE.pier), p, q, OPEN, H - 0.1, 0, 0.07, { step: 0.8, w: 0.1 });
    F.M.use(LAYER.POWDER, TONE.slab).box(p, q, H - 0.08, H, -0.4, 0.09, 0);
    F.M.use(LAYER.STUCCO, TONE.white).box(p, q, Z1, H - 0.08, -0.4, -0.35, FRONT | TOP | LEFT | RIGHT | BOTTOM);
    if (glow) { const at = (h, t) => [p, q].map((x) => [...F.pt(x, t), h]); C.shine.line(at(H - 0.2, 0.11), () => [0, 0, 1], 0.2, '#fff6e2', 3).wash(at(H - 0.12, 0.1), at(OPEN, 0.1), '#fff0d2', 1.1); }
    const line = [F.pt(p + 0.1), F.pt(q - 0.1)];
    hedge(C, P, line, Z1 + 0.42, Z1 + 1.02, -0.36 - plants, -0.36, { size: 0.42, tufts: 1.3 });
    F.M.use(LAYER.STUCCO, TONE.white).box(p, q, Z1, Z1 + 0.55, -0.5 - plants, -0.36 - plants, FRONT | BOTTOM);
    railing(P, line, Z1 + 0.55, { t: -0.43 - plants, height: 1.3, post: 2.4, fill: 'bars' });
  }
  if (depth > 0) F.M.use(LAYER.SLABS, TONE.deck).box(a, b, Z1 - 0.1, Z1, -depth - inner, -0.35, FRONT | BACK | LEFT | RIGHT | BOTTOM);
  const parts = [], fill = (a, b) => {
    for (let s = a; s < b - 0.05;) {
      const q = R();
      let L = q < 0.3 ? 8 + 5 * R() : q < 0.55 ? 5 + 3 * R() : q < 0.8 ? 6.5 + 2.5 * R() : 5 + 2 * R(), kind = closed ? 'canopy' : q < 0.3 ? 'wall' : q < 0.55 ? 'fins' : q < 0.8 ? 'door' : 'garage';
      if (gap && s < gap[0] - 0.05 && s + L > gap[0] - 3.4) L = gap[0] - s;
      if (gap && Math.abs(s - gap[0]) < 0.05) { L = gap[1] - gap[0]; kind = 'passage'; }
      if (b - s - L < 4.5) L = b - s;
      parts.push([kind, s, s + L]); s += L;
    }
  };
  if (list) { // what lies between the measured openings is wall
    let x = a;
    for (const [kind, p, q, ...more] of [...list].sort((m, n) => m[1] - n[1])) { if (p - x > 0.05) parts.push(['wall', x, p]); if (kind === 'rest') fill(p, q); else parts.push([kind, p, q, ...more]); x = q; }
    if (b - x > 0.05) parts.push(['wall', x, b]);
  } else fill(a, b);
  for (const [kind, s, e, more] of parts) {
    const L = e - s, M = F.M;
    if (flat && kind === 'wall') M.use(LAYER[flat[0]], flat[1]).rect(s, e, 0, OPEN, 0);
    else if (kind === 'panels' || kind === 'slits') { // smooth white panels between thin upright strips; `slits`: a row of low windows at their head
      const n = Math.max(1, Math.round(L / 0.83)), z = kind === 'slits' ? 3.42 : OPEN;
      M.use(LAYER.PANEL, TONE.white).rect(s, e, 0, z, 0); fins(F.M.use(LAYER.POWDER, TONE.slab), s, e, 0, OPEN, 0, 0.06, { step: L / n, w: 0.05 });
      if (z < OPEN) { F.glass(s, e, z, OPEN, -0.22, { room: ROOM.OFFICE, w: L / n * 3, sh: 4.4, d: 7, base: 0.4, tint: '#7f8f92', seed: 4 }); F.M.use(LAYER.POWDER, TONE.slab).box(s, e, z - 0.05, z, -0.22, 0.03, BACK | LEFT | RIGHT); }
    } else if (kind === 'yard') { // under the edge of the deck the wall stands further back; doors in it [from, to, open]: their leaves stand open or closed. What shows behind their panes belongs to the room (corridor.js)
      const [back, head, doors] = more, W = -back; F.M.use(LAYER.PANEL, TONE.white);
      let x = s; for (const [p, q] of [...doors, [e, e]]) { if (p > x) F.M.rect(x, p, 0, OPEN, W); if (q > p) F.M.rect(p, q, head, OPEN, W); x = q; }
      F.M.use(LAYER.STUCCO, '#d3d5d3').box(s - 0.03, s, 0, OPEN, W, 0, LEFT | TOP | BOTTOM | BACK | FRONT).box(e, e + 0.03, 0, OPEN, W, 0, RIGHT | TOP | BOTTOM | BACK | FRONT); F.M.use(LAYER.POWDER, '#dfe2e1').box(s, e, OPEN - 0.02, OPEN, W, -0.3, BACK | TOP | LEFT | RIGHT);
      for (const [p, q, open] of doors) {
        const m = (p + q) / 2, leaf = (G, l, hinge) => { // frame of alloy, a pane, a long pull on either side
          G.M.use(LAYER.POWDER, '#e3e5e3').box(0, 0.09, 0.02, head - 0.07, -0.03, 0.03, TOP | BOTTOM).box(l - 0.09, l, 0.02, head - 0.07, -0.03, 0.03, TOP | BOTTOM).box(0.09, l - 0.09, 0.02, 0.14, -0.03, 0.03, LEFT | RIGHT | BOTTOM).box(0.09, l - 0.09, head - 0.17, head - 0.07, -0.03, 0.03, LEFT | RIGHT);
          G.M.use(LAYER.BRUSHED, '#c2c6c6'); for (const o of [-0.075, 0.075]) G.M.box(hinge ? l - 0.075 : 0.045, hinge ? l - 0.045 : 0.075, 0.45, 1.95, o - 0.015, o + 0.015);
        };
        F.M.use(LAYER.POWDER, '#e3e5e3').box(p, p + 0.07, 0, head, W - 0.02, W + 0.06, BACK | BOTTOM).box(q - 0.07, q, 0, head, W - 0.02, W + 0.06, BACK | BOTTOM).box(p, q, head - 0.07, head, W - 0.02, W + 0.06, BACK);
        for (const [u, out] of [[p + 0.07, 1], [q - 0.07, 0]]) { const l = m - p - 0.075, H0 = F.pt(u, W + 0.03); if (open) { const end = F.pt(u + (out ? -0.05 : 0.05), W + 0.03 + l), G = Face.between(P, H0, end); leaf(G, l, 1); G.T?.use(0, '#dfeae9').rect(0.09, l - 0.09, 0.14, head - 0.17, 0); } else leaf(Face.between(P, F.pt(out ? u : m + 0.005, W + 0.03), F.pt(out ? m - 0.005 : u, W + 0.03)), l, out); }
      }
      const l = F.pt((s + e) / 2, W + 1.2); C.lampSpots.push({ x: l[0], y: l[1], h: 3.7, r: 7, color: '#ffe9c8', power: 0.8 });
    } else if (kind === 'under') { // the deck stands on posts; the space below is open (corridor.js)
      F.M.use(LAYER.POWDER, '#dfe1de').box(s, e, OPEN - 0.02, OPEN, -0.6, -0.3, BACK | TOP | LEFT | RIGHT); for (const x of [s, e]) F.M.use(LAYER.GRC, flat?.[1] || TONE.white).box(x - 0.03, x + 0.03, 0, OPEN, -0.6, 0, TOP | BOTTOM | BACK | FRONT);
      for (const x of more) F.M.use(LAYER.STUCCO, '#e4e3de').box(x - 0.32, x + 0.32, 0, OPEN, -0.95, -0.31, TOP | BOTTOM);
      F.M.use(LAYER.CONCRETE, '#c9c5b4').box(s, e, 0, 0.1, -0.12, 0, BACK | LEFT | RIGHT | BOTTOM);
    } else if (kind === 'wall' || kind === 'canopy' || kind === 'small') {
      M.use(LAYER.RIB, TONE.rib).rect(s, e, 0, OPEN, 0);
      fins(F.M.use(LAYER.POWDER, TONE.pier), s, e, 0, OPEN, 0, 0.07, { step: 0.8, w: 0.1 });
      if (kind === 'small') { F.M.use(LAYER.POWDER, '#dde1e2').box(s + 0.1, e - 0.1, 0, 2.5, 0, 0.12, BACK | BOTTOM); F.M.use(LAYER.POWDER, '#9aa3a8').box((s + e) / 2 - 0.015, (s + e) / 2 + 0.015, 0.05, 2.45, 0.12, 0.13, BACK); }
      if (kind === 'canopy' && L > 4.6) for (const c of L > 13 ? [s + L * 0.3, s + L * 0.7] : [(s + e) / 2]) { // garage door under a slatted canopy
        F.M.use(LAYER.POWDER, '#d4d9db').box(c - 1.9, c + 1.9, 0, 2.7, 0, 0.1, BACK | BOTTOM);
        fins(F.M.use(LAYER.ALU, TONE.alu), c - 1.9, c + 1.9, 0, 2.7, 0.1, 0.12, { step: 0.95, w: 0.04 });
        const m = F.M.use(LAYER.ALU, TONE.alu);
        for (let i = 0; i < 6; i++) m.box(c - 2.6, c + 2.6, 3.1, 3.19, 0.15 + i * 0.22, 0.27 + i * 0.22, 0);
        for (const x of [c - 2.4, c, c + 2.4]) F.M.box(x - 0.04, x + 0.04, 3.0, 3.1, 0, 1.45, BACK);
      }
    } else if (kind === 'room') { // drawn with the room behind it
    } else if (kind === 'fins') { // screen of upright fins in front of dark glass
      F.glass(s, e, 0.1, OPEN, -0.7, { room: ROOM.OFFICE, w: 4, sh: Z1, d: 8, base: 0, tint: '#8f9b9d', seed: 5 });
      fins(F.M.use(LAYER.POWDER, TONE.pier), s, e, 0.1, OPEN, -0.35, 0.02, { step: 0.62, w: 0.13, ends: true });
      F.M.use(LAYER.CONCRETE, '#c9c8c4').box(s, e, 0, 0.12, -0.75, 0, BACK | LEFT | RIGHT | BOTTOM);
      F.M.use(LAYER.POWDER, TONE.white).box(s, e, OPEN - 0.02, OPEN, -0.75, -0.35, FRONT | BACK | TOP | LEFT | RIGHT);
    } else if (kind === 'door') { // white portal with glazed doors
      const c = 0.45;
      M.use(LAYER.POWDER, TONE.white).box(s, s + c, 0, OPEN, -1.1, 0.06, BOTTOM | TOP).box(e - c, e, 0, OPEN, -1.1, 0.06, BOTTOM | TOP).box(s + c, e - c, OPEN - 0.3, OPEN, -1.1, 0.06, BACK | TOP);
      F.glass(s + c, e - c, 0.02, OPEN - 0.3, -1.0, { room: ROOM.LOBBY, w: L - 2 * c, sh: Z1, d: 11, base: 0, seed: 3 });
      const m = F.M.use(LAYER.POWDER, TONE.white);
      fins(m, s + c, e - c, 0, OPEN - 0.3, -1.0, -0.86, { step: 1.15, w: 0.07 });
      m.box(s + c, e - c, 2.45, 2.53, -1.0, -0.86, BACK | LEFT | RIGHT);
      const l = F.pt((s + e) / 2, 1.2); C.lampSpots.push({ x: l[0], y: l[1], h: 3.5, r: 7, color: '#ffe2b8', power: 0.8 });
    } else if (kind === 'bay') { // open bay, in front of glass that stands further back (highbay.js, foyer.js) or of a wall. `floor`: false where the ground of the court goes on into it; `wall`: ribbed sides; `back`: [from, to] of windows in a wall at its back
      const { depth: D = 4.7, floor = true, wall = false, back = null } = more || {}, side = () => (wall ? M.use(LAYER.RIB, TONE.rib) : M.use(LAYER.STUCCO, '#c9cccb'));
      side(); F.M.box(s - 0.03, s - 0.01, 0, OPEN, -D, 0, LEFT | TOP | BOTTOM | BACK).box(e + 0.01, e + 0.03, 0, OPEN, -D, 0, RIGHT | TOP | BOTTOM | BACK);
      M.use(LAYER.POWDER, '#dfe2e1').box(s, e, OPEN - 0.02, OPEN, -D, -0.3, BACK | TOP | LEFT | RIGHT); if (!back) M.use(LAYER.PANEL, '#e6e7e5').rect(s, e, 3.6, OPEN, 0.08 - D); if (floor) M.use(LAYER.SLABS, '#c9c6bf').box(s, e, 0, 0.06, -D, -0.1, BOTTOM | BACK);
      if (back) { // windows from the height of a sill to a head in a ribbed wall
        const [p, q] = back, z0 = 0.9, z1 = 3.1, t = -D; M.use(LAYER.RIB, TONE.rib).rect(s, p, 0, OPEN, t).rect(q, e, 0, OPEN, t).rect(p, q, 0, z0, t).rect(p, q, z1, OPEN, t);
        F.glass(p, q, z0, z1, t - 0.12, { room: ROOM.OFFICE, w: 3.6, sh: 4.4, d: 7, base: 0, tint: '#7f8f92', seed: 6 }); F.M.use(LAYER.POWDER, TONE.white).box(p, q, z0 - 0.04, z0, t - 0.12, t + 0.05, BACK).box(p, q, z1, z1 + 0.05, t - 0.12, t + 0.02, BACK); fins(F.M, p, q, z0, z1, t - 0.12, t + 0.02, { step: 1.3, w: 0.07, ends: true });
      }
      for (let i = 0, n = Math.max(1, Math.round(L / 9)); i < n; i++) { const l = F.pt(s + (L * (i + 0.5)) / n, -D / 2 - 0.05); C.lampSpots.push({ x: l[0], y: l[1], h: 3.5, r: 8, color: '#ffe9c8', power: 0.9 }); }
    } else { // garage or passage: a deep opening
      const D = kind === 'passage' ? 5.2 : 4.6;
      M.use(LAYER.STUCCO, '#7d8385').box(s, e, 0, kind === 'passage' ? Z1 : OPEN, -D - 0.1, -D, BACK | LEFT | RIGHT | TOP | BOTTOM);
      F.M.use(LAYER.STUCCO, '#b4b9ba').box(s - 0.03, s - 0.01, 0, OPEN, -D, 0, LEFT | TOP | BOTTOM | BACK).box(e + 0.01, e + 0.03, 0, OPEN, -D, 0, RIGHT | TOP | BOTTOM | BACK);
      F.M.use(LAYER.POWDER, '#c6cbcc').box(s, e, OPEN - 0.02, OPEN, -D, -0.3, BACK | TOP | LEFT | RIGHT);
      F.M.use(LAYER.LOUVER, '#7c868b').box(s + 0.6, e - 0.6, 0.1, 3, -D, -D + 0.08, BACK | BOTTOM);
      if (L > 9) for (let x = s + L / 3; x < e - 1; x += L / 3) F.M.use(LAYER.STUCCO, '#cfd3d4').box(x - 0.3, x + 0.3, 0, OPEN, -1.5, -0.9, TOP | BOTTOM);
      const l = F.pt((s + e) / 2, -1.2); C.lampSpots.push({ x: l[0], y: l[1], h: 3.6, r: 6, color: '#ffe9c8', power: 0.7 });
    }
  }
}
