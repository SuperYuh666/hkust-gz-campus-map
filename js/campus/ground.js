// Everything flat: the land around the campus, paving, lawns with kerbs, hedges, building sites, roads with
// kerbs and markings, streets with planted verges and cycle lanes. Shapes come from data/landscape.js (measured) and
// OpenStreetMap; the tones follow the measured average colours (see tones.js). The base is grass; only the academic area and the residence courts are paved throughout.
import * as THREE from 'three';
import { asphalt } from './asphalt.js';
import { LAYER, BOTTOM, encodeColor } from '../build/mesher.js';
import { LANDSCAPE, decodeRing } from '../data/landscape.js';
import { PARK } from '../data/park-plan.js';
import { BAYS, MEADOW, MEADOW_BARE, MEADOW_SHRUBS, YARD, RAMPS } from '../data/site-plan.js';
import { offsetRing, pointInRing, ringArea, tidyRing, obb, bbox, distToSegment, distToRing, finder, SpatialGrid } from '../geo-utils.js';
import { ccw, cw } from './campus.js';
import { GROUND } from './tones.js';
import { spline, rounded, fbm, scatter, edgeDistance, bite } from '../build/shape.js';
import { avenue, avenueDips, avenueMouths, isAvenue, diamond } from './avenues.js';
import { boulevard, crossingDips, DESCENT_HOLE } from './boulevard.js';
import { riverGround } from './water.js';
import { worksGround, idleGround, SITES, NETS } from './works.js';
import { grassTexture } from './turf.js';
import { yards, onYard, onBed, YARD_ZONES } from './yards.js';
import { RAMP_HOLE, besideRamp, underRamp } from './garage.js';
import { rampHole } from './ramps.js';
import { DRIVE, ADMIN_DOOR } from '../data/yard-plan.js';
import { BASE as COURTS, STREET } from '../data/court-plan.js';
import { ROADS, OPEN, PALE_LANE } from '../data/boulevard-plan.js';
import { GARDEN, STAIR_HOLES, channelRing } from './garden.js';
import { PLAZA_ZONE, PLAZA_HOLE } from './plaza.js';
import { SPORT_ZONES } from './sports.js';
import { PLAZA, PASSAGE } from '../data/south-plan.js';
import { WINGS, FORECOURTS, COURTS as TERRACES } from '../data/wing-plan.js';
import { ZONE as BEND, FAR_BANK } from '../data/bend-plan.js';
import { TERRACE } from './terrace.js';

// heights of the flat layers above the paving (metres)
export const H = { land: -0.2, base: -0.06, area: -0.045, plaza: -0.03, path: 0, road: 0.03, mark: 0.055, lawn: 0.1, kerb: 0.13, court: 0.04 };

const col = new THREE.Color(), hsl = {};
/** Measured display colour → surface tint. */
function measured(hex, { sat = 1.1, light = 1.07, max = 0.62 } = {}) {
  col.set(`#${hex}`).getHSL(hsl);
  return `#${col.setHSL(hsl.h, Math.min(1, hsl.s * sat), Math.min(max, hsl.l * light)).getHexString()}`;
}

/** Path shifted sideways (positive = right). */
export function shiftLine(line, d) {
  return line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] + ((b[1] - a[1]) / l) * d, p[1] - ((b[0] - a[0]) / l) * d];
  });
}

/** Points every `step` metres: [x, y, ux, uy, s]. */
export function walkLine(line, step, start = 0) {
  const out = [];
  let s0 = 0, next = start;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i], l = Math.hypot(bx - ax, by - ay);
    if (l < 1e-6) continue;
    while (next <= s0 + l) { const t = (next - s0) / l; out.push([ax + (bx - ax) * t, ay + (by - ay) * t, (bx - ax) / l, (by - ay) / l, next]); next += step; }
    s0 += l;
  }
  return out;
}
export const lineLength = (l) => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0);

export const ribbon = (M, line, w, h, closed = false) => M.sweep(line, [[w / 2, h], [-w / 2, h]], { closed, smooth: true, tol: 0.006 });

const centre = (r) => { let x = 0, y = 0; for (const p of r) { x += p[0]; y += p[1]; } return [x / r.length, y / r.length]; };
const TURF = new THREE.Color(GROUND.turf);
/** Lawn tint: the measured colour, half way to one common green (the capture shows every patch in different light). */
function grass(hex) { const c = new THREE.Color(measured(hex, { sat: 0.95, light: 1.1, max: 0.38 })); return `#${c.lerp(TURF, 0.55).getHexString()}`; }
/** Classified outline (0.5 m raster steps) as a smooth curve. */
const smooth = (r) => { const t = tidyRing(r, 0.8); return t.length < 5 ? r : spline(t, { closed: true, step: 1.4, straight: 11 }); };

/** Does one of the zones cover more than its share of the outline's points? (a sample of them is enough) */
function covered(ring, zones, share = 0.5) {
  const step = Math.max(1, Math.floor(ring.length / 36)), pts = ring.filter((p, i) => i % step === 0);
  return zones.some(({ ring: z, b, share: own }) => { const need = pts.length * (own ?? share); let n = 0; for (const p of pts) if (p[0] > b.minX && p[0] < b.maxX && p[1] > b.minY && p[1] < b.maxY && pointInRing(p[0], p[1], z)) n++; return n > need; });
}
const zone = (ring) => ({ ring, b: bbox(ring) });
/** Quick test against an outline with holes: its edges sorted into horizontal bands. */
function bands(rings, h = 3) {
  const m = new Map();
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = r[j], [bx, by] = r[i];
    if (ay !== by) for (let k = Math.floor(Math.min(ay, by) / h); k <= Math.floor(Math.max(ay, by) / h); k++) { if (!m.has(k)) m.set(k, []); m.get(k).push([ax, ay, bx, by]); }
  }
  return (x, y) => { let c = false; for (const [ax, ay, bx, by] of m.get(Math.floor(y / h)) || []) if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c; return c; };
}
/** Frame of a wing: map position of (s, t). */
function frame(key) { const { at, dir } = WINGS[key], l = Math.hypot(...dir), u = dir[0] / l, v = dir[1] / l; return (s, t) => [at[0] + u * s + v * t, at[1] + v * s - u * t]; }
const quad4 = (pt, [s0, s1, t0, t1]) => ccw([pt(s0, t0), pt(s1, t0), pt(s1, t1), pt(s0, t1)]);
const ENDS = Object.keys(FORECOURTS).map((k) => { const e = WINGS[k].sides.map((q) => q.edge); return quad4(frame(k), [WINGS[k].end.edge - 1, WINGS[k].end.edge + 9, Math.min(...e) - 4, Math.max(...e) + 4]); });
const STAIRS = TERRACES.filter((c) => c.stairs).map(({ of, stairs: { pave: [, rim] } }) => { const a = frame(of), t = WINGS[of].sides.find((q) => q.side === 1).edge, [e, f] = rim[rim.length - 1]; return ccw([a(10, t), a(rim[0][0], t), ...rim.map((p) => a(...p)), a(e, f + 3.5), a(10, f + 3.5 - 0.187 * (e - 10))]); }); // the open courts between the wings
const TRACED = [...[GARDEN, PLAZA_ZONE, MEADOW, YARD.zone, BEND, ...STAIRS, ...SITES, ...SPORT_ZONES].map((r) => ({ ...zone(r), share: 0.5 })), ...ENDS.map((r) => ({ ...zone(r), share: 0.4 }))]; // areas with their own traced plan
const NET_ZONES = NETS.map(([o]) => zone(o));
// raised courts, from façade to façade: what the top view shows green there grows on their decks (courts.js), not on the ground below
const wall = (key, side) => WINGS[key].sides.find((q) => q.side === side).t;
const RAISED = TERRACES.filter((c) => c.end).map(({ of, to, end, upper }) => { const a = frame(of), b = frame(to), p = wall(of, 1), q = wall(to, -1); return { ...zone(ccw([a(upper[0], p), a(end[1], p), b(end[2] ?? end[1], q), b(upper[0], q)])), share: 0.7 }; });

// podiums of the wings: a classified lawn that lies under one, but for a strip the plan of the yards draws anyway, is left out
const PODIUMS = Object.keys(WINGS).map((k) => { const p = frame(k), [a, b] = [1, -1].map((side) => WINGS[k].sides.find((q) => q.side === side)), s0 = Math.min(a.s[0], b.s[0]), s1 = Math.max(a.s[1], b.s[1]); return zone(ccw([p(s0, b.edge), p(s1, b.edge), p(s1, a.edge), p(s0, a.edge)])); });

function lawns(C, M) {
  const traced = (r) => covered(r, TRACED), yards = YARD_ZONES.map(zone), pave = (r) => r.filter(([x, y]) => onYard(x, y) || onBed(x, y)).length > r.length * 0.3;
  for (const [hex, o, ...hs] of LANDSCAPE.lawns) {
    const raw = ccw(decodeRing(o));
    if (traced(raw) || covered(raw, yards) || raw.filter(([x, y]) => onBed(x, y)).length > raw.length * 0.15) continue;
    if (covered(raw, RAISED)) { C.addGrass(raw); continue; }
    if (covered(raw, PODIUMS)) { const out = raw.filter(([x, y]) => !PODIUMS.some((z) => pointInRing(x, y, z.ring))); if (out.length < raw.length * 0.15 || out.filter(([x, y]) => onBed(x, y)).length > out.length * 0.3) continue; }
    // small gaps in the classified lawns are dry patches, not paving
    const area = ringArea(raw), ring = smooth(raw), holes = hs.map(decodeRing).filter((h) => Math.abs(ringArea(h)) > (area > 700 ? 140 : 30)).map((h) => cw(smooth(h)));
    M.use(LAYER.GRASS, grass(hex)).cap(ring, holes, H.lawn);
    C.addGrass(ring, holes);
    M.use(LAYER.CONCRETE, '#c9c7c0');
    const k = [[0.14, H.base], [0.14, H.kerb], [0, H.kerb], [0, H.lawn - 0.01]];
    M.sweep(ring, k, { closed: true });
    for (const h of holes) M.sweep(h, k, { closed: true });
  }
  for (const [hex, o] of LANDSCAPE.low) {
    const raw = ccw(decodeRing(o));
    if (traced(raw) || covered(raw, yards)) continue;
    const ring = smooth(raw);
    M.use(LAYER.GRASS, measured(hex, { sat: 1.1, light: 1.1, max: 0.34 })).cap(ring, [], H.lawn + 0.012); C.addGrass(ring);
  }
  for (const [hex, o] of LANDSCAPE.shrubs) {
    const ring = tidyRing(ccw(decodeRing(o)), 0.35), t = measured(hex, { sat: 1.2, light: 1.14, max: 0.35 });
    if (ring.length < 4 || traced(ring) || pave(ring) || covered(ring, NET_ZONES, 0.4) || ring.some((p) => C.groundAt(p[0], p[1]) < -0.1)) continue;
    const hh = 0.5 + ((Math.abs(o[0]) * 7 + Math.abs(o[1]) * 13) % 10) * 0.045;
    if (Math.abs(ringArea(ring)) / lineLength([...ring, ring[0]]) > 1.05) { thicket(C, M, ring, t, hh + 0.15); continue; }
    const inner = offsetRing(ring, -0.28, 1.6);
    M.use(LAYER.SHRUB, t).sweep(ring, [[0, 0], [0.06, hh * 0.55], [-0.28, hh]], { closed: true, smooth: true });
    M.cap(inner, [], hh);
  }
}

/** Broad patch of shrubs: grown together to a bumpy mass that thins out towards its edge, a few bushes standing out. */
function thicket(C, M, ring, tint, h) {
  const r = spline(ring, { closed: true, step: 1.1, straight: 99 }), edge = edgeDistance([r], 1.5), t = new THREE.Color(tint), tone = (k, l) => `#${t.clone().lerp(new THREE.Color(k), l).getHexString()}`;
  M.use(LAYER.SHRUB, tint).terrain(r, 1.15, (x, y) => 0.02 + h * Math.sqrt(edge(x, y) / 1.5) * (0.3 + 1.35 * fbm(x / 2.3, y / 2.3, 2)), { tones: [tone('#26331d', 0.55), tint, tone('#8a9a4e', 0.4)], tint: (x, y) => 1.7 * fbm(x / 3.1 + 7, y / 3.1, 3) - 0.35 });
  for (const [x, y] of scatter(r, 1.9, () => M.rand(), { gap: 0.75, margin: 0.25 })) C.tufts.push([x, y, h * 0.3, 0.42 + 0.6 * M.rand() ** 1.4, M.rand() < 0.2 ? 0 : 2, false, 0, t]);
}

/** Forecourts and smaller paths outside the paved zones. */
function paving(C, M) {
  const zones = [...SPORT_ZONES, ...YARD_ZONES, ...C.bare, ...PARK.zones, BEND, FAR_BANK.zone].map(zone);
  for (const [o, ...hs] of LANDSCAPE.paving) {
    const raw = ccw(decodeRing(o));
    if (covered(raw, zones, 0.6)) continue;
    const ring = smooth(raw), holes = hs.map(decodeRing).filter((h) => Math.abs(ringArea(h)) > 40).map((h) => cw(smooth(h)));
    // on the building sites it is a rough concrete or gravel patch, elsewhere laid slabs
    const c = centre(ring), rough = Math.abs(ringArea(ring)) < 4000 && C.bare.some((q) => pointInRing(c[0], c[1], q) || distToRing(c[0], c[1], q) < 26);
    M.use(rough ? LAYER.GRAVEL : LAYER.SLABS, rough ? '#a29c93' : GROUND.paving).cap(ring, holes, H.plaza + 0.004, { ang: -0.52 });
    C.paved.push({ ring, holes });
  }
}

/** Yard between the activity centre and E1: planted islands with kerbs, a winding path, dark drainage joints. */
function yard(C, M) {
  for (const [w, line] of YARD.paths) { M.use(LAYER.SLABS, '#c6c4bf'); ribbon(M, spline(line, { step: 1.2 }), w, H.path + 0.003); }
  for (const [w, line] of YARD.joints) { M.use(LAYER.STONE, '#5d5b58'); ribbon(M, line, w, H.path + 0.006); }
  for (const [kind, o] of YARD.beds) {
    const r = spline(ccw(o), { closed: true, step: 1.2, straight: 9 }), dark = kind === 'dark';
    if (kind === 'dry') M.use(LAYER.MEADOW, GROUND.grass[1]).terrain(r, 2, () => H.lawn, { tones: ['#a39b78', '#8f8d62', '#77804c', '#667645'], tint: (x, y) => 1.3 * fbm(x / 7, y / 7, 3) - 0.15 });
    else M.use(LAYER.GRASS, dark ? '#46532f' : GROUND.lush).cap(r, [], H.lawn);
    C.addGrass(r, []);
    M.use(LAYER.CONCRETE, '#c9c7c0').sweep(r, [[0.12, H.base], [0.12, H.kerb], [0, H.kerb], [0, H.lawn - 0.01]], { closed: true });
    for (const [x, y] of scatter(r, dark ? 2.6 : kind === 'dry' ? 9 : 5, () => M.rand(), { gap: 0.9, margin: 0.5 })) C.tufts.push([x, y, H.lawn - 0.04, 0.45 + 0.5 * M.rand(), M.rand() < 0.35 ? 3 : 0]);
  }
  for (const [x, y, r] of YARD.pits) { const o = spline([0, 1, 2, 3, 4, 5, 6].map((i) => { const a = (i / 7) * Math.PI * 2, k = r * (0.85 + 0.3 * M.rand()); return [x + Math.cos(a) * k, y + Math.sin(a) * k]; }), { closed: true, step: 0.7 }); M.use(LAYER.GRASS, GROUND.turf).cap(o, [], 0.03); C.addGrass(o, []); }
}

/** Yellow grid of a fire-access area inside a rectangle given by its corners. */
export function hatching(M, rect, tint = '#e2b768', step = 1.5) {
  const o = obb(rect), hl = o.hl, hw = o.hw, w = 0.12; // half the width of a line: the paint covers nearly half of the ground in the capture
  M.use(LAYER.MARK, tint).at(o.cx, o.cy, o.ux, o.uy, 0);
  const bar = (s0, t0, s1, t1) => {
    const l = Math.hypot(s1 - s0, t1 - t0), nx = ((t1 - t0) / l) * w, ny = (-(s1 - s0) / l) * w;
    M.quad([s0 + nx, H.mark, t0 + ny], [s0 - nx, H.mark, t0 - ny], [s1 - nx, H.mark, t1 - ny], [s1 + nx, H.mark, t1 + ny]);
  };
  bar(-hl, -hw, hl, -hw); bar(hl, -hw, hl, hw); bar(hl, hw, -hl, hw); bar(-hl, hw, -hl, -hw);
  for (let k = -hl - 2 * hw; k < hl; k += step) for (const sgn of [1, -1]) {
    let a = k, b = k + 2 * hw, ta = -hw, tb = hw;
    if (a < -hl) { ta += -hl - a; a = -hl; }
    if (b > hl) { tb -= b - hl; b = hl; }
    if (b - a > 0.3) bar(a, ta * sgn, b, tb * sgn);
  }
}

const PLANNED = new Set([70, 63, 65, 21, 30, 31, 166, 172, 36, 56, 59, 73, 94, 102, 103, 104, 108, 109, 128, 129, 167, 192, 193, 47, 51, 52, 53, 55, 72, 96, 105, 106, 156]); // their markings are traced: data/boulevard-plan.js, data/east-plan.js
const UNTRACED = { 100: (x) => x < -158 }; // of this road only the western end is not in a plan
const PAINTED = { 22: (y) => y > -132.5 || y < -164, 160: (y) => y > -134.5 }; // 盛学路: its lines stop at the crossing before the junction
function roads(C, M) {
  const lines = LANDSCAPE.lines.map(([i, w, l]) => ({ i, w, line: decodeRing(l), r: C.GEO.roads[i] }));
  C.roadLines = lines;
  C.mouths = [...avenueMouths(C), drive()]; // needed before the kerbs are drawn
  const dips = [...C.mouths, ...avenueDips(C), ...[STREET.clear, ...OPEN, ...BAYS.map(({ line, d }) => [...shiftLine(line, 0.5), ...shiftLine(line, d + 1).reverse()])].map((r) => ({ ring: r, b: bbox(r) })), ...crossingDips().map((r) => ({ ring: r, b: bbox(r), low: true }))]; // no kerb there
  /** Runs of an outline along which the kerb stands (k 0) or lies flush with the road, at a crossing (k 2). Only edges near a dip are looked at closely: the public roads have an outline of many kilometres. */
  const kerbs = (r) => {
    const pts = [], runs = [];
    let run = null;
    r.forEach((a, i) => {
      const b = r[(i + 1) % r.length], near = dips.filter((m) => Math.min(a[0], b[0]) < m.b.maxX && Math.max(a[0], b[0]) > m.b.minX && Math.min(a[1], b[1]) < m.b.maxY && Math.max(a[1], b[1]) > m.b.minY), n = near.length ? Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4) || 1 : 1;
      for (let j = 0; j < n; j++) { const x = a[0] + ((b[0] - a[0]) * j) / n, y = a[1] + ((b[1] - a[1]) * j) / n; const hit = near.filter((m) => pointInRing(x, y, m.ring)); pts.push([x, y, !hit.length ? 0 : hit.every((m) => m.low) ? 2 : 1]); }
    });
    const first = pts.findIndex((p) => p[2]);
    if (first < 0) return null;
    for (let i = 0; i <= pts.length; i++) {
      const [x, y, k] = pts[(first + i) % pts.length];
      if (run?.k !== k) { if (run?.k === 2) run.l.push([x, y]); runs.push(run = { k, l: run && k === 2 ? run.l.slice(-1) : [] }); }
      run.l.push([x, y]);
    }
    return runs.filter((q) => q.k !== 1 && q.l.length > 1);
  };
  const outline = (ring, holes, tint, kerb, traced = true) => {
    if (traced) M.use(LAYER.ASPHALT, tint).tiles(ring, holes, H.road, 3, asphalt(tint), true); else M.use(LAYER.ASPHALT, tint).cap(ring, holes, H.road);
    M.use(LAYER.CONCRETE, kerb);
    const edge = [[0.16, H.base], [0.16, H.kerb], [0, H.kerb], [0, H.road - 0.01]], flush = edge.map(([t, h]) => [t, Math.min(h, H.road + 0.006)]);
    for (const r of [ring, ...holes]) { const runs = kerbs(r); if (runs) for (const q of runs) M.sweep(q.l, q.k ? flush : edge, { caps: true, tol: 0.008 }); else M.sweep(r, edge, { closed: true, tol: 0.008 }); }
  };
  for (const [list, tint, kerb] of [[LANDSCAPE.roads, GROUND.asphalt, '#dcdad5'], [LANDSCAPE.city, GROUND.street, '#c6c4bd']]) for (const [o, ...hs] of list) { const own = list === LANDSCAPE.roads, bent = own ? rounded : (r) => r; outline(ccw(bent(decodeRing(o))), hs.map((h) => cw(bent(decodeRing(h)))), tint, kerb, own); }
  for (const [tint, r, ...hs] of ROADS) { outline(ccw(r), hs.map((h) => cw(h)), tint, '#dcdad5'); C.paved.push({ ring: r, holes: hs }); }
  C.onCity = bands(LANDSCAPE.city.flat().map(decodeRing));
  C.onRoad = bands([...ROADS.flatMap(([, ...r]) => r), ...LANDSCAPE.roads.flat().map(decodeRing)]);

  // lane markings along the centre lines, interrupted at junctions
  const grid = new SpatialGrid(30);
  for (const L of lines) for (let k = 1; k < L.line.length; k++) {
    const [ax, ay] = L.line[k - 1], [bx, by] = L.line[k];
    grid.insertBox(Math.min(ax, bx) - 12, Math.min(ay, by) - 12, Math.max(ax, bx) + 12, Math.max(ay, by) + 12, { L, ax, ay, bx, by });
  }
  const nearOther = (x, y, L, pad, twin = false) => {
    for (const s of grid.query(x, y)) {
      if (s.L === L || (twin && s.L.r.name && s.L.r.name === L?.r.name)) continue;
      const dx = s.bx - s.ax, dy = s.by - s.ay, t = Math.min(1, Math.max(0, ((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy || 1)));
      if (Math.hypot(x - s.ax - dx * t, y - s.ay - dy * t) < s.L.w / 2 + pad) return s.L;
    }
    return null;
  };
  C.nearRoad = (x, y, pad, except = null) => nearOther(x, y, except, pad) || (!except && C.onRoad(x, y));
  const zebra = (p, w) => {
    M.use(LAYER.MARK, '#e6e6e0').at(p[0], p[1], p[2], p[3], 0);
    for (let t = -w / 2 + 0.5; t < w / 2 - 0.3; t += 0.95) M.quad([-1.7, H.mark, t + 0.45], [1.7, H.mark, t + 0.45], [1.7, H.mark, t], [-1.7, H.mark, t]);
  };
  for (const L of lines) {
    const { w, line, r } = L;
    if (w < 7.5 || r.hw === 'footway' || isAvenue(L) || L.i === 35 || L.i === 54 || L.i === 68 || PLANNED.has(L.i)) continue; // the granite streets carry no paint
    const oneway = r.oneway === 'yes', pts = walkLine(line, 1, 0.5);
    const free = pts.map((p) => !nearOther(p[0], p[1], L, 2.5, true) && Math.hypot(p[0] - PLAZA.x, p[1] - PLAZA.y) > 45 && (UNTRACED[L.i]?.(p[0]) ?? true) && (PAINTED[L.i]?.(p[1]) ?? true));
    // edge lines and centre line; what is painted without a break is one piece
    const own = (p, d) => r.inCampus || !C.onRoad(p[0] + p[3] * d, p[1] - p[2] * d); // the traced roads have their own paint
    const stripe = (d, wide, tint, on = () => true) => {
      const at = (p, e) => [p[0] + p[3] * d + p[2] * e, p[1] - p[2] * d + p[3] * e]; let run = [], end = null; M.use(LAYER.MARK, tint);
      for (let k = 0; k <= pts.length; k++) {
        const p = pts[k];
        if (p && free[k] && on(k) && own(p, d)) { run.push(at(p, run.length ? 0 : -0.51)); end = p; } else if (run.length) { run.push(at(end, 0.51)); ribbon(M, run, wide, H.mark); run = []; }
      }
    };
    if (w >= 8) stripe(0, 0.13, oneway || (w < 10 && !r.inCampus) ? '#e4e4de' : '#d8b45c', (k) => k % 6 < 2);
    for (const s of [-1, 1]) stripe(s * (w / 2 - 0.35), 0.11, '#dadad4');
    // a crossing where a wide road meets another one
    if (r.inCampus && w >= 8.5) {
      let last = -1e9;
      for (let k = 1; k < pts.length; k++) if (free[k] !== free[k - 1]) {
        const q = pts[Math.min(pts.length - 1, Math.max(0, free[k] ? k + 2 : k - 3))];
        if (Math.abs(q[4] - last) > 9 && free[pts.indexOf(q)]) {
          last = q[4];
          if (RING.has(r.name) && C.mouths.some((m) => Math.hypot(m.c[0] - q[0], m.c[1] - q[1]) < 42)) continue; // measured there
          zebra(q, w - 0.8);
          for (const far of [15, 27]) { const m = pts.indexOf(q) + (free[k] ? far : -far), d = pts[m]; if (d && free[m]) for (const s of [-1, 1]) diamond(M, [d[0] + d[3] * s * w / 4, d[1] - d[2] * s * w / 4, d[2], d[3]], H.mark); }
        }
      }
    }
  }
}

/** Light concrete carriageways round the sports ground and the residences: slabs with joints, a yellow centre line. */
const PALE = new Set([130]); // the others: yards.js
function concreteRoads(C, M) {
  for (const L of C.roadLines) {
    if (!PALE.has(L.i)) continue;
    const line = spline(L.line, { step: 4, straight: 1e9 }), joins = (p) => C.roadLines.some((q) => isAvenue(q) && C.nearRoad(p[0], p[1], 7.5, L) === q);
    while (line.length > 3 && joins(line[0])) line.shift(); // the asphalt of the ring road reaches round the corner
    while (line.length > 3 && joins(line[line.length - 1])) line.pop();
    M.use(LAYER.POUR, '#b9b8b2'); for (const r of PALE_LANE) M.cap(ccw(r), [], H.road + 0.008);
    M.use(LAYER.MARK, '#8f8e89');
    for (const p of walkLine(line, 5, 2)) if (!C.nearRoad(p[0], p[1], 0.5, L)) M.at(p[0], p[1], p[2], p[3], 0).quad([-0.02, H.mark - 0.012, L.w / 2], [0.02, H.mark - 0.012, L.w / 2], [0.02, H.mark - 0.012, -L.w / 2], [-0.02, H.mark - 0.012, -L.w / 2]);
    M.use(LAYER.MARK, '#d9b04c');
    if (L.w > 5) for (const p of walkLine(line, 6, 2)) if (!C.nearRoad(p[0], p[1], 2, L)) M.at(p[0], p[1], p[2], p[3], 0).quad([-1.1, H.mark, 0.07], [1.1, H.mark, 0.07], [1.1, H.mark, -0.07], [-1.1, H.mark, -0.07]);
  }
}

/** Markings of the public roads outside the capture, from the mapped centre lines. */
function publicMarkings(C, M) {
  const seen = C.roadLines.map((L) => L.i), near = new SpatialGrid(40), half = (r) => (r.hw === 'motorway' ? 9.5 : /tertiary$/.test(r.hw) ? 7 : 5.5);
  const list = C.GEO.roads.map((r, i) => ({ r, i })).filter(({ r, i }) => !seen.includes(i) && !r.inCampus && /^(motorway|trunk|primary|secondary|tertiary)$/.test(r.hw));
  for (const q of list) for (let i = 1; i < q.r.line.length; i++) { const [ax, ay] = q.r.line[i - 1], [bx, by] = q.r.line[i]; near.insertBox(Math.min(ax, bx) - 12, Math.min(ay, by) - 12, Math.max(ax, bx) + 12, Math.max(ay, by) + 12, { q, ax, ay, bx, by }); }
  M.use(LAYER.POWDER, '#dcdcd6');
  for (const q of list) {
    const w = half(q.r), n = Math.max(2, Math.round((2 * w) / 3.6)), pts = walkLine(spline(q.r.line, { step: 12, straight: 1e9 }), 9, 4);
    for (const p of pts) {
      if (Math.hypot(p[0] - 120, p[1] + 60) > 1700 || near.query(p[0], p[1]).some((s) => s.q !== q && distToSegment(p[0], p[1], s.ax, s.ay, s.bx, s.by) < w + 3 && s.q.r.name !== q.r.name) || C.nearRoad(p[0], p[1], 5)) continue;
      const F = M.at(p[0], p[1], p[2], p[3], 0);
      for (let k = 1; k < n; k++) { const t = -w + (2 * w * k) / n; F.quad([-1.6, H.mark, t + 0.08], [1.6, H.mark, t + 0.08], [1.6, H.mark, t - 0.08], [-1.6, H.mark, t - 0.08]); }
      for (const t of [-w + 0.5, w - 0.5]) F.quad([-4.5, H.mark, t + 0.07], [4.5, H.mark, t + 0.07], [4.5, H.mark, t - 0.07], [-4.5, H.mark, t - 0.07]);
    }
  }
}

// streets with a planted verge, a pale green cycle lane and a pavement on both sides (widths measured on 内二路 and 内五路)
const RING = new Set(['内一路', '内二路', '内四路', '内五路', '内六路', '内七路']), VERGE = 1.7, LANE = 2.4, WALK = 2.1;
const LANE_TONE = '#a5c0b8', WALK_TONE = '#c3beb5';

/** Stretches of a line on which `test` gives the same answer: [{ k, line }]. */
export function stretches(line, test, step = 1.5) {
  const pts = walkLine(line, step), out = [], end = line[line.length - 1], q = pts[pts.length - 1];
  if (Math.hypot(end[0] - q[0], end[1] - q[1]) > 0.01) pts.push([end[0], end[1], q[2], q[3]]);
  for (const p of pts) {
    const k = test(p), last = out[out.length - 1];
    if (last?.k === k) last.line.push([p[0], p[1]]); else { if (last) last.line.push([p[0], p[1]]); out.push({ k, line: [[p[0], p[1]]] }); }
  }
  return out.filter((q) => q.line.length > 1);
}

function streets(C, M) {
  let k = 0;
  for (const L of C.roadLines) {
    if (!RING.has(L.r.name) || (PLANNED.has(L.i) && !isAvenue(L))) continue;
    const z = 0.0012 * (k++ % 9), e = L.w / 2 + 0.16, line = UNTRACED[L.i] ? L.line.filter(([x]) => UNTRACED[L.i](x)) : L.line;
    if (isAvenue(L)) { avenue(C, M, L, H, z); continue; }
    for (const s of [-1, 1]) for (const { k: open, line: part } of stretches(line, (p) => pointInRing(p[0] + p[3] * s * (e + 6.5), p[1] - p[2] * s * (e + 6.5), CORE))) {
      const side = (a, b) => shiftLine(part, s * (e + (a + b) / 2));
      if (open) { // towards the academic area: cycle lane at the kerb, wide pavement, drainage slot
        M.use(LAYER.PAVERS, GROUND.walk); ribbon(M, side(0, 6.4), 6.4, H.path - 0.014 + z);
        M.use(LAYER.RUBBER, LANE_TONE); ribbon(M, side(0.06, 2.3), 2.24, H.path + z);
        M.use(LAYER.MARK, '#e9e9e4'); ribbon(M, side(2.3, 2.3), 0.1, H.path + z + 0.006);
        M.use(LAYER.PLAIN, '#55595a'); ribbon(M, side(6.55, 6.55), 0.28, H.path + z);
        M.use(LAYER.STONE, '#c4c3bd'); ribbon(M, side(6.8, 6.8), 0.22, H.path + z);
        C.strip(side(0, 6.8), 6.8);
        continue;
      }
      M.use(LAYER.PAVERS, WALK_TONE); ribbon(M, side(0, VERGE + LANE + WALK), VERGE + LANE + WALK, H.path - 0.014 + z);
      M.use(LAYER.STONE, '#cfcdc6').sweep(shiftLine(part, s * (e + VERGE + LANE + WALK + 0.08)), [[0.09, H.base], [0.09, H.path + 0.03], [-0.09, H.path + 0.03], [-0.09, H.base]], { smooth: true });
      M.use(LAYER.RUBBER, LANE_TONE); ribbon(M, side(VERGE, VERGE + LANE), LANE, H.path + z);
      M.use(LAYER.MARK, '#e9e9e4');
      for (const d of [VERGE + 0.05, VERGE + LANE - 0.05]) ribbon(M, side(d, d), 0.08, H.path + z + 0.006);
      C.strip(side(VERGE, VERGE + LANE + WALK), LANE + WALK);
      // verge: soil bed with a low hedge, open every twenty metres and near junctions
      const pts = walkLine(side(0.12, VERGE - 0.12), 1.5, 1), ok = pts.map((p, i) => i % 15 < 13 && !C.nearRoad(p[0], p[1], 7, L) && C.groundAt(p[0], p[1]) > -0.05);
      for (let i = 0; i < pts.length; i++) {
        if (!ok[i]) continue;
        let j = i; while (j + 1 < pts.length && ok[j + 1]) j++;
        const run = pts.slice(i, j + 1).map((p) => [p[0], p[1]]), w = (VERGE - 0.3) / 2;
        i = j;
        if (run.length < 3) continue;
        M.use(LAYER.STONE, '#c9c7c0').sweep(run, [[w, -0.03], [w, H.kerb], [w - 0.1, H.kerb], [w - 0.1, 0.05]], { caps: true }).sweep(run, [[-w + 0.1, 0.05], [-w + 0.1, H.kerb], [-w, H.kerb], [-w, -0.03]], { caps: true });
        M.use(LAYER.GRASS, GROUND.lawn); ribbon(M, run, 2 * w - 0.16, 0.07);
        const inner = run.slice(0, run.length - (run.length % 8 === 7 ? 2 : 1));
        if (hash(run[0][0], run[0][1]) < 0.72 && inner.length > 2) M.use(LAYER.SHRUB, hash(run[0][1], run[0][0]) < 0.3 ? '#7a7a3c' : '#4f6e33').sweep(inner, [[w - 0.32, 0.05], [w - 0.26, 0.42], [w - 0.42, 0.56], [-w + 0.42, 0.56], [-w + 0.26, 0.42], [-w + 0.32, 0.05]], { smooth: true, caps: true });
      }
    }
  }
}
const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

// the mouth of the garage drive: its surface is one of the traced areas, only the kerbs are drawn here
const drive = () => { const r = ccw(DRIVE.ring); return { ring: r, b: bbox(r), c: centre(r), sides: DRIVE.sides, laid: true }; };

/** Drives that join the ring roads, with rounded kerbs and crossings; forecourts of the wings: lawns with stepping slabs, bollards. */
function forecourts(C, M) {
  for (const m of C.mouths) {
    if (!m.laid) M.use(LAYER.ASPHALT, GROUND.asphalt).tiles(ccw(m.ring), [], H.road + 0.006, 3, asphalt(GROUND.asphalt), true);
    M.use(LAYER.CONCRETE, '#d2d0c9');
    m.sides.forEach((l) => M.sweep(l, [[0.08, H.base], [0.08, H.kerb], [-0.08, H.kerb], [-0.08, H.base]], { caps: true, smooth: true }));
    // the cycle lane of the ring road runs on across the drive, unless there is a crossing
    if (!m.bars && !m.laid) for (const { line, w, h, tone } of C.laneLines || []) {
      let on = [];
      const paint = () => {
        if (on.length > 1) {
          M.use(LAYER.RUBBER, tone); ribbon(M, on, w, H.road + 0.012 + h);
          M.use(LAYER.MARK, '#dfe3dd'); for (const d of [-1, 1]) ribbon(M, shiftLine(on, d * (w / 2 - 0.02)), 0.09, H.road + 0.017 + h);
        }
        on = [];
      };
      for (const p of line) if (p[0] > m.b.minX - 2 && p[0] < m.b.maxX + 2 && p[1] > m.b.minY - 2 && p[1] < m.b.maxY + 2 && pointInRing(p[0], p[1], m.ring)) on.push(p); else paint();
      paint();
    }
    M.use(LAYER.MARK, '#e6e6e0');
    for (const [p, q] of m.bars || []) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2; M.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (q[0] - p[0]) / l / 2, (q[1] - p[1]) / l / 2, 0).quad([-l, H.mark, 0.24], [l, H.mark, 0.24], [l, H.mark, -0.24], [-l, H.mark, -0.24]); }
    C.strip([m.ring[0], m.c], 8);
  }
  for (const [key, f] of Object.entries(FORECOURTS)) {
    const pt = frame(key), u = [pt(1, 0)[0] - pt(0, 0)[0], pt(1, 0)[1] - pt(0, 0)[1]];
    for (const r of f.lawns || []) {
      const ring = quad4(pt, r);
      M.use(LAYER.GRASS, GROUND.lawn).cap(ring, [], H.lawn); C.addGrass(ring, []);
      M.use(LAYER.CONCRETE, '#c9c7c0').sweep(ring, [[0.12, H.base], [0.12, H.kerb], [0, H.kerb], [0, H.lawn - 0.01]], { closed: true });
    }
    for (const [s0, s1, t0, t1] of f.low || []) thicket(C, M, quad4(pt, [s0 + 0.42, s1 - 0.42, t0 + 0.42, t1 - 0.42]), '#3f5529', 0.55); // low dark shrubs instead of grass
    for (const [tint, h, r] of f.masses || []) thicket(C, M, ccw(r.map((q) => pt(...q))), tint, h);
    for (const [tint, h, s, t, r] of f.domes || []) { const [x, y] = pt(s, t), c = new THREE.Color(tint); C.tufts.push([x, y, 0.05, r * 1.05, 2, false, h, c]); for (let i = 0; i < 5; i++) C.tufts.push([x + r * 0.62 * Math.cos(i * 1.257 + s), y + r * 0.62 * Math.sin(i * 1.257 + s), 0.05, r * 0.5, 2, false, h * 0.45, c]); } // one large bush, smaller ones close its foot
    if (f.stele) { const [x, y] = pt(...f.stele), F = M.use(LAYER.STONE, '#dcdad3').at(x, y, u[0], u[1], 0); F.box(-0.6, 0.6, H.lawn - 0.02, H.kerb + 0.04, -0.75, 0.75, BOTTOM).use(LAYER.POWDER, '#eceeee').box(-0.08, 0.08, H.kerb + 0.04, 1.85, -0.21, 0.21, BOTTOM); }
    for (const [s0, s1, t0, t1] of f.slats || []) { const c = pt(0, 0), F = M.use(LAYER.CONCRETE, '#cfcdc7').at(c[0], c[1], u[0], u[1], 0); for (let t = t0 + 0.1; t < t1 - 0.2; t += 0.5) F.box(s0, s1, H.lawn - 0.02, H.kerb + 0.01, t, t + 0.3, BOTTOM); }
    for (const [s, t0, t1, d] of f.bollards || []) for (let t = t0; t <= t1 + 0.01; t += d) { const [x, y] = pt(s, t); M.use(LAYER.POWDER, '#3d4347').cyl(x, y, 0, 0.72, 0.1, 0.1, 9).use(LAYER.POWDER, '#c8cdcf').cyl(x, y, 0.56, 0.63, 0.104, 0.104, 9, { top: false }); }
  }
}

/** White lines of parking bays that lie to the right of a kerb line. */
function bays(M, line, d, w, tint = '#e8e8e2', both = d < 3) {
  M.use(LAYER.MARK, tint);
  for (const p of walkLine(line, w, 0.1)) M.at(p[0], p[1], p[2], p[3], 0).quad([-0.05, H.mark, d], [0.05, H.mark, d], [0.05, H.mark, 0.1], [-0.05, H.mark, 0.1]);
  ribbon(M, line, 0.1, H.mark - 0.004);
  if (both) ribbon(M, shiftLine(line, d), 0.1, H.mark - 0.004);
}

// paved court of the academic area (inside the ring roads), traced from the measured plan
const CORE = [[-100, 224], [-150, 156], [-206, 62], [-238, 0], [-274, -86], [-132, -166], [99, -198], [152, -130], [203, -42], [216, 28], [180, 38.6], [105, 63], [116.6, 101.8], [60, 122.2], [12.4, 151], [7.6, 151.6], [-8, 133.2], [-19.4, 133.2], [-27.4, 149.6], [-30.4, 159.8], [-52, 184], [-90, 218]];
const HATCH = [ // fire-access areas beside the wings and residences that the colour classification missed
  [[-206, -14], [-113, -45], [-116, -53], [-209, -22]], [[2.2, -110.5], [17.8, -127], [10.3, -134.1], [-5.2, -117.6]],
  [[379.3, 161.2], [386.6, 157.1], [376.6, 139.5], [368, 144.4]],
];

const FINE = [[-640, -1040], [1010, -1040], [1010, 740], [-640, 740]]; // grass net with the river beds cut out of it

// round the open ramps of the staff houses and the stair of the garage outside the paved court the land is drawn with a finer net
const pit = (hole, m) => { const b = bbox(hole); return { hole, patch: [[b.minX - m, b.minY - m], [b.maxX + m, b.minY - m], [b.maxX + m, b.maxY + m], [b.minX - m, b.maxY + m]] }; }, inCore = (r) => pointInRing(...r[0], CORE);
const PITS = [...RAMPS.map((r) => pit(rampHole(r), 14)), ...STAIR_HOLES.filter((r) => !inCore(r)).map((r) => pit(r, 17))];

/** The meadow is not mown: no kerb, long grass, shrubs, and places where spoil was heaped or the grass has died. */
function meadow(C, M) {
  const r = spline(ccw(MEADOW), { closed: true, step: 3, straight: 12 }), pal = GROUND.meadow.map(encodeColor), mix = (a, b, w) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * w);
  const bare = MEADOW_BARE.map(([kind, tint, reach, ring]) => ({ earth: kind === 'earth', reach, ring, b: bbox(ring), d: edgeDistance([ring], 5), c: encodeColor(tint), dark: encodeColor(new THREE.Color(tint).multiplyScalar(0.6)) }));
  const patch = (x, y) => { // the last patch that covers the place
    const torn = 2.4 * (fbm(x / 2.6, y / 2.6, 3) - 0.5) + 1.6 * (fbm(x / 0.9 + 7, y / 0.9, 2) - 0.5); let hit = null;
    for (const q of bare) if (x > q.b.minX - 3 && x < q.b.maxX + 3 && y > q.b.minY - 3 && y < q.b.maxY + 3 && (pointInRing(x, y, q.ring) ? Math.min(q.earth ? 0.8 : 0.3, q.d(x, y) / 2.2) : q.d(x, y) / -2.2) + torn + q.reach > 0) hit = q;
    return hit;
  };
  M.use(LAYER.MEADOW, GROUND.meadow[1]).terrain(r, 0.95, (x, y) => 0.07 + 0.1 * fbm(x / 7, y / 7, 2), { paint: (x, y) => {
    const q = patch(x, y);
    if (q) return [...mix(q.c, q.dark, Math.max(0, Math.min(1, 2.2 * fbm(x / 1.9 + 4, y / 1.9, 2) - 0.8))), q.earth ? LAYER.SOIL : LAYER.GRASS];
    const f = Math.max(0, Math.min(0.999, 1.3 * fbm(x / 26 + 8, y / 26, 3) - 0.2)) * (pal.length - 1), i = Math.floor(f);
    return [...mix(pal[i], pal[i + 1], f - i), LAYER.MEADOW];
  } }).sweep(r, [[0.3, H.plaza], [0, 0.06]], { closed: true, smooth: true });
  C.addGrass(r, bare.filter((q) => q.earth && q.reach > -0.3).map((q) => q.ring));
  const weed = ['#6f8a42', '#58753a', '#7d8a4c'].map((c) => new THREE.Color(c)), leaf = [new THREE.Color('#5f8a3c'), new THREE.Color('#46602f')];
  for (const q of bare) if (q.earth) for (const [x, y] of scatter(q.ring, 2.4, () => M.rand(), { gap: 0.7 })) if (fbm(x / 4 + 9, y / 4, 2) > 0.45) C.tufts.push([x, y, 0.06, 0.16 + 0.26 * M.rand(), M.rand() < 0.5 ? 3 : 0, false, 0.16 + 0.24 * M.rand(), weed[Math.floor(M.rand() * 3)]]);
  for (const [x, y, q, dark] of MEADOW_SHRUBS) for (let i = 0, n = Math.round(q * q * 2) + 2; i < n; i++) { const d = q * 0.85 * Math.sqrt((i + 0.4) / n), a = i * 2.4 + x; C.tufts.push([x + d * Math.cos(a), y + d * Math.sin(a), 0.05, 0.5 + 0.3 * M.rand(), i % 3 ? 2 : 0, false, 0.45 + 0.4 * M.rand(), leaf[dark ? 1 : 0]]); }
}

// how green the grass is, 0 dry … 1 lush: the two unmown meadows are dry, the river banks lush (centre, radius, amount)
const SPOTS = [[232, -150, 70, -0.1], [170, -120, 50, -0.06], [-180, -72, 48, -0.3], [-150, -100, 40, -0.2], [330, 350, 60, 0.12], [570, -20, 45, 0.16], [440, -250, 40, 0.14], [-120, -260, 60, 0.08], [250, 300, 50, 0.1], [-79, 326, 13, -0.34]];
function greenness(C, x, y) {
  let t = 0.5 + 0.9 * (fbm(x / 47 + 11, y / 47, 3) - 0.5) + 0.4 * (fbm(x / 9, y / 9 + 5, 2) - 0.5);
  for (const [cx, cy, r, a] of SPOTS) t += a * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r));
  const d = C.shore(x, y);
  return d === null ? t : t + 0.2;
}

export function* buildGround(C) {
  const P = C.part('', 'ground'), M = P.M, R = riverGround(C);
  P.group = 'ground'; P.cast = false;
  grassTexture();
  // what is paved outside the two paved zones: outlines and strips along a line
  C.paved = [];
  const strips = new SpatialGrid(20), pavedAt = finder(C.paved);
  C.strip = (line, w) => { for (let i = 1; i < line.length; i++) { const [ax, ay] = line[i - 1], [bx, by] = line[i]; strips.insertBox(Math.min(ax, bx) - w, Math.min(ay, by) - w, Math.max(ax, bx) + w, Math.max(ay, by) + w, [ax, ay, bx, by, w / 2]); } };
  C.inPaving = (x, y) => strips.query(x, y).some((s) => distToSegment(x, y, s[0], s[1], s[2], s[3]) < s[4]) || pavedAt(x, y).some((p) => { const b = (p.b ||= bbox(p.ring)); return x > b.minX && x < b.maxX && y > b.minY && y < b.maxY && (p.test ||= bands([p.ring, ...p.holes]))(x, y); });
  C.inZone = (x, y) => pointInRing(x, y, CORE) || pointInRing(x, y, COURTS);

  const far = 9000;
  M.use(LAYER.MEADOW, GROUND.grassFar).cap([[-far, -far], [far, -far], [far, far], [-far, far]], [cw(FINE)], H.land); // seen only at a distance
  M.sweep(FINE, [[2, H.land], [0, H.base]], { closed: true });
  M.use(LAYER.MEADOW, GROUND.grass[2]).terrain(FINE, 10, (x, y) => (underRamp(x, y) ? -6.5 : H.base), { holes: [...R.list.map((r) => r.hole), bite(offsetRing(besideRamp(CORE), -7), offsetRing(PLAZA_HOLE, 1.5)), offsetRing(COURTS, -7), offsetRing(PLAZA_HOLE, 1.5), ...PITS.map((q) => offsetRing(q.patch, -7))], tones: GROUND.grass, tint: (x, y) => greenness(C, x, y) });
  for (const { hole, patch } of PITS) M.terrain(patch, 0.8, () => H.base + 0.003, { far: true, holes: [cw(hole)], tones: GROUND.grass, tint: (x, y) => greenness(C, x, y) });
  { // the bend of the river: bank and land in one, with the deck and its steps cut out
    const pal = GROUND.grass.map(encodeColor), low = encodeColor(GROUND.bank), mix = (a, b, w) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * w);
    const paint = (x, y) => { const f = Math.min(0.999, Math.max(0, greenness(C, x, y))) * (pal.length - 1), i = Math.floor(f), d = C.shore(x, y) ?? 9; return [...mix(low, mix(pal[i], pal[i + 1], f - i), Math.min(1, Math.max(0, (d - 5) / 2))), LAYER.MEADOW]; };
    for (const { bend } of R.list) if (bend) M.terrain(bend.outline, 0.6, (x, y) => Math.min(H.base + 0.003, C.landAt(x, y)), { holes: [cw(TERRACE)], paint });
  }
  const kinds = {
    farmland: [LAYER.GRASS, '#707d48'], park: [LAYER.GRASS, '#647840'], meadow: [LAYER.GRASS, '#737f4a'], forest: [LAYER.SHRUB, '#4d6135'], residential: [LAYER.PAVERS, '#a3a294'],
    construction: [LAYER.RUBBLE, GROUND.rubble[2]], school: [LAYER.PAVERS, '#aeb0a2'], commercial: [LAYER.PAVERS, '#b0ac9f'], retail: [LAYER.PAVERS, '#b0ac9f'], industrial: [LAYER.POUR, '#a3a29b'], kindergarten: [LAYER.PAVERS, '#b0ac94'],
  };
  for (const a of C.GEO.areas) {
    const k = kinds[a.kind];
    if (!k || a.inCampus) continue;
    if (a.kind === 'construction') {
      const ring = ccw(a.outer), top = (x, y) => -0.02 + 0.6 * Math.max(0, fbm(x / 19, y / 19, 3) - 0.4);
      M.use(LAYER.RUBBLE, k[1]).terrain(ring, 4, top, { paint: idleGround });
      continue;
    }
    M.use(k[0], k[1]).cap(ccw(a.outer), (a.holes || []).map(cw), H.area);
  }
  const channel = cw(channelRing());
  M.use(LAYER.STREWN, GROUND.court).cap(ccw(ADMIN_DOOR), [], H.plaza + 0.0095, { ang: -0.47 }); C.paved.push({ ring: ccw(ADMIN_DOOR), holes: [] }); // the court goes on along the administration building
  M.use(LAYER.STREWN, GROUND.court).cap(bite(CORE, PLAZA_HOLE), [channel, cw(RAMP_HOLE), ...STAIR_HOLES.filter(inCore).map(cw), cw(PASSAGE.pool)], H.plaza, { ang: -0.47 });
  M.use(LAYER.PAVERS, GROUND.paving).cap(COURTS, [cw(DESCENT_HOLE)], H.plaza, { ang: -0.52 });
  for (const part of [lawns, yard, meadow, worksGround, paving, roads, streets, forecourts, concreteRoads, yards, boulevard, publicMarkings]) { yield; part(C, M, H); }
  C.bays = []; // where cars may stand
  for (const b of BAYS) { bays(M, spline(b.line, { step: 3, straight: 99 }), b.d, b.w, '#e8e8e2', b.both); C.bays.push({ line: shiftLine(b.line, b.d / 2), w: b.d }); }
  { const own = YARD_ZONES.map(zone); for (const r of [...LANDSCAPE.hatching.map(([q]) => decodeRing(q)), ...HATCH]) if (!covered(r, own, 0.4)) hatching(M, r); }
  C.flush(P);
}
