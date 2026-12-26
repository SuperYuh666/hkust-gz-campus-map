// Faculty housing in the north-east: six- to nine-storey blocks, white ones with picture frames two storeys high and olive
// ones with open galleries, tall balcony stacks and a frame of beams round every roof terrace. Outlines, floor lines and
// most of the façades are measured (data/faculty-plan.js, campus/faculty-fronts.js); walls without a reference view get a
// typical order of strips.
import { LAYER, ROOM, BACK, TOP, BOTTOM, LEFT, RIGHT, Face, parapet } from '../build/facade.js';
import { ccw } from './campus.js';
import { condensers, tanks, ventPipe } from './plant.js';
import { WHITE, OLIVE, LEDGE, INK, BEIGE, BAND, hash, strips, strip, rails, post, guard, gallery, pier, crown, stack } from './faculty-fronts.js';
import { obb, offsetRing, pointInRing, lineRingIntersections, ringArea, clipHalfPlane } from '../geo-utils.js';
import { buildVillas } from './villas.js';
import { FACULTY, FRONTS } from '../data/faculty-plan.js';

const ROOF = '#bcbdba', CONCRETE = '#a9a8a2', EDGE = '#9b9ea0', TOWER = '#62666e';

/** Beams across an open roof at height h, square to the long axis and along it. */
function beams(M, ring, h, o, color, step = 4.7) {
  const line = (ox, oy, dx, dy, w, th) => { const t = lineRingIntersections(ox, oy, dx, dy, ring); for (let i = 0; i + 1 < t.length; i += 2) if (t[i + 1] - t[i] > 1) M.at(ox, oy, dx, dy, 0).box(t[i] + 0.3, t[i + 1] - 0.3, h - th, h - 0.04, -w / 2, w / 2, LEFT | RIGHT); };
  M.use(LAYER.PANEL, color);
  const n = Math.max(1, Math.round((2 * o.hl) / step));
  for (let i = 1; i < n; i++) { const s = -o.hl + (2 * o.hl * i) / n; line(o.cx + o.ux * s + o.uy * 60, o.cy + o.uy * s - o.ux * 60, -o.uy, o.ux, 0.24, 0.46); }
  for (const f of o.hw > 6 ? [-0.24, 0.3] : [0]) { const t = o.hw * f; line(o.cx - o.uy * t - o.ux * 80, o.cy + o.ux * t - o.uy * 80, o.ux, o.uy, 0.26, 0.5); }
}

/** Terrace: paving with squares of planting between low walls. */
function terrace(M, ring, h, o, seed, planted = 0.58) {
  M.use(LAYER.SCREED, '#918e8a').cap(ring, [], h);
  const inner = offsetRing(ring, -0.8, 1.6), nu = Math.max(1, Math.round((2 * o.hl) / 4.7)), nv = Math.max(1, Math.round((2 * o.hw) / 4.6));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const s = -o.hl + (2 * o.hl * (i + 0.5)) / nu, t = -o.hw + (2 * o.hw * (j + 0.5)) / nv, x = o.cx + o.ux * s - o.uy * t, y = o.cy + o.uy * s + o.ux * t, r = hash(seed + i, j);
    const a = o.hl / nu - 0.28, b = o.hw / nv - 0.28, q = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([p, v]) => [x + o.ux * p - o.uy * v, y + o.uy * p + o.ux * v]);
    if (!q.every((p) => pointInRing(p[0], p[1], inner))) continue;
    M.at(x, y, o.ux, o.uy, h);
    if (r < planted) { M.use(LAYER.STUCCO, '#b9bab6').box(-a, a, 0, 0.42, -b, b, TOP | BOTTOM).use(LAYER.GRASS, r < planted / 2 ? '#7d8450' : '#6c7c48').box(-a + 0.12, a - 0.12, 0.3, 0.34, -b + 0.12, b - 0.12, BOTTOM); }
    else if (r > 0.8) M.use(LAYER.STUCCO, '#c4c5c1').box(-a, a, 0, 1.5 + r, -0.1, 0.1, BOTTOM);
    else M.use(LAYER.PAVERS, r > 0.7 ? '#75726f' : '#a29e97').box(-a, a, 0, 0.05, -b, b, BOTTOM);
  }
}

/** Does the outline have a corner between two edges that follow each other? */
const corner = (p, q) => Math.abs(p.ux * q.uy - p.uy * q.ux) > 0.3 || p.ux * q.ux + p.uy * q.uy < 0;

/** Walls that go on without a corner: index of their first edge, length, and the edges with the distance of their start. */
function walls(edges) {
  const n = edges.length, out = [];
  for (let i = 0; i < n; i++) {
    if (!corner(edges[(i + n - 1) % n], edges[i])) continue;
    const w = { first: i, len: 0, parts: [] };
    for (let j = i, go = true; go; j = (j + 1) % n) { w.parts.push({ F: edges[j], s: w.len, i: j }); w.len += edges[j].len; go = !corner(edges[j], edges[(j + 1) % n]); }
    out.push(w);
  }
  return out;
}

/** Uprights between the frames along a wall: for the row k, metres from its start. */
function uprights(B, len, list) {
  if (list) return (k) => [...list[0], ...(list[1 + (k % 2)] || [])];
  const n = Math.max(1, Math.round(len / (B.band ? 6.5 : 5.2))), at = Array.from({ length: n - 1 }, (_, m) => m + 1);
  return (k) => at.filter((m) => !B.band || m % 3 === 0 || (m + k) % 2).map((m) => (len * m) / n);
}

function apartment(C, B) {
  const P = C.part(B.key), M = P.M, sh = B.olive ? B.row : B.row / 2, blocks = B.blocks.map((b) => {
    const ring = ccw(b.ring), from = b.from || 0;
    return { ...b, ring, from, H: b.h ?? b.crown ?? B.base + B.row * b.top, z0: B.base + B.row * from, sky: b.open || b.crown, o: obb(ring) };
  });
  // what stands in front of a wall: other blocks up to their terrace, or with their open frames up to the top; balcony stacks; the passage
  const covers = blocks.map((b) => ({ id: b.id, ring: b.ring, a: b.from || b.hang ? b.z0 : 0, b: b.sky ? b.terr : Math.max(b.H, b.terr), top: Math.max(b.H, b.terr) }));
  if (B.passage) covers.push({ ring: B.passage.ring, a: 0, b: B.passage.h, top: B.passage.h });
  for (const k of B.stacks || []) {
    const b = blocks.find((q) => q.id === k.on), F = Face.between(P, b.ring[0], b.ring[1]);
    covers.push({ ring: ccw([F.pt(k.s[0], 0), F.pt(k.s[1], 0), F.pt(k.s[1], k.d), F.pt(k.s[0], k.d)]), a: k.base - 1.1, b: k.top, top: k.top }); stack(F, k, B.row);
  }
  const seen = (p, z0, z1, id, sky) => {
    let z = z0 + 0.05;
    for (let c; z < z1 && (c = covers.find((q) => q.id !== id && z >= q.a && z < (sky ? q.top : q.b) && pointInRing(p[0], p[1], q.ring))); ) z = sky ? c.top : c.b;
    return z < z1 - 0.15;
  };
  /** Parts of an edge that show between two heights. */
  const open = (F, z0, z1, id, sky = false) => {
    const n = Math.max(1, Math.round(F.len / 0.4)), out = []; let a = null;
    for (let i = 0; i <= n; i++) { const on = i < n && seen(F.pt((F.len * (i + 0.5)) / n, 0.7), z0, z1, id, sky); if (on && a === null) a = (F.len * i) / n; if (!on && a !== null) { out.push([a, (F.len * i) / n]); a = null; } }
    return out;
  };
  const clip = (r, b) => { // the lobby of FAC7 ends at the garage ramp, those of FAC3 at the passage
    let q = b.west ? clipHalfPlane(r, b.west, 0, -1, 0) : r;
    if (B.passage) for (const [p, e] of [[1, 2], [3, 0]]) { const o = B.passage.ring[p], w = B.passage.ring[e], l = Math.hypot(w[0] - o[0], w[1] - o[1]), nx = (w[1] - o[1]) / l, ny = (o[0] - w[0]) / l; if ((b.o.cx - o[0]) * nx + (b.o.cy - o[1]) * ny > 0) q = clipHalfPlane(q, o[0], o[1], nx, ny); }
    return q;
  };

  for (const b of blocks) {
    const edges = b.ring.map((p, i) => Face.between(P, p, b.ring[(i + 1) % b.ring.length])), zt = b.sky ? b.terr : b.H, tall = b.sky ? Math.max(1, Math.ceil(b.open || 1)) : 0;
    const rows = Array.from({ length: b.top - b.from }, (_, i) => b.from + i).map((k) => ({ k, z0: B.base + B.row * k, z1: Math.min(b.H, B.base + B.row * (k + 1)) })).filter((r) => r.z1 > r.z0 + 0.5);
    for (const wall of walls(edges)) {
      const front = FRONTS[`${B.key}.${b.id}`]?.[wall.first], q0 = wall.parts[0].F.pt(1, 0), seed = hash(q0[0], q0[1]);
      const list = strips(front?.[0] ?? (b.tower || wall.len < 2.6 ? 'C' : B.olive ? 'W' : null), wall.len, seed), sites = uprights(B, wall.len, front?.[1]), ends = front?.[2] || [];
      const framed = !b.tower && !B.olive ? list.reduce((o, [k, a, e]) => { if ('GC'.includes(k)) return o; const l = o[o.length - 1]; if (l && Math.abs(l[1] - a) < 0.01) l[1] = e; else o.push([a, e]); return o; }, []) : [];
      for (const { F, s, i } of wall.parts) {
        const last = i === wall.parts[wall.parts.length - 1].i, view = rows.map((r) => ({ low: open(F, r.z0, Math.min(r.z1, zt), b.id), high: b.sky && r.z1 > zt + 0.3 ? open(F, Math.max(r.z0, zt), r.z1, b.id, true) : [] })), meets = (v, a, e) => v.some(([p, q]) => Math.min(q, e) - Math.max(p, a) > 0.15);
        if (B.olive && b.crown) for (const [p, q] of open(F, b.terr, b.crown, b.id, true)) crown(F, p, q, b.terr, b.crown, seed);
        list.forEach(([kind, a0, e0], n) => {
          const a = Math.max(0, a0 - s), e = Math.min(F.len, e0 - s), h = hash(seed, n); if (e - a < 0.05) return;
          let run = null; const flush = () => { if (run) wallPart(F, kind, a, e, run[0], run[1], h); run = null; };
          rows.forEach((r, j) => {
            const z1 = Math.min(r.z1, j === rows.length - 1 - tall && b.open === 1 ? zt : r.z1, zt);
            if (z1 > r.z0 + 0.4 && meets(view[j].low, a, e)) { if (run) run[1] = z1; else run = [r.z0, z1]; } else flush();
            if (meets(view[j].high, a, e)) strip(F, kind, a, e, Math.max(r.z0, zt), r.z1, { sh, open: true });
          });
          flush();
        });
        // white frames
        rows.forEach((r, j) => {
          const sky = view[j].high.length > 0, v = view[j].low.length ? view[j].low : view[j].high, near = (x) => v.some(([p, q]) => x > p - 0.35 && x < q + 0.35);
          for (const [a0, e0] of framed) {
            const a = Math.max(0, a0 - s), e = Math.min(F.len, e0 - s); if (e - a < 0.3) continue;
            for (const [p, q] of v) if (Math.min(q, e) - Math.max(p, a) > 0.2) rails(F, Math.max(p, a), Math.min(q, e), r.z0, r.z1, sky);
            // at the start and the end of the wall, unless the frame goes on into the next block
            const goes = (x, m) => ends[m] !== undefined && ends[m] !== null && r.k % 2 !== ends[m] && covers.some((c) => c.id !== b.id && r.z1 > c.a + 1 && (r.z0 + r.z1) / 2 < c.top && pointInRing(...F.pt(x + (m ? 0.5 : -0.5), -0.6), c.ring));
            if (a0 >= s - 0.01 && near(a) && !(a0 < 0.01 && goes(a, 0))) post(F, a, r.z0, r.z1, 1, sky);
            if ((e0 < s + F.len - 0.01 || last) && near(e) && !(last && e0 > wall.len - 0.01 && goes(e, 1))) post(F, e, r.z0, r.z1, -1, sky);
          }
          if (framed.length) for (const x of sites(r.k)) if (x > s && x <= s + F.len && framed.some(([p, q]) => x > p + 1 && x < q - 1) && near(x - s)) post(F, x - s, r.z0, r.z1, 0, sky);
          for (const [p, q] of view[j].high) guard(F, p, q, Math.max(r.z0, zt));
          if (!B.olive && !b.tower && v.length) for (const [kind, a0, e0] of list) if (kind === 'G') { // open galleries only have a frame round the whole wall
            const a = Math.max(0, a0 - s), e = Math.min(F.len, e0 - s); if (e - a < 0.3) continue;
            if (a0 < 0.01) post(F, a, r.z0 - 0.1, r.z1 + 0.1, 1, sky);
            if (e0 > wall.len - 0.01) post(F, e, r.z0 - 0.1, r.z1 + 0.1, -1, sky);
            if (sky) { F.M.use(LAYER.PANEL, WHITE).box(a, e, r.z1 - 0.44, r.z1 - 0.1, -0.95, 0, LEFT | RIGHT); if (e - a > 5) post(F, (a + e) / 2, Math.max(r.z0, zt), r.z1 - 0.3, 0, true); }
          }
        });
        groundFloor(b, wall, F, s, list, sites, seed);
      }
      function wallPart(F, kind, a, e, z0, z1, h) {
        const n = Math.max(1, Math.round((z1 - z0) / sh)), g = (z1 - z0) / n, m = Math.max(1, Math.round((e - a) / 3.3)), own = wall.parts.find((q) => q.F === F).s;
        // posts of the olive blocks stand at irregular distances, over each other on all floors, a few are missing
        const posts = !B.olive ? [[(a + e) / 2, 0.4]] : front?.[1] ? sites(0).map((x) => [x - own, 0.22]) : Array.from({ length: m }, (_, i) => [a + ((e - a) * (i + 0.12 + 0.76 * hash(h, i, 2))) / m, 0.22]);
        const look = B.olive ? {} : { edge: EDGE, out: 0.02, tone: '#d3d6d9' };
        if (kind === 'G' || kind === 'W') for (let f = 0; f < n; f++) gallery(F, a, e, z0 + f * g, z0 + (f + 1) * g, { ...look, wall: kind === 'W', seed: hash(h, f), top: f === n - 1, posts: B.olive ? posts.filter((_, i) => hash(h + f, i, 3) > 0.14) : posts });
        else if (kind === 'P') pier(F, a, e, z0, z1);
        else if (kind === 'C' && b.tower) F.M.use(LAYER.PANEL, TOWER).rect(a, e, z0, z1, 0);
        else if (kind === 'c' && b.tower) F.M.use(LAYER.STUCCO, TOWER, 0.03).box(a, e, z0, z1, -0.5, -0.16, BACK | TOP | BOTTOM);
        else strip(F, kind === 'C' ? 'c' : kind, a, e, z0, z1, { sh, seed: h });
      }
    }
    if (b.tower) for (const F of edges) for (const [p, q] of open(F, b.H - 1, b.H, b.id)) F.M.use(LAYER.STUCCO, '#9ca1a3').box(p, q, b.H - 0.95, b.H, -0.56, 0.1, BACK);

    // underside of the first floor, edge below it, lobby behind the columns
    const deep = B.olive && b.from ? 1 : 0.42;
    M.use(LAYER.STUCCO, b.from ? '#a9a8a4' : '#b4b3ae').cap(b.ring, [], b.z0 - (deep > 0.5 ? 0.5 : 0.06), { up: false });
    if (!b.hang) M.use(LAYER.STUCCO, B.olive ? LEDGE : BAND).sweep(b.ring, [[-0.7, b.z0 - 0.06], [-0.4, b.z0 - deep], [0.04, b.z0 - deep], [0.04, b.z0 + 0.02]], { closed: true });
    if (b.hollow) {
      const q = ccw(b.hollow), n = Math.round((b.terr - 0.3 - b.z0) / sh), m = q.length;
      for (let f = 0; f < n; f++) { const z = b.z0 + f * sh; M.use(LAYER.SCREED, '#a3a19d').cap(q, [], z + 0.05); if (f) M.use(LAYER.STUCCO, '#77767a').cap(q, [], z - 0.4, { up: false }); }
      M.use(LAYER.STUCCO, '#77767a').cap(q, [], b.terr - 0.4, { up: false });
      for (const [p, e, tone, doors] of [[q[0], q[m - 1], '#66666b', true], [q[m - 3], q[m - 4], '#b5b0aa', false], [q[m - 4], q[2], '#b5b0aa', false]]) {
        const F = Face.between(P, p, e); F.M.use(LAYER.STUCCO, tone, 0.04).rect(0, F.len, b.z0, b.terr, 0);
        if (doors) for (let f = 0; f < n; f++) for (const s of [2.2, F.len * 0.62]) F.glass(s, s + 1.6, b.z0 + f * sh + 0.1, b.z0 + f * sh + 2.4, 0.03, { room: ROOM.STAIR, w: 3, sh, base: b.z0, d: 4, tint: '#59636a' });
      }
    }
    for (const [x, y] of b.legs || []) M.at(x, y, b.o.ux, b.o.uy, 0).use(LAYER.STUCCO, '#b9b6ae').box(-0.45, 0.45, 0, b.z0 - (B.olive ? 0.5 : 0.05), -0.45, 0.45, TOP | BOTTOM);
    if (!b.from && !b.hang) {
      const core = clip(offsetRing(b.ring, B.olive ? -1.2 : -3.1, 1.8), b), floor = clip(offsetRing(b.ring, 0.9, 2), b);
      M.use(LAYER.PAVERS, '#bab6ad').cap(floor, [], 0.045).sweep(floor, [[0, -0.06], [0, 0.045]], { closed: true });
      C.paved.push({ ring: clip(offsetRing(b.ring, 1.2, 2), b), holes: [] });
      if (!b.stone && Math.abs(ringArea(core)) > 20) core.forEach((p, i) => {
        const F = Face.between(P, p, core[(i + 1) % core.length]); if (F.len < 0.5) return;
        if (B.olive || (i + b.id.charCodeAt(0)) % 3 === 0) { F.M.use(LAYER.STUCCO, '#b5b3ae', 0.04).rect(0, F.len, 0, B.base, 0); if (B.olive) for (let s = 2.4, m = 0; s < F.len - 3; s += 5.2 + 3 * hash(p[0], m++)) { F.glass(s, s + 1.9, 0.1, 2.5, 0.03, { room: ROOM.LOBBY, w: 3, sh: 3, base: 0, d: 5, tint: '#7f8a8e' }); F.M.use(LAYER.PLAIN, INK).box(s - 0.08, s + 1.98, 2.5, 2.6, 0, 0.1, BACK); } }
        else { F.glass(0, F.len, 0.1, B.base - 0.4, 0, { room: ROOM.LOBBY, w: 4.2, sh: 3.2, base: 0, d: 6, tint: '#8d989b' }); F.M.use(LAYER.PLAIN, INK); for (let s = 0; s <= F.len; s += 2.1) F.M.box(s - 0.03, s + 0.03, 0, B.base - 0.3, 0, 0.07, BACK | TOP | BOTTOM); }
      });
      C.solid(B.key, b.stone ? b.ring : core, 0, B.base, { pick: false });
    }
    C.solid(B.key, b.ring, b.z0 - 0.4, b.terr, { walk: false });
    // roof
    const tone = B.olive ? LEDGE : WHITE, cap = B.olive ? '#b9b9ae' : '#e6e7e6', seed = hash(b.o.cx, b.o.cy) * 90;
    if (b.garden) { terrace(M, b.ring, b.terr, b.o, seed, 0.75); parapet(M, b.ring, Math.min(b.H, b.terr) - 0.02, Math.max(b.H, b.terr) + 0.65, { color: tone, cap, w: 0.3 }); }
    else if (b.sky) { terrace(M, b.ring, b.terr, b.o, seed); beams(M, b.ring, b.H - 0.1, b.o, B.olive ? LEDGE : WHITE); }
    else if (b.ledge) { M.use(LAYER.GRAVEL, '#8c8580').cap(b.ring, [], b.terr + 0.2); parapet(M, b.ring, b.terr - 0.1, b.terr + 0.5, { color: LEDGE, cap, w: 0.4 }); for (let q = -b.o.hl + 1.2; q < b.o.hl - 1; q += 1.15) { if (hash(q, b.o.cx) < 0.55) continue; const x = b.o.cx + b.o.ux * q, y = b.o.cy + b.o.uy * q; if (pointInRing(x, y, b.ring) && !blocks.some((k) => k.id !== b.id && k.terr >= b.terr - 1 && pointInRing(x, y, k.ring))) C.tufts.push([x, y, b.terr + 0.2, 0.7 + 0.5 * hash(q, x), 0, true]); } }
    else { M.use(LAYER.SCREED, ROOF).cap(b.ring, [], b.terr); if (b.H > b.terr + 0.1) M.use(LAYER.STUCCO, '#c9cac7').sweep(b.ring, [[-0.56, b.H], [-0.56, b.terr]], { closed: true }); else if (!b.hang) parapet(M, b.ring, Math.min(b.H, b.terr) - 0.02, b.terr + 0.7, { color: tone, cap }); }
  }

  /** Ground floor along a stretch of wall: columns under the uprights, or closed: the strips go on to the ground, or concrete. */
  function groundFloor(b, wall, F, s, list, sites, seed) {
    if (b.from || b.hang || B.olive) return;
    const v = open(F, 0.3, B.base - 0.6, b.id), M = F.M, low = b.low?.[wall.first]; if (!v.length) return;
    if (b.shop === wall.first) { // shop under a blue fascia (its lettering is left out)
      M.use(LAYER.STONE, '#a3a4a1').rect(0, F.len, B.base - 0.5, B.base, 0).box(0, 0.7, 0, B.base - 0.5, -0.4, 0, BACK | TOP | BOTTOM).box(F.len - 0.7, F.len, 0, B.base - 0.5, -0.4, 0, BACK | TOP | BOTTOM).use(LAYER.GLOSS, '#3f5fae').box(0.3, F.len - 0.3, 2.45, B.base - 0.1, -0.1, 0.42, BACK);
      F.glass(0.7, F.len - 0.7, 0.05, 2.5, -0.3, { room: ROOM.SHOP, w: 3.6, sh: 3, base: 0, d: 7, tint: '#93a0a4' }); M.use(LAYER.PLAIN, INK); for (let x = 0.7; x < F.len - 0.6; x += 1.46) M.box(x - 0.03, x + 0.03, 0, 2.5, -0.3, -0.2, BACK | TOP | BOTTOM);
    } else if (b.stone) for (const [p, q] of v) { M.use(LAYER.STONE, '#a3a4a1').rect(p, q, 0, B.base, 0); if (q - p > 4 && seed < 0.6) { F.glass(p + 0.9, q - 0.9, 0.7, 2.5, 0.03, { room: ROOM.LOBBY, w: 3, sh: 3, base: 0, d: 5, tint: '#8c979b' }); F.M.use(LAYER.PLAIN, INK).box(p + 0.8, q - 0.8, 2.5, 2.6, 0, 0.1, BACK); } }
    else if (low) {
      const back = new Face(P, ...F.pt(0, -0.35), F.ux, F.uy, F.len), top = B.base - 0.4, cut = (x) => Math.min(Math.max(x - s, 0), F.len);
      list.forEach(([kind, a0, e0], n) => { const a = cut(Math.max(a0, low[0])), e = cut(Math.min(e0, low[1])); if (e - a > 0.05 && v.some(([p, q]) => Math.min(q, e) - Math.max(p, a) > 0.15)) strip(back, kind === 'C' ? 'c' : kind, a, e, 0, top, { sh: top, low: true, seed: hash(seed, n) }); });
      for (const [a0, e0] of [[0, Math.min(low[0], wall.len)], [low[1], wall.len]]) {
        const a = cut(a0), e = cut(e0); if (e - a < 0.1) continue;
        for (const [p, q] of v) { const m = Math.max(a, p), n = Math.min(e, q); if (n - m < 0.1) continue; back.M.use(LAYER.CONCRETE, CONCRETE).box(m, n, 0, top, -0.6, -0.1, BACK | BOTTOM).use(LAYER.PLAIN, '#86867f'); for (let x = m + 1.3; x < n; x += 1.3) back.M.rect(x - 0.012, x + 0.012, 0, top, -0.095); if (n - m > 5 && hash(seed, m) < 0.55) { const x = m + (n - m) * 0.4; back.glass(x, x + 1.9, 0.05, 2.4, -0.08, { room: ROOM.LOBBY, w: 3, sh: 3, base: 0, d: 5, tint: '#6d787c' }); back.M.use(LAYER.PLAIN, '#c9c8c4').box(x - 0.3, x + 2.2, 2.5, 2.62, -0.1, 0.9, 0); } }
      }
    } else {
      const k = [0, ...sites(0), wall.len].sort((p, q) => p - q), at = k.flatMap((x, n) => (n && x - k[n - 1] > 9 ? [(x + k[n - 1]) / 2, x] : [x]));
      M.use(LAYER.STUCCO, BEIGE);
      for (const x of at) { const c = Math.min(Math.max(x, 0.42), wall.len - 0.42) - s, p = F.pt(c, 0.7); if (c > 0 && c <= F.len && !(b.west && p[0] > b.west - 1) && v.some(([m, n]) => c > m - 0.2 && c < n + 0.2)) M.box(c - 0.42, c + 0.42, 0, B.base, -1.25, -0.45, TOP | BOTTOM); }
    }
  }

  if (B.passage) { // way through the building: side walls and ceiling
    const { ring: [p, q, e, w], h } = B.passage, M2 = Face.between(P, q, e), M4 = Face.between(P, w, p);
    for (const F of [M2, M4]) { const G = new Face(P, F.x + F.ux * F.len, F.y + F.uy * F.len, -F.ux, -F.uy, F.len); G.M.use(LAYER.STUCCO, '#aeaca7', 0.04).box(1.2, F.len - 2.4, 0, h, -0.3, 0, BACK | TOP | BOTTOM); }
    M.use(LAYER.STUCCO, '#8d8c89').cap(ccw([p, q, e, w]), [], h - 0.1, { up: false });
  }
  const rooms = (B.rooms || []).map(([h, ring]) => { const r = ccw(ring), c = obb(r); return { h, r, c, b: blocks.filter((q) => pointInRing(c.cx, c.cy, q.ring)).sort((p, q) => p.terr - q.terr)[0] }; });
  for (const { h, r, c, b } of rooms) {
    const z = b?.terr ?? 0, dark = B.olive ? '#5c5f60' : '#5f4a46';
    M.use(B.olive ? LAYER.STUCCO : LAYER.RIB, dark).walls(r, z, h).use(LAYER.SCREED, '#c3c5c4').cap(r, [], h - 0.05);
    parapet(M, r, h - 0.05, h + 0.28, { w: 0.2, color: B.olive ? LEDGE : '#d9dbdb' });
    const F = new Face(P, c.cx, c.cy, c.ux, c.uy, 0);
    for (let k = 0; k < 4; k++) ventPipe(F, c.hl * (1.4 * hash(k, c.cx) - 0.7), c.hw * (1.2 * hash(c.cy, k) - 0.6), h, 0.55);
    if (b) { // condensers beside it where the terrace has room for them
      const inner = offsetRing(b.ring, -1.1, 1.8), fits = (s0, t0) => [[0, 0], [5.8, 0], [5.8, 1.1], [0, 1.1], [2.9, 0.5]].every(([p, q]) => { const [x, y] = F.pt(s0 + p, t0 + q); return pointInRing(x, y, inner) && !rooms.some((k) => pointInRing(x, y, k.r)); });
      const site = [[-c.hl * 0.5, -c.hw - 2.2], [-c.hl * 0.5, c.hw + 1.1], [-2.9, -c.hw - 1.7], [-2.9, c.hw + 0.7], [c.hl - 6, -c.hw - 2.2], [c.hl - 6, c.hw + 1.1]].find(([p, q]) => fits(p, q));
      if (site) condensers(F, site[0], site[1], z + 0.05, 3, {});
    }
    C.solid(B.key, r, z, h, { walk: false });
  }
  for (const [x, y] of B.tanks || []) tanks(new Face(P, x, y, 1, 0, 0), 0, 0, 41, 1, { r: 0.72, H: 2.5 });
  for (const [h, ring] of B.podium || []) { // glazed ground-floor wings with a white edge
    const r = ccw(ring);
    r.forEach((p, i) => {
      const F = Face.between(P, p, r[(i + 1) % r.length]); if (blocks.some((q) => pointInRing(...F.pt(F.len / 2, 0.5), q.ring))) return;
      F.glass(0.3, F.len - 0.3, 0.15, h - 0.9, -0.5, { room: ROOM.SHOP, w: 4.4, sh: h - 0.4, base: 0, d: 8, tint: '#a5b0b2' });
      const n = Math.max(1, Math.round(F.len / 4.4)); F.M.use(LAYER.PANEL, WHITE).box(0, F.len, h - 0.95, h + 0.25, -0.6, 0, 0).box(0, F.len, 0, 0.16, -0.6, 0, BACK); for (let k = 0; k <= n; k++) F.M.box(Math.max(0, (F.len * k) / n - 0.22), Math.min(F.len, (F.len * k) / n + 0.22), 0.1, h - 0.9, -0.6, 0, BACK | TOP | BOTTOM);
      F.M.use(LAYER.PLAIN, INK); for (let k = 0; k < n; k++) F.M.box((F.len * (k + 0.5)) / n - 0.03, (F.len * (k + 0.5)) / n + 0.03, 0.1, h - 0.9, -0.5, -0.42, BACK | TOP | BOTTOM);
    });
    M.use(LAYER.SCREED, '#b7b8b6').cap(r, [], h - 0.1);
    C.solid(B.key, r, 0, h);
  }
  const big = obb(blocks.flatMap((b) => b.ring));
  for (const b of blocks) if (!b.hang) C.addFootprint(B.key, b.ring);
  C.anchors.set(B.key, { x: big.cx, y: big.cy, h: Math.max(...blocks.map((b) => b.H)) + 4 });
}

export function buildFaculty(C) {
  for (const B of FACULTY) apartment(C, B);
  buildVillas(C);
}
