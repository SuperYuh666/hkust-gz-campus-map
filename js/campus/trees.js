// Vegetation: the measured trees (position, height and crown width from the capture; the species is chosen to fit those
// proportions), palms at the places where the reference shows them, the measured undergrowth, and all bushes collected
// by the other modules.
//
// Street trees further out come from surroundings.js (C.farTrees) and are illustrative.
//
// Every kind is instanced at up to four levels of detail, chosen by the distance from the camera.
import * as THREE from 'three';
import { LANDSCAPE } from '../data/landscape.js';
import { KINDS, TUFTS, dome } from '../build/tree.js';
import { BAND, FEWEST, PlantTable, foliageMaterial, foliageDepthMaterial } from '../materials/foliage.js';
import { LAYER } from '../build/mesher.js';
import { CASCADES } from '../render/chunks.js';
import { CASTERS } from '../render/sun.js';
import { ellipse, fbm } from '../build/shape.js';
import { grassTone } from './turf.js';
import { pointInRing, distToRing, finder, SpatialGrid } from '../geo-utils.js';
import { GATE_PALMS, PASSAGE_PALMS, COURT_TREES } from '../data/south-plan.js';
import { SPORT_ZONES } from './sports.js';
import { onPavement } from './yards.js';
import { YOUNG } from '../data/east-plan.js';
import { BARE } from '../data/court-plan.js';
import { LANE_TREES } from '../data/sports-plan.js';

const SAPLING = new THREE.Color('#7f8546'), COURT_GREEN = new THREE.Color('#2c4026'), GREY_PALM = new THREE.Color('#787f5c');
const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

// palms seen in the reference views: [x, y, height, kind]
const PALMS = [
  [-24.4, -187, 6.3, 'date'], [-16.6, -203.6, 6.4, 'date'], [-10.6, -210.6, 6.5, 'date'], [5.8, -226.6, 6.2, 'date'], [6.4, -231.6, 6, 'date'], [12.4, -235.8, 6.3, 'date'],
  [8.6, -239.7, 6.2, 'royal'], [13.2, -241.6, 5.6, 'royal'], [27.9, -243.9, 5.7, 'royal'], [-19.1, -220.1, 6, 'royal'],
  [-214.3, -28.4, 7.4, 'date'], [-202.8, -30, 6.8, 'date'], [-168.1, -42, 6.3, 'date'], [-152.5, -45.5, 7.3, 'date'], [-208.4, -29.2, 5.6, 'royal'], [-205, -28.2, 5.9, 'royal'], [-219.4, -36, 5.3, 'royal'], [-214.5, -36.2, 5.2, 'royal'], [-218.6, -31.6, 5.6, 'royal'],
  [-67.3, -34.7, 7.4, 'royal'], [-63.6, -39.8, 6.8, 'royal'], [34, -1.9, 7.6, 'royal'], [30.3, -8.1, 7.2, 'royal'],
];

/** Kind of tree for its proportions; `tone` (0 dark … 7 pale, or -1): light crowns are rather the airy kinds. */
function choose(x, y, h, r, tone = -1) {
  const q = h / r, k = tone < 0 ? hash(x, y) : Math.min(0.999, Math.max(0, 0.62 * hash(x, y) + 0.38 * [0, 0.12, 0.3, 0.5, 0.45, 0.8, 1, 0.9][tone]));
  if (q > 3.3) return k < 0.55 ? 'cone' : 'oval';
  if (q > 2.35) return k < 0.4 ? 'oval' : k < 0.66 ? 'tiered' : k < 0.86 ? 'open' : 'cone';
  if (q > 1.65) return k < 0.3 ? 'round' : k < 0.5 ? 'dense' : k < 0.74 ? 'tiered' : k < 0.88 ? 'oval' : 'open';
  return k < 0.45 ? 'umbrella' : k < 0.8 ? 'round' : 'dense';
}

/** Does this tree stand in the row beside the lane by the gymnasium? */
const row = (x, y) => LANE_TREES[0].some(([ax, ay], i, l) => { if (!i) return false; const [bx, by] = l[i - 1], dx = bx - ax, dy = by - ay, f = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - ax - dx * f, y - ay - dy * f) < LANE_TREES[1]; });

export function buildTrees(C) {
  const list = [], T = LANDSCAPE.trees, taken = [];
  const blocked = (x, y, pad) => C.walkBlockers.query(x, y).some((it) => pointInRing(x, y, it.ring) || distToRing(x, y, it.ring) < (it.top < 0.7 ? 0.2 : pad))
    || C.noTrees.query(x, y).some((it) => { const r = it.ring || null; return r ? pointInRing(x, y, r) : true; });
  const leaves = LANDSCAPE.leaves.map((c) => { const q = {}, k = new THREE.Color(c).getHSL(q) && new THREE.Color(); return k.setHSL(Math.min(0.24, q.h), Math.min(0.5, Math.max(0.17, q.s * 1.25)), q.l * 0.92); }); // sunlit cards come out paler than the crown they make up; the haze over dull ones is not theirs
  const add = (x, y, h, r, kind, z = null, tone = -1, own = null, upper = false) => {
    const k = KINDS[kind], a = hash(y, x), tint = new THREE.Color(k.tint[0]).lerp(new THREE.Color(k.tint[1]), hash(x * 1.7, y * 0.9));
    if (own) tint.lerp(own, 0.65); else if (tone >= 0) tint.lerp(leaves[tone], 0.6);
    else if (hash(x * 0.31, y * 0.57) < 0.02 && kind !== 'royal' && kind !== 'date') tint.lerp(new THREE.Color('#9a6a3a'), 0.4); // turning leaves
    list.push({ x, y, h, r, kind, a: a * Math.PI * 2, tint, z: z ?? (C.groundAt?.(x, y) || 0), deck: z !== null, upper });
    if (!z) C.treeGrid.insertBox(x - 0.6, y - 0.6, x + 0.6, y + 0.6, { x, y, r: 0.22 });
    const [cc, hh] = k.crown;
    C.crowns.push({ x, z: -y, foot: list[list.length - 1].z, y: (z || 0) + h * cc, r: r * 0.92, k: (h * hh) / (r * 0.92), density: kind === 'bare' ? 0.08 : kind === 'open' || kind === 'royal' ? 0.35 : 0.6 });
  };
  [GATE_PALMS, PASSAGE_PALMS].forEach((l, i) => { for (const [x, y] of l) { add(x, y, (i ? 8 : 6.8) + 0.8 * hash(x, y), 3.3, 'date', null, -1, i ? null : GREY_PALM); taken.push([x, y]); } });
  for (const [x, y] of COURT_TREES) { add(x, y, 4.4, 1.82, 'ball', null, -1, COURT_GREEN); taken.push([x, y]); }
  for (const [x, y, h, kind] of PALMS) { add(x, y, h, kind === 'date' ? 3.1 : 2.9, kind); taken.push([x, y]); }
  for (const [x, y, h] of BARE) { add(x, y, h, 1.5 + 0.075 * h, 'bare'); taken.push([x, y]); }
  for (const [x, y, h, r, kind, z, own, upper] of C.deckTrees) { add(x, y, h, r, kind, z, -1, own, !!upper); taken.push([x, y]); }
  const paths = C.paved.filter((p) => p.park), places = new SpatialGrid(8), bareAt = finder(C.bare);
  for (const p of taken) places.insertBox(p[0] - 3, p[1] - 3, p[0] + 3, p[1] + 3, p);
  for (let i = 0; i < T.length; i += 4) {
    let x = T[i] / 10, y = T[i + 1] / 10;
    const h = T[i + 2] / 10, r = Math.max(0.9, T[i + 3] / 10), tone = LANDSCAPE.treeTones.charCodeAt(i / 4) - 97;
    if (blocked(x, y, 0.8) || C.nearRoad?.(x, y, -0.2) || bareAt(x, y).some((q) => pointInRing(x, y, q)) || places.query(x, y).some((p) => Math.hypot(p[0] - x, p[1] - y) < 3)) continue;
    if (pointInRing(x, y, YOUNG)) { if (C.onGrass(x, y)) add(x, y, Math.min(6, Math.max(2.4, h * 0.93)), Math.min(2.1, Math.max(0.9, r)), tone < 2 && h > 5 ? 'round' : 'open', null, tone, tone < 2 && h > 5 ? null : SAPLING); continue; }
    const wet = C.shore(x, y); if (wet !== null && wet < 0.7) continue; // the top of a crown that leans out over the river
    let gap = 1e3; // distance to a path that is seen from above: no crown covers it
    for (const p of paths) if (p.open) { const b = p.b; if (x > b.minX - 5 && x < b.maxX + 5 && y > b.minY - 5 && y < b.maxY + 5) gap = Math.min(gap, pointInRing(x, y, p.ring) ? -1 : distToRing(x, y, p.ring)); }
    if (gap < 0) continue;
    for (const p of paths) if (!p.open && pointInRing(x, y, p.ring) && !p.holes.some((o) => pointInRing(x, y, o))) [x, y] = beside(x, y, [p.ring, ...p.holes]);
    if (row(x, y)) { add(x, y, h, r, h / r > 4.6 ? 'oval' : 'tiered', null, tone < 0 || tone > 7 ? -1 : Math.min(3, tone)); continue; }
    add(x, y, Math.max(2.4, h), Math.max(0.8, Math.min(gap + 0.7, r)), choose(x, y, h, r * 1.3, tone < 0 || tone > 7 ? -1 : tone), null, tone < 0 || tone > 7 ? -1 : tone);
  }
  C.treeCount = list.length; // the measured ones; what follows is illustrative
  for (const [x, y, h, r] of C.farTrees) add(x, y, h, r, choose(x, y, h * 1.15, r));
  C.trees = list;

  // planting squares where a tree stands in paving
  const P = C.part('', 'pits'), M = P.M; P.group = 'ground'; P.cast = false;
  for (const t of list) {
    if (t.deck || !pointInRing(t.x, t.y, C.GEO.campus) || C.onGrass(t.x, t.y)) continue;
    const ring = (r) => ellipse(t.x, t.y, r, r, 0, 12);
    M.use(LAYER.SOIL, '#5d4c3c').cap(ring(0.68), [], 0.05);
    M.use(LAYER.CONCRETE, '#b9b9b5').sweep(ring(0.86), [[0, -0.05], [0, 0.06], [-0.2, 0.06]], { closed: true, smooth: true });
  }

  undergrowth(C, blocked);
  instance(C, list);
}

/** The nearest place beside an outline, a step away from it. */
function beside(x, y, rings, gap = 0.8) {
  let best = 1e9, q = [x, y];
  for (const r of rings) for (let i = 0; i < r.length; i++) {
    const [ax, ay] = r[i], [bx, by] = r[(i + 1) % r.length], dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), px = ax + dx * t, py = ay + dy * t, d = Math.hypot(px - x, py - y);
    if (d < best) { best = d; const l = d || 1; q = [px + ((px - x) / l) * gap, py + ((py - y) / l) * gap]; }
  }
  return q;
}

/** Bushes between the trees, from the measured grid: they gather in clusters, and low ones are left out where the grid only saw tall grass. */
function undergrowth(C, blocked) {
  const zonesAt = finder(SPORT_ZONES), { x0, y0, step, rows } = LANDSCAPE.scrub, free = (x, y) => C.groundAt(x, y) > -0.7 && !C.nearRoad?.(x, y, 0.6) && !onPavement(x, y) && !C.onDeck(x, y) && C.onGrass(x, y) && !zonesAt(x, y).some((z) => pointInRing(x, y, z)) && !blocked(x, y, 0.5);
  const put = (x, y, size, h, kind) => { const t = kind === 4 ? null : grassTone(x, y); C.tufts.push([x, y, C.groundAt(x, y) - 0.08, size, kind, false, h, t && t.clone().multiplyScalar(0.78)]); };
  rows.split('|').forEach((row, j) => {
    let i = 0;
    for (const t of row.match(/\d+|[a-zA-Z]/g) || []) {
      if (t < 'A') { i += +t; continue; }
      const u = hash(i * 1.3, j * 2.1), v = hash(j * 1.7, i * 0.9), w = hash(i * 0.7 + 3, j * 1.1), k = t.toLowerCase().charCodeAt(0) - 97, x = x0 + (i + 0.5 + 0.95 * (u - 0.5)) * step, y = y0 + (j + 0.5 + 0.95 * (v - 0.5)) * step, red = t < 'a', h = (0.68 + 0.23 * k) * (0.8 + 0.4 * v);
      i++;
      const drift = 2.4 * (fbm(x / 8.5, y / 8.5, 2) - 0.5) + 0.5;
      if ((w > 0.3 + 0.12 * k + 0.75 * drift && !red) || !free(x, y)) continue;
      const wide = (0.36 + 0.62 * u * u + 0.05 * k) * (0.8 + 0.5 * Math.max(0, Math.min(1, drift)));
      put(x, y, wide, h, red ? 4 : v < 0.16 ? 3 : 2);
      if (k > 1 && u > 0.55) { const a = w * 40, X = x + Math.cos(a) * wide * 1.5, Y = y + Math.sin(a) * wide * 1.5; if (free(X, Y)) put(X, Y, wide * 0.6, h * 0.62, red ? 4 : 2); } // a smaller one leaning against it
    }
  });
}

const LEVELS = 4; // every twig close to the camera, full crowns near it, a few large leaf cards further away, a handful in the distance

const PLOT = 32; // metres: plants that stand together are looked at together
/** Plants in the order of the plots they stand on, and the plots: { from, to: their numbers; x, y, z, r: a sphere round all of them and their feet; thin: radius of the smallest }. */
function plots(plants) {
  const by = new Map(), out = [], list = [];
  for (const t of plants) { const k = Math.floor(t.b[0] / PLOT) * 4096 + Math.floor(t.b[2] / PLOT); if (!by.has(k)) by.set(k, []); by.get(k).push(t); }
  for (const l of by.values()) {
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], from = list.length; let r = 0, thin = Infinity;
    for (const { b, m } of l) { for (let k = 0; k < 3; k++) { box[k] = Math.min(box[k], b[k], m.elements[12 + k]); box[k + 3] = Math.max(box[k + 3], b[k], m.elements[12 + k]); } r = Math.max(r, b[3]); thin = Math.min(thin, b[3]); }
    list.push(...l); out.push({ from, to: list.length, x: (box[0] + box[3]) / 2, y: (box[1] + box[4]) / 2, z: (box[2] + box[5]) / 2, r: Math.hypot(box[3] - box[0], box[4] - box[1], box[5] - box[2]) / 2 + r, thin });
  }
  return [list, out];
}

/**
 * All plants of one kind. `foot`, `b`: where they stand, and bounding spheres; the meshes (one per level of detail)
 * are given the numbers of the plants the camera can see (materials/foliage.js). Their shadows come from sets of their own, one per shadow map, filled with what
 * stands inside that map and as detailed as its texels can show: they do not change when the camera turns.
 */
class Stand {
  constructor(name, all, levels, { mat, depth, group, bare, table, shade = [0.03, 0.09, 0.32, Infinity], first = 1, sparse = 0 }) {
    const [plants, list] = plots(all); this.n = plants.length; this.plots = list;
    if (levels.length > 1) levels.forEach((g, l) => { const o = g.attributes.aOff.array; for (let i = 3; i < o.length; i += 4) o[i] = first + l; }); // see PASS in materials/foliage.js
    this.foot = new Float32Array(this.n * 3); this.b = new Float32Array(this.n * 4); this.ids = new Float32Array(this.n * 2); // ids: see PLANTS in materials/foliage.js
    this.reach = new Float32Array(this.n).fill(Infinity); this.sparse = sparse; // how far from the eye a plant is still drawn, squared
    const base = table.add(plants), numbers = (a = new Float32Array(this.n * 2)) => new THREE.InstancedBufferAttribute(a, 2).setUsage(THREE.DynamicDrawUsage);
    plants.forEach((t, i) => { this.foot.set(t.m.elements.slice(12, 15), i * 3); this.b.set(t.b, i * 4); this.ids.set([base + i, sparse], i * 2); const k = (i * 0.618034) % 1; if (sparse && k > FEWEST) this.reach[i] = (t.b[3] / (sparse * k)) ** 2; });
    this.meshes = levels.map((g, l) => {
      const im = new THREE.InstancedMesh(planted(g, numbers()), mat, 1); // (its own matrices are not used)
      im.count = 0; im.visible = false; im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; im.matrixAutoUpdate = false; im.name = `${name}:${l}`;
      group.add(im);
      return im;
    });
    this.shade = shade; // coarsest texel, in metres, for which a level of detail is drawn into a shadow map
    this.casters = Array.from({ length: CASCADES }, (_, i) => {
      const a = numbers(), forms = levels.map((g) => planted(g, a)), im = new THREE.InstancedMesh(forms[0], bare, 1);
      im.count = 0; im.userData.forms = forms; im.customDepthMaterial = depth; im.castShadow = true; im.frustumCulled = false; im.matrixAutoUpdate = false; im.visible = false; im.layers.set(CASTERS); im.name = `${name}:shadow${i}`;
      group.add(im);
      return im;
    });
    this.cast = Array(CASCADES).fill(''); // what each set was filled for
  }

  /** All of them as smooth bodies, or back to leaves. */
  smooth(on, make, mat, group) {
    if (on && !this.body) {
      this.body = new THREE.InstancedMesh(planted(make(), new THREE.InstancedBufferAttribute(this.ids, 2)), mat, 1); this.body.count = this.n;
      this.body.receiveShadow = true; this.body.frustumCulled = false; this.body.matrixAutoUpdate = false;
      group.add(this.body);
    }
    if (this.body) this.body.visible = on;
    for (const im of this.meshes) im.visible = !on && im.count > 0;
  }

  /**
   * Tell the mesh for its distance from the eye the number of every plant inside the planes, or two where it is on its way from one to the other before the eye has moved by `step`.
   */
  fill(eye, planes, limits, step) {
    const { foot, b, ids, meshes, reach, sparse } = this, count = meshes.map(() => 0), last = meshes.length - 1, from = limits.map((s) => s * (1 - BAND) - step), to = limits.map((s) => s * (1 + BAND) + step), M = meshes.map((im) => im.geometry.attributes.aPlant.array);
    const seen = []; for (const p of this.plots) {
      let whole = true, gone = false; for (const [A, B, C, D] of planes) { const s = A * p.x + B * p.y + C * p.z + D; if (s < -p.r) { gone = true; break; } if (s < p.r) whole = false; }
      if (!gone) { p.whole = whole; p.way = Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z); seen.push(p); }
    }
    for (const p of seen.sort((a, b) => a.way - b.way)) { // the nearest first: what they hide need not be coloured
      const { way, whole } = p, far = way + p.r, near = way - p.r; let l0 = 0, l1 = last; // the levels that occur among them
      while (l0 < last && near > to[l0]) l0++; while (l1 && far < from[l1 - 1]) l1--;
      if (whole && l0 === l1 && p.thin >= sparse * far) { M[l0].set(ids.subarray(p.from * 2, p.to * 2), count[l0] * 2); count[l0] += p.to - p.from; continue; }
      for (let i = p.from; i < p.to; i++) {
        const dx = foot[i * 3] - eye.x, dy = foot[i * 3 + 1] - eye.y, dz = foot[i * 3 + 2] - eye.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > reach[i]) continue;
        if (!whole) {
          const x = b[i * 4], y = b[i * 4 + 1], z = b[i * 4 + 2], r = -b[i * 4 + 3]; let out = false;
          for (let k = 0; k < 4; k++) { const q = planes[k]; if (q[0] * x + q[1] * y + q[2] * z + q[3] < r) { out = true; break; } }
          if (out) continue;
        }
        if (l0 === l1) { const k = count[l0]++ * 2; M[l0][k] = ids[i * 2]; M[l0][k + 1] = sparse; continue; }
        const d = Math.sqrt(d2);
        for (let l = l0; l <= l1 && !(l && d < from[l - 1]); l++) {
          if (l < last && d > to[l]) continue;
          const k = count[l]++ * 2; M[l][k] = ids[i * 2]; M[l][k + 1] = sparse;
        }
      }
    }
    meshes.forEach((im, l) => { im.count = count[l]; im.visible = count[l] > 0; upload(im.geometry.attributes.aPlant, count[l] * 2); });
  }

  /** Get ready for shadow map `s`: everything inside its square, given in the axes of the light. */
  shadow(s, inv, [cx, cy, half], texel) {
    const { ids, b, casters } = this, im = casters[s], E = inv.elements, key = `${cx},${cy},${half},${E[0]},${E[1]},${E[4]}`;
    casters.forEach((o, i) => { o.visible = i === s && o.count > 0; });
    if (this.cast[s] === key) return;
    this.cast[s] = key;
    const l = this.shade.findIndex((t) => texel <= t), M = im.geometry.attributes.aPlant.array;
    let k = 0;
    if (l >= 0) for (const p of this.plots) {
      const u = Math.max(Math.abs(E[0] * p.x + E[4] * p.y + E[8] * p.z - cx), Math.abs(E[1] * p.x + E[5] * p.y + E[9] * p.z - cy)); if (u > half + p.r) continue;
      if (u < half - p.r) { M.set(ids.subarray(p.from * 2, p.to * 2), k * 2); k += p.to - p.from; continue; }
      for (let i = p.from; i < p.to; i++) {
        const x = b[i * 4], y = b[i * 4 + 1], z = b[i * 4 + 2], r = b[i * 4 + 3] + half;
        if (Math.abs(E[0] * x + E[4] * y + E[8] * z - cx) > r || Math.abs(E[1] * x + E[5] * y + E[9] * z - cy) > r) continue;
        M[k * 2] = ids[i * 2]; k++;
      }
    }
    im.geometry = im.userData.forms[Math.max(0, l)]; im.count = k; im.visible = k > 0;
    upload(im.geometry.attributes.aPlant, k * 2);
  }
}

/** The same shape with the numbers of the plants that have it. */
function planted(g, numbers) { const o = new THREE.BufferGeometry(); o.setIndex(g.index); for (const [k, a] of Object.entries(g.attributes)) o.setAttribute(k, a); return o.setAttribute('aPlant', numbers); }

/** Send the first `n` numbers of an attribute to the graphics memory. */
function upload(a, n) { a.clearUpdateRanges(); if (n) { a.addUpdateRange(0, n); a.needsUpdate = true; } }

const CLOSE = 0.18; // share of the distance `near` up to which every twig is drawn
const SPARSE = 0.0016; // radius over distance: bushes smaller than about three pixels give way one after another
const UP = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion();
/** One plant: foot (map x, y, height), turn, scale across and upwards. */
const plant = (x, y, h, a, sx, sy, tint, r) => ({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, h, -y), turn.setFromAxisAngle(UP, a), new THREE.Vector3(sx, sy, sx)), tint, b: [x, h + r * 0.7, -y, r] });

function instance(C, list) {
  const o = { table: new PlantTable(), mat: foliageMaterial(), depth: foliageDepthMaterial(), bare: new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), group: C.groups.trees }, trees = [], bushes = [];
  /** Plants on storeys that the cutaway view takes away. `visible` of a mesh itself follows the camera. */
  const apart = (st) => { for (const im of [...st.meshes, ...st.casters]) { const g = new THREE.Group(); g.matrixAutoUpdate = false; o.group.add(g); g.add(im); C.cutaway.push(g); } };
  for (const [kind, K] of Object.entries(KINDS)) {
    let levels = null;
    for (const up of [false, true]) {
      const own = list.filter((t) => t.kind === kind && t.upper === up).map((t) => plant(t.x, t.y, t.z, t.a, t.r / K.ref[1], t.h / K.ref[0], t.tint, t.h * 0.75)); if (!own.length) continue;
      const s = new Stand(`tree:${kind}`, own, (levels ||= Array.from({ length: LEVELS }, (_, l) => K.make(l))), o); s.kind = K; trees.push(s); if (up) apart(s);
    }
  }
  const leaf = (c, tone) => (tone ? c.lerp(tone, 0.6) : c); // takes on the tone measured around it
  const sorts = TUFTS.map((K) => ({ size: K.size, from: new THREE.Color(K.tint[0]), to: new THREE.Color(K.tint[1]), own: [[], []] })); // the second list: plants on storeys that the cutaway view takes away
  for (const t of C.tufts) {
    const x = t[0], y = t[1], h = t[2], upper = t[5], high = t[6], { size, from, to, own } = sorts[t[4]];
    if (h < 0 && (C.onDeck?.(x, y) || C.onRoad(x, y))) continue; // nothing grows through the decks of the bridges
    const s = t[3] * size;
    own[upper === true || upper?.cut ? 1 : 0].push(plant(x, y, h, t[8] ?? hash(y, x) * 6.283, s, high ? high / 0.86 : s * (0.8 + 0.4 * hash(x, y)), leaf(from.clone().lerp(to, hash(x * 2.1, y * 1.3)), t[7]), s * 1.2));
  }
  TUFTS.forEach((K, kind) => {
    sorts[kind].own.forEach((q, i) => {
      if (!q.length) return;
      const st = new Stand(`tuft:${kind}`, q, K.far ? [K.close(), K.make(), K.far()] : [K.make()], { ...o, shade: K.far ? [0.04, 0.35] : [0.35], first: 5, sparse: SPARSE });
      bushes.push(st);
      if (i) apart(st);
    });
  });

  o.table.close();

  let last = null;
  const f = new THREE.Vector3(), cam2 = new THREE.PerspectiveCamera(), planes = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  /** For the reflections (relief.js): crowns as smooth bodies. Trees without leaves stay as they are. */
  C.smoothTrees = (on) => { for (const t of trees) if (t.kind !== KINDS.bare) t.smooth(on, () => dome(t.kind), o.mat, C.groups.buildings); }; // they stay when the walls are drawn

  /** The plants that throw shadows into one of the sun's maps (sun.js). */
  C.shadeTrees = (s, inv, box, texel) => { for (const l of [trees, bushes]) for (const t of l) t.shadow(s, inv, box, texel); };

  /** Sort the plants by distance from the camera and leave out those that cannot be seen. */
  C.updateTrees = (cam, { near = 210, mid = 640, force = false } = {}) => {
    const e = cam.position, limits = [near * CLOSE, near, mid], wide = Math.ceil((cam.fov + 1) / 8) * 8, key = near * 1e4 + wide + cam.aspect * 10; // (the angle of a runner's view changes with every frame)
    cam.getWorldDirection(f);
    const step = Math.min(30, Math.max(3, e.y * 0.05)), low = [38, near * 1.6];
    if (!force && last && last.key === key && e.distanceToSquared(last.e) < step * step && f.dot(last.f) > 0.9976) return; // 4 degrees
    last = { e: e.clone(), f: f.clone(), key };
    // four side planes of a slightly wider view
    cam2.fov = Math.min(150, wide + 11); cam2.aspect = Math.tan(Math.min(1.4, Math.atan(Math.tan((wide * Math.PI) / 360) * cam.aspect) + 0.1)) / Math.tan((cam2.fov * Math.PI) / 360);
    cam2.near = 1; cam2.far = 1e4; cam2.updateProjectionMatrix();
    const E = new THREE.Matrix4().multiplyMatrices(cam2.projectionMatrix, cam.matrixWorldInverse).elements;
    [[0, 1], [0, -1], [1, 1], [1, -1]].forEach(([r, sg], i) => {
      const q = [E[3] + sg * E[r], E[7] + sg * E[r + 4], E[11] + sg * E[r + 8], E[15] + sg * E[r + 12]], l = Math.hypot(q[0], q[1], q[2]);
      for (let k = 0; k < 4; k++) planes[i][k] = q[k] / l;
      planes[i][3] += 4 + step;
    });
    o.mat.userData.steps[0].fromArray(limits); o.mat.userData.steps[1].set(...low, 1e9);
    for (const s of trees) s.fill(e, planes, limits, step);
    for (const s of bushes) s.fill(e, planes, low, step);
  };
}
