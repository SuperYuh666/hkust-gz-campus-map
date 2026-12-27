// Leaves: the drawn leaf atlas and the material shared by trees, palms, bushes and planters.
//
// The atlas is painted on a canvas at start-up: R brightness, G hue (yellow ↔ blue-green), B share of leaves. Its mip levels are
// computed here; alpha holds the mask stretched so that cutting it at one half covers the same share of a card on every level.
import * as THREE from 'three';
import { SHARED, campusLit } from '../render/chunks.js';

// BROAD, SMALL: a clump seen from outside the crown · TWIG, SPRAY: a twig growing up from the middle of the lower edge, with broad and with fine leaves
export const LEAF = { BROAD: 0, SMALL: 1, SPRAY: 2, TWIG: 3, FROND: 4, STRAP: 5, BUSH: 6, HANG: 7 };
const COLS = 4, ROWS = 2;
/** Texture coordinates of a cell: [u0, v0, u1, v1]. */
export const leafCell = (i) => { const c = i % COLS, r = Math.floor(i / COLS), e = 0.004; return [c / COLS + e, 1 - (r + 1) / ROWS + e, (c + 1) / COLS - e, 1 - r / ROWS - e]; };

let atlas = null;

function paint(S) {
  const cv = document.createElement('canvas'); cv.width = S * COLS; cv.height = S * ROWS;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.fillStyle = 'rgb(118,128,0)'; g.fillRect(0, 0, cv.width, cv.height);
  let seed = 4711;
  const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), rnd = (a, b) => a + (b - a) * R();
  const col = (l, h) => `rgb(${Math.max(0, Math.min(255, l)) | 0},${Math.max(0, Math.min(255, h)) | 0},255)`;
  const k = S / 256;
  // one leaf from its stalk (x, y) towards `a`; the two halves differ in brightness as if folded along the rib
  const leaf = (x, y, len, w, a, lum, hue, tip = 0.62) => {
    g.save(); g.translate(x, y); g.rotate(a);
    for (const s of [1, -1]) {
      g.fillStyle = col(lum * (s > 0 ? 1.08 : 0.84), hue);
      g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * 0.18, s * w * 0.95, len * tip, s * w * 0.8, len, 0); g.lineTo(0, 0); g.fill();
    }
    g.strokeStyle = col(lum * 1.22, hue + 14); g.lineWidth = Math.max(0.6, w * 0.07); g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.94, 0); g.stroke();
    g.restore();
  };
  const twig = (pts, w) => { g.strokeStyle = col(52, 150); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); };
  const cell = (i, fn) => { g.save(); g.translate((i % COLS) * S, Math.floor(i / COLS) * S); g.beginPath(); g.rect(1, 1, S - 2, S - 2); g.clip(); g.scale(k, k); fn(); g.restore(); };

  // a spray seen from outside the crown: twigs from the middle, side twigs on both sides of them, leaves along all of these;
  // dark ones first, bright leaves on top, and light between them
  const spray = (n, len, wid, { reach = 106, side = 34, gap = 12, tip = 0.62, fill = 0.6 } = {}) => {
    const list = [], leaves = (x, y, d, L, t0) => {
      for (let u = len * 0.3, q = 1; u < L; u += len * 0.5, q = -q) { x += Math.cos(d) * len * 0.5; y += Math.sin(d) * len * 0.5; d += rnd(-0.09, 0.09); list.push([x, y, d + q * rnd(0.5, 1.05), t0 + rnd(-0.3, 0.3)]); }
      list.push([x, y, d + rnd(-0.2, 0.2), t0 + 0.12]);
    };
    for (let i = 0; i < n; i++) {
      let d = (i / n) * 6.283 + rnd(-0.28, 0.28), x = 128 + rnd(-9, 9), y = 128 + rnd(-9, 9); const L = reach * rnd(0.66, 1), t = rnd(0.15, 0.85), line = [[x, y]];
      for (let u = 0; u < L; u += gap) {
        x += Math.cos(d) * gap; y += Math.sin(d) * gap; d += rnd(-0.1, 0.1); line.push([x, y]);
        for (const q of [1, -1]) if (R() < fill + 0.3 * (u / L)) leaves(x, y, d + q * rnd(0.55, 1), side * (0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, 0.2 + u / L))) * rnd(0.6, 1.1), t);
      }
      twig(line, 2); leaves(x, y, d, len * 1.2, t);
    }
    list.sort((p, q) => p[3] - q[3]).forEach(([x, y, d, t]) => leaf(x, y, len * rnd(0.75, 1.15), wid * rnd(0.8, 1.15), d, 62 + 116 * Math.max(0, Math.min(1, t)) + rnd(-20, 20), 128 + rnd(-34, 34), tip));
  };
  cell(LEAF.BROAD, () => spray(13, 15.5, 5.7, { side: 38, gap: 13, fill: 0.7 }));
  cell(LEAF.SMALL, () => spray(17, 10, 3.9, { reach: 116, side: 35, gap: 10.5, fill: 0.72 }));
  // a twig with side twigs to its left and right and leaves along all of them: alternate ones, or little rosettes of `rose` leaves
  const branch = (len, wid, { side, gap, step, rose = 0, tip = 0.62 }) => {
    const list = [], along = (x, y, d, L, t) => {
      const line = [[x, y]]; let q = R() < 0.5 ? 1 : -1;
      for (let u = step; u < L + step * 0.5; u += step, q = -q) {
        x += Math.cos(d) * step; y += Math.sin(d) * step; d += rnd(-0.08, 0.08); line.push([x, y]);
        for (let k = 0; k < (rose || 2); k++) list.push([x, y, rose ? d + (k - (rose - 1) / 2) * (4.4 / rose) + rnd(-0.25, 0.25) : d + (k ? -q : q) * rnd(0.5, 1.1), t + rnd(-0.32, 0.32)]);
      }
      list.push([x, y, d + rnd(-0.2, 0.2), t + 0.15]); twig(line, 1.5);
    };
    let x = 128, y = 254, d = -Math.PI / 2, q = 1; const line = [[x, y]], ribs = [];
    for (let u = 0; u < 190; u += gap, q = -q) {
      x += Math.cos(d) * gap; y += Math.sin(d) * gap; d += rnd(-0.06, 0.06) + (128 - x) * 0.002; line.push([x, y]);
      const f = u / 190; for (const e of [q, -q]) if (e === q || R() < 0.55) ribs.push([x, y, d + e * rnd(0.72, 1.08), side * Math.sin(Math.PI * Math.min(1, 0.26 + 0.7 * f)) * rnd(0.7, 1.08), rnd(0.12, 0.88)]);
    }
    twig(line, 2.6); for (const r of ribs) along(...r); along(x, y, d, 30, 0.7);
    list.sort((a, b) => a[3] - b[3]).forEach(([x, y, d, t]) => leaf(x, y, len * rnd(0.72, 1.14), wid * rnd(0.8, 1.15), d, 60 + 118 * Math.max(0, Math.min(1, t)) + rnd(-18, 18), 128 + rnd(-34, 34), tip));
  };
  cell(LEAF.TWIG, () => branch(19, 7, { side: 122, gap: 17, step: 12 }));
  cell(LEAF.SPRAY, () => branch(9.8, 4.1, { side: 128, gap: 12, step: 10.5, rose: 5, tip: 0.8 }));
  cell(LEAF.FROND, () => { // palm frond, stalk on the left
    twig([[0, 128], [250, 128]], 4.4);
    for (let i = 0; i < 74; i++) {
      const f = i / 74, x = 8 + f * 240, L = 104 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + f * 0.8)), 0.7);
      for (const q of [1, -1]) leaf(x, 128, L * rnd(0.86, 1.04), 4.3, q * (1.16 - 0.62 * f) + rnd(-0.05, 0.05), 108 + 46 * f + rnd(-26, 26), 128 + rnd(-18, 18), 0.5);
    }
  });
  cell(LEAF.STRAP, () => { // long leaves rising from the bottom centre
    for (let i = 0; i < 40; i++) {
      const s = rnd(-1, 1), a = -Math.PI / 2 + s * 1.05, L = rnd(130, 232) * (1 - 0.26 * Math.abs(s)), w = rnd(6, 11), lum = 66 + 110 * (i / 40) + rnd(-16, 16), hue = 128 + rnd(-30, 30);
      const x0 = 128 + s * 16, y0 = 254, x1 = x0 + Math.cos(a) * L * 0.6, y1 = y0 + Math.sin(a) * L * 0.72, x2 = x0 + Math.cos(a) * L * 1.05, y2 = y0 + Math.sin(a) * L + 30 * Math.abs(s);
      const nx = Math.sin(a) * w * 0.5, ny = -Math.cos(a) * w * 0.5;
      for (const q of [1, -1]) { g.fillStyle = col(lum * (q > 0 ? 1.1 : 0.82), hue); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x1 + nx * q * 2, y1 + ny * q * 2, x2, y2); g.quadraticCurveTo(x1, y1, x0, y0); g.fill(); }
    }
  });
  cell(LEAF.BUSH, () => { // dense bush, wider at the bottom, ragged on top
    for (let i = 0; i < 420; i++) {
      const t = i / 420, a = rnd(-Math.PI, 0), r = Math.sqrt(R()), x = 128 + Math.cos(a) * r * 116, y = 246 + Math.sin(a) * r * 196 * (0.8 + 0.2 * Math.sin(x * 0.09));
      leaf(x, y, rnd(17, 29), rnd(5, 8.5), rnd(-2.8, -0.3), 46 + 140 * t * (0.6 + 0.4 * (246 - y) / 190) + rnd(-20, 20), 128 + rnd(-36, 36));
    }
  });
  cell(LEAF.HANG, () => { // strands hanging from the top edge
    for (let s = 0; s < 26; s++) {
      let x = rnd(10, 246), y = 0; const L = rnd(80, 246), lum = 74 + 96 * (s / 26), hue = 128 + rnd(-30, 30);
      for (let d = 0; d < L; d += 8.5) { x += rnd(-2.4, 2.4); y = d; for (const q of [1, -1]) leaf(x, y, rnd(13, 21) * (1 - 0.4 * d / L), rnd(4.5, 7), Math.PI / 2 + q * rnd(0.5, 1.2), lum + rnd(-22, 22), hue); }
    }
    for (let i = 0; i < 90; i++) leaf(rnd(4, 252), rnd(0, 34), rnd(16, 26), rnd(5, 8), rnd(-3, 3), rnd(70, 170), 128 + rnd(-30, 30));
  });
  return { data: g.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height };
}

export function leafAtlas(size = 512) {
  if (atlas) return atlas;
  const { data, w, h } = paint(size);
  // flip rows so that v grows upwards, and turn the mask into an alpha that keeps its coverage in every mip level
  const base = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) base.set(data.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  for (let i = 0; i < base.length; i += 4) base[i + 3] = base[i + 2];
  const mips = [{ data: base, width: w, height: h }];
  const want = (() => { let n = 0; for (let i = 3; i < base.length; i += 4) if (base[i] > 127) n++; return n / (w * h); })();
  let prev = mips[0], raw = base;
  while (prev.width > 1 || prev.height > 1) {
    const pw = prev.width, W = Math.max(1, pw >> 1), H = Math.max(1, prev.height >> 1), out = new Uint8Array(W * H * 4), dx = pw > 1 ? 4 : 0, dy = prev.height > 1 ? pw * 4 : 0;
    for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let i = ((dy ? y * 2 : y) * pw + (dx ? x * 2 : x)) * 4;
      for (let c = 0; c < 4; c++, i++, o++) out[o] = (raw[i] + raw[i + dx] + raw[i + dy] + raw[i + dx + dy] + 2) >> 2;
    }
    raw = out;
    const lvl = out.slice();
    const hist = new Uint32Array(256);
    for (let i = 3; i < out.length; i += 4) hist[out[i]]++;
    let cut = 255, n = 0; // the mask value above which the wanted share of texels lies
    while (cut > 1 && n < want * W * H) n += hist[cut--];
    const gain = Math.min(6, 127.5 / Math.max(1, cut));
    for (let i = 3; i < lvl.length; i += 4) lvl[i] = Math.min(255, out[i] * gain);
    prev = { data: lvl, width: W, height: H };
    mips.push(prev);
  }
  const t = new THREE.DataTexture(base, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.mipmaps = mips; t.generateMipmaps = false;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  atlas = t;
  return t;
}

const LEAF_RE = /* glsl */`
void RE_Direct_Leaf( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  float nl = dot(geometryNormal, directLight.direction);
  float wrap = vLeaf.y > 0.5 ? saturate(nl) : saturate((nl + 0.34) / 1.34);
  // light that shines through the leaves, strongest when looking towards the sun
  float thr = vLeaf.y > 0.5 ? 0.0 : 0.14 * saturate(0.4 - nl) + 0.32 * pow(saturate(-dot(geometryViewDir, directLight.direction)), 3.0);
  vec3 through = material.diffuseContribution * vec3(1.07, 1.12, 0.65);
  reflectedLight.directDiffuse += directLight.color * RECIPROCAL_PI * (material.diffuseContribution * wrap + through * thr) * mix(0.6, 0.74, vLeaf.x) * mix(vec3(0.95, 1.12, 0.6), vec3(1.0), sunLeft); // what has come through leaves is greener
  reflectedLight.directSpecular += directLight.color * saturate(nl) * BRDF_GGX(directLight.direction, geometryViewDir, geometryNormal, material) * 0.55 * vLeaf.x;
}
#undef RE_Direct
#define RE_Direct RE_Direct_Leaf
`;
// Trees are stretched to their measured height and width. Leaves and trunks are not: every corner knows its way from the middle of its card (aOff, tree.js).
const KEEP = /* glsl */`
  #ifdef USE_INSTANCING
  {
    vec2 lS = vec2(length(instanceMatrix[0].xyz), instanceMatrix[1].y);
    transformed += aOff.xyz * 2.56 * (pow(lS.x * lS.x * lS.y, 0.33333) / lS.xyx - 1.0);
  }
  #endif
`;
/**
 * Which pixels belong to a leaf. From afar a texel holds many leaves and the gaps between them. A single frame cuts it at a value that keeps
 * the covered share (alpha of the atlas), which turns twigs into blots; as soon as frames are averaged, every one of them cuts at another
 * value, so that a pixel gets just as much leaf as there is in it (its blue channel): hashed alpha testing, C. Wyman and M. McGuire, 2017,
 * with the noise of J. Jimenez, 2014.
 */
const CUT = /* glsl */`
bool gap(vec4 t, float seen) { return uGrain.y > 0.5 ? t.b * seen < 0.02 + 0.96 * fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uGrain.x, vec2(0.06711056, 0.00583715)))) : t.a * seen < 0.5; }
`;
// A card of leaves that turns its edge to an eye close by shows them drawn out into a sheaf of lines. It fades instead; its neighbours stand at other angles.
const SEEN = /* glsl */`
  float lSeen = 1.0;
  if (vLeaf.y < 0.5 && vViewPosition.z < 90.0) lSeen = max(smoothstep(0.18, 0.50, abs(dot(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), normalize(vViewPosition)))), smoothstep(50.0, 90.0, vViewPosition.z));
`;

export function foliageMaterial() {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.62, metalness: 0 });
  const uLeaf = { value: leafAtlas() };
  campusLit(m, {
    key: 'foliage', visOffset: 1.2, thin: true, sink: 'vLeaf.w',
    patch(shader) {
      Object.assign(shader.uniforms, { uLeaf, uNoise: SHARED.uNoise, uGrain: SHARED.uGrain });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aLeaf;\nattribute vec4 aOff;\nvarying vec2 vLuv;\nvarying vec4 vLeaf;\nvarying vec3 vTint;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>${KEEP}`)
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n  vLuv = uv; vLeaf = aLeaf; vTint = vec3(1.0);\n  #ifdef USE_INSTANCING_COLOR\n    vTint = instanceColor.rgb;\n  #endif');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D uLeaf;\nuniform sampler2D uNoise;\nuniform vec2 uGrain;\nvarying vec2 vLuv;\nvarying vec4 vLeaf;\nvarying vec3 vTint;${CUT}`)
        .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${LEAF_RE}`)
        .replace('#include <color_fragment>', /* glsl */`
  vec4 lT = texture2D(uLeaf, vLuv);
${SEEN}  if (vLeaf.y < 0.5 && gap(lT, lSeen)) discard;
  {
    vec4 bn = texture2D(uNoise, vLuv * vec2(1.7, 0.33));
    vec3 bark = mix(vec3(0.115, 0.098, 0.082), vec3(0.30, 0.275, 0.24), bn.x * 0.7 + bn.z * 0.4) * (0.7 + vLeaf.z * 0.7);
    float l = lT.r, h = lT.g * 2.0 - 1.0 + (vLeaf.z - 0.5) * 0.5;
    vec3 leaf = vTint * (0.34 + 1.42 * l) * mix(vec3(1.0), h > 0.0 ? vec3(1.32, 1.10, 0.72) : vec3(0.78, 0.96, 1.12), min(abs(h) * 1.3, 1.0));
    leaf *= vec3(0.98, 0.91, 1.08); leaf.r = max(leaf.r, mix(leaf.r, leaf.g, 0.85 * smoothstep(0.35, 0.75, uSunLit.g / max(uSunLit.r, 1e-4)))); // as in the photographs: rather olive than green
    diffuseColor.rgb = vLeaf.y > 0.5 ? bark : leaf * (0.86 + 0.28 * vLeaf.z);
  }`)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal); // crown normals: the same on both sides of a card')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= mix(0.45, 1.02, vLeaf.x); reflectedLight.indirectSpecular *= vLeaf.x * 0.5; // the deeper in the crown, the more of the sky its other leaves hide');
    },
  });
  return m;
}

/** Depth material for the shadow maps with the leaf outline cut out. */
export function foliageDepthMaterial() {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  const uLeaf = { value: leafAtlas() };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uLeaf = uLeaf; shader.uniforms.uGrain = SHARED.uGrain;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aLeaf;\nattribute vec4 aOff;\nvarying vec2 vLuv;\nvarying float vBark;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n  vLuv = uv; vBark = aLeaf.y;${KEEP}`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uLeaf;\nuniform vec2 uGrain;\nvarying vec2 vLuv;\nvarying float vBark;${CUT}`)
      .replace('#include <map_fragment>', 'if (vBark < 0.5 && gap(texture2D(uLeaf, vLuv), 1.0)) discard;');
  };
  m.customProgramCacheKey = () => 'foliage-depth';
  return m;
}
