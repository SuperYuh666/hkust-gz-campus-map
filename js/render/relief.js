// What windows and water mirror when it is not on the screen: the campus as a relief seen from above.
//
// A mirrored ray is followed over a map of heights until it meets the ground, a roof, a tree or a wall (relief tracing,
// as in parallax and terrain shaders, here in the plan of the whole campus). The light it finds there comes from two pictures
// that are taken of the real scene, with its materials, sun and shadows, whenever the light has changed:
//   top    everything from straight above; alpha is the height of the surface in metres
//   side   the walls, folded outwards so that they can be seen from above, then blurred along their foot; alpha is their share
// In the smaller sizes of the first picture alpha is the greatest height below each texel, not the mean, so that long steps do not pass
// over a crown or a corner of a roof: A. Tevs, I. Ihrke, H.-P. Seidel, "Maximum Mipmaps for Fast, Accurate, and Scalable Dynamic Height
// Field Rendering", 2008. Crowns are drawn as smooth bodies (build/tree.js dome).
// Over a map of heights a tree would be a pillar. Where a crown is the highest thing, the ray is held against the tree itself instead: an
// egg with a ragged outline on a trunk, with room below. A map of half the size tells which crown that is.
// A window therefore shows the trees, lawns and buildings that stand in front of it, in the right place and in today's light,
// for some twenty texture reads per pixel of glass and without drawing the scene again for every mirror.
import * as THREE from 'three';
import { SHARED, whole } from './chunks.js';
import { drawPass } from './bake.js';

const EYE = 3000, TOP = 90; // height of the camera above the campus, highest thing it looks at (metres)
const FOLD = 0.06; // a wall of 50 m lies down as a strip of 3 m

const VERT = 'in vec3 position;\nout vec2 vUv;\nvoid main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const HEAD = 'precision highp float;\nprecision highp int;\nin vec2 vUv;\nlayout(location = 0) out vec4 oCol;\n';

// Heights from the depth buffer. Whatever is narrower than about three texels (masts, lamp posts, fences, the jibs of cranes) is
// levelled: as a wall down to the ground it would hide what stands behind it.
const TOP_FRAG = /* glsl */`${HEAD}
uniform sampler2D tCol;
uniform highp sampler2D tDepth;
uniform vec3 uCam; // height of what lies on the nearer and on the farther end of the depth buffer, -
uniform vec4 uReliefRect;
uniform highp usampler2D uCrownMap;
uniform highp sampler2D uCrownList;
float at(ivec2 p) { return mix(uCam.x, uCam.y, texelFetch(tDepth, clamp(p, ivec2(0), textureSize(tDepth, 0) - 1), 0).r); }
float pair(ivec2 p, ivec2 d) { return max(at(p + d), at(p - d)); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  float h = min(min(at(p), min(pair(p, ivec2(2, 0)), pair(p, ivec2(0, 2)))), min(pair(p, ivec2(2, 2)), pair(p, ivec2(2, -2))));
  int id = int(texelFetch(uCrownMap, p >> 1, 0).r);
  if (id > 0) { // a ray that may touch a crown must not pass above it (chunks.js, reliefTrace)
    ivec2 k = ivec2(id & 1023, (id >> 10) * 2);
    vec4 C = texelFetch(uCrownList, k, 0), E = texelFetch(uCrownList, k + ivec2(0, 1), 0);
    vec2 d = (gl_FragCoord.xy / vec2(textureSize(tDepth, 0)) / uReliefRect.zw + uReliefRect.xy - C.xz) / C.w;
    float most = 1.3 - dot(d, d);
    if (most > 0.0 && at(p) < C.y + E.x + 1.5) h = max(h, C.y + E.x * sqrt(most) + 0.4);
  }
  oCol = vec4(min(texelFetch(tCol, p, 0).rgb, vec3(24.0)), max(h, -6.0));
}`;

const HIGH_FRAG = /* glsl */`${HEAD}
uniform sampler2D tFrom;
uniform int uLevel;
void main() {
  ivec2 p = 2 * ivec2(gl_FragCoord.xy);
  vec4 a = texelFetch(tFrom, p, uLevel), b = texelFetch(tFrom, p + ivec2(1, 0), uLevel), c = texelFetch(tFrom, p + ivec2(0, 1), uLevel), d = texelFetch(tFrom, p + 1, uLevel);
  oCol = vec4(0.25 * (a.rgb + b.rgb + c.rgb + d.rgb), max(max(a.a, b.a), max(c.a, d.a)));
}`;
const LEVELS = 6; // sizes made that way: the longest step is as wide as a texel of the last one

const SIDE_FRAG = /* glsl */`${HEAD}
uniform sampler2D tCol;
void main() {
  vec4 s = vec4(0.0);
  vec2 px = 1.0 / vec2(textureSize(tCol, 0));
  for (int y = -3; y <= 3; y++) for (int x = -3; x <= 3; x++) {
    vec4 c = textureLod(tCol, vec2(1.0 - vUv.x, vUv.y) + vec2(float(x), float(y)) * px * 1.1, 0.0); // the picture is mirrored
    s += vec4(min(c.rgb, vec3(24.0)), c.a) * exp(-0.16 * float(x * x + y * y));
  }
  oCol = s;
}`;

const pass = (frag, u) => new THREE.RawShaderMaterial({
  glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: frag, uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])),
  depthTest: false, depthWrite: false, blending: THREE.NoBlending,
});

export class Relief {
  /** @param rect {minX, minZ, maxX, maxZ} world metres · size: texels along the longer side */
  constructor(renderer, rect, { size = 1536 } = {}) {
    this.renderer = renderer;
    const sx = rect.maxX - rect.minX, sz = rect.maxZ - rect.minZ, k = size / Math.max(sx, sz), [w, h] = [sx, sz].map((l) => Math.round((l * k) / 64) * 64); // can be halved to the last level
    const cam = new THREE.OrthographicCamera(-sx / 2, sx / 2, sz / 2, -sz / 2, EYE - TOP, EYE + 12);
    cam.position.set((rect.minX + rect.maxX) / 2, EYE, (rect.minZ + rect.maxZ) / 2);
    cam.up.set(0, 0, -1); // north is up
    cam.lookAt(cam.position.x, 0, cam.position.z);
    cam.updateMatrixWorld();
    if ((cam._reversedDepth = renderer.capabilities.reversedDepthBuffer)) cam.updateProjectionMatrix();
    this.cam = cam;
    // the trees choose their detail for a perspective camera
    this.far = new THREE.PerspectiveCamera(40, sx / sz, 1, 1e4);
    this.far.position.copy(cam.position); this.far.up.set(0, 0, -1); this.far.lookAt(cam.position.x, 0, cam.position.z); this.far.updateMatrixWorld();
    const half = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    const depth = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    depth.minFilter = depth.magFilter = THREE.NearestFilter;
    // two pictures like the target of a frame (pipeline.js), though the second stays empty: for a target of another kind the driver would have to finish every program once more
    this.raw = new THREE.WebGLRenderTarget(w, h, { ...half, count: 2, depthBuffer: true, depthTexture: depth });
    const mips = { ...half, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true };
    this.top = new THREE.WebGLRenderTarget(w, h, mips);
    this.side = new THREE.WebGLRenderTarget(w >> 1, h >> 1, mips);
    this.half = new THREE.WebGLRenderTarget(w >> 1, h >> 1, half);
    this.mTop = pass(TOP_FRAG, { tCol: this.raw.texture, tDepth: depth, uCam: new THREE.Vector3(...(cam.reversedDepth ? [EYE - cam.far, EYE - cam.near] : [EYE - cam.near, EYE - cam.far]), 0) });
    for (const k of ['uReliefRect', 'uCrownMap', 'uCrownList']) this.mTop.uniforms[k] = SHARED[k];
    this.mSide = pass(SIDE_FRAG, { tCol: this.raw.texture });
    this.mHigh = pass(HIGH_FRAG, { tFrom: this.top.texture, uLevel: 0 });
    SHARED.uReliefRect.value.set(rect.minX, rect.maxZ, 1 / sx, -1 / sz);
    SHARED.uReliefTop.value = this.top.texture;
    this.rect = rect; this.cells = [w >> 1, h >> 1];
    SHARED.uReliefSide.value = this.side.texture;
  }

  get passes() { return [this.mTop, this.mSide, this.mHigh]; }

  /** Trees: [{x, z, y, r, k, foot}] crowns (centre, radius, height ratio) and the height of the ground they stand on, world metres. */
  setCrowns(crowns) {
    const { rect: { minX, maxX, minZ, maxZ }, cells: [w, h] } = this, map = new Uint16Array(w * h), high = new Float32Array(w * h).fill(-1e3), rows = Math.ceil((crowns.length + 1) / 1024), list = new Float32Array(1024 * 2 * rows * 4);
    const kx = w / (maxX - minX), kz = h / (maxZ - minZ);
    crowns.forEach(({ x, z, y, r, k, foot }, i) => {
      const id = i + 1, at = ((id >> 10) * 2048 + (id & 1023)) * 4, R = r * 1.14 + 2.2; // so far the slopes round the crown reach in the smoothed map of heights
      list.set([x, y, z, r], at); list.set([r * k, foot, 0.1 + 0.035 * r, 0], at + 4096);
      const X0 = Math.max(0, Math.floor((x - R - minX) * kx)), X1 = Math.min(w - 1, Math.floor((x + R - minX) * kx)), Y0 = Math.max(0, Math.floor((maxZ - z - R) * kz)), Y1 = Math.min(h - 1, Math.floor((maxZ - z + R) * kz));
      for (let Y = Y0; Y <= Y1; Y++) for (let X = X0; X <= X1; X++) {
        const d = Math.hypot((X + 0.5) / kx + minX - x, maxZ - (Y + 0.5) / kz - z), top = d < r * 1.14 ? y + r * k * Math.sqrt(1.3 - (d / r) ** 2) : -d; // the highest of those above it, else the nearest
        if (d < R && top > high[Y * w + X]) { high[Y * w + X] = top; map[Y * w + X] = id; }
      }
    });
    const l = new THREE.DataTexture(list, 1024, 2 * rows, THREE.RGBAFormat, THREE.FloatType);
    l.minFilter = l.magFilter = THREE.NearestFilter; l.needsUpdate = true;
    SHARED.uCrownMap.value = whole(map, w, h); SHARED.uCrownList.value = l;
  }

  /**
   * Take both pictures. `hide`: objects without a place in the relief (the sky, blades of grass, marks round a selection),
   * `others`: what is left out as well when the walls are drawn, `trees`: chooses the detail of the trees for a camera,
   * `shadows`: has the shadow maps drawn for a camera.
   */
  bake(scene, { hide = [], others = [], trees = null, shadows = null } = {}) {
    const R = this.renderer, old = R.getRenderTarget(), auto = R.autoClear, shown = new Map(), haze = scene.fog.density, split = SHARED.uSplit.value, bounce = SHARED.uBounceOn.value;
    const off = (o) => { if (o && !shown.has(o)) { shown.set(o, o.visible); o.visible = false; } };
    hide.forEach(off);
    trees?.(this.far);
    scene.fog.density = 0; // seen from three kilometres
    SHARED.uSplit.value = 0; SHARED.uReliefOn.value = 0; SHARED.uFold.value.set(0, 0); SHARED.uGrain.value.y = 0;
    SHARED.uBounceOn.value = 0; // it is worked out from these pictures: they must not depend on those before
    R.autoClear = true;
    R.setClearColor(0x000000, 0);
    shadows?.(this.cam);
    R.setRenderTarget(this.raw);
    R.render(scene, this.cam);
    R.autoClear = false;
    drawPass(R, this.mTop, this.top);
    for (let l = 1; l <= LEVELS; l++) { // a texture cannot be read while it is drawn into: every size is drawn elsewhere and copied over
      this.mHigh.uniforms.uLevel.value = l - 1;
      this.half.viewport.set(0, 0, this.top.width >> l, this.top.height >> l);
      drawPass(R, this.mHigh, this.half);
      R.copyFramebufferToTexture(this.top.texture, null, l);
    }
    others.forEach(off);
    SHARED.uFold.value.set(FOLD, EYE);
    R.autoClear = true;
    R.setRenderTarget(this.raw);
    const mirror = () => { this.cam.projectionMatrix.elements[0] *= -1; this.cam.projectionMatrixInverse.elements[0] *= -1; };
    mirror(); // a wall that leans outwards turns its back to the sky; in a mirror image that side counts as the front
    R.render(scene, this.cam);
    mirror();
    R.autoClear = false;
    drawPass(R, this.mSide, this.side);
    SHARED.uFold.value.set(0, 0);
    SHARED.uSplit.value = split; SHARED.uReliefOn.value = 1; SHARED.uBounceOn.value = bounce;
    for (const [o, v] of shown) o.visible = v;
    scene.fog.density = haze;
    R.setRenderTarget(old);
    R.autoClear = auto;
  }
}
