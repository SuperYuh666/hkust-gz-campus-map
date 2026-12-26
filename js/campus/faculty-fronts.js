// Façades of the faculty housing. A wall consists of strips that run from the first floor to the roof: rust panels, columns
// of small windows between grey spandrels, loggias, grey cladding. White frames two storeys high stand in front of them;
// open galleries have no frames. Order and widths of the strips are read off the reference views where those show the wall
// (FRONTS in data/faculty-plan.js), elsewhere they are typical.
import { LAYER, ROOM, FRONT, BACK, TOP, BOTTOM, LEFT, RIGHT } from '../build/facade.js';

export const WHITE = '#e9ebec', OLIVE = '#93958e', LEDGE = '#aeafa6', RUST = '#836361', INK = '#3a4045', BEIGE = '#bab6af', BAND = '#d9d0c4';
const GROOVE = '#8b9093', SLATE = '#54606b', CLAD = '#7d7c81', SPANDREL = '#8f8a8c', BEAM = '#99a0a5', SHELL = '#5a595b', LIGHT = '#9ca1a3', RAIL = '#8f9698', DEEP = '#2c3034';
export const hash = (a, b = 0, c = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };
const G = 0.1, W = 0.34, D = 0.62; // half the groove between two frames, width and depth of a frame

/**
 * Strips along a wall of length L: [kind, from, to]. spec: 'r2.4 w1.1 o6.3 …', letters and widths in metres; a last one
 * without a width takes what is left. r rust, k slate, c grey cladding, l narrow lights in the cladding, w windows, o loggia,
 * G open gallery, P broad pier, W wall with windows between slab edges, O front of open decks, f light frame, q light
 * plaster, C cladding without frames, D deck two storeys high with galleries above it.
 */
export function strips(spec, L, seed) {
  const out = []; let s = 0;
  const put = (k, w) => { const e = Math.min(L, s + w); if (e - s > 0.05) out.push([k, s, e]); s += w; };
  for (const q of spec ? spec.split(' ') : []) put(q[0], +q.slice(1) || L);
  for (let i = 0; s < L - 0.05; i++) { const h = hash(seed, i); if (i % 2) put('r', 0.9 + 1.3 * h); else if (h > 0.8 && L - s > 6) put('o', 3.4 + 2 * hash(seed, i, 1)); else put('w', 1.5 + 1.9 * h); }
  return out;
}

/** Glass balustrade with its rail: hardly more than a grey shimmer in front of the dark recess. */
const balustrade = (F, a, b, z, t, skip = LEFT | RIGHT) => { F.T.use(44, '#77858b').rect(a, b, z + 0.1, z + 1.03, t); F.M.use(LAYER.PLAIN, RAIL).box(a, b, z + 1.02, z + 1.07, t - 0.03, t + 0.03, skip); };
/** Back wall of a recess: dark doors, a lit room behind one of three. */
function recess(F, a, b, z0, z1, t, seed, room = ROOM.DORM) {
  const n = Math.max(1, Math.round((b - a) / 1.6)), u = (b - a) / n, k = Math.floor(3 * hash(seed, 5)); F.M.use(LAYER.PLAIN, DEEP).rect(a, b, z0, z1, t);
  for (let i = k; i < n; i += 3) F.glass(a + i * u, a + (i + 1) * u, z0, z1, t + 0.03, { room, w: u, sh: z1 - z0, base: z0, d: 4.5, tint: '#4f595e', seed: Math.floor(seed * 40) + i });
}

const PANEL = { r: [LAYER.STUCCO, RUST, -0.24], k: [LAYER.STUCCO, SLATE, -0.24], c: [LAYER.STUCCO, CLAD, -0.3], l: [LAYER.STUCCO, CLAD, -0.3], f: [LAYER.STUCCO, LIGHT, 0.08], q: [LAYER.STUCCO, '#8f9b9f', 0] };

/** One strip between two heights; sh: storey height, open: it stands free above the roof terrace, low: it is part of the ground floor. */
export function strip(F, kind, a, b, z0, z1, { sh, open = false, low = false, seed = 0 }) {
  const M = F.M, n = Math.max(1, Math.round((z1 - z0) / sh)), q = PANEL[kind];
  if (q) {
    if (open && kind === 'l') return;
    M.use(q[0], q[1], kind === 'r' ? 0.08 : 0.03).box(a, b, z0, open ? z1 - 0.44 : z1, kind === 'f' ? -0.5 : -0.56, q[2], (open ? 0 : BACK) | TOP | BOTTOM);
    if (kind === 'l') for (let i = 0; i < n; i++) { const z = z0 + i * sh, m = (a + b) / 2; M.use(LAYER.PLAIN, '#a2a6a8').box(m - 0.24, m + 0.24, z + 0.75, z + 2.65, -0.3, -0.2, BACK); F.glass(m - 0.18, m + 0.18, z + 0.85, z + 2.55, -0.19, { room: ROOM.STAIR, w: 2, sh, base: z0, d: 3, tint: '#5f696e' }); }
    if (kind === 'c' && !open) { M.use(LAYER.PLAIN, '#8d8d92'); const k = Math.round((b - a) / 1.75); for (let i = 1; i < k; i++) M.rect(a + ((b - a) * i) / k - 0.02, a + ((b - a) * i) / k + 0.02, z0, z1, -0.295); }
    return;
  }
  if (open) return;
  if (kind === 'w') windows(F, a, b, z0, z1, n, sh, seed, low ? [0.55, 2.55] : [1.1, 2.65]);
  else if (kind === 'o' && low) { // recess under the balconies
    F.glass(a, b, z0, z1, -2.4, { room: ROOM.LOBBY, w: 3, sh, base: z0, d: 5, tint: '#59636a' });
    M.use(LAYER.STUCCO, SHELL).box(a, a + 0.12, z0, z1, -2.4, -0.3, BACK | TOP | BOTTOM).box(b - 0.12, b, z0, z1, -2.4, -0.3, BACK | TOP | BOTTOM).use(LAYER.PLAIN, INK);
    for (let s = a + 1.4; s < b - 0.4; s += 1.4) M.box(s - 0.03, s + 0.03, z0, z1, -2.4, -2.32, BACK | TOP | BOTTOM);
  } else if (kind === 'o') loggia(F, a, b, z0, z1, sh, seed);
  else if (kind === 'O') for (let i = 0; i <= n; i++) { // edges and rails of the decks behind the frames
    const z = z0 + i * sh; M.use(LAYER.STUCCO, i % 2 ? BEAM : SHELL).box(a, b, i ? z - 0.42 : z, i < n ? z + 0.06 : z1, -0.62, -0.36, LEFT | RIGHT);
    if (i < n) balustrade(F, a, b, z, -0.44);
  }
}

/** Small windows, one above the other between grey spandrels with a light sill: glass on one side, a pale vented panel on the other. */
function windows(F, a, b, z0, z1, n, sh, seed, [sill, head]) {
  const M = F.M, k = Math.max(1, Math.round((b - a) / 1.7)), u = (b - a) / k;
  F.glass(a, b, z0, z1, -0.54, { room: ROOM.DORM, w: u, sh, base: z0, d: 4.6, tint: '#727c81', seed: Math.floor(seed * 50) });
  for (let i = 0; i <= n; i++) {
    const h0 = i ? z0 + (i - 1) * sh + head : z0, h1 = i < n ? z0 + i * sh + sill : z1; if (h1 < h0 + 0.05) continue;
    M.use(LAYER.STUCCO, SPANDREL, 0.04).box(a, b, h0, h1, -0.54, -0.36, BACK | LEFT | RIGHT);
    if (i < n) M.use(LAYER.STUCCO, '#a39d9e').box(a, b, h1 - 0.3, h1 + 0.03, -0.54, -0.33, BACK | LEFT | RIGHT);
  }
  if (k > 1) for (let i = 1; i < k; i++) M.use(LAYER.STUCCO, SPANDREL, 0.04).box(a + i * u - 0.18, a + i * u + 0.18, z0, z1, -0.54, -0.37, BACK | TOP | BOTTOM);
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
    const z = z0 + i * sh, s0 = a + j * u + (j ? 0.18 : 0.04), s1 = a + (j + 1) * u - (j < k - 1 ? 0.18 : 0.04), side = hash(seed, j) < 0.5, m = side ? s0 + (s1 - s0) * 0.28 : s1 - (s1 - s0) * 0.28;
    M.use(LAYER.PLAIN, '#8f9294').box(side ? s0 : m, side ? m : s1, z + sill, z + head, -0.54, -0.46, BACK | TOP | BOTTOM).use(LAYER.PLAIN, INK).box(m - 0.03, m + 0.03, z + sill, z + head, -0.54, -0.44, BACK | TOP | BOTTOM);
  }
}

/** Deep balconies between two storeys of a frame: a grey beam half way up, dark doors behind. */
function loggia(F, a, b, z0, z1, sh, seed) {
  const M = F.M, deep = -1.75, n = Math.round((z1 - z0) / sh);
  for (let i = 0; i < n; i++) recess(F, a, b, z0 + i * sh, z0 + (i + 1) * sh, deep, hash(seed, i));
  M.use(LAYER.STUCCO, SHELL).box(a - 0.02, a + 0.05, z0, z1, deep, -0.3, BACK | TOP | BOTTOM | LEFT).box(b - 0.05, b + 0.02, z0, z1, deep, -0.3, BACK | TOP | BOTTOM | RIGHT);
  const w = (b - a) * (0.24 + 0.2 * hash(seed, 7)), s = hash(seed, 8) < 0.5 ? a : b - w; M.box(s, s + w, z0, z1, deep, deep + 0.14, BACK | TOP | BOTTOM);
  M.use(LAYER.PLAIN, INK); for (let q = a + 1; q < b - 0.5; q += 1.05) M.box(q - 0.03, q + 0.03, z0, z1, deep, deep + 0.08, BACK | TOP | BOTTOM);
  for (let i = 0; i <= n; i++) {
    const z = z0 + i * sh, inner = i > 0 && i < n;
    M.use(LAYER.STUCCO, inner && i % 2 ? BEAM : SHELL).box(a, b, i ? z - 0.45 : z0, i < n ? z + (inner ? 0.42 : 0.12) : z1, deep, -0.36, BACK | LEFT | RIGHT);
    if (i < n) balustrade(F, a, b, z, -0.4, BACK | LEFT | RIGHT);
  }
}

/** Top and bottom member of a frame (or of the upper ones, open to the sky, which are deeper) along a stretch of wall. */
export function rails(F, a, b, z0, z1, open) {
  const M = F.M, back = open ? 0 : BACK, d = open ? 0.95 : D;
  M.use(LAYER.PLAIN, GROOVE).rect(a, b, z0, z0 + G, -0.2).rect(a, b, z1 - G, z1, -0.2);
  M.use(LAYER.PANEL, WHITE).box(a, b, z0 + G, z0 + G + W, -D, 0, back | LEFT | RIGHT).box(a, b, z1 - G - W, z1 - G, -d, 0, back | LEFT | RIGHT);
}
/** Uprights at s: of the frame that ends there (side -1), of the one that begins (1) or of both (0). */
export function post(F, s, z0, z1, side, open) {
  const M = F.M, back = (open ? 0 : BACK) | TOP | BOTTOM;
  if (side <= 0) M.use(LAYER.PANEL, WHITE).box(s - G - W, s - (side ? 0 : G), z0 + G, z1 - G, -D, 0, back);
  if (side >= 0) M.use(LAYER.PANEL, WHITE).box(s + (side ? 0 : G), s + G + W, z0 + G, z1 - G, -D, 0, back);
  if (!side) M.use(LAYER.PLAIN, GROOVE).rect(s - G, s + G, z0, z1, -0.2);
}
/** Guard rail of a roof terrace behind the open frames. */
export function guard(F, a, b, z) {
  const M = F.M; M.use(LAYER.PLAIN, '#6e757a').box(a, b, z + 1.02, z + 1.08, -0.4, -0.35, 0);
  for (let s = a + 0.2; s < b; s += 0.42) M.box(s, s + 0.025, z, z + 1.02, -0.385, -0.36, TOP | BOTTOM);
}

/**
 * One storey of an open gallery: light slab edge, dark doors and walls far behind, thin posts. deep: metres to the wall,
 * out: how far the slab stands in front of it, wall: windows in a wall right behind the edge, posts: [place, width] each.
 */
export function gallery(F, a, b, z0, z1, { deep = 1.5, out = 0.06, wall = false, edge = LEDGE, tone = OLIVE, posts = [], seed = 0, top = false }) {
  const M = F.M, t = wall ? -0.42 : -deep, L = b - a, n = Math.max(1, Math.round(L / 3.3)), u = L / n;
  M.use(LAYER.STUCCO, edge).box(a, b, z1 - 0.3, z1 + (top ? 0.12 : 0.04), t, out, BACK);
  if (wall) F.glass(a, b, z0, z1 - 0.3, t, { room: ROOM.DORM, w: u, sh: z1 - z0, base: z0, d: 5, tint: '#6f797e', seed: Math.floor(seed * 50) });
  else recess(F, a, b, z0, z1 - 0.3, t, seed);
  for (let i = 0; i < n; i++) {
    const s = a + i * u, h = hash(seed, i), w = u * (wall ? 0.36 : 0.3), q = h < 0.5 ? s : s + u - w;
    M.use(LAYER.STUCCO, wall ? '#5f5f63' : '#59595c', 0.05).box(q, q + w, z0, z1 - 0.3, t, t + 0.12, BACK | TOP | BOTTOM);
    if (wall) M.box(s, s + u, z0, z0 + 0.5, t, t + 0.1, BACK | LEFT | RIGHT | BOTTOM);
    else if (h > 0.72 && i) M.box(s - 0.08, s + 0.08, z0, z1 - 0.3, t, -0.35, BACK | TOP | BOTTOM); // wall between two flats
    M.use(LAYER.PLAIN, INK).box(s + u * 0.5 - 0.03, s + u * 0.5 + 0.03, z0, z1 - 0.3, t, t + 0.08, BACK | TOP | BOTTOM);
  }
  for (const [p, w] of posts) if (p > a + w && p < b - w) M.use(LAYER.STUCCO, tone).box(p - w / 2, p + w / 2, z0, z1 - 0.3, out - (w > 0.3 ? 0.6 : 0.32), out - 0.1, BACK | TOP | BOTTOM);
  if (!wall) balustrade(F, a, b, z0, out - 0.14);
}
/** Broad pier of the olive blocks from the first floor to the edge of the roof. */
export const pier = (F, a, b, z0, z1) => F.M.use(LAYER.STUCCO, OLIVE).box(a, b, z0, z1, -1.5, 0.1, BACK | TOP | BOTTOM);

/** Thin posts of the crown of the olive blocks, a light beam on them. */
export function crown(F, a, b, z0, z1, seed) {
  const M = F.M;
  M.use(LAYER.STUCCO, LEDGE).box(a, b, z1 - 0.55, z1 + 0.05, -0.95, 0.12, 0);
  for (let s = a + 0.12, i = 0; s < b; s += 1.5 + 2.6 * hash(seed, i++)) M.use(LAYER.STUCCO, OLIVE).box(s - 0.12, s + 0.12, z0, z1 - 0.55, -0.42, -0.08, TOP | BOTTOM);
  guard(F, a, b, z0);
}

/** Balcony stack: a portal frame from the first floor to above the last balcony in front of the façade, open at the top; flip: the shaft lies on the right. */
export function stack(F, { s: [s0, s1], d, top, base, flip }, row) {
  const M = F.M, w = 0.62, sh = row / 2, x = (s) => (flip ? s0 + s1 - s : s), box = (a, b, ...r) => M.box(Math.min(x(a), x(b)), Math.max(x(a), x(b)), ...r);
  const a = s0 + w, m = a + 1.9, e = s1 - w, n = Math.round((top - 0.6 - base) / sh);
  M.use(LAYER.STUCCO, OLIVE); box(s0, a, base - 1.1, top, 0, d, TOP | BOTTOM); box(e, s1, base - 1.1, top, 0, d, TOP | BOTTOM); M.use(LAYER.STUCCO, LEDGE); box(a, e, top - 0.62, top, d - 0.55, d, LEFT | RIGHT); box(s0, a, top, top + 0.05, 0, d, BOTTOM); box(e, s1, top, top + 0.05, 0, d, BOTTOM); box(a, e, top - 0.5, top - 0.03, d - 2.95, d - 2.55, LEFT | RIGHT); box(m + 0.3, m + 0.72, top - 0.5, top - 0.05, 0, d - 0.5, BACK | FRONT); M.use(LAYER.STUCCO, OLIVE); box(s0, s1, base - 1.15, base, 0, d, 0); box(m, m + 1.05, base, top - 0.6, d - 1.6, d - 0.35, TOP | BOTTOM);
  const g = (p, q, h0, h1, t, o) => F.glass(Math.min(x(p), x(q)), Math.max(x(p), x(q)), h0, h1, t, o);
  M.use(LAYER.PLAIN, '#47494a').rect(s0 + w, e, base, top - 0.6, 0.12); M.use(LAYER.SCREED, '#8f8983'); box(a, m + 1.05, top - 3.6, top - 3.4, 0.1, d - 0.4, 0);
  g(a, m, base, top - 3.4, d - 1.3, { room: ROOM.STAIR, w: 1.9, sh, base, d: 3, tint: '#566065' });
  g(m + 1.05, e, base, base + n * sh, d - 3.4, { room: ROOM.DORM, w: (e - m - 1) / 2, sh, base, d: 5, tint: '#6b757b', seed: 9 });
  for (let k = 0; k <= n; k++) {
    const h = base + k * sh;
    if (k && h < top - 1) { M.use(LAYER.STUCCO, '#9b9ea0'); box(m + 1.05, e, h - 0.32, h + 0.08, 0.1, d - 0.1, BACK | LEFT | RIGHT); }
    if (k === n) break;
    M.use(LAYER.PLAIN, INK); for (const f of [0.25, 0.5, 0.75]) { const s = m + 1.05 + (e - m - 1.05) * f; box(s - 0.04, s + 0.04, h + 0.08, h + sh - 0.32, d - 3.4, d - 3.3, BACK | TOP | BOTTOM); }
    balustrade(F, Math.min(x(m + 1.05), x(e)), Math.max(x(m + 1.05), x(e)), h, d - 0.2);
  }
  for (const s of [s0 + 0.5, m + 0.5, e]) { M.use(LAYER.STUCCO, BEIGE); box(s - 0.4, s + 0.4, 0, base - 1.1, d - 1.3, d - 0.5, TOP | BOTTOM); }
}
