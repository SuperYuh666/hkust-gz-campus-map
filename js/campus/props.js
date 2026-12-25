// Street furniture: lamps, parked cars, gates, bus shelters, the carport beside the data centre, benches, bollards,
// flagpoles. Cars stand where the capture shows them (data/landscape.js) plus two rows it blurs; models and colours are
// generic. Lamp positions follow the streets at the usual spacing and are illustrative, as are barriers and benches.
import { LAYER, BACK, TOP, BOTTOM, LEFT, RIGHT, Face, along } from '../build/facade.js';
import { spline } from '../build/shape.js';
import { SpatialGrid, pointInRing, distToRing, distToSegment, ringArea } from '../geo-utils.js';
import { LANDSCAPE } from '../data/landscape.js';
import { PATHS, CROSSINGS, BOX, STARTS } from '../data/site-plan.js';
import { PARK } from '../data/park-plan.js';
import { SCOOTERS as COURT_ROWS, YARD_GATE } from '../data/court-plan.js';
import { ccw } from './campus.js';
import { H, shiftLine, ribbon, hatching } from './ground.js';

const POLE = '#5d656a', LIGHT = '#ffe2b4';
const hash = (a, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

export function buildProps(C) {
  const P = C.part('', 'props');
  lamps(C, P); cars(C); gates(C); shelters(C); carport(C); entrance(C, P); furniture(C, P);
  for (const [key, [x, y, a, b]] of Object.entries(STARTS)) { // look a little up, the more so the closer the building
    const top = C.bounds.get(key)?.max.y ?? C.anchors.get(key)?.h ?? 10, d = Math.hypot(a - x, b - y);
    C.walkSpawns.set(key, { x, y, yaw: Math.atan2(a - x, b - y), pitch: Math.min(0.3, Math.max(-0.04, Math.atan2(top * 0.4 - 1.7, d))) });
  }
}

// ------------------------------------------------------------------ lamps
/** Column with one arm (or two) over the road; a: direction the arm points to. */
export function streetLamp(M, x, y, a, h, { double = false, reach = 1.5 } = {}) {
  M.use(LAYER.PLAIN, POLE).cyl(x, y, 0, 0.5, 0.15, 0.13, 8).cyl(x, y, 0.5, h, 0.085, 0.05, 8, { top: false });
  for (const s of double ? [1, -1] : [1]) {
    const F = M.at(x, y, Math.cos(a) * s, Math.sin(a) * s, 0);
    F.use(LAYER.PLAIN, POLE).quad([0, h - 0.12, 0.035], [reach, h + 0.1, 0.03], [reach, h + 0.17, 0.03], [0, h - 0.03, 0.035]).quad([reach, h + 0.1, -0.03], [0, h - 0.12, -0.035], [0, h - 0.03, -0.035], [reach, h + 0.17, -0.03]).quad([0, h - 0.03, 0.035], [reach, h + 0.17, 0.03], [reach, h + 0.17, -0.03], [0, h - 0.03, -0.035]);
    F.use(LAYER.PLAIN, '#454c51').box(reach - 0.1, reach + 0.62, h + 0.08, h + 0.17, -0.15, 0.15, BOTTOM).use(LAYER.GLOW, LIGHT).box(reach, reach + 0.56, h + 0.05, h + 0.08, -0.11, 0.11, TOP);
  }
}
/** Low lamp for paths: slim post with a flat disc. */
function pathLamp(M, x, y, h = 3.5) {
  M.use(LAYER.PLAIN, '#4c5458').cyl(x, y, 0, h, 0.055, 0.045, 7, { top: false }).cyl(x, y, h - 0.02, h + 0.05, 0.3, 0.27, 14);
  M.use(LAYER.GLOW, LIGHT).cyl(x, y, h - 0.1, h - 0.02, 0.17, 0.24, 12, { top: false, bottom: true });
}

function lamps(C, P) {
  const M = P.M, near = new SpatialGrid(20), color = '#ffd3a0';
  let n = 0;
  const free = (x, y, gap, road = null) => {
    if (near.query(x, y).some((q) => Math.hypot(q[0] - x, q[1] - y) < gap) || C.groundAt(x, y) < -0.05 || C.nearRoad(x, y, 0.3, road)) return false;
    if (C.walkBlockers.query(x, y).some((it) => pointInRing(x, y, it.ring) || distToRing(x, y, it.ring) < 0.7)) return false;
    near.insertBox(x - gap, y - gap, x + gap, y + gap, [x, y]);
    return true;
  };
  for (const L of C.roadLines) {
    const inside = L.r.inCampus && /^(tertiary|service|residential|unclassified)$/.test(L.r.hw), city = !L.r.inCampus && /^(tertiary|secondary|primary)$/.test(L.r.hw);
    if ((!inside && !city) || L.w < 4.5 || L.i === 95) continue; // the car park has its lamps along the kerb
    const granite = L.i === 35 || L.i === 68, off = L.w / 2 + (granite ? 0.9 : 1), pts = along(spline(L.line, { step: 4, straight: 1e9 }), city ? 17 : 14, { inset: 5 });
    pts.forEach((p, i) => {
      if (L.i === 35 && p[0] > 44) return; // street.js
      const s = i % 2 ? 1 : -1, x = p[0] + p[3] * off * s, y = p[1] - p[2] * off * s, a = Math.atan2(p[2] * s, -p[3] * s);
      if (!free(x, y, 15, null)) return;
      const h = city ? 9.4 : 7.2; streetLamp(M, x, y, a, h, { double: city && i % 4 < 2, reach: city ? 2 : 1.4 }); n++;
      C.lampSpots.push({ x: x + Math.cos(a) * 1.7, y: y + Math.sin(a) * 1.7, h, r: city ? 26 : 20, color, power: city ? 1.5 : 1.15 });
    });
  }
  for (const [x, y] of [[320.6, 58.4], [333.4, 80], [346.4, 101.6]]) { streetLamp(M, x, y, -0.53, 7.2, { reach: 1.6 }); n++; C.lampSpots.push({ x: x + 1.7, y: y - 1, h: 7.2, r: 22, color, power: 1.15 }); }
  for (const [x, y] of PARK.lamps) if (free(x, y, 6)) { pathLamp(M, x, y); n++; C.lampSpots.push({ x, y, h: 3.4, r: 9.5, color: '#ffdcb0', power: 0.75 }); }
  for (const [kind, w, pts] of PATHS) {
    if (kind === 'steps' || w < 1.7) continue;
    along(spline(pts, { step: 2, straight: 1e9 }), 15, { inset: 6 }).forEach((p, i) => {
      const s = (i % 2 ? 1 : -1) * (w / 2 + 0.55), x = p[0] + p[3] * s, y = p[1] - p[2] * s;
      if (!free(x, y, 11)) return;
      pathLamp(M, x, y); n++; C.lampSpots.push({ x, y, h: 3.4, r: 9.5, color: '#ffdcb0', power: 0.75 });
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
export function car(M, x, y, a, seed, { type = null, tone = 1 } = {}) {
  const c = Math.cos(a), s = Math.sin(a), k = type || (hash(seed, 1) < 0.42 ? 'suv' : 'sedan'), suv = k === 'suv', l = suv ? 4.6 : 4.7, w = 1.84, top = suv ? 1.66 : 1.44, belt = suv ? 1.0 : 0.92, paint = PAINT[tone][Math.floor(hash(seed, 2) * PAINT[tone].length)];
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
  F.use(LAYER.PLAIN, '#24282b').box(l / 2 - 0.1, l / 2 + 0.01, 0.3, 0.52, -0.6, 0.6, 0);
  for (const q of [-l * 0.3, l * 0.31]) for (const t of [-1, 1]) {
    const p = (d) => [x + q * c - d * s * t, y + q * s + d * c * t, 0.33];
    M.use(LAYER.PLAIN, '#1c1e20').tube([p(w / 2 - 0.24), p(w / 2 + 0.005)], 0.33, 14); M.use(LAYER.PLAIN, '#a9aeb1').tube([p(w / 2 - 0.02), p(w / 2 + 0.015)], 0.19, 10);
  }
}
/** Box truck. */
function truck(M, x, y, a) {
  const F = M.at(x, y, Math.cos(a), Math.sin(a), 0);
  F.use(LAYER.PANEL, '#e9ebea').box(-3.1, 1.3, 0.9, 3.1, -1.08, 1.08, 0).use(LAYER.GLOSS, '#e4e7e7').box(1.4, 2.95, 0.45, 2.15, -0.98, 0.98, 0).use(LAYER.GLOSS, '#22282c').box(2.2, 2.97, 1.25, 2.02, -0.9, 0.9, BACK | BOTTOM).use(LAYER.PLAIN, '#2c3033').box(-3, 2.8, 0.5, 0.9, -0.6, 0.6, 0);
  for (const q of [-2.1, 2.1]) for (const t of [-1, 1]) { const c = Math.cos(a), s = Math.sin(a), p = (d) => [x + q * c - d * s * t, y + q * s + d * c * t, 0.42]; M.use(LAYER.PLAIN, '#1c1e20').tube([p(0.7), p(1)], 0.42, 14); }
}
/** Electric scooter, as they stand in rows by the thousand. */
function scooter(M, x, y, a, seed) {
  const c = Math.cos(a), s = Math.sin(a), F = M.at(x, y, c, s, 0), tone = ['#2b2f33', '#8c2f2f', '#d9dcdc', '#2f5a7d', '#6f7579', '#c7a24a'][Math.floor(hash(seed, 5) * 6)];
  for (const q of [-0.6, 0.62]) M.use(LAYER.PLAIN, '#1d1f21').tube([[x + q * c - 0.05 * s, y + q * s + 0.05 * c, 0.23], [x + q * c + 0.05 * s, y + q * s - 0.05 * c, 0.23]], 0.23, 10);
  M.at(x, y, c, s, 0); F.use(LAYER.GLOSS, tone).box(-0.75, 0.05, 0.34, 0.66, -0.14, 0.14, BOTTOM).box(-0.1, 0.42, 0.24, 0.33, -0.15, 0.15, 0).quad([0.4, 0.3, 0.16], [0.62, 0.95, 0.12], [0.62, 0.95, -0.12], [0.4, 0.3, -0.16]).quad([0.5, 0.3, -0.16], [0.7, 0.95, -0.12], [0.7, 0.95, 0.12], [0.5, 0.3, 0.16]).use(LAYER.PLAIN, '#1f2224').box(-0.72, 0, 0.66, 0.76, -0.13, 0.13, BOTTOM).box(0.55, 0.62, 0.92, 1.02, -0.32, 0.32, 0);
}

const ROWS = [ // rows the capture blurs: first car, last car, heading (degrees), share of bays taken
  [[-211, -131.6], [-161, -164.4], 57, 0.8], [[-44, -225.6], [-13, -243.4], 59, 0.85], [[325.6, 57.4], [342, 84.6], -31, 0.3],
];
const SCOOTERS = [[[-138.6, -271], [-106, -288], 63], [[-199.4, -236], [-180.6, -247], 60]];

function cars(C) {
  const P = C.part('', 'cars'), M = P.M, put = [];
  const clear = (x, y, d) => !put.some((q) => Math.hypot(q[0] - x, q[1] - y) < d) && !C.walkBlockers.query(x, y).some((it) => pointInRing(x, y, it.ring) || distToRing(x, y, it.ring) < 1.2);
  const add = (x, y, a, tone) => { if (!clear(x, y, 2.1)) return; put.push([x, y]); car(M, x, y, a, x * 1.3 + y * 0.7, { tone }); };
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
  for (const [x, y, a, b] of LANDSCAPE.cars) if (inBay(x, y) || inLane(x, y, a) || (!C.onGrass(x, y) && !C.nearRoad(x, y, 0) && !(x < -125 && y < -220))) add(x, y, a, b < 95 ? 0 : b < 148 ? 1 : 2);
  for (const [p, q, deg, share] of ROWS) { const F = Face.between(P, p, q); for (let s = 0; s <= F.len; s += 2.62) { const [x, y] = F.pt(s); if (hash(x, y) < share) add(x, y, (deg + (hash(y, x) < 0.6 ? 0 : 180) + 2.4 * (hash(x + 3, y) - 0.5)) * (Math.PI / 180), Math.floor(hash(x, y + 9) * 3)); } }
  truck(M, 350.6, 101.2, -0.56);
  for (const [p, q, deg] of SCOOTERS) { const F = Face.between(P, p, q); for (let s = 0; s <= F.len; s += 0.72) if (hash(s, p[0]) < 0.82) { const [x, y] = F.pt(s, 0.3 * (hash(s, 7) - 0.5)); scooter(M, x, y, (deg + 14 * (hash(s, 3) - 0.5)) * (Math.PI / 180), s + p[0]); } }
  for (const line of COURT_ROWS) { // marked places south of D2A
    M.use(LAYER.PLAIN, '#e4e2dc'); ribbon(M, line, 0.08, H.mark);
    for (const p of along(line, 0.76)) {
      M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.PLAIN, '#e4e2dc').quad([-0.03, H.mark, 2], [0.03, H.mark, 2], [0.03, H.mark, 0], [-0.03, H.mark, 0]);
      if (hash(p[4], line[0][0]) < 0.8) scooter(M, p[0] + p[3] * 1 + p[2] * 0.38, p[1] - p[2] * 1 + p[3] * 0.38, Math.atan2(p[2], -p[3]) + 0.2 * (hash(p[4], 3) - 0.5), p[4] + p[0]);
    }
  }
  for (const [x, y, deg] of YARD_GATE.vans) add(x, y, (deg * Math.PI) / 180, 2);
}

// ------------------------------------------------------------------ gates, shelters
/** Guard booth: dark frame, flat roof, glass on three sides. */
function booth(C, P, x, y, a, { l = 5.4, d = 3.4, h = 3.1, tone = '#4a4642', key = '' } = {}) {
  const c = Math.cos(a), s = Math.sin(a), F = new Face(P, x - (c * l) / 2, y - (s * l) / 2, c, s, l), M = F.M;
  M.use(LAYER.PANEL, tone).box(-0.35, l + 0.35, h - 0.28, h, -d - 0.35, 0.35, 0).use(LAYER.STONE, '#8d8b86').box(0, l, 0, 0.85, -d, 0, BOTTOM);
  for (const u of [0.08, l * 0.5, l - 0.08]) for (const t of [-0.08, -d + 0.08]) F.M.use(LAYER.PANEL, tone).box(u - 0.08, u + 0.08, 0.8, h - 0.28, t - 0.08, t + 0.08, TOP | BOTTOM);
  const T = F.T.use(150, '#33444a'); T.rect(0.1, l - 0.1, 0.85, h - 0.28, -0.08); for (const [p, q] of [[F.pt(l, 0), F.pt(l, -d)], [F.pt(l, -d), F.pt(0, -d)], [F.pt(0, -d), F.pt(0, 0)]]) Face.between(P, p, q).T.rect(0.1, Math.hypot(p[0] - q[0], p[1] - q[1]) - 0.1, 0.85, h - 0.28, -0.08);
  C.solid(key, [F.pt(0, 0), F.pt(l, 0), F.pt(l, -d), F.pt(0, -d)], 0, h);
  C.lampSpots.push({ x, y, h: h - 0.4, r: 9, color: '#ffe9c8', power: 1.1 });
}
/** Lift gate: housing with a striped boom across half the road. */
function barrier(M, x, y, a, len) {
  const F = M.at(x, y, Math.cos(a), Math.sin(a), 0);
  F.use(LAYER.PANEL, '#d8a23a').box(-0.18, 0.18, 0, 1.05, -0.16, 0.16, BOTTOM);
  for (let i = 0; i < Math.round(len / 0.7); i++) F.use(LAYER.PLAIN, i % 2 ? '#c9372f' : '#eceeee').box(0.15 + i * 0.7, 0.15 + (i + 1) * 0.7, 0.86, 0.96, -0.04, 0.04, LEFT | RIGHT);
}

function gates(C) {
  { // gate house on the drive between D2 and D4
    const Q = C.part('', 'yardgate'), [x, y, deg, l, d] = YARD_GATE.booth;
    booth(C, Q, x, y, (deg * Math.PI) / 180, { l, d, h: 3 }); for (const [a, b, dir, len] of YARD_GATE.barriers) barrier(Q.M, a, b, (dir * Math.PI) / 180, len);
  }
  const refs = new Map();
  for (const p of C.GEO.pois) { const t = p.tags; if (p.inCampus && t.ref && (t.entrance || t.barrier)) refs.set(t.ref, [...(refs.get(t.ref) || []), p]); }
  for (const f of C.FEATURES.filter((q) => q.gate)) {
    const ps = refs.get(f.gate); if (!ps) continue;
    const x = ps.reduce((s, p) => s + p.x, 0) / ps.length, y = ps.reduce((s, p) => s + p.y, 0) / ps.length, P = C.part(f.key), M = P.M;
    C.anchors.set(f.key, { x, y, h: 7.5 });
    if (f.gate === '1') { // the main entrance has no gate building: a booth, three flagpoles, low walls and a boulder
      booth(C, P, -157.4, -232.2, -0.56, { l: 4.6, d: 4.2, key: f.key });
      [['#b3272d', 12.4], ['#b3272d', 11.4], ['#e5e7e6', 11.4]].forEach(([tone, h], i) => {
        const px = -166.3 + i * 1.95, py = -239.3 - i * 1.08;
        M.use(LAYER.STONE, '#cfcdc7').cyl(px, py, 0, 0.35, 0.6, 0.55, 14).use(LAYER.GLOSS, '#d9dddd').cyl(px, py, 0.35, h, 0.075, 0.04, 9).cyl(px, py, h, h + 0.14, 0.08, 0.02, 8);
        M.use(LAYER.STUCCO, tone); const w = (u) => 0.16 * Math.sin(u * 5 + i) * u; for (const flip of [false, true]) M.grid(8, 3, (u, v) => { const d = 0.05 + u * 2.3; return [px + d * 0.86 + w(u) * 0.5, py - d * 0.5 + w(u) * 0.86, h - 1.7 + v * 1.55 - 0.14 * u * u]; }, { flip });
      });
      // light granite between the lanes, dark inlays in the paving of the two squares
      M.use(LAYER.SLABS, '#b4b7bb').cap(ccw([[-161.4, -247.6], [-148.3, -255.6], [-130.5, -226.2], [-138, -219.5], [-147.5, -220.5], [-155.6, -237]]), [], H.road + 0.012, { ang: -0.52 });
      M.use(LAYER.STONE, '#5f5d5b');
      for (const q of [[[-186.6, -238.8], [-174.6, -246.2], [-166.8, -250.8]], [[-174.6, -246.2], [-176.8, -250.6]], [[-169.6, -249.2], [-167.2, -245.2], [-163.4, -247.4], [-156.4, -235.2]], [[-139, -241.8], [-147.2, -256.9], [-143, -259.6], [-145.3, -263.7], [-131, -272.4]], [[-139.6, -267], [-142.4, -271.8]]]) ribbon(M, q, 0.46, H.path + 0.016);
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
    { const p = side(0, -7), q = side(0, 7); M.use(LAYER.PLAIN, '#dfe2e2').sweep([p, q], [[0.05, 0.86], [0.05, 0.94], [-0.05, 0.94], [-0.05, 0.86], [0.05, 0.86]], { caps: true }); for (const r of along([p, q], 0.5)) M.at(r[0], r[1], r[2], r[3], 0).box(-0.02, 0.02, 0, 0.88, -0.02, 0.02, TOP | BOTTOM); }
    const r = []; for (let i = 0; i < 12; i++) r.push([at[0] + Math.cos((i / 6) * Math.PI) * (w + 8), at[1] + Math.sin((i / 6) * Math.PI) * (w + 8)]);
    C.noTrees.insertBox(at[0] - w - 8, at[1] - w - 8, at[0] + w + 8, at[1] + w + 8, { ring: r });
  }
}

/** Gate 2 on 笃学路: booth east of the road, median with the barrier housings, stop line. Placed on the capture. */
function gateTwo(C, P, key) {
  const M = P.M, c = Math.cos(1.034), s = Math.sin(1.034);
  booth(C, P, 14.6, -338.2, 1.034, { l: 8.6, d: 5.8, h: 3.3, tone: '#4b4540', key });
  const line = [[4, -333.4], [7.9, -326.6]], F = Face.between(P, ...line);
  M.use(LAYER.CONCRETE, '#cfccc4').sweep(line, [[0.62, 0], [0.62, 0.16], [-0.62, 0.16], [-0.62, 0]], { caps: true });
  M.use(LAYER.PLAIN, '#e0b13c').sweep(line, [[0.63, 0.02], [0.63, 0.15], [0.62, 0.15], [0.62, 0.02]], {}).sweep(line, [[-0.62, 0.02], [-0.62, 0.15], [-0.63, 0.15], [-0.63, 0.02]], {});
  for (const u of [1.6, F.len - 1.6]) { const [x, y] = F.pt(u, 0); barrier(M, x, y, 1.034 + (u < 3 ? -Math.PI / 2 : Math.PI / 2), 5.6); }
  const paint = '#e4e4de', axis = (q, d) => shiftLine(q, d);
  for (const q of [[[14.2, -313.8], [8.3, -325.9]], [[3.6, -334.2], [-1.5, -343.1]]]) { M.use(LAYER.PLAIN, '#d8b45c'); for (const d of [-0.15, 0.15]) ribbon(M, axis(q, d), 0.12, H.mark); M.use(LAYER.PLAIN, paint); for (const d of [-3.3, 3.3]) for (const p of along(axis(q, d), 4.5, { inset: 1 })) M.at(p[0], p[1], p[2], p[3], 0).quad([-1, H.mark, 0.07], [1, H.mark, 0.07], [1, H.mark, -0.07], [-1, H.mark, -0.07]); }
  M.use(LAYER.PLAIN, paint); ribbon(M, [[-8.2, -339.4], [-1.6, -343.3]], 0.36, H.mark);
  for (const [x, y] of [[-6.1, -338.4], [-2.7, -340.4]]) for (const [p, q] of [[[-1.5, 0.75], [1.5, 0]], [[1.5, 0], [-1.5, -0.75]], [[-1.5, -0.75], [-1.5, 0.75]]]) ribbon(M, [p, q].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]), 0.2, H.mark);
  hatching(M, BOX, '#c08a58', 2.1);
}

function shelters(C) {
  const key = 'BUS', P = C.part(key), M = P.M, stops = C.GEO.pois.filter((p) => p.tags.highway === 'bus_stop' && (p.tags.name || '').startsWith('香港科技大学'));
  stops.forEach((q, i) => {
    let best = 1e9, a = 0, away = [0, 1], off = 0;
    for (const L of C.roadLines) for (let k = 1; k < L.line.length; k++) { const [ax, ay] = L.line[k - 1], [bx, by] = L.line[k], d = distToSegment(q.x, q.y, ax, ay, bx, by); if (d < best) { best = d; a = Math.atan2(by - ay, bx - ax); const s = Math.sign((q.x - ax) * (by - ay) - (q.y - ay) * (bx - ax)) || 1, n = Math.hypot(bx - ax, by - ay); away = [((by - ay) / n) * s, (-(bx - ax) / n) * s]; off = Math.max(0, L.w / 2 + 2.6 - d); if (s < 0) a += Math.PI; } }
    // open side to the road (behind the shelter lies the pavement)
    const x = q.x + away[0] * off, y = q.y + away[1] * off, c = -Math.cos(a), s = -Math.sin(a), F = new Face(P, x - c * 5, y - s * 5, c, s, 10);
    F.M.use(LAYER.PANEL, '#3f464b').box(-0.4, 10.4, 2.75, 2.98, -1.6, 1.2, 0).use(LAYER.PLAIN, '#565e63'); for (const u of [0.1, 3.4, 6.6, 9.9]) F.M.box(u - 0.06, u + 0.06, 0, 2.75, -1.35, -1.23, TOP | BOTTOM);
    F.T.use(0, '#cfdcde'); F.T.rect(0.2, 6.5, 0.35, 2.5, -1.28); F.M.use(LAYER.TIMBER, '#8a6a52').box(1, 6, 0.42, 0.5, -1.1, -0.65, 0).use(LAYER.PLAIN, '#565e63'); for (const u of [1.4, 5.6]) F.M.box(u - 0.04, u + 0.04, 0, 0.42, -1, -0.75, TOP | BOTTOM);
    F.M.use(LAYER.PLAIN, '#2c3135').box(6.9, 9.6, 0.3, 2.45, -1.34, -1.2, 0).use(LAYER.GLOW, '#dfe9ee').box(7, 9.5, 0.4, 2.35, -1.2, -1.18, BACK); F.M.use(LAYER.PLAIN, '#40474c').box(-1.3, -1.2, 0, 3.6, -0.6, -0.5, TOP | BOTTOM).use(LAYER.PLAIN, '#2b5fa6').box(-1.65, -0.85, 2.3, 3.6, -0.58, -0.52, 0);
    F.M.use(LAYER.PAVERS, '#c3bfb6').box(-1.8, 10.8, -0.04, 0.12, -1.9, 1.6, BOTTOM);
    C.solid(key, [F.pt(0, 1.2), F.pt(10, 1.2), F.pt(10, -1.5), F.pt(0, -1.5)].reverse(), 2.7, 3, { walk: false }); C.lampSpots.push({ x, y, h: 2.7, r: 8, color: '#eaf1ff', power: 1.1 });
    C.noTrees.insertBox(x - 6, y - 6, x + 6, y + 6, { ring: ccw([F.pt(-1, 3), F.pt(11, 3), F.pt(11, -3), F.pt(-1, -3)]) });
    if (!i) C.anchors.set(key, { x, y, h: 6 });
  });
}

/** Long white roof over the parking bays west of the data centre. */
function carport(C) {
  const P = C.part('', 'carport'), M = P.M, line = [[335.2, 51], [351.5, 78.6], [371, 111.4]], lot = ccw([[321.9, 56.2], [342.4, 90.6], [357.6, 116], [361, 118], [374.4, 112], [338, 49], [330, 52.6]]);
  M.use(LAYER.ASPHALT, '#8d9092').cap(lot, [], H.road + 0.012);
  M.use(LAYER.STONE, '#cfcdc6').sweep([[321.8, 56], [342.3, 90.6], [357.5, 116.2]], [[0.08, 0], [0.08, H.path + 0.05], [-0.08, H.path + 0.05], [-0.08, 0]], { caps: true });
  M.use(LAYER.GRASS, '#7a8a52'); ribbon(M, [[318.6, 53.4], [331.6, 75.6], [350, 107]], 3.2, H.path + 0.01);
  C.paved.push({ ring: lot, holes: [] });
  for (const [x, y] of [[321.3, 58.6], [324.2, 64], [327.2, 69.2], [330.3, 74.4], [333.2, 79.4], [335.7, 83.6], [338.8, 88.8], [341.4, 93], [344.4, 98.2], [347.6, 103.4]]) C.farTrees.push([x, y, 3.1 + 0.9 * hash(x, y), 1 + 0.35 * hash(y, x)]);
  { // fire lane: no parking
    const c = Math.cos(-0.52), s = Math.sin(-0.52), at = (u, v) => [331.4 + u * c - v * s, 56.8 + u * s + v * c], o = [[-2, -1.35], [2, -1.35], [2, 1.35], [-2, 1.35]].map((q) => at(...q));
    M.use(LAYER.PLAIN, '#dcb245'); for (let i = 0; i < 4; i++) ribbon(M, [o[i], o[(i + 1) % 4]], 0.14, H.mark + 0.01);
    [['消防通道', 0.55], ['禁止占用', -0.6]].forEach(([t, v]) => { const p = at(0, v); C.lettering.line(t, { p: [p[0], p[1], H.mark + 0.012], r: [c, s, 0], u: [-s, c, 0], size: 0.86, color: '#dcb245', depth: 0.004 }); });
  }
  M.use(LAYER.PANEL, '#eceeed').sweep(line, [[2.6, 2.62], [2.6, 2.8], [-2.5, 3.12], [-2.5, 2.94], [2.6, 2.62]], { caps: true });
  for (const p of along(line, 5.4, { inset: 0.6 })) { const F = M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.PLAIN, '#d5dada').box(-0.08, 0.08, 0, 2.7, 1.6, 1.76, TOP | BOTTOM); F.quad([-0.05, 2.5, 1.7], [0.05, 2.5, 1.7], [0.05, 2.84, -2.1], [-0.05, 2.84, -2.1]); C.addBlocker([[-0.2, 1.5], [0.2, 1.5], [0.2, 1.9], [-0.2, 1.9]].map(([u, t]) => [p[0] + p[2] * u + p[3] * t, p[1] + p[3] * u - p[2] * t]), 0); }
  M.use(LAYER.PLAIN, '#e6e6e0'); for (const p of along(line, 2.6)) M.at(p[0], p[1], p[2], p[3], 0).quad([-0.05, H.mark, 2.6], [0.05, H.mark, 2.6], [0.05, H.mark, -2.5], [-0.05, H.mark, -2.5]);
  ribbon(M, shiftLine(line, -2.5), 0.1, H.mark - 0.004);
  C.solid('', ccw([...shiftLine(line, 2.5), ...shiftLine(line, -2.5).reverse()]), 2.6, 3.1, { walk: false, pick: false });
}

/** Marked crossings of the main entrance and road signs along 笃学路. */
function entrance(C, P) {
  const M = P.M;
  for (const [a, b, l] of CROSSINGS) {
    const F = Face.between(P, a, b), m = F.M.use(LAYER.PLAIN, '#e6e6e0'); for (let s = 0.2; s < F.len - 0.4; s += 1.05) m.quad([s, H.mark + 0.004, l / 2], [s + 0.5, H.mark + 0.004, l / 2], [s + 0.5, H.mark + 0.004, -l / 2], [s, H.mark + 0.004, -l / 2]);
  }
  for (const [x, y, deg] of [[-82, -314.6, -29], [140, -441.6, -29]]) { // blue name boards
    const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180), F = M.at(x, y, -s, c, 0);
    M.use(LAYER.PLAIN, '#a9afb2').cyl(x, y, 0, 6.6, 0.12, 0.09, 10); M.at(x, y, -s, c, 0); F.box(0, 3.6, 5.6, 5.72, -0.06, 0.06, 0).box(0, 3.6, 6.3, 6.42, -0.06, 0.06, 0).use(LAYER.PLAIN, '#2560ac').box(0.7, 3.9, 4.9, 6.9, 0.06, 0.1, 0).use(LAYER.PLAIN, '#dfe5ea').box(0.7, 3.9, 4.9, 6.9, -0.02, 0.06, 0);
    C.lettering.line('笃学路', { p: [x - s * 2.3 + c * 0.115, y + c * 2.3 + s * 0.115, 6.12], r: [-s, c, 0], u: [0, 0, 1], size: 0.72, color: '#f4f6f8', depth: 0.02 });
    C.lettering.line('Duxue Rd', { p: [x - s * 2.3 + c * 0.115, y + c * 2.3 + s * 0.115, 5.36], r: [-s, c, 0], u: [0, 0, 1], size: 0.42, color: '#f4f6f8', depth: 0.02 });
  }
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
      bench(x, y, a); if (i % 2) M.use(LAYER.PLAIN, '#565d61').at(x, y, Math.cos(a), Math.sin(a), 0).box(1.35, 1.75, 0, 0.95, -0.2, 0.2, BOTTOM).use(LAYER.PLAIN, '#7b9a4c').box(1.33, 1.77, 0.95, 1, -0.22, 0.22, 0);
    });
  }
  for (const [p, q, step] of [[[-53, -202], [-40.4, -211.2], 1.4], [[-168, -250.4], [-157, -244], 1.5], [[-149.8, -264], [-147.6, -254], 1.5]]) for (const r of along([p, q], step)) M.use(LAYER.STONE, '#6b6f71').cyl(r[0], r[1], 0, 0.75, 0.11, 0.11, 10).cyl(r[0], r[1], 0.75, 0.82, 0.13, 0.08, 10);
  // hoarding along the building site south of 笃学路
  for (const a of C.GEO.areas) {
    if (a.kind !== 'construction' || a.inCampus || Math.abs(ringArea(a.outer)) < 9000) continue;
    const r = ccw(a.outer), Q = C.part('', 'hoarding');
    r.forEach((p, i) => { const F = Face.between(Q, p, r[(i + 1) % r.length]); if (Math.hypot(p[0] - 150, p[1] + 200) > 700) return; F.M.use(LAYER.RIB, '#aeb3b3').box(0, F.len, 0, 2.3, -0.06, 0, BOTTOM).use(LAYER.PLAIN, '#8d9394').box(0, F.len, 2.3, 2.38, -0.09, 0.03, 0); for (let s = 14; s < F.len - 8; s += 46) F.M.use(LAYER.PLAIN, '#3f77b8').box(s, s + 5.4, 0.5, 2.1, 0, 0.05, BACK); for (let s = 0; s < F.len; s += 3.2) F.M.use(LAYER.PLAIN, '#8d9394').box(s - 0.04, s + 0.04, 0, 2.3, -0.14, -0.06, TOP | BOTTOM); });
  }
}
