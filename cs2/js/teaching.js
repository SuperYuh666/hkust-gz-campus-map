// The teaching area as a CS2 blockout. The wings and concourse links are solid massing with the white slab bands of the
// campus map; W1's hub end (the High Bay), the rest of W1's ground and first floors, and the link LW1 next to it are
// walkable.
//
// What is measured and what is invented: footprints come from OSM and heights from the 3DGS capture, as in the map.
// The High Bay follows the map's model (reMIX axonometric, gooood photos). No floor plan of W1 or LW1 is public, so
// their interiors (corridors, rooms, stairs, doors) are a game layout drawn to look like a lab building, and so are the
// doors that join the High Bay to them. The links' walkways are set to the wings' 4.8 m first floor so that players
// can walk through, and the walkway to the administration building is moved 3 m west, clear of the High Bay block.
import { GEO } from '../../js/data/campus-geo.js';
import { FEATURES } from '../../js/data/campus-info.js';
import { BRIDGES } from '../../js/data/bridges.js';
import { tidyRing, obb, clipHalfPlane, offsetRing, pointInRing, sampleAlong, lineRingIntersections } from '../../js/geo-utils.js';
import { insetRing, stripRing } from '../../js/geometry.js';
import { CANAL } from '../../js/builders.js';
import { HALL_CUT } from '../../js/highbay.js';
import { prism, boxRing, boxAlongRing, band, wall, extrudeProfile, circleRing, ellipseRing2, ccw, clean } from './mesh.js';

export const WINGS = ['W1', 'W2', 'W3', 'W4', 'E1', 'E2', 'E3', 'E4'];
export const LINKS = ['LW1', 'LW2', 'LW3', 'LE1', 'LE2', 'LE3'];
export const CAPTURED = ['HUB', 'LIB', 'ADMIN'];

const FEATURE = new Map(FEATURES.map((f) => [f.key, f]));
const BUILDING = new Map(GEO.buildings.map((b) => [b.id, b]));
export const outerOf = (key) => BUILDING.get(FEATURE.get(key).osm[0]).outer;

// storeys of the wings (builders.js): two 4.8 m floors, four more up to the roof at 31.5 m
const LOW = 4.8, TOP = 31.5;
export const zAt = (f) => (f <= 2 ? f * LOW : 2 * LOW + ((f - 2) * (TOP - 2 * LOW)) / 4);
const Z2 = LOW, Z3 = 2 * LOW, SLAB = 0.45, DOOR_H = 2.7, WT = 0.2, GT = 0.1; // slab, door height, wall and glass thickness
const RISE = Z2 / 28, RUN = 0.3; // stairs: 28 risers of 0.171 m (9 units) on 0.3 m treads

// ---------------------------------------------------------------- frames and small helpers
/** The High Bay's frame (highbay.js): a across W1 (north -> south), b along it (west -> hub end), b = 0 at the hall's back wall. */
export function hallFrame(hubCentre = [-6.5, -1.6]) {
  const ring = ccw(tidyRing(outerOf('W1'), 0.8));
  const o = obb(ring);
  const side = ((hubCentre[0] - o.cx) * o.ux + (hubCentre[1] - o.cy) * o.uy) > 0 ? 1 : -1;
  const ax = o.ux * side, ay = o.uy * side;
  const eA = [ay, -ax], eB = [ax, ay];
  const O = [o.cx + ax * HALL_CUT, o.cy + ay * HALL_CUT];
  const P = (a, b) => [O[0] + eA[0] * a + eB[0] * b, O[1] + eA[1] * a + eB[1] * b];
  const H = ([x, y]) => [(x - O[0]) * eA[0] + (y - O[1]) * eA[1], (x - O[0]) * eB[0] + (y - O[1]) * eB[1]];
  const G = ccw(insetRing(ring, 1.0)); // W1's glass line, as in the campus map
  const hall = ccw(clipHalfPlane(G, O[0], O[1], eB[0], eB[1])); // b >= 0
  const aN = Math.min(...hall.map((p) => H(p)[0])); // the north glass line, about -22
  return { ring, o, O, eA, eB, P, H, G, hall, aN };
}

const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
/** Intersection of the lines through p1, p2 and p3, p4. */
function meet(p1, p2, p3, p4) {
  const d = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
  const t = ((p1[0] - p3[0]) * (p3[1] - p4[1]) - (p1[1] - p3[1]) * (p3[0] - p4[0])) / d;
  return lerp(p1, p2, t);
}
/** The line p -> q moved sideways by d (positive: to its left). */
function shift([p, q], d) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l;
  return [[p[0] + nx * d, p[1] + ny * d], [q[0] + nx * d, q[1] + ny * d]];
}

/** Helpers that place boxes and walls in the hall frame. */
function frameTools(S, F) {
  const { P } = F;
  const rect = (a0, a1, b0, b1) => [P(Math.min(a0, a1), Math.min(b0, b1)), P(Math.max(a0, a1), Math.min(b0, b1)), P(Math.max(a0, a1), Math.max(b0, b1)), P(Math.min(a0, a1), Math.max(b0, b1))];
  const box = (part, a0, a1, b0, b1, z0, z1, slots) => boxRing(S, part, rect(a0, a1, b0, b1), z0, z1, slots);
  // wall at fixed a from b0 to b1 (doors: [s0, s1, z0, z1] with s along b), and at fixed b from a0 to a1
  const wallB = (part, a, b0, b1, z0, z1, slot, doors = [], t = WT) =>
    wall(S, part, P(a, b0), P(a, b1), -t / 2, t / 2, z0, z1, slot, doors.map(([s0, s1, o0, o1]) => ({ t0: s0 - b0, t1: s1 - b0, z0: o0, z1: o1 })));
  const wallA = (part, b, a0, a1, z0, z1, slot, doors = [], t = WT) =>
    wall(S, part, P(a0, b), P(a1, b), -t / 2, t / 2, z0, z1, slot, doors.map(([s0, s1, o0, o1]) => ({ t0: s0 - a0, t1: s1 - a0, z0: o0, z1: o1 })));
  const cyl = (part, a, b, r, z0, z1, slot, n = 16) => { const c = P(a, b); prism(S, part, circleRing(c[0], c[1], r, n), z0, z1, { side: slot, top: slot, bottom: slot }); };
  return { rect, box, wallB, wallA, cyl };
}

/** Openings [{p, q, z0, z1}] (map coords, near the edge p0 -> p1) as distances along that edge. */
function openingsOn(p0, p1, openings) {
  const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / len, uy = (p1[1] - p0[1]) / len;
  const ops = [];
  for (const o of openings) {
    const m = lerp(o.p, o.q, 0.5), off = Math.abs((m[0] - p0[0]) * -uy + (m[1] - p0[1]) * ux);
    const t0 = (o.p[0] - p0[0]) * ux + (o.p[1] - p0[1]) * uy, t1 = (o.q[0] - p0[0]) * ux + (o.q[1] - p0[1]) * uy;
    if (off > 1.6 || Math.max(t0, t1) < 0 || Math.min(t0, t1) > len) continue;
    ops.push({ t0: Math.min(t0, t1), t1: Math.max(t0, t1), z0: o.z0, z1: o.z1 });
  }
  return ops;
}

/**
 * Façade glass along a ring (map coords) from the glass line inward, with white mullions; skips edges for which
 * skip(edgeMid) is true. Openings cut the glass and the mullions.
 */
function facade(S, part, ring, z0, z1, openings, { skip = () => false, mullion = 1.6, slot = 'glass' } = {}) {
  const r = ccw(clean(ring));
  for (let i = 0; i < r.length; i++) {
    const p = r[i], q = r[(i + 1) % r.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 0.05 || skip(lerp(p, q, 0.5))) continue;
    const ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len;
    const ops = openingsOn(p, q, openings);
    wall(S, part, p, q, 0, GT, z0, z1, slot, ops);
    const k = Math.max(1, Math.round(len / mullion));
    for (let j = 1; j < k; j++) {
      const t = (len * j) / k;
      let solid = [[z0, z1]];
      for (const o of ops) if (t > o.t0 - 0.1 && t < o.t1 + 0.1) solid = solid.flatMap(([s0, s1]) => [[s0, Math.min(s1, o.z0)], [Math.max(s0, o.z1), s1]]).filter(([s0, s1]) => s1 - s0 > 0.01);
      for (const [s0, s1] of solid) boxRing(S, part, boxAlongRing(p[0], p[1], ux, uy, t - 0.04, t + 0.04, GT, GT + 0.12), s0, s1, 'white');
    }
  }
}

/**
 * White slab trays at every storey and the roof parapet, as on the campus map: a tray from 0.35 m outside the outline
 * to the glass line, and a louvre fascia standing on its outer edge. gaps: [{p, q, floor}] cut the fascia where a
 * walkway comes in.
 */
function trays(S, part, ring, glass, { top = TOP, gaps = [] } = {}) {
  const out = ccw(offsetRing(ring, 0.35));
  for (let f = 1; f <= 6; f++) {
    const z = zAt(f), last = f === 6;
    band(S, part, out, glass, z - 0.45, last ? top + 1.1 : z, 'white');
    if (last) continue;
    const g = gaps.filter((x) => x.floor === f).map((x) => ({ ...x, z0: z, z1: z + 0.85 }));
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (len < 0.2) continue;
      const ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len;
      const a = [p[0] - ux * 0.35, p[1] - uy * 0.35], b = [q[0] + ux * 0.35, q[1] + uy * 0.35];
      wall(S, part, a, b, -0.35, -0.07, z, z + 0.85, 'white', openingsOn(a, b, g));
    }
  }
}

/** Straight stair: 28 solid steps from s0 in direction dir (+-1); boxAt(s0, s1, w0, w1, z0, z1). Returns where it ends. */
function stair(boxAt, s0, dir, w0, w1, z0 = 0) {
  for (let i = 0; i < 28; i++) {
    const a = s0 + dir * i * RUN, b = s0 + dir * (i + 1) * RUN;
    boxAt(Math.min(a, b), Math.max(a, b), w0, w1, z0, z0 + (i + 1) * RISE);
  }
  return s0 + dir * 28 * RUN;
}

// ---------------------------------------------------------------- solid wings and links
export function solidWing(S, key) {
  const ring = ccw(tidyRing(outerOf(key), 0.8));
  const glass = ccw(insetRing(ring, 1.0));
  prism(S, key, glass, 0, TOP, { side: 'glass', top: 'roof', bottom: null });
  trays(S, key, ring, glass);
}

/** Concourse links: their glass is flush with the outline, so that no gap opens where they meet the wings. */
export function solidLink(S, key) {
  const ring = ccw(tidyRing(outerOf(key), 0.8));
  prism(S, key, ring, 0, TOP, { side: 'glass', top: 'roof', bottom: null });
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.3 || abutsWing(a, b)) continue;
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    for (let f = 1; f <= 6; f++) {
      const z = zAt(f);
      boxRing(S, key, boxAlongRing(a[0], a[1], ux, uy, 0, len, -0.35, 0.6), z - 0.45, f === 6 ? TOP + 1.1 : z, 'white');
    }
  }
}
/** True when the outside of edge a -> b of a CCW ring lies in a wing. */
function abutsWing(a, b) {
  const m = lerp(a, b, 0.5), l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l;
  return WINGS.some((k) => pointInRing(m[0] + nx * 1.2, m[1] + ny * 1.2, outerOf(k)));
}

// ---------------------------------------------------------------- W1 with its ground and first floors open
// Layout of the main body in the hall frame (a: north glass -22 ... south glass about 6-7; b: the hall's back wall 0 ...
// the outer end about -105). A racetrack plan: rooms along both facades, a corridor on each side, a core band between.
const A = { N: -22, NR: -14, NC: -11, SC: -4, SR: -1 };
const LOBBY_W = -11, WEST_LOBBY = -96;
// bays [east, west, north room, south room]; 'pass': a passage straight through the building, with doors at both ends
const BAYS = [[-11, -23, 'class', 'lab'], [-23, -33, 'lab', 'class'], [-33, -41, 'lab', 'lab'], [-41, -45, 'pass', 'pass'],
  [-45, -57, 'class', 'lab'], [-57, -69, 'lab', 'class'], [-69, -82, 'class', 'lab'], [-82, -96, 'lab', 'class']];
const CORE = [[-11, -24, 'stair'], [-24, -31, 'lift'], [-31, -41, 'rooms'], [-41, -45, 'pass'], [-45, -55, 'stair'],
  [-55, -70, 'solid'], [-70, -74, 'pass'], [-74, -86, 'rooms'], [-86, -96, 'solid']];
export const W1_DOORS = { north: [[-8, -4], [-44.5, -41.5]], south: [[-8, -4], [-44.5, -41.5]], west: [-4, 0] };

export function buildW1(S, F, adminDoor) {
  const T = frameTools(S, F);
  const { P, H, G, ring } = F;
  // the white fascia at the first-floor slab stops where the walkway to the administration building and LW1 come in
  const lwB = outerOf('LW1').map(H).filter(([a]) => a > -24).map(([, b]) => b);
  const gaps = [{ p: P(-23, Math.min(...lwB) - 0.2), q: P(-23, Math.max(...lwB) + 0.2), floor: 1 }];
  if (adminDoor) gaps.push({ p: adminDoor.p, q: adminDoor.q, floor: 1 });
  // storeys above the first floor: solid, their underside the ceiling of the first floor and of the High Bay
  prism(S, 'W1_upper', G, Z3, TOP, { side: 'glass', top: 'roof', bottom: 'white' });
  trays(S, 'W1_upper', ring, G, { gaps });
  const body = ccw(clipHalfPlane(G, F.O[0], F.O[1], -F.eB[0], -F.eB[1])); // b <= 0
  const southAt = (b) => { const t = lineRingIntersections(...P(0, b), F.eA[0], F.eA[1], body); return t.length ? Math.max(...t) : 6; };
  const westAt = (a) => { const t = lineRingIntersections(...P(a, 0), F.eB[0], F.eB[1], body); return t.length ? Math.min(...t) : -100; };

  // stairs: S1 and S2 in the core band, SW at the outer end (the north-west arm of the plan)
  const SA0 = -10.4, SA1 = -7.8;
  const s1Bot = LOBBY_W - 1.5, s1Top = s1Bot - 28 * RUN, s2Bot = -54, s2Top = s2Bot + 28 * RUN;
  const swB0 = westAt(-15) + 0.6, swB1 = swB0 + 2.6, swBot = A.N + 1.0, swTop = swBot + 28 * RUN;
  S.layout = { ...S.layout, w1Stairs: { a: (SA0 + SA1) / 2, s1: [s1Bot, s1Top], s2: [s2Bot, s2Top], sw: { b: (swB0 + swB1) / 2, bot: swBot, top: swTop } },
    adminDoor: adminDoor ? H(lerp(adminDoor.p, adminDoor.q, 0.5)) : null };
  const holes = [T.rect(SA0 - 0.1, SA1 + 0.1, s1Top, s1Bot + 0.2), T.rect(SA0 - 0.1, SA1 + 0.1, s2Bot - 0.2, s2Top), T.rect(swBot - 0.1, swTop, swB0 - 0.1, swB1 + 0.1)];
  prism(S, 'W1_1F', body, 0, 0.05, { top: 'floor', side: null, bottom: null });
  prism(S, 'W1_2F', body, Z2 - SLAB, Z2, { top: 'floor', side: 'white', bottom: 'white' }, holes);
  const steps = (swap) => (s0, s1, w0, w1, z0, z1) => (swap ? T.box('W1_1F', w0, w1, s0, s1, z0, z1, 'turquoise') : T.box('W1_1F', s0, s1, w0, w1, z0, z1, 'turquoise'));
  stair(steps(true), s1Bot, -1, SA0, SA1); // climbs west
  stair(steps(true), s2Bot, 1, SA0, SA1); // climbs east
  stair(steps(false), swBot, 1, swB0, swB1); // climbs south
  // railings round the stair wells on the first floor; the end where the stair arrives stays open
  const rail = (pts) => { for (let i = 0; i < pts.length - 1; i++) wall(S, 'W1_2F', P(...pts[i]), P(...pts[i + 1]), -0.03, 0.03, Z2, Z2 + 1.05, 'railing'); };
  rail([[SA0 - 0.1, s1Top], [SA0 - 0.1, s1Bot + 0.2], [SA1 + 0.1, s1Bot + 0.2], [SA1 + 0.1, s1Top]]);
  rail([[SA0 - 0.1, s2Top], [SA0 - 0.1, s2Bot - 0.2], [SA1 + 0.1, s2Bot - 0.2], [SA1 + 0.1, s2Top]]);
  rail([[swTop, swB1 + 0.1], [swBot - 0.1, swB1 + 0.1], [swBot - 0.1, swB0 - 0.1]]);

  // facade glass with the ground-floor doors and the doorway of the walkway to the administration building
  const door = (a0, b0, a1, b1, z0 = 0, z1 = DOOR_H) => ({ p: P(a0, b0), q: P(a1, b1), z0, z1 });
  const openings = [
    ...W1_DOORS.north.map(([b0, b1]) => door(A.N, b0, A.N, b1)),
    ...W1_DOORS.south.map(([b0, b1]) => door(southAt(b0), b0, southAt(b1), b1)),
    door(W1_DOORS.west[0], westAt(-2), W1_DOORS.west[1], westAt(-2)),
  ];
  if (adminDoor) openings.push({ ...adminDoor, z0: Z2, z1: Z2 + 3.0 });
  facade(S, 'W1_shell', body, 0, Z3, openings, { skip: (m) => Math.abs(H(m)[1]) < 0.05 });

  // both floors: corridor walls with the room doors, cross walls between the bays, furniture, the core band
  for (const [part, z0, z1] of [['W1_1F', 0, Z2 - SLAB], ['W1_2F', Z2, Z3]]) {
    const dz = (h) => z0 + h;
    const doorsN = [], doorsS = [];
    for (const [bE, bW, kN] of BAYS) {
      if (kN === 'pass') { doorsN.push([bW, bE, z0, z1]); doorsS.push([bW, bE, z0, z1]); continue; }
      doorsN.push([bE - 3.4, bE - 1.4, z0, dz(DOOR_H)]);
      doorsS.push([bE - 3.4, bE - 1.4, z0, dz(DOOR_H)]);
    }
    T.wallB(part, A.NR, WEST_LOBBY, LOBBY_W, z0, z1, 'wall', doorsN);
    T.wallB(part, A.SR, WEST_LOBBY, LOBBY_W, z0, z1, 'wall', doorsS);
    for (const b of [...new Set(BAYS.flatMap(([bE, bW]) => [bE, bW]))]) {
      T.wallA(part, b, A.N + GT, A.NR, z0, z1, 'wall');
      T.wallA(part, b, A.SR, southAt(b) - GT, z0, z1, 'wall');
    }
    for (const [bE, bW, kN, kS] of BAYS) {
      furnish(T, part, kN, A.N + GT + 0.4, A.NR - 0.5, bW + 0.5, bE - 0.5, z0, 'north');
      furnish(T, part, kS, A.SR + 0.5, southAt((bE + bW) / 2) - GT - 0.4, bW + 0.5, bE - 0.5, z0, 'south');
    }
    for (const [bE, bW, kind] of CORE) {
      if (kind === 'solid') T.box(part, A.NC, A.SC, bW, bE, z0, z1, 'wall');
      else if (kind === 'lift') {
        T.box(part, A.NC, A.SC, bW, bE, z0, z1, 'wall');
        for (const a of [A.NC - 0.03, A.SC + 0.03]) for (const b of [bE - 2.2, bW + 2.2]) T.box(part, a - 0.03, a + 0.03, b - 0.65, b + 0.65, z0, dz(2.3), 'door');
      } else if (kind === 'rooms') { // two rooms, one opening on each corridor (toilets, stores)
        T.wallA(part, bE, A.NC, A.SC, z0, z1, 'wall');
        T.wallA(part, bW, A.NC, A.SC, z0, z1, 'wall');
        T.wallB(part, (A.NC + A.SC) / 2, bW, bE, z0, z1, 'wall');
        T.wallB(part, A.NC, bW, bE, z0, z1, 'wall', [[bE - 3.2, bE - 1.6, z0, dz(DOOR_H)]]);
        T.wallB(part, A.SC, bW, bE, z0, z1, 'wall', [[bW + 1.6, bW + 3.2, z0, dz(DOOR_H)]]);
        T.box(part, A.NC + 0.3, A.NC + 0.9, bW + 0.4, bW + 3.5, z0, dz(1.9), 'furniture');
        T.box(part, A.SC - 0.9, A.SC - 0.3, bE - 3.5, bE - 0.4, z0, dz(1.9), 'furniture');
      }
    }
    // the lobby by the High Bay: benches (sofas upstairs) and a desk; a long bench in the west lobby
    T.box(part, -19.5, -18.7, -9.2, -4.6, z0, dz(0.45), 'furniture');
    if (z0) T.box(part, -16.5, -15.7, -9.5, -6.5, z0, dz(0.45), 'furniture');
    else T.box(part, -2.6, -1.8, -9.5, -6.5, z0, dz(0.45), 'furniture');
    T.box(part, -7.2, -5.0, -2.6, -1.0, z0, dz(z0 ? 0.75 : 1.1), 'furniture');
    T.box(part, -16, -15.2, WEST_LOBBY - 6, WEST_LOBBY - 2, z0, dz(0.45), 'furniture');
  }
  return { body, southAt, westAt };
}

/** Desks in rows (classrooms) or benches and tall cabinets (labs), leaving an aisle along the corridor wall. */
function furnish(T, part, kind, a0, a1, b0, b1, z0, side) {
  if (kind === 'pass' || a1 - a0 < 2 || b1 - b0 < 2) return;
  const lo = side === 'north' ? a0 : a0 + 0.8, hi = side === 'north' ? a1 - 0.8 : a1;
  if (kind === 'class') {
    for (let a = lo + 0.6; a + 0.55 <= hi; a += 1.5)
      for (let b = b0 + 1.2; b + 1.4 <= b1 - 1.6; b += 2.0) T.box(part, a, a + 0.55, b, b + 1.4, z0, z0 + 0.75, 'furniture');
    T.box(part, (lo + hi) / 2 - 0.4, (lo + hi) / 2 + 0.4, b1 - 1.1, b1 - 0.5, z0, z0 + 1.1, 'furniture'); // lectern
  } else {
    for (let a = lo + 0.8; a + 0.9 <= hi - 0.6; a += 2.6) T.box(part, a, a + 0.9, b0 + 1.4, b1 - 1.4, z0, z0 + 0.92, 'furniture');
    T.box(part, lo, lo + 0.6, b0 + 0.2, b0 + 1.0, z0, z0 + 2.0, 'furniture');
    T.box(part, hi - 0.6, hi, b1 - 1.0, b1 - 0.2, z0, z0 + 2.0, 'furniture');
  }
}

// ---------------------------------------------------------------- LW1: between W1, W2 and the walkway to the hub
export function buildLW1(S, F) {
  const T = frameTools(S, F);
  const { P, H } = F;
  const out = ccw(tidyRing(outerOf('LW1'), 0.5));
  // its sides in the hall frame (ring order is counter-clockwise, so a positive shift moves an edge inward)
  const hs = out.map(H), n = out.length;
  const edges = hs.map((p, i) => [p, hs[(i + 1) % n]]);
  const along = (e) => Math.abs(e[1][0] - e[0][0]) > Math.abs(e[1][1] - e[0][1]);
  const midB = (e) => (e[0][1] + e[1][1]) / 2, midA = (e) => (e[0][0] + e[1][0]) / 2;
  const west = edges.filter(along).sort((x, y) => midB(x) - midB(y))[0];
  const east = edges.filter(along).sort((x, y) => midB(y) - midB(x))[0];
  const north = edges.filter((e) => !along(e)).sort((x, y) => midA(x) - midA(y))[0];
  const wL = shift(west, 1.0), eL = shift(east, 1.0), nL = shift(north, 0.3);
  const sA = F.aN + GT; // meets the edge of the High Bay's first-floor slab
  const sL = [[sA, -10], [sA, 20]];
  const SW = meet(...wL, ...sL), SE = meet(...eL, ...sL), NE = meet(...eL, ...nL), NW = meet(...wL, ...nL);
  const quad = ccw([SW, SE, NE, NW].map(([a, b]) => P(a, b)));
  const bW = (a) => meet(...wL, [a, -50], [a, 50])[1], bE = (a) => meet(...eL, [a, -50], [a, 50])[1];

  prism(S, 'LW1_1F', quad, 0, 0.04, { top: 'floor', side: null, bottom: null });
  // stair along the west side, climbing north from the High Bay door to a landing by the walkway
  const sBot = A.N - 1.5, sTop = sBot - 28 * RUN, sw0 = Math.max(bW(sBot), bW(sTop)) + 0.35, sw1 = sw0 + 2.6;
  prism(S, 'LW1_2F', quad, Z2 - SLAB, Z2, { top: 'floor', side: 'white', bottom: 'white' }, [T.rect(sTop, sBot + 0.1, sw0 - 0.1, sw1 + 0.1)]);
  stair((s0, s1, w0, w1, z0, z1) => T.box('LW1_1F', s0, s1, w0, w1, z0, z1, 'turquoise'), sBot, -1, sw0, sw1);
  wall(S, 'LW1_2F', P(sBot + 0.1, sw1 + 0.1), P(sTop, sw1 + 0.1), -0.03, 0.03, Z2, Z2 + 1.05, 'railing');
  wall(S, 'LW1_2F', P(sBot + 0.1, sw0 - 0.1), P(sBot + 0.1, sw1 + 0.1), -0.03, 0.03, Z2, Z2 + 1.05, 'railing');
  // the storeys above, and white trays on the two open sides
  prism(S, 'LW1_upper', ccw(offsetRing(quad, GT)), Z3, TOP, { side: 'glass', top: 'roof', bottom: 'white' });
  for (const e of [west, east]) {
    const p = P(...e[0]), q = P(...e[1]), len = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len;
    for (let f = 1; f <= 6; f++) {
      const z = zAt(f);
      boxRing(S, 'LW1_upper', boxAlongRing(p[0], p[1], ux, uy, 0, len, -0.35, 1.0), z - 0.45, f === 6 ? TOP + 1.1 : z, 'white');
    }
  }
  // glass on the west and east sides with their doors, a solid wall against W2 with two closed doors
  const armSpan = [-31.6, -25.4];
  const openings = [
    { p: P(-34.0, bW(-34.0)), q: P(-31.9, bW(-31.9)), z0: 0, z1: DOOR_H },
    { p: P(-31, bE(-31)), q: P(-27, bE(-27)), z0: 0, z1: DOOR_H },
    { p: P(armSpan[0], bE(armSpan[0])), q: P(armSpan[1], bE(armSpan[1])), z0: Z2, z1: Z2 + 3.0 },
  ];
  const aNorth = Math.max(NE[0], NW[0]);
  facade(S, 'LW1_shell', quad, 0, Z3, openings, { skip: (m) => { const h = H(m); return h[0] > sA - 0.3 || h[0] < aNorth + 0.6; } });
  const pN = P(...NW), qN = P(...NE), lN = Math.hypot(qN[0] - pN[0], qN[1] - pN[1]), uN = [(qN[0] - pN[0]) / lN, (qN[1] - pN[1]) / lN];
  wall(S, 'LW1_shell', pN, qN, -0.3, 0, 0, Z3, 'wall'); // left of NW -> NE is outward (toward W2)
  for (const z0 of [0, Z2]) boxRing(S, 'LW1_shell', boxAlongRing(pN[0], pN[1], uN[0], uN[1], lN / 2 - 1, lN / 2 + 1, -0.36, -0.3), z0, z0 + 2.4, 'door');
  T.box('LW1_1F', -33.6, -32.8, 4.5, 7.0, 0, 0.45, 'furniture');
  S.layout = { ...S.layout, lw1Stair: { b: (sw0 + sw1) / 2, bot: sBot, top: sTop } };
  return { quad, bE, bW, armSpan };
}

// ---------------------------------------------------------------- the High Bay, made for play
// Layout and sizes as in highbay.js (hall frame); see that file for the sources. Changes for the game: the back wall
// and the wall against LW1 get doors on both floors, the shelving and first-floor cabinets stop short of those doors,
// a door opens in the south facade, the steps are solid to the floor, and screens, robots and ceiling services are left out.
const VOID = { a0: -15, a1: 10, b0: 4.6, b1: 15.2, r: 3.2 };
const STAIR = { a0: 1.6, a1: 10, b0: 4.75, b1: 7.45 };
const BLEACH = { a0: 4.6, a1: 10, b0: 7.45, b1: 15.2, n: 5, h: 0.48 };
const WALL_S = { a0: 10, a1: 10.3 };
const ARCH = { b0: 1.55, b1: 4.45, h: 3.4, r: 1.1 };
const COL = { a: -1.5, b: 10.6, r: 0.8 };
const NET = { a0: -14, a1: -9.4, b0: 5.6, b1: 10.4, h: 8.2 };
const POOL = { a: -10.6, b: 12.8, ra: 2.9, rb: 1.6, h: 1.1 };
const ARENA = { a0: 12.8, a1: 19.4, b0: 6.4, b1: 13.6 };
const DOOR = { a0: -3.6, a1: 0.6, h: 3.1 };
const SHELF = { a0: -10.5, a1: 5.6 }; // the campus map's shelving runs from -12.4; here it stops short of the doors
const BACK = 0.25;
const TURQ_ZONE = [[10.2, 15.4], [4.4, 15.4], [2.2, 15.1], [0.2, 14.4], [-1.9, 13.4], [-3.4, 11.8], [-3.6, 9.6], [-2.6, 7.9],
  [-0.7, 6.9], [0.9, 5.6], [1.4, 4.6], [10.2, 4.6]];
const bulge = (a) => 1.5 * Math.exp(-(((a + 3) / 3) ** 2));
const arcPts = (ca, cb, r, d0, d1, steps = 8) => [...Array(steps + 1)].map((_, i) => { const t = ((d0 + ((d1 - d0) * i) / steps) * Math.PI) / 180; return [ca + Math.cos(t) * r, cb + Math.sin(t) * r]; });
export const HALL_DOORS = { back: [[-20.5, -17.5], [-14, -11]], lw1: [3.2, 6.2], south: [15, 18] };

export function buildHighBay(S, F, lw1) {
  const T = frameTools(S, F);
  const { P, H, hall: glass, aN } = F;
  const part = 'HighBay', up = 'HighBay_2F';
  const gH = glass.map(H);
  const span = (a) => { const t = lineRingIntersections(...P(a, 0), F.eB[0], F.eB[1], glass); return [Math.min(...t), Math.max(...t)]; };
  const southA = (b) => Math.max(...lineRingIntersections(...P(0, b), F.eA[0], F.eA[1], glass));
  const backEnd = gH.filter((p) => p[1] > 0.5 && p[0] > 0).sort((x, y) => x[0] - y[0])[0]?.[0] ?? 6;
  const lwEnd = lw1 ? lw1.bE(aN) + 0.1 : 8.3; // the north wall is solid where LW1 adjoins it

  // floors: the hall, the turquoise zone round the stair, the robot arena's carpet; the first floor round the void
  prism(S, part, glass, 0, 0.05, { top: 'floor', side: null, bottom: null });
  prism(S, part, TURQ_ZONE.map(([a, b]) => P(a, b)), 0.05, 0.06, { top: 'turquoise', side: 'turquoise', bottom: null });
  prism(S, part, T.rect(ARENA.a0, ARENA.a1, ARENA.b0, ARENA.b1), 0.05, 0.065, { top: 'carpet', side: 'carpet', bottom: null });
  const { a0: va0, a1: va1, b0: vb0, b1: vb1, r: vr } = VOID;
  const back = [];
  for (let a = va0 + vr; a < va1 - 1e-6; a += 0.5) back.push([a, vb0 + bulge(a)]);
  const arcTL = arcPts(va0 + vr, vb1 - vr, vr, 90, 180), arcBL = arcPts(va0 + vr, vb0 + vr, vr, 180, 270);
  const voidH = [...back, [va1, vb0], [va1, vb1], ...arcTL, ...arcBL.slice(0, -1)];
  prism(S, up, ccw(insetRing(glass, GT)), Z2 - SLAB, Z2, { top: 'floor', side: 'white', bottom: 'white' }, [voidH.map(([a, b]) => P(a, b))]);

  // parapet round the void: solid turquoise with a see-through band above it; glass along the front gallery
  const solidLine = [...arcTL, ...arcBL, ...back, [va1, vb0]];
  for (let i = 0; i < solidLine.length - 1; i++) {
    const p = P(...solidLine[i]), q = P(...solidLine[i + 1]);
    wall(S, up, p, q, -0.08, 0.08, Z2, Z2 + 0.62, 'turquoise');
    wall(S, up, p, q, -0.02, 0.02, Z2 + 0.62, Z2 + 1.08, 'railing');
    wall(S, up, p, q, -0.06, 0.06, Z2 + 1.08, Z2 + 1.14, 'turquoise');
  }
  wall(S, up, P(va1, vb1), P(va0 + vr, vb1), -0.02, 0.02, Z2, Z2 + 1.04, 'railing');
  wall(S, up, P(va1, vb1), P(va0 + vr, vb1), -0.04, 0.04, Z2 + 1.02, Z2 + 1.08, 'white');

  // stair (solid steps) with its rails, the bleachers, the tall wall behind them and the arch wall under the landing
  stair((s0, s1, w0, w1, z0, z1) => T.box(part, s0, s1, w0, w1, z0, z1, 'turquoise'), STAIR.a0, 1, STAIR.b0, STAIR.b1);
  for (const b of [STAIR.b0 + 0.06, STAIR.b1 - 0.06]) {
    const o = P(STAIR.a0 - 0.2, b), L = STAIR.a1 - STAIR.a0 + 0.2;
    extrudeProfile(S, part, [[0, 0.15], [L, Z2 + 0.15], [L, Z2 + 1.15], [0, 1.15]], o[0], o[1], F.eA[0], F.eA[1], -0.02, 0.02, 'railing');
  }
  const tier = (BLEACH.a1 - BLEACH.a0) / BLEACH.n;
  for (let i = 0; i < BLEACH.n; i++) T.box(part, BLEACH.a0 + i * tier, BLEACH.a1, BLEACH.b0, BLEACH.b1, 0, (i + 1) * BLEACH.h, 'turquoise');
  { // profiles in (b, z) extruded across a: the left normal of eB is -eA, so d = 10.3 - a runs from 0 to 0.3
    const o = P(WALL_S.a1, 0), d1 = WALL_S.a1 - WALL_S.a0, rr = 2.4;
    const tall = [[BLEACH.b0, 0], [BLEACH.b1, 0], [BLEACH.b1, Z3], ...arcPts(BLEACH.b0 + rr, Z3 - rr, rr, 90, 180)];
    extrudeProfile(S, part, tall, o[0], o[1], F.eB[0], F.eB[1], 0, d1, 'white');
    const lo = span(WALL_S.a1)[0] + 0.02, top = Z2 - SLAB, { b0, b1, h, r } = ARCH;
    const archP = [[lo, 0], [b0, 0], ...arcPts(b0 + r, h - r, r, 180, 90), ...arcPts(b1 - r, h - r, r, 90, 0), [b1, 0], [STAIR.b0, 0], [STAIR.b0, top], [lo, top]];
    extrudeProfile(S, part, archP, o[0], o[1], F.eB[0], F.eB[1], 0, d1, 'white');
  }

  // back wall with two doors into W1's lobby on each floor; shelving and the first-floor cabinets
  const backDoors = HALL_DOORS.back.flatMap(([s0, s1]) => [[s0, s1, 0, DOOR_H], [s0, s1, Z2, Z2 + DOOR_H]]);
  T.wallA(part, BACK / 2, aN - 0.05, backEnd, 0, Z3, 'wall', backDoors, BACK);
  T.box(part, SHELF.a0, SHELF.a1, BACK, BACK + 0.6, 0, 2.35, 'furniture');
  T.box(up, SHELF.a0, SHELF.a1, BACK, BACK + 0.55, Z2, Z2 + 2.1, 'turquoise');
  // the wall against LW1, with a door on each floor
  const [l0, l1] = HALL_DOORS.lw1;
  T.wallB(part, aN + 0.15, 0, lwEnd, 0, Z3, 'wall', [[l0, l1, 0, DOOR_H], [l0, l1, Z2, Z2 + DOOR_H]], 0.3);

  // the LED column, the drone net (with a way in), the glass pool, the rim of the robot arena
  T.cyl(part, COL.a, COL.b, COL.r, 0, Z3, 'white', 24);
  T.cyl(part, COL.a, COL.b, COL.r + 0.05, 0.4, 5.4, 'screen', 24);
  for (const [a, b] of [[NET.a0, NET.b0], [NET.a1, NET.b0], [NET.a1, NET.b1], [NET.a0, NET.b1]]) T.box(part, a - 0.05, a + 0.05, b - 0.05, b + 0.05, 0, NET.h, 'metal');
  wall(S, part, P(NET.a0, NET.b0), P(NET.a1, NET.b0), -0.015, 0.015, 0, NET.h, 'net');
  wall(S, part, P(NET.a1, NET.b0), P(NET.a1, NET.b1), -0.015, 0.015, 0, NET.h, 'net');
  wall(S, part, P(NET.a0, NET.b1), P(NET.a1, NET.b1), -0.015, 0.015, 0, NET.h, 'net', [{ t0: 1.7, t1: 2.9, z0: 0, z1: 2.2 }]);
  wall(S, part, P(NET.a0, NET.b0), P(NET.a0, NET.b1), -0.015, 0.015, 0, NET.h, 'net');
  T.box(part, NET.a0, NET.a1, NET.b0, NET.b1, NET.h - 0.03, NET.h, 'net');
  {
    const c = P(POOL.a, POOL.b), rot = Math.atan2(F.eA[1], F.eA[0]);
    const inner = ellipseRing2(c[0], c[1], POOL.ra, POOL.rb, rot, 40);
    band(S, part, ellipseRing2(c[0], c[1], POOL.ra + 0.06, POOL.rb + 0.06, rot, 40), inner, 0, POOL.h, 'glass');
    band(S, part, ellipseRing2(c[0], c[1], POOL.ra + 0.12, POOL.rb + 0.12, rot, 40), ellipseRing2(c[0], c[1], POOL.ra - 0.06, POOL.rb - 0.06, rot, 40), POOL.h, POOL.h + 0.06, 'white');
    prism(S, part, inner, 0, POOL.h - 0.25, { top: 'water', side: 'water', bottom: null });
  }
  for (const [a0, a1, b0, b1] of [[ARENA.a0, ARENA.a1, ARENA.b0 - 0.08, ARENA.b0 + 0.08], [ARENA.a0, ARENA.a1, ARENA.b1 - 0.08, ARENA.b1 + 0.08],
    [ARENA.a0 - 0.08, ARENA.a0 + 0.08, ARENA.b0, ARENA.b1], [ARENA.a1 - 0.08, ARENA.a1 + 0.08, ARENA.b0, ARENA.b1]]) T.box(part, a0, a1, b0, b1, 0, 0.18, 'white');

  // first-floor furniture: round tables with stools, work tables in the north studio
  for (const [a, b] of [[-9.6, 2.6], [-5.6, 3.2], [-1.6, 3.4], [2.4, 2.6], [14.2, 9.8], [17.2, 5.4], [16.4, 14.2]]) {
    T.cyl(up, a, b, 0.55, Z2, Z2 + 0.77, 'furniture', 12);
    for (const [da, db] of [[0.95, 0.2], [-0.8, 0.55], [0.1, -0.95]]) T.box(up, a + da - 0.36, a + da + 0.36, b + db - 0.36, b + db + 0.36, Z2, Z2 + 0.42, 'turquoise');
  }
  for (const b of [4.4, 9.6, 14.8]) T.box(up, -19.6, -17.4, b - 1.9, b + 1.9, Z2, Z2 + 0.77, 'furniture');

  // glazed shell: the entrance in the hub-end facade, a new door at the south end, the north end beyond LW1
  const bF = span((DOOR.a0 + DOOR.a1) / 2)[1];
  const [sd0, sd1] = HALL_DOORS.south;
  const openings = [
    { p: P(DOOR.a0, bF), q: P(DOOR.a1, bF), z0: 0, z1: DOOR.h },
    { p: P(southA(sd0), sd0), q: P(southA(sd1), sd1), z0: 0, z1: DOOR_H },
    { p: P(aN, -1), q: P(aN, lwEnd), z0: 0, z1: Z3 }, // the solid wall against LW1 stands here
  ];
  facade(S, part, glass, 0, Z3, openings, { skip: (m) => Math.abs(H(m)[1]) < 0.05 });
  for (const a of [DOOR.a0 - 0.18, DOOR.a1]) T.box(part, a, a + 0.18, bF - 0.15, bF + 0.12, 0, DOOR.h, 'white');
  T.box(part, DOOR.a0 - 0.18, DOOR.a1 + 0.18, bF - 0.15, bF + 0.12, DOOR.h, DOOR.h + 0.28, 'white');
  return { glass, bF, span };
}

// ---------------------------------------------------------------- elevated links
/** Moves an end of a link that lies inside one of the rings to where the link crosses that ring. */
function trimToRings(line, rings) {
  const out = line.map((p) => p.slice());
  for (const [i, j] of [[0, 1], [out.length - 1, out.length - 2]]) {
    for (const r of rings) {
      if (!pointInRing(out[i][0], out[i][1], r)) continue;
      const p = out[i], q = out[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const ts = lineRingIntersections(p[0], p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l, r).filter((t) => t > 0 && t < l);
      if (ts.length) { const t = Math.min(...ts); out[i] = [p[0] + ((q[0] - p[0]) * t) / l, p[1] + ((q[1] - p[1]) * t) / l]; }
    }
  }
  return out;
}

export function buildBridges(S, F, { hubRoof = 12.1, interiors = [], solidRings = [] } = {}) {
  const ADMIN_SHIFT = -3.0;
  let adminDoor = null;
  BRIDGES.forEach((br, idx) => {
    let line = br.line.map((p) => p.slice());
    if (br.key === 'ADMIN') line = line.map((p, i) => (i < 2 ? [p[0] + F.eB[0] * ADMIN_SHIFT, p[1] + F.eB[1] * ADMIN_SHIFT] : p));
    line = trimToRings(line, interiors);
    const part = `Link_${br.key}_${idx}`;
    const ring = ccw(stripRing(line, br.w));
    const m = line.length;
    const sides = [];
    for (let i = 0; i < m - 1; i++) {
      const L = shift([line[i], line[i + 1]], br.w / 2), R = shift([line[i], line[i + 1]], -br.w / 2);
      sides.push([L[1], L[0]], R); // each with its left normal pointing into the deck
    }
    const along = (n0, n1, z0, z1, slot) => {
      for (const [p, q] of sides) {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (l > 0.3) boxRing(S, part, boxAlongRing(p[0], p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l, 0, l, n0, n1), z0, z1, slot);
      }
    };
    let length = 0;
    for (let i = 1; i < m; i++) length += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    const inside = (x, y) => [...interiors, ...solidRings].some((r) => pointInRing(x, y, r));
    const posts = (step, off, fn) => {
      const count = Math.max(1, Math.round(length / step)), d = length / count;
      for (const p of sampleAlong(line, d, d / 2)) for (const s of [-1, 1]) {
        const x = p.x - p.dy * off * s, y = p.y + p.dx * off * s;
        if (!inside(x, y)) fn(x, y);
      }
    };
    if (br.kind === 'glass') { // enclosed corridors between buildings that stay closed in the game
      const roofTop = br.top - 0.3, roof0 = roofTop - 0.85, deck = br.deck;
      prism(S, part, ring, deck - 0.85, deck, { side: 'white', top: 'floor', bottom: 'white' });
      prism(S, part, ccw(insetRing(ring, 0.18)), deck, roof0, { side: 'glass', top: null, bottom: null });
      prism(S, part, ring, roof0, roofTop, { side: 'white', top: 'roof', bottom: 'white' });
      along(0, 0.22, roofTop, roofTop + 0.4, 'white');
      return;
    }
    const arm = br.kind === 'arm';
    const deck = Z2, deck0 = arm ? Z2 - 0.6 : Z2 - 0.9; // walkable at the wings' first floor
    const roofTop = arm ? hubRoof - 0.02 : br.top - 0.4, roof0 = roofTop - (arm ? 1.14 : 0.75);
    prism(S, part, ring, deck0, deck, { side: 'white', top: 'paving', bottom: 'white' });
    prism(S, part, ring, roof0, roofTop, { side: 'white', top: arm ? 'grass' : 'roof', bottom: 'white' });
    along(0, 0.26, roofTop, roofTop + (arm ? 0.76 : 0.4), 'white'); // roof parapets
    along(0.28, 0.32, deck, deck + 1.05, 'railing'); // glass balustrades
    along(0.24, 0.36, deck + 1.05, deck + 1.12, 'white'); // handrails
    const r0 = arm ? 0.35 : 0.3;
    posts(9, br.w / 2 - 1.1, (x, y) => prism(S, part, circleRing(x, y, r0, 12), 0, deck0, { side: 'white', top: null, bottom: null }));
    posts(6, br.w / 2 - 0.45, (x, y) => prism(S, part, circleRing(x, y, 0.13, 8), deck, roof0, { side: 'white', top: null, bottom: null }));
    if (br.key === 'ADMIN') { // where the walkway meets W1's facade: a doorway nearly as wide as the walkway
      const L = shift([line[0], line[1]], br.w / 2 - 0.4), R = shift([line[0], line[1]], -(br.w / 2 - 0.4));
      adminDoor = { p: L[0], q: R[0] };
    }
  });
  return { adminDoor };
}

// ---------------------------------------------------------------- ground, canal, boundary
export function teachingBounds(margin = 45) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const k of [...WINGS, ...LINKS, ...CAPTURED]) for (const [x, y] of outerOf(k)) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0: x0 - margin, y0: y0 - margin, x1: x1 + margin, y1: y1 + margin };
}

const clipRect = (ring, R) => [[R.x0, 0, 1, 0], [R.x1, 0, -1, 0], [0, R.y0, 0, 1], [0, R.y1, 0, -1]]
  .reduce((r, [ox, oy, nx, ny]) => (r.length >= 3 ? clipHalfPlane(r, ox, oy, nx, ny) : r), ring);

/**
 * The campus map's inferred central canal as trenches 1.2 m deep: one outline per stretch that is not under the hub,
 * its width the widest canal segment at each point (no overlapping pieces); narrowed under the library's arch.
 */
function canalOutlines(R) {
  const hub = outerOf('HUB'), lib = outerOf('LIB');
  const segs = CANAL.segments.map(([t0, t1, hw, rounded]) => ({ t0, t1, hw, rounded }));
  const width = (t) => {
    let w = 0;
    for (const s of segs) {
      if (t < s.t0 || t > s.t1) continue;
      let v = s.hw;
      if (s.rounded) { const e = Math.min(t - s.t0, s.t1 - t); if (e < s.hw) v = Math.sqrt(Math.max(0, s.hw * s.hw - (s.hw - e) ** 2)); }
      w = Math.max(w, v);
    }
    return w > 0 && pointInRing(...CANAL.point(t), lib) ? Math.min(w, 6.0) : w;
  };
  const inRect = (p) => p[0] > R.x0 + 2 && p[0] < R.x1 - 2 && p[1] > R.y0 + 2 && p[1] < R.y1 - 2;
  const free = (t) => {
    const w = width(t);
    return w >= 0.5 && inRect(CANAL.point(t)) && ![-1, -0.5, 0, 0.5, 1].some((k) => pointInRing(...CANAL.point(t, k * (w + 1.6)), hub));
  };
  const tMin = Math.min(...segs.map((s) => s.t0)), tMax = Math.max(...segs.map((s) => s.t1));
  const runs = [];
  let cur = null;
  for (let t = tMin; t <= tMax + 1e-6; t += 0.5) {
    if (free(t)) { if (!cur) cur = [t, t]; else cur[1] = t; } else if (cur) { runs.push(cur); cur = null; }
  }
  if (cur) runs.push(cur);
  return runs.filter(([a, b]) => b - a > 3).map(([a, b]) => {
    const ts = [];
    for (let t = a; t <= b + 1e-6; t += 0.5) ts.push(t);
    const outline = [...ts.map((t) => CANAL.point(t, -width(t))), ...ts.slice().reverse().map((t) => CANAL.point(t, width(t)))];
    return ccw(clipRect(ccw(tidyRing(outline, 0.05)), R));
  }).filter((r) => r.length >= 3);
}

export function buildGround(S) {
  const R = teachingBounds();
  const canal = canalOutlines(R);
  const edge = canal.map((r) => ccw(clipRect(ccw(offsetRing(r, 1.5)), R)));
  prism(S, 'Ground', [[R.x0, R.y0], [R.x1, R.y0], [R.x1, R.y1], [R.x0, R.y1]], -0.4, 0, { top: 'ground', side: 'ground', bottom: null }, edge);
  canal.forEach((r, i) => {
    band(S, 'Canal', edge[i], r, -1.2, 0, { side: 'paving', top: 'paving', bottom: null });
    prism(S, 'Canal', r, -1.4, -1.2, { top: 'canal_bed', side: null, bottom: null });
    prism(S, 'Canal_water', r, -0.47, -0.45, { top: 'water', side: null, bottom: null });
  });
  // player clip round the edge of the map, 40 m high
  const t = 2;
  for (const r of [[[R.x0 - t, R.y0 - t], [R.x1 + t, R.y0 - t], [R.x1 + t, R.y0], [R.x0 - t, R.y0]], [[R.x0 - t, R.y1], [R.x1 + t, R.y1], [R.x1 + t, R.y1 + t], [R.x0 - t, R.y1 + t]],
    [[R.x0 - t, R.y0], [R.x0, R.y0], [R.x0, R.y1], [R.x0 - t, R.y1]], [[R.x1, R.y0], [R.x1 + t, R.y0], [R.x1 + t, R.y1], [R.x1, R.y1]]]) boxRing(S, 'Boundary', r, -0.4, 40, 'playerclip');
  return { R, canal };
}

// ---------------------------------------------------------------- the whole teaching area
export function buildTeaching(S, { hubCentre, hubRoof, captureSpecial } = {}) {
  const F = hallFrame(hubCentre);
  const ground = buildGround(S);
  for (const k of WINGS) if (k !== 'W1') solidWing(S, k);
  for (const k of LINKS) if (k !== 'LW1') solidLink(S, k);
  const lw1Quad = buildLW1({ poly() {}, next() { return 0; }, markers: [] }, F).quad; // its outline, to trim the links
  const solidRings = [...WINGS.filter((k) => k !== 'W1'), ...LINKS.filter((k) => k !== 'LW1'), ...CAPTURED].map((k) => outerOf(k));
  const { adminDoor } = buildBridges(S, F, { hubRoof, interiors: [F.G, lw1Quad], solidRings });
  buildW1(S, F, adminDoor);
  const lw1 = buildLW1(S, F);
  buildHighBay(S, F, lw1);
  if (captureSpecial) captureSpecial(S);
  spawnMarkers(S, F);
  return { F, ground };
}

// ---------------------------------------------------------------- spawn and callout suggestions
function spawnMarkers(S, F) {
  const at = (name, zh, a, b, z) => S.markers.push({ kind: 'spawn', name, zh, at: F.P(a, b), z });
  at('HighBay', '嗨呗天地首层', -6, 9, 0); at('HighBayStage', '嗨呗天地机器人场', 16, 16, 0);
  at('HighBayStudio', '嗨呗天地二层北工作区', -19, 12, Z2); at('HighBayGallery', '嗨呗天地二层回廊', -4, 17.5, Z2);
  at('W1Lobby', 'W1 东门厅', -15, -6, 0); at('W1LobbyUp', 'W1 二层门厅', -8, -6, Z2);
  at('W1NorthCorridor', 'W1 北走廊', -12.5, -60, 0); at('W1SouthCorridorUp', 'W1 二层南走廊', -2.5, -30, Z2);
  at('W1Passage', 'W1 穿堂', -7.5, -43, 0); at('W1WestLobby', 'W1 西门厅', -2, -100, 0);
  at('LW1', 'LW1 首层', -27, 5, 0); at('LW1Up', 'LW1 二层', -33, 5, Z2);
  at('Forecourt', '嗨呗天地前庭', -10, 27, 0); at('SouthPlaza', '嗨呗天地南侧', 30, 10, 0); at('NorthCourt', 'W1–W2 之间', -29, -25, 0);
  at('HubWalkway', '通往中枢的二层连廊', -26.5, 24, Z2); at('AdminWalkway', '通往行政楼的二层连廊', 30, -4.5, Z2);
}
