// Blades of grass, and the leaves of low shrubs, around the eye.
//
// A small picture of the ground is drawn from straight above: what kind of growth is there, how high and in which
// tone. Tiles of single blades are then set on it, dense close to the eye, fewer and wider ones further out, none
// beyond RANGE, where the painted grass of the ground takes over. Because the picture comes from the ground itself,
// blades grow wherever grass is the topmost surface and nowhere else: not on paths, kerbs, covers or under pots.
import * as THREE from 'three';
import { probeMaterial } from '../materials/surfaces.js';
import { SHARED, campusLit } from './chunks.js';

const RANGE = 30, TILE = 2.5, WINDOW = 76, SIZE = 760; // metres, metres, metres, pixels
const PROBE = 7; // layer of the meshes that take part in the picture of the ground
// nearest distance, blades per m², points along each side of a blade, distances between which they thin out, share left at the end
const RINGS = [
  { from: 0, per: 5200, rows: 3, thin: [1.6, 4, 0.48] },
  { from: 4, per: 2500, rows: 2, thin: [4, 9, 0.4] },
  { from: 9, per: 1000, rows: 2, thin: [9, 16, 0.4] },
  { from: 16, per: 400, rows: 2, thin: [16, RANGE, 0.4] },
];

/** Blades of one tile, in mixed order so that any first part of them covers it evenly. position: root across the tile and place along the blade (y); aBlade: side, rank, two random numbers. */
function tile({ per, rows }) {
  const n = Math.round(per * TILE * TILE), nv = rows * 2 - 1, pos = new Float32Array(n * nv * 3), ab = new Float32Array(n * nv * 4), idx = new Uint32Array(n * (nv - 2) * 3);
  let s = 4211; const rand = () => (s = (s * 16807) % 2147483647) / 2147483647, q = Math.ceil(Math.sqrt(n)), step = TILE / q;
  for (let i = 0, k = 0; i < n; i++) {
    const c = Math.floor((((i * 7919) % n) * q * q) / n), x = ((c % q) + rand()) * step, z = (Math.floor(c / q) + rand()) * step, a = [rand(), rand(), rand()];
    for (let v = 0; v < nv; v++) {
      const last = v === nv - 1, p = i * nv + v;
      pos.set([x, last ? 1 : Math.floor(v / 2) / (rows - 1), z], p * 3);
      ab.set([last ? 0 : v % 2 ? 1 : -1, ...a], p * 4);
      if (v < nv - 2) { idx.set(v % 2 ? [p + 1, p, p + 2] : [p, p + 1, p + 2], k); k += 3; }
    }
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aBlade', new THREE.BufferAttribute(ab, 4)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.setAttribute('aTile', new THREE.InstancedBufferAttribute(new Float32Array(700 * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.instanceCount = 0;
  return g;
}

const VERT = /* glsl */`
attribute vec4 aBlade;
attribute vec3 aTile;
uniform sampler2D uGround;
uniform vec3 uGroundAt;
uniform vec3 uThin;
uniform sampler2D uNoise;
varying vec3 vGrass;
varying vec3 vBladeN;
varying float vUp;
vec4 groundAt(vec2 p) { return texelFetch(uGround, ivec2((vec2(p.x - uGroundAt.x, uGroundAt.y - p.y) * uGroundAt.z + 0.5) * ${SIZE.toFixed(1)}), 0); }
float groundZ(vec2 p) { return mod(groundAt(p).a, 100.0) - 20.0; }
`;
const GROW = /* glsl */`
  vec2 bQ = position.xz - ${(TILE / 2).toFixed(2)}; // neighbouring tiles are turned by quarters
  if (mod(aTile.z, 2.0) > 0.5) bQ = vec2(-bQ.y, bQ.x);
  if (aTile.z > 1.5) bQ = -bQ;
  vec2 bRoot = aTile.xy + bQ;
  vec4 bG = groundAt(bRoot);
  float bK = floor(bG.a / 1000.0), bT = floor(mod(bG.a, 1000.0) / 100.0) / 9.0, bZ = mod(bG.a, 100.0) - 20.0; // kind, tussock, height of the ground
  vec3 bEye = cameraPosition - vec3(bRoot.x, bZ, bRoot.y);
  float bD = length(bEye), bV = position.y, bA = aBlade.z * 6.2832, bB = fract(aBlade.z * 7.31 + aBlade.w * 3.7), bC = fract(aBlade.w * 5.3);
  float bKeep = mix(1.0, uThin.z, clamp((bD - uThin.x) / (uThin.y - uThin.x), 0.0, 1.0)), bOut = 1.0 - smoothstep(${(RANGE * 0.7).toFixed(1)}, ${RANGE.toFixed(1)}, bD), bFar = max(1.0, 0.27 * bD);
  vec2 bAcross = vec2(cos(bA), sin(bA));
  vec3 bPos, objectNormal;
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
    bTall *= bOut * (bK > 0.5 && aBlade.y < bKeep ? 1.0 : 0.0);
    vec2 bView = normalize(vec2(bEye.z, -bEye.x) + 1e-4);
    bAcross = normalize(mix(bAcross, bView * (dot(bAcross, bView) < 0.0 ? -1.0 : 1.0), 0.55)); // rather broadside on
    vec2 bLean = vec2(-bAcross.y, bAcross.x) * (bB < 0.5 ? -1.0 : 1.0) * mix(0.35, 0.8, fract(bB * 9.0)) + (bM.zw - 0.5) * 0.9;
    float bWide = (bWild ? 0.0027 : 0.0023) * bFar * (0.75 + 0.5 * aBlade.w) * step(0.001, bTall);
    bPos = vec3(bRoot.x, bZ - 0.004, bRoot.y) + vec3(bAcross.x, 0.0, bAcross.y) * aBlade.x * bWide * (1.0 - 0.55 * bV)
      + vec3(bLean.x * bV * bV, bV * (1.0 - 0.22 * dot(bLean, bLean) * bV), bLean.y * bV * bV) * bTall;
    vUp = bV;
    // the ground's own tone, brighter and paler here and there: dry blades among the green ones
    float bDry = bK > 2.5 ? 0.0 : bWild ? smoothstep(0.45, 1.1, aBlade.w * 0.6 + bB * 0.5 + 0.35 * (0.6 - bT)) : 0.8 * step(0.95, bB);
    vGrass = bG.rgb * mix(1.16, 0.84, smoothstep(2.0, 18.0, bD)) * (0.79 + 0.42 * bC) * mix(vec3(1.0), vec3(1.5, 1.3, 1.18), bDry) * (bWild ? 1.0 + 0.6 * bT : 1.0);
    objectNormal = normalize(vec3(0.0, 1.0, 0.0) + 0.5 * vec3(bLean.x, 0.0, bLean.y) + 0.30 * aBlade.x * vec3(bAcross.x, 0.0, bAcross.y));
  }
`;
const LIGHT = /* glsl */`
void RE_Direct_Blade( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  float nl = dot(geometryNormal, directLight.direction), up = smoothstep(0.0, 0.8, vUp);
  float thr = 0.45 * pow(saturate(-dot(geometryViewDir, directLight.direction)), 2.0) * up; // light through the blades, looking towards the sun
  reflectedLight.directDiffuse += directLight.color * RECIPROCAL_PI * material.diffuseContribution * (saturate((nl + 0.2) / 1.2) * mix(0.5, 1.12, up) + vec3(1.12, 1.18, 0.5) * thr);
  reflectedLight.directSpecular += directLight.color * saturate(nl) * BRDF_GGX(directLight.direction, geometryViewDir, geometryNormal, material) * 0.5 * up;
}
#undef RE_Direct
#define RE_Direct RE_Direct_Blade
`;

function bladeMaterial(thin, ground) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6, metalness: 0 });
  campusLit(m, {
    key: 'blades', visOffset: 1.2, thin: true,
    patch(shader) {
      Object.assign(shader.uniforms, ground, { uThin: { value: new THREE.Vector3(...thin) }, uNoise: SHARED.uNoise });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${VERT}`)
        .replace('#include <beginnormal_vertex>', GROW)
        .replace('#include <begin_vertex>', 'vec3 transformed = bPos;\n  vBladeN = normalMatrix * objectNormal;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGrass;\nvarying vec3 vBladeN;\nvarying float vUp;')
        .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${LIGHT}`)
        .replace('#include <color_fragment>', 'diffuseColor.rgb = vGrass * mix(0.85, 1.32, vUp);')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vBladeN);')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= mix(1.5, 2.3, vUp); /* screen-space occlusion takes this away again between the blades */ reflectedLight.indirectSpecular *= vUp;');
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
    this.ground = { uGround: { value: this.target.texture }, uGroundAt: { value: new THREE.Vector3(0, 0, 1 / WINDOW) } };
    this.group = new THREE.Group(); this.group.visible = false; this.group.name = 'blades';
    this.rings = RINGS.map((r) => { const m = new THREE.Mesh(tile(r), bladeMaterial(r.thin, this.ground)); m.frustumCulled = false; m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); return m; });
    scene.add(this.group);
    this.at = null; this.share = 1;
    this.frustum = new THREE.Frustum(); this.ball = new THREE.Sphere(new THREE.Vector3(), TILE * 0.8);
  }

  /** Share of the blades that are drawn: slow devices get fewer. */
  set share(k) { this._share = k; for (const m of this.rings) m.geometry.setDrawRange(0, Math.round((m.geometry.index.count * k) / 9) * 9); }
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
    this.at = { x, y: e.y, z };
  }

  /** Set the tiles around the camera, or put the blades away. `floor`: height of the ground under the eye. */
  update(cam, on, floor = 0) {
    if (!this.ok) return;
    const e = cam.position, A = this.at;
    this.group.visible = on; SHARED.uBlades.value.set(e.x, e.y, e.z, on ? RANGE * 0.8 : 0);
    if (!on) { this.at = null; return; }
    if (!A || Math.max(Math.abs(e.x - A.x), Math.abs(e.z - A.z)) > WINDOW / 2 - RANGE - 0.5 || Math.abs(e.y - A.y) > 1) this.survey(e);
    this.frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const n = this.rings.map(() => 0), i0 = Math.floor((e.x - RANGE) / TILE), i1 = Math.floor((e.x + RANGE) / TILE), j0 = Math.floor((e.z - RANGE) / TILE), j1 = Math.floor((e.z + RANGE) / TILE);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const x = (i + 0.5) * TILE, z = (j + 0.5) * TILE, d = Math.hypot(Math.max(0, Math.abs(x - e.x) - TILE / 2), Math.max(0, Math.abs(z - e.z) - TILE / 2));
      if (d > RANGE) continue;
      this.ball.center.set(x, floor, z); if (!this.frustum.intersectsSphere(this.ball)) continue;
      let r = RINGS.length - 1; while (d < RINGS[r].from) r--;
      const a = this.rings[r].geometry.attributes.aTile, k = n[r]++;
      a.array[k * 3] = x; a.array[k * 3 + 1] = z; a.array[k * 3 + 2] = (i * 7 + j * 13) & 3;
    }
    this.rings.forEach((m, r) => { m.geometry.instanceCount = n[r]; m.visible = n[r] > 0; m.geometry.attributes.aTile.needsUpdate = true; });
  }
}
