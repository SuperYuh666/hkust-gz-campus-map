// Tree shapes. Every kind is built once for a reference size (metres) in three levels of detail and then instanced; the
// crown is made of leaf cards scattered over a handful of puffs, with normals that follow the crown instead of the card.
import * as THREE from 'three';
import { LEAF, leafCell } from '../materials/foliage.js';

class Leafer {
  constructor(seed = 1) { this.p = []; this.n = []; this.u = []; this.a = []; this.i = []; this.seed = seed * 7919 + 13; }
  R() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  r(a, b) { return a + (b - a) * this.R(); }
  dir(minY = -1) { const y = this.r(minY, 1), a = this.r(0, 6.283), s = Math.sqrt(Math.max(0, 1 - y * y)); return new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s); }
  v(p, n, u, v, ao, bark, rnd) { this.p.push(p.x, p.y, p.z); this.n.push(n.x * 127, n.y * 127, n.z * 127, 0); this.u.push(u, v); this.a.push(Math.max(0, Math.min(255, ao * 255)), bark ? 255 : 0, rnd * 255, 0); return this.p.length / 3 - 1; }

  /** Leaf card centred at c, facing `face`; vertex normals point away from `heart`. */
  card(c, face, size, cell, { heart, ao = 1, roll = null, aspect = 1, bend = 0.3, foot = false, tint = null } = {}) {
    const f = face.clone().normalize(), up = Math.abs(f.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    let x = new THREE.Vector3().crossVectors(up, f).normalize(), y = new THREE.Vector3().crossVectors(f, x);
    const t = roll ?? this.r(0, 6.283), cs = Math.cos(t), sn = Math.sin(t), x2 = x.clone().multiplyScalar(cs).addScaledVector(y, sn), y2 = y.clone().multiplyScalar(cs).addScaledVector(x, -sn);
    x = x2; y = y2;
    const [u0, v0, u1, v1] = leafCell(cell), h = size / 2, rnd = tint ?? this.R(), k = [];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const q = c.clone().addScaledVector(x, a * h).addScaledVector(y, (foot ? b + 1 : b) * h * aspect);
      const n = q.clone().sub(heart || c.clone().sub(f)).normalize().lerp(f, bend).normalize();
      k.push(this.v(q, n, a < 0 ? u0 : u1, b < 0 ? v0 : v1, ao, false, rnd));
    }
    this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  }

  /** Round trunk or branch through points with radii. */
  tube(pts, rad, seg = 6, tone = 0.5) {
    const base = this.p.length / 3, n = pts.length, N = new THREE.Vector3();
    let len = 0;
    for (let j = 0; j < n; j++) {
      const d = pts[Math.min(n - 1, j + 1)].clone().sub(pts[Math.max(0, j - 1)]).normalize(), s = Math.abs(d.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const a = new THREE.Vector3().crossVectors(d, s).normalize(), b = new THREE.Vector3().crossVectors(a, d);
      if (j) len += pts[j].distanceTo(pts[j - 1]);
      for (let k = 0; k <= seg; k++) { const t = (k / seg) * 6.283185; N.copy(a).multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t)); this.v(pts[j].clone().addScaledVector(N, rad[j]), N, (k / seg) * 0.8, len * 0.5, 0.75, true, tone); }
    }
    for (let j = 0; j < n - 1; j++) for (let k = 0; k < seg; k++) { const a = base + j * (seg + 1) + k, b = a + seg + 1; this.i.push(a, b, b + 1, a, b + 1, a + 1); }
  }

  /** Palm frond: a curved strip of two leaves folded along the rib. */
  frond(o, az, elev, len, droop, width, segs, tone, ao = 1) {
    const [u0, v0, u1, v1] = leafCell(LEAF.FROND), vm = (v0 + v1) / 2, h = new THREE.Vector3(Math.cos(az), 0, Math.sin(az)), side = new THREE.Vector3(-h.z, 0, h.x), rows = [];
    let p = o.clone(), e = elev;
    for (let j = 0; j <= segs; j++) {
      const f = j / segs, d = h.clone().multiplyScalar(Math.cos(e)).add(new THREE.Vector3(0, Math.sin(e), 0)), up = new THREE.Vector3().crossVectors(side, d).normalize(); if (up.y < 0) up.negate();
      const w = width * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, 0.25 + f * 0.75))), u = u0 + (u1 - u0) * f;
      const L = p.clone().addScaledVector(side, w).addScaledVector(up, -w * 0.42), Q = p.clone().addScaledVector(side, -w).addScaledVector(up, -w * 0.42);
      rows.push([this.v(L, up.clone().addScaledVector(side, 0.5).normalize(), u, v1, ao, false, tone), this.v(p, up, u, vm, ao, false, tone), this.v(Q, up.clone().addScaledVector(side, -0.5).normalize(), u, v0, ao, false, tone)]);
      p = p.clone().addScaledVector(d, len / segs); e -= droop / segs;
    }
    for (let j = 0; j < segs; j++) for (const k of [0, 1]) { const a = rows[j][k], b = rows[j][k + 1], c = rows[j + 1][k + 1], d = rows[j + 1][k]; this.i.push(a, b, c, a, c, d); }
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n), 4, true));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('aLeaf', new THREE.BufferAttribute(new Uint8Array(this.a), 4, true));
    g.setIndex(this.i);
    return g;
  }
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/**
 * Broadleaf tree. `puffs`: [x, y, z, radius, flatness] in metres; `leaf`: atlas cell; near: `n` cards per puff.
 */
function leafy(seed, puffs, { trunk = 2.2, rt = 0.13, cells = [LEAF.BROAD], n = 13, far = 3, size = 1.05, lean = 0.12, branches = true, density = 1 } = {}, lod = 0) {
  const T = new Leafer(seed);
  let hx = 0, hy = 0, hz = 0, hr = 0, top = 0, low = 1e9;
  for (const [x, y, z, r, f = 1] of puffs) { hx += x; hy += y; hz += z; hr = Math.max(hr, Math.hypot(x, z) + r); top = Math.max(top, y + r * f); low = Math.min(low, y - r * f); }
  const H = V(hx / puffs.length, (low * 0.62 + top * 0.38), hz / puffs.length);
  // trunk with a slight lean, forking towards the puffs
  const a = T.r(0, 6.28), fork = V(Math.cos(a) * lean, trunk, Math.sin(a) * lean), seg = lod ? 4 : 7;
  if (lod > 1) T.tube([V(0, -0.2, 0), fork], [rt * 1.3, rt], 3);
  else T.tube([V(0, -0.25, 0), V(0, 0.12, 0), V(fork.x * 0.4, trunk * 0.5, fork.z * 0.4), fork, V(fork.x * 1.2, (trunk + top) * 0.52, fork.z * 1.2)], [rt * 1.35, rt * 1.08, rt * 0.94, rt * 0.8, rt * 0.4], seg);
  if (branches && !lod) for (const [x, y, z, r] of puffs) {
    if (y < trunk) continue;
    const e = V(x * 0.9, y - r * 0.15, z * 0.9), m = fork.clone().lerp(e, 0.5).add(V(x * 0.06, -0.1, z * 0.06));
    T.tube([fork.clone().add(V(0, (y - trunk) * 0.12, 0)), m, e], [rt * 0.5, rt * 0.34, rt * 0.14], 5);
  }
  const span = Math.max(0.5, top - low);
  for (const [x, y, z, r, f = 1] of puffs) {
    const c = V(x, y, z), cards = lod > 1 ? 1 : lod ? far : Math.round(n * density);
    for (let k = 0; k < cards; k++) {
      const d = lod > 1 ? c.clone().sub(H).setY((y - low) * 0.8).normalize() : T.dir(lod ? -0.25 : -0.55), rr = lod > 1 ? 0.12 : lod ? 0.42 : T.r(0.5, 0.96), q = c.clone().add(V(d.x * r * rr, d.y * r * rr * f, d.z * r * rr));
      const face = lod ? d.clone().add(V(0, 0.35, 0)) : d.clone().add(T.dir().multiplyScalar(0.75));
      // light reaches the outside and the top of the crown; the inside and the underside of every puff stay dark
      const out = Math.min(1, Math.hypot(q.x - H.x, (q.y - H.y) * 0.9, q.z - H.z) / hr), ao = Math.min(1, 0.16 + 0.62 * out ** 1.5 + 0.2 * (0.5 + 0.5 * d.y) + 0.22 * ((q.y - low) / span - 0.4));
      T.card(q, face, r * size * (lod > 1 ? 2.5 : lod ? 1.95 : T.r(0.9, 1.3)), cells[k % cells.length], { heart: c.clone().lerp(H, 0.4), ao: lod ? ao * 0.92 : ao, bend: 0.22 });
    }
  }
  return T.geometry();
}

/** Tree with branches in flat storeys (Terminalia). */
function tiered(seed, { h = 7.6, r = 3, tiers = 6, trunk = 1.9, rt = 0.09, n = 15, cell = LEAF.SMALL } = {}, lod = 0) {
  const T = new Leafer(seed);
  if (lod > 1) T.tube([V(0, -0.2, 0), V(0, h * 0.8, 0)], [rt * 1.3, rt * 0.5], 3);
  else T.tube([V(0, -0.2, 0), V(0.03, h * 0.35, 0.02), V(-0.02, h * 0.7, 0), V(0, h, 0)], [rt * 1.3, rt, rt * 0.6, rt * 0.16], lod ? 4 : 6);
  for (let i = 0; i < tiers; i++) {
    const f = i / (tiers - 1), y = trunk + (h - trunk) * (f * 0.96) ** 0.92, R = r * (1 - 0.78 * f ** 1.15) * (i === 0 ? 0.86 : 1), m = lod > 1 ? 2 : lod ? 4 : Math.max(5, Math.round(n * (1 - 0.6 * f))), a0 = T.r(0, 6.28);
    for (let k = 0; k < m; k++) {
      const a = a0 + (k / m) * 6.283 + T.r(-0.2, 0.2), rr = R * (lod ? 0.52 : k % 3 === 0 ? 0.42 : T.r(0.66, 0.86)), q = V(Math.cos(a) * rr, y + 0.1 * R * (rr / R) + T.r(-0.12, 0.12), Math.sin(a) * rr);
      const face = V(Math.cos(a) * 0.3 + T.r(-0.35, 0.35), 1, Math.sin(a) * 0.3 + T.r(-0.35, 0.35));
      T.card(q, face, R * (lod > 1 ? 1.6 : lod ? 1.25 : T.r(0.62, 0.86)), cell, { heart: V(0, y - R * 0.9, 0), ao: 0.42 + 0.4 * (rr / R) + 0.2 * f, bend: 0.4 });
      if (!lod && k % 2 === 0) T.tube([V(0, y - 0.25, 0), q.clone().multiplyScalar(0.8).setY(q.y - 0.05)], [rt * 0.32, rt * 0.1], 4);
    }
  }
  return T.geometry();
}

function palm(seed, { h = 7, rt = 0.17, fronds = 17, len = 3, droop = 1.9, width = 0.52, bulge = 1.25, shaft = 0.9, skirt = false } = {}, lod = 0) {
  const T = new Leafer(seed), n = lod ? Math.round(fronds * 0.6) : fronds;
  T.tube([V(0, -0.2, 0), V(0, h * 0.06, 0), V(0, h * 0.42, 0), V(0, h * 0.86, 0), V(0, h, 0)], [rt * 1.4, rt * 1.05, rt * bulge, rt * 0.82, rt * 0.7], lod ? 5 : 9, skirt ? 0.35 : 0.95);
  const o = V(0, h + shaft * 0.75, 0);
  if (shaft) T.tube([V(0, h - 0.05, 0), V(0, h + shaft, 0)], [rt * 0.74, rt * 0.36], lod ? 4 : 8, 0.2);
  for (let i = 0; i < n; i++) {
    const f = i / n, e = 1.25 - 1.5 * f + T.r(-0.12, 0.12), a = i * 2.39996 + T.r(-0.15, 0.15);
    T.frond(o, a, e, len * T.r(0.86, 1.08) * (1 - 0.12 * f), droop * (0.75 + 0.45 * f), width * (lod ? 1.2 : 1), lod ? 3 : 6, T.r(0.3, 0.7), 0.6 + 0.4 * (1 - f));
  }
  return T.geometry();
}

/** Slender tree that has lost its leaves: one straight stem, thin branches rising all round it, shorter towards the top. */
function bare(seed, { h = 10, r = 2.2, trunk = 1.9, rt = 0.1 } = {}, lod = 0) {
  const T = new Leafer(seed), n = lod > 1 ? 9 : lod ? 20 : 36, seg = lod ? 3 : 4, thin = lod > 1 ? 1.9 : lod ? 1.35 : 1;
  T.tube([V(0, -0.2, 0), V(0.04, h * 0.3, 0.02), V(-0.03, h * 0.65, 0.02), V(0, h, 0)], [rt * 1.4, rt, rt * 0.52, rt * 0.14], lod > 1 ? 3 : lod ? 4 : 7, 0.6);
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n, y = trunk + (h * 0.95 - trunk) * f ** 0.92, a = i * 2.39996 + T.r(-0.3, 0.3), l = r * (1 - 0.74 * f) * T.r(0.78, 1.1), up = l * T.r(0.55, 0.95), c = Math.cos(a), s = Math.sin(a), w = rt * 0.3 * (1 - 0.45 * f) * thin;
    const mid = V(c * l * 0.5, y + up * 0.34, s * l * 0.5), tip = V(c * l, y + up, s * l);
    T.tube([V(0, y, 0), mid, tip], [w, w * 0.62, w * 0.22], seg, 0.62);
    if (!lod) for (const [k, b] of [[0.45, 0.6], [0.7, -0.7]]) { const p = V(0, y, 0).lerp(tip, k).setY(y + up * (k * k * 0.5 + k * 0.5)), q = p.clone().add(V(Math.cos(a + b) * l * 0.34, up * 0.42, Math.sin(a + b) * l * 0.34)); T.tube([p, q], [w * 0.45, w * 0.16], 3, 0.66); }
    if (lod < 2 && i % (lod ? 3 : 2) === 0) T.card(V(0, y, 0).lerp(tip, 0.72), V(c * 0.4, 1, s * 0.4), l * (lod ? 0.6 : 0.42), LEAF.SMALL, { heart: V(0, y, 0), ao: 0.75 });
  }
  return T.geometry();
}

/** Bushes and planters: a few crossed cards standing on the ground. */
function bush(seed, cell, { cards = 3, aspect = 0.8, tilt = 0.25, hang = false, dome = false } = {}) {
  const T = new Leafer(seed), heart = V(0, -0.7, 0);
  for (let k = 0; k < cards; k++) {
    const a = (k / cards) * Math.PI + T.r(-0.2, 0.2), d = V(Math.sin(a), tilt, Math.cos(a));
    if (hang) T.card(V(T.r(-0.2, 0.2), -0.42, 0), V(0, 0.12, 1), 1, cell, { heart: V(0, 0, -1.2), roll: T.r(-0.1, 0.1), ao: 0.9 });
    else T.card(V(0, -0.04, 0), d, 1, cell, { heart, roll: 0, aspect, foot: true, ao: 0.8 });
  }
  if (dome) for (let k = 0; k < 9; k++) { const d = T.dir(0.05); T.card(V(d.x * 0.36, d.y * 0.42 + 0.12, d.z * 0.36), d, 0.72, k % 2 ? LEAF.SMALL : LEAF.BROAD, { heart: V(0, 0, 0), ao: 0.55 + 0.45 * d.y }); }
  return T.geometry();
}

/** The domed bush at arm's length: many small cards, dark ones inside so that nobody looks through it. */
function thick(seed) {
  const T = new Leafer(seed), heart = V(0, -0.15, 0);
  for (let k = 0; k < 7; k++) { const d = T.dir(0.1); T.card(V(d.x * 0.16, 0.06 + d.y * 0.22, d.z * 0.16), d, 0.5, LEAF.BROAD, { heart, ao: 0.16 }); }
  for (let k = 0; k < 58; k++) {
    const d = T.dir(-0.12), r = 0.86 + 0.2 * Math.sin(k * 5.1) + T.r(-0.06, 0.06), q = V(d.x * 0.42 * r, 0.08 + Math.max(0, d.y) * 0.42 * r, d.z * 0.42 * r);
    T.card(q, d.clone().add(T.dir().multiplyScalar(0.6)), T.r(0.26, 0.4), k % 3 ? LEAF.SMALL : LEAF.BROAD, { heart, ao: Math.min(1, 0.3 + 0.62 * Math.max(0, d.y) + 0.25 * (r - 0.8)), bend: 0.25 });
  }
  return T.geometry();
}

/** The same bush from far away: one card on top, three leaning against it. */
function clump(seed) {
  const T = new Leafer(seed), heart = V(0, -0.1, 0);
  T.card(V(0, 0.4, 0), V(0, 1, 0), 1.1, LEAF.BROAD, { heart, ao: 0.95 });
  for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.4, d = V(Math.sin(a), 0.5, Math.cos(a)); T.card(V(d.x * 0.24, 0.24, d.z * 0.24), d, 0.98, k % 2 ? LEAF.BROAD : LEAF.SMALL, { heart, ao: 0.72 }); }
  return T.geometry();
}

const ring = (n, r, y, pr, f, j, ph = 0) => Array.from({ length: n }, (_, i) => { const a = ph + (i / n) * 6.283 + j * Math.sin(i * 7.1), q = r * (1 + 0.16 * Math.sin(i * 3.7 + ph)); return [Math.cos(a) * q, y + 0.3 * Math.sin(i * 5.3 + ph), Math.sin(a) * q, pr * (1 + 0.14 * Math.sin(i * 2.9)), f]; });

/** kinds: ref = [height, crown radius] of the model in metres; crown = [height of the crown's centre, half height] as shares of the height. */
export const KINDS = {
  round: { ref: [7.2, 3.1], crown: [0.66, 0.36], tint: ['#4f6a35', '#6c8743'], make: (l) => leafy(3, [...ring(6, 1.75, 3.7, 1.4, 0.95, 0.25), ...ring(4, 1.1, 5.2, 1.3, 0.95, 0.3, 0.6), [0.1, 6, 0, 1.15, 1]], { cells: [LEAF.BROAD, LEAF.BROAD, LEAF.SMALL], n: 17, trunk: 2.3, rt: 0.15 }, l) },
  dense: { ref: [6.4, 2.6], crown: [0.6, 0.42], tint: ['#435d30', '#5b773b'], make: (l) => leafy(11, [...ring(5, 1.35, 2.7, 1.3, 1, 0.2, 0.3), ...ring(5, 1.25, 4.2, 1.25, 1, 0.25, 0.9), [0, 5.4, 0.1, 1.05, 1]], { cells: [LEAF.BROAD, LEAF.BIG, LEAF.BROAD], n: 19, trunk: 1.7, rt: 0.13 }, l) },
  oval: { ref: [8.4, 2.3], crown: [0.6, 0.4], tint: ['#587339', '#76914a'], make: (l) => leafy(5, [...ring(4, 1.05, 3.4, 1.15, 1.1, 0.2), ...ring(4, 1.15, 5, 1.15, 1.1, 0.3, 0.8), ...ring(3, 0.75, 6.5, 1.05, 1.1, 0.2, 0.3), [0, 7.6, 0, 0.8, 1.1]], { cells: [LEAF.SMALL, LEAF.BROAD], n: 15, trunk: 2.1, rt: 0.12 }, l) },
  open: { ref: [6.6, 2.4], crown: [0.66, 0.32], tint: ['#6c8a42', '#8ea655'], make: (l) => leafy(8, [...ring(5, 1.45, 3.6, 0.85, 0.8, 0.4), ...ring(4, 1, 4.9, 0.8, 0.8, 0.4, 0.5), [0.2, 5.9, 0, 0.7, 0.9]], { cells: [LEAF.SMALL], n: 8, trunk: 2.2, rt: 0.075, size: 1.12 }, l) },
  umbrella: { ref: [7.2, 4.3], crown: [0.76, 0.2], tint: ['#557236', '#728d45'], make: (l) => leafy(17, [...ring(8, 3.1, 5.2, 1.3, 0.55, 0.15), ...ring(5, 1.6, 6, 1.4, 0.5, 0.3, 0.5), [0, 6.3, 0, 1.3, 0.5]], { cells: [LEAF.FEATHER, LEAF.FEATHER, LEAF.SMALL], n: 17, trunk: 2.6, rt: 0.17, lean: 0.25 }, l) },
  tiered: { ref: [7.8, 2.9], crown: [0.58, 0.4], tint: ['#6f8d3f', '#8faa52'], make: (l) => tiered(23, {}, l) },
  cone: { ref: [7.6, 1.9], crown: [0.52, 0.46], tint: ['#3f5a31', '#567039'], make: (l) => leafy(29, [...ring(5, 0.95, 1.9, 1, 0.95, 0.2), ...ring(4, 0.8, 3.4, 0.95, 1, 0.2, 0.7), ...ring(3, 0.5, 4.9, 0.8, 1.1, 0.2, 0.2), [0, 6.3, 0, 0.62, 1.4]], { cells: [LEAF.BROAD, LEAF.SMALL], n: 12, trunk: 0.9, rt: 0.12, branches: false }, l) },
  cypress: { ref: [8.8, 1.75], crown: [0.54, 0.45], tint: ['#48603a', '#73854a'], make: (l) => leafy(73, [...ring(5, 0.95, 1.8, 0.85, 0.75, 0.25), ...ring(5, 0.8, 3.2, 0.8, 0.8, 0.25, 0.6), ...ring(4, 0.6, 4.7, 0.72, 0.9, 0.2, 0.2), ...ring(3, 0.36, 6.2, 0.6, 1.1, 0.2, 0.9), [0, 7.6, 0, 0.42, 1.8]], { cells: [LEAF.FEATHER, LEAF.FEATHER, LEAF.SMALL], n: 11, trunk: 0.9, rt: 0.12, branches: false }, l) },
  bare: { ref: [10, 2.2], crown: [0.55, 0.42], tint: ['#7b8a4e', '#8f9a5a'], make: (l) => bare(61, {}, l) },
  royal: { ref: [9.2, 2.9], crown: [0.84, 0.16], tint: ['#5c6d40', '#73834c'], make: (l) => palm(31, { h: 6.8, len: 3.1, fronds: 16 }, Math.min(l, 1)) },
  date: { ref: [6.2, 3.1], crown: [0.66, 0.3], tint: ['#58684b', '#6d7c5a'], make: (l) => palm(37, { h: 3, rt: 0.27, fronds: 38, len: 3.3, droop: 1.75, width: 0.42, bulge: 1, shaft: 0.25, skirt: true }, Math.min(l, 1)) },
};

export const TUFTS = [
  { make: () => bush(41, LEAF.BUSH, { cards: 3, aspect: 0.8 }), tint: ['#4f6c34', '#7a9346'], size: 1.5 },
  { make: () => bush(43, LEAF.HANG, { cards: 2, hang: true }), tint: ['#4d6b33', '#6f8b42'], size: 1.25 },
  { make: () => bush(47, LEAF.BUSH, { cards: 3, aspect: 0.7, dome: true }), close: () => thick(47), far: () => clump(47), tint: ['#466430', '#6b863f'], size: 2 },
  { make: () => bush(53, LEAF.STRAP, { cards: 3, aspect: 0.95 }), tint: ['#5b7a3c', '#86a052'], size: 1.7 },
  { make: () => bush(59, LEAF.BUSH, { cards: 3, aspect: 0.7, dome: true }), close: () => thick(59), far: () => clump(59), tint: ['#6b2f35', '#8d4440'], size: 2 },
];
