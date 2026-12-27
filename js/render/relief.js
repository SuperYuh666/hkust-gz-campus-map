// What windows and water mirror when it is not on the screen: the campus as a relief seen from above.
//
// A mirrored ray is followed over a map of heights until it meets the ground, a roof, a tree or a wall (relief tracing,
// as in parallax and terrain shaders, here in the plan of the whole campus). The light it finds there comes from two pictures
// that are taken of the real scene, with its materials, sun and shadows, whenever the light has changed:
//   top    everything from straight above; alpha is the height of the surface in metres
//   side   the walls, folded outwards so that they can be seen from above, then blurred along their foot; alpha is their share
// A window therefore shows the trees, lawns and buildings that stand in front of it, in the right place and in today's light,
// for some twenty texture reads per pixel of glass and without drawing the scene again for every mirror.
import * as THREE from 'three';
import { SHARED } from './chunks.js';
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
uniform vec3 uCam; // height, near, far
float at(ivec2 p) { return uCam.x - uCam.y - texelFetch(tDepth, clamp(p, ivec2(0), textureSize(tDepth, 0) - 1), 0).r * (uCam.z - uCam.y); }
float pair(ivec2 p, ivec2 d) { return max(at(p + d), at(p - d)); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  float h = min(min(at(p), min(pair(p, ivec2(2, 0)), pair(p, ivec2(0, 2)))), min(pair(p, ivec2(2, 2)), pair(p, ivec2(2, -2))));
  oCol = vec4(min(texelFetch(tCol, p, 0).rgb, vec3(24.0)), max(h, -6.0));
}`;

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
    const sx = rect.maxX - rect.minX, sz = rect.maxZ - rect.minZ, k = size / Math.max(sx, sz), w = Math.round(sx * k), h = Math.round(sz * k);
    const cam = new THREE.OrthographicCamera(-sx / 2, sx / 2, sz / 2, -sz / 2, EYE - TOP, EYE + 12);
    cam.position.set((rect.minX + rect.maxX) / 2, EYE, (rect.minZ + rect.maxZ) / 2);
    cam.up.set(0, 0, -1); // north is up
    cam.lookAt(cam.position.x, 0, cam.position.z);
    cam.updateMatrixWorld();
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
    this.mTop = pass(TOP_FRAG, { tCol: this.raw.texture, tDepth: depth, uCam: new THREE.Vector3(EYE, cam.near, cam.far) });
    this.mSide = pass(SIDE_FRAG, { tCol: this.raw.texture });
    SHARED.uReliefRect.value.set(rect.minX, rect.maxZ, 1 / sx, -1 / sz);
    SHARED.uReliefTop.value = this.top.texture;
    SHARED.uReliefSide.value = this.side.texture;
  }

  get passes() { return [this.mTop, this.mSide]; }

  /**
   * Take both pictures. `hide`: objects without a place in the relief (the sky, blades of grass, marks round a selection),
   * `others`: what is left out as well when the walls are drawn, `trees`: chooses the detail of the trees for a camera,
   * `shadows`: has the shadow maps drawn for a camera.
   */
  bake(scene, { hide = [], others = [], trees = null, shadows = null } = {}) {
    const R = this.renderer, old = R.getRenderTarget(), auto = R.autoClear, shown = new Map(), haze = scene.fog.density, split = SHARED.uSplit.value;
    const off = (o) => { if (o && !shown.has(o)) { shown.set(o, o.visible); o.visible = false; } };
    hide.forEach(off);
    trees?.(this.far);
    scene.fog.density = 0; // seen from three kilometres
    SHARED.uSplit.value = 0; SHARED.uReliefOn.value = 0; SHARED.uFold.value.set(0, 0); SHARED.uGrain.value.y = 0;
    R.autoClear = true;
    R.setClearColor(0x000000, 0);
    shadows?.(this.cam);
    R.setRenderTarget(this.raw);
    R.render(scene, this.cam);
    R.autoClear = false;
    drawPass(R, this.mTop, this.top);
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
    SHARED.uSplit.value = split; SHARED.uReliefOn.value = 1;
    for (const [o, v] of shown) o.visible = v;
    scene.fog.density = haze;
    R.setRenderTarget(old);
    R.autoClear = auto;
  }
}
