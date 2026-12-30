// The campus: owns the scene graph, the registry the user interface works with, and the build order.
// Each kind of thing (ground, wings, library, trees, …) lives in its own module and receives this object.
//
// What a module does with it
//   C.part(key)            mesh writers of one map feature: .M opaque surfaces, .G glazing with rooms behind it,
//                          .T clear glass (balustrades, canopies); meshes are made at the end
//   C.solid(key, ring, …)  the simplified volume behind the detail: hover picking, walk-mode collision,
//                          label occlusion and the sky-visibility bake all use these prisms, never the detailed meshes
import * as THREE from 'three';
import { Mesher } from '../build/mesher.js';
import { Bundle, thinOut } from '../build/divide.js';
import { surfaceMaterial } from '../materials/surfaces.js';
import { glassMaterial, clearMaterial } from '../materials/glass.js';
import { Shine, shineMaterial } from '../materials/shine.js';
import { SpatialGrid, bbox, pointInRing, ringArea } from '../geo-utils.js';
import { SHARED } from '../render/chunks.js';
import { Lettering } from '../build/letters.js';

export const ccw = (r) => (ringArea(r) < 0 ? r.slice().reverse() : r);
export const cw = (r) => (ringArea(r) > 0 ? r.slice().reverse() : r);
/** Let the page show itself, if the screen is due for a new picture; do not wait for the next one. */
const bell = new MessageChannel(), waiting = []; bell.port1.onmessage = () => waiting.shift()?.();
const nextFrame = () => new Promise((r) => { waiting.push(r); bell.port2.postMessage(0); });

/** Corners that the largest parts will have, roughly: with that much room from the start they need not move house again and again. */
const ROOM = { '|ground': 13e5, '|cars': 65e4, 'HUB|': 35e4, '|works': 28e4, '|boulevard': 2e5, '|garden': 2e5, 'ADMIN|': 15e4, '|props': 15e4 };

export class Campus {
  constructor(scene, GEO, FEATURES, CATEGORIES, { detail = 1 } = {}) {
    this.scene = scene;
    this.GEO = GEO;
    this.FEATURES = FEATURES;
    this.CATEGORIES = CATEGORIES;
    this.detail = detail; // 0: phones, 1: full
    this.buildingById = new Map(GEO.buildings.map((b) => [b.id, b]));
    this.keyOf = new Map(); // OSM id -> feature key
    for (const f of FEATURES) for (const id of f.osm || []) this.keyOf.set(id, f.key);
    this.featureByKey = new Map(FEATURES.map((f) => [f.key, f]));

    this.featureObjects = new Map(); // key -> [mesh]: highlight
    this.pickables = []; // simplified volumes, not part of the scene
    this.anchors = new Map(); // key -> {x, y, h}: label positions
    this.bounds = new Map(); // key -> THREE.Box3 (world)
    this.footprints = new Map(); // key -> [ring]: selection halo
    this.blocks = []; // every simplified volume {ring, holes, b, key, h0, top}: label occlusion
    this.walkBlockers = new SpatialGrid(40);
    this.treeGrid = new SpatialGrid(20);
    this.walkItems = new Map(); // key -> walk-mode footprint item (interiors cut holes into it)
    this.noTrees = new SpatialGrid(40); // areas measured trees must not stand in
    this.interiors = []; // walkable interiors and roofs: {key, contains(x, y), floorAt(x, y, z), land(x, y)}: `land` is the height at which a walk can begin there
    this.walkSpawns = new Map();
    this.views = new Map();
    this.rooms = []; // rooms with a light of their own (build/indoor.js)
    this.cutaway = []; // hidden while an interior is shown cut open
    this.cutOnly = []; // visible only then
    this.mats = { surface: surfaceMaterial(), glass: glassMaterial(), clear: clearMaterial() }; // one set for the whole campus
    this.cutMaterial = new THREE.MeshBasicMaterial({ color: '#a7adb1', fog: false }); // faces of the cut: an even tone in any light, as in an architect's section
    this.cutawayOn = false;
    this.tickers = []; // functions called every drawn frame
    this.nightHooks = []; // (windows, lamps) => void
    this.grass = new SpatialGrid(20); // lawns: a tree in one needs no planting square
    this.crowns = []; // tree crowns for the sky-visibility bake
    this.lampSpots = []; // {x, y, h, r, color, power}: street lamps, bollards, entrance lights
    this.farTrees = []; this.deckTrees = []; // deckTrees: [x, y, h, r, kind, level, tint, upper] on terraces (level null: on the ground)
    this.tufts = []; // [x, y, h, size, kind, upper, height, tone, turn]: bushes and hanging plants on planters and hedges, drawn with the vegetation; `upper`: hidden in the cutaway view, or the part they grow on, which may be (`cut`)
    this.lettering = new Lettering(this); // text on buildings and grounds, made into one mesh at the end
    this.occluder = new Mesher();
    this.solids = []; // the same as rings and heights: { ring, holes, h0, h1 }
    this.parts = new Map();
    this.bundles = new Map(); // what they write, gathered by material (build/divide.js)
    this.pieces = []; // the meshes made from that
    this.groups = {};
    for (const g of ['ground', 'buildings', 'water', 'trees', 'details', 'lamps']) { this.groups[g] = new THREE.Group(); this.groups[g].matrixAutoUpdate = false; scene.add(this.groups[g]); }
    this.pickMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  }

  // ------------------------------------------------------------------ mesh parts
  /** Writers for one feature. `slot` separates pieces that are shown or hidden on their own (cutaway storeys). */
  part(key, slot = '') {
    const id = `${key}|${slot}`;
    let p = this.parts.get(id);
    if (!p) {
      p = { key, slot, M: new Mesher({ walls: true, cap: ROOM[id] }), G: new Mesher({ rooms: true }), T: new Mesher({ cap: 256 }), group: 'buildings', meshes: [] };
      p.M.onLawn = (ring, holes) => this.addGrass(ring, holes);
      this.parts.set(id, p);
    }
    return p;
  }


  /** Writers for the light that lamps throw on walls and floors after dark; the second: on storeys that the cutaway view takes away. */
  get shine() { return (this._shine ||= new Shine({ cap: 4096 })); }
  get shineAbove() { return (this._shineAbove ||= new Shine({ cap: 64 })); }

  /** A part is written: hand it over. What `meshes` holds of it afterwards are its shares in the bundles. */
  flush(p) {
    const { mats } = this;
    for (const [w, mat] of [[p.M, mats.surface], [p.G, mats.glass], [p.T, mats.clear]]) {
      if (w.empty) continue;
      const ground = p.group === 'ground', cast = w !== p.T && p.cast !== false, id = `${mat.uuid} ${p.group} ${cast}`;
      let b = this.bundles.get(id); if (!b) this.bundles.set(id, (b = new Bundle(mat, { name: `campus:${p.group}`, group: p.group, cast, renderOrder: ground ? 1 : 0 }))); // (after what stands on it: hidden ground costs nothing)
      const m = b.add(w, `${p.key || 'site'}${p.slot ? `:${p.slot}` : ''}`);
      p.meshes.push(m);
      if (p.key) this.register(p.key, m, { bounds: p.bounds !== false });
    }
    p.M = null; p.G = null; p.T = null;
    p.onMeshes?.(p.meshes);
    return p.meshes;
  }

  flushAll() {
    for (const p of this.parts.values()) if (p.M) this.flush(p);
    for (const b of this.bundles.values()) { const m = b.close(); this.groups[b.group].add(m); this.pieces.push(m); }
    this.lettering?.build();
    const light = shineMaterial();
    for (const w of [this._shine, this._shineAbove]) if (w) {
      const m = w.mesh(light, { cast: false, receive: false, name: 'shine' }), g = new THREE.Group();
      m.visible = false; g.matrixAutoUpdate = false; this.groups.buildings.add(g.add(m));
      if (w === this._shineAbove) this.cutaway.push(g);
      this.nightHooks.push((windows, lamps) => { m.visible = lamps > 0.01; });
    }
    this._shine = this._shineAbove = null;
  }

  /**
   * Leave out what is finer than `share` of a pixel in this view, or (without a camera) finer than `share` metres.
   * `px`: height of the picture in pixels.
   */
  thin(share, cam = null, px = 1) {
    const k = cam ? (share * 2 * Math.tan((cam.fov * Math.PI) / 360)) / px : 0;
    for (const { cells } of this.pieces) for (const c of cells) {
      if (cam) c.far = Math.max(0, c.sphere.center.distanceTo(cam.position) - c.sphere.radius);
      thinOut(c, cam ? k * c.far : share);
    }
  }

  // ------------------------------------------------------------------ registry
  register(key, obj, { bounds = true } = {}) {
    if (!key) return;
    if (!this.featureObjects.has(key)) this.featureObjects.set(key, []);
    this.featureObjects.get(key).push(obj);
    obj.userData.key = key;
    if (bounds && obj.box) this.growBounds(key, obj.box);
    if (!bounds || !obj.geometry) return;
    obj.updateWorldMatrix(true, false);
    if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
    this.growBounds(key, obj.geometry.boundingBox.clone().applyMatrix4(obj.matrixWorld));
  }

  growBounds(key, box) {
    if (!this.bounds.has(key)) this.bounds.set(key, box.clone()); else this.bounds.get(key).union(box);
  }

  addFootprint(key, ring) {
    if (!this.footprints.has(key)) this.footprints.set(key, []);
    this.footprints.get(key).push(ring);
  }

  /** Invisible volume used to pick a feature with the pointer. */
  pickGeometry(key, geometry) {
    const m = new THREE.Mesh(geometry, this.pickMat);
    m.userData.key = key;
    m.updateMatrixWorld();
    geometry.computeBoundingSphere();
    this.pickables.push(m);
    return m;
  }

  /**
   * Register the simplified volume of a building part: prism over `ring` from h0 to h1.
   * walk: blocks the walker · pick: selectable with the pointer · sky: blocks ambient light
   */
  solid(key, ring, h0, h1, { holes = [], walk = true, pick = true, sky = true } = {}) {
    const r = ccw(ring), hs = holes.map(cw);
    if (sky) {
      this.occluder.walls(r, h0, h1).cap(r, hs, h1);
      for (const q of hs) this.occluder.walls(q, h0, h1);
      if (h0 > 1.5) this.occluder.cap(r, hs, h0, { up: false });
      this.solids.push({ ring: r, holes: hs, h0, h1 });
    }
    if (pick && key) {
      const m = new Mesher({ cap: 64 });
      m.walls(r, h0, h1).cap(r, hs, h1);
      for (const q of hs) m.walls(q, h0, h1);
      this.pickGeometry(key, m.geometry());
    }
    if (pick) this.blocks.push({ ring: r, holes: hs, b: bbox(r), key, h0, top: h1 });
    if (walk && h0 < 2) return this.addBlocker(ring, 0, this.walkBlockers, holes, { key, top: h1 });
    return null;
  }

  addBlocker(ring, pad, grid = this.walkBlockers, holes = [], meta = null) {
    const b = bbox(ring);
    const item = { ring, holes, pad, b, key: meta?.key || null, top: meta?.top ?? 3, wet: !!meta?.wet }, m = pad + (grid === this.walkBlockers ? 0.4 : 0); // (found also by a body that only touches it from the next square of the grid)
    grid.insertBox(b.minX - m, b.minY - m, b.maxX + m, b.maxY + m, item);
    return item;
  }

  addGrass(ring, holes = []) { const b = bbox(ring); this.grass.insertBox(b.minX, b.minY, b.maxX, b.maxY, { ring, holes }); }

  /** Is the ground planted here? Outside the two paved zones everything is grass unless a path or forecourt covers it. */
  onGrass(x, y) {
    if (this.inZone && !this.inZone(x, y)) return !this.inPaving(x, y);
    return this.grass.query(x, y).some((g) => pointInRing(x, y, g.ring) && !g.holes.some((h) => pointInRing(x, y, h)));
  }

  // ------------------------------------------------------------------ hooks used by the app
  /** Let a feature glow in `color`, or take its usual materials again (null). `slot`: features that glow at the same time need different ones. */
  highlight(key, color, slot = 0) {
    this._glow ||= new Map(); // slot and usual material -> the one that glows
    for (const o of this.featureObjects.get(key) || []) {
      const d = o.userData, usual = (d.usual ||= d.dress || o.material), id = `${slot}|${usual.uuid}`;
      if (!usual.userData.again) continue;
      let m = usual;
      if (color) { m = this._glow.get(id); if (!m) this._glow.set(id, (m = usual.userData.again())); m.userData.highlight.value.copy(color); }
      if (!d.dress || o.material === d.dress) o.material = m;
      if (d.dress) d.dress = m; // hidden at the moment (setCutaway)
    }
  }

  setNight(windows, lamps) {
    SHARED.uNight.value = windows;
    SHARED.uLamps.value = lamps;
    for (const fn of this.nightHooks) fn(windows, lamps);
  }

  setCutaway(on) {
    if (on === this.cutawayOn || !this.cutaway.length) return false;
    this.cutawayOn = on;
    this._unseen ||= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    for (const o of this.cutaway) { // walls taken away go on casting their shadow: the hall below keeps its own light
      if (o.castShadow && o.parent) { o.userData.dress ||= o.material; o.material = on ? this._unseen : o.userData.dress; } else o.visible = !on;
    }
    for (const o of this.cutOnly) o.visible = on;
    return true;
  }

  animate(t) { for (const fn of this.tickers) fn(t); }

  /**
   * Run the build stages, giving the browser a frame now and then: most stages are far shorter than one, the long ones are generators that stop
   * between their parts. `stages`: [[label, fn], …], `between`: called at these pauses.
   */
  async build(stages, progress, between = null) {
    this.stageMs = {};
    let total = 0, shown = -1e9;
    for (let i = 0; i < stages.length; i++) {
      const [text, fn] = stages[i];
      let ms = 0;
      for (let parts = null, done = false; !done;) {
        if (performance.now() - shown > 50) { progress?.(i / stages.length, text); await nextFrame(); between?.(); shown = performance.now(); }
        const t = performance.now();
        if (!parts) { parts = fn(this); done = !parts?.next; } else done = parts.next().done;
        ms += performance.now() - t;
      }
      this.stageMs[text] = Math.round(ms);
      total += ms;
    }
    this.computeMs = total;
  }
}
