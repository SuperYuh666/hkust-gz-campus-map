// Tree shapes. Every kind is built once for a reference size (metres) in four levels of detail and then instanced; the crown is made
// of leaf cards on the twigs of a branching tree, with normals that follow the crown instead of the card.
import * as THREE from 'three';
import { LEAF, leafCell } from '../materials/foliage.js';

const OFFSET = 2.56; // metres: the longest way from a corner to the middle of its card (materials/foliage.js)
const LEAFY = 0, FRESH = 8, BLOOM = 16, STIFF = 64, RINGS = 160, STUBS = 200, BARK = 255; // what a corner belongs to: soft leaves, those of plants close to the eye, petals, palm leaflets with an upper side and a lower one, the trunks of two palms, bark
const SOLID = [0.564, 0.4623]; // a spot of the atlas that is covered all over

class Leafer {
  constructor(seed = 1, sink = 1) { this.sink = sink * 255; this.p = []; this.n = []; this.u = []; this.a = []; this.o = []; this.i = []; this.seed = seed * 7919 + 13; }
  R() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  r(a, b) { return a + (b - a) * this.R(); }
  dir(minY = -1) { const y = this.r(minY, 1), a = this.r(0, 6.283), s = Math.sqrt(Math.max(0, 1 - y * y)); return new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s); }
  /** One corner. `kind`: LEAFY, STIFF or one of the kinds of bark. `from`: the middle of its card or trunk, from which it keeps its distance however the tree is stretched. */
  v(p, n, u, v, ao, kind, rnd, from = p) {
    this.p.push(p.x, p.y, p.z); this.n.push(n.x * 127, n.y * 127, n.z * 127, 0); this.u.push(u, v); this.a.push(Math.max(0, Math.min(255, ao * 255)), kind, rnd * 255, kind > 127 ? 0 : this.sink);
    for (const k of ['x', 'y', 'z']) this.o.push(Math.max(-127, Math.min(127, Math.round(((p[k] - from[k]) / OFFSET) * 127)))); this.o.push(0);
    return this.p.length / 3 - 1;
  }

  /** Leaf card centred at c, facing `face`; vertex normals point away from `heart`. */
  card(c, face, size, cell, { heart, ao = 1, roll = null, aspect = 1, bend = 0.3, foot = false, tint = null, keep = false, kind = LEAFY } = {}) {
    const f = face.clone().normalize(), up = Math.abs(f.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    let x = new THREE.Vector3().crossVectors(up, f).normalize(), y = new THREE.Vector3().crossVectors(f, x);
    const t = roll ?? this.r(0, 6.283), cs = Math.cos(t), sn = Math.sin(t), x2 = x.clone().multiplyScalar(cs).addScaledVector(y, sn), y2 = y.clone().multiplyScalar(cs).addScaledVector(x, -sn);
    x = x2; y = y2;
    const [u0, v0, u1, v1] = leafCell(cell), h = size / 2, rnd = tint ?? this.R(), k = [];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const q = c.clone().addScaledVector(x, a * h).addScaledVector(y, (foot ? b + 1 : b) * h * aspect);
      const n = q.clone().sub(heart || c.clone().sub(f)).normalize().lerp(f, bend).normalize();
      k.push(this.v(q, n, a < 0 ? u0 : u1, b < 0 ? v0 : v1, ao, kind, rnd, keep ? c : q));
    }
    this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  }

  /** Leafy twig: a card standing on `c`, growing towards `along`, its face as near as possible to `face`. */
  twig(c, along, face, size, cell, { heart, ao = 1, aspect = 1, bend = 0.3, tint = null, kind = LEAFY } = {}) {
    const y = along.clone().normalize(), x = new THREE.Vector3().crossVectors(y, face); if (x.lengthSq() < 1e-4) x.set(y.y, -y.x, 0.1); x.normalize();
    const f = new THREE.Vector3().crossVectors(x, y), [u0, v0, u1, v1] = leafCell(cell), rnd = tint ?? this.R(), m = c.clone().addScaledVector(y, size * aspect * 0.5), k = [];
    for (const [a, b] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) {
      const q = c.clone().addScaledVector(x, a * size).addScaledVector(y, b * size * aspect), n = q.clone().sub(heart).normalize().lerp(f, bend).normalize();
      k.push(this.v(q, n, a < 0 ? u0 : u1, b ? v1 : v0, ao, kind, rnd, m));
    }
    this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  }

  /** Round trunk or branch through points with radii. */
  tube(pts, rad, seg = 6, tone = 0.5, kind = BARK) {
    const base = this.p.length / 3, n = pts.length, N = new THREE.Vector3();
    let len = 0;
    for (let j = 0; j < n; j++) {
      const d = pts[Math.min(n - 1, j + 1)].clone().sub(pts[Math.max(0, j - 1)]).normalize(), s = Math.abs(d.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const a = new THREE.Vector3().crossVectors(d, s).normalize(), b = new THREE.Vector3().crossVectors(a, d);
      if (j) len += pts[j].distanceTo(pts[j - 1]);
      for (let k = 0; k <= seg; k++) { const t = (k / seg) * 6.283185; N.copy(a).multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t)); this.v(pts[j].clone().addScaledVector(N, rad[j]), N, (k / seg) * 0.8, len * 0.5, 0.75, kind, tone, pts[j]); }
    }
    for (let j = 0; j < n - 1; j++) for (let k = 0; k < seg; k++) { const a = base + j * (seg + 1) + k, b = a + seg + 1; this.i.push(a, b, b + 1, a, b + 1, a + 1); }
  }

  /**
   * Palm frond: a rib that bends down towards its end, with leaflets to its left and right. `ranks`: [angle above the plane of the frond, length]
   * of every row of leaflets, for they do not lie in one plane; `hang`: how far their outer half drops; `sway`, `twist`: sideways bend and turn of the rib.
   */
  frond(o, az, elev, len, droop, width, { segs = 6, ranks = [[0.4, 1]], hang = 0, twist = 0, sway = 0, tone = 0.5, ao = 1 } = {}) {
    const [u0, v0, u1, v1] = leafCell(LEAF.FROND), vm = (v0 + v1) / 2, rib = [];
    let p = o.clone(), e = elev, a = az;
    for (let j = 0; j <= segs; j++) {
      const f = j / segs, h = V(Math.cos(a), 0, Math.sin(a)), up = V(0, Math.cos(e), 0).addScaledVector(h, -Math.sin(e)), side = V(-h.z, 0, h.x), c = Math.cos(twist * f), s = Math.sin(twist * f);
      rib.push({ p, u: u0 + (u1 - u0) * f, side: side.clone().multiplyScalar(c).addScaledVector(up, s), up: up.clone().multiplyScalar(c).addScaledVector(side, -s), ao: ao * (0.55 + 0.45 * Math.min(1, 2.2 * f)) });
      p = p.clone().addScaledVector(h, (Math.cos(e) * len) / segs).add(V(0, (Math.sin(e) * len) / segs, 0)); e -= (droop / segs) * (0.5 + f); a += sway / segs;
    }
    ranks.forEach(([lift, l], k) => {
      for (const s of [1, -1]) {
        const v2 = s * (k % 2 ? -1 : 1) > 0 ? v1 : v0, bends = hang ? [lift, lift - hang] : [lift], rows = rib.map(({ p: q, u, side, up, ao: g }) => {
          const out = (t) => side.clone().multiplyScalar(s * Math.cos(t)).addScaledVector(up, Math.sin(t)), face = (t) => up.clone().multiplyScalar(Math.cos(t)).addScaledVector(side, -s * Math.sin(t)), row = [this.v(q, face(lift), u, vm, g, STIFF, tone)];
          let x = q;
          bends.forEach((t, i) => { x = x.clone().addScaledVector(out(t), (width * l) / bends.length); row.push(this.v(x, face(i ? t : (t + bends[bends.length - 1]) / 2), u, vm + ((v2 - vm) * (i + 1)) / bends.length, g, STIFF, tone)); });
          return row;
        });
        for (let j = 0; j < rib.length - 1; j++) for (let i = 0; i < bends.length; i++) { const A = rows[j][i], B = rows[j][i + 1], C = rows[j + 1][i + 1], D = rows[j + 1][i]; this.i.push(A, B, C, A, C, D); }
      }
    });
  }

  /** The outer leaves before the inner ones: what they cover need not be coloured any more. */
  outward() {
    const { i, p } = this, n = i.length / 6, at = new Float32Array(n * 3), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; if (i.length % 6) return;
    for (let q = 0; q < n; q++) for (let k = 0; k < 3; k++) { const v = (at[q * 3 + k] = (p[i[q * 6] * 3 + k] + p[i[q * 6 + 2] * 3 + k]) / 2); lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); }
    const far = (q) => { let d = 0; for (let k = 0; k < 3; k++) d += ((2 * at[q * 3 + k] - lo[k] - hi[k]) / (hi[k] - lo[k] || 1)) ** 2; return d; };
    this.i = Array.from({ length: n }, (_, q) => [far(q), q]).sort((a, b) => b[0] - a[0]).flatMap(([, q]) => i.slice(q * 6, q * 6 + 6));
  }

  geometry() {
    this.outward();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n), 4, true));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('aLeaf', new THREE.BufferAttribute(new Uint8Array(this.a), 4, true));
    g.setAttribute('aOff', new THREE.BufferAttribute(new Int8Array(this.o), 4, true));
    g.setIndex(this.i);
    return g;
  }
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Numbers that fill 0 … 1 evenly, however many are taken: the digits of i in base b, mirrored behind the point. */
const spread = (i, b) => { let f = 1, r = 0; for (let k = i; k > 0; k = Math.floor(k / b)) { f /= b; r += f * (k % b); } return r; };
const CLUMPS = [1, 0.56, 0.24, 0.13], BIGGER = [1, 1.36, 2.1, 2.9]; // for every level of detail: share of the clumps, size of their leaf cards

/**
 * Broadleaf tree: a trunk, limbs, and twigs that each end in a clump of leaves. The clumps fill the outline of the crown evenly, more of them
 * outside than in its heart. That the leaves sit on branches is what lets sky and sunlight through; ez-tree (D. Greenheck, MIT licence)
 * grows its trees like this, step by step, while here the outline comes first because it has been measured.
 * `form(f)`: share of the crown's radius `r` at height f between its foot (0) and the top `h` (1); `n`: clumps at close range; `size` of their cards;
 * `wild`: how far the outline bulges.
 */
function leafy(seed, { h, r, foot, form, n = 110, size = 0.85, disc = LEAF.BROAD, fan = LEAF.TWIG, trunk = 2, rt = 0.12, limbs = 6, lean = 0.12, hollow = 0.6, spread: wide = 0.6, wild = 1 }, lod = 0) {
  const T = new Leafer(seed), high = h - foot, a0 = T.r(0, 6.28), top = V(Math.cos(a0) * lean, h * 0.94, Math.sin(a0) * lean), heart = V(top.x * 0.5, foot + high * 0.32, top.z * 0.5);
  // how many clumps belong to a height: as many as the outline is wide there
  const sum = [0]; for (let i = 1; i <= 32; i++) sum.push(sum[i - 1] + 0.12 + form((i - 0.5) / 32));
  const at = (q) => { let i = 1; while (i < 32 && sum[i] < q * sum[32]) i++; return (i - 1 + (q * sum[32] - sum[i - 1]) / (sum[i] - sum[i - 1])) / 32; };
  const stem = (f) => V(0, trunk, 0).lerp(top, f);
  // the woody parts
  const seg = [7, 5, 4, 3][lod], arms = [];
  if (lod > 1) T.tube([V(0, -0.2, 0), stem(0.5)], [rt * 1.25, rt * 0.7], seg);
  else T.tube([V(0, -0.25, 0), V(0, 0.12, 0), V(top.x * 0.2, trunk * 0.55, top.z * 0.2), stem(0), stem(0.5), stem(1)], [rt * 1.4, rt * 1.05, rt * 0.92, rt * 0.82, rt * 0.45, rt * 0.12], seg);
  for (let j = 0; j < limbs; j++) {
    const f = (j + 0.5) / limbs, a = a0 + j * 2.39996 + T.r(-0.3, 0.3), g = 0.22 + 0.6 * f, q = stem(0.02 + 0.5 * f), R = r * form(g) * 0.66, e = V(Math.cos(a) * R, foot + high * g, Math.sin(a) * R), m = q.clone().lerp(e, 0.5).add(V(0, 0.1 * R * (1 - f), 0));
    if (lod < 2) T.tube([q, m, e], [rt * 0.5, rt * 0.34, rt * 0.14], lod ? 3 : 5);
    arms.push(q.clone().lerp(m, 0.6), m, m.clone().lerp(e, 0.5), e);
  }
  for (let k = 1; k < 5; k++) arms.push(stem(0.35 + 0.15 * k));
  // the clumps
  const count = Math.max(5, Math.round(n * CLUMPS[lod])), s = size * BIGGER[lod], tuck = Math.min(0.45, (0.42 * s) / r);
  for (let i = 0; i < count; i++) {
    const f = at(spread(i + 1, 2)), a = i * 2.39996 + a0 + T.r(-0.2, 0.2), deep = 1 - hollow * spread(i + 1, 3) ** 1.7, bulge = 1 + wild * (0.13 * Math.sin(3 * a + 2.1 * seed + 5 * f) + 0.08 * Math.sin(5 * a - 9 * f + seed));
    const R = r * Math.max(0.12, form(f) * bulge - tuck) * deep, y = foot + high * (0.06 + 0.9 * f - 0.35 * tuck * f) * (1 - (1 - deep) * 0.25 * f), p = V(Math.cos(a) * R + top.x * f, y, Math.sin(a) * R + top.z * f), d = p.clone().sub(heart).normalize();
    // light reaches the outside and the top of the crown
    const ao = Math.min(1, 0.3 + 0.46 * deep ** 1.6 + 0.16 * (0.5 + 0.5 * d.y) + 0.2 * (f - 0.35)), h2 = p.clone().addScaledVector(d, -0.55 * s).lerp(heart, 0.45), o = { heart: h2, ao, bend: 0.25, keep: true };
    if (lod < 1) { let b = arms[0], l = 1e9; for (const q of arms) { const w = q.distanceToSquared(p) + (q.y > p.y ? 2 * (q.y - p.y) ** 2 : 0); if (w < l) { l = w; b = q; } } T.tube([b, b.clone().lerp(p, 0.55).add(V(0, 0.05, 0)), p], [0.022, 0.015, 0.008], 3); }
    T.card(p.clone().addScaledVector(d, 0.1 * s), d.clone().add(T.dir().multiplyScalar(lod > 1 ? 0.35 : wide)).add(V(0, lod > 1 ? 0.3 : 0, 0)), s * (lod > 1 ? T.r(0.94, 1.08) : T.r(0.85, 1.12)), disc, o);
    for (let k = [3, 2, 1, 0][lod]; k > 0; k--) {
      const e = d.clone().add(T.dir().multiplyScalar(0.95)).add(V(0, 0.12, 0)).normalize(), c = p.clone().addScaledVector(e, -0.32 * s);
      T.twig(c, e, V(T.r(-1, 1), 0.7, T.r(-1, 1)), s * T.r(0.9, 1.15), fan, { heart: h2, ao: ao * T.r(0.86, 1), bend: 0.3 });
    }
  }
  return T.geometry();
}

/**
 * Young tree of several stems that open like a vase above a clear trunk, each forking twice, small leaves all along the outer twigs, so that
 * the branches show through (the row before W1, after a film). `fork`: where the stems part.
 */
function vase(seed, { h = 7.2, r = 2.15, fork = 2.4, rt = 0.066, stems = 6 } = {}, lod = 0) {
  const T = new Leafer(seed), heart = V(0, fork + (h - fork) * 0.42, 0), s = [0.62, 0.86, 1.5, 2.3][lod], a0 = T.r(0, 6.28), twigs = [];
  if (lod > 1) T.tube([V(0, -0.2, 0), V(0, fork * 1.3, 0)], [rt * 1.2, rt * 0.7], 3);
  else T.tube([V(0, -0.2, 0), V(0.03, fork * 0.5, 0.02), V(-0.02, fork, 0), V(0.05, fork + 1.3, 0.04)], [rt * 1.3, rt, rt * 0.92, rt * 0.4], [7, 5][lod]);
  /** A branch from p towards q, first upright, then outwards; its shoots leave it left and right by turns. */
  const grow = (p, q, w, order) => {
    const m = p.clone().lerp(q, 0.5).add(V(0, 0.16 * p.distanceTo(q), 0)), on = (t) => p.clone().multiplyScalar((1 - t) ** 2).addScaledVector(m, 2 * t * (1 - t)).addScaledVector(q, t * t);
    if (lod < 2 || !order) T.tube((lod > 1 ? [0, 1] : [0, 0.35, 0.7, 1]).map(on), (lod > 1 ? [w, 0.3 * w] : [w, 0.78 * w, 0.5 * w, 0.16 * w]), lod || order > 1 ? 3 : 5);
    twigs.push([on, p.distanceTo(q), order]);
    if (order > 1 || (order && lod > 1)) return;
    const n = order ? 2 : 3, d = q.clone().sub(p).setY(0).normalize(), side = V(-d.z, 0, d.x);
    for (let k = 0; k < n; k++) {
      const t = (k + 1.1 + T.r(-0.15, 0.15)) / (n + 1), c = on(t), o = (k % 2 ? 1 : -1) * T.r(0.7, 1.15), l = (order ? 0.9 : 1.55) * T.r(0.85, 1.15) * (1 - 0.3 * t), e = c.clone().addScaledVector(d, l * 0.7).addScaledVector(side, l * o * 0.72).add(V(0, l * T.r(0.25, 0.75), 0));
      const R = Math.hypot(e.x, e.z), top = Math.min(1, R / r); if (R > r) { e.x *= r / R; e.z *= r / R; } e.y = Math.min(e.y, h * (1 - 0.2 * top * top)); grow(c, e, w * 0.5, order + 1);
    }
  };
  for (let j = 0; j < stems; j++) { const a = a0 + j * 2.39996 + T.r(-0.2, 0.2), f = (j + 0.5) / stems, R = r * (0.86 - 0.62 * f), y = h * (0.84 + 0.16 * f); grow(V(0.02 * Math.cos(a), fork + 0.16 * j, 0.02 * Math.sin(a)), V(Math.cos(a) * R, y, Math.sin(a) * R), rt * 0.62, 0); }
  // leaves on the outer half of every branch
  for (const [on, l, order] of twigs) {
    if (lod > 1) { if (order || lod < 3) for (const t of order ? [0.75] : [0.62, 0.98]) { const c = on(t), d = c.clone().sub(heart).normalize(); T.card(c, d.clone().add(T.dir().multiplyScalar(0.4)).add(V(0, 0.3, 0)), s * T.r(0.85, 1.1), LEAF.SMALL, { heart, ao: 0.5 + 0.4 * Math.max(0, d.y) + 0.1 * T.R(), bend: 0.3, keep: true, kind: FRESH }); } continue; }
    const n = Math.max(3, Math.round((l * [5.6, 3.1][lod]) / (order ? 1 : 1.6)));
    for (let k = 0; k < n; k++) {
      const t = (order ? 0.25 : 0.45) + (order ? 0.75 : 0.55) * ((k + T.r(0.3, 0.9)) / n), c = on(Math.min(1, t)), d = on(Math.min(1, t + 0.05)).sub(on(t - 0.05)).normalize(), e = d.multiplyScalar(0.7).add(T.dir().multiplyScalar(0.85)).normalize(), q = c.clone().sub(heart), deep = Math.min(1, Math.hypot(q.x / r, q.y / (h - heart.y), q.z / r));
      T.twig(c, e, V(T.r(-0.8, 0.8), 1, T.r(-0.8, 0.8)), s * T.r(0.75, 1.1), k % 4 ? LEAF.TWIG : LEAF.BROAD, { heart, ao: Math.min(1, 0.05 + 0.62 * deep + 0.3 * T.R()), bend: 0.35, kind: FRESH });
    }
  }
  return T.geometry();
}

/** Tree with a straight stem and branches in flat storeys, fine leaves on them (Terminalia). */
function tiered(seed, { h = 7.8, r = 2.9, tiers = 8, foot = 1.7, rt = 0.085 } = {}, lod = 0) {
  const T = new Leafer(seed), step = lod > 2 ? 2 : 1, arms = [5, 5, 3, 2][lod], s = [0.95, 1.2, 1.9, 2.6][lod];
  if (lod > 1) T.tube([V(0, -0.2, 0), V(0, h * 0.86, 0)], [rt * 1.3, rt * 0.4], 3);
  else T.tube([V(0, -0.2, 0), V(0.03, h * 0.35, 0.02), V(-0.02, h * 0.7, 0), V(0, h, 0)], [rt * 1.35, rt, rt * 0.55, rt * 0.14], lod ? 4 : 6);
  for (let i = 0; i < tiers; i += step) {
    const f = i / (tiers - 1), y = foot + (h - 0.35 - foot) * f ** 0.94, R = Math.max(0.55, r * Math.min(1, 0.72 + 0.9 * f) * (1 - f ** 1.7) + 0.4 * f), a0 = i * 1.13 + T.r(-0.2, 0.2), heart = V(0, y - R * 0.9, 0);
    for (let k = 0; k < arms; k++) {
      const a = a0 + (k / arms) * 6.283 + T.r(-0.22, 0.22), l = R * T.r(0.86, 1.06), rise = l * T.r(0.1, 0.24), out = V(Math.cos(a), 0, Math.sin(a)), side = V(-out.z, 0, out.x), on = (t) => out.clone().multiplyScalar(l * t).add(V(0, y + rise * (1.6 * t - 0.6 * t * t), 0));
      if (lod < 1) T.tube([V(0, y - 0.06, 0), on(0.5), on(0.92)], [rt * 0.34, rt * 0.22, rt * 0.08], 3); else if (lod < 2) T.tube([V(0, y - 0.06, 0), on(0.8)], [rt * 0.34, rt * 0.12], 3);
      const light = 0.5 + 0.28 * f, up = () => V(T.r(-0.9, 0.9), 1, T.r(-0.9, 0.9));
      if (lod > 1) { // one card lying on the branch, one standing on it
        T.card(on(0.55), V(out.x * 0.25, 1, out.z * 0.25), Math.min(l * 1.5, s * 1.25), LEAF.SMALL, { heart, ao: light + 0.16, bend: 0.4, keep: true });
        T.card(on(0.62), V(side.x * T.r(-1, 1) + out.x * 0.4, 0.25, side.z * T.r(-1, 1) + out.z * 0.4), Math.min(l * 0.8, s * 0.6), LEAF.SMALL, { heart, ao: light + 0.2, bend: 0.3, keep: true });
        continue;
      }
      const m = Math.max(1, Math.round((l * [1.9, 1.2][lod]) / s));
      for (let q = 0; q < m; q++) for (const w of [1, -1]) { const t = (q + 0.35 + 0.3 * (w > 0)) / m; T.twig(on(t * 0.86), out.clone().multiplyScalar(0.75).addScaledVector(side, w * T.r(0.5, 0.95)).add(V(0, T.r(-0.12, 0.42), 0)), up(), s * T.r(0.8, 1.1) * (1 - 0.3 * t), LEAF.SPRAY, { heart, ao: light + 0.32 * t, bend: 0.4 }); }
      T.twig(on(0.78), out.clone().add(V(0, 0.14, 0)), up(), s * T.r(0.85, 1.1), LEAF.SPRAY, { heart, ao: light + 0.34, bend: 0.4 });
      for (let q = lod; q < 2; q++) T.card(on(T.r(0.35, 0.9)).add(V(0, 0.08, 0)), T.dir(-0.2), s * T.r(0.5, 0.66), LEAF.SMALL, { heart, ao: light + 0.24, bend: 0.4, keep: true });
    }
  }
  return T.geometry();
}

/**
 * Palm. The date palms at the gate and in the gardens have a stout trunk studded with the stubs of old leaves, thickest below the crown, and stiff
 * leaflets that stand up from the rib in two ranks; the others a smooth ringed trunk, a green shaft of leaf sheaths and leaflets that hang.
 */
function palm(seed, { h = 7, rt = 0.17, fronds = 17, len = 3, droop = 1.9, width = 0.5, stubs = false } = {}, lod = 0) {
  const T = new Leafer(seed, 0.35), n = Math.round(fronds * [1, 0.85, 0.6, 0.45][lod]), seg = [12, 8, 5, 4][lod], shaft = stubs ? 0.3 : 0.9, o = V(0, h + shaft * 0.75, 0);
  if (stubs) T.tube([V(0, -0.2, 0), V(0, h * 0.05, 0), V(0, h * 0.45, 0), V(0, h * 0.74, 0), V(0, h * 0.9, 0), V(0, h + 0.12, 0), V(0, h + 0.3, 0)], [rt * 1.35, rt * 1.08, rt, rt * 1.06, rt * 1.34, rt * 1.2, rt * 0.4], seg, 0.45, STUBS);
  else {
    T.tube([V(0, -0.2, 0), V(0, h * 0.06, 0), V(0, h * 0.42, 0), V(0, h * 0.86, 0), V(0, h, 0)], [rt * 1.4, rt * 1.05, rt * 1.2, rt * 0.82, rt * 0.7], seg, 0.8, RINGS);
    const base = T.p.length / 3; // leaf sheaths
    for (const [y, r, g] of [[h - 0.05, 0.76, 0.7], [h + shaft * 0.5, 0.66, 0.85], [h + shaft, 0.34, 0.6]]) for (let k = 0; k <= seg; k++) { const t = (k / seg) * 6.283185, N = V(Math.cos(t), 0, Math.sin(t)); T.v(V(N.x * rt * r, y, N.z * rt * r), N, ...SOLID, g, LEAFY, 0.6, V(0, y, 0)); }
    for (let j = 0; j < 2; j++) for (let k = 0; k < seg; k++) { const a = base + j * (seg + 1) + k, b = a + seg + 1; T.i.push(a, b, b + 1, a, b + 1, a + 1); }
  }
  const ranks = stubs ? [[0.62, 0.92], [0.02, 1]] : [[0.3, 0.95], [-0.42, 1]];
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n, a = i * 2.39996 + T.r(-0.15, 0.15), e = (stubs ? 1.36 - 1.72 * f : 1.25 - 1.45 * f) + T.r(-0.12, 0.12), base = o.clone().add(V(Math.cos(a) * rt * 0.7, -0.35 * f, Math.sin(a) * rt * 0.7));
    T.frond(stubs ? base : o, a, e, len * T.r(0.86, 1.08) * (1 - 0.14 * f), droop * (0.7 + 0.45 * f) * T.r(0.85, 1.15), width * (lod > 1 ? 1.15 : 1), {
      segs: [7, 4, 3, 3][lod], ranks: lod > 1 ? [[stubs ? 0.3 : -0.1, 1]] : ranks, hang: lod ? 0 : stubs ? 0.22 : 0.8, twist: T.r(-0.7, 0.7), sway: T.r(-0.35, 0.35), tone: T.r(0.3, 0.7), ao: 0.66 + 0.34 * (1 - f) });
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

const LOW = 0.3; // how deep the sunlight goes into a bush, against a crown
/** Bushes and planters: a few crossed cards standing on the ground. */
function bush(seed, cell, { cards = 3, aspect = 0.8, tilt = 0.25, hang = false, dome = false, kind = LEAFY } = {}) {
  const T = new Leafer(seed, LOW), heart = V(0, -0.7, 0);
  for (let k = 0; k < cards; k++) {
    const a = (k / cards) * Math.PI + T.r(-0.2, 0.2), d = V(Math.sin(a), tilt, Math.cos(a));
    if (hang) T.card(V(T.r(-0.2, 0.2), -0.42, 0), V(0, 0.12, 1), 1, cell, { heart: V(0, 0, -1.2), roll: T.r(-0.1, 0.1), ao: 0.9 });
    else T.card(V(0, -0.04, 0), d, 1, cell, { heart, roll: 0, aspect, foot: true, ao: 0.8, kind });
  }
  if (dome) for (let k = 0; k < 9; k++) { const d = T.dir(0.05); T.card(V(d.x * 0.36, d.y * 0.42 + 0.12, d.z * 0.36), d, 0.72, k % 2 ? LEAF.SMALL : LEAF.BROAD, { heart: V(0, 0, 0), ao: 0.55 + 0.45 * d.y }); }
  return T.geometry();
}

/** The domed bush at arm's length: many small cards, dark ones inside so that nobody looks through it. */
function thick(seed) {
  const T = new Leafer(seed, LOW), heart = V(0, -0.15, 0);
  for (let k = 0; k < 7; k++) { const d = T.dir(0.1); T.card(V(d.x * 0.16, 0.06 + d.y * 0.22, d.z * 0.16), d, 0.5, LEAF.BROAD, { heart, ao: 0.16 }); }
  for (let k = 0; k < 58; k++) {
    const d = T.dir(-0.12), r = 0.86 + 0.2 * Math.sin(k * 5.1) + T.r(-0.06, 0.06), q = V(d.x * 0.42 * r, 0.08 + Math.max(0, d.y) * 0.42 * r, d.z * 0.42 * r);
    T.card(q, d.clone().add(T.dir().multiplyScalar(0.6)), T.r(0.26, 0.4), k % 3 ? LEAF.SMALL : LEAF.BROAD, { heart, ao: Math.min(1, 0.3 + 0.62 * Math.max(0, d.y) + 0.25 * (r - 0.8)), bend: 0.25 });
  }
  return T.geometry();
}

/** The same bush from far away: one card on top, three leaning against it. */
function clump(seed) {
  const T = new Leafer(seed, LOW), heart = V(0, -0.1, 0);
  T.card(V(0, 0.4, 0), V(0, 1, 0), 1.1, LEAF.BROAD, { heart, ao: 0.95 });
  for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.4, d = V(Math.sin(a), 0.5, Math.cos(a)); T.card(V(d.x * 0.24, 0.24, d.z * 0.24), d, 0.98, k % 2 ? LEAF.BROAD : LEAF.SMALL, { heart, ao: 0.72 }); }
  return T.geometry();
}

/** Bougainvillea that leans over a railing: a loose, broad mass a metre high with its front to +z, leaves of their real size, small sprays of bracts on it. */
function vine(seed, lod = 0, rich = false) {
  const T = new Leafer(seed, LOW), heart = V(0, -0.2, -0.5), n = (rich ? [10, 6, 3] : [13, 8, 4])[lod], big = [1.2, 1.4, 1.8][lod];
  for (let k = 0; k < n; k++) {
    const f = (k + 0.5) / n, x = ((k * 0.618) % 1 - 0.5) * 0.9, y = (f - 0.5) * 0.62 + T.r(-0.08, 0.08), z = 0.16 * Math.cos(y * 2.6) * (k % 3 ? 1 : -0.6) + T.r(-0.04, 0.04);
    T.card(V(x, y, z), V(T.r(-0.7, 0.7), T.r(-0.1, 0.8), k % 3 ? 1 : -0.8), T.r(0.52, 0.72) * big, k % 2 ? LEAF.BROAD : LEAF.TWIG, { heart, ao: k % 3 ? T.r(0.5, 0.7) + 0.3 * f : 0.12, bend: 0.35, kind: FRESH });
  }
  for (let k = 0, m = (rich ? [13, 8, 4] : [6, 4, 2])[lod]; k < m; k++) T.card(V(((k * 0.618 + 0.3) % 1 - 0.5) * 0.8, ((k + 0.5) / m - 0.42) * 0.66, 0.2 + 0.03 * (k % 2)), V(T.r(-0.5, 0.5), T.r(-0.1, 0.6), 1), T.r(0.55, 0.75) * big, LEAF.BRACT, { heart, ao: 0.97, bend: 0.4, kind: BLOOM });
  return T.geometry();
}
/** Its shoots hanging down in front of the wall below, `y` 0 at the edge. */
function trail(seed, flip = 1) {
  const T = new Leafer(seed, LOW), heart = V(0, 0, -1.2);
  T.card(V(0, -0.5, 0), V(0.05 * flip, 0.1, 1), 1, LEAF.TRAIL, { heart, roll: 0, ao: 0.92, kind: FRESH });
  T.card(V(-0.2 * flip, -0.29, 0.05), V(-0.12 * flip, 0.1, 1), 0.6, LEAF.TRAIL, { heart, roll: 0, ao: 0.97, kind: FRESH });
  if (flip < 0) { const [u0, , u1] = leafCell(LEAF.TRAIL); for (let i = 0; i < 16; i += 2) T.u[i] = u0 + u1 - T.u[i]; } // drawn the other way round
  T.card(V(0.12 * flip, 0.02, 0.06), V(0.2, 0.3, 1), 0.44, LEAF.BROAD, { heart, ao: 0.95, kind: FRESH }); T.card(V(-0.2 * flip, -0.06, 0.07), V(-0.2, 0.3, 1), 0.5, LEAF.BRACT, { heart, ao: 0.97, kind: BLOOM });
  return T.geometry();
}

/** Surface of a clipped hedge: twigs of small leaves that lean every way, so that it is closed seen from above and has a rough edge against what lies behind. */
function clipped(seed, lod = 0, cell = LEAF.CLIP, size = 1) {
  const T = new Leafer(seed, LOW), heart = V(0, -0.7, 0), n = [6, 4, 2][lod];
  for (let k = 0; k < n; k++) { const a = k * 2.4 + T.r(-0.3, 0.3), r = 0.1 + 0.13 * (k % 2); T.card(V(Math.cos(a) * r, T.r(-0.02, 0.04), Math.sin(a) * r), V(Math.cos(a), lod > 1 ? 1.1 : 0.62, Math.sin(a)), T.r(0.4, 0.54) * [1, 1.15, 1.6][lod] * size, cell, { heart, ao: k % 3 ? T.r(0.6, 1) : lod > 1 ? 0.35 : T.r(0, 0.2), bend: 0.25, kind: FRESH }); }
  return T.geometry();
}

/** Outlines of crowns: share of the radius at height f. `e`: height of the widest place, `p`, `q`: how full below and above it. */
const egg = (e, p = 0.55, q = 0.55) => (f) => (f < e ? (1 - (1 - f / e) ** 2) ** p : (1 - ((f - e) / (1 - e)) ** 2) ** q);

/** kinds: ref = [height, crown radius] of the model in metres; crown = [height of the crown's centre, half height] as shares of the height. */
export const KINDS = {
  round: { ref: [7.2, 3.1], crown: [0.66, 0.36], tint: ['#4f6a35', '#6c8743'], make: (l) => leafy(3, { h: 7.2, r: 3.1, foot: 2.1, form: egg(0.42), n: 78, size: 0.96, trunk: 2.3, rt: 0.115, limbs: 7 }, l) },
  dense: { ref: [6.4, 2.6], crown: [0.6, 0.42], tint: ['#435d30', '#5b773b'], make: (l) => leafy(11, { h: 6.4, r: 2.6, foot: 1.2, form: egg(0.4, 0.42, 0.5), n: 92, size: 0.88, trunk: 1.7, rt: 0.1, limbs: 7, hollow: 0.5 }, l) },
  ball: { ref: [4.4, 1.8], crown: [0.6, 0.4], tint: ['#334a28', '#486334'], make: (l) => leafy(47, { h: 4.4, r: 1.8, foot: 0.9, form: egg(0.48, 0.5, 0.5), n: 150, size: 0.62, disc: LEAF.SMALL, trunk: 1.15, rt: 0.07, limbs: 6, lean: 0.02, hollow: 0.3, spread: 0.3, wild: 0.25 }, l) }, // clipped
  oval: { ref: [8.4, 2.3], crown: [0.6, 0.4], tint: ['#587339', '#76914a'], make: (l) => leafy(5, { h: 8.4, r: 2.3, foot: 1.7, form: egg(0.38, 0.5, 0.62), n: 78, size: 0.88, disc: LEAF.SMALL, trunk: 2.1, rt: 0.095, limbs: 8 }, l) },
  open: { ref: [6.6, 2.4], crown: [0.66, 0.32], tint: ['#6c8a42', '#8ea655'], make: (l) => leafy(8, { h: 6.6, r: 2.4, foot: 2.1, form: egg(0.36, 0.6, 0.75), n: 54, size: 0.82, disc: LEAF.SMALL, trunk: 2.1, rt: 0.07, limbs: 6, hollow: 0.75, spread: 0.8 }, l) },
  vase: { ref: [7.2, 2.15], crown: [0.66, 0.32], tint: ['#56653a', '#6f7d48'], make: (l) => vase(41, {}, l) }, // several slender stems on a clear trunk
  umbrella: { ref: [7.2, 4.3], crown: [0.76, 0.2], tint: ['#557236', '#728d45'], make: (l) => leafy(17, { h: 7.2, r: 4.3, foot: 4.1, form: egg(0.3, 0.4, 0.6), n: 80, size: 1.0, disc: LEAF.SMALL, fan: LEAF.SPRAY, trunk: 2.6, rt: 0.135, limbs: 8, lean: 0.25, hollow: 0.72 }, l) },
  tiered: { ref: [7.8, 2.9], crown: [0.58, 0.4], tint: ['#6f8d3f', '#8faa52'], make: (l) => tiered(23, {}, l) },
  cone: { ref: [7.6, 1.9], crown: [0.52, 0.46], tint: ['#3f5a31', '#567039'], make: (l) => leafy(29, { h: 7.6, r: 1.9, foot: 0.75, form: (f) => egg(0.2, 0.5)(Math.min(f, 0.2)) * (1 - Math.max(0, f - 0.2) / 0.84) ** 0.8, n: 84, size: 0.78, trunk: 0.9, rt: 0.095, limbs: 8 }, l) },
  bare: { ref: [10, 2.2], crown: [0.55, 0.42], tint: ['#7b8a4e', '#8f9a5a'], make: (l) => bare(61, {}, Math.max(0, l - 1)) },
  royal: { ref: [9.2, 2.9], crown: [0.84, 0.16], tint: ['#5c6d40', '#73834c'], make: (l) => palm(31, { h: 6.8, len: 3.1, fronds: 17 }, l) },
  date: { ref: [6.2, 3.1], crown: [0.66, 0.3], tint: ['#58684b', '#6d7c5a'], make: (l) => palm(37, { h: 3, rt: 0.26, fronds: 44, len: 3.3, droop: 1.5, width: 0.4, stubs: true }, l) },
};

/**
 * A crown as a smooth body, for the map in which windows look up what they mirror (render/relief.js): a crown of single leaves would be a
 * bundle of spikes there. Its leaf colour comes from a spot of the atlas that is covered all over.
 */
export function dome({ ref: [h, r], crown: [mid, half] }, seed = 1) {
  const T = new Leafer(seed), palm = mid > 0.8 ? 0.62 : 0.92, rows = [];
  for (const e of [90, 62, 34, 8, -14]) {
    const c = Math.cos((e * Math.PI) / 180), y = Math.sin((e * Math.PI) / 180), n = e === 90 ? 1 : 10, row = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283185 + e * 0.02, q = e === 90 ? 1 : 1 + 0.12 * Math.sin(3 * a + seed) + T.r(-0.07, 0.07), N = V(c * Math.cos(a), y, c * Math.sin(a));
      row.push(T.v(V(N.x * r * palm * q, h * (mid + half * y), N.z * r * palm * q), N, SOLID[0], SOLID[1], 0.62 + 0.38 * y, LEAFY, T.r(0.3, 0.7)));
    }
    rows.push(row);
  }
  for (let j = 1; j < rows.length; j++) for (let k = 0; k < 10; k++) { const A = rows[j - 1], B = rows[j], n = (k + 1) % 10; if (A.length === 1) T.i.push(A[0], B[n], B[k]); else T.i.push(A[k], A[n], B[n], A[k], B[n], B[k]); }
  return T.geometry();
}

export const TUFTS = [
  { make: () => bush(41, LEAF.BUSH, { cards: 3, aspect: 0.8 }), tint: ['#4f6c34', '#7a9346'], size: 1.5 },
  { make: () => bush(43, LEAF.HANG, { cards: 2, hang: true }), tint: ['#4d6b33', '#6f8b42'], size: 1.25 },
  { make: () => bush(47, LEAF.BUSH, { cards: 3, aspect: 0.7, dome: true }), close: () => thick(47), far: () => clump(47), tint: ['#466430', '#6b863f'], size: 2 },
  { make: () => bush(53, LEAF.STRAP, { cards: 3, aspect: 0.95 }), tint: ['#5b7a3c', '#86a052'], size: 1.7 },
  { make: () => bush(59, LEAF.BUSH, { cards: 3, aspect: 0.7, dome: true }), close: () => thick(59), far: () => clump(59), tint: ['#6b2f35', '#8d4440'], size: 2 },
  { make: () => bush(67, LEAF.STRAP, { cards: 4, aspect: 0.8, tilt: 0.35 }), tint: ['#8ba163', '#b7c38c'], size: 1.6 }, // grass with pale edges, for planters
  { make: () => vine(71, 1), close: () => vine(71), far: () => vine(71, 2), tint: ['#75904c', '#8ca45c'], size: 1.15 }, // bougainvillea; these three take a direction, their front is +z
  { make: () => trail(73), tint: ['#75904c', '#8ca45c'], size: 1 }, { make: () => trail(79, -1), tint: ['#75904c', '#8ca45c'], size: 1 },
  { make: () => clipped(83, 1), close: () => clipped(83), far: () => clipped(83, 2), tint: ['#66704a', '#7f8c55'], size: 1 }, // clipped hedges
  { make: () => vine(71, 1, true), close: () => vine(71, 0, true), far: () => vine(71, 2, true), tint: ['#75904c', '#8ca45c'], size: 1.15 }, // bougainvillea in full flower
  { make: () => clipped(97, 1, LEAF.BROAD, 1.3), close: () => clipped(97, 0, LEAF.BROAD, 1.3), far: () => clipped(97, 2, LEAF.BROAD, 1.2), tint: ['#7d9d38', '#9dbb48'], size: 1 }, // clipped shrubs with broad leaves
  { make: () => bush(101, LEAF.STRIPED, { cards: 4, aspect: 0.85, tilt: 0.4 }), tint: ['#8f9a48', '#b0b254'], size: 1.7 }, // striped ginger
  { make: () => bush(103, LEAF.STRAP, { cards: 3, aspect: 0.95, kind: FRESH }), tint: ['#729848', '#9bbb5e'], size: 1.7 }, // water plants with leaves like swords
  { make: () => bush(107, LEAF.PLUME, { cards: 3, aspect: 0.8, tilt: 0.08 }), tint: ['#8a9150', '#a5a05e'], size: 1.5 }, // tall grass with ears
];
