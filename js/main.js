// HKUST(GZ) interactive 3D campus map - application entry point.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { GEO } from './data/campus-geo.js';
import { FEATURES, CATEGORIES } from './data/campus-info.js';
import { CampusBuilder } from './builders.js';
import { LabelManager } from './labels.js';
import { UI } from './ui.js';
import { WalkControls } from './walk.js';
import { setMaxAnisotropy } from './textures.js';
import { pointInPolygon, distToRing } from './geo-utils.js';
import { SkyLighting } from './lighting.js';
import { SHARED, highlightUniform } from './materials.js';
import { GroundHalo } from './effects.js';

const DEFAULT_VIEW = { target: new THREE.Vector3(175, 0, 105), position: new THREE.Vector3(-305, 760, 935) };
const INTRO_FROM = { target: new THREE.Vector3(150, 0, 60), position: new THREE.Vector3(-1150, 1500, 1650) };
const featureByKey = new Map(FEATURES.map((f) => [f.key, f]));
const media = (q) => window.matchMedia?.(q).matches ?? false;
const REDUCED_MOTION = media('(prefers-reduced-motion: reduce)');
const COARSE = media('(pointer: coarse)');
const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

class CampusApp {
  constructor() {
    const host = document.getElementById('viewport');
    this.host = host;
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.maxDpr = Math.min(window.devicePixelRatio || 1, COARSE ? 2 : 2);
    this.dpr = this.maxDpr;
    renderer.setPixelRatio(this.dpr);
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false; // static scene: shadows re-render only when the sun or the shadow frustum moves
    renderer.toneMapping = THREE.NeutralToneMapping;
    host.appendChild(renderer.domElement);
    this.renderer = renderer;
    setMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());

    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(host.clientWidth, host.clientHeight);
    labelRenderer.domElement.className = 'label-layer';
    host.appendChild(labelRenderer.domElement);
    this.labelRenderer = labelRenderer;

    const scene = new THREE.Scene();
    this.scene = scene;
    const camera = new THREE.PerspectiveCamera(40, host.clientWidth / host.clientHeight, 1, 14000);
    camera.position.copy(DEFAULT_VIEW.position);
    this.camera = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_VIEW.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.screenSpacePanning = false;
    controls.minDistance = 25;
    controls.maxDistance = 3200;
    controls.maxPolarAngle = THREE.MathUtils.degToRad(85);
    controls.zoomToCursor = true;
    controls.update();
    this.controls = controls;

    this.addLights();
    this.lighting = new SkyLighting(renderer, scene, { sun: this.sun, hemi: this.hemi });

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDirty = false;
    this.hovered = null;
    this.selected = null;
    this.flight = null;
    this.activeUntil = 0;
    this.needsFrame = true;
    this.shadowKey = '';
    this.frameTimes = [];
  }

  async init(progress) {
    const t0 = performance.now();
    this.builder = new CampusBuilder(this.scene, GEO, FEATURES, CATEGORIES);
    const setupMs = performance.now() - t0; // procedural textures and materials
    await this.builder.buildAllAsync((f, text) => progress(0.08 + f * 0.8, text));
    this.buildMs = Math.round(setupMs + this.builder.computeMs); // pure generation time, without progress frames

    this.labels = new LabelManager(this.scene, this.camera, FEATURES, CATEGORIES, this.builder.anchors, {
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
      this.shadowKey = ''; // sun moved: refit and re-render the shadow map
      this.invalidate(150);
      this.ui?.syncLight?.();
    });
    this.lighting.apply();
    this.lighting.update(performance.now(), true);

    this.bindEvents();
    window.addEventListener('resize', () => this.onResize());
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.invalidate(300); });

    progress(0.92, '编译着色器');
    this.fitShadow(true);
    try { await this.renderer.compileAsync(this.scene, this.camera); } catch { /* older drivers: compile on first frame */ }
    progress(1, '准备就绪');

    this.last = performance.now();
    this.renderer.setAnimationLoop(() => this.frame());
    this.ui.doneLoading(`${this.builder.featureObjects.size} 个要素 · ${GEO.buildings.length} 栋建筑轮廓 · ${this.builder.treeCount} 棵示意树木 · ${this.builder.lampCount || 0} 盏路灯 · 生成用时 ${this.buildMs} ms`);
    window.__campusReady = true;

    const fromHash = this.keyFromHash();
    if (fromHash) {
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

  addLights() {
    this.hemi = new THREE.HemisphereLight('#e3edf8', '#878270', 0.75);
    this.scene.add(this.hemi);
    const sun = new THREE.DirectionalLight('#fff3e2', 2.6);
    sun.castShadow = true;
    const size = COARSE ? 2048 : 4096;
    sun.shadow.mapSize.set(size, size);
    sun.shadow.radius = 2.6;
    sun.shadow.bias = -0.00025;
    sun.shadow.normalBias = 0.6;
    this.scene.add(sun, sun.target);
    this.sun = sun;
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
    const hits = this.raycaster.intersectObjects(this.builder.pickables, false);
    for (const h of hits) {
      if (!h.object.visible) continue; // storeys hidden by the cutaway view
      if (h.object.userData.key && featureByKey.has(h.object.userData.key)) return h.object.userData.key;
    }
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
    const objs = this.builder.featureObjects.get(key);
    if (!objs) return;
    const f = featureByKey.get(key);
    const color = new THREE.Color(CATEGORIES[f?.cat]?.color || '#ffcc00');
    const k = level === 2 ? 0.3 : level === 1 ? 0.16 : 0;
    for (const obj of objs) {
      obj.traverse((o) => {
        if (!o.material) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (!m) continue;
          const u = highlightUniform(m);
          if (u) { u.value.copy(color).multiplyScalar(k); continue; }
          if (!m.emissive) continue;
          if (!m.userData.baseEmissive) m.userData.baseEmissive = m.emissive.clone();
          if (level === 0) m.emissive.copy(m.userData.baseEmissive);
          else m.emissive.copy(color).multiplyScalar(k * 1.1);
        }
      });
    }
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

  /** An interior (W1's High Bay) is shown cut open while it is selected, except in walk mode. */
  applyCutaway() {
    const f = this.selected ? featureByKey.get(this.selected) : null;
    if (this.builder.setCutaway(!!(f?.cutaway && !this.walk.enabled))) {
      this.shadowKey = '';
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

  // Fly-to puts the orbit target inside the building. Walk mode needs open ground
  // far enough back that the facade does not fill the whole view, and no tree right in front of the eye.
  findWalkSpawn(tx, ty, yaw) {
    const minClear = 22;
    const open = (x, y) => !this.isWalkBlocked(x, y) && this.treeClear(x, y) && this.buildingClearance(x, y) >= minClear;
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
        if (this.isWalkBlocked(x, y) || !this.treeClear(x, y) || !this.viewClear(x, y, tx, ty)) continue;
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

  labelOccluded(it) {
    const cam = this.camera.position;
    const target = it.obj.position;
    const x0 = cam.x, y0 = -cam.z, h0 = cam.y;
    const x1 = target.x, y1 = -target.z, h1 = target.y;
    const minX = Math.min(x0, x1), maxX = Math.max(x0, x1), minY = Math.min(y0, y1), maxY = Math.max(y0, y1);
    const steps = 28;
    for (const b of this.walkBlockerItems()) {
      if (b.key && (b.key === it.f.key || b.key === it.f.host)) continue; // an interior's label stands at its host
      if (b.b.maxX < minX || b.b.minX > maxX || b.b.maxY < minY || b.b.minY > maxY) continue; // segment misses the box
      if (x1 >= b.b.minX && x1 <= b.b.maxX && y1 >= b.b.minY && y1 <= b.b.maxY && pointInPolygon(x1, y1, b.ring, b.holes)) {
        // The label itself stands inside another building's footprint, such as a canal under the library.
        if (h1 < (b.top || 12) - 0.4) return true;
      }
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, h = h0 + (h1 - h0) * t;
        if (x < b.b.minX || x > b.b.maxX || y < b.b.minY || y > b.b.maxY) continue;
        if (h >= (b.top || 12) - 0.3) continue;
        if (pointInPolygon(x, y, b.ring, b.holes)) return true;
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
      this.walk.enable(spawn.x, spawn.y, spawn.yaw);
      if (spawn.moved) {
        const dist = Math.hypot(t.x - spawn.x, -t.z - spawn.y);
        this.walk.pitch = THREE.MathUtils.clamp(Math.atan2(10 - this.walk.eye, Math.max(dist, 12)), -0.05, 0.28);
        this.walk.apply();
      } else if (spawn.pitch != null) {
        this.walk.pitch = spawn.pitch;
        this.walk.apply();
      }
      this.camera.near = 0.2;
      this.camera.updateProjectionMatrix();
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
    this.shadowKey = '';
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
    SHARED.uTreeAo.value = on ? 1 : 0;
    this.shadowKey = '';
    this.invalidate(60);
  }

  setShadows(on) {
    this.sun.castShadow = on;
    this.shadowKey = '';
    this.invalidate(60);
  }

  // ------------------------------------------------------------------ shadows
  // The shadow camera covers only the area around the view target, sized to the viewing distance,
  // so close-ups get crisp shadows. It is refitted (and the shadow map re-rendered) only when the
  // target moves noticeably, the zoom level changes a step, or the sun moves.
  fitShadow(force = false) {
    const sun = this.sun;
    if (!sun.castShadow) return;
    let cx, cz, half;
    if (this.walk?.enabled) {
      const p = this.walk.pos, f = this.walk.forward();
      cx = p.x + f.x * 110; cz = -(p.y + f.y * 110); half = 240;
    } else {
      const t = this.controls.target;
      const dist = this.camera.position.distanceTo(t);
      const polar = this.controls.getPolarAngle();
      const k = 0.85 + 1.25 * THREE.MathUtils.smoothstep(polar, THREE.MathUtils.degToRad(50), THREE.MathUtils.degToRad(84));
      half = THREE.MathUtils.clamp(dist * k, 140, 1050);
      half = Math.pow(1.18, Math.ceil(Math.log(half) / Math.log(1.18))); // quantised: fewer refits while zooming
      const snap = half * 0.18;
      cx = Math.round(t.x / snap) * snap;
      cz = Math.round(t.z / snap) * snap;
    }
    const key = `${cx.toFixed(1)}|${cz.toFixed(1)}|${half.toFixed(1)}|${this.walk?.enabled ? 1 : 0}`;
    if (!force && key === this.shadowKey) return;
    this.shadowKey = key;
    const L = this.lighting.lightDir;
    const far = 2600;
    sun.target.position.set(cx, 0, cz);
    sun.position.set(cx + L.x * 1400, L.y * 1400, cz + L.z * 1400);
    sun.target.updateMatrixWorld();
    sun.updateMatrixWorld();
    const cam = sun.shadow.camera;
    cam.left = -half; cam.right = half; cam.top = half; cam.bottom = -half;
    cam.near = 50; cam.far = far;
    cam.updateProjectionMatrix();
    const texel = (2 * half) / sun.shadow.mapSize.x;
    sun.shadow.normalBias = THREE.MathUtils.clamp(texel * 1.6, 0.08, 1.2);
    this.renderer.shadowMap.needsUpdate = true;
  }

  // ------------------------------------------------------------------ frame loop
  onResize() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.labelRenderer.setSize(w, h);
    this.invalidate(100);
  }

  /** Lower the resolution on devices that cannot keep up; raise it again when there is headroom. */
  governDpr(dt) {
    this.frameTimes.push(dt);
    if (this.frameTimes.length < 45) return;
    const sorted = this.frameTimes.slice().sort((a, b) => a - b);
    const med = sorted[sorted.length >> 1];
    this.frameTimes.length = 0;
    let next = this.dpr;
    if (med > 0.027 && this.dpr > 1) next = Math.max(1, this.dpr - 0.25);
    else if (med < 0.0145 && this.dpr < this.maxDpr) next = Math.min(this.maxDpr, this.dpr + 0.25);
    if (next !== this.dpr) {
      this.dpr = next;
      this.renderer.setPixelRatio(next);
      this.renderer.setSize(this.host.clientWidth, this.host.clientHeight);
    }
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
        const hits = this.raycaster.intersectObjects(this.builder.pickables, false);
        const key = hits.find((h) => featureByKey.has(h.object.userData.key))?.object.userData.key || null;
        this.setHover(key);
        if (this.mouseClient) this.ui.showTooltip(key ? featureByKey.get(key) : null, this.mouseClient.x, this.mouseClient.y);
      }
    }

    const active = moving || selAnim || hoverAnim || now < this.activeUntil;
    if (!active && !this.needsFrame) return; // idle: nothing changed, keep the last frame
    this.needsFrame = false;
    if (moving) this.governDpr(dt);

    const dist = this.walk.enabled ? 300 : cam.position.distanceTo(this.controls.target);
    if (!this.walk.enabled) {
      // adapt the depth range to the viewing distance for crisp layering of flat surfaces
      const h = Math.max(2, cam.position.y);
      const near = THREE.MathUtils.clamp(Math.min(h, dist) * 0.06, 0.5, 40);
      if (Math.abs(near - cam.near) / cam.near > 0.15) { cam.near = near; cam.updateProjectionMatrix(); }
    }
    this.scene.fog.near = this.walk.enabled ? 420 : Math.max(1300, dist * 1.5);
    this.scene.fog.far = this.walk.enabled ? 2800 : Math.max(5200, dist * 4.6);
    this.lighting.follow(cam);
    this.lighting.update(now);
    this.fitShadow();
    this.builder.setEdgeFade(dist);

    this.builder.animate(now / 1000);
    const w = this.host.clientWidth, hgt = this.host.clientHeight;
    this.labels.update(now, w, hgt);
    this.ui.setCompass(this.walk.enabled ? -this.walk.yaw : this.controls.getAzimuthalAngle());
    const mpp = (2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) / hgt;
    this.ui.setScale(mpp, !this.walk.enabled);
    this.renderer.render(this.scene, cam);
    this.labelRenderer.render(this.scene, cam);
    this.labels.raise();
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
