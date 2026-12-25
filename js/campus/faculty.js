// Faculty housing in the north-east: six- to nine-storey blocks in white or olive picture frames two storeys high, with
// rust panels, tall balcony stacks and a frame of beams round every roof terrace; and two rows of villas by the river.
// Blocks and heights are measured (data/faculty-plan.js). Frames, stacks and colours follow the reference views, the
// order of windows, louvres and panels inside a frame is typical, not surveyed.
import { LAYER, ROOM, BACK, TOP, BOTTOM, LEFT, RIGHT, Face, parapet } from '../build/facade.js';
import { ccw } from './campus.js';
import { condensers, tanks, ventPipe } from './plant.js';
import { obb, offsetRing, pointInRing, lineRingIntersections, ringArea } from '../geo-utils.js';
import { lawn } from './hub.js';
import { spline } from '../build/shape.js';
import { FACULTY, VILLAS, DRIVES, LAWNS, RAMP } from '../data/faculty-plan.js';
import { GROUND } from './tones.js';

const WHITE = '#e9ebec', GROOVE = '#8b9093', OLIVE = '#96978c', RUST = '#6d3f38', GREY = '#777b7d', INK = '#3a4045', BEIGE = '#cbc5ba', ROOF = '#bcbdba';
const hash = (a, b = 0, c = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };
const G = 0.1, W = 0.34, D = 0.62; // half the groove between two frames, width and depth of a frame

/** What stands inside a frame: rust panels, windows and louvred air-conditioner boxes over two storeys. */
const UNITS = [['M', 0.23, 'w', 0.29, 'g', 0.22, 'M', 0.26], ['w', 0.3, 'M', 0.26, 'g', 0.2, 'w', 0.24], ['M', 0.25, 'g', 0.22, 'w', 0.29, 'M', 0.24], ['g', 0.2, 'w', 0.3, 'M', 0.28, 'w', 0.22]];
function infill(F, s0, s1, h0, h1, floor, sh, seed) {
  const M = F.M, n = Math.max(1, Math.round((s1 - s0) / 3.9)), u = (s1 - s0) / n, k = Math.round((h1 - h0) / sh);
  F.glass(s0, s1, h0, h1, -0.56, { room: ROOM.DORM, w: u, sh, base: floor, d: 5.5, tint: '#929b9f', seed: Math.floor(seed * 50) });
  for (let i = 0; i < n; i++) {
    const U = UNITS[Math.floor(hash(seed, i) * UNITS.length)];
    let s = s0 + i * u;
    for (let q = 0; q < U.length; q += 2) {
      const e = s + U[q + 1] * u;
      if (U[q] === 'M') M.use(LAYER.RIB, RUST, 0.1).box(s, e, h0, h1, -0.56, -0.3, BACK | TOP | BOTTOM);
      else if (U[q] === 'g') for (let f = 0; f < k; f++) M.use(LAYER.LOUVER, GREY).box(s, e, floor + f * sh + (f ? 0.1 : 0.42), floor + f * sh + 1.5, -0.56, -0.28, BACK | BOTTOM);
      else M.use(LAYER.PLAIN, INK).box((s + e) / 2 - 0.03, (s + e) / 2 + 0.03, h0, h1, -0.56, -0.48, BACK | TOP | BOTTOM);
      s = e;
    }
  }
  for (let f = 1; f < k; f++) M.use(LAYER.PLAIN, '#62686c').box(s0, s1, floor + f * sh - 0.2, floor + f * sh + 0.14, -0.56, -0.4, BACK | LEFT | RIGHT);
  for (let f = 0; f < k; f++) M.use(LAYER.PLAIN, INK).box(s0, s1, floor + f * sh + 2.28, floor + f * sh + 2.33, -0.56, -0.5, BACK | LEFT | RIGHT);
}

/** One white frame; jl, jr: does it have an upright at its left and right end? */
function frame(F, a, b, z0, z1, { jl = true, jr = true, open = 0, seed = 0, sh = 3.05, fill = '' } = {}) {
  const M = F.M, s0 = a + (jl ? G : 0), s1 = b - (jr ? G : 0), i0 = a + (jl ? G + W : 0), i1 = b - (jr ? G + W : 0), h0 = z0 + G, h1 = z1 - G, side = (jl ? 0 : LEFT) | (jr ? 0 : RIGHT), back = open ? 0 : BACK;
  M.use(LAYER.PLAIN, GROOVE).rect(a, b, z0, z0 + G, -0.2).rect(a, b, z1 - G, z1, -0.2);
  if (jl) M.rect(a, a + G, z0, z1, -0.2);
  if (jr) M.rect(b - G, b, z0, z1, -0.2);
  M.use(LAYER.PANEL, WHITE).box(s0, s1, h0, h0 + W, -D, 0, back | side).box(s0, s1, h1 - W, h1, -D, 0, back | side);
  if (jl) M.box(s0, i0, h0 + W, h1 - W, -D, 0, back | TOP | BOTTOM);
  if (jr) M.box(i1, s1, h0 + W, h1 - W, -D, 0, back | TOP | BOTTOM);
  const mid = open === 0.5 ? z0 + (z1 - z0) / 2 : open ? z0 : z1;
  if (fill === 'dark') { F.glass(i0, i1, h0 + W, h1 - W, -0.6, { room: ROOM.STAIR, w: i1 - i0, sh, base: z0, d: 4, tint: '#6d777c' }); M.use(LAYER.PLAIN, INK); for (const f of [0.33, 0.67]) M.box(i0 + (i1 - i0) * f - 0.04, i0 + (i1 - i0) * f + 0.04, h0 + W, h1 - W, -0.6, -0.5, BACK | TOP | BOTTOM); return; }
  if (fill === 'grey') { M.use(LAYER.PANEL, '#7f8385').rect(i0, i1, h0 + W, h1 - W, -0.4); for (const f of [0.3, 0.72]) { const s = i0 + (i1 - i0) * f; for (let q = 0; q < 2; q++) F.glass(s - 0.22, s + 0.22, z0 + q * sh + 0.5, z0 + q * sh + 2.6, -0.38, { room: ROOM.STAIR, w: 2, sh, base: z0, d: 3, tint: '#7b858a' }); } return; }
  if (open !== 1) infill(F, i0, i1, h0 + W, open === 0.5 ? mid + 0.1 : h1 - W, z0, sh, seed);
  if (open) {
    // parapet rail, single rust blades standing free
    const f = mid + (open === 1 ? 0.55 : 0.1);
    F.M.use(LAYER.PLAIN, '#6e757a').box(i0, i1, f + 1.02, f + 1.08, -0.4, -0.35, 0); for (let s = i0 + 0.2; s < i1; s += 0.42) F.M.box(s, s + 0.025, f, f + 1.02, -0.385, -0.36, TOP | BOTTOM);
    const n = 1 + Math.floor(hash(seed, 3) * 2.6);
    for (let q = 0; q < n; q++) { const w = 0.5 + 0.5 * hash(seed, q), s = i0 + (i1 - i0 - w) * hash(seed + 5, q); F.M.use(LAYER.RIB, RUST, 0.1).box(s, s + w, f, h1 - W, -0.5, -0.3, TOP | BOTTOM); }
  }
}

/** One bay of the olive blocks: slab edge, piers, dark glazing behind a balcony. */
function bay(F, a, b, z0, z1, { crown = false, seed = 0 } = {}) {
  const M = F.M, back = crown ? 0 : BACK;
  M.use(LAYER.STUCCO, OLIVE).box(a, b, z1 - 0.26, z1 + (crown ? 0.1 : 0.12), -0.9, 0.05, back);
  M.box(a - 0.2, a + 0.2, z0, z1 - 0.26, -0.7, 0, back | TOP | BOTTOM);
  if (crown) { if (hash(seed) < 0.5) M.box((a + b) / 2 - 0.16, (a + b) / 2 + 0.16, z0, z1 - 0.26, -0.6, -0.1, TOP | BOTTOM); M.use(LAYER.PLAIN, '#6e757a').box(a, b, z0 + 1.04, z0 + 1.1, -0.42, -0.36, 0); for (let s = a + 0.4; s < b; s += 0.42) M.box(s, s + 0.025, z0 + 0.1, z0 + 1.04, -0.4, -0.37, TOP | BOTTOM); return; }
  F.glass(a, b, z0, z1, -0.72, { room: ROOM.DORM, w: b - a, sh: z1 - z0, base: z0, d: 5.5, tint: '#8a9498', seed: Math.floor(seed * 50) });
  if (hash(seed, 2) < 0.42) { const w = (b - a) * 0.28, s = hash(seed, 4) < 0.5 ? a + 0.2 : b - 0.2 - w; M.use(LAYER.RIB, hash(seed, 6) < 0.6 ? RUST : '#8e9088', 0.1).box(s, s + w, z0 + 0.1, z1 - 0.26, -0.72, -0.5, BACK | TOP | BOTTOM); }
  M.use(LAYER.PLAIN, INK).box((a + b) / 2 - 0.03, (a + b) / 2 + 0.03, z0, z1 - 0.2, -0.72, -0.64, BACK | TOP | BOTTOM).box(a, b, z0 + 2.25, z0 + 2.3, -0.72, -0.66, BACK | LEFT | RIGHT);
  F.T.use(0, '#cdd8da').rect(a + 0.2, b - 0.2, z0 + 0.15, z0 + 1.05, -0.12); M.use(LAYER.PLAIN, '#a4aaab').box(a + 0.2, b - 0.2, z0 + 1.04, z0 + 1.1, -0.15, -0.09, BACK | LEFT | RIGHT);
}

/** Balcony stack: a portal frame from the first floor to above the last balcony, standing in front of the façade. */
function stack(F, s0, s1, d, top, base, sh) {
  const M = F.M, w = 0.78, a = s0 + w, m = s0 + (s1 - s0) * 0.33, e = s1 - w;
  M.use(LAYER.STUCCO, OLIVE).box(s0, a, base, top, 0, d, TOP | BOTTOM).box(e, s1, base, top, 0, d, TOP | BOTTOM).box(s0, s1, top - 0.62, top, 0, d, BOTTOM).box(s0, s1, base - 0.1, base + 0.66, 0, d, 0).box(m - 0.36, m + 0.36, base + 0.6, top - 0.6, d - 1.5, d - 0.5, TOP | BOTTOM);
  M.use(LAYER.PLAIN, '#5b605e').rect(a, e, base + 0.66, top - 0.6, 0.12);
  F.glass(a, m, base + 0.7, top - 3.4, d - 1.1, { room: ROOM.STAIR, w: 2.6, sh, base: 4.6, d: 3, tint: '#697378' });
  const n = Math.floor((top - 0.6 - 4.6) / sh);
  F.glass(m + 0.36, e, 4.6, 4.6 + n * sh, 0.9, { room: ROOM.DORM, w: (e - m) / 2, sh, base: 4.6, d: 5, tint: '#84908f', seed: 9 });
  for (let k = 0; k <= n; k++) {
    const h = 4.6 + k * sh;
    M.use(LAYER.STUCCO, '#a5a89f').box(m + 0.3, e, h - 0.2, h + 0.08, 0.1, d - 0.12, BACK | LEFT | RIGHT);
    M.use(LAYER.PANEL, '#949c9f').box(m + 0.36, e, h + 0.08, h + 0.98, d - 0.3, d - 0.18, LEFT | RIGHT | BOTTOM);
    if (k < n) M.use(LAYER.PLAIN, INK).box((m + e) / 2 - 0.05, (m + e) / 2 + 0.05, h + 0.08, h + sh - 0.2, 0.9, 1.02, BACK | TOP | BOTTOM);
  }
  for (const s of [s0 + 0.4, m, e + 0.4]) M.use(LAYER.STUCCO, BEIGE).box(s - 0.4, s + 0.4, 0, base, d - 1.3, d - 0.5, TOP | BOTTOM);
}

/** Beams across an open roof at height h, square to the long axis and along it. */
function beams(M, ring, h, o, color, step = 4.7) {
  const line = (ox, oy, dx, dy, w, th) => { const t = lineRingIntersections(ox, oy, dx, dy, ring); for (let i = 0; i + 1 < t.length; i += 2) if (t[i + 1] - t[i] > 1) M.at(ox, oy, dx, dy, 0).box(t[i] + 0.3, t[i + 1] - 0.3, h - th, h - 0.04, -w / 2, w / 2, LEFT | RIGHT); };
  M.use(LAYER.PANEL, color);
  const n = Math.max(1, Math.round((2 * o.hl) / step));
  for (let i = 1; i < n; i++) { const s = -o.hl + (2 * o.hl * i) / n; line(o.cx + o.ux * s + o.uy * 60, o.cy + o.uy * s - o.ux * 60, -o.uy, o.ux, 0.24, 0.46); }
  for (const f of o.hw > 6 ? [-0.24, 0.3] : [0]) { const t = o.hw * f; line(o.cx - o.uy * t - o.ux * 80, o.cy + o.ux * t - o.uy * 80, o.ux, o.uy, 0.26, 0.5); }
}

/** Terrace: paving with squares of planting between low walls. */
function terrace(M, ring, h, o, seed, planted = 0.45) {
  M.use(LAYER.SCREED, '#aeaca6').cap(ring, [], h);
  const inner = offsetRing(ring, -0.8, 1.6), nu = Math.max(1, Math.round((2 * o.hl) / 4.7)), nv = Math.max(1, Math.round((2 * o.hw) / 4.6));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const s = -o.hl + (2 * o.hl * (i + 0.5)) / nu, t = -o.hw + (2 * o.hw * (j + 0.5)) / nv, x = o.cx + o.ux * s - o.uy * t, y = o.cy + o.uy * s + o.ux * t, r = hash(seed + i, j);
    const a = o.hl / nu - 0.28, b = o.hw / nv - 0.28, q = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([p, v]) => [x + o.ux * p - o.uy * v, y + o.uy * p + o.ux * v]);
    if (!q.every((p) => pointInRing(p[0], p[1], inner))) continue;
    M.at(x, y, o.ux, o.uy, h);
    if (r < planted) { M.use(LAYER.STUCCO, '#b9bab6').box(-a, a, 0, 0.42, -b, b, TOP | BOTTOM).use(LAYER.GRASS, r < planted / 2 ? '#7d8450' : '#6c7c48').box(-a + 0.12, a - 0.12, 0.3, 0.34, -b + 0.12, b - 0.12, BOTTOM); }
    else if (r > 0.8) M.use(LAYER.STUCCO, '#c4c5c1').box(-a, a, 0, 1.5 + r, -0.1, 0.1, BOTTOM);
    else M.use(LAYER.PAVERS, r > 0.62 ? '#8f8d88' : '#b8b4aa').box(-a, a, 0, 0.05, -b, b, BOTTOM);
  }
}

function apartment(C, B) {
  const P = C.part(B.key), M = P.M, sh = B.olive ? B.row : B.row / 2, blocks = B.blocks.map((b) => {
    const ring = ringArea(b.ring) < 0 ? b.ring.slice().reverse() : b.ring, H = b.h ?? b.crown ?? B.base + B.row * b.top;
    return { ...b, ring, H, z0: b.from ? B.base + B.row * b.from : B.base, o: obb(ring) };
  });
  const cover = blocks.map((b) => ({ ring: b.ring, a: b.from ? b.z0 : 0, b: b.H, id: b.id }));
  for (const k of B.stacks || []) { const b = blocks.find((q) => q.id === k.on), F = Face.between(P, b.ring[0], b.ring[1]); cover.push({ ring: ccw([F.pt(k.s[0], 0), F.pt(k.s[1], 0), F.pt(k.s[1], k.d), F.pt(k.s[0], k.d)]), a: k.base, b: k.top, id: 'stack' }); stack(F, k.s[0], k.s[1], k.d, k.top, k.base, sh); }
  const hidden = (x, y, h, id) => cover.some((c) => c.id !== id && h > c.a && h < c.b && pointInRing(x, y, c.ring));

  let idx = 0;
  for (const b of blocks) {
    const edges = b.ring.map((p, i) => Face.between(P, p, b.ring[(i + 1) % b.ring.length]));
    edges.forEach((F, i) => {
      const prev = edges[(i + edges.length - 1) % edges.length], next = edges[(i + 1) % edges.length], turn = (p, q) => Math.abs(p.ux * q.uy - p.uy * q.ux) > 0.3 || p.ux * q.ux + p.uy * q.uy < 0;
      const L = F.len, n = Math.max(1, Math.round(L / (B.olive ? 3.3 : B.band ? 5.2 : 4.75))), cl = turn(prev, F), cr = turn(F, next);
      const fill = b.grey?.includes(i) ? 'grey' : b.dark?.includes(i) ? 'dark' : '';
      for (let j = 0; j < n; j++, idx++) {
        const s0 = (L * j) / n, s1 = (L * (j + 1)) / n, q = F.pt((s0 + s1) / 2, 0.7), seed = hash(q[0], q[1]);
        // ground floor: open colonnade in front of a glazed lobby
        if (!b.from && !hidden(q[0], q[1], 2, b.id)) {
          if (b.stone) { M.at(F.x, F.y, F.ux, F.uy, 0).use(LAYER.STONE, '#a3a4a1').rect(s0, s1, 0, B.base, 0); if (seed < 0.6) { F.glass(s0 + 0.9, s1 - 0.9, 0.9, 3.2, 0.03, { room: ROOM.LOBBY, w: 3, sh: 4, base: 0, d: 5, tint: '#8c979b' }); F.M.use(LAYER.PLAIN, INK).box(s0 + 0.8, s1 - 0.8, 3.2, 3.3, 0, 0.1, BACK); } }
          else F.M.use(LAYER.STUCCO, BEIGE).box(s0 - (j || !cl ? 0.38 : 0), s0 + (j || !cl ? 0.38 : 0.76), 0, B.base, -1.2, -0.45, TOP | BOTTOM);
        }
        if (b.strip && !B.olive) { // tower with stripes from the first floor to the roof
          if (hidden(q[0], q[1], b.H - 3, b.id)) continue;
          const lo = hidden(q[0], q[1], B.base + 2, b.id) ? Math.max(...cover.filter((c) => c.id !== b.id && c.b < b.H - 3 && pointInRing(q[0], q[1], c.ring)).map((c) => c.b)) : B.base, k = Math.max(1, Math.round((b.H - 1.2 - lo) / sh)), g = (b.H - 1.2 - lo) / k;
          F.glass(s0, s1, lo, b.H - 1.2, -0.5, { room: ROOM.DORM, w: s1 - s0, sh: g, base: lo, d: 5, tint: '#8e989c', seed: Math.floor(seed * 40) });
          F.M.use(LAYER.STUCCO, '#aeaba0').box(s0, s0 + 0.5, lo, b.H - 1.2, -0.5, 0.05, BACK | TOP | BOTTOM).box(s1 - 0.5, s1, lo, b.H - 1.2, -0.5, 0.05, BACK | TOP | BOTTOM).box(s0, s1, b.H - 1.2, b.H, -0.5, 0.08, BACK).use(LAYER.RIB, RUST, 0.1).box(s0 + 0.5, s0 + 1.5, lo, b.H - 1.2, -0.5, -0.12, BACK | TOP | BOTTOM);
          for (let f = 0; f < k; f++) F.M.use(LAYER.PLAIN, '#6b7073').box(s0 + 1.5, s1 - 0.5, lo + f * g - 0.16, lo + f * g + 0.16, -0.5, -0.3, BACK | LEFT | RIGHT).use(LAYER.LOUVER, GREY).box(s1 - 1.5, s1 - 0.5, lo + f * g + 0.16, lo + f * g + 1.5, -0.5, -0.22, BACK | BOTTOM);
          continue;
        }
        if (B.olive) {
          for (let k = b.from || 0; k < b.top; k++) {
            const z = B.base + B.row * k;
            if (hidden(q[0], q[1], z + 1.5, b.id)) continue;
            if (b.blank && F.len < 12) { F.M.use(LAYER.STUCCO, '#7f8279').rect(s0, s1, z, z + B.row, 0); continue; }
            if (b.blank) { F.M.use(LAYER.LOUVER, '#7d8078').rect(s0, s1, z, z + B.row, -0.05).use(LAYER.STUCCO, OLIVE).box(s0 - 0.12, s0 + 0.12, z, z + B.row, -0.05, 0.12, BACK | TOP | BOTTOM); continue; }
            bay(F, s0, s1, z, z + B.row, { seed: hash(seed, k) });
          }
          if (b.crown) bay(F, s0, s1, b.terr, b.crown, { crown: true, seed });
          continue;
        }
        for (let k = b.from || 0; k < b.top; k++) {
          const z = B.base + B.row * k, last = k === b.top - 1;
          if (hidden(q[0], q[1], z + B.row / 2, b.id)) continue;
          const J = (m) => !B.band || (m + (k % 2)) % 3 !== 1;
          frame(F, s0, s1, z, z + B.row, { jl: (j === 0 && cl) || J(idx), jr: (j === n - 1 && cr) || J(idx + 1), open: last ? b.open || 0 : 0, seed: hash(seed, k + 3), sh, fill });
        }
      }
    });
    // floor above the open ground floor, lobby behind the columns
    M.use(LAYER.STUCCO, '#c3c4c0').cap(b.ring, [], (b.from ? b.z0 : B.base) - 0.06, { up: false });
    M.use(LAYER.PANEL, B.olive ? OLIVE : WHITE).sweep(b.ring, [[-0.4, b.z0 - 0.42], [0.02, b.z0 - 0.42], [0.02, b.z0 + 0.02]], { closed: true });
    const core = offsetRing(b.ring, -3.1, 1.8);
    if (!b.from) {
      M.use(LAYER.PAVERS, '#bab6ad').cap(offsetRing(b.ring, 0.9, 2), [], 0.045).sweep(offsetRing(b.ring, 0.9, 2), [[0, -0.06], [0, 0.045]], { closed: true });
      C.paved.push({ ring: offsetRing(b.ring, 1.2, 2), holes: [] });
      if (!b.stone && Math.abs(ringArea(core)) > 20) core.forEach((p, i) => { const F = Face.between(P, p, core[(i + 1) % core.length]); if (F.len < 0.5) return; if ((i + b.id.charCodeAt(0)) % 3 === 0) F.M.use(LAYER.STONE, '#aaa8a1').rect(0, F.len, 0, B.base, 0); else { F.glass(0, F.len, 0.1, B.base - 0.4, 0, { room: ROOM.LOBBY, w: 4.2, sh: 4.4, base: 0, d: 6, tint: '#9aa5a8' }); F.M.use(LAYER.PLAIN, INK); for (let s = 0; s <= F.len; s += 2.1) F.M.box(s - 0.03, s + 0.03, 0, B.base - 0.3, 0, 0.07, BACK | TOP | BOTTOM); } });
      C.solid(B.key, b.stone ? b.ring : core, 0, B.base, { pick: false });
    }
    C.solid(B.key, b.ring, b.z0 - 0.4, b.terr, { walk: false });
    // roof
    if (b.garden) { terrace(M, b.ring, b.terr, b.o, idx, 0.75); parapet(M, b.ring, b.terr, b.H + 0.9 - (b.H > b.terr ? b.H - b.terr : 0), { color: B.olive ? OLIVE : WHITE, w: 0.3 }); }
    else if (b.open || b.crown) { terrace(M, b.ring, b.terr, b.o, idx); beams(M, b.ring, b.H - 0.1, b.o, B.olive ? '#a6a79d' : WHITE); }
    else { M.use(LAYER.SCREED, ROOF).cap(b.ring, [], b.terr); if (b.H > b.terr + 0.1) M.use(LAYER.STUCCO, '#c9cac7').sweep(b.ring, [[-0.56, b.H], [-0.56, b.terr]], { closed: true }); else parapet(M, b.ring, b.terr, b.terr + 0.7, { color: B.olive ? OLIVE : WHITE }); if (b.strip && B.olive) terrace(M, b.ring, b.terr + 0.01, b.o, idx, 0.8); }
  }
  for (const [h, ring] of B.rooms || []) {
    const r = ringArea(ring) < 0 ? ring.slice().reverse() : ring, c = obb(r), b = blocks.filter((q) => pointInRing(c.cx, c.cy, q.ring)).sort((p, q) => p.terr - q.terr)[0], z = b?.terr ?? 0;
    M.use(B.olive ? LAYER.STUCCO : LAYER.RIB, B.olive ? '#74776e' : '#5f4a46').walls(r, z, h).use(LAYER.SCREED, '#c3c5c4').cap(r, [], h - 0.05);
    parapet(M, r, h - 0.05, h + 0.28, { w: 0.2, color: B.olive ? OLIVE : '#d9dbdb' });
    const F = new Face(P, c.cx, c.cy, c.ux, c.uy, 0);
    for (let k = 0; k < 4; k++) ventPipe(F, c.hl * (1.4 * hash(k, c.cx) - 0.7), c.hw * (1.2 * hash(c.cy, k) - 0.6), h, 0.55);
    condensers(F, -c.hl * 0.5, -c.hw - 2.4, z + 0.05, 3, {});
    C.solid(B.key, r, z, h, { walk: false });
  }
  for (const [x, y] of B.tanks || []) tanks(new Face(P, x, y, 1, 0, 0), 0, 0, 41, 1, { r: 0.72, H: 2.5 });
  for (const [h, ring] of B.podium || []) { // glazed ground-floor wings with a white edge
    const r = ringArea(ring) < 0 ? ring.slice().reverse() : ring;
    r.forEach((p, i) => {
      const F = Face.between(P, p, r[(i + 1) % r.length]); if (blocks.some((q) => pointInRing(...F.pt(F.len / 2, 0.5), q.ring))) return;
      F.glass(0.3, F.len - 0.3, 0.15, h - 0.9, -0.5, { room: ROOM.SHOP, w: 4.4, sh: h - 0.4, base: 0, d: 8, tint: '#a5b0b2' });
      const n = Math.max(1, Math.round(F.len / 4.4)); F.M.use(LAYER.PANEL, WHITE).box(0, F.len, h - 0.95, h + 0.25, -0.6, 0, 0).box(0, F.len, 0, 0.16, -0.6, 0, BACK); for (let k = 0; k <= n; k++) F.M.box(Math.max(0, (F.len * k) / n - 0.22), Math.min(F.len, (F.len * k) / n + 0.22), 0.1, h - 0.9, -0.6, 0, BACK | TOP | BOTTOM);
      F.M.use(LAYER.PLAIN, INK); for (let k = 0; k < n; k++) F.M.box((F.len * (k + 0.5)) / n - 0.03, (F.len * (k + 0.5)) / n + 0.03, 0.1, h - 0.9, -0.5, -0.42, BACK | TOP | BOTTOM);
    });
    M.use(LAYER.SCREED, '#b7b8b6').cap(r, [], h - 0.1);
    C.solid(B.key, r, 0, h);
  }
  for (const { line, h } of B.balconies || []) { // small balcony towers on the street side
    const F = Face.between(P, line[0], line[1]), n = Math.round((h - 5) / 2.95);
    for (const [a, b] of F.len > 12 ? [[0.6, F.len * 0.46], [F.len * 0.54, F.len - 0.6]] : [[0.6, F.len - 0.6]]) {
      F.glass(a, b, 4.7, h - 0.4, 0.05, { room: ROOM.DORM, w: (b - a) / 2, sh: 2.95, base: 4.7, d: 5, tint: '#87918f', seed: 4 });
      for (const s of [a, b - 0.3]) F.M.use(LAYER.STUCCO, '#7d8078').box(s, s + 0.3, 4.4, h, 0, 1.6, BACK);
      for (let k = 0; k * 2 < n; k++) { const z = 4.7 + k * 5.9, l = (b - a) * 0.52, s = (k + (a > 1 ? 1 : 0)) % 2 ? a - 0.1 : b + 0.1 - l, e = Math.min(z + 5.9, h); F.M.use(LAYER.PANEL, WHITE).box(s, s + l, z - 0.2, z + 0.2, 0, 2.1, BACK).box(s, s + l, e - 0.2, e + 0.2, 0, 2.1, BACK).box(s, s + 0.34, z + 0.2, e - 0.2, 0, 2.1, BACK | TOP | BOTTOM).box(s + l - 0.34, s + l, z + 0.2, e - 0.2, 0, 2.1, BACK | TOP | BOTTOM); }
      for (let k = 0; k <= n; k++) { const z = 4.7 + k * 2.95; F.M.use(LAYER.STUCCO, '#85888a').box(a, b, z - 0.2, z + 0.1, 0, 1.86, BACK | LEFT | RIGHT); if (k < n) { F.T.use(0, '#c6d2d4').rect(a + 0.3, b - 0.3, z + 0.12, z + 1.05, 1.8); F.M.use(LAYER.PLAIN, '#9da4a6').box(a + 0.3, b - 0.3, z + 1.04, z + 1.1, 1.76, 1.84, LEFT | RIGHT); } }
    }
  }
  const big = obb(blocks.flatMap((b) => b.ring));
  for (const b of blocks) C.addFootprint(B.key, b.ring);
  C.anchors.set(B.key, { x: big.cx, y: big.cy, h: Math.max(...blocks.map((b) => b.H)) + 4 });
}

/** Villas: two storeys between blank side walls, deep glazed fronts to the garden, a drive and carport to the street. */
function villas(C, key, list) {
  const P = C.part(key), M = P.M, H = 7.6, F2 = 3.7;
  let sx = 0, sy = 0;
  list.forEach(([nw, ne, se, sw], i) => {
    const ring = ccw([nw, sw, se, ne]), N = Face.between(P, ne, nw), S = Face.between(P, sw, se), wall = '#cdc9c0', L = N.len, K = S.len;
    for (const q of ring) { sx += q[0]; sy += q[1]; }
    // side walls stand out beyond both fronts
    for (const [a, b] of [[nw, sw], [se, ne]]) { const F = Face.between(P, a, b); F.M.use(LAYER.STUCCO, wall, 0.06).box(0, F.len, 0, H, -0.32, 0, BOTTOM); F.M.use(LAYER.PLAIN, '#8d8b86').rect(0.4, F.len - 0.4, F2 - 0.02, F2 + 0.02, 0.006); }
    // garden side
    N.glass(0.3, L - 0.3, 0.1, 3.1, -1.7, { room: ROOM.LOBBY, w: 5, sh: 3.4, base: 0, d: 7, tint: '#96a1a4', seed: i }).glass(0.3, L - 0.3, F2 + 0.1, H - 0.5, -1.2, { room: ROOM.DORM, w: L / 3, sh: H - 0.4 - F2, base: F2, d: 6, tint: '#8d979a', seed: i + 3 });
    N.M.use(LAYER.STUCCO, '#d9d6ce').box(0.3, L - 0.3, 3.1, F2 + 0.1, -1.8, -0.15, 0).box(0.3, L - 0.3, H - 0.5, H, -1.6, -0.1, 0).use(LAYER.PLAIN, INK);
    for (let k = 0; k <= 6; k++) N.M.box(0.3 + ((L - 0.6) * k) / 6 - 0.03, 0.3 + ((L - 0.6) * k) / 6 + 0.03, 0.1, 3.1, -1.7, -1.6, BACK | TOP | BOTTOM).box(0.3 + ((L - 0.6) * k) / 6 - 0.03, 0.3 + ((L - 0.6) * k) / 6 + 0.03, F2 + 0.1, H - 0.5, -1.2, -1.12, BACK | TOP | BOTTOM);
    N.M.use(LAYER.RIB, '#76504a').box(L * 0.2, L * 0.42, F2 + 0.1, H - 0.5, -1.2, -1, BACK | TOP | BOTTOM).box(L * 0.74, L * 0.86, F2 + 0.1, H - 0.5, -1.2, -1, BACK | TOP | BOTTOM);
    P.T.use(0, '#d5dfe0'); N.T.rect(0.35, L - 0.35, F2 + 0.15, F2 + 1.1, -0.3); N.M.use(LAYER.PLAIN, '#8f9698').box(0.35, L - 0.35, F2 + 1.08, F2 + 1.14, -0.33, -0.27, 0);
    // street side: carport, entrance, a band of windows
    S.M.use(LAYER.STUCCO, '#d3d0c8').rect(0.3, K - 0.3, 0, H - 0.5, -1.1).box(0.3, K - 0.3, 3, F2, -1.1, -0.1, BACK).box(0.3, K - 0.3, H - 0.5, H, -1.2, -0.1, 0);
    S.M.use(LAYER.LOUVER, '#8d9294').rect(0.8, K * 0.52, 0.05, 2.6, -1.06).use(LAYER.TIMBER, '#7a5c49').rect(K * 0.6, K * 0.6 + 1.2, 0.05, 2.5, -1.05);
    S.glass(K * 0.76, K - 0.7, 0.4, 2.6, -1.05, { room: ROOM.LOBBY, w: 3, sh: 3.2, base: 0, d: 5 }).glass(0.9, K * 0.46, F2 + 0.9, H - 1, -1.05, { room: ROOM.DORM, w: 2.4, sh: 3.4, base: F2, d: 5, seed: i }).glass(K * 0.56, K - 0.9, F2 + 0.4, H - 1, -1.05, { room: ROOM.DORM, w: 2.4, sh: 3.4, base: F2, d: 5, seed: i + 2 });
    S.M.use(LAYER.PLAIN, INK); for (const [a, b, z] of [[0.9, K * 0.46, F2 + 0.9], [K * 0.56, K - 0.9, F2 + 0.4]]) for (let k = 0; k <= 3; k++) S.M.box(a + ((b - a) * k) / 3 - 0.025, a + ((b - a) * k) / 3 + 0.025, z, H - 1, -1.05, -1, BACK | TOP | BOTTOM);
    // roof with two long openings over the light wells
    const R = offsetRing(ring, -0.1, 2);
    M.use(LAYER.SCREED, i % 2 ? '#c4c5c3' : '#b3b5b4').cap(R, [], H - 0.18); parapet(M, ring, H - 0.18, H + 0.22, { w: 0.24, color: '#c8c7c3' });
    for (const [F, s0, s1] of [[N, 0.8, L * 0.5], [N, L * 0.55, L - 0.8], [S, 0.8, K * 0.46], [S, K * 0.52, K - 0.8]]) F.M.use(LAYER.STUCCO, '#bfc0bd').box(s0, s1, H - 0.2, H + 0.12, -2.5, -0.7, BOTTOM).use(LAYER.PLAIN, '#6c7274').box(s0 + 0.2, s1 - 0.2, H + 0.1, H + 0.13, -2.3, -0.9, BOTTOM);
    // timber deck with a seat, stones and hedge along the plot border
    const deck = [N.pt(1.2, 0.3), N.pt(1.2, 6.6), N.pt(L - 1.8, 6.6), N.pt(L - 1.8, 0.3)];
    M.use(LAYER.TIMBER, '#8f7b72').cap(ringArea(deck) < 0 ? deck.slice().reverse() : deck, [], 0.16, { ang: Math.atan2(N.uy, N.ux) + Math.PI / 2 }).use(LAYER.PLAIN, '#776860').walls(ringArea(deck) < 0 ? deck.slice().reverse() : deck, -0.05, 0.16);
    N.M.use(LAYER.STUCCO, '#dcdad4').box(2.2, 5.2, 0.16, 0.6, 5.2, 5.75, BOTTOM);
    C.paved.push({ ring: ccw(deck), holes: [] });
    for (const [F, s, len] of [[N, L + 0.1, 12], [S, -0.1, 11]]) for (let t = 0.4; t < len; t += 0.62) F.M.use(LAYER.STONE, '#e4e2dc').box(s - 0.16, s + 0.16, 0, 0.13, t, t + 0.4, BOTTOM);
    for (let t = 1; t < 9; t += 0.95) { const p = N.pt(L + 0.7, t); C.tufts.push([p[0], p[1], 0, 0.75, 0]); }
    for (let s = 0.6; s < L; s += 1.05) { const p = N.pt(s, 7.6); C.tufts.push([p[0], p[1], 0, 0.8 + 0.3 * M.rand(), 0]); }
    C.solid(key, ring, 0, H); C.addFootprint(key, ring);
  });
  C.anchors.set(key, { x: sx / list.length / 4, y: sy / list.length / 4, h: 12 });
}

/** Drives of the villas with two bays each, garden strips in front of the blocks, the garage ramp under FAC7. */
function grounds(C) {
  const P = C.part('', 'faculty-grounds'), M = P.M; P.group = 'ground';
  DRIVES.forEach(({ pad, neck, bays }, i) => {
    const z = 0.022 + (i % 3) * 0.003, whole = ccw(pad), lane = ccw(neck);
    M.use(LAYER.ASPHALT, '#7b7e81').cap(whole, [], z).cap(lane, [], z + 0.001).use(LAYER.CONCRETE, '#dcdad3');
    for (const r of [whole, lane]) for (let k = 0; k < r.length; k++) { const a = r[k], b = r[(k + 1) % r.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], other = r === whole ? lane : whole; if (!pointInRing(...m, offsetRing(other, 0.3, 2)) && !C.nearRoad(...m, 0.6)) M.sweep([a, b], [[0.12, -0.06], [0.12, 0.1], [-0.04, 0.1], [-0.04, 0]], { caps: true }); }
    const [a, b, c, d] = pad, mix = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
    M.use(LAYER.PLAIN, '#e6e6e0'); for (let k = 1; k < bays; k++) M.sweep([mix(a, b, k / bays), mix(d, c, k / bays)], [[0.06, z + 0.02], [-0.06, z + 0.02]]);
    M.sweep([d, c], [[0.06, z + 0.02], [-0.06, z + 0.02]]);
    C.paved.push({ ring: whole, holes: [] }, { ring: lane, holes: [] });
  });
  for (const r of LAWNS) lawn(M, spline(ccw(r), { closed: true, step: 1.4, straight: 5 }), 0.05, { tone: GROUND.lawn });
  M.use(LAYER.ASPHALT, '#75787b').cap(ccw(RAMP), [], 0.05);
  M.use(LAYER.PLAIN, '#e2b43c'); for (const s of [-1, 1]) M.sweep([[425.2 + s * 0.4, 121.5], [425.2 + s * 0.3, 141]], [[0.05, 0.075], [-0.05, 0.075]]);
  for (const [a, b] of [[RAMP[0], RAMP[3]], [RAMP[2], RAMP[1]]]) M.use(LAYER.CONCRETE, '#c2c1bb').sweep([a, b], [[0.15, 0], [0.15, 0.55], [-0.15, 0.55], [-0.15, 0]], { caps: true });
}

export function buildFaculty(C) {
  grounds(C);
  for (const B of FACULTY) apartment(C, B);
  for (const key of Object.keys(VILLAS)) villas(C, key, VILLAS[key]);
}
