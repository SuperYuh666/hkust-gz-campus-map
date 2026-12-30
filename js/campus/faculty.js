// Faculty housing in the north-east: six- to eleven-storey blocks, white ones with picture frames two storeys high and olive
// ones with open galleries, tall balcony stacks and a frame of beams round every roof terrace. Outlines, floor lines and
// most of the façades are measured (data/faculty-plan.js, campus/faculty-fronts.js); walls without a reference view get a
// typical order of strips.
import * as THREE from 'three';
import { LAYER, ROOM, BACK, TOP, BOTTOM, LEFT, RIGHT, Face, parapet } from '../build/facade.js';
import { scatter } from '../build/shape.js';
import { ccw } from './campus.js';
import { cabinet, ventPipe } from './plant.js';
import { WHITE, LEDGE, INK, BEIGE, BAND, W, hash, strips, strip, seal, rails, post, guard, gallery, pier, crown, stack, plinth, apron } from './faculty-fronts.js';
import { obb, offsetRing, pointInRing, ringArea, clipHalfPlane } from '../geo-utils.js';
import { buildVillas } from './villas.js';
import { FACULTY, FRONTS, ROOFS } from '../data/faculty-plan.js';

const ROOF = '#bcbdba', CONCRETE = '#a9a8a2', EDGE = '#b4b8b9', TOWER = '#545860';

/** Traced roof terrace (data: ROOFS). What stands inside the outline of a plant room goes on the roof of that room. */
function terrace(C, P, b, { base, beams = [], rows = [] }, rooms, white) {
  const M = P.M, r = () => M.rand(), bar = (line, w, z0, z1) => line.slice(1).forEach(([x, y], i) => {
    const [p, q] = line[i], l = Math.hypot(x - p, y - q); M.at(p, q, (x - p) / l, (y - q) / l, 0).box(i ? -w / 2 : 0, i + 2 < line.length ? l + w / 2 : l, z0, z1, -w / 2, w / 2, 0);
  });
  M.use(LAYER.SCREED, base).cap(b.ring, [], b.terr);
  rows.forEach(([kind, tint, o, a, e, u = 0], n) => {
    const spot = !Array.isArray(o[0]), [x, y] = spot ? o : [0, 1].map((k) => o.reduce((q, p) => q + p[k], 0) / o.length), on = rooms.find((q) => pointInRing(x, y, q.r)), z = (on ? on.h - 0.05 : b.terr) + 0.003 * (n % 5);
    if (spot) {
      const F = new Face(P, x, y, b.o.ux, b.o.uy, 0);
      if (kind === 'case') cabinet(F, 0, 0, z, z + a, { w: 1.2 }); else if (kind === 'pipe') ventPipe(F, 0, 0, z, a); else F.M.use(LAYER.SPRAY, tint).box(-a / 2, a / 2, z, z + e, -a / 2, a / 2, BOTTOM);
      return;
    }
    if (kind === 'bar') { M.use(LAYER.SPRAY, tint); bar(o, a, z + u, z + e); return; }
    const g = ccw(o), rim = [...g, g[0]], h = z + (a ?? { slab: 0.05, well: 0.03 }[kind] ?? 0.13);
    if (kind === 'high') M.use(LAYER.SPRAY, tint).cap(g, [], h).cap(g, [], h - 0.22, { up: false }).walls(rim, h - 0.22, h);
    else if (kind === 'well') M.use(LAYER.POWDER, tint).cap(g, [], h).use(LAYER.SPRAY, '#c2c4c3').sweep(g, [[0.16, z], [0.16, z + 0.3], [0, z + 0.3], [0, z]], { closed: true });
    else if (kind === 'slab') { M.use(LAYER.PAVERS, tint).cap(g, [], h); if (a) M.use(LAYER.SPRAY, '#6b6765').walls(rim, z, h); }
    else M.use(LAYER.SPRAY, a ? '#b9bab7' : '#8f908d').sweep(g, [[0.1, z], [0.1, h + 0.04], [0, h + 0.04], [0, h]], { closed: true }).use(LAYER.GRASS, tint).cap(g, [], h);
    if (kind === 'bush') { const t = new THREE.Color(tint); for (const [p, q] of scatter(g, 0.45, r, { gap: 0.5, margin: 0.3 })) C.tufts.push([p, q, h, 0.5 + 0.4 * r(), 2, true, 0.5 + 0.5 * r(), t]); }
  });
  M.use(LAYER.GRC, white); beams.forEach((line, i) => bar(line, 0.42, b.H - 0.6, b.H - 0.12 - 0.012 * (i % 3)));
}

/** Does the outline have a corner between two edges that follow each other? */
const corner = (p, q) => Math.abs(p.ux * q.uy - p.uy * q.ux) > 0.3 || p.ux * q.ux + p.uy * q.uy < 0;

/** Does the outline turn outwards from one edge to the next? There the ends of the strips stand back this far behind the frames of the next wall. */
const outward = (p, q) => p.ux * q.uy - p.uy * q.ux > 0.3, TUCK = 0.012;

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
  if (list) return Array.isArray(list) ? (k) => [...list[0], ...(list[1 + (k % 2)] || [])] : (k) => list[k] || [];
  const n = Math.max(1, Math.round(len / (B.band ? 6.5 : 5.2))), at = Array.from({ length: n - 1 }, (_, m) => m + 1);
  return (k) => at.filter((m) => !B.band || m % 3 === 0 || (m + k) % 2).map((m) => (len * m) / n);
}

function apartment(C, B) {
  const P = C.part(B.key), M = P.M, sh = B.olive ? B.row : B.row / 2, blocks = B.blocks.map((b) => {
    const ring = ccw(b.ring), from = b.from || 0;
    return { ...b, ring, from, H: b.h ?? b.crown ?? B.base + B.row * b.top, z0: B.base + B.row * from, sky: b.open || b.crown, o: obb(ring) };
  });
  const rooms = (B.rooms || []).map(([h, ring]) => { const r = ccw(ring), c = obb(r); return { h, r, c, b: blocks.filter((q) => pointInRing(c.cx, c.cy, q.ring)).sort((p, q) => p.terr - q.terr)[0] }; });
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
  /** Heights at which another block stands at a place. */
  const hidden = (p, z0, z1, id) => covers.filter((q) => q.id !== id && q.a < z1 - 0.1 && q.b > z0 + 0.1 && pointInRing(p[0], p[1], q.ring)).map((q) => [Math.max(z0, q.a), Math.min(z1, q.b)]).sort((p, q) => p[0] - q[0]).reduce((o, v) => { const l = o[o.length - 1]; if (l && v[0] < l[1] + 0.05) l[1] = Math.max(l[1], v[1]); else o.push(v); return o; }, []);
  /** How a wall of block b is sealed against the blocks beside it, see `seal`. */
  const joints = (b, F) => ({ tuck: TUCK, hidden: (p, h0, h1) => hidden(p, h0, h1, b.id), inside: (p, h0, h1) => pointInRing(p[0], p[1], b.ring) || hidden(p, h0, h1, b.id).some(([q0, q1]) => q0 < h0 + 0.05 && q1 > h1 - 0.05), free: (x, z) => B.passage && z < B.passage.h && pointInRing(...F.pt(x, -0.4), B.passage.ring) });
  /** Parts of an edge that show between two heights. They end a hair inside the wall that hides the rest. */
  const open = (F, z0, z1, id, sky = false) => {
    const n = Math.max(1, Math.round(F.len / 0.4)), u = F.len / n, out = [], sees = (x, t) => seen(F.pt(x, t), z0, z1, id, sky); let a = null;
    const edge = (x, side) => { // place near x, on that side of which the wall shows
      if (x < 0.01 || x > F.len - 0.01) return x;
      for (const t of [0.03, 0.7]) { let on = x + side * u, off = x - side * (t < 0.1 ? 2 : 1) * u; if (!sees(on, t) || sees(off, t)) continue; for (let k = 0; k < 7; k++) { const m = (on + off) / 2; if (sees(m, t)) on = m; else off = m; } return Math.min(F.len, Math.max(0, off - side * 0.012)); }
      return x;
    };
    for (let i = 0; i <= n; i++) { const on = i < n && sees(u * (i + 0.5), 0.7); if (on && a === null) a = edge(u * i, 1); if (!on && a !== null) { out.push([a, edge(u * i, -1)]); a = null; } }
    return out;
  };
  const aside = (r, b) => { // what is left of an outline beside the passage
    let q = r;
    if (B.passage) for (const [p, e] of [[1, 2], [3, 0]]) { const o = B.passage.ring[p], w = B.passage.ring[e], l = Math.hypot(w[0] - o[0], w[1] - o[1]), nx = (w[1] - o[1]) / l, ny = (o[0] - w[0]) / l; if ((b.o.cx - o[0]) * nx + (b.o.cy - o[1]) * ny > 0) q = clipHalfPlane(q, o[0], o[1], nx, ny); }
    return q;
  };
  const clip = (r, b) => aside(b.west ? clipHalfPlane(r, b.west, 0, -1, 0) : r, b); // the lobby of FAC7 ends at the garage ramp

  for (const b of blocks) {
    const edges = b.ring.map((p, i) => Face.between(P, p, b.ring[(i + 1) % b.ring.length])), zt = b.sky ? b.terr : b.H, tall = b.sky ? Math.max(1, Math.ceil(b.open || 1)) : 0;
    const rows = Array.from({ length: b.top - b.from }, (_, i) => b.from + i).map((k) => ({ k, z0: B.base + B.row * k, z1: Math.min(b.H, B.base + B.row * (k + 1)) })).filter((r) => r.z1 > r.z0 + 0.5);
    const plans = walls(edges).map((wall) => { const front = FRONTS[`${B.key}.${b.id}`]?.[wall.first], q0 = wall.parts[0].F.pt(1, 0), seed = hash(q0[0], q0[1]); return { wall, front, seed, list: strips(front?.[0] ?? (b.tower || wall.len < 2.6 ? 'C' : B.olive ? 'W' : null), wall.len, seed) }; });
    for (const [at, { wall, front, seed, list }] of plans.entries()) {
      const sites = uprights(B, wall.len, front?.[1]), ends = front?.[2] || [];
      const framed = !b.tower && !B.olive ? list.reduce((o, [k, a, e]) => { if ('GCD'.includes(k)) return o; const l = o[o.length - 1]; if (l && Math.abs(l[1] - a) < 0.01) l[1] = e; else o.push([a, e]); return o; }, []) : [];
      const m = edges.length, end = wall.parts[wall.parts.length - 1];
      for (const { F, s, i } of wall.parts) {
        const last = i === end.i, view = rows.map((r) => ({ low: open(F, r.z0, Math.min(r.z1, zt), b.id), high: b.sky && r.z1 > zt + 0.3 ? open(F, Math.max(r.z0, zt), r.z1, b.id, true) : [] })), meets = (v, a, e) => v.some(([p, q]) => Math.min(q, e) - Math.max(p, a) > Math.min(0.15, (e - a) / 2));
        if (B.olive && b.crown) for (const [p, q] of open(F, b.terr, b.crown, b.id, true)) crown(F, p, q, b.terr, b.crown, seed);
        list.forEach(([kind, a0, e0], n) => {
          const flat = B.olive || (b.tower && kind === 'C'), h = hash(seed, n); let a = Math.max(s || flat ? 0 : TUCK, a0 - s), e = Math.min(last && !flat ? F.len - TUCK : F.len, e0 - s); if (e - a < 0.05) return;
          if (kind === 'f') { if (a === TUCK) a = -TUCK; if (e === F.len - TUCK) e = F.len + TUCK; } // a frame reaches round the corner
          if (Math.abs(e - a - W) < 0.03) { if (a < 0.02) e += 0.03; else if (e > F.len - 0.02) a -= 0.03; } // as wide as the post in front of it: their sides would lie in one plane
          let run = null; const flush = () => { if (run) wallPart(F, kind, a, e, run[0], run[1], h); run = null; };
          rows.forEach((r, j) => {
            const z1 = Math.min(r.z1, j === rows.length - 1 - tall && b.open === 1 ? zt : r.z1, zt);
            if (z1 > r.z0 + 0.4 && meets(view[j].low, a, e)) { if (run) run[1] = z1; else run = [r.z0, z1]; } else { if (run && z1 > r.z0) run[1] = z1; flush(); } // a terrace a little above a floor line belongs to the storey below
            if (meets(view[j].high, a, e)) strip(F, kind, a, e, Math.max(r.z0, zt), r.z1, { sh, open: true });
          });
          flush();
        });
        const sides = [edges[(i + m - 1) % m], edges[(i + 1) % m]], shows = []; // what shows of this edge: the same stretch of one storey after the other in one piece
        rows.forEach((r, j) => { for (const [p, q] of view[j].low) { const o = shows.find((e) => e[0] === p && e[1] === q && Math.abs(e[3] - r.z0) < 0.01); if (o) o[3] = Math.min(r.z1, zt); else shows.push([p, q, r.z0, Math.min(r.z1, zt)]); } });
        seal(F, ...sides, shows, joints(b, F));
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
          if (!B.olive && !b.tower && !b.bare && v.length) for (const [kind, a0, e0] of list) if (kind === 'G' || kind === 'D') { // open galleries only have a frame round the whole wall
            const a = Math.max(0, a0 - s), e = Math.min(F.len, e0 - s); if (e - a < 0.3) continue;
            if (a0 < 0.01) post(F, a, r.z0 - 0.1, r.z1 + 0.1, 1, sky);
            if (e0 > wall.len - 0.01) post(F, e, r.z0 - 0.1, r.z1 + 0.1, -1, sky);
            if (sky) { F.M.use(LAYER.GRC, WHITE).box(a, e, r.z1 - 0.44, r.z1 - 0.1, -0.95, 0, LEFT | RIGHT); if (e - a > 5) post(F, (a + e) / 2, Math.max(r.z0, zt), r.z1 - 0.3, 0, true); }
          }
        });
        groundFloor(b, wall, F, s, list, sites, seed, sides);
      }
      function wallPart(F, kind, a, e, z0, z1, h) {
        const n = Math.max(1, Math.round((z1 - z0) / sh)), g = (z1 - z0) / n, m = Math.max(1, Math.round((e - a) / (kind === 'W' ? 1.75 : 3.3))), own = wall.parts.find((q) => q.F === F).s;
        // posts of the olive blocks stand at irregular distances, over each other on all floors, a few are missing
        const wide = kind === 'W' ? 0.34 : 0.24, posts = kind === 'D' || b.bare || b.tower ? [] : !B.olive ? [[(a + e) / 2, 0.4]] : front?.[1] ? sites(0).map((x) => [x - own, wide]) : Array.from({ length: m }, (_, i) => [a + ((e - a) * (i + (kind === 'W' ? 0.4 + 0.3 * hash(h, i, 2) : 0.12 + 0.76 * hash(h, i, 2)))) / m, wide]);
        const look = B.olive ? {} : { edge: b.tower ? '#c6c6c0' : EDGE, out: 0.02, tone: '#d3d6d9' };
        // side walls of a gallery: none where it goes on round an outer corner or where the wall only bends, behind the strips of a wall next to it
        const { i, s: s0 } = wall.parts.find((q) => q.F === F), was = edges[(i + edges.length - 1) % edges.length], next = edges[(i + 1) % edges.length];
        const alone = (p) => hidden(p, z0, z1, b.id).reduce((l, [p, q]) => l + q - p, 0) > (z1 - z0) / 2, side = (inner, end, turned, place, k) => (inner ? 0 : !end ? null : !turned || alone(place) ? 0 : 'GDO'.includes(k) ? null : k === 'W' ? 0.44 : k === 'C' && b.tower ? 0.02 : 0.58);
        look.shut = [side(a > 0.05, !s0, outward(was, F), was.pt(was.len - 0.2, 0.7), plans[(at + plans.length - 1) % plans.length].list.at(-1)?.[0] || 'c'), side(e < F.len - 0.05, s0 + F.len > wall.len - 0.01, outward(F, next), next.pt(0.2, 0.7), plans[(at + 1) % plans.length].list[0]?.[0] || 'c')];
        if (kind === 'D') gallery(F, a, e, z0, z0 + 2 * g, { ...look, deep: 2.6, seed: h });
        if ('GWD'.includes(kind)) for (let f = kind === 'D' ? 2 : 0; f < n; f++) gallery(F, a, e, z0 + f * g, z0 + (f + 1) * g, { ...look, wall: kind === 'W', seed: hash(h, f), top: f === n - 1, posts: B.olive ? posts.filter((_, i) => hash(h + f, i, 3) > 0.14) : posts });
        else if (kind === 'P') pier(F, a, e, z0, z1);
        else if (kind === 'C' && b.tower) F.M.use(LAYER.PANEL, TOWER).rect(a, e, z0, z1, 0);
        else if (kind === 'c' && b.tower) F.M.use(LAYER.SPRAY, TOWER, 0.03).box(a, e, z0, z1, -0.5, -0.16, BACK | TOP | BOTTOM);
        else strip(F, kind === 'C' ? 'c' : kind, a, e, z0, z1, { sh, seed: h, plain: b.plain });
      }
    }
    if (b.tower) for (const F of edges) for (const [p, q] of open(F, b.H - 1, b.H, b.id)) F.M.use(LAYER.SPRAY, '#b3ac9f').box(p, q, b.H - 0.95, b.H, -0.56, 0.1, BACK);

    // underside of the first floor, edge below it, lobby behind the columns
    const deep = B.olive && b.from ? 1 : 0.42, under = b.from || b.hang ? b.ring : aside(b.ring, b);
    M.use(LAYER.SPRAY, b.from ? '#a9a8a4' : '#b4b3ae').cap(under, [], b.z0 - (deep > 0.5 ? 0.5 : 0.06), { up: false });
    if (!b.hang) M.use(LAYER.SPRAY, B.olive ? LEDGE : BAND).sweep(under, [[-0.7, b.z0 - 0.06], [-0.4, b.z0 - deep], [0.04, b.z0 - deep], [0.04, b.z0 + 0.02]], { closed: true });
    if (b.hollow) {
      const q = ccw(b.hollow), n = Math.round((b.terr - 0.3 - b.z0) / sh), m = q.length;
      for (let f = 0; f < n; f++) { const z = b.z0 + f * sh; M.use(LAYER.SCREED, '#a3a19d').cap(q, [], z + 0.05); if (f) M.use(LAYER.SPRAY, '#77767a').cap(q, [], z - 0.4, { up: false }); }
      M.use(LAYER.SPRAY, '#77767a').cap(q, [], b.terr - 0.4, { up: false });
      for (const [p, e, tone, doors] of [[q[0], q[m - 1], '#66666b', true], [q[m - 3], q[m - 4], '#b5b0aa', false], [q[m - 4], q[2], '#b5b0aa', false]]) {
        const F = Face.between(P, p, e); F.M.use(LAYER.SPRAY, tone, 0.04).rect(0, F.len, b.z0, b.terr, 0);
        if (doors) for (let f = 0; f < n; f++) for (const s of [2.2, F.len * 0.62]) F.glass(s, s + 1.6, b.z0 + f * sh + 0.1, b.z0 + f * sh + 2.4, 0.03, { room: ROOM.STAIR, w: 3, sh, base: b.z0, d: 4, tint: '#59636a' });
      }
    }
    for (const [x, y] of b.legs || []) M.at(x, y, b.o.ux, b.o.uy, 0).use(LAYER.STONE, BEIGE).box(-0.55, 0.55, 0, b.z0 - (B.olive ? 0.4 : 0.05), -0.45, 0.45, TOP | BOTTOM);
    if (b.apron) edges.forEach((F, i) => { if (b.apron.includes(i)) apron(F, 0, F.len, b.z0, 1.7); });
    if (!b.from && !b.hang) {
      let core = clip(offsetRing(b.ring, B.olive ? -1.2 : -3.1, 1.8), b); const floor = clip(offsetRing(b.ring, 0.9, 2), b);
      M.use(LAYER.PAVERS, '#bab6ad').cap(floor, [], 0.045).sweep(floor, [[0, -0.06], [0, 0.045]], { closed: true });
      C.paved.push({ ring: clip(offsetRing(b.ring, 1.2, 2), b), holes: [] });
      if (b.porch) { const F = edges[b.porch[0]], [x, y] = F.pt(0, -b.porch[1]), [p, q] = F.pt(0, -b.porch[1] - 1); core = clipHalfPlane(core, x, y, p - x, q - y); } // open below at one end
      if (!b.stone && Math.abs(ringArea(core)) > 20) core.forEach((p, i) => {
        const F = Face.between(P, p, core[(i + 1) % core.length]); if (F.len < 0.5) return;
        if (B.olive || (i + b.id.charCodeAt(0)) % 3 === 0) { F.M.use(LAYER.SPRAY, '#b5b3ae', 0.04).rect(0, F.len, 0, B.base, 0); if (B.olive) for (let s = 2.4, m = 0; s < F.len - 3; s += 5.2 + 3 * hash(p[0], m++)) { F.glass(s, s + 1.9, 0.1, 2.5, 0.03, { room: ROOM.LOBBY, w: 3, sh: 3, base: 0, d: 5, tint: '#7f8a8e' }); F.M.use(LAYER.POWDER, INK).box(s - 0.08, s + 1.98, 2.5, 2.6, 0, 0.1, BACK); } }
        else { F.glass(0, F.len, 0.1, B.base - 0.4, 0, { room: ROOM.LOBBY, w: 4.2, sh: 3.2, base: 0, d: 6, tint: '#8d989b' }); F.M.use(LAYER.POWDER, INK); for (let s = 0; s <= F.len; s += 2.1) F.M.box(s - 0.03, s + 0.03, 0, B.base - 0.3, 0, 0.07, BACK | TOP | BOTTOM); }
      });
      C.solid(B.key, b.stone ? b.ring : core, 0, B.base, { pick: false });
    }
    C.solid(B.key, b.ring, b.z0 - 0.4, b.terr, { walk: false });
    // roof
    const tone = B.olive ? LEDGE : WHITE, cap = B.olive ? '#b9b9ae' : '#e6e7e6', traced = ROOFS[`${B.key}.${b.id}`];
    if (traced) terrace(C, P, b, traced, rooms, tone); else M.use(b.moss ? LAYER.GRASS : LAYER.SCREED, b.moss || ROOF).cap(b.ring, [], b.terr);
    if (b.ledge) parapet(M, b.ring, b.terr - 0.1, b.terr + 0.5, { color: LEDGE, cap, w: 0.4, layer: LAYER.SPRAY });
    else if (b.garden) parapet(M, b.ring, Math.min(b.H, b.terr) - 0.02, Math.max(b.H, b.terr) + 0.65, { color: tone, cap, w: 0.3, layer: B.olive ? LAYER.SPRAY : LAYER.GRC });
    else if (b.rail) parapet(M, b.ring, b.H - 0.02, b.H + b.rail, { color: '#d3d6d9', cap, w: 0.14 });
    else if (!b.sky && b.H > b.terr + 0.1) M.use(LAYER.SPRAY, '#c9cac7').sweep(b.ring, [[-0.56, b.H], [-0.56, b.terr]], { closed: true });
    else if (!b.sky && !b.hang) parapet(M, b.ring, Math.min(b.H, b.terr) - 0.02, b.terr + 0.7, { color: tone, cap, layer: B.olive ? LAYER.SPRAY : LAYER.GRC });
  }

  /** Ground floor along a stretch of wall: columns under the uprights, or closed: the strips go on to the ground, or concrete. */
  function groundFloor(b, wall, F, s, list, sites, seed, sides) {
    if (b.from || b.hang || B.olive) return;
    const v = open(F, 0.3, B.base - 0.6, b.id), M = F.M, low = b.low?.[wall.first]; if (!v.length) return;
    if (b.shop === wall.first) { // shop under a blue fascia (its lettering is left out)
      M.use(LAYER.STONE, '#a3a4a1').rect(0, F.len, B.base - 0.5, B.base, 0).box(0, 0.7, 0, B.base - 0.5, -0.4, 0, BACK | TOP | BOTTOM).box(F.len - 0.7, F.len, 0, B.base - 0.5, -0.4, 0, BACK | TOP | BOTTOM).use(LAYER.GLOSS, '#3f5fae').box(0.3, F.len - 0.3, 2.45, B.base - 0.1, -0.1, 0.42, BACK);
      F.glass(0.7, F.len - 0.7, 0.05, 2.5, -0.3, { room: ROOM.SHOP, w: 3.6, sh: 3, base: 0, d: 7, tint: '#93a0a4' }); M.use(LAYER.POWDER, INK); for (let x = 0.7; x < F.len - 0.6; x += 1.46) M.box(x - 0.03, x + 0.03, 0, 2.5, -0.3, -0.2, BACK | TOP | BOTTOM);
    } else if (b.plinth === wall.first) for (const [p, q] of v) plinth(F, p, q, B.base);
    else if (b.glazed === wall.first) for (const [p, q] of v) { // glass behind slim pale uprights
      const y = B.base - 0.5, n = Math.max(1, Math.round((q - p) / 1.15)); F.glass(p, q, 0.08, y, -0.45, { room: ROOM.LOBBY, w: 3.4, sh: 3, base: 0, d: 6, tint: '#5f6a6e' });
      M.use(LAYER.POWDER, '#d5d4cf'); for (let i = 0; i <= n; i++) { const x = Math.min(Math.max(p + ((q - p) * i) / n, p + 0.08), q - 0.08); M.box(x - 0.08, x + 0.08, 0, y, -0.5, -0.06, BACK | TOP | BOTTOM); }
    } else if (b.stone) for (const [p, q] of v) { M.use(LAYER.STONE, '#a3a4a1').rect(p, q, 0, B.base, 0); if (q - p > 4 && seed < 0.6) { F.glass(p + 0.9, q - 0.9, 0.7, 2.5, 0.03, { room: ROOM.LOBBY, w: 3, sh: 3, base: 0, d: 5, tint: '#8c979b' }); F.M.use(LAYER.POWDER, INK).box(p + 0.8, q - 0.8, 2.5, 2.6, 0, 0.1, BACK); } }
    else if (low) {
      const back = new Face(P, ...F.pt(0, -0.35), F.ux, F.uy, F.len), top = B.base - 0.4, cut = (x) => Math.min(Math.max(x - s, 0), F.len);
      seal(F, ...sides, v.map(([p, q]) => [p, q, 0, top]), { t: -0.86, reach: 1.1, ...joints(b, F) });
      list.forEach(([kind, a0, e0], n) => { const a = cut(Math.max(a0, low[0])), e = cut(Math.min(e0, low[1])); if (e - a > 0.05 && v.some(([p, q]) => Math.min(q, e) - Math.max(p, a) > 0.15)) strip(back, kind === 'C' ? 'c' : kind, a, e, 0, top, { sh: top, low: true, seed: hash(seed, n) }); });
      for (const [a0, e0] of [[0, Math.min(low[0], wall.len)], [low[1], wall.len]]) {
        const a = cut(a0), e = cut(e0); if (e - a < 0.1) continue;
        for (const [p, q] of v) { const m = Math.max(a, p), n = Math.min(e, q); if (n - m < 0.1) continue; back.M.use(LAYER.CONCRETE, CONCRETE).box(m, n, 0, top, -0.6, -0.1, BACK | BOTTOM).use(LAYER.POWDER, '#86867f'); for (let x = m + 1.3; x < n; x += 1.3) back.M.rect(x - 0.012, x + 0.012, 0, top, -0.095); if (n - m > 5 && hash(seed, m) < 0.55) { const x = m + (n - m) * 0.4; back.glass(x, x + 1.9, 0.05, 2.4, -0.08, { room: ROOM.LOBBY, w: 3, sh: 3, base: 0, d: 5, tint: '#6d787c' }); back.M.use(LAYER.POWDER, '#c9c8c4').box(x - 0.3, x + 2.2, 2.5, 2.62, -0.1, 0.9, 0); } }
      }
    } else {
      const k = [0, ...sites(0), wall.len].sort((p, q) => p - q), at = k.flatMap((x, n) => (n && x - k[n - 1] > 9 ? [(x + k[n - 1]) / 2, x] : [x]));
      M.use(LAYER.STONE, BEIGE);
      for (const x of b.piers?.[wall.first] || at) { const c = Math.min(Math.max(x, 0.42), wall.len - 0.42) - s, p = F.pt(c, 0.7); if (c > 0 && c <= F.len && !(b.west && p[0] > b.west - 1) && v.some(([m, n]) => c > m - 0.2 && c < n + 0.2)) M.box(c - 0.42, c + 0.42, 0, B.base, -1.25, -0.45, TOP | BOTTOM); }
    }
  }

  if (B.passage) { // way through the building: side walls and ceiling
    const { ring: [p, q, e, w], h } = B.passage, M2 = Face.between(P, q, e), M4 = Face.between(P, w, p);
    for (const [F, s0, s1] of [[M2, 3.3, 1.2], [M4, 1.2, 2.7]]) { const G = new Face(P, F.x + F.ux * F.len, F.y + F.uy * F.len, -F.ux, -F.uy, F.len); G.M.use(LAYER.SPRAY, '#aeaca7', 0.04).box(s0, F.len - s1, 0, h, -0.3, 0, BACK | TOP | BOTTOM); }
    M.use(LAYER.SPRAY, '#8d8c89').cap(ccw([p, q, e, w]), [], h - 0.1, { up: false }).use(LAYER.PAVERS, '#a8a49c').cap(ccw([p, q, e, w]), [], 0.05);
    C.paved.push({ ring: ccw([p, q, e, w]), holes: [] });
    for (const [x, y] of B.passage.posts) M.at(x, y, M2.ux, M2.uy, 0).use(LAYER.SPRAY, '#dcdbd6').box(-0.45, 0.45, 0, h, -0.45, 0.45, TOP | BOTTOM);
  }
  for (const { h, r, c, b } of rooms) {
    const z = b?.terr ?? 0;
    M.use(LAYER.SPRAY, '#5f5f62').walls(r, z, h - 0.05).use(LAYER.SCREED, '#c3c5c4').cap(r, [], h - 0.05);
    parapet(M, r, h - 0.05, h + 0.28, { w: 0.2, color: B.olive ? LEDGE : '#d9dbdb' });
    const F = new Face(P, c.cx, c.cy, c.ux, c.uy, 0), traced = (ROOFS[`${B.key}.${b?.id}`]?.rows || []).some(([, , o]) => pointInRing(...(Array.isArray(o[0]) ? o[0] : o), r));
    for (let k = 0; k < 4 && !traced; k++) { const p = c.hl * (1.4 * hash(k, c.cx) - 0.7), q = c.hw * (1.2 * hash(c.cy, k) - 0.6); if (pointInRing(...F.pt(p, q), r)) ventPipe(F, p, q, h, 0.55); }
    C.solid(B.key, r, z, h, { walk: false });
  }
  for (const [h, ring, blind] of B.podium || []) { // glazed ground-floor wings with a white edge
    const r = ccw(ring);
    r.forEach((p, i) => {
      const F = Face.between(P, p, r[(i + 1) % r.length]); if (blocks.some((q) => pointInRing(...F.pt(F.len / 2, 0.5), q.ring))) return;
      if (blind) F.M.use(LAYER.GLOSS, blind).rect(0.3, F.len - 0.3, 0.15, h - 0.9, -0.5); else F.glass(0.3, F.len - 0.3, 0.15, h - 0.9, -0.5, { room: ROOM.SHOP, w: 4.4, sh: h - 0.4, base: 0, d: 8, tint: '#a5b0b2' });
      const n = Math.max(1, Math.round(F.len / 4.4)); F.M.use(LAYER.PANEL, WHITE).box(0, F.len, h - 0.95, h + 0.25, -0.6, 0, 0).box(0, F.len, 0, 0.16, -0.6, 0, BACK); for (let k = 0; k <= n; k++) F.M.box(Math.max(0, (F.len * k) / n - 0.22), Math.min(F.len, (F.len * k) / n + 0.22), 0.1, h - 0.9, -0.6, 0, BACK | TOP | BOTTOM);
      F.M.use(LAYER.POWDER, blind ? '#7f8587' : INK); for (let k = 0; k < n; k++) F.M.box((F.len * (k + 0.5)) / n - 0.03, (F.len * (k + 0.5)) / n + 0.03, 0.1, h - 0.9, -0.5, -0.42, BACK | TOP | BOTTOM);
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
