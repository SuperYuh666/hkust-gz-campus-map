// Façades of the residences. A front is a row of upright pieces; which piece ends where was measured on straight-on
// views of the capture and is written down in data/dorm-plan.js. This module gives every piece its shape and depth, the
// details and tones after the architects' photographs: windows in dark frames over brownish panels, a thin dark ledge
// above each and a fin the colour of wood between two of them, white frames with a band every few storeys, boxes of
// fine brown slats that stand out from the wall with ledges for equipment between them, dark shafts with upright fins,
// low wings with balconies, open balcony stacks, gold portals, stair slots, end walls on a beige foot.
//
// Depths t are measured from the outer face of the frame, which is also the edge of the roof seen from above.
import { LAYER, ROOM, FRONT, BACK, TOP, BOTTOM, LEFT, RIGHT } from '../build/facade.js';
import { roomAttr } from '../materials/glass.js';

const WHITE = '#eceff1', LILAC = '#bfc1c8', WOOD = '#a27c55', PIPE = '#a08462', STEEL = '#4a4d52', CREAM = '#cfc6bb', FOOT = '#c9beb1', INK = '#3b4146', LOW = '#c2bcb7', LIP = '#e4e8ea';
const PANEL = '#655d57', VISOR = '#403e3c', FRAMES = '#54504d', SLAT = '#7f5b45';
export const GREY = '#93979a';
const RUST = '#785541';
const BASE = 5, FLOOR = 3.3, DEEP = 1.25;
const SIDES = BACK | TOP | BOTTOM;
export const DROP = 0.45; // roof surface below the edge of the roof
const TUCK = 0.01; // where two surfaces would lie in one plane, one of them stands back this far: in one plane they would flicker
const INTO = 0.04; // how far a wall runs on into the volume that hides the rest of it

/** Storeys of a volume of height h: number, height, and the level of the first floor above the ground floor. */
export const storeys = (h) => { const n = Math.max(1, Math.round((h - 0.4 - BASE) / FLOOR)); return { n, fh: (h - 0.4 - BASE) / n, base: BASE }; };
const level = (L, k) => L.base + k * L.fh;

/** `w1.1 b4 -7` → pieces {k, a, b}: letter and end position; '-' stands for a stretch hidden by another volume. */
export function pieces(spec, len) {
  const out = []; let s = 0;
  for (const w of spec.split(' ')) {
    const e = w.length === 1 ? len : Math.min(len, parseFloat(w.slice(1)));
    if (e - s > 0.04) out.push({ k: w[0], a: s, b: e });
    s = e;
  }
  const z = out[out.length - 1]; if (len - z.b < 0.7) z.b = len;
  return out;
}

/** Rooms behind the glass of one bay. The texture is stretched a little so that room walls and floors meet the bay exactly. */
function rooms(F, a, b, h0, h1, t, L, { room = ROOM.DORM, w = 3.7, d = 6, tint = '#8d99a2', seed = 0, deep = 0 } = {}) {
  const n = Math.max(1, Math.round((b - a) / w)), W = Math.ceil(((b - a) / n) * 10 - 1e-6) / 10, H = Math.round(L.fh * 20) / 20, k = (F.u0 + Math.round(a * 3)) % 50, v = (h) => ((h - L.base) / L.fh) * H;
  F.G.use(deep, tint).roomType(roomAttr(room, W, H, d, seed)).quad([a, h0, t], [b, h0, t], [b, h1, t], [a, h1, t], [[k * W, v(h0)], [(k + n) * W, v(h0)], [(k + n) * W, v(h1)], [k * W, v(h1)]]);
}

/** Smooth brown panels, one to a storey: each a little different in tone, with a dark joint between them. */
export function panels(M, p, q, L, h0, h1, t0, t1, tone = RUST) {
  M.use(LAYER.POWDER, '#2d2826').box(p + 0.02, q - 0.02, h0, h1, t0, t1 - 0.03, SIDES);
  for (let k = -2; k <= L.n; k++) {
    const y0 = Math.max(h0, level(L, k) + 0.02), y1 = Math.min(h1, level(L, k + 1) - 0.02);
    if (y1 - y0 > 0.25) M.use(LAYER.POWDER, tone, 0.07).box(p, q, y0, y1, t0, t1, SIDES);
  }
}

/** Box of fine upright slats, a palm apart, on a smooth brown carcass; a thin pale lip at every storey. */
function slatted(M, p, q, L, y0, y1, t0, t1) {
  M.use(LAYER.POWDER, RUST).box(p, q, y0, y1, t0, t1, BACK | FRONT | TOP | BOTTOM);
  M.use(LAYER.LOUVER, SLAT, 0.05).quad([p, y0, t1], [q, y0, t1], [q, y1, t1], [p, y1, t1], [[y0 * 1.5, p * 1.5], [y0 * 1.5, q * 1.5], [y1 * 1.5, q * 1.5], [y1 * 1.5, p * 1.5]]);
  M.use(LAYER.POWDER, '#a58d78').box(p - 0.02, q + 0.02, y0, y0 + 0.05, t0, t1 + 0.03, BACK).box(p - 0.02, q + 0.02, y1 - 0.05, y1, t0, t1 + 0.03, BACK);
  for (let k = 0; k <= L.n; k++) { const y = level(L, k); if (y > y0 + 0.6 && y < y1 - 0.6) M.box(p - 0.01, q + 0.01, y - 0.02, y + 0.02, t0, t1 + 0.03, BACK); }
}

/** Slab edge as it shows on the open balconies and ledges: a grey face between two light lips. */
function edge(M, a, b, y0, y1, t0, t1, skip = BACK, tone = '#8e949a') {
  M.use(LAYER.POWDER, tone).box(skip & LEFT ? a : a + 1.6 * TUCK, skip & RIGHT ? b : b - 1.6 * TUCK, y0 + 0.02, y1 - 0.02, t0, t1 - 0.05, skip);
  M.use(LAYER.POWDER, LIP).box(a, b, y0, y0 + 0.09, t0, t1, skip).box(a, b, y1 - 0.1, y1, t0, t1, skip);
}

/** Upright line between the two rooms of a bay: o broad fin, i slim fin, k dark pipe: layer, tone, half width. */
const LINES = { o: [LAYER.POWDER, WOOD, 0.3], i: [LAYER.POWDER, WOOD, 0.14], k: [LAYER.POWDER, STEEL, 0.07] };

/** Column of windows, close behind the face of the wall: in dark frames with a narrow casement at each side, over a brownish panel and under a ledge that shades them. */
function windows(F, a, b, L, top, bands, [e0, e1], line) {
  const M = F.M, m = (a + b) / 2, d = 0.34, [layer, tone, w = 0.09] = LINES[line] || [], wide = b - a > 2.2, side = Math.min(0.48, (b - a) * 0.18);
  rooms(F, a, b, L.base, top, -d, L, { seed: 1, deep: 60 });
  M.use(LAYER.POWDER, FRAMES);
  for (const s of wide ? [a + 0.04, a + side, m - w - 0.03, m + w + 0.03, b - side, b - 0.04] : [a + 0.04, m, b - 0.04]) M.box(s - 0.035, s + 0.035, L.base, top, -d, -d + 0.08, SIDES);
  for (let k = 0; k < L.n; k++) {
    const y = level(L, k), up = k + 1 < L.n ? level(L, k + 1) - (bands.includes(k + 1) ? e0 : 0.26) : top;
    M.use(LAYER.POWDER, PANEL, 0.05).box(a, b, y - (k ? 0.26 : 0), y + 1.04, -d, -0.1, BACK | BOTTOM | LEFT | RIGHT);
    M.use(LAYER.POWDER, VISOR).box(a, b + 0.03, up - 0.11, up, -d, 0.27, BACK);
    if (wide) M.use(LAYER.POWDER, FRAMES).box(a, a + side, up - 0.72, up - 0.66, -d, -d + 0.07, BACK | LEFT | RIGHT).box(b - side, b, up - 0.72, up - 0.66, -d, -d + 0.07, BACK | LEFT | RIGHT);
  }
  if (layer) M.use(layer, tone).box(m - w, m + w, L.base, top, -d, -0.05, SIDES);
}

/** Column of balconies in the low wings: a pale slab edge, a brownish balustrade under a thin rail, sliding doors in deep shade and a slim post before them. */
function loggias(F, a, b, L, top, line) {
  const M = F.M, m = (a + b) / 2, [layer, tone] = LINES[line] || [], w = line === 'o' ? 0.3 : 0.07;
  rooms(F, a, b, L.base, top, -DEEP, L, { seed: 1, deep: 205, tint: '#5f6468' });
  M.use(LAYER.POWDER, INK); for (const s of b - a > 2.2 ? [a + 0.08, m, b - 0.08] : [m]) M.box(s - 0.035, s + 0.035, L.base, top, -DEEP, -DEEP + 0.06, SIDES);
  for (let k = 0; k < L.n; k++) {
    const y = level(L, k);
    M.use(LAYER.SPRAY, '#cfc7c1').box(a - 0.02, b + 0.02, y - 0.3, y + 0.03, -DEEP, 0.1, BACK);
    M.use(LAYER.GLOSS, '#6f6863', 0.08).rect(a, b, y + 0.03, y + 1.12, -0.1).use(LAYER.POWDER, '#c6bfb9').box(a, b, y + 1.12, y + 1.17, -0.16, -0.06, BACK | LEFT | RIGHT);
  }
  if (layer) M.use(layer, tone).box(m - w, m + w, L.base, top, -0.26, -0.03, SIDES);
}

/** Column of balconies in the younger blocks: slab and frosted balustrade in one grey sheet under a light rail, sliding doors in the shade behind. */
function balconies(F, a, b, L, top, { line = 'b', rail = '#d3d8da', lip = ['#a4a9ac', 0.06] } = {}) {
  const M = F.M, m = (a + b) / 2, d = 0.95, [layer, , w] = LINES[line] || [];
  rooms(F, a, b, L.base, top, -d, L, { seed: 1, deep: 130 });
  M.use(LAYER.POWDER, '#4a5157'); for (const s of b - a > 2.2 ? [a + 0.08, m, b - 0.08] : [m]) M.box(s - 0.035, s + 0.035, L.base, top, -d, -d + 0.06, SIDES);
  for (let k = 0; k < L.n; k++) {
    const y = level(L, k);
    M.use(LAYER.SPRAY, '#6f7377').box(a, b, y - 0.36, y, -d, -0.2, BACK | FRONT | LEFT | RIGHT);
    M.use(LAYER.GLOSS, '#676c71', 0.12).rect(a, b, y - (k ? 0.4 : 0), y + 1.12, -0.17);
    M.use(LAYER.POWDER, rail).box(a, b, y + 1.09, y + 1.15, -0.24, -0.13, BACK | LEFT | RIGHT);
    if (k) M.use(LAYER.POWDER, lip[0]).box(a, b, y - 0.38 - lip[1], y - 0.38, -0.24, -0.13, BACK | LEFT | RIGHT);
  }
  if (layer) M.use(layer, line === 'k' ? STEEL : PIPE).box(m - w, m + w, L.base, top, -0.5, -0.38, SIDES); // hidden behind the balustrades
}

/** Boxes of brown slats standing out from the wall, and between them bays with ledges for air-conditioning units. `parts`: [kind, from, to]. The white bands run on behind a gap in the boxes. */
function louvres(F, parts, L, h, bands, [e0, e1], out = 0.6) {
  const M = F.M, top = h - 0.62, a = parts[0][1], b = parts[parts.length - 1][2], lip = '#cbbdb1', cuts = [L.base, ...bands.flatMap((k) => [level(L, k) - 0.24, level(L, k) + 0.12]), top];
  for (const [kind, p, q] of parts) {
    if (kind === 'r') {
      for (let i = 0; i < cuts.length; i += 2) slatted(M, p, q, L, cuts[i], cuts[i + 1], -DEEP, out);
      M.use(LAYER.POWDER, RUST); for (let i = 1; i < cuts.length - 1; i += 2) M.box(p, q, cuts[i], cuts[i + 1], -DEEP, -0.3, SIDES); // the wall goes on behind the band
      continue;
    }
    const w = q - p;
    rooms(F, p, q, L.base, top, -DEEP, L, { seed: 2, tint: '#646a6e', deep: 190 });
    for (let k = 0; k < L.n; k++) {
      const y = level(L, k), c = p + w * (0.3 + 0.4 * M.rand());
      if (k && !bands.includes(k)) M.use(LAYER.SPRAY, '#b7afa8').box(p + 0.02, q - 0.02, y - 0.07, y + 0.07, -DEEP, out - 0.16, BACK | LEFT | RIGHT);
      if (w > 1.3 && M.rand() < 0.55) M.use(LAYER.POWDER, '#7f868a', 0.12).box(c - 0.42, c + 0.42, y + 0.12, y + 0.74, -0.7, -0.34, BACK | BOTTOM).use(LAYER.POWDER, '#3c4247').rect(c - 0.32, c + 0.1, y + 0.22, y + 0.64, -0.335);
    }
  }
  for (const k of bands) M.use(LAYER.SPRAY, WHITE).box(a, b, level(L, k) - e0, level(L, k) + e1, -0.5, 0.02, LEFT | RIGHT);
  M.use(LAYER.POWDER, lip).box(a - 0.03, b + 0.03, top, top + 0.07, -0.1, out + 0.05, BACK).use(LAYER.SPRAY, lip).box(a - 0.05, b + 0.05, L.base - 0.3, L.base, -0.1, out + 0.07, BACK);
}

/** Top of such a stack: dark slats in a pale frame at height z; above them the recess is open up to the edge of the roof. */
function slats(F, a, b, z, h) {
  const M = F.M, e = h - 0.09;
  M.use(LAYER.POWDER, '#d2c6b7').box(a, b, z - 0.2, z, -0.1, 0.04, 0).box(a + 0.1, a + 0.2, z - 0.2, z, -1.7, -0.1, 0).box(b - 0.2, b - 0.1, z - 0.2, z, -1.7, -0.1, 0);
  M.use(LAYER.SPRAY, '#c9c6c1').box(a, b, z - 0.43, e, -1.95, -1.69, BACK | LEFT | RIGHT).box(a, a + 0.1, z - 0.43, e, -1.7, -0.1, BACK | LEFT).box(b - 0.1, b, z - 0.43, e, -1.7, -0.1, BACK | RIGHT);
  M.use(LAYER.POWDER, '#4a3f39'); for (let t = -1.62; t < -0.14; t += 0.15) M.box(a + 0.2, b - 0.2, z - 0.16, z - 0.04, t, t + 0.08, BACK | LEFT | RIGHT);
}

/** Stack of deep balconies between white frames: a pale brown panel at its left end, a gold-brown edge on the right. */
function stack(F, a, b, L, top, d = 1.7) {
  const M = F.M, e = b - 0.42, n = Math.max(1, Math.round((e - a) / 3.4));
  rooms(F, a, b, L.base, top, -d, L, { w: (b - a) / n, tint: '#5d5c5f', seed: 5, deep: 165 });
  panels(M, a, a + 1.1, L, L.base, top, -d, -0.85, '#7d6353');
  M.use(LAYER.ALU, '#b8987a').box(e, b - 0.04, L.base, top, -0.45, 0.06, SIDES).use(LAYER.SPRAY, '#7c7f83').box(e, b, L.base, top, -d, -0.45, SIDES);
  for (let k = 0; k < L.n; k++) {
    const y = level(L, k);
    if (k) edge(M, a, e, y - 0.36, y + 0.1, -d, 0.02, BACK | LEFT | RIGHT); else M.use(LAYER.SPRAY, '#c8cbcc').box(a, e, y - 0.2, y + 0.08, -d, 0.02, BACK | LEFT | RIGHT);
    M.use(LAYER.POWDER, '#83898d').box(a, e, y + 1.13, y + 1.17, -0.1, -0.05, BACK | LEFT | RIGHT);
    F.T.use(0, '#8f9ca2').rect(a, e, y + 0.1, y + 1.12, -0.08);
    for (let i = 1; i < n; i++) { const s = a + ((e - a) * i) / n; M.use(LAYER.SPRAY, '#716f70').box(s - 0.12, s + 0.12, y + 0.08, y + L.fh - 0.3, -d, -0.3, SIDES); }
  }
}

/** Open balconies at a corner: slabs with light lips, clear glass under a thin rail. `ends`: sides that are open too. */
function open(F, a, b, L, h, [ea, eb]) {
  const M = F.M, d = Math.min(2, (b - a) * 0.8), skip = BACK | (ea ? 0 : LEFT) | (eb ? 0 : RIGHT), z = h - 1.05;
  rooms(F, ea ? a + d - 0.02 : a, eb ? b - d + 0.02 : b, L.base, z, -d, L, { tint: '#6f7a82', seed: 7, deep: 160 });
  for (let k = 0; k <= L.n; k++) {
    const y = k < L.n ? level(L, k) : h - 0.12;
    if (k === L.n) { crown(M.use(LAYER.SPRAY, '#dde0e2'), a, b, z, h, -d, 0.05, skip); continue; }
    edge(M, a, b, y - 0.42, y + 0.16, -d, 0.05, skip);
    M.use(LAYER.POWDER, '#8b9296').box(a, b, y + 1.13, y + 1.17, -0.08, -0.03, BACK | LEFT | RIGHT); F.T.use(0, '#8f9ca2').rect(a, b, y + 0.16, y + 1.13, -0.06);
  }
  for (const [e, s] of [[ea, a + TUCK], [eb, b - 0.3 - TUCK]]) if (e) M.use(LAYER.SPRAY, WHITE).box(s, s + 0.3, 0, z, -0.3, 0, TOP | BOTTOM);
  for (const [e, s, side] of [[ea, a, LEFT], [eb, b - 0.04, RIGHT]]) if (!e) M.use(LAYER.SPRAY, '#c9ccce').box(s, s + 0.04, 0, z, -d, -0.03, SIDES | side); // the wall it ends at is not as deep
}

/**
 * Stack of deep balconies beside a stair slot: one gold jamb, a gold beam over the top, a thin dark post at the other end.
 * `jamb`: end with the jamb (a, b), `out`: how far it stands out, `back`: how far it reaches over the roof, `top`: its height.
 */
function portal(F, a, b, L, h, { out = 1.5, back = 1.9, top = h, color = '#c99a62', jamb = 'b', lid = 1.9 } = {}) {
  const M = F.M, w = 0.75, d = 1.9, foot = L.base - 0.55, over = top > h + 0.5, left = jamb === 'a', p = left ? a + w : a, q = left ? b : b - w, j = left ? a : b - w, e = left ? b - 0.12 : a;
  rooms(F, p, q, L.base, Math.min(top, h) - (over ? 0 : 1.1), -d, L, { w: 3.6, tint: '#6f7a82', seed: 9, deep: 175 });
  M.use(LAYER.POWDER, color).box(j, j + w, foot, top, -d, out, BACK).box(a, b, top - 0.8, top - 0.004, -Math.min(back, lid), out, BACK | LEFT | RIGHT);
  M.use(LAYER.POWDER, '#565a5e').box(e, e + 0.12, foot, top - 0.8, out - 0.55, out - 0.4, TOP | BOTTOM).use(LAYER.SPRAY, '#7b7f82').box(left ? e : e + 2 * TUCK, left ? e + 0.12 - 2 * TUCK : e + 0.12, 0, top - 0.8, -d, -0.4, SIDES);
  M.use(LAYER.SPRAY, '#b9b3ac').box(p, q, foot, L.base + 0.05, -d, out - 0.3, BACK);
  for (let k = 1; k <= L.n; k++) {
    const y = level(L, k); if (y > top - 1.4) break;
    edge(M, p, q, y - 0.4, y + 0.28, -d, out - 0.36, BACK | (left ? LEFT : RIGHT));
    M.use(LAYER.POWDER, '#6b7175').box(p, q, y + 1.33, y + 1.37, out - 0.5, out - 0.45, BACK | LEFT | RIGHT);
    F.T.use(0, '#8f9ca2').rect(p, q, y + 0.28, y + 1.33, out - 0.47);
  }
  if (!over) return;
  // the part above the roof: closed at the back, light slab inside a gold rim
  M.use(LAYER.POWDER, color).box(a, b, h - 0.5, top, -back, -back + 0.35, 0).box(j, j + w, h - 0.5, top, -back, -d, BOTTOM).box(left ? b - 0.35 : a, left ? b : a + 0.35, h - 0.5, top, -back, -d, BOTTOM);
  M.use(LAYER.SCREED, '#c6c8ca').box(a + 0.35, b - 0.35, top - 0.5, top - 0.12, -back + 0.3, -Math.min(back, lid) + 0.02, FRONT | BACK | LEFT | RIGHT);
  M.use(LAYER.SPRAY, '#8d9294').box(p, q, h - 0.5, top - 0.75, -d - 0.1, -d + 0.02, SIDES | LEFT | RIGHT);
}

/** Dark shaft between two walls: upright fins, brown pipes, a thin line at every storey. The stair towers have them too (dorm-roofs.js). `lap`: how far its sides reach behind the walls beside it. */
export function shaft(F, a, b, L, h0, h1, { deep = 0.85, face = 0, lap = 0.05 } = {}) {
  const M = F.M, w = b - a, z = face - deep, n = Math.max(1, Math.round(w / 0.44));
  M.use(LAYER.SPRAY, '#3b3d41').rect(a, b, h0, h1, z).use(LAYER.SPRAY, '#5a5d61').box(a - lap, a + 0.02, h0, h1, z, face - 0.02, SIDES | LEFT).box(b - 0.02, b + lap, h0, h1, z, face - 0.02, SIDES | RIGHT);
  for (let i = 1; i < n; i++) { const s = a + (w * i) / n; M.use(LAYER.POWDER, i % 2 ? '#5b5552' : '#4b4e53').box(s - 0.03, s + 0.03, h0, h1, z, face - 0.22, SIDES); }
  M.use(LAYER.POWDER, '#5f6165'); for (let k = -1; k <= L.n + 2; k++) { const y = level(L, k); if (y > h0 + 0.5 && y < h1 - 0.5) M.box(a, b, y - 0.06, y + 0.06, z, z + 0.3, BACK | LEFT | RIGHT); }
  if (w > 1.2) { M.use(LAYER.POWDER, '#71594a'); for (const f of w > 2 ? [0.3, 0.42, 0.72] : [0.35, 0.65]) M.box(a + w * f - 0.062, a + w * f + 0.062, h0, h1, face - 0.34, face - 0.2, SIDES); }
}

/** Stair slot: a recess over the full height, open to the sky, with the landings showing at its end. */
export const SLOT = 5;
function slot(F, a, b, L, h) {
  const M = F.M.use(LAYER.SPRAY, '#7d8285'), z = -SLOT;
  M.box(a - 0.25, a - TUCK, 0, h, z, 0, SIDES | LEFT | FRONT).box(b + TUCK, b + 0.25, 0, h, z, 0, SIDES | RIGHT | FRONT);
  const m = (a + b) / 2, w = Math.min(1.5, (b - a) * 0.4);
  M.box(a - TUCK, m - w / 2, 0, h, z, z + 0.05, SIDES | LEFT).box(m + w / 2, b + TUCK, 0, h, z, z + 0.05, SIDES | RIGHT);
  F.glass(m - w / 2, m + w / 2, 0, h, z + 0.02, { room: ROOM.STAIR, w, sh: L.fh, base: L.base, tint: '#6b757d' });
  for (let k = 0; k <= L.n; k++) M.use(LAYER.POWDER, '#7e8487').box(a, b, level(L, k) - 0.14, level(L, k) + 0.08, z, z + 0.2, BACK | LEFT | RIGHT);
  M.use(LAYER.POWDER, '#6f777c').box(a + 0.12, a + 0.24, 0, h - 0.3, z + 0.1, z + 0.2, SIDES);
  if (h > 25) return;
  M.use(LAYER.POWDER, '#a8a6a5'); for (const f of [0.2, 0.42]) M.box(a + (b - a) * f - 0.03, a + (b - a) * f + 0.03, 4.4, h - 0.3, -0.35, -0.29, SIDES); // low wings: two pipes down the front and a cream canopy over the door
  M.use(LAYER.SPRAY, '#d2c9bb').box(a, b, 4, 4.4, -1.6, 0.5, BACK);
}

/** Upper end of a front, y … h: above the roof it is only as thick as the parapet, whose coping covers it (dorm-roofs.js). */
function crown(M, a, b, y, h, t0, t1, skip = 0) { return M.box(a, b, y, h - DROP, t0, t1, BACK | TOP | skip).box(a, b, h - DROP, h, -0.25, t1, SIDES | (skip & (LEFT | RIGHT))); }

/** Closed pieces of the end walls. */
function closed(F, p, L, h) {
  const M = F.M, { k, a, b } = p, plain = h < 25 ? [LAYER.SPRAY, LOW] : [LAYER.SPRAY, WHITE];
  if (k === 'P') { const z = h > 25 ? L.base : 0; if (z) M.use(LAYER.SPRAY, FOOT).box(a, b, 0, z, -0.4, 0, BACK | BOTTOM | TOP); crown(M.use(...plain), a, b, z, h, -0.4, 0, BOTTOM); if (h > 25 && b - a > 1.5) { M.use(LAYER.POWDER, '#ccd1d5'); for (let i = 0; i < L.n; i++) M.rect(a, b, level(L, i) - 0.012, level(L, i) + 0.012, 0.005); } }
  else if (k === 'R') { panels(M, a, b, L, 0, h - 0.35, -0.4, -0.12); M.use(...plain).box(a, b, h - 0.4, h, -0.25, -0.02, BACK | TOP | LEFT | RIGHT); }
  else if (k === 'f') { shaft(F, a, b, L, 0, h - 0.35); M.use(...plain).box(a, b, h - 0.4, h, -0.85, -0.02, BACK | TOP | LEFT | RIGHT); }
  else if (k === 'z') { // strip of dark blue glass
    M.use(LAYER.GLOSS, '#262d3d').rect(a, b, 0.2, h - 0.6, -0.2).use(...plain).box(a, b, h - 0.62, h, -0.4, 0, BACK | TOP | LEFT | RIGHT).use(LAYER.POWDER, '#3a4250');
    for (let i = 0; i < L.n; i++) M.box(a, b, level(L, i) - 0.03, level(L, i) + 0.03, -0.2, -0.17, BACK | LEFT | RIGHT);
  } else if (k === 's') {
    F.glass(a, b, 0.2, h - 0.6, -0.22, { room: ROOM.STAIR, w: 3, sh: L.fh, base: L.base, tint: '#5d666c', deep: 150 });
    M.use(...plain).box(a, b, h - 0.62, h, -0.4, 0, BACK | TOP | LEFT | RIGHT).use(LAYER.POWDER, b - a > 1.2 ? '#7f868a' : PANEL);
    for (let i = 0; i < L.n; i++) { const y = level(L, i); if (b - a > 1.2) M.box(a, b, y - 0.1, y + 0.1, -0.22, -0.1, BACK | LEFT | RIGHT); else M.box(a, b, y - 0.3, y + 1.3, -0.22, -0.08, BACK | LEFT | RIGHT); } // the narrow ones: a window and a dark panel by turns
  } else {
    crown(M.use(LAYER.SPRAY, GREY), a, b, 0, h, -0.4, 0, BOTTOM).use(LAYER.POWDER, '#73787a');
    for (let i = 0; i < L.n; i += 3) M.rect(a, b, level(L, i) - 0.02, level(L, i) + 0.02, 0.006); // joints of the plaster
  }
}

/** Upright pier; down the middle of the broad white ones runs a joint. */
function pier(M, a, b, h0, h1, t0, t1, groove, skip = SIDES) {
  if (!groove) { M.box(a, b, h0, h1, t0, t1, skip); return; }
  const c = a + (b - a) * 0.54, w = 0.03;
  M.box(a, c - w, h0, h1, t0, t1, skip).box(c + w, b, h0, h1, t0, t1, skip).use(LAYER.POWDER, '#a9adb0').rect(c - w, c + w, h0, h1, t1 - 0.05);
}

/** Ground floor: piers standing under the piers above, shop fronts in the shade between them. `posts`: [from, to] of every pier. */
function foot(F, a, b, posts, { pier: tone = CREAM, beam = '#dad6d3', top = BASE } = {}) {
  const M = F.M, d = 1.51, y = top - (beam === '#dad6d3' ? 1.1 : 1.106);
  F.glass(a, b, 0.1, y, -d, { room: ROOM.SHOP, w: 4.2, sh: 4.6, base: 0, d: 8, tint: '#7f888c', seed: 3 });
  M.use(LAYER.SPRAY, beam).box(a, b, y, top - TUCK, -d, -0.01, BACK);
  for (const [p, q] of posts) { M.use(LAYER.SPRAY, tone); pier(M, p, q, 0, y, -d, -0.04, tone === CREAM && q - p > 1.6); }
  M.use(LAYER.STONE, '#7f807f'); for (const [p, q] of posts) M.box(p - 0.02, q + 0.02, 0, 0.16, -d, -0.02, BACK | BOTTOM);
  const s = [[a, a], ...posts, [b, b]];
  M.use(LAYER.POWDER, INK);
  for (let i = 1; i < s.length; i++) {
    const p = s[i - 1][1], w = s[i][0] - p; if (w < 0.6) continue;
    const n = Math.max(2, Math.round(w / 1.3));
    for (let j = 0; j <= n; j++) { const c = p + (w * j) / n; M.box(c - 0.03, c + 0.03, 0.1, y, -d, -d + 0.08, SIDES); }
    M.box(p, p + w, 2.62, 2.7, -d, -d + 0.08, BACK | LEFT | RIGHT);
  }
}

/** Wings with a slab at every storey reaching out all round: windows g, plaster piers c, brown panels e, open corner bays v. */
function ledges(F, run, L, h) {
  const M = F.M, a = run[0].a, b = run[run.length - 1].b, top = h - 0.9, posts = [];
  for (const { k, a: p, b: q } of run) {
    if (k === 'c') { M.use(LAYER.SPRAY, '#c9c8c6').box(p, q, L.base, top, -0.64, -0.12, SIDES); posts.push(q - p > 1.4 ? [(p + q) / 2 - 0.6, (p + q) / 2 + 0.6] : [p, q]); continue; }
    if (k === 'e') { panels(M, p === a ? p + TUCK : p, q === b ? q - TUCK : q, L, L.base, top, -0.64, -0.2, '#6c594e'); continue; }
    const z = k === 'v' ? -1.8 : -0.62, n = Math.max(1, Math.round((q - p) / 2.5));
    rooms(F, p, q, L.base, top, z, L, { w: (q - p) / n, seed: 6, tint: k === 'v' ? '#6f7a82' : '#8d99a2', deep: k === 'v' ? 150 : 90 });
    M.use(LAYER.POWDER, '#8e959b'); for (let i = n > 1 ? 1 : 0.5; i < n; i++) { const s = p + ((q - p) * i) / n; M.box(s - 0.035, s + 0.035, L.base, top, z, z + 0.08, SIDES); }
    if (k !== 'v') continue;
    M.use(LAYER.SPRAY, '#c9c8c6'); if (p > a) M.box(p - 0.1, p, L.base, top, z, -0.6, SIDES | LEFT); if (q < b) M.box(q, q + 0.1, L.base, top, z, -0.6, SIDES | RIGHT);
    M.use(LAYER.SPRAY, '#d0d3d4'); for (let i = 0; i <= L.n; i++) { const y = i < L.n ? level(L, i) : top + 0.1; M.box(p, q, y - 0.15, y + 0.08, z, -0.6, BACK | FRONT | LEFT | RIGHT); }
  }
  for (let k = 0; k < L.n; k++) edge(M, a, b, level(L, k) - 0.3, level(L, k) + 0.34, -0.62, 0.3, BACK, '#a7acb1');
  M.use(LAYER.SPRAY, '#d6d9db').box(a, b, top - 0.1, top + 0.2, -0.62, 0.3, BACK);
  M.use(LAYER.SPRAY, '#c0c3c3').box(a, b, top, h, -0.62, -0.28, BACK | TOP);
  foot(F, a, b, posts, { pier: '#bdbcb8', beam: '#c9c6c0' });
}

/** End wall with deep balconies whose pale parapets swing out in shallow waves; brown strips between them. */
function waves(F, a, b, L, h) {
  const M = F.M, n = Math.max(1, Math.round((b - a) / 4.9)), w = (b - a) / n, top = h - 1.05, z = -1.81, line = [];
  rooms(F, a, b, L.base, top, z, L, { w, seed: 8, tint: '#75808a', deep: 150 });
  for (let i = 1; i < n; i++) panels(M, a + i * w - 0.4, a + i * w + 0.4, L, L.base, top, z, z + 0.3);
  for (let i = 0; i <= n * 7; i++) line.push(F.pt(a + (i * w) / 7, 0.3 + 0.75 * Math.sin(((i % 7) / 7) * Math.PI) ** 0.7));
  const ring = [...line, F.pt(b, z), F.pt(a, z)];
  for (let k = 0; k <= L.n; k++) {
    const y = k < L.n ? level(L, k) : top + 0.1, up = k < L.n ? 1 : 0.35;
    M.use(LAYER.SPRAY, '#e2e5e6').sweep(line, [[0, y - 0.25], [0, y + up], [-0.12, y + up], [-0.12, y + 0.04]], { smooth: true, caps: true });
    M.use(LAYER.SCREED, '#b9bcbd').cap(ring, [], y + 0.05).use(LAYER.POWDER, '#d9dcdc').cap(ring, [], y - 0.25, { up: false });
  }
  crown(F.M.use(LAYER.SPRAY, WHITE), a, b, top, h, z, -0.1); // F.M: sweep() and cap() leave the frame of the wall
  foot(F, a, b, [[a, a + 0.9], [b - 0.9, b]]);
}

const FRAME = 'wWAbiokrdnp', LEDGE = 'cgev'; // pieces that belong together under one beam
const PIER = { w: [LAYER.SPRAY, WHITE, 0.02, true], W: [LAYER.SPRAY, WHITE, 0.02, true], A: [LAYER.SPRAY, LILAC, -0.1], p: [LAYER.SPRAY, LOW, 0] };

/** Everything between two closed or hidden stretches: frame, piers, bays, brown panels, bands, roof beam and ground floor. The low wings (p) are plastered. */
function grid(F, run, L, h, { bands, flush }) {
  const M = F.M, a = run[0].a, b = run[run.length - 1].b, low = run.some((p) => p.k === 'p'), top = h - (low ? 1.5 : flush ? 1.05 : 1.2), posts = [];
  const e = flush ? [-0.08, 0.84] : [0.38, 0.32], band = (p, q, t) => { for (const k of bands) M.use(LAYER.SPRAY, WHITE).box(p, q, level(L, k) - e[0], level(L, k) + e[1], -0.5, t, BACK | LEFT | RIGHT); }; // the bands of the younger blocks lie in front of the balustrades
  for (let i = 0; i < run.length; i++) {
    const p = run[i];
    if (PIER[p.k]) {
      const [layer, tone, t, groove] = PIER[p.k];
      M.use(layer, tone); pier(M, p.a, p.b, L.base, top, -DEEP, t, groove && p.b - p.a > 1, BACK | TOP); // it stands out over the beam below it
      posts.push([p.a, p.b]);
    } else if ('rdn'.includes(p.k)) {
      const parts = []; let j = i;
      for (; j < run.length && 'rdn'.includes(run[j].k); j++) { const { k, a: u, b: v } = run[j], w = (v - u) * 0.28; if (k === 'n') parts.push(['r', u, u + w], ['d', u + w, v - w], ['r', v - w, v]); else parts.push([k, u, v]); }
      louvres(F, parts, L, h, bands, e); i = j - 1; for (const s of [parts[0][1] + 0.35, run[i].b - 0.35]) posts.push([s - 0.35, s + 0.35]);
    } else if (low) loggias(F, p.a, p.b, L, top, p.k);
    else if (flush) balconies(F, p.a, p.b, L, top, { line: p.k });
    else { windows(F, p.a, p.b, L, top, bands, e, p.k); band(p.a, p.b, 0.02); }
  }
  if (low) { crown(M.use(LAYER.SPRAY, '#cac8c7'), a, b, top, h, -DEEP, 0.04); foot(F, a, b, posts, { pier: LOW, beam: '#b1b1ae' }); return; }
  if (flush) band(a, b, -0.02);
  else { M.use(LAYER.POWDER, '#c9cbcc'); for (const k of bands) for (const y of [level(L, k) - e[0], level(L, k) + e[1]]) M.rect(a, b, y - 0.012, y + 0.012, 0.026); M.rect(a, b, h - 0.52, h - 0.496, flush ? 0.056 : 0.026); } // joints of the render along the bands
  crown(M.use(LAYER.SPRAY, WHITE), a, b, top, h, -DEEP, flush ? 0.05 : 0.02);
  foot(F, a, b, posts);
}

/** Short forms for walls whose rhythm could not be measured: L low wing, S wing with slabs. */
function expand({ k, a, b }, step) {
  if (k === 'L') { const w = 1.4, n = Math.max(1, Math.round((b - a - w) / step)), d = (b - a - w) / n; return Array.from({ length: 2 * n + 1 }, (_, i) => (i % 2 ? { k: 'i', a: a + ((i - 1) / 2) * d + w, b: a + ((i + 1) / 2) * d } : { k: 'p', a: a + (i / 2) * d, b: a + (i / 2) * d + w })); }
  const n = Math.max(1, Math.round((b - a) / 3.5)), d = (b - a) / n; return Array.from({ length: 2 * n }, (_, i) => ({ k: 'gc'[i % 2], a: a + (i / 2) * d, b: a + ((i + 1) / 2) * d }));
}

/**
 * One wall. `spec`: its pieces; bands: storeys with a white band; flush: bays of the younger blocks; step: bay of the
 * low wings; portal: measures of the gold frames; ends: which of its two ends continue as open balconies round the corner;
 * cut: at which end a corner is taken out of the building; inner: which end lies in the inner corner of such a place.
 */
export function front(F, spec, h, { bands = [], flush = false, step = 4.55, portal: frame = null, ends = [false, false], cut = [false, false], inner = [false, false] } = {}) {
  const L = storeys(h), list = pieces(spec, F.len).flatMap((p) => (p.k === 'L' || p.k === 'S' ? expand(p, step) : p)), found = list.map((p) => ({ ...p }));
  found.forEach(({ k }, i) => { // at a corner the side of a pier stands back behind the wall round it; where another volume stands in front, the wall runs on into that
    if (k === '-') return;
    if (!i || found[i - 1].k === '-') list[i].a += !i && inner[0] ? -0.4 : !i || (i === 1 && cut[0]) ? TUCK / 2 : -INTO;
    if (i === found.length - 1 || found[i + 1].k === '-') list[i].b -= i === found.length - 1 && inner[1] ? -0.4 : i === found.length - 1 || (i === found.length - 2 && cut[1]) ? TUCK / 2 : -INTO;
  });
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    const set = [FRAME, LEDGE].find((q) => q.includes(p.k));
    if (set) { let j = i; while (j + 1 < list.length && set.includes(list[j + 1].k)) j++; const run = list.slice(i, j + 1); if (set === LEDGE) ledges(F, run, L, h); else grid(F, run, L, h, { bands, flush }); i = j; continue; }
    const { a, b } = p, end = [[a, a + 0.4], [b - 0.4, b]];
    if (p.k === 'B') { stack(F, a, b, L, h - 1.05); slats(F, a, b, h - 0.85, h); foot(F, a, b, end); }
    else if (p.k === 'q') { open(F, a, b, L, h, [ends[0] && i === 0, ends[1] && i === list.length - 1]); foot(F, a, b, []); }
    else if (p.k === 'G') { portal(F, a, b, L, h, frame || {}); foot(F, a, b, end); }
    else if (p.k === 'x') slot(F, a, b, L, h);
    else if (p.k === 'V') waves(F, a, b, L, h);
    else if (p.k !== '-') {
      closed(F, p, L, h);
      if (flush || h < 25) for (const [q, s, side] of [[list[i - 1], a, RIGHT], [list[i + 1], b - 0.05, LEFT]]) if (q && 'biok'.includes(q.k)) F.M.use(LAYER.SPRAY, GREY).box(s, s + 0.05, L.base, h - DROP, -DEEP, -0.4, SIDES | FRONT | side); // the balconies beside it are deeper than it is thick
    }
  }
  return found;
}
