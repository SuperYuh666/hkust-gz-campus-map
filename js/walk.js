// First-person "walk" mode: WASD / arrow keys to move, drag to look around, Shift to run.
// Movement eases in and out; collision is a simple 2D test against building footprints and tree trunks.
// Inside an interior, floorAt(x, y, z) gives the floor under the walker (stairs, bleachers, an upper floor), or
// null where the step is too high or something stands in the way.
import * as THREE from 'three';

export class WalkControls {
  constructor(camera, dom, isBlocked, floorAt = null) {
    this.camera = camera;
    this.dom = dom;
    this.isBlocked = isBlocked; // (x, y) map coords -> bool
    this.floorAt = floorAt; // (x, y, current floor) -> floor height or null
    this.floor = 0;
    this.floorShown = 0; // eased floor height for the eye
    this.enabled = false;
    this.eye = 1.7;
    this.yaw = 0; // 0 = looking north (-Z); positive turns towards east
    this.pitch = 0;
    this.keys = new Set();
    this.drag = null;
    this.vel = new THREE.Vector2(); // map-plane velocity, m/s
    this.turn = 0;
    this.bob = 0;
    this._dir = new THREE.Vector3();
    this._onKey = (e) => this.onKey(e);
    this._onDown = (e) => this.onDown(e);
    this._onMove = (e) => this.onMove(e);
    this._onUp = (e) => this.onUp(e);
    this._onBlur = () => this.keys.clear();
  }

  enable(x, y, yaw, floor = 0) {
    this.enabled = true;
    this.pos = new THREE.Vector2(x, y);
    this.floor = this.floorShown = floor;
    this.yaw = yaw;
    this.pitch = -0.04;
    this.vel.set(0, 0);
    this.keys.clear();
    window.addEventListener('keydown', this._onKey);
    window.addEventListener('keyup', this._onKey);
    window.addEventListener('blur', this._onBlur);
    this.dom.addEventListener('pointerdown', this._onDown);
    window.addEventListener('pointermove', this._onMove);
    window.addEventListener('pointerup', this._onUp);
    this.apply();
  }

  disable() {
    this.enabled = false;
    window.removeEventListener('keydown', this._onKey);
    window.removeEventListener('keyup', this._onKey);
    window.removeEventListener('blur', this._onBlur);
    this.dom.removeEventListener('pointerdown', this._onDown);
    window.removeEventListener('pointermove', this._onMove);
    window.removeEventListener('pointerup', this._onUp);
    this.keys.clear();
  }

  onKey(e) {
    const k = e.key.toLowerCase();
    const map = { w: 'f', arrowup: 'f', s: 'b', arrowdown: 'b', a: 'l', arrowleft: 'l', d: 'r', arrowright: 'r', shift: 'run', q: 'tl', e: 'tr' };
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (!map[k] || e.metaKey || e.ctrlKey) return;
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
    this.looked = true;
  }
  onUp() { this.drag = null; }

  /** Unit forward direction in map coordinates. */
  forward() { return { x: Math.sin(this.yaw), y: Math.cos(this.yaw) }; }

  /** Advance one frame; returns true when the view changed. */
  update(dt) {
    if (!this.enabled) return false;
    const turnTarget = (this.keys.has('tr') ? 1 : 0) - (this.keys.has('tl') ? 1 : 0);
    this.turn += (turnTarget - this.turn) * Math.min(1, dt * 10);
    if (Math.abs(this.turn) > 1e-3) this.yaw += this.turn * dt * 1.5;
    let f = 0, s = 0;
    if (this.keys.has('f')) f += 1;
    if (this.keys.has('b')) f -= 1;
    if (this.keys.has('r')) s += 1;
    if (this.keys.has('l')) s -= 1;
    const speed = this.keys.has('run') ? 15 : 5.2;
    let tx = 0, ty = 0;
    if (f || s) {
      const fx = Math.sin(this.yaw), fy = Math.cos(this.yaw); // forward in map coords
      const rx = Math.cos(this.yaw), ry = -Math.sin(this.yaw); // right
      const l = Math.hypot(f, s);
      tx = ((fx * f + rx * s) / l) * speed; ty = ((fy * f + ry * s) / l) * speed;
    }
    // ease towards the target velocity (quicker to stop than to start)
    const k = Math.min(1, dt * (f || s ? 7 : 10));
    this.vel.x += (tx - this.vel.x) * k;
    this.vel.y += (ty - this.vel.y) * k;
    const sp = this.vel.length();
    let moved = Math.abs(this.turn) > 1e-3 || this.looked;
    this.looked = false;
    if (sp > 0.02) {
      const dx = this.vel.x * dt, dy = this.vel.y * dt;
      const p = this.pos;
      const floorAt = (x, y) => (this.isBlocked(x, y) ? null : this.floorAt ? this.floorAt(x, y, this.floor) : 0);
      let fl;
      if ((fl = floorAt(p.x + dx, p.y + dy)) !== null) p.set(p.x + dx, p.y + dy);
      else if ((fl = floorAt(p.x + dx, p.y)) !== null) { p.x += dx; this.vel.y *= 0.5; }
      else if ((fl = floorAt(p.x, p.y + dy)) !== null) { p.y += dy; this.vel.x *= 0.5; }
      else this.vel.set(0, 0);
      if (fl !== null) this.floor = fl;
      this.bob += dt * sp * 1.25;
      moved = true;
    } else if (sp > 0) this.vel.set(0, 0);
    // the eye follows steps and stairs smoothly
    const df = this.floor - this.floorShown;
    if (Math.abs(df) > 0.002) { this.floorShown += df * Math.min(1, dt * 12); moved = true; } else this.floorShown = this.floor;
    if (moved) this.apply();
    return moved;
  }

  apply() {
    const c = this.camera;
    const bobY = Math.sin(this.bob * 2) * 0.035 * Math.min(1, this.vel.length() / 5);
    c.position.set(this.pos.x, this.floorShown + this.eye + bobY, -this.pos.y);
    this._dir.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
    c.lookAt(this._dir.add(c.position));
  }
}
