// HKUST(GZ) interactive 3D campus map - application entry point.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GEO } from './data/campus-geo.js';
import { FEATURES, CATEGORIES } from './data/campus-info.js';
import { Campus } from './campus/campus.js';
import { STAGES } from './campus/index.js';
import { bakeSurfaces } from './materials/surfaces.js';
import { LabelManager } from './labels.js';
import { UI } from './ui.js';
import { WalkControls } from './walk.js';
import { pointInPolygon, pointInRing, distToRing } from './geo-utils.js';
import { GroundHalo } from './effects.js';
import { SHARED, installChunks } from './render/chunks.js';
import { bakeNoise, bakeWaiting } from './render/bake.js';
import { bakeLamps, lampPasses } from './render/lamps.js';
import { Blades } from './render/blades.js';
import { Pipeline, DirectPipeline } from './render/pipeline.js';
import { SkyLighting } from './render/sky.js';
import { SkyVisibility } from './render/skyvis.js';
import { Relief } from './render/relief.js';
import { Bounce } from './render/bounce.js';
import { RoomLight } from './render/room.js';
import { CampusSun } from './render/sun.js';
import { WarmUp } from './render/warm.js';
import { keptView, watchContext } from './render/context.js';

const DEFAULT_VIEW = { target: new THREE.Vector3(175, 0, 105), position: new THREE.Vector3(-305, 760, 935) };
const INTRO_FROM = { target: new THREE.Vector3(150, 0, 60), position: new THREE.Vector3(-1150, 1500, 1650) };
const featureByKey = new Map(FEATURES.map((f) => [f.key, f]));
const media = (q) => window.matchMedia?.(q).matches ?? false;
const REDUCED_MOTION = media('(prefers-reduced-motion: reduce)');
const COARSE = media('(pointer: coarse)');
// What the graphics hardware is asked for. `budget`: pixels of the picture at most; `moving`: pixels drawn per frame while the view moves,
// the frames before fill in the rest (pipeline.js); `samples`: frames averaged once the view is still;
// `relief`: size of the map that glass and water look into for what they mirror (0: they mirror the sky only). `room`: effort for the light in the hall.
const QUALITY = {
  high: { detail: 1, surface: 512, shadow: 2048, ao: 'high', budget: 3.8e6, moving: 2e6, samples: 32, near: 210, mid: 640, blades: true, relief: 1536, room: { rays: 128, rounds: 4 } },
  low: { detail: 0, surface: 256, shadow: 1024, ao: 'low', budget: 1.5e6, moving: 0.9e6, samples: 14, near: 90, mid: 330, relief: 0, room: { rays: 48, rounds: 3 } },
};
const FINE = 0.25; // while the view moves, what is narrower than this share of a pixel is left out
const SKY_RECT = { minX: -420, minZ: -480, maxX: 680, maxZ: 660 }; // world metres covered by the sky-visibility volume: the campus
const pause = () => new Promise((r) => setTimeout(r, 8));
const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

class CampusApp {
  constructor() {
    const host = document.getElementById('viewport');
    this.host = host;
    const want = new URLSearchParams(location.search).get('q');
    this.kept = keptView();
    this.quality = QUALITY[want] || (COARSE || this.kept.simple ? QUALITY.low : QUALITY.high);
    installChunks(); // before the first material compiles
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); // the pipeline smooths the edges itself
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false; // static scene: shadows re-render only when the sun or the shadow frustum moves
    host.appendChild(renderer.domElement);
    this.renderer = renderer;
    const float = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
    const q = this.quality;
    this.pipe = float ? new Pipeline(renderer, { ao: q.ao, maxSamples: q.samples }) : new DirectPipeline(renderer);
    this.scale = 1; // resolution while the view moves, as a share of the full one
    this.resize();

    const scene = new THREE.Scene();
    this.scene = scene;
    const camera = new THREE.PerspectiveCamera(38, host.clientWidth / host.clientHeight, 1, 14000);
    camera.position.copy(DEFAULT_VIEW.position);
    this.camera = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_VIEW.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.screenSpacePanning = false;
    controls.minDistance = 14;
    controls.maxDistance = 3200;
    controls.maxPolarAngle = THREE.MathUtils.degToRad(85);
    controls.zoomToCursor = true;
    controls.update();
    this.controls = controls;

    this.addLights();
    SHARED.uNoise.value = bakeNoise(renderer);
    bakeSurfaces(renderer, { size: q.surface, aniso: q.detail ? 8 : 4 });
    this.lighting = new SkyLighting(renderer, scene, { sun: this.sun, skyline: float && q.relief ? 0.4 : 1 });

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDirty = false;
    this.hovered = null;
    this.selected = null;
    this.flight = null;
    this.activeUntil = 0;
    this.needsFrame = true;
    this.shadowDirty = true;
    this.lastActive = 0;
    this.frameTimes = [];
    this.governor = { floor: 0.5, plain: false, from: 0, before: 1, retry: 0, wait: 4000 };
  }

  async init(progress) {
    this.builder = new Campus(this.scene, GEO, FEATURES, CATEGORIES, { detail: this.quality.detail });
    this.skyVis = new SkyVisibility(this.renderer, SKY_RECT, this.quality.detail ? { cell: 2, dirs: 96 } : { cell: 2.6, dirs: 64, depthSize: 1024 });
    const full = this.pipe instanceof Pipeline;
    if (this.quality.relief && full) this.relief = new Relief(this.renderer, SKY_RECT, { size: this.quality.relief });
    if (this.relief) this.bounce = new Bounce(this.renderer, SKY_RECT, this.relief);
    this.reliefDirty = true; this.lastRelief = -1e9;
    const warm = full && new WarmUp(this.renderer, this.scene, this.camera, this.pipe, {
      mats: this.builder.mats, sun: this.sun, sky: this.lighting.skyGroup.children, envSize: this.lighting.envSize,
      passes: [...this.pipe.passes, ...this.skyVis.passes, ...(this.relief?.passes || []), ...(this.bounce?.passes || []), ...lampPasses()],
    });
    const light = () => this.lighting.update(performance.now(), true), warmed = () => !warm || warm.tick(light, (set) => this.rehearse(set));
    await this.builder.build(STAGES, (f, text) => progress(0.06 + f * 0.8, text), warmed);
    const t0 = performance.now();
    this.builder.flushAll();
    this.occluders = this.builder.occluder.geometry();
    this.buildMs = Math.round(this.builder.computeMs + performance.now() - t0); // pure generation time, without progress frames
    progress(0.9, '编译着色器');
    while (!warmed()) await pause();
    bakeWaiting(this.renderer); light(); // if there was nothing to warm up
    this.pipe.compile(this.scene, this.camera); // what the stand-ins did not cover: little of it is seen at once
    this.bakeSky(true);
    this.relief?.setCrowns(this.builder.crowns);
    this.bounce?.setSolids(this.builder.solids, this.builder.crowns);
    bakeLamps(this.renderer, this.builder.lampSpots);
    const { hall } = this.builder;
    if (hall && this.pipe instanceof Pipeline) {
      this.room = new RoomLight(this.renderer, hall, this.quality.room);
      for (const [g, glow] of hall.solids) this.room.add(g, { glow });
      this.room.spots(hall.spots);
      this.room.pane(hall.pane);
      for (const s of hall.screens) this.room.screen(...s);
    }
    this.fine = 0; // what is left out while the view moves
    if (this.quality.blades) this.blades = new Blades(this.renderer, this.scene);

    this.labels = new LabelManager(this.host, this.camera, FEATURES, CATEGORIES, this.builder.anchors, {
      onClick: (key) => this.select(key, { fly: true }),
      onHover: (key) => this.setHover(key),
      onPointerDown: (e, el) => this.beginLabelDrag(e, el),
    });
    this.labels.occluded = (it) => this.labelOccluded(it);
    // an interior's own label (at its door) is noise while walking inside it
    this.labels.suppress = (it) => this.walk?.enabled && it.f.type === 'interior' &&
      this.builder.interiors.some((i) => i.key === it.f.key && i.contains(this.walk.pos.x, this.walk.pos.y));
    this.selHalo = new GroundHalo(this.scene, { strength: 1, ripple: !REDUCED_MOTION, width: 11 });
    this.hoverHalo = new GroundHalo(this.scene, { strength: 0.45, ripple: false, width: 7 });
    this.walk = new WalkControls(this.camera, this.renderer.domElement, (x, y) => this.isWalkBlocked(x, y), (x, y, z) => this.walkFloor(x, y, z));
    this.ui = new UI(this);

    this.lighting.onChange((L) => {
      this.builder.setNight(L.windows, L.lamps);
      this.pipe.exposure = L.exposure;
      this.builder.cutMaterial.color.set('#a7adb1').multiplyScalar((0.2 + 0.8 * L.daylight) / L.exposure);
      this.shadowDirty = this.reliefDirty = this.roomDirty = true; // sun moved: refit and re-render the shadow map
      this.invalidate(150);
      this.ui?.syncLight?.();
    });
    this.lighting.apply();
    this.lighting.update(performance.now(), true);

    this.bindEvents();
    watchContext(this.renderer.domElement, { view: () => this.viewState(), stop: () => this.renderer.setAnimationLoop(null), fail: (text) => UI.loadingFailed(text) });
    window.addEventListener('resize', () => this.onResize());
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.invalidate(300); });

    this.prepareView();
    this.pipe.compile(this.scene, this.camera); // marks and blades of grass
    while (!warm && this.renderer.info.programs.some((p) => !p.isReady())) await pause();
    progress(1, '准备就绪');

    this.last = performance.now();
    this.renderer.setAnimationLoop(() => this.frame());
    this.ui.doneLoading(`${this.builder.featureObjects.size} 个要素 · ${GEO.buildings.length} 栋建筑轮廓 · ${this.builder.treeCount} 棵实测树木 · ${this.builder.lampCount || 0} 盏路灯 · 生成用时 ${this.buildMs} ms`);
    window.__campusReady = true;

    const fromHash = this.keyFromHash();
    if (this.kept.view) {
      this.returnTo(this.kept.view);
    } else if (fromHash) {
      this.select(fromHash, { fly: true, instant: REDUCED_MOTION });
    } else if (!REDUCED_MOTION) {
      this.camera.position.copy(INTRO_FROM.position);
      this.controls.target.copy(INTRO_FROM.target);
      this.controls.update();
      this.animateTo(DEFAULT_VIEW.target.clone(), DEFAULT_VIEW.position.clone(), 2600, { arc: false });
    }
    window.addEventListener('hashchange', () => {
      const k = this.keyFromHash();
      if (k && k !== this.selected) this.select(k, { fly: true });
    });
  }

  /** Draw stand-ins of everything once, as a frame of the campus will be drawn (warm.js). */
  rehearse(set) {
    const { shadow } = this.sun, { onMap } = shadow;
    shadow.onMap = null; shadow.plan(this.camera, { all: true, still: true }); this.renderer.shadowMap.needsUpdate = true;
    this.pipe.render(set, this.camera);
    this.relief?.bake(set);
    shadow.onMap = onMap; this.shadowDirty = true;
    this.pipe.restart({ cut: true });
  }

  /** One light: the sun (at night the moon). The sky lights everything else through the environment map. */
  addLights() {
    const sun = new CampusSun('#ffffff', 3);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(this.quality.shadow);
    sun.shadow.radius = 1.6;
    sun.shadow.bias = -0.00008;
    sun.shadow.normalBias = 0.02;
    sun.shadow.camera.far = 6000;
    sun.shadow.onMap = (i, box, texel) => this.builder.shadeTrees(i, sun.shadow.inv, box, texel);
    this.scene.add(sun);
    this.sun = sun;
  }

  /** Bake how much sky every place sees, from the simplified buildings and the tree crowns. */
  bakeSky(trees) {
    this.skyVis.setOccluders(this.occluders, trees ? this.builder.crowns : []);
    while (this.skyVis.step(8));
  }

  /** Keep rendering for at least `ms` milliseconds (camera moves, hover, UI changes ...). */
  invalidate(ms = 0) {
    this.needsFrame = true;
    if (ms) this.activeUntil = Math.max(this.activeUntil, performance.now() + ms);
  }

  // ------------------------------------------------------------------ events & picking
  bindEvents() {
    const dom = this.renderer.domElement;
    let down = null;
    // keep drawing a little after the last change so damping settles and labels get a final declutter pass
    this.controls.addEventListener('change', () => this.invalidate(180));
    this.controls.addEventListener('start', () => { dom.classList.add('dragging'); this.ui.hideHint(); });
    this.controls.addEventListener('end', () => { dom.classList.remove('dragging'); this.pointerDirty = !!this.pointerInside; });
    dom.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; this.cancelFlight(); });
    dom.addEventListener('pointerup', (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (moved < 5 && performance.now() - down.t < 600 && e.button === 0 && !this.walk.enabled) {
        this.select(this.pick(e.clientX, e.clientY), { fly: false });
      }
      down = null;
    });
    dom.addEventListener('dblclick', (e) => {
      if (this.walk.enabled) return;
      const key = this.pick(e.clientX, e.clientY);
      if (key) this.select(key, { fly: true });
    });
    dom.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      this.mouseClient = { x: e.clientX, y: e.clientY };
      const r = dom.getBoundingClientRect();
      this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.pointerInside = true;
      this.pointerDirty = true;
    });
    dom.addEventListener('pointerleave', () => { this.pointerInside = false; this.setHover(null); this.ui.showTooltip(null); });
  }

  pick(cx, cy) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    return this.hitKey();
  }

  /** Feature under the ray, skipping volumes that are hidden (storeys taken away by the cutaway view). */
  hitKey() {
    for (const h of this.raycaster.intersectObjects(this.builder.pickables, false)) if (h.object.visible && featureByKey.has(h.object.userData.key)) return h.object.userData.key;
    return null;
  }

  setHover(key) {
    if (key === this.hovered) return;
    if (this.hovered && this.hovered !== this.selected) this.highlight(this.hovered, 0);
    this.hovered = key;
    this.labels.hovered = key;
    this.labels.lastUpdate = 0;
    if (key && key !== this.selected) {
      this.highlight(key, 1);
      const f = featureByKey.get(key);
      this.hoverHalo.show(key, this.builder.footprints.get(key), CATEGORIES[f?.cat]?.color || '#1f5fa6', performance.now());
    } else this.hoverHalo.hide();
    this.renderer.domElement.classList.toggle('hovering', !!key);
    this.invalidate(30);
  }

  highlight(key, level) {
    const f = featureByKey.get(key), k = [0, 0.11, 0.15][level] / Math.max(0.4, this.pipe.exposure);
    this.builder.highlight(key, level ? new THREE.Color(CATEGORIES[f?.cat]?.color || '#ffcc00').multiplyScalar(k) : null, level);
  }

  select(key, { fly = false, instant = false } = {}) {
    key = key && featureByKey.has(key) ? key : null;
    if (this.selected && this.selected !== key) this.highlight(this.selected, 0);
    this.selected = key;
    this.labels.setSelected(key);
    this.ui.markSelected(key);
    this.updateHash(key);
    this.applyCutaway();
    if (!key) { this.ui.showInfo(null); this.selHalo.hide(); this.invalidate(30); return; }
    if (this.hovered === key) this.hoverHalo.hide();
    this.highlight(key, 2);
    const f = featureByKey.get(key);
    this.selHalo.show(key, this.builder.footprints.get(key), CATEGORIES[f.cat]?.color || '#1f5fa6', performance.now());
    this.ui.showInfo(f);
    if (fly) {
      if (this.walk.enabled) this.toggleWalk(false);
      this.flyTo(key, instant);
    }
    this.invalidate(60);
  }

  /** What a visitor sees at the moment, in a form that survives a reload (render/context.js). */
  viewState() {
    const { walk, camera, controls } = this, orbit = walk.enabled ? this.savedView : { position: camera.position, target: controls.target };
    return {
      hours: this.lighting.hours, key: this.selected, eye: orbit.position.toArray(), target: orbit.target.toArray(),
      walk: walk.enabled ? { x: walk.pos.x, y: walk.pos.y, yaw: walk.yaw, pitch: walk.pitch, floor: walk.floor } : null,
    };
  }

  returnTo({ hours, key, eye, target, walk }) {
    this.lighting.setTime(hours);
    this.select(key);
    this.camera.position.fromArray(eye);
    this.controls.target.fromArray(target);
    this.controls.update();
    if (!walk) return;
    this.toggleWalk(true, null, walk);
    Object.assign(this.walk, { pitch: walk.pitch, floor: walk.floor, floorShown: walk.floor });
    this.walk.apply();
  }

  /** An interior (W1's High Bay) is shown cut open while it is selected, except in walk mode. */
  applyCutaway() {
    const f = this.selected ? featureByKey.get(this.selected) : null;
    if (this.builder.setCutaway(!!(f?.cutaway && !this.walk.enabled))) {
      this.shadowDirty = true;
      this.invalidate(150);
    }
  }

  keyFromHash() {
    const h = decodeURIComponent(location.hash.replace(/^#/, ''));
    return featureByKey.has(h) ? h : null;
  }

  updateHash(key) {
    const want = key ? `#${key}` : '';
    if (location.hash === want || (!key && !location.hash)) return;
    history.replaceState(null, '', want || location.pathname + location.search);
  }

  shareLink(key = this.selected) {
    const url = new URL(location.href);
    url.hash = key ? key : '';
    return url.toString();
  }

  // ------------------------------------------------------------------ camera moves
  featureInfo(key) {
    const box = this.builder.bounds.get(key);
    const size = box ? box.getSize(new THREE.Vector3()) : null;
    return { height: box ? box.max.y : null, size };
  }

  flyTo(key, instant = false) {
    const a = this.builder.anchors.get(key);
    const box = this.builder.bounds.get(key);
    if (!a && !box) return;
    const view = this.builder.views.get(key); // e.g. the High Bay: a fixed angle into the cut-open hall
    const target = box ? box.getCenter(new THREE.Vector3()) : new THREE.Vector3(a.x, 0, -a.y);
    if (a) target.set(a.x, 0, -a.y);
    target.y = 0;
    const size = box ? box.getSize(new THREE.Vector3()) : new THREE.Vector3(60, 30, 60);
    const radius = Math.max(size.x, size.z, size.y * 1.5) / 2;
    // portrait screens see little sideways: back off so the building still fits across
    const narrow = THREE.MathUtils.clamp(1.25 / this.camera.aspect, 1, 2.1);
    let dist = THREE.MathUtils.clamp((radius * 2.6 + 90) * narrow, 150, 1900);
    let az = this.controls.getAzimuthalAngle();
    let polar = THREE.MathUtils.degToRad(56);
    if (view) {
      target.set(view.x, view.h, -view.y);
      dist = view.dist * narrow;
      az = view.az;
      polar = view.polar;
    }
    // on phones the info sheet covers the lower half of the screen: orbit around a point just in
    // front of the building so that the building itself sits in the visible upper part
    if (media('(max-width: 820px)')) target.add(new THREE.Vector3(Math.sin(az), 0, Math.cos(az)).multiplyScalar(dist * 0.3));
    const pos = new THREE.Vector3().setFromSphericalCoords(dist, polar, az).add(target);
    if (instant) {
      this.controls.target.copy(target);
      this.camera.position.copy(pos);
      this.controls.update();
      this.pipe.restart({ cut: true });
      this.invalidate(100);
      return;
    }
    this.animateTo(target, pos);
  }

  animateTo(target, position, duration, { arc = true } = {}) {
    // a stale hover tooltip would otherwise float over the moving scene
    this.setHover(null);
    this.ui.showTooltip(null);
    const fromT = this.controls.target.clone(), fromP = this.camera.position.clone();
    const travel = fromT.distanceTo(target);
    if (duration == null) duration = THREE.MathUtils.clamp(650 + travel * 0.55, 800, 1700);
    if (REDUCED_MOTION) duration = Math.min(duration, 350);
    // long flights rise a little in the middle, like a map "fly to"
    const lift = arc ? Math.min(travel * 0.35, 420) * THREE.MathUtils.clamp(travel / 300, 0, 1) : 0;
    this.flight = { t0: performance.now(), duration, fromT, fromP, toT: target, toP: position, lift };
    this.invalidate(duration + 200);
  }

  cancelFlight() { this.flight = null; }

  resetView() {
    if (this.walk.enabled) this.toggleWalk(false);
    this.select(null);
    this.animateTo(DEFAULT_VIEW.target.clone(), DEFAULT_VIEW.position.clone());
  }

  topView() {
    if (this.walk.enabled) this.toggleWalk(false);
    const t = this.controls.target.clone();
    t.y = 0;
    const d = Math.max(700, Math.min(1800, this.camera.position.distanceTo(t) * 1.1));
    this.animateTo(t, new THREE.Vector3(t.x, d, t.z + 0.5), undefined, { arc: false });
  }

  faceNorth() {
    if (this.walk.enabled) { this.walk.yaw = 0; this.walk.apply(); this.invalidate(100); return; }
    const t = this.controls.target.clone();
    const sph = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(t));
    sph.theta = 0;
    this.animateTo(t, new THREE.Vector3().setFromSpherical(sph).add(t), 700, { arc: false });
  }

  zoomBy(factor) {
    if (this.walk.enabled) return;
    const t = this.controls.target.clone();
    const off = this.camera.position.clone().sub(t);
    const len = THREE.MathUtils.clamp(off.length() * factor, this.controls.minDistance, this.controls.maxDistance);
    this.animateTo(t, t.clone().add(off.setLength(len)), 420, { arc: false });
  }

  isWalkBlocked(x, y) {
    for (const it of this.builder.walkBlockers.query(x, y)) {
      const { b } = it;
      if (x < b.minX - 0.5 || x > b.maxX + 0.5 || y < b.minY - 0.5 || y > b.maxY + 0.5) continue;
      for (const [ox, oy] of [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]])
        if (pointInPolygon(x + ox, y + oy, it.ring, it.holes)) return true;
    }
    if (this.builder.groundAt(x, y) < -0.35 && !this.builder.onDeck(x, y)) return true; // water and its banks, except on a bridge
    if (this.builder.groups.trees.visible) {
      for (const t of this.builder.treeGrid.query(x, y)) if (Math.hypot(t.x - x, t.y - y) < t.r + 0.3) return true;
    }
    return false;
  }

  walkBlockerItems() {
    if (this._walkItems) return this._walkItems;
    const seen = new Set();
    const items = [];
    for (const arr of this.builder.walkBlockers.map.values()) {
      for (const it of arr) if (!seen.has(it)) { seen.add(it); items.push(it); }
    }
    this._walkItems = items;
    return items;
  }

  buildingClearance(x, y) {
    let best = Infinity;
    for (const it of this.walkBlockerItems()) {
      if (pointInPolygon(x, y, it.ring, it.holes)) return 0;
      best = Math.min(best, distToRing(x, y, it.ring));
    }
    return best;
  }

  treeClear(x, y, r = 3.2) {
    if (!this.builder.groups.trees.visible) return true;
    for (const [dx, dy] of [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]])
      for (const t of this.builder.treeGrid.query(x + dx, y + dy)) if (Math.hypot(t.x - x, t.y - y) < r) return false;
    return true;
  }

  /** No tree crown on the first metres of the line of sight from (x, y) toward (tx, ty). */
  viewClear(x, y, tx, ty) {
    const l = Math.hypot(tx - x, ty - y);
    if (l < 1e-3) return true;
    const ux = (tx - x) / l, uy = (ty - y) / l;
    for (let d = 3; d <= Math.min(24, l - 6); d += 3) if (!this.treeClear(x + ux * d, y + uy * d, 4.2)) return false;
    return true;
  }

  // Fly-to puts the orbit target inside the building. Walk mode needs open ground outside the building sites,
  // far enough back that the facade does not fill the whole view, and no tree right in front of the eye.
  findWalkSpawn(tx, ty, yaw) {
    const minClear = 22;
    const bad = (x, y) => this.isWalkBlocked(x, y) || this.builder.bare.some((r) => pointInRing(x, y, r));
    const open = (x, y) => !bad(x, y) && this.treeClear(x, y) && this.buildingClearance(x, y) >= minClear;
    if (open(tx, ty)) return { x: tx, y: ty, yaw, moved: false };

    const dirs = [yaw + Math.PI];
    for (let i = 0; i < 20; i++) dirs.push((i / 20) * Math.PI * 2);

    let best = null;
    for (let di = 0; di < dirs.length; di++) {
      const ang = dirs[di];
      const sx = Math.sin(ang), sy = Math.cos(ang);
      let local = null;
      for (let d = 4; d <= 170; d += 3) {
        const x = tx + sx * d, y = ty + sy * d;
        if (bad(x, y) || !this.treeClear(x, y) || !this.viewClear(x, y, tx, ty)) continue;
        const c = this.buildingClearance(x, y);
        if (!local || c > local.c) local = { x, y, c, d };
        if (c >= 46) { local = { x, y, c, d }; break; }
      }
      if (!local) continue;
      if (di === 0 && local.c >= 34) { best = local; break; }
      const prefer = di === 0 ? 6 : 0;
      if (!best || local.c + prefer > best.c + (best.prefer || 0)) best = { ...local, prefer };
    }
    if (!best || best.c < 8) {
      for (let r = 4; r <= 120; r += 4) {
        for (let a = 0; a < 24; a++) {
          const ang = (a / 24) * Math.PI * 2;
          const x = tx + Math.sin(ang) * r, y = ty + Math.cos(ang) * r;
          if (!this.isWalkBlocked(x, y)) return { x, y, yaw: Math.atan2(tx - x, ty - y), moved: true };
        }
      }
      return { x: tx, y: ty, yaw, moved: false };
    }
    return { x: best.x, y: best.y, yaw: Math.atan2(tx - best.x, ty - best.y), moved: true };
  }

  /** Is a building in the way between the camera and a label? */
  labelOccluded(it) {
    const cam = this.camera.position, target = it.at;
    const x0 = cam.x, y0 = -cam.z, h0 = cam.y, x1 = target.x, y1 = -target.z, h1 = target.y;
    const minX = Math.min(x0, x1), maxX = Math.max(x0, x1), minY = Math.min(y0, y1), maxY = Math.max(y0, y1), low = Math.min(h0, h1);
    for (const b of this.builder.blocks) {
      if (b.key && (b.key === it.f.key || b.key === it.f.host)) continue; // an interior's label stands at its host
      if (b.top - 0.4 <= low || b.b.maxX < minX || b.b.minX > maxX || b.b.maxY < minY || b.b.minY > maxY) continue;
      // the part of the line below the roof (and above the underside), clipped to the bounding box
      let t0 = 0, t1 = 1;
      const clip = (a, d, lo, hi) => {
        if (Math.abs(d) < 1e-6) { if (a < lo || a > hi) t1 = -1; return; }
        const u = (lo - a) / d, v = (hi - a) / d;
        t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
      };
      clip(h0, h1 - h0, b.h0, b.top - 0.4); clip(x0, x1 - x0, b.b.minX, b.b.maxX); clip(y0, y1 - y0, b.b.minY, b.b.maxY);
      if (t0 >= t1) continue;
      const len = Math.hypot(x1 - x0, y1 - y0) * (t1 - t0), n = Math.min(40, Math.max(1, Math.ceil(len / 3)));
      for (let i = 0; i <= n; i++) {
        const t = t0 + ((t1 - t0) * (i + 0.5)) / (n + 1);
        if (pointInPolygon(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, b.ring, b.holes)) return true;
      }
    }
    return false;
  }

  orbitByPixels(dx, dy) {
    const height = this.renderer.domElement.clientHeight || 1;
    const offset = this.camera.position.clone().sub(this.controls.target);
    const sph = new THREE.Spherical().setFromVector3(offset);
    sph.theta -= (2 * Math.PI * dx / height) * this.controls.rotateSpeed;
    sph.phi -= (2 * Math.PI * dy / height) * this.controls.rotateSpeed;
    sph.phi = THREE.MathUtils.clamp(sph.phi, 0.05, this.controls.maxPolarAngle);
    sph.makeSafe();
    offset.setFromSpherical(sph);
    this.camera.position.copy(this.controls.target).add(offset);
    this.camera.lookAt(this.controls.target);
    this.controls.update();
  }

  beginLabelDrag(e, el) {
    if (e.button !== 0 || this.walk.enabled) return;
    const start = { x: e.clientX, y: e.clientY };
    let last = { ...start };
    let dragging = false;
    const move = (ev) => {
      if (!dragging && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 5) return;
      dragging = true;
      el.dataset.dragged = '1';
      this.orbitByPixels(ev.clientX - last.x, ev.clientY - last.y);
      last = { x: ev.clientX, y: ev.clientY };
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  toggleWalk(force, at = null, start = null) {
    const on = force ?? !this.walk.enabled;
    if (on === this.walk.enabled) return;
    if (on) {
      this.cancelFlight();
      this.savedView = { target: this.controls.target.clone(), position: this.camera.position.clone() };
      // start on the ground below the orbit target (or the given feature), facing the current view direction;
      // a selected interior (the High Bay) starts inside, at its door
      if (!start && !at && this.selected && featureByKey.get(this.selected)?.cutaway) start = this.builder.walkSpawns.get(this.selected);
      const t = at || this.controls.target;
      const yaw0 = Math.atan2(t.x - this.camera.position.x, -(t.z - this.camera.position.z));
      const spawn = start ? { ...start, moved: false } : this.findWalkSpawn(t.x, -t.z, yaw0);
      this.controls.enabled = false;
      this.walk.enable(spawn.x, spawn.y, spawn.yaw, this.builder.interiors.find((i) => i.land && i.contains(spawn.x, spawn.y))?.land(spawn.x, spawn.y));
      if (spawn.moved) {
        const dist = Math.hypot(t.x - spawn.x, -t.z - spawn.y);
        this.walk.pitch = THREE.MathUtils.clamp(Math.atan2(10 - this.walk.eye, Math.max(dist, 12)), -0.05, 0.28);
        this.walk.apply();
      } else if (spawn.pitch != null) {
        this.walk.pitch = spawn.pitch;
        this.walk.apply();
      }
      this.labels.walkMode = true;
      this.setHover(null);
      this.ui.showTooltip(null);
    } else {
      this.walk.disable();
      this.controls.enabled = true;
      this.labels.walkMode = false;
      const sv = this.savedView || DEFAULT_VIEW;
      this.camera.position.copy(sv.position);
      this.controls.target.copy(sv.target);
      this.controls.update();
    }
    this.labels.lastUpdate = 0;
    this.pipe.restart({ cut: true });
    this.shadowDirty = true;
    this.selHalo.mesh.visible = !on && !!this.selHalo.key; // a mark for the map, not for someone standing beside it
    this.applyCutaway();
    this.ui.setWalkUI(on);
    this.invalidate(200);
  }

  walkAt(key) {
    const a = this.builder.anchors.get(key);
    if (!a) return;
    if (this.walk.enabled) this.toggleWalk(false);
    this.toggleWalk(true, new THREE.Vector3(a.x, 0, -a.y), this.builder.walkSpawns.get(key));
  }

  /** Floor height under the walker: the ground outdoors; floors, stairs and bleachers inside an interior. */
  walkFloor(x, y, z) {
    for (const it of this.builder.interiors) if (it.contains(x, y)) return it.floorAt(x, y, z);
    return 0;
  }

  setTreesVisible(on) {
    this.builder.groups.trees.visible = on;
    this.bakeSky(on);
    this.shadowDirty = this.reliefDirty = true;
    this.invalidate(60);
  }

  setShadows(on) {
    this.shadowsOff = !on;
    this.lighting.shadows = on ? 1 : 0;
    this.sun.shadow.intensity = on ? 1 : 0; // keeps the compiled programs
    this.shadowDirty = this.reliefDirty = true;
    this.invalidate(60);
  }

  // ------------------------------------------------------------------ frame loop
  /** Size of the canvas and of the render targets. `scale`: share of the resolution that moving frames are drawn with. */
  resize(scale = 1) {
    const w = this.host.clientWidth, h = this.host.clientHeight, dpr = window.devicePixelRatio || 1;
    const full = Math.min(dpr, 2, Math.sqrt(this.quality.budget / Math.max(1, w * h)));
    if (this.renderer.getPixelRatio() !== full || this.sizeW !== w || this.sizeH !== h) {
      this.renderer.setPixelRatio(full);
      this.renderer.setSize(w, h);
      this.sizeW = w; this.sizeH = h;
    }
    this.pipe.setSize(w * full, h * full);
    this.drawScale = scale;
    this.pipe.scale = scale * Math.min(1, Math.sqrt(this.quality.moving / (w * h * full * full)));
  }

  onResize() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.resize(this.drawScale);
    this.invalidate(100);
  }

  /**
   * Keep moving views smooth on slow devices: first the panels lose their blurred glass, then the walker sees fewer blades
   * of grass, then moving frames get a lower resolution. A step that does not help (the browser itself may be the bottleneck) is taken back; now and then a
   * higher resolution is tried again.
   */
  governScale(dt) {
    const g = this.governor, T = this.frameTimes;
    T.push(dt);
    if (T.length < 24) return;
    const med = T.sort((a, b) => a - b)[T.length >> 1], now = performance.now();
    T.length = 0;
    if (g.from) { // judge the last change
      const { from, before } = g;
      g.from = 0;
      if (this.scale < before && med > from * 0.9) { this.scale = before; g.floor = before; return; }
      if (this.scale > before && med > 0.024) { this.scale = before; g.wait *= 2; g.retry = now + g.wait; return; }
    }
    if (med > 0.024) {
      if (!g.plain) { g.plain = true; document.body.classList.add('plain-ui'); }
      else if (this.walk.enabled && this.blades?.share > 0.45) this.blades.share = 0.45;
      else if (this.scale > g.floor) { g.from = med; g.before = this.scale; this.scale = Math.max(g.floor, this.scale - 0.25); g.retry = now + g.wait; }
    } else if (this.scale < 1 && (med < 0.0125 || now > g.retry)) { g.from = med; g.before = this.scale; this.scale = Math.min(1, this.scale + 0.25); }
  }

  /** After the light has changed: new pictures of the campus from above for the reflections, a few times a second at most. */
  bakeRelief(now) {
    if (!this.relief || !this.reliefDirty || now - this.lastRelief < 300) return;
    this.reliefDirty = false; this.lastRelief = now;
    const { groups } = this.builder;
    this.relief.bake(this.scene, {
      hide: [this.lighting.skyGroup, this.blades?.group, this.selHalo.mesh, this.hoverHalo.mesh],
      others: Object.keys(groups).filter((k) => k !== 'buildings').map((k) => groups[k]),
      trees: (cam) => { this.builder.updateTrees(cam, { force: true }); this.builder.smoothTrees(true); },
      shadows: (cam) => { this.shadowDirty = true; this.drawShadows(cam); },
    });
    this.builder.smoothTrees(false);
    this.shadowDirty = true; // the shadow maps were fitted to the whole campus
    this.bounce?.renew();
  }

  /** What ground and walls throw back is worked out from the same pictures, a share per frame. True while busy. */
  spreadLight(now) {
    const b = this.bounce, on = SHARED.uBounceOn;
    if (!b || (!b.busy && (on.value === 1 || !this.bounceFrom))) return false;
    if (b.step()) this.bounceFrom ||= now;
    if (this.bounceFrom) on.value = REDUCED_MOTION ? 1 : Math.min(1, (now - this.bounceFrom) / 500);
    this.invalidate(60);
    return true;
  }

  /**
   * The light in the hall is worked out when the eye first comes near it, a share per frame; then it replaces the even light. True while busy.
   * Its lamps are as bright to the eye by day as at night: the exposure changes, they do not.
   */
  lightRoom(now) {
    const r = this.room, on = SHARED.uRoomOn;
    if (this.roomDirty) { const k = SHARED.uRoomLamps.value = 0.82 / this.pipe.exposure; for (const [m, e] of this.builder.hall.panels) m.emissiveIntensity = e * k; }
    if (!r || (!r.done && this.camera.position.distanceTo(r.middle) > 240)) return false;
    if (!r.done) { if (r.step()) { this.roomDirty = true; this.roomFrom = now; } } else if (!this.roomDirty && on.value === 1) return false;
    if (r.done) {
      if (this.roomDirty) { this.roomDirty = false; r.set(this.lighting.skyLight(), SHARED.uRoomLamps.value); }
      on.value = REDUCED_MOTION ? 1 : Math.min(1, (now - this.roomFrom) / 500);
    }
    this.invalidate(60);
    return true;
  }

  /** Someone in the hall sees the day outside brighter than the picture is exposed for. */
  lightWindows(walking) {
    const { hall } = this.builder, p = this.walk.pos, lift = 1.3 * THREE.MathUtils.smoothstep(SHARED.uRoomLamps.value, 0.45, 0.95);
    if (!hall) return;
    hall.day.visible = walking && lift > 0 && hall.contains(p.x, p.y);
    hall.day.material.uniforms.uLift.value = lift;
  }

  /** Everything that follows the camera: depth range, sky dome, tree detail, shadow cascades. */
  prepareView() {
    const cam = this.camera, walking = this.walk.enabled, dist = walking ? 60 : cam.position.distanceTo(this.controls.target);
    // adapt the depth range to the viewing distance for crisp layering of flat surfaces
    const near = walking ? 0.22 : THREE.MathUtils.clamp(Math.min(Math.max(2, cam.position.y), dist) * 0.05, 0.4, 120);
    if (Math.abs(near - cam.near) / cam.near > (walking ? 0 : 0.15)) { cam.near = near; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();
    this.lighting.follow(cam);
    this.lightWindows(walking);
    this.blades?.update(cam, cam.position.y < 16, walking ? cam.position.y - this.walk.eye : 0);
    this.builder.thin(this.fine, cam, (this.fine ? this.pipe.moving?.h : this.pipe.h) || this.host.clientHeight);
    this.builder.updateTrees(cam, this.quality);
    this.drawShadows(cam);
    return dist;
  }

  /** Have the shadow maps drawn that no longer serve this view (sun.js). `still`: all of them, for the present point of the sun's disc. */
  drawShadows(cam, still = false) {
    if ((!this.shadowsOff || this.shadowDirty) && this.sun.shadow.plan(cam, { all: this.shadowDirty, still })) this.renderer.shadowMap.needsUpdate = true;
    this.shadowDirty = false;
  }

  frame() {
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    const cam = this.camera;
    let moving = false;

    if (this.flight) {
      const f = this.flight;
      let k = (now - f.t0) / f.duration;
      if (k >= 1) { k = 1; this.flight = null; this.pointerDirty = !!this.pointerInside; }
      const e = easeInOut(k);
      this.controls.target.lerpVectors(f.fromT, f.toT, e);
      cam.position.lerpVectors(f.fromP, f.toP, e);
      cam.position.y += Math.sin(Math.PI * e) * f.lift;
      moving = true;
    }
    if (this.walk.enabled) {
      if (this.walk.update(dt)) moving = true;
    } else {
      if (this.controls.update()) moving = true;
      // keep the orbit target inside a sensible area
      const t = this.controls.target;
      t.x = THREE.MathUtils.clamp(t.x, -1500, 1800);
      t.z = THREE.MathUtils.clamp(t.z, -1700, 1500);
      t.y = 0;
    }
    if (this.ui.lightPlaying) { this.ui.advanceTime(dt); moving = true; }
    const selAnim = this.selHalo.update(now), hoverAnim = this.hoverHalo.update(now);

    // hover picking: only re-render when the hovered feature changes (setHover invalidates)
    if (this.pointerDirty) {
      this.pointerDirty = false;
      if (!this.walk.enabled && !this.flight) {
        cam.updateMatrixWorld();
        this.raycaster.setFromCamera(this.pointer, cam);
        const key = this.hitKey();
        this.setHover(key);
        if (this.mouseClient) this.ui.showTooltip(key ? featureByKey.get(key) : null, this.mouseClient.x, this.mouseClient.y);
      }
    }

    const active = moving || selAnim || hoverAnim || now < this.activeUntil || this.needsFrame;
    if (!active) { this.refine(now); return; }
    this.needsFrame = false;
    this.lastActive = now;
    this.fine = this.pipe.moving ? FINE : 0;
    if (moving) {
      this.governScale(dt);
      if (this.drawScale !== this.scale) this.resize(this.scale);
    }

    this.lighting.update(now);
    this.bakeRelief(now);
    this.spreadLight(now);
    this.lightRoom(now);
    const dist = this.prepareView();
    this.builder.animate(now / 1000);
    const w = this.host.clientWidth, hgt = this.host.clientHeight;
    this.labels.update(now, w, hgt);
    this.ui.setCompass(this.walk.enabled ? -this.walk.yaw : this.controls.getAzimuthalAngle());
    const mpp = (2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) / hgt;
    this.ui.setScale(mpp, !this.walk.enabled);
    this.pipe.restart();
    this.pipe.render(this.scene, cam);
    this.labels.place(w, hgt, !moving);
  }

  /**
   * Nothing moves: draw the same view again and again with the camera shifted by fractions of a pixel and the light
   * coming from another point of the sun's disc, average the pictures, then stop until something changes.
   */
  refine(now) {
    if (this.pipe.converged || now - this.lastActive < 60) return;
    if (this.relief && this.reliefDirty) { if (now - this.lastRelief >= 300) this.invalidate(); return; }
    if (!this.pipe.count) { this.fine = 0; this.prepareView(); this.labels.place(this.host.clientWidth, this.host.clientHeight, true); } // from here on everything is drawn
    if (this.lighting.update(now)) this.pipe.restart();
    const n = this.pipe.maxSamples, disc = this.sun.shadow.disc;
    this.pipe.render(this.scene, this.camera, {
      still: true,
      beforeSample: (k) => {
        if (this.shadowsOff) return;
        const a = k * 2.399963, r = Math.sqrt((k + 0.5) / n) * 0.006; // the sun is half a degree wide; a little more reads as haze
        disc.set(Math.cos(a) * r, Math.sin(a) * r);
        this.drawShadows(this.camera, true);
      },
    });
  }
}

(async () => {
  let app;
  try {
    app = new CampusApp();
    window.campusApp = app;
    await app.init((f, text) => UI.loadingProgress(f, text));
  } catch (err) {
    console.error(err);
    UI.loadingFailed(err);
  }
})();
