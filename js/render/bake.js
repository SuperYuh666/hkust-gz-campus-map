// Procedural textures, computed on the GPU at start-up. Every pattern is a function of position in metres,
// evaluated by a fragment shader into a texture or a layer of a texture array: no image files, and
// patterns at a resolution that canvas drawing in JavaScript could not produce in reasonable time.
import * as THREE from 'three';

export const NOISE_GLSL = /* glsl */`
uniform int uNil; // always 0. A compiler that does not know it cannot write out the loops below, and needs half the time for a long program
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
  for (int k = 0; k < 4 + uNil; k++) {
    ivec2 o = ivec2(k & 1, k >> 1);
    float a = hash1(wrap(i + o, per), seed) * 6.2831853;
    v[k] = dot(vec2(cos(a), sin(a)), f - vec2(o));
  }
  return mix(mix(v[0], v[1], u.x), mix(v[2], v[3], u.x), u.y); // about -0.7 .. 0.7
}
float fbm(vec2 x, ivec2 per, int oct, int seed) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < oct + uNil; i++) { s += a * gnoise(x, per, seed + i * 31); x *= 2.0; per *= 2; a *= 0.5; }
  return s;
}
// x: distance to the nearest point, y: to the second, z: id of the cell
vec3 worley(vec2 x, ivec2 per, int seed) {
  ivec2 i = ivec2(floor(x)); vec2 f = fract(x);
  vec3 r = vec3(9.0, 9.0, 0.0);
  for (int b = -1; b <= 1 + uNil; b++) for (int a = -1; a <= 1 + uNil; a++) {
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

const waiting = []; // pictures ordered but not drawn yet: { mats: what the driver has to compile, draw: () => … }

/** Materials the driver has to compile for them. */
export const waitingMaterials = () => waiting.flatMap((w) => w.mats);

/** Draw what was ordered with bakeTexture and bakeSurf. Must have been called before the first picture. */
export function bakeWaiting(renderer) {
  const old = renderer.getRenderTarget(), auto = renderer.autoClear;
  renderer.autoClear = false;
  for (const { mats, draw } of waiting.splice(0)) { draw(); for (const m of mats) m.dispose(); }
  renderer.setRenderTarget(old);
  renderer.autoClear = auto;
}

const texture = (renderer, { srgb = false, mipmaps = true, wrap = THREE.RepeatWrapping, aniso = 8 }) => ({
  format: THREE.RGBAFormat, type: THREE.UnsignedByteType, colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace,
  depthBuffer: false, generateMipmaps: mipmaps, minFilter: mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter,
  wrapS: wrap, wrapT: wrap, anisotropy: Math.min(aniso, renderer.capabilities.getMaxAnisotropy()),
});
function layered(renderer, size, h, layers, o) {
  const rt = new THREE.WebGLArrayRenderTarget(size, h, layers, texture(renderer, o));
  rt.texture.wrapR = THREE.ClampToEdgeWrapping;
  return rt;
}
const program = (glsl, uniforms) => new THREE.RawShaderMaterial({
  glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: `precision highp float;\nprecision highp int;\nprecision highp sampler2D;\nin vec2 vUv;\nlayout(location = 0) out vec4 oCol;\nuniform int uLayer;\n${glsl}`,
  uniforms: { uNil: { value: 0 }, uLayer: { value: 0 }, ...uniforms }, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
});
/** Draw every layer; the smaller sizes are made once, after the last. In small portions: a driver that is busy too long with one of them gives up. */
function eachLayer(renderer, targets, layers, draw) {
  const gl = renderer.getContext();
  for (let i = 0; i < Math.max(1, layers); i++) {
    if (layers) for (const rt of targets) rt.texture.mipmapsAutoUpdate = i === layers - 1;
    draw(i);
    if (i % 16 === 15) gl.flush();
  }
  gl.flush();
}

/**
 * Order a picture; it is drawn by bakeWaiting.
 * @param {string} glsl body defining `vec4 texel(vec2 uv)` (and `uniform int uLayer` for arrays)
 * @param {object} o size, layers (0 = plain 2D texture), srgb, aniso, uniforms
 */
export function bakeTexture(renderer, glsl, { size = 512, height = 0, layers = 0, uniforms = {}, ...o } = {}) {
  const h = height || size, rt = layers ? layered(renderer, size, h, layers, o) : new THREE.WebGLRenderTarget(size, h, texture(renderer, o));
  const mat = program(`${NOISE_GLSL}\n${glsl}\nvoid main() { oCol = texel(vUv); }`, uniforms);
  waiting.push({ mats: [mat], draw: () => eachLayer(renderer, [rt], layers, (i) => { mat.uniforms.uLayer.value = i; drawPass(renderer, mat, rt, i); }) });
  return rt.texture;
}

/**
 * Order the two arrays of a set of surfaces: colour with the light that reaches its hollows, and normal with roughness.
 * The pattern is worked out once per texel; the slopes come from the heights of the neighbours, kept with 24 bits.
 * @param {string} glsl defines `struct Surf { vec3 a; float h; float r; float o; }` and `Surf surf(int layer, vec2 uv)`, heights from -0.1 to 0.4 m
 * @param {number[][]} tiles size of every layer's repeat in metres
 */
export function bakeSurf(renderer, glsl, { size = 512, tiles, aniso = 8 }) {
  const n = tiles.length, colour = layered(renderer, size, size, n, { srgb: true, aniso }), normal = layered(renderer, size, size, n, { aniso });
  const raw = new THREE.WebGLRenderTarget(size, size, { ...texture(renderer, { mipmaps: false, aniso: 1 }), count: 2, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  raw.textures[0].colorSpace = THREE.SRGBColorSpace; // the dark tones as fine as they end up
  const pattern = program(/* glsl */`layout(location = 1) out vec4 oMore;\n${NOISE_GLSL}\n${glsl}
void main() {
  Surf s = surf(uLayer, vUv);
  oCol = vec4(clamp(s.a * 0.72, 0.0, 1.0), s.o); // ×0.72: headroom for values above 1
  float k = floor(clamp((s.h + 0.1) * 2.0, 0.0, 1.0) * 16777215.0);
  oMore = vec4(floor(k / 65536.0), floor(mod(k, 65536.0) / 256.0), mod(k, 256.0), 255.0 * clamp(s.r, 0.04, 1.0)) / 255.0;
}`), split = program(/* glsl */`uniform sampler2D tCol, tMore;\nuniform vec2 uTile;\nuniform bool uNormal;
float height(ivec2 d) { ivec2 n = textureSize(tMore, 0); return dot(floor(texelFetch(tMore, (ivec2(gl_FragCoord.xy) + d + n) % n, 0).rgb * 255.0 + 0.5), vec3(65536.0, 256.0, 1.0)); }
void main() {
  if (!uNormal) { oCol = texelFetch(tCol, ivec2(gl_FragCoord.xy), 0); return; }
  vec2 dh = vec2(height(ivec2(1, 0)) - height(ivec2(-1, 0)), height(ivec2(0, 1)) - height(ivec2(0, -1))) / (2.0 * 16777215.0);
  vec3 n = normalize(vec3(-dh * vec2(textureSize(tMore, 0)) / (2.0 * uTile), 1.0));
  oCol = vec4(n.xy * 0.5 + 0.5, texelFetch(tMore, ivec2(gl_FragCoord.xy), 0).a, n.z); // all three parts: in the smaller sizes the mean normal is shorter where the relief is rougher
}`, { tCol: { value: raw.textures[0] }, tMore: { value: raw.textures[1] }, uTile: { value: new THREE.Vector2() }, uNormal: { value: false } });
  waiting.push({ mats: [pattern, split], draw() {
    eachLayer(renderer, [colour, normal], n, (i) => {
      pattern.uniforms.uLayer.value = i; drawPass(renderer, pattern, raw);
      const u = split.uniforms;
      u.uTile.value.set(...tiles[i]);
      u.uNormal.value = false; drawPass(renderer, split, colour, i);
      u.uNormal.value = true; drawPass(renderer, split, normal, i);
    });
    raw.dispose();
  } });
  return { colour: colour.texture, normal: normal.texture };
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
