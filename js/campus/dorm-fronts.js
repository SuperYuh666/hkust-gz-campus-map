// Façades of the residences. A front is a row of upright pieces; which piece ends where was measured on straight-on
// views of the capture and is written down in data/dorm-plan.js. This module gives every piece its shape and depth:
// balconies behind grey balustrades, white frames with a band every few storeys, pairs of rust-brown louvres that stand
// out from the wall with ledges for equipment between them, open balcony stacks, gold portals, stair slots, end walls.
//
// Depths t are measured from the outer face of the frame, which is also the edge of the roof seen from above.
import { LAYER, ROOM, FRONT, BACK, TOP, BOTTOM, LEFT, RIGHT } from '../build/facade.js';
import { roomAttr } from '../materials/glass.js';

const WHITE = '#eceff1', LILAC = '#c4c8d1', GOLD = '#b98d4c', BLUSH = '#e4dbd3', CREAM = '#d9d3cb', INK = '#3b4146', LOW = '#bdbbb6';
export const GREY = '#9da2a5', RUST = '#745a4d';
const BASE = 5, FLOOR = 3.3, DEEP = 1.25;
const SIDES = BACK | TOP | BOTTOM;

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
function rooms(F, a, b, h0, h1, t, L, { room = ROOM.DORM, w = 3.7, d = 6, tint = '#8d99a2', seed = 0 } = {}) {
  const n = Math.max(1, Math.round((b - a) / w)), W = Math.ceil(((b - a) / n) * 10 - 1e-6) / 10, H = Math.round(L.fh * 20) / 20, k = (F.u0 + Math.round(a * 3)) % 50, v = (h) => ((h - L.base) / L.fh) * H;
  F.G.use(0, tint).roomType(roomAttr(room, W, H, d, seed)).quad([a, h0, t], [b, h0, t], [b, h1, t], [a, h1, t], [[k * W, v(h0)], [(k + n) * W, v(h0)], [(k + n) * W, v(h1)], [k * W, v(h1)]]);
}

/** Column of balconies: slab, grey balustrade with a light rail, sliding doors in the shade behind. */
function balconies(F, a, b, L, top, { gold = false, rail = '#d3d8da' } = {}) {
  const M = F.M, m = (a + b) / 2;
  rooms(F, a, b, L.base, top, -DEEP, L, { seed: 1 });
  M.use(LAYER.PLAIN, '#4a5157'); for (const s of b - a > 2.2 ? [a + 0.08, m, b - 0.08] : [m]) M.box(s - 0.035, s + 0.035, L.base, top, -DEEP, -DEEP + 0.06, SIDES);
  for (let k = 0; k < L.n; k++) {
    const y = level(L, k);
    M.use(LAYER.STUCCO, '#878c90').box(a, b, y - 0.36, y, -DEEP, -0.16, BACK | LEFT | RIGHT);
    M.use(LAYER.GLOSS, '#6b7278', 0.12).rect(a, b, y, y + 1.12, -0.17);
    M.use(LAYER.PLAIN, rail).box(a, b, y + 1.1, y + 1.17, -0.25, -0.12, BACK | LEFT | RIGHT);
  }
  if (gold) M.use(LAYER.PLAIN, GOLD).box(m - 0.1, m + 0.1, L.base, top, -0.12, 0, SIDES);
}

/** Flush windows between the piers of the younger blocks: dark glass from band to band, floors only as thin lines. */
function windows(F, a, b, L, top) {
  const M = F.M, m = (a + b) / 2, t = -0.5;
  rooms(F, a, b, L.base, top, t, L, { seed: 3, tint: '#808c96' });
  M.use(LAYER.PLAIN, '#4d555b').box(m - 0.035, m + 0.035, L.base, top, t, t + 0.06, SIDES);
  for (let k = 0; k < L.n; k++) { const y = level(L, k); M.use(LAYER.PLAIN, '#59626a').box(a, b, y - 0.14, y + 0.1, t, t + 0.12, BACK | LEFT | RIGHT); M.use(LAYER.PLAIN, '#7d868c').box(a, b, y + 1.04, y + 1.08, t + 0.04, t + 0.09, BACK | LEFT | RIGHT); }
}

/** Rust-brown louvres standing out from the wall, and between them bays with ledges for air-conditioning units. `parts`: [kind, from, to]. */
function louvres(F, parts, L, h, bands) {
  const M = F.M, top = h - 1, a = parts[0][1], b = parts[parts.length - 1][2];
  for (const [kind, p, q] of parts) {
    if (kind === 'r') { M.use(LAYER.LOUVER, RUST).box(p, q, L.base - 0.05, top, -DEEP, 0.6, SIDES); continue; }
    const w = q - p;
    rooms(F, p, q, L.base, top, -DEEP, L, { seed: 2, tint: '#75818a' });
    for (let k = 0; k < L.n; k++) {
      const y = level(L, k), c = p + w * (0.3 + 0.4 * M.rand());
      if (k && !bands.includes(k)) M.use(LAYER.STUCCO, '#d5d8da').box(p + 0.02, q - 0.02, y - 0.13, y + 0.09, -DEEP, 0.44, BACK | LEFT | RIGHT);
      if (w > 1.3 && M.rand() < 0.8) M.use(LAYER.PLAIN, '#a3aaae', 0.12).box(c - 0.42, c + 0.42, y + 0.14, y + 0.76, -0.62, -0.26, BACK | BOTTOM).use(LAYER.PLAIN, '#454c52').rect(c - 0.32, c + 0.1, y + 0.24, y + 0.66, -0.255);
    }
    for (const k of bands) { const y = level(L, k); M.use(LAYER.STUCCO, '#e6ddd5').box(p, q, y - 0.42, y + 0.28, -0.2, 0.56, BACK | LEFT | RIGHT); }
  }
  M.use(LAYER.STUCCO, BLUSH).box(a - 0.05, b + 0.05, h - 1.05, h - 0.04, -0.1, 0.72, BACK).box(a - 0.05, b + 0.05, L.base - 0.38, L.base, -0.1, 0.68, BACK);
}

/** Stack of deep balconies between white frames: bright slab edges, a brown strip on the right. */
function stack(F, a, b, L, top, d = 1.7) {
  const M = F.M, n = Math.max(1, Math.round((b - a) / 3.4));
  rooms(F, a, b, L.base, top, -d, L, { w: (b - a) / n, tint: '#6f7a82', seed: 5 });
  M.use(LAYER.LOUVER, RUST).box(b - 0.5, b, L.base, top, -d, 0.04, SIDES).use(LAYER.PLAIN, '#a47a4c').box(b - 0.03, b + 0.05, L.base, top, -0.3, 0.07, SIDES);
  for (let k = 0; k < L.n; k++) {
    const y = level(L, k);
    M.use(LAYER.STUCCO, '#e0e3e5').box(a, b - 0.5, y - 0.2, y + 0.08, -d, 0.02, BACK | LEFT | RIGHT);
    M.use(LAYER.PLAIN, '#c9ced1').box(a, b - 0.5, y + 1.07, y + 1.13, -0.1, -0.03, BACK | LEFT | RIGHT);
    F.T.use(0, '#c4d0d4').rect(a, b - 0.5, y + 0.1, y + 1.06, -0.07);
    for (let i = 1; i < n; i++) { const s = a + ((b - a - 0.5) * i) / n; M.use(LAYER.STUCCO, '#8f9496').box(s - 0.12, s + 0.12, y + 0.08, y + L.fh - 0.2, -d, -0.3, SIDES); }
  }
}

/** Open balconies at a corner: slabs and thin rails, nothing in front of them. `ends`: sides that are open too. */
function open(F, a, b, L, h, [ea, eb]) {
  const M = F.M, d = Math.min(2, (b - a) * 0.8), skip = BACK | (ea ? 0 : LEFT) | (eb ? 0 : RIGHT), z = h - 1.05;
  rooms(F, ea ? a + d : a, eb ? b - d : b, L.base, z, -d, L, { tint: '#6f7a82', seed: 7 });
  for (let k = 0; k <= L.n; k++) {
    const y = k < L.n ? level(L, k) : h - 0.12;
    M.use(LAYER.STUCCO, '#dde0e2').box(a, b, k < L.n ? y - 0.22 : z, y + 0.1, -d, 0.05, skip);
    if (k < L.n) { M.use(LAYER.PLAIN, '#b9c0c4'); for (const q of [0.45, 0.78, 1.1]) M.box(a, b, y + q - 0.02, y + q + (q > 1 ? 0.03 : 0), -0.06, -0.01, BACK | LEFT | RIGHT); }
  }
  for (const [e, s] of [[ea, a], [eb, b - 0.3]]) if (e) M.use(LAYER.PANEL, WHITE).box(s, s + 0.3, 0, z, -0.3, 0, TOP | BOTTOM);
}

/** Gold frame round a stack of balconies. `out`: how far it stands out, `back`: how far it reaches over the roof, `top`: its height. */
function portal(F, a, b, L, h, { out = 1.5, back = 1.9, top = h, color = '#c99a62' } = {}) {
  const M = F.M, w = 0.45, d = 1.9, foot = L.base - 0.55, over = top > h + 0.5;
  rooms(F, a + w, b - w, L.base, Math.min(top, h) - (over ? 0 : 1.1), -d, L, { w: 3.6, tint: '#6f7a82', seed: 9 });
  M.use(LAYER.PLAIN, color).box(a, a + w, foot, top, -d, out, BACK | BOTTOM).box(b - w, b, foot, top, -d, out, BACK | BOTTOM).box(a, b, top - 1.15, top, -Math.min(back, 1.9), out, BACK | LEFT | RIGHT);
  M.use(LAYER.STUCCO, '#dcc6ab').box(a, b, foot, L.base + 0.05, -d, out, BACK);
  for (let k = 1; k <= L.n; k++) {
    const y = level(L, k); if (y > top - 1.4) break;
    M.use(LAYER.STUCCO, '#dfe2e4').box(a + w, b - w, y - 0.2, y + 0.08, -d, out - 0.4, BACK | LEFT | RIGHT);
    M.use(LAYER.PLAIN, '#aab1b5').box(a + w, b - w, y + 1.06, y + 1.12, out - 0.52, out - 0.45, BACK | LEFT | RIGHT);
    F.T.use(0, '#b9c6cb').rect(a + w, b - w, y + 0.1, y + 1.06, out - 0.48);
  }
  if (!over) return;
  // the part above the roof: closed at the back, light slab inside a gold rim
  M.use(LAYER.PLAIN, color).box(a, b, h - 0.5, top, -back, -back + 0.35, 0).box(a, a + w, h - 0.5, top, -back, -d, BOTTOM).box(b - w, b, h - 0.5, top, -back, -d, BOTTOM);
  M.use(LAYER.SCREED, '#c6c8ca').box(a + w, b - w, top - 0.5, top - 0.12, -back + 0.3, -Math.min(back, 1.9) + 0.02, FRONT | BACK | LEFT | RIGHT);
  M.use(LAYER.STUCCO, '#8d9294').box(a + w, b - w, h - 0.5, top - 1.1, -d - 0.1, -d + 0.02, SIDES | LEFT | RIGHT);
}

/** Stair slot: a recess over the full height, open to the sky, with the landings showing at its end. */
export const SLOT = 5;
function slot(F, a, b, L, h) {
  const M = F.M.use(LAYER.STUCCO, '#8a8f91'), z = -SLOT;
  M.box(a - 0.25, a, 0, h, z, 0, BACK | BOTTOM | LEFT | FRONT).box(b, b + 0.25, 0, h, z, 0, BACK | BOTTOM | RIGHT | FRONT);
  const m = (a + b) / 2, w = Math.min(1.5, (b - a) * 0.4);
  M.box(a, m - w / 2, 0, h, z, z + 0.05, BACK | BOTTOM | LEFT | RIGHT).box(m + w / 2, b, 0, h, z, z + 0.05, BACK | BOTTOM | LEFT | RIGHT);
  F.glass(m - w / 2, m + w / 2, 0, h, z + 0.02, { room: ROOM.STAIR, w, sh: L.fh, base: L.base, tint: '#6b757d' });
  for (let k = 0; k <= L.n; k++) M.use(LAYER.PLAIN, '#7e8487').box(a, b, level(L, k) - 0.14, level(L, k) + 0.08, z, z + 0.2, BACK | LEFT | RIGHT);
  M.use(LAYER.PLAIN, '#6f777c').box(a + 0.12, a + 0.24, 0, h - 0.3, z + 0.1, z + 0.2, SIDES);
}

/** Closed pieces of the end walls. */
function closed(F, p, L, h) {
  const M = F.M, { k, a, b } = p, plain = h < 25 ? [LAYER.STUCCO, LOW] : [LAYER.PANEL, WHITE];
  if (k === 'P') M.use(...plain).box(a, b, 0, h, -0.4, 0, BACK | BOTTOM);
  else if (k === 'R') M.use(LAYER.LOUVER, RUST).box(a, b, 0, h - 0.35, -0.4, -0.12, BACK | BOTTOM | LEFT | RIGHT).use(...plain).box(a, b, h - 0.4, h, -0.4, -0.02, BACK | LEFT | RIGHT);
  else if (k === 's') {
    F.glass(a, b, 0.2, h - 0.6, -0.22, { room: ROOM.STAIR, w: 3, sh: L.fh, base: L.base, tint: '#76828b' });
    M.use(...plain).box(a, b, h - 0.62, h, -0.4, 0, BACK | LEFT | RIGHT).use(LAYER.PLAIN, '#aeb5b9');
    for (let i = 0; i < L.n; i++) M.box(a, b, level(L, i) - 0.1, level(L, i) + 0.1, -0.22, -0.1, BACK | LEFT | RIGHT);
  } else {
    M.use(LAYER.STUCCO, GREY).box(a, b, 0, h, -0.4, 0, BACK | BOTTOM).use(LAYER.PLAIN, '#7b8082');
    for (let i = 0; i < L.n; i += 3) M.rect(a, b, level(L, i) - 0.02, level(L, i) + 0.02, 0.006); // joints of the plaster
  }
}

/** Ground floor: piers standing under the piers above, shop fronts in the shade between them. `posts`: [from, to] of every pier. */
function foot(F, a, b, posts, { pier = CREAM, beam = '#e5e1da', top = BASE } = {}) {
  const M = F.M, d = 1.5, y = top - 1.1;
  F.glass(a, b, 0.1, y, -d, { room: ROOM.SHOP, w: 4.2, sh: 4.6, base: 0, d: 8, tint: '#9aa3a6', seed: 3 });
  M.use(LAYER.STUCCO, beam).box(a, b, y, top, -d, -0.01, BACK);
  M.use(LAYER.STUCCO, pier); for (const [p, q] of posts) M.box(p, q, 0, y, -d, -0.04, SIDES);
  M.use(LAYER.STONE, '#7f807f'); for (const [p, q] of posts) M.box(p - 0.02, q + 0.02, 0, 0.16, -d, -0.02, BACK | BOTTOM);
  const s = [[a, a], ...posts, [b, b]];
  M.use(LAYER.PLAIN, INK);
  for (let i = 1; i < s.length; i++) {
    const p = s[i - 1][1], w = s[i][0] - p; if (w < 0.6) continue;
    const n = Math.max(2, Math.round(w / 1.3));
    for (let j = 0; j <= n; j++) { const c = p + (w * j) / n; M.box(c - 0.03, c + 0.03, 0.1, y, -d, -d + 0.08, SIDES); }
    M.box(p, p + w, 2.62, 2.7, -d, -d + 0.08, BACK | LEFT | RIGHT);
  }
}

/** Wings with a thin slab at every storey reaching out all round: windows g, plaster piers c, rust strips e, open corner bays v. */
function ledges(F, run, L, h) {
  const M = F.M, a = run[0].a, b = run[run.length - 1].b, top = h - 0.9, posts = [];
  for (const { k, a: p, b: q } of run) {
    if (k === 'c') { M.use(LAYER.STUCCO, '#b7b6b4').box(p, q, L.base, top, -0.64, -0.12, SIDES); posts.push(q - p > 1.4 ? [(p + q) / 2 - 0.6, (p + q) / 2 + 0.6] : [p, q]); continue; }
    if (k === 'e') { M.use(LAYER.LOUVER, RUST).box(p, q, L.base, top, -0.64, -0.2, SIDES); continue; }
    const z = k === 'v' ? -1.8 : -0.62, n = Math.max(1, Math.round((q - p) / 2.5));
    rooms(F, p, q, L.base, top, z, L, { w: (q - p) / n, seed: 6, tint: k === 'v' ? '#6f7a82' : '#8d99a2' });
    M.use(LAYER.PLAIN, '#4d555b'); for (let i = n > 1 ? 1 : 0.5; i < n; i++) { const s = p + ((q - p) * i) / n; M.box(s - 0.03, s + 0.03, L.base, top, z, z + 0.06, SIDES); }
    if (k !== 'v') continue;
    M.use(LAYER.STUCCO, '#b7b6b4'); if (p > a) M.box(p - 0.1, p, L.base, top, z, -0.6, SIDES | LEFT); if (q < b) M.box(q, q + 0.1, L.base, top, z, -0.6, SIDES | RIGHT);
    M.use(LAYER.STUCCO, '#d0d3d4'); for (let i = 0; i <= L.n; i++) { const y = i < L.n ? level(L, i) : top + 0.1; M.box(p, q, y - 0.15, y + 0.08, z, -0.6, BACK | FRONT | LEFT | RIGHT); }
  }
  for (let k = 0; k <= L.n; k++) {
    const y = k < L.n ? level(L, k) : top + 0.1;
    M.use(LAYER.STUCCO, '#dcdfe0').box(a, b, y - 0.2, y + 0.1, -0.62, 0.3, BACK);
    if (k < L.n) { M.use(LAYER.PLAIN, '#aab1b5'); for (const q of [0.5, 0.8, 1.08]) M.box(a, b, y + q - 0.015, y + q + 0.02, 0.2, 0.24, BACK | LEFT | RIGHT); }
  }
  M.use(LAYER.STUCCO, '#c0c3c3').box(a, b, top, h, -0.62, -0.28, BACK);
  foot(F, a, b, posts, { pier: '#b4b4b0', beam: '#c3c4c1' });
}

/** End wall with deep balconies whose pale parapets swing out in shallow waves; rust strips between them. */
function waves(F, a, b, L, h) {
  const M = F.M, n = Math.max(1, Math.round((b - a) / 4.9)), w = (b - a) / n, top = h - 1.05, z = -1.8, line = [];
  rooms(F, a, b, L.base, top, z, L, { w, seed: 8, tint: '#75808a' });
  M.use(LAYER.LOUVER, RUST); for (let i = 1; i < n; i++) M.box(a + i * w - 0.4, a + i * w + 0.4, L.base, top, z, z + 0.3, SIDES);
  for (let i = 0; i <= n * 7; i++) line.push(F.pt(a + (i * w) / 7, 0.3 + 0.75 * Math.sin(((i % 7) / 7) * Math.PI) ** 0.7));
  const ring = [...line, F.pt(b, z), F.pt(a, z)];
  for (let k = 0; k <= L.n; k++) {
    const y = k < L.n ? level(L, k) : top + 0.1, up = k < L.n ? 1 : 0.35;
    M.use(LAYER.STUCCO, '#e2e5e6').sweep(line, [[0, y - 0.25], [0, y + up], [-0.12, y + up], [-0.12, y + 0.04]], { smooth: true, caps: true });
    M.use(LAYER.SCREED, '#b9bcbd').cap(ring, [], y + 0.05).use(LAYER.PLAIN, '#d9dcdc').cap(ring, [], y - 0.25, { up: false });
  }
  M.use(LAYER.PANEL, WHITE).box(a, b, top, h, z, -0.1, BACK);
  foot(F, a, b, [[a, a + 0.9], [b - 0.9, b]]);
}

/** Everything between two closed or hidden stretches: frame, piers, bays, louvres, bands, roof beam and ground floor. The low wings (p) are plastered. */
function grid(F, run, L, h, { bands, flush }) {
  const M = F.M, a = run[0].a, b = run[run.length - 1].b, low = run.some((p) => p.k === 'p'), top = h - (low ? 1.5 : 1.05), posts = [];
  for (let i = 0; i < run.length; i++) {
    const p = run[i];
    if ('wWAp'.includes(p.k)) {
      M.use(...{ w: [LAYER.PANEL, WHITE], W: [LAYER.PANEL, WHITE], A: [LAYER.STUCCO, LILAC], p: [LAYER.STUCCO, LOW] }[p.k]).box(p.a, p.b, L.base, top, -DEEP, { w: 0.05, W: 0.02, A: -0.1, p: 0 }[p.k], SIDES);
      posts.push([p.a, p.b]);
    } else if ('rdn'.includes(p.k)) {
      const parts = []; let j = i;
      for (; j < run.length && 'rdn'.includes(run[j].k); j++) { const { k, a: u, b: v } = run[j], w = (v - u) * 0.28; if (k === 'n') parts.push(['r', u, u + w], ['d', u + w, v - w], ['r', v - w, v]); else parts.push([k, u, v]); }
      louvres(F, parts, L, h, bands); i = j - 1; for (const s of [parts[0][1] + 0.35, run[i].b - 0.35]) posts.push([s - 0.35, s + 0.35]);
    } else if (flush) windows(F, p.a, p.b, L, top); else balconies(F, p.a, p.b, L, top, { gold: p.k === 'o', ...(low && { rail: '#dcdedd' }) });
  }
  if (low) { M.use(LAYER.STUCCO, '#c6c5c1').box(a, b, top, h, -DEEP, 0.04, BACK); foot(F, a, b, posts, { pier: LOW, beam: '#c6c4bf' }); return; }
  const e = flush ? [0.3, 0.2] : [0.45, 0.3];
  for (const k of bands) M.use(LAYER.PANEL, WHITE).box(a, b, level(L, k) - e[0], level(L, k) + e[1], -0.5, -0.02, BACK | LEFT | RIGHT);
  M.use(LAYER.PANEL, WHITE).box(a, b, top, h, -DEEP, 0.05, BACK);
  foot(F, a, b, posts);
}

/** Short forms for walls whose rhythm could not be measured: L low wing, S wing with slabs. */
function expand({ k, a, b }, step) {
  if (k === 'L') { const w = 1.4, n = Math.max(1, Math.round((b - a - w) / step)), d = (b - a - w) / n; return Array.from({ length: 2 * n + 1 }, (_, i) => (i % 2 ? { k: 'o', a: a + ((i - 1) / 2) * d + w, b: a + ((i + 1) / 2) * d } : { k: 'p', a: a + (i / 2) * d, b: a + (i / 2) * d + w })); }
  const n = Math.max(1, Math.round((b - a) / 3.5)), d = (b - a) / n; return Array.from({ length: 2 * n }, (_, i) => ({ k: 'gc'[i % 2], a: a + (i / 2) * d, b: a + ((i + 1) / 2) * d }));
}

/**
 * One wall. `spec`: its pieces; bands: storeys with a white band; flush: windows instead of balconies; step: bay of the
 * low wings; portal: measures of the gold frames; ends: which of its two ends continue as open balconies round the corner.
 */
export function front(F, spec, h, { bands = [], flush = false, step = 4.55, portal: frame = null, ends = [false, false] } = {}) {
  const L = storeys(h), list = pieces(spec, F.len).flatMap((p) => (p.k === 'L' || p.k === 'S' ? expand(p, step) : p));
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    const set = ['wWAbordnp', 'cgev'].find((q) => q.includes(p.k));
    if (set) { let j = i; while (j + 1 < list.length && set.includes(list[j + 1].k)) j++; const run = list.slice(i, j + 1); if (set[0] === 'c') ledges(F, run, L, h); else grid(F, run, L, h, { bands, flush }); i = j; continue; }
    const { a, b } = p, end = [[a, a + 0.4], [b - 0.4, b]];
    if (p.k === 'B') { stack(F, a, b, L, h - 1.05); F.M.use(LAYER.PANEL, WHITE).box(a, b, h - 1.05, h, -1.7, 0.05, BACK); foot(F, a, b, end); }
    else if (p.k === 'q') { open(F, a, b, L, h, [ends[0] && i === 0, ends[1] && i === list.length - 1]); foot(F, a, b, []); }
    else if (p.k === 'G') { portal(F, a, b, L, h, frame || {}); foot(F, a, b, end); }
    else if (p.k === 'x') slot(F, a, b, L, h);
    else if (p.k === 'V') waves(F, a, b, L, h);
    else if (p.k !== '-') closed(F, p, L, h);
  }
  return list;
}
