// 嗨呗天地 · High Bay: the two-storey exhibition hall of the Red Bird Maker Space (红鸟学创空间, reMIX studio, 2022)
// on the ground floor of W1, at the wing's hub end. The layout follows reMIX's functional axonometric and the
// photographs published on gooood (references only; no imagery ships with this app): a long double-height void
// wrapped by a first-floor platform, a turquoise stair with bleachers rising to it, a column wrapped in an LED
// screen, a floor track for self-driving vehicles (UGV), a drone net (UAV) and a glass pool for underwater robots
// (UUV). Positions and sizes are estimates fitted into the OSM outline of W1.
import * as THREE from 'three';
import { clipHalfPlane, pointInRing, distToRing, offsetRing } from '../../../js/geo-utils.js';
import { flatGeometry, prismGeometry, bandGeometry, ccwRing, cwRing, insetRing, ellipseRing, asGroup, flipFaces, mergeByGroup, boxAlong } from './geometry.js';
import { makeCanvasTexture } from './textures.js';
import { patchBuilding } from './materials.js';

const TURQ = '#3db5c5';

/** The hall's back wall stands this far (m) from W1's centre toward its hub end, where the wing widens. */
export const HALL_CUT = 45;

// Hall frame: a runs along the hall (north end -> south end), b from the back wall (b = 0, towards the rest of W1)
// to the glazed hub-end facade (about 19 m). Metres; heights above the ground floor.
const Z2 = 4.8, SLAB = 0.45, CEIL = 9.6;
const VOID = { a0: -15, a1: 10, b0: 4.6, b1: 15.2, r: 3.2 };
const STAIR = { a0: 1.6, a1: 10, b0: 4.75, b1: 7.45, n: 28 };
const BLEACH = { a0: 4.6, a1: 10, b0: 7.45, b1: 15.2, n: 5, h: 0.48 };
const WALL_S = { a0: 10, a1: 10.3 }; // the tall wall behind the bleachers, and the arch wall under the south platform
const ARCH = { b0: 1.55, b1: 4.45, h: 3.4, r: 1.1 };
const COL = { a: -1.5, b: 10.6, r: 0.8 };
const NET = { a0: -14, a1: -9.4, b0: 5.6, b1: 10.4, h: 8.2 };
const POOL = { a: -10.6, b: 12.8, ra: 2.9, rb: 1.6, h: 1.1 };
const ARENA = { a0: 12.8, a1: 19.4, b0: 6.4, b1: 13.6 };
const DOOR = { a0: -3.6, a1: 0.6, h: 3.1 };
const SHELF = { a0: -12.4, a1: 5.6 }; // display cabinets and the LED strip along the back wall
const BACK = 0.25; // back wall, in front of the rest of W1
const bulge = (a) => 1.5 * Math.exp(-(((a + 3) / 3) ** 2)); // the platform edge swells into the void
// Turquoise floor around the foot of the bleachers and the column, and the UGV track loop (a, b): out through the
// arch, around the robot arena under the south platform, back along the wall and round the column.
const TURQ_ZONE = [[10.2, 15.4], [4.4, 15.4], [2.2, 15.1], [0.2, 14.4], [-1.9, 13.4], [-3.4, 11.8], [-3.6, 9.6], [-2.6, 7.9],
  [-0.7, 6.9], [0.9, 5.6], [1.4, 4.6], [10.2, 4.6]];
const TRACK = [[-6, 3.0], [-1, 2.3], [4, 2.2], [9.4, 2.4], [12.4, 2.5], [18.4, 2.9], [20.5, 5.6], [20.5, 14], [18.6, 16.6],
  [13.2, 16.6], [11.6, 14.2], [11.4, 6.6], [10.8, 4.2], [8, 3.9], [2.2, 4.0], [0.4, 4.5], [-0.8, 6.6], [1.2, 10.2],
  [0.4, 13.2], [-2.2, 14.2], [-4.8, 13], [-5.8, 9.6], [-6.6, 5.2]];

const unitBox = new THREE.BoxGeometry(1, 1, 1);
const UP = new THREE.Vector3(0, 1, 0);

/** One merged geometry from unit boxes placed by matrices (for meshes that should carry edge lines). */
function boxesGeometry(list) { return mergeByGroup(list.map((m) => asGroup(unitBox.clone().applyMatrix4(m), 0))); }

/** Vertical strip of quads along a polyline in map coordinates (glass, nets, mesh railings). */
function fenceGeometry(line, z0, z1, { closed = false, tile = 0 } = {}) {
  const pts = closed ? [...line, line[0]] : line;
  const pos = [], nor = [], uv = [], idx = [];
  let dist = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 1e-4) continue;
    const nx = (b[1] - a[1]) / len, ny = -(b[0] - a[0]) / len;
    const k = pos.length / 3;
    pos.push(a[0], z0, -a[1], b[0], z0, -b[1], b[0], z1, -b[1], a[0], z1, -a[1]);
    for (let j = 0; j < 4; j++) nor.push(nx, 0, -ny);
    const u0 = tile ? dist / tile : 0, u1 = tile ? (dist + len) / tile : 1, v1 = tile ? (z1 - z0) / tile : 1;
    uv.push(u0, 0, u1, 0, u1, v1, u0, v1);
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    dist += len;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Boxes along an open polyline (parapets, rails), extended at the joints so that bends stay closed. */
function lineBoxes(line, out, n0, n1, z0, z1) {
  const n = line.length, t = Math.max(Math.abs(n0), Math.abs(n1));
  const ext = (q, r, s) => {
    const ux = r[0] - q[0], uy = r[1] - q[1], vx = s[0] - r[0], vy = s[1] - r[1];
    const l = Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1;
    return Math.min(t * Math.tan(Math.abs(Math.atan2((ux * vy - uy * vx) / l, (ux * vx + uy * vy) / l)) / 2), 0.6) + 0.01;
  };
  for (let i = 0; i < n - 1; i++) {
    const a = line[i], b = line[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 1e-3) continue;
    const dx = (b[0] - a[0]) / len, dy = (b[1] - a[1]) / len;
    boxAlong(out, a[0], a[1], dx, dy, i > 0 ? -ext(line[i - 1], a, b) : 0, len + (i < n - 2 ? ext(a, b, line[i + 2]) : 0), n0, n1, z0, z1);
  }
}

function arc(ca, cb, r, d0, d1, steps = 10) {
  const out = [];
  for (let i = 0; i <= steps; i++) { const t = ((d0 + ((d1 - d0) * i) / steps) * Math.PI) / 180; out.push([ca + Math.cos(t) * r, cb + Math.sin(t) * r]); }
  return out;
}

/** Closed outline through the points, smoothed with quadratic curves between edge midpoints. */
function smoothPath(g, pts, map) {
  const n = pts.length, mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const s = map(mid(pts[n - 1], pts[0]));
  g.beginPath();
  g.moveTo(s[0], s[1]);
  for (let i = 0; i < n; i++) {
    const c = map(pts[i]), e = map(mid(pts[i], pts[(i + 1) % n]));
    g.quadraticCurveTo(c[0], c[1], e[0], e[1]);
  }
  g.closePath();
}

// ---------------------------------------------------------------- LED screens and nets (original drawings)
function ledColumnTexture() {
  return makeCanvasTexture(512, 1024, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#0b2f55'); grd.addColorStop(0.55, '#1683b5'); grd.addColorStop(1, '#0a2846');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    let s = 7;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    g.strokeStyle = 'rgba(140,235,255,0.55)'; g.lineWidth = 3;
    for (let i = 0; i < 26; i++) { // circuit traces
      let x = r() * w, y = r() * h;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { if (k % 2) y += (r() - 0.5) * 260; else x += (r() - 0.5) * 200; g.lineTo(x, y); }
      g.stroke();
      g.fillStyle = 'rgba(190,250,255,0.9)'; g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#ffffff'; g.font = 'bold 70px "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center';
    for (const cx of [w * 0.25, w * 0.75]) {
      g.save(); g.translate(cx, h * 0.5); g.rotate(-Math.PI / 2); g.fillText('MAKERSPACE', 0, 25); g.restore();
    }
  }, { repeat: false });
}

function ledScreenTexture() {
  return makeCanvasTexture(256, 384, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, '#0d1c2e'); grd.addColorStop(1, '#1b5d86');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    // an abstract quadcopter: arms, rotors and a glowing body
    g.translate(w / 2, h * 0.46);
    g.strokeStyle = '#9fe6f5'; g.lineWidth = 10;
    g.beginPath(); g.moveTo(-80, -80); g.lineTo(80, 80); g.moveTo(80, -80); g.lineTo(-80, 80); g.stroke();
    g.lineWidth = 5;
    for (const [x, y] of [[-80, -80], [80, -80], [80, 80], [-80, 80]]) { g.beginPath(); g.arc(x, y, 34, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = '#f5b544'; g.fillRect(-26, -20, 52, 40);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(24, h - 52, w * 0.55, 8); g.fillRect(24, h - 34, w * 0.35, 8);
  }, { repeat: false });
}

function ledStripTexture() {
  return makeCanvasTexture(1024, 64, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, 0);
    grd.addColorStop(0, '#0f2a4d'); grd.addColorStop(0.5, '#1a6fa3'); grd.addColorStop(1, '#0f2a4d');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    let s = 3;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let x = 18; x < w - 60; x += 92) { // panels of a timeline
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, 10, 74, 44);
      g.fillStyle = r() > 0.5 ? '#ffd166' : '#8fe3f2'; g.fillRect(x + 6, 16, 30 + r() * 30, 7);
      g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x + 6, 30, 50, 4); g.fillRect(x + 6, 40, 36, 4);
    }
  }, { repeat: false });
}

function netTexture() {
  return makeCanvasTexture(64, 64, (g, w) => {
    g.clearRect(0, 0, w, w);
    g.strokeStyle = '#ffffff'; g.lineWidth = 3;
    g.beginPath();
    for (let i = 0; i <= 4; i++) { const p = (i * w) / 4; g.moveTo(p, 0); g.lineTo(p, w); g.moveTo(0, p); g.lineTo(w, p); }
    g.stroke();
  });
}

// ---------------------------------------------------------------- the hall
/**
 * Builds the High Bay inside the hub-end block of a wing.
 * ring: the wing outline (CCW); o: its oriented box; (ax, ay): unit vector towards the hub end;
 * cut: distance from the box centre along (ax, ay) where the hall's back wall stands.
 * Returns what the caller wires up: objects hidden by the cutaway view, walk-mode data, camera view, anchor.
 */
export function buildHighBay(B, { key, host, ring, o, ax, ay, cut }) {
  const eA = [ay, -ax], eB = [ax, ay];
  const O = [o.cx + ax * cut, o.cy + ay * cut];
  const P = (a, b) => [O[0] + eA[0] * a + eB[0] * b, O[1] + eA[1] * a + eB[1] * b];
  const toH = (x, y) => [(x - O[0]) * eA[0] + (y - O[1]) * eA[1], (x - O[0]) * eB[0] + (y - O[1]) * eB[1]];
  const EA = new THREE.Vector3(eA[0], 0, -eA[1]), EB = new THREE.Vector3(eB[0], 0, -eB[1]);
  const PH = (pts) => pts.map((p) => P(p[0], p[1]));

  // glass line of the wing (1 m inside the outline, as in buildWing) clipped at the back wall
  const glass = ccwRing(clipHalfPlane(insetRing(ring, 1.0), O[0], O[1], eB[0], eB[1]));
  const block = ccwRing(clipHalfPlane(ring, O[0], O[1], eB[0], eB[1]));
  const gH = glass.map((p) => toH(p[0], p[1]));
  let aN = Infinity, aS = -Infinity, bTop = 0;
  for (const p of gH) { aN = Math.min(aN, p[0]); aS = Math.max(aS, p[0]); bTop = Math.max(bTop, p[1]); }
  const span = (a) => { // [back, front] of the hall at a
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < gH.length; i++) {
      const p = gH[i], q = gH[(i + 1) % gH.length];
      if ((p[0] > a) === (q[0] > a)) continue;
      const b = p[1] + ((a - p[0]) / (q[0] - p[0])) * (q[1] - p[1]);
      lo = Math.min(lo, b); hi = Math.max(hi, b);
    }
    return [lo, hi];
  };

  // ---------------------------------------------------------------- materials
  const lit = (color, glow, extra = {}) => patchBuilding(new THREE.MeshStandardMaterial({
    color, roughness: 0.65, emissive: color, emissiveIntensity: glow, ...extra,
  }), { gradient: false, lit: true });
  const see = (opts) => patchBuilding(new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...opts }), { gradient: false, lit: true });
  const screen = (tex, k) => patchBuilding(new THREE.MeshStandardMaterial({
    color: '#05080c', roughness: 0.35, metalness: 0.1, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: k,
  }), { gradient: false, lit: true });
  const net = netTexture();
  const M = {
    turq: lit(TURQ, 0.2, { roughness: 0.55 }),
    white: lit('#f2f3f1', 0.13, { roughness: 0.6 }),
    grey: lit('#9aa4aa', 0.06, { roughness: 0.5, metalness: 0.2 }),
    dark: lit('#2b3035', 0, { roughness: 0.45, metalness: 0.3 }),
    orange: lit('#f28c28', 0.3),
    red: lit('#d8463c', 0.2),
    blue: lit('#3f6fd8', 0.2),
    // clear glass; at night it takes on a little of the light inside (the emissive only shows after dark)
    glass: patchBuilding(new THREE.MeshStandardMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, color: '#a9c8d4', roughness: 0.05, metalness: 0.1, opacity: 0.3,
      emissive: '#d4eef3', emissiveIntensity: 0.55,
    }), { gradient: false }),
    rail: see({ color: '#d5ecf0', roughness: 0.1, opacity: 0.28 }),
    mesh: see({ color: TURQ, map: net, alphaTest: 0.02, opacity: 0.95, roughness: 0.5 }),
    net: see({ color: '#22272b', map: net, opacity: 0.85, roughness: 0.6 }),
    water: see({ color: '#2b9fd2', roughness: 0.06, opacity: 0.78, emissive: '#1b8fc6', emissiveIntensity: 0.35 }),
  };

  const meshes = [], cutaway = [];
  // hide: part of the ceiling and the storeys above, which the cutaway view takes away
  const add = (geo, mat, { edges = 'hb', shadow = true, pick = true, owner = key, hide = false } = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shadow; m.receiveShadow = true;
    m.userData.edges = edges ? (hide ? 'cut' : edges) : null;
    B.groups.buildings.add(m);
    B.register(owner, m, pick);
    (hide ? cutaway : meshes).push(m);
    return m;
  };
  const inst = (list, mat, { hide = false, pick = true } = {}) => {
    if (!list.length) return null;
    const im = new THREE.InstancedMesh(unitBox, mat, list.length);
    list.forEach((m, i) => im.setMatrixAt(i, m));
    im.castShadow = im.receiveShadow = true;
    B.groups.buildings.add(im);
    B.register(key, im, pick && !hide);
    (hide ? cutaway : meshes).push(im);
    return im;
  };
  const L = { turq: [], white: [], grey: [], dark: [], red: [], blue: [], turqCut: [], whiteCut: [], darkCut: [] };
  const box = (list, a0, a1, b0, b1, z0, z1) => boxAlong(list, O[0], O[1], eA[0], eA[1], a0, a1, -b1, -b0, z0, z1);
  const planeAt = (w, h, a, b, z, n) => { // plane facing world direction n, centred at (a, b, z)
    const g = new THREE.PlaneGeometry(w, h);
    const x = new THREE.Vector3().crossVectors(UP, n).normalize(), p = P(a, b);
    return g.applyMatrix4(new THREE.Matrix4().makeBasis(x, UP, n).setPosition(p[0], z, -p[1]));
  };
  const frame = (a, b, z) => { const p = P(a, b); return new THREE.Matrix4().makeBasis(EB, UP, EA).setPosition(p[0], z, -p[1]); };

  // ---------------------------------------------------------------- floor plans (canvas, hall coordinates)
  const PPM = 24, aLo = aN - 0.5, aHi = aS + 0.5, bLo = -0.5, bHi = bTop + 0.5;
  const TW = Math.round((aHi - aLo) * PPM), TH = Math.round((bHi - bLo) * PPM);
  const C = ([a, b]) => [(a - aLo) * PPM, (bHi - b) * PPM];
  const planUV = (geo) => {
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const [a, b] = toH(p.getX(i), -p.getZ(i));
      uv.setXY(i, (a - aLo) / (aHi - aLo), (b - bLo) / (bHi - bLo));
    }
    return geo;
  };
  const rect = (g, a0, a1, b0, b1) => { const [x0, y0] = C([a0, b1]), [x1, y1] = C([a1, b0]); g.fillRect(x0, y0, x1 - x0, y1 - y0); };
  const drawGround = (glow) => (g) => {
    const c = (day, night) => (glow ? night : day);
    g.fillStyle = c('#dfe2e2', '#5a5c5c'); g.fillRect(0, 0, TW, TH);
    g.fillStyle = c(TURQ, '#195a62'); smoothPath(g, TURQ_ZONE, C); g.fill();
    // robot arena under the south platform: carpet, red and blue bases, white lines
    g.fillStyle = c('#3a3f47', '#1c1d20'); rect(g, ARENA.a0, ARENA.a1, ARENA.b0, ARENA.b1);
    g.fillStyle = c('#c2463e', '#521c18'); rect(g, ARENA.a0, ARENA.a0 + 1.6, ARENA.b0 + 2.2, ARENA.b1 - 2.2);
    g.fillStyle = c('#3d64c4', '#18285a'); rect(g, ARENA.a1 - 1.6, ARENA.a1, ARENA.b0 + 2.2, ARENA.b1 - 2.2);
    g.strokeStyle = c('#f4f4f0', '#9a9a96'); g.lineWidth = 0.08 * PPM;
    { const [x0, y0] = C([ARENA.a0 + 0.3, ARENA.b1 - 0.3]), [x1, y1] = C([ARENA.a1 - 0.3, ARENA.b0 + 0.3]); g.strokeRect(x0, y0, x1 - x0, y1 - y0); }
    { const [x, y0] = C([(ARENA.a0 + ARENA.a1) / 2, ARENA.b1 - 0.3]), [, y1] = C([0, ARENA.b0 + 0.3]); g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); }
    // drone pad under the net, pool basin, entrance mat
    g.fillStyle = c('#a9b0b4', '#3c3f41'); rect(g, NET.a0 + 0.3, NET.a1 - 0.3, NET.b0 + 0.3, NET.b1 - 0.3);
    { const [x, y] = C([(NET.a0 + NET.a1) / 2, (NET.b0 + NET.b1) / 2]); g.strokeStyle = c('#f6f6f2', '#9a9a96'); g.lineWidth = 0.12 * PPM; g.beginPath(); g.arc(x, y, 1.5 * PPM, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = c('#1f6f8c', '#0d3644');
    { const [x, y] = C([POOL.a, POOL.b]); g.beginPath(); g.ellipse(x, y, POOL.ra * PPM, POOL.rb * PPM, 0, 0, Math.PI * 2); g.fill(); }
    const bF = span((DOOR.a0 + DOOR.a1) / 2)[1];
    g.fillStyle = c('#c4c8c8', '#4a4c4c'); rect(g, DOOR.a0 - 0.4, DOOR.a1 + 0.4, bF - 3.2, bF + 0.2);
    // the UGV track: a glowing white line
    g.strokeStyle = c('#fbfdff', '#ffffff'); g.lineWidth = 0.15 * PPM; g.lineJoin = 'round';
    smoothPath(g, TRACK, C); g.stroke();
  };
  const groundTex = makeCanvasTexture(TW, TH, drawGround(false), { repeat: false });
  const groundGlow = makeCanvasTexture(TW, TH, drawGround(true), { repeat: false });
  add(planUV(flatGeometry(glass, [], 0.12)), patchBuilding(new THREE.MeshStandardMaterial({
    map: groundTex, color: '#ffffff', roughness: 0.42, emissive: '#ffffff', emissiveMap: groundGlow, emissiveIntensity: 0.55,
  }), { gradient: false, lit: true }), { edges: null });

  // ---------------------------------------------------------------- first floor: a platform wrapping the void
  const { a0: va0, a1: va1, b0: vb0, b1: vb1, r: vr } = VOID;
  const back = [];
  for (let a = va0 + vr; a < va1 - 1e-6; a += 0.5) back.push([a, vb0 + bulge(a)]);
  const arcTL = arc(va0 + vr, vb1 - vr, vr, 90, 180), arcBL = arc(va0 + vr, vb0 + vr, vr, 180, 270);
  const voidH = [...back, [va1, vb0], [va1, vb1], ...arcTL, ...arcBL.slice(0, -1)];
  const voidRing = ccwRing(PH(voidH));
  const f2Tex = makeCanvasTexture(TW, TH, (g) => {
    g.fillStyle = '#d8dbda'; g.fillRect(0, 0, TW, TH);
    g.fillStyle = '#e4ded3'; rect(g, aN, aS, vb1, bHi); // front gallery above the entrance
    g.fillStyle = '#4cbccb'; // turquoise platform along the back wall and the south landing
    g.beginPath();
    for (const [i, p] of [[va0, bLo], [aHi, bLo], [aHi, bHi], [va1, bHi], [va1, vb0], ...back.slice().reverse().map((q) => [q[0], q[1]]), [va0, vb0]].entries()) {
      const [x, y] = C(p);
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.closePath(); g.fill();
  }, { repeat: false });
  const slabRing = insetRing(glass, 0.12);
  add(planUV(flatGeometry(slabRing, [voidRing], Z2)), patchBuilding(new THREE.MeshStandardMaterial({
    map: f2Tex, color: '#ffffff', roughness: 0.6, emissive: '#ffffff', emissiveMap: f2Tex, emissiveIntensity: 0.16,
  }), { gradient: false, lit: true }));
  add(flipFaces(flatGeometry(slabRing, [voidRing], Z2 - SLAB)), M.white, { edges: null });
  add(prismGeometry({ outer: cwRing(voidRing), top: Z2, bands: [{ z0: Z2 - SLAB, z1: 'top', group: 0, moduleW: 4, floorH: 4 }] }), M.white);
  // parapets: solid turquoise with a mesh band along the back and north edges, glass along the front gallery
  const solid = PH([...arcTL, ...arcBL, ...back, [va1, vb0]]);
  lineBoxes(solid, L.turq, 0, 0.16, Z2, Z2 + 0.62);
  lineBoxes(solid, L.turq, 0, 0.12, Z2 + 1.08, Z2 + 1.14);
  const front = PH([[va1, vb1], [va0 + vr, vb1]]);
  lineBoxes(front, L.white, 0, 0.08, Z2 + 1.02, Z2 + 1.08);
  const meshLine = offsetRing(voidRing, 0.07); // a hair onto the slab, so the mesh does not touch the slab edge
  const meshPts = toLine(meshLine, solid);
  add(fenceGeometry(meshPts, Z2 + 0.62, Z2 + 1.08, { tile: 0.46 }), M.mesh, { edges: null, shadow: false, pick: false });
  add(fenceGeometry(front.map((p, i) => [p[0] + eB[0] * 0.05, p[1] + eB[1] * 0.05]), Z2, Z2 + 1.04), M.rail, { edges: null, shadow: false, pick: false });

  // ---------------------------------------------------------------- stair, bleachers and the walls behind them
  const stairBoxes = [];
  const tread = (STAIR.a1 - STAIR.a0) / STAIR.n, rise = Z2 / STAIR.n;
  for (let i = 0; i < STAIR.n; i++) box(stairBoxes, STAIR.a0 + i * tread, STAIR.a1, STAIR.b0, STAIR.b1, i * rise, (i + 1) * rise);
  const tier = (BLEACH.a1 - BLEACH.a0) / BLEACH.n;
  for (let i = 0; i < BLEACH.n; i++) box(stairBoxes, BLEACH.a0 + i * tier, BLEACH.a1, BLEACH.b0, BLEACH.b1, i * BLEACH.h, (i + 1) * BLEACH.h);
  add(boxesGeometry(stairBoxes), M.turq);
  // mesh railings on both sides of the stair (parallelograms following the pitch line)
  const railGeo = [];
  for (const b of [STAIR.b0 + 0.06, STAIR.b1 - 0.06]) {
    const p0 = P(STAIR.a0 - 0.2, b), p1 = P(STAIR.a1, b);
    const g = new THREE.BufferGeometry();
    const z0 = 0.15, z1 = Z2 + 0.15, h = 1.0;
    g.setAttribute('position', new THREE.Float32BufferAttribute([p0[0], z0, -p0[1], p1[0], z1, -p1[1], p1[0], z1 + h, -p1[1], p0[0], z0 + h, -p0[1]], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([...Array(4)].flatMap(() => [eB[0], 0, -eB[1]]), 3));
    const len = Math.hypot(STAIR.a1 - STAIR.a0 + 0.2, Z2) / 0.46;
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, len, 0, len, h / 0.46, 0, h / 0.46], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    railGeo.push(asGroup(g, 0));
  }
  add(mergeByGroup(railGeo), M.mesh, { edges: null, shadow: false, pick: false });
  // tall wall behind the bleachers, its corner rounded where the stair passes into the turquoise portal
  {
    const s = new THREE.Shape(), b0 = BLEACH.b0, b1 = BLEACH.b1, rr = 2.4;
    s.moveTo(b0, 0); s.lineTo(b1, 0); s.lineTo(b1, CEIL); s.lineTo(b0 + rr, CEIL);
    s.absarc(b0 + rr, CEIL - rr, rr, Math.PI / 2, Math.PI, false); s.lineTo(b0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: WALL_S.a1 - WALL_S.a0, bevelEnabled: false, curveSegments: 10 });
    add(g.applyMatrix4(frame(WALL_S.a0, 0, 0)), M.white);
  }
  // arch wall under the south platform, where the track runs through
  {
    const lo = span(WALL_S.a1)[0] + 0.02, { b0, b1, h, r } = ARCH, top = Z2 - SLAB;
    const s = new THREE.Shape();
    s.moveTo(lo, 0); s.lineTo(b0, 0); s.lineTo(b0, h - r); s.absarc(b0 + r, h - r, r, Math.PI, Math.PI / 2, true);
    s.lineTo(b1 - r, h); s.absarc(b1 - r, h - r, r, Math.PI / 2, 0, true); s.lineTo(b1, 0); s.lineTo(STAIR.b0, 0);
    s.lineTo(STAIR.b0, top); s.lineTo(lo, top); s.lineTo(lo, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: WALL_S.a1 - WALL_S.a0, bevelEnabled: false, curveSegments: 8 });
    add(g.applyMatrix4(frame(WALL_S.a0, 0, 0)), M.white);
  }
  // back wall with display cabinets and a long LED strip under the platform
  box(L.white, aN - 0.05, gH.find((p) => p[1] > 0.5 && p[0] > 0)?.[0] ?? SHELF.a1 + 0.4, 0, BACK, 0, CEIL - 0.02);
  box(L.white, SHELF.a0, SHELF.a1, BACK, BACK + 0.6, 0, 2.35);
  for (let a = SHELF.a0 + 0.25; a + 1.2 <= SHELF.a1 - 0.2; a += 1.5)
    for (const [z0, z1] of [[0.45, 1.05], [1.3, 1.9]]) box(L.grey, a, a + 1.2, BACK + 0.6, BACK + 0.62, z0, z1);
  box(L.turq, aN + 0.4, SHELF.a1, BACK, BACK + 0.55, Z2, Z2 + 2.1); // cabinets on the first floor
  add(planeAt(SHELF.a1 - SHELF.a0, 0.9, (SHELF.a0 + SHELF.a1) / 2, BACK + 0.02, 3.1, EB), screen(ledStripTexture(), 1.1), { edges: null, shadow: false });
  add(planeAt(3.2, 4.8, WALL_S.a0 - 0.02, 11.6, 5.2, EA.clone().negate()), screen(ledScreenTexture(), 1.15), { edges: null, shadow: false });

  // ---------------------------------------------------------------- LED column, drone net, glass pool, robots
  {
    const p = P(COL.a, COL.b);
    const col = new THREE.CylinderGeometry(COL.r, COL.r, CEIL, 32);
    col.translate(p[0], CEIL / 2, -p[1]);
    add(col, M.white);
    const wrap = new THREE.CylinderGeometry(COL.r + 0.05, COL.r + 0.05, 5.0, 48, 1, true);
    wrap.translate(p[0], 0.4 + 2.5, -p[1]);
    add(wrap, screen(ledColumnTexture(), 1.2), { edges: null });
  }
  {
    const r = PH([[NET.a0, NET.b0], [NET.a1, NET.b0], [NET.a1, NET.b1], [NET.a0, NET.b1]]);
    const sides = fenceGeometry(r, 0, NET.h, { closed: true, tile: 0.5 });
    const top = flatGeometry(r, [], NET.h);
    { const q = top.attributes.position, uv = top.attributes.uv; for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) / 0.5, q.getZ(i) / 0.5); }
    add(mergeByGroup([asGroup(sides, 0), asGroup(top, 0)]), M.net, { edges: null, shadow: false });
    for (const [a, b] of [[NET.a0, NET.b0], [NET.a1, NET.b0], [NET.a1, NET.b1], [NET.a0, NET.b1]]) box(L.dark, a - 0.05, a + 0.05, b - 0.05, b + 0.05, 0, NET.h);
    lineBoxes([...r, r[0]], L.dark, -0.05, 0.05, NET.h - 0.08, NET.h);
    const hoop = new THREE.TorusGeometry(0.95, 0.06, 8, 40);
    hoop.applyMatrix4(frame((NET.a0 + NET.a1) / 2, (NET.b0 + NET.b1) / 2, 2.7));
    const drone = [], dz = 4.3, da = NET.a0 + 1.3, db = NET.b0 + 1.5;
    box(drone, da - 0.32, da + 0.32, db - 0.03, db + 0.03, dz, dz + 0.05);
    box(drone, da - 0.03, da + 0.03, db - 0.32, db + 0.32, dz, dz + 0.05);
    box(drone, da - 0.1, da + 0.1, db - 0.1, db + 0.1, dz - 0.04, dz + 0.08);
    add(asGroup(hoop, 0), M.orange, { edges: null });
    drone.forEach((m) => L.dark.push(m));
  }
  {
    const rot = Math.atan2(eA[1], eA[0]), c = P(POOL.a, POOL.b);
    const pool = ccwRing(ellipseRing(c[0], c[1], POOL.ra, POOL.rb, rot, 64));
    add(fenceGeometry(pool, 0.04, POOL.h, { closed: true }), M.glass, { edges: null, shadow: false });
    add(bandGeometry(offsetRing(pool, 0.1), pool, POOL.h - 0.04, POOL.h + 0.04, { bottom: false, innerFrom: POOL.h - 0.04 }), M.white, { edges: null });
    add(flatGeometry(pool, [], POOL.h - 0.2), M.water, { edges: null, shadow: false });
    const sub = new THREE.CapsuleGeometry(0.16, 0.55, 4, 10);
    sub.rotateX(Math.PI / 2);
    sub.applyMatrix4(frame(POOL.a - 1.0, POOL.b + 0.3, 0.6));
    add(sub, lit('#f2c230', 0.3), { edges: null });
  }
  // robot arena rim and a few robots, robot cars on the track
  lineBoxes(PH([[ARENA.a0, ARENA.b0], [ARENA.a1, ARENA.b0], [ARENA.a1, ARENA.b1], [ARENA.a0, ARENA.b1], [ARENA.a0, ARENA.b0]]), L.white, -0.08, 0.08, 0, 0.18);
  for (const [a, b, team] of [[14.6, 8.6, 'red'], [14.2, 11.6, 'red'], [17.6, 9.2, 'blue'], [17.9, 12.0, 'blue'], [4.2, 2.3, 'blue'], [-4.9, 12.7, 'red']]) {
    box(L.dark, a - 0.3, a + 0.3, b - 0.25, b + 0.25, 0.06, 0.36);
    box(L[team], a - 0.24, a + 0.24, b - 0.2, b + 0.2, 0.36, 0.42);
  }

  // ---------------------------------------------------------------- furniture on the first floor
  const solids = [];
  const roundTable = (a, b, z, r = 0.55) => {
    const p = P(a, b);
    const top = new THREE.CylinderGeometry(r, r, 0.05, 24); top.translate(p[0], z + 0.72, -p[1]);
    const leg = new THREE.CylinderGeometry(0.06, 0.2, 0.72, 12); leg.translate(p[0], z + 0.36, -p[1]);
    solids.push(asGroup(top, 0), asGroup(leg, 0));
  };
  for (const [a, b] of [[-9.6, 2.6], [-5.6, 3.2], [-1.6, 3.4], [2.4, 2.6], [14.2, 9.8], [17.2, 5.4], [16.4, 14.2]]) {
    roundTable(a, b, Z2);
    for (const [da, db] of [[0.95, 0.2], [-0.8, 0.55], [0.1, -0.95]]) box(L.turq, a + da - 0.36, a + da + 0.36, b + db - 0.36, b + db + 0.36, Z2, Z2 + 0.42);
  }
  for (const b of [4.4, 9.6, 14.8]) { // work tables in the north studio
    box(L.white, -19.6, -17.4, b - 1.9, b + 1.9, Z2 + 0.72, Z2 + 0.77);
    for (const e of [-1.75, 1.75]) box(L.grey, -19.4, -17.6, b + e - 0.04, b + e + 0.04, Z2, Z2 + 0.72);
  }
  add(mergeByGroup(solids), M.white, { edges: null });

  // ---------------------------------------------------------------- glazed shell, door, vestibule
  // the hall's own glass (clear, so the turquoise interior shows), skipping the back wall and the doorway
  const exterior = []; // exterior polyline of the glass ring (without the edge along the back wall)
  {
    const n = glass.length;
    let start = 0;
    for (let i = 0; i < n; i++) { const p = gH[i], q = gH[(i + 1) % n]; if (Math.abs(p[1]) < 0.05 && Math.abs(q[1]) < 0.05) start = (i + 1) % n; }
    for (let k = 0; k < n; k++) exterior.push(glass[(start + k) % n]);
  }
  const bF = span((DOOR.a0 + DOOR.a1) / 2)[1];
  const inDoor = (p) => { const [a, b] = toH(p[0], p[1]); return a > DOOR.a0 && a < DOOR.a1 && b > bF - 1.5; };
  const lowParts = [];
  for (let i = 0; i < exterior.length - 1; i++) { // lower glass in 0.25 m pieces, so the doorway can be left open
    const a = exterior[i], b = exterior[i + 1], k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25));
    const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    let run = null;
    for (let j = 0; j < k; j++) {
      if (inDoor(at((j + 0.5) / k))) { if (run) lowParts.push(run); run = null; continue; }
      if (!run) run = [at(j / k)];
      run.push(at((j + 1) / k));
    }
    if (run) lowParts.push(run);
  }
  const shell = [fenceGeometry(exterior, DOOR.h, CEIL), ...lowParts.map((r) => fenceGeometry(r, 0, DOOR.h))];
  add(mergeByGroup(shell.map((g) => asGroup(g, 0))), M.glass, { edges: null, shadow: false });
  for (let i = 0; i < exterior.length - 1; i++) { // mullions
    const a = exterior[i], b = exterior[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const dx = (b[0] - a[0]) / len, dy = (b[1] - a[1]) / len, k = Math.max(1, Math.round(len / 1.6));
    for (let j = i ? 1 : 0; j <= k; j++) {
      const t = (len * j) / k, p = [a[0] + dx * t, a[1] + dy * t];
      if (inDoor(p)) continue;
      boxAlong(L.white, a[0], a[1], dx, dy, t - 0.04, t + 0.04, -0.1, 0.06, 0, CEIL);
    }
  }
  for (const a of [DOOR.a0 - 0.18, DOOR.a1]) box(L.white, a, a + 0.18, bF - 0.15, bF + 0.12, 0, DOOR.h);
  box(L.white, DOOR.a0 - 0.18, DOOR.a1 + 0.18, bF - 0.15, bF + 0.12, DOOR.h, DOOR.h + 0.28);
  for (let a = DOOR.a0 - 1.2; a <= DOOR.a1 + 1.2; a += 0.3) box(L.white, a - 0.03, a + 0.03, vb1 + 0.3, bF - 0.3, Z2 - SLAB - 0.32, Z2 - SLAB - 0.02); // slatted vestibule ceiling

  // ---------------------------------------------------------------- ceiling (hidden by the cutaway view)
  add(flipFaces(flatGeometry(slabRing, [], CEIL - 0.01)), M.white, { edges: null, hide: true, pick: false });
  const roof = patchBuilding(B.M.labRoof.clone());
  add(flatGeometry(slabRing, [], CEIL, 1 / 10), roof, { hide: true, owner: host });
  for (let a = va0 + 1; a <= va1 - 2; a += 4) { const [lo, hi] = span(a); box(L.whiteCut, a - 0.2, a + 0.2, lo + 0.05, hi - 0.05, CEIL - 0.85, CEIL - 0.02); }
  for (const b of [6.4, 10.6, 14.4]) {
    box(L.darkCut, va0, va1, b - 0.03, b + 0.03, CEIL - 1.16, CEIL - 1.1);
    for (let a = va0 + 1.5; a < va1; a += 2.5) box(L.darkCut, a - 0.08, a + 0.08, b - 0.08, b + 0.08, CEIL - 1.36, CEIL - 1.16);
  }
  box(L.turqCut, WALL_S.a1, 16, span(12)[0] + 0.05, STAIR.b1, CEIL - 0.34, CEIL - 0.02); // turquoise vault over the landing

  inst(L.turq, M.turq); inst(L.white, M.white); inst(L.grey, M.grey); inst(L.dark, M.dark, { pick: false });
  inst(L.red, M.red, { pick: false }); inst(L.blue, M.blue, { pick: false });
  inst(L.turqCut, M.turq, { hide: true }); inst(L.whiteCut, M.white, { hide: true }); inst(L.darkCut, M.dark, { hide: true });

  // ---------------------------------------------------------------- walking: two floors joined by the stair
  const R = 0.32;
  const inBox = (a, b, x0, x1, y0, y1, m = 0) => a > x0 - m && a < x1 + m && b > y0 - m && b < y1 + m;
  const groundBlocked = (a, b) =>
    ((a - POOL.a) / (POOL.ra + R)) ** 2 + ((b - POOL.b) / (POOL.rb + R)) ** 2 < 1 ||
    inBox(a, b, NET.a0, NET.a1, NET.b0, NET.b1, R) ||
    inBox(a, b, ARENA.a0, ARENA.a1, ARENA.b0, ARENA.b1, R) ||
    inBox(a, b, SHELF.a0, SHELF.a1, -1, BACK + 0.6, R) ||
    (inBox(a, b, WALL_S.a0, WALL_S.a1, -1, STAIR.b0, R) && !(b > ARCH.b0 + R && b < ARCH.b1 - R));
  const landing = (a, b) => a > STAIR.a1 - 0.05 && a < STAIR.a1 + R + 0.05 && b > STAIR.b0 + 0.12 + R && b < STAIR.b1 - 0.12 - R;
  const upper = (a, b) => !pointInRing(a, b, voidH) && (distToRing(a, b, voidH) > R || landing(a, b)) &&
    !inBox(a, b, aN, SHELF.a1, -1, BACK + 0.55, R);
  const floorAt = (x, y, z) => {
    if (!pointInRing(x, y, glass)) return Math.abs(z) <= 0.62 ? 0 : null; // the doorway outside the glass: ground only
    const [a, b] = toH(x, y);
    if (Math.hypot(a - COL.a, b - COL.b) < COL.r + R) return null;
    if (inBox(a, b, WALL_S.a0, WALL_S.a1, BLEACH.b0, BLEACH.b1, R)) return null;
    if (a > STAIR.a0 - 0.3 && a < STAIR.a1 && (Math.abs(b - STAIR.b0) < 0.12 + R || Math.abs(b - STAIR.b1) < 0.12 + R)) return null;
    const opts = [];
    if (a >= STAIR.a0 && a <= STAIR.a1 && b > STAIR.b0 && b < STAIR.b1) opts.push(((a - STAIR.a0) / (STAIR.a1 - STAIR.a0)) * Z2);
    else if (a >= BLEACH.a0 && a < BLEACH.a1 && b > BLEACH.b0 && b < BLEACH.b1) opts.push(BLEACH.h * Math.min(BLEACH.n, Math.floor((a - BLEACH.a0) / tier) + 1));
    else {
      if (!groundBlocked(a, b)) opts.push(0);
      if (upper(a, b)) opts.push(Z2);
    }
    let best = null;
    for (const f of opts) if (Math.abs(f - z) <= 0.62 && (best === null || Math.abs(f - z) < Math.abs(best - z))) best = f;
    return best;
  };
  const doorRing = ccwRing(PH([[DOOR.a0, bF - 1.4], [DOOR.a1, bF - 1.4], [DOOR.a1, bF + 2.8], [DOOR.a0, bF + 2.8]]));
  const walk = {
    key,
    holes: [insetRing(glass, 0.02), doorRing], // cut out of the wing's walk-mode footprint
    contains: (x, y) => pointInRing(x, y, glass) || pointInRing(x, y, doorRing),
    floorAt,
    hall: { at: P, of: toH }, // hall frame (a, b) <-> map, for tools and tests
  };
  const yawOf = (d) => Math.atan2(d[0], d[1]);
  const sp = P((DOOR.a0 + DOOR.a1) / 2, bF - 1.6);
  const th0 = (25 * Math.PI) / 180; // inside the door, looking into the hall and a little towards the stair
  const look = [-eB[0] * Math.cos(th0) + eA[0] * Math.sin(th0), -eB[1] * Math.cos(th0) + eA[1] * Math.sin(th0)];
  const spawn = { x: sp[0], y: sp[1], yaw: yawOf(look), pitch: 0.1 };
  // camera for "fly to": from above the forecourt, slightly north of the hall axis, looking into the cut-open hall
  const tgt = P(-1, 9.5), th = (24 * Math.PI) / 180;
  const w = [eB[0] * Math.cos(th) - eA[0] * Math.sin(th), eB[1] * Math.cos(th) - eA[1] * Math.sin(th)];
  const view = { x: tgt[0], y: tgt[1], h: 2.5, az: Math.atan2(w[0], -w[1]), polar: (50 * Math.PI) / 180, dist: 96 };
  const an = P((DOOR.a0 + DOOR.a1) / 2, bF + 2.2);
  return { meshes, cutaway, walk, spawn, view, anchor: { x: an[0], y: an[1], h: 6.4 }, footprint: block };
}

/** The part of a closed ring that runs alongside an open polyline (same vertex count order), for mesh bands. */
function toLine(offsetClosed, line) {
  // offsetRing keeps vertex order, so map each polyline point to the nearest offset vertex
  return line.map((p) => {
    let best = null, bd = Infinity;
    for (const q of offsetClosed) { const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if (d < bd) { bd = d; best = q; } }
    return best;
  });
}
