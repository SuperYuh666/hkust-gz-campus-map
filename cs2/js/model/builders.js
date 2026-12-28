// The earlier, simpler model of the campus: every 3D object built from GEO (OpenStreetMap-derived geometry) and FEATURES
// (curated metadata). The web map has its own detailed model by now (js/campus); this one stays as the source of the
// CS2 blockout, which takes the hub, the library and the administration building from it. All geometry and materials
// are generated procedurally.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  ringArea, ringCentroid, pointInRing, pointInPolygon, bbox, distToSegment, tidyRing, offsetRing, obb, convexHull,
  clipHalfPlane, lineRingIntersections, sampleAlong, rng, SpatialGrid,
} from '../../../js/geo-utils.js';
import {
  makeFacades, makeCourts, makeNoiseTexture, makeWaterNormal, makeNightWindows, makeGlowTexture, makePlanTexture, makeBattenTexture,
  makeRoofPathTexture,
} from './textures.js';
import { SHARED, patchGround, patchBuilding } from './materials.js';
import {
  prismGeometry, flatGeometry, ribbonArrays, arraysToGeometry, newArrays, ccwRing, cwRing, ringHit, clippedPart, insetRing,
  ellipseRing, roundedRectRing, asGroup, mergeByGroup, bandGeometry, edgeBoxes, finsAlong, flipFaces, stripRing, boxAlong,
} from './geometry.js';
import { buildHighBay, HALL_CUT } from './highbay.js';
import { MASSING } from './massing.js';
import { BRIDGES } from './bridges.js';

const _UP = new THREE.Vector3(0, 1, 0);

/**
 * Centre of a curved bar: the point from which the vertices split into an inner and an outer arc of near-constant radius
 * (smallest spread of distance within each arc), found by a coarse-to-fine grid search from the least-squares circle.
 */
function circleCentre(ring) {
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
  for (const [x, y] of ring) { // algebraic circle fit: x^2 + y^2 + D x + E y + F = 0
    const r = [x, y, 1], z = -(x * x + y * y);
    for (let i = 0; i < 3; i++) { b[i] += r[i] * z; for (let j = 0; j < 3; j++) A[i][j] += r[i] * r[j]; }
  }
  for (let i = 0; i < 3; i++) {
    let p = i; for (let k = i + 1; k < 3; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    for (let k = 0; k < 3; k++) if (k !== i) { const f = A[k][i] / A[i][i]; for (let j = i; j < 3; j++) A[k][j] -= f * A[i][j]; b[k] -= f * b[i]; }
  }
  let c = [-b[0] / A[0][0] / 2, -b[1] / A[1][1] / 2];
  const spread = (cx, cy) => {
    const d = ring.map((p) => Math.hypot(p[0] - cx, p[1] - cy));
    const mid = (Math.min(...d) + Math.max(...d)) / 2;
    let s = 0;
    for (const g of [d.filter((v) => v < mid), d.filter((v) => v >= mid)]) {
      if (!g.length) continue;
      const m = g.reduce((a, v) => a + v, 0) / g.length;
      s += g.reduce((a, v) => a + (v - m) ** 2, 0);
    }
    return s;
  };
  for (const step of [2, 0.5, 0.1]) {
    let best = [spread(c[0], c[1]), c];
    for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) {
      const q = [c[0] + i * step, c[1] + j * step], v = spread(q[0], q[1]);
      if (v < best[0]) best = [v, q];
    }
    c = best[1];
  }
  return c;
}

/** Height zones of a footprint measured from the 3DGS capture (massing.js): [{ ring, h }], or null. */
function massingZones(key, outer, holes) {
  const zones = key && !holes.length ? MASSING[key] : null;
  if (!zones) return null;
  const out = [];
  for (const z of zones) {
    let r = outer;
    for (const [nx, ny, t] of z.cuts || []) r = clipHalfPlane(r, nx * t, ny * t, nx, ny);
    if (r.length >= 3 && Math.abs(ringArea(r)) > 8) out.push({ ring: tidyRing(r, 0.3), h: z.h });
  }
  return out.length ? out : null;
}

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

// Central hub roof features (map metres). The drum, amphitheatre and canopy circles were fitted to the
// lobes of the OSM outline; the running-track ovals and lawns follow Esri World Imagery and the KPF /
// ArchDaily aerial photos (used as references only; no imagery ships with this app).
const HUB_PLAN = {
  drum: { c: [22.1, 14.7], r: 21.9 },
  amphi: { c: [-52.6, -27.8], r: 13.3 },
  canopy: { c: [37.7, 44.2], r: 7.2 },
  tracks: [{ c: [-36.5, 3.5], rx: 11.5, ry: 10.2, rot: 0.35 }, { c: [-3.2, -31.8], rx: 10.2, ry: 11.2, rot: 0.15 }],
  lawns: [[-21, 13, 7, 4.5, 0.9], [5, 33, 8, 4.5, 0.6], [-25, -19, 6, 3.5, 0.2], [10, -22, 5, 4, 0.5], [-47, 12, 5, 4, 1.1]],
};

function std(opts) { return new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.0, ...opts }); }

// Flat ground layer: polygon offset against z-fighting, and the baked ground occlusion.
function layered(mat, layer, ao = true) {
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -1;
  mat.polygonOffsetUnits = -2 * layer;
  return ao ? patchGround(mat) : mat;
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

function heightFromTags(tags, fallbackLevels, perLevel = 3.1) {
  const lv = parseFloat(tags['building:levels']);
  const h = parseFloat(tags.height);
  if (h && lv) { const r = h / lv; return r >= 2.8 && r <= 4.3 ? h : lv * perLevel + 1.2; }
  if (h) return h;
  if (lv) return lv * perLevel + 1.2;
  return fallbackLevels * perLevel + 1.2;
}

/** Smooth, slightly irregular tree crown (icosphere with deterministic radial noise, shared vertex normals). */
function lumpyCrown(radius, detail, seed) {
  const R = rng(seed);
  let g = new THREE.IcosahedronGeometry(radius, detail);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  const p = g.attributes.position;
  const lobes = Array.from({ length: 5 }, () => new THREE.Vector3(R() - 0.5, R() * 0.6 - 0.2, R() - 0.5).normalize());
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    let k = 1;
    for (const l of lobes) k += 0.11 * Math.max(0, n.dot(l)) ** 3;
    k *= 0.94 + 0.08 * R();
    v.multiplyScalar(k);
    v.y *= v.y < 0 ? 0.72 : 1.0; // flatter underside
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// ------------------------------------------------------------------------------------------
/**
 * Tapered blade swept along a smooth curve through `points` (THREE.Vector3): ring radius radiusAt(t), t = 0..1 from the
 * first point, flattened across the curve by `flat` (1 = round).
 */
function sweptBlade(points, radiusAt, flat = 1, segs = 28, sides = 10) {
  const curve = new THREE.CatmullRomCurve3(points);
  const fr = curve.computeFrenetFrames(segs, false);
  const pos = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, p = curve.getPointAt(t), r = radiusAt(t), N = fr.normals[i], B = fr.binormals[i];
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2, cx = Math.cos(a) * r * flat, cy = Math.sin(a) * r;
      pos.push(p.x + N.x * cx + B.x * cy, p.y + N.y * cx + B.y * cy, p.z + N.z * cx + B.z * cy);
    }
  }
  for (let i = 0; i < segs; i++) for (let k = 0; k < sides; k++) {
    const a = i * sides + k, b = i * sides + ((k + 1) % sides), c2 = a + sides, d = b + sides;
    idx.push(a, b, c2, b, d, c2); // outward: (ring step) x (along the curve)
  }
  const tip = pos.length / 3, end = curve.getPointAt(1); // close the tip
  pos.push(end.x, end.y, end.z);
  for (let k = 0; k < sides; k++) idx.push(segs * sides + k, segs * sides + ((k + 1) % sides), tip);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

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
    this.treeGrid = new SpatialGrid(20); // tree trunks, for walk-mode collision
    this.footprints = new Map(); // key -> [ring] (map coords), outlines used by the selection halo
    this.aoCasters = []; // {ring, h, alpha?}: footprints baked into the ground occlusion map
    this.buildingById = new Map(GEO.buildings.map((b) => [b.id, b]));
    this.groups = {
      ground: new THREE.Group(), buildings: new THREE.Group(), roads: new THREE.Group(), water: new THREE.Group(),
      trees: new THREE.Group(), context: new THREE.Group(), details: new THREE.Group(), lamps: new THREE.Group(),
      edges: new THREE.Group(),
    };
    for (const g of Object.values(this.groups)) scene.add(g);
    this.mechMatrices = []; // dark grey rooftop plant rooms
    this.ahuMatrices = []; // light grey rooftop units and ducts
    this.parapetMatrices = []; // white roof parapets of the residences
    this.hosted = new Map(FEATURES.filter((f) => f.key === 'HIGHBAY').map((f) => [f.host, f])); // wing key -> interior feature inside it: this model knows the High Bay only
    this.walkItems = new Map(); // key -> walk-mode footprint item (interiors cut holes into it)
    this.interiors = []; // walkable interiors: {key, contains(x, y), floorAt(x, y, z)}
    this.walkSpawns = new Map(); // key -> {x, y, yaw}: where walk mode starts for a feature
    this.views = new Map(); // key -> preferred camera for "fly to"
    this.cutaway = []; // objects hidden while an interior is shown cut open
    this.cutawayOn = false;
    this._initMaterials();
  }

  _initMaterials() {
    const roofTex = makeNoiseTexture('#d3d5d3', 9, 128, 3);
    const greenTex = makeNoiseTexture('#9cc07c', 24, 128, 5);
    const lawnTex = makeNoiseTexture('#c2d5a6', 12, 128, 9);
    const groundTex = makeNoiseTexture('#d8d8ca', 10, 256, 21);
    this.water = makeWaterNormal();
    this.night = makeNightWindows();
    this.glowTex = makeGlowTexture(128, 2.4);
    this.M = {
      roof: std({ map: roofTex, color: '#ffffff' }),
      greenRoof: std({ map: greenTex, color: '#ffffff' }),
      labRoof: std({ map: makeNoiseTexture('#cdc9c0', 8, 128, 31), color: '#ffffff' }),
      white: std({ color: '#f3f3ef', roughness: 0.5 }),
      mech: std({ color: '#5e6368', roughness: 0.7, metalness: 0.15 }),
      ahu: std({ color: '#b7babb', roughness: 0.6, metalness: 0.1 }),
      timber: std({ color: '#8d5c3e', roughness: 0.8 }),
      soffit: (() => { const t = makeBattenTexture(); return std({ color: '#c99a6c', map: t, roughness: 0.75, emissive: '#c08a5a', emissiveMap: t, emissiveIntensity: 0.36 }); })(), // light timber; the emissive stands in for light bounced up from the paving (and downlights at night)
      // ceiling of the covered walkways: light bounced up from the paving by day, downlights at night
      ceil: std({ color: '#f4f1ec', roughness: 0.75, emissive: '#f6efe4', emissiveIntensity: 0.45 }),
      rail: std({ color: '#d3e4ea', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }),
      roofPath: std({ map: makeRoofPathTexture(), color: '#ffffff', roughness: 0.9 }),
      membrane: std({ color: '#fbfbf7', roughness: 0.45, side: THREE.DoubleSide }),
      skylight: std({ color: '#2e4350', roughness: 0.12, metalness: 0.3 }),
      arch: std({ color: '#f3f2ed', roughness: 0.55 }),
      ground: layered(std({ map: groundTex, color: '#ffffff' }), 0),
      campus: layered(std({ map: lawnTex, color: '#ffffff' }), 2),
      water: layered(new THREE.MeshStandardMaterial({ color: '#3f7fae', roughness: 0.07, metalness: 0.0, normalMap: this.water, normalScale: new THREE.Vector2(0.22, 0.22) }), 5),
      stone: layered(std({ color: '#ddd8cc' }), 4),
      road: layered(std({ color: '#64686c', roughness: 0.92 }), 9),
      roadCampus: layered(std({ color: '#7a7d80', roughness: 0.92 }), 9),
      path: layered(std({ color: '#dbd2c1', roughness: 0.95 }), 10),
      bridge: std({ color: '#a4a7a9', roughness: 0.85 }),
      mark: layered(new THREE.MeshBasicMaterial({ color: '#f4f4ee' }), 11),
      concrete: std({ color: '#cdcfcc', roughness: 0.88 }),
      seat: std({ color: '#3f7fa6', roughness: 0.7 }),
      red: std({ color: '#c8322b', roughness: 0.4, metalness: 0.1 }),
      trunk: std({ color: '#76593f', roughness: 0.95 }),
      crown: std({ color: '#ffffff', roughness: 0.92 }),
    };
    this.M.ground.map.repeat.set(1 / 60, 1 / 60);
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

  /** Fresh building material (cloned) with the building shader patch: highlight, window light, base occlusion. */
  bmat(base, opts) { return patchBuilding(base.clone(), opts); }

  // ---------------------------------------------------------------- registry helpers
  /** `grow`: false keeps the feature's bounds (camera framing, modelled height) as they are, e.g. for its links. */
  register(key, obj, pickable = true, grow = true) {
    if (!key) return;
    if (!this.featureObjects.has(key)) this.featureObjects.set(key, []);
    this.featureObjects.get(key).push(obj);
    obj.userData.key = key;
    if (pickable) this.pickables.push(obj);
    if (!grow) return;
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    if (!this.bounds.has(key)) this.bounds.set(key, box); else this.bounds.get(key).union(box);
  }

  addBlocker(ring, pad, grid = this.blockers, holes = [], meta = null) {
    const b = bbox(ring);
    const item = { ring, holes, pad, b, key: meta?.key || null, top: meta?.top ?? 12 };
    grid.insertBox(b.minX - pad, b.minY - pad, b.maxX + pad, b.maxY + pad, item);
    return item;
  }

  // ---------------------------------------------------------------- ground & areas
  buildGround() {
    const { GEO } = this;
    const g = new THREE.PlaneGeometry(9000, 9000, 1, 1);
    g.rotateX(-Math.PI / 2);
    { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + 150, -p.getZ(i)); }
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
      this.addFootprint('CANAL', ring);
      canalGeos.push(flatGeometry(ring, [], LAYER.canal, 1));
      edgeGeos.push(flatGeometry(rectAlongCanal(t0 - 1.5, t1 + 1.5, hw + 1.8, rounded), [], LAYER.stone));
      this.addBlocker(ring, 2.5);
    }
    const canal = new THREE.Mesh(mergeGeometries(canalGeos), this.M.water.clone());
    canal.material.color.set('#3d6658'); // the canal reads dark green in photos and satellite imagery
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
  facadeMat(key) {
    const glassy = { labglass: 0.24, hubglass: 0.24, admin: 0.34, libfin: 0.45, lantern: 0.5, pent: 0.45, uac: 0.55 }[key];
    const night = this.night[key];
    return patchBuilding(std({
      map: this.F[key].map, color: '#ffffff', roughness: glassy ?? 0.78, metalness: glassy !== undefined && glassy < 0.4 ? 0.12 : 0,
      ...(night ? { emissive: '#ffffff', emissiveMap: night } : {}),
    }));
  }

  band(key, z0, z1, group, vBase) { const f = this.F[key]; return { z0, z1, group, moduleW: f.moduleW, floorH: f.floorH, vBase }; }

  addMesh(geo, mats, key, parent = this.groups.buildings) {
    for (const m of Array.isArray(mats) ? mats : [mats]) if (m.isMeshStandardMaterial) patchBuilding(m);
    const mesh = new THREE.Mesh(geo, mats);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.edges = parent === this.groups.context ? 'context' : 'campus';
    parent.add(mesh);
    if (key) this.register(key, mesh);
    return mesh;
  }

  addFootprint(key, ring) {
    if (!key || !ring || ring.length < 3) return;
    if (!this.footprints.has(key)) this.footprints.set(key, []);
    this.footprints.get(key).push(ring);
  }

  buildBuildings() {
    const featByOsm = new Map();
    for (const f of this.FEATURES) for (const id of f.osm || []) featByOsm.set(id, f);
    const hub = this.buildingById.get(this.FEATURES.find((f) => f.key === 'HUB')?.osm?.[0]);
    this.hubCentre = hub ? hub.c : [0, 0]; // wings, activity centre and gym tell their hub end from their far end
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
      const zones = massingZones(key, outer, holes);
      if (zones) top = Math.max(...zones.map((z) => z.h));
      const walkItem = this.addBlocker(outer, 0, this.walkBlockers, holes.slice(), { key, top });
      if (key) this.walkItems.set(key, walkItem);
      if (zones) for (const z of zones) this.aoCasters.push({ ring: z.ring, h: z.h });
      else this.aoCasters.push({ ring: outer, h: type === 'grandstand' ? 10.5 : top });
      this.addFootprint(key, outer);
      switch (type) {
        case 'wing': this.buildWing(outer, top, key); break;
        case 'library': this.buildLibrary(outer, top, key); break;
        case 'podium': this.buildHub(outer, holes, top, key); break;
        case 'link': this.buildLink(outer, top, key); break;
        case 'admin': this.buildAdmin(outer, holes, top, key); break;
        case 'uac': this.buildUAC(outer, top, key); break;
        case 'gym': this.buildGym(outer, top, key); break;
        case 'grandstand': this.buildGrandstand(outer, key); break;
        case 'utility': case 'small': default: {
          const fac = type === 'utility' ? 'utility' : 'generic';
          const parts = zones || [{ ring: outer, h: type === 'utility' ? top : Math.max(top, 6) }];
          this.addMesh(mergeByGroup(parts.map((z) => prismGeometry({ outer: z.ring, holes: zones ? [] : holes, top: z.h,
            bands: [this.band(fac, 0, 'top', 0)], roofGroup: 1 }))), [this.facadeMat(fac), this.M.roof.clone()], key);
          break;
        }
        case 'dorm': case 'faculty': this.buildResidence(b, outer, holes, top, key, type === 'faculty' ? 'faculty' : 'dorm', zones); break;
      }
      if (key && !this.anchors.has(key)) {
        const c = ringCentroid(outer);
        const inside = pointInRing(c[0], c[1], outer);
        this.anchors.set(key, { x: inside ? c[0] : b.c[0], y: inside ? c[1] : b.c[1], h: type === 'grandstand' ? 14 : top + 3 });
      }
    }
    this.buildBridges();
    // context (off-campus) buildings
    for (const b of this.GEO.context) {
      const outer = tidyRing(b.outer, 0.3);
      const h = b.tags.name === '东涌' ? 0 : heightFromTags(b.tags, 6);
      if (!h) continue; // the metro station is drawn separately
      this.aoCasters.push({ ring: outer, h });
      const m = this.addMesh(prismGeometry({ outer, top: h, bands: [this.band('context', 0, 'top', 0)], roofGroup: 1 }),
        [this.facadeMat('context'), this.M.roof], null, this.groups.context);
      m.castShadow = true;
    }
    this.buildRoofDetails();
  }

  buildResidence(b, outer, holes, top, key, facade, zones = null) {
    const mats = [this.facadeMat('base'), this.facadeMat(facade), this.M.roof.clone()];
    const baseH = 4.2;
    if (zones) { // measured height zones (towers and lower wings of one block)
      this.addMesh(mergeByGroup(zones.map((z) => prismGeometry({ outer: z.ring, top: z.h, roofGroup: 2,
        bands: [this.band('base', 0, Math.min(baseH, z.h - 0.5), 0), this.band(facade, baseH, 'top', 1, baseH)] }))), mats, key);
      this.residenceRoofs(zones, key);
    } else if (b.parts?.length) {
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

  /** Residence roofs (3DGS capture): a white parapet, and stair / lift cores rising about 3.5 m near the ends of a block. */
  residenceRoofs(zones) {
    for (const z of zones) {
      const ring = ccwRing(z.ring);
      edgeBoxes(ring, this.parapetMatrices, -0.3, 0.05, z.h, z.h + 1.0);
      if (z.h < 12 || Math.abs(ringArea(ring)) < 200) continue;
      const t = obb(ring);
      const q = new THREE.Quaternion().setFromAxisAngle(_UP, t.angle);
      const la = Math.min(9, t.hl * 0.5), lb = Math.min(7, t.hw * 1.3);
      for (const e of t.hl > 16 ? [-1, 1] : [0]) {
        const a = e * (t.hl - la / 2 - 1.5);
        const at = (da, db) => [t.cx + t.ux * (a + da) + t.vx * db, t.cy + t.uy * (a + da) + t.vy * db];
        if (![[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([p, r]) => pointInRing(...at((p * la) / 2, (r * lb) / 2), ring))) continue;
        const c = at(0, 0);
        this.ahuMatrices.push(new THREE.Matrix4().compose(new THREE.Vector3(c[0], z.h + 1.75, -c[1]), q, new THREE.Vector3(la, 3.5, lb)));
      }
    }
  }

  // ---------------------------------------------------------------- academic core
  // Modelled after the KPF / ArchDaily photographs, Esri World Imagery and the 3DGS capture (references only): white
  // sun-shading trays at every slab with close-set vertical fins, recessed curtain-wall glass, a flat roof at full height
  // along the whole wing, and plant rooms and stair cores on the roof where the capture's height map shows them.
  buildWing(outer, top, key) {
    // Six storeys up to the roof at `top` (chinanews: about 31.5 m; the 3DGS height map puts the roof at 32-33 m along the
    // whole wing, so there are no terraces stepping down toward the hub). The two lowest storeys are 4.8 m (W1's High Bay
    // spans them); the four above share the rest.
    const LOW = 4.8, floors = 6;
    const zAt = (f) => (f <= 2 ? f * LOW : 2 * LOW + ((f - 2) * (top - 2 * LOW)) / (floors - 2));
    const F = this.F.labglass;
    const ring = ccwRing(tidyRing(outer, 0.8));
    const o = obb(ring);
    const hc = this.hubCentre || [0, 0];
    const side = ((hc[0] - o.cx) * o.ux + (hc[1] - o.cy) * o.uy) > 0 ? 1 : -1;
    const ax = o.ux * side, ay = o.uy * side; // toward the hub end of the wing
    const GLASS = -1.0, TRAY_IN = -1.1, TRAY_OUT = 0.35;
    // An interior shown inside the wing (W1's High Bay) takes the two lowest storeys of the hub-end block. The
    // storeys above are kept in their own meshes, so that the cutaway view can lift them off.
    const inner = this.hosted.get(key);
    const low = { body: [], white: [] };
    const high = inner ? { body: [], white: [], mech: [], ahu: [] } : low;
    let topRing = ring;
    for (let f = 0; f < floors; f++) {
      const z0 = zAt(f), z1 = zAt(f + 1), last = f === floors - 1;
      const S = f >= 2 ? high : low;
      const fp = ring;
      let glass = insetRing(fp, -GLASS);
      if (inner && f < 2) glass = ccwRing(clipHalfPlane(glass, o.cx + ax * HALL_CUT, o.cy + ay * HALL_CUT, -ax, -ay));
      S.body.push(prismGeometry({ outer: glass, top: z1, roofGroup: 1, roofTile: 10,
        bands: [{ z0, z1: 'top', group: 0, moduleW: F.moduleW, floorH: z1 - z0, vBase: z0 }] }));
      // projecting tray at the slab with a louvre fascia along its edge; on the roof it is the parapet
      edgeBoxes(fp, S.white, TRAY_IN, TRAY_OUT, z1 - 0.45, last ? z1 + 1.1 : z1);
      if (!last) edgeBoxes(fp, S.white, TRAY_OUT - 0.28, TRAY_OUT, z1, z1 + 0.85);
      // close-set vertical fins on the long facades (the ground floor stays open)
      if (f >= 1) {
        finsAlong(fp, S.white, { spacing: 1.25, thick: 0.2, n0: GLASS, n1: TRAY_OUT - 0.3, z0, z1: z1 - 0.45,
          keep: (dx, dy, len) => len > 9 && Math.abs(dx * o.ux + dy * o.uy) > 0.85 });
      }
      topRing = fp;
    }
    this.addMesh(mergeByGroup(low.body), [this.facadeMat('labglass'), this.M.labRoof.clone()], key);
    this.register(key, this.instanced(low.white, this.bmat(this.M.white)), false);
    if (!inner) { this.roofPlant(topRing, top, ax, ay); return; }

    const upper = this.addMesh(mergeByGroup(high.body), [this.facadeMat('labglass'), this.M.labRoof.clone()], key);
    upper.userData.edges = 'cut';
    const shade = this.instanced(high.white, this.bmat(this.M.white));
    this.register(key, shade, false);
    this.roofPlant(topRing, top, ax, ay, high);
    this.cutaway.push(upper, shade, ...[[high.mech, this.M.mech], [high.ahu, this.M.ahu]]
      .map(([list, mat]) => this.instanced(list, mat, this.groups.details)).filter(Boolean));
    const hb = buildHighBay(this, { key: inner.key, host: key, ring, o, ax, ay, cut: HALL_CUT });
    this.cutaway.push(...hb.cutaway);
    this.interiors.push(hb.walk);
    this.walkItems.get(key)?.holes.push(...hb.walk.holes);
    this.walkSpawns.set(inner.key, hb.spawn);
    this.views.set(inner.key, hb.view);
    this.anchors.set(inner.key, hb.anchor);
    this.addFootprint(inner.key, hb.footprint);
  }

  /** Instanced unit boxes (trays, fins, plant) from a list of matrices. */
  instanced(list, mat, parent = this.groups.buildings) {
    if (!list.length) return null;
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, list.length);
    list.forEach((m, i) => im.setMatrixAt(i, m));
    im.castShadow = im.receiveShadow = true;
    parent.add(im);
    return im;
  }

  /** Cutaway view of an interior: hides the storeys and ceiling above it. Returns true when something changed. */
  setCutaway(on) {
    on = !!on;
    if (on === this.cutawayOn) return false;
    this.cutawayOn = on;
    for (const obj of this.cutaway) obj.visible = !on;
    if (this.edgeSets?.cut) this.edgeSets.cut.visible = !on;
    return true;
  }

  /**
   * Rooftop plant (satellite, photos and the 3DGS height map: about 5.5 m above the roof over a stretch near the outer end
   * and another a little toward the hub from the middle, a stair core about 7 m high at the outer end), units and ducts.
   */
  roofPlant(ring, z, ax, ay, lists = null) {
    const mech = lists?.mech || this.mechMatrices, ahu = lists?.ahu || this.ahuMatrices;
    const t = obb(ring);
    const s = t.ux * ax + t.uy * ay > 0 ? 1 : -1; // +1: t's long axis points to the hub
    const q = new THREE.Quaternion().setFromAxisAngle(_UP, t.angle);
    const at = (a, b) => [t.cx + t.ux * a + t.vx * b, t.cy + t.uy * a + t.vy * b];
    const place = (list, a, b, la, lb, h) => {
      const ok = [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([p, r]) => {
        const c = at(a + (p * la) / 2, b + (r * lb) / 2);
        return pointInRing(c[0], c[1], ring);
      });
      if (!ok) return;
      const c = at(a, b);
      list.push(new THREE.Matrix4().compose(new THREE.Vector3(c[0], z + h / 2, -c[1]), q, new THREE.Vector3(la, h, lb)));
    };
    const W = t.hw * 2;
    place(mech, -s * t.hl * 0.72, 0, t.hl * 0.28, W * 0.66, 5.6);
    place(mech, s * t.hl * 0.17, 0, t.hl * 0.22, W * 0.6, 5.6);
    place(mech, -s * (t.hl - 4.5), 0, 6, W * 0.42, 7.2);
    for (let i = 0; i < 4; i++) place(ahu, -s * t.hl * (0.38 - i * 0.12), -t.hw * 0.5, 4.6, 2.8, 2.2);
    place(ahu, -s * t.hl * 0.2, t.hw * 0.25, t.hl * 0.55, 1.1, 1.1);
  }

  /** Glazed volume with white fascia bands at the slab and roof edges (hub, concourse links, drum). */
  bandedBlock(ring, holes, { z0 = 0, roofZ, inset = 1.4, bands, key, roofMat = null }) {
    const core = insetRing(ring, inset);
    const F = this.F.hubglass;
    const mats = [this.facadeMat('hubglass')];
    if (roofMat) mats.push(roofMat);
    this.addMesh(prismGeometry({ outer: core, holes: holes.map(cwRing), top: roofZ, roofGroup: roofMat ? 1 : undefined,
      bands: [{ z0, z1: 'top', group: 0, moduleW: F.moduleW, floorH: F.floorH, vBase: 0 }] }), mats, key);
    const geos = bands.map(([a, b]) => bandGeometry(ring, core, a, b, { innerFrom: b > roofZ ? roofZ : null }));
    this.addMesh(mergeByGroup(geos), this.bmat(this.M.white), key);
    return core;
  }

  buildLink(outer, top, key) {
    if (top >= 20) { this.buildConcourse(outer, top, key); return; }
    const ring = ccwRing(tidyRing(outer, 0.5));
    const roofZ = Math.max(6, top - 0.4);
    this.bandedBlock(ring, [], { roofZ, inset: 1.0, bands: [[4.3, 5.9], [roofZ - 1.1, roofZ + 0.8]], key, roofMat: this.M.labRoof.clone() });
  }

  /**
   * Block between the inner ends of two wings. The 3DGS capture shows these at the wings' full height (roof about 32 m),
   * so with the wings' inner ends they form the two academic concourses KPF describes; storeys, recessed glass and white
   * trays follow the wings. Sides that abut another building get trays but no fascia, fins or parapet, and the trays sit
   * a few centimetres below the wing's so that the two never share a face.
   */
  buildConcourse(outer, top, key) {
    const LOW = 4.8, floors = 6;
    const zAt = (f) => (f <= 2 ? f * LOW : 2 * LOW + ((f - 2) * (top - 2 * LOW)) / (floors - 2));
    const F = this.F.labglass;
    const ring = ccwRing(tidyRing(outer, 0.8));
    const n = ring.length;
    const others = this.GEO.buildings.map((b) => b.outer);
    const open = ring.map((a, i) => { // fewer than half of five points 0.6 m outside the edge fall in another building
      const b = ring[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      let hits = 0;
      for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        const x = a[0] + dx * t + (dy / l) * 0.6, y = a[1] + dy * t - (dx / l) * 0.6;
        if (others.some((r) => pointInRing(x, y, r))) hits++;
      }
      return hits < 3;
    });
    const body = [], white = [];
    for (let f = 0; f < floors; f++) {
      const z0 = zAt(f), z1 = zAt(f + 1), last = f === floors - 1;
      body.push(prismGeometry({ outer: insetRing(ring, 1.0), top: z1, roofGroup: 1, roofTile: 10,
        bands: [{ z0, z1: 'top', group: 0, moduleW: F.moduleW, floorH: z1 - z0, vBase: z0 }] }));
      for (let i = 0; i < n; i++) {
        const a = ring[i], b = ring[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (len < 0.3) continue;
        const dx = (b[0] - a[0]) / len, dy = (b[1] - a[1]) / len;
        boxAlong(white, a[0], a[1], dx, dy, -0.35, len + 0.35, -1.1, 0.35, z1 - 0.51, last && open[i] ? z1 + 1.04 : z1 - 0.06);
        if (!open[i]) continue;
        if (!last) boxAlong(white, a[0], a[1], dx, dy, -0.35, len + 0.35, 0.07, 0.35, z1 - 0.06, z1 + 0.79);
        if (f >= 1 && len > 9) { // close-set vertical fins, as on the wings
          const count = Math.floor((len - 1.8) / 1.25) + 1, start = (len - (count - 1) * 1.25) / 2;
          for (let k = 0; k < count; k++) {
            const t = start + k * 1.25;
            boxAlong(white, a[0], a[1], dx, dy, t - 0.1, t + 0.1, -1.0, 0.05, z0, z1 - 0.51);
          }
        }
      }
    }
    this.addMesh(mergeByGroup(body), [this.facadeMat('labglass'), this.M.labRoof.clone()], key);
    this.register(key, this.instanced(white, this.bmat(this.M.white)), false);
  }

  /** Central hub (KPF photos + satellite): banded glass podium with a landscaped roof, drum, lantern, oculus. */
  buildHub(outer, holes, top, key) {
    const ring = ccwRing(outer);
    const hs = holes.map(ccwRing).sort((a, b) => ringArea(a) - ringArea(b));
    const oculus = hs.length > 1 ? hs[0] : null, lantern = hs.length > 1 ? hs[1] : hs[0] || null;
    const ROOF = Math.max(8.5, top + 0.1);
    this.hubRoof = ROOF; // the arms' roof gardens continue at this level (buildBridges)
    const core = this.bandedBlock(ring, oculus ? [oculus] : [], { roofZ: ROOF, inset: 1.6, bands: [[4.3, 5.9], [ROOF - 1.1, ROOF + 0.8]], key });
    // landscaped roof, painted in plan
    const roof = flatGeometry(core, oculus ? [oculus] : [], ROOF);
    const b = bbox(ring), PPM = 6;
    const minX = b.minX - 2, maxY = b.maxY + 2, W = b.maxX - b.minX + 4, H = b.maxY - b.minY + 4;
    { const p = roof.attributes.position, uv = roof.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - minX) / W, (-p.getZ(i) - (maxY - H)) / H); }
    const tex = makePlanTexture(Math.round(W * PPM), Math.round(H * PPM), (g) => this.paintHubRoof(g, ring, core, oculus, minX, maxY, PPM));
    this.addMesh(roof, std({ map: tex, color: '#ffffff', roughness: 0.92 }), key);
    if (oculus) this.addMesh(bandGeometry(offsetRing(oculus, 0.8), oculus, ROOF, ROOF + 1.1, { bottom: false, innerFrom: ROOF }), this.bmat(this.M.white), key);

    // drum (lecture-hall rotunda) rising two tiers above the platform, with a finned lantern at its centre
    const D = HUB_PLAN.drum, DT = ROOF + 5; // 3DGS height map: drum about 17 m, its centre about 22 m
    if (pointInRing(D.c[0], D.c[1], ring)) {
      const drum = ellipseRing(D.c[0], D.c[1], D.r - 0.4, D.r - 0.4, 0, 72);
      const dcore = this.bandedBlock(drum, [], { z0: ROOF, roofZ: DT, inset: 1.3, bands: [[ROOF + 3.0, ROOF + 4.4], [DT - 1.0, DT + 0.7]], key });
      this.addMesh(flatGeometry(dcore, lantern ? [lantern] : [], DT, 1 / 12), this.M.greenRoof.clone(), key);
      if (lantern && pointInRing(...ringCentroid(lantern), dcore)) {
        const L = this.F.lantern;
        this.addMesh(prismGeometry({ outer: lantern, top: DT + 4.6, roofGroup: 1,
          bands: [{ z0: ROOF, z1: 'top', group: 0, moduleW: L.moduleW, floorH: L.floorH, vBase: 0 }] }),
        [this.facadeMat('lantern'), this.M.roof.clone()], key);
      }
    }
    // amphitheatre seating stepping up toward the south rim of the south-west lobe
    const A = HUB_PLAN.amphi, seats = [];
    if (pointInRing(A.c[0], A.c[1], ring)) {
      for (let i = 0; i < 5; i++) {
        const r0 = 3.6 + i * 1.6, r1 = r0 + 1.6, h = 0.42 * (i + 1);
        const sh = new THREE.Shape();
        sh.absarc(0, 0, r1, Math.PI * 1.08, Math.PI * 1.92, false);
        sh.absarc(0, 0, r0, Math.PI * 1.92, Math.PI * 1.08, true);
        const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 24 });
        g.rotateX(-Math.PI / 2);
        g.translate(A.c[0], ROOF, -A.c[1]);
        seats.push(asGroup(g, 0));
      }
      this.addMesh(mergeByGroup(seats), this.bmat(this.M.timber), key);
    }
    // tensile canopy over the small north-east lobe
    const C = HUB_PLAN.canopy;
    if (pointInRing(C.c[0], C.c[1], ring)) {
      const parts = [];
      const cone = new THREE.ConeGeometry(C.r, 3.0, 8, 1, true);
      cone.translate(C.c[0], ROOF + 4.6, -C.c[1]);
      this.addMesh(cone, this.bmat(this.M.membrane), key);
      const mast = new THREE.CylinderGeometry(0.18, 0.18, 7.0, 8);
      mast.translate(C.c[0], ROOF + 3.5, -C.c[1]);
      parts.push(mast);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const post = new THREE.CylinderGeometry(0.1, 0.1, 3.1, 6);
        post.translate(C.c[0] + Math.sin(a) * C.r, ROOF + 1.55, -C.c[1] + Math.cos(a) * C.r); // at the cone's corners
        parts.push(post);
      }
      this.addMesh(mergeByGroup(parts.map((g) => asGroup(g, 0))), this.bmat(this.M.white), key);
    }
    const c = ringCentroid(ring);
    this.anchors.set(key, { x: c[0], y: c[1], h: ROOF + 5 });
  }

  /** Plan of the hub roof: planted rim, paved promenade, lawns, two round lawns ringed by paths, oculus lawn. */
  paintHubRoof(g, ring, core, oculus, minX, maxY, ppm) {
    const P = (x, y) => [(x - minX) * ppm, (maxY - y) * ppm];
    const poly = (r) => { g.beginPath(); r.forEach((p, i) => { const [X, Y] = P(p[0], p[1]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.closePath(); };
    const ell = (cx, cy, rx, ry, rot = 0) => { const [X, Y] = P(cx, cy); g.beginPath(); g.ellipse(X, Y, rx * ppm, ry * ppm, -rot, 0, Math.PI * 2); };
    g.fillStyle = '#8eab6b'; poly(ring); g.fill();                          // planting along the parapet
    g.fillStyle = '#d7d4cc'; poly(insetRing(core, 2.6)); g.fill();          // paved promenade
    g.strokeStyle = 'rgba(120,110,95,0.18)'; g.lineWidth = 0.25 * ppm; poly(insetRing(core, 2.6)); g.stroke();
    for (const [x, y, rx, ry, rot] of HUB_PLAN.lawns) { g.fillStyle = '#93b46f'; ell(x, y, rx, ry, rot); g.fill(); }
    for (const t of HUB_PLAN.tracks) { // round lawns ringed by paths (3DGS capture; earlier read as running tracks)
      g.fillStyle = '#dcd6c8'; ell(t.c[0], t.c[1], t.rx, t.ry, t.rot); g.fill();
      g.fillStyle = '#8fb26a'; ell(t.c[0], t.c[1], t.rx - 2.0, t.ry - 2.0, t.rot); g.fill();
      g.strokeStyle = '#d8d0bd'; g.lineWidth = 1.2 * ppm; g.beginPath();
      const [X, Y] = P(t.c[0], t.c[1]), r = (t.rx - 3) * ppm;
      g.moveTo(X - r, Y + r * 0.2); g.bezierCurveTo(X - r * 0.3, Y - r * 0.6, X + r * 0.3, Y + r * 0.6, X + r, Y - r * 0.2); g.stroke();
      g.fillStyle = '#6f9752';
      for (let k = 0; k < 4; k++) { const a = k * 1.7 + t.rot; ell(t.c[0] + Math.cos(a) * t.rx * 0.45, t.c[1] + Math.sin(a) * t.ry * 0.4, 1.3, 1.1); g.fill(); }
    }
    if (oculus) {
      const [cx, cy] = ringCentroid(oculus), o = obb(oculus);
      g.fillStyle = '#e4e0d6'; ell(cx, cy, o.hl + 5.5, o.hw + 5.5, o.angle); g.fill();
      g.fillStyle = '#90b16c'; ell(cx, cy, o.hl + 4.2, o.hw + 4.2, o.angle); g.fill();
    }
    const A = HUB_PLAN.amphi, C = HUB_PLAN.canopy;
    g.fillStyle = '#cfc9bd'; ell(A.c[0], A.c[1], A.r - 1.2, A.r - 1.2); g.fill();
    g.fillStyle = '#dedad1'; ell(C.c[0], C.c[1], C.r + 1.5, C.r + 1.5); g.fill();
    // fine grain so the roof does not look flat-shaded (a small tiled noise, no read-back of the big canvas)
    const nc = document.createElement('canvas');
    nc.width = nc.height = 96;
    const ng = nc.getContext('2d'), img = ng.createImageData(96, 96);
    let s = 99;
    for (let i = 0; i < img.data.length; i += 4) {
      s = (s * 16807) % 2147483647;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 96 + (s / 2147483647) * 64;
      img.data[i + 3] = 255;
    }
    ng.putImageData(img, 0, 0);
    g.globalCompositeOperation = 'overlay';
    g.globalAlpha = 0.35;
    g.fillStyle = g.createPattern(nc, 'repeat');
    g.fillRect(0, 0, g.canvas.width, g.canvas.height);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  // ---------------------------------------------------------------- elevated links
  /**
   * Links measured from the 3DGS capture (bridges.js), drawn after the ArchDaily / KPF photographs. 'arm': one of
   * the hub's walkways to the concourses: an open ground floor on round columns, a covered walkway with glass balustrades
   * on the second floor, and a planted roof with a path at the level of the hub's roof garden. 'walk': the same covered
   * walkway under a plain roof. 'glass': an enclosed glazed corridor between white slab edges. The links belong to a
   * feature for picking but leave its camera framing and modelled height alone.
   */
  buildBridges() {
    const hubRoof = this.hubRoof ?? 12.1;
    const sets = new Map(); // key -> geometry lists by material
    const set = (key) => {
      if (!sets.has(key)) sets.set(key, { white: [], ceil: [], glass: [], floor: [], garden: [] });
      return sets.get(key);
    };
    const boxes = [], panes = []; // instanced: white parapets and handrails; glass balustrade panes
    const column = (out, x, y, r, z0, z1) => {
      const g = new THREE.CylinderGeometry(r, r, z1 - z0, 12, 1, true);
      g.translate(x, (z0 + z1) / 2, -y);
      out.push(asGroup(g, 0));
    };
    // walls of a slab between z0 and z1 and, given a list, its underside (the top is drawn separately or hidden)
    const slab = (S, ring, z0, z1, under) => {
      S.white.push(asGroup(prismGeometry({ outer: ring, top: z1, bands: [{ z0, z1: 'top', group: 0, moduleW: 4, floorH: 4 }] }), 0));
      if (under) under.push(asGroup(flipFaces(flatGeometry(ring, [], z0)), 0));
    };
    const inBuilding = (x, y) => this.walkBlockers.query(x, y).some((it) => pointInPolygon(x, y, it.ring, it.holes));
    for (const br of BRIDGES) {
      const S = set(br.key);
      const ring = stripRing(br.line, br.w);
      // the two long sides as edges of the CCW outline (outward on their right); the ends lie inside the buildings
      const m = br.line.length, sides = [];
      for (let i = 0; i < m - 1; i++) sides.push([ring[i], ring[i + 1]], [ring[2 * m - 2 - i], ring[2 * m - 1 - i]]);
      const along = (n0, n1, z0, z1, out) => {
        for (const [a, b] of sides) {
          const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (len > 0.3) boxAlong(out, a[0], a[1], (b[0] - a[0]) / len, (b[1] - a[1]) / len, 0, len, n0, n1, z0, z1);
        }
      };
      let length = 0;
      for (let i = 1; i < m; i++) length += Math.hypot(br.line[i][0] - br.line[i - 1][0], br.line[i][1] - br.line[i - 1][1]);
      // columns along both sides, `off` m from the centreline, evenly spaced, none inside a building
      const posts = (step, off, fn) => {
        const count = Math.max(1, Math.round(length / step)), d = length / count;
        for (const p of sampleAlong(br.line, d, d / 2)) {
          for (const s of [-1, 1]) {
            const x = p.x - p.dy * off * s, y = p.y + p.dx * off * s;
            if (!inBuilding(x, y)) fn(x, y);
          }
        }
      };
      this.addBlocker(ring, 1.0, this.blockers); // no decorative trees under the links
      if (br.kind === 'glass') {
        const roofTop = br.top - 0.3, roof0 = roofTop - 0.85, deck = br.deck, G = this.F.hubglass;
        slab(S, ring, deck - 0.85, deck, S.white);
        S.glass.push(asGroup(prismGeometry({ outer: insetRing(ring, 0.18), top: roof0,
          bands: [{ z0: deck, z1: 'top', group: 0, moduleW: G.moduleW, floorH: roof0 - deck, vBase: deck }] }), 0));
        slab(S, ring, roof0, roofTop);
        S.floor.push(asGroup(flatGeometry(ring, [], roofTop, 1 / 10), 0));
        along(-0.22, 0, roofTop - 0.01, roofTop + 0.4, boxes);
        this.aoCasters.push({ ring, h: 3, alpha: 0.25 });
        continue;
      }
      // covered walkway. The arms keep just below the hub's white bands (4.3-5.9 m and the roof edge) so that no faces
      // coincide where they run into the hub.
      const arm = br.kind === 'arm';
      const deck = arm ? 5.85 : br.deck, deck0 = arm ? 4.25 : deck - 0.9;
      const roofTop = arm ? hubRoof - 0.02 : br.top - 0.4, roof0 = roofTop - (arm ? 1.14 : 0.75);
      slab(S, ring, deck0, deck, S.ceil);
      S.floor.push(asGroup(flatGeometry(ring, [], deck, 1 / 10), 0));
      slab(S, ring, roof0, roofTop, S.ceil);
      if (arm) { // planted roof with a path down the middle, one surface
        const a = newArrays();
        ribbonArrays(br.line, br.w - 0.5, roofTop, a);
        S.garden.push(asGroup(arraysToGeometry(a), 0));
      } else S.floor.push(asGroup(flatGeometry(ring, [], roofTop, 1 / 10), 0));
      along(-0.26, 0, roofTop - 0.01, roofTop + (arm ? 0.76 : 0.4), boxes); // roof parapets
      along(-0.32, -0.28, deck, deck + 1.05, panes); // glass balustrades with a handrail
      along(-0.36, -0.24, deck + 1.05, deck + 1.12, boxes);
      const r0 = arm ? 0.35 : 0.3;
      posts(9, br.w / 2 - 1.1, (x, y) => {
        column(S.white, x, y, r0, 0, deck0);
        this.addBlocker([[x - r0, y - r0], [x + r0, y - r0], [x + r0, y + r0], [x - r0, y + r0]], 0, this.walkBlockers, [], { top: deck0 });
      });
      posts(6, br.w / 2 - 0.45, (x, y) => column(S.white, x, y, 0.13, deck, roof0));
      this.aoCasters.push({ ring, h: 3, alpha: 0.4 });
    }
    for (const [key, S] of sets) {
      const parts = [
        [S.white, this.bmat(this.M.white)], [S.ceil, this.bmat(this.M.ceil, { lit: true })], [S.floor, this.M.labRoof.clone()],
        [S.glass, this.facadeMat('hubglass')], [S.garden, this.M.roofPath.clone()],
      ];
      for (const [list, mat] of parts) {
        if (!list.length) continue;
        this.register(key, this.addMesh(mergeByGroup(list), mat, null), true, false);
      }
    }
    const shade = this.instanced(boxes, this.bmat(this.M.white));
    if (shade) shade.userData.edges = null;
    const glass = this.instanced(panes, this.M.rail);
    if (glass) { glass.castShadow = false; glass.renderOrder = 2; }
  }

  buildRoofDetails() {
    const unit = new THREE.BoxGeometry(1, 1, 1);
    for (const [list, mat] of [[this.mechMatrices, this.M.mech], [this.ahuMatrices, this.M.ahu],
      [this.parapetMatrices, this.bmat(this.M.white)]]) {
      if (!list.length) continue;
      const im = new THREE.InstancedMesh(unit, mat, list.length);
      list.forEach((m, i) => im.setMatrixAt(i, m));
      im.castShadow = true; im.receiveShadow = true;
      this.groups.details.add(im);
    }
  }

  /** Library (KPF / photos / satellite): finned facade, arch over the canal, oval "eye", rooftop volumes. */
  buildLibrary(outer, top, key) {
    const ring = ccwRing(outer);
    const F = this.F.libfin;
    const facade = this.facadeMat('libfin');
    const roof = this.M.roof.clone();
    const baseH = 10.5;
    const AI = 7.2, HI = 6.4, AS = 10.8, HS = 9.2, AO = 12.0; // arch opening, white shell, clad gate block
    const [ox, oy] = CANAL.point(0);
    const ts = lineRingIntersections(ox, oy, CANAL.ux, CANAL.uy, ring);
    const fband = (z0) => [{ z0, z1: 'top', group: 0, moduleW: F.moduleW, floorH: F.floorH, vBase: 0 }];
    if (ts.length < 2) { // fallback: plain block
      this.addMesh(prismGeometry({ outer: ring, top, bands: fband(0), roofGroup: 1 }), [facade, roof], key);
      return;
    }
    const t1 = ts[0], t2 = ts[ts.length - 1];
    const D = t2 - t1, tm = (t1 + t2) / 2;
    const M = [ox + CANAL.ux * tm, oy + CANAL.uy * tm];
    const nx = -CANAL.uy, ny = CANAL.ux; // left normal of the canal direction
    // upper volume spans the canal
    this.addMesh(prismGeometry({ outer: ring, top, bands: fband(baseH), roofGroup: 1 }), [facade, roof], key);
    // two legs on both banks (facade texture continues from the upper volume)
    for (const s of [1, -1]) {
      const leg = clippedPart(ring, M[0] + nx * AO * s, M[1] + ny * AO * s, nx * s, ny * s);
      if (leg) this.addMesh(prismGeometry({ outer: leg.ring, startDist: leg.startDist, top: baseH, bands: fband(0) }), [facade], key);
    }
    // local frame of the canal crossing: x across the canal, y up, z along the canal
    const uW = new THREE.Vector3(nx, 0, -ny), wW = new THREE.Vector3().crossVectors(uW, _UP);
    const frame = (depth) => new THREE.Matrix4().makeBasis(uW, _UP, wW).setPosition(M[0] - CANAL.ux * depth / 2, 0, -(M[1] - CANAL.uy * depth / 2));
    // clad gate block with the arch opening (KPF: "the arch incorporated into the base of the building")
    const gate = new THREE.Shape();
    gate.moveTo(-AO, 0); gate.lineTo(-AI, 0);
    gate.absellipse(0, 0, AI, HI, Math.PI, 0, true);
    gate.lineTo(AO, 0); gate.lineTo(AO, baseH); gate.lineTo(-AO, baseH); gate.closePath();
    const gg = new THREE.ExtrudeGeometry(gate, { depth: D + 0.2, bevelEnabled: false, curveSegments: 28 });
    { // facade u of both faces continues the perimeter distance of the ring where the canal crosses it
      const h1 = ringHit(ring, ox, oy, CANAL.ux, CANAL.uy, t1), h2 = ringHit(ring, ox, oy, CANAL.ux, CANAL.uy, t2);
      const face = (h) => ({ d: h.dist, s: h.ex * nx + h.ey * ny > 0 ? 1 : -1, c: (M[0] - h.px) * nx + (M[1] - h.py) * ny });
      const f1 = face(h1), f2 = face(h2);
      const p = gg.attributes.position, n = gg.attributes.normal, uv = gg.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const nz = n.getZ(i), f = nz < -0.9 ? f1 : nz > 0.9 ? f2 : null;
        if (f) uv.setXY(i, (f.d + f.s * (p.getX(i) + f.c)) / F.moduleW, p.getY(i) / F.floorH);
        else uv.setXY(i, 0.75, 0.5);
      }
    }
    gg.applyMatrix4(frame(D + 0.2));
    this.addMesh(gg, this.facadeMat('libfin'), key);
    // white arch shell standing proud of both facades
    const shell = new THREE.Shape();
    shell.moveTo(-AS, 0);
    shell.absellipse(0, 0, AS, HS, Math.PI, 0, true);
    shell.lineTo(AI - 0.06, 0);
    shell.absellipse(0, 0, AI - 0.06, HI - 0.06, 0, Math.PI, false);
    shell.closePath();
    const sg = new THREE.ExtrudeGeometry(shell, { depth: D + 1.4, bevelEnabled: false, curveSegments: 32 });
    sg.applyMatrix4(frame(D + 1.4));
    this.addMesh(sg, this.bmat(this.M.arch), key);

    const o = obb(ring);
    const across = (u) => { // facade points across the bar at long-axis position u
      const px = o.cx + o.ux * u, py = o.cy + o.uy * u;
      const v = lineRingIntersections(px, py, o.vx, o.vy, ring);
      return v.length >= 2 ? { px, py, v0: v[0], v1: v[v.length - 1] } : null;
    };
    // the oval "eye" in the western part of the bar, framed on both long facades
    const eu = (o.ux < 0 ? 1 : -1) * o.hl * 0.5, e = across(eu);
    if (e) {
      const parts = [], glass = [];
      for (const v of [e.v0, e.v1]) {
        const h = ringHit(ring, e.px, e.py, o.vx, o.vy, v); // follow the curved facade: its local edge direction
        const nW = new THREE.Vector3(h.ey, 0, h.ex); // outward (right-hand) normal (ey, -ex) in world axes
        const xW = new THREE.Vector3(nW.z, 0, -nW.x);
        const basis = new THREE.Matrix4().makeBasis(xW, _UP, nW).setPosition(h.px, 12.6, -h.py);
        const fr = new THREE.Shape();
        fr.absellipse(0, 0, 5.9, 3.1, 0, Math.PI * 2, false);
        fr.holes.push(new THREE.Path().absellipse(0, 0, 5.2, 2.45, 0, Math.PI * 2, true));
        const fg = new THREE.ExtrudeGeometry(fr, { depth: 1.1, bevelEnabled: false, curveSegments: 40 });
        fg.translate(0, 0, -0.4);
        fg.applyMatrix4(basis);
        parts.push(asGroup(fg, 0));
        const disc = new THREE.ShapeGeometry(new THREE.Shape().absellipse(0, 0, 5.25, 2.5, 0, Math.PI * 2, false), 40);
        disc.translate(0, 0, 0.12);
        disc.applyMatrix4(basis);
        glass.push(asGroup(disc, 0));
      }
      this.addMesh(mergeByGroup(parts), this.bmat(this.M.arch), key);
      this.addMesh(mergeByGroup(glass), this.bmat(this.M.skylight), key);
    }
    // rooftop: two rounded plant / reading-room volumes at the ends and an oval skylight in the middle
    const P = this.F.pent;
    for (const sgn of [1, -1]) {
      const c = across(sgn * (o.hl - 15));
      if (!c) continue;
      const vm = (c.v0 + c.v1) / 2, hw = Math.min(9, (c.v1 - c.v0) / 2 - 3);
      const pr = roundedRectRing(c.px + o.vx * vm, c.py + o.vy * vm, o.ux, o.uy, 11.5, hw, 4.5);
      this.addMesh(prismGeometry({ outer: ccwRing(pr), top: top + 4.4, roofGroup: 1,
        bands: [{ z0: top, z1: 'top', group: 0, moduleW: P.moduleW, floorH: P.floorH, vBase: top }] }), [this.facadeMat('pent'), this.M.roof.clone()], key);
    }
    const m = across(0);
    if (m) {
      const vm = (m.v0 + m.v1) / 2;
      const sky = ellipseRing(m.px + o.vx * vm, m.py + o.vy * vm, 7.5, 4.2, o.angle, 40);
      this.addMesh(bandGeometry(offsetRing(sky, 0.7), sky, top, top + 0.9, { bottom: false, innerFrom: top }), this.bmat(this.M.white), key);
      this.addMesh(flatGeometry(sky, [], top + 0.55), this.bmat(this.M.skylight), key);
    }
  }

  /**
   * Administration building, measured from the 3DGS capture (elevation and height map) and checked against KPF: a curved bar
   * of seven storeys (tall lobby, five office floors, a tall glazed top floor) around the plaza. On the gate axis a gateway
   * opening runs through it under the two top storeys (timber soffit); the west end steps down in planted terraces, both
   * ends finish in a single-storey wing, and two plant rooms stand on the roof. Facade: white slab bands and white fins.
   */
  buildAdmin(outer, holes, top, key) {
    const ring = ccwRing(tidyRing(outer, 0.5));
    const F = this.F.admin;
    const SL = [0, 6.3, 10.9, 15.4, 20.0, 24.6, 29.1, Math.max(top, 30)]; // slab levels
    const [cx, cy] = circleCentre(ring);
    const D2R = Math.PI / 180;
    const left = (r, deg) => clipHalfPlane(r, cx, cy, -Math.sin(deg * D2R), Math.cos(deg * D2R)); // angles in (deg, deg + 180)
    const right = (r, deg) => clipHalfPlane(r, cx, cy, Math.sin(deg * D2R), -Math.cos(deg * D2R)); // angles in (deg - 180, deg)
    const sector = (a0, a1) => right(left(ring, a0), a1);
    // gateway: a passage 20 m wide on the axis from the plaza centre through the middle of the bar
    const c = ringCentroid(ring), ax = Math.atan2(c[1] - cy, c[0] - cx), mx = -Math.sin(ax), my = Math.cos(ax), GW = 10;
    const side = (r, s) => clipHalfPlane(r, cx + mx * GW * s, cy + my * GW * s, mx * s, my * s); // beyond the passage, s = +-1
    const strip = (r) => clipHalfPlane(clipHalfPlane(r, cx + mx * GW, cy + my * GW, -mx, -my), cx - mx * GW, cy - my * GW, mx, my);
    // angles in degrees from east around the arc centre, measured on the height map and moved by the building's footprint
    // offset against the capture (about 2.9 m)
    const main = sector(-21, 109.5);
    const parts = [ // [ring, z0, roof slab index, green roof]
      [sector(-90, -21), 0, 1, false], [side(main, 1), 0, 7, false], [side(main, -1), 0, 7, false],
      [strip(main), SL[5], 7, false], // spans over the gateway
      [sector(109.5, 130), 0, 5, true], [sector(130, 138.5), 0, 3, true], [sector(138.5, 200), 0, 1, true],
    ].filter(([r]) => r.length >= 3 && Math.abs(ringArea(r)) > 8).map(([r, z0, k, g]) => [ccwRing(tidyRing(r, 0.2)), z0, k, g]);
    const bands = (z0, k) => SL.slice(0, k).map((z, i) => ({ z0: z, z1: SL[i + 1], group: 0, moduleW: F.moduleW, floorH: SL[i + 1] - z, vBase: z }))
      .filter((b) => b.z1 > z0 + 0.01).map((b) => ({ ...b, z0: Math.max(b.z0, z0) }));
    const geo = { plain: [], green: [] };
    const white = [], fins = [];
    for (const [r, z0, k, green] of parts) {
      geo[green ? 'green' : 'plain'].push(prismGeometry({ outer: r, top: SL[k], bands: bands(z0, k), roofGroup: 1 }));
      for (let f = 1; f <= k; f++) {
        const z = SL[f], last = f === k;
        if (z <= z0 + 0.01) continue;
        edgeBoxes(r, white, -0.15, last ? 0.35 : f % 3 === 2 ? 1.4 : 0.6, z - 0.45, last ? z + 1.0 : z);
        if (f >= 2 && f <= 6) finsAlong(r, fins, { spacing: 2.25, thick: 0.28, n0: 0, n1: 0.55, z0: SL[f - 1], z1: z - 0.45, margin: 0.8 });
      }
    }
    const mats = (roof) => [this.facadeMat('admin'), roof];
    if (geo.plain.length) this.addMesh(mergeByGroup(geo.plain), mats(this.M.roof.clone()), key);
    if (geo.green.length) this.addMesh(mergeByGroup(geo.green), mats(this.M.greenRoof.clone()), key);
    const bridge = parts.find((p) => p[1] > 0);
    if (bridge) {
      const sof = flatGeometry(bridge[0], [], SL[5] - 0.02), sp = sof.attributes.position, suv = sof.attributes.uv;
      for (let i = 0; i < sp.count; i++) { // battens across the passage, four 15 cm slats per tile
        const dx = sp.getX(i) - cx, dy = -sp.getZ(i) - cy;
        suv.setXY(i, (dx * mx + dy * my) / 2.4, (dx * Math.cos(ax) + dy * Math.sin(ax)) / 0.6);
      }
      this.addMesh(flipFaces(sof), this.bmat(this.M.soffit, { lit: true }), key);
      this.walkItems.get(key)?.holes.push(bridge[0].slice()); // walk mode: the gateway is open
    }
    // two plant rooms on the roof (the height map puts their tops at about 40 m)
    const arc = (a0, a1, r0, r1) => {
      const pts = [];
      for (let i = 0; i <= 12; i++) { const a = (a0 + ((a1 - a0) * i) / 12) * D2R; pts.push([cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]); }
      for (let i = 12; i >= 0; i--) { const a = (a0 + ((a1 - a0) * i) / 12) * D2R; pts.push([cx + Math.cos(a) * r0, cy + Math.sin(a) * r0]); }
      return ccwRing(pts);
    };
    const plant = [arc(-2, 37.5, 48, 57), arc(75, 104, 48, 56.5)]
      .map((r) => prismGeometry({ outer: r, top: SL[7] + 3.7, roofGroup: 0, bands: [{ z0: SL[7], z1: 'top', group: 0, moduleW: 4, floorH: 3.7 }] }));
    this.addMesh(mergeByGroup(plant), this.bmat(this.M.mech), key);
    for (const [list, mat] of [[white, this.M.white], [fins, this.M.white]]) {
      const im = this.instanced(list, this.bmat(mat));
      if (im) this.register(key, im, false);
    }
  }

  buildUAC(outer, top, key) {
    // green roof (KPF: "green roof and fluid form") falling gently from `top` at the far end to about 4 m lower at the end
    // facing the hub (3DGS height map)
    const o = obb(outer);
    const hc = this.hubCentre || [0, 0];
    const dir = ((hc[0] - o.cx) * o.ux + (hc[1] - o.cy) * o.uy) > 0 ? 1 : -1; // +1: the long axis points to the hub
    const topFn = (x, y) => {
      const s = Math.max(-1, Math.min(1, (((x - o.cx) * o.ux + (y - o.cy) * o.uy) / o.hl) * dir)); // -1 far end .. 1 hub end
      return top - 2 * (s + 1);
    };
    this.addMesh(prismGeometry({ outer, topFn, bands: [this.band('uac', 0, 'top', 0)], roofGroup: 1, roofTile: 8 }),
      [this.facadeMat('uac'), this.M.greenRoof.clone()], key);
  }

  /**
   * Gymnasium (official height 15.85 m; shape from the 3DGS capture and its height map, KPF: green roof with seating, an
   * activity lawn and a running track): the hall lobe has a roof rim at about 11 m around a low grey membrane dome; a row of
   * round vents stands on the green roof beyond it, and the long tail is a green roof ramping down to the ground.
   */
  buildGym(outer, top, key) {
    const ring = ccwRing(outer);
    const o = obb(ring);
    const hc = this.hubCentre || [0, 0];
    const sg = ((hc[0] - o.cx) * o.ux + (hc[1] - o.cy) * o.uy) > 0 ? 1 : -1; // +1: the long axis points to the hall lobe
    const RIM = 11;
    const f = (x, y) => (((x - o.cx) * o.ux + (y - o.cy) * o.uy) / o.hl) * sg; // -1 tail tip .. 1 hall end
    const topFn = (x, y) => RIM * Math.max(0, Math.min(1, (f(x, y) + 1) / 0.9));
    const walls = this.facadeMat('podium');
    walls.color.set('#d49a78');
    this.addMesh(prismGeometry({ outer: ring, topFn, bands: [this.band('podium', 0, 'top', 0, 0)], roofGroup: 1, roofTile: 10 }),
      [walls, this.M.greenRoof.clone()], key);
    // membrane dome over the hall: ellipse centred at f = 0.58, semi-axes 0.32 hl x 0.62 hw, rising from the rim to near `top`
    const ux = o.ux * sg, uy = o.uy * sg, cx = o.cx + ux * o.hl * 0.58, cy = o.cy + uy * o.hl * 0.58;
    const A = o.hl * 0.32, B = o.hw * 0.66, TH = 0.9, rise = Math.max(2.5, top - 0.6 - RIM);
    const dome = new THREE.SphereGeometry(1, 56, 10, 0, Math.PI * 2, 0, TH);
    dome.translate(0, -Math.cos(TH), 0);
    dome.scale(A / Math.sin(TH), rise / (1 - Math.cos(TH)), B / Math.sin(TH));
    dome.rotateY(Math.atan2(uy, ux));
    dome.translate(cx, RIM, -cy);
    this.addMesh(dome, this.bmat(std({ color: '#c3c7c8', roughness: 0.5, side: THREE.DoubleSide })), key);
    const vents = []; // a row of round roof vents across the green roof just beyond the dome
    const vx = -uy, vy = ux, vc = [o.cx + ux * o.hl * 0.2, o.cy + uy * o.hl * 0.2];
    for (let k = 0; k < 8; k++) {
      const d = (k / 7 - 0.5) * o.hw * 1.1, p = [vc[0] + vx * d, vc[1] + vy * d];
      if (!pointInRing(p[0], p[1], ring)) continue;
      const v = new THREE.CylinderGeometry(1.0, 1.1, 1.6, 16);
      v.translate(p[0], topFn(p[0], p[1]) + 0.8, -p[1]);
      vents.push(v);
    }
    if (vents.length) this.addMesh(mergeGeometries(vents), this.bmat(this.M.mech), key);
    // narrow red running track on the roof rim around the dome
    const outerLoop = ellipseRing(cx, cy, A + 4.2, B + 4.2, Math.atan2(uy, ux), 72);
    const innerLoop = ellipseRing(cx, cy, A + 2.6, B + 2.6, Math.atan2(uy, ux), 72);
    if (outerLoop.every((p) => pointInRing(p[0], p[1], ring))) {
      const m = new THREE.Mesh(flatGeometry(outerLoop, [innerLoop.slice().reverse()], RIM + 0.06), layered(std({ color: '#b7593f' }), 1));
      m.receiveShadow = true;
      this.groups.details.add(m);
      this.register(key, m, false);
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
    for (let i = 0; i <= 6; i++) { // back columns carrying the canopy
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.6, 9.6, 0.6), this.M.concrete);
      col.position.set(-o.hl * 0.8 + (o.hl * 1.6 * i) / 6, 4.8, -(o.hw - 1.0) * sx);
      g.add(col);
    }
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(o.ux, 0, -o.uy), new THREE.Vector3(0, 1, 0), new THREE.Vector3(zx, 0, -zy));
    m.setPosition(o.cx, 0, -o.cy);
    g.applyMatrix4(m);
    g.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; c.material = this.bmat(c.material); c.userData.edges = 'campus'; } });
    this.groups.buildings.add(g);
    g.children.forEach((c) => this.register(key, c));
    // canopy (3DGS height map: about 10 m over the whole stand, its front edge a little higher): a thin white leaf
    // following the OSM outline, reaching 2 m beyond it toward the pitch
    const leaf = ccwRing(offsetRing(ccwRing(outer), 1.2)).map(([x, y]) => {
      const d = (x - o.cx) * zx + (y - o.cy) * zy; // across the stand, + toward the pitch when sx = 1
      return d * sx > 0 ? [x + zx * sx * 0.8, y + zy * sx * 0.8] : [x, y];
    });
    const lift = (x, y) => 10.1 + 0.05 * ((x - o.cx) * zx + (y - o.cy) * zy) * sx;
    const roof = prismGeometry({ outer: leaf, topFn: lift, roofGroup: 0, bands: [{ z0: 9.55, z1: 'top', group: 0, moduleW: 4, floorH: 1 }] });
    this.addMesh(roof, this.bmat(this.M.membrane), key);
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
      this.addFootprint(featureOfArea.get(tr.id) || 'TRACK', tr.outer);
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
      this.buildFloodlights(featureOfArea.get(tr.id) || 'TRACK', c);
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
      if (key) this.addFootprint(key, a.outer);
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

  /** Four floodlight masts around the athletics field, at the positions and height (about 38 m) of the 3DGS height map. */
  buildFloodlights(key, centre) {
    const MASTS = [[382.6, -89.8], [470.4, -74.7], [423.3, -224.0], [506.8, -201.7]], H = 37;
    const pole = this.bmat(std({ color: '#c9cdd0', roughness: 0.45, metalness: 0.4 }));
    const lamp = this.bmat(std({ color: '#e9ecee', roughness: 0.35, metalness: 0.2, emissive: '#fff6dc', emissiveIntensity: 0.9 }));
    const parts = { pole: [], lamp: [] };
    for (const [x, y] of MASTS) {
      if (Math.hypot(x - centre[0], y - centre[1]) > 160) continue;
      const p = new THREE.CylinderGeometry(0.32, 0.62, H, 10);
      p.translate(x, H / 2, -y);
      parts.pole.push(p);
      const yaw = Math.atan2(centre[1] - y, centre[0] - x); // face the field
      const head = new THREE.BoxGeometry(0.7, 3.2, 5.2);
      head.rotateZ(-0.35); // tilted down toward the field
      head.rotateY(yaw);
      head.translate(x + Math.cos(yaw) * 0.6, H + 1.0, -(y + Math.sin(yaw) * 0.6));
      parts.lamp.push(head);
    }
    if (!parts.pole.length) return;
    for (const [list, mat] of [[parts.pole, pole], [parts.lamp, lamp]]) {
      const m = new THREE.Mesh(mergeGeometries(list), mat);
      m.castShadow = true; m.receiveShadow = true;
      this.groups.details.add(m);
      this.register(key, m);
    }
  }

  // ---------------------------------------------------------------- landmarks, gates, transport
  buildLandmarks() {
    const poi = (id) => this.GEO.pois.find((p) => p.id === id);
    // Red Bird sundial, after the 3DGS capture (KPF: "firebird sculpture"): a tall red blade curving up from a cluster of
    // four red feathers in a dark round basin, at the centre of low concentric stone rings. Schematic, not the artwork.
    const rb = poi(10062712727);
    if (rb) {
      const g = new THREE.Group();
      const stone = [std({ color: '#e6e1d6' }), std({ color: '#d6d0c3' })];
      [[11.5, 0.12], [8.2, 0.24], [5.2, 0.36]].forEach(([r, h], i) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.2, h, 72), stone[i % 2]);
        m.position.y = h / 2;
        g.add(m);
      });
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.44, 48), std({ color: '#3c4043', roughness: 0.55 }));
      basin.position.y = 0.22;
      g.add(basin);
      const red = this.M.red.clone();
      const V = (x, y, z) => new THREE.Vector3(x, y, z);
      g.add(new THREE.Mesh(sweptBlade([V(0, 0.3, 0), V(0.35, 2.6, 0.1), V(0.15, 5.2, 0), V(-0.45, 7.5, -0.05), V(-0.15, 9.3, 0)],
        (t) => 0.46 * (1 - t) + 0.035, 0.42), red));
      for (let i = 0; i < 4; i++) { // feathers curling outward and up
        const a = (i * Math.PI) / 2 + 0.55, c = Math.cos(a), sn = Math.sin(a), L = i % 2 ? 2.5 : 3.1;
        const at = (d, h, side = 0) => V(c * d - sn * side, h, -(sn * d + c * side));
        g.add(new THREE.Mesh(sweptBlade([at(0.1, 0.35), at(L * 0.35, 0.75, 0.15), at(L * 0.75, 1.45, 0.1), at(L, 2.5 + (i % 2) * 0.3, -0.1)],
          (t) => 0.38 * (1 - t) + 0.03, 0.38), red));
      }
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
    // instanced trunks + crowns (two crown shapes for variety). Crowns are softly lumpy, smooth-shaded blobs.
    const trunkG = new THREE.CylinderGeometry(0.2, 0.3, 3.4, 6, 1, true); trunkG.translate(0, 1.7, 0);
    const roundG = lumpyCrown(2.7, 1, 11); roundG.translate(0, 5.3, 0);
    const coneG = new THREE.ConeGeometry(2.2, 6.6, 9, 2); coneG.translate(0, 6.1, 0);
    const nCone = pts.filter((_, i) => i % 6 === 0).length;
    const trunks = new THREE.InstancedMesh(trunkG, this.M.trunk, pts.length);
    const rounds = new THREE.InstancedMesh(roundG, this.M.crown, pts.length - nCone);
    const cones = new THREE.InstancedMesh(coneG, this.M.crown, nCone);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    const greens = ['#6c9a4c', '#5d8c45', '#7aa857', '#4e7f3f', '#83ad5f', '#68985a', '#8fb56a'];
    let ri = 0, ci = 0;
    this.treePoints = [];
    pts.forEach(([x, y, s], i) => {
      q.setFromAxisAngle(up, R() * Math.PI * 2);
      const sy = s * (0.9 + R() * 0.25);
      m.compose(new THREE.Vector3(x, 0, -y), q, new THREE.Vector3(s, sy, s));
      trunks.setMatrixAt(i, m);
      c.set(greens[Math.floor(R() * greens.length)]).offsetHSL((R() - 0.5) * 0.02, (R() - 0.5) * 0.08, (R() - 0.5) * 0.06);
      if (i % 6 === 0) { cones.setMatrixAt(ci, m); cones.setColorAt(ci++, c); } else { rounds.setMatrixAt(ri, m); rounds.setColorAt(ri++, c); }
      this.treePoints.push([x, y, s]);
      this.treeGrid.insertBox(x - 1, y - 1, x + 1, y + 1, { x, y, r: 0.55 * s + 0.25 });
    });
    for (const im of [trunks, rounds, cones]) { im.castShadow = true; im.receiveShadow = true; this.groups.trees.add(im); }
    this.treeCount = pts.length;
  }

  // ---------------------------------------------------------------- street lamps (lit at dusk / night)
  buildLamps() {
    const campus = this.GEO.campus;
    const pts = [];
    const near = new SpatialGrid(20);
    const free = (x, y) => {
      if (!pointInRing(x, y, campus)) return false;
      for (const it of this.blockers.query(x, y)) {
        const { b } = it;
        if (x < b.minX - 1 || x > b.maxX + 1 || y < b.minY - 1 || y > b.maxY + 1) continue;
        if (pointInPolygon(x, y, it.ring, it.holes)) return false;
      }
      for (const q of near.query(x, y)) if (Math.hypot(q[0] - x, q[1] - y) < 14) return false;
      return true;
    };
    for (const r of this.GEO.roads) {
      if (!r.inCampus || r.bridge === 'yes' || !['tertiary', 'service', 'residential', 'unclassified', 'pedestrian', 'footway'].includes(r.hw)) continue;
      if (r.service === 'parking_aisle') continue;
      const foot = r.hw === 'footway' || r.hw === 'pedestrian';
      const w = { tertiary: 15, service: 7, residential: 9, unclassified: 8, pedestrian: 5, footway: 2.6 }[r.hw] ?? 6;
      let side = 1;
      for (const s of sampleAlong(r.line, foot ? 22 : 30, foot ? 8 : 12)) {
        const off = w / 2 + 1.1;
        const x = s.x - s.dy * off * side, y = s.y + s.dx * off * side;
        if (free(x, y)) {
          pts.push([x, y, Math.atan2(s.dy, s.dx) + (side > 0 ? -Math.PI / 2 : Math.PI / 2)]); // the arm points back over the road
          near.insertBox(x - 1, y - 1, x + 1, y + 1, [x, y]);
        }
        side = -side;
      }
    }
    this.lampCount = pts.length;
    if (!pts.length) return;
    const H = 6.2;
    const pole = new THREE.CylinderGeometry(0.07, 0.11, H, 5, 1, true); pole.translate(0, H / 2, 0);
    const arm = new THREE.BoxGeometry(0.9, 0.08, 0.08); arm.translate(0.42, H - 0.05, 0);
    const head = new THREE.BoxGeometry(0.62, 0.12, 0.26); head.translate(0.82, H - 0.12, 0);
    const poleG = mergeGeometries([pole, arm]);
    const poles = new THREE.InstancedMesh(poleG, std({ color: '#4a5056', roughness: 0.6, metalness: 0.3 }), pts.length);
    this.lampHeadMat = new THREE.MeshBasicMaterial({ color: '#4d5257' });
    const heads = new THREE.InstancedMesh(head, this.lampHeadMat, pts.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
    const glowPos = [];
    pts.forEach(([x, y, a], i) => {
      q.setFromAxisAngle(up, a);
      m.compose(new THREE.Vector3(x, 0, -y), q, one);
      poles.setMatrixAt(i, m); heads.setMatrixAt(i, m);
      const hx = x + Math.cos(a) * 0.82, hy = y + Math.sin(a) * 0.82;
      glowPos.push(hx, H - 0.25, -hy);
      pts[i].push(hx, hy);
    });
    this.groups.lamps.add(poles, heads);
    // glow halos around the lamp heads (additive points, sized in world units)
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(glowPos, 3));
    this.lampGlowMat = new THREE.PointsMaterial({ map: this.glowTex, color: '#ffc98a', size: 11, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    this.lampGlow = new THREE.Points(gg, this.lampGlowMat);
    this.lampGlow.visible = false;
    this.groups.lamps.add(this.lampGlow);
    // warm light pools on the ground below the lamps
    const poolG = new THREE.PlaneGeometry(1, 1); poolG.rotateX(-Math.PI / 2);
    this.lampPoolMat = new THREE.MeshBasicMaterial({ map: this.glowTex, color: '#ffb768', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    layered(this.lampPoolMat, 12, false);
    const pools = new THREE.InstancedMesh(poolG, this.lampPoolMat, pts.length);
    const sc = new THREE.Vector3(19, 1, 19);
    pts.forEach((p, i) => { m.compose(new THREE.Vector3(p[3], LAYER.mark + 0.02, -p[4]), q.identity(), sc); pools.setMatrixAt(i, m); });
    pools.renderOrder = 3;
    pools.visible = false;
    this.lampPools = pools;
    this.groups.lamps.add(pools);
  }

  /** Night factors from the lighting model: f = 0 (day) .. 1 (full night). */
  setNight(windows, lamps) {
    SHARED.uNight.value = windows * 1.35;
    if (!this.lampGlowMat) return;
    this.lampGlowMat.opacity = lamps * 0.95;
    this.lampPoolMat.opacity = lamps * 0.6;
    this.lampGlow.visible = this.lampPools.visible = lamps > 0.01;
    this.lampHeadMat.color.set('#4d5257').lerp(new THREE.Color('#ffe2b0'), lamps);
  }

  // ---------------------------------------------------------------- architectural edge lines
  // Lines are merged per set: 'campus' and 'context' always show; other sets (the High Bay 'hb', and 'cut' for
  // the storeys the cutaway view lifts off) get their own line objects so they can be toggled.
  buildEdges() {
    const geos = new Map();
    const tmp = new THREE.Matrix4();
    for (const grp of [this.groups.buildings, this.groups.context]) {
      grp.updateMatrixWorld(true);
      grp.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || !o.userData.edges) return;
        const e = new THREE.EdgesGeometry(o.geometry, 32);
        e.applyMatrix4(tmp.copy(o.matrixWorld));
        if (!geos.has(o.userData.edges)) geos.set(o.userData.edges, []);
        geos.get(o.userData.edges).push(e);
      });
    }
    this.edgeMats = {};
    this.edgeSets = {};
    for (const [k, list] of geos) {
      const base = k === 'context' ? 'context' : 'campus';
      const mat = this.edgeMats[base] || (this.edgeMats[base] = new THREE.LineBasicMaterial({
        color: base === 'campus' ? '#1f2a33' : '#3a434b', transparent: true, opacity: base === 'campus' ? 0.26 : 0.14, depthWrite: false,
      }));
      const lines = new THREE.LineSegments(mergeGeometries(list), mat);
      lines.renderOrder = 1;
      lines.visible = !(k === 'cut' && this.cutawayOn);
      this.groups.edges.add(lines);
      this.edgeSets[k] = lines;
    }
  }

  /** Fade the edge lines with viewing distance so wide views stay calm and close-ups stay crisp. */
  setEdgeFade(dist) {
    if (!this.edgeMats) return;
    const t = THREE.MathUtils.clamp((dist - 250) / 1400, 0, 1);
    if (this.edgeMats.campus) this.edgeMats.campus.opacity = THREE.MathUtils.lerp(0.32, 0.14, t);
    if (this.edgeMats.context) this.edgeMats.context.opacity = THREE.MathUtils.lerp(0.18, 0.06, t);
  }

  // ---------------------------------------------------------------- baked ground occlusion
  // Footprints are drawn top-down into a canvas with a Gaussian shadow whose radius grows with building
  // height (red channel); every tree leaves a soft blot (green channel, toggled with the trees).
  bakeGroundAO(N = 2048) {
    const cb = bbox(this.GEO.campus);
    const pad = 170;
    const size = Math.max(cb.maxX - cb.minX, cb.maxY - cb.minY) + pad * 2;
    const minX = (cb.minX + cb.maxX) / 2 - size / 2, minY = (cb.minY + cb.maxY) / 2 - size / 2;
    const s = N / size;
    const cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const g = cv.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, N, N);
    g.globalCompositeOperation = 'multiply';
    const trace = (ring) => {
      g.beginPath();
      ring.forEach(([x, y], i) => { const px = (x - minX) * s, py = (minY + size - y) * s; if (i) g.lineTo(px, py); else g.moveTo(px, py); });
      g.closePath();
    };
    for (const { ring, h, alpha = 1 } of this.aoCasters) { // alpha < 1: raised structures that the ground runs under
      const spread = Math.min(16, 3 + h * 0.24); // metres
      g.shadowColor = `rgba(0,255,255,${Math.min(0.8, 0.5 + h * 0.008)})`;
      g.shadowBlur = spread * s * 2;
      g.fillStyle = 'rgb(0,255,255)';
      g.globalAlpha = alpha;
      trace(ring);
      g.fill();
    }
    g.globalAlpha = 1;
    g.shadowColor = 'rgba(0,0,0,0)';
    g.shadowBlur = 0;
    // tree blots
    const blot = document.createElement('canvas');
    blot.width = blot.height = 64;
    const bg = blot.getContext('2d');
    const gr = bg.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,0,255,0.5)'); gr.addColorStop(0.55, 'rgba(255,0,255,0.28)'); gr.addColorStop(1, 'rgba(255,0,255,0)');
    bg.fillStyle = gr;
    bg.fillRect(0, 0, 64, 64);
    for (const [x, y, sc] of this.treePoints || []) {
      const d = 2 * 3.4 * sc * s;
      g.drawImage(blot, (x - minX) * s - d / 2, (minY + size - y) * s - d / 2, d, d);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.NoColorSpace;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.anisotropy = 8;
    SHARED.uAoMap.value = tex;
    SHARED.uAoRect.value.set(minX, minY, 1 / size, 1 / size);
    this.aoTexture = tex;
  }

  /** Anchors and outlines for features that have none yet. */
  finish() {
    for (const [key, box] of this.bounds) {
      if (!this.anchors.has(key)) {
        const c = box.getCenter(new THREE.Vector3());
        this.anchors.set(key, { x: c.x, y: -c.z, h: box.max.y + 3 });
      }
      if (!this.footprints.has(key)) {
        const sz = box.getSize(new THREE.Vector3());
        if (Math.max(sz.x, sz.z) > 160) continue; // rivers etc. are highlighted by colour only
        const a = this.anchors.get(key);
        const r = Math.max(7, Math.hypot(sz.x, sz.z) / 2 + 2);
        const ring = [];
        for (let i = 0; i < 40; i++) { const t = (i / 40) * Math.PI * 2; ring.push([a.x + Math.cos(t) * r, a.y + Math.sin(t) * r]); }
        this.footprints.set(key, [ring]);
      }
    }
  }

  static STAGES = [
    ['铺设地形与绿地', 'buildGround'], ['引入河涌与中央水道', 'buildWater'], ['绘制道路与地铁高架', 'buildRoads', 'buildMetro'],
    ['生成建筑体量与立面', 'buildBuildings'], ['布置运动场地', 'buildSports'], ['放置地标与校门', 'buildLandmarks'],
    ['种植示意树木', 'buildTrees'], ['点亮路灯', 'buildLamps'], ['烘焙环境光遮蔽', 'bakeGroundAO'], ['勾勒建筑轮廓', 'buildEdges', 'finish'],
  ];

  buildAll() {
    for (const [, ...fns] of CampusBuilder.STAGES) for (const fn of fns) this[fn]();
  }

  /** Same as buildAll, yielding to the browser between stages so the loading screen can show progress. */
  async buildAllAsync(onProgress = () => {}) {
    const st = CampusBuilder.STAGES;
    this.stageMs = {};
    this.computeMs = 0; // generation time without the frames spent showing progress
    for (let i = 0; i < st.length; i++) {
      onProgress(i / st.length, st[i][0]);
      await nextFrame();
      const t0 = performance.now();
      for (const fn of st[i].slice(1)) this[fn]();
      const ms = performance.now() - t0;
      this.stageMs[st[i][0]] = Math.round(ms);
      this.computeMs += ms;
    }
    onProgress(1, '准备就绪');
  }

  animate(t) {
    this.water.offset.set((t * 0.004) % 1, (t * 0.0027) % 1);
  }
}
