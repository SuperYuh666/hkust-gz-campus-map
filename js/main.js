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

const DEFAULT_VIEW = { target: new THREE.Vector3(175, 0, 105), position: new THREE.Vector3(-305, 760, 935) };
const featureByKey = new Map(FEATURES.map((f) => [f.key, f]));

class CampusApp {
  constructor() {
    const host = document.getElementById('viewport');
    this.host = host;
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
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
    const horizon = new THREE.Color('#e3ebf0');
    scene.background = horizon;
    scene.fog = new THREE.Fog(horizon, 2000, 7000);
    this.addSky();

    const camera = new THREE.PerspectiveCamera(42, host.clientWidth / host.clientHeight, 1, 12000);
    camera.position.copy(DEFAULT_VIEW.position);
    this.camera = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_VIEW.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.screenSpacePanning = false;
    controls.minDistance = 25;
    controls.maxDistance = 3200;
    controls.maxPolarAngle = THREE.MathUtils.degToRad(86);
    controls.zoomToCursor = true;
    controls.update();
    this.controls = controls;

    this.addLights();

    const t0 = performance.now();
    this.builder = new CampusBuilder(scene, GEO, FEATURES, CATEGORIES);
    this.builder.buildAll();
    this.buildMs = Math.round(performance.now() - t0);

    this.labels = new LabelManager(scene, camera, FEATURES, CATEGORIES, this.builder.anchors, {
      onClick: (key) => this.select(key, { fly: true }),
      onHover: (key) => this.setHover(key),
      onPointerDown: (e, el) => this.beginLabelDrag(e, el),
    });
    this.labels.occluded = (it) => this.labelOccluded(it);
    this.ui = new UI(this);

    this.walk = new WalkControls(camera, renderer.domElement, (x, y) => this.isWalkBlocked(x, y));
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDirty = false;
    this.hovered = null;
    this.selected = null;
    this.flight = null;
    this.bindEvents();

    window.addEventListener('resize', () => this.onResize());
    this.last = performance.now();
    renderer.setAnimationLoop(() => this.frame());
    this.ui.doneLoading(`${this.builder.featureObjects.size} 个对象 · ${GEO.buildings.length} 栋建筑轮廓 · ${this.builder.treeCount} 棵示意树木 · 生成用时 ${this.buildMs} ms`);
    window.__campusReady = true;
  }

  addSky() {
    const geo = new THREE.SphereGeometry(10000, 32, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color('#7fb2e0') }, mid: { value: new THREE.Color('#cfe1ee') }, bottom: { value: new THREE.Color('#e3ebf0') } },
      vertexShader: 'varying vec3 vPos; void main(){ vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; varying vec3 vPos; void main(){ float h = vPos.y; vec3 c = h > 0.0 ? mix(mid, top, pow(clamp(h*1.6,0.0,1.0),0.7)) : bottom; c = mix(bottom, c, smoothstep(-0.02, 0.06, h)); gl_FragColor = vec4(c,1.0); }',
    });
    this.sky = new THREE.Mesh(geo, mat);
    this.sky.renderOrder = -1;
    this.scene.add(this.sky);
  }

  addLights() {
    const hemi = new THREE.HemisphereLight('#eaf3ff', '#8a8572', 1.25);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight('#fff3df', 2.4);
    // morning sun from the south-east (Guangzhou, ~23 deg N)
    sun.position.set(520, 820, 640);
    sun.target.position.set(120, 0, 60);
    sun.castShadow = true;
    sun.shadow.mapSize.set(4096, 4096);
    const s = sun.shadow.camera;
    s.left = -820; s.right = 820; s.top = 820; s.bottom = -820; s.near = 100; s.far = 2600;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.8;
    this.scene.add(sun, sun.target);
    this.sun = sun;
  }

  // ------------------------------------------------------------------ events & picking
  bindEvents() {
    const dom = this.renderer.domElement;
    let down = null;
    dom.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; this.cancelFlight(); });
    dom.addEventListener('pointerup', (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (moved < 5 && performance.now() - down.t < 600 && e.button === 0 && !this.walk.enabled) {
        const key = this.pick(e.clientX, e.clientY);
        this.select(key, { fly: false });
      }
      down = null;
    });
    dom.addEventListener('dblclick', (e) => {
      if (this.walk.enabled) return;
      const key = this.pick(e.clientX, e.clientY);
      if (key) this.select(key, { fly: true });
    });
    dom.addEventListener('pointermove', (e) => {
      this.mouseClient = { x: e.clientX, y: e.clientY };
      const r = dom.getBoundingClientRect();
      this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.pointerInside = true;
      this.pointerDirty = true;
    });
    dom.addEventListener('pointerleave', () => { this.pointerInside = false; this.setHover(null); this.ui.showTooltip(null); });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { if (this.walk.enabled) this.toggleWalk(false); else this.select(null); }
    });
  }

  pick(cx, cy) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.builder.pickables, false);
    for (const h of hits) if (h.object.userData.key && featureByKey.has(h.object.userData.key)) return h.object.userData.key;
    return null;
  }

  setHover(key) {
    if (key === this.hovered) return;
    if (this.hovered && this.hovered !== this.selected) this.highlight(this.hovered, 0);
    this.hovered = key;
    this.labels.hovered = key;
    this.labels.lastUpdate = 0;
    if (key && key !== this.selected) this.highlight(key, 1);
    this.renderer.domElement.style.cursor = key ? 'pointer' : '';
  }

  highlight(key, level) {
    const objs = this.builder.featureObjects.get(key);
    if (!objs) return;
    const f = featureByKey.get(key);
    const color = new THREE.Color(CATEGORIES[f?.cat]?.color || '#ffcc00');
    for (const obj of objs) {
      obj.traverse((o) => {
        if (!o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (!m || !m.emissive) continue;
          if (!m.userData.baseEmissive) m.userData.baseEmissive = m.emissive.clone();
          if (level === 0) m.emissive.copy(m.userData.baseEmissive);
          else m.emissive.copy(color).multiplyScalar(level === 2 ? 0.32 : 0.18);
        }
      });
    }
  }

  select(key, { fly = false } = {}) {
    if (this.selected && this.selected !== key) this.highlight(this.selected, 0);
    this.selected = key || null;
    this.labels.setSelected(this.selected);
    this.ui.markSelected(this.selected);
    if (!key) { this.ui.showInfo(null); return; }
    this.highlight(key, 2);
    this.ui.showInfo(featureByKey.get(key));
    if (fly) {
      if (this.walk.enabled) this.toggleWalk(false);
      this.flyTo(key);
    }
  }

  // ------------------------------------------------------------------ camera moves
  flyTo(key) {
    const a = this.builder.anchors.get(key);
    const box = this.builder.bounds.get(key);
    if (!a && !box) return;
    const target = box ? box.getCenter(new THREE.Vector3()) : new THREE.Vector3(a.x, 0, -a.y);
    if (a) target.set(a.x, 0, -a.y);
    target.y = 0;
    const size = box ? box.getSize(new THREE.Vector3()) : new THREE.Vector3(60, 30, 60);
    const radius = Math.max(size.x, size.z, size.y * 1.5) / 2;
    const dist = THREE.MathUtils.clamp(radius * 2.6 + 90, 150, 1700);
    const az = this.controls.getAzimuthalAngle();
    const polar = THREE.MathUtils.degToRad(56);
    const pos = new THREE.Vector3().setFromSphericalCoords(dist, polar, az).add(target);
    this.animateTo(target, pos);
  }

  animateTo(target, position, duration = 1100) {
    // a stale hover tooltip would otherwise float over the moving scene
    this.setHover(null);
    this.ui.showTooltip(null);
    this.flight = {
      t0: performance.now(), duration,
      fromT: this.controls.target.clone(), fromP: this.camera.position.clone(), toT: target, toP: position,
    };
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
    this.animateTo(t, new THREE.Vector3(t.x, d, t.z + 0.5));
  }

  faceNorth() {
    if (this.walk.enabled) { this.walk.yaw = 0; return; }
    const t = this.controls.target.clone();
    const sph = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(t));
    sph.theta = 0;
    this.animateTo(t, new THREE.Vector3().setFromSpherical(sph).add(t), 700);
  }

  isWalkBlocked(x, y) {
    for (const it of this.builder.walkBlockers.query(x, y)) {
      const { b } = it;
      if (x < b.minX - 0.5 || x > b.maxX + 0.5 || y < b.minY - 0.5 || y > b.maxY + 0.5) continue;
      for (const [ox, oy] of [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]])
        if (pointInPolygon(x + ox, y + oy, it.ring, it.holes)) return true;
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

  // Fly-to puts the orbit target inside the building. Walk mode needs open ground
  // far enough back that the facade does not fill the whole view.
  findWalkSpawn(tx, ty, yaw) {
    const minClear = 22;
    const open = (x, y) => !this.isWalkBlocked(x, y) && this.buildingClearance(x, y) >= minClear;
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
        if (this.isWalkBlocked(x, y)) continue;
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
    const steps = 28;
    for (const b of this.walkBlockerItems()) {
      if (b.key && b.key === it.f.key) continue;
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

  toggleWalk(force) {
    const on = force ?? !this.walk.enabled;
    if (on === this.walk.enabled) return;
    if (on) {
      this.cancelFlight();
      this.savedView = { target: this.controls.target.clone(), position: this.camera.position.clone() };
      // start on the ground below the orbit target, facing the current view direction
      const t = this.controls.target;
      const yaw0 = Math.atan2(t.x - this.camera.position.x, -(t.z - this.camera.position.z));
      const spawn = this.findWalkSpawn(t.x, -t.z, yaw0);
      this.controls.enabled = false;
      this.walk.enable(spawn.x, spawn.y, spawn.yaw);
      if (spawn.moved) {
        const dist = Math.hypot(t.x - spawn.x, -t.z - spawn.y);
        this.walk.pitch = THREE.MathUtils.clamp(Math.atan2(10 - this.walk.eye, Math.max(dist, 12)), -0.05, 0.28);
        this.walk.apply();
      }
      this.camera.near = 0.2;
      this.camera.updateProjectionMatrix();
      this.labels.walkMode = true;
      this.labels.lastUpdate = 0;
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
    this.ui.setWalkUI(on);
  }

  // ------------------------------------------------------------------ frame loop
  onResize() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.labelRenderer.setSize(w, h);
  }

  frame() {
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    const cam = this.camera;
    if (this.flight) {
      const f = this.flight;
      let k = (now - f.t0) / f.duration;
      if (k >= 1) { k = 1; this.flight = null; this.pointerDirty = !!this.pointerInside; }
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      this.controls.target.lerpVectors(f.fromT, f.toT, e);
      cam.position.lerpVectors(f.fromP, f.toP, e);
    }
    if (this.walk.enabled) {
      this.walk.update(dt);
    } else {
      this.controls.update();
      // keep the orbit target inside a sensible area
      const t = this.controls.target;
      t.x = THREE.MathUtils.clamp(t.x, -1500, 1800);
      t.z = THREE.MathUtils.clamp(t.z, -1700, 1500);
      t.y = 0;
      // adapt the depth range to the viewing distance for crisp layering of flat surfaces
      const h = Math.max(2, cam.position.y);
      const near = THREE.MathUtils.clamp(Math.min(h, cam.position.distanceTo(t)) * 0.06, 0.5, 40);
      if (Math.abs(near - cam.near) / cam.near > 0.15) { cam.near = near; cam.updateProjectionMatrix(); }
    }
    const dist = this.walk.enabled ? 300 : cam.position.distanceTo(this.controls.target);
    this.scene.fog.near = this.walk.enabled ? 500 : Math.max(1200, dist * 1.4);
    this.scene.fog.far = this.walk.enabled ? 3200 : Math.max(5000, dist * 4.5);
    this.sky.position.copy(cam.position);

    if (this.pointerDirty && !this.walk.enabled && !this.flight) {
      this.pointerDirty = false;
      this.raycaster.setFromCamera(this.pointer, cam);
      const hits = this.raycaster.intersectObjects(this.builder.pickables, false);
      const key = hits.find((h) => featureByKey.has(h.object.userData.key))?.object.userData.key || null;
      this.setHover(key);
      if (this.mouseClient) this.ui.showTooltip(key ? featureByKey.get(key) : null, this.mouseClient.x, this.mouseClient.y);
    }

    this.builder.animate(now / 1000);
    const w = this.host.clientWidth, hgt = this.host.clientHeight;
    this.labels.update(now, w, hgt);
    this.ui.setCompass(this.walk.enabled ? -this.walk.yaw : this.controls.getAzimuthalAngle());
    const mpp = (2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) / hgt;
    this.ui.setScale(mpp, !this.walk.enabled);
    this.renderer.render(this.scene, cam);
    this.labelRenderer.render(this.scene, cam);
  }
}

try {
  window.campusApp = new CampusApp();
} catch (err) {
  console.error(err);
  const box = document.getElementById('fallback');
  if (box) { box.hidden = false; box.querySelector('.err').textContent = String(err && err.message ? err.message : err); }
}
