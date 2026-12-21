// HTML labels attached to 3D anchors, with level-of-detail by distance and screen-space decluttering.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

const MAX_DIST = { 1: 6000, 2: 1400, 3: 700 };

export class LabelManager {
  constructor(scene, camera, features, categories, anchors, handlers) {
    this.camera = camera;
    this.enabled = true;
    this.walkMode = false;
    this.selected = null;
    this.hovered = null;
    this.items = [];
    this.lastUpdate = 0;
    this._v = new THREE.Vector3();
    for (const f of features) {
      if (!f.label) continue;
      const a = anchors.get(f.key);
      if (!a) continue;
      const el = document.createElement('div');
      const cat = categories[f.cat];
      el.className = `map-label lvl-${f.label} cat-${f.cat} off`;
      el.style.setProperty('--c', cat?.color || '#555');
      const text = f.labelText || f.zh.replace(/（.*?）$/, '').replace(/ 教学科研楼$/, '');
      const showCode = f.code && !text.includes(f.code);
      el.innerHTML = `<span class="zh"></span>${showCode ? '<span class="code"></span>' : ''}`;
      el.querySelector('.zh').textContent = text;
      if (showCode) el.querySelector('.code').textContent = f.code;
      el.title = `${f.zh} · ${f.en}`;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (el.dataset.dragged === '1') { el.dataset.dragged = '0'; return; }
        handlers.onClick?.(f.key);
      });
      el.addEventListener('pointerdown', (e) => handlers.onPointerDown?.(e, el));
      el.addEventListener('pointerenter', () => handlers.onHover?.(f.key));
      el.addEventListener('pointerleave', () => handlers.onHover?.(null));
      const obj = new CSS2DObject(el);
      obj.center.set(0.5, 1.0);
      obj.position.set(a.x, a.h, -a.y);
      scene.add(obj);
      this.items.push({ f, el, obj, w: 0, h: 0, level: f.label, shown: false });
    }
  }

  setEnabled(on) { this.enabled = on; this.lastUpdate = 0; }

  setSelected(key) { this.selected = key; this.lastUpdate = 0; }

  update(now, width, height) {
    if (now - this.lastUpdate < 110) return;
    this.lastUpdate = now;
    const cam = this.camera;
    const cands = [];
    for (const it of this.items) {
      const sel = it.f.key === this.selected || it.f.key === this.hovered;
      it.el.classList.toggle('selected', it.f.key === this.selected);
      const d = cam.position.distanceTo(it.obj.position);
      const maxD = this.walkMode ? (it.level === 1 ? 900 : 380) : MAX_DIST[it.level];
      const want = sel || (this.enabled && d < maxD);
      if (!want) { this._hide(it); continue; }
      if (!sel && this.occluded?.(it)) { this._hide(it); continue; }
      this._v.copy(it.obj.position).project(cam);
      if (this._v.z < -1 || this._v.z > 1 || Math.abs(this._v.x) > 1.2 || Math.abs(this._v.y) > 1.2) { this._hide(it); continue; }
      if (!it.measured) {
        const w = it.el.offsetWidth; // 0 while CSS2DRenderer still has it display:none
        if (w) { it.w = w; it.h = it.el.offsetHeight; it.measured = true; } else { it.w = 64; it.h = 22; }
      }
      const sx = (this._v.x * 0.5 + 0.5) * width, sy = (-this._v.y * 0.5 + 0.5) * height;
      cands.push({ it, sel, d, rect: [sx - it.w / 2 - 3, sy - it.h - 3, sx + it.w / 2 + 3, sy + 1] });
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

  _show(it) { if (!it.shown) { it.el.classList.remove('off'); it.shown = true; } }
  _hide(it) { if (it.shown !== false || !it.el.classList.contains('off')) { it.el.classList.add('off'); it.shown = false; } }
}
