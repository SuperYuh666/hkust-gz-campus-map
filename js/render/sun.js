// The sun as a light with three shadow maps of different fineness. They are fitted to what the camera can see of the campus,
// not to the whole view frustum: the map is a thin slab (the ground up to the highest roof), so intersecting the frustum with
// that slab gives far tighter, sharper maps than fitting its corners in the sky.
//
// The campus stands still, so a map stays good for as long as the view keeps inside it. While the camera moves every map is
// fitted loosely and drawn again only when the view has left it or needs a much finer one, one map per frame at most; the rest
// of the time the shadows cost nothing but the lookup. A still view gets all three fitted closely (main.js, refine).
import * as THREE from 'three';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { SunLightShadow } from 'three/addons/lights/SunLightShadow.js';
import { CASCADES, SHARED } from './chunks.js';

// Near the ground the frustum turns with every glance and reaches to the horizon. There the maps are discs round the
// eye instead: turning the head needs no new map, and what stands close by gets fine shadows. Metres.
const LOW = 14, DISCS = [24, 92, 400];
const LOOSE = 1.3, CLOSE = 1.04; // width of a map as a multiple of what the view needs, moving and still
const COARSE = 2.4; // a map this much wider than needed is drawn again
export const CASTERS = 2; // layer of the things that only throw shadows (trees.js)
const NET = 5;

class SlabShadow extends SunLightShadow {
  constructor(light) {
    super();
    this.light = light;
    while (this._cameras.length < CASCADES) { this._cameras.push(new THREE.OrthographicCamera()); this._matrices.push(new THREE.Matrix4()); this._frustums.push(new THREE.Frustum()); this._cascadeData.push(new THREE.Vector4()); }
    while (this._viewports.length < CASCADES) this._viewports.push(new THREE.Vector4());
    for (const f of this._frustums) f.casters = true; // for build/divide.js
    this._viewportCount = CASCADES; this._frameExtents.set(CASCADES, 1);
    this.camera.layers.enable(CASTERS); // three.js asks the layers of this camera which objects cast
    this.slab = { y0: -6, y1: 62, minX: -900, maxX: 1300, minZ: -900, maxZ: 1200 }; // casters and receivers live here
    this.disc = new THREE.Vector2(); // offset on the sun's disc, radians
    this.boxes = Array(CASCADES).fill(null); // of every map in the light's own axes: [middle across, middle up, half the width]
    this.deep = new Float32Array(CASCADES); // depth about which a map is sheared when the light moves on the sun's disc
    this.turn = new THREE.Matrix4(); this.inv = new THREE.Matrix4(); // light's axes → world, world → light's axes
    this.pass = null; // the maps that the next shadow pass draws
    this.onMap = null; // called before a map is drawn: (index, box, metres per texel)
    this.still = false;
    this._rays = new Float32Array(NET * NET * 5); // direction (x, y, z) per metre of depth, first and last depth inside the slab
  }

  /** Everything the view needs, finest map first: boxes in the light's axes, or null for a map that is not needed. */
  wanted(cam) {
    const { slab: S, inv } = this, I = inv.elements, e = cam.position, pts = [[], [], []], at = (l, x, y, z) => l.push(I[0] * x + I[4] * y + I[8] * z, I[1] * x + I[5] * y + I[9] * z, I[2] * x + I[6] * y + I[10] * z);
    if (cam.isOrthographicCamera) { // straight down on everything (relief.js)
      for (const x of [cam.left, cam.right]) for (const z of [cam.top, cam.bottom]) for (const y of [0, S.y1]) at(pts[2], e.x + x, y, e.z + z);
    } else if (e.y < LOW) {
      DISCS.forEach((r, i) => { for (let k = 0; k < 8; k++) for (const y of [0, Math.max(6, e.y)]) at(pts[i], e.x + Math.cos(k * 0.7854) * r, y, e.z + Math.sin(k * 0.7854) * r); });
    } else {
      const P = cam.projectionMatrix.elements, M = cam.matrixWorld.elements, R = this._rays, far = Math.min(cam.far, 6000);
      let n = Infinity, f = 0;
      for (let i = 0; i < NET; i++) for (let j = 0; j < NET; j++) {
        const q = (i * NET + j) * 5, a = ((i / (NET - 1)) * 2 - 1) / P[0], b = ((j / (NET - 1)) * 2 - 1) / P[5];
        const dx = M[0] * a + M[4] * b - M[8], dy = M[1] * a + M[5] * b - M[9], dz = M[2] * a + M[6] * b - M[10];
        let z0 = cam.near, z1 = far;
        if (Math.abs(dy) < 1e-7) { if (e.y > S.y1 || e.y < S.y0) z1 = 0; } else { const u = (S.y0 - e.y) / dy, v = (S.y1 - e.y) / dy; z0 = Math.max(z0, Math.min(u, v)); z1 = Math.min(z1, Math.max(u, v)); }
        R[q] = dx; R[q + 1] = dy; R[q + 2] = dz; R[q + 3] = z0; R[q + 4] = z1;
        if (z1 > z0) { n = Math.min(n, z0); f = Math.max(f, z1); }
      }
      if (!(f > n)) return [null, null, null]; // nothing but sky
      let from = n;
      for (let k = 0; k < CASCADES; k++) {
        const to = k === CASCADES - 1 ? f : THREE.MathUtils.lerp(n + ((f - n) * (k + 1)) / CASCADES, n * (f / n) ** ((k + 1) / CASCADES), 0.78);
        for (let q = 0; q < R.length; q += 5) {
          const z0 = Math.max(R[q + 3], from), z1 = Math.min(R[q + 4], to);
          if (z1 > z0) for (const z of [z0, z1]) at(pts[k], Math.min(S.maxX, Math.max(S.minX, e.x + R[q] * z)), e.y + R[q + 1] * z, Math.min(S.maxZ, Math.max(S.minZ, e.z + R[q + 2] * z)));
        }
        from = to;
      }
    }
    return pts.map((l, i) => {
      if (!l.length) return null;
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, d = 0;
      for (let q = 0; q < l.length; q += 3) { x0 = Math.min(x0, l[q]); x1 = Math.max(x1, l[q]); y0 = Math.min(y0, l[q + 1]); y1 = Math.max(y1, l[q + 1]); d += l[q + 2]; }
      return [(x0 + x1) / 2, (y0 + y1) / 2, Math.max(x1 - x0, y1 - y0) / 2 + 1, (d * 3) / l.length];
    });
  }

  /**
   * Decide which maps have to be drawn for this view; true if there are any. `all`: something in the scene or the light has changed.
   * `still`: the view stands still; all maps are drawn, fitted closely, and so again for every point of the sun's disc.
   */
  plan(cam, { all = false, still = false } = {}) {
    const { boxes } = this, keep = still && this.still && !all;
    if (all || !boxes[CASCADES - 1]) this.aim();
    if (!keep) {
      const want = this.wanted(cam), poor = want.map((w, i) => { // how badly the map serves the view: nothing (0) … urgently (2)
        const b = boxes[i]; if (!w) return 0; if (all || still || !b) return 2;
        const out = (Math.max(Math.abs(w[0] - b[0]), Math.abs(w[1] - b[1])) + w[2]) / b[2] - (i < CASCADES - 1 ? 1.03 : 1), wide = b[2] / w[2] / COARSE - 1; // the finer maps have the coarser ones behind them
        return Math.min(1, Math.max(out > 0 ? 0.2 + out : 0, wide > 0 ? 0.1 + wide : 0));
      });
      const worst = Math.max(...poor), urgent = poor.filter((p) => p === 2).length;
      this.pass = worst === 0 ? null : urgent ? [0, 1, 2].filter((i) => want[i]) : [poor.indexOf(worst)];
      if (all) want.forEach((w, i) => { if (!w) { boxes[i] = null; SHARED.uSunBox.value[i].z = 1e6; } }); // nothing lies inside
      for (const i of this.pass || []) this.fit(i, want[i], still ? CLOSE : LOOSE);
    } else { this.pass = [0, 1, 2].filter((i) => boxes[i]); for (const i of this.pass) this.place(i); }
    this.still = still;
    if (this.map && this.pass) { // only the squares of these maps are wiped
      const one = this.pass.length === 1, m = this.mapSize.x;
      this.map.scissorTest = one; this.map.scissor.set(one ? this.pass[0] * m : 0, 0, one ? m : m * CASCADES, m);
    }
    return !!this.pass;
  }

  /** The axes of the light. */
  aim() {
    const dir = this.light.position.clone().negate().normalize(), up = new THREE.Vector3(0, 1, 0);
    if (Math.abs(dir.y) > 0.995) up.set(0, 0, 1);
    this.turn.lookAt(new THREE.Vector3(), dir, up);
    this.inv.copy(this.turn).transpose();
  }

  /** Give a map its place: around what the view needs (`w`), `loose` times as wide. */
  fit(i, w, loose) {
    let half = w[2] * loose + 1;
    half = Math.pow(1.06, Math.ceil(Math.log(half) / Math.log(1.06))); // in steps, so texels keep their size
    const inset = this.inset, texel = (2 * half) / (this.mapSize.x * (1 - 2 * inset));
    this.boxes[i] = [Math.round(w[0] / texel) * texel, Math.round(w[1] / texel) * texel, half];
    this.deep[i] = w[3];
    this.place(i);
  }

  get inset() { return Math.min(0.25, (Math.ceil(this.radius) + 2) / this.mapSize.x); }

  /** Metres covered by a texel of a map. */
  grain(i) { return (2 * this.boxes[i][2]) / (this.mapSize.x * (1 - 2 * this.inset)); }

  /** Camera and shader values of a map, for the present point of the sun's disc. */
  place(i) {
    const { slab, turn, inv, inset } = this, [cx, cy, half] = this.boxes[i], { x: sx, y: sy } = this.disc, e = inv.elements, r = turn.elements, v = new THREE.Vector3();
    // The projection is sheared rather than rotated when the light moves on the sun's disc: the maps keep their
    // fit, and every refinement frame sees the scene from a slightly different point of the sun.
    const [across, over, along] = SHARED.uSunRow.value; // for the shader: chunks.js
    along.set(e[2], e[6], e[10]);
    across.set(e[0], e[4], e[8]).addScaledVector(along, sx); over.set(e[1], e[5], e[9]).addScaledVector(along, sy);
    // depth range: from the ground to the highest roof along the rays through the corners of the box. The bias is a
    // share of this range, so a tight one keeps the shadows of small things at their feet
    let z0 = Infinity, z1 = -Infinity, w0 = Infinity, w1 = -Infinity;
    for (const X of [slab.minX, slab.maxX]) for (const Z of [slab.minZ, slab.maxZ]) for (const Y of [slab.y0, slab.y1]) { v.set(X, Y, Z).applyMatrix4(inv); w0 = Math.min(w0, v.z); w1 = Math.max(w1, v.z); }
    const ry = Math.sign(r[9]) * Math.max(0.02, Math.abs(r[9]));
    for (const X of [cx - half, cx + half]) for (const Y of [cy - half, cy + half]) for (const H of [slab.y0, slab.y1]) { const z = (H - r[1] * X - r[5] * Y) / ry; z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    z0 = Math.max(z0, w0); z1 = Math.min(z1, w1); if (!(z1 > z0)) { z0 = w0; z1 = w1; }
    const c = this._cameras[i];
    c.position.set(cx, cy, z1 + 5).applyMatrix4(turn);
    c.quaternion.setFromRotationMatrix(turn);
    c.left = -half; c.right = half; c.top = half; c.bottom = -half;
    c.near = 1; c.far = z1 - z0 + 10;
    c.coordinateSystem = this.camera.coordinateSystem;
    c._reversedDepth = this.camera.reversedDepth;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    const top = z1 + 5, zc = this.deep[i] - top; // depth in the camera's own coordinates
    if (sx || sy) {
      const S = new THREE.Matrix4().set(1, 0, sx, -sx * zc, 0, 1, sy, -sy * zc, 0, 0, 1, 0, 0, 0, 0, 1);
      c.projectionMatrix.multiply(S);
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    }
    this._viewports[i].set(i + inset, inset, 1 - 2 * inset, 1 - 2 * inset);
    this._updateMatrix(c, this._matrices[i], this._frustums[i], this._viewports[i]);
    const deep = 1 / (c.far - c.near);
    SHARED.uSunBox.value[i].set(-cx - sx * (top + zc), -cy - sy * (top + zc), 1 / half, 0);
    const from = (top - c.near) * deep + this.bias; // in a map whose depths run the other way (pipeline.js, targets) the same place counts from the other end
    SHARED.uSunMap.value[i].set((0.5 - inset) / CASCADES, (i + 0.5) / CASCADES, ...(c.reversedDepth ? [1 - from, -deep] : [from, deep]));
  }

  // What three.js asks for while it draws the maps: only those of this pass.
  updateMatrices() {}
  getViewportCount() { return this.pass ? this.pass.length : CASCADES; }
  getCamera(k = 0) { return this._cameras[this.pass ? this.pass[k] : k]; }
  getMatrix(k = 0) { return this._matrices[k]; }
  getViewport(k = 0) { return this._viewports[this.pass ? this.pass[k] : k]; }
  getFrustum(k = 0) { // the last question before the objects are drawn
    if (!this.pass) return this._frustums[k];
    const i = this.pass[k];
    if (k === this.pass.length - 1) this.pass = null;
    this.onMap?.(i, this.boxes[i], this.grain(i));
    return this._frustums[i];
  }
}

export class CampusSun extends SunLight {
  constructor(color, intensity) {
    super(color, intensity);
    this.shadow = new SlabShadow(this);
  }
}
