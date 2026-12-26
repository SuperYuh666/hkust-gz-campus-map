// The sun as a light with three shadow cascades. The cascades are fitted to what the camera can see of the campus,
// not to the whole view frustum: the map is a thin slab (the ground up to the highest roof), so intersecting the
// frustum with that slab gives far tighter, sharper shadow maps than fitting frustum corners in the sky.
import * as THREE from 'three';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { SunLightShadow } from 'three/addons/lights/SunLightShadow.js';
import { CASCADES, SHARED } from './chunks.js';

const FADE = 0.12;
// Near the ground the frustum turns with every glance and reaches to the horizon. There the cascades are discs round the
// eye instead: turning the head needs no new map, and what stands close by gets fine shadows. Metres.
const LOW = 14, DISCS = [24, 92, 400];

class SlabShadow extends SunLightShadow {
  constructor() {
    super();
    while (this._cameras.length < CASCADES) { this._cameras.push(new THREE.OrthographicCamera()); this._matrices.push(new THREE.Matrix4()); this._frustums.push(new THREE.Frustum()); this._cascadeData.push(new THREE.Vector4()); }
    while (this._viewports.length < CASCADES) this._viewports.push(new THREE.Vector4());
    this._viewportCount = CASCADES; this._frameExtents.set(CASCADES, 1);
    this.slab = { y0: -6, y1: 62, minX: -900, maxX: 1300, minZ: -900, maxZ: 1200 }; // casters and receivers live here
    this.margin = 1.12; // cascades are fitted a little loose so small camera moves need no new map
    this.disc = new THREE.Vector2(); // offset on the sun's disc, radians
    this.fit = null; // light-space boxes of the last fit
  }

  /** Points of the view frustum slice [n, f] cut by the slab, in world space. */
  slice(cam, n, f, out) {
    const { y0, y1 } = this.slab;
    const inv = cam.projectionMatrixInverse, m = cam.matrixWorld, a = new THREE.Vector3(), b = new THREE.Vector3();
    const rays = [];
    const G = 4;
    for (let i = 0; i <= G; i++) for (let j = 0; j <= G; j++) {
      const r = new THREE.Vector3((i / G) * 2 - 1, (j / G) * 2 - 1, -1).applyMatrix4(inv);
      rays.push(r.multiplyScalar(-1 / r.z)); // view-space direction with unit depth
    }
    for (const r of rays) {
      a.copy(r).multiplyScalar(n).applyMatrix4(m); b.copy(r).multiplyScalar(f).applyMatrix4(m);
      let t0 = 0, t1 = 1;
      const dy = b.y - a.y;
      if (Math.abs(dy) < 1e-6) { if (a.y < y0 || a.y > y1) continue; }
      else {
        const u = (y0 - a.y) / dy, v = (y1 - a.y) / dy;
        t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
        if (t0 >= t1) continue;
      }
      for (const t of [t0, t1]) {
        const p = a.clone().lerp(b, t);
        p.x = THREE.MathUtils.clamp(p.x, this.slab.minX, this.slab.maxX);
        p.z = THREE.MathUtils.clamp(p.z, this.slab.minZ, this.slab.maxZ);
        out.push(p);
      }
    }
    return out;
  }

  /** Points of a disc round the eye, on the ground and at roof height, in world space. */
  round(cam, r, out) {
    const { x, z } = cam.position;
    for (let k = 0; k < 8; k++) for (const y of [0, Math.max(6, cam.position.y)]) out.push(new THREE.Vector3(x + Math.cos(k * 0.7854) * r, y, z + Math.sin(k * 0.7854) * r));
    return out;
  }

  /** Does the view reach outside the cascades fitted last time (or need much finer ones)? */
  needsFit(cam) {
    const F = this.fit, low = cam.position.y < LOW;
    if (!F || F.low !== low) return true;
    if (low) return Math.hypot(cam.position.x - F.eye.x, cam.position.z - F.eye.z) > DISCS[0] * 0.11 || Math.abs(cam.position.y - F.eye.y) > 3 || cam.fov !== F.fov;
    const v = new THREE.Vector3(), { near, far } = cam, all = this.slice(cam, near, Math.min(far, 6000), []);
    let n = Infinity, f = 0;
    for (const p of all) { const z = -v.copy(p).applyMatrix4(cam.matrixWorldInverse).z; if (z > 0) { n = Math.min(n, z); f = Math.max(f, z); } }
    if (!(f > n)) return false;
    if (n < F.edges[0] * 0.8 || n > F.edges[0] * 1.6) return true;
    for (let i = 0; i < CASCADES; i++) {
      const b = F.box[i], a = i ? F.edges[i] : Math.max(n, near), e = i === CASCADES - 1 ? Math.min(f, 6000) : F.edges[i + 1];
      if (e <= a) continue;
      for (const p of this.slice(cam, a, e, [])) { v.copy(p).applyMatrix4(F.inv); if (Math.abs(v.x - b[0]) > b[2] || Math.abs(v.y - b[1]) > b[2]) return true; }
    }
    return false;
  }

  updateMatrices(light, cam) {
    if (!cam) return;
    const { slab } = this;
    const inset = Math.min(0.25, (Math.ceil(this.radius) + 2) / this.mapSize.x);
    for (let i = 0; i < CASCADES; i++) this._viewports[i].set(i + inset, inset, 1 - 2 * inset, 1 - 2 * inset);
    const res = this.mapSize.x * (1 - 2 * inset);

    // depth range of the visible part of the slab
    const all = this.slice(cam, cam.near, Math.min(cam.far, 6000), []);
    const v = new THREE.Vector3();
    let n = Infinity, f = 0;
    for (const p of all) { const z = -v.copy(p).applyMatrix4(cam.matrixWorldInverse).z; if (z > 0) { n = Math.min(n, z); f = Math.max(f, z); } }
    if (!(f > n)) { n = 1; f = 500; }
    n = Math.max(n, cam.near);
    f = Math.min(f, this.camera.far);
    const low = cam.position.y < LOW, diag = Math.hypot(1, cam.aspect) * Math.tan((cam.fov * Math.PI) / 360);
    if (low) f = Math.min(f, DISCS[2]);
    const split = (k) => (low ? Math.min(f * (0.3 + 0.3 * k), DISCS[k] / Math.hypot(1, diag)) : THREE.MathUtils.lerp(n + ((f - n) * (k + 1)) / 3, n * (f / n) ** ((k + 1) / 3), 0.78));

    const dir = v.setFromMatrixPosition(light.matrixWorld).negate().normalize().clone();
    const up = new THREE.Vector3(0, 1, 0);
    if (Math.abs(dir.y) > 0.995) up.set(0, 0, 1);
    const rot = new THREE.Matrix4().lookAt(new THREE.Vector3(), dir, up);
    // The projection is sheared rather than rotated when the light moves on the sun's disc: the maps keep their
    // fit, and every refinement frame sees the scene from a slightly different point of the sun.
    const inv = rot.clone().transpose();
    const edges = [n, split(0), split(1), f], { x: sx, y: sy } = this.disc, e = inv.elements, [across, over, along] = SHARED.uSunRow.value; // for the shader: chunks.js
    along.set(e[2], e[6], e[10]);
    across.set(e[0], e[4], e[8]).addScaledVector(along, sx); over.set(e[1], e[5], e[9]).addScaledVector(along, sy);
    this.fit = { edges, inv, box: [], low, eye: cam.position.clone(), fov: cam.fov };
    for (let i = 0; i < CASCADES; i++) {
      const a = edges[i], b = edges[i + 1], fade = b - FADE * (b - a), last = i === CASCADES - 1;
      const from = i === 0 ? a : this._cascadeData[i - 1].z;
      this._cascadeData[i].set(i === 0 ? -1e10 : from, last ? 1e10 : b, last ? 1e9 : fade, 0);
      const pts = low ? this.round(cam, DISCS[i], []) : this.slice(cam, from, b, []);
      if (!pts.length) pts.push(new THREE.Vector3(0, 0, 0));
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const p of pts) { v.copy(p).applyMatrix4(inv); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      let half = Math.max(x1 - x0, y1 - y0) / 2 * this.margin + 2;
      half = Math.pow(1.12, Math.ceil(Math.log(half) / Math.log(1.12))); // quantised, so texels keep their size
      const texel = (2 * half) / res;
      const cx = Math.round((x0 + x1) / 2 / texel) * texel, cy = Math.round((y0 + y1) / 2 / texel) * texel;
      this.fit.box.push([cx, cy, half]);
      // depth range: from the ground to the highest roof along the rays through the corners of the box. The bias is a
      // share of this range, so a tight one keeps the shadows of small things at their feet
      let z0 = Infinity, z1 = -Infinity, w0 = Infinity, w1 = -Infinity;
      for (const X of [slab.minX, slab.maxX]) for (const Z of [slab.minZ, slab.maxZ]) for (const Y of [slab.y0, slab.y1]) {
        v.set(X, Y, Z).applyMatrix4(inv); w0 = Math.min(w0, v.z); w1 = Math.max(w1, v.z);
      }
      const r = rot.elements, ry = Math.sign(r[9]) * Math.max(0.02, Math.abs(r[9]));
      for (const X of [cx - half, cx + half]) for (const Y of [cy - half, cy + half]) for (const H of [slab.y0, slab.y1]) { const z = (H - r[1] * X - r[5] * Y) / ry; z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      z0 = Math.max(z0, w0); z1 = Math.min(z1, w1); if (!(z1 > z0)) { z0 = w0; z1 = w1; }
      const c = this._cameras[i];
      c.position.set(cx, cy, z1 + 5).applyMatrix4(rot);
      c.quaternion.setFromRotationMatrix(rot);
      c.left = -half; c.right = half; c.top = half; c.bottom = -half;
      c.near = 1; c.far = z1 - z0 + 10;
      c.coordinateSystem = this.camera.coordinateSystem;
      c._reversedDepth = this.camera.reversedDepth;
      c.updateProjectionMatrix();
      c.updateMatrixWorld();
      let zc = 0;
      if (sx || sy) {
        const S = new THREE.Matrix4(); // shear about the depth of the slice centre
        for (const p of pts) zc += v.copy(p).applyMatrix4(c.matrixWorldInverse).z; zc /= pts.length;
        S.set(1, 0, sx, -sx * zc, 0, 1, sy, -sy * zc, 0, 0, 1, 0, 0, 0, 0, 1);
        c.projectionMatrix.multiply(S);
        c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
      }
      this._updateMatrix(c, this._matrices[i], this._frustums[i], this._viewports[i]);
      const top = z1 + 5, deep = 1 / (c.far - c.near);
      SHARED.uSunBox.value[i].set(-cx - sx * (top + zc), -cy - sy * (top + zc), 1 / half, 0);
      SHARED.uSunMap.value[i].set((0.5 - inset) / CASCADES, (i + 0.5) / CASCADES, (top - c.near) * deep + this.bias, deep);
      this.texel = i === 0 ? texel : this.texel;
    }
  }
}

export class CampusSun extends SunLight {
  constructor(color, intensity) {
    super(color, intensity);
    this.shadow = new SlabShadow();
  }
}
