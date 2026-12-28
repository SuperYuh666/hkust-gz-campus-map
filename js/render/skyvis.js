// Sky visibility: how much of the sky each spot of the campus can see, and in which direction.
//
// Screen-space occlusion only knows corners a few metres wide. Courtyards between the academic wings, the space
// under the elevated hub or a lane between two towers are dark because most of the sky is blocked, which is a
// property of the whole massing. It is measured here once, on the GPU: the simplified solids of the campus are
// drawn as a depth map from many directions spread over the sky, and a coarse volume of points records which
// directions see it. Materials read the volume for ambient light and to know what a reflection can see.
import * as THREE from 'three';
import { SHARED, VIS_LAYERS } from './chunks.js';
import { drawPass } from './bake.js';

const VERT = 'in vec3 position;\nout vec2 vUv;\nvoid main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const HEAD = 'precision highp float;\nprecision highp int;\nin vec2 vUv;\nlayout(location = 0) out vec4 oCol;\n';

const ACC_FRAG = /* glsl */`${HEAD}
uniform highp sampler2D tDepth;
uniform mat4 uLight;      // world -> light clip space
uniform vec3 uDir;
uniform vec4 uRect;       // minX, minZ, sizeX, sizeZ
const float VIS_H[8] = float[8](${VIS_LAYERS.map((h) => h.toFixed(1)).join(', ')});
void main() {
  vec2 g = vUv * vec2(4.0, 2.0);
  ivec2 t = ivec2(floor(g));
  vec2 f = fract(g);
  vec3 p = vec3(uRect.x + f.x * uRect.z, VIS_H[t.y * 4 + t.x], uRect.y + f.y * uRect.w);
  vec3 c = (uLight * vec4(p, 1.0)).xyz * 0.5 + 0.5;
  float d = textureLod(tDepth, c.xy, 0.0).r;
  float v = any(lessThan(c.xy, vec2(0.0))) || any(greaterThan(c.xy, vec2(1.0))) || c.z <= d + 0.0004 ? 1.0 : 0.0;
  oCol = vec4(uDir * v, v);
}`;

const RESOLVE_FRAG = /* glsl */`${HEAD}
uniform sampler2D tSum;
uniform float uCount;
uniform vec2 uTexel;
vec2 F; // place within a layer
vec4 at(int k, vec2 off) { return textureLod(tSum, (vec2(float(k & 3), float(k >> 2)) + clamp(F + off * uTexel * vec2(4.0, 2.0), uTexel * vec2(2.0, 1.0), 1.0 - uTexel * vec2(2.0, 1.0))) * vec2(0.25, 0.5), 0.0) / uCount; }
const vec2 N[8] = vec2[8](vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, 1.0), vec2(1.0, -1.0), vec2(-1.0, -1.0));
// a point inside a wall, or so close to its face that the depth map hides most of the sky from it: far darker than the next one
float open(int k) { float m = 0.0; for (int i = 0; i < 4; i++) m = max(m, at(k, N[i]).w); return max(0.012, 0.35 * m); }
void main() {
  vec2 g = vUv * vec2(4.0, 2.0);
  int i = int(floor(g.y)) * 4 + int(floor(g.x));
  F = fract(g);
  vec4 v = at(i, vec2(0.0));
  // Below a roof just above it, a point borrows from the layer over that roof. Inside something taller it takes the
  // mean of the free points beside it, so that neither the sky above the roof nor the dark inside shows at the foot of the wall.
  bool wall = i < 7 && at(i + 1, vec2(0.0)).w < open(i + 1);
  if (v.w < open(i) && (v.w < 0.012 || wall)) {
    vec4 s = vec4(0.0); float n = 0.0;
    if (wall) for (float d = 1.0; d < 2.5 && n < 0.5; d += 1.0) for (int k = 0; k < 8; k++) { vec4 q = at(i, N[k] * d); if (q.w >= max(0.012, 1.6 * v.w)) { s += q; n += 1.0; } }
    if (n > 0.0) v = s / n;
    else for (int k = i + 1; k < 8 && v.w < 0.012; k++) v = at(k, vec2(0.0));
  }
  oCol = vec4(v.xyz * 0.5 + 0.5, v.w);
}`;

// Light smoothing: walls that run at an angle to the cells would otherwise leave a row of blots along their foot.
const SMOOTH_FRAG = /* glsl */`${HEAD}
uniform sampler2D tRaw;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), size = textureSize(tRaw, 0) / ivec2(4, 2), t0 = (p / size) * size;
  vec4 s = vec4(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += texelFetch(tRaw, clamp(p + ivec2(x, y), t0, t0 + size - 1), 0) * (x == 0 && y == 0 ? 0.36 : x * y == 0 ? 0.11 : 0.05);
  oCol = s;
}`;

/** One layer of the atlas, for the volume the materials read. */
const SLICE_FRAG = /* glsl */`${HEAD}
uniform sampler2D tRaw;
uniform int uSlice;
void main() {
  ivec2 size = textureSize(tRaw, 0) / ivec2(4, 2);
  oCol = texelFetch(tRaw, ivec2(gl_FragCoord.xy) + ivec2(uSlice & 3, uSlice >> 2) * size, 0);
}`;

const DEPTH_VERT = /* glsl */`
in vec3 position;
#ifdef INSTANCED
in vec4 aInst; // x, y, z of the crown centre, radius
in vec2 aInst2; // height / width, density
#endif
uniform mat4 uLight;
uniform float uIndex;
void main() {
  vec3 p = position;
  #ifdef INSTANCED
    p = aInst.xyz + position * vec3(aInst.w, aInst.w * aInst2.x, aInst.w);
    // foliage lets part of the light through: each crown is missing in a share of the directions
    float r = fract(sin(dot(aInst.xz, vec2(12.9898, 78.233)) + uIndex * 3.1) * 43758.5453);
    if (r > aInst2.y) p = vec3(0.0, -500.0, 0.0);
  #endif
  gl_Position = uLight * vec4(p, 1.0);
}`;

export class SkyVisibility {
  /** @param rect {minX, minZ, maxX, maxZ} world metres · cell size in metres · number of directions */
  constructor(renderer, rect, { cell = 2, dirs = 128, depthSize = 1536 } = {}) {
    this.renderer = renderer;
    this.rect = rect;
    this.dirs = dirs;
    const sx = rect.maxX - rect.minX, sz = rect.maxZ - rect.minZ;
    const w = Math.ceil(sx / cell), h = Math.ceil(sz / cell);
    const base = { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, format: THREE.RGBAFormat };
    this.sum = new THREE.WebGLRenderTarget(w * 4, h * 2, { ...base, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.out = new THREE.WebGLRenderTarget(w * 4, h * 2, { ...base, type: THREE.UnsignedByteType });
    this.raw = new THREE.WebGLRenderTarget(w * 4, h * 2, { ...base, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.volume = new THREE.WebGL3DRenderTarget(w, h, 8, { ...base, type: THREE.UnsignedByteType });
    const dt = new THREE.DepthTexture(depthSize, depthSize, THREE.UnsignedIntType);
    dt.minFilter = dt.magFilter = THREE.NearestFilter;
    this.depth = new THREE.WebGLRenderTarget(depthSize, depthSize, { ...base, depthBuffer: true, depthTexture: dt, type: THREE.UnsignedByteType });
    const raw = (vs, fs, u, defines) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: u, ...(defines && { defines }), depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    this.uLight = { value: new THREE.Matrix4() };
    this.uIndex = { value: 0 };
    this.acc = raw(VERT, ACC_FRAG, { tDepth: { value: dt }, uLight: this.uLight, uDir: { value: new THREE.Vector3() }, uRect: { value: new THREE.Vector4(rect.minX, rect.minZ, sx, sz) } });
    this.acc.blending = THREE.CustomBlending; this.acc.blendSrc = THREE.OneFactor; this.acc.blendDst = THREE.OneFactor; this.acc.transparent = true;
    this.resolve = raw(VERT, RESOLVE_FRAG, { tSum: { value: this.sum.texture }, uCount: { value: 1 }, uTexel: { value: new THREE.Vector2(1 / (w * 4), 1 / (h * 2)) } });
    this.smooth = raw(VERT, SMOOTH_FRAG, { tRaw: { value: this.raw.texture } });
    this.slice = raw(VERT, SLICE_FRAG, { tRaw: { value: this.out.texture }, uSlice: { value: 0 } });
    const dfrag = 'precision highp float;\nlayout(location = 0) out vec4 oCol;\nvoid main() { oCol = vec4(1.0); }';
    this.solidMat = raw(DEPTH_VERT, dfrag, { uLight: this.uLight, uIndex: this.uIndex });
    this.treeMat = raw(DEPTH_VERT, dfrag, { uLight: this.uLight, uIndex: this.uIndex }, { INSTANCED: 1 });
    for (const m of [this.solidMat, this.treeMat]) { m.depthTest = true; m.depthWrite = true; m.side = THREE.DoubleSide; }
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.count = 0;
    SHARED.uSkyVisRect.value.set(rect.minX, rect.minZ, 1 / sx, 1 / sz);
  }

  get passes() { return [this.acc, this.resolve, this.smooth, this.slice, this.solidMat, this.treeMat]; }

  /** Solids: a world-space BufferGeometry. Trees: [{x, z, y, r, k, density}] crowns (centre, radius, height ratio). */
  setOccluders(solids, trees = []) {
    this.scene.clear();
    const add = (g, m) => { const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; this.scene.add(mesh); };
    add(solids, this.solidMat);
    if (trees.length) {
      const ico = new THREE.IcosahedronGeometry(1, 1);
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', ico.getAttribute('position'));
      const a = new Float32Array(trees.length * 4), b = new Float32Array(trees.length * 2);
      trees.forEach((t, i) => { a.set([t.x, t.y, t.z, t.r], i * 4); b.set([t.k, t.density ?? 0.62], i * 2); });
      g.setAttribute('aInst', new THREE.InstancedBufferAttribute(a, 4));
      g.setAttribute('aInst2', new THREE.InstancedBufferAttribute(b, 2));
      g.instanceCount = trees.length;
      add(g, this.treeMat);
    }
    this.count = 0;
  }

  get done() { return this.count >= this.dirs; }

  /** Trace `n` more directions; after the last one publish the result. Returns true while work remains. */
  step(n = 8) {
    if (this.done) return false;
    const R = this.renderer, old = R.getRenderTarget(), auto = R.autoClear, turned = R.capabilities.reversedDepthBuffer, { depth } = R.state.buffers;
    const { rect } = this;
    if (turned) depth.setReversed(false); // these shaders work out their own depths
    const cx = (rect.minX + rect.maxX) / 2, cz = (rect.minZ + rect.maxZ) / 2;
    const rad = Math.hypot(rect.maxX - rect.minX, rect.maxZ - rect.minZ) / 2 + 20;
    const view = new THREE.Matrix4(), proj = new THREE.Matrix4(), rot = new THREE.Matrix4();
    const d = this.acc.uniforms.uDir.value, up = new THREE.Vector3(0, 1, 0), eye = new THREE.Vector3(), c = new THREE.Vector3(cx, 0, cz);
    proj.makeOrthographic(-rad, rad, rad, -rad, 0, 2 * rad);
    for (let k = 0; k < n && !this.done; k++) {
      const i = this.count + 1;
      const y = 1 - ((0.5 + i * 0.7548776662466927) % 1) * 0.985, a = ((0.5 + i * 0.5698402909980532) % 1) * Math.PI * 2, r = Math.sqrt(Math.max(0, 1 - y * y));
      d.set(Math.cos(a) * r, y, Math.sin(a) * r);
      eye.copy(c).addScaledVector(d, rad);
      rot.lookAt(eye, c, Math.abs(d.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : up);
      view.copy(rot).setPosition(eye).invert();
      this.uLight.value.multiplyMatrices(proj, view);
      this.uIndex.value = i;
      R.autoClear = true;
      R.setRenderTarget(this.depth);
      R.render(this.scene, this.cam);
      R.autoClear = this.count === 0; // the first direction clears the sum
      if (this.count === 0) R.setClearColor(0x000000, 0);
      drawPass(R, this.acc, this.sum);
      this.count++;
    }
    R.autoClear = false;
    this.resolve.uniforms.uCount.value = this.count;
    if (this.done) {
      drawPass(R, this.resolve, this.raw); drawPass(R, this.smooth, this.out);
      for (let i = 0; i < 8; i++) { this.slice.uniforms.uSlice.value = i; drawPass(R, this.slice, this.volume, i); }
    }
    R.setRenderTarget(old);
    R.autoClear = auto;
    if (turned) depth.setReversed(true);
    SHARED.uSkyVis.value = this.volume.texture;
    SHARED.uSkyVisOn.value = 1;
    if (this.done) { this.depth.depthTexture.dispose(); this.depth.dispose(); this.sum.dispose(); this.raw.dispose(); this.out.dispose(); }
    return !this.done;
  }
}
