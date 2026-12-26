// Street furniture: lamps, parked cars, gates, the carport beside the data centre, benches, bollards,
// flagpoles. Cars and lamps stand where the capture shows them (data/landscape.js, data/boulevard-plan.js, data/lamp-plan.js,
// data/street-plan.js); their models are generic. Outside the capture lamps follow the streets at the usual spacing; they are
// illustrative, as are barriers and benches.
import * as THREE from 'three';
import { LAYER, BACK, TOP, BOTTOM, LEFT, RIGHT, Face, along } from '../build/facade.js';
import { spline, fbm, scatter } from '../build/shape.js';
import { SpatialGrid, pointInRing, distToRing, distToSegment, ringArea } from '../geo-utils.js';
import { LANDSCAPE } from '../data/landscape.js';
import { PATHS, STARTS } from '../data/site-plan.js';
import { STREET, BARS, GARDEN, WELLS, CROSSES, POLE_T } from '../data/lamp-plan.js';
import { SCOOTERS as COURT_ROWS, RIDES, RACKS, YARD_GATE } from '../data/court-plan.js';
import { ccw } from './campus.js';
import { H, shiftLine, ribbon } from './ground.js';
import { entryGate } from './boulevard.js';
import { ROADS, BANDS, CARS, KERBSIDE, LAMPS as ROADSIDE, LAMPS_SIDE, COACH, run, onRoad } from '../data/boulevard-plan.js';
import { PARKED } from '../data/east-plan.js';
import { onPavement, onLane } from './yards.js';
import { isAvenue, avenueLamps } from './avenues.js';

const POLE = '#929b9f', LIGHT = '#ffe2b4', WARM = '#ffd3a0', PALE = '#cfd4d6', D2R = Math.PI / 180;
const hash = (a, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

export function buildProps(C) {
  const P = C.part('', 'props');
  lamps(C, P); cars(C); gates(C); carport(C); furniture(C, P);
  for (const [key, [x, y, a, b]] of Object.entries(STARTS)) { // look a little up, the more so the closer the building
    const top = C.bounds.get(key)?.max.y ?? C.anchors.get(key)?.h ?? 10, d = Math.hypot(a - x, b - y);
    C.walkSpawns.set(key, { x, y, yaw: Math.atan2(a - x, b - y), pitch: Math.min(0.3, Math.max(-0.04, Math.atan2(top * 0.4 - 1.7, d))) });
  }
}

// ------------------------------------------------------------------ lamps
/**
 * Column with an arm over the road. a: direction the arm points to, h: top of the head, reach: from the column to the middle of the head;
 * low: height of a second head over the lane behind the column. bar: the slim luminaire of the public roads instead of a disc, reach is then its tip.
 * cross: four arms at right angles.
 */
function streetLamp(M, x, y, a, h, { low = 0, reach = 2, tint = POLE, bar = false, cross = false } = {}) {
  M.use(LAYER.POWDER, tint).cyl(x, y, 0, 0.5, 0.15, 0.13, 8).cyl(x, y, 0.5, h - 0.17, 0.085, 0.05, 8, { top: false });
  const ca = Math.cos(a), sa = Math.sin(a), heads = [[ca, sa, h, reach]]; if (low) heads.push([-ca, -sa, low, 1.65]); if (cross) heads.push([-sa, ca, h, reach], [-ca, -sa, h, reach], [sa, -ca, h, reach]);
  for (const [c, d, top, r] of heads) {
    const F = M.at(x, y, c, d, 0), z = top - 0.17, e = bar ? r - 1.25 : r - 0.2;
    F.use(LAYER.POWDER, tint).quad([0, z - 0.12, 0.035], [e, z + 0.1, 0.03], [e, z + 0.17, 0.03], [0, z - 0.03, 0.035]).quad([e, z + 0.1, -0.03], [0, z - 0.12, -0.035], [0, z - 0.03, -0.035], [e, z + 0.17, -0.03]).quad([0, z - 0.03, 0.035], [e, z + 0.17, 0.03], [e, z + 0.17, -0.03], [0, z - 0.03, -0.035]);
    if (bar) F.use(LAYER.POWDER, '#e3e6e6').box(r - 1.35, r, z + 0.08, z + 0.17, -0.15, 0.15, BOTTOM).use(LAYER.GLOW, LIGHT).box(r - 1.2, r - 0.1, z + 0.05, z + 0.08, -0.11, 0.11, TOP);
    else M.use(LAYER.POWDER, '#c3ced4').cyl(x + c * r, y + d * r, z + 0.09, top, 0.34, 0.31, 14).use(LAYER.GLOW, LIGHT).cyl(x + c * r, y + d * r, z + 0.05, z + 0.09, 0.2, 0.27, 12, { top: false, bottom: true });
  }
}
/** Garden lamp: slim post carrying a pale ring round a dark middle. */
function gardenLamp(M, x, y, h) {
  M.use(LAYER.POWDER, '#4c5458').cyl(x, y, 0, h - 0.05, 0.06, 0.045, 7, { top: false }).use(LAYER.POWDER, '#cbd4d8').cyl(x, y, h - 0.06, h, 0.33, 0.32, 16).use(LAYER.POWDER, '#474e51').cyl(x, y, h, h + 0.02, 0.14, 0.13, 10);
  M.use(LAYER.GLOW, LIGHT).cyl(x, y, h - 0.1, h - 0.06, 0.2, 0.28, 12, { top: false, bottom: true });
}

const WIDE = new Set([51, 72]); // here beds and cycle lanes lie between the kerb and the row of lamps
const SEEN = (x, y) => x > -428 && x < 560 && y < (Math.abs(x) < 75 ? 385 : 320); // the ground the capture covers: every campus lamp there is listed
function lamps(C, P) {
  const M = P.M, near = new SpatialGrid(20);
  let n = 0;
  const post = (x, y, a, h, o) => { // with its light on the ground
    const r = o.bar ? o.reach - 0.6 : o.reach, high = h > 8.9; streetLamp(M, x, y, a, h, o); n++; near.insertBox(x - 15, y - 15, x + 15, y + 15, [x, y]);
    C.lampSpots.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, h: h - 0.2, r: high ? 26 : 21, color: WARM, power: high ? 1.5 : 1.25 });
    if (o.low) C.lampSpots.push({ x: x - Math.cos(a) * 1.65, y: y - Math.sin(a) * 1.65, h: o.low - 0.2, r: 13, color: WARM, power: 0.7 });
  };
  for (const [x, y, deg, reach, h, second] of STREET) post(x, y, deg * D2R, h, { reach, low: second && 5.8 });
  for (const [x, y, deg, reach, h] of CROSSES) { streetLamp(M, x, y, deg * D2R, h, { reach, cross: true }); n++; near.insertBox(x - 15, y - 15, x + 15, y + 15, [x, y]); C.lampSpots.push({ x, y, h: h - 0.2, r: 30, color: WARM, power: 1.7 }); }
  { const [x, y, deg, h] = POLE_T; M.use(LAYER.POWDER, POLE).cyl(x, y, 0, h, 0.09, 0.045, 8).at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), 0).box(-0.4, 0.4, h - 0.1, h, -0.05, 0.05, 0); }
  for (const [x, y, deg, reach, h] of BARS) post(x, y, deg * D2R, h, { reach, bar: true, tint: PALE });
  for (const [x, y, deg, reach] of LAMPS_SIDE) post(x, y, deg * D2R, 8.2, { reach, bar: true, tint: PALE });
  for (const [k, s, t] of ROADSIDE) { const [x, y, ux, uy] = onRoad(k, s, t); post(x, y, t < 0 ? Math.atan2(-ux, uy) : Math.atan2(ux, -uy), 9.95, { reach: 2.4, bar: true, tint: PALE }); } // the arm points to the road
  for (const L of C.roadLines) if (isAvenue(L)) for (const [x, y, a] of avenueLamps(C, L)) post(x, y, a, 7.7, { reach: 2, low: 5.8 });
  for (const [h, places] of GARDEN) for (const [x, y] of places) { gardenLamp(M, x, y, h); n++; C.lampSpots.push({ x, y, h: h - 0.1, r: 2 + 1.9 * h, color: '#ffdcb0', power: 0.85 }); }
  for (const [x, y, h = 0.3] of WELLS) M.use(LAYER.CONCRETE, h < 0.3 ? '#f0ece4' : '#bdb9b2').cyl(x, y, H.base, h, 0.5, 0.5, 18).use(LAYER.POWDER, h < 0.3 ? '#a3a19d' : '#4a4c4b').cyl(x, y, h, h + 0.02, 0.36, 0.36, 14);
  // beyond the capture: both sides in turn
  const free = (x, y, gap) => {
    if (ROADS.some(([, r, ...hs]) => pointInRing(x, y, r) && !hs.some((h) => pointInRing(x, y, h))) || onLane(x, y)) return false;
    if (near.query(x, y).some((q) => Math.hypot(q[0] - x, q[1] - y) < gap) || C.groundAt(x, y) < -0.05 || C.nearRoad(x, y, 0.3, null)) return false;
    return !C.walkBlockers.query(x, y).some((it) => pointInRing(x, y, it.ring) || distToRing(x, y, it.ring) < 0.7);
  };
  for (const L of C.roadLines) {
    const inside = L.r.inCampus && /^(tertiary|service|residential|unclassified)$/.test(L.r.hw), city = !L.r.inCampus && /^(tertiary|secondary|primary)$/.test(L.r.hw), main = L.r.name === '笃学路';
    if ((!inside && !city) || L.w < 4.5 || isAvenue(L)) continue;
    along(spline(L.line, { step: 4, straight: 1e9 }), city ? 17 : 14, { inset: 5 }).forEach((p, i) => {
      if ((main && p[0] > -345 && p[0] < 545) || (inside && SEEN(p[0], p[1]))) return;
      const s = i % 2 ? 1 : -1; let x = 0, y = 0; // beside a stopping bay it stands further out
      if ([0, 2, 4, 6].some((e) => { x = p[0] + p[3] * (L.w / 2 + 1 + e) * s; y = p[1] - p[2] * (L.w / 2 + 1 + e) * s; return (!e || main || WIDE.has(L.i)) && free(x, y, 15); })) post(x, y, Math.atan2(p[2] * s, -p[3] * s), city ? 9.95 : 7.6, city ? { reach: 2.4, bar: true, tint: PALE } : { reach: 1.9 });
    });
  }
  C.lampCount = n;
}

// ------------------------------------------------------------------ cars
const PAINT = [ // dark, middle and light cars
  ['#26292c', '#1f2224', '#33383d', '#2b3f66', '#6e2428'], ['#8d9397', '#a9afb2', '#70777b', '#3d5c8f', '#8a7f6c', '#9c3135'], ['#eceeee', '#e8eaea', '#dfe2e2', '#c9cdcf'],
];
function outline(x, y, c, s, l, w, k, off = 0) { // rounded rectangle, counter-clockwise
  const a = l / 2, b = w / 2, r = [];
  for (const [u, v] of [[-a + k, -b], [a - k * 1.6, -b], [a - k * 0.5, -b + k * 0.35], [a, -b + k], [a, b - k], [a - k * 0.5, b - k * 0.35], [a - k * 1.6, b], [-a + k, b], [-a + k * 0.3, b - k * 0.3], [-a, b - k], [-a, -b + k], [-a + k * 0.3, -b + k * 0.3]]) r.push([x + (u + off) * c - v * s, y + (u + off) * s + v * c]);
  return r;
}
export function car(M, x, y, a, seed, { type = null, tone = 1, tint = null } = {}) {
  const c = Math.cos(a), s = Math.sin(a), k = type || (hash(seed, 1) < 0.42 ? 'suv' : 'sedan'), suv = k === 'suv', l = suv ? 4.6 : 4.7, w = 1.84, top = suv ? 1.66 : 1.44, belt = suv ? 1.0 : 0.92, paint = tint || PAINT[tone][Math.floor(hash(seed, 2) * PAINT[tone].length)];
  const body = outline(x, y, c, s, l, w, 0.42);
  M.use(LAYER.GLOSS, paint).sweep(body, [[-0.1, 0.24], [0, 0.4], [0.01, 0.62], [-0.05, belt - 0.12], [-0.2, belt]], { closed: true, smooth: true }).cap(outline(x, y, c, s, l - 0.4, w - 0.4, 0.3), [], belt);
  // glasshouse
  const L = suv ? 3.1 : 2.55, o = suv ? -0.5 : -0.28, F = M.at(x, y, c, s, 0), hw = w / 2 - 0.12, tw = w / 2 - 0.3, s0 = o - L / 2, s1 = o + L / 2, t0 = s0 + (suv ? 0.35 : 0.62), t1 = s1 - 0.85;
  F.use(LAYER.GLOSS, '#1d2327').quad([s0, belt - 0.02, hw], [s1, belt - 0.02, hw], [t1, top, tw], [t0, top, tw]).quad([s1, belt - 0.02, -hw], [s0, belt - 0.02, -hw], [t0, top, -tw], [t1, top, -tw]).quad([s1, belt - 0.02, hw], [s1, belt - 0.02, -hw], [t1, top, -tw], [t1, top, tw]).quad([s0, belt - 0.02, -hw], [s0, belt - 0.02, hw], [t0, top, tw], [t0, top, -tw]);
  F.use(LAYER.GLOSS, paint).box(t0 - 0.04, t1 + 0.04, top - 0.03, top + 0.035, -tw - 0.03, tw + 0.03, BOTTOM);
  for (const q of [t0 + (t1 - t0) * 0.42]) for (const t of [-1, 1]) F.quad(...(t > 0 ? [[q - 0.05, belt - 0.02, hw + 0.012], [q + 0.05, belt - 0.02, hw + 0.012], [q + 0.05, top, tw + 0.012], [q - 0.05, top, tw + 0.012]] : [[q + 0.05, belt - 0.02, -hw - 0.012], [q - 0.05, belt - 0.02, -hw - 0.012], [q - 0.05, top, -tw - 0.012], [q + 0.05, top, -tw - 0.012]]));
  // lights, plates
  F.use(LAYER.GLOSS, '#e9eef0'); for (const t of [-1, 1]) F.box(l / 2 - 0.16, l / 2 - 0.02, 0.58, 0.72, t * 0.62 - 0.2, t * 0.62 + 0.2, BACK);
  F.use(LAYER.GLOSS, '#8e1d1c'); for (const t of [-1, 1]) F.box(-l / 2 + 0.02, -l / 2 + 0.14, 0.66, 0.8, t * 0.62 - 0.2, t * 0.62 + 0.2, BACK);
  F.use(LAYER.POWDER, '#24282b').box(l / 2 - 0.1, l / 2 + 0.01, 0.3, 0.52, -0.6, 0.6, 0);
  for (const q of [-l * 0.3, l * 0.31]) for (const t of [-1, 1]) {
    const p = (d) => [x + q * c - d * s * t, y + q * s + d * c * t, 0.33];
    M.use(LAYER.PLAIN, '#1c1e20').tube([p(w / 2 - 0.24), p(w / 2 + 0.005)], 0.33, 14); M.use(LAYER.POWDER, '#a9aeb1').tube([p(w / 2 - 0.02), p(w / 2 + 0.015)], 0.19, 10);
  }
}
/** Box truck. */
function truck(M, x, y, a) {
  const F = M.at(x, y, Math.cos(a), Math.sin(a), 0);
  F.use(LAYER.PANEL, '#e9ebea').box(-3.1, 1.3, 0.9, 3.1, -1.08, 1.08, 0).use(LAYER.GLOSS, '#e4e7e7').box(1.4, 2.95, 0.45, 2.15, -0.98, 0.98, 0).use(LAYER.GLOSS, '#22282c').box(2.2, 2.97, 1.25, 2.02, -0.9, 0.9, BACK | BOTTOM).use(LAYER.POWDER, '#2c3033').box(-3, 2.8, 0.5, 0.9, -0.6, 0.6, 0);
  for (const q of [-2.1, 2.1]) for (const t of [-1, 1]) { const c = Math.cos(a), s = Math.sin(a), p = (d) => [x + q * c - d * s * t, y + q * s + d * c * t, 0.42]; M.use(LAYER.PLAIN, '#1c1e20').tube([p(0.7), p(1)], 0.42, 14); }
}
/** Coach, 12 m: windows all round, a white roof with its cooling unit. */
function coach(M, x, y, a, tint) {
  const c = Math.cos(a), s = Math.sin(a), F = M.at(x, y, c, s, 0);
  F.use(LAYER.GLOSS, tint).box(-6, 6, 0.35, 1.55, -1.25, 1.25, 0).box(-6, 6, 2.75, 3.3, -1.25, 1.25, TOP).use(LAYER.GLOSS, '#1f262b').box(-5.97, 5.97, 1.55, 2.75, -1.22, 1.22, TOP | BOTTOM).use(LAYER.POWDER, '#e4e4e0').box(-6, 6, 3.3, 3.34, -1.24, 1.24, BOTTOM).box(-2.4, 1.6, 3.34, 3.55, -0.9, 0.9, BOTTOM);
  for (const q of [-3.4, 3.5]) for (const t of [-1, 1]) { const p = (d) => [x + q * c - d * s * t, y + q * s + d * c * t, 0.5]; M.use(LAYER.PLAIN, '#1c1e20').tube([p(0.92), p(1.27)], 0.5, 16); }
}
/** Electric scooter, as they stand in rows by the thousand. */
export function scooter(M, x, y, a, seed) {
  const c = Math.cos(a), s = Math.sin(a), F = M.at(x, y, c, s, 0), tone = ['#2b2f33', '#8c2f2f', '#d9dcdc', '#2f5a7d', '#6f7579', '#c7a24a'][Math.floor(hash(seed, 5) * 6)];
  for (const q of [-0.6, 0.62]) M.use(LAYER.PLAIN, '#1d1f21').tube([[x + q * c - 0.05 * s, y + q * s + 0.05 * c, 0.23], [x + q * c + 0.05 * s, y + q * s - 0.05 * c, 0.23]], 0.23, 10);
  M.at(x, y, c, s, 0); F.use(LAYER.GLOSS, tone).box(-0.75, 0.05, 0.34, 0.66, -0.14, 0.14, BOTTOM).box(-0.1, 0.42, 0.24, 0.33, -0.15, 0.15, 0).quad([0.4, 0.3, 0.16], [0.62, 0.95, 0.12], [0.62, 0.95, -0.12], [0.4, 0.3, -0.16]).quad([0.5, 0.3, -0.16], [0.7, 0.95, -0.12], [0.7, 0.95, 0.12], [0.5, 0.3, 0.16]).use(LAYER.POWDER, '#1f2224').box(-0.72, 0, 0.66, 0.76, -0.13, 0.13, BOTTOM).box(0.55, 0.62, 0.92, 1.02, -0.32, 0.32, 0);
}

function cars(C) {
  const P = C.part('', 'cars'), M = P.M, put = [];
  const clear = (x, y, d) => !put.some((q) => Math.hypot(q[0] - x, q[1] - y) < d) && !C.walkBlockers.query(x, y).some((it) => pointInRing(x, y, it.ring) || distToRing(x, y, it.ring) < 1.2);
  const add = (x, y, a, tone, tint = null) => { if (!clear(x, y, 2.1)) return; put.push([x, y]); car(M, x, y, a, x * 1.3 + y * 0.7, { tone, tint }); };
  // the bays of the two granite streets were read off one by one; detections there are left out
  const rows = BANDS.filter((q) => q[1] === 'bay').map(([k, , , ...r]) => ({ k, r, ring: ccw([...run(k, r.map(([s, a]) => [s, a - 1])), ...run(k, r.map(([s, , b]) => [s, b + 1])).reverse()]) }));
  for (const { k, r } of rows) for (let i = 0; i < CARS[k].length; i += 2) {
    const s = CARS[k][i], c = CARS[k][i + 1], j = Math.max(1, r.findIndex((q) => q[0] >= s)), [p, q] = [r[j - 1], r[j]], f = (s - p[0]) / (q[0] - p[0]), t = (p[1] + p[2]) / 2 + (((q[1] + q[2]) - (p[1] + p[2])) / 2) * f, [x, y, ux, uy] = onRoad(k, s, t);
    add(x, y, Math.atan2(-ux, uy) + (hash(s, 4) < 0.7 ? Math.PI : 0) + 0.05 * (hash(s, 6) - 0.5), typeof c === 'number' ? c : 1, typeof c === 'number' ? null : c);
  }
  for (const [k, s, t, dir, tint] of KERBSIDE) { const [x, y, ux, uy] = onRoad(k, s, t); add(x, y, Math.atan2(uy * dir, ux * dir) + 0.03 * (hash(s, 6) - 0.5), 1, tint); }
  { const [x, y, ux, uy] = onRoad('B2', 85, 4.7); truck(M, x, y, Math.atan2(uy, ux)); put.push([x, y]); }
  { const [k, s, t, dir, tint] = COACH, [x, y, ux, uy] = onRoad(k, s, t); coach(M, x, y, Math.atan2(uy * dir, ux * dir), tint); for (const d of [-4, 0, 4]) put.push([x + ux * d, y + uy * d]); }
  // smears of moving cars were detected too: keep what stands in a bay or drives along a lane
  const inBay = (x, y) => C.bays.some(({ line, w }) => line.some((p, i) => i && distToSegment(x, y, ...line[i - 1], ...p) < w / 2 + 0.8));
  const inLane = (x, y, a) => {
    let ok = 0, n = 0;
    for (const L of C.roadLines) for (let i = 1; i < L.line.length; i++) {
      const [ax, ay] = L.line[i - 1], [bx, by] = L.line[i]; if (distToSegment(x, y, ax, ay, bx, by) > L.w / 2 + 0.6) continue;
      n++; if (Math.abs(Math.sin(a - Math.atan2(by - ay, bx - ax))) < 0.3) ok++;
    }
    return ok > 0 && ok === n;
  };
  for (const [x, y, a, b] of LANDSCAPE.cars) if (rows.some((q) => pointInRing(x, y, q.ring)) || onPavement(x, y)) continue; else if (inBay(x, y) || inLane(x, y, a) || (!C.onGrass(x, y) && !C.nearRoad(x, y, 0) && !(x < -125 && y < -220))) add(x, y, a, b < 95 ? 0 : b < 148 ? 1 : 2);
  add(236.8, 198.9, -0.58, 0); // read in the top view
  for (const [x, y, deg, tint] of PARKED) { car(M, x, y, deg * D2R, x * 1.3 + y * 0.7, { tint }); put.push([x, y]); } // some stand close to a hoarding
  truck(M, 350.6, 101.2, -0.56);
  for (const line of COURT_ROWS) { // marked places south of D2A
    M.use(LAYER.MARK, '#e4e2dc'); ribbon(M, line, 0.08, H.mark);
    for (const p of along(line, 0.76)) {
      M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.MARK, '#e4e2dc').quad([-0.03, H.mark, 2], [0.03, H.mark, 2], [0.03, H.mark, 0], [-0.03, H.mark, 0]);
      if (hash(p[4], line[0][0]) < 0.8) scooter(M, p[0] + p[3] * 1 + p[2] * 0.38, p[1] - p[2] * 1 + p[3] * 0.38, Math.atan2(p[2], -p[3]) + 0.2 * (hash(p[4], 3) - 0.5), p[4] + p[0]);
    }
  }
  for (const [x, y, deg] of RIDES) scooter(M, x, y, deg * D2R, x * 3 + y);
  for (const [x, y, l, w, deg] of RACKS) { // hoops between two rails
    const F = M.at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), 0).use(LAYER.POWDER, '#3d4a5c'); for (const t of [-w / 2, w / 2]) F.box(-l / 2, l / 2, H.path + 0.02, H.path + 0.08, t - 0.03, t + 0.03, BOTTOM);
    for (let s = -l / 2 + 0.15; s < l / 2; s += 0.42) F.box(s - 0.015, s + 0.015, H.path + 0.08, 0.5, -w * 0.3 - 0.015, -w * 0.3 + 0.015, BOTTOM).box(s - 0.015, s + 0.015, H.path + 0.08, 0.5, w * 0.3 - 0.015, w * 0.3 + 0.015, BOTTOM).box(s - 0.015, s + 0.015, 0.47, 0.5, -w * 0.3, w * 0.3, 0);
  }
  for (const [x, y, deg] of YARD_GATE.vans) add(x, y, (deg * Math.PI) / 180, 2);
}

// ------------------------------------------------------------------ gates
/** Guard booth: dark frame, flat roof, glass on three sides. */
export function booth(C, P, x, y, a, { l = 5.4, d = 3.4, h = 3.1, tone = '#4a4642', key = '' } = {}) {
  const c = Math.cos(a), s = Math.sin(a), F = new Face(P, x - (c * l) / 2, y - (s * l) / 2, c, s, l), M = F.M;
  M.use(LAYER.PANEL, tone).box(-0.35, l + 0.35, h - 0.28, h, -d - 0.35, 0.35, 0).use(LAYER.STONE, '#8d8b86').box(0, l, 0, 0.85, -d, 0, BOTTOM);
  for (const u of [0.08, l * 0.5, l - 0.08]) for (const t of [-0.08, -d + 0.08]) F.M.use(LAYER.PANEL, tone).box(u - 0.08, u + 0.08, 0.8, h - 0.28, t - 0.08, t + 0.08, TOP | BOTTOM);
  const T = F.T.use(150, '#33444a'); T.rect(0.1, l - 0.1, 0.85, h - 0.28, -0.08); for (const [p, q] of [[F.pt(l, 0), F.pt(l, -d)], [F.pt(l, -d), F.pt(0, -d)], [F.pt(0, -d), F.pt(0, 0)]]) Face.between(P, p, q).T.rect(0.1, Math.hypot(p[0] - q[0], p[1] - q[1]) - 0.1, 0.85, h - 0.28, -0.08);
  C.solid(key, [F.pt(0, 0), F.pt(l, 0), F.pt(l, -d), F.pt(0, -d)], 0, h);
  C.lampSpots.push({ x, y, h: h - 0.4, r: 9, color: '#ffe9c8', power: 1.1 });
}
/** Lift gate: housing with a striped boom across half the road. */
export function barrier(M, x, y, a, len) {
  const F = M.at(x, y, Math.cos(a), Math.sin(a), 0);
  F.use(LAYER.PANEL, '#d8a23a').box(-0.18, 0.18, 0, 1.05, -0.16, 0.16, BOTTOM);
  for (let i = 0; i < Math.round(len / 0.7); i++) F.use(LAYER.POWDER, i % 2 ? '#c9372f' : '#eceeee').box(0.15 + i * 0.7, 0.15 + (i + 1) * 0.7, 0.86, 0.96, -0.04, 0.04, LEFT | RIGHT);
}

function gates(C) {
  const refs = new Map();
  for (const p of C.GEO.pois) { const t = p.tags; if (p.inCampus && t.ref && (t.entrance || t.barrier)) refs.set(t.ref, [...(refs.get(t.ref) || []), p]); }
  for (const f of C.FEATURES.filter((q) => q.gate)) {
    const ps = refs.get(f.gate); if (!ps) continue;
    const x = ps.reduce((s, p) => s + p.x, 0) / ps.length, y = ps.reduce((s, p) => s + p.y, 0) / ps.length, P = C.part(f.key), M = P.M;
    C.anchors.set(f.key, { x, y, h: 7.5 });
    if (f.gate === '3') { // gate house on the drive between D2 and D4
      const [gx, gy, deg, l, d] = YARD_GATE.booth;
      booth(C, P, gx, gy, (deg * Math.PI) / 180, { l, d, h: 3, tone: '#a9a39a', key: f.key }); for (const [a, b, dir, len] of YARD_GATE.barriers) barrier(M, a, b, (dir * Math.PI) / 180, len);
      continue;
    }
    if (f.gate === '4') { entryGate(C, P, f.key); continue; }
    if (f.gate === '1') { // the main entrance has no gate building: a booth, three flagpoles, low walls and a boulder
      booth(C, P, -156.55, -232.5, 1.05, { l: 3.4, d: 2.8, h: 2.9, tone: '#5d5652', key: f.key });
      M.use(LAYER.SCREED, '#c9bcae').cap([[-158.6, -229.5], [-155.95, -230.9], [-157.6, -233.9], [-159.7, -232.75]], [], 2.905);
      { // thin roof from the booth towards the drive, on a yellow post
        const r = ccw([[-155.5, -230.75], [-152.75, -231.9], [-154.75, -235.6], [-157.4, -234.25]]);
        M.use(LAYER.PANEL, '#b9babc').cap(r, [], 2.44).cap(r, [], 2.36, { up: false }).sweep(r, [[0, 2.36], [0, 2.44]], { closed: true });
        for (const [x, y] of [[-154.75, -235.2], [-153.2, -232.2]]) M.use(LAYER.POWDER, '#a08a2c').cyl(x, y, 0, 2.36, 0.05, 0.05, 8);
      }
      M.at(-164.6, -240.2, 0.874, -0.485, 0).use(LAYER.STONE, '#dcdad5').box(-2.7, 2.7, 0, 0.36, -0.5, 0.5, BOTTOM); // plinth of the flagpoles
      [['#b3272d', 12.4], ['#b3272d', 11.4], ['#e5e7e6', 11.4]].forEach(([tone, h], i) => {
        const px = -166.3 + i * 1.95, py = -239.3 - i * 1.08;
        M.use(LAYER.GLOSS, '#d9dddd').cyl(px, py, 0.35, h, 0.075, 0.04, 9).cyl(px, py, h, h + 0.14, 0.08, 0.02, 8);
        M.use(LAYER.STUCCO, tone); const w = (u) => 0.16 * Math.sin(u * 5 + i) * u; for (const flip of [false, true]) M.grid(8, 3, (u, v) => { const d = 0.05 + u * 2.3; return [px + d * 0.86 + w(u) * 0.5, py - d * 0.5 + w(u) * 0.86, h - 1.7 + v * 1.55 - 0.14 * u * u]; }, { flip });
      });
      // dark inlays in the paving of the two squares
      M.use(LAYER.STONE, '#5f5d5b');
      for (const q of [[[-186.6, -238.8], [-174.6, -246.2], [-166.8, -250.8]], [[-174.6, -246.2], [-176.8, -250.6]], [[-169.6, -249.2], [-167.2, -245.2], [-163.4, -247.4], [-156.4, -235.2]], [[-139, -241.8], [-147.2, -256.9], [-143, -259.6], [-145.3, -263.7], [-139.95, -266.57]], [[-139.6, -267], [-142.4, -271.8]]]) ribbon(M, q, 0.46, H.path + 0.016);
      { const R = [2, 1.7, 1.1]; M.use(LAYER.STONE, '#8a8883', 0.1).grid(14, 7, (u, v) => { const t = u * Math.PI * 2, e = v * 1.5, k = 0.86 + 0.24 * hash(Math.round(u * 14) % 14, Math.round(v * 7)); const u1 = Math.cos(t) * Math.cos(e) * R[0] * k, v1 = Math.sin(t) * Math.cos(e) * R[1] * 0.56 * k; return [-140.2 + u1 * 0.87 + v1 * 0.5, -254.8 - u1 * 0.5 + v1 * 0.87, Math.sin(e) * R[2] * k + 0.05]; }); }
      C.noTrees.insertBox(-180, -252, -134, -228, { ring: [[-180, -248], [-168, -254], [-148, -268], [-138, -268], [-134, -250], [-140, -240], [-160, -230], [-178, -238]] });
      continue;
    }
    let best = 1e9, L = null, dir = [1, 0], at = [x, y];
    for (const l of C.roadLines) for (let i = 1; i < l.line.length; i++) { const [ax, ay] = l.line[i - 1], [bx, by] = l.line[i], d = distToSegment(x, y, ax, ay, bx, by); if (d < best && l.r.hw !== 'footway') { best = d; L = l; const n = Math.hypot(bx - ax, by - ay), t = Math.max(0, Math.min(n, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / n)); dir = [(bx - ax) / n, (by - ay) / n]; at = [ax + dir[0] * t, ay + dir[1] * t]; } }
    if (!L || best > 30) { booth(C, P, x, y, 0, { l: 3, d: 2.4, h: 2.8, key: f.key }); continue; }
    const w = L.w / 2, a = Math.atan2(dir[1], dir[0]), side = (t, u = 0) => [at[0] + dir[1] * t + dir[0] * u, at[1] - dir[0] * t + dir[1] * u];
    if (f.gate === '2') { gateTwo(C, P, f.key); C.anchors.set(f.key, { x: 5.8, y: -330, h: 7.5 }); C.noTrees.insertBox(-12, -346, 26, -314, { ring: [[-10, -342], [6, -350], [24, -336], [24, -318], [10, -316]] }); continue; }
    booth(C, P, ...side(-w - 3.6), a + Math.PI, { l: 3.6, d: 2.6, h: 3, key: f.key });
    for (const s of [-1, 1]) { const p = side(s * (w + 0.35)); barrier(M, p[0], p[1], Math.atan2(at[1] - p[1], at[0] - p[0]), w - 0.4); }
    { const p = side(0, -7), q = side(0, 7); M.use(LAYER.POWDER, '#dfe2e2').sweep([p, q], [[0.05, 0.86], [0.05, 0.94], [-0.05, 0.94], [-0.05, 0.86], [0.05, 0.86]], { caps: true }); for (const r of along([p, q], 0.5)) M.at(r[0], r[1], r[2], r[3], 0).box(-0.02, 0.02, 0, 0.88, -0.02, 0.02, TOP | BOTTOM); }
    const r = []; for (let i = 0; i < 12; i++) r.push([at[0] + Math.cos((i / 6) * Math.PI) * (w + 8), at[1] + Math.sin((i / 6) * Math.PI) * (w + 8)]);
    C.noTrees.insertBox(at[0] - w - 8, at[1] - w - 8, at[0] + w + 8, at[1] + w + 8, { ring: r });
  }
}

/**
 * Gate 2 on 笃学路: a flat roof on dark posts beside the way in with a glazed cabin under its northern half; the arms of the
 * barriers carry panels as wide as the lanes; their housings stand on a yellow island. Traced from above and from three sides.
 */
function gateTwo(C, P, key) {
  const M = P.M, STEEL = '#57524e', F = Face.between(P, [15.15, -343.75], [19.86, -335.5]), L = F.len, D = 6.75, h = 3.05; // eastern edge, looking away from the road
  F.M.use(LAYER.PANEL, STEEL).box(0, L, h - 0.42, h, -D, 0, TOP).use(LAYER.POWDER, STEEL).box(-0.02, L + 0.02, h, h + 0.12, -0.22, 0.02, BOTTOM).box(-0.02, L + 0.02, h, h + 0.12, -D - 0.02, -D + 0.22, BOTTOM).box(0, 0.22, h, h + 0.12, -D, 0, BOTTOM).box(L - 0.22, L, h, h + 0.12, -D, 0, BOTTOM);
  const roof = [F.pt(0.2, -0.2), F.pt(L - 0.2, -0.2), F.pt(L - 0.2, -D + 0.2), F.pt(0.2, -D + 0.2)];
  M.use(LAYER.SCREED, '#cdc0ba').cap(roof, [], h + 0.02); // dirt washed into the northern corner
  for (const [tone, z, l] of [['#ad9f94', 0.026, [[0.3, 0.3], [0.3, 5], [1.2, 5.9], [2.9, 5.6], [2.6, 4.4], [1.5, 3.4], [2.4, 2], [2.6, 0.5]]], ['#867565', 0.032, [[0.35, 0.4], [0.35, 3.1], [1, 3.2], [1.3, 2], [2, 1.4], [2.1, 0.5]]]]) M.use(LAYER.SCREED, tone).cap(ccw(spline(l.map(([s, t]) => F.pt(L - s, -D + t)), { closed: true, step: 0.4 })), [], h + z);
  F.M.use(LAYER.POWDER, STEEL); for (const s of [0.1, L / 3, (L * 2) / 3, L - 0.1]) F.M.box(s - 0.08, s + 0.08, 0, h - 0.42, -D + 0.04, -D + 0.2, TOP | BOTTOM); F.M.box(0.02, 0.18, 0, h - 0.42, -0.2, -0.04, TOP | BOTTOM);
  const cabin = [F.pt(L * 0.46, -0.5), F.pt(L - 0.4, -0.5), F.pt(L - 0.4, -D + 1.5), F.pt(L * 0.46, -D + 1.5)];
  cabin.forEach((p, i) => { const W = Face.between(P, p, cabin[(i + 1) % 4]); W.M.use(LAYER.STONE, '#7d7672').box(0, W.len, 0, 0.9, -0.12, 0, BOTTOM).use(LAYER.POWDER, STEEL).box(-0.06, 0.06, 0.9, h - 0.42, -0.1, 0.02, TOP | BOTTOM).box(W.len / 2 - 0.04, W.len / 2 + 0.04, 0.9, h - 0.42, -0.08, 0, TOP | BOTTOM); W.T.use(160, '#2f3d42').rect(0.06, W.len - 0.06, 0.9, h - 0.42, -0.04); });
  C.solid(key, ccw(cabin), 0, h); C.solid(key, ccw([F.pt(0, 0), F.pt(L, 0), F.pt(L, -D), F.pt(0, -D)]), h - 0.42, h, { walk: false });
  C.lampSpots.push({ x: F.pt(L * 0.3, -D / 2)[0], y: F.pt(L * 0.3, -D / 2)[1], h: h - 0.5, r: 9, color: '#ffe9c8', power: 1.1 });
  M.use(LAYER.POUR, '#cfc9c1').cap(ccw([F.pt(-0.6, 0.3), F.pt(L + 0.2, 0.3), F.pt(L + 0.2, -D - 0.45), F.pt(-0.6, -D - 0.45)]), [], H.path + 0.012);
  const I = Face.between(P, [4.2, -333.1], [7.8, -326.6]), n = I.len; // island, ramped at both ends
  I.M.use(LAYER.POWDER, '#d2aa49').box(0.9, n - 0.9, 0, 0.17, -0.45, 0.45, BOTTOM).quad([0, 0.03, 0.4], [0.9, 0.17, 0.45], [0.9, 0.17, -0.45], [0, 0.03, -0.4]).quad([n - 0.9, 0.17, 0.45], [n, 0.03, 0.4], [n, 0.03, -0.4], [n - 0.9, 0.17, -0.45]);
  for (const s of [1.3, 2.5, 3.7, 4.9, n - 1.2]) I.M.use(LAYER.POWDER, '#4a3f35').box(s - 0.12, s + 0.12, 0.17, 0.176, -0.45, 0.45, BOTTOM);
  const arm = (a, b, post) => { // two framed panels on one boom, their housing on the island, a rest at the kerb
    const A = Face.between(P, a, b), l = A.len;
    A.M.use(LAYER.POWDER, '#8d939a').box(0, l, 0.98, 1.06, -0.05, 0.05, 0).box(0, l, 0.2, 0.26, -0.035, 0.035, 0);
    for (const [u, v] of [[0.35, l / 2 - 0.12], [l / 2 + 0.12, l - 0.2]]) A.M.use(LAYER.POWDER, '#bfc4cd').box(u, v, 0.26, 0.98, -0.02, 0.02, 0);
    A.M.use(LAYER.POWDER, '#33373b').box(l / 2 - 0.09, l / 2 + 0.09, 0.1, 1.08, -0.06, 0.06, 0);
    const [x, y] = post; M.at(x, y, A.ux, A.uy, 0).use(LAYER.PANEL, '#4b4d50').box(-0.18, 0.18, 0, 1.05, -0.17, 0.17, BOTTOM).use(LAYER.POWDER, '#e2e4e4').box(-0.2, 0.2, 1.05, 1.16, -0.19, 0.19, BOTTOM);
    C.addBlocker(ccw([A.pt(0, 0.12), A.pt(l, 0.12), A.pt(l, -0.12), A.pt(0, -0.12)]), 0, C.walkBlockers, [], { top: 1.06 });
  };
  arm([5.2, -330.7], [-1, -326.8], [-1, -325.8]); arm([6.8, -329.2], [13, -332.4], [12.5, -333.6]);
  for (const s of [1.9, 4.4]) { const [x, y] = I.pt(s, 0); M.at(x, y, I.ux, I.uy, 0).use(LAYER.PANEL, '#6b5a3c').box(-0.2, 0.2, 0.17, 1.2, -0.18, 0.18, BOTTOM).use(LAYER.POWDER, '#e6e6e2').box(-0.21, 0.21, 1.2, 1.3, -0.19, 0.19, BOTTOM); }
  for (const [x, y] of [[11.7, -335.4], [-1.5, -326.9]]) M.use(LAYER.POWDER, '#d9a93a').cyl(x, y, 0, 0.8, 0.06, 0.06, 8);
  booth(C, P, 25.0, -278.05, 0.995, { l: 1.6, d: 1.8, h: 2.5, tone: '#6d7476', key }); // small cabin where the road meets the granite street
}

/** Long white roof over the parking bays west of the data centre. */
function carport(C) {
  const P = C.part('', 'carport'), M = P.M, line = [[335.2, 51], [351.5, 78.6], [371, 111.4]], lot = ccw([[321.9, 56.2], [342.4, 90.6], [360.3, 120.7], [365, 118], [374.4, 112], [338, 49], [330, 52.6]]);
  M.use(LAYER.ASPHALT, '#8d9092').cap(lot, [], H.road + 0.012);
  M.use(LAYER.STONE, '#cfcdc6').sweep([[321.8, 56], [342.3, 90.6], [360.2, 120.7]], [[0.08, 0], [0.08, H.path + 0.05], [-0.08, H.path + 0.05], [-0.08, 0]], { caps: true });
  M.use(LAYER.GRASS, '#5f6243'); ribbon(M, [[318.6, 53.4], [329.4, 71.8]], 3.2, H.path + 0.01); // overgrown at both ends, trodden earth between
  M.use(LAYER.RUBBLE, '#94897f'); ribbon(M, [[329.4, 71.8], [340.6, 90.8], [345.4, 98.9]], 3.2, H.path + 0.01); M.use(LAYER.GRASS, '#5b6041'); ribbon(M, [[345.4, 98.9], [350, 106.6], [356.8, 118]], 3.4, H.path + 0.01);
  const weed = [new THREE.Color('#5a6236'), new THREE.Color('#6f6a42'), new THREE.Color('#46522c')];
  for (const [x, y] of scatter(ccw([[319.6, 55], [357.4, 118.4], [359.6, 117.2], [321.4, 54]]), 0.55, () => M.rand(), { gap: 0.4 })) if (fbm(x / 3, y / 3, 2) + 0.012 * Math.abs(y - 84) > 0.62) C.tufts.push([x, y, H.path, 0.2 + 0.35 * M.rand(), M.rand() < 0.6 ? 3 : 0, false, 0.2 + 0.4 * M.rand(), weed[Math.floor(M.rand() * 3)]]);
  C.paved.push({ ring: lot, holes: [] });
  for (const [x, y, h, q] of [[322.3, 58.7, 4.6, 1.35], [325.2, 63.6, 4.4, 1.15], [328.3, 69.3, 5, 1.3], [331, 74.2, 3.6, 0.85], [334, 79.1, 3.2, 0.75], [339.7, 89.1, 3.6, 0.95]]) C.deckTrees.push([x, y, h, q, 'round', null, new THREE.Color('#77822f')]);
  for (const [x, y, q] of [[336.2, 83.7, 0.6], [349.3, 103.4, 1], [350.4, 105.2, 0.8], [354, 110.2, 1.1], [355, 112.4, 1], [355.6, 114.8, 1.2]]) for (let i = 0; i < 9; i++) C.tufts.push([x + q * (M.rand() - 0.5) * 1.4, y + q * (M.rand() - 0.5) * 1.4, H.path, 0.5 * q + 0.3 * M.rand(), 2, false, 0.5 * q + 0.3 * M.rand(), new THREE.Color('#46572f')]);
  M.use(LAYER.MARK, '#e6e6e0'); for (const s of [-4, 0, ...Array.from({ length: 16 }, (_, i) => 4.5 + 4.03 * i), 69.4]) { const x = 330.4 + 0.507 * s, y = 54.15 + 0.862 * s; ribbon(M, [[x - 0.49, y - 0.83], [x + 0.49, y + 0.83]], 0.14, H.mark); } // middle of the lane
  for (const [x, y] of [[331.65, 56.25], [364.5, 111.8]]) { // fire lane: no parking
    const c = Math.cos(-0.53), s = Math.sin(-0.53), at = (u, v) => [x + u * c - v * s, y + u * s + v * c], o = [[-2.12, -1.06], [2.12, -1.06], [2.12, 1.06], [-2.12, 1.06]].map((q) => at(...q));
    M.use(LAYER.MARK, '#dcb245'); for (let i = 0; i < 4; i++) ribbon(M, [o[i], o[(i + 1) % 4]], 0.14, H.mark + 0.01);
    [['消防通道', 0.46], ['禁止占用', -0.44]].forEach(([t, v]) => { const p = at(0, v); C.lettering.line(t, { p: [p[0], p[1], H.mark + 0.012], r: [c, s, 0], u: [-s, c, 0], size: 0.78, color: '#dcb245', depth: 0.004 }); });
  }
  M.use(LAYER.PANEL, '#eceeed').sweep(line, [[2.6, 2.62], [2.6, 2.8], [-2.5, 3.12], [-2.5, 2.94], [2.6, 2.62]], { caps: true });
  for (const p of along(line, 5.4, { inset: 0.6 })) { const F = M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.POWDER, '#d5dada').box(-0.08, 0.08, 0, 2.7, 1.6, 1.76, TOP | BOTTOM); F.quad([-0.05, 2.5, 1.7], [0.05, 2.5, 1.7], [0.05, 2.84, -2.1], [-0.05, 2.84, -2.1]); C.addBlocker([[-0.2, 1.5], [0.2, 1.5], [0.2, 1.9], [-0.2, 1.9]].map(([u, t]) => [p[0] + p[2] * u + p[3] * t, p[1] + p[3] * u - p[2] * t]), 0); }
  M.use(LAYER.MARK, '#e6e6e0'); for (const p of along(line, 2.6)) M.at(p[0], p[1], p[2], p[3], 0).quad([-0.05, H.mark, 2.6], [0.05, H.mark, 2.6], [0.05, H.mark, -2.5], [-0.05, H.mark, -2.5]);
  ribbon(M, shiftLine(line, -2.5), 0.1, H.mark - 0.004);
  C.solid('', ccw([...shiftLine(line, 2.5), ...shiftLine(line, -2.5).reverse()]), 2.6, 3.1, { walk: false, pick: false });
}

/** Benches and litter bins along the park paths, bollards at the plaza. */
function furniture(C, P) {
  const M = P.M;
  const bench = (x, y, a) => { const F = M.at(x, y, Math.cos(a), Math.sin(a), 0); F.use(LAYER.STONE, '#c9c7c1').box(-0.85, -0.7, 0, 0.4, -0.22, 0.22, TOP | BOTTOM).box(0.7, 0.85, 0, 0.4, -0.22, 0.22, TOP | BOTTOM).use(LAYER.TIMBER, '#93765c'); for (let k = 0; k < 4; k++) F.box(-0.95, 0.95, 0.4, 0.45, -0.24 + k * 0.125, -0.14 + k * 0.125, BOTTOM); };
  for (const [x, y, deg] of [[-181.6, -194.4, 110], [-186.4, -200.6, 40], [-206, -213.4, 0], [-203.6, -176, -55], [-89, -235.4, 92], [-92.8, -242.2, 28], [-67.6, -288.6, 60], [-113, -254.6, -58], [-66.4, -262.9, 4], [-26.8, -304.4, -22]]) bench(x, y, (deg * Math.PI) / 180);
  for (const [kind, w, pts] of PATHS) {
    if (!/sand|walk|dark/.test(kind) || w < 1.8) continue;
    along(spline(pts, { step: 2, straight: 1e9 }), 31, { inset: 11 }).forEach((p, i) => {
      const s = (i % 2 ? -1 : 1) * (w / 2 + 0.75), x = p[0] + p[3] * s, y = p[1] - p[2] * s, a = Math.atan2(p[3], p[2]);
      if (C.nearRoad(x, y, 1.5) || C.groundAt(x, y) < -0.05 || C.walkBlockers.query(x, y).some((it) => pointInRing(x, y, it.ring))) return;
      M.use(LAYER.SLABS, '#c5c3bc').at(x, y, Math.cos(a), Math.sin(a), 0).box(-1.3, 2.1, -0.03, 0.03, -0.5, 0.5, BOTTOM);
      bench(x, y, a); if (i % 2) M.use(LAYER.POWDER, '#565d61').at(x, y, Math.cos(a), Math.sin(a), 0).box(1.35, 1.75, 0, 0.95, -0.2, 0.2, BOTTOM).use(LAYER.POWDER, '#7b9a4c').box(1.33, 1.77, 0.95, 1, -0.22, 0.22, 0);
    });
  }
  for (const [p, q, step] of [[[-54.2, -204.7], [-41.4, -211.7], 1.45]]) for (const r of along([p, q], step)) M.use(LAYER.STONE, '#3f4243').cyl(r[0], r[1], 0, 0.1, 0.17, 0.17, 12).cyl(r[0], r[1], 0.08, 0.2, 0.2, 0.27, 12).cyl(r[0], r[1], 0.2, 0.36, 0.27, 0.27, 12).cyl(r[0], r[1], 0.36, 0.5, 0.27, 0.16, 12).cyl(r[0], r[1], 0.5, 0.54, 0.16, 0.04, 12);
  // hoarding along the building site south of 笃学路
  for (const a of C.GEO.areas) {
    if (a.kind !== 'construction' || a.inCampus || Math.abs(ringArea(a.outer)) < 9000) continue;
    const r = ccw(a.outer), Q = C.part('', 'hoarding');
    r.forEach((p, i) => { const F = Face.between(Q, p, r[(i + 1) % r.length]); if (Math.hypot(p[0] - 150, p[1] + 200) > 700) return; F.M.use(LAYER.RIB, '#aeb3b3').box(0, F.len, 0, 2.3, -0.06, 0, BOTTOM).use(LAYER.POWDER, '#8d9394').box(0, F.len, 2.3, 2.38, -0.09, 0.03, 0); for (let s = 14; s < F.len - 8; s += 46) F.M.use(LAYER.POWDER, '#3f77b8').box(s, s + 5.4, 0.5, 2.1, 0, 0.05, BACK); for (let s = 0; s < F.len; s += 3.2) F.M.use(LAYER.POWDER, '#8d9394').box(s - 0.04, s + 0.04, 0, 2.3, -0.14, -0.06, TOP | BOTTOM); });
  }
}
