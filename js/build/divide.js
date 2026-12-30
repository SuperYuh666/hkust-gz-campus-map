// The campus meshes of one material in one buffer, cut into cells, every cell sorted by how fine its elements are.
//
// One buffer: going from one mesh to the next costs the graphics card's driver as much as five thousand triangles, and the campus has more than
// two hundred of them. So the writers of all buildings hand what they have written to a `Bundle` for their material, and what can be seen of it is
// drawn as a few ranges of one index. A feature keeps its `Share`: with it, it can be hidden, or glow, on its own.
//
// Cells: the area is halved until a cell has few enough triangles; each has its own bounding sphere. Their order follows a curve that never
// strays far (D. Hilbert, "Über die stetige Abbildung einer Linie auf ein Flächenstück", 1891), so what lies in view is a few runs of neighbours.
//
// Order of the index: broad elements of all cells first, then thinner and thinner ones. From far away most railings, mullions, kerbs and louvres are
// a small fraction of a pixel wide, and a cell leaves them out (`thinOut`). It is the width of a whole element that counts (Mesher.mark), not that
// of its triangles: a finely modelled column or sculpture stays. What has a simpler version for the distance (Mesher.close, Mesher.away) goes with
// the thinnest; its stand-in lies in front of the broad ones and is drawn only without them.
//
// What lies in front should be drawn first: a graphics card that draws as it is told colours every surface that is not hidden yet, and most of the
// time of a picture goes into colouring. Sorting for every view would break the ranges up, so within a cell and tier the faces go from its outside to
// its inside, which is nearly right from everywhere (after P. Sander, D. Nehab, J. Barczak, "Fast Triangle Reordering for Vertex Locality and Reduced
// Overdraw", SIGGRAPH 2007): the further the plane of a face lies out towards the side it looks to, the earlier. Paving, roads and lawns lie a few
// centimetres above each other and go from the top down; the bare land beneath them comes last of all. And while the eye is close to the ground
// (`Parted.low`), the cells around it are drawn before those further off.
import * as THREE from 'three';

const MAX = 5000; // triangles in a cell
const SMALL = 20; // a cell is not halved below this size (metres)
const WIDE = 70; // longer triangles (fields, long straight roads) go into a cell of their own, or they would blow up the others
const LIMITS = [0.2, 0.12, 0.07, 0.035]; // metres: elements narrower than this are drawn apart from the broader ones
const LAST = LIMITS.length + 1, UNDER = LAST + 1, TIERS = UNDER + 1; // 0: stand-ins, 1: broad elements … LAST: the thinnest, and what has a stand-in, UNDER: the bare land beneath paving, roads and lawns
const BRIDGE = 1500; // so many triangles out of view are drawn along rather than beginning a new range
const SHELLS = 32; // steps from the outside of a cell to its inside

/** Where a writer's triangles belong: cells [{ box, sphere, tris: numbers of vertices sorted by tier, counted from `base`, n: how many of them in each }]. */
function divide({ pos, nor, idx: all, ni, nm, mEnd, mWide, mAt }, base) {
  const idx = all.subarray(0, ni), n = ni / 3, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), kind = new Uint8Array(n), order = new Uint32Array(n), spare = new Uint32Array(n);
  let wide = 0, k = n, m = 0, end = 0, own = 0, at = null, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, X0 = Infinity, X1 = -Infinity, Z0 = Infinity, Z1 = -Infinity; // the last eight: how far all of them reach, and all but the wide ones
  for (let i = 0; i < n; i++) {
    const a = idx[i * 3] * 3, b = idx[i * 3 + 1] * 3, c = idx[i * 3 + 2] * 3, ax = pos[a], az = pos[a + 2], bx = pos[b], bz = pos[b + 2], cx = pos[c], cz = pos[c + 2];
    if (i * 3 >= end) {
      while (m < nm && mEnd[m] <= i * 3) m++;
      const w = m < nm ? mWide[m] : 1e3; end = m < nm ? mEnd[m] : Infinity; at = mAt.get(m) || null;
      own = w < 0 ? 0 : 1; if (own) while (own < LAST && w < LIMITS[own - 1]) own++;
    }
    X[i] = (ax + bx + cx) / 3; Y[i] = pos[a + 1]; Z[i] = (az + bz + cz) / 3; kind[i] = own;
    if (at) { const [x, z, s] = at; X[i] = s ? x + (Math.floor((X[i] - x) / s) + 0.5) * s : x; Z[i] = s ? z + (Math.floor((Z[i] - z) / s) + 0.5) * s : z; } // both versions of a thing go into the same cell
    const x = X[i], z = Z[i];
    if (Math.max(ax, bx, cx) - Math.min(ax, bx, cx) > WIDE || Math.max(az, bz, cz) - Math.min(az, bz, cz) > WIDE) { order[wide++] = i; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } else { order[--k] = i; if (x < X0) X0 = x; if (x > X1) X1 = x; if (z < Z0) Z0 = z; if (z > Z1) Z1 = z; }
  }
  order.subarray(wide).reverse(); // as written
  x0 = Math.min(x0, X0); x1 = Math.max(x1, X1); z0 = Math.min(z0, Z0); z1 = Math.max(z1, Z1);
  const leaves = [], todo = [[wide, n, X0, X1, Z0, Z1]];
  if (n <= MAX * 1.4 || Math.max(x1 - x0, z1 - z0) < SMALL * 1.5) { leaves.push([0, n]); todo.pop(); } else if (wide) leaves.push([0, wide]);
  while (todo.length) {
    const [from, to, x0, x1, z0, z1] = todo.pop(), along = x1 - x0 > z1 - z0, size = along ? x1 - x0 : z1 - z0;
    if (to - from <= MAX || size < SMALL) { if (to > from) leaves.push([from, to]); continue; }
    const mid = along ? (x0 + x1) / 2 : (z0 + z1) / 2;
    let a = from, b = 0, a0 = Infinity, a1 = -Infinity, a2 = Infinity, a3 = -Infinity, b0 = Infinity, b1 = -Infinity, b2 = Infinity, b3 = -Infinity; // how far both halves reach
    for (let i = from; i < to; i++) {
      const t = order[i], x = X[t], z = Z[t];
      if ((along ? x : z) < mid) { order[a++] = t; if (x < a0) a0 = x; if (x > a1) a1 = x; if (z < a2) a2 = z; if (z > a3) a3 = z; } else { spare[b++] = t; if (x < b0) b0 = x; if (x > b1) b1 = x; if (z < b2) b2 = z; if (z > b3) b3 = z; }
    }
    order.set(spare.subarray(0, b), a);
    todo.push([a, to, b0, b1, b2, b3], [from, a, a0, a1, a2, a3]);
  }
  const sorted = new Uint32Array(ni);
  return leaves.map(([from, to]) => {
    const count = new Uint32Array(TIERS), tally = new Uint32Array(TIERS * SHELLS), put = new Uint32Array(TIERS * SHELLS), tris = sorted.subarray(from * 3, to * 3);
    { // the outer faces of a cell before its inner ones
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let i = from; i < to; i++) { const t = order[i], x = X[t], y = Y[t], z = Z[t]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      const X0 = (x0 + x1) / 2, Y0 = (y0 + y1) / 2, Z0 = (z0 + z1) / 2, hx = (x1 - x0) / 2, hy = (y1 - y0) / 2, hz = (z1 - z0) / 2;
      for (let i = from; i < to; i++) {
        const t = order[i], q = idx[t * 3], v = q * 3, w = q * 4, a = nor[w], b = nor[w + 1], c = nor[w + 2], out = ((pos[v] - X0) * a + (pos[v + 1] - Y0) * b + (pos[v + 2] - Z0) * c) / (Math.abs(a) * hx + Math.abs(b) * hy + Math.abs(c) * hz + 1e-6);
        const flat = b > 100, y = pos[v + 1], k = flat && y < -0.05 && y > -0.35 && kind[t] === 1 ? UNDER : kind[t], s = flat && y < 0.25 && y > -0.35 ? Math.max(0, Math.min(SHELLS - 1, Math.round(12 - y * 100))) : out > 1 ? 0 : out < -1 ? SHELLS - 1 : Math.min(SHELLS - 1, ((1 - out) * SHELLS / 2) | 0);
        kind[t] = k * SHELLS + s; count[k] += 3; tally[k * SHELLS + s] += 3;
      }
    }
    for (let c = 1; c < TIERS * SHELLS; c++) put[c] = put[c - 1] + tally[c - 1];
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = from; i < to; i++) {
      const o = order[i], t = o * 3, c = kind[o]; let p = put[c]; put[c] = p + 3;
      for (let j = 0; j < 3; j++) { // the last corner first: where the material changes from corner to corner, the first one decides (main.js)
        const q = idx[t + (j + 2) % 3], v = q * 3, x = pos[v], y = pos[v + 1], z = pos[v + 2]; tris[p++] = q + base;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
      }
    }
    const box = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
    return { box, sphere: box.getBoundingSphere(new THREE.Sphere()), tris, n: count, all: tris.length - count[0], at: new Uint32Array(TIERS), last: LAST, far: 0, out: false, on: false };
  });
}

/** Leave out what is narrower than `limit` metres in a cell (whole tiers only; 0: draw everything), and draw the stand-ins of what has one. */
export function thinOut(cell, limit) { let k = LAST; while (k > 1 && LIMITS[k - 2] <= limit) k--; cell.last = k; }
/** The parts of the index that hold a cell with everything on it: [from, to], … */
export const whole = (cell) => Array.from(cell.at.subarray(1), (at, i) => [at, at + cell.n[i + 1]]);

let queue = null; // the ranges the next call is to draw
/** Teach a renderer to draw many ranges of an index in one call (WEBGL_multi_draw): those a `Parted` has made ready take the place of the one three.js asks for. */
export function drawParts(renderer) {
  const gl = renderer.getContext(), one = gl.drawElements; let many = gl.getExtension('WEBGL_multi_draw');
  renderer.domElement.addEventListener('webglcontextrestored', () => { many = gl.getExtension('WEBGL_multi_draw'); });
  gl.drawElements = function (mode, count, type, offset) {
    const q = queue; queue = null;
    if (!q) return one.call(gl, mode, count, type, offset);
    if (many && q.n > 1) return many.multiDrawElementsWEBGL(mode, q.counts, 0, type, q.starts, 0, q.n);
    for (let i = 0; i < q.n; i++) one.call(gl, mode, q.counts[i], type, q.starts[i]);
  };
}

/** A mesh in cells (its vertices are in world coordinates), of which only those are drawn that the camera, or the shadow map, can see. `own`: the cells of one share, drawn on their own. */
export class Parted extends THREE.Mesh {
  static low = false; // the eye is close to the ground: what stands near hides most of the rest

  constructor(geometry, material, cells, own = false) {
    super(geometry, material);
    this.cells = cells; this.own = own; this.matrixAutoUpdate = false;
    this.seen = [0, 1].map(() => ({ n: 0, all: 0, starts: new Int32Array(cells.length * TIERS), counts: new Int32Array(cells.length * TIERS) })); // what the camera sees; what lies in the shadow map that is being drawn
  }

  /** three.js asks this before it draws an object: for the maps of the sun (`casters`, sun.js) just before, for a picture before the maps are drawn. */
  intersectsFrustum(f) {
    const { cells, own } = this, q = this.seen[f.casters ? 1 : 0], { starts, counts } = q, most = own ? 0 : BRIDGE * 3, rings = Parted.low && !f.casters && !this.renderOrder ? 3 : 1; let n = 0, all = 0, from = 0, end = 0, cut = false; // the range being drawn, and whether something lies behind it that must not be drawn
    for (const c of cells) c.on = (own || !c.out) && f.intersectsSphere(c.sphere);
    const add = (at, m) => { if (n && !cut && at >= end && at - end <= most) all += at - end; else { starts[n++] = at * 4; from = at; } end = at + m; counts[n - 1] = end - from; all += m; cut = false; };
    if (this.material.transparent && !own) { // sheets of glass one behind the other: the far ones in any order, those near by from the back to the front
      const near = []; for (const c of cells) if (c.on) { if (c.far < 150) near.push(c); else add(c.at[1], c.all); } else cut ||= c.out;
      for (const c of near.sort((a, b) => b.far - a.far)) { cut = true; add(c.at[1], c.all); }
    } else for (let ring = rings - 1; ring >= 0; ring--) for (let t = 0; t < TIERS; t++) for (const c of cells) {
      const m = c.n[t]; if (!m) continue;
      if (c.on && (t === UNDER || (t ? t <= c.last : c.last < LAST))) { if (rings === 1 || ring === (c.far < 8 ? 2 : c.far < 70 ? 1 : 0)) add(c.at[t], m); }
      else if (c.out || (c.on && (t === 0 || t === LAST))) cut = true; // never both versions of a thing
    }
    q.n = n; q.all = all;
    return n > 0;
  }

  onBeforeRender() { queue = this.seen[0]; this.geometry.setDrawRange(0, queue.all); } // (the range only tells three.js how many triangles there are)
  onAfterRender() { queue = null; }
  onBeforeShadow() { queue = this.seen[1]; this.geometry.setDrawRange(0, queue.all); }
  onAfterShadow() { queue = null; }
}

/** What one feature has in a bundle. To the rest of the program it is like a mesh: it has a material and can be hidden. */
class Share {
  constructor(bundle, name, cells) {
    this.bundle = bundle; this.name = name; this.cells = cells; this.userData = {}; this.mesh = null; this.shown = true; this.stuff = bundle.material; this.castShadow = bundle.cast;
    this.box = cells.reduce((b, c) => b.union(c.box), new THREE.Box3());
  }

  get parent() { return this.bundle.mesh?.parent || null; }
  get visible() { return this.shown; }
  set visible(on) { this.shown = on; this.settle(); }
  get material() { return this.stuff; }
  set material(m) { this.stuff = m; this.settle(); }

  /** With a material of its own it is drawn by a mesh of its own, from the same buffers. */
  settle() {
    const { bundle: b, cells, stuff } = this, own = stuff !== b.material;
    for (const c of cells) c.out = own || !this.shown;
    if (own && !this.mesh) { const mine = new Set(cells); this.mesh = b.dress(new Parted(b.mesh.geometry, stuff, b.mesh.cells.filter((c) => mine.has(c)), true)); this.mesh.name = this.name; b.mesh.parent.add(this.mesh); }
    if (this.mesh) { this.mesh.visible = own && this.shown; this.mesh.material = stuff; }
  }
}

/** Number of a place on Hilbert's curve through a square of 1024 × 1024 fields. */
function hilbert(x, y) {
  let d = 0;
  for (let s = 512; s; s >>= 1) { const u = x & s ? 1 : 0, v = y & s ? 1 : 0; d += s * s * ((3 * u) ^ v); if (!v) { if (u) { x = 1023 - x; y = 1023 - y; } [x, y] = [y, x]; } }
  return d;
}

/** Everything of one material that is drawn at one time. */
export class Bundle {
  constructor(material, { name = '', group = '', cast = true, renderOrder = 0 } = {}) { Object.assign(this, { material, name, group, cast, renderOrder, chunks: [], nv: 0, cells: [], mesh: null }); }

  /** Take over what a writer has written. */
  add(w, name) {
    const base = this.nv, cells = divide(w, base), n = w.nv, cut = (a, k) => a.subarray(0, n * k);
    this.chunks.push({ at: base, position: cut(w.pos, 3), normal: cut(w.nor, 4), uv: cut(w.uv, 2), aSurf: cut(w.surf, 4), ...(w.rooms && { aRoom: cut(w.room, 4), aOpen: cut(w.open, 4) }) });
    this.nv += n; for (const c of cells) this.cells.push(c);
    return new Share(this, name, cells);
  }

  dress(m) { m.castShadow = this.cast; m.receiveShadow = true; m.renderOrder = this.renderOrder; return m; }

  /** All writers are done: one geometry out of their pieces. */
  close() {
    const g = new THREE.BufferGeometry(), { chunks, nv, cells } = this, all = new THREE.Box3(), size = new THREE.Vector3();
    for (const [name, k, norm] of [['position', 3], ['normal', 4, true], ['uv', 2], ['aSurf', 4, true], ['aRoom', 4], ['aOpen', 4]]) {
      if (!chunks[0][name]) continue;
      const a = new chunks[0][name].constructor(nv * k); for (const c of chunks) { a.set(c[name], c.at * k); c[name] = null; }
      g.setAttribute(name, new THREE.BufferAttribute(a, k, !!norm));
    }
    this.chunks = null;
    for (const c of cells) all.union(c.box); all.getSize(size);
    const place = new Map(cells.map((c) => [c, hilbert(...[[c.sphere.center.x, all.min.x, size.x], [c.sphere.center.z, all.min.z, size.z]].map(([v, a, l]) => Math.min(1023, Math.floor(((v - a) / (l || 1)) * 1024))))]));
    cells.sort((a, b) => place.get(a) - place.get(b));
    const index = new Uint32Array(cells.reduce((n, c) => n + c.tris.length, 0)), from = new Uint32Array(cells.length); let at = 0;
    if (this.material.transparent) cells.forEach((c) => { index.set(c.tris, at); for (let t = 0; t < TIERS; t++) { c.at[t] = at; at += c.n[t]; } }); // a cell in one piece
    else for (let t = 0; t < TIERS; t++) cells.forEach((c, i) => { index.set(c.tris.subarray(from[i], from[i] + c.n[t]), at); from[i] += c.n[t]; c.at[t] = at; at += c.n[t]; });
    for (const c of cells) c.tris = null;
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.boundingBox = all; g.boundingSphere = all.getBoundingSphere(new THREE.Sphere());
    this.mesh = this.dress(new Parted(g, this.material, cells)); this.mesh.name = this.name;
    return this.mesh;
  }
}
