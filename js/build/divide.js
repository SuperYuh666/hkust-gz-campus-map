// Large meshes in pieces, and every piece sorted by how fine its triangles are.
//
// Pieces: a mesh is drawn as a whole as soon as a corner of it is in view, and once more into every shadow map it touches; the ground
// of the campus alone is a third of all triangles. So the area is halved until a piece has few enough of them. The pieces share the
// vertices, each has its own range of the common index and its own bounding sphere.
//
// Order inside a piece: broad triangles first, slivers last. From far away most railings, mullions, kerbs and louvres are a small
// fraction of a pixel wide; a shorter range of the index leaves them out (`thinOut`).
import * as THREE from 'three';

const MAX = 24000; // triangles in a piece
const SMALL = 40; // a piece is not halved below this size (metres)
const WIDE = 70; // longer triangles (fields, long straight roads) go into a piece of their own, or they would blow up the others
const WIDTH = [0.8, 0.45, 0.28, 0.18, 0.12, 0.08, 0.05, 0.03]; // limits of the classes of width, metres

/** Split a finished geometry. Returns geometries whose `userData.upTo[k]` is the length of the index range down to width class k. */
export function divide(g) {
  const idx = g.index.array, pos = g.attributes.position.array, n = idx.length / 3, classes = WIDTH.length + 1;
  const X = new Float32Array(n), Z = new Float32Array(n), kind = new Uint8Array(n), order = new Uint32Array(n), spare = new Uint32Array(n);
  let wide = 0, k = n;
  for (let i = 0; i < n; i++) {
    const a = idx[i * 3] * 3, b = idx[i * 3 + 1] * 3, c = idx[i * 3 + 2] * 3, ax = pos[a], az = pos[a + 2], bx = pos[b], bz = pos[b + 2], cx = pos[c], cz = pos[c + 2];
    X[i] = (ax + bx + cx) / 3; Z[i] = (az + bz + cz) / 3;
    const ux = bx - ax, uy = pos[b + 1] - pos[a + 1], uz = bz - az, vx = cx - ax, vy = pos[c + 1] - pos[a + 1], vz = cz - az, wx = vx - ux, wy = vy - uy, wz = vz - uz;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, long = Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, wx * wx + wy * wy + wz * wz);
    const width = long > 0 ? Math.sqrt((nx * nx + ny * ny + nz * nz) / long) : 0; // height above the longest side
    let q = 0; while (q < WIDTH.length && width < WIDTH[q]) q++;
    kind[i] = q;
    if (Math.max(Math.abs(ux), Math.abs(vx), Math.abs(wx), Math.abs(uz), Math.abs(vz), Math.abs(wz)) > WIDE) order[wide++] = i; else order[--k] = i;
  }
  order.subarray(wide).reverse(); // as written
  const leaves = [], todo = [[wide, n]];
  if (n <= MAX * 1.4 || g.boundingSphere.radius < SMALL * 1.5) { leaves.push([0, n]); todo.pop(); } else if (wide) leaves.push([0, wide]);
  while (todo.length) {
    const [from, to] = todo.pop();
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = from; i < to; i++) { const t = order[i]; if (X[t] < x0) x0 = X[t]; if (X[t] > x1) x1 = X[t]; if (Z[t] < z0) z0 = Z[t]; if (Z[t] > z1) z1 = Z[t]; }
    const along = x1 - x0 > z1 - z0, size = along ? x1 - x0 : z1 - z0;
    if (to - from <= MAX || size < SMALL) { if (to > from) leaves.push([from, to]); continue; }
    const V = along ? X : Z, mid = along ? (x0 + x1) / 2 : (z0 + z1) / 2;
    let a = from, b = 0;
    for (let i = from; i < to; i++) { const t = order[i]; if (V[t] < mid) order[a++] = t; else spare[b++] = t; }
    order.set(spare.subarray(0, b), a);
    todo.push([a, to], [from, a]);
  }
  const out = new idx.constructor(idx.length), shared = new THREE.BufferAttribute(out, 1);
  return leaves.map(([from, to]) => {
    const p = new THREE.BufferGeometry(), box = new THREE.Box3(), lo = box.min, hi = box.max, count = new Uint32Array(classes), at = new Uint32Array(classes);
    for (let i = from; i < to; i++) count[kind[order[i]]]++;
    for (let c = 0, q = from; c < classes; c++) { at[c] = q * 3; q += count[c]; }
    const upTo = Array.from(at, (q, c) => q - from * 3 + count[c] * 3);
    for (let i = from; i < to; i++) {
      const t = order[i] * 3, c = kind[order[i]];
      for (let j = 0; j < 3; j++) {
        const v = (out[at[c]++] = idx[t + j]) * 3, x = pos[v], y = pos[v + 1], z = pos[v + 2];
        if (x < lo.x) lo.x = x; if (x > hi.x) hi.x = x; if (y < lo.y) lo.y = y; if (y > hi.y) hi.y = y; if (z < lo.z) lo.z = z; if (z > hi.z) hi.z = z;
      }
    }
    for (const [name, a] of Object.entries(g.attributes)) p.setAttribute(name, a);
    p.setIndex(shared);
    p.setDrawRange(from * 3, (to - from) * 3);
    p.boundingBox = box;
    p.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    p.userData.upTo = upTo;
    return p;
  });
}

/** Leave out the triangles of a piece that are narrower than `limit` metres (whole classes only; 0: draw everything). */
export function thinOut(g, limit) {
  const { upTo } = g.userData;
  let k = upTo.length - 1;
  while (k > 0 && WIDTH[k - 1] <= limit) k--;
  g.drawRange.count = upTo[k];
}
