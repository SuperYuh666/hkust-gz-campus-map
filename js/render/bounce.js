// The light that the campus throws back at itself.
//
// Whatever stands in the shade is lit by what stands in the sun: the underside of a raised hall by the plaza before it, a wall by the lawn
// at its foot and by the wing across the court. Points four metres apart, in the same eight levels as the visibility of the sky (skyvis.js), look
// in some thirty directions each. What they meet there has the colour it has in the two pictures of the lit campus that the reflections use
// (relief.js): sunny paving throws back more than the shadow beside it, a lawn throws back green. What arrives is kept as spherical harmonics
// of first order in a volume that every material reads, twice per pixel. It is worked out anew, a share per frame, when the light has changed.
//   An irradiance volume (G. Greger et al., 1998), renewed while the program runs as in "Dynamic Diffuse Global Illumination with Ray-Traced
//   Irradiance Fields" (Z. Majercik et al., JCGT 2019), but with rays that WebGL can follow:
// The columns. The simplified solids of the campus (Campus.solid) and the crowns of the trees are entered in a map of 2 × 2 m, where 64 bits tell
// which heights are filled. A ray passes under bridges, canopies and raised halls, and one read tells whether it gets through a column.
// In the smaller sizes of the map a texel holds the bits of all the columns below it, so that a ray crosses open ground in long steps.
import * as THREE from 'three';
import { SHARED, VIS_LAYERS, VIS_GLSL } from './chunks.js';
import { drawPass } from './bake.js';

const COL = 2, SIDE = 576, SIZES = 6; // edge of a column in metres, columns along a side of the map, sizes of the map
const LOW = 32, TOP = 96; // the bits stand for one metre up to the first height, for two metres from there to the second

const VERT = 'in vec3 position;\nvoid main() { gl_Position = vec4(position.xy, 0.0, 1.0); }';
const HEAD = /* glsl */`
precision highp float;
precision highp int;
precision highp usampler2D;
const int LEVELS = ${VIS_LAYERS.length};
uniform ivec2 uCells;      // points across and along; the levels lie beside each other, four in a row
uniform vec4 uGrid;        // minX, minZ, distance of the points across and along
uniform usampler2D tCols;
const float LEVEL[LEVELS] = float[LEVELS](${VIS_LAYERS.map((h) => h.toFixed(2)).join(', ')});
uint bits(int a, int b) { a = max(a, 0); b = min(b, 31); return a > b ? 0u : (0xffffffffu << uint(a)) & (0xffffffffu >> uint(31 - b)); }
int bin(float y) { return int(clamp(y < ${LOW}.0 ? y : ${LOW / 2}.0 + 0.5 * y, 0.0, 63.0)); }
uvec2 span(float a, float b) { int lo = bin(min(a, b)), hi = bin(max(a, b)); return uvec2(bits(lo, hi), bits(lo - 32, hi - 32)); }
bool built(uvec2 column, float a, float b) { return any(notEqual(column & span(a, b), uvec2(0u))); }
uvec2 column(vec2 p) { return texelFetch(tCols, clamp(ivec2((p - uGrid.xy) / ${COL}.0), ivec2(0), ivec2(${SIDE - 1})), 0).rg; }
vec3 place(ivec3 c) { return vec3(uGrid.x + (float(c.x) + 0.5) * uGrid.z, LEVEL[c.z], uGrid.y + (float(c.y) + 0.5) * uGrid.w); }
ivec3 cell() { ivec2 g = ivec2(gl_FragCoord.xy), t = g / uCells; return ivec3(g - t * uCells, t.y * 4 + t.x); }
`;

const GATHER_FRAG = /* glsl */`${HEAD}
layout(location = 0) out vec4 oDir; // where the light comes from: twice its mean direction × brightness, and its brightness
layout(location = 1) out vec4 oCol; // its colour; alpha 0: the point lies inside something
uniform sampler2D uReliefTop;
uniform sampler2D uReliefSide;
uniform vec4 uReliefRect;
uniform vec3 uUnit;   // 1 / the light that open ground throws back
uniform vec2 uTexel;  // width of the texels of the two pictures, metres
uniform int uRays;
${VIS_GLSL}
const int SKY = 0, AWAY = 1, LEVEL_FACE = 2, WALL = 3, UNDERSIDE = 4;
vec2 plan(vec2 p) { return (p - uReliefRect.xy) * uReliefRect.zw; }

// What a ray meets, and how far away.
int follow(vec3 p, vec3 w, out float t, out bool roofed) {
  vec2 q0 = (p.xz - uGrid.xy) / ${COL}.0, d = w.xz / ${COL}.0;
  d = mix(d, vec2(1e-6), lessThan(abs(d), vec2(1e-6)));
  vec2 inv = 1.0 / d, up = step(vec2(0.0), d);
  float end = w.y < 0.0 ? p.y / -w.y : (${TOP}.0 - p.y) / max(w.y, 1e-4);
  int lod = 0;
  t = 0.0; roofed = false;
  for (int k = 0; k < 64; k++) {
    vec2 q = q0 + d * (t + 0.004);
    if (any(lessThan(q, vec2(0.0))) || any(greaterThanEqual(q, vec2(${SIDE}.0)))) return w.y < 0.0 ? AWAY : SKY;
    ivec2 c = ivec2(q) >> lod;
    vec2 e = ((vec2(c) + up) * float(1 << lod) - q0) * inv;
    float next = min(min(e.x, e.y), end), ya = p.y + w.y * t, yb = p.y + w.y * next;
    uvec2 m = texelFetch(tCols, c, lod).rg;
    if (built(m, ya, yb)) {
      if (lod > 0) { lod--; continue; }
      if (built(m, ya, ya)) return WALL;
      roofed = built(m, ya + 1.0, ${TOP}.0);
      t = 0.5 * (t + next);
      return w.y < 0.0 ? LEVEL_FACE : UNDERSIDE;
    }
    t = next;
    if (t >= end) { roofed = built(m, 1.0, ${TOP}.0); return w.y < 0.0 ? LEVEL_FACE : SKY; }
    lod = min(lod + 1, ${SIZES - 1});
  }
  return SKY;
}

void main() {
  ivec3 c = cell();
  vec3 p = place(c);
  uvec2 here = column(p.xz);
  float ground = here == uvec2(0u) ? textureLod(uReliefTop, plan(p.xz), 0.0).a : 0.0;
  oDir = oCol = vec4(0.0);
  if (built(here, p.y, p.y) || ground > p.y + 2.5) return;
  p.y = max(p.y, ground + 0.5);
  float turn = 6.2831853 * fract(52.9829189 * fract(dot(vec3(c), vec3(0.06711056, 0.00583715, 0.0371)))); // every point looks in other directions; neighbours are averaged afterwards
  for (int i = 0; i < uRays; i++) {
    float y = 1.0 - (2.0 * float(i) + 1.0) / float(uRays), r = sqrt(1.0 - y * y), a = float(i) * 2.39996323 + turn, t;
    vec3 w = vec3(cos(a) * r, y, sin(a) * r), L;
    bool roofed;
    int hit = follow(p, w, t, roofed);
    if (hit == SKY) continue; // the light of the sky is known already
    if (hit == AWAY) L = vec3(1.0);
    else {
      vec3 q = p + w * t;
      float wide = 0.6 * t; // a ray stands for a cone
      if (hit == UNDERSIDE) L = vec3(0.5 * skyVisibility(q - vec3(0.0, 1.5, 0.0)).w);
      else if (hit == LEVEL_FACE && roofed) L = vec3(0.8 * skyVisibility(q + vec3(0.0, 0.8, 0.0)).w); // nothing of it is seen from above
      else {
        vec2 uv = plan(q.xz);
        L = textureLod(uReliefTop, uv, log2(max(wide / uTexel.x, 1.0))).rgb * uUnit;
        if (hit == WALL) {
          vec4 s = textureLod(uReliefSide, uv, clamp(log2(max(wide / uTexel.y, 1.0)), 0.7, 2.5));
          L = mix(L * 0.5, s.rgb / max(s.a, 0.001) * uUnit, smoothstep(0.0, 0.07, s.a));
        }
      }
    }
    L = min(L, vec3(40.0));
    oCol.rgb += L;
    oDir += vec4(2.0 * w, 1.0) * dot(L, vec3(0.2126, 0.7152, 0.0722));
  }
  oDir /= float(uRays); oCol = vec4(oCol.rgb / float(uRays), 1.0);
}`;

// Points inside something take the light of the free ones around them, or a wall would be dark where it is read close to its face.
// Free points are averaged with the neighbours they see.
const FILL_FRAG = /* glsl */`${HEAD}
layout(location = 0) out vec4 oDir;
layout(location = 1) out vec4 oCol;
uniform sampler2D tDir;
uniform sampler2D tCol;
void main() {
  ivec3 c = cell();
  ivec2 tile = ivec2(c.z & 3, c.z >> 2) * uCells;
  bool free = texelFetch(tCol, tile + c.xy, 0).a > 0.5;
  vec3 p = place(c);
  vec4 a = vec4(0.0), b = vec4(0.0);
  for (int z = -1; z <= 1; z++) {
    int k = c.z + z;
    if (k < 0 || k >= LEVELS || (free && z != 0)) continue;
    ivec2 to = ivec2(k & 3, k >> 2) * uCells;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      ivec2 q = c.xy + ivec2(x, y);
      if (any(lessThan(q, ivec2(0))) || any(greaterThanEqual(q, uCells))) continue;
      vec4 s = texelFetch(tCol, to + q, 0);
      if (s.a < 0.5) continue;
      int far = x * x + y * y;
      if (free && far > 0 && built(column(p.xz + vec2(x, y) * uGrid.zw * 0.5), p.y, p.y)) continue;
      float n = (free ? (far == 0 ? 2.0 : 1.0) : 1.0) / float(1 + far) * (z == 0 ? 1.0 : 0.2);
      a += texelFetch(tDir, to + q, 0) * n; b += vec4(s.rgb, 1.0) * n;
    }
  }
  oDir = b.a > 0.0 ? a / b.a : vec4(0.0);
  oCol = b.a > 0.0 ? b / b.a : vec4(0.0);
}`;

/** One level of the finished volume: first those with the directions, above them those with the colours. */
const SLICE_FRAG = /* glsl */`
precision highp float;
precision highp int;
layout(location = 0) out vec4 oCol;
uniform sampler2D tDir;
uniform sampler2D tCol;
uniform ivec2 uCells;
uniform int uSlice;
void main() {
  int k = uSlice & 7; ivec2 p = ivec2(gl_FragCoord.xy) + ivec2(k & 3, k >> 2) * uCells;
  oCol = uSlice < 8 ? texelFetch(tDir, p, 0) : texelFetch(tCol, p, 0);
}`;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const bin = (y) => (y < LOW ? y : LOW / 2 + y / 2);

/** The map of the columns, every size of it. Solids: { ring, holes, h0, h1 } on the map, crowns: { x, z, y, r, k, density } in the world. */
function columns(solids, crowns, { minX, minZ }) {
  const sizes = [new Uint32Array(SIDE * SIDE * 2)], D = sizes[0];
  const bits = (h0, h1) => { // at least one of them, however thin the thing is
    const a = clamp(Math.round(bin(h0)), 0, 63), b = clamp(Math.round(bin(h1)) - 1, a, 63), at = (i, j) => (i > j ? 0 : (0xffffffff << i) & (0xffffffff >>> (31 - j)));
    return [at(a, Math.min(b, 31)), at(Math.max(a - 32, 0), b - 32)];
  };
  for (const { ring, holes, h0, h1 } of solids) {
    const [lo, hi] = bits(h0, h1), loops = [ring, ...(holes || [])].map((r) => r.map((p) => [(p[0] - minX) / COL, (-p[1] - minZ) / COL]));
    let z0 = Infinity, z1 = -Infinity;
    for (const p of loops[0]) { z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    for (let j = Math.max(0, Math.ceil(z0 - 0.5)); j < Math.min(SIDE, z1 - 0.5); j++) {
      const z = j + 0.5, X = [];
      for (const r of loops) for (let i = 0, k = r.length - 1; i < r.length; k = i++) { const a = r[k], b = r[i]; if (a[1] <= z !== b[1] <= z) X.push(a[0] + ((z - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
      X.sort((a, b) => a - b);
      for (let s = 0; s + 1 < X.length; s += 2) for (let i = Math.max(0, Math.ceil(X[s] - 0.5)); i < Math.min(SIDE, X[s + 1] - 0.5); i++) { const q = (j * SIDE + i) * 2; D[q] |= lo; D[q + 1] |= hi; }
    }
  }
  for (const { x, z, y, r, k, density } of crowns) {
    if (density < 0.5) continue; // an airy one hides little
    const cx = (x - minX) / COL, cz = (z - minZ) / COL, R = r / COL;
    for (let j = Math.max(0, Math.ceil(cz - R - 0.5)); j < Math.min(SIDE, cz + R - 0.5); j++) for (let i = Math.max(0, Math.ceil(cx - R - 0.5)); i < Math.min(SIDE, cx + R - 0.5); i++) {
      const f = 1 - ((i + 0.5 - cx) ** 2 + (j + 0.5 - cz) ** 2) / (R * R); if (f <= 0) continue;
      const h = r * k * Math.sqrt(f), [lo, hi] = bits(y - h, y + h), q = (j * SIDE + i) * 2; D[q] |= lo; D[q + 1] |= hi;
    }
  }
  for (let l = 1; l < SIZES; l++) {
    const w = SIDE >> l, A = sizes[l - 1], B = new Uint32Array(w * w * 2);
    for (let j = 0, o = 0; j < w; j++) for (let i = 0; i < w; i++) for (let e = 0; e < 2; e++) { const q = (2 * j * 2 * w + 2 * i) * 2 + e; B[o++] = A[q] | A[q + 2] | A[q + 4 * w] | A[q + 4 * w + 2]; }
    sizes.push(B);
  }
  const t = new THREE.DataTexture(D, SIDE, SIDE, THREE.RGIntegerFormat, THREE.UnsignedIntType);
  t.internalFormat = 'RG32UI'; t.minFilter = THREE.NearestMipmapNearestFilter; t.magFilter = THREE.NearestFilter; t.unpackAlignment = 4;
  t.mipmaps = sizes.map((data, l) => ({ data, width: SIDE >> l, height: SIDE >> l }));
  t.needsUpdate = true;
  return t;
}

export class Bounce {
  /** @param rect {minX, minZ, maxX, maxZ} world metres, that of the relief · cell: distance of the points · shares: frames over which a level is spread */
  constructor(renderer, rect, relief, { cell = 4, rays = 32, shares = 2 } = {}) {
    Object.assign(this, { renderer, rect, shares, stage: -1 });
    const sx = rect.maxX - rect.minX, sz = rect.maxZ - rect.minZ, w = (this.w = Math.ceil(sx / cell)), h = (this.h = Math.ceil(sz / cell / shares) * shares);
    const half = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    const atlas = () => new THREE.WebGLRenderTarget(w * 4, h * 2, { ...half, count: 2 });
    this.raw = atlas(); this.full = [atlas(), atlas()];
    this.volume = new THREE.WebGL3DRenderTarget(w, h, 16, { ...half, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.cols = { value: null };
    const shared = { uCells: { value: new THREE.Vector2(w, h) }, uGrid: { value: new THREE.Vector4(rect.minX, rect.minZ, sx / w, sz / h) }, tCols: this.cols };
    const pass = (frag, more) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: frag, uniforms: { ...shared, ...more }, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    this.gather = pass(GATHER_FRAG, {
      uReliefTop: SHARED.uReliefTop, uReliefSide: SHARED.uReliefSide, uReliefRect: SHARED.uReliefRect, uSkyVis: SHARED.uSkyVis, uSkyVisRect: SHARED.uSkyVisRect, uSkyVisOn: SHARED.uSkyVisOn,
      uUnit: { value: new THREE.Color() }, uTexel: { value: new THREE.Vector2(sx / relief.top.width, sx / relief.side.width) }, uRays: { value: rays },
    });
    this.fill = pass(FILL_FRAG, { tDir: { value: null }, tCol: { value: null } });
    this.slice = pass(SLICE_FRAG, { tDir: { value: this.full[1].textures[0] }, tCol: { value: this.full[1].textures[1] }, uSlice: { value: 0 } });
    SHARED.uBounceVol.value = this.volume.texture;
  }

  get passes() { return [this.gather, this.fill, this.slice]; }

  setSolids(solids, crowns) { this.cols.value = columns(solids, crowns, this.rect); }

  /** The light has changed. What is being worked out is finished first, so that a sun that keeps moving gets its light as well. */
  renew() { if (this.stage < 0) this.stage = 0; else this.again = true; }

  get busy() { return this.stage >= 0; }

  /** A share of the work. True when the volume has been renewed. */
  step() {
    if (!this.busy) return false;
    const R = this.renderer, was = R.getRenderTarget(), auto = R.autoClear, { w, h, shares } = this, last = 8 * shares, k = this.stage++;
    R.autoClear = false;
    if (k < last) {
      const g = SHARED.uGroundE.value, level = Math.floor(k / shares), n = h / shares;
      this.gather.uniforms.uUnit.value.setRGB(...[g.r, g.g, g.b].map((v) => Math.PI / Math.max(v, 1e-4)));
      this.raw.viewport.set((level & 3) * w, (level >> 2) * h + (k % shares) * n, w, n);
      drawPass(R, this.gather, this.raw);
    } else {
      for (const [from, to] of [[this.raw, this.full[0]], [this.full[0], this.full[1]]]) {
        this.fill.uniforms.tDir.value = from.textures[0]; this.fill.uniforms.tCol.value = from.textures[1];
        drawPass(R, this.fill, to);
      }
      for (let i = 0; i < 16; i++) { this.slice.uniforms.uSlice.value = i; drawPass(R, this.slice, this.volume, i); }
      this.stage = this.again ? 0 : -1; this.again = false;
    }
    R.setRenderTarget(was); R.autoClear = auto;
    return k >= last;
  }
}
