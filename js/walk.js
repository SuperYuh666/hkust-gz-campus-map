// First person: the walk mode, with the manners of a first-person game.
//
//   looking   while the mouse is held by the picture (a click on it; Esc lets go) it turns the head, otherwise dragging does. The wheel sets the
//             angle of view (R: as it was), the right button looks closer, F asks what one looks at
//   walking   WASD, Shift to run, Space to jump, C to duck; a finger on the left half of a touch screen is a stick, one on the right half looks
//             round; a gamepad works as well. Speed comes and goes within a tenth of a second, the same at every frame rate
//   in the way: the walker is a round body. It goes up to what it meets and on along it in whatever direction that runs, rolls round corners, steps
//             onto what is low, and is set free should it ever be caught
//
// What was learnt where (methods and values, no code): going up to a wall, then on along it with what is left of the step, and stepping up what is no
// higher than a stair: Quake III Arena, bg_slidemove.c (id Software) · a small gap to every wall, and pushing out whoever is inside one: Rapier's
// character controller (Dimforge, Apache 2.0) · several short steps per frame: three.js, games_fps (MIT) · the eye goes up a stair evenly: Source SDK
// 2013, SmoothViewOnStairs (Valve) · a wider view when running, hopping on while the key is held, false jumps of the mouse in Chrome: Quality Godot
// First Person Controller (Colormatic Studios, MIT) · stick and look for two thumbs, dead zone of a gamepad: PlayCanvas (MIT).
import * as THREE from 'three';

const { clamp, degToRad, radToDeg } = THREE.MathUtils;
const KEYS = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', KeyQ: 'tl', ArrowLeft: 'tl', KeyE: 'tr', ArrowRight: 'tr', ShiftLeft: 'run', ShiftRight: 'run', Space: 'jump', KeyC: 'duck' };
const PACE = { out: 4.4, in: 3.3 }, RUN = { out: 8.6, in: 5.6 }, FAST = 15, WIND = 1.6; // m/s; whoever keeps running straight on in the open gets faster still, after so many seconds
const GAIN = 11, STOP = 13, AIR = 2.2; // how quickly speed comes, goes, and changes in the air (1/s)
const JUMP = 3.7, FALL = 13; // m/s, m/s²
const SHORT = 0.07; // longest step that is tried at once, metres
const FAN = 0.13, WIDEST = 11; // to both sides of the way wished for, directions are tried this far apart (radians), so many of them
const EYE = 1.7, LOW = 1.05;
const LOOK = 0.0022, DRAG = 0.0034, TOUCH = 0.0055, TURN = 1.9; // radians per pixel, per second
export const VIEW = { usual: 66, least: 35, most: 95 }; // vertical angle of view, degrees
const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const soon = (k, dt) => 1 - Math.exp(-k * dt); // share of the way to a goal that is made in dt seconds, whatever the frame rate

export class WalkControls {
  /**
   * `world.ground(x, y, z, lift)`: height of what one stands on at a place on the map, for somebody who comes from the height z and is `lift` metres off the ground;
   * null where there is no room. `world.indoors()`: is the eye in a room? `world.told(what)`: the mouse is held or let go, the thumb has moved the stick.
   */
  constructor(camera, dom, world) {
    Object.assign(this, { camera, dom, world });
    this.enabled = false;
    this.floor = 0; this.floorShown = 0; // what one stands on, and the height that the eye has got to
    this.lift = 0; this.rise = 0; // off the ground (m), and how fast one goes up (m/s)
    this.eye = EYE;
    this.yaw = 0; this.pitch = 0; // yaw 0 = looking north (-Z); positive turns towards east
    this.keys = new Set();
    this.vel = new THREE.Vector2(); // on the map, m/s
    this.turn = 0; this.bob = 0; this.sway = 0; this.dip = 0; this.wind = 0; this.side = 1;
    this.wall = null; // direction of the wall one leans on
    this.fov = VIEW.usual; this.closer = false; this.wide = 0;
    try { this.fov = clamp(+localStorage.getItem('campus-fov') || VIEW.usual, VIEW.least, VIEW.most); } catch { /* private mode */ }
    this.drag = null; this.stick = null; this.held = false; this.freed = -1e9; this.tap = 0;
    this._dir = new THREE.Vector3();
    const on = (target, list) => Object.entries(list).map(([type, fn]) => [target, type, fn]);
    this._on = [
      ...on(window, { keydown: (e) => this.onKey(e), keyup: (e) => this.onKey(e), blur: () => this.still(), pointermove: (e) => this.onMove(e), pointerup: (e) => this.onUp(e), pointercancel: (e) => this.onUp(e) }),
      ...on(document, { mousemove: (e) => this.onMouse(e), pointerlockchange: () => this.onHold(), visibilitychange: () => this.still() }),
      ...on(dom, { pointerdown: (e) => this.onDown(e), wheel: (e) => this.onWheel(e), contextmenu: (e) => e.preventDefault() }),
    ];
  }

  enable(x, y, yaw, floor = 0) {
    this.enabled = true;
    this.pos = new THREE.Vector2(x, y);
    this.floor = this.floorShown = floor;
    this.lift = this.rise = this.dip = this.sway = this.wind = this.turn = this.wide = 0;
    this.eye = EYE; this.wall = null; this.closest = false;
    this.yaw = yaw; this.pitch = -0.04;
    this.vel.set(0, 0);
    this.usual = this.camera.fov;
    document.activeElement?.blur?.(); // or Space would press the button that began the walk once more
    for (const [t, type, fn] of this._on) t.addEventListener(type, fn, type === 'wheel' ? { passive: false } : undefined);
    this.still();
    this.lens(1);
    this.apply();
  }

  disable() {
    this.enabled = false;
    this.release();
    for (const [t, type, fn] of this._on) t.removeEventListener(type, fn);
    this.still();
    this.held = false; this.world.told?.('mouse', false);
    this.camera.fov = this.usual; this.camera.updateProjectionMatrix();
  }

  /** Let go of every key and finger: a key released while another window has the keyboard is never told. */
  still() { this.keys.clear(); this.drag = this.stick = null; this.closer = false; this.world.told?.('stick', null); }

  // ------------------------------------------------------------------ mouse, keys, fingers
  /** Have the picture hold the mouse, so that it turns the head without an end. The browser may refuse; then one drags. */
  hold() {
    if (this.held || !this.dom.requestPointerLock) return;
    try { this.dom.requestPointerLock()?.catch?.(() => {}); } catch { /* not allowed here */ }
  }
  release() { if (document.pointerLockElement === this.dom) document.exitPointerLock(); }

  onHold() {
    const held = document.pointerLockElement === this.dom;
    if (this.held && !held) { this.freed = performance.now(); this.still(); }
    this.held = held; if (held) this.drag = null;
    this.world.told?.('mouse', held);
  }

  /** Esc: true if it only lets go of the mouse (some browsers tell the page of the key, others do not). */
  escape() { if (this.held) { this.release(); return true; } return performance.now() - this.freed < 350; }

  onKey(e) {
    const k = KEYS[e.code]; // the place of the key, whatever is written on it
    if (e.type === 'keyup' && (e.key === 'Meta' || e.key === 'Alt')) { this.keys.clear(); return; } // macOS does not tell what was let go meanwhile
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (e.type === 'keyup') { if (k) { this.keys.delete(k); e.preventDefault(); } return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'KeyF' && !e.repeat) this.world.told?.('ask');
    if (e.code === 'KeyR') { this.widen(VIEW.usual / this.fov); this.pitch = 0; }
    if (!k) return;
    e.preventDefault();
    if (k === 'jump' && !this.keys.has(k)) this.tap = 0.12; // pressed a little early counts, too
    this.keys.add(k);
  }

  look(dx, dy, rate) {
    const k = rate * (this.camera.fov / this.fov); // looking closer turns more slowly
    this.yaw += dx * k; this.pitch = clamp(this.pitch - dy * k, -1.45, 1.45);
    this.looked = true;
  }

  onMouse(e) {
    if (!this.held) return;
    const most = Math.max(220, 0.35 * window.innerWidth); // Chrome on Windows now and then tells of half a screen at once
    if (Math.abs(e.movementX) < most && Math.abs(e.movementY) < most) this.look(e.movementX, e.movementY, LOOK);
  }

  onDown(e) {
    if (e.pointerType === 'touch') {
      const r = this.dom.getBoundingClientRect();
      if (!this.stick && e.clientX - r.left < r.width * 0.45) { this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, u: 0, v: 0 }; this.world.told?.('stick', { x: e.clientX, y: e.clientY, u: 0, v: 0 }); }
      else { const now = performance.now(); if (now - (this.touched || -1e9) < 280) this.tap = 0.12; this.touched = now; this.drag = { x: e.clientX, y: e.clientY, id: e.pointerId, rate: TOUCH }; }
      return;
    }
    if (e.button === 2) { this.closer = true; return; }
    this.drag = { x: e.clientX, y: e.clientY, id: e.pointerId, rate: DRAG };
    this.hold();
  }

  onMove(e) {
    const S = this.stick, D = this.drag;
    if (S?.id === e.pointerId) {
      let u = (e.clientX - S.x) / 52, v = (S.y - e.clientY) / 52; const l = Math.hypot(u, v);
      if (l > 1) { u /= l; v /= l; }
      S.u = u; S.v = v; S.run = l > 1.7; this.world.told?.('stick', { x: S.x, y: S.y, u, v });
    } else if (D?.id === e.pointerId && !this.held) { this.look(e.clientX - D.x, e.clientY - D.y, D.rate); D.x = e.clientX; D.y = e.clientY; }
  }

  onUp(e) {
    if (this.stick?.id === e.pointerId) { this.stick = null; this.world.told?.('stick', null); }
    if (e.pointerType === 'mouse' ? e.button === 2 : false) this.closer = false; else if (this.drag?.id === e.pointerId) this.drag = null;
  }

  onWheel(e) { e.preventDefault(); this.widen(Math.exp(clamp(e.deltaY * (e.deltaMode ? 16 : e.ctrlKey ? 8 : 1), -90, 90) * 0.0011)); } // with ctrlKey: two fingers on a touch pad

  /** Change the angle of view; it is kept for the next walk. */
  widen(k) { this.fov = clamp(this.fov * k, VIEW.least, VIEW.most); try { localStorage.setItem('campus-fov', this.fov.toFixed(1)); } catch { /* private mode */ } this.looked = true; }

  /** What a gamepad asks for, or null. */
  pad() {
    let g = null; try { g = navigator.getGamepads?.()?.find?.((q) => q?.connected && q.mapping === 'standard'); } catch { /* not allowed here */ }
    if (!g) return null;
    const free = (x, y) => { const l = Math.hypot(x, y); return l < 0.14 ? [0, 0] : [x / l, y / l].map((c) => c * Math.min(1, (l - 0.14) / 0.8)); };
    const [u, v] = free(g.axes[0], g.axes[1]), [x, y] = free(g.axes[2], g.axes[3]), down = (i) => !!g.buttons[i]?.pressed;
    return { u, v: -v, x, y, run: down(10) || down(7), jump: down(0), duck: down(1), closer: down(6) };
  }

  // ------------------------------------------------------------------ one frame
  /** Unit forward direction in map coordinates. */
  forward() { return { x: Math.sin(this.yaw), y: Math.cos(this.yaw) }; }

  /** Advance one frame; returns true when the view changed. */
  update(dt) {
    if (!this.enabled) return false;
    const K = this.keys, G = this.pad(), S = this.stick, has = (k) => (K.has(k) ? 1 : 0);
    let moved = !!this.looked; this.looked = false;

    // the head
    const turn = clamp(has('tr') - has('tl') + (G ? G.x * Math.abs(G.x) * 1.5 : 0), -1.5, 1.5);
    this.turn += (turn - this.turn) * soon(12, dt);
    if (Math.abs(this.turn) > 2e-3) { this.yaw += this.turn * TURN * dt; moved = true; } else this.turn = 0;
    if (G?.y) { this.pitch = clamp(this.pitch - G.y * Math.abs(G.y) * TURN * dt, -1.45, 1.45); moved = true; }

    // the pace that is wished for
    let f = has('f') - has('b') + (S?.v || 0) + (G?.v || 0), s = has('r') - has('l') + (S?.u || 0) + (G?.u || 0);
    const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
    const inside = this.world.indoors?.(), place = inside ? 'in' : 'out', duck = has('duck') || G?.duck, run = !duck && f > 0.3 && (has('run') || S?.run || G?.run);
    this.wind = run && !inside && Math.abs(this.turn) < 0.4 ? Math.min(1, this.wind + dt / WIND) : Math.max(0, this.wind - dt * 3);
    const pace = (run ? RUN[place] + (inside ? 0 : (FAST - RUN.out) * this.wind ** 2) : PACE[place]) * (duck ? 0.45 : f < -0.3 ? 0.8 : 1), sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    let tx = (sin * f + cos * s) * pace, ty = (cos * f - sin * s) * pace;
    if (this.wall) { // leaning on a wall one goes along it, and loses less speed than its angle would take
      const w = this.wall, along = (tx * w.x + ty * w.y) / pace, into = (tx * -w.y + ty * w.x) * w.side, q = 0.05 / (Math.hypot(tx, ty) || 1);
      if (into <= 0 || along < 0.05 || this.can(tx * q, ty * q)) this.wall = null; else { const k = pace * along ** 0.65; tx = w.x * k; ty = w.y * k; }
    }
    const k = soon(this.lift > 0 ? AIR : l > 0.01 ? GAIN : STOP, dt);
    this.vel.x += (tx - this.vel.x) * k; this.vel.y += (ty - this.vel.y) * k;
    const speed = this.vel.length();

    // up and down
    if (has('jump') || G?.jump) this.tap = Math.max(this.tap, 0.02);
    if (this.tap > 0) { this.tap -= dt; if (this.lift === 0) { this.rise = JUMP; this.lift = 1e-3; this.tap = 0; } }
    if (this.lift > 0) {
      this.lift += this.rise * dt - 0.5 * FALL * dt * dt; this.rise -= FALL * dt; moved = true;
      if (this.lift <= 0) { this.dip = Math.min(0.12, Math.max(this.dip, -this.rise * 0.022)); this.lift = this.rise = 0; }
    }

    // the way
    if (speed > 0.02) {
      const n = Math.min(40, Math.max(1, Math.ceil((speed * dt) / SHORT)));
      for (let i = 0; i < n && this.vel.lengthSq() > 1e-6; i++) this.step((this.vel.x * dt) / n, (this.vel.y * dt) / n);
      moved = true;
    } else if (speed > 0) this.vel.set(0, 0);

    // the eye: up and down stairs evenly, a little up and down with every step, lower when ducking
    const df = this.floor - this.floorShown;
    if (Math.abs(df) > 0.0015) { this.floorShown += df * soon(13, dt); moved = true; } else this.floorShown = this.floor;
    const eye = (duck ? LOW : EYE) - this.eye; if (Math.abs(eye) > 0.002) { this.eye += eye * soon(12, dt); moved = true; } else this.eye += eye;
    if (this.dip > 1e-3) { this.dip *= Math.exp(-9 * dt); moved = true; } else this.dip = 0;
    this.sway += ((calm || this.lift ? 0 : Math.min(1, speed / 4)) - this.sway) * soon(7, dt); if (this.sway < 1e-3) this.sway = 0; else moved = true;
    this.bob = (this.bob + dt * Math.min(2.7, 1 + 0.24 * speed) * Math.PI * 2) % (Math.PI * 4); // steps per second
    this.closest = this.closer || !!G?.closer;
    if (this.lens(soon(11, dt), run && !calm ? 5 * Math.min(1, speed / RUN.out) : 0)) moved = true;
    if (moved) this.apply();
    return moved;
  }

  can(dx, dy) { return this.world.ground(this.pos.x + dx, this.pos.y + dy, this.floor, this.lift) !== null; }

  put(dx, dy) {
    const h = this.world.ground(this.pos.x + dx, this.pos.y + dy, this.floor, this.lift); if (h === null) return false;
    this.pos.x += dx; this.pos.y += dy;
    const up = h - this.floor; if (!up) return true;
    if (this.lift > 0 || up < -0.45) { const l = Math.max(this.lift - up, 0); this.floorShown += this.lift - l; this.lift = l; } // over an edge one falls; the eye stays where it is
    this.floor = h; return true;
  }

  /** One short step; where something is in the way, up to it and on along it, in the free direction that is closest to the one wished for. */
  step(dx, dy) {
    if (this.put(dx, dy)) return;
    if (!this.can(0, 0)) { this.unstick(); return; }
    let a = 0, b = 1; for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if (this.can(dx * m, dy * m)) a = m; else b = m; }
    a = Math.max(0, a - 0.02); if (a > 0) this.put(dx * a, dy * a);
    const rest = 1 - a, v = this.vel, at = (t) => { const c = Math.cos(t) * rest, n = Math.sin(t), k = Math.max(c, 0.08 * rest); return [(dx * Math.cos(t) - dy * n) * k, (dx * n + dy * Math.cos(t)) * k]; };
    for (let i = 1; i <= WIDEST; i++) for (const side of [this.side, -this.side]) {
      let t = side * i * FAN; if (!this.can(...at(t))) continue;
      let shut = t - side * FAN; for (let j = 0; j < 4; j++) { const m = (t + shut) / 2; if (this.can(...at(m))) t = m; else shut = m; }
      this.put(...at(t)); this.side = side;
      const c = Math.cos(t), n = Math.sin(t), q = v.length() || 1, x = (v.x * c - v.y * n) / q, y = (v.x * n + v.y * c) / q;
      v.set(x * q * c, y * q * c); this.wall = { x, y, side: -side };
      return;
    }
    // straight on against the end of a wall or a post: round it, if there is room beside it
    const l = Math.hypot(dx, dy), fx = dx / l, fy = dy / l;
    for (const m of [0.1, 0.2, 0.3]) for (const side of [this.side, -this.side]) {
      const sx = -fy * side, sy = fx * side; if (!this.can(sx * m, sy * m) || !this.can(sx * m + fx * 0.22, sy * m + fy * 0.22)) continue;
      const w = Math.min(m, l * 0.6); if (this.put(sx * w, sy * w)) { this.side = side; v.multiplyScalar(0.9); return; }
    }
    v.set(0, 0);
  }

  /** Inside something after all: to the nearest place where one can stand. */
  unstick() {
    for (let r = 0.04; r < 3; r += r < 0.5 ? 0.04 : 0.15) for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * Math.PI, x = Math.cos(a) * r, y = Math.sin(a) * r; if (this.put(x, y)) return true; }
    return false;
  }

  /** The angle of view comes closer to where it should be by the share k. `more`: degrees, for speed. */
  lens(k, more = 0) {
    const c = this.camera, least = radToDeg(2 * Math.atan(Math.tan(degToRad(27)) / Math.max(0.3, c.aspect))); // a narrow window shows at least 54 degrees across
    const want = this.closest ? this.fov * 0.42 : Math.min(100, Math.max(this.fov, least) + more), d = want - c.fov; if (Math.abs(d) < 0.02) return false;
    c.fov = Math.abs(d) < 0.05 ? want : c.fov + d * k; c.updateProjectionMatrix(); return true;
  }

  apply() {
    const c = this.camera, s = this.sway, up = -Math.abs(Math.sin(this.bob / 2)) * 0.03 * s + 0.015 * s, side = Math.sin(this.bob / 2) * 0.012 * s;
    c.position.set(this.pos.x + Math.cos(this.yaw) * side, this.floorShown + this.lift + this.eye - this.dip + up, -(this.pos.y - Math.sin(this.yaw) * side));
    this._dir.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
    c.lookAt(this._dir.add(c.position));
  }
}
