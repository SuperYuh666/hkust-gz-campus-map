// 嗨呗天地 · High Bay: the two-storey exhibition hall of the Red Bird Maker Space (红鸟学创空间, reMIX studio, 2022)
// on the ground floor of W1, at the wing's garden end. The layout follows reMIX's functional axonometric and the
// photographs published on gooood (references only; no imagery ships with this app): a long double-height void
// wrapped by a first-floor platform, a turquoise stair with bleachers rising to it, a column wrapped in an LED
// screen, a floor track for self-driving vehicles (UGV), a drone net (UAV) and a glass pool for underwater robots
// (UUV). Positions and sizes are estimates fitted into the garden end of W1; furniture is generic.
import * as THREE from 'three';
import { Mesher } from '../build/mesher.js';
import { LAYER, TONE, LEFT, RIGHT, TOP, BOTTOM, along } from '../build/facade.js';
import { surfaceMaterial } from '../materials/surfaces.js';
import { clearMaterial, daylightMaterial } from '../materials/glass.js';
import { campusLit } from '../render/chunks.js';
import { pointInRing, distToRing, offsetRing } from '../geo-utils.js';
import { ccw, cw } from './campus.js';

const KEY = 'HIGHBAY';
// Paint and materials as the published photographs show them: turquoise and white, a pale poured floor, brushed steel, aluminium cabinets.
const TURQ = '#5fb0c0', TURQ_FLOOR = '#74bdca', WHITE = '#ecebe8', PALE = '#d9d5d0', ALU = '#d3d7d8', DARK = '#2b3035';

// Hall frame: a runs along the hall (north end -> south end, about 33 m), b from the back wall (b = 0, towards the rest
// of W1) to the glazed garden front (about 19 m). Metres; heights above the ground floor.
const Z2 = 4.8, SLAB = 0.95, EDGE = 0.45, CEIL = 9.05; // upper floor, depth of its luminous ceiling and of its rim behind the glass, ceiling
const VOID = { a0: -12.6, a1: 8, b0: 4.6, b1: 15.2, r: 3.2 };
const STAIR = { a0: -0.4, a1: 8, b0: 4.75, b1: 7.45, n: 28 };
const BLEACH = { a0: 2.6, a1: 8, b0: 7.45, b1: 15.2, n: 5, h: 0.48 };
const WALL_S = { a0: 8, a1: 8.3 }; // the tall wall behind the bleachers, and the arch wall under the south platform
const ARCH = { b0: 1.55, b1: 4.45, h: 3.4, r: 1.1 };
const COL = { a: -3.4, b: 10.6, r: 0.8 };
const NET = { a0: -12, a1: -8.2, b0: 5.6, b1: 10.4, h: 8.0 };
const POOL = { a: -9.4, b: 12.9, ra: 2.2, rb: 1.5, h: 1.1 };
const ARENA = { a0: 9.9, a1: 15.1, b0: 6.4, b1: 13.6 };
const DOOR = { a0: -4.6, a1: -0.4, h: 3.1 };
const GATE = { b: 3.7, w: 2.4, z: 6.22, h: 2.7 }; // door in the south glass where the covered walkway from the administration building arrives (data/walk-plan.js)
const STEPS = { a0: 13.15, b0: 2.2, b1: 5.2, n: 8, d: 0.28 }; // from its landing down to the upper floor
const SIDE = { b0: 6.9, b1: 10.1, h: 2.75 }; // doors below it, under a thin canopy
const SHELF = { a0: -10.8, a1: 3.6 }; // display cabinets and the LED strip along the back wall
const BACK = 0.25; // back wall, in front of the rest of W1
const bulge = (a) => 1.5 * Math.exp(-(((a + 4.6) / 3) ** 2)); // the platform edge swells into the void
// Turquoise floor around the foot of the bleachers and the column, and the UGV track loop (a, b): out through the
// arch, around the robot arena under the south platform, back along the wall and round the column.
const TURQ_ZONE = [[8.2, 15.4], [2.4, 15.4], [0.2, 15.1], [-1.8, 14.4], [-3.9, 13.4], [-5.4, 11.8], [-5.6, 9.6], [-4.6, 7.9],
  [-2.7, 6.9], [-1.1, 5.6], [-0.6, 4.6], [8.2, 4.6]];
const TRACK = [[-6.6, 3.0], [-2, 2.3], [2.5, 2.2], [7.4, 2.4], [9.6, 2.5], [14, 2.9], [15.9, 5.4], [15.9, 14.2], [14.4, 16.4],
  [10.4, 16.4], [9.2, 14.2], [9.1, 6.6], [8.7, 4.2], [6, 3.9], [0.4, 4.0], [-1.4, 4.5], [-2.7, 6.6], [-0.7, 10.2],
  [-1.5, 13.2], [-3.9, 14.2], [-6.1, 13], [-6.7, 9.6], [-7.3, 5.2]];

function arc(ca, cb, r, d0, d1, steps = 12) {
  const out = [];
  for (let i = 0; i <= steps; i++) { const t = ((d0 + ((d1 - d0) * i) / steps) * Math.PI) / 180; out.push([ca + Math.cos(t) * r, cb + Math.sin(t) * r]); }
  return out;
}

/** Closed outline through the points, rounded with quadratic curves between the middles of its edges. */
function smoothRing(pts, steps = 7) {
  const n = pts.length, mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], out = [];
  for (let i = 0; i < n; i++) {
    const a = mid(pts[(i + n - 1) % n], pts[i]), c = pts[i], b = mid(c, pts[(i + 1) % n]);
    for (let k = 0; k < steps; k++) { const t = k / steps, u = 1 - t; out.push([0, 1].map((j) => u * u * a[j] + 2 * u * t * c[j] + t * t * b[j])); }
  }
  return out;
}

// ---------------------------------------------------------------- drawings: LED screens, nets
function canvasTexture(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const wash = (g, w, h, ...stops) => { const f = g.createLinearGradient(0, 0, w, h); stops.forEach((c, i) => f.addColorStop(i / (stops.length - 1), c)); g.fillStyle = f; g.fillRect(0, 0, g.canvas.width, g.canvas.height); };
/** Points joined to their neighbours, bright where they are close: the kind of picture such screens show between two programmes. */
function network(g, w, h, n, reach, seed, line, dot) {
  const r = rnd(seed), P = Array.from({ length: n }, () => [r() * w, h * (0.5 + (r() + r() + r() - 1.5) * 0.62), r()]);
  g.lineWidth = 1.6;
  for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) { const d = Math.hypot(P[i][0] - P[k][0], P[i][1] - P[k][1]); if (d < reach) { g.strokeStyle = `rgba(${line},${(0.55 * (1 - d / reach)).toFixed(3)})`; g.beginPath(); g.moveTo(P[i][0], P[i][1]); g.lineTo(P[k][0], P[k][1]); g.stroke(); } }
  for (const [x, y, q] of P) { const R = 1.5 + 4 * q * q, f = g.createRadialGradient(x, y, 0, x, y, R * 3.2); f.addColorStop(0, `rgba(${dot},1)`); f.addColorStop(0.3, `rgba(${dot},0.75)`); f.addColorStop(1, `rgba(${dot},0)`); g.fillStyle = f; g.fillRect(x - R * 3.2, y - R * 3.2, R * 6.4, R * 6.4); }
}

const ledColumn = () => canvasTexture(1024, 1024, (g, w, h) => {
  wash(g, 0, h, '#f3fbfd', '#bfeaf2', '#54bfd6', '#1f7fae', '#e9f7fa');
  g.lineCap = 'round';
  for (let i = 0; i < 26; i++) { // ribbons of light winding round the column
    const y0 = h * (0.30 + i * 0.019), k = 40 + 26 * Math.sin(i * 0.9); g.strokeStyle = i % 5 ? `rgba(255,255,255,${(0.10 + 0.012 * i).toFixed(3)})` : 'rgba(18,86,128,0.35)'; g.lineWidth = i % 5 ? 3 : 7;
    g.beginPath(); for (let x = 0; x <= w; x += 8) { const t = (x / w) * Math.PI * 2, y = y0 + k * Math.sin(t + i * 0.07) + 22 * Math.sin(2 * t + i * 0.21); if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
  }
  g.fillStyle = '#12465f'; g.font = '600 74px "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center';
  for (const cx of [w * 0.25, w * 0.75]) { g.save(); g.translate(cx, h * 0.5); g.scale(1, 1024 / 1024); g.rotate(-Math.PI / 2); g.fillStyle = '#ffffff'; g.fillText('MAKERSPACE', 0, 26); g.restore(); }
});
const ledScreen = () => canvasTexture(768, 1152, (g, w, h) => {
  wash(g, w, h, '#071521', '#0e3350', '#1b6a94');
  const f = g.createRadialGradient(w / 2, h * 0.42, 20, w / 2, h * 0.42, w * 0.62); f.addColorStop(0, 'rgba(126,216,240,0.55)'); f.addColorStop(1, 'rgba(126,216,240,0)'); g.fillStyle = f; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(150,220,240,0.12)'; g.lineWidth = 1.5; for (let i = 0; i < 32; i++) { g.beginPath(); g.moveTo(0, i * 38); g.lineTo(w, i * 38); g.moveTo(i * 38, 0); g.lineTo(i * 38, h); g.stroke(); }
  g.translate(w / 2, h * 0.42); g.rotate(0.22); g.lineCap = 'round'; // line drawing of a quadcopter
  const arm = (a) => { g.save(); g.rotate(a); g.fillStyle = '#d7e4ea'; g.beginPath(); g.moveTo(-15, 0); g.lineTo(-9, -235); g.lineTo(9, -235); g.lineTo(15, 0); g.fill(); g.strokeStyle = 'rgba(190,240,250,0.9)'; g.lineWidth = 3; g.beginPath(); g.arc(0, -235, 118, 0, 7); g.stroke(); g.lineWidth = 1.2; for (const r of [104, 88, 46]) { g.beginPath(); g.arc(0, -235, r, 0, 7); g.stroke(); } g.fillStyle = 'rgba(210,245,252,0.20)'; g.beginPath(); g.arc(0, -235, 116, 0, 7); g.fill(); g.fillStyle = '#f2f7f9'; g.save(); g.translate(0, -235); g.rotate(a * 1.7 + 0.5); g.beginPath(); g.ellipse(0, 0, 112, 9, 0, 0, 7); g.fill(); g.restore(); g.fillStyle = '#2a3b46'; g.beginPath(); g.arc(0, -235, 17, 0, 7); g.fill(); g.restore(); };
  for (const a of [0.78, 2.36, 3.93, 5.5]) arm(a);
  g.fillStyle = '#eef4f6'; g.beginPath(); g.ellipse(0, 0, 66, 104, 0, 0, 7); g.fill(); g.fillStyle = '#c3d3da'; g.beginPath(); g.ellipse(0, 12, 42, 70, 0, 0, 7); g.fill(); g.fillStyle = '#ef8a2c'; g.fillRect(-24, 52, 48, 16); g.fillStyle = '#17242c'; g.beginPath(); g.arc(0, -78, 17, 0, 7); g.fill(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = 'rgba(255,255,255,0.88)'; g.fillRect(64, h - 150, w * 0.5, 14); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(64, h - 112, w * 0.36, 9); g.fillRect(64, h - 90, w * 0.42, 9);
});
const ledStrip = () => canvasTexture(4096, 320, (g, w, h) => { wash(g, w, h, '#0a1c3c', '#123f77', '#2a2f74', '#0f4d7d', '#0a1c3c'); network(g, w, h, 620, 92, 5, '150,200,255', '215,235,255'); network(g, w, h, 90, 130, 9, '255,120,130', '255,150,150'); });
/** Net of square meshes: `cells` across the picture, the twine `px` wide; `skew` turns them into the lozenges of woven wire. */
const netTexture = (cells, px, skew = false) => canvasTexture(256, 256, (g, w) => {
  g.clearRect(0, 0, w, w); g.strokeStyle = '#ffffff'; g.lineWidth = px; g.beginPath();
  const d = w / cells;
  if (skew) for (let i = -cells; i <= 2 * cells; i++) { g.moveTo(i * d, 0); g.lineTo(i * d + w, w); g.moveTo(i * d, 0); g.lineTo(i * d - w, w); } else for (let i = 0; i <= cells; i++) { g.moveTo(i * d, 0); g.lineTo(i * d, w); g.moveTo(0, i * d); g.lineTo(w, i * d); }
  g.stroke();
}, true);

/** Vertical strips along a polyline with texture coordinates in tiles (nets, mesh railings, LED screens). `axis`: they stand round this place. */
function curtain(lines, tile = 0, axis = null) {
  const pos = [], uv = [], idx = [];
  for (const { pts, z0, z1 } of lines) {
    let d = 0; const total = pts.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = pos.length / 3; if (l < 1e-4) continue;
      const lo = (j) => (Array.isArray(z0) ? z0[j] : z0), hi = (j) => (Array.isArray(z1) ? z1[j] : z1), u0 = tile ? d / tile : d / total, u1 = tile ? (d + l) / tile : (d + l) / total, v = (h) => (tile ? h / tile : 0);
      pos.push(a[0], lo(i - 1), -a[1], b[0], lo(i), -b[1], b[0], hi(i), -b[1], a[0], hi(i - 1), -a[1]);
      uv.push(u0, v(lo(i - 1)), u1, v(lo(i)), u1, tile ? v(hi(i)) : 1, u0, tile ? v(hi(i - 1)) : 1); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); d += l;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (axis) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i) - axis[0], z = p.getZ(i) + axis[1], l = Math.hypot(x, z); n.setXYZ(i, x / l, 0, z / l); } }
  return g;
}

// ---------------------------------------------------------------- the hall
export function buildHighBay(C) {
  const w1 = C.wings?.W1, f = C.featureByKey.get(KEY); if (!w1 || !f) return;
  const [t0, t1] = w1.baseRange(), tc = (t0 + t1) / 2, BACK_S = w1.hallBack, set = w1.front.ledge - w1.front.s[0] + 2.5; // the glass stands back under the white slab
  const P = (a, b) => w1.pt(BACK_S - b, tc - a), toH = (x, y) => { const [s, t] = w1.st([x, y]); return [tc - t, BACK_S - s]; };
  const O = P(0, 0), pa = P(1, 0), pb = P(0, 1), eA = [pa[0] - O[0], pa[1] - O[1]], eB = [pb[0] - O[0], pb[1] - O[1]];
  const PH = (pts) => pts.map((p) => P(p[0], p[1]));
  const front = []; for (let i = 0; i <= 34; i++) { const t = t1 - ((t1 - t0) * i) / 34; front.push([tc - t, BACK_S - (w1.frontAt(0, t) + set)]); } // north to south
  const gH = [[front[0][0], 0], ...front, [front[front.length - 1][0], 0]], aN = gH[0][0], aS = gH[gH.length - 1][0], bTop = Math.max(...front.map((p) => p[1]));
  const glass = ccw(PH(gH)), bAt = (a) => { for (let i = 1; i < front.length; i++) if (front[i][0] >= a) { const [p, q] = [front[i - 1], front[i]]; return p[1] + ((a - p[0]) / (q[0] - p[0])) * (q[1] - p[1]); } return front[front.length - 1][1]; };

  const inner = surfaceMaterial({ interior: true }), group = C.groups.buildings;
  const I = new Mesher(), top = new Mesher(), T = new Mesher(), W = new Mesher(), hall = { screens: [], panels: [], spots: [] }; // T: clear glass inside, W: the glazed front
  const add = (m, { hide = false, cast = true, bounds = true } = {}) => { m.castShadow = cast; m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m); C.register(KEY, m, { bounds: bounds && !hide }); if (hide) C.cutaway.push(m); return m; };
  const at = (M) => M.at(O[0], O[1], eA[0], eA[1], 0); // s = a, t = −b
  const box = (M, a0, a1, b0, b1, z0, z1, skip = 0) => at(M).box(a0, a1, z0, z1, -b1, -b0, skip);
  const map = (pts) => ccw(PH(pts)), hole = (pts) => cw(PH(pts)), quad = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
  // band along a line: from n0 to n1 beside it, open underneath unless `under`
  const slab = (M, line, n0, n1, z0, z1, under = false) => M.sweep(line, [...(under ? [[n0, z0]] : []), [n1, z0], [n1, z1], [n0, z1], [n0, z0]], { caps: true });
  // soft edges: outline of a cushion or table top, rounded; its upper rim falls off
  const pill = (a, b, w, d, rot = 0, r = 0.12) => { const o = [], c = Math.cos(rot), s = Math.sin(rot); for (const [x, y, q] of [[w / 2 - r, d / 2 - r, 0], [r - w / 2, d / 2 - r, 90], [r - w / 2, r - d / 2, 180], [w / 2 - r, r - d / 2, 270]]) for (let i = 0; i <= 4; i++) { const t = ((q + i * 22.5) * Math.PI) / 180, u = x + Math.cos(t) * r, v = y + Math.sin(t) * r; o.push(P(a + u * c - v * s, b + u * s + v * c)); } return ccw(o); };
  const cushion = (tone, ring, z, h, e = 0.05) => I.use(LAYER.FABRIC, tone).sweep(ring, [[-0.03, z], [0, z + 0.03], [0, z + h - e], [-0.35 * e, z + h - 0.25 * e], [-e, z + h]], { closed: true, smooth: true }).cap(offsetRing(ring, -e), [], z + h);

  // ---------------------------------------------------------------- floors: poured in two colours, the track is a line of light
  const zone = smoothRing(TURQ_ZONE), arena = quad(ARENA.a0, ARENA.a1, ARENA.b0, ARENA.b1), pad = quad(NET.a0 + 0.3, NET.a1 - 0.3, NET.b0 + 0.3, NET.b1 - 0.3), F0 = 0.1;
  I.use(LAYER.EPOXY, PALE).cap(glass, [hole(zone), hole(arena), hole(pad)], F0).use(LAYER.EPOXY, TURQ_FLOOR).cap(map(zone), [], F0).use(LAYER.RUBBER, '#3b4047').cap(map(arena), [], F0).use(LAYER.EPOXY, '#b9c0c4').cap(map(pad), [], F0);
  { // landing pad: ring and letter; doormat
    const c = [(NET.a0 + NET.a1) / 2, (NET.b0 + NET.b1) / 2], o = []; for (let i = 0; i < 48; i++) { const t = (i / 48) * Math.PI * 2; o.push([c[0] + Math.cos(t) * 1.5, c[1] + Math.sin(t) * 1.5]); }
    I.use(LAYER.EPOXY, '#f4f5f3').sweep(map(o), [[0.06, F0 + 0.004], [-0.06, F0 + 0.004]], { closed: true }); for (const [a0, a1, b0, b1] of [[-0.55, 0.55, -0.42, -0.22], [-0.55, 0.55, 0.22, 0.42], [-0.1, 0.1, -0.22, 0.22]]) box(I, c[0] + a0, c[0] + a1, c[1] + b0, c[1] + b1, F0, F0 + 0.004, BOTTOM);
    const bF = bAt((DOOR.a0 + DOOR.a1) / 2); box(I.use(LAYER.FABRIC, '#5f6466'), DOOR.a0 - 0.1, DOOR.a1 + 0.1, bF - 3, bF - 0.3, F0, F0 + 0.012, BOTTOM);
  }
  const track = map(smoothRing(TRACK, 9));
  I.use(LAYER.GLOW, '#f2f8fb').sweep(track, [[0.028, F0 + 0.005], [-0.028, F0 + 0.005]], { closed: true }).use(LAYER.EPOXY, '#aeb0ae').sweep(track, [[-0.42, F0 + 0.004], [-0.435, F0 + 0.004]], { closed: true });

  // ---------------------------------------------------------------- the gallery: turquoise edge, a luminous ceiling under it
  const { a0: va0, a1: va1, b0: vb0, b1: vb1, r: vr } = VOID, back = []; for (let a = va0 + vr; a < va1 - 1e-6; a += 0.5) back.push([a, vb0 + bulge(a)]);
  const arcTL = arc(va0 + vr, vb1 - vr, vr, 90, 180), arcBL = arc(va0 + vr, vb0 + vr, vr, 180, 270), voidH = [...back, [va1, vb0], [va1, vb1], ...arcTL, ...arcBL.slice(0, -1)], voidRing = ccw(PH(voidH)), slabRing = offsetRing(glass, -0.12), UNDER = Z2 - SLAB;
  const lights = [[[aN + 0.9, 1.05], [va1 - 0.4, 1.05], ...back.slice().reverse().map(([a, b]) => [a, b - 0.55]), [aN + 0.9, vb0 - 0.55]], quad(WALL_S.a1 + 0.8, aS - 0.9, 1.05, 14.2), quad(aN + 0.9, va0 - 0.7, vb0, 14.4)];
  I.use(LAYER.EPOXY, TURQ_FLOOR).cap(slabRing, [cw(voidRing)], Z2).use(LAYER.PLASTER, WHITE).cap(slabRing, [cw(voidRing), ...lights.map(hole)], UNDER, { up: false });
  for (const l of lights) { // membranes in a slim frame, lit from behind
    I.use(LAYER.GLOW, '#fbfaf6').cap(map(l), [], UNDER - 0.012, { up: false }).use(LAYER.POWDER, ALU).sweep(map(l), [[0, UNDER], [0, UNDER - 0.03], [-0.03, UNDER - 0.03]], { closed: true });
    const A = l.map((p) => p[0]), B = l.map((p) => p[1]), b0 = Math.min(...B), b1 = l.length > 4 ? vb0 - 0.6 : Math.max(...B); for (let a = Math.min(...A) + 3.9; a < Math.max(...A) - 1; a += 3.9) box(I, a - 0.012, a + 0.012, b0, b1, UNDER - 0.02, UNDER - 0.013, TOP);
  }
  for (let a = Math.ceil(aN) + 2; a < aS - 1; a += 2.6) if (!(a > DOOR.a0 - 1.6 && a < DOOR.a1 + 1.6)) { I.use(LAYER.GLOW, '#fff3dd').cyl(...P(a, 16.6), UNDER - 0.03, UNDER, 0.09, 0.11, 14, { top: false, bottom: true }); hall.spots.push([a, 16.6, UNDER - 0.1, 0, 0, -1, 14, 3]); }
  const solidH = [...arcTL, ...arcBL, ...back, [va1, vb0]], solid = PH(solidH), frontRail = PH([[va1, vb1], [va0 + vr, vb1]]), CURB = Z2 + 0.24;
  slab(I.use(LAYER.PLASTER, TURQ), solid, -0.05, 0.12, UNDER - 0.04, CURB, true); slab(I.use(LAYER.PLASTER, WHITE), frontRail, -0.05, 0.12, UNDER - 0.04, Z2 + 0.1, true); I.walls(slabRing, UNDER, Z2 - 0.02);
  // railings: panels of woven wire in steel frames along the gallery and the stair, glass along the front
  const wire = netTexture(6, 3.2, true), netMat = (map, color, opacity) => campusLit(new THREE.MeshStandardMaterial({ map, color, transparent: true, opacity, alphaTest: 0.02, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, roughness: 0.5 }), { key: 'hall', interior: true, lamps: false });
  const beside = (d) => solid.map((p, i) => { const q = solid[Math.min(i + 1, solid.length - 1)], r = solid[Math.max(0, i - 1)], l = Math.hypot(q[0] - r[0], q[1] - r[1]); return [p[0] + ((q[1] - r[1]) / l) * d, p[1] - ((q[0] - r[0]) / l) * d]; });
  I.use(LAYER.POWDER, TURQ); slab(I, solid, 0.015, 0.065, Z2 + 1.1, Z2 + 1.14, true); slab(I, solid, 0.025, 0.055, CURB + 0.07, CURB + 0.095, true); slab(I, solid, 0.025, 0.055, Z2 + 0.98, Z2 + 1.0, true);
  for (const p of along(solid, 1.15)) I.at(p[0], p[1], p[2], p[3], 0).box(-0.02, 0.02, CURB, Z2 + 1.1, 0.02, 0.06, TOP | BOTTOM);
  const sr = STAIR.b0 + 0.06, slope = Z2 / (STAIR.a1 - STAIR.a0), zs = (a) => (a - STAIR.a0) * slope, sa = [STAIR.a0 - 0.05, STAIR.a1 - 0.05];
  for (const h of [1.14, 1.0, 0.22]) I.use(LAYER.POWDER, TURQ).tube(sa.map((a) => [...P(a, sr), Math.max(zs(a), 0) + h + (h > 1.1 ? 0.02 : 0)]), h > 1.1 ? 0.026 : 0.014, 8);
  for (let i = 0; i <= 8; i++) { const a = sa[0] + ((sa[1] - sa[0]) * i) / 8; box(I, a - 0.02, a + 0.02, sr - 0.02, sr + 0.02, zs(a) - 0.02, zs(a) + 1.14, TOP | BOTTOM); }
  add(new THREE.Mesh(curtain([{ pts: beside(0.04), z0: CURB + 0.095, z1: Z2 + 0.98 }, { pts: sa.map((a) => P(a, sr)), z0: sa.map((a) => Math.max(zs(a), 0) + 0.22), z1: sa.map((a) => Math.max(zs(a), 0) + 1.0) }], 0.3), netMat(wire, TURQ, 0.95)), { cast: false });
  T.use(0, '#d9eef0'); for (let i = 1; i < frontRail.length; i++) { const [p, q] = [frontRail[i - 1], frontRail[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); T.at(p[0], p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l, 0).rect(0, l, Z2 + 0.1, Z2 + 1.08, 0.03); }
  slab(I.use(LAYER.BRUSHED, '#d9dad8'), frontRail, 0.0, 0.06, Z2 + 1.07, Z2 + 1.11, true);

  // ---------------------------------------------------------------- stair, bleachers and the walls behind them
  const tread = (STAIR.a1 - STAIR.a0) / STAIR.n, rise = Z2 / STAIR.n, tier = (BLEACH.a1 - BLEACH.a0) / BLEACH.n;
  I.use(LAYER.EPOXY, TURQ);
  for (let i = 0; i < STAIR.n; i++) box(I, STAIR.a0 + i * tread, STAIR.a1, STAIR.b0, STAIR.b1, i * rise, (i + 1) * rise, RIGHT | (i ? BOTTOM : 0));
  for (let i = 0; i < BLEACH.n; i++) box(I, BLEACH.a0 + i * tier, BLEACH.a1, BLEACH.b0, BLEACH.b1, i * BLEACH.h, (i + 1) * BLEACH.h, RIGHT | (i ? BOTTOM : 0));
  // walls with a curved outline, written as upright strips: lower and upper edge as functions of b
  const strips = (M, a0, a1, bs, lo, hi) => { for (let i = 1; i < bs.length; i++) { const [p, q] = [bs[i - 1], bs[i]], L0 = lo(p, 1), L1 = lo(q, -1), H0 = hi(p), H1 = hi(q), F = at(M); F.quad([a0, L1, -q], [a0, L0, -p], [a0, H0, -p], [a0, H1, -q]).quad([a1, L0, -p], [a1, L1, -q], [a1, H1, -q], [a1, H0, -p]); if (H0 < CEIL - 0.02 || H1 < CEIL - 0.02) F.quad([a0, H1, -q], [a0, H0, -p], [a1, H0, -p], [a1, H1, -q]); if (L0 > 0.02 || L1 > 0.02) F.quad([a0, L0, -p], [a0, L1, -q], [a1, L1, -q], [a1, L0, -p]); } };
  {
    const rr = 2.4, b0 = BLEACH.b0, bs = []; for (let i = 0; i <= 12; i++) bs.push(b0 + rr * (1 - Math.cos((i / 12) * Math.PI / 2))); bs.push(BLEACH.b1);
    const hi = (b) => (b >= b0 + rr ? CEIL : CEIL - rr + Math.sqrt(Math.max(0, rr * rr - (b0 + rr - b) ** 2)));
    strips(I.use(LAYER.PLASTER, WHITE), WALL_S.a0, WALL_S.a1, bs, () => 0, hi); at(I).quad([WALL_S.a0, 0, -b0], [WALL_S.a1, 0, -b0], [WALL_S.a1, CEIL - rr, -b0], [WALL_S.a0, CEIL - rr, -b0]).quad([WALL_S.a1, 0, -BLEACH.b1], [WALL_S.a0, 0, -BLEACH.b1], [WALL_S.a0, CEIL, -BLEACH.b1], [WALL_S.a1, CEIL, -BLEACH.b1]);
  }
  { // arch under the south platform, where the track runs through
    const { b0, b1, h, r } = ARCH, tp = UNDER, bs = [0.02]; for (let i = 0; i <= 8; i++) bs.push(b0 + r * (1 - Math.cos((i / 8) * Math.PI / 2))); for (let i = 0; i <= 8; i++) bs.push(b1 - r + r * Math.sin((i / 8) * Math.PI / 2)); bs.push(STAIR.b0);
    const open = (b) => (b < b0 + r ? h - r + Math.sqrt(Math.max(0, r * r - (b0 + r - b) ** 2)) : b > b1 - r ? h - r + Math.sqrt(Math.max(0, r * r - (b - b1 + r) ** 2)) : h);
    strips(I.use(LAYER.PLASTER, WHITE), WALL_S.a0, WALL_S.a1, bs, (b, side) => (b < b0 - 1e-6 || b > b1 + 1e-6 || (Math.abs(b - b0) < 1e-6 && side < 0) || (Math.abs(b - b1) < 1e-6 && side > 0) ? 0 : open(b)), () => tp);
    at(I).quad([WALL_S.a1, 0, -b0], [WALL_S.a0, 0, -b0], [WALL_S.a0, h - r, -b0], [WALL_S.a1, h - r, -b0]).quad([WALL_S.a0, 0, -b1], [WALL_S.a1, 0, -b1], [WALL_S.a1, h - r, -b1], [WALL_S.a0, h - r, -b1]);
    const o = []; for (const b of bs.slice(1, -1)) o.push([...P(WALL_S.a0 - 0.012, b), open(b)]); I.use(LAYER.GLOW, '#f4fbfd').tube([[...P(WALL_S.a0 - 0.012, b0), 0.1], ...o, [...P(WALL_S.a0 - 0.012, b1), 0.1]], 0.018, 6); // a line of light round it
  }

  // ---------------------------------------------------------------- back wall: aluminium cabinets, perforated sheet, a long LED screen
  box(I.use(LAYER.PLASTER, WHITE), aN - 0.05, aS + 0.05, 0, BACK, 0, CEIL - 0.02);
  const wheel = (a, b, z, r, w) => I.use(LAYER.RUBBER, '#24272a').tube([[...P(a, b - w / 2), z + r], [...P(a, b + w / 2), z + r]], r, 14);
  const rover = (a, b, z, s, tone) => { box(I.use(LAYER.POWDER, DARK), a - 0.32 * s, a + 0.32 * s, b - 0.2 * s, b + 0.2 * s, z + 0.1 * s, z + 0.2 * s); box(I.use(LAYER.POWDER, tone), a - 0.27 * s, a + 0.22 * s, b - 0.17 * s, b + 0.17 * s, z + 0.2 * s, z + 0.31 * s); for (const u of [-0.21, 0.21]) for (const v of [-0.24, 0.24]) wheel(a + u * s, b + v * s, z, 0.11 * s, 0.08 * s); const p = P(a - 0.05 * s, b); I.use(LAYER.BRUSHED, '#c9cccd').cyl(...p, z + 0.31 * s, z + 0.44 * s, 0.05 * s, 0.05 * s, 12).use(LAYER.POWDER, DARK).cyl(...p, z + 0.44 * s, z + 0.52 * s, 0.085 * s, 0.085 * s, 14); };
  const drone = (a, b, z, s, turn = 0.6) => { const c = Math.cos(turn), n = Math.sin(turn), at2 = (u, v, h) => [...P(a + (u * c - v * n) * s, b + (u * n + v * c) * s), z + h * s]; for (const k of [-1, 1]) I.use(LAYER.POWDER, DARK).tube([at2(-0.3, -0.3 * k, 0.1), at2(0.3, 0.3 * k, 0.1)], 0.014 * s, 6); cushionless(at2(0, 0, 0.1), 0.12 * s, 0.08 * s, '#dfe3e4'); for (const [u, v] of [[0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]]) { const p = at2(u, v, 0); I.use(LAYER.POWDER, DARK).cyl(p[0], p[1], z + 0.07 * s, z + 0.15 * s, 0.026 * s, 0.026 * s, 10).use(LAYER.POWDER, '#4b5257').cyl(p[0], p[1], z + 0.155 * s, z + 0.16 * s, 0.15 * s, 0.15 * s, 18); } for (const k of [-0.09, 0.09]) I.use(LAYER.POWDER, DARK).tube([at2(-0.12, k, 0), at2(0.12, k, 0)], 0.01 * s, 6); };
  const cushionless = (p, r, h, tone) => I.use(LAYER.POWDER, tone).cyl(p[0], p[1], p[2] - h / 2, p[2] + h / 2, r, r * 0.8, 16, { bottom: true });
  {
    const D = 0.6, n = 6, w = (SHELF.a1 - SHELF.a0) / n, b1 = BACK + D, r = rnd(23);
    box(I.use(LAYER.POWDER, ALU), SHELF.a0, SHELF.a1, BACK, b1, 0, 0.88); box(I, SHELF.a0, SHELF.a1, BACK, b1, 2.36, 2.52); // counter, header
    I.use(LAYER.POWDER, '#878f93'); for (let a = SHELF.a0 + w / 2; a < SHELF.a1 - 0.1; a += w / 2) box(I, a - 0.004, a + 0.004, b1, b1 + 0.002, 0.12, 0.86, TOP | BOTTOM); box(I, SHELF.a0, SHELF.a1, b1 - 0.06, b1 + 0.002, 0.1, 0.14); // joints, toe line
    box(I.use(LAYER.GLOW, '#fff4e2'), SHELF.a0 + 0.05, SHELF.a1 - 0.05, b1 - 0.12, b1 - 0.09, 2.345, 2.36, TOP); // light over the counter
    for (let i = 0; i < n; i++) {
      const a0 = SHELF.a0 + i * w, a1 = a0 + w, holes = i % 3 !== 1;
      box(I.use(holes ? LAYER.PERF : LAYER.POWDER, holes ? '#e4e6e5' : '#c4c9cb'), a0, a1, BACK, BACK + 0.05, 0.88, 2.36, TOP | BOTTOM | LEFT | RIGHT);
      I.use(LAYER.POWDER, ALU); for (const a of i ? [a0] : [a0, SHELF.a1 - 0.03]) box(I, a, a + 0.03, BACK + 0.05, b1 - 0.05, 0.88, 2.36, TOP | BOTTOM);
      if (!holes) { for (const z of [1.36, 1.84]) box(I, a0 + 0.03, a1, BACK + 0.05, b1 - 0.1, z, z + 0.025); box(I, (a0 + a1) / 2 - 0.012, (a0 + a1) / 2 + 0.012, BACK + 0.05, b1 - 0.1, 0.88, 2.36, TOP | BOTTOM); }
      for (const [z, m] of holes ? [[0.88, 4]] : [[0.88, 3], [1.385, 4], [1.865, 3]]) for (let k = 0; k < m; k++) {
        const a = a0 + 0.3 + ((k + 0.25 + 0.5 * r()) * (w - 0.5)) / m, b = BACK + 0.3, q = r();
        if (q < 0.3) rover(a, b, z, 0.42 + 0.16 * r(), ['#e2e5e5', '#e07a2c', '#3e4a52'][(k + i) % 3]); else if (q < 0.55 && holes) drone(a, b, z, 0.5, r() * 1.5);
        else if (q < 0.8) { const h = 0.12 + 0.2 * r(), e = 0.1 + 0.08 * r(); box(I.use(LAYER.POWDER, ['#4a5459', '#cfd4d5', '#2f363b', '#8d979b'][Math.floor(r() * 4)]), a - e, a + e, b - 0.09, b + 0.09, z, z + h, BOTTOM); } else for (let j = 0; j < 4; j++) box(I.use(LAYER.PLASTER, ['#c8573f', '#e6e3dc', '#35566b', '#d7a24a'][(j + k) % 4]), a - 0.1 + j * 0.035, a - 0.068 + j * 0.035, b - 0.1, b + 0.08, z, z + 0.2 + 0.03 * ((j * 7 + k) % 3), BOTTOM); // robots, cases, books
      }
    }
    for (const a of [5.0, 6.2]) { box(I.use(LAYER.POWDER, '#dcdedd'), a - 0.52, a + 0.52, BACK, BACK + 0.02, F0, 2.3); box(I.use(LAYER.BRUSHED, '#c9cbca'), a + (a < 5.5 ? 0.36 : -0.42), a + (a < 5.5 ? 0.42 : -0.36), BACK + 0.02, BACK + 0.06, 1.0, 1.16); } // pair of doors
  }
  box(I.use(LAYER.POWDER, TURQ), aN + 0.4, SHELF.a1, BACK, BACK + 0.55, Z2, Z2 + 2.6); for (let a = aN + 1.5, i = 0; a < SHELF.a1; a += 1.1, i++) { box(I.use(LAYER.POWDER, '#3a9db0'), a - 0.005, a + 0.005, BACK + 0.55, BACK + 0.553, Z2 + 0.05, Z2 + 2.58, TOP | BOTTOM); if (i % 4 === 2) for (const z of [0.5, 0.98]) box(I.use(LAYER.POWDER, '#2f8a9c'), a + 0.06, a + 1.04, BACK + 0.55, BACK + 0.554, Z2 + z, Z2 + z + 0.42); } // cupboards upstairs, some of them open
  const screen = (tex, k, geometry) => { const m = campusLit(new THREE.MeshStandardMaterial({ color: '#05080c', roughness: 0.32, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: k }), { key: 'hall', interior: true, lamps: false }); hall.screens.push([geometry, tex.image, k]); hall.panels.push([m, k]); add(new THREE.Mesh(geometry, m), { cast: false }); };
  screen(ledStrip(), 1.7, curtain([{ pts: PH([[SHELF.a1, BACK + 0.06], [SHELF.a0, BACK + 0.06]]), z0: 2.62, z1: 3.68 }])); box(I.use(LAYER.POWDER, DARK), SHELF.a0 - 0.03, SHELF.a1 + 0.03, BACK, BACK + 0.05, 2.59, 3.71);
  screen(ledScreen(), 1.7, curtain([{ pts: PH([[WALL_S.a0 - 0.06, 13.3], [WALL_S.a0 - 0.06, 10]]), z0: 2.9, z1: 7.85 }])); box(I, WALL_S.a0 - 0.05, WALL_S.a0, 9.97, 13.33, 2.87, 7.88, RIGHT);

  // ---------------------------------------------------------------- LED column on a steel foot, drone net, glass pool, robots
  { const p = P(COL.a, COL.b), ring = []; for (let i = 0; i <= 64; i++) { const t = (i / 64) * Math.PI * 2; ring.push([p[0] + Math.cos(t) * (COL.r + 0.06), p[1] + Math.sin(t) * (COL.r + 0.06)]); } screen(ledColumn(), 1.8, curtain([{ pts: ring, z0: 0.56, z1: 5.62 }], 0, p)); I.use(LAYER.PLASTER, WHITE).cyl(...p, 5.66, CEIL, COL.r, COL.r, 40, { top: false }).cyl(...p, 0, 5.6, COL.r, COL.r, 24, { top: false }).use(LAYER.BRUSHED, '#d2d1ce').cyl(...p, 0.1, 0.56, COL.r + 0.09, COL.r + 0.09, 48).use(LAYER.POWDER, ALU).cyl(...p, 5.62, 5.67, COL.r + 0.075, COL.r + 0.075, 48, { bottom: true }); }
  {
    const n4 = [[NET.a0, NET.b0], [NET.a1, NET.b0], [NET.a1, NET.b1], [NET.a0, NET.b1]], r = PH(n4);
    add(new THREE.Mesh(curtain([{ pts: [...r, r[0]], z0: 0.14, z1: NET.h }], 0.4), netMat(netTexture(8, 2.2), '#e3e8ea', 0.9)), { cast: false });
    for (const [a, b] of n4) box(I.use(LAYER.POWDER, '#8f979b'), a - 0.03, a + 0.03, b - 0.03, b + 0.03, 0, NET.h);
    for (const z of [F0, NET.h - 0.06]) slab(I, [...r, r[0]], -0.03, 0.03, z, z + 0.06, true);
    const hoop = (a, b, z, R, tone) => { const o = []; for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI * 2; o.push([...P(a, b + Math.cos(t) * R), z + Math.sin(t) * R]); } I.use(LAYER.POWDER, tone).tube(o, 0.03, 8, { caps: false }).use(LAYER.BRUSHED, '#c9cccd').tube([[...P(a, b), z - R], [...P(a, b), F0]], 0.018, 8); }; hoop(-9.9, 8, 2.7, 0.8, '#e8862e'); hoop(-11.1, 7.2, 4.6, 0.6, '#e9b93a');
    drone(-10.9, 7.1, 4.55, 1.1, 0.2); drone(-9.2, 9.2, 5.8, 1.1, 0.9);
  }
  {
    const pool = (d) => { const o = []; for (let i = 0; i < 56; i++) { const t = (i / 56) * Math.PI * 2; o.push([POOL.a + Math.cos(t) * (POOL.ra + d), POOL.b + Math.sin(t) * (POOL.rb + d)]); } return map(o); }, pr = pool(0);
    I.use(LAYER.PLASTER, '#7fc4d6').cap(pool(-0.02), [], F0 + 0.02); T.use(26, '#cfeaf0').walls(pr, F0 + 0.2, POOL.h).use(60, '#4fb4cf').cap(pr, [], POOL.h - 0.16); // sheet of water
    I.use(LAYER.BRUSHED, '#d6d8d7').sweep(pr, [[0.06, POOL.h - 0.03], [0.06, POOL.h + 0.03], [-0.04, POOL.h + 0.03], [-0.04, POOL.h - 0.03], [0.06, POOL.h - 0.03]], { closed: true, smooth: true }).use(LAYER.POWDER, WHITE).sweep(pr, [[0.1, F0], [0.1, F0 + 0.2], [-0.05, F0 + 0.2], [-0.05, F0]], { closed: true, smooth: true });
    const boat = (p, q, z, r, tone) => { I.use(LAYER.GLOSS, tone).tube([[...P(...p), z], [...P(...q), z]], r, 16); for (const e of [p, q]) I.use(LAYER.POWDER, DARK).cyl(...P(...e), z - 0.05, z + 0.05, r * 1.15, r * 1.15, 14, { bottom: true }); }; boat([-10.6, 13.2], [-10, 13.1], 0.62, 0.12, '#f2c230'); boat([-8.6, 12.4], [-8.2, 12.6], 0.5, 0.1, '#e4685a');
  }
  { // field of the robot contest: walls of red and blue foam blocks
    const { a0, a1, b0, b1 } = ARENA, m = (b0 + b1) / 2, wall = (tone, ...q) => box(I.use(LAYER.RUBBER, tone), ...q, BOTTOM); let i = 0;
    for (let b = b0; b < b1 - 0.1; b += 0.6, i++) { const t = b < m - 0.1 ? ['#c9372f', '#25282c'] : ['#2c55b0', '#25282c']; for (const [x, y] of [[a0 - 0.12, a0 + 0.12], [a1 - 0.12, a1 + 0.12]]) wall(t[i % 2], x, y, b, Math.min(b1, b + 0.6), F0, F0 + 0.3); }
    for (let a = a0, k = 0; a < a1 - 0.1; a += 0.65, k++) { wall(['#c9372f', '#25282c'][k % 2], a, a + 0.65, b0 - 0.12, b0 + 0.12, F0, F0 + 0.3); wall(['#25282c', '#2c55b0'][k % 2], a, a + 0.65, b1 - 0.12, b1 + 0.12, F0, F0 + 0.3); }
    wall('#c9372f', a0 + 1.5, a0 + 1.74, b0 + 0.12, b0 + 2.4, F0, F0 + 0.3); wall('#2c55b0', a1 - 1.74, a1 - 1.5, b1 - 2.4, b1 - 0.12, F0, F0 + 0.3); I.use(LAYER.PLASTER, '#dfe2e2'); for (const b of [m - 0.03]) box(I, a0 + 0.2, a1 - 0.2, b, b + 0.06, F0, F0 + 0.004, BOTTOM);
  }
  for (const [a, b, tone] of [[11.0, 8.6, '#d8463c'], [12.6, 11.4, '#d8463c'], [13.2, 8.2, '#3f6fd8'], [13.9, 12, '#3f6fd8'], [2.6, 2.2, '#e2e5e5'], [-5.6, 13.1, '#e07a2c'], [15.6, 14.9, '#e2e5e5']]) rover(a, b, F0, 0.95, tone);

  // ---------------------------------------------------------------- landing behind the door to the walkway, steps down to the upper floor
  const drop = (GATE.z - Z2) / STEPS.n, foot = STEPS.a0, head = foot + (STEPS.n - 1) * STEPS.d;
  for (let i = 0; i < STEPS.n; i++) box(I.use(LAYER.EPOXY, TURQ), foot + i * STEPS.d, aS - 0.08, STEPS.b0, STEPS.b1, Z2 + i * drop, Z2 + (i + 1) * drop, RIGHT | BOTTOM);
  for (const b of [STEPS.b0 + 0.05, STEPS.b1 - 0.05]) { // glass between a steel rail and the treads
    const f = [foot + 0.05, Z2 + drop], k = [head, GATE.z], e = [aS - 0.1, GATE.z], P3 = [f, k, e];
    for (let i = 1; i < 3; i++) { const [p, q] = [P3[i - 1], P3[i]]; at(T.use(0, '#d9eef0')).quad([p[0], p[1] + 0.03, -b], [q[0], q[1] + 0.03, -b], [q[0], q[1] + 1.0, -b], [p[0], p[1] + 1.0, -b]); }
    I.use(LAYER.BRUSHED, '#d9dad8').tube(P3.map(([a, z]) => [...P(a, b), z + 1.03]), 0.024, 8); for (const [a, z] of [f, k]) box(I, a - 0.02, a + 0.02, b - 0.02, b + 0.02, z, z + 1.02, TOP | BOTTOM);
  }

  // ---------------------------------------------------------------- upstairs: upholstered blocks, round tables, desks
  const table = (a, b, r) => { const p = P(a, b), o = pill(a, b, r * 2.3, r * 2, a, r * 0.98); I.use(LAYER.POWDER, '#efeeea').sweep(o, [[-0.03, Z2 + 0.68], [0, Z2 + 0.7], [0, Z2 + 0.715], [-0.01, Z2 + 0.725]], { closed: true, smooth: true }).cap(offsetRing(o, -0.01), [], Z2 + 0.725).cap(offsetRing(o, -0.03), [], Z2 + 0.68, { up: false }).use(LAYER.POWDER, '#4aa9bd').cyl(...p, Z2, Z2 + 0.68, 0.15, 0.15, 24, { top: false }).cyl(...p, Z2, Z2 + 0.015, 0.28, 0.28, 24); };
  for (const [a, b, turn] of [[-9.6, 2.5, 0.1], [-5.6, 3.2, -0.15], [-1.2, 2.7, 0.08], [2.4, 2.4, 0], [11, 9.8, 0.6], [14.3, 8.7, -0.5], [13, 14, 0.2]]) {
    table(a, b, 0.5); const c = Math.cos(turn), s = Math.sin(turn), q = (u, v) => [a + u * c - v * s, b + u * s + v * c];
    cushion('#5fb3c4', pill(...q(0.55, -1.02), 1.9, 0.72, turn, 0.14), Z2, 0.42); cushion('#5fb3c4', pill(...q(1.2, -0.28), 0.72, 0.72, turn, 0.14), Z2, 0.42);
    cushion('#a9b4b6', pill(...q(-0.95, 0.1), 0.52, 0.52, turn + 0.3, 0.12), Z2, 0.42); cushion('#4d9fb2', pill(...q(-0.15, 0.98), 0.52, 0.52, turn - 0.2, 0.12), Z2, 0.42);
  }
  const chair = (a, b, z, deg, tone) => { const c = Math.cos(deg), s = Math.sin(deg), p = P(a, b), F = () => I.at(p[0], p[1], eA[0] * c + eB[0] * s, eA[1] * c + eB[1] * s, 0); I.use(LAYER.POWDER, tone); F().box(-0.23, 0.23, z + 0.44, z + 0.48, -0.23, 0.23, 0).box(0.2, 0.235, z + 0.48, z + 0.86, -0.21, 0.21, BOTTOM); I.use(LAYER.BRUSHED, '#c3c6c7'); F().box(-0.02, 0.02, z + 0.06, z + 0.44, -0.02, 0.02, TOP | BOTTOM).box(-0.27, 0.27, z + 0.04, z + 0.07, -0.02, 0.02, 0).box(-0.02, 0.02, z + 0.04, z + 0.07, -0.27, 0.27, 0); };
  for (const b of [4.4, 9.6, 14.4]) { // work tables with screens in the north studio
    box(I.use(LAYER.TIMBER, '#d2bc98'), -15.9, -13.9, b - 1.9, b + 1.9, Z2 + 0.71, Z2 + 0.75); for (const e of [-1.75, 1.75]) box(I.use(LAYER.POWDER, '#59636a'), -15.7, -14.1, b + e - 0.03, b + e + 0.03, Z2, Z2 + 0.71, TOP | BOTTOM);
    for (const e of [-1.1, 0.1, 1.2]) for (const sg of [-1, 1]) { const a = -14.9 + sg * 0.28; box(I.use(LAYER.POWDER, DARK), a - 0.012, a + 0.012, b + e - 0.3, b + e + 0.3, Z2 + 0.9, Z2 + 1.24); box(I.use(LAYER.GLOW, '#4d7fa8'), a + (sg > 0 ? 0.012 : -0.015), a + (sg > 0 ? 0.015 : -0.012), b + e - 0.285, b + e + 0.285, Z2 + 0.915, Z2 + 1.225); box(I.use(LAYER.BRUSHED, '#bfc3c5'), a - 0.012, a + 0.012, b + e - 0.03, b + e + 0.03, Z2 + 0.75, Z2 + 0.9); chair(-14.9 + sg * 1.35, b + e, Z2, sg > 0 ? 0 : Math.PI, (e > 0) === (sg > 0) ? '#e4e5e2' : '#7d8a90'); }
  }
  const fern = (p, z) => { // arching leaves, each a folded blade in five pieces
    const r = rnd(Math.round(p[0] * 31 + p[1] * 17 + 9000)), M = I.use(LAYER.POWDER, '#3f6b34');
    for (let i = 0; i < 34; i++) {
      const t = i * 2.4 + r(), up = 0.35 + 1.1 * (i / 34) + 0.2 * r(), len = 0.75 + 0.4 * r(), c = Math.cos(t), s = Math.sin(t), P5 = [];
      for (let k = 0, x = 0.03, h = 0, e = up; k <= 5; k++) { P5.push([x, h, 0.036 * Math.sin((Math.PI * (k + 0.7)) / 6.4)]); x += (len / 5) * Math.cos(e); h += (len / 5) * Math.sin(e); e -= 0.42; }
      M.at(p[0], p[1], c, s, z); if (i % 3 === 0) M.use(LAYER.POWDER, ['#3f6b34', '#547f3c', '#355c30'][(i / 3) % 3]);
      for (let k = 0; k < 5; k++) for (const g of [-1, 1]) { const [x0, h0, w0] = P5[k], [x1, h1, w1] = P5[k + 1], q = [[x0, h0, 0], [x0, h0 + w0 * 0.5, g * w0], [x1, h1 + w1 * 0.5, g * w1], [x1, h1, 0]]; M.quad(...q); M.quad(...q.reverse()); }
    }
  };
  for (const [a, b, z] of [[-11.8, 3.4, F0], [-8.2, 16.4, F0], [5.4, 16.6, F0], [9.3, 1.1, Z2], [aN + 1.4, 16.2, Z2], [aS - 1.4, 16.4, Z2]]) { const p = P(a, b); I.use(LAYER.PLASTER, WHITE).cyl(p[0], p[1], z, z + 0.55, 0.24, 0.32, 24).use(LAYER.SOIL, '#5a4636').cyl(p[0], p[1], z + 0.52, z + 0.56, 0.28, 0.28, 14); fern(p, z + 0.5); }

  // ---------------------------------------------------------------- glazed front, door, vestibule
  const day = new Mesher({ cap: 256 }), doorB = bAt((DOOR.a0 + DOOR.a1) / 2), line = PH([[aN, 0.02], ...front, [aS, 0.02]]), inDoor = (a, b) => b > 10 && a > DOOR.a0 - 0.02 && a < DOOR.a1 + 0.02;
  for (let i = 1; i < line.length; i++) { // north to south: outside lies to the left
    const [p, q] = [line[i], line[i - 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), F = W.use(0, '#ffffff').at(p[0], p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l, 0), h = toH(p[0], p[1]), g = toH(q[0], q[1]);
    day.at(p[0], p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l, 0).rect(0, l, 0.1, CEIL + 0.05, 0); // the whole front, the open door too
    F.rect(0, l, DOOR.h, CEIL + 0.05, 0); if (h[1] < 10 || h[0] < DOOR.a0 || g[0] > DOOR.a1) F.rect(0, l, 0.1, DOOR.h, 0); else { const u = (DOOR.a1 - g[0]) / (h[0] - g[0]), v = (DOOR.a0 - g[0]) / (h[0] - g[0]); if (u < 1) F.rect(0, l * (1 - u), 0.1, DOOR.h, 0); if (v > 0) F.rect(l * (1 - v), l, 0.1, DOOR.h, 0); }
  }
  const E = C.part(KEY).M, rev = line.slice().reverse();
  const south = (a) => a > aS - 0.05, g0 = GATE.b - GATE.w / 2, g1 = GATE.b + GATE.w / 2, g2 = GATE.z + GATE.h, TOPZ = CEIL + 0.05;
  const free = (a, b) => (inDoor(a, b) ? [[DOOR.h, TOPZ]] : south(a) && b > g0 && b < g1 ? [[0, GATE.z], [g2, TOPZ]] : south(a) && b > SIDE.b0 && b < SIDE.b1 ? [[SIDE.h, TOPZ]] : [[0, TOPZ]]); // where the uprights leave room for doors
  for (const p of along(rev, 1.5)) for (const [z0, z1] of free(...toH(p[0], p[1]))) E.use(LAYER.POWDER, TONE.frame).at(p[0], p[1], p[2], p[3], 0).box(-0.035, 0.035, z0, z1, -0.06, 0.1, TOP | BOTTOM);
  E.use(LAYER.POWDER, WHITE).sweep(rev, [[0.08, Z2 - EDGE], [0.08, Z2 + 0.02], [-0.1, Z2 + 0.02], [-0.1, Z2 - EDGE]], {}).use(LAYER.STONE, '#b9b7b0').sweep(rev, [[0.12, -0.05], [0.12, 0.1], [-0.12, 0.1], [-0.12, -0.05]], {});
  const boxE = (a0, a1, b0, b1, z0, z1) => box(E.use(LAYER.POWDER, WHITE), a0, a1, b0, b1, z0, z1);
  for (const a of [DOOR.a0 - 0.18, DOOR.a1]) boxE(a, a + 0.18, doorB - 1.2, doorB + 0.5, 0, DOOR.h); boxE(DOOR.a0 - 0.18, DOOR.a1 + 0.18, doorB - 1.2, doorB + 0.5, DOOR.h, DOOR.h + 0.28);
  { // south side: door of the walkway above a white band that closes the end of its deck; doors to the ground below, under the canopy
    const f = aS + 0.02, stile = (b, z0, z1, w = 0.04, d = 0.09) => boxE(aS - 0.05, aS + d, b - w, b + w, z0, z1), pull = (b, z) => box(E.use(LAYER.BRUSHED, '#8d9699'), aS + 0.09, aS + 0.14, b - 0.016, b + 0.016, z + 0.7, z + 1.6);
    boxE(aS - 0.1, aS + 0.08, GATE.b - 2.6, GATE.b + 2.6, Z2, GATE.z);
    for (const b of [g0, g1]) stile(b, GATE.z, g2, 0.05, 0.2); stile(GATE.b, GATE.z, g2 - 0.1); boxE(aS - 0.05, aS + 0.2, g0 - 0.05, g1 + 0.05, g2 - 0.1, g2); for (const k of [-0.12, 0.12]) pull(GATE.b + k, GATE.z);
    const n = 4, d = (SIDE.b1 - SIDE.b0) / n; for (let i = 0; i <= n; i++) stile(SIDE.b0 + i * d, 0.05, SIDE.h, i % 2 ? 0.035 : 0.05, i % 2 ? 0.09 : 0.14);
    boxE(aS - 0.05, aS + 0.14, SIDE.b0 - 0.05, SIDE.b1 + 0.05, SIDE.h, SIDE.h + 0.1); for (let i = 0; i < n; i++) boxE(aS - 0.03, aS + 0.06, SIDE.b0 + i * d, SIDE.b0 + (i + 1) * d, 0.08, 0.2);
    for (const i of [1, 3]) for (const k of [-0.1, 0.1]) pull(SIDE.b0 + i * d + k, 0.2);
    boxE(f, aS + 1.5, 0.95, SIDE.b1 + 1.1, 3.96, 4.06); boxE(aS + 1.44, aS + 1.52, 0.95, SIDE.b1 + 1.1, 3.9, 4.12);
    for (let b = 1.7; b < SIDE.b1 + 1; b += 1.5) box(I.use(LAYER.GLOW, '#fff3dd'), aS + 0.7, aS + 0.82, b - 0.06, b + 0.06, 3.945, 3.96, TOP);
    const l = P(aS + 0.9, 7.4); C.lampSpots.push({ x: l[0], y: l[1], h: 3.8, r: 7, color: '#ffe8c4', power: 0.8 });
  }
  for (let a = DOOR.a0 - 1.2; a <= DOOR.a1 + 1.2; a += 0.2) box(I.use(LAYER.POWDER, '#9aa0a2'), a - 0.03, a + 0.03, vb1 + 0.3, doorB - 1.3, UNDER - 0.22, UNDER - 0.02, TOP); // slatted vestibule ceiling
  box(I.use(LAYER.GLOW, '#fffaf0'), DOOR.a0 - 1.3, DOOR.a1 + 1.3, vb1 + 0.2, vb1 + 0.26, UNDER - 0.08, UNDER - 0.02, TOP);
  C.lampSpots.push({ x: P(-2.5, doorB + 2)[0], y: P(-2.5, doorB + 2)[1], h: 4.2, r: 12, color: '#ffe8c4', power: 1.2 });

  // ---------------------------------------------------------------- ceiling (hidden by the cutaway view): painted beams, pipes, spotlights, an air duct
  top.use(LAYER.PLASTER, WHITE).cap(offsetRing(glass, 0.6), [], CEIL, { up: false });
  for (let a = va0 + 0.9; a <= va1 - 0.3; a += 2.35) box(top, a - 0.24, a + 0.24, BACK, bAt(a) - 0.3, CEIL - 0.72, CEIL - 0.01, TOP);
  for (const b of [7.2, 9.6, 12.0, 14.2]) { top.use(LAYER.POWDER, '#6b6f70').tube([[...P(va0, b), CEIL - 0.92], [...P(va1, b), CEIL - 0.92]], 0.025, 8); for (let a = va0 + 0.9; a < va1; a += 2.35) top.tube([[...P(a, b), CEIL - 0.92], [...P(a, b), CEIL - 0.72]], 0.012, 6, { caps: false }); }
  for (const b of [6.4, 10.6, 14.8]) { box(top.use(LAYER.POWDER, DARK), va0, va1, b - 0.02, b + 0.02, CEIL - 0.84, CEIL - 0.8); for (let a = va0 + 1.5; a < va1; a += 2.5) { hall.spots.push([a, b, CEIL - 1.1, 0, (9.6 - b) * 0.06, -1, 46, 4], [a, b, CEIL - 1.9, 0, 0, 1, 5, 1]); for (const d of [-0.2, 0, 0.2]) { const p = P(a + d, b); top.use(LAYER.POWDER, DARK).cyl(p[0], p[1], CEIL - 1.06, CEIL - 0.84, 0.055, 0.055, 14, { top: false }).use(LAYER.GLOW, '#fff0d8').cyl(p[0], p[1], CEIL - 1.055, CEIL - 1.05, 0.045, 0.045, 14, { top: false, bottom: true }); } } }
  box(top.use(LAYER.BRUSHED, '#c9cccc'), va0 + 1, va1 - 0.6, 1.5, 2.7, CEIL - 1.55, CEIL - 0.95); for (let a = va0 + 2; a < va1 - 2; a += 2.6) box(top.use(LAYER.LOUVER, '#6f777b'), a, a + 1.2, 2.7, 2.705, CEIL - 1.43, CEIL - 1.1);
  for (let a = aN + 2; a < aS - 1; a += 2.3) if (a < va0 - 0.4 || a > 13.9) box(top.use(LAYER.GLOW, '#fff8ec'), a - 0.05, a + 0.05, 1.4, bAt(a) - 1.4, CEIL - 0.05, CEIL - 0.02, TOP);
  for (let a = va0 - 1; a < va1; a += 2.35) { top.use(LAYER.GLOW, '#fff3dd').cyl(...P(a + 1.2, 3.4), CEIL - 0.76, CEIL - 0.73, 0.08, 0.1, 14, { top: false, bottom: true }); hall.spots.push([a + 1.2, 3.4, CEIL - 0.8, 0, -0.45, -1, 30, 2]); }
  box(top.use(LAYER.PLASTER, TURQ), WALL_S.a1, 13.6, 0.3, STAIR.b1, CEIL - 0.34, CEIL - 0.02); for (let a = WALL_S.a1 + 0.7; a < 13.4; a += 1.05) box(top.use(LAYER.GLOW, '#fbfdff'), a - 0.06, a + 0.06, 1.2, STAIR.b1 - 0.8, CEIL - 0.355, CEIL - 0.34, TOP); // turquoise vault over the landing, with lines of light

  hall.day = day.mesh(daylightMaterial(), { cast: false, name: 'highbay:day' }); hall.day.visible = false; group.add(hall.day); // shown to someone inside
  const solids = [add(I.mesh(inner, { name: 'highbay' })), add(top.mesh(inner, { name: 'highbay:ceiling' }), { hide: true })], panes = add(W.mesh(clearMaterial({ coated: true }), { cast: false, name: 'highbay:front' }), { cast: false });
  add(T.mesh(clearMaterial({ interior: true }), { cast: false, name: 'highbay:glass' }), { cast: false });
  // what the light of the hall is worked out from (render/room.js)
  const from = (x, step, edge) => edge - step * Math.ceil((edge - x) / step);
  C.hall = { o: O, a: eA, b: eB, box: [from(aN - 0.4, 0.5, WALL_S.a0 - 0.1), aS + 0.4, from(-0.2, 0.5, BACK), bTop + 0.5], slab: Z2 - SLAB / 2, seed: [-6, 13, 1.5], solids: [[solids[0].geometry, 3.6], [solids[1].geometry, 13]], pane: panes.geometry, contains: (x, y) => pointInRing(x, y, glass), ...hall };

  // ---------------------------------------------------------------- walking: two floors joined by the stair
  const R = 0.32, inBox = (a, b, x0, x1, y0, y1, m = 0) => a > x0 - m && a < x1 + m && b > y0 - m && b < y1 + m;
  const groundBlocked = (a, b) =>
    ((a - POOL.a) / (POOL.ra + R)) ** 2 + ((b - POOL.b) / (POOL.rb + R)) ** 2 < 1 || inBox(a, b, NET.a0, NET.a1, NET.b0, NET.b1, R) ||
    inBox(a, b, ARENA.a0, ARENA.a1, ARENA.b0, ARENA.b1, R) || inBox(a, b, SHELF.a0, SHELF.a1, -1, BACK + 0.6, R) ||
    (inBox(a, b, WALL_S.a0, WALL_S.a1, -1, STAIR.b0, R) && !(b > ARCH.b0 + R && b < ARCH.b1 - R));
  const landing = (a, b) => a > STAIR.a1 - 0.05 && a < STAIR.a1 + R + 0.05 && b > STAIR.b0 + 0.12 + R && b < STAIR.b1 - 0.12 - R;
  const upper = (a, b) => !pointInRing(a, b, voidH) && (distToRing(a, b, voidH) > R || landing(a, b)) && !inBox(a, b, aN, SHELF.a1, -1, BACK + 0.55, R);
  const floorAt = (x, y, z) => {
    if (!pointInRing(x, y, glass)) return Math.abs(z) <= 0.62 ? 0 : null; // the doorway outside the glass: ground only
    const [a, b] = toH(x, y);
    if (b < BACK + R || Math.hypot(a - COL.a, b - COL.b) < COL.r + R || inBox(a, b, WALL_S.a0, WALL_S.a1, BLEACH.b0, BLEACH.b1, R)) return null;
    if (a > STAIR.a0 - 0.3 && a < STAIR.a1 && (Math.abs(b - STAIR.b0) < 0.12 + R || Math.abs(b - STAIR.b1) < 0.12 + R)) return null;
    if (z > Z2 - 0.62 && inBox(a, b, STEPS.a0, aS, STEPS.b0, STEPS.b1, R)) { // steps to the walkway's door, which stays shut
      const q = Z2 + Math.min(1, Math.max(0, (a - STEPS.a0) / (head - STEPS.a0))) * (GATE.z - Z2);
      return b < STEPS.b0 + R || b > STEPS.b1 - R || a > aS - R || Math.abs(q - z) > 0.62 ? null : q;
    }
    const opts = [];
    if (a >= STAIR.a0 && a <= STAIR.a1 && b > STAIR.b0 && b < STAIR.b1) opts.push(((a - STAIR.a0) / (STAIR.a1 - STAIR.a0)) * Z2);
    else if (a >= BLEACH.a0 && a < BLEACH.a1 && b > BLEACH.b0 && b < BLEACH.b1) opts.push(BLEACH.h * Math.min(BLEACH.n, Math.floor((a - BLEACH.a0) / tier) + 1));
    else { if (!groundBlocked(a, b)) opts.push(0); if (upper(a, b)) opts.push(Z2); }
    let best = null;
    for (const q of opts) if (Math.abs(q - z) <= 0.62 && (best === null || Math.abs(q - z) < Math.abs(best - z))) best = q;
    return best;
  };
  const doorRing = ccw(PH([[DOOR.a0, doorB - 1.4], [DOOR.a1, doorB - 1.4], [DOOR.a1, doorB + 5], [DOOR.a0, doorB + 5]]));
  C.interiors.push({ key: KEY, holes: [offsetRing(glass, -0.02), doorRing], contains: (x, y) => pointInRing(x, y, glass) || pointInRing(x, y, doorRing), floorAt, hall: { at: P, of: toH } });
  C.walkItems.get('W1').holes = [...(C.walkItems.get('W1').holes || []), offsetRing(glass, -0.02), doorRing];
  const sp = P((DOOR.a0 + DOOR.a1) / 2, doorB - 1.8), th0 = (25 * Math.PI) / 180, look = [-eB[0] * Math.cos(th0) + eA[0] * Math.sin(th0), -eB[1] * Math.cos(th0) + eA[1] * Math.sin(th0)];
  C.walkSpawns.set(KEY, { x: sp[0], y: sp[1], yaw: Math.atan2(look[0], look[1]), pitch: 0.08 }); // inside the door, looking into the hall and a little towards the stair
  const tgt = P(-1, 9), th = (24 * Math.PI) / 180, v = [eB[0] * Math.cos(th) - eA[0] * Math.sin(th), eB[1] * Math.cos(th) - eA[1] * Math.sin(th)];
  C.views.set(KEY, { x: tgt[0], y: tgt[1], h: 2.5, az: Math.atan2(v[0], -v[1]), polar: (50 * Math.PI) / 180, dist: 74 });
  const an = P((DOOR.a0 + DOOR.a1) / 2, doorB + 2.2); C.anchors.set(KEY, { x: an[0], y: an[1], h: 6.4 }); C.addFootprint(KEY, glass);
  // pointer volumes: while the wing is cut open, the hall can be picked and the storeys above it cannot
  for (const m of C.pickables) if (m.userData.key === 'W1') C.cutaway.push(m);
  const prism = (key, ring, h) => { const M = new Mesher({ cap: 64 }), r = ccw(ring); M.walls(r, 0, h).cap(r, [], h); const m = C.pickGeometry(key, M.geometry()); m.visible = false; C.cutOnly.push(m); };
  prism(KEY, glass, 5); prism('W1', w1.rect(BACK_S + 0.4, w1.end.edge, w1.bar[-1], w1.bar[1]), 9.7);
}
