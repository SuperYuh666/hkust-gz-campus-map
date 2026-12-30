// Façades of the faculty housing. A wall consists of strips that run from the first floor to the roof: rust panels, columns
// of small windows between grey spandrels, loggias, grey cladding. White frames two storeys high stand in front of them;
// open galleries have no frames. Order and widths of the strips are read off the reference views where those show the wall
// (FRONTS in data/faculty-plan.js), elsewhere they are typical.
import { LAYER, ROOM, FRONT, BACK, TOP, BOTTOM, LEFT, RIGHT } from '../build/facade.js';

export const WHITE = '#eceeed', OLIVE = '#979489', LEDGE = '#b5b2a7', RUST = '#80574c', INK = '#3a4045', BEIGE = '#c4bcb0', BAND = '#dcd4c8';
const SLATE = '#54606b', CLAD = '#7b7876', SPANDREL = '#8e8d8e', PALE = '#a5a19b', BEAM = '#adb1b2', SHELL = '#5a595b', LIGHT = '#aaa396', RAIL = '#8f9698', DEEP = '#2c3034';
export const hash = (a, b = 0, c = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };
export const W = 0.45; const G = 0.008, D = 0.62; // half the joint between two frames (together they read as one white band 0.9 m wide), width and depth of a frame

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
const balustrade = (F, a, b, z, t, skip = LEFT | RIGHT) => { F.T.use(44, '#77858b').rect(a, b, z + 0.1, z + 1.03, t); F.M.use(LAYER.POWDER, RAIL).box(a, b, z + 1.02, z + 1.07, t - 0.03, t + 0.03, skip); };
/** Back wall of a recess: dark doors, a lit room behind one of three. */
function recess(F, a, b, z0, z1, t, seed, room = ROOM.DORM) {
  const n = Math.max(1, Math.round((b - a) / 1.6)), u = (b - a) / n, k = Math.floor(3 * hash(seed, 5)); F.M.use(LAYER.POWDER, DEEP).rect(a, b, z0, z1, t);
  for (let i = k; i < n; i += 3) F.glass(a + i * u, a + (i + 1) * u, z0, z1, t + 0.03, { room, w: u, sh: z1 - z0, base: z0, d: 4.5, tint: '#4f595e', seed: Math.floor(seed * 40) + i });
}

const PANEL = { r: [LAYER.POWDER, RUST, -0.24], k: [LAYER.POWDER, SLATE, -0.24], c: [LAYER.POWDER, CLAD, -0.3], l: [LAYER.POWDER, CLAD, -0.3], f: [LAYER.SPRAY, LIGHT, 0.08], q: [LAYER.SPRAY, '#8f9b9f', 0] };

/** One strip between two heights; sh: storey height, open: it stands free above the roof terrace, low: it is part of the ground floor. */
export function strip(F, kind, a, b, z0, z1, { sh, open = false, low = false, seed = 0, plain }) {
  const M = F.M, n = Math.max(1, Math.round((z1 - z0) / sh)), q = PANEL[kind];
  if (q) {
    if (open && kind === 'l') return;
    M.use(q[0], q[1], kind === 'r' ? 0.08 : 0.03).box(a, b, z0, open ? z1 - 0.44 : z1, kind === 'f' ? -0.5 : -0.56, q[2], (open ? 0 : BACK) | TOP | BOTTOM);
    if (kind === 'l') for (let i = 0; i < n; i++) { const z = z0 + i * sh, m = (a + b) / 2; M.use(LAYER.POWDER, '#a2a6a8').box(m - 0.24, m + 0.24, z + 0.75, z + 2.65, -0.3, -0.2, BACK); F.glass(m - 0.18, m + 0.18, z + 0.85, z + 2.55, -0.19, { room: ROOM.STAIR, w: 2, sh, base: z0, d: 3, tint: '#5f696e' }); }
    if (kind === 'c' && !open) { M.use(LAYER.POWDER, '#9b9fa1'); const k = Math.round((b - a) / 1.75); for (let i = 1; i < k; i++) M.rect(a + ((b - a) * i) / k - 0.03, a + ((b - a) * i) / k + 0.03, z0, z1, -0.295); }
    return;
  }
  if (open) return;
  if (kind === 'w') {
    const top = Math.max(z0, Math.min(plain ?? z1, z1)), tone = plain ? PALE : SPANDREL;
    if (top < z1 - 0.1) M.use(LAYER.SPRAY, tone, 0.04).box(a, b, top - 0.03, z1, -0.54, -0.36, BACK | LEFT | RIGHT | TOP); // the wall goes on above the last windows
    if (top > z0 + 0.5) windows(F, a, b, z0, top, Math.max(1, Math.round((top - z0) / sh)), sh, seed, low ? [0.55, 2.55] : [1.1, 2.65], tone);
  }
  else if (kind === 'o' && low) { // recess under the balconies
    F.glass(a, b, z0, z1, -2.4, { room: ROOM.LOBBY, w: 3, sh, base: z0, d: 5, tint: '#59636a' });
    M.use(LAYER.SPRAY, SHELL).box(a, a + 0.12, z0, z1, -2.4, -0.3, BACK | TOP | BOTTOM).box(b - 0.12, b, z0, z1, -2.4, -0.3, BACK | TOP | BOTTOM).use(LAYER.POWDER, INK);
    for (let s = a + 1.4; s < b - 0.4; s += 1.4) M.box(s - 0.03, s + 0.03, z0, z1, -2.4, -2.32, BACK | TOP | BOTTOM);
  } else if (kind === 'o') loggia(F, a, b, z0, z1, sh, seed);
  else if (kind === 'O') for (let i = 0; i <= n; i++) { // edges and rails of the decks behind the frames
    const z = z0 + i * sh; M.use(LAYER.SPRAY, i % 2 ? BEAM : SHELL).box(a, b, i ? z - 0.42 : z, i < n ? z + 0.06 : z1 - 0.03, -0.6, -0.36, LEFT | RIGHT);
    if (i < n) balustrade(F, a, b, z, -0.44);
  }
}

/**
 * The strips stand back behind their frames. Where another wall or a balcony stack cuts a wall off, or where it turns inwards, one would look
 * between the two into the building: a plain sheet at depth t runs on there. `before`, `after`: the walls it meets; `views`: [from, to, low, high]
 * of what shows of it; `free`: places that have to stay open; `hidden(place, low, high)`: heights at which another block stands there. A corner
 * whose other wall is hidden in that way gets a cheek, and the wall runs on into that block, as far as it lies `inside` it.
 */
export function seal(F, before, after, views, { t = -0.5, reach = 0.65, tuck = 0, hidden = () => [], inside = () => true, free = () => false } = {}) {
  const M = F.M.use(LAYER.SPRAY, SHELL);
  for (const [p, q, z0, z1] of views) for (const [x, m, cut, c, next] of [[p, -1, p > 0.01, turn(before, F), before.pt(before.len - 0.2, 0.7)], [q, 1, q < F.len - 0.01, turn(F, after), after.pt(0.2, 0.7)]]) {
    if (free(x + m * 0.3, z0)) continue;
    const sheet = (from, to, h0, h1) => M.rect(Math.min(x + m * from, x + m * to), Math.max(x + m * from, x + m * to), h0, h1, t), own = cut ? reach : c > -0.02 ? 0 : c < -0.3 ? reach : 0.05 - 1.1 * reach * c;
    if (own) sheet(-0.04, own, z0, z1);
    const run = (t, max, h0, h1) => { let d = 0, at = 0; for (; d < max; d += 0.1) if (inside(F.pt(x + m * (d + 0.12), t + 0.12), h0, h1)) at = d + 0.1; else if (at || d > 0.5) break; return Math.min(at, max); }; // across a gap of up to half a metre
    if (own < reach) for (const [h0, h1] of hidden(next, z0, z1)) if (c < 0.3) { const d = run(t, reach + 0.5, h0, h1); if (d > own) sheet(own || -0.04, d, h0, h1); } else {
      const d = run(-0.03, 0.85, h0, h1); sheet(-tuck - 0.04, 0, h0, h1); M.box(Math.min(x, x - m * 0.02), Math.max(x, x - m * 0.02), h0, h1, t - 0.04, -0.012, BACK | TOP | BOTTOM | (m > 0 ? RIGHT : LEFT)); if (d > 0.05) M.rect(Math.min(x, x + m * d), Math.max(x, x + m * d), h0, h1, -0.03);
    }
  }
}
const turn = (p, q) => p.ux * q.uy - p.uy * q.ux; // > 0: outwards

/** Small windows, one above the other between grey spandrels with a light sill: glass on one side, a pale vented panel on the other. */
function windows(F, a, b, z0, z1, n, sh, seed, [sill, head], tone) {
  const M = F.M, k = Math.max(1, Math.round((b - a) / 1.7)), u = (b - a) / k;
  F.glass(a, b, z0, z1, -0.54, { room: ROOM.DORM, w: u, sh, base: z0, d: 4.6, tint: '#727c81', seed: Math.floor(seed * 50) });
  for (let i = 0; i <= n; i++) {
    const h0 = i ? z0 + (i - 1) * sh + head : z0, h1 = i < n ? z0 + i * sh + sill : z1 - 0.03; if (h1 < h0 + 0.05) continue; // the top stays below the roof
    M.use(LAYER.SPRAY, tone, 0.04).box(a, b, h0, h1, -0.54, -0.36, BACK | LEFT | RIGHT);
    if (i < n) M.use(LAYER.SPRAY, '#a4a3a3').box(a, b, h1 - 0.3, h1 + 0.03, -0.54, -0.33, BACK | LEFT | RIGHT);
  }
  if (k > 1) for (let i = 1; i < k; i++) M.use(LAYER.SPRAY, tone, 0.04).box(a + i * u - 0.17, a + i * u + 0.17, z0, z1 - 0.03, -0.54, -0.37, BACK | TOP | BOTTOM);
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
    const z = z0 + i * sh, s0 = a + j * u + (j ? 0.17 : 0.04), s1 = a + (j + 1) * u - (j < k - 1 ? 0.17 : 0.04), side = hash(seed, j) < 0.5, m = side ? s0 + (s1 - s0) * 0.28 : s1 - (s1 - s0) * 0.28;
    M.use(LAYER.POWDER, '#8f9294').box(side ? s0 : m, side ? m : s1, z + sill, z + head, -0.54, -0.46, BACK | TOP | BOTTOM).use(LAYER.POWDER, INK).box(m - 0.03, m + 0.03, z + sill, z + head, -0.54, -0.44, BACK | TOP | BOTTOM);
  }
}

/** Deep balconies between two storeys of a frame: a grey beam half way up, dark doors behind. */
function loggia(F, a, b, z0, z1, sh, seed) {
  const M = F.M, deep = -1.75, n = Math.round((z1 - z0) / sh);
  for (let i = 0; i < n; i++) recess(F, a, b, z0 + i * sh, z0 + (i + 1) * sh, deep, hash(seed, i));
  M.use(LAYER.SPRAY, SHELL).box(a - 0.02, a + 0.05, z0, z1, deep, -0.3, BACK | TOP | BOTTOM | LEFT).box(b - 0.05, b + 0.02, z0, z1, deep, -0.3, BACK | TOP | BOTTOM | RIGHT);
  const w = (b - a) * (0.24 + 0.2 * hash(seed, 7)), s = hash(seed, 8) < 0.5 ? a : b - w; M.box(s, s + w, z0, z1, deep, deep + 0.14, BACK | TOP | BOTTOM);
  M.use(LAYER.POWDER, INK); for (let q = a + 1; q < b - 0.5; q += 1.05) M.box(q - 0.03, q + 0.03, z0, z1, deep, deep + 0.08, BACK | TOP | BOTTOM);
  for (let i = 0; i <= n; i++) {
    const z = z0 + i * sh, inner = i > 0 && i < n;
    M.use(LAYER.SPRAY, inner && i % 2 ? BEAM : SHELL).box(a, b, i ? z - 0.45 : z0, i < n ? z + (inner ? 0.42 : 0.12) : z1 - 0.03, deep, -0.36, BACK | LEFT | RIGHT);
    if (i < n) balustrade(F, a, b, z, -0.4, BACK | LEFT | RIGHT);
  }
}

/** Top and bottom member of a frame (or of the upper ones, open to the sky, which are deeper) along a stretch of wall. */
export function rails(F, a, b, z0, z1, open) {
  const M = F.M, back = open ? 0 : BACK, d = open ? 0.95 : D;
  M.use(LAYER.GRC, WHITE).box(a, b, z0 + G, z0 + G + W, -D, 0, back | LEFT | RIGHT).box(a, b, z1 - G - W, z1 - G, -d, 0, back | LEFT | RIGHT);
}
/** Uprights at s: of the frame that ends there (side -1), of the one that begins (1) or of both (0). */
export function post(F, s, z0, z1, side, open) {
  const M = F.M, back = (open ? 0 : BACK) | TOP | BOTTOM;
  M.use(LAYER.GRC, WHITE).box(side > 0 ? s : s - W, side < 0 ? s : s + W, z0 + G, z1 - G, -D, 0, back);
}
/** Guard rail of a roof terrace behind the open frames. */
export function guard(F, a, b, z) {
  const M = F.M; M.use(LAYER.POWDER, '#6e757a').box(a, b, z + 1.02, z + 1.08, -0.4, -0.35, 0);
  for (let s = a + 0.2; s < b; s += 0.42) M.box(s, s + 0.025, z, z + 1.02, -0.385, -0.36, TOP | BOTTOM);
}

/**
 * One storey of an open gallery: a light band at the edge of the slab, dark doors and walls far behind, thin posts. deep:
 * metres to the wall, out: how far the slab stands in front of it, wall: windows in a wall right behind the edge, posts:
 * [place, width] each, shut: how far from each end a side wall closes it, null: open.
 */
export function gallery(F, a, b, z0, z1, { deep = 1.5, out = 0.06, wall = false, edge = LEDGE, tone = OLIVE, posts = [], seed = 0, top = false, shut = [null, null] }) {
  const M = F.M, t = wall ? -0.42 : -deep, L = b - a, n = Math.max(1, Math.round(L / 3.3)), u = L / n;
  M.use(LAYER.SPRAY, edge).box(a, b, z1 - 0.34, z1 + 0.2, top ? t : -0.16, out, top ? BACK : 0).box(a, b, z1 - 0.3, z1 + 0.04, t, -0.16, BACK | FRONT);
  if (wall) F.glass(a, b, z0, z1 - 0.3, t, { room: ROOM.DORM, w: u, sh: z1 - z0, base: z0, d: 5, tint: '#6f797e', seed: Math.floor(seed * 50) });
  else recess(F, a, b, z0, z1 - 0.3, t, seed);
  for (let i = 0; i < n; i++) {
    const s = a + i * u, h = hash(seed, i), w = u * (wall ? 0.36 : 0.3), q = h < 0.5 ? s : s + u - w;
    M.use(LAYER.SPRAY, wall ? '#7e7c79' : '#66655f', 0.05).box(q, q + w, z0, z1 - 0.3, t, t + 0.12, BACK | TOP | BOTTOM);
    if (wall) M.box(s, s + u, z0, z0 + 0.5, t, t + 0.1, BACK | LEFT | RIGHT | BOTTOM);
    else if (h > 0.72 && i) M.box(s - 0.08, s + 0.08, z0, z1 - 0.3, t, -0.35, BACK | TOP | BOTTOM); // wall between two flats
    M.use(LAYER.POWDER, INK).box(s + u * 0.5 - 0.03, s + u * 0.5 + 0.03, z0, z1 - 0.3, t, t + 0.08, BACK | TOP | BOTTOM);
  }
  for (const [p, w] of posts) if (p > a + w && p < b - w) M.use(LAYER.SPRAY, tone).box(p - w / 2, p + w / 2, z0, z1 - 0.3, out - (w > 0.3 ? 0.6 : 0.32), out - 0.1, BACK | TOP | BOTTOM);
  if (wall) return;
  balustrade(F, a, b, z0, out - 0.14);
  M.use(LAYER.SPRAY, edge); for (const [on, s, side] of [[shut[0], a + (shut[0] || 0), LEFT], [shut[1], b - 0.06 - (shut[1] || 0), RIGHT]]) if (on !== null) M.box(s, s + 0.06, z0, z1 - 0.3, t, -0.03, BACK | TOP | BOTTOM | (on ? 0 : side));
}
/** Broad pier of the olive blocks from the first floor to the edge of the roof. */
export const pier = (F, a, b, z0, z1) => F.M.use(LAYER.SPRAY, OLIVE).box(a, b, z0, z1, -1.5, 0.1, BACK | TOP);

/** Thin posts of the crown of the olive blocks, a light beam on them. */
export function crown(F, a, b, z0, z1, seed) {
  const M = F.M;
  M.use(LAYER.SPRAY, LEDGE).box(a, b, z1 - 0.7, z1 + 0.1, -0.95, 0.12, 0);
  for (let s = a + 0.5, i = 0; s < b; s += 1.3 + 1.6 * hash(seed, i++)) { const w = s < a + 1 || s > b - 1.4 ? 0.5 : 0.18; M.use(LAYER.SPRAY, OLIVE).box(s - w, Math.min(b, s + w), z0, z1 - 0.7, -0.72, -0.04, TOP | BOTTOM); }
  guard(F, a, b, z0);
}

/** Balcony stack: a portal frame from the first floor to above the last balcony in front of the façade, open at the top; flip: the shaft lies on the right. */
export function stack(F, { s: [s0, s1], d, top, base, flip }, row) {
  const M = F.M, w = 0.62, sh = row / 2, x = (s) => (flip ? s0 + s1 - s : s), box = (a, b, ...r) => M.box(Math.min(x(a), x(b)), Math.max(x(a), x(b)), ...r);
  const a = s0 + w, m = a + 1.9, e = s1 - w, n = Math.round((top - 0.6 - base) / sh);
  M.use(LAYER.SPRAY, OLIVE); for (const [p, q] of [[s0, a], [e, s1]]) { box(p, q, base - 1.1, top, 0, d, TOP | BOTTOM); box(p + 0.02, q - 0.02, base - 1.1, top - 0.05, -0.6, 0, FRONT | BACK | TOP | BOTTOM); } M.use(LAYER.SPRAY, LEDGE); box(a, e, top - 0.62, top, d - 0.55, d, LEFT | RIGHT); box(s0, a, top, top + 0.05, 0, d, BOTTOM); box(e, s1, top, top + 0.05, 0, d, BOTTOM); box(a, e, top - 0.5, top - 0.03, d - 2.95, d - 2.55, LEFT | RIGHT); box(m + 0.3, m + 0.72, top - 0.5, top - 0.05, 0, d - 0.5, BACK | FRONT); M.use(LAYER.SPRAY, OLIVE); box(s0, s1, base - 1.15, base, 0, d, 0); box(m, m + 1.05, base, top - 0.6, d - 1.6, d - 0.35, TOP | BOTTOM); // the side walls go a little way into the building
  const g = (p, q, h0, h1, t, o) => F.glass(Math.min(x(p), x(q)), Math.max(x(p), x(q)), h0, h1, t, o);
  M.use(LAYER.POWDER, '#47494a').rect(s0 + w, e, base, top - 0.6, 0.12); M.use(LAYER.SCREED, '#8f8983'); box(a, m + 1.05, top - 3.6, top - 3.4, 0.1, d - 0.4, 0);
  g(a, m, base, top - 3.4, d - 1.3, { room: ROOM.STAIR, w: 1.9, sh, base, d: 3, tint: '#566065' });
  g(m + 1.05, e, base, base + n * sh, d - 3.4, { room: ROOM.DORM, w: (e - m - 1) / 2, sh, base, d: 5, tint: '#6b757b', seed: 9 });
  for (let k = 0; k <= n; k++) {
    const h = base + k * sh;
    if (k && h < top - 1) { M.use(LAYER.SPRAY, '#9b9ea0'); box(m + 1.05, e, h - 0.32, h + 0.08, 0.1, d - 0.1, BACK | LEFT | RIGHT); }
    if (k === n) break;
    M.use(LAYER.POWDER, INK); for (const f of [0.25, 0.5, 0.75]) { const s = m + 1.05 + (e - m - 1.05) * f; box(s - 0.04, s + 0.04, h + 0.08, h + sh - 0.32, d - 3.4, d - 3.3, BACK | TOP | BOTTOM); }
    balustrade(F, Math.min(x(m + 1.05), x(e)), Math.max(x(m + 1.05), x(e)), h, d - 0.2);
  }
  for (const s of [s0 + 0.5, m + 0.5, e]) { M.use(LAYER.SPRAY, BEIGE); box(s - 0.4, s + 0.4, 0, base - 1.1, d - 1.3, d - 0.5, TOP | BOTTOM); }
}

/** Foot of the stepped block at its lower end: a white band, a balustrade with openings on it, pale piers with dark slots below. */
export function plinth(F, a, b, top) {
  const M = F.M, n = Math.max(1, Math.round((b - a) / 1.1)), u = (b - a) / n;
  M.use(LAYER.GRC, WHITE).box(a, b, top - 1.05, top + 0.05, -0.4, 0.12, BACK).box(a, b, top + 1.05, top + 1.45, -0.2, 0.12, 0);
  for (let i = 0; i <= n; i++) M.box(Math.max(a, a + i * u - 0.13), Math.min(b, a + i * u + 0.13), top + 0.05, top + 1.05, -0.17, 0.09, TOP | BOTTOM);
  M.use(LAYER.SPRAY, '#dbd6cc'); for (let i = 0; i < n; i++) M.box(a + i * u, a + (i + 1) * u - 0.38, 0, top - 1.05, -0.5, 0.06, BACK | TOP | BOTTOM);
  F.glass(a, b, 0.05, top - 1.05, -0.36, { room: ROOM.LOBBY, w: 3.3, sh: 3, base: 0, d: 5, tint: '#5c666a' });
}
/** Deep brown box under the balconies over the entrances, a pale lip at its lower edge. */
export function apron(F, a, b, top, h, skip = BACK) {
  F.M.use(LAYER.SPRAY, '#877b71').box(a, b, top - h, top - 0.02, -0.25, 0.06, skip).use(LAYER.POWDER, '#b9aca0').box(a, b, top - h - 0.06, top - h, -0.25, 0.09, skip);
}
