// Student residences: slabs of six to eighteen storeys with grey stair towers and six-storey wings round planted
// courts. Plans, façade rhythm and roofs are measured (data/dorm-plan.js); dorm-fronts.js draws the façades, dorm-roofs.js
// the roofs. This module puts the buildings together and adds the free-standing roofs between them.
import { LAYER, ROOM, BACK, TOP, BOTTOM, Face, along } from '../build/facade.js';
import { ellipse, strip, shift } from '../build/shape.js';
import { ccw } from './campus.js';
import { ribbon } from './ground.js';
import { front, SLOT } from './dorm-fronts.js';
import { core, outline, ringOf, roofs } from './dorm-roofs.js';
import { DORMS, HALLS, WALKS, COVERED, LINKS, SKYLIGHT_ROOF, DISCS, DRUM } from '../data/dorm-plan.js';

const CREAM = '#e2dad0', INK = '#3b4146', SIDES = ['S', 'E', 'N', 'W']; // sides in the order in which they follow each other round a building
const DEPTH = { x: SLOT, G: 2.4, q: 2.4, v: 2.4, V: 2.4, B: 2 }; // recesses the light has to know about

/** Frame of a building: local (s, t) → map. */
class Block {
  constructor(o, dir) { const a = (dir * Math.PI) / 180; this.o = o; this.c = Math.cos(a); this.s = Math.sin(a); }
  pt(s, t) { return [this.o[0] + this.c * s - this.s * t, this.o[1] + this.s * s + this.c * t]; }
  turned(deg, s, t) { return new Block(this.pt(s, t), (Math.atan2(this.s, this.c) * 180) / Math.PI + deg); }
}
/** Wall of a box towards one side, running counter-clockwise. */
function wall(P, B, [s0, s1, t0, t1], side) {
  const c = { S: [[s0, t0], [s1, t0]], E: [[s1, t0], [s1, t1]], N: [[s1, t1], [s0, t1]], W: [[s0, t1], [s0, t0]] }[side];
  return Face.between(P, B.pt(...c[0]), B.pt(...c[1]));
}

/** One volume: its four fronts. Stair slots found in them are added to `slots` for the roof. */
function bar(C, P, key, B0, b, d, slots) {
  const [s0, s1, t0, t1, h] = b.r, notch = [...(b.cut || [])], words = (k) => (b[SIDES[(k + 4) % 4]] || '').split(' '); let B = B0, r = b.r;
  if (b.rot) { const cs = (s0 + s1) / 2, ct = (t0 + t1) / 2; B = B0.turned(b.rot, cs, ct); r = [s0 - cs, s1 - cs, t0 - ct, t1 - ct]; }
  SIDES.forEach((side, i) => {
    if (!b[side]) return;
    const ends = [/[qV]/.test(words(i - 1).pop()[0]), /[qV]/.test(words(i + 1)[0][0])];
    const at = (k) => (b.cut || []).some(([a0, , b0]) => `${Math.abs(a0 - s0) < 0.1},${Math.abs(b0 - t0) < 0.1}` === ['true,true', 'false,true', 'false,false', 'true,false'][k % 4]); // is this corner (SW, SE, NE, NW) taken out?
    const list = front(wall(P, B, r, side), b[side], h, { bands: b.bands, flush: d.flush, step: d.step, portal: b.portal?.[side], ends, cut: [at(i), at(i + 1)] });
    for (const { k, a, b: e } of list) if (DEPTH[k]) { // recesses: open to the sky (x) or only towards the front
      const z = DEPTH[k], q = { S: [s0 + a, s0 + e, t0, t0 + z], E: [s1 - z, s1, t0 + a, t0 + e], N: [s1 - e, s1 - a, t1 - z, t1], W: [s0, s0 + z, t1 - e, t1 - a] }[side];
      notch.push(q); if (k === 'x') slots.push(q); else if (k === 'B') slots.push({ S: [q[0], q[1], t0, t0 + 1.7], E: [s1 - 1.7, s1, q[2], q[3]], N: [q[0], q[1], t1 - 1.7, t1], W: [s0, s0 + 1.7, q[2], q[3]] }[side]);
    }
  });
  for (const [a0, a1, b0, b1, kw = 'T', kt = 'T'] of b.cut || []) { // the two walls of a corner taken out of the box
    const west = Math.abs(a0 - s0) < 0.1, south = Math.abs(b0 - t0) < 0.1, q = (p, e, k, last) => front(Face.between(P, B.pt(...p), B.pt(...e)), k, h, { inner: [!last, last] }); // `last`: they meet at the end of this one
    if (west) q([a1, b1], [a1, b0], kw, !south); else q([a0, b0], [a0, b1], kw, south);
    if (south) q([a0, b1], [a1, b1], kt, west); else q([a1, b0], [a0, b0], kt, !west);
    slots.push([a0, a1, b0, b1]);
  }
  for (const ring of b.rot ? [ringOf(B, r)] : outline(B, [r], notch)) C.solid(key, ring, 0, h);
}

/** Lettering that runs down a wall. */
function sign(C, P, key, B, d, { side, bar: i = 0, at, size, dark, text }) {
  const F = wall(P, B, d.bars[i].r, side), [x, y] = F.pt(at, 0.03);
  for (const [ch, h] of text) C.lettering.line(ch, { p: [x, y, h], r: [F.ux, F.uy, 0], u: [0, 0, 1], size, color: dark ? '#3d4348' : '#f3f5f6', depth: 0.1, glow: dark ? 0 : 0.5, key });
}

/** One-storey hall in the corner between two wings: a thin pale roof reaching out over dark glass that stands back under it. */
function corner(C, P, B, [s0, s1, t0, t1, h], bars) {
  const inside = (s, t) => bars.some(({ r: q }) => s > q[0] && s < q[1] && t > q[2] && t < q[3]), sm = (s0 + s1) / 2, tm = (t0 + t1) / 2;
  const back = (s, t) => (inside(s, t) ? -0.1 : 1.35), r = ringOf(B, [s0, s1, t0, t1]), z = h - 0.42; // walls against a wing stay where they are
  const g = ringOf(B, [s0 + back(s0 - 0.6, tm), s1 - back(s1 + 0.6, tm), t0 + back(sm, t0 - 0.6), t1 - back(sm, t1 + 0.6)]), M = P.M;
  M.use(LAYER.SPRAY, '#b9b6b2').sweep(r, [[-0.05, z], [-0.05, h - 0.12]], { closed: true }).use(LAYER.POWDER, '#dcd9d4').sweep(r, [[-0.05, h - 0.12], [0.02, h - 0.12], [0.02, h], [-0.3, h], [-0.3, h - 0.06]], { closed: true }).sweep(r, [[-0.4, z], [0, z], [0, z + 0.08], [-0.05, z + 0.08]], { closed: true });
  M.use(LAYER.SCREED, '#b7b3ae').cap(r, [], h - 0.06).use(LAYER.SPRAY, '#9d9b98').cap(r, [], z + 0.008, { up: false });
  for (let i = 0; i < 4; i++) {
    const F = Face.between(P, g[i], g[(i + 1) % 4]), n = Math.max(1, Math.round(F.len / 1.5)), d = F.len / n;
    F.glass(0, F.len, 0.12, z, 0, { room: ROOM.LOBBY, w: d * 2, sh: h, base: 0, tint: '#7d878c', seed: i });
    F.M.use(LAYER.POWDER, INK); for (let k = 0; k <= n; k++) F.M.box(k * d - 0.035, k * d + 0.035, 0, z, 0, 0.09, BACK | TOP | BOTTOM);
    F.M.box(0, F.len, 2.66, 2.73, 0, 0.08, BACK).use(LAYER.STONE, '#7f807f').box(0, F.len, 0, 0.12, -0.05, 0.05, BACK | BOTTOM);
  }
  C.solid('', g, 0, z, { pick: false }); C.solid('', r, z, h, { walk: false, pick: false });
}

// ------------------------------------------------------------------ between the buildings
function hall(C, { key = '', c, h, well, tone = '#d3cdc3', edge, gutter }) {
  const P = C.part(key, key ? '' : 'halls'), M = P.M, r = ccw(c);
  M.use(LAYER.SPRAY, CREAM).sweep(r, [[0.5, h - 0.75], [0.62, h - 0.7], [0.62, h], [0.2, h], [0.2, h - 0.3]], { closed: true });
  M.use(LAYER.POWDER, '#d9d3c5').sweep(r, [[-0.6, h - 0.75], [0.5, h - 0.75]], { closed: true });
  M.use(LAYER.SCREED, tone).cap(r, [], h - 0.3);
  if (edge) { const F = Face.between(P, c[1], c[0]); F.M.use(LAYER.SPRAY, edge).box(-0.55, F.len + 0.55, h - 0.02, h + 0.012, -0.08, 0.5, BOTTOM); }
  if (gutter) { // a kerb with a dark gutter beside it divides the roof
    const F = Face.between(P, c[1], c[0]), [d, joints] = gutter, w = Math.hypot(c[2][0] - c[1][0], c[2][1] - c[1][1]);
    F.M.use(LAYER.SPRAY, '#c6c2be').box(0.2, F.len - 0.2, h - 0.3, h - 0.06, -d - 0.3, -d + 0.3, BOTTOM).use(LAYER.POWDER, '#4a4745').box(0.2, F.len - 0.2, h - 0.3, h - 0.28, -d - 0.75, -d - 0.3, BOTTOM);
    F.M.use(LAYER.POWDER, '#6f6c6b'); for (const s of joints) F.M.box(s - 0.035, s + 0.035, h - 0.3, h - 0.285, -d + 0.3, -0.2, BOTTOM).box(s - 1.6, s - 1.53, h - 0.3, h - 0.285, 0.2 - w, -d - 0.75, BOTTOM);
  }
  for (let i = 0; i < r.length; i++) {
    const F = Face.between(P, r[i], r[(i + 1) % r.length]), n = Math.max(1, Math.round(F.len / 4)), d = F.len / n;
    F.glass(0, F.len, 0.3, h - 0.75, -0.6, { room: ROOM.LOBBY, w: d, sh: h, base: 0, tint: '#a6adad', seed: i });
    for (let k = 0; k <= n; k++) F.M.use(LAYER.SPRAY, CREAM).box(k * d - 0.35, k * d + 0.35, 0, h - 0.75, -0.62, 0.1, TOP | BOTTOM);
    F.M.use(LAYER.SPRAY, '#cfc8ba').box(0, F.len, 0, 0.35, -0.62, -0.1, BOTTOM);
  }
  if (well) M.use(LAYER.POWDER, '#3f4242').sweep(well, [[0.2, h - 0.28], [-0.2, h - 0.28]], {}).use(LAYER.POWDER, '#d9cbb5').sweep(well, [[0.42, h - 0.3], [0.42, h - 0.16], [0.2, h - 0.16], [0.2, h - 0.3]], { caps: true }).sweep(well, [[-0.2, h - 0.3], [-0.2, h - 0.16], [-0.42, h - 0.16], [-0.42, h - 0.3]], { caps: true }); // narrow light well
  C.solid(key, r, 0, h, { pick: !!key });
  if (key) { C.addFootprint(key, r); C.anchors.set(key, { x: (r[0][0] + r[2][0]) / 2, y: (r[0][1] + r[2][1]) / 2, h: h + 4 }); }
}

const box = (ring) => [Math.min, Math.max].flatMap((f) => [0, 1].map((i) => f(...ring.map((q) => q[i])))); // of a ring: x0, y0, x1, y1

/** Low roofs between the glass walks and the entrances: flat slabs, single beams, and panes between beams, all on square posts. */
function links(C) {
  const P = C.part('', 'dormlinks'), M = P.M, mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  const beam = (a, b, h, w, d) => { const F = Face.between(P, a, b); F.M.box(0, F.len, h - d, h, -w / 2, w / 2, 0); };
  const posts = (a, b, n, h, tone, w = 0.2) => { for (let i = 0; i < n; i++) {
    const [x, y] = mix(a, b, n > 1 ? 0.03 + (0.94 * i) / (n - 1) : 0.03), F = Face.between(P, [x, y], b); F.M.use(LAYER.SPRAY, tone).box(-w, w, 0, h, -w, w, TOP | BOTTOM);
    C.addBlocker([[-w, -w], [w, -w], [w, w], [-w, w]].map(([p, q]) => [x + p, y + q]), 0, C.walkBlockers, [], { top: h });
  } };
  const roof = (ring, h, d) => { C.solid('', ring, h - d, h, { walk: false, pick: false }); C.noTrees.insertBox(...box(ring), { ring }); C.lampSpots.push({ x: (box(ring)[0] + box(ring)[2]) / 2, y: (box(ring)[1] + box(ring)[3]) / 2, h: h - 0.5, r: 8, color: '#ffe3bd', power: 0.8 }); };
  for (const { c, w, h, tone, joints = [], joint = '#e4e0da' } of LINKS.slabs) { // a ring, or a centre line with its width
    const r = ccw(w ? [...shift(c, w / 2), ...shift(c, -w / 2).reverse()] : c);
    M.use(LAYER.SCREED, tone).cap(r, [], h).use(LAYER.POWDER, '#cfcac2').cap(r, [], h - 0.38, { up: false }).use(LAYER.SPRAY, w ? '#e2dace' : tone).sweep(r, [[0, h - 0.38], [0, h]], { closed: true });
    M.use(LAYER.PLAIN, joint); for (const l of joints) ribbon(M, l, 0.07, h + 0.012);
    roof(r, h, 0.38);
  }
  for (const { a, b, h, w, tone, posts: n } of LINKS.beams) { M.use(LAYER.SPRAY, tone); beam(a, b, h, w, Math.min(0.55, w * 1.6)); posts(a, b, n, h - 0.2, tone, Math.min(0.2, w / 2)); }
  for (const { c: [a, b, e, d], h, n, m, pane, beam: tone, posts: k } of LINKS.bays) {
    const r = ccw([a, b, e, d]); M.use(LAYER.GLOSS, pane, 0.04).cap(r, [], h - 0.08).use(LAYER.POWDER, '#d5d3ce').cap(r, [], h - 0.12, { up: false }).use(LAYER.SPRAY, tone);
    for (let i = 0; i <= n; i++) beam(mix(a, b, i / n), mix(d, e, i / n), h, i % n ? 0.3 : 0.2, 0.36);
    beam(a, b, h + 0.01, 0.22, 0.4); beam(d, e, h + 0.01, 0.22, 0.4); M.use(LAYER.POWDER, '#6e6a66'); for (let i = 1; i < m; i++) beam(mix(a, d, i / m), mix(b, e, i / m), h - 0.04, 0.07, 0.1);
    posts(a, b, k, h - 0.2, '#ddd5ca', 0.16); roof(r, h, 0.12);
  }
}

function glassWalks(C) {
  const P = C.part('', 'dormwalks'), M = P.M;
  for (const { line, w, h } of WALKS) {
    const a = shift(line, -w / 2), b = shift(line, w / 2), ring = ccw([...b, ...a.slice().reverse()]);
    M.use(LAYER.SPRAY, '#e9e1d6');
    for (const p of [b, a.slice().reverse()]) M.sweep(p, [[0, h - 0.55], [0, h], [-0.75, h], [-0.75, h - 0.55], [0, h - 0.55]], { caps: true });
    for (const [q, r] of [[a[0], b[0]], [b[b.length - 1], a[a.length - 1]]]) { const F = Face.between(P, q, r); F.M.box(0, F.len, h - 0.55, h + 0.004, -1, 0, 0); }
    // three rows of frosted panes with dark joints, cream ribs below them
    const g = w / 2 - 0.75, pane = (2 * g) / 3;
    M.use(LAYER.GLOSS, '#b7c8c4', 0.05); strip(M, shift(line, -g), shift(line, g), h - 0.12); M.use(LAYER.POWDER, '#d5dfda'); strip(M, shift(line, g), shift(line, -g), h - 0.16);
    M.use(LAYER.PLAIN, '#6f7b79'); for (const t of [-pane / 2, pane / 2]) ribbon(M, shift(line, t), 0.035, h - 0.112);
    for (const p of along(line, 1.6, { inset: 1 })) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#6f7b79').box(-0.02, 0.02, h - 0.13, h - 0.108, -g, g, BOTTOM).use(LAYER.POWDER, '#dfd9ca').box(-0.05, 0.05, h - 0.32, h - 0.16, -g, g, TOP);
    for (const p of along(line, 3.9, { inset: 0.5 })) for (const t of [-w / 2 + 0.3, w / 2 - 0.3]) {
      M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.SPRAY, CREAM).box(-0.42, 0.42, 0, h - 0.55, t - 0.22, t + 0.22, TOP | BOTTOM);
      const x = p[0] + p[3] * t, y = p[1] - p[2] * t; C.addBlocker([[x - 0.4, y - 0.4], [x + 0.4, y - 0.4], [x + 0.4, y + 0.4], [x - 0.4, y + 0.4]], 0, C.walkBlockers, [], { top: h });
    }
    for (const p of along(line, 8, { inset: 3 })) C.lampSpots.push({ x: p[0], y: p[1], h: h - 0.4, r: 9, color: '#ffe3bd', power: 0.9 });
    C.solid('', ring, h - 0.6, h, { walk: false, pick: false });
    C.noTrees.insertBox(...box(ring), { ring });
  }
  for (const { line, w, h } of COVERED) { // flat grey roofs with a joint every five metres on slim columns
    const a = shift(line, -w / 2), b = shift(line, w / 2), ring = ccw([...b, ...a.slice().reverse()]);
    M.use(LAYER.SPRAY, '#c3c5c6').sweep(ring, [[0, h - 0.5], [0, h], [-0.22, h], [-0.22, h - 0.1]], { closed: true }).use(LAYER.SCREED, '#a4a7aa').cap(ring, [], h - 0.1).use(LAYER.POWDER, '#d6d7d5').cap(ring, [], h - 0.5, { up: false });
    for (const p of along(line, 5, { inset: 0.6 })) { M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#83878a').box(-0.05, 0.05, h - 0.1, h - 0.07, -w / 2 + 0.25, w / 2 - 0.25, BOTTOM); for (const t of [-w / 2 + 0.45, w / 2 - 0.45]) { const x = p[0] + p[3] * t, y = p[1] - p[2] * t; M.use(LAYER.SPRAY, '#c9cbcb').cyl(x, y, 0, h - 0.5, 0.17, 0.17, 12, { top: false }); C.addBlocker([[x - 0.2, y - 0.2], [x + 0.2, y - 0.2], [x + 0.2, y + 0.2], [x - 0.2, y + 0.2]], 0, C.walkBlockers, [], { top: h }); } }
    C.solid('', ring, h - 0.5, h, { walk: false, pick: false });
    C.noTrees.insertBox(...box(ring), { ring });
  }
  { // square roof of frosted panes with dark joints and two stout beams, the rows towards D2A bluish
    const [N, E, S, W] = SKYLIGHT_ROOF, h = 4.3, r = ccw(SKYLIGHT_ROOF), at = (u, v) => { const a = [0, 1].map((i) => N[i] + (E[i] - N[i]) * u), b = [0, 1].map((i) => W[i] + (S[i] - W[i]) * u); return [0, 1].map((i) => a[i] + (b[i] - a[i]) * v); };
    const rib = (a, b, w, d) => { const F = Face.between(P, a, b); F.M.box(0, F.len, h - d, h + 0.02, -w / 2, w / 2, 0); };
    M.use(LAYER.GLOSS, '#a9c2ce', 0.05).cap(ccw([at(0, 0), at(0.26, 0), at(0.26, 1), at(0, 1)]), [], h).use(LAYER.GLOSS, '#e3eae9', 0.05).cap(ccw([at(0.26, 0), at(1, 0), at(1, 1), at(0.26, 1)]), [], h).use(LAYER.POWDER, '#dbe4e4').cap(r, [], h - 0.05, { up: false });
    M.use(LAYER.POWDER, '#6d7775').sweep(r, [[0.06, h - 0.3], [0.06, h + 0.05], [-0.08, h + 0.05], [-0.08, h - 0.3], [0.06, h - 0.3]], { closed: true });
    M.use(LAYER.POWDER, '#66726f'); for (let i = 1; i < 8; i++) { rib(at(i / 8, 0), at(i / 8, 1), 0.06, 0.12); if (i !== 2 && i !== 5) rib(at(0, i / 8), at(1, i / 8), 0.06, 0.12); }
    M.use(LAYER.POWDER, '#55615e'); for (const v of [0.26, 0.64]) rib(at(0, v), at(1, v), 0.2, 0.36);
    for (const [x, y] of [at(0.02, 0.02), at(0.02, 0.98), at(0.98, 0.98), at(0.02, 0.5)]) { M.use(LAYER.POWDER, '#8b9391').cyl(x, y, 0, h - 0.2, 0.12, 0.12, 12, { top: false }); C.addBlocker(ellipse(x, y, 0.18, 0.18, 0, 8), 0, C.walkBlockers, [], { top: h }); }
    C.solid('', r, h - 0.1, h + 0.05, { walk: false, pick: false, sky: false }); C.noTrees.insertBox(...box(r), { ring: r });
  }
  for (const [x, y, r, h, tone, rise] of DISCS) {
    M.use(LAYER.POWDER, '#dfe5e8').sweep(ellipse(x, y, r, r, 0, 60), [[0, h - 0.32], [0.14, h - 0.28], [0.14, h + 0.02], [-0.1, h + 0.06]], { closed: true, smooth: true });
    if (!rise) M.use(LAYER.SKYLIGHT, tone).cap(ellipse(x, y, r, r, 0, 60), [], h + 0.05, { ang: -0.27 }); // flat, panes in a square grid
    else M.use(LAYER.POWDER, tone).grid(48, 9, (u, v) => { const a = u * Math.PI * 2, q = r * (1 - v * 0.997); return [x + Math.cos(a) * q, y + Math.sin(a) * q, h + 0.05 + rise * (1 - (q / r) ** 1.7)]; });
    M.use(LAYER.POWDER, '#cfd8dc').cap(ellipse(x, y, r, r, 0, 60), [], h - 0.3, { up: false });
    const n = r > 9 ? 14 : 12; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.2; M.use(LAYER.POWDER, '#8d979c').cyl(x + Math.cos(a) * (r - 0.9), y + Math.sin(a) * (r - 0.9), 0, h - 0.3, 0.1, 0.1, 10, { top: false }); }
    if (r < 9) { P.G.use(0, '#a9b8bc').roomType([42, 76, 60, ROOM.SHOP]).sweep(ellipse(x, y, r - 1.3, r - 1.3, 0, 44, 20, 250), [[0, 0.1], [0, h - 0.4]], { smooth: true }); C.addBlocker(ellipse(x, y, r - 1.2, r - 1.2, 0, 24), 0, C.walkBlockers, [], { top: h }); }
    M.use(LAYER.RUBBER, r > 9 ? '#6f9cc6' : '#c9ccca').cap(ellipse(x, y, r + 0.3, r + 0.3, 0, 60), [], 0.03);
    C.solid('', ellipse(x, y, r, r, 0, 28), h - 0.2, h + 0.1, { walk: false, pick: false });
    C.noTrees.insertBox(x - r, y - r, x + r, y + r, { ring: ellipse(x, y, r + 0.5, r + 0.5, 0, 24) });
    C.lampSpots.push({ x, y, h: h - 0.6, r: r + 6, color: '#dff0ff', power: 1.3 });
  }
  { // round pavilion: a ring on dark panels, closed towards the west where a flat-roofed room stands in it
    const [x, y, r, h] = DRUM, o = ellipse(x, y, r, r, 0, 72), z = h - 0.8, rad = Math.PI / 180, west = ellipse(x, y, r - 0.22, r - 0.22, 0, 40, 100, 206);
    M.use(LAYER.SPRAY, '#93908c').sweep(o, [[0, z], [0, h], [-0.9, h], [-0.9, z], [0, z]], { closed: true, smooth: true });
    M.use(LAYER.SPRAY, '#5b5d5e').sweep(west, [[0, 0], [0, z]], { smooth: true }).sweep(west, [[-0.3, z], [-0.3, 0]], { smooth: true });
    for (const a of [82, 56, 26, -6, -38, -70, -103, -134]) { const c = Math.cos(a * rad), n = Math.sin(a * rad); M.at(x + c * (r - 0.45), y + n * (r - 0.45), -n, c, 0).use(LAYER.SPRAY, '#54585a').box(-0.55, 0.55, 0, z, -0.18, 0.18, TOP | BOTTOM); C.addBlocker([[-0.55, -0.3], [0.55, -0.3], [0.55, 0.3], [-0.55, 0.3]].map(([s, t]) => [x + c * (r - 0.45 + t) - n * s, y + n * (r - 0.45 + t) + c * s]), 0, C.walkBlockers, [], { top: h }); }
    const room = [[414.1, -486], [418.5, -477.9], [414.6, -475.7], ...ellipse(x, y, r - 0.55, r - 0.55, 0, 40, 110, 196)], t = h - 0.55, [E, N, S] = [[0, 1], [1, 2], [room.length - 1, 0]].map(([a, b]) => Face.between(P, room[a], room[b]));
    M.use(LAYER.SCREED, '#7d716a').cap(room, [], t).use(LAYER.POWDER, '#cda581').sweep(room.slice(0, 3), [[0.12, t - 0.3], [0.12, t + 0.06], [-0.12, t + 0.06], [-0.12, t]], { caps: true });
    E.glass(0, E.len, 0.1, t - 0.3, 0, { room: ROOM.SHOP, w: 3, sh: 3.6, base: 0, d: 5, tint: '#98a2a5' }); for (let q = 0; q <= 6; q++) E.M.use(LAYER.POWDER, '#3b4146').box((q / 6) * (E.len - 0.08), (q / 6) * (E.len - 0.08) + 0.08, 0, t - 0.3, 0, 0.08, BACK | TOP | BOTTOM);
    for (const F of [N, S]) F.M.use(LAYER.SPRAY, '#6b6664').rect(0, F.len, 0, t - 0.3);
    M.use(LAYER.SLABS, '#dcdcda').cap(ellipse(x, y, r - 0.1, r - 0.1, 0, 48), [], 0.052); C.addBlocker(room, 0, C.walkBlockers, [], { top: h }); C.addBlocker([...west, ...ellipse(x, y, r - 0.7, r - 0.7, 0, 40, 100, 206).reverse()], 0, C.walkBlockers, [], { top: h });
    C.solid('', o, z, h, { holes: [ellipse(x, y, r - 0.9, r - 0.9, 0, 40)], walk: false, pick: false });
  }
}

export function buildDorms(C) {
  for (const [key, d] of Object.entries(DORMS)) {
    const P = C.part(key), B = new Block(d.o, d.dir), high = Math.max(...d.bars.map((b) => b.r[4])), slots = [];
    for (const b of d.bars) bar(C, P, key, B, b, d, slots);
    for (const c of d.cores || []) core(C, P, key, B, c, high, d.tower);
    for (const r of d.low || []) corner(C, P, B, r, d.bars);
    for (const q of d.signs || []) sign(C, P, key, B, d, q);
    roofs(C, P, B, d, slots);
    C.addFootprint(key, C.buildingById.get(C.featureByKey.get(key).osm[0]).outer);
    const m = d.bars[0].r, [x, y] = B.pt((m[0] + m[1]) / 2, (m[2] + m[3]) / 2);
    C.anchors.set(key, { x, y, h: high + 8 });
  }
  for (const h of HALLS) hall(C, h);
  glassWalks(C); links(C);
}
