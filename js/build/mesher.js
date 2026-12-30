// Mesh writer. Collects quads, boxes, sweeps and tubes of any surface layer into one indexed geometry.
//
// Two coordinate systems:
//   map      x east, y north, h up (metres); world space is (x, h, -y)
//   façade   s along a wall, h up, t out of the wall, set with `at()`; most detail is written in this one
// Texture coordinates are metres, so patterns keep their real size on everything (materials/surfaces.js).
import * as THREE from 'three';
import { LAYER } from '../materials/surfaces.js';
import { SpatialGrid, pointInRing } from '../geo-utils.js';

const tmpColor = new THREE.Color();
const colorCache = new Map();

/** Colour as three bytes, square-root encoded (the shader squares them), which keeps dark tones smooth. */
export function encodeColor(c) {
  if (typeof c === 'string' && colorCache.has(c)) return colorCache.get(c);
  if (c.isColor) tmpColor.copy(c); else tmpColor.set(c);
  const e = (v) => Math.min(255, Math.round(Math.sqrt(Math.max(0, v)) * 255));
  const out = [e(tmpColor.r), e(tmpColor.g), e(tmpColor.b)];
  if (typeof c === 'string') colorCache.set(c, out);
  return out;
}

/** A line [x, y, height] without the points it can do without: none of them lies further than `tol` metres off what remains. */
export function lighten(path, closed, tol) {
  const n = path.length, far = (a, b, p) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 > 0 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0;
    return t < 0 || t > 1 || Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]) > tol || Math.abs((a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * t - (p[2] || 0)) > tol;
  };
  if (n < 4) return path;
  const out = [path[0]], end = closed ? n : n - 1;
  for (let i = 0; i < end;) {
    let j = i + 1;
    step: while (j < end && j - i < 40) { for (let k = i + 1; k <= j; k++) if (far(path[i], path[(j + 1) % n], path[k])) break step; j++; }
    if (j < n) out.push(path[j]);
    i = j;
  }
  return out.length > 2 ? out : path;
}

export const FRONT = 1, BACK = 2, LEFT = 4, RIGHT = 8, TOP = 16, BOTTOM = 32; // faces a box can leave out
// What stands against a wall keeps in the two upper bits of its layer where that wall is (materials/surfaces.js, ASIDE): seen on the right side of
// a fin, on its left side, on top of a ledge. A box without a BACK, less deep than REACH, is taken for such a thing.
const ON_RIGHT = 64, ON_LEFT = 128, ON_TOP = 192, REACH = 0.7;

// Two million corners are written while a visitor waits. The writers that see most of them pass on no numbers as arguments (every one would be
// an object of its own) but leave them here: four corners, for each s, h, t, the normal (s, h, t), u, v.
const Q = new Float64Array(32);
const MORE = 3; // times as much room when it has run out: pages nobody has written to cost nothing, copying does
// Corners of a box as its faces use them, in the order of the constants above: bit 0 s1 instead of s0, bit 1 h1, bit 2 t1.
const CORNERS = new Uint8Array([4, 5, 7, 6, 1, 0, 2, 3, 0, 4, 6, 2, 5, 1, 3, 7, 6, 7, 3, 2, 0, 1, 5, 4]);

export class Mesher {
  /** `walls`: written for the façades of buildings, whose fins and ledges are to know the wall behind them. */
  constructor({ rooms = false, walls = false, cap = 2048 } = {}) {
    this.rooms = rooms; this.walled = walls;
    this.nv = 0; this.ni = 0;
    this.pos = new Float32Array(cap * 3); this.nor = new Int8Array(cap * 4); this.uv = new Float32Array(cap * 2);
    this.surf = new Uint8Array(cap * 4); this.room = rooms ? new Uint8Array(cap * 4) : null; this.open = rooms ? new Uint8Array(cap * 4) : null;
    this.idx = new Uint32Array(cap * 2);
    this.nm = 0; this.mEnd = new Uint32Array(64); this.mWide = new Float32Array(64); // every element written: where its triangles end and how wide it is
    this.strip = false; this.S = new Float64Array(7); // quads that touch: whether there are any, what they span and their area
    this.tier = 0; this.spot = this.last = null; this.mAt = new Map(); // two versions of one thing: which is being written (1 close, -1 away), and where the thing stands
    this.cr = 255; this.cg = 255; this.cb = 255; this.cl = 0;
    this.rm = [50, 84, 70, 0]; this.out = 0; this.sides = this.head = true;
    this.seed = 7919;
    this.at(0, 0, 1, 0, 0);
  }

  /** Repeatable random number 0..1: the same campus every time it is built. */
  rand() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }

  get empty() { return this.ni === 0; }

  grow(v, i) {
    if (this.nv + v > this.pos.length / 3) {
      const n = Math.max(this.nv + v, Math.ceil((this.pos.length / 3) * MORE));
      const g = (A, a, k) => { const b = new A(n * k); b.set(a); return b; };
      this.pos = g(Float32Array, this.pos, 3); this.nor = g(Int8Array, this.nor, 4); this.uv = g(Float32Array, this.uv, 2); this.surf = g(Uint8Array, this.surf, 4);
      if (this.rooms) { this.room = g(Uint8Array, this.room, 4); this.open = g(Uint8Array, this.open, 4); }
    }
    if (this.ni + i > this.idx.length) { const b = new Uint32Array(Math.max(this.ni + i, Math.ceil(this.idx.length * MORE))); b.set(this.idx); this.idx = b; }
  }

  /**
   * An element is complete: a bar, a wall, a pipe. `width`: the narrower side it shows, metres. From far away whole elements are
   * left out when they are a small fraction of a pixel wide (divide.js).
   */
  mark(width) {
    this.strip = false; width = this.tier < 0 ? -1 : Math.fround(this.tier ? 0 : width);
    if (this.nm && this.mWide[this.nm - 1] === width && this.last === this.spot) { this.mEnd[this.nm - 1] = this.ni; return this; }
    if (this.nm === this.mEnd.length) { const e = new Uint32Array(this.nm * 2), w = new Float32Array(this.nm * 2); e.set(this.mEnd); w.set(this.mWide); this.mEnd = e; this.mWide = w; }
    if (this.spot) this.mAt.set(this.nm, this.spot); else if (this.mAt.size) this.mAt.delete(this.nm); this.last = this.spot;
    this.mEnd[this.nm] = this.ni; this.mWide[this.nm++] = width;
    return this;
  }

  /**
   * Two versions of one thing. What is written after `close` is left out from far away, together with the thinnest elements (divide.js); what is written
   * after `away` is drawn only then, in its place; `always` ends it. `at`: where the thing stands, [x, z] in the world, or [x, z, size] for the
   * squares of a net: both versions have to be told the same place, or one half of a thing could be drawn close and the other away.
   */
  close(at = null, tier = 1) { this.strip = false; this.tier = tier; this.spot = at; return this; }
  away(at = null) { return this.close(at, -1); }
  always() { return this.close(null, 0); }

  /** The quad that starts at vertex `i`. Quads that touch belong together: tents, hulls, sculptures. */
  markQuad(i, area) {
    const p = this.pos, S = this.S; let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let q = i * 3, end = q + 12; q < end; q += 3) { const x = p[q], y = p[q + 1], z = p[q + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    if (this.strip && !(x0 > S[3] + 0.01 || x1 < S[0] - 0.01 || y0 > S[4] + 0.01 || y1 < S[1] - 0.01 || z0 > S[5] + 0.01 || z1 < S[2] - 0.01)) {
      x0 = Math.min(x0, S[0]); y0 = Math.min(y0, S[1]); z0 = Math.min(z0, S[2]); x1 = Math.max(x1, S[3]); y1 = Math.max(y1, S[4]); z1 = Math.max(z1, S[5]); area += S[6]; this.nm--;
    }
    const a = x1 - x0, b = y1 - y0, c = z1 - z0, wide = Math.min(area / (Math.hypot(a, b, c) || 1), a + b + c - Math.min(a, b, c) - Math.max(a, b, c));
    // a mark of its own even beside one of the same width: it may still grow
    const last = this.nm ? this.mWide[this.nm - 1] : 0; if (this.nm) this.mWide[this.nm - 1] = NaN;
    this.mark(wide); if (this.nm > 1) this.mWide[this.nm - 2] = last;
    this.strip = true; S[0] = x0; S[1] = y0; S[2] = z0; S[3] = x1; S[4] = y1; S[5] = z1; S[6] = area;
  }

  /** Current surface: layer and tint; `vary` changes the brightness of this element by up to ± that share. */
  use(layer, color = '#ffffff', vary = 0) {
    const c = encodeColor(color);
    const k = vary ? 1 + (this.rand() - 0.5) * vary : 1;
    this.cr = Math.min(255, c[0] * k); this.cg = Math.min(255, c[1] * k); this.cb = Math.min(255, c[2] * k); this.cl = layer; this.out = 0; this.sides = this.head = true;
    return this;
  }

  roomType(attr) { this.rm = attr; return this; }

  /** Glass: how far the wall or slab above it reaches out beyond t = 0. Panes mirror the underside of it (`head`) and the sides of their opening (glass.js). */
  under(out, { sides = true, head = true } = {}) { this.out = out; this.sides = sides; this.head = head; return this; }

  /** The opening round the pane of vertices i … i + 3, which lies `depth` behind its edge: how far every corner is from the head and from the sides. */
  opening(i, w, h, depth) {
    if (!this.rooms || depth < 0.03) return;
    const far = w > 25 || !this.sides, D = Math.min(255, Math.round(depth * 50)), W = far ? 255 : Math.round(w * 10), H = this.head ? Math.min(255, Math.round(h * 10)) : 255, N = far ? 255 : 0, T = this.head ? 0 : 255;
    this.open.set([H, D, N, W, H, D, W, N, T, D, W, N, T, D, N, W], i * 4);
  }

  /** Thin translucent sheets: undersides written since vertex `from` are lit like the upper side. */
  lit(from) { for (let q = from * 4; q < this.nv * 4; q += 4) if (this.nor[q + 1] < -40) { this.nor[q] *= -1; this.nor[q + 1] *= -1; this.nor[q + 2] *= -1; } return this; }

  /** Façade frame: origin (map x, y), direction of s, height of h = 0. t points to the right of s (outwards for a counter-clockwise outline). */
  at(x, y, ux, uy, h0 = 0) {
    this.ox = x; this.oy = h0; this.oz = -y;
    this.ax = ux; this.az = -uy; // s axis in world space
    this.nx = uy; this.nz = ux; // t axis: (uy, -ux) in map space
    return this;
  }

  /** Write something in between, in a frame and a surface of its own; what was set before goes on afterwards. */
  aside(fn) {
    const { ox, oy, oz, ax, az, nx, nz, cr, cg, cb, cl, out, sides, head } = this;
    fn(this); Object.assign(this, { ox, oy, oz, ax, az, nx, nz, cr, cg, cb, cl, out, sides, head });
  }

  vert(s, h, t, ns, nh, nt, u, v) {
    const i = this.nv++, p = i * 3, q = i * 4;
    this.pos[p] = this.ox + s * this.ax + t * this.nx;
    this.pos[p + 1] = this.oy + h;
    this.pos[p + 2] = this.oz + s * this.az + t * this.nz;
    this.nor[q] = (ns * this.ax + nt * this.nx) * 127; this.nor[q + 1] = nh * 127; this.nor[q + 2] = (ns * this.az + nt * this.nz) * 127;
    this.uv[i * 2] = u; this.uv[i * 2 + 1] = v;
    this.surf[q] = this.cr; this.surf[q + 1] = this.cg; this.surf[q + 2] = this.cb; this.surf[q + 3] = this.cl;
    if (this.rooms) { const r = this.rm; this.room[q] = r[0]; this.room[q + 1] = r[1]; this.room[q + 2] = r[2]; this.room[q + 3] = r[3]; const o = this.open; o[q] = 255; o[q + 1] = 0; o[q + 2] = 255; o[q + 3] = 255; }
    return i;
  }

  /** Write the four corners in Q and the two triangles between them; the number of the first. */
  four() {
    const { pos, nor, uv, surf, idx, ox, oy, oz, ax, az, nx, nz, nv, cl } = this, r = this.cr | 0, g = this.cg | 0, b = this.cb | 0;
    for (let k = 0, p = nv * 3, q = nv * 4, w = nv * 2; k < 32; k += 8, p += 3, q += 4, w += 2) {
      const s = Q[k], t = Q[k + 2], ns = Q[k + 3], nt = Q[k + 5];
      pos[p] = ox + s * ax + t * nx; pos[p + 1] = oy + Q[k + 1]; pos[p + 2] = oz + s * az + t * nz;
      nor[q] = (ns * ax + nt * nx) * 127; nor[q + 1] = Q[k + 4] * 127; nor[q + 2] = (ns * az + nt * nz) * 127;
      uv[w] = Q[k + 6]; uv[w + 1] = Q[k + 7];
      surf[q] = r; surf[q + 1] = g; surf[q + 2] = b; surf[q + 3] = cl;
    }
    if (this.rooms) this.plainRoom(nv, 4);
    const k = this.ni; idx[k] = nv; idx[k + 1] = nv + 1; idx[k + 2] = nv + 2; idx[k + 3] = nv; idx[k + 4] = nv + 2; idx[k + 5] = nv + 3; this.ni = k + 6; this.nv = nv + 4;
    return nv;
  }

  /** Glass: the kind of room behind `n` corners from number `i` on; no opening round them. */
  plainRoom(i, n) { const { rm, room, open } = this; for (let q = i * 4, end = q + n * 4; q < end; q += 4) { room[q] = rm[0]; room[q + 1] = rm[1]; room[q + 2] = rm[2]; room[q + 3] = rm[3]; open[q] = 255; open[q + 1] = 0; open[q + 2] = 255; open[q + 3] = 255; } }

  quadIdx(a) { const k = this.ni; this.idx[k] = a; this.idx[k + 1] = a + 1; this.idx[k + 2] = a + 2; this.idx[k + 3] = a; this.idx[k + 4] = a + 2; this.idx[k + 5] = a + 3; this.ni += 6; }

  /** Rectangle facing +t at depth t. */
  rect(s0, s1, h0, h1, t = 0, u0 = 0, v0 = 0) {
    this.grow(4, 6);
    const a = this.vert(s0, h0, t, 0, 0, 1, s0 + u0, h0 + v0);
    this.vert(s1, h0, t, 0, 0, 1, s1 + u0, h0 + v0);
    this.vert(s1, h1, t, 0, 0, 1, s1 + u0, h1 + v0);
    this.vert(s0, h1, t, 0, 0, 1, s0 + u0, h1 + v0);
    this.opening(a, s1 - s0, h1 - h0, this.out - t);
    this.quadIdx(a);
    return this.mark(Math.min(Math.abs(s1 - s0), Math.abs(h1 - h0)));
  }

  /** Free quad in façade coordinates, corners counter-clockwise seen from outside; flat normal. */
  quad(a, b, c, d, uvs = null) {
    const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = d[0] - a[0], y2 = d[1] - a[1], z2 = d[2] - a[2];
    let nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2;
    if (Math.abs(nx) + Math.abs(ny) + Math.abs(nz) < 1e-12) { // degenerate first corner: use the other diagonal
      const x3 = c[0] - a[0], y3 = c[1] - a[1], z3 = c[2] - a[2];
      nx = y1 * z3 - z1 * y3 || y3 * z2 - z3 * y2; ny = z1 * x3 - x1 * z3 || z3 * x2 - x3 * z2; nz = x1 * y3 - y1 * x3 || x3 * y2 - y3 * x2;
    }
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    this.grow(4, 6);
    const lu = Math.hypot(x1, y1, z1), lv = Math.hypot(x2, y2, z2);
    Q[0] = a[0]; Q[1] = a[1]; Q[2] = a[2]; Q[8] = b[0]; Q[9] = b[1]; Q[10] = b[2]; Q[16] = c[0]; Q[17] = c[1]; Q[18] = c[2]; Q[24] = d[0]; Q[25] = d[1]; Q[26] = d[2];
    for (let k = 3; k < 32; k += 8) { Q[k] = nx; Q[k + 1] = ny; Q[k + 2] = nz; }
    if (uvs) for (let k = 0; k < 4; k++) { const [u, v] = uvs[k]; Q[k * 8 + 6] = u; Q[k * 8 + 7] = v; } else { Q[6] = Q[7] = Q[15] = Q[30] = 0; Q[14] = Q[22] = lu; Q[23] = Q[31] = lv; }
    const i = this.four(); if (nz > 0.99) this.opening(i, lu, lv, this.out - a[2]);
    const x3 = c[0] - a[0], y3 = c[1] - a[1], z3 = c[2] - a[2];
    this.markQuad(i, (Math.hypot(y1 * z3 - z1 * y3, z1 * x3 - x1 * z3, x1 * y3 - y1 * x3) + Math.hypot(y3 * z2 - z3 * y2, z3 * x2 - x3 * z2, x3 * y2 - y3 * x2)) / 2);
    return this;
  }

  /** Axis-aligned box in the façade frame. `skip` leaves out faces nobody can see. */
  box(s0, s1, h0, h1, t0, t1, skip = 0) {
    this.grow(24, 36);
    const { pos, nor, uv, surf, idx, ox, oy, oz, ax, az, nx, nz, cl } = this, wall = this.walled && skip & BACK && Math.abs(t1 - t0) < REACH, r = this.cr | 0, g = this.cg | 0, b = this.cb | 0, from = this.nv;
    let i = from, k = this.ni;
    for (let f = 0; f < 6; f++) {
      if ((skip >> f) & 1) continue;
      const ns = f === 2 ? -1 : f === 3 ? 1 : 0, nh = f === 4 ? 127 : f === 5 ? -127 : 0, nt = f === 0 ? 1 : f === 1 ? -1 : 0, X = ((ns * ax + nt * nx) * 127) | 0, Z = ((ns * az + nt * nz) * 127) | 0;
      const layer = !wall || f < 2 || f > 4 ? cl : cl + (f === 2 ? ON_LEFT : f === 3 ? ON_RIGHT : ON_TOP);
      idx[k] = i; idx[k + 1] = i + 1; idx[k + 2] = i + 2; idx[k + 3] = i; idx[k + 4] = i + 2; idx[k + 5] = i + 3; k += 6;
      for (let j = f * 4, end = j + 4; j < end; j++, i++) {
        const c = CORNERS[j], s = c & 1 ? s1 : s0, h = c & 2 ? h1 : h0, t = c & 4 ? t1 : t0, p = i * 3, q = i * 4;
        pos[p] = ox + s * ax + t * nx; pos[p + 1] = oy + h; pos[p + 2] = oz + s * az + t * nz;
        nor[q] = X; nor[q + 1] = nh; nor[q + 2] = Z;
        uv[i * 2] = f === 1 ? -s : f === 2 ? t : f === 3 ? -t : s; uv[i * 2 + 1] = f < 4 ? h : f === 4 ? -t : t;
        surf[q] = r; surf[q + 1] = g; surf[q + 2] = b; surf[q + 3] = layer;
      }
    }
    this.nv = i; this.ni = k; if (this.rooms) this.plainRoom(from, i - from);
    const l = Math.abs(s1 - s0), h = Math.abs(h1 - h0), d = Math.abs(t1 - t0);
    return this.mark(l + h + d - Math.min(l, h, d) - Math.max(l, h, d));
  }

  /** Box centred at (s, t) and turned by `rot` radians about the vertical. */
  boxAt(s, t, h0, h1, w, d, rot = 0, skip = BOTTOM) {
    const save = [this.ox, this.oy, this.oz, this.ax, this.az, this.nx, this.nz];
    this.ox += s * this.ax + t * this.nx; this.oz += s * this.az + t * this.nz;
    const c = Math.cos(rot), n = Math.sin(rot), { ax, az, nx, nz } = this;
    this.ax = c * ax - n * nx; this.az = c * az - n * nz; this.nx = n * ax + c * nx; this.nz = n * az + c * nz;
    this.box(-w / 2, w / 2, h0, h1, -d / 2, d / 2, skip);
    [this.ox, this.oy, this.oz, this.ax, this.az, this.nx, this.nz] = save;
    return this;
  }

  // ------------------------------------------------------------------ map-space shapes
  /** Flat polygon (map coordinates) at height h. uv turned by `ang` so paving can follow a building. */
  cap(ring, holes = [], h = 0, { up = true, ang = 0, soften = 0, zoom = 1 } = {}) {
    this.at(0, 0, 1, 0, 0);
    const pts = ring.map((p) => new THREE.Vector2(p[0], p[1])), hs = holes.map((r) => r.map((p) => new THREE.Vector2(p[0], p[1])));
    if (THREE.ShapeUtils.isClockWise(pts)) pts.reverse();
    for (const q of hs) if (!THREE.ShapeUtils.isClockWise(q)) q.reverse();
    const faces = THREE.ShapeUtils.triangulateShape(pts, hs), all = pts.concat(...hs);
    this.grow(all.length, faces.length * 3);
    const c = Math.cos(-ang), s = Math.sin(-ang), base = this.nv, n = up ? 1 : -1;
    const hf = typeof h === 'function' ? h : () => h;
    for (const p of all) this.vert(p.x, hf(p.x, p.y), -p.y, 0, n, 0, (p.x * c - p.y * s) * zoom, (p.x * s + p.y * c) * zoom); // at(): t axis is -y
    for (const f of faces) { const k = this.ni; this.idx[k] = base + f[0]; this.idx[k + 1] = base + f[up ? 1 : 2]; this.idx[k + 2] = base + f[up ? 2 : 1]; this.ni += 3; }
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, area = Math.abs(THREE.ShapeUtils.area(pts));
    for (const p of pts) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    for (const q of hs) area -= Math.abs(THREE.ShapeUtils.area(q));
    return this.mark(Math.min(x1 - x0, y1 - y0, area / (Math.hypot(x1 - x0, y1 - y0) || 1)));
  }

  /** Level area like `cap`, cut along a net of `step` metres, with a colour for every corner: paint(x, y) -> [r, g, b, layer], see encodeColor. `far`: from far away in squares twice as wide. */
  tiles(ring, holes, h, step, paint, far = false) {
    if (far) { const at = [0, 0, 2 * step]; return this.close(at).tiles(ring, holes, h, step, paint).away(at).tiles(ring, holes, h, 2 * step, paint).always(); }
    this.at(0, 0, 1, 0, 0);
    const pts = ring.map((p) => new THREE.Vector2(p[0], p[1])), hs = holes.map((r) => r.map((p) => new THREE.Vector2(p[0], p[1])));
    if (THREE.ShapeUtils.isClockWise(pts)) pts.reverse();
    for (const q of hs) if (!THREE.ShapeUtils.isClockWise(q)) q.reverse();
    const faces = THREE.ShapeUtils.triangulateShape(pts, hs), all = pts.concat(...hs), base = [this.cr, this.cg, this.cb, this.cl];
    const half = (o, k, v, s) => { // the part of a convex outline on one side of a line of the net
      const out = [];
      for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length], p = (a[k] - v) * s, q = (b[k] - v) * s; if (p >= 0) out.push(a); if ((p > 0 && q < 0) || (p < 0 && q > 0)) { const t = p / (p - q); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
      return out;
    };
    for (const f of faces) {
      const o = f.map((i) => [all[i].x, all[i].y]), y0 = Math.min(o[0][1], o[1][1], o[2][1]), y1 = Math.max(o[0][1], o[1][1], o[2][1]);
      for (let j = Math.floor(y0 / step); j * step < y1; j++) {
        const row = half(half(o, 1, j * step, 1), 1, (j + 1) * step, -1); if (row.length < 3) continue;
        const X = row.map((p) => p[0]), x1 = Math.max(...X);
        for (let i = Math.floor(Math.min(...X) / step); i * step < x1; i++) {
          const q = half(half(row, 0, i * step, 1), 0, (i + 1) * step, -1); if (q.length < 3) continue;
          this.grow(q.length, (q.length - 2) * 3);
          const b = this.nv;
          for (const [x, y] of q) { [this.cr, this.cg, this.cb, this.cl] = paint(x, y); this.vert(x, h, -y, 0, 1, 0, x, y); }
          for (let k = 1; k + 1 < q.length; k++) { this.idx[this.ni] = b; this.idx[this.ni + 1] = b + k; this.idx[this.ni + 2] = b + k + 1; this.ni += 3; }
        }
      }
    }
    [this.cr, this.cg, this.cb, this.cl] = base;
    return this.mark(1e3);
  }

  /** Vertical walls along a ring or an open path; faces point to the right of the path (outwards for CCW rings). */
  walls(path, h0, h1, { closed = true, smooth = false, flip = false, u0 = 0 } = {}) {
    return this.sweep(path, flip ? [[0, h1], [0, h0]] : [[0, h0], [0, h1]], { closed, smooth, flip, u0 });
  }

  /**
   * Sweep a cross-section along a path. Profile points are [t, h] (t to the right of the path), listed so that
   * the visible side is on the right when walking up the profile. Corners are mitred; `smooth` rounds the shading.
   * Points that hardly bend the path are left out: `tol`, how far it may move, metres. `su`, `sv` press the pattern together along the path and up the profile.
   * `round`: the shading also runs smoothly up the profile, but for its sharp corners.
   */
  sweep(path, profile, { closed = false, smooth = false, round = false, caps = false, u0 = 0, v0 = 0, su = 1, sv = 1, flip = false, tol = 0.0015 } = {}) {
    this.at(0, 0, 1, 0, 0);
    path = lighten(path, closed, tol);
    const n = path.length, P = [];
    let u = u0;
    for (let i = 0; i < n; i++) {
      const p = path[i], a = path[(i + n - 1) % n], b = path[(i + 1) % n];
      const hasA = closed || i > 0, hasB = closed || i < n - 1;
      let ax = p[0] - a[0], ay = p[1] - a[1], bx = b[0] - p[0], by = b[1] - p[1];
      const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1;
      ax /= la; ay /= la; bx /= lb; by /= lb;
      if (!hasA) { ax = bx; ay = by; } if (!hasB) { bx = ax; by = ay; }
      if (i > 0) u += la * su;
      let mx = ay + by, my = -ax - bx; const lm = Math.hypot(mx, my) || 1; mx /= lm; my /= lm; // mitre direction
      const k = 1 / Math.max(0.35, mx * ay + my * -ax);
      P.push({ x: p[0], y: p[1], h: p[2] || 0, mx: mx * k, my: my * k, sx: mx, sy: my, ax: ay, ay: -ax, bx: by, by: -bx, u });
    }
    if (closed) { const a = path[n - 1], b = path[0]; P.push({ ...P[0], u: u + Math.hypot(b[0] - a[0], b[1] - a[1]) * su }); }
    const m = profile.length, layer = this.cl, face = (j) => { const t = profile[j + 1][0] - profile[j][0], h = profile[j + 1][1] - profile[j][1], l = Math.hypot(t, h) || 1; return [h / l, -t / l]; };
    const turn = (j, k) => { const a = face(j); if (k < 0 || k > m - 2) return a; const b = face(k), x = a[0] + b[0], h = a[1] + b[1], l = Math.hypot(x, h); return l < 1.8 ? a : [x / l, h / l]; }; // normal between two strips of the profile, unless they meet at more than 50 degrees
    let v = v0;
    for (let j = 0; j < m - 1; j++) {
      const [t0, h0] = profile[j], [t1, h1] = profile[j + 1];
      const dt = t1 - t0, dh = h1 - h0, l = Math.hypot(dt, dh);
      if (l < 1e-6) continue;
      const nt = dh / l, nh = -dt / l, lo = round ? turn(j, j - 1) : [nt, nh], hi = round ? turn(j, j + 1) : lo; // normal of this strip in the (t, h) plane
      this.cl = this.walled && nh > 0.95 && l < REACH && t1 < 0.06 && t1 > -0.35 && h1 > 0.5 ? layer + ON_TOP : layer;
      const [lt, lh] = lo, [ht, hh] = hi, v1 = v + l * sv; this.grow(4 * P.length, 6 * P.length);
      for (let i = 0; i < P.length - 1; i++) {
        const p = P[i], q = P[i + 1];
        const n0x = smooth ? p.sx : p.bx, n0y = smooth ? p.sy : p.by, n1x = smooth ? q.sx : p.bx, n1y = smooth ? q.sy : p.by;
        Q[0] = p.x + p.mx * t0; Q[1] = p.h + h0; Q[2] = -(p.y + p.my * t0); Q[3] = n0x * lt; Q[4] = lh; Q[5] = -n0y * lt; Q[6] = p.u; Q[7] = v;
        Q[8] = q.x + q.mx * t0; Q[9] = q.h + h0; Q[10] = -(q.y + q.my * t0); Q[11] = n1x * lt; Q[12] = lh; Q[13] = -n1y * lt; Q[14] = q.u; Q[15] = v;
        Q[16] = q.x + q.mx * t1; Q[17] = q.h + h1; Q[18] = -(q.y + q.my * t1); Q[19] = n1x * ht; Q[20] = hh; Q[21] = -n1y * ht; Q[22] = q.u; Q[23] = v1;
        Q[24] = p.x + p.mx * t1; Q[25] = p.h + h1; Q[26] = -(p.y + p.my * t1); Q[27] = n0x * ht; Q[28] = hh; Q[29] = -n0y * ht; Q[30] = p.u; Q[31] = v1;
        const a = this.four(); if (dt === 0 && dh > 0) this.opening(a, 99, dh, this.out - t0);
      }
      v += l * sv;
    }
    this.cl = layer;
    if (caps && !closed) {
      for (const [p, sgn] of [[P[0], -1], [P[P.length - 1], 1]]) {
        const pts = profile.map(([t, h]) => new THREE.Vector2(t, h)), cw = THREE.ShapeUtils.isClockWise(pts);
        const f = THREE.ShapeUtils.triangulateShape(cw ? pts.slice().reverse() : pts, []);
        const list = cw ? profile.slice().reverse() : profile, base = this.nv;
        this.grow(list.length, f.length * 3);
        const dx = sgn > 0 ? -p.ay : -p.by, dy = sgn > 0 ? p.ax : p.bx; // path direction from the normal
        for (const [t, h] of list) this.vert(p.x + p.mx * t, p.h + h, -(p.y + p.my * t), dx * sgn, 0, -dy * sgn, t, h);
        for (const [a, b, c] of f) { const k = this.ni; this.idx[k] = base + a; this.idx[k + 1] = base + (sgn > 0 ? c : b); this.idx[k + 2] = base + (sgn > 0 ? b : c); this.ni += 3; }
      }
    }
    let t0 = Infinity, t1 = -Infinity, h0 = Infinity, h1 = -Infinity;
    for (const [t, h] of profile) { t0 = Math.min(t0, t); t1 = Math.max(t1, t); h0 = Math.min(h0, h); h1 = Math.max(h1, h); }
    return this.mark(Math.min(Math.max(t1 - t0, h1 - h0), P.length ? P[P.length - 1].u - u0 : 0));
  }

  /** Upright cylinder or cone at map position (x, y). */
  cyl(x, y, h0, h1, r0, r1 = r0, seg = 12, { top = true, bottom = false } = {}) {
    this.at(x, y, 1, 0, 0);
    this.grow((seg + 1) * 4 + 2, seg * 12);
    const sl = (r0 - r1) / (h1 - h0), k = 1 / Math.hypot(1, sl), base = this.nv;
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      this.vert(c * r0, h0, -s * r0, c * k, sl * k, -s * k, (i / seg) * Math.PI * 2 * r0, h0);
      this.vert(c * r1, h1, -s * r1, c * k, sl * k, -s * k, (i / seg) * Math.PI * 2 * r0, h1);
    }
    for (let i = 0; i < seg; i++) { const b = base + i * 2, q = this.ni; this.idx[q] = b; this.idx[q + 1] = b + 2; this.idx[q + 2] = b + 3; this.idx[q + 3] = b; this.idx[q + 4] = b + 3; this.idx[q + 5] = b + 1; this.ni += 6; }
    const disc = (h, r, n) => {
      const c0 = this.vert(0, h, 0, 0, n, 0, 0, 0);
      for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; this.vert(Math.cos(a) * r, h, -Math.sin(a) * r, 0, n, 0, Math.cos(a) * r, Math.sin(a) * r); }
      for (let i = 0; i < seg; i++) { const q = this.ni; this.idx[q] = c0; this.idx[q + 1] = c0 + 1 + i + (n > 0 ? 0 : 1); this.idx[q + 2] = c0 + 1 + i + (n > 0 ? 1 : 0); this.ni += 3; }
    };
    if (top && r1 > 0) disc(h1, r1, 1);
    if (bottom && r0 > 0) disc(h0, r0, -1);
    return this.mark(2 * Math.max(r0, r1));
  }

  /** Round tube through 3D points [x, y, h] (map space): ducts, pipes, handrails, branches. */
  tube(pts, r, seg = 8, { caps = true } = {}) {
    this.at(0, 0, 1, 0, 0);
    const V = pts.map((p) => new THREE.Vector3(p[0], p[2], -p[1])), n = V.length;
    const R = typeof r === 'function' ? r : () => r;
    let up = new THREE.Vector3(0, 1, 0), u = 0;
    const rings = [];
    for (let i = 0; i < n; i++) {
      const d = new THREE.Vector3();
      if (i > 0) d.add(V[i].clone().sub(V[i - 1]).normalize());
      if (i < n - 1) d.add(V[i + 1].clone().sub(V[i]).normalize());
      d.normalize();
      if (Math.abs(d.dot(up)) > 0.95) up = Math.abs(d.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
      const a = new THREE.Vector3().crossVectors(d, up).normalize(), b = new THREE.Vector3().crossVectors(a, d);
      up = b.clone();
      if (i > 0) u += V[i].distanceTo(V[i - 1]);
      rings.push({ c: V[i], a, b, d, u, r: R(i / (n - 1)) });
    }
    this.grow(n * (seg + 1) + (caps ? 2 * seg : 0), (n - 1) * seg * 6 + (caps ? 6 * seg : 0));
    const base = this.nv, N = new THREE.Vector3();
    for (const g of rings) for (let k = 0; k <= seg; k++) {
      const t = (k / seg) * Math.PI * 2; N.copy(g.a).multiplyScalar(Math.cos(t)).addScaledVector(g.b, Math.sin(t));
      this.vert(g.c.x + N.x * g.r, g.c.y + N.y * g.r, g.c.z + N.z * g.r, N.x, N.y, N.z, (k / seg) * Math.PI * 2 * g.r, g.u); // at(): s = x, t = z
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) {
      const a = base + i * (seg + 1) + k, b = a + seg + 1, q = this.ni;
      this.idx[q] = a; this.idx[q + 1] = b + 1; this.idx[q + 2] = a + 1; this.idx[q + 3] = a; this.idx[q + 4] = b; this.idx[q + 5] = b + 1; this.ni += 6;
    }
    if (caps) for (const [g, sg] of [[rings[0], -1], [rings[n - 1], 1]]) {
      const c0 = this.nv;
      for (let k = 0; k < seg; k++) { const t = (k / seg) * Math.PI * 2; N.copy(g.a).multiplyScalar(Math.cos(t)).addScaledVector(g.b, Math.sin(t)); this.vert(g.c.x + N.x * g.r, g.c.y + N.y * g.r, g.c.z + N.z * g.r, g.d.x * sg, g.d.y * sg, g.d.z * sg, 0, 0); }
      for (let k = 1; k < seg - 1; k++) { const q = this.ni; this.idx[q] = c0; this.idx[q + 1] = c0 + (sg > 0 ? k + 1 : k); this.idx[q + 2] = c0 + (sg > 0 ? k : k + 1); this.ni += 3; }
    }
    return this.mark(2 * Math.max(...rings.map((g) => g.r)));
  }

  /** Surface from a grid of points P(i, j) → [x, y, h] (map space), smooth normals; seen from the side where i × j points. A point may bring its place in the pattern as well: [x, y, h, u, v]. */
  grid(nu, nv, P, { uvScale = 1, flip = false } = {}) {
    this.at(0, 0, 1, 0, 0);
    this.grow((nu + 1) * (nv + 1), nu * nv * 6);
    const base = this.nv, pts = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pts.push(P(i / nu, j / nv));
    const G = (i, j) => pts[Math.min(nv, Math.max(0, j)) * (nu + 1) + Math.min(nu, Math.max(0, i))];
    const lu = [], lv = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const p = G(i, j), a = G(i - 1, j), b = G(i + 1, j), c = G(i, j - 1), d = G(i, j + 1);
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = (Math.hypot(nx, ny, nz) || 1) * (flip ? -1 : 1); nx /= l; ny /= l; nz /= l;
      const k = j * (nu + 1) + i;
      lu[k] = i ? lu[k - 1] + Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]) : 0;
      lv[k] = j ? lv[k - nu - 1] + Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) : 0;
      this.vert(p[0], p[2], -p[1], nx, nz, -ny, (p[3] ?? lu[k]) * uvScale, (p[4] ?? lv[k]) * uvScale);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 2, d = a + nu + 1, q = this.ni;
      const I = flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d];
      for (let k = 0; k < 6; k++) this.idx[q + k] = I[k];
      this.ni += 6;
    }
    const size = [0, 1, 2].map((k) => { let a = Infinity, b = -Infinity; for (const p of pts) { a = Math.min(a, p[k]); b = Math.max(b, p[k]); } return b - a; }).sort((a, b) => a - b);
    return this.mark(size[1]);
  }

  /**
   * Landscape inside an outline (map coordinates): a square net whose border points are pulled onto the outline.
   * h(x, y) gives the height, tint(x, y) a position 0..1 between the colours `tones`, or paint(x, y) the encoded colour
   * and the layer of every point. `far`: from far away every second point of the net is left out, but for the squares along the outline.
   */
  terrain(ring, step, h, { tones = null, tint = null, paint = null, holes = [], ang = 0, far = false } = {}) {
    this.at(0, 0, 1, 0, 0);
    const X = ring.map((p) => p[0]), Y = ring.map((p) => p[1]), x0 = Math.min(...X) - step * 0.51, y0 = Math.min(...Y) - step * 0.51;
    const nx = Math.ceil((Math.max(...X) - x0) / step) + 1, ny = Math.ceil((Math.max(...Y) - y0) / step) + 1, id = new Int32Array(nx * ny).fill(-1), inside = new Uint8Array(nx * ny);
    const pal = tones?.map(encodeColor), rings = [ring, ...holes], base = [this.cr, this.cg, this.cb, this.cl], tc = Math.cos(-ang), ts = Math.sin(-ang);
    const edges = new SpatialGrid(step * 3), R = step * 1.45; // a point of the net asks only the edges beside it
    for (const q of rings) for (let i = 0, n = q.length; i < n; i++) { const [ax, ay] = q[i], [bx, by] = q[(i + 1) % n]; edges.insertBox(Math.min(ax, bx) - R, Math.min(ay, by) - R, Math.max(ax, bx) + R, Math.max(ay, by) + R, [ax, ay, bx - ax, by - ay]); }
    const near = (x, y) => {
      let b = step * step * 2.1, r = null;
      for (const [ax, ay, dx, dy] of edges.query(x, y)) { const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), px = ax + dx * t, py = ay + dy * t, d = (px - x) ** 2 + (py - y) ** 2; if (d < b) { b = d; r = [px, py]; } }
      return r;
    };
    const flip = new Uint8Array(nx * ny);
    rings.forEach((q, r) => { // which net points lie inside: row by row from the crossings of the outline
      flip.fill(0);
      for (let k = 0, n = q.length; k < n; k++) {
        const [ax, ay] = q[k], [bx, by] = q[(k + 1) % n], lo = Math.min(ay, by), hi = Math.max(ay, by);
        for (let j = Math.max(0, Math.ceil((lo - y0) / step)); j < ny && y0 + j * step < hi; j++) { const i = Math.max(0, Math.ceil((ax + ((y0 + j * step - ay) * (bx - ax)) / (by - ay) - x0) / step)); if (i < nx) flip[j * nx + i] ^= 1; }
      }
      for (let j = 0; j < ny; j++) for (let i = 0, p = 0; i < nx; i++) { p ^= flip[j * nx + i]; if (p) inside[j * nx + i] = r === 0 ? 1 : 0; }
    });
    this.grow(nx * ny, nx * ny * 6);
    const node = (i, j) => {
      const k = j * nx + i;
      if (id[k] >= 0) return id[k];
      let x = x0 + i * step, y = y0 + j * step;
      if (!inside[k]) { const q = near(x, y); if (!q) return -1; [x, y] = q; }
      const e = step * 0.4, z = h(x, y), gx = (h(x + e, y) - h(x - e, y)) / (2 * e), gy = (h(x, y + e) - h(x, y - e)) / (2 * e), l = 1 / Math.hypot(gx, gy, 1);
      if (paint) [this.cr, this.cg, this.cb, this.cl] = paint(x, y);
      if (pal) { const f = Math.min(0.9999, Math.max(0, tint(x, y))) * (pal.length - 1), a = pal[Math.floor(f)], b = pal[Math.floor(f) + 1] || a, w = f % 1; this.cr = a[0] + (b[0] - a[0]) * w; this.cg = a[1] + (b[1] - a[1]) * w; this.cb = a[2] + (b[2] - a[2]) * w; }
      return (id[k] = this.vert(x, z, -y, -gx * l, l, gy * l, x * tc - y * ts, x * ts + y * tc)); // at(): t axis is -y
    };
    const area = (a, b, c) => { const p = this.pos, A = a * 3, B = b * 3, C = c * 3; return (p[B] - p[A]) * (p[C + 2] - p[A + 2]) - (p[B + 2] - p[A + 2]) * (p[C] - p[A]); };
    const across = (a, b, c) => { // three corners on the outline that belong to two banks of a narrow hole: nothing is spanned over it
      const p = this.pos, x = (p[a * 3] + p[b * 3] + p[c * 3]) / 3, y = (p[a * 3 + 2] + p[b * 3 + 2] + p[c * 3 + 2]) / -3, q = near(x, y);
      return !(q && Math.hypot(q[0] - x, q[1] - y) < step * 0.3) && rings.some((r, n) => pointInRing(x, y, r) === n > 0);
    };
    const square = (i, j, s) => {
      const k = j * nx + i, c = [node(i, j), node(i + s, j), node(i + s, j + s), node(i, j + s)], out = [k, k + s, k + s * nx + s, k + s * nx].map((q) => !inside[q]);
      if (c.some((v) => v < 0)) return;
      for (const [a, b, d] of (i / s + j / s) & 1 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) if (area(c[a], c[b], c[d]) < -1e-4 && !(out[a] && out[b] && out[d] && across(c[a], c[b], c[d]))) { const q = this.ni; this.idx[q] = c[a]; this.idx[q + 1] = c[b]; this.idx[q + 2] = c[d]; this.ni += 3; }
    };
    const full = (i, j) => { if (i + 2 >= nx || j + 2 >= ny) return false; for (let q = j; q < j + 3; q++) for (let p = i; p < i + 3; p++) if (!inside[q * nx + p]) return false; return true; }; // four squares with nothing of the outline in them
    const each = (which) => { for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i; if ((inside[k] || inside[k + 1] || inside[k + nx] || inside[k + nx + 1]) && (!far || full(i & -2, j & -2) === which)) square(i, j, 1); } };
    each(false); this.mark(1e3);
    if (far) {
      const at = [x0, -y0, 2 * step];
      this.close(at); each(true); this.mark(1e3);
      this.away(at); this.grow(0, nx * ny * 2); for (let j = 0; j + 2 < ny; j += 2) for (let i = 0; i + 2 < nx; i += 2) if (full(i, j)) square(i, j, 2);
      this.mark(1e3).always();
    }
    [this.cr, this.cg, this.cb, this.cl] = base;
    return this;
  }

  /** Copy another mesher (written in façade coordinates around the origin with `at(0,0,1,0)`) to the current frame. */
  stamp(o, { mirror = false } = {}) {
    this.grow(o.nv, o.ni);
    const base = this.nv, mk = mirror ? -1 : 1, n = o.nv, { ox, oy, oz, ax, az, nx, nz, pos: P, nor: N } = this, { pos: A, nor: B } = o;
    for (let i = 0, p = base * 3, q = base * 4; i < n; i++, p += 3, q += 4) { // in the module frame: s = x, h = y, t = z
      const s = A[i * 3] * mk, t = A[i * 3 + 2], u = B[i * 4] * mk, w = B[i * 4 + 2];
      P[p] = ox + s * ax + t * nx; P[p + 1] = oy + A[i * 3 + 1]; P[p + 2] = oz + s * az + t * nz;
      N[q] = Math.round(u * ax + w * nx); N[q + 1] = B[i * 4 + 1]; N[q + 2] = Math.round(u * az + w * nz);
    }
    this.nv += n; this.uv.set(o.uv.subarray(0, n * 2), base * 2);
    if (this.rooms && !o.rooms) for (let q = base * 4; q < this.nv * 4; q += 4) { this.room.set(this.rm, q); this.open.set([255, 0, 255, 255], q); }
    this.surf.set(o.surf.subarray(0, o.nv * 4), base * 4);
    if (mirror && this.walled) for (let q = base * 4 + 3, S = this.surf; q < this.nv * 4; q += 4) if (S[q] >= ON_RIGHT && S[q] < ON_TOP) S[q] ^= ON_TOP; // left is right
    if (this.rooms && o.rooms) { this.room.set(o.room.subarray(0, o.nv * 4), base * 4); this.open.set(o.open.subarray(0, o.nv * 4), base * 4); }
    if (mirror) for (let i = 0; i < o.ni; i += 3) { this.idx[this.ni + i] = o.idx[i] + base; this.idx[this.ni + i + 1] = o.idx[i + 2] + base; this.idx[this.ni + i + 2] = o.idx[i + 1] + base; }
    else for (let i = 0; i < o.ni; i++) this.idx[this.ni + i] = o.idx[i] + base;
    const from = this.ni, own = !this.spot && o.mWide.subarray(0, o.nm).some((w) => w < 0); // with a simpler version for the distance: both belong here
    if (own) this.spot = [ox, oz];
    for (let k = 0; k < o.nm; k++) { this.ni = from + o.mEnd[k]; this.mark(o.mWide[k]); }
    this.ni = from + o.ni; if (own) this.spot = null;
    return this;
  }

  /** Leave out what is only drawn far away: for things that do not go into a bundle. */
  plain() {
    if (!this.mWide.subarray(0, this.nm).some((w) => w < 0)) return this;
    let to = 0; for (let k = 0, from = 0; k < this.nm; from = this.mEnd[k++]) if (this.mWide[k] >= 0) { this.idx.copyWithin(to, from, this.mEnd[k]); to += this.mEnd[k] - from; }
    this.ni = to; this.nm = 0; return this;
  }

  geometry() {
    const g = new THREE.BufferGeometry(), n = this.plain().nv;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor.slice(0, n * 4), 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv.slice(0, n * 2), 2));
    g.setAttribute('aSurf', new THREE.BufferAttribute(this.surf.slice(0, n * 4), 4, true));
    if (this.rooms) { g.setAttribute('aRoom', new THREE.BufferAttribute(this.room.slice(0, n * 4), 4, false)); g.setAttribute('aOpen', new THREE.BufferAttribute(this.open.slice(0, n * 4), 4, false)); }
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.idx.subarray(0, this.ni)) : this.idx.slice(0, this.ni), 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }

  mesh(material, { cast = true, receive = true, name = '', geometry = this.geometry() } = {}) {
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = cast; m.receiveShadow = receive; m.name = name;
    m.matrixAutoUpdate = false;
    return m;
  }

}

export { LAYER };
