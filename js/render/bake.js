// Procedural textures, computed on the GPU at start-up. Every pattern is a function of position in metres,
// evaluated by a fragment shader into a texture or a layer of a texture array: no image files, and
// patterns at a resolution that canvas drawing in JavaScript could not produce in reasonable time.
import * as THREE from 'three';

export const NOISE_GLSL = /* glsl */`
// ---- tileable noise: positions are in lattice units, \`per\` is the lattice period
uint uhash(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v.x ^ v.z;
}
ivec2 wrap(ivec2 c, ivec2 per) { return ((c % per) + per) % per; }
float hash1(ivec2 c, int seed) { return float(uhash(uvec3(uint(c.x + 4096), uint(c.y + 4096), uint(seed)))) / 4294967295.0; }
vec2 hash2(ivec2 c, int seed) { return vec2(hash1(c, seed), hash1(c, seed + 517)); }
float vnoise(vec2 x, ivec2 per, int seed) {
  ivec2 i = ivec2(floor(x)); vec2 f = fract(x);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = hash1(wrap(i, per), seed), b = hash1(wrap(i + ivec2(1, 0), per), seed);
  float c = hash1(wrap(i + ivec2(0, 1), per), seed), d = hash1(wrap(i + ivec2(1, 1), per), seed);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float gnoise(vec2 x, ivec2 per, int seed) {
  ivec2 i = ivec2(floor(x)); vec2 f = fract(x);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float v[4];
  for (int k = 0; k < 4; k++) {
    ivec2 o = ivec2(k & 1, k >> 1);
    float a = hash1(wrap(i + o, per), seed) * 6.2831853;
    v[k] = dot(vec2(cos(a), sin(a)), f - vec2(o));
  }
  return mix(mix(v[0], v[1], u.x), mix(v[2], v[3], u.x), u.y); // about -0.7 .. 0.7
}
float fbm(vec2 x, ivec2 per, int oct, int seed) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < oct; i++) { s += a * gnoise(x, per, seed + i * 31); x *= 2.0; per *= 2; a *= 0.5; }
  return s;
}
// x: distance to the nearest point, y: to the second, z: id of the cell
vec3 worley(vec2 x, ivec2 per, int seed) {
  ivec2 i = ivec2(floor(x)); vec2 f = fract(x);
  vec3 r = vec3(9.0, 9.0, 0.0);
  for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) {
    ivec2 o = ivec2(a, b), c = wrap(i + o, per);
    vec2 q = vec2(o) + hash2(c, seed) - f;
    float d = length(q);
    if (d < r.x) r = vec3(d, r.x, hash1(c, seed + 911)); else if (d < r.y) r.y = d;
  }
  return r;
}
`;

const VERT = 'in vec3 position;\nout vec2 vUv;\nvoid main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';

let quad = null;
export function fullscreen() {
  if (quad) return quad;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mesh = new THREE.Mesh(g, null);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  quad = { mesh, scene, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
  return quad;
}

/** Draw a fullscreen pass with `mat` into `target` (optionally one layer of an array target). */
export function drawPass(renderer, mat, target, layer = 0) {
  const q = fullscreen();
  q.mesh.material = mat;
  renderer.setRenderTarget(target, layer);
  renderer.render(q.scene, q.cam);
}

const waiting = []; // pictures ordered but not drawn yet

/** Materials the driver has to compile for them. */
export const waitingMaterials = () => waiting.map((w) => w.mat);

/** Draw what was ordered with bakeTexture. Must have been called before the first picture. */
export function bakeWaiting(renderer) {
  const old = renderer.getRenderTarget(), auto = renderer.autoClear, gl = renderer.getContext();
  renderer.autoClear = false;
  for (const { mat, rt, layers } of waiting.splice(0)) {
    for (let i = 0; i < Math.max(1, layers); i++) {
      if (layers) rt.texture.mipmapsAutoUpdate = i === layers - 1; // build the mip chain once, after the last layer
      mat.uniforms.uLayer.value = i;
      drawPass(renderer, mat, rt, i);
      if (i % 16 === 15) gl.flush(); // in small portions: a graphics driver that is busy too long with one of them gives up
    }
    gl.flush();
    mat.dispose();
  }
  renderer.setRenderTarget(old);
  renderer.autoClear = auto;
}

/**
 * Order a picture; it is drawn by bakeWaiting.
 * @param {string} glsl body defining `vec4 texel(vec2 uv)` (and `uniform int uLayer` for arrays)
 * @param {object} o size, layers (0 = plain 2D texture), srgb, aniso, uniforms
 */
export function bakeTexture(renderer, glsl, { size = 512, height = 0, layers = 0, srgb = false, aniso = 8, uniforms = {}, mipmaps = true, wrap = THREE.RepeatWrapping } = {}) {
  const h = height || size;
  const opt = {
    format: THREE.RGBAFormat, type: THREE.UnsignedByteType, colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace,
    depthBuffer: false, generateMipmaps: mipmaps, minFilter: mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter,
    wrapS: wrap, wrapT: wrap, anisotropy: Math.min(aniso, renderer.capabilities.getMaxAnisotropy()),
  };
  const rt = layers ? new THREE.WebGLArrayRenderTarget(size, h, layers, opt) : new THREE.WebGLRenderTarget(size, h, opt);
  if (layers) { rt.texture.wrapR = THREE.ClampToEdgeWrapping; }
  const mat = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERT,
    fragmentShader: `precision highp float;\nprecision highp int;\nin vec2 vUv;\nlayout(location = 0) out vec4 oCol;\nuniform int uLayer;\n${NOISE_GLSL}\n${glsl}\nvoid main() { oCol = texel(vUv); }`,
    uniforms: { uLayer: { value: 0 }, ...uniforms }, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
  });
  waiting.push({ mat, rt, layers });
  return rt.texture;
}

/** Four independent tileable noise channels used all over: soft clouds, billows, blotches, fine grain. */
export function bakeNoise(renderer) {
  return bakeTexture(renderer, /* glsl */`
vec4 texel(vec2 uv) {
  float a = 0.5 + 0.85 * fbm(uv * 4.0, ivec2(4), 7, 11);
  float w = 0.0, amp = 0.55; vec2 x = uv * 5.0; ivec2 p = ivec2(5);
  for (int i = 0; i < 5; i++) { w += amp * (1.0 - clamp(worley(x, p, 40 + i * 7).x, 0.0, 1.0)); x *= 2.0; p *= 2; amp *= 0.5; }
  float c = 0.5 + 0.9 * fbm(uv * 9.0 + 0.7 * vec2(fbm(uv * 5.0, ivec2(5), 4, 71), fbm(uv * 5.0, ivec2(5), 4, 91)), ivec2(9), 6, 23);
  float d = 0.5 + 0.8 * fbm(uv * 48.0, ivec2(48), 4, 57);
  return clamp(vec4(a, w, c, d), 0.0, 1.0);
}`, { size: 512, aniso: 4 });
}
