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
import { clearMaterial } from '../materials/glass.js';
import { campusLit } from '../render/chunks.js';
import { pointInRing, distToRing, offsetRing } from '../geo-utils.js';
import { ccw, cw } from './campus.js';

const KEY = 'HIGHBAY', TURQ = '#36aebf', TURQ2 = '#59c3cf', WHITE = '#e9ebea';
const LIGHT = 1.15; // strength of the light inside

// Hall frame: a runs along the hall (north end -> south end, about 33 m), b from the back wall (b = 0, towards the rest
// of W1) to the glazed garden front (about 19 m). Metres; heights above the ground floor.
const Z2 = 4.8, SLAB = 0.45, CEIL = 9.05;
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

/** Closed outline through the points, smoothed with quadratic curves between edge midpoints. */
function smoothPath(g, pts, map) {
  const n = pts.length, mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], s = map(mid(pts[n - 1], pts[0]));
  g.beginPath(); g.moveTo(s[0], s[1]);
  for (let i = 0; i < n; i++) { const c = map(pts[i]), e = map(mid(pts[i], pts[(i + 1) % n])); g.quadraticCurveTo(c[0], c[1], e[0], e[1]); }
  g.closePath();
}

// ---------------------------------------------------------------- drawings: floors and LED screens
function canvasTexture(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

const ledColumn = () => canvasTexture(512, 1024, (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, 0, h), r = rnd(7);
  grd.addColorStop(0, '#0b2f55'); grd.addColorStop(0.55, '#1683b5'); grd.addColorStop(1, '#0a2846'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(140,235,255,0.55)'; g.lineWidth = 3;
  for (let i = 0; i < 26; i++) { // circuit traces
    let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 4; k++) { if (k % 2) y += (r() - 0.5) * 260; else x += (r() - 0.5) * 200; g.lineTo(x, y); }
    g.stroke(); g.fillStyle = 'rgba(190,250,255,0.9)'; g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = '#ffffff'; g.font = 'bold 70px "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center';
  for (const cx of [w * 0.25, w * 0.75]) { g.save(); g.translate(cx, h * 0.5); g.rotate(-Math.PI / 2); g.fillText('MAKERSPACE', 0, 25); g.restore(); }
});
const ledScreen = () => canvasTexture(512, 768, (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, w, h); grd.addColorStop(0, '#0d1c2e'); grd.addColorStop(1, '#1b5d86'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(120,200,230,0.18)'; g.lineWidth = 2; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(0, i * 52); g.lineTo(w, i * 52); g.moveTo(i * 52, 0); g.lineTo(i * 52, h); g.stroke(); }
  g.translate(w / 2, h * 0.46); g.scale(2, 2); g.strokeStyle = '#9fe6f5'; g.lineWidth = 10; // an abstract quadcopter
  g.beginPath(); g.moveTo(-80, -80); g.lineTo(80, 80); g.moveTo(80, -80); g.lineTo(-80, 80); g.stroke(); g.lineWidth = 5;
  for (const [x, y] of [[-80, -80], [80, -80], [80, 80], [-80, 80]]) { g.beginPath(); g.arc(x, y, 34, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = '#f5b544'; g.fillRect(-26, -20, 52, 40); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(48, h - 104, w * 0.55, 16); g.fillRect(48, h - 68, w * 0.35, 16);
});
const ledStrip = () => canvasTexture(2048, 128, (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, w, 0), r = rnd(3); grd.addColorStop(0, '#0f2a4d'); grd.addColorStop(0.5, '#1a6fa3'); grd.addColorStop(1, '#0f2a4d'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
  for (let x = 36; x < w - 120; x += 184) { // panels of a timeline
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, 20, 148, 88); g.fillStyle = r() > 0.5 ? '#ffd166' : '#8fe3f2'; g.fillRect(x + 12, 32, 60 + r() * 60, 14);
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x + 12, 60, 100, 8); g.fillRect(x + 12, 80, 72, 8);
  }
});
const netTexture = () => canvasTexture(64, 64, (g, w) => {
  g.clearRect(0, 0, w, w); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath();
  for (let i = 0; i <= 4; i++) { const p = (i * w) / 4; g.moveTo(p, 0); g.lineTo(p, w); g.moveTo(0, p); g.lineTo(w, p); }
  g.stroke();
}, true);

/** Vertical strips along a polyline with texture coordinates in tiles (nets, mesh railings, LED screens). */
function curtain(lines, tile = 0) {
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
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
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

  const inner = surfaceMaterial({ interior: LIGHT }), pane = clearMaterial(), group = C.groups.buildings;
  const I = new Mesher(), top = new Mesher(), T = new Mesher(), meshes = [];
  const add = (m, { hide = false, cast = true, bounds = true } = {}) => { m.castShadow = cast; m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m); C.register(KEY, m, { bounds: bounds && !hide }); (hide ? C.cutaway : meshes).push(m); return m; };
  const at = (M) => M.at(O[0], O[1], eA[0], eA[1], 0); // s = a, t = −b
  const box = (M, a0, a1, b0, b1, z0, z1, skip = 0) => at(M).box(a0, a1, z0, z1, -b1, -b0, skip);
  const drawn = (map, { glow = null, k = 1, rough = 0.4, ...o } = {}) => campusLit(new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: 0, ...(glow && { emissive: '#ffffff', emissiveMap: glow, emissiveIntensity: k }), ...o }), { key: 'hall', interior: LIGHT, lamps: false });

  // ---------------------------------------------------------------- floors (drawn in hall coordinates)
  const PPM = 44, aLo = aN - 0.5, aHi = aS + 0.5, bLo = -0.5, bHi = bTop + 0.5, TW = Math.round((aHi - aLo) * PPM), TH = Math.round((bHi - bLo) * PPM), X = ([a, b]) => [(a - aLo) * PPM, (bHi - b) * PPM];
  const plan = (ring, holes, z, up = true) => { const M = new Mesher(); M.use(0, '#fff').cap(ring, holes, z, { up }); const g = M.geometry(), p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const [a, b] = toH(p.getX(i), -p.getZ(i)); uv[2 * i] = (a - aLo) / (aHi - aLo); uv[2 * i + 1] = (b - bLo) / (bHi - bLo); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };
  const rect = (g, a0, a1, b0, b1) => { const [x0, y0] = X([a0, b1]), [x1, y1] = X([a1, b0]); g.fillRect(x0, y0, x1 - x0, y1 - y0); };
  const speckle = (g, n, tones) => { const r = rnd(11); for (let i = 0; i < n; i++) { g.fillStyle = tones[Math.floor(r() * tones.length)]; const s = 1 + r() * 3; g.fillRect(r() * TW, r() * TH, s, s); } };
  const groundTex = canvasTexture(TW, TH, (g) => {
    g.fillStyle = '#cfd3d2'; g.fillRect(0, 0, TW, TH); speckle(g, 26000, ['#bfc4c4', '#dde0df', '#c6bfb4', '#b3b9ba']); // terrazzo
    g.fillStyle = TURQ; smoothPath(g, TURQ_ZONE, X); g.fill();
    g.strokeStyle = 'rgba(120,128,130,0.5)'; g.lineWidth = 2; for (let a = -20; a < 22; a += 4) { g.beginPath(); g.moveTo(...X([a, bLo])); g.lineTo(...X([a, bHi])); g.stroke(); }
    g.fillStyle = '#383d45'; rect(g, ARENA.a0, ARENA.a1, ARENA.b0, ARENA.b1); g.fillStyle = '#b8413a'; rect(g, ARENA.a0, ARENA.a0 + 1.6, ARENA.b0 + 2.2, ARENA.b1 - 2.2); g.fillStyle = '#365dbd'; rect(g, ARENA.a1 - 1.6, ARENA.a1, ARENA.b0 + 2.2, ARENA.b1 - 2.2);
    g.strokeStyle = '#f4f4f0'; g.lineWidth = 0.08 * PPM; { const [x0, y0] = X([ARENA.a0 + 0.3, ARENA.b1 - 0.3]), [x1, y1] = X([ARENA.a1 - 0.3, ARENA.b0 + 0.3]); g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.beginPath(); g.moveTo((x0 + x1) / 2, y0); g.lineTo((x0 + x1) / 2, y1); g.stroke(); g.beginPath(); g.arc((x0 + x1) / 2, (y0 + y1) / 2, 1 * PPM, 0, 7); g.stroke(); }
    g.fillStyle = '#a3abb0'; rect(g, NET.a0 + 0.3, NET.a1 - 0.3, NET.b0 + 0.3, NET.b1 - 0.3); { const [x, y] = X([(NET.a0 + NET.a1) / 2, (NET.b0 + NET.b1) / 2]); g.strokeStyle = '#f6f6f2'; g.lineWidth = 0.12 * PPM; g.beginPath(); g.arc(x, y, 1.5 * PPM, 0, 7); g.stroke(); g.font = `bold ${1.5 * PPM}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f6f6f2'; g.fillText('H', x, y); }
    g.fillStyle = '#1f6f8c'; { const [x, y] = X([POOL.a, POOL.b]); g.beginPath(); g.ellipse(x, y, POOL.ra * PPM, POOL.rb * PPM, 0, 0, 7); g.fill(); }
    const bF = bAt((DOOR.a0 + DOOR.a1) / 2); g.fillStyle = '#8f9698'; rect(g, DOOR.a0 - 0.4, DOOR.a1 + 0.4, bF - 3.2, bF + 0.2); g.fillStyle = '#7f8789'; for (let a = DOOR.a0 - 0.4; a < DOOR.a1 + 0.4; a += 0.12) rect(g, a, a + 0.05, bF - 3.2, bF + 0.2);
    g.strokeStyle = '#fbfdff'; g.lineWidth = 0.17 * PPM; g.lineJoin = 'round'; smoothPath(g, TRACK, X); g.stroke();
  });
  const groundGlow = canvasTexture(TW >> 1, TH >> 1, (g) => { g.scale(0.5, 0.5); g.fillStyle = '#000'; g.fillRect(0, 0, TW, TH); g.shadowColor = '#bfefff'; g.shadowBlur = 0.25 * PPM; g.strokeStyle = '#cfeaf2'; g.lineWidth = 0.12 * PPM; smoothPath(g, TRACK, X); g.stroke(); });
  add(new THREE.Mesh(plan(glass, [], 0.1), drawn(groundTex, { glow: groundGlow, k: 0.6, rough: 0.34 })), { cast: false });

  const { a0: va0, a1: va1, b0: vb0, b1: vb1, r: vr } = VOID, back = []; for (let a = va0 + vr; a < va1 - 1e-6; a += 0.5) back.push([a, vb0 + bulge(a)]);
  const arcTL = arc(va0 + vr, vb1 - vr, vr, 90, 180), arcBL = arc(va0 + vr, vb0 + vr, vr, 180, 270), voidH = [...back, [va1, vb0], [va1, vb1], ...arcTL, ...arcBL.slice(0, -1)], voidRing = ccw(PH(voidH)), slabRing = offsetRing(glass, -0.12);
  const upperTex = canvasTexture(TW, TH, (g) => {
    g.fillStyle = '#d3d6d5'; g.fillRect(0, 0, TW, TH); g.fillStyle = '#d9cfbe'; rect(g, aN, aS, vb1, bHi); g.strokeStyle = 'rgba(120,96,66,0.35)'; g.lineWidth = 2; for (let b = vb1; b < bHi; b += 0.16) { g.beginPath(); g.moveTo(...X([aN, b])); g.lineTo(...X([aS, b])); g.stroke(); } // boards of the front gallery
    g.fillStyle = TURQ2; g.beginPath(); [[va0, bLo], [aHi, bLo], [aHi, bHi], [va1, bHi], [va1, vb0], ...back.slice().reverse(), [va0, vb0]].forEach((p, i) => { const q = X(p); if (i) g.lineTo(...q); else g.moveTo(...q); }); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; for (let a = va1 + 1; a < aS; a += 3) for (let b = 1.4; b < bHi; b += 3) { const [x, y] = X([a, b]); g.beginPath(); g.arc(x, y, 0.5 * PPM, 0, 7); g.fill(); }
  });
  add(new THREE.Mesh(plan(slabRing, [cw(voidRing)], Z2), drawn(upperTex, { rough: 0.55 })));
  I.use(LAYER.PLAIN, WHITE).cap(slabRing, [cw(voidRing)], Z2 - SLAB, { up: false }).walls(cw(voidRing), Z2 - SLAB, Z2);
  // recessed lights in the soffit of the platform
  for (let a = Math.ceil(aN) + 2; a < aS - 1; a += 2.6) for (const b of [1.6, 3.4, 16.6]) if (!(b === 16.6 && a > DOOR.a0 - 1.6 && a < DOOR.a1 + 1.6)) I.use(LAYER.GLOW, '#fff3dd').cyl(...P(a, b), Z2 - SLAB - 0.03, Z2 - SLAB, 0.11, 0.13, 12, { top: false, bottom: true });

  // parapets: solid turquoise with a mesh band along the back and north edges, glass along the front gallery
  const solidH = [...arcTL, ...arcBL, ...back, [va1, vb0]], solid = PH(solidH), frontRail = PH([[va1, vb1], [va0 + vr, vb1]]), slab = (M, line, n0, n1, z0, z1) => M.sweep(line, [[n1, z0], [n1, z1], [n0, z1], [n0, z0]], { caps: true });
  slab(I.use(LAYER.PLAIN, TURQ), solid, 0, 0.16, Z2, Z2 + 0.62); slab(I.use(LAYER.PLAIN, TURQ), solid, 0, 0.12, Z2 + 1.08, Z2 + 1.14); slab(I.use(LAYER.PLAIN, WHITE), frontRail, -0.04, 0.08, Z2 + 1.02, Z2 + 1.08);
  const netTex = netTexture(), netMat = (color, opacity) => campusLit(new THREE.MeshStandardMaterial({ map: netTex, color, transparent: true, opacity, alphaTest: 0.02, depthWrite: false, side: THREE.DoubleSide, roughness: 0.6 }), { key: 'hall', interior: LIGHT, lamps: false }), mesh = netMat(TURQ, 0.95);
  const rail2 = (d) => solid.map((p, i) => { const q = solid[Math.min(i + 1, solid.length - 1)], r = solid[Math.max(0, i - 1)], l = Math.hypot(q[0] - r[0], q[1] - r[1]); return [p[0] + ((q[1] - r[1]) / l) * d, p[1] - ((q[0] - r[0]) / l) * d]; });
  const stairRail = [STAIR.b0 + 0.06, STAIR.b1 - 0.06].map((b) => ({ pts: [P(STAIR.a0 - 0.2, b), P(STAIR.a1, b)], z0: [0.15, Z2 + 0.15], z1: [1.15, Z2 + 1.15] }));
  add(new THREE.Mesh(curtain([{ pts: rail2(0.08), z0: Z2 + 0.62, z1: Z2 + 1.08 }, ...stairRail], 0.46), mesh), { cast: false });
  T.use(0, '#d5ecf0'); for (let i = 1; i < frontRail.length; i++) { const [p, q] = [frontRail[i - 1], frontRail[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); T.at(p[0], p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l, 0).rect(0, l, Z2, Z2 + 1.02, 0.02); }
  for (const { pts } of stairRail) I.use(LAYER.METAL, '#cfd6d8').tube([[...pts[0], 1.18], [...pts[1], Z2 + 1.18]], 0.032, 8);

  // ---------------------------------------------------------------- stair, bleachers and the walls behind them
  const tread = (STAIR.a1 - STAIR.a0) / STAIR.n, rise = Z2 / STAIR.n, tier = (BLEACH.a1 - BLEACH.a0) / BLEACH.n;
  for (let i = 0; i < STAIR.n; i++) { const a = STAIR.a0 + i * tread; box(I.use(LAYER.PLAIN, TURQ), a, STAIR.a1, STAIR.b0, STAIR.b1, i * rise, (i + 1) * rise, RIGHT | (i ? BOTTOM : 0)); box(I.use(LAYER.PLAIN, '#d9eef0'), a - 0.012, a + 0.05, STAIR.b0 + 0.18, STAIR.b1 - 0.18, (i + 1) * rise - 0.03, (i + 1) * rise + 0.006, BOTTOM); }
  for (let i = 0; i < BLEACH.n; i++) {
    const a = BLEACH.a0 + i * tier, z = (i + 1) * BLEACH.h; box(I.use(LAYER.PLAIN, TURQ), a, BLEACH.a1, BLEACH.b0, BLEACH.b1, i * BLEACH.h, z, RIGHT | (i ? BOTTOM : 0));
    box(I.use(LAYER.GLOW, '#ffe9c4'), a - 0.006, a, BLEACH.b0 + 0.1, BLEACH.b1 - 0.1, z - 0.07, z - 0.045, RIGHT | TOP | BOTTOM);
    for (let k = 0; k < 7; k++) if ((i * 5 + k * 3) % 4) box(I.use(LAYER.STUCCO, ['#eef0ee', '#f0b44c', '#d9dddc', '#e4685a'][(i * 3 + k * 5) % 4]), a + 0.22, a + 0.68, BLEACH.b0 + 0.5 + k * 1.02, BLEACH.b0 + 0.98 + k * 1.02, z, z + 0.09, BOTTOM);
  }
  // walls with a curved outline, written as upright strips: lower and upper edge as functions of b
  const strips = (M, a0, a1, bs, lo, hi) => { for (let i = 1; i < bs.length; i++) { const [p, q] = [bs[i - 1], bs[i]], L0 = lo(p, 1), L1 = lo(q, -1), H0 = hi(p), H1 = hi(q), F = at(M); F.quad([a0, L0, -p], [a0, L1, -q], [a0, H1, -q], [a0, H0, -p]).quad([a1, L1, -q], [a1, L0, -p], [a1, H0, -p], [a1, H1, -q]); if (H0 < CEIL - 0.02 || H1 < CEIL - 0.02) F.quad([a0, H0, -p], [a0, H1, -q], [a1, H1, -q], [a1, H0, -p]); if (L0 > 0.02 || L1 > 0.02) F.quad([a0, L1, -q], [a0, L0, -p], [a1, L0, -p], [a1, L1, -q]); } };
  {
    const rr = 2.4, b0 = BLEACH.b0, bs = []; for (let i = 0; i <= 12; i++) bs.push(b0 + rr * (1 - Math.cos((i / 12) * Math.PI / 2))); bs.push(BLEACH.b1);
    const hi = (b) => (b >= b0 + rr ? CEIL : CEIL - rr + Math.sqrt(Math.max(0, rr * rr - (b0 + rr - b) ** 2)));
    strips(I.use(LAYER.PLAIN, WHITE), WALL_S.a0, WALL_S.a1, bs, () => 0, hi); at(I).quad([WALL_S.a0, 0, -b0], [WALL_S.a0, CEIL - rr, -b0], [WALL_S.a1, CEIL - rr, -b0], [WALL_S.a1, 0, -b0]).quad([WALL_S.a1, 0, -BLEACH.b1], [WALL_S.a1, CEIL, -BLEACH.b1], [WALL_S.a0, CEIL, -BLEACH.b1], [WALL_S.a0, 0, -BLEACH.b1]);
  }
  { // arch under the south platform, where the track runs through
    const { b0, b1, h, r } = ARCH, tp = Z2 - SLAB, bs = [0.02]; for (let i = 0; i <= 8; i++) bs.push(b0 + r * (1 - Math.cos((i / 8) * Math.PI / 2))); for (let i = 0; i <= 8; i++) bs.push(b1 - r + r * Math.sin((i / 8) * Math.PI / 2)); bs.push(STAIR.b0);
    const open = (b) => (b < b0 + r ? h - r + Math.sqrt(Math.max(0, r * r - (b0 + r - b) ** 2)) : b > b1 - r ? h - r + Math.sqrt(Math.max(0, r * r - (b - b1 + r) ** 2)) : h);
    strips(I.use(LAYER.PLAIN, WHITE), WALL_S.a0, WALL_S.a1, bs, (b, side) => (b < b0 - 1e-6 || b > b1 + 1e-6 || (Math.abs(b - b0) < 1e-6 && side < 0) || (Math.abs(b - b1) < 1e-6 && side > 0) ? 0 : open(b)), () => tp);
    at(I).quad([WALL_S.a0, 0, -b0], [WALL_S.a1, 0, -b0], [WALL_S.a1, h - r, -b0], [WALL_S.a0, h - r, -b0]).quad([WALL_S.a1, 0, -b1], [WALL_S.a0, 0, -b1], [WALL_S.a0, h - r, -b1], [WALL_S.a1, h - r, -b1]);
    for (const a of [WALL_S.a0 - 0.02, WALL_S.a1 + 0.02]) { const o = []; for (const b of bs.slice(1, -1)) o.push([...P(a, b), open(b)]); I.use(LAYER.PLAIN, TURQ).tube([[...P(a, b0), 0], ...o, [...P(a, b1), 0]], 0.05, 6); }
  }
  // back wall with glazed display cabinets and a long LED strip under the platform
  box(I.use(LAYER.PLAIN, WHITE), aN - 0.05, aS + 0.05, 0, BACK, 0, CEIL - 0.02); box(I.use(LAYER.PLAIN, '#dfe2e1'), SHELF.a0, SHELF.a1, BACK, BACK + 0.6, 0, 2.35);
  let k = 0; const tones = ['#e4685a', '#f0b44c', '#3f6fd8', '#f2f3f1', '#2f353a', '#6fc3a3'];
  for (let a = SHELF.a0 + 0.25; a + 1.2 <= SHELF.a1 - 0.2; a += 1.5) for (const [z0, z1] of [[0.45, 1.05], [1.3, 1.9]]) {
    box(I.use(LAYER.PLAIN, '#7d878d'), a, a + 1.2, BACK + 0.6, BACK + 0.605, z0, z1); box(I.use(LAYER.GLOW, '#fff2da'), a + 0.05, a + 1.15, BACK + 0.606, BACK + 0.62, z1 - 0.035, z1 - 0.01);
    for (let i = 0; i < 3; i++, k++) { const c = a + 0.25 + i * 0.36, h = 0.14 + 0.09 * ((k * 7) % 4); box(I.use(LAYER.GLOSS, tones[(k * 5) % 6]), c - 0.09, c + 0.09, BACK + 0.61, BACK + 0.72, z0, z0 + h); }
  }
  box(I.use(LAYER.PLAIN, TURQ), aN + 0.4, SHELF.a1, BACK, BACK + 0.55, Z2, Z2 + 2.1); for (let a = aN + 1; a < SHELF.a1; a += 1.1) box(I.use(LAYER.PLAIN, '#2f97a6'), a - 0.01, a + 0.01, BACK + 0.55, BACK + 0.556, Z2 + 0.05, Z2 + 2.05);
  const screen = (tex, k) => campusLit(new THREE.MeshStandardMaterial({ color: '#05080c', roughness: 0.3, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: k }), { key: 'hall', interior: LIGHT, lamps: false });
  add(new THREE.Mesh(curtain([{ pts: PH([[SHELF.a1, BACK + 0.03], [SHELF.a0, BACK + 0.03]]), z0: 2.65, z1: 3.55 }]), screen(ledStrip(), 0.85)), { cast: false }); add(new THREE.Mesh(curtain([{ pts: PH([[WALL_S.a0 - 0.03, 13.3], [WALL_S.a0 - 0.03, 10]]), z0: 2.9, z1: 7.8 }]), screen(ledScreen(), 0.9)), { cast: false });

  // ---------------------------------------------------------------- LED column, drone net, glass pool, robots
  { const p = P(COL.a, COL.b), ring = []; I.use(LAYER.PLAIN, WHITE).cyl(p[0], p[1], 0, CEIL, COL.r, COL.r, 32, { top: false }); for (let i = 0; i <= 48; i++) { const t = (i / 48) * Math.PI * 2; ring.push([p[0] + Math.cos(t) * (COL.r + 0.06), p[1] + Math.sin(t) * (COL.r + 0.06)]); } add(new THREE.Mesh(curtain([{ pts: ring, z0: 0.4, z1: 5.4 }]), screen(ledColumn(), 0.95)), { cast: false }); I.use(LAYER.PLAIN, '#2b3035').cyl(p[0], p[1], 0.32, 0.4, COL.r + 0.1, COL.r + 0.1, 32).cyl(p[0], p[1], 5.4, 5.48, COL.r + 0.1, COL.r + 0.1, 32, { bottom: true }); }
  const dark = '#2b3035';
  {
    const r = PH([[NET.a0, NET.b0], [NET.a1, NET.b0], [NET.a1, NET.b1], [NET.a0, NET.b1]]);
    add(new THREE.Mesh(curtain([{ pts: [...r, r[0]], z0: 0.05, z1: NET.h }], 0.5), netMat('#22272b', 0.85)), { cast: false });
    for (const [a, b] of [[NET.a0, NET.b0], [NET.a1, NET.b0], [NET.a1, NET.b1], [NET.a0, NET.b1]]) box(I.use(LAYER.PLAIN, dark), a - 0.05, a + 0.05, b - 0.05, b + 0.05, 0, NET.h);
    for (const z of [0.05, NET.h - 0.08]) slab(I.use(LAYER.PLAIN, dark), [...r, r[0]], -0.05, 0.05, z, z + 0.08);
    const hoop = (a, b, z, R, tone) => { const o = []; for (let i = 0; i <= 28; i++) { const t = (i / 28) * Math.PI * 2; o.push([...P(a, b + Math.cos(t) * R), z + Math.sin(t) * R]); } I.use(LAYER.PLAIN, tone).tube(o, 0.05, 6, { caps: false }); }; hoop(-9.9, 8, 2.7, 0.95, '#f28c28'); hoop(-11.1, 7.2, 4.6, 0.7, '#f0c23c');
    for (const [a, b, z] of [[-10.9, 7.1, 4.4], [-9.2, 9.2, 5.8]]) { box(I.use(LAYER.PLAIN, dark), a - 0.34, a + 0.34, b - 0.025, b + 0.025, z, z + 0.04); box(I, a - 0.025, a + 0.025, b - 0.34, b + 0.34, z, z + 0.04); box(I.use(LAYER.GLOSS, '#e9ebea'), a - 0.11, a + 0.11, b - 0.11, b + 0.11, z - 0.04, z + 0.08); for (const [u, v] of [[0.34, 0], [-0.34, 0], [0, 0.34], [0, -0.34]]) I.use(LAYER.PLAIN, '#5b6368').cyl(...P(a + u, b + v), z + 0.05, z + 0.062, 0.17, 0.17, 14); }
  }
  {
    const pool = [], outer = []; for (let i = 0; i < 48; i++) { const t = (i / 48) * Math.PI * 2; pool.push(P(POOL.a + Math.cos(t) * POOL.ra, POOL.b + Math.sin(t) * POOL.rb)); } const pr = ccw(pool); outer.push(...pr, pr[0]);
    T.use(70, '#8fc9da').walls(pr, 0.12, POOL.h); T.use(175, '#2191c4').cap(pr, [], POOL.h - 0.2); slab(I.use(LAYER.METAL, '#d8dddf'), outer, -0.05, 0.06, POOL.h - 0.03, POOL.h + 0.04); slab(I.use(LAYER.PLAIN, WHITE), outer, -0.06, 0.12, 0.1, 0.3);
    I.use(LAYER.GLOSS, '#f2c230').tube([[...P(-10.6, 13.2), 0.62], [...P(-10, 13.1), 0.62]], 0.15, 12); box(I.use(LAYER.PLAIN, dark), -10.4, -10.2, 12.9, 13.4, 0.6, 0.64); I.use(LAYER.GLOSS, '#e4685a').tube([[...P(-8.6, 12.4), 0.5], [...P(-8.2, 12.6), 0.5]], 0.12, 10);
  }
  slab(I.use(LAYER.PLAIN, WHITE), PH([[ARENA.a0, ARENA.b0], [ARENA.a1, ARENA.b0], [ARENA.a1, ARENA.b1], [ARENA.a0, ARENA.b1], [ARENA.a0, ARENA.b0]]), -0.08, 0.08, 0.1, 0.42);
  for (const [a, b, tone] of [[11.5, 8.6, '#d8463c'], [11.2, 11.6, '#d8463c'], [13.6, 9.2, '#3f6fd8'], [13.9, 12, '#3f6fd8'], [2.6, 2.2, '#3f6fd8'], [-5.6, 13.1, '#f0b44c'], [15.6, 14.9, '#e9ebea']]) { // robots: chassis, wheels, sensor mast
    box(I.use(LAYER.PLAIN, dark), a - 0.32, a + 0.32, b - 0.22, b + 0.22, 0.17, 0.3); box(I.use(LAYER.GLOSS, tone), a - 0.27, a + 0.25, b - 0.2, b + 0.2, 0.3, 0.42); for (const u of [-0.2, 0.2]) for (const v of [-0.26, 0.26]) I.use(LAYER.PLAIN, '#17191b').tube([[...P(a + u, b + v - 0.04), 0.2], [...P(a + u, b + v + 0.04), 0.2]], 0.1, 12); I.use(LAYER.PLAIN, '#aab2b6').cyl(...P(a - 0.05, b), 0.42, 0.56, 0.07, 0.07, 12).use(LAYER.PLAIN, dark).cyl(...P(a - 0.05, b), 0.56, 0.62, 0.09, 0.09, 12);
  }

  // ---------------------------------------------------------------- furniture on the first floor
  const chair = (a, b, z, deg, tone) => { const c = Math.cos(deg), s = Math.sin(deg), p = P(a, b), F = () => I.at(p[0], p[1], eA[0] * c + eB[0] * s, eA[1] * c + eB[1] * s, 0); I.use(LAYER.STUCCO, tone); F().box(-0.34, 0.34, z + 0.16, z + 0.44, -0.34, 0.34, 0).box(0.22, 0.36, z + 0.4, z + 0.8, -0.34, 0.34, BOTTOM); I.use(LAYER.PLAIN, '#c9b38f'); for (const u of [-0.28, 0.28]) for (const v of [-0.28, 0.28]) F().box(u - 0.02, u + 0.02, z, z + 0.16, v - 0.02, v + 0.02, TOP | BOTTOM); };
  for (const [a, b] of [[-9.6, 2.5], [-6.2, 3], [-2.4, 3.3], [1.2, 2.5], [11, 9.8], [13.6, 5.4], [13, 14.2]]) {
    const p = P(a, b); I.use(LAYER.PLAIN, WHITE).cyl(p[0], p[1], Z2 + 0.68, Z2 + 0.72, 0.55, 0.55, 24, { bottom: true }).cyl(p[0], p[1], Z2 + 0.02, Z2 + 0.68, 0.045, 0.045, 10, { top: false }).cyl(p[0], p[1], Z2, Z2 + 0.02, 0.26, 0.26, 18);
    for (const [da, db, deg, tone] of [[1, 0.15, 0.1, TURQ], [-0.75, 0.72, 2.4, '#e9ebea'], [0.05, -1.02, -1.6, TURQ]]) chair(a + da, b + db, Z2, deg, tone);
  }
  for (const b of [4.4, 9.6, 14.4]) { // work tables with screens in the north studio
    box(I.use(LAYER.TIMBER, '#c9b594'), -15.9, -13.9, b - 1.9, b + 1.9, Z2 + 0.72, Z2 + 0.76); for (const e of [-1.75, 1.75]) box(I.use(LAYER.PLAIN, '#8f999e'), -15.7, -14.1, b + e - 0.03, b + e + 0.03, Z2, Z2 + 0.72, TOP | BOTTOM);
    for (const e of [-1.1, 0.1, 1.2]) for (const sg of [-1, 1]) { const a = -14.9 + sg * 0.28; box(I.use(LAYER.PLAIN, dark), a - 0.02, a + 0.02, b + e - 0.3, b + e + 0.3, Z2 + 0.9, Z2 + 1.24); box(I.use(LAYER.GLOW, '#5d8fb8'), a + (sg > 0 ? 0.02 : -0.024), a + (sg > 0 ? 0.024 : -0.02), b + e - 0.28, b + e + 0.28, Z2 + 0.92, Z2 + 1.22); box(I.use(LAYER.PLAIN, dark), a - 0.02, a + 0.02, b + e - 0.03, b + e + 0.03, Z2 + 0.76, Z2 + 0.9); chair(-14.9 + sg * 1.35, b + e, Z2, sg > 0 ? 0 : Math.PI, (e > 0) === (sg > 0) ? '#e9ebea' : '#8f999e'); }
  }
  for (const [a, b, z] of [[-11.8, 3.4, 0], [-8.2, 16.4, 0], [5.4, 16.6, 0], [9.3, 1.1, Z2], [aN + 1.4, 16.2, Z2], [aS - 1.4, 16.4, Z2]]) { const p = P(a, b); I.use(LAYER.PLAIN, WHITE).cyl(p[0], p[1], z, z + 0.55, 0.24, 0.32, 18).use(LAYER.SOIL, '#5a4636').cyl(p[0], p[1], z + 0.52, z + 0.56, 0.28, 0.28, 14); C.tufts.push([p[0], p[1], z + 0.55, 1.1, 3]); }

  // ---------------------------------------------------------------- glazed front, door, vestibule
  const doorB = bAt((DOOR.a0 + DOOR.a1) / 2), line = PH([[aN, 0.02], ...front, [aS, 0.02]]), inDoor = (a, b) => b > 10 && a > DOOR.a0 - 0.02 && a < DOOR.a1 + 0.02;
  for (let i = 1; i < line.length; i++) { // north to south: outside lies to the left
    const [p, q] = [line[i], line[i - 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), F = T.use(168, '#2b3843').at(p[0], p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l, 0), h = toH(p[0], p[1]), g = toH(q[0], q[1]);
    F.rect(0, l, DOOR.h, CEIL + 0.05, 0); if (h[1] < 10 || h[0] < DOOR.a0 || g[0] > DOOR.a1) F.rect(0, l, 0.1, DOOR.h, 0); else { const u = (DOOR.a1 - g[0]) / (h[0] - g[0]), v = (DOOR.a0 - g[0]) / (h[0] - g[0]); if (u < 1) F.rect(0, l * (1 - u), 0.1, DOOR.h, 0); if (v > 0) F.rect(l * (1 - v), l, 0.1, DOOR.h, 0); }
  }
  const E = C.part(KEY).M, rev = line.slice().reverse();
  for (const p of along(rev, 1.5)) { const [a, b] = toH(p[0], p[1]); E.use(LAYER.PLAIN, TONE.frame).at(p[0], p[1], p[2], p[3], 0).box(-0.035, 0.035, inDoor(a, b) ? DOOR.h : 0, CEIL + 0.05, -0.06, 0.1, TOP | BOTTOM); }
  E.use(LAYER.PLAIN, WHITE).sweep(rev, [[0.08, Z2 - SLAB], [0.08, Z2 + 0.02], [-0.1, Z2 + 0.02], [-0.1, Z2 - SLAB]], {}).use(LAYER.STONE, '#b9b7b0').sweep(rev, [[0.12, -0.05], [0.12, 0.1], [-0.12, 0.1], [-0.12, -0.05]], {});
  const boxE = (a0, a1, b0, b1, z0, z1) => box(E.use(LAYER.PLAIN, WHITE), a0, a1, b0, b1, z0, z1);
  for (const a of [DOOR.a0 - 0.18, DOOR.a1]) boxE(a, a + 0.18, doorB - 1.2, doorB + 0.5, 0, DOOR.h); boxE(DOOR.a0 - 0.18, DOOR.a1 + 0.18, doorB - 1.2, doorB + 0.5, DOOR.h, DOOR.h + 0.28);
  for (let a = DOOR.a0 - 1.2; a <= DOOR.a1 + 1.2; a += 0.3) box(I.use(LAYER.PLAIN, WHITE), a - 0.03, a + 0.03, vb1 + 0.3, doorB - 1.3, Z2 - SLAB - 0.32, Z2 - SLAB - 0.02, TOP); // slatted vestibule ceiling
  C.lampSpots.push({ x: P(-2.5, doorB + 2)[0], y: P(-2.5, doorB + 2)[1], h: 4.2, r: 12, color: '#ffe8c4', power: 1.2 });

  // ---------------------------------------------------------------- ceiling (hidden by the cutaway view)
  top.use(LAYER.PLAIN, WHITE).cap(offsetRing(glass, 0.6), [], CEIL, { up: false });
  for (let a = va0 + 0.6; a <= va1 - 0.6; a += 1.15) box(top.use(LAYER.PLAIN, '#f3f4f2'), a - 0.05, a + 0.05, BACK + 0.1, bAt(a) - 0.3, CEIL - 0.62, CEIL - 0.01, TOP); // baffles across the void
  for (const b of [6.4, 10.6, 14.4]) { box(top.use(LAYER.PLAIN, dark), va0, va1, b - 0.03, b + 0.03, CEIL - 0.8, CEIL - 0.74); for (let a = va0 + 1.5; a < va1; a += 2.5) { const p = P(a, b); top.use(LAYER.PLAIN, dark).cyl(p[0], p[1], CEIL - 1.02, CEIL - 0.8, 0.09, 0.07, 12, { top: false }).use(LAYER.GLOW, '#fff0d8').cyl(p[0], p[1], CEIL - 1.03, CEIL - 1.02, 0.075, 0.085, 12, { top: false, bottom: true }); } }
  for (let a = aN + 2; a < aS - 1; a += 2.3) if (a < va0 - 0.4 || a > va1 + 0.8) box(top.use(LAYER.GLOW, '#fff5e6'), a - 0.05, a + 0.05, 1.4, bAt(a) - 1.4, CEIL - 0.05, CEIL - 0.02, TOP);
  box(top.use(LAYER.PLAIN, TURQ), WALL_S.a1, 13.6, 0.3, STAIR.b1, CEIL - 0.34, CEIL - 0.02); // turquoise vault over the landing

  add(I.mesh(inner, { name: 'highbay' })); add(T.mesh(pane, { cast: false, name: 'highbay:glass' }), { cast: false }); add(top.mesh(inner, { name: 'highbay:ceiling' }), { hide: true });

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
