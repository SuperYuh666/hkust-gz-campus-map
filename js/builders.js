// Builds every 3D object of the campus from GEO (OpenStreetMap-derived geometry) and
// FEATURES (curated metadata). All geometry and materials are generated procedurally.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  ringArea, ringCentroid, pointInRing, pointInPolygon, bbox, distToSegment, tidyRing, offsetRing, obb, convexHull,
  clipHalfPlane, lineRingIntersections, sampleAlong, rng, SpatialGrid,
} from './geo-utils.js';
import { makeFacades, makeCourts, makeNoiseTexture, makeWaterNormal } from './textures.js';

// Vertical layering of flat surfaces (metres) + polygon offset to avoid z-fighting.
const LAYER = { landuse: 0.02, campus: 0.04, green: 0.07, stone: 0.085, water: 0.095, canal: 0.1, paving: 0.11, sport: 0.12, court: 0.135, road: 0.15, path: 0.17, mark: 0.2 };

// ------------------------------------------------------------------------------------------
// Central canal (OSM maps only its northern stub). Its centreline is the stub's axis
// (bearing 29.8 deg, through the mapped stub end at x=162.8, y=324.4), extended south-west
// through the Library and the central hub, as shown in KPF photos / master plan diagrams.
export const CANAL = {
  ux: Math.sin((29.787 * Math.PI) / 180),
  uy: Math.cos((29.787 * Math.PI) / 180),
  stubEnd: [162.8, 324.4], // t = 557.7 along the axis measured from the Red Bird sculpture
  tStub: 557.7,
  point(t, off = 0) {
    const dt = t - this.tStub;
    return [this.stubEnd[0] + this.ux * dt - this.uy * off, this.stubEnd[1] + this.uy * dt + this.ux * off];
  },
  // [tFrom, tTo, halfWidth, rounded]
  segments: [[318, 566, 9, false], [122, 324, 5, false], [84, 130, 13, true]],
};

function rectAlongCanal(t0, t1, hw, rounded) {
  const pts = [];
  if (!rounded) {
    pts.push(CANAL.point(t0, -hw), CANAL.point(t1, -hw), CANAL.point(t1, hw), CANAL.point(t0, hw));
  } else {
    const r = hw, steps = 10;
    for (let i = 0; i <= steps; i++) { const a = -Math.PI / 2 + (Math.PI * i) / steps; pts.push(CANAL.point(t1 - r + Math.cos(a) * r, Math.sin(a) * r)); }
    for (let i = 0; i <= steps; i++) { const a = Math.PI / 2 + (Math.PI * i) / steps; pts.push(CANAL.point(t0 + r + Math.cos(a) * r, Math.sin(a) * r)); }
  }
  return ringArea(pts) > 0 ? pts : pts.reverse();
}

// ------------------------------------------------------------------------------------------
// Prism (extruded footprint) with per-storey facade UVs, wall bands and smooth curved walls.
function prismGeometry({ outer, holes = [], bands, top, topFn, roofGroup, roofTile = 12, smoothDeg = 28 }) {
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
      let dist = 0;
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
function flatGeometry(outer, holes = [], y = 0, uvScale = 0) {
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

/** Ribbon along a polyline (mitred joins), flat at height y. */
function ribbonArrays(line, width, y, out) {
  const n = line.length;
  if (n < 2) return;
  const hw = width / 2;
  const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const p = line[i];
    const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)];
    let d1x = p[0] - a[0], d1y = p[1] - a[1], d2x = b[0] - p[0], d2y = b[1] - p[1];
    const l1 = Math.hypot(d1x, d1y), l2 = Math.hypot(d2x, d2y);
    if (l1 < 1e-6) { d1x = d2x; d1y = d2y; } else { d1x /= l1; d1y /= l1; }
    if (l2 < 1e-6) { d2x = d1x; d2y = d1y; } else { d2x /= l2; d2y /= l2; }
    let nx = -(d1y + d2y), ny = d1x + d2x;
    const nl = Math.hypot(nx, ny);
    if (nl < 1e-6) { nx = -d1y; ny = d1x; } else { nx /= nl; ny /= nl; }
    const cos = nx * -d1y + ny * d1x;
    const m = Math.min(hw / Math.max(cos, 0.35), hw * 2.5);
    L.push([p[0] + nx * m, p[1] + ny * m]);
    R.push([p[0] - nx * m, p[1] - ny * m]);
  }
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

function arraysToGeometry(a) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(a.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(a.nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(a.uv, 2));
  g.setIndex(a.idx);
  return g;
}

const newArrays = () => ({ pos: [], nor: [], uv: [], idx: [] });

function std(opts) { return new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.0, ...opts }); }

function layered(mat, layer) {
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -1;
  mat.polygonOffsetUnits = -2 * layer;
  return mat;
}

function heightFromTags(tags, fallbackLevels, perLevel = 3.1) {
  const lv = parseFloat(tags['building:levels']);
  const h = parseFloat(tags.height);
  if (h && lv) { const r = h / lv; return r >= 2.8 && r <= 4.3 ? h : lv * perLevel + 1.2; }
  if (h) return h;
  if (lv) return lv * perLevel + 1.2;
  return fallbackLevels * perLevel + 1.2;
}

// ------------------------------------------------------------------------------------------
export class CampusBuilder {
  constructor(scene, GEO, FEATURES, CATEGORIES) {
    this.scene = scene;
    this.GEO = GEO;
    this.FEATURES = FEATURES;
    this.CATEGORIES = CATEGORIES;
    this.F = makeFacades();
    this.courts = makeCourts();
    this.pickables = [];
    this.featureObjects = new Map(); // key -> [mesh]
    this.anchors = new Map(); // key -> {x, y, h}
    this.bounds = new Map(); // key -> THREE.Box3 (world)
    this.blockers = new SpatialGrid(40); // building/water/sport polygons that trees must avoid
    this.walkBlockers = new SpatialGrid(40); // building footprints for walk-mode collision
    this.treeClear = []; // extra rings kept free of decorative trees (gates and their approaches)
    this.roadGrid = new SpatialGrid(40);
    this.buildingById = new Map(GEO.buildings.map((b) => [b.id, b]));
    this.groups = {
      ground: new THREE.Group(), buildings: new THREE.Group(), roads: new THREE.Group(), water: new THREE.Group(),
      trees: new THREE.Group(), context: new THREE.Group(), details: new THREE.Group(),
    };
    for (const g of Object.values(this.groups)) scene.add(g);
    this.pvMatrices = [];
    this.boxMatrices = [];
    this._initMaterials();
  }

  _initMaterials() {
    const roofTex = makeNoiseTexture('#cfd2d1', 10, 128, 3);
    const greenTex = makeNoiseTexture('#98bd78', 26, 128, 5);
    const lawnTex = makeNoiseTexture('#c9d9b0', 14, 128, 9);
    this.water = makeWaterNormal();
    this.M = {
      roof: std({ map: roofTex, color: '#ffffff' }),
      greenRoof: std({ map: greenTex, color: '#ffffff' }),
      fin: std({ color: '#f6f7f5', roughness: 0.55 }),
      pv: std({ color: '#26476a', roughness: 0.32, metalness: 0.35 }),
      box: std({ color: '#e4e6e5', roughness: 0.8 }),
      arch: std({ color: '#f2f1ec', roughness: 0.6 }),
      ground: layered(std({ color: '#d8dbcd' }), 0),
      campus: layered(std({ map: lawnTex, color: '#ffffff' }), 2),
      water: layered(new THREE.MeshStandardMaterial({ color: '#5f98c2', roughness: 0.16, metalness: 0.0, normalMap: this.water, normalScale: new THREE.Vector2(0.35, 0.35) }), 5),
      stone: layered(std({ color: '#d9d4c8' }), 4),
      road: layered(std({ color: '#686c70', roughness: 0.95 }), 9),
      roadCampus: layered(std({ color: '#7b7e80', roughness: 0.95 }), 9),
      path: layered(std({ color: '#d9d0bf', roughness: 0.95 }), 10),
      bridge: std({ color: '#9a9da0', roughness: 0.9 }),
      mark: layered(new THREE.MeshBasicMaterial({ color: '#f4f4ee' }), 11),
      concrete: std({ color: '#c9cbc8', roughness: 0.9 }),
      seat: std({ color: '#3f7fa6', roughness: 0.7 }),
      red: std({ color: '#c8322b', roughness: 0.45, metalness: 0.1 }),
      trunk: new THREE.MeshLambertMaterial({ color: '#7a5c43' }),
      crown: new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true }),
    };
    this.M.water.normalMap.repeat.set(1 / 28, 1 / 28);
    const area = (c, layer) => layered(std({ color: c }), layer);
    this.areaMats = {
      farmland: area('#cad8ac', 1), park: area('#bfd6a1', 1), meadow: area('#c8dab0', 1), forest: area('#a9c58f', 1),
      residential: area('#e2ddd1', 1), construction: area('#e0d3b8', 1), school: area('#e2dccd', 1),
      commercial: area('#e5dbcb', 1), retail: area('#e5dbcb', 1), industrial: area('#ddd8cf', 1),
      garden: area('#a9cd88', 3), grass: area('#b2d293', 3), village_green: area('#b2d293', 3),
      recreation_ground: area('#b8d59a', 3), sports_centre: area('#c3d9ae', 3), playground: area('#e3cfa4', 6),
      parking: area('#c4c5c3', 6), pedestrian: area('#e4dccb', 6), kindergarten: area('#ead9b5', 3),
      island: area('#cddcb6', 6),
    };
  }

  // ---------------------------------------------------------------- registry helpers
  register(key, obj, pickable = true) {
    if (!key) return;
    if (!this.featureObjects.has(key)) this.featureObjects.set(key, []);
    this.featureObjects.get(key).push(obj);
    obj.userData.key = key;
    if (pickable) this.pickables.push(obj);
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    if (!this.bounds.has(key)) this.bounds.set(key, box); else this.bounds.get(key).union(box);
  }

  addBlocker(ring, pad, grid = this.blockers, holes = [], meta = null) {
    const b = bbox(ring);
    grid.insertBox(b.minX - pad, b.minY - pad, b.maxX + pad, b.maxY + pad, {
      ring, holes, pad, b, key: meta?.key || null, top: meta?.top ?? 12,
    });
  }

  // ---------------------------------------------------------------- ground & areas
  buildGround() {
    const { GEO } = this;
    const g = new THREE.PlaneGeometry(9000, 9000);
    g.rotateX(-Math.PI / 2);
    const ground = new THREE.Mesh(g, this.M.ground);
    ground.position.set(150, 0, 0);
    ground.receiveShadow = true;
    this.groups.ground.add(ground);
    this.groundMesh = ground;

    const campus = new THREE.Mesh(flatGeometry(GEO.campus, [], LAYER.campus, 1 / 30), this.M.campus);
    campus.receiveShadow = true;
    this.groups.ground.add(campus);

    // campus boundary line
    const pts = GEO.campus.map(([x, y]) => new THREE.Vector3(x, 0.4, -y));
    pts.push(pts[0].clone());
    const bl = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineDashedMaterial({ color: '#b5524a', dashSize: 8, gapSize: 6, transparent: true, opacity: 0.85 }));
    bl.computeLineDistances();
    this.groups.ground.add(bl);

    // land use / green / paving areas, merged per kind
    const byKind = new Map();
    for (const a of GEO.areas) {
      if (['pitch', 'track', 'roof', 'wall'].includes(a.kind)) continue;
      const mat = this.areaMats[a.kind];
      if (!mat) continue;
      const inner = ['garden', 'grass', 'village_green', 'recreation_ground', 'sports_centre', 'playground', 'parking', 'pedestrian', 'kindergarten', 'island'].includes(a.kind);
      const y = a.kind === 'island' ? LAYER.water + 0.03 : inner ? (['parking', 'pedestrian', 'playground'].includes(a.kind) ? LAYER.paving : LAYER.green) : LAYER.landuse;
      if (!byKind.has(a.kind)) byKind.set(a.kind, []);
      byKind.get(a.kind).push(flatGeometry(a.outer, a.holes || [], y));
    }
    for (const [kind, geos] of byKind) {
      const m = new THREE.Mesh(mergeGeometries(geos), this.areaMats[kind]);
      m.receiveShadow = true;
      this.groups.ground.add(m);
    }
  }

  // ---------------------------------------------------------------- water
  buildWater() {
    const { GEO } = this;
    const waterKey = { 1526136013: 'SILONG', 1526136014: 'ZHANTIAN', 65070: 'SHAWAN' };
    for (const w of GEO.water) {
      const mat = this.M.water.clone();
      const mesh = new THREE.Mesh(flatGeometry(w.outer, w.holes || [], LAYER.water, 1), mat);
      mesh.receiveShadow = true;
      this.groups.water.add(mesh);
      this.addBlocker(w.outer, 2.5, this.blockers, w.holes || []);
      const key = waterKey[w.id];
      if (key) this.register(key, mesh);
    }
    // central canal (inferred), with a stone edge
    const canalGeos = [], edgeGeos = [];
    this.canalRings = [];
    for (const [t0, t1, hw, rounded] of CANAL.segments) {
      const ring = rectAlongCanal(t0, t1, hw, rounded);
      this.canalRings.push(ring);
      canalGeos.push(flatGeometry(ring, [], LAYER.canal, 1));
      edgeGeos.push(flatGeometry(rectAlongCanal(t0 - 1.5, t1 + 1.5, hw + 1.8, rounded), [], LAYER.stone));
      this.addBlocker(ring, 2.5);
    }
    const canal = new THREE.Mesh(mergeGeometries(canalGeos), this.M.water.clone());
    canal.receiveShadow = true;
    this.groups.water.add(canal);
    const edge = new THREE.Mesh(mergeGeometries(edgeGeos), this.M.stone);
    edge.receiveShadow = true;
    this.groups.water.add(edge);
    this.register('CANAL', canal);
    this.anchors.set('CANAL', { x: CANAL.point(470)[0], y: CANAL.point(470)[1], h: 4 });
  }

  // ---------------------------------------------------------------- roads & rail
  buildRoads() {
    const width = (r) => {
      const named = { 庆盛大道: 30, 东涌大道: 24, 笃学路: 18, 规划一路: 18, 盛学路: 16, 三沙公路: 14, 广澳高速: 30 };
      if (r.width && parseFloat(r.width)) return parseFloat(r.width);
      if (r.name && named[r.name]) return named[r.name];
      return { motorway: 26, trunk: 22, primary: 20, secondary: 18, tertiary: 15, tertiary_link: 8, motorway_link: 8, residential: 9,
        unclassified: 8, service: r.service === 'parking_aisle' ? 5 : r.inCampus ? 7 : 6.5, construction: 8, track: 4, footway: 2.6,
        path: 2.2, steps: 2.8, cycleway: 2.5, pedestrian: 5, living_street: 6 }[r.hw] ?? 5;
    };
    const A = { road: newArrays(), roadCampus: newArrays(), path: newArrays(), bridge: newArrays() };
    const dashes = [];
    for (const r of this.GEO.roads) {
      const w = width(r);
      const isPath = ['footway', 'path', 'steps', 'cycleway', 'pedestrian', 'track'].includes(r.hw);
      const bridge = r.bridge === 'yes';
      const bucket = bridge ? 'bridge' : isPath ? 'path' : r.inCampus ? 'roadCampus' : 'road';
      // city carriageways sit 1 cm above campus roads so junction overlaps don't z-fight (both stay below paths)
      const y = bridge ? 0.55 : isPath ? LAYER.path : bucket === 'road' ? LAYER.road + 0.01 : LAYER.road;
      ribbonArrays(r.line, w, y, A[bucket]);
      for (let i = 1; i < r.line.length; i++) {
        const [ax, ay] = r.line[i - 1], [bx, by] = r.line[i];
        this.roadGrid.insertBox(Math.min(ax, bx) - w, Math.min(ay, by) - w, Math.max(ax, bx) + w, Math.max(ay, by) + w, { ax, ay, bx, by, hw: w / 2 });
      }
      if (w >= 14 && !bridge) for (const s of sampleAlong(r.line, 10, 4)) dashes.push(s);
    }
    for (const [k, a] of Object.entries(A)) {
      if (!a.pos.length) continue;
      const m = new THREE.Mesh(arraysToGeometry(a), this.M[k]);
      m.receiveShadow = true;
      if (k === 'bridge') m.castShadow = true;
      this.groups.roads.add(m);
    }
    // dashed centre lines
    const dg = new THREE.PlaneGeometry(1, 1); dg.rotateX(-Math.PI / 2);
    const dm = new THREE.InstancedMesh(dg, this.M.mark, dashes.length);
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(3.2, 1, 0.22), up = new THREE.Vector3(0, 1, 0);
    dashes.forEach((d, i) => {
      q.setFromAxisAngle(up, Math.atan2(d.dy, d.dx));
      mtx.compose(new THREE.Vector3(d.x, LAYER.mark, -d.y), q, s);
      dm.setMatrixAt(i, mtx);
    });
    this.groups.roads.add(dm);
  }

  buildMetro() {
    const rail = this.GEO.rail;
    const deck = newArrays(), side = [];
    const piers = [];
    for (const r of rail) {
      if (r.kind !== 'subway' || r.bridge !== 'yes') continue;
      const y = 12.5;
      ribbonArrays(r.line, 9, y, deck);
      // deck fascia: a thin vertical strip on both sides
      for (let i = 1; i < r.line.length; i++) {
        const [ax, ay] = r.line[i - 1], [bx, by] = r.line[i];
        const len = Math.hypot(bx - ax, by - ay);
        if (len < 0.5) continue;
        const box = new THREE.BoxGeometry(len, 1.6, 9.2);
        box.rotateY(Math.atan2(by - ay, bx - ax));
        box.translate((ax + bx) / 2, y - 0.8, -(ay + by) / 2);
        side.push(box);
      }
      for (const p of sampleAlong(r.line, 34, 10)) piers.push(p);
    }
    const group = new THREE.Group();
    if (deck.pos.length) {
      const top = new THREE.Mesh(arraysToGeometry(deck), this.M.concrete);
      top.castShadow = top.receiveShadow = true;
      group.add(top);
      const fascia = new THREE.Mesh(mergeGeometries(side), this.M.concrete);
      fascia.castShadow = true;
      group.add(fascia);
      const pg = new THREE.BoxGeometry(2.4, 11.7, 2.4); pg.translate(0, 11.7 / 2, 0);
      const pm = new THREE.InstancedMesh(pg, this.M.concrete, piers.length);
      piers.forEach((p, i) => pm.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, 0, -p.y)));
      pm.castShadow = true;
      group.add(pm);
    }
    this.groups.context.add(group);

    // Dongchong station: canopy over the two platforms (OSM platform outlines).
    const plats = rail.filter((r) => r.kind === 'platform').flatMap((r) => r.line);
    if (plats.length >= 4) {
      const o = obb(plats);
      const L = o.hl * 2 + 16, W = Math.max(o.hw * 2 + 14, 24);
      const st = new THREE.Group();
      const hall = new THREE.Mesh(new THREE.BoxGeometry(L * 0.55, 7, W * 0.9), std({ color: '#e9ecee', roughness: 0.6 }));
      hall.position.y = 3.5;
      const platform = new THREE.Mesh(new THREE.BoxGeometry(L, 1.2, W), this.M.concrete);
      platform.position.y = 12.3;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(L + 6, 1.0, W + 4), std({ color: '#f1f2f0', roughness: 0.5 }));
      roof.position.y = 20.5;
      const glass = new THREE.Mesh(new THREE.BoxGeometry(L, 7, W), std({ color: '#8fb0c2', roughness: 0.2, transparent: true, opacity: 0.45 }));
      glass.position.y = 16.5;
      st.add(hall, platform, roof, glass);
      for (const sx of [-1, 1]) for (let i = 0; i <= 4; i++) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(1.2, 12, 1.2), this.M.concrete);
        col.position.set(-L / 2 + (L * i) / 4, 6, sx * (W / 2 - 1));
        st.add(col);
      }
      st.position.set(o.cx, 0, -o.cy);
      st.rotation.y = o.angle;
      st.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.material = m.material.clone(); } });
      this.groups.context.add(st);
      st.updateMatrixWorld(true);
      st.children.forEach((c) => this.register('METRO', c));
      this.anchors.set('METRO', { x: o.cx, y: o.cy, h: 24 });
    }
  }

  // ---------------------------------------------------------------- buildings
  facadeMat(key) { return std({ map: this.F[key].map, color: '#ffffff', roughness: key === 'glass' || key === 'lab' ? 0.45 : 0.8 }); }

  band(key, z0, z1, group, vBase) { const f = this.F[key]; return { z0, z1, group, moduleW: f.moduleW, floorH: f.floorH, vBase }; }

  addMesh(geo, mats, key, parent = this.groups.buildings) {
    const mesh = new THREE.Mesh(geo, mats);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (key) this.register(key, mesh);
    return mesh;
  }

  buildBuildings() {
    const featByOsm = new Map();
    for (const f of this.FEATURES) for (const id of f.osm || []) featByOsm.set(id, f);
    for (const b of this.GEO.buildings) {
      const f = featByOsm.get(b.id);
      const outer = tidyRing(b.outer, 0.3);
      const holes = (b.holes || []).map((h) => tidyRing(h, 0.3));
      this.addBlocker(outer, 2.5, this.blockers, holes);
      const type = f?.type || 'small';
      const key = f?.key;
      let top = f?.height ?? heightFromTags(b.tags, 2);
      if (type === 'dorm' || type === 'faculty') top = heightFromTags(b.tags, f?.levels ?? 6);
      if (key && f.levels && (type === 'dorm' || type === 'faculty') && !b.tags['building:levels']) top = f.levels * 3.1 + 1.2;
      this.addBlocker(outer, 0, this.walkBlockers, holes, { key, top });
      switch (type) {
        case 'wing': this.buildWing(outer, top, key); break;
        case 'library': this.buildLibrary(outer, top, key); break;
        case 'podium': this.addMesh(prismGeometry({ outer, holes, top, bands: [this.band('podium', 0, 'top', 0)], roofGroup: 1 }),
          [this.facadeMat('podium'), this.M.greenRoof.clone()], key); break;
        case 'link': this.addMesh(prismGeometry({ outer, top, bands: [this.band('podium', 0, 'top', 0)], roofGroup: 1 }),
          [this.facadeMat('podium'), this.M.roof.clone()], key); break;
        case 'admin': this.addMesh(prismGeometry({ outer, holes, top, bands: [this.band('bamboo', 0, 'top', 0)], roofGroup: 1 }),
          [this.facadeMat('bamboo'), this.M.roof.clone()], key); break;
        case 'uac': this.buildUAC(outer, top, key); break;
        case 'gym': this.buildGym(outer, top, key); break;
        case 'grandstand': this.buildGrandstand(outer, key); break;
        case 'utility': this.addMesh(prismGeometry({ outer, holes, top, bands: [this.band('utility', 0, 'top', 0)], roofGroup: 1 }),
          [this.facadeMat('utility'), this.M.roof.clone()], key); break;
        case 'dorm': case 'faculty': this.buildResidence(b, outer, holes, top, key, type === 'faculty' ? 'faculty' : 'dorm'); break;
        default: this.addMesh(prismGeometry({ outer, holes, top: Math.max(top, 6), bands: [this.band('generic', 0, 'top', 0)], roofGroup: 1 }),
          [this.facadeMat('generic'), this.M.roof.clone()], key);
      }
      if (key && !this.anchors.has(key)) {
        const c = ringCentroid(outer);
        const inside = pointInRing(c[0], c[1], outer);
        this.anchors.set(key, { x: inside ? c[0] : b.c[0], y: inside ? c[1] : b.c[1], h: type === 'grandstand' ? 14 : top + 3 });
      }
    }
    // context (off-campus) buildings
    for (const b of this.GEO.context) {
      const outer = tidyRing(b.outer, 0.3);
      const h = b.tags.name === '东涌' ? 0 : heightFromTags(b.tags, 6);
      if (!h) continue; // the metro station is drawn separately
      const m = this.addMesh(prismGeometry({ outer, top: h, bands: [this.band('context', 0, 'top', 0)], roofGroup: 1 }),
        [this.facadeMat('context'), this.M.roof], null, this.groups.context);
      m.castShadow = true;
    }
    this.buildRoofDetails();
  }

  buildResidence(b, outer, holes, top, key, facade) {
    const mats = [this.facadeMat('base'), this.facadeMat(facade), this.M.roof.clone()];
    const baseH = 4.2;
    if (b.parts?.length) {
      let minH = Infinity;
      for (const p of b.parts) {
        const po = tidyRing(p.outer, 0.3);
        const ph = heightFromTags(p.tags, 6);
        minH = Math.min(minH, ph);
        this.addMesh(prismGeometry({ outer: po, top: ph, bands: [this.band('base', 0, baseH, 0), this.band(facade, baseH, 'top', 1, baseH)], roofGroup: 2 }), mats, key);
      }
      // remaining outline as a low podium so gaps between parts are filled
      this.addMesh(prismGeometry({ outer, holes, top: Math.min(minH, 8) - 0.2, bands: [this.band('base', 0, baseH, 0), this.band(facade, baseH, 'top', 1, baseH)], roofGroup: 2 }), mats, key);
      this.anchors.set(key, { x: b.c[0], y: b.c[1], h: Math.max(...b.parts.map((p) => heightFromTags(p.tags, 6))) + 3 });
    } else {
      this.addMesh(prismGeometry({ outer, holes, top, bands: [this.band('base', 0, baseH, 0), this.band(facade, baseH, 'top', 1, baseH)], roofGroup: 2 }), mats, key);
    }
  }

  buildWing(outer, top, key) {
    const mats = [this.facadeMat('lab'), this.M.roof.clone()];
    this.addMesh(prismGeometry({ outer, top, bands: [this.band('lab', 0, 'top', 0)], roofGroup: 1 }), mats, key);
    // white horizontal sun-shading fins at every slab level
    const simple = tidyRing(outer, 1.2);
    const fin = offsetRing(simple, 1.15);
    const shape = new THREE.Shape(fin.map((p) => new THREE.Vector2(p[0], p[1])));
    shape.holes.push(new THREE.Path(simple.map((p) => new THREE.Vector2(p[0], p[1]))));
    const fg = new THREE.ExtrudeGeometry(shape, { depth: 0.32, bevelEnabled: false });
    fg.rotateX(-Math.PI / 2);
    const floors = Math.round(top / 4.8);
    const im = new THREE.InstancedMesh(fg, this.M.fin.clone(), floors);
    for (let i = 1; i <= floors; i++) im.setMatrixAt(i - 1, new THREE.Matrix4().makeTranslation(0, Math.min(i * 4.8, top) - 0.3, 0));
    im.castShadow = true; im.receiveShadow = true;
    this.groups.buildings.add(im);
    this.register(key, im, false);
    // rooftop penthouses and photovoltaic modules (official text: PV panels over the laboratories)
    const o = obb(outer);
    const pent = [];
    for (const f of [-0.33, 0.33]) {
      const cx = o.cx + o.ux * o.hl * f, cy = o.cy + o.uy * o.hl * f;
      const corners = [[-6, -3.5], [6, -3.5], [6, 3.5], [-6, 3.5]].map(([a, b]) => [cx + o.ux * a + o.vx * b, cy + o.uy * a + o.vy * b]);
      if (corners.every((p) => pointInRing(p[0], p[1], outer))) {
        pent.push({ cx, cy });
        this.boxMatrices.push(new THREE.Matrix4().compose(new THREE.Vector3(cx, top + 2.2, -cy),
          new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.angle), new THREE.Vector3(12, 4.4, 7)));
      }
    }
    const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.18);
    const rotY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.angle);
    const q = rotY.multiply(tilt);
    for (let a = -o.hl + 3; a <= o.hl - 3; a += 4.6) {
      for (let b = -o.hw + 3; b <= o.hw - 3; b += 2.9) {
        const cx = o.cx + o.ux * a + o.vx * b, cy = o.cy + o.uy * a + o.vy * b;
        if (pent.some((p) => Math.hypot(p.cx - cx, p.cy - cy) < 8.5)) continue;
        const ok = [[-2.2, -1.1], [2.2, -1.1], [2.2, 1.1], [-2.2, 1.1]].every(([da, db]) => {
          const x = cx + o.ux * da + o.vx * db, y = cy + o.uy * da + o.vy * db;
          return pointInRing(x, y, outer);
        });
        if (ok) this.pvMatrices.push(new THREE.Matrix4().compose(new THREE.Vector3(cx, top + 0.75, -cy), q, new THREE.Vector3(4.2, 0.08, 2.0)));
      }
    }
  }

  buildRoofDetails() {
    const unit = new THREE.BoxGeometry(1, 1, 1);
    if (this.pvMatrices.length) {
      const pv = new THREE.InstancedMesh(unit, this.M.pv, this.pvMatrices.length);
      this.pvMatrices.forEach((m, i) => pv.setMatrixAt(i, m));
      pv.castShadow = true;
      this.groups.details.add(pv);
    }
    if (this.boxMatrices.length) {
      const bx = new THREE.InstancedMesh(unit, this.M.box, this.boxMatrices.length);
      this.boxMatrices.forEach((m, i) => bx.setMatrixAt(i, m));
      bx.castShadow = true; bx.receiveShadow = true;
      this.groups.details.add(bx);
    }
  }

  buildLibrary(outer, top, key) {
    const facade = this.facadeMat('glass');
    const roof = this.M.greenRoof.clone();
    const arch = this.M.arch.clone();
    const baseH = 10.5, a = 8.5, apex = 8.6;
    const [ox, oy] = CANAL.point(0);
    const ts = lineRingIntersections(ox, oy, CANAL.ux, CANAL.uy, outer);
    if (ts.length < 2) { // fallback: plain block
      this.addMesh(prismGeometry({ outer, top, bands: [this.band('glass', 0, 'top', 0)], roofGroup: 1 }), [facade, roof], key);
      return;
    }
    const t1 = ts[0], t2 = ts[ts.length - 1];
    const D = t2 - t1, tm = (t1 + t2) / 2;
    const M = [ox + CANAL.ux * tm, oy + CANAL.uy * tm];
    const nx = -CANAL.uy, ny = CANAL.ux; // left normal of the canal direction
    // upper volume spans the canal
    this.addMesh(prismGeometry({ outer, top, bands: [this.band('glass', baseH, 'top', 0, 0)], roofGroup: 1 }), [facade, roof], key);
    // two legs on both banks
    for (const s of [1, -1]) {
      const leg = clipHalfPlane(outer, M[0] + nx * a * s, M[1] + ny * a * s, nx * s, ny * s);
      if (leg.length >= 3) this.addMesh(prismGeometry({ outer: ringArea(leg) > 0 ? leg : leg.reverse(), top: baseH, bands: [this.band('glass', 0, 'top', 0)] }), [facade], key);
    }
    // arch spandrel over the canal (KPF: "the arch incorporated into the base of the building")
    const shape = new THREE.Shape();
    shape.moveTo(-a, 0); shape.lineTo(-a, baseH); shape.lineTo(a, baseH); shape.lineTo(a, 0);
    shape.absellipse(0, 0, a, apex, 0, Math.PI, false);
    const ag = new THREE.ExtrudeGeometry(shape, { depth: D + 1.0, bevelEnabled: false, curveSegments: 24 });
    const uW = new THREE.Vector3(nx, 0, -ny), up = new THREE.Vector3(0, 1, 0), wW = new THREE.Vector3().crossVectors(uW, up);
    const basis = new THREE.Matrix4().makeBasis(uW, up, wW);
    basis.setPosition(M[0] - CANAL.ux * (D + 1) / 2, 0, -(M[1] - CANAL.uy * (D + 1) / 2));
    ag.applyMatrix4(basis);
    this.addMesh(ag, arch, key);
  }

  buildUAC(outer, top, key) {
    // sloping green roof rising toward the central campus (schematic; KPF: "green roof and fluid form")
    const o = obb(outer);
    const dir = (o.ux * -1 + o.uy * 1) > 0 ? 1 : -1; // rise toward the north-west end
    const topFn = (x, y) => {
      const s = ((x - o.cx) * o.ux + (y - o.cy) * o.uy) / o.hl * dir; // -1..1
      return 7 + (top - 7) * (0.5 + 0.5 * Math.max(-1, Math.min(1, s)));
    };
    this.addMesh(prismGeometry({ outer, topFn, bands: [this.band('uac', 0, 'top', 0)], roofGroup: 1, roofTile: 8 }),
      [this.facadeMat('uac'), this.M.greenRoof.clone()], key);
  }

  buildGym(outer, top, key) {
    this.addMesh(prismGeometry({ outer, top, bands: [this.band('podium', 0, 'top', 0, top - 4.75 * Math.floor(top / 4.75))], roofGroup: 1, roofTile: 10 }),
      [this.facadeMat('podium'), this.M.greenRoof.clone()], key);
    // rooftop running loop (KPF: green roof with a running track) - schematic
    const simple = tidyRing(outer, 3);
    const outerLoop = offsetRing(simple, -7, 1.6), innerLoop = offsetRing(simple, -10.5, 1.6);
    if (ringArea(outerLoop) * ringArea(simple) > 0 && Math.abs(ringArea(innerLoop)) > 200) {
      const g = flatGeometry(outerLoop, [innerLoop.slice().reverse()], top + 0.08);
      const m = new THREE.Mesh(g, layered(std({ color: '#b7593f' }), 1));
      m.receiveShadow = true;
      this.groups.details.add(m);
    }
  }

  buildGrandstand(outer, key) {
    const o = obb(outer);
    const track = this.GEO.areas.find((a) => a.kind === 'track');
    // local frame: x = long axis, y = up, z = x cross y (2D direction (uy, -ux)); right-handed
    const zx = o.uy, zy = -o.ux;
    let sx = 1;
    if (track) { const c = ringCentroid(track.outer); sx = ((c[0] - o.cx) * zx + (c[1] - o.cy) * zy) > 0 ? 1 : -1; }
    const g = new THREE.Group();
    const steps = 9, depth = (o.hw * 2) / steps;
    for (let i = 0; i < steps; i++) {
      const h = 1.0 + i * 0.75;
      const step = new THREE.Mesh(new THREE.BoxGeometry(o.hl * 2, h, depth), i % 2 ? this.M.seat : this.M.concrete);
      step.position.set(0, h / 2, (o.hw - depth * (i + 0.5)) * sx);
      g.add(step);
    }
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(o.hl * 2 + 4, 0.4, o.hw * 2 + 5), std({ color: '#f4f4f2', roughness: 0.5 }));
    canopy.position.set(0, 12.5, -1.5 * sx);
    canopy.rotation.x = 0.06 * sx;
    g.add(canopy);
    for (let i = 0; i <= 6; i++) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.6, 12.5, 0.6), this.M.concrete);
      col.position.set(-o.hl + (o.hl * 2 * i) / 6, 6.25, -(o.hw - 0.5) * sx);
      g.add(col);
    }
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(o.ux, 0, -o.uy), new THREE.Vector3(0, 1, 0), new THREE.Vector3(zx, 0, -zy));
    m.setPosition(o.cx, 0, -o.cy);
    g.applyMatrix4(m);
    g.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; c.material = c.material.clone(); } });
    this.groups.buildings.add(g);
    g.children.forEach((c) => this.register(key, c));
  }

  // ---------------------------------------------------------------- sports areas
  buildSports() {
    const featureOfArea = new Map();
    for (const f of this.FEATURES) {
      if (f.area) featureOfArea.set(f.area, f.key);
      for (const id of f.areas || []) featureOfArea.set(id, f.key);
    }
    const courtsKey = this.FEATURES.find((f) => f.areaSport)?.key;
    const tr = this.GEO.areas.find((a) => a.kind === 'track');
    if (tr) {
      const mat = layered(std({ color: '#b8573f', roughness: 0.9 }), 7);
      const m = new THREE.Mesh(flatGeometry(tr.outer, tr.holes || [], LAYER.sport), mat);
      m.receiveShadow = true;
      this.groups.ground.add(m);
      this.register(featureOfArea.get(tr.id) || 'TRACK', m);
      this.addBlocker(tr.outer, 1.5);
      if (tr.holes?.[0]) {
        const lineMat = new THREE.LineBasicMaterial({ color: '#f3e9e2', transparent: true, opacity: 0.85 });
        for (let k = 1; k <= 7; k++) {
          const ring = offsetRing(tr.holes[0], 1.22 * k + 0.3, 1.5).map(([x, y]) => new THREE.Vector3(x, LAYER.sport + 0.03, -y));
          const loop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ring), lineMat);
          this.groups.ground.add(loop);
        }
      }
      const c = ringCentroid(tr.outer);
      this.anchors.set('TRACK', { x: c[0], y: c[1], h: 6 });
    }
    const netMat = std({ color: '#2f3a3f' });
    const groupsByKey = new Map();
    for (const a of this.GEO.areas) {
      if (a.kind !== 'pitch') continue;
      const key = featureOfArea.get(a.id) || (a.inCampus ? (a.sport === 'basketball' && a.id === 1384828044 ? 'BBALL_N' : courtsKey) : null);
      const court = this.courts[a.sport];
      const o = obb(a.outer);
      const pieces = [];
      const base = new THREE.Mesh(flatGeometry(a.outer, [], LAYER.sport), layered(std({ color: court ? '#4f8a63' : '#8fb57a' }), 7));
      if (a.sport === 'soccer') base.material.color.set('#5a9c55');
      pieces.push(base);
      if (court) {
        const s = Math.min(1, (o.hl * 2) / court.L, (o.hw * 2) / court.W);
        const pg = new THREE.PlaneGeometry(court.L * s, court.W * s);
        pg.rotateX(-Math.PI / 2);
        pg.rotateY(o.angle);
        pg.translate(o.cx, LAYER.court, -o.cy);
        const mat = layered(std({ map: court.map, color: '#ffffff', roughness: 0.9 }), 8);
        pieces.push(new THREE.Mesh(pg, mat));
        if (a.sport === 'tennis' || a.sport === 'badminton') {
          const net = new THREE.Mesh(new THREE.BoxGeometry(0.06, a.sport === 'tennis' ? 1.0 : 1.55, court.W * s * 0.72), netMat);
          net.position.set(o.cx, (a.sport === 'tennis' ? 0.5 : 0.78), -o.cy);
          net.rotation.y = o.angle;
          pieces.push(net);
        }
        if (a.sport === 'soccer') {
          for (const sgn of [-1, 1]) {
            const goal = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.44, 7.32), std({ color: '#ffffff' }));
            goal.position.set(o.cx + o.ux * sgn * court.L * s / 2 * 0.985, 1.22, -(o.cy + o.uy * sgn * court.L * s / 2 * 0.985));
            goal.rotation.y = o.angle;
            pieces.push(goal);
          }
        }
      }
      for (const p of pieces) { p.receiveShadow = true; this.groups.ground.add(p); if (key) this.register(key, p); }
      this.addBlocker(a.outer, 1.0);
      if (key) {
        if (!groupsByKey.has(key)) groupsByKey.set(key, []);
        groupsByKey.get(key).push([o.cx, o.cy]);
      }
    }
    for (const [key, pts] of groupsByKey) {
      if (this.anchors.has(key)) continue;
      const x = pts.reduce((s, p) => s + p[0], 0) / pts.length, y = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      this.anchors.set(key, { x, y, h: 5 });
    }
  }

  // ---------------------------------------------------------------- landmarks, gates, transport
  buildLandmarks() {
    const poi = (id) => this.GEO.pois.find((p) => p.id === id);
    // Red Bird sundial: abstract red sculpture on a round stone base (schematic, not the artwork itself)
    const rb = poi(10062712727);
    if (rb) {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 8, 0.8, 48), std({ color: '#e7e1d4' }));
      base.position.y = 0.4;
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 0.25, 48), std({ color: '#d6cfbf' }));
      disc.position.y = 0.9;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.38, 14, 48), this.M.red.clone());
      ring.position.y = 4.4; ring.rotation.set(0.35, 0, 0.5);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.5, 8.5, 1.4), this.M.red.clone());
      blade.position.set(0.2, 4.6, 0); blade.rotation.z = -0.42;
      const wing = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.8, 3), this.M.red.clone());
      wing.position.set(-1.7, 6.6, 0.3); wing.rotation.z = 1.05;
      g.add(base, disc, ring, blade, wing);
      g.position.set(rb.x, 0, -rb.y);
      g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      this.groups.details.add(g);
      g.children.forEach((c) => this.register('REDBIRD', c));
      this.anchors.set('REDBIRD', { x: rb.x, y: rb.y, h: 12 });
    }
    // Gates: average the OSM entrance / barrier nodes per ref
    const refs = new Map();
    for (const p of this.GEO.pois) {
      const t = p.tags;
      if (!p.inCampus || !t.ref || !(t.entrance || t.barrier)) continue;
      if (!refs.has(t.ref)) refs.set(t.ref, []);
      refs.get(t.ref).push(p);
    }
    const pillarMat = std({ color: '#efe9de' }), capMat = std({ color: '#a8344a', roughness: 0.5 });
    for (const f of this.FEATURES.filter((f) => f.gate)) {
      const ps = refs.get(f.gate);
      if (!ps) continue;
      const x = ps.reduce((s, p) => s + p.x, 0) / ps.length, y = ps.reduce((s, p) => s + p.y, 0) / ps.length;
      const g = new THREE.Group();
      const main = f.gate === '1' || f.gate === '2';
      const span = main ? 14 : 9, hgt = main ? 5.5 : 4;
      // orient across the nearest road
      let ang = 0, best = Infinity;
      for (const s of this.roadGrid.query(x, y)) {
        const d = distToSegment(x, y, s.ax, s.ay, s.bx, s.by);
        if (d < best) { best = d; ang = Math.atan2(s.by - s.ay, s.bx - s.ax); }
      }
      for (const sgn of [-1, 1]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(1.4, hgt, 1.4), pillarMat.clone());
        p.position.set(0, hgt / 2, sgn * span / 2);
        g.add(p);
      }
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, span + 1.4), capMat.clone());
      cap.position.y = hgt + 0.45;
      g.add(cap);
      g.position.set(x, 0, -y);
      g.rotation.y = ang;
      g.traverse((m) => { if (m.isMesh) { m.castShadow = true; } });
      this.groups.details.add(g);
      g.children.forEach((c) => this.register(f.key, c));
      this.anchors.set(f.key, { x, y, h: hgt + 4 });
      // keep the gate clear of trees; for paired entrance nodes (gates 1 and 2) also the approach between the two walkways
      const clear = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        clear.push([x + Math.cos(a) * (span / 2 + 6), y + Math.sin(a) * (span / 2 + 6)]);
      }
      if (ps.length > 1) {
        for (const r of this.GEO.roads) {
          const touches = r.line.some((q, i) => i > 0 && ps.some((p) => distToSegment(p.x, p.y, r.line[i - 1][0], r.line[i - 1][1], q[0], q[1]) < 1.5));
          if (touches) for (const q of r.line) if (Math.hypot(q[0] - x, q[1] - y) < 130) clear.push(q);
        }
      }
      this.treeClear.push(convexHull(clear));
    }
    // Bus stop shelters (OSM bus_stop nodes for the HKUST(GZ) stop)
    const busFeat = this.FEATURES.find((f) => f.key === 'BUS');
    const stops = this.GEO.pois.filter((p) => p.tags.highway === 'bus_stop' && (p.tags.name || '').startsWith('香港科技大学'));
    for (const s of stops) {
      const g = new THREE.Group();
      const roof = new THREE.Mesh(new THREE.BoxGeometry(8, 0.25, 2.4), std({ color: '#2b8c99' }));
      roof.position.y = 2.8;
      g.add(roof);
      for (const sx of [-3.6, 3.6]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.8, 0.18), std({ color: '#555' })); post.position.set(sx, 1.4, -0.9); g.add(post); }
      let ang = 0, best = Infinity;
      for (const sg of this.roadGrid.query(s.x, s.y)) {
        const d = distToSegment(s.x, s.y, sg.ax, sg.ay, sg.bx, sg.by);
        if (d < best) { best = d; ang = Math.atan2(sg.by - sg.ay, sg.bx - sg.ax); }
      }
      g.position.set(s.x, 0, -s.y);
      g.rotation.y = ang;
      g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
      this.groups.details.add(g);
      if (busFeat) g.children.forEach((c) => this.register('BUS', c));
    }
    if (stops.length) this.anchors.set('BUS', { x: stops[0].x, y: stops[0].y, h: 6 });
    // water name anchors
    for (const f of this.FEATURES.filter((f) => f.waterway)) {
      const ww = this.GEO.waterways.filter((w) => w.name === f.waterway);
      if (!ww.length) continue;
      const line = ww.sort((a, b) => b.line.length - a.line.length)[0].line;
      const target = { SILONG: [545, -250], ZHANTIAN: [-350, -60], SHAWAN: [200, 1000] }[f.key] || line[Math.floor(line.length / 2)];
      let bestP = line[0], bd = Infinity;
      for (const p of line) { const d = Math.hypot(p[0] - target[0], p[1] - target[1]); if (d < bd) { bd = d; bestP = p; } }
      this.anchors.set(f.key, { x: bestP[0], y: bestP[1], h: 3 });
    }
  }

  // ---------------------------------------------------------------- trees (decorative placement)
  isBlocked(x, y, extra = 0) {
    for (const it of this.blockers.query(x, y)) {
      const { b, pad } = it;
      const p = pad + extra;
      if (x < b.minX - p || x > b.maxX + p || y < b.minY - p || y > b.maxY + p) continue;
      if (pointInPolygon(x, y, it.ring, it.holes)) return true;
      if (p > 0) {
        for (let i = 0, n = it.ring.length; i < n; i++) {
          const [ax, ay] = it.ring[i], [bx, by] = it.ring[(i + 1) % n];
          if (distToSegment(x, y, ax, ay, bx, by) < p) return true;
        }
      }
    }
    for (const s of this.roadGrid.query(x, y)) if (distToSegment(x, y, s.ax, s.ay, s.bx, s.by) < s.hw + 1.2 + extra) return true;
    return false;
  }

  buildTrees() {
    const R = rng(20221001);
    const pts = [];
    const campus = this.GEO.campus;
    const inCampus = (x, y) => pointInRing(x, y, campus);
    // paved plazas (e.g. 红鸟广场), car parks and the gate approaches stay free of decorative trees
    for (const a of this.GEO.areas) {
      if (a.inCampus && (a.kind === 'pedestrian' || a.kind === 'parking')) this.addBlocker(a.outer, 1.5, this.blockers, a.holes || []);
    }
    for (const ring of this.treeClear) this.addBlocker(ring, 1.0);
    const tryAdd = (x, y, s = 1) => { if (!this.isBlocked(x, y)) pts.push([x, y, s * (0.8 + R() * 0.5)]); };
    // 1) avenues along campus roads and the roads bordering the campus
    for (const r of this.GEO.roads) {
      const border = ['笃学路', '庆盛大道', '规划一路', '盛学路'].includes(r.name);
      if (!(r.inCampus || border) || r.bridge === 'yes' || r.service === 'parking_aisle') continue;
      const w = { tertiary: 15, service: 7, footway: 2.6, path: 2.2, pedestrian: 5 }[r.hw] ?? 6;
      const off = (border ? ({ 庆盛大道: 30, 笃学路: 18, 规划一路: 18, 盛学路: 16 }[r.name] || w) : w) / 2 + 2.6;
      const step = r.hw === 'footway' || r.hw === 'path' ? 13 : 11;
      for (const s of sampleAlong(r.line, step)) {
        for (const side of [-1, 1]) {
          const x = s.x - s.dy * off * side + (R() - 0.5) * 1.5, y = s.y + s.dx * off * side + (R() - 0.5) * 1.5;
          if (border || inCampus(x, y)) tryAdd(x, y);
        }
      }
    }
    // 2) canal-side planting along the campus canals
    for (const w of this.GEO.water) {
      if (w.id === 65070) continue;
      const ring = w.outer.concat([w.outer[0]]);
      for (const s of sampleAlong(ring, 9)) {
        for (const off of [5, 12]) {
          const x = s.x + s.dy * off + (R() - 0.5) * 2, y = s.y - s.dx * off + (R() - 0.5) * 2;
          if (inCampus(x, y) && R() < (off === 5 ? 0.9 : 0.55)) tryAdd(x, y, 1.1);
        }
      }
    }
    for (const ring of this.canalRings) {
      for (const s of sampleAlong(ring.concat([ring[0]]), 10)) {
        const x = s.x + s.dy * 4.5, y = s.y - s.dx * 4.5;
        tryAdd(x, y, 0.9);
      }
    }
    // 3) groves in mapped gardens / lawns, plus sparse planting across the developed campus
    for (const a of this.GEO.areas) {
      if (!a.inCampus || !['garden', 'grass', 'park'].includes(a.kind)) continue;
      const b = bbox(a.outer);
      const n = Math.min(900, Math.abs(ringArea(a.outer)) / 170);
      for (let i = 0; i < n; i++) {
        const x = b.minX + R() * (b.maxX - b.minX), y = b.minY + R() * (b.maxY - b.minY);
        if (pointInRing(x, y, a.outer)) tryAdd(x, y, 1.05);
      }
    }
    const dev = { minX: -280, maxX: 640, minY: -620, maxY: 400 };
    for (let i = 0; i < 2600; i++) {
      const x = dev.minX + R() * (dev.maxX - dev.minX), y = dev.minY + R() * (dev.maxY - dev.minY);
      if (!inCampus(x, y)) continue;
      if (!this.isBlocked(x, y, 3)) pts.push([x, y, 0.8 + R() * 0.6]);
    }
    // instanced trunks + crowns (two crown shapes for variety)
    const trunkG = new THREE.CylinderGeometry(0.22, 0.3, 3.2, 6); trunkG.translate(0, 1.6, 0);
    const roundG = new THREE.IcosahedronGeometry(2.6, 1); roundG.translate(0, 5.2, 0);
    const coneG = new THREE.ConeGeometry(2.2, 6.5, 7); coneG.translate(0, 6.0, 0);
    const nCone = pts.filter((_, i) => i % 6 === 0).length;
    const trunks = new THREE.InstancedMesh(trunkG, this.M.trunk, pts.length);
    const rounds = new THREE.InstancedMesh(roundG, this.M.crown, pts.length - nCone);
    const cones = new THREE.InstancedMesh(coneG, this.M.crown, nCone);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    const greens = ['#6f9d4f', '#5f8f46', '#7fab5a', '#4f8040', '#86b062', '#6a9a55'];
    let ri = 0, ci = 0;
    pts.forEach(([x, y, s], i) => {
      q.setFromAxisAngle(up, R() * Math.PI * 2);
      m.compose(new THREE.Vector3(x, 0, -y), q, new THREE.Vector3(s, s, s));
      trunks.setMatrixAt(i, m);
      c.set(greens[Math.floor(R() * greens.length)]).offsetHSL(0, 0, (R() - 0.5) * 0.06);
      if (i % 6 === 0) { cones.setMatrixAt(ci, m); cones.setColorAt(ci++, c); } else { rounds.setMatrixAt(ri, m); rounds.setColorAt(ri++, c); }
    });
    for (const im of [trunks, rounds, cones]) { im.castShadow = true; this.groups.trees.add(im); }
    this.treeCount = pts.length;
  }

  buildAll() {
    this.buildGround();
    this.buildWater();
    this.buildRoads();
    this.buildMetro();
    this.buildBuildings();
    this.buildSports();
    this.buildLandmarks();
    this.buildTrees();
    // features without explicit anchors fall back to their bounds
    for (const [key, box] of this.bounds) {
      if (this.anchors.has(key)) continue;
      const c = box.getCenter(new THREE.Vector3());
      this.anchors.set(key, { x: c.x, y: -c.z, h: box.max.y + 3 });
    }
  }

  animate(t) {
    this.water.offset.set((t * 0.004) % 1, (t * 0.0027) % 1);
  }
}
