// Blades of grass, and the leaves of low shrubs, around the eye.
//
// A small picture of the ground is drawn from straight above: what kind of growth is there, how high and in which
// tone. Tiles of single blades are then set on it, dense close to the eye, fewer and wider ones further out, none
// beyond RANGE, where the painted grass of the ground takes over. Because the picture comes from the ground itself,
// blades grow wherever grass is the topmost surface and nowhere else: not on paths, kerbs, covers or under pots.
// A second, coarser picture holds the light that this ground gets from the sky; with it the blades are lit at their
// corners instead of pixel by pixel.
import * as THREE from 'three';
import { LAYER, probeMaterial } from '../materials/surfaces.js';
import { SHARED, CASCADES, COMMON_GLSL, OUT_DECL, campusLit, lightUniforms } from './chunks.js';
import { drawPass, fullscreen } from './bake.js';

const RANGE = 30, TILE = 1.25, WINDOW = 76, SIZE = 760, SOFT = 152; // metres, metres, metres, pixels of that picture, pixels of the one of the light that lies on it
const PROBE = 7; // layer of the meshes that take part in the picture of the ground
const DENSE = 5200, THIN = [[1.6, 1], [4, 0.48], [9, 0.19], [16, 0.077], [RANGE, 0.031]]; // blades per m² close to the eye; the share of them that stands at each distance
const BENT = 2.6; // up to this distance a blade is drawn with a bend, further out it is one triangle
const BENDS = [1, 0.8], SHARES = [0.8, 0.62, 0.48, 0.34, 0.24, 0.17, 0.12, 0.077, 0.05]; // a tile is drawn with the smallest of these that is enough for it
const FIELD = 1280, PATCH = 2; // tiles along each side of the ground of which it is known whether anything grows on them; the heights are kept for squares of so many tiles
const shareAt = (d) => { let i = 1; while (i < THIN.length - 1 && d > THIN[i][0]) i++; const [a, x] = THIN[i - 1], [b, y] = THIN[i]; return x + (y - x) * Math.min(1, Math.max(0, (d - a) / (b - a))); };

/** Place number i (0 … 1, 0 … 1) of a row of places every beginning of which is spread evenly and yet shows no pattern: B. Burley, "Practical Hash-based Owen Scrambling", JCGT 2020. */
function place(i) {
  let r = 0; for (let j = i, u = 1; j; j >>>= 1, u ^= u << 1) if (j & 1) r ^= u;
  return [i + 4211, r + 90217].map((x) => {
    for (const k of [0x6c50b47c, 0xb82f1e52, 0xc7afe638, 0x8d22f6e6]) x ^= Math.imul(x, k);
    for (const [m, s] of [[0x55555555, 1], [0x33333333, 2], [0x0f0f0f0f, 4], [0x00ff00ff, 8]]) x = ((x >>> s) & m) | ((x & m) << s); // back to front
    return (((x >>> 16) | (x << 16)) >>> 0) / 2 ** 32;
  });
}

/** Blades of one tile: any first part of them covers it evenly. position: root across the tile and place along the blade (y); aBlade: side, rank, two random numbers. */
function tile(per, rows) {
  const n = Math.round(per * TILE * TILE), nv = rows * 2 - 1, pos = new Float32Array(n * nv * 3), ab = new Float32Array(n * nv * 4), idx = new Uint32Array(n * (nv - 2) * 3);
  let s = 4211; const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0, k = 0; i < n; i++) {
    const [x, z] = place(i).map((q) => q * TILE), a = [(i + 0.5) / n, rand(), rand()];
    for (let v = 0; v < nv; v++) {
      const last = v === nv - 1, p = i * nv + v;
      pos.set([x, last ? 1 : Math.floor(v / 2) / (rows - 1), z], p * 3);
      ab.set([last ? 0 : v % 2 ? 1 : -1, ...a], p * 4);
      if (v < nv - 2) { idx.set(v % 2 ? [p + 1, p, p + 2] : [p, p + 1, p + 2], k); k += 3; }
    }
  }
  return { position: new THREE.BufferAttribute(pos, 3), blade: new THREE.BufferAttribute(ab, 4), index: new THREE.BufferAttribute(idx, 1), n, each: (nv - 2) * 3 };
}

/** The same blades for all tiles that get this share of them. */
function ring({ position, blade, index }, most) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', position); g.setAttribute('aBlade', blade); g.setIndex(index);
  g.setAttribute('aTile', new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.instanceCount = 0;
  return g;
}

const VERT = /* glsl */`
attribute vec4 aBlade;
attribute vec3 aTile;
uniform sampler2D uGround;
uniform vec3 uGroundAt;
uniform sampler2D uNoise;
uniform sampler2D uGroundSky;
uniform vec3 uSunDirW;
uniform vec3 uSunLit;
uniform vec3 uSunRow[3];
uniform vec4 uSunBox[${CASCADES}];
uniform vec4 uSunMap[${CASCADES}];
#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
uniform highp sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
#endif
varying vec3 vSunny;
varying vec3 vShady;
float sunAt(vec3 P) { // the finest map of the sun's shadows that holds the place (chunks.js)
  #if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
  vec3 L = vec3(dot(uSunRow[0], P), dot(uSunRow[1], P), dot(uSunRow[2], P));
  for (int i = 0; i < ${CASCADES}; i++) {
    vec2 q = (L.xy + uSunBox[i].xy) * uSunBox[i].z; vec4 M = uSunMap[i];
    if (max(abs(q.x), abs(q.y)) < 0.95) return texture(sunShadowMap[0], vec3(q.x * M.x + M.y, q.y * M.x * ${CASCADES}.0 + 0.5, clamp(M.z - L.z * M.w, 0.0, 1.0)));
  }
  #endif
  return 1.0;
}
vec4 groundAt(vec2 p) { return texelFetch(uGround, ivec2((vec2(p.x - uGroundAt.x, uGroundAt.y - p.y) * uGroundAt.z + 0.5) * ${SIZE.toFixed(1)}), 0); }
float groundZ(vec2 p) { return mod(groundAt(p).a, 100.0) - 20.0; }
`;
const GROW = /* glsl */`
  float bI = floor(aTile.z / 4.0), bJ = aTile.z - 4.0 * bI; // in no two tiles side by side do the blades stand alike: they are shifted, those at the edge come in on the other side, and turned by quarters
  vec2 bQ = (fract(position.xz / ${TILE.toFixed(2)} + vec2(mod(bI, 4.0), floor(bI / 4.0)) / 4.0) - 0.5) * ${TILE.toFixed(2)};
  if (mod(bJ, 2.0) > 0.5) bQ = vec2(-bQ.y, bQ.x);
  if (bJ > 1.5) bQ = -bQ;
  vec2 bRoot = aTile.xy + bQ;
  vec4 bG = groundAt(bRoot);
  float bK = floor(bG.a / 1000.0), bT = floor(mod(bG.a, 1000.0) / 100.0) / 9.0, bZ = mod(bG.a, 100.0) - 20.0; // kind, tussock, height of the ground
  vec3 bEye = cameraPosition - vec3(bRoot.x, bZ, bRoot.y);
  float bD = length(bEye), bV = position.y, bA = aBlade.z * 6.2832, bB = fract(aBlade.z * 7.31 + aBlade.w * 3.7), bC = fract(aBlade.w * 5.3);
  float bKeep = ${THIN.slice(1).map(([d, k], i) => `bD < ${d.toFixed(1)} ? mix(${THIN[i][1].toFixed(3)}, ${k.toFixed(3)}, max(bD - ${THIN[i][0].toFixed(1)}, 0.0) / ${(d - THIN[i][0]).toFixed(1)}) : `).join('')}${THIN.at(-1)[1].toFixed(3)}, bOut = 1.0 - smoothstep(${(RANGE * 0.7).toFixed(1)}, ${RANGE.toFixed(1)}, bD), bFar = max(1.0, 0.27 * bD);
  if (bK < 0.5 || aBlade.y >= bKeep || bOut <= 0.0) { gl_Position = vec4(2.0, 2.0, 0.5, 1.0); return; } // none stands here: out of the picture with it, before the rest is worked out (a tile's blades come in the order of aBlade.y, so whole groups end here)
  vec2 bAcross = vec2(cos(bA), sin(bA));
  vec3 bPos, objectNormal, vGrass; float vUp;
  if (bK > 3.5) { // leaves lying on the outline of a shrub, also down its steep sides
    vec4 bS = vec4(groundZ(bRoot + vec2(0.13, 0.0)), groundZ(bRoot - vec2(0.13, 0.0)), groundZ(bRoot + vec2(0.0, 0.13)), groundZ(bRoot - vec2(0.0, 0.13)));
    vec2 bDown = vec2(bS.x < bS.y ? 1.0 : -1.0, bS.z < bS.w ? 1.0 : -1.0) * step(vec2(0.15), vec2(bZ - min(bS.x, bS.y), bZ - min(bS.z, bS.w)));
    vec3 bN = normalize(vec3(bS.y - bS.x, 0.26, bS.w - bS.z));
    float bSize = (bKeep * 0.8 > aBlade.y ? 1.0 : 0.0) * bOut;
    vec3 bAt = vec3(bRoot.x, bZ, bRoot.y);
    if (dot(bDown, bDown) > 0.0 && bB < 0.7) { bN = normalize(vec3(bDown.x, 0.25, bDown.y)); bAt.xz += bDown * 0.06; bAt.y = mix(bZ, min(min(bS.x, bS.y), min(bS.z, bS.w)), bC * 0.95); }
    vec3 bSide = normalize(cross(bN, vec3(bAcross.x, 0.31, bAcross.y))), bOn = normalize(cross(bSide, bN) + bN * mix(0.15, 1.1, aBlade.w));
    float bLong = mix(0.032, 0.066, bC) * bSize * (0.6 + 0.4 * bFar);
    bPos = bAt + bN * (0.012 + 0.03 * bB) * bSize + bOn * bV * bLong - bN * bV * bV * bLong * 0.35 + bSide * aBlade.x * bLong * 0.22 * (0.4 + 2.6 * bV * (1.0 - bV)) * min(bFar, 1.5);
    objectNormal = normalize(bN + 0.35 * bOn * (0.5 - bV) + 0.4 * aBlade.x * bSide + 0.25 * vec3(bB - 0.5, 0.4, bC - 0.5));
    vUp = 0.45 + 0.55 * fract(aBlade.y * 19.0 + bB);
    vGrass = bG.rgb * mix(0.52, 0.96, bC * bC) * mix(vec3(1.0), vec3(1.2, 1.1, 0.8), step(0.85, bB));
  } else {
    vec4 bM = textureLod(uNoise, bRoot * 0.21 + 0.4, 0.0);
    bool bWild = bK > 1.5 && bK < 2.5;
    float bTall = bK > 2.5 ? 0.026 : bWild ? mix(0.05, 0.24, bT * smoothstep(0.3, 0.6, bM.x)) * (0.55 + 0.9 * aBlade.w) + 0.05 * smoothstep(0.5, 0.7, bM.y) : (0.030 + 0.034 * bM.y) * (0.7 + 0.6 * aBlade.w);
    float bHay = bWild ? smoothstep(0.82, 0.96, bG.r / max(bG.g, 0.001)) : 0.0; // gone to seed: taller, and paler towards the tip
    bTall *= (1.0 + bHay * (0.35 + 1.3 * bB * bB)) * bOut * (bK > 0.5 && aBlade.y < bKeep ? 1.0 : 0.0);
    vec2 bView = normalize(vec2(bEye.z, -bEye.x) + 1e-4);
    bAcross = normalize(mix(bAcross, bView * (dot(bAcross, bView) < 0.0 ? -1.0 : 1.0), 0.55)); // rather broadside on
    vec2 bLean = vec2(-bAcross.y, bAcross.x) * (bB < 0.5 ? -1.0 : 1.0) * mix(0.35, 0.8, fract(bB * 9.0)) + (bM.zw - 0.5) * 0.9;
    float bWide = (bWild ? 0.0027 : 0.0023) * bFar * (0.75 + 0.5 * aBlade.w) * step(0.001, bTall);
    bPos = vec3(bRoot.x, bZ - 0.004, bRoot.y) + vec3(bAcross.x, 0.0, bAcross.y) * aBlade.x * bWide * (1.0 - 0.55 * bV)
      + vec3(bLean.x * bV * bV, bV * (1.0 - 0.22 * dot(bLean, bLean) * bV), bLean.y * bV * bV) * bTall;
    vUp = bV;
    // the ground's own tone, brighter and paler here and there: dry blades among the green ones
    float bDry = bK > 2.5 ? 0.0 : bWild ? smoothstep(0.45, 1.1, aBlade.w * 0.6 + bB * 0.5 + 0.35 * (0.6 - bT) + 0.35 * bHay * bV) : 0.8 * step(0.95, bB);
    vec3 bTone = mix(bG.rgb, vec3(1.0, 0.86, 0.42) * dot(bG.rgb, vec3(0.33, 0.55, 0.12)) * 1.12, smoothstep(1.12, 1.4, bG.r / max(bG.g, 0.001))); // thin grass on red earth is straw, not red
    vGrass = bTone * mix(1.16, 0.84, smoothstep(2.0, 18.0, bD)) * (0.79 + 0.42 * bC) * mix(vec3(1.0), vec3(1.5, 1.3, 1.18), bDry) * (bWild ? 1.0 + 0.6 * bT : 1.0);
    objectNormal = normalize(vec3(0.0, 1.0, 0.0) + 0.5 * vec3(bLean.x, 0.0, bLean.y) + 0.30 * aBlade.x * vec3(bAcross.x, 0.0, bAcross.y));
  }
  // Blades are so narrow that several share a pixel, and the graphics card shades a block of two by two pixels for each of them. So their light is worked out here, at their corners.
  {
    vec3 lV = normalize(bEye), lH = normalize(lV + uSunDirW), lC = vGrass * mix(0.85, 1.32, vUp), lSky = texture2D(uGroundSky, vec2(bRoot.x - uGroundAt.x, uGroundAt.y - bRoot.y) * uGroundAt.z + 0.5).rgb * (0.62 + 0.38 * objectNormal.y);
    float nl = dot(objectNormal, uSunDirW), nv = abs(dot(objectNormal, lV)), up = smoothstep(0.0, 0.8, vUp), lA = mix(0.36, 0.8, smoothstep(2.0, 7.0, bD)); lA *= lA;
    float thr = 0.45 * pow(saturate(-dot(lV, uSunDirW)), 2.0) * up; // light through the blades, looking towards the sun
    float lit = saturate(nl), lD = pow2(dot(objectNormal, lH)) * (lA - 1.0) + 1.0, lG = 0.04 * lA * 0.5 / (PI * lD * lD * (lit * sqrt(lA + (1.0 - lA) * nv * nv) + nv * sqrt(lA + (1.0 - lA) * lit * lit) + 1e-4)); // GGX
    vSunny = uSunLit * sunAt(bPos + objectNormal * 0.02) * (RECIPROCAL_PI * lC * (saturate((nl + 0.2) / 1.2) * mix(0.5, 1.12, up) + vec3(1.12, 1.18, 0.5) * thr) + lit * lG * 0.5 * up) + lSky * (0.014 * vUp);
    vShady = RECIPROCAL_PI * lC * lSky * mix(1.5, 2.3, vUp); // screen-space occlusion takes this away again between the blades
  }
`;
/** What reaches the ground of that picture from the sky and from all around: it changes so slowly that few pixels do. */
const SKY_FRAG = /* glsl */`
#include <common>
uniform sampler2D uGround;
uniform vec3 uGroundAt;
uniform samplerCube uSky;
uniform float uSkyPower;
varying vec2 vUv;
${COMMON_GLSL}
void main() {
  float h = texture2D(uGround, vUv).a; vec3 P = vec3(uGroundAt.x + (vUv.x - 0.5) / uGroundAt.z, h > 0.0 ? mod(h, 100.0) - 20.0 : 0.0, uGroundAt.y - (vUv.y - 0.5) / uGroundAt.z), N = vec3(0.0, 1.0, 0.0);
  gl_FragColor = vec4(daylight(P, N, PI * uSkyPower * textureLod(uSky, N, 16.0).rgb) + (uLamps > 0.0 ? lampLight(P, N) : vec3(0.0)), 1.0);
}
`;
const BLADE_FRAG = /* glsl */`
uniform float uSplit;
varying vec3 vSunny;
varying vec3 vShady;
${OUT_DECL}
void main() {
  gl_FragColor = vec4(vSunny + vShady * (1.0 - uSplit), 1.0);
  gAmbient = vec4(vShady * uSplit, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
function bladeMaterial(ground) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6, metalness: 0 });
  campusLit(m, {
    key: 'blades', visOffset: 1.2, thin: true,
    patch(shader) {
      Object.assign(shader.uniforms, ground, { uNoise: SHARED.uNoise });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${VERT}`)
        .replace('#include <beginnormal_vertex>', GROW)
        .replace('#include <begin_vertex>', 'vec3 transformed = bPos;');
      shader.fragmentShader = BLADE_FRAG;
    },
  });
  return m;
}

export class Blades {
  constructor(renderer, scene) {
    this.renderer = renderer; this.scene = scene;
    this.ok = renderer.extensions.has('EXT_color_buffer_float');
    if (!this.ok) return;
    scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry.attributes.aSurf) o.layers.enable(PROBE); });
    this.target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.probe = probeMaterial();
    this.cam = new THREE.OrthographicCamera(-WINDOW / 2, WINDOW / 2, WINDOW / 2, -WINDOW / 2, 0, 16);
    this.cam.up.set(0, 0, -1); this.cam.layers.set(PROBE);
    this.soft = new THREE.WebGLRenderTarget(SOFT, SOFT, { type: THREE.HalfFloatType, depthBuffer: false });
    this.ground = { uGround: { value: this.target.texture }, uGroundAt: { value: new THREE.Vector3(0, 0, 1 / WINDOW) } };
    this.sky = new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: SKY_FRAG,
      defines: { CAMPUS_LIT: 1, CAMPUS_VIS_OFFSET: '1.20' }, uniforms: { ...lightUniforms(), ...this.ground, uSky: { value: null }, uSkyPower: { value: 1 } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false,
    });
    this.group = new THREE.Group(); this.group.visible = false; this.group.name = 'blades';
    const bent = tile(DENSE, 3), plain = tile(DENSE, 2), mat = bladeMaterial({ ...this.ground, uGroundSky: { value: this.soft.texture } });
    this.rings = [...BENDS.map((k) => [bent, k, 60]), ...SHARES.map((k) => [plain, k, 600])].map(([t, share, most]) => {
      const m = new THREE.Mesh(ring(t, most), mat); m.frustumCulled = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData = { t, share, most };
      this.group.add(m); return m;
    });
    scene.add(this.group);
    this.at = null; this.share = 1;
    this.frustum = new THREE.Frustum(); this.box = new THREE.Box3();
  }

  /** Order the shaders of both pictures, or the first step onto the campus has to wait for them. */
  compile() {
    if (!this.ok) return;
    const { renderer: R, scene } = this, q = fullscreen();
    R.setRenderTarget(this.target); R.compile(new THREE.Mesh(q.mesh.geometry, this.probe), this.cam, scene);
    q.mesh.material = this.sky; R.setRenderTarget(this.soft); R.compile(q.scene, q.cam);
    R.setRenderTarget(null);
  }

  /**
   * Called while a still view is being refined: does one after the other what the first step onto the campus would have to wait for. The driver finishes
   * the shader when the first tile is drawn; no picture of the ground having been taken, nothing grows on it and nobody sees it.
   */
  rehearse() {
    if (!this.ok || this.heights) return;
    const first = !this.group.visible && !this.known, { geometry } = this.rings[0];
    this.group.visible = this.rings[0].visible = first; geometry.instanceCount = first ? 1 : 0;
    if (first) this.known = true; else this.heights = this.reach();
  }

  /** Share of the blades that are drawn: slow devices get fewer. */
  set share(k) { this._share = k; for (const m of this.rings) m.geometry.setDrawRange(0, Math.round(m.userData.t.n * m.userData.share * k) * m.userData.t.each); }
  get share() { return this._share; }

  /** Draw the ground around the eye from above. Everything more than half a metre over the eye is cut away: bridges, canopies, crowns. */
  survey(e) {
    const { renderer: R, scene, cam } = this, px = WINDOW / SIZE, x = Math.round(e.x / px) * px, z = Math.round(e.z / px) * px;
    cam.position.set(x, e.y + 0.5, z); cam.lookAt(x, e.y - 10, z); cam.updateMatrixWorld();
    const old = { target: R.getRenderTarget(), alpha: R.getClearAlpha(), color: R.getClearColor(new THREE.Color()), shadow: R.shadowMap.needsUpdate, over: scene.overrideMaterial };
    R.shadowMap.needsUpdate = false; scene.overrideMaterial = this.probe;
    R.setRenderTarget(this.target); R.setClearColor(0x000000, 0); R.clear(); R.render(scene, cam);
    scene.overrideMaterial = old.over; R.setRenderTarget(old.target); R.setClearColor(old.color, old.alpha); R.shadowMap.needsUpdate = old.shadow;
    this.ground.uGroundAt.value.set(x, z, 1 / WINDOW);
    this.at = { x, y: e.y, z }; this.lit = null;
  }

  /** The light of the sky on that ground: once for every picture of it, and again whenever the light changes. */
  light() {
    const { renderer: R, scene } = this, env = scene.environment, now = [env, SHARED.uSkyVisOn.value, SHARED.uBounceOn.value, SHARED.uLamps.value]; if (!env || this.lit?.every((v, i) => v === now[i])) return;
    const target = R.getRenderTarget(), auto = R.autoClear, u = this.sky.uniforms; this.lit = now;
    u.uSky.value = env; u.uSkyPower.value = scene.environmentIntensity; R.autoClear = false;
    drawPass(R, this.sky, this.soft); R.setRenderTarget(target); R.autoClear = auto;
  }

  /** Where anything grows, tile by tile, and how low and how high the planted faces reach in each square of tiles: beds, hedges, slopes. */
  reach() {
    const W = FIELD / PATCH, low = new Float32Array(W * W).fill(Infinity), high = new Float32Array(W * W).fill(-Infinity), grows = new Uint8Array(FIELD * FIELD), planted = new Float32Array(64); // how tall it gets
    for (const [l, tall] of [[LAYER.GRASS, 0.12], [LAYER.TURF, 0.12], [LAYER.SHRUB, 0.12], [LAYER.MEADOW, 0.45]]) planted[l] = tall;
    const u = [0, 0, 0], v = [0, 0, 0];
    this.scene.traverse((o) => {
      const g = o.isMesh && !o.isInstancedMesh && o.geometry, S = g && g.attributes.aSurf?.array, P = g && g.attributes.position?.array, I = g && g.index?.array; if (!S || !P || !I) return;
      for (let i = 0; i < I.length; i += 3) {
        const tall = planted[S[I[i] * 4 + 3] & 63]; if (!tall) continue;
        let y0 = Infinity, y1 = -Infinity;
        for (let k = 0; k < 3; k++) { const p = I[i + k] * 3, y = P[p + 1]; u[k] = P[p] / TILE + FIELD / 2; v[k] = P[p + 2] / TILE + FIELD / 2; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        const r0 = Math.max(0, Math.floor(Math.min(v[0], v[1], v[2]))), r1 = Math.min(FIELD - 1, Math.floor(Math.max(v[0], v[1], v[2])));
        for (let r = r0; r <= r1; r++) { // from where to where the face reaches in this row of tiles
          let from = Infinity, to = -Infinity;
          for (let k = 0; k < 3; k++) {
            const j = (k + 1) % 3, lo = Math.max(r, Math.min(v[k], v[j])), hi = Math.min(r + 1, Math.max(v[k], v[j])); if (hi < lo) continue;
            const s = v[j] - v[k], p = s ? u[k] + ((u[j] - u[k]) * (lo - v[k])) / s : u[k], q = s ? u[k] + ((u[j] - u[k]) * (hi - v[k])) / s : u[j];
            from = Math.min(from, p, q); to = Math.max(to, p, q);
          }
          for (let c = Math.max(0, Math.floor(from)), e = Math.min(FIELD - 1, Math.floor(to)); c <= e; c++) {
            const q = Math.floor(r / PATCH) * W + Math.floor(c / PATCH); grows[r * FIELD + c] = 1; if (y0 < low[q]) low[q] = y0; if (y1 + tall > high[q]) high[q] = y1 + tall;
          }
        }
      }
    });
    return { low, high, grows };
  }

  /** Set the tiles around the camera, or put the blades away. */
  update(cam, on) {
    if (!this.ok) return;
    const e = cam.position, A = this.at;
    this.group.visible = on; SHARED.uBlades.value.set(e.x, e.y, e.z, on ? RANGE * 0.8 : 0);
    if (!on) { this.at = null; return; }
    if (!A || Math.max(Math.abs(e.x - A.x), Math.abs(e.z - A.z)) > WINDOW / 2 - RANGE - 0.5 || Math.abs(e.y - A.y) > 1) this.survey(e);
    this.light();
    const H = (this.heights ||= this.reach());
    this.frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth);
    const n = this.rings.map(() => 0), i0 = Math.floor((e.x - RANGE) / TILE), i1 = Math.floor((e.x + RANGE) / TILE), j0 = Math.floor((e.z - RANGE) / TILE), j1 = Math.floor((e.z + RANGE) / TILE);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const u = i + FIELD / 2, v = j + FIELD / 2; if (!H.grows[v * FIELD + u]) continue;
      const q = Math.floor(v / PATCH) * (FIELD / PATCH) + Math.floor(u / PATCH), low = H.low[q], high = Math.min(H.high[q], e.y + 0.5); if (low > high) continue; // it only grows further up, on a deck
      const x = (i + 0.5) * TILE, z = (j + 0.5) * TILE, d = Math.hypot(Math.max(0, Math.abs(x - e.x) - TILE / 2), Math.max(0, Math.abs(z - e.z) - TILE / 2), Math.max(0, e.y - high)); if (d > RANGE) continue; // (from the tips)
      this.box.min.set(x - TILE * 0.52, low - 0.05, z - TILE * 0.52); this.box.max.set(x + TILE * 0.52, high, z + TILE * 0.52); if (!this.frustum.intersectsBox(this.box)) continue;
      const need = shareAt(d), bends = BENDS.length; let r; if (d > BENT) { r = SHARES.length - 1; while (r && SHARES[r] < need) r--; r += bends; } else { r = bends - 1; while (r && BENDS[r] < need) r--; }
      if (n[r] >= this.rings[r].userData.most) continue;
      const a = this.rings[r].geometry.attributes.aTile, k = n[r]++;
      a.array[k * 3] = x; a.array[k * 3 + 1] = z; a.array[k * 3 + 2] = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) >>> 5 & 63;
    }
    this.rings.forEach((m, r) => { m.geometry.instanceCount = n[r]; m.visible = n[r] > 0; m.geometry.attributes.aTile.needsUpdate = true; });
  }
}
