// The building sites: bare ground with its measured tones and relief, trenches full of muddy water, the plates and the
// thin concrete the lorries drive on, dust nets and plastic sheets, and the machines, huts and stacks of the day of the
// capture. Traced plan: data/works-plan.js, ground: data/soil-map.js, direction of the wheel tracks: data/track-map.js; the
// machines are generic shapes.
import * as THREE from 'three';
import { LAYER, BOTTOM, TOP, BACK, along } from '../build/facade.js';
import { encodeColor } from '../build/mesher.js';
import { spline, ellipse, shift, fbm, edgeDistance, scatter } from '../build/shape.js';
import { boulder } from './site.js';
import { bbox, distToSegment, finder, pointInRing, ringArea, SpatialGrid } from '../geo-utils.js';
import { LANDSCAPE, decodeRing } from '../data/landscape.js';
import { SOIL_MAP, NORTH_MAP } from '../data/soil-map.js';
import { TRACK_MAP } from '../data/track-map.js';
import { SITES, BARE, NORTH, FLOORS, PATCHES, WEEDY, PLATES, DUST, CONCRETE, TRENCHES, PUDDLES, PONDS, SHEETS, FILM, NETS, PILES, BASIN, BROKEN, THINGS, HOARDINGS, BARRIERS } from '../data/works-plan.js';
import { ccw, cw } from './campus.js';
import { car } from './vehicles.js';
import { besideAvenue } from './avenues.js';
import { SPORT_ZONES } from './sports.js';
import { GROUND } from './tones.js';

const D2R = Math.PI / 180, WEED = new THREE.Color('#5a7a36'), CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', WEEDS = 1;
export { SITES, NETS };

/** The measured net of the sites as functions of the position: height above the ground around, and tone. */
function soilNet(map) {
  const { x0, y0, step, tones, levels, rows } = map, lines = rows.split('|').map((r) => r.match(/\.\d+\.|[^.]/g) || []), len = (t) => (t.length > 1 ? +t.slice(1, -1) : 1);
  const nx = Math.max(...lines.map((l) => l.reduce((n, t) => n + len(t), 0))), ny = lines.length, kind = new Int8Array(nx * ny).fill(-1), up = new Float32Array(nx * ny);
  lines.forEach((l, j) => { let i = 0; for (const t of l) { if (t.length === 1) { const v = CODE.indexOf(t); kind[j * nx + i] = v >> 3; up[j * nx + i] = levels[v & 7]; } i += len(t); } });
  // shown in its own colour a level surface comes out like its tint (see tones.js); the texture of the layer averages 0.8. The
  // classes are pulled a little towards their mean: part of their spread is stones and ruts, which the texture has itself
  const mean = [0.549, 0.454, 0.406], pal = tones.map((t, i) => { const c = new THREE.Color(`#${t}`); return [c.r, c.g, c.b].map((v, q) => (i === WEEDS ? v * 1.18 : (mean[q] + (Math.sqrt(v) - mean[q]) * 0.8) ** 2 * [1.47, 1.45, 1.4][q])); }), at = (i, j) => (i >= 0 && j >= 0 && i < nx && j < ny ? j * nx + i : -1), a = [0, 0, 0], b = [0, 0, 0], out = [0, 0, 0, 0];
  const curve = (w, f) => { w[0] = 0.5 * (0.5 - f) ** 2; w[1] = 0.75 - f * f; w[2] = 0.5 * (0.5 + f) ** 2; };
  return {
    cells: (f) => { for (let k = 0; k < nx * ny; k++) if (kind[k] === WEEDS) f(x0 + ((k % nx) + 0.5) * step, y0 + (Math.floor(k / nx) + 0.5) * step); },
    height(x, y) { // rounded over 3 x 3 cells
      const u = (x - x0) / step - 0.5, v = (y - y0) / step - 0.5, i = Math.round(u), j = Math.round(v); let h = 0;
      curve(a, u - i); curve(b, v - j);
      for (let q = 0; q < 3; q++) for (let p = 0; p < 3; p++) { const k = at(i + p - 1, j + q - 1); if (k >= 0) h += a[p] * b[q] * up[k]; }
      return h;
    },
    paint(x, y) { // between the four nearest cells, their borders frayed; weeds keep to themselves. Null where nothing was measured
      const u = (x - x0) / step - 0.5 + 1.1 * (fbm(x / 3.3, y / 3.3, 2) - 0.5), v = (y - y0) / step - 0.5 + 1.1 * (fbm(x / 3.3 + 5, y / 3.3 + 9, 2) - 0.5), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j; let r = 0, s = 0, t = 0, w = 0, green = 0;
      for (let q = 0; q < 2; q++) for (let p = 0; p < 2; p++) {
        const k = at(i + p, j + q); if (k < 0 || kind[k] < 0) continue;
        const e = (p ? f : 1 - f) * (q ? g : 1 - g); if (kind[k] === WEEDS) { green += e; continue; }
        const c = pal[kind[k]]; r += c[0] * e; s += c[1] * e; t += c[2] * e; w += e;
      }
      if (!(w + green)) return null;
      if (green > w) { [r, s, t] = pal[WEEDS]; w = 1; }
      const e = (z) => Math.min(255, Math.sqrt(z / w) * 255); out[0] = e(r); out[1] = e(s); out[2] = e(t); out[3] = green > w ? LAYER.MEADOW : LAYER.RUBBLE;
      return out;
    },
  };
}

/** The measured directions of the wheel tracks: cells with marked lines, and the direction (radians, up to half a turn) between them. */
function trackField() {
  const { x0, y0, step, rows } = TRACK_MAP, cells = [], net = new Map();
  rows.split('|').forEach((r, j) => { let i = 0; for (const t of r.match(/\.\d+\.|[^.]/g) || []) { if (t.length > 1) { i += +t.slice(1, -1); continue; } const v = CODE.indexOf(t), a = ((v % 21) / 21) * Math.PI * 2, w = 0.5 + 0.5 * Math.floor(v / 21); net.set(j * 4096 + i, [Math.cos(a) * w, Math.sin(a) * w]); cells.push([x0 + (i + 0.5) * step, y0 + (j + 0.5) * step, w]); i++; } });
  const along = (x, y) => {
    const u = (x - x0) / step - 0.5, v = (y - y0) / step - 0.5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j; let c = 0, s = 0, w = 0;
    for (let q = 0; q < 2; q++) for (let p = 0; p < 2; p++) { const n = net.get((j + q) * 4096 + i + p), e = (p ? f : 1 - f) * (q ? g : 1 - g); if (n) { c += n[0] * e; s += n[1] * e; w += e; } }
    return w > 0.45 ? 0.5 * Math.atan2(s, c) : null;
  };
  return { cells, along, step };
}

/**
 * Wheel tracks on one piece of bare ground: lines that follow the measured directions, darker or paler than the earth around and
 * fading into it at their edges. They lie on the triangles of the terrain (same net as in Mesher.terrain), a finger above them.
 */
function ruts(C, M, field, ring, holes, step, top, inwards, paint, sand) {
  const b = bbox(ring), x0 = b.minX - step * 0.51, y0 = b.minY - step * 0.51, nx = Math.ceil((b.maxX - x0) / step) + 2, H = new Map(), r = () => M.rand();
  const node = (i, j) => { const k = j * nx + i; let h = H.get(k); if (h === undefined) H.set(k, (h = top(x0 + i * step, y0 + j * step))); return h; };
  const surface = (x, y) => { // height and slope of the terrain
    const u = (x - x0) / step, v = (y - y0) / step, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, h0 = node(i, j), h1 = node(i + 1, j), h2 = node(i + 1, j + 1), h3 = node(i, j + 1);
    const h = (i + j) & 1 ? (f >= g ? h0 + f * (h1 - h0) + g * (h2 - h1) : h0 + g * (h3 - h0) + f * (h2 - h3)) : f + g <= 1 ? h0 + f * (h1 - h0) + g * (h3 - h0) : h2 + (1 - f) * (h3 - h2) + (1 - g) * (h1 - h2);
    return [h, ((h1 - h0) * (1 - g) + (h2 - h3) * g) / step, ((h3 - h0) * (1 - f) + (h2 - h1) * f) / step];
  };
  const run = (x, y, turn, len) => { const out = []; let a = null; for (let s = 0; s < len; s += 1.8) { const q = field.along(x, y); if (q === null || inwards(x, y) < 1.4) break; let d = q + turn; if (a !== null && Math.cos(d - a) < 0) d += Math.PI; if (a !== null && Math.cos(d - a) < 0.6) break; a = d; x += Math.cos(d) * 1.8; y += Math.sin(d) * 1.8; out.push([x, y]); } return out; };
  M.at(0, 0, 1, 0, 0); let lines = 0;
  const keep = [M.cr, M.cg, M.cb, M.cl], draw = (line, off, w, tone) => {
    if (line.length < 4) return;
    const lift = sand ? 0.02 + 0.005 * (lines++ % 7) : 0.022; // on smooth sand lines that cross must not lie in one plane
    const write = (rows) => { // without the rows that the ones beside them describe well enough
      let i = 0, last = -1;
      while (i < rows.length) {
        const first = M.nv; M.grow(3, 12); [M.cr, M.cg, M.cb, M.cl] = rows[i].c; const side = [M.cr, M.cg, M.cb];
        rows[i].v.forEach((v, o) => { const m = o === 1 ? rows[i].k : 1; M.cr = Math.min(255, side[0] * m); M.cg = Math.min(255, side[1] * m); M.cb = Math.min(255, side[2] * m); M.vert(...v); });
        if (last >= 0) for (const o of [0, 1]) { const A = last + o, B = first + o; for (const v of [A + 1, B + 1, B, A + 1, B, A]) M.idx[M.ni++] = v; }
        last = first;
        let j = i + 1; while (j < rows.length - 1 && between(rows, i, j + 1)) j++;
        i = j;
      }
    };
    let rows = [];
    line.forEach(([x, y], i) => {
      const p = line[Math.max(0, i - 1)], q = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l, cx = x + uy * off, cy = y - ux * off, c = paint(cx, cy);
      if (c[3] === LAYER.MEADOW || inwards(cx, cy) < 1) { write(rows); rows = []; return; }
      const e = w * (0.8 + 0.4 * r()), k = Math.sqrt(1 + (tone - 1) * (i && i < line.length - 1 ? 0.75 + 0.5 * r() : 0));
      rows.push({ c: c.slice(), k, v: [-e, 0, e].map((t) => { const px = cx + uy * t, py = cy - ux * t, [h, gx, gy] = surface(px, py), n = 1 / Math.hypot(gx, gy, 1); return [px, h + lift, -py, -gx * n, n, gy * n, px, py]; }) });
    });
    write(rows);
    M.mark(2 * w);
  };
  // do the rows between a and b lie on a straight strip between the two, a finger's breadth at most above or below it?
  const between = (rows, a, b) => {
    const A = rows[a], B = rows[b];
    for (let i = a + 1; i < b; i++) {
      const R = rows[i], ax = B.v[1][0] - A.v[1][0], az = B.v[1][2] - A.v[1][2], t = ((R.v[1][0] - A.v[1][0]) * ax + (R.v[1][2] - A.v[1][2]) * az) / (ax * ax + az * az);
      if (R.c[3] !== A.c[3] || Math.abs(A.k + (B.k - A.k) * t - R.k) > 0.12) return false;
      for (let o = 0; o < 3; o++) { const p = A.v[o], q = B.v[o], v = R.v[o], d = p[1] + (q[1] - p[1]) * t - v[1]; if (d < -0.014 || d > 0.05 || Math.hypot(p[0] + (q[0] - p[0]) * t - v[0], p[2] + (q[2] - p[2]) * t - v[2]) > 0.15) return false; }
      for (let o = 0; o < 3; o++) if (Math.abs(A.c[o] + (B.c[o] - A.c[o]) * t - R.c[o]) > 18) return false;
    }
    return true;
  };
  for (const [cx, cy, w] of field.cells) {
    if (cx < b.minX || cx > b.maxX || cy < b.minY || cy > b.maxY) continue;
    for (let n = (C.detail ? 1.15 : 0.45) * w + r(); n >= 1; n--) {
      const x = cx + (r() - 0.5) * field.step, y = cy + (r() - 0.5) * field.step, len = 4 + 13 * w * r();
      if (inwards(x, y) < 1.5 || !pointInRing(x, y, ring) || holes.some((q) => pointInRing(x, y, q))) continue; // (nor can a line leave the ground: it ends near an edge)
      const line = [...run(x, y, Math.PI, len).reverse(), [x, y], ...run(x, y, 0, len)], pair = r() < 0.4, tone = r() < 0.68 ? 0.6 + 0.24 * r() : 1.14 + 0.2 * r(), wide = 0.2 + 0.3 * r();
      for (const off of pair ? [-0.95, 0.95] : [0]) draw(line, off, wide, tone);
    }
  }
  [M.cr, M.cg, M.cb, M.cl] = keep;
}

/** Tone of bare earth that was not measured (0 dark and damp … 0.62 dust, above that rubble): drawn-out patches, warped out of any regular shape. */
export function earth(x, y, bias = 0) {
  const wx = x + 15 * (fbm(x / 19 + 3, y / 19, 2) - 0.5), wy = y + 15 * (fbm(x / 19, y / 19 + 8, 2) - 0.5), a = 0.86 * wx - 0.51 * wy, b = 0.51 * wx + 0.86 * wy, g = fbm(a / 9 + 40, b / 6, 3);
  if (g > 0.76 && bias >= 0) return 0.7 + 1.6 * (g - 0.76);
  return Math.max(0, Math.min(0.62, 0.05 + 0.62 * fbm(a / 34 + 4, b / 12, 4) + 0.42 * (fbm(x / 4.3, y / 4.3, 2) - 0.5) + bias));
}

/** Building plots the capture does not reach (illustrative): levelled earth that has lain idle, grass coming back over most of it. */
export function idleGround(x, y) {
  const over = fbm(x / 58 + 11, y / 41 + 4, 4) + 0.35 * (fbm(x / 8, y / 8, 2) - 0.5);
  const pal = over > 0.44 ? [GROUND.meadow, LAYER.MEADOW, 1.4 * fbm(x / 24 + 7, y / 24, 3) - 0.35] : [['#7f6253', '#a07d6a', '#b39382', '#bda394'], LAYER.RUBBLE, 1.2 * fbm(x / 31 + 2, y / 17, 3) - 0.1];
  const f = Math.max(0, Math.min(0.999, pal[2])) * (pal[0].length - 1), a = encodeColor(pal[0][Math.floor(f)]), b = encodeColor(pal[0][Math.floor(f) + 1]), w = f % 1;
  return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w, pal[1]];
}

/** Height of a heap over its outline: steep at the foot, rounded at the top. */
function dome(ring, up = 0) {
  if (!up) return () => 0;
  const e = edgeDistance([ring], 9), half = (1.9 * Math.abs(ringArea(ring))) / ring.reduce((s, p, i) => s + Math.hypot(p[0] - ring[(i || ring.length) - 1][0], p[1] - ring[(i || ring.length) - 1][1]), 0);
  return (x, y) => (pointInRing(x, y, ring) ? up * (1 - (1 - Math.min(1, e(x, y) / half)) ** 1.6) * (0.85 + 0.3 * fbm(x / 1.1, y / 1.1, 2)) : 0);
}

export function worksGround(C, M) {
  const net = soilNet(SOIL_MAP), north = soilNet(NORTH_MAP), lines = new SpatialGrid(16), put = (line, r) => { for (let i = 1; i < line.length; i++) { const [ax, ay] = line[i - 1], [bx, by] = line[i], R = r + 2.4; lines.insertBox(Math.min(ax, bx) - R, Math.min(ay, by) - R, Math.max(ax, bx) + R, Math.max(ay, by) + R, { ax, ay, bx, by, R }); } };
  const road = ([l, w, tone, board, rows]) => { const line = spline(l, { step: 3, straight: 40 }); put(line, w / 2 + (NORTH.roads.some((q) => q[0] === l) ? 3 : 0)); return { line, w, tone, board, rows }; }, plated = PLATES.map(road), dust = [...DUST, ...NORTH.roads].map(road);
  const strips = CONCRETE.strips.map(([l, w]) => { put(l, w / 2); return [l, w]; }), wet = TRENCHES.map(([w, tone, l, dry]) => { put(l, Math.max(2.3, w / 2 + 1.1 * Math.min(1, w / 1.5))); return [w, tone, l, dry]; });
  for (const r of CONCRETE.areas) put([...r, r[0]], 1);
  put([[307.4, 33.6], [330.5, 22]], 3);
  const floors = [...FLOORS, ...NORTH.floors].map(([r, tones]) => { put([...r, r[0]], 1); return { ring: ccw(r), b: bbox(r), tones }; });
  for (const [x, y, a, b] of PUDDLES) put([[x - 0.1, y], [x + 0.1, y]], Math.max(a, b) + 0.9);
  // the ground is level along roads and trenches; pits are left out, the land around lies at height 0
  const ponds = [...PONDS, ...NORTH.ponds].map(([tone, r, h = 0.17, cut]) => { put([...r, r[0]], 0.6); return { tone, h, ring: ccw(cut ? r : spline(r, { closed: true, step: 1, straight: 1e9 })), b: bbox(r) }; });
  const cast = CONCRETE.areas.map((r) => ({ ring: r, b: bbox(r) })), flatAt = finder([...floors, ...ponds, ...cast]), level = (x, y) => { if (flatAt(x, y).some(({ ring, b }) => x > b.minX && x < b.maxX && y > b.minY && y < b.maxY && pointInRing(x, y, ring))) return 1; let k = 0; for (const e of lines.query(x, y)) { const d = distToSegment(x, y, e.ax, e.ay, e.bx, e.by); if (d < e.R) k = Math.max(k, Math.min(1, (e.R - d) / 2.4)); } return k; };
  const lie = (C.siteTop = (x, y) => Math.max(-0.01, 0.02 + (1 - level(x, y)) * (0.12 + Math.max(-0.12, net.height(x, y)) + 0.34 * (fbm(x / 4.3, y / 4.3, 3) - 0.4)))); // (never below the ground around)
  const sport = (r) => { const p = r.reduce((s, q) => [s[0] + q[0] / r.length, s[1] + q[1] / r.length], [0, 0]); return SPORT_ZONES.some((z) => pointInRing(p[0], p[1], z)); };
  C.bare = []; const field = trackField();
  const wild = GROUND.rubble.map(encodeColor);
  const paint = (C.siteTone = (x, y) => { const p = net.paint(x, y) || north.paint(x, y); if (p) return p; const f = earth(x, y) * (wild.length - 1.001), a = wild[Math.floor(f)], b = wild[Math.floor(f) + 1], w = f % 1; return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w, LAYER.RUBBLE]; });
  for (const [o, ...hs] of [...LANDSCAPE.soil.map(([, ...r]) => r.map((q) => decodeRing(q))), ...SITES.map((r) => [r]), ...BARE.map((r) => [r]), [NORTH.ring]]) {
    if (sport(o)) continue;
    const ring = ccw(o), holes = hs.filter((h) => Math.abs(ringArea(h)) > 900).map(cw), inwards = edgeDistance([ring, ...holes], 5);
    C.bare.push(ring);
    const top = (x, y) => { const d = inwards(x, y); return -0.09 + 0.11 * Math.min(1, d / 1.2) + (lie(x, y) - 0.02) * Math.min(1, d / 5); }; // the rim dips just below the grass
    if (o === NORTH.ring) { M.use(LAYER.RUBBLE, GROUND.rubble[1]).terrain(ring, 4, top, { paint }); continue; }
    M.use(LAYER.RUBBLE, GROUND.rubble[1]).terrain(ring, 2.1, top, { paint, holes });
    ruts(C, M, field, ring, holes, 2.1, top, inwards, paint);
  }
  for (const [ring, tones, , , , up] of BROKEN) { const rise = dome(ring, up), r = ccw(spline(ring, { closed: true, step: 1.2, straight: 1e9 })).map(([x, y]) => [x + 2 * (fbm(x / 1.7, y / 1.7, 2) - 0.5), y + 2 * (fbm(x / 1.7 + 9, y / 1.7, 2) - 0.5)]); M.use(LAYER.RUBBLE, tones[0]).terrain(r, 1.4, (x, y) => lie(x, y) + 0.035 + rise(x, y), { tones, tint: (x, y) => 0.35 + 1.5 * (fbm(x / 2.6, y / 2.6, 3) - 0.35) }); }
  const between = (tones, layer) => { const pal = tones.map(encodeColor), o = [0, 0, 0, layer]; return (f) => { f = Math.max(0, Math.min(0.9999, f)) * (pal.length - 1); const a = pal[Math.floor(f)], b = pal[Math.floor(f) + 1], w = f % 1; for (let i = 0; i < 3; i++) o[i] = a[i] + (b[i] - a[i]) * w; return o; }; };
  for (const f of floors) { const mix = between(f.tones, LAYER.STUCCO); f.paint = (x, y) => mix(0.5 + 1.5 * (fbm(x / 9 + 2, y / 6, 3) - 0.5) + 0.9 * (fbm(x / 1.8, y / 1.8 + 5, 2) - 0.5)); M.use(LAYER.STUCCO, f.tones[0]).terrain(f.ring, 1.7, () => 0.05, { paint: f.paint }); }
  let under = paint;
  for (const [ring, tones, flat, firm = 0, sand, lift = 0] of [...PATCHES, NORTH.heap]) { // ground of another kind with a clear edge
    const r = ccw(spline(ring, { closed: true, step: 1.1, straight: 1e9 })).map(([x, y]) => [x + 2.2 * (fbm(x / 1.7, y / 1.7, 2) - 0.5), y + 2.2 * (fbm(x / 1.7 + 9, y / 1.7, 2) - 0.5)]), floor = floors.find((f) => pointInRing(...ring[0], f.ring)), mix = between(tones, floor || sand ? LAYER.STUCCO : LAYER.RUBBLE), edge = edgeDistance([r], 5), rim = Math.min(3.4, (2 * Math.abs(ringArea(r))) / r.reduce((s, p, i) => s + Math.hypot(p[0] - r[(i || r.length) - 1][0], p[1] - r[(i || r.length) - 1][1]), 0)), top = flat ? () => flat : (x, y) => lie(x, y) + 0.06 + lift;
    const base = under, own = (x, y) => { // frays into the ground around, here a hand wide, there several metres
      const o = mix(0.5 + 1.7 * (fbm(x / 3.1 + 4, y / 3.1, 3) - 0.5)), k = flat ? 1 : Math.max(0, Math.min(1, (edge(x, y) / rim + firm + 2.6 * (fbm(x / 2.7, y / 2.7 + 11, 3) - 0.5)) * 1.6)); if (k >= 1) return o;
      const g = floor ? floor.paint(x, y) : lift ? base(x, y) : paint(x, y), q = sand && g[3] === LAYER.RUBBLE ? 0.83 : 1; if (g[3] !== o[3] && !sand) return o; for (let i = 0; i < 3; i++) o[i] = g[i] * q + (o[i] - g[i] * q) * k; return o;
    };
    under = (x, y) => own(x, y).slice();
    M.use(LAYER.RUBBLE, tones[0]).terrain(r, 1.3, top, { paint: own }); if (!flat) ruts(C, M, field, r, [], 1.3, top, edge, own, sand);
  }
  const covers = NETS.map(([o]) => ({ ring: o, b: bbox(o) }));
  net.cells((x, y) => { const u = M.rand(), v = M.rand(), px = x + 2.6 * (u - 0.5), py = y + 2.6 * (v - 0.5); if (u < 0.75 && level(px, py) < 0.5 && C.bare.some((r) => pointInRing(px, py, r)) && !covers.some((q) => pointInRing(px, py, q.ring))) C.tufts.push([px, py, lie(px, py) - 0.03, 0.45 + 0.5 * v, u < 0.4 ? 0 : 2, false, undefined, WEED]); });
  for (const [ring, tone, n] of WEEDY) { const c = new THREE.Color(tone), g = new THREE.Color('#6b8440'); for (const k of ['r', 'g', 'b']) c[k] = Math.max(0, (c[k] - 0.4 * g[k]) / 0.6); /* takes the green out that every leaf keeps (trees.js) */ for (const [x, y] of scatter(ring, 1 / n, () => M.rand(), { gap: 0.4 })) { const q = M.rand(); if (fbm(x / 2.2, y / 2.2, 2) > 0.36) C.tufts.push([x, y, lie(x, y) - 0.02, 0.3 + 0.45 * M.rand(), q < 0.62 ? 3 : q < 0.8 ? 0 : 2, false, 0.35 + 0.5 * M.rand(), c]); } }
  roads(M, plated, dust, strips);
  for (const [w, tone, l, dry] of wet) { const k = Math.min(1, w / 1.5), a = w / 2 + 0.42 * k, b = w / 2 + 1.1 * k; M.use(LAYER.RUBBLE, '#937563').sweep(l, [[b, 0], [a, 0.2 * k], [w / 2, 0.045]], {}).sweep(l, [[-w / 2, 0.045], [-a, 0.2 * k], [-b, 0]], {}).use(dry ? LAYER.RUBBLE : LAYER.GLOSS, tone).sweep(l, [[w / 2, 0.05], [-w / 2, 0.05]], {}); }
  for (const [x, y, a, b, deg, tone] of PUDDLES) M.use(LAYER.GLOSS, tone).cap(ellipse(x, y, a, b, deg, 22).map((p) => { const k = 0.75 + 0.5 * fbm(p[0] / 1.7, p[1] / 1.7, 2); return [x + (p[0] - x) * k, y + (p[1] - y) * k]; }), [], 0.055);
  for (const { tone, ring, h } of ponds) M.use(LAYER.GLOSS, tone).cap(ring, [], h);
  // ---- sheets and nets follow the ground under them
  const edged = (ring, step) => ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); return Array.from({ length: n }, (_, k) => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]); }); // whole sheets keep their corners
  const drape = (ring, step, up, rough, tones, tint, layer = LAYER.STUCCO, rag = 1.6) => { const r = ccw(rag < 1 ? edged(ring, step) : spline(ring, { closed: true, step, straight: 1e9 })).map(([x, y]) => [x + rag * (fbm(x / 1.7, y / 1.7, 2) - 0.5), y + rag * (fbm(x / 1.7 + 9, y / 1.7, 2) - 0.5)]); M.use(layer, tones[0]).terrain(r, step, (x, y) => lie(x, y) + up + rough * fbm(x / 1.9, y / 1.9, 3), { tones, tint }); };
  const crease = (s, t) => 1 - Math.abs(2 * fbm(s, t, 3) - 1); // sharp ridges
  for (const q of SHEETS) { const [r, tones] = q.length === 2 ? q : [q, ['#474a50', '#676b72', '#959ba3']]; drape(r, 0.7, 0.05, 0.3, tones, (x, y) => { const s = 0.87 * x - 0.5 * y, t = 0.5 * x + 0.87 * y; return 0.12 + 0.9 * (fbm(s / 7 + 3, t / 3, 3) - 0.2); });
    const b = bbox(r), n = Math.min(4500, 5 * (b.maxX - b.minX) * (b.maxY - b.minY)), mid = new THREE.Color(tones[tones.length >> 1]), pale = mid.clone().lerp(new THREE.Color(tones[tones.length - 1]), 0.75), deep = mid.clone().lerp(new THREE.Color(tones[0]), 0.7); // creases catch the light
    for (let i = 0; i < n; i++) {
      let x = b.minX + (b.maxX - b.minX) * M.rand(), y = b.minY + (b.maxY - b.minY) * M.rand(), g = -0.5 + 0.9 * (M.rand() - 0.5); const line = [], len = 0.9 + 1.7 * M.rand();
      for (let u = 0; u <= len; u += 0.45) { if (!pointInRing(x, y, r)) break; line.push([x, y, lie(x, y) + 0.1 + 0.3 * fbm(x / 1.9, y / 1.9, 3)]); x += 0.45 * Math.cos(g); y += 0.45 * Math.sin(g); g += 0.9 * (M.rand() - 0.5); }
      if (line.length > 2) { const d = 0.015 + 0.03 * M.rand(); M.use(LAYER.STUCCO, `#${(M.rand() < 0.7 ? pale : deep).getHexString()}`, 0.2).sweep(line, [[d, 0], [-d, 0]], { smooth: true }); }
    }
  }
  for (const r of FILM) {
    drape(r, 1.9, 0.12, 0.34, ['#cdd2d5', '#e9ecee', '#f0f2f3'], (x, y) => 0.3 + 0.9 * fbm(x / 3, y / 3, 2), LAYER.STUCCO, 0.7);
    for (const [px, py] of scatter(r, 7, () => M.rand())) { // folds
      let x = px, y = py, g = -0.55 + (M.rand() < 0.3 ? 1.5 : 0) + 0.7 * (M.rand() - 0.5); const line = [], len = 1.5 + 5 * M.rand() ** 2;
      for (let u = 0; u <= len; u += 0.7) { if (!pointInRing(x, y, r)) break; line.push([x, y, lie(x, y) + 0.17 + 0.34 * fbm(x / 1.9, y / 1.9, 3)]); x += 0.7 * Math.cos(g); y += 0.7 * Math.sin(g); g += 0.3 * (M.rand() - 0.5); }
      if (line.length > 2) { const d = 0.02 + 0.03 * M.rand(); M.use(LAYER.STUCCO, M.rand() < 0.6 ? '#c3cad0' : '#fafbfb', 0.2).sweep(line, [[d, 0], [-d, 0]], { smooth: true }); }
    }
  }
  for (const [ring, tones, thin, deg = 62] of [...NETS, ...NORTH.nets]) { // strips laid side by side, crumpled along their length
    const w = thin ? 6 : 3.6, a = Math.cos(deg * D2R), c = Math.sin(deg * D2R);
    drape(ring, thin ? 1.15 : 0.8, thin ? 0.05 : 0.08, thin ? 0.25 : 0.34, thin ? ['#7d766b', ...tones] : [tones[0], ...tones, new THREE.Color(tones[tones.length - 1]).lerp(new THREE.Color('#d8f0e4'), 0.35)], (x, y) => {
      const s = a * x + c * y, t = c * x - a * y + 2.2 * (fbm(s / 9, t0(x, y), 2) - 0.5), k = Math.floor(t / w), f = t / w - k, fold = 1.5 * Math.max(-0.12, crease(s / 7 + k * 3.7, t / 1.3) - 0.86);
      return thin && f < 0.09 ? 0.12 : (thin ? 0.36 + 0.5 * fbm(s / 11 + k * 7.3, t / 2.6, 3) : 0.5 + 0.5 * (fbm(s / 9 + 3, t / 5, 2) - 0.5)) + fold - (thin && fbm(s / 9 + 7, t / 1.3, 3) > 0.72 ? 0.4 : 0);
    }, thin ? LAYER.RUBBLE : LAYER.STUCCO, thin ? 1.6 : 0.8);
    { // seams and torn threads: pale lines along the strips, some across
      const b = bbox(ring), R = Math.hypot(b.maxX - b.minX, b.maxY - b.minY) / 2, mx = (b.minX + b.maxX) / 2, my = (b.minY + b.maxY) / 2, bright = new THREE.Color(tones[tones.length - 1]).lerp(new THREE.Color(thin ? '#36ad8f' : '#58c4a2'), thin ? 0.85 : 0.35), up = thin ? 0.3 : 0.36;
      for (let pass = thin ? Math.ceil(R / 11) : 1; pass > 0; pass--) for (let q = -R; q < R; q += w * (thin ? 0.05 + 0.2 * M.rand() : 0.12 + 0.4 * M.rand())) {
        M.use(LAYER.STUCCO, !thin && M.rand() < 0.6 ? tones[0] : `#${bright.getHexString()}`, 0.2);
        const over = M.rand() < 0.3, turn = thin ? 0.8 * (M.rand() - 0.5) : 0, [ux, uy] = [Math.cos(deg * D2R + turn - (over ? Math.PI / 2 : 0)), Math.sin(deg * D2R + turn - (over ? Math.PI / 2 : 0))], from = -R + 2 * R * M.rand(), len = 5 + 22 * M.rand(), path = [];
        for (let u = from; u < from + len; u += 1.1) { const o = q + 1.6 * (fbm(u / 6, q, 2) - 0.5), x = mx + ux * u + uy * o, y = my + uy * u - ux * o; if (!pointInRing(x, y, ring)) { if (path.length) break; continue; } path.push([x, y, lie(x, y)]); }
        if (path.length > 3) { const d = thin ? 0.03 + 0.09 * M.rand() ** 2 : 0.03 + 0.06 * M.rand(); M.sweep(path, [[d, up], [-d, up]], { smooth: true }); }
      }
    }
    const b = bbox(ring); C.noTrees.insertBox(b.minX, b.minY, b.maxX, b.maxY, { ring });
  }
  for (const [o, ...hs] of LANDSCAPE.tarps) { // nets on the sites outside the campus
    const r = decodeRing(o); if (sport(r) || covers.some((q) => pointInRing(...r[0], q.ring)) || SITES.some((z) => pointInRing(...r[0], z))) continue;
    M.use(LAYER.STUCCO, '#3f9f84').terrain(ccw(r), 2.6, (x, y) => lie(x, y) + 0.12 + 0.3 * fbm(x / 3, y / 3, 2), { tones: ['#2f8a70', '#3f9f84', '#54b295'], tint: (x, y) => fbm(x / 7, y / 7, 3), holes: hs.map((h) => cw(decodeRing(h))) });
  }
}
const t0 = (x, y) => (x - y) / 40;

/** Roads for the lorries: loose plates, rolled dust, cast concrete. */
function roads(M, plated, dust, strips) {
  for (const [n, { line, w, tone }] of dust.entries()) {
    const up = n < DUST.length ? 0 : 0.018 * (n % 3); // where two of the northern ones meet one lies over the other
    const rag = (d) => shift(line, d).map((q, i) => { const p = line[i], k = 1 + 0.4 * (fbm(p[0] / 5 + d, p[1] / 5, 2) - 0.5); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; });
    M.use(LAYER.STUCCO, tone).cap(ccw([...rag(w / 2), ...rag(-w / 2).reverse()]), [], 0.075 + up);
    [[-0.3, 0.2], [-0.08, 0.17], [0.12, 0.2], [0.33, 0.2]].forEach(([c, k], i) => M.use(LAYER.STUCCO, tone, 0.16).sweep(shift(line, c * w), [[(k * w) / 2, 0.082 + up + i * 0.002], [(-k * w) / 2, 0.082 + up + i * 0.002]], { smooth: true }));
  }
  for (const { line, w, tone, board, rows } of plated) { // rows across the line, every plate a little out of place
    const n = rows ?? Math.max(1, Math.round(w / 2.3)), b = w / n, base = new THREE.Color(tone), L = line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0);
    const at = (s) => { for (let i = 1; i < line.length; i++) { const [ax, ay] = line[i - 1], [bx, by] = line[i], l = Math.hypot(bx - ax, by - ay); if (s <= l || i === line.length - 1) return [ax + ((bx - ax) * s) / l, ay + ((by - ay) * s) / l, (bx - ax) / l, (by - ay) / l]; s -= l; } return null; };
    for (let s = 0; s < L - 2;) {
      const l = Math.min(L - s, board ? board * (0.9 + 0.2 * M.rand()) : w < 5.5 && n > 1 ? 1.5 + 0.5 * M.rand() : 5.4 + 1.4 * M.rand()), [x, y, ux, uy] = at(s + l / 2);
      const cross = l < 3 ? [[0, w]] : Array.from({ length: n }, (_, k) => [(k + 0.5) * b - w / 2, b]); // short planks lie across the road
      for (const [t, d] of cross) M.use(LAYER.STUCCO, `#${base.clone().multiplyScalar(0.94 + 0.12 * M.rand()).getHexString()}`).at(x, y, ux, uy, 0).boxAt(0.4 * (M.rand() - 0.5) * Math.min(1, l / 5), t + 0.12 * (M.rand() - 0.5), -0.1, 0.12 + 0.05 * M.rand(), l - 0.07, d - 0.07, 0.024 * (M.rand() - 0.5));
      s += l;
    }
  }
  M.use(LAYER.STUCCO, '#cdc5c4');
  for (const [l, w] of strips) M.sweep(l, [[w / 2, -0.05], [w / 2, 0.18], [-w / 2, 0.18], [-w / 2, -0.05]], { caps: true });
  for (const l of CONCRETE.rails) rails(M.use(LAYER.PLAIN, '#e3e4e6'), l, 0.16, 0.85, 0.028);
  M.use(LAYER.STUCCO, '#d6d1cf'); for (const r of CONCRETE.areas) M.cap(ccw(r), [], 0.176, { ang: 0.4 }).walls(ccw(r), -0.05, 0.176);
}

// ------------------------------------------------------------------ what stands on the ground
const box = (x, y, l, d, deg) => { const c = Math.cos(deg * D2R), n = Math.sin(deg * D2R); return [[-l / 2, -d / 2], [l / 2, -d / 2], [l / 2, d / 2], [-l / 2, d / 2]].map(([u, v]) => [x + u * c - v * n, y + u * n + v * c]); };
/** Tapered block with an uneven top: tarpaulin over a stack. */
function heap(F, a, b, h, k = 0.8) {
  const M = F, q = [[-1, 1], [1, 1], [1, -1], [-1, -1]], lo = q.map(([s, t]) => [(s * a) / 2, -0.1, (t * b) / 2]), hi = q.map(([s, t]) => [(s * a * k) / 2, h * (0.86 + 0.28 * M.rand()), (t * b * k) / 2]);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; F.quad(lo[i], lo[j], hi[j], hi[i]); }
  return F.quad(hi[0], hi[1], hi[2], hi[3]);
}
const rails = (M, pts, z, h, r) => { for (const k of [0.5, 1]) M.tube(pts.map((p) => [p[0], p[1], z + h * k]), r, 5); for (const p of along(pts, 1.9)) M.tube([[p[0], p[1], z - 0.1], [p[0], p[1], z + h]], r, 5); };

/** Lattice boom between two points: four chords, lacing on all sides. */
function lattice(M, a, b, w, tone) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d = [0, 1, 2].map((i) => (b[i] - a[i]) / L), e = Math.hypot(d[0], d[1]), u = e > 1e-6 ? [-d[1] / e, d[0] / e, 0] : [1, 0, 0], v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], N = Math.max(3, Math.round(L / 1.3));
  const node = (i, q) => { const f = i / N, k = w * Math.min(1, 0.3 + f * 8, 0.3 + (1 - f) * 6), p = q === 0 || q === 3 ? -k : k, r = q < 2 ? -k : k; return [0, 1, 2].map((j) => a[j] + d[j] * L * f + u[j] * p + v[j] * r); };
  M.use(LAYER.PLAIN, tone);
  for (let q = 0; q < 4; q++) M.tube(Array.from({ length: N + 1 }, (_, i) => node(i, q)), 0.06, 5);
  for (let i = 0; i < N; i++) for (let q = 0; q < 4; q++) M.tube(i % 2 ? [node(i, q), node(i + 1, (q + 1) % 4)] : [node(i, (q + 1) % 4), node(i + 1, q)], 0.032, 4);
}

const MAKE = {
  box(M, F, C, { x, y, z, deg, p: [a, b, tint, h = 2.75, top] }) {
    F.use(LAYER.RIB, tint).box(-a / 2, a / 2, -0.1, h, -b / 2, b / 2, BOTTOM | TOP).use(LAYER.SEAM, top ?? new THREE.Color(tint).lerp(new THREE.Color('#dfe2e2'), 0.08)).box(-a / 2 - 0.06, a / 2 + 0.06, h, h + 0.14, -b / 2 - 0.06, b / 2 + 0.06, BOTTOM);
    for (let s = -a / 2 + 1; s < a / 2 - 1; s += 2.8) F.use(LAYER.PLAIN, '#39464e').box(s, s + 1, 1.1, 2.1, b / 2, b / 2 + 0.03, BACK).box(s, s + 1, 1.1, 2.1, -b / 2 - 0.03, -b / 2, 0);
    C.solid('', box(x, y, a, b, deg), 0, z + h, { pick: false });
  },
  cover(M, F, C, { p: [a, b, tint, h = 1.4] }) { heap(F.use(LAYER.STUCCO, tint), a, b, h, 0.84); },
  pipes(M, F, C, { x, y, z, deg, p: [a, b, r = 0.36, tint] }) {
    const g = r / 0.36, c = Math.cos(deg * D2R), n = Math.sin(deg * D2R), k = Math.max(2, Math.round(b / (0.8 * g)));
    for (let lay = 0; lay < 2; lay++) for (let i = 0; i < k - lay; i++) {
      if (lay && M.rand() < 0.35) continue;
      const v = (i - (k - 1 - lay) / 2) * 0.78 * g, l = (a / 2) * (0.86 + 0.14 * M.rand()), h = z + r + lay * 0.66 * g;
      M.use(LAYER.PLAIN, tint ?? (lay ? '#c3c6c7' : '#b2b5b6'), 0.16).tube([[x - c * l - n * v, y - n * l + c * v, h], [x + c * l - n * v, y + n * l + c * v, h]], r, r < 0.2 ? 5 : 9);
    }
    C.solid('', box(x, y, a, b, deg), 0, 1.4 * g, { pick: false });
  },
  /** Drums or tubs in a group: places relative to x, y with the height they stand at. */
  drums(M, F, C, { x, y, z, p: [list, tint, h = 0.85] }) { M.use(LAYER.PLAIN, tint); for (const [u, v, up = 0] of list) M.cyl(x + u, y + v, z + up - 0.05, z + up + h, 0.47, 0.47, 14); },
  /** Heap of loose earth or gravel. */
  mound(M, F, C, { x, y, deg, p: [a, b, h, tones] }) {
    const r = ccw(ellipse(x, y, a, b, deg, 30).map(([u, v]) => { const k = 0.86 + 0.28 * fbm(u / 1.9, v / 1.9, 2); return [x + (u - x) * k, y + (v - y) * k]; })), rise = dome(r, h);
    M.use(LAYER.RUBBLE, tones[0]).terrain(r, 0.6, (u, v) => C.siteTop(u, v) - 0.08 + rise(u, v), { tones, tint: (u, v) => 0.2 + 1.2 * (fbm(u / 1.5, v / 1.5, 3) - 0.2) });
  },
  car(M, F, C, { x, y, deg, p: [tint, type = 'sedan'] }) { car(M, x, y, deg * D2R, x * 1.3 + y * 0.7, { tint, type }); },
  /** Concrete blocks or steel parts, stacked; only what can be seen is drawn. */
  blocks(M, F, C, { x, y, deg, p: [a, b, tint, L = 3] }) {
    const nx = Math.round(a / 1.2), ny = Math.round(b / 1.2), base = new THREE.Color(tint);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const n = L, sag = M.rand() < 0.12 ? -0.35 : 0, edge = !i || !j || i === nx - 1 || j === ny - 1;
      for (let l = edge ? 0 : Math.max(0, n - 2); l < n; l++) M.use(LAYER.CONCRETE, `#${base.clone().multiplyScalar(0.82 + 0.36 * M.rand()).getHexString()}`).at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), F.oy).boxAt((i + 0.5 - nx / 2) * 1.2, (j + 0.5 - ny / 2) * 1.2, l * 0.95 - 0.1, l * 0.95 + 0.84 + (l === n - 1 ? sag + 0.1 * M.rand() : 0), 1.13, 1.13, 0.06 * (M.rand() - 0.5), l < n - 1 ? BOTTOM | TOP : BOTTOM); }
    C.solid('', box(x, y, a, b, deg), 0, 2.8, { pick: false });
  },
  /** Loading test of a pile: concrete blocks piled in steps on steel beams that stick out at both ends. */
  load(M, F, C, { x, y, z, deg, p: [a, b, n, tint, [before, after], both] }) {
    const base = new THREE.Color(tint), nx = Math.round(a / 1.95), ny = Math.round(b / 1.02), l = a / nx, w = b / ny, lift = 1.35, level = (i, j) => (i < 0 || j < 0 || i >= nx || j >= ny ? 0 : n - Math.max(0, both ? 2 - Math.min(i, nx - 1 - i, j >> 1, (ny - 1 - j) >> 1) : i === 0 || i === nx - 1 ? 1 : 0));
    for (const s of [-1, 1]) F.use(LAYER.CONCRETE, '#8f8579').box(s * (a / 2 - 0.9) - 0.6, s * (a / 2 - 0.9) + 0.6, -0.1, 0.85, -b / 2 + 0.2, b / 2 - 0.2, BOTTOM);
    for (const t of [-0.41, 0, 0.41]) F.use(LAYER.PLAIN, '#c69a45').box(-a / 2 - before, a / 2 + after, 0.85, lift, t * b - 0.2, t * b + 0.2, 0);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = Math.min(level(i - 1, j), level(i + 1, j), level(i, j - 1), level(i, j + 1), level(i, j) - 1), e = level(i, j); k < e; k++) F.use(LAYER.CONCRETE, `#${base.clone().multiplyScalar(0.88 + 0.24 * M.rand()).getHexString()}`).boxAt((i + 0.5) * l - a / 2 + 0.06 * (M.rand() - 0.5), (j + 0.5) * w - b / 2, lift + k * 1.05, lift + k * 1.05 + 1.02, l - 0.07, w - 0.05, 0.03 * (M.rand() - 0.5));
    C.solid('', box(x, y, a, b, deg), 0, z + lift + n * 1.05, { pick: false });
  },
  /** Counterweights of a pile press, thrown down in a heap: place, direction, size, height of the foot. */
  weights(M, F, C, { x, y, z, p: [list] }) { for (const [u, v, g, a, b, h = 0.9, foot = 0] of list) M.use(LAYER.CONCRETE, ['#7d5c4a', '#8c6a55', '#6d5143', '#97806f'][Math.floor(M.rand() * 4)]).at(x + u, y + v, Math.cos(g * D2R), Math.sin(g * D2R), z).box(-a / 2, a / 2, foot - 0.05, foot + h, -b / 2, b / 2, BOTTOM); },
  /** Open steel trough with water in it. */
  tub(M, F, C, { p: [a, b, tint, water, h = 1.2] }) {
    const u = a / 2, v = b / 2; F.use(LAYER.PLAIN, tint); for (const s of [-1, 1]) F.box(s * (u - 0.05) - 0.05, s * (u - 0.05) + 0.05, -0.05, h, -v, v, BOTTOM).box(-u + 0.1, u - 0.1, -0.05, h, s * (v - 0.05) - 0.05, s * (v - 0.05) + 0.05, BOTTOM);
    F.box(-u * 0.72, -u * 0.72 + 0.12, h - 0.1, h, -v, v, 0).use(LAYER.GLOSS, water).box(-u + 0.1, u - 0.1, 0, h - 0.45, -v + 0.1, v - 0.1, BOTTOM);
  },
  /** Long steel frame lying on the ground: two beams with plates between them. */
  frame(M, F, C, { p: [a, b, tint, h] }) {
    F.use(LAYER.PLAIN, '#2c343b').box(-a / 2 + 0.1, a / 2 - 0.9, 0.05, h * 0.55, -b / 2 + 0.12, b / 2 - 0.12, BOTTOM).use(LAYER.PLAIN, tint); for (const s of [-1, 1]) F.box(-a / 2, a / 2 - 0.8, 0, h, s * (b / 2 - 0.08) - 0.08, s * (b / 2 - 0.08) + 0.08, BOTTOM);
    for (const [s, w] of [[-0.5, 0.25], [-0.34, 0.35], [-0.18, 0.4], [0.02, 0.3], [0.16, 0.7]]) F.box(s * a, s * a + w, h - 0.12, h - 0.01, -b / 2 + 0.1, b / 2 - 0.1, 0);
    F.use(LAYER.PLAIN, '#b98a3c').box(a / 2 - 0.8, a / 2, 0.05, h * 0.9, -b * 0.4, b * 0.4, BOTTOM);
  },
  /** Generator or pump inside a yellow fence. */
  gen(M, F, C, { x, y, z, deg, p: [a, b, tint, cloth, h = 1.95] }) { // generator behind a yellow railing, or behind yellow cloth along these lines
    F.use(LAYER.PANEL, tint).box(-a / 2, a / 2, 0.25, h, -b / 2, b / 2, BOTTOM).use(LAYER.PLAIN, '#2c3132').box(-a / 2 - 0.02, -a / 2 + 0.5, 0.5, h - 0.35, -b / 2 - 0.02, b / 2 + 0.02, BACK).box(-a * 0.1, a * 0.3, h, h + 0.1, -b * 0.3, b * 0.3, BOTTOM).box(-a / 2, a / 2, 0, 0.26, -b / 2 + 0.15, b / 2 - 0.15, BOTTOM);
    if (cloth) { M.use(LAYER.STUCCO, '#dfa22c'); for (const l of cloth) M.sweep(l, [[0.24, z], [0.03, z + 1.1], [-0.03, z + 1.1], [-0.24, z]], { caps: true }); return; }
    const c = box(x, y, a + 2.8, b + 2.6, deg), r = c.flatMap((p, i) => { const q = c[(i + 3) % 4], s = c[(i + 1) % 4], to = (o) => { const l = Math.hypot(o[0] - p[0], o[1] - p[1]); return [p[0] + ((o[0] - p[0]) * 1.1) / l, p[1] + ((o[1] - p[1]) * 1.1) / l]; }; return [to(q), to(s)]; });
    rails(M.use(LAYER.PLAIN, '#dd9f2c'), [...r, r[0]], z, 1.15, 0.055);
  },
  tank(M, F, C, { x, y, z, p: [r] }) { M.use(LAYER.PLAIN, '#e9ebeb').cyl(x, y, z - 0.1, z + 1.7, r, r, 20, { top: false }).cyl(x, y, z + 1.7, z + 2, r, 0.25, 20); },
  /** Cement silo lying on a frame, with the drum of its dust filter at one end. */
  silo(M, F, C, { x, y, z, deg, p: [a, b, tint] }) {
    const c = Math.cos(deg * D2R), n = Math.sin(deg * D2R), at = (s) => [x + c * s, y + n * s], w = b / 2, lo = z + 2.3, hi = z + 4.65, e = 0.35;
    for (const s of [-0.42, -0.14, 0.14, 0.42]) for (const t of [-1, 1]) F.use(LAYER.PLAIN, '#7c8388').box(s * a - 0.09, s * a + 0.09, -0.1, 2.35, t * (w - 0.25) - 0.09, t * (w - 0.25) + 0.09, TOP | BOTTOM);
    for (const h of [0.35, 2.2]) for (const t of [-1, 1]) F.box(-a * 0.44, a * 0.44, h - 0.07, h + 0.07, t * (w - 0.25) - 0.06, t * (w - 0.25) + 0.06, 0);
    F.use(LAYER.PANEL, new THREE.Color(tint).multiplyScalar(0.8)); for (let s = -a / 2 + 0.7; s < a / 2; s += 1.56) F.box(s - 0.05, s + 0.05, 2.62, 4.32, -w - 0.05, w + 0.05, 0);
    M.use(LAYER.PANEL, tint).sweep([at(-a / 2), at(a / 2)], [[w, lo + e], [w, hi - e], [w - e, hi], [e - w, hi], [-w, hi - e], [-w, lo + e], [e - w, lo], [w - e, lo], [w, lo + e]], { caps: true });
    M.use(LAYER.PLAIN, '#aeb4b8').cyl(...at(a / 2 - 0.9), hi - 0.02, hi + 0.95, 0.52, 0.52, 16).use(LAYER.PLAIN, '#8b9297').cyl(...at(-a / 2 + 1.2), hi - 0.02, hi + 0.12, 0.3, 0.3, 14);
    C.solid('', box(x, y, a, b, deg), 0, hi, { pick: false });
  },
  /** Pipe of a screw conveyor between points relative to x, y. */
  screw(M, F, C, { x, y, z, p: [path, tint, r = 0.15] }) { M.use(LAYER.PLAIN, tint).tube(path.map(([u, v, h]) => [x + u, y + v, z + h]), r, r < 0.1 ? 5 : 8); },
  /** Mixer on a blue frame. */
  mixer(M, F, C, { x, y, z, deg, p: [a, b, tint] }) {
    F.use(LAYER.PLAIN, tint); for (const s of [-1, 1]) for (const t of [-1, 1]) F.box(s * (a / 2 - 0.08) - 0.08, s * (a / 2 - 0.08) + 0.08, -0.1, 1.9, t * (b / 2 - 0.08) - 0.08, t * (b / 2 - 0.08) + 0.08, BOTTOM);
    F.box(-a / 2, a / 2, 1.05, 1.25, -b / 2, b / 2, 0).box(-a / 2, a * 0.05, 1.25, 2.2, -b / 2 + 0.1, b / 2 - 0.1, BOTTOM).use(LAYER.PLAIN, '#39424a').box(a * 0.1, a / 2 - 0.1, 1.25, 1.8, -b * 0.3, b * 0.3, BOTTOM).box(-a * 0.3, a * 0.3, 0.1, 1.05, -b * 0.32, b * 0.32, BOTTOM);
    C.solid('', box(x, y, a, b, deg), 0, z + 2, { pick: false });
  },
  /** Glazed box of a gatekeeper: pale frame, a bar across the roof. */
  kiosk(M, F, C, { x, y, z, deg, p: [a, b, tint, h = 2.1] }) {
    const u = a / 2, v = b / 2;
    F.use(LAYER.GLOSS, tint).box(-u + 0.05, u - 0.05, 0, h - 0.04, -v + 0.05, v - 0.05, BOTTOM).use(LAYER.PLAIN, '#cdd1d1');
    for (const s of [-1, 1]) F.box(s * (u - 0.05) - 0.05, s * (u - 0.05) + 0.05, h - 0.12, h, -v, v, 0).box(-u, u, h - 0.12, h, s * (v - 0.05) - 0.05, s * (v - 0.05) + 0.05, 0).box(-u, u, 0.85, 0.93, s * v - 0.02, s * v + 0.02, 0);
    F.box(-u, u, h - 0.06, h + 0.02, -0.05, 0.05, BOTTOM); for (const s of [-1, 1]) for (const t of [-1, 1]) F.box(s * (u - 0.05) - 0.05, s * (u - 0.05) + 0.05, 0, h, t * (v - 0.05) - 0.05, t * (v - 0.05) + 0.05, TOP | BOTTOM);
    C.solid('', box(x, y, a, b, deg), 0, z + h, { pick: false });
  },
  /** Square opening in the paving with a pale rim. */
  pit(M, F, C, { p: [a, b] }) { F.use(LAYER.CONCRETE, '#cfccc5').box(-a / 2, a / 2, -0.05, 0.12, -b / 2, b / 2, BOTTOM).use(LAYER.SOIL, '#5b4c3f').box(-a / 2 + 0.2, a / 2 - 0.2, 0.1, 0.135, -b / 2 + 0.2, b / 2 - 0.2, BOTTOM); },
  parasol(M, F, C, { x, y, z, p: [r, tint, h = 2.1] }) { // one tone, or one for each of its eight gores
    const rim = (k) => [r * Math.cos((k * Math.PI) / 4), h - 0.38, -r * Math.sin((k * Math.PI) / 4)];
    if (Array.isArray(tint)) tint.forEach((c, i) => F.use(LAYER.STUCCO, c).quad(rim(i), rim(i + 1), [0, h, 0], [0, h, 0])); else M.use(LAYER.STUCCO, tint).cyl(x, y, z + h - 0.3, z + h, r, 0.05, 8);
    M.use(LAYER.PLAIN, '#8d9395').cyl(x, y, z, z + h, 0.03, 0.03, 6, { top: false });
  },
  slab(M, F, C, { p: [a, b, tint, h] }) { F.use(LAYER.STUCCO, tint).box(-a / 2, a / 2, -0.1, h, -b / 2, b / 2, BOTTOM); },
  coil(M, F, C, { x, y, z, p: [r, tint = '#d8d9d6'] }) { for (let i = 0; i < Math.min(3, Math.round(r / 0.36)); i++) M.use(LAYER.PLAIN, tint).sweep(ellipse(x, y, r - i * 0.3, r - i * 0.3, 0, 28), [[0.16, 0], [0.22, 0.4 + i * 0.12], [0, 0.62 + i * 0.12], [-0.22, 0.4 + i * 0.12]].map(([t, h]) => [t, h + z]), { closed: true, smooth: true }); },
  rings(M, F, C, { x, y, z, p: [list, w = 0.6] }) { for (const [u, v] of list) M.use(LAYER.CONCRETE, '#d5d2cb').sweep(ellipse(x + u, y + v, 0.8, 0.8, 0, 22), [[0.02, -0.05], [0.02, 0.5], [-w, 0.5], [-w, 0]].map(([t, h]) => [t, h + z]), { closed: true, smooth: false }); },
  rail(M, F, C, { x, y, z, p: [path, tint = '#7c3a34'] }) { rails(M.use(LAYER.PLAIN, tint), path.map(([u, v]) => [x + u, y + v]), z, 1.15, 0.05); },
  beams(M, F, C, { x, y, p: [list, tint] }) { for (const [a, b, c, d] of list) { const l = Math.hypot(c - a, d - b); M.use(LAYER.CONCRETE, tint).at(x + (a + c) / 2, y + (b + d) / 2, (c - a) / l, (d - b) / l, 0).box(-l / 2, l / 2, -0.05, 0.34, -0.18, 0.18, BOTTOM); } },
  /** Percussion rig: a lattice mast on a sledge of steel beams, held by ropes, with the winch behind it. */
  piler(M, F, C, { x, y, z, deg, p: [H, tint, feet, hood] }) {
    const c = Math.cos(deg * D2R), n = Math.sin(deg * D2R), at = (s, t, h) => [x + c * s - n * t, y + n * s + c * t, z + h], N = Math.round(H / 1.6), wide = (h) => 0.4 - 0.1 * (h / H), node = (i, q) => { const h = 0.35 + (i * (H - 0.35)) / N, w = wide(h); return at(q === 0 || q === 3 ? -w : w, q < 2 ? -w : w, h); };
    for (const t of [-0.95, 0.95]) F.use(LAYER.PLAIN, '#5a4b45').box(-6.6, 1.3, -0.05, 0.36, t - 0.16, t + 0.16, BOTTOM);
    for (const s of [-6.2, -3.2, 0.9]) F.box(s - 0.14, s + 0.14, 0.05, 0.42, -1.3, 1.3, BOTTOM);
    if (feet) for (const [s, w] of [[1, 2.2], [-5.7, 2.6]]) { F.use(LAYER.PLAIN, '#8d8580').box(s - 0.1, s + 0.1, 0.42, 0.6, -w, w, 0); for (const t of [-w, w]) F.use(LAYER.PLAIN, '#6f6763').box(s - 0.07, s + 0.07, 0.05, 0.5, t - 0.07, t + 0.07, TOP | BOTTOM).box(s - 0.32, s + 0.32, -0.05, 0.08, t - 0.32, t + 0.32, BOTTOM); } // it stands on four feet
    F.use(LAYER.PLAIN, '#2f3838').box(-6.1, -4.3, 0.36, 1.5, -0.85, 0.85, BOTTOM).use(LAYER.PLAIN, '#3f4a47').box(-5.8, -4.7, 1.5, 1.95, -0.5, 0.5, BOTTOM);
    if (hood) heap(F.use(LAYER.STUCCO, hood).at(...at(-4.9, 0, 0).slice(0, 2), c, n, z + 0.5), 3.4, 1.9, 1.9, 0.62); // blue tarpaulin over the winch
    M.use(LAYER.PLAIN, tint); for (let i = 0; i < N; i++) { for (let q = 0; q < 4; q++) { const j = (q + 1) % 4; M.tube([node(i, q), node(i + 1, q)], 0.06, 5).tube([node(i + 1, q), node(i + 1, j)], 0.03, 4).tube(i % 2 ? [node(i, q), node(i + 1, j)] : [node(i, j), node(i + 1, q)], 0.028, 4); } }
    M.use(LAYER.PLAIN, '#33393b').tube([at(0, 0, H - 0.3), at(-5.2, 0, 1.7)], 0.022, 4);
    for (const t of [-1, 1]) M.tube([at(0, t * 0.3, H * 0.62), at(-6.4, t * 1.1, 0.4)], 0.03, 4);
    C.solid('', [at(-6.6, -1.1, 0), at(1.3, -1.1, 0), at(1.3, 1.1, 0), at(-6.6, 1.1, 0)].map((p) => [p[0], p[1]]), 0, z + 1.6, { pick: false });
  },
  /** Pile driver that walks on its long steel base: cabin and engine at one end, winches in the middle, the mast at the other, held by two stays. */
  walker(M, F, C, { x, y, z, deg, p: [H, tint, blue] }) {
    const c = Math.cos(deg * D2R), n = Math.sin(deg * D2R), at = (s, t, h) => [x + c * s + n * t, y + n * s - c * t, z + h], m = 5.6;
    F.use(LAYER.PLAIN, '#5b463d'); for (const t of [-1.25, 1.25]) F.box(-6.6, m + 1.2, 0.35, 0.85, t - 0.2, t + 0.2, 0);
    for (const s of [-4.6, 3.4]) F.box(s - 0.55, s + 0.55, -0.05, 0.4, -2.5, 2.5, BOTTOM); // feet
    F.use(LAYER.PLAIN, '#4b3f3a').box(-6.4, 1.2, 0.85, 0.98, -1.5, 1.5, 0);
    F.use(LAYER.PANEL, tint).box(-6.7, -4.5, 0.98, 3.75, -1.8, 1.8, BOTTOM).use(LAYER.PLAIN, '#4d7f9b').box(-6.72, -4.48, 0.98, 1.5, -1.82, 1.82, BOTTOM | TOP).use(LAYER.PLAIN, '#2b3a42').box(-4.5, -4.46, 2.2, 3.3, -1.5, 1.5, BACK).box(-6.2, -5, 2.2, 3.3, 1.8, 1.84, BACK).box(-6.2, -5, 2.2, 3.3, -1.84, -1.8, 0);
    F.use(LAYER.PANEL, '#a9acaa').box(-4.4, -2.3, 0.98, 3.6, -1.7, 1.7, BOTTOM).use(LAYER.PLAIN, '#7d8280').box(-4, -2.8, 3.6, 3.68, -1, 0.4, BOTTOM);
    F.use(LAYER.PLAIN, '#33383a').box(-1.9, -0.4, 0.98, 2, -1.2, 1.2, BOTTOM).box(0.2, 1.4, 0.98, 1.75, -1, 1, BOTTOM);
    M.use(LAYER.PLAIN, '#8b6a4c').tube([at(-1.15, -1.1, 2), at(-1.15, 1.1, 2)], 0.42, 12);
    lattice(M, at(m, 0, 0.5), at(m, 0, H), 0.42, blue); M.use(LAYER.PLAIN, '#263442').tube([at(m, 0, 0.6), at(m, 0, H - 0.4)], 0.28, 8).use(LAYER.PLAIN, '#2c3236').tube([at(m + 0.62, 0, 0.8), at(m + 0.62, 0, H * 0.72)], 0.24, 8).use(LAYER.PLAIN, blue).cyl(...at(m, 0, 0).slice(0, 2), z + H - 0.4, z + H + 0.5, 0.95, 0.95, 14); // mast, pile or hammer in front of it, sheaves
    for (const t of [-1.2, 1.2]) M.use(LAYER.PLAIN, blue).tube([at(-1.6, t, 1.2), at(m - 0.4, t * 0.25, H * 0.6)], 0.15, 7).tube([at(1.8, t, 1), at(m - 0.4, t * 0.3, 2.6)], 0.1, 6);
    M.use(LAYER.PLAIN, '#33393b').tube([at(-1.1, 0, 2.3), at(m - 0.5, 0, H)], 0.022, 4);
    C.solid('', [at(-6.7, -1.8, 0), at(2, -1.8, 0), at(2, 1.8, 0), at(-6.7, 1.8, 0)].map((p) => [p[0], p[1]]), 0, z + 3.7, { pick: false });
  },
  /** Shallow basin for mud: a concrete floor between two steel walls. */
  tray(M, F, C, { p: [a, b, tint, steel] }) { F.use(LAYER.CONCRETE, tint).box(-a / 2, a / 2, -0.1, 0.12, -b / 2, b / 2, BOTTOM).use(LAYER.PLAIN, steel); for (const s of [-1, 1]) F.box(s * a * 0.5 - 0.22, s * a * 0.5 + 0.22, -0.05, 0.75, -b / 2 - 0.3, b / 2 + 0.3, BOTTOM); },
  /** Mud pump in a frame of blue tubes. */
  pump(M, F, C, { x, y, z, deg, p: [a, b, blue, body, h = 1.97] }) {
    F.use(LAYER.PLAIN, body).box(-a * 0.42, a * 0.12, 0.3, 1.5, -b * 0.36, b * 0.36, BOTTOM).use(LAYER.PLAIN, '#2d3438').box(a * 0.16, a * 0.42, 0.3, 1.25, -b * 0.34, b * 0.34, BOTTOM).use(LAYER.PLAIN, blue);
    for (const s of [-1, 1]) { F.box(-a / 2, a / 2, 0, 0.18, s * b * 0.5 - 0.09, s * b * 0.5 + 0.09, BOTTOM).box(-a / 2, a / 2, h - 0.12, h, s * b * 0.5 - 0.06, s * b * 0.5 + 0.06, 0).box(s * a * 0.5 - 0.06, s * a * 0.5 + 0.06, h - 0.12, h, -b / 2, b / 2, 0); for (const t of [-1, 1]) F.box(s * (a / 2 - 0.06) - 0.06, s * (a / 2 - 0.06) + 0.06, 0.1, h - 0.07, t * (b / 2 - 0.06) - 0.06, t * (b / 2 - 0.06) + 0.06, TOP | BOTTOM); }
    C.solid('', box(x, y, a, b, deg), 0, z + h, { pick: false });
  },
  /** Plastic barriers in a row. */
  barrier(M, F, C, { z, p: [lines, tint] }) { for (const l of lines) M.use(LAYER.PLAIN, tint).sweep(l, [[0.26, 0], [0.24, 0.3], [0.09, 0.95], [-0.09, 0.95], [-0.24, 0.3], [-0.26, 0]].map(([t, h]) => [t, h + z]), { caps: true }); },
  tent(M, F, C, { p: [a, tint] }) { const q = a / 2, e = [[-q, 2.3, q], [q, 2.3, q], [q, 2.3, -q], [-q, 2.3, -q]], top = [0, 3.3, 0]; for (let i = 0; i < 4; i++) F.use(LAYER.STUCCO, tint).quad(e[i], e[(i + 1) % 4], top, top).use(LAYER.PLAIN, '#9da2a3').boxAt(e[i][0] * 0.96, e[i][2] * 0.96, -0.1, 2.3, 0.08, 0.08); },
  truss(M, F, C, { x, y, z, deg, p: [len] }) {
    const c = Math.cos(deg * D2R), n = Math.sin(deg * D2R), at = (s, t, h) => [x + c * s - n * t, y + n * s + c * t, z + h], N = Math.round(len / 1.2);
    M.use(LAYER.PLAIN, '#8b5a45', 0.2);
    for (const t of [-0.38, 0.38]) for (const h of [0.12, 0.85]) M.tube([at(-len / 2, t, h), at(len / 2, t, h)], 0.06, 5);
    for (let i = 0; i < N; i++) { const a = -len / 2 + (i * len) / N, b = a + len / N, s = i % 2 ? 1 : -1; M.tube([at(a, 0.38 * s, 0.85), at(b, -0.38 * s, 0.85)], 0.035, 4).tube([at(a, 0.38, i % 2 ? 0.12 : 0.85), at(b, 0.38, i % 2 ? 0.85 : 0.12)], 0.035, 4); }
  },
  truck(M, F, C, { p: [a, b, tint, bed = tint] }) {
    const h = a > 6 ? 2.5 : 1.35, cab = a > 6 ? 1.9 : a * 0.42;
    F.use(LAYER.GLOSS, bed).box(-a / 2, a / 2 - cab, 0.5, bed === tint ? h : 1.3, -b / 2, b / 2, BOTTOM).use(LAYER.GLOSS, tint).box(a / 2 - cab - 0.05, a / 2, 0.45, a > 6 ? 2.3 : 0.95, -b / 2, b / 2, BOTTOM).use(LAYER.PLAIN, '#22292d').box(a / 2 - cab * 0.95, a / 2 - 0.12, a > 6 ? 1.3 : 0.95, a > 6 ? 2.15 : 1.4, -b / 2 - 0.02, b / 2 + 0.02, BOTTOM);
    if (a <= 6) F.use(LAYER.GLOSS, tint).box(a / 2 - cab * 0.92, a / 2 - 0.5, 1.4, 1.46, -b / 2 + 0.03, b / 2 - 0.03, BOTTOM);
    for (const s of [-a * 0.32, a * 0.32]) F.box(s - 0.34, s + 0.34, 0, 0.62, -b / 2 - 0.03, b / 2 + 0.03, BOTTOM | TOP);
  },
  /** Tank lying on a chassis, with a round vessel at its end. */
  tanker(M, F, C, { x, y, z, deg, p: [a, b, tint] }) {
    const c = Math.cos(deg * D2R), n = Math.sin(deg * D2R), at = (s, h) => [x + c * s, y + n * s, z + h], r = b / 2;
    F.use(LAYER.PLAIN, '#6f7478').box(-a / 2, a / 2, 0.35, 0.6, -r * 0.7, r * 0.7, BOTTOM);
    M.use(LAYER.GLOSS, tint).tube([at(-a / 2 + 0.9, 0.5 + r), at(a / 2, 0.5 + r)], r, 18);
    F.use(LAYER.PLAIN, '#c3c7ca').box(-a / 2 + 1.1, a / 2 - 0.2, 0.5 + 2 * r - 0.04, 0.56 + 2 * r, -0.22, 0.22, BOTTOM);
    M.use(LAYER.PLAIN, '#dfe1e4').cyl(...at(-a / 2 - 0.2, 0).slice(0, 2), z, z + 1.5, 0.85, 0.85, 20, { top: false }).cyl(...at(-a / 2 - 0.2, 0).slice(0, 2), z + 1.5, z + 1.75, 0.85, 0.2, 20);
    for (const s of [-a * 0.2, a * 0.36]) F.use(LAYER.PLAIN, '#26282a').box(s - 0.4, s + 0.4, 0, 0.75, -r, r, BOTTOM | TOP);
    C.solid('', box(x, y, a, b, deg), 0, z + 2.3, { pick: false });
  },
  /** Trailer with an empty wooden bed between low sides. */
  trailer(M, F, C, { x, y, z, deg, p: [a, b, tint] }) {
    const D = '#4a3733'; F.use(LAYER.TIMBER, tint).box(-a / 2, a / 2, 0.95, 1.1, 0.04 - b / 2, b / 2 - 0.04, BOTTOM).use(LAYER.PLAIN, D);
    for (const t of [-1, 1]) { F.box(-a / 2, a / 2, 0.95, 1.55, t * (b / 2 - 0.06) - 0.06, t * (b / 2 - 0.06) + 0.06, BOTTOM); for (let s = -a / 2 + 0.6; s < a / 2; s += 1.5) F.box(s - 0.05, s + 0.05, 0.9, 1.7, t * b * 0.5 - 0.09, t * b * 0.5 + 0.09, BOTTOM); }
    F.use(LAYER.CONCRETE, '#8f8a88').box(-a / 2 - 0.12, -a / 2, 0.8, 1.75, -b / 2, b / 2, 0).use(LAYER.PLAIN, D).box(a / 2, a / 2 + 0.1, 0.9, 1.6, -b / 2, b / 2, 0);
    for (const s of [-a * 0.33, -a * 0.24, a * 0.3]) F.use(LAYER.PLAIN, '#26282a').box(s - 0.5, s + 0.5, 0, 0.95, -b / 2 + 0.1, b / 2 - 0.1, BOTTOM | TOP);
    C.solid('', box(x, y, a, b, deg), 0, z + 1.6, { pick: false });
  },
  gantry(M, F, C, { p: [a, tint, h] }) { // entrance of a building site
    const e = a / 2, w = 1.3, g = h - 1.7, t = 0.65, k = 0.45, l = 0.9; // thick posts and lintel of sheet metal, cut at the corners
    F.use(LAYER.PLAIN, tint).box(-e + k, e - k, g, h, -t, t, 0);
    for (const s of [-1, 1]) {
      F.box(Math.min(s * e, s * (e - w)), Math.max(s * e, s * (e - w)), -0.1, g, -t, t, TOP | BOTTOM);
      const side = (p, q) => F.quad(...(s > 0 ? [[s * p[0], p[1], t], [s * p[0], p[1], -t], [s * q[0], q[1], -t], [s * q[0], q[1], t]] : [[s * p[0], p[1], -t], [s * p[0], p[1], t], [s * q[0], q[1], t], [s * q[0], q[1], -t]])), face = (l4) => { for (const v of [-t, t]) F.quad(...(s * v > 0 ? l4 : l4.slice().reverse()).map(([p, q]) => [s * p, q, v])); };
      side([e, g], [e, h - k]); side([e, h - k], [e - k, h]); side([e - w - l, g], [e - w, g - l]);
      face([[e - k, g], [e, g], [e, h - k], [e - k, h]]); face([[e - w - l, g], [e - w, g - l], [e - w, g], [e - w - l / 2, g]]);
    }
  },
  digger(M, F, C, { x, y, z, deg, p: [tone, k = 1, arm = tone, far = 1] }) { // far: the arm is stretched out
    const D = '#33383a', G = M.at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), z), b = (tint, s0, s1, h0, h1, t0, t1, skip) => G.use(LAYER.PLAIN, tint).box(s0 * k, s1 * k, h0 * k, h1 * k, t0 * k, t1 * k, skip), q = (tint, s, t, h0, h1, l, w) => G.use(LAYER.PLAIN, tint).boxAt(s * k, t * k, h0 * k, h1 * k, l * k, w * k, 0.5, 0);
    for (const s of [-1, 1]) b(D, -1.9, 1.9, 0, 0.75, s * 1.15 - 0.3, s * 1.15 + 0.3, BOTTOM);
    b(D, -0.9, 0.9, 0.6, 1, -0.9, 0.9, BOTTOM); q(D, 0, 0, 1, 2.05, 3.8, 2.6); q(tone, -0.5, 0.1, 1.02, 2.1, 2.9, 2.64); q(tone, -1.35, -0.2, 2.05, 2.35, 1.2, 2.3); q(tone, 1.1, 1, 1.9, 2.95, 1.5, 1.05); q('#27323a', 1.14, 1.02, 2.05, 2.75, 1.56, 1.1);
    const c = Math.cos(deg * D2R - 0.5), n = Math.sin(deg * D2R - 0.5), at = (s, h) => [x + c * s * k, y + n * s * k, z + h * k];
    if (arm !== tone) q('#e8eaea', 1.1, 1, 2.95, 3.02, 1.5, 1.05); // white roof of the cab
    M.use(LAYER.PLAIN, arm).tube([at(1, 1.7), at(2.8 * far, 3.9), at(4.9 * far, 3.6)], 0.22 * k, 6).tube([at(4.7 * far, 3.8), at(6 * far, 1.4)], 0.17 * k, 6).use(LAYER.PLAIN, D).tube([at(1.5, 1.5), at(3 * far, 3.4)], 0.09 * k, 6).use(LAYER.PLAIN, arm !== tone ? '#7a5a44' : D).tube([at(5.9 * far, 1.5), at(5.9 * far - 0.5, 0.5)], 0.42 * k, 6);
  },
  /** Drilling rig: an excavator that holds an upright mast at the end of its boom. */
  rig(M, F, C, { x, y, z, deg, p: [tone, H, mast, lean = 0] }) {
    const D = '#2f3436', c = Math.cos(deg * D2R), n = Math.sin(deg * D2R), at = (s, h, t = 0) => [x + c * s - n * t, y + n * s + c * t, z + h], m = 7.3;
    for (const t of [-1, 1]) F.use(LAYER.PLAIN, D).box(-2.1, 2.1, 0, 0.85, t * 1.2 - 0.3, t * 1.2 + 0.3, BOTTOM);
    F.box(-1, 1, 0.6, 1.1, -1, 1, BOTTOM).box(-2.4, 1.7, 1.1, 1.75, -1.15, 1.15, BOTTOM).use(LAYER.PLAIN, tone).box(-2.9, -2.2, 1.05, 2.35, -1.4, 1.4, 0).box(-2.2, 0.3, 1.1, 2.05, -1.42, -1, BOTTOM).box(-2.2, 1.6, 1.1, 1.95, 1, 1.42, BOTTOM);
    F.use(LAYER.GLOSS, '#26323a').box(0.4, 1.9, 1.1, 2.7, -1.4, -0.45, BOTTOM).use(LAYER.PLAIN, '#a7abab').box(0.35, 1.95, 2.7, 2.78, -1.45, -0.4, BOTTOM);
    M.use(LAYER.PLAIN, tone).tube([at(1.3, 1.7), at(3.4, 4.7), at(m - 0.3, 4.1)], 0.25, 7).use(LAYER.PLAIN, D).tube([at(1.7, 1.3), at(3.1, 3.7)], 0.1, 6);
    lattice(M, at(m, 0.1), at(m, H, lean), 0.32, mast); M.use(LAYER.PLAIN, D).tube([at(m + 0.36, 0.2), at(m + 0.36, H * 0.3, lean * 0.3)], 0.12, 8).tube([at(m + 0.3, H * 0.3, lean * 0.3), at(m + 0.1, H, lean)], 0.022, 4).use(LAYER.PLAIN, '#d6d6d2').boxAt(m - 0.2, 0.9, 0, 0.9, 0.9, 0.8);
    C.solid('', [at(-2.9, 0, -1.5), at(2.1, 0, -1.5), at(2.1, 0, 1.5), at(-2.9, 0, 1.5)].map((p) => [p[0], p[1]]), 0, z + 2.3, { pick: false });
  },
  /** Static pile press: a platform on floats, counterweights stacked on both sides of the clamp, a small crane at one end. */
  press(M, F, C, { x, y, z, deg, p: [a, b, H, jib] }) { // with a jib: the weights are off, the crane reaches from here to there
    const D = jib ? '#3c4243' : '#3f5a5c', T = jib ? '#4a6266' : '#3b6c70', G = [], c = Math.cos(deg * D2R), n = Math.sin(deg * D2R), at = (s, t, h) => [x + c * s + n * t, y + n * s - c * t, z + h], brown = ['#6b5147', '#7a5d50', '#57423a', '#86695a'], e = b / 2, k = Math.floor(b / 1.62);
    for (const t of [0.7 - b / 2, b / 2 - 0.7]) F.use(LAYER.PLAIN, D).box(-a / 2, a / 2, -0.1, 0.8, t - 0.6, t + 0.6, BOTTOM).box(-a / 2 + 0.4, a / 2 - 0.4, 0.8, 1, t - 0.2, t + 0.2, BOTTOM);
    F.use(LAYER.PLAIN, '#54484a').box(-5.1, 5.1, 0.95, 1.5, -b / 2, b / 2, 0).use(LAYER.PLAIN, D).box(-5.25, -5.05, 0.9, 1.75, -b / 2, b / 2, BOTTOM).box(5.05, 5.25, 0.9, 1.75, -b / 2, b / 2, BOTTOM);
    if (jib) {
      for (const t of [-1, 1]) F.use(LAYER.PLAIN, '#6b5a4c').box(-a / 2 + 0.6, a / 2 - 0.6, 1.5, 2.1, t * (e - 0.75) - 0.35, t * (e - 0.75) + 0.35, BOTTOM);
      F.use(LAYER.PLAIN, '#3a3f40').box(-4.6, -1.9, 1.5, 2.6, -1.2, 1.7, BOTTOM).box(1.9, 4.8, 1.5, 2.3, -1.6, 1.2, BOTTOM).use(LAYER.PLAIN, '#59625f').box(-4.1, -2.4, 2.6, 3.1, -0.6, 1.1, BOTTOM);
      G.push(() => {
        for (const s of [-1, 1]) for (const t of [-1, 1]) M.use(LAYER.PLAIN, '#cfcac2').cyl(...at(s * a * 0.27, t * (e - 0.75), 0).slice(0, 2), z + 0.8, z + 3.1, 0.3, 0.3, 12);
        const [p, q] = [at(...jib[0]), at(...jib[1])]; M.use(LAYER.PLAIN, '#54798c').tube([p, q], 0.34, 8).use(LAYER.PLAIN, '#7fa9bd').tube([p, p.map((v, i) => v + (q[i] - v) * 0.36)], 0.42, 8).use(LAYER.PLAIN, '#2f3a3f').cyl(p[0], p[1], z + 1.5, p[2] + 0.3, 0.7, 0.6, 14).use(LAYER.PLAIN, '#33393b').tube([q, [q[0], q[1], z + 5]], 0.025, 4);
      });
    } else for (const s of [-3.4, 3.4]) for (let i = 0; i < k; i++) for (let l = 0, m = M.rand() < 0.35 ? 2 : 3; l < m; l++) F.use(LAYER.CONCRETE, brown[Math.floor(M.rand() * 4)]).boxAt(s + 0.2 * (M.rand() - 0.5), (i + 0.5 - k / 2) * 1.6, 1.5 + l * 0.85, 2.31 + l * 0.85, 3.1, 1.46, 0.05 * (M.rand() - 0.5));
    F.use(LAYER.PLAIN, T).box(-1.4, 1.4, 1.5, 2.5, -0.9, 2.1, BOTTOM).box(-1.35, 1.35, 3.7, 4.3, -0.85, 2.05, 0).use(LAYER.PLAIN, '#a9b4b4').box(-0.3, 0.3, 1.5, 6.4, 0.3, 0.9, BOTTOM);
    F.use(LAYER.PLAIN, '#4a5557').box(-1.3, 1.3, 1.5, 2.4, e - 4, e - 1.6, BOTTOM).use(LAYER.PLAIN, jib ? '#55686a' : '#17a09c').box(-1.1, 0.5, 2.4, 4.4, e - 2.9, e - 1.2, BOTTOM).use(LAYER.PLAIN, '#22343a').box(-1.12, 0.52, 3.1, 4.1, e - 2.7, e - 1.18, TOP | BOTTOM);
    M.use(LAYER.PLAIN, T, 0.2); for (const s of [-1, 1]) for (const t of [-0.6, 1.8]) M.tube([at(s, t, 1.5), at(s, t, 5.3)], 0.27, 9);
    for (const f of G) f();
    if (!jib) { lattice(M, at(0.9, e - 3.4, 2.4), at(0.4, e - 5.6, H), 0.42, '#38565a'); M.use(LAYER.PLAIN, '#33393b').tube([at(0.4, e - 5.6, H), at(0.3, e - 7, 6)], 0.025, 4); }
    C.solid('', box(x, y, 10.4, b, deg), 0, z + 3.6, { pick: false });
  },
  /** Tall pile rig: a round leader at the head of a long base on feet, held by two stays; winches, an A-frame and the engine
   *  behind it. back: length of the base behind the leader. down: the leader is a lattice that lies out in front of the base. */
  leader(M, F, C, { x, y, z, deg, p: [H, tone, body, back, hammer, down] }) {
    const c = Math.cos(deg * D2R), n = Math.sin(deg * D2R), at = (s, t, h) => [x + c * s - n * t, y + n * s + c * t, z + h], D = '#343b3d';
    F.use(LAYER.PLAIN, D); for (const t of [-1.2, 1.2]) F.box(-back, 1, 0.35, 0.85, t - 0.24, t + 0.24, 0);
    for (const s of [-back * 0.8, -back * 0.2]) F.box(s - 0.55, s + 0.55, -0.05, 0.42, -2.6, 2.6, BOTTOM);
    F.box(-back, -0.4, 0.85, 1, -1.5, 1.5, BOTTOM);
    if (down) {
      F.use(LAYER.PANEL, body).box(-back, -back + 2.6, 1, 4.5, -2.1, 2.1, BOTTOM | TOP).use(LAYER.PLAIN, '#33504c').box(-back - 0.05, -back + 2.65, 4.5, 4.62, -2.15, 2.15, BOTTOM);
      F.use(LAYER.PLAIN, D).box(-back + 3, -back + 4.6, 1, 2.8, -1.3, 1.1, BOTTOM).box(-back + 5.2, -0.8, 1, 1.9, -1, 1, BOTTOM).box(3.2, 3.6, -0.1, 2.6, -0.8, 0.8, BOTTOM).box(H - 1.2, H - 0.8, -0.1, 1.6, -0.8, 0.8, BOTTOM);
      M.use(LAYER.PLAIN, '#6b5a4c').tube([at(-back + 5.6, -0.9, 2.3), at(-back + 5.6, 0.9, 2.3)], 0.5, 12);
      lattice(M, at(0.2, 0, 3.1), at(H, 0, 2.1), 0.46, tone); M.use(LAYER.PLAIN, '#2c4a6c').tube([at(0.6, 0, 3), at(H - 0.6, 0, 2.05)], 0.27, 8).use(LAYER.PLAIN, tone).tube([at(-0.6, 0, 1), at(0.4, 0, 3.1)], 0.2, 8);
    } else {
      F.use(LAYER.PANEL, body).box(-back, -back + 2.4, 1, 2.6, -1.4, 1.4, BOTTOM).box(-back * 0.7, -back * 0.7 + 2.2, 1, 2, -1.2, 1.2, BOTTOM);
      M.use(LAYER.PLAIN, '#23282a').tube([at(-back + 1.2, -0.9, 3.2), at(-back + 1.2, 0.9, 3.2)], 0.72, 14).tube([at(-back * 0.62, -0.9, 2.4), at(-back * 0.62, 0.9, 2.4)], 0.42, 12);
      const top = at(-back * 0.45, 0, 8.4); for (const t of [-1.2, 1.2]) for (const s of [-back * 0.68, -back * 0.2]) M.use(LAYER.PLAIN, body).tube([at(s, t, 0.9), top], 0.13, 6);
      for (const t of [-1.4, 1.4]) M.use(LAYER.PLAIN, tone).tube([at(-back * 0.72, t, 0.9), at(-0.3, t * 0.2, H * 0.6)], 0.17, 8);
      M.tube([at(0, 0, 0.3), at(0, 0, H)], 0.42, 14).tube([at(0.95, 0, H + 0.2), at(-0.9, 0, H + 0.2)], 0.3, 8).use(LAYER.PLAIN, D).tube([at(0.8, 0, 0.1), at(0.8, 0, H * 0.34)], 0.27, 10);
      M.use(LAYER.PLAIN, hammer).tube([at(0.85, 0, H * 0.53), at(0.85, 0, H * 0.575)], 0.48, 10).use(LAYER.PLAIN, '#33393b'); for (const [p, q] of [[at(0.85, 0, H * 0.57), at(0.85, 0, H)], [at(-0.8, 0, H), at(-back * 0.62, 0, 2.8)], [top, at(-back + 1.2, 0, 3.8)]]) M.tube([p, q], 0.025, 4);
    }
    C.solid('', [at(-back, -1.5, 0), at(1, -1.5, 0), at(1, 1.5, 0), at(-back, 1.5, 0)].map((p) => [p[0], p[1]]), 0, z + 2.6, { pick: false });
  },
  /** Pole of a power line with two crossarms and their insulators. */
  pole(M, F, C, { x, y, z, p: [H] }) {
    F.use(LAYER.PLAIN, '#9aa0a1').box(-0.9, 0.9, H - 4.25, H - 4.15, -0.05, 0.05, 0).box(-0.65, 0.65, H - 0.95, H - 0.85, -0.05, 0.05, 0).use(LAYER.PLAIN, '#dfe2e0'); for (const [s, h] of [[-0.8, H - 4.15], [0.8, H - 4.15], [-0.55, H - 0.85], [0.55, H - 0.85], [-0.24, H - 2], [-0.24, H - 3]]) F.box(s - 0.06, s + 0.06, h, h + 0.26, -0.06, 0.06, BOTTOM);
    M.use(LAYER.CONCRETE, '#aeb0ab').cyl(x, y, z - 0.1, z + H, 0.19, 0.11, 10); C.addBlocker(ellipse(x, y, 0.25, 0.25, 0, 8), 0, C.walkBlockers, [], { top: 3 });
  },
};

export function buildWorks(C) {
  const P = C.part('', 'works'), M = P.M, lie = (x, y) => Math.max(0.02, C.siteTop(x, y));
  for (const [kind, x, y, deg, ...p] of [...THINGS, ...NORTH.things]) { const z = lie(x, y), F = M.at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), z); MAKE[kind](M, F, C, { x, y, z, deg, p }); }
  for (const [ring, step, deg, tone, thin] of PILES) {
    const c = Math.cos(deg * D2R), n = Math.sin(deg * D2R), b = bbox(ring), r = Math.hypot(b.maxX - b.minX, b.maxY - b.minY) / 2, cx = (b.minX + b.maxX) / 2, cy = (b.minY + b.maxY) / 2;
    M.use(LAYER.PLAIN, tone);
    for (let i = -Math.ceil(r / step); i * step < r; i++) for (let j = -Math.ceil((r / step) * 1.2); j * step < r * 1.2; j++) {
      const u = thin ? i + (j & 1) / 2 : i, v = thin ? j * 0.866 : j, x = cx + (u * c - v * n) * step + (thin ? 0.12 * (M.rand() - 0.5) : 0), y = cy + (u * n + v * c) * step + (thin ? 0.12 * (M.rand() - 0.5) : 0); if (!pointInRing(x, y, ring) || M.rand() < (thin ? 0.14 : 0.08)) continue;
      const z = lie(x, y); if (thin) M.cyl(x, y, z - 0.1, z + 0.07 + 0.14 * M.rand(), 0.13, 0.12, 6); else M.cyl(x, y, z - 0.2, z + 0.12 + 0.2 * M.rand(), 0.17, 0.17, 6);
    }
  }
  for (const [ring, , tones, size, n, up] of BROKEN) { const rise = dome(ring, up); for (const [px, py] of scatter(ring, 1 / n, () => M.rand())) { const a = 6.28 * M.rand(), q = size * (0.45 + 1.1 * M.rand() ** 2); boulder(M.use(LAYER.STUCCO, tones[Math.floor(M.rand() * tones.length)], 0.1).at(px, py, Math.cos(a), Math.sin(a), lie(px, py) + rise(px, py) - 0.05), q, q * 0.72, q * (0.45 + 0.5 * M.rand()), 5); } }
  for (const l of BASIN.walls) M.use(LAYER.CONCRETE, '#d3d2d0').sweep(l, [[0.13, 0.1], [0.13, 0.62], [-0.13, 0.62], [-0.13, 0.1]], { caps: true });
  M.use(LAYER.GLOSS, '#c2a56c').cap(ccw(BASIN.water), [], 0.2);
  { const [x, y, a, b, deg] = BASIN.pit, F = M.at(x, y, Math.cos(deg * D2R), Math.sin(deg * D2R), lie(x, y)); F.use(LAYER.CONCRETE, '#cfcdca'); for (const s of [-1, 1]) F.box(-a / 2, a / 2, -0.1, 0.35, s * b * 0.5 - 0.1, s * b * 0.5 + 0.1, BOTTOM); for (const s of [-0.5, -1 / 6, 1 / 6, 0.5]) F.box(s * a - 0.08, s * a + 0.08, -0.1, 0.35, -b / 2, b / 2, BOTTOM); F.use(LAYER.PLAIN, '#2c2b2a').quad([-a / 2, 0.12, b / 2], [a / 2, 0.12, b / 2], [a / 2, 0.12, -b / 2], [-a / 2, 0.12, -b / 2]); }
  hoardings(C);
}

function hoardings(C) {
  const P = C.part('', 'hoarding'), M = P.M;
  for (const { line, road, h, color, stripes, boards = [], top = '#e4e6e5' } of [...HOARDINGS, ...NORTH.fences.map((l) => ({ line: l, h: 2.5, color: '#a3a8a9' }))]) {
    const l = road ? besideAvenue(C, ...road) : line;
    M.use(LAYER.PANEL, color).sweep(l, [[0.03, 0.1], [0.03, h], [-0.03, h], [-0.03, 0.1]], {});
    M.use(LAYER.PLAIN, top).sweep(l, [[0.06, h - 0.05], [0.06, h + 0.06], [-0.06, h + 0.06], [-0.06, h - 0.05]], {}).use(LAYER.CONCRETE, '#b9b8b2').sweep(l, [[0.14, -0.05], [0.14, 0.22], [-0.14, 0.22], [-0.14, -0.05]], {});
    if (h > 1.5) for (const p of along(l, 3)) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.PLAIN, '#9da2a3').box(-0.05, 0.05, 0, h + 0.04, -0.12, 0.08, BOTTOM);
    for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = ((b[1] - a[1]) / d) * 0.12, ny = (-(b[0] - a[0]) / d) * 0.12; C.addBlocker([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], 0, C.walkBlockers, [], { top: h }); }
    for (const [corner, first, last, text] of boards) {
      const i = l.findIndex((p) => p[0] === corner[0] && p[1] === corner[1]), n = text.length;
      const at = (s) => { let k = i + 1, d; while ((d = Math.hypot(l[k][0] - l[k - 1][0], l[k][1] - l[k - 1][1])) < s && k < l.length - 1) { s -= d; k++; } const ux = (l[k][0] - l[k - 1][0]) / d, uy = (l[k][1] - l[k - 1][1]) / d; return [l[k - 1][0] + ux * s, l[k - 1][1] + uy * s, ux, uy]; };
      [...text].forEach((c, j) => {
        const [x, y, ux, uy] = at(first + ((last - first) * j) / Math.max(1, n - 1));
        M.at(x, y, ux, uy, 0).use(LAYER.PLAIN, '#2f62b2').box(-1.2, 1.2, 0.66, 2.84, -0.15, 0.1, BOTTOM);
        if (c !== '□') C.lettering.line(c, { p: [x - uy * 0.16, y + ux * 0.16, 1.75], r: [-ux, -uy, 0], u: [0, 0, 1], size: 1.42, color: '#eef1f6' });
      });
    }
    if (stripes) for (const p of along(l, 5.4)) M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.PLAIN, '#c9cdcf').quad([0.03, h - 0.05, -0.06], [0.03, 0.05, -1.75], [-0.03, 0.05, -1.75], [-0.03, h - 0.05, -0.06]).quad([-0.03, h - 0.12, -0.06], [-0.03, 0.02, -1.72], [0.03, 0.02, -1.72], [0.03, h - 0.12, -0.06]); // struts on the side of the site
    if (stripes) for (const p of along(l, 0.62, { inset: 0.4 })) for (const s of [1, -1]) { // black bars on a yellow plinth, on both faces
      const F = M.at(p[0], p[1], p[2] * s, p[3] * s, 0); F.use(LAYER.PLAIN, '#d9ae2c').quad([-0.31, 0, 0.15], [0.31, 0, 0.15], [0.31, 0.3, 0.15], [-0.31, 0.3, 0.15]).use(LAYER.PLAIN, '#26282a').quad([-0.26, 0, 0.156], [0.02, 0, 0.156], [0.26, 0.3, 0.156], [-0.02, 0.3, 0.156]);
    }
  }
  for (const l of BARRIERS) for (const p of along(l, 1.36, { inset: 0.7 })) { // red plastic barriers, one beside the other
    const F = M.at(p[0], p[1], p[2], p[3], 0).use(LAYER.PLAIN, M.rand() < 0.2 ? '#cf5560' : '#d8404f'), b = 0.63, t = 0.6; // broad foot, narrow top
    F.quad([-b, 0, 0.2], [b, 0, 0.2], [b, 0.2, 0.18], [-b, 0.2, 0.18]).quad([-b, 0.2, 0.18], [b, 0.2, 0.18], [t, 0.62, 0.08], [-t, 0.62, 0.08]).quad([-t, 0.62, 0.08], [t, 0.62, 0.08], [t, 0.62, -0.08], [-t, 0.62, -0.08])
      .quad([b, 0.2, -0.18], [-b, 0.2, -0.18], [-t, 0.62, -0.08], [t, 0.62, -0.08]).quad([b, 0, -0.2], [-b, 0, -0.2], [-b, 0.2, -0.18], [b, 0.2, -0.18])
      .quad([b, 0, 0.2], [b, 0, -0.2], [b, 0.2, -0.18], [b, 0.2, 0.18]).quad([b, 0.2, 0.18], [b, 0.2, -0.18], [t, 0.62, -0.08], [t, 0.62, 0.08]).quad([-b, 0, -0.2], [-b, 0, 0.2], [-b, 0.2, 0.18], [-b, 0.2, -0.18]).quad([-b, 0.2, -0.18], [-b, 0.2, 0.18], [-t, 0.62, 0.08], [-t, 0.62, -0.08]);
    C.addBlocker([[-0.68, -0.2], [0.68, -0.2], [0.68, 0.2], [-0.68, 0.2]].map(([s, t]) => [p[0] + p[2] * s + p[3] * t, p[1] + p[3] * s - p[2] * t]), 0, C.walkBlockers, [], { top: 0.62 });
  }
}
