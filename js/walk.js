// First-person "walk" mode: WASD / arrow keys to move, drag to look around, Shift to run.
// Collision is a simple 2D test against building footprints.
import * as THREE from 'three';

export class WalkControls {
  constructor(camera, dom, isBlocked) {
    this.camera = camera;
    this.dom = dom;
    this.isBlocked = isBlocked; // (x, y) map coords -> bool
    this.enabled = false;
    this.eye = 1.7;
    this.yaw = 0; // 0 = looking north (-Z); positive turns towards east
    this.pitch = 0;
    this.keys = new Set();
    this.drag = null;
    this._onKey = (e) => this.onKey(e);
    this._onDown = (e) => this.onDown(e);
    this._onMove = (e) => this.onMove(e);
    this._onUp = (e) => this.onUp(e);
  }

  enable(x, y, yaw) {
    this.enabled = true;
    this.pos = new THREE.Vector2(x, y);
    this.yaw = yaw;
    this.pitch = -0.04;
    this.keys.clear();
    window.addEventListener('keydown', this._onKey);
    window.addEventListener('keyup', this._onKey);
    this.dom.addEventListener('pointerdown', this._onDown);
    window.addEventListener('pointermove', this._onMove);
    window.addEventListener('pointerup', this._onUp);
    this.apply();
  }

  disable() {
    this.enabled = false;
    window.removeEventListener('keydown', this._onKey);
    window.removeEventListener('keyup', this._onKey);
    this.dom.removeEventListener('pointerdown', this._onDown);
    window.removeEventListener('pointermove', this._onMove);
    window.removeEventListener('pointerup', this._onUp);
    this.keys.clear();
  }

  onKey(e) {
    const k = e.key.toLowerCase();
    const map = { w: 'f', arrowup: 'f', s: 'b', arrowdown: 'b', a: 'l', arrowleft: 'l', d: 'r', arrowright: 'r', shift: 'run', q: 'tl', e: 'tr' };
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (!map[k]) return;
    e.preventDefault();
    if (e.type === 'keydown') this.keys.add(map[k]); else this.keys.delete(map[k]);
  }

  onDown(e) { this.drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; }
  onMove(e) {
    if (!this.drag) return;
    const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
    this.drag.x = e.clientX; this.drag.y = e.clientY;
    this.yaw += dx * 0.0032;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0032, -1.2, 1.2);
    this.apply();
  }
  onUp() { this.drag = null; }

  update(dt) {
    if (!this.enabled) return;
    if (this.keys.has('tl')) this.yaw -= dt * 1.4;
    if (this.keys.has('tr')) this.yaw += dt * 1.4;
    let f = 0, s = 0;
    if (this.keys.has('f')) f += 1;
    if (this.keys.has('b')) f -= 1;
    if (this.keys.has('r')) s += 1;
    if (this.keys.has('l')) s -= 1;
    if (f || s) {
      const speed = (this.keys.has('run') ? 16 : 5.5) * dt;
      const fx = Math.sin(this.yaw), fy = Math.cos(this.yaw); // forward in map coords
      const rx = Math.cos(this.yaw), ry = -Math.sin(this.yaw); // right
      const l = Math.hypot(f, s);
      const dx = ((fx * f + rx * s) / l) * speed, dy = ((fy * f + ry * s) / l) * speed;
      const p = this.pos;
      if (!this.isBlocked(p.x + dx, p.y + dy)) p.set(p.x + dx, p.y + dy);
      else if (!this.isBlocked(p.x + dx, p.y)) p.x += dx;
      else if (!this.isBlocked(p.x, p.y + dy)) p.y += dy;
    }
    this.apply();
  }

  apply() {
    const c = this.camera;
    c.position.set(this.pos.x, this.eye, -this.pos.y);
    const dir = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
    c.lookAt(c.position.clone().add(dir));
  }
}
