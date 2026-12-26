// Geometry helpers shared by the campus builders: extruded footprints with facade UVs, flat polygons,
// ribbons, ring utilities, group merging and unit-box matrices laid along polygon edges.
import * as THREE from 'three';
import { ringArea, distToSegment, clipHalfPlane, offsetRing } from '../../../js/geo-utils.js';

// ------------------------------------------------------------------------------------------
// Prism (extruded footprint) with per-storey facade UVs, wall bands and smooth curved walls.
export function prismGeometry({ outer, holes = [], bands, top, topFn, roofGroup, roofTile = 12, smoothDeg = 28, startDist = 0 }) {
  const pos = [], nor = [], uv = [];
  const groupIdx = new Map();
  const add = (g, a, b, c) => { let arr = groupIdx.get(g); if (!arr) groupIdx.set(g, (arr = [])); arr.push(a, b, c); };
  const H = (x, y) => (topFn ? topFn(x, y) : top);
  const cosSmooth = Math.cos((smoothDeg * Math.PI) / 180);
  for (const ring of [outer, ...holes]) {
    const n = ring.length;
    const en = []; // edge normals (2D, outward = right-hand side for CCW outer / CW holes)
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      en.push([dy / l, -dx / l, l]);
    }
    const vn = (i, edge) => { // normal at vertex i for the given adjacent edge
      const e = en[edge], o = en[edge === i ? (i - 1 + n) % n : i];
      const dot = e[0] * o[0] + e[1] * o[1];
      if (dot < cosSmooth) return [e[0], e[1]];
      const x = e[0] + o[0], y = e[1] + o[1], l = Math.hypot(x, y) || 1;
      return [x / l, y / l];
    };
    for (const band of bands) {
      let dist = ring === outer ? startDist : 0; // facade u runs on from startDist (keeps split volumes aligned)
      for (let i = 0; i < n; i++) {
        const a = ring[i], b = ring[(i + 1) % n];
        const len = en[i][2];
        if (len < 1e-4) continue;
        const ha = H(a[0], a[1]), hb = H(b[0], b[1]);
        const za0 = band.z0, zb0 = band.z0;
        const za1 = band.z1 === 'top' ? ha : Math.min(band.z1, ha);
        const zb1 = band.z1 === 'top' ? hb : Math.min(band.z1, hb);
        if (za1 <= za0 + 1e-3 && zb1 <= zb0 + 1e-3) { dist += len; continue; }
        const u0 = dist / band.moduleW, u1 = (dist + len) / band.moduleW;
        const vb = band.vBase ?? band.z0;
        const v = (z) => (z - vb) / band.floorH;
        const na = vn(i, i), nb = vn((i + 1) % n, i);
        const k = pos.length / 3;
        pos.push(a[0], za0, -a[1], b[0], zb0, -b[1], b[0], zb1, -b[1], a[0], za1, -a[1]);
        nor.push(na[0], 0, -na[1], nb[0], 0, -nb[1], nb[0], 0, -nb[1], na[0], 0, -na[1]);
        uv.push(u0, v(za0), u1, v(zb0), u1, v(zb1), u0, v(za1));
        add(band.group, k, k + 1, k + 2);
        add(band.group, k, k + 2, k + 3);
        dist += len;
      }
    }
  }
  if (roofGroup !== undefined) {
    const contour = outer.map((p) => new THREE.Vector2(p[0], p[1]));
    const hv = holes.map((h) => h.map((p) => new THREE.Vector2(p[0], p[1])));
    const faces = THREE.ShapeUtils.triangulateShape(contour, hv);
    const all = [...contour, ...hv.flat()];
    const k = pos.length / 3;
    for (const p of all) { pos.push(p.x, H(p.x, p.y), -p.y); nor.push(0, 1, 0); uv.push(p.x / roofTile, p.y / roofTile); }
    for (const f of faces) add(roofGroup, k + f[0], k + f[1], k + f[2]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const index = [];
  for (const g of [...groupIdx.keys()].sort((a, b) => a - b)) {
    const arr = groupIdx.get(g);
    geo.addGroup(index.length, arr.length, g);
    index.push(...arr);
  }
  geo.setIndex(index);
  return geo;
}

/** Flat polygon (with holes) at height y; returns BufferGeometry facing up. */
export function flatGeometry(outer, holes = [], y = 0, uvScale = 0) {
  const shape = new THREE.Shape(outer.map((p) => new THREE.Vector2(p[0], p[1])));
  for (const h of holes) shape.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], p[1]))));
  const g = new THREE.ShapeGeometry(shape);
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  if (uvScale) {
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * uvScale, -p.getZ(i) * uvScale);
  }
  return g;
}

/** Left and right edges of a strip of the given width along a polyline (mitred joins). */
function ribbonSides(line, width) {
  const n = line.length, hw = width / 2;
  const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const p = line[i];
    const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)];
    let d1x = p[0] - a[0], d1y = p[1] - a[1], d2x = b[0] - p[0], d2y = b[1] - p[1];
    const l1 = Math.hypot(d1x, d1y), l2 = Math.hypot(d2x, d2y);
    if (l1 >= 1e-6) { d1x /= l1; d1y /= l1; }
    if (l2 >= 1e-6) { d2x /= l2; d2y /= l2; }
    // at the ends one direction is missing: use the other one, already of unit length (a raw copy would shrink the
    // mitre below by the segment's length, tapering every ribbon at its start)
    if (l1 < 1e-6) { d1x = d2x; d1y = d2y; }
    if (l2 < 1e-6) { d2x = d1x; d2y = d1y; }
    let nx = -(d1y + d2y), ny = d1x + d2x;
    const nl = Math.hypot(nx, ny);
    if (nl < 1e-6) { nx = -d1y; ny = d1x; } else { nx /= nl; ny /= nl; }
    const cos = nx * -d1y + ny * d1x;
    const m = Math.min(hw / Math.max(cos, 0.35), hw * 2.5);
    L.push([p[0] + nx * m, p[1] + ny * m]);
    R.push([p[0] - nx * m, p[1] - ny * m]);
  }
  return { L, R };
}

/** Closed CCW outline of a strip of the given width along a polyline (mitred joins). */
export function stripRing(line, width) {
  const { L, R } = ribbonSides(line, width);
  return [...R, ...L.reverse()];
}

/** Ribbon along a polyline (mitred joins), flat at height y. */
export function ribbonArrays(line, width, y, out) {
  const n = line.length;
  if (n < 2) return;
  const { L, R } = ribbonSides(line, width);
  let dist = 0;
  const base = out.pos.length / 3;
  for (let i = 0; i < n; i++) {
    if (i > 0) dist += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    out.pos.push(L[i][0], y, -L[i][1], R[i][0], y, -R[i][1]);
    out.uv.push(dist / width, 1, dist / width, 0);
    out.nor.push(0, 1, 0, 0, 1, 0);
  }
  for (let i = 0; i < n - 1; i++) {
    const l0 = base + i * 2, r0 = l0 + 1, l1 = l0 + 2, r1 = l0 + 3;
    out.idx.push(r0, r1, l1, r0, l1, l0);
  }
}

export function arraysToGeometry(a) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(a.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(a.nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(a.uv, 2));
  g.setIndex(a.idx);
  return g;
}

export const newArrays = () => ({ pos: [], nor: [], uv: [], idx: [] });

// ------------------------------------------------------------------------------------------
// Helpers for the academic core (wings, hub, library): rings, bands and instanced boxes.
export const ccwRing = (r) => (ringArea(r) > 0 ? r : r.slice().reverse());
export const cwRing = (r) => (ringArea(r) < 0 ? r : r.slice().reverse());

/** Perimeter distance and edge direction where the line o + t*d crosses a ring at parameter t. */
export function ringHit(ring, ox, oy, dx, dy, t) {
  const px = ox + dx * t, py = oy + dy * t;
  let acc = 0, best = null;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const dd = distToSegment(px, py, a[0], a[1], b[0], b[1]);
    if (!best || dd < best.dd) best = { dd, dist: acc + Math.hypot(px - a[0], py - a[1]), ex: (b[0] - a[0]) / l, ey: (b[1] - a[1]) / l, px, py };
    acc += l;
  }
  return best;
}

/**
 * Part of a CCW ring cut by a half-plane, rotated to start where the original perimeter resumes, with the
 * matching perimeter distance, so facade textures of the part line up with a prism of the whole ring.
 */
export function clippedPart(ring, ox, oy, nx, ny) {
  const part = clipHalfPlane(ring, ox, oy, nx, ny);
  if (part.length < 3) return null;
  const n = ring.length, cum = [0];
  for (let i = 1; i <= n; i++) cum.push(cum[i - 1] + Math.hypot(ring[i % n][0] - ring[i - 1][0], ring[i % n][1] - ring[i - 1][1]));
  const idx = (p) => ring.indexOf(p);
  for (let k = 0; k < part.length; k++) {
    const p = part[k], q = part[(k + 1) % part.length];
    if (idx(p) < 0 && idx(q) >= 0) { // p: clip point, q: original vertex (vertex 0 closes the perimeter)
      const out = part.slice(k).concat(part.slice(0, k));
      return { ring: out, startDist: cum[idx(q) || n] - Math.hypot(q[0] - p[0], q[1] - p[1]) };
    }
  }
  return { ring: part, startDist: 0 };
}

/** Inward offset of a CCW ring by d metres; falls back to the ring itself if the offset degenerates. */
export function insetRing(ring, d) {
  const r = offsetRing(ring, -d);
  const a0 = ringArea(ring), a1 = ringArea(r);
  return a1 * a0 > 0 && Math.abs(a1) > Math.abs(a0) * 0.3 ? r : ring;
}

export function ellipseRing(cx, cy, a, b, rot = 0, n = 48) {
  const out = [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, x = Math.cos(t) * a, y = Math.sin(t) * b;
    out.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return out;
}

/** Rounded rectangle centred at (cx, cy), long axis (ux, uy), CCW. */
export function roundedRectRing(cx, cy, ux, uy, hl, hw, r, seg = 5) {
  const out = [];
  r = Math.min(r, hl, hw);
  const corners = [[hl - r, hw - r, 0], [-hl + r, hw - r, 0.5], [-hl + r, -hw + r, 1], [hl - r, -hw + r, 1.5]];
  for (const [a, b, q] of corners)
    for (let i = 0; i <= seg; i++) {
      const t = (q + (i / seg) * 0.5) * Math.PI, la = a + Math.cos(t) * r, lb = b + Math.sin(t) * r;
      out.push([cx + ux * la - uy * lb, cy + uy * la + ux * lb]);
    }
  return out;
}

/** All triangles of a geometry in one group with the given material index. */
export function asGroup(geo, m) {
  geo.clearGroups();
  geo.addGroup(0, geo.index ? geo.index.count : geo.attributes.position.count, m);
  return geo;
}

export function flipFaces(geo) {
  const idx = geo.index.array;
  for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  const n = geo.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return geo;
}

/** Concatenates geometries (indexed or not) and merges their groups by material index. */
export function mergeByGroup(geos) {
  const pos = [], nor = [], uv = [], byMat = new Map();
  let base = 0;
  for (const g of geos) {
    if (!g) continue;
    const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      uv.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0);
    }
    const count = g.index ? g.index.count : p.count;
    const at = g.index ? (i) => g.index.getX(i) : (i) => i;
    const groups = g.groups.length ? g.groups : [{ start: 0, count, materialIndex: 0 }];
    for (const gr of groups) {
      const m = gr.materialIndex ?? 0;
      let arr = byMat.get(m);
      if (!arr) byMat.set(m, (arr = []));
      const end = Math.min(count, gr.start + gr.count);
      for (let i = gr.start; i < end; i++) arr.push(at(i) + base);
    }
    base += p.count;
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const index = [];
  for (const m of [...byMat.keys()].sort((a, b) => a - b)) {
    const arr = byMat.get(m);
    geo.addGroup(index.length, arr.length, m);
    for (let i = 0; i < arr.length; i++) index.push(arr[i]);
  }
  geo.setIndex(index);
  return geo;
}

/**
 * Horizontal band between an outer and an inner ring (e.g. the hub's white fascia): smooth outer wall,
 * top and bottom faces, and optionally the inner wall above `innerFrom` (a parapet seen from the roof).
 */
export function bandGeometry(outer, inner, z0, z1, { bottom = true, innerFrom = null } = {}) {
  const wall = (ring, a) => prismGeometry({ outer: ring, top: z1, bands: [{ z0: a, z1: 'top', group: 0, moduleW: 4, floorH: 4 }] });
  const parts = [wall(outer, z0), flatGeometry(outer, [inner], z1)];
  if (bottom) parts.push(flipFaces(flatGeometry(outer, [inner], z0)));
  if (innerFrom !== null) parts.push(wall(inner.slice().reverse(), innerFrom));
  return mergeByGroup(parts.map((g) => asGroup(g, 0)));
}

const _bm = new THREE.Matrix4(), _bq = new THREE.Quaternion(), _bs = new THREE.Vector3(), _bp = new THREE.Vector3(), _UP = new THREE.Vector3(0, 1, 0);

/**
 * Matrix of a unit box laid along an edge: from t0 to t1 along the unit direction (dx, dy) starting at
 * (ax, ay), from n0 to n1 along the edge's right-hand (outward) normal, and from z0 to z1 vertically.
 */
export function boxAlong(out, ax, ay, dx, dy, t0, t1, n0, n1, z0, z1) {
  const tm = (t0 + t1) / 2, nm = (n0 + n1) / 2;
  _bq.setFromAxisAngle(_UP, Math.atan2(dy, dx));
  _bm.compose(_bp.set(ax + dx * tm + dy * nm, (z0 + z1) / 2, -(ay + dy * tm - dx * nm)), _bq, _bs.set(t1 - t0, z1 - z0, n1 - n0));
  out.push(_bm.clone());
}

/** Boxes along every edge of a CCW ring (trays, parapets, planters), overlapping at convex corners. */
export function edgeBoxes(ring, out, n0, n1, z0, z1, keep = null) {
  const n = ring.length;
  const ext = (q, r, s) => {
    const ux = r[0] - q[0], uy = r[1] - q[1], vx = s[0] - r[0], vy = s[1] - r[1];
    const l = (Math.hypot(ux, uy) * Math.hypot(vx, vy)) || 1;
    const cross = (ux * vy - uy * vx) / l, dot = (ux * vx + uy * vy) / l;
    return cross <= 0 ? 0 : Math.min(Math.max(n1, 0) * Math.tan(Math.atan2(cross, dot) / 2), Math.max(n1, 0) * 2);
  };
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.3) continue;
    const dx = (b[0] - a[0]) / len, dy = (b[1] - a[1]) / len;
    if (keep && !keep(dx, dy, len)) continue;
    boxAlong(out, a[0], a[1], dx, dy, -ext(ring[(i - 1 + n) % n], a, b), len + ext(a, b, ring[(i + 2) % n]), n0, n1, z0, z1);
  }
}

/** Evenly spaced thin boxes (vertical fins) along the edges of a CCW ring. */
export function finsAlong(ring, out, { spacing, thick, n0, n1, z0, z1, keep = null, margin = 0.9 }) {
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const dx = (b[0] - a[0]) / len, dy = (b[1] - a[1]) / len;
    if (len < margin * 2 + spacing || (keep && !keep(dx, dy, len))) continue;
    const count = Math.floor((len - margin * 2) / spacing) + 1;
    const start = (len - (count - 1) * spacing) / 2;
    for (let k = 0; k < count; k++) {
      const t = start + k * spacing;
      boxAlong(out, a[0], a[1], dx, dy, t - thick / 2, t + thick / 2, n0, n1, z0, z1);
    }
  }
}
