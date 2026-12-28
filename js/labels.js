// HTML labels attached to 3D anchors, with level-of-detail by distance and screen-space decluttering.
//
// Moving a label must not repaint the page. Every label is a layer of its own (`will-change: transform` in style.css): the browser
// paints it once and from then on only shifts the finished picture. Without that each step of the camera had the whole sheet of
// labels painted again, which took several times as long as drawing the campus.
import * as THREE from 'three';

const MAX_DIST = { 1: 6000, 2: 1400, 3: 700 };

export class LabelManager {
  constructor(host, camera, features, categories, anchors, handlers) {
    this.camera = camera;
    this.layer = document.createElement('div');
    this.layer.className = 'label-layer';
    host.appendChild(this.layer);
    this.enabled = true;
    this.walkMode = false;
    this.selected = null;
    this.hovered = null;
    this.items = [];
    this.fresh = [];
    this.byKey = new Map();
    this.lastUpdate = 0;
    this.lastCam = new THREE.Vector3(Infinity, 0, 0);
    this.lastQuat = new THREE.Quaternion();
    this._v = new THREE.Vector3();
    this._m = new THREE.Matrix4();
    for (const f of features) {
      if (!f.label) continue;
      const a = anchors.get(f.key);
      if (!a) continue;
      const cat = categories[f.cat];
      const water = f.type === 'water';
      const el = document.createElement('div');
      el.className = `map-label lvl-${f.label} cat-${f.cat}${water ? ' is-water' : ''} off`;
      el.style.setProperty('--c', cat?.color || '#555');
      const text = f.labelText || f.zh.replace(/（.*?）$/, '').replace(/ 教学科研楼$/, '');
      const showCode = f.code && !text.includes(f.code);
      el.innerHTML = '<div class="ml-pill"><i class="ml-dot"></i><span class="ml-zh"></span></div><i class="ml-stem"></i>';
      el.querySelector('.ml-zh').textContent = text;
      if (showCode) {
        const c = document.createElement('span');
        c.className = 'ml-code';
        c.textContent = f.code;
        el.querySelector('.ml-pill').appendChild(c);
      }
      el.title = `${f.zh} · ${f.en}`;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', `${f.zh}（${f.en}）`);
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (el.dataset.dragged === '1') { el.dataset.dragged = '0'; return; }
        handlers.onClick?.(f.key);
      });
      el.addEventListener('pointerdown', (e) => handlers.onPointerDown?.(e, el));
      el.addEventListener('pointerenter', () => handlers.onHover?.(f.key));
      el.addEventListener('pointerleave', () => handlers.onHover?.(null));
      this.layer.appendChild(el);
      const it = { f, el, at: new THREE.Vector3(a.x, water ? 1.5 : a.h, -a.y), w: 0, h: 0, level: f.label, shown: false, live: true, css: '' };
      this.items.push(it);
      this.byKey.set(f.key, it);
    }
    for (const it of this.items) { it.w = it.el.offsetWidth; it.h = it.el.offsetHeight; } // one layout for all
    for (const it of this.items) this._live(it, false); // hidden labels cost nothing
  }

  /** In the page or out of it. */
  _live(it, on) { if (it.live !== on) { it.live = on; it.el.style.display = on ? '' : 'none'; } }

  /** Put every label over its anchor. `settle`: the view has come to rest, text sits on whole pixels. */
  place(width, height, settle = false) {
    const cam = this.camera, M = this._m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), v = this._v, k = settle ? window.devicePixelRatio || 1 : 0;
    for (const it of this.items) {
      if (!it.live) continue;
      v.copy(it.at).applyMatrix4(M);
      let x = (v.x * 0.5 + 0.5) * width - it.w / 2, y = (0.5 - v.y * 0.5) * height - it.h;
      if (v.z < (cam.reversedDepth ? 0 : -1) || v.z > 1) { x = -9999; y = 0; }
      if (k) { x = Math.round(x * k) / k; y = Math.round(y * k) / k; }
      const css = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;
      if (css !== it.css) it.el.style.transform = it.css = css;
    }
    // an element that has just come back into the page fades in from the next frame on
    if (this.fresh.length) { const list = this.fresh; this.fresh = []; requestAnimationFrame(() => { for (const it of list) if (it.shown) it.el.classList.remove('off'); }); }
  }

  setEnabled(on) { this.enabled = on; this.lastUpdate = 0; }

  setSelected(key) { this.selected = key; this.lastUpdate = 0; }

  update(now, width, height) {
    const cam = this.camera;
    // skip the work when nothing relevant changed since the last pass
    const camMoved = cam.position.distanceToSquared(this.lastCam) > 0.01 || 1 - Math.abs(cam.quaternion.dot(this.lastQuat)) > 1e-7;
    if (now - this.lastUpdate < 110 && this.lastUpdate !== 0) return;
    if (!camMoved && this.lastUpdate !== 0 && this.width === width && this.height === height) return;
    this.lastUpdate = now;
    this.lastCam.copy(cam.position);
    this.lastQuat.copy(cam.quaternion);
    this.width = width; this.height = height;
    const cands = [];
    for (const it of this.items) {
      const sel = it.f.key === this.selected || it.f.key === this.hovered;
      const state = it.f.key === this.selected ? 2 : it.f.key === this.hovered ? 1 : 0;
      if (state !== (it.state || 0)) { it.state = state; it.el.classList.toggle('selected', state === 2); it.el.classList.toggle('hovered', state === 1); it.stale = true; }
      if (it.stale && it.live) { it.w = it.el.offsetWidth; it.h = it.el.offsetHeight; it.stale = false; } // a chosen label may be wider
      const d = cam.position.distanceTo(it.at);
      const maxD = this.walkMode ? (it.level === 1 ? 900 : 380) : MAX_DIST[it.level];
      const want = sel || (this.enabled && d < maxD);
      if (!want || this.suppress?.(it)) { this._hide(it); continue; }
      if (!sel && this.occluded?.(it)) { this._hide(it); continue; }
      this._v.copy(it.at).project(cam);
      if (this._v.z < -1 || this._v.z > 1 || Math.abs(this._v.x) > 1.15 || Math.abs(this._v.y) > 1.15) { this._hide(it); continue; }
      const sx = (this._v.x * 0.5 + 0.5) * width, sy = (-this._v.y * 0.5 + 0.5) * height;
      cands.push({ it, sel, d, rect: [sx - it.w / 2 - 4, sy - it.h - 2, sx + it.w / 2 + 4, sy - 8] });
    }
    cands.sort((a, b) => (b.sel - a.sel) || (a.it.level - b.it.level) || (a.d - b.d));
    const placed = [];
    for (const c of cands) {
      const r = c.rect;
      const hit = !c.sel && placed.some((p) => r[0] < p[2] && r[2] > p[0] && r[1] < p[3] && r[3] > p[1]);
      if (hit) { this._hide(c.it); continue; }
      placed.push(r);
      this._show(c.it);
    }
  }

  _show(it) {
    if (it.shown) return;
    it.shown = true;
    clearTimeout(it.timer);
    if (it.live) it.el.classList.remove('off'); else { this._live(it, true); this.fresh.push(it); }
  }

  _hide(it) {
    if (!it.shown) return;
    it.shown = false;
    it.el.classList.add('off');
    it.timer = setTimeout(() => this._live(it, false), 260); // after the fade
  }
}
