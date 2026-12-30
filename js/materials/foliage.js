// Leaves: the drawn leaf atlas and the material shared by trees, palms, bushes and planters.
//
// The atlas is painted on a canvas at start-up: R brightness, G hue (yellow ↔ blue-green), B share of leaves. Its mip levels are
// computed here; alpha holds the mask stretched so that cutting it at one half covers the same share of a card on every level.
import * as THREE from 'three';
import { SHARED, campusLit } from '../render/chunks.js';

// BROAD, SMALL: a clump seen from outside the crown · TWIG, SPRAY: a twig growing up from the middle of the lower edge, with broad and with fine leaves
// TRAIL: single shoots hanging from the upper edge · BRACT: papery bracts of bougainvillea in threes · CLIP: the close surface of a clipped hedge · STRIPED: arching blades of ginger · PLUME: tall grass with feathery ears
export const LEAF = { BROAD: 0, SMALL: 1, SPRAY: 2, TWIG: 3, FROND: 4, STRAP: 5, BUSH: 6, HANG: 7, TRAIL: 8, BRACT: 9, CLIP: 10, STRIPED: 11, PLUME: 12 };
const COLS = 4, ROWS = 4;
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
  cell(LEAF.FROND, () => { // palm frond, stalk on the left: narrow leaflets with light between them, short and leaning forwards at its pointed end. It is drawn four times as wide as it will be
    for (let i = 0; i < 54; i++) for (const q of [1, -1]) {
      const f = (i + (q > 0 ? 0.25 : 0.75)) / 54, x = 14 + f * 214, L = 122 * Math.min(1, 0.5 + 2.4 * f) * (1 - 0.72 * f ** 2.6);
      leaf(x, 128, L * rnd(0.88, 1.04), 2.9, q * (1.45 - 0.62 * f * f) + rnd(-0.05, 0.05), 104 + 40 * f + rnd(-34, 34), 128 + rnd(-26, 26), 0.5);
    }
    g.fillStyle = col(158, 178); g.beginPath(); g.moveTo(0, 118.5); g.lineTo(90, 121.5); g.lineTo(240, 126.6); g.lineTo(240, 129.4); g.lineTo(90, 134.5); g.lineTo(0, 137.5); g.fill(); // the rib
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
  cell(LEAF.TRAIL, () => { // a few shoots of very different length, the leaves far apart; some of them fork
    const shoot = (x, y, L, a) => {
      const line = [[x, y]], lum = rnd(84, 168), hue = 128 + rnd(-30, 30); let q = R() < 0.5 ? 1 : -1;
      for (let d = 0; d < L; d += 7.5, q = -q) {
        x += Math.sin(a) * 7.5; y += Math.cos(a) * 7.5; a = a * 0.93 + rnd(-0.14, 0.14); line.push([x, y]);
        leaf(x, y, rnd(10, 15.5), rnd(4.6, 6.6), Math.PI / 2 - a + q * rnd(0.5, 1.35), lum + rnd(-26, 26), hue);
        if (R() < 0.35) leaf(x, y, rnd(8, 12), rnd(3.8, 5.4), Math.PI / 2 - a - q * rnd(0.4, 1.5), lum + rnd(-26, 26), hue);
        if (L > 90 && R() < 0.045) shoot(x, y, (L - d) * rnd(0.3, 0.6), a + q * rnd(0.5, 0.9));
      }
      twig(line, 1.6);
    };
    for (const [x, L] of [[26, 96], [58, 150], [84, 74], [112, 214], [132, 168], [150, 232], [178, 120], [206, 172], [232, 66]]) shoot(x + rnd(-7, 7), 0, L * rnd(0.82, 1.08), rnd(-0.25, 0.25));
    for (let i = 0; i < 60; i++) { const x = rnd(8, 248); leaf(x, rnd(0, 26), rnd(11, 17), rnd(4.8, 6.8), rnd(-3, 3), rnd(80, 175), 128 + rnd(-30, 30)); }
  });
  cell(LEAF.BRACT, () => { // small sprays of thin bracts in threes, far apart from each other
    for (const [cx, cy, m] of [[46, 52, 7], [122, 30, 3], [204, 66, 9], [92, 112, 2], [164, 128, 6], [36, 172, 4], [112, 208, 9], [214, 196, 4], [232, 134, 2], [70, 226, 3]]) for (let i = 0; i < m; i++) {
      const a = rnd(0, 6.283), r = Math.sqrt(R()) * 5.4 * Math.sqrt(m), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, s = rnd(0, 6.283), l = 74 + 116 * ((i + 1) / m);
      for (let q = 0; q < 3; q++) leaf(x, y, rnd(6.4, 9), rnd(4.4, 6), s + q * 2.094 + rnd(-0.25, 0.25), l + rnd(-30, 30), 128 + rnd(-24, 24), 0.5);
    }
  });
  cell(LEAF.CLIP, () => { // small leaves in rosettes, all of one height
    for (let i = 0; i < 330; i++) {
      const a = rnd(0, 6.283), r = Math.sqrt(R()) * 118, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, s = rnd(0, 6.283), l = 48 + 128 * (i / 330), n = 4 + Math.floor(R() * 3);
      for (let q = 0; q < n; q++) leaf(x, y, rnd(8.5, 13), rnd(3.8, 5.4), s + (q / n) * 6.283 + rnd(-0.3, 0.3), l + rnd(-20, 20), 128 + rnd(-30, 30), 0.68);
    }
  });
  cell(LEAF.STRIPED, () => { // broad pointed blades that arch away from the bottom centre, green with yellow stripes
    for (let i = 0; i < 30; i++) {
      const s = rnd(-1, 1), a = s * 1.2, L = rnd(120, 236) * (1 - 0.2 * Math.abs(s)), W = rnd(9, 14), lum = 74 + 92 * (i / 30) + rnd(-14, 14), x0 = 128 + s * 14, x1 = x0 + Math.sin(a) * L * 0.42, y1 = 254 - Math.cos(a) * L * 0.8, x2 = x0 + Math.sin(a) * L, y2 = 254 - Math.cos(a) * L + 34 * Math.abs(s);
      const on = (t, q) => { const u = 1 - t, w = W * q * Math.sin(Math.PI * Math.max(0, (t - 0.18) / 0.82) ** 0.8) + (t < 0.3 ? 1.6 * q : 0), dx = 2 * u * (x1 - x0) + 2 * t * (x2 - x1), dy = 2 * u * (y1 - 254) + 2 * t * (y2 - y1), l = Math.hypot(dx, dy) || 1; return [u * u * x0 + 2 * u * t * x1 + t * t * x2 - (dy / l) * w, u * u * 254 + 2 * u * t * y1 + t * t * y2 + (dx / l) * w]; };
      const line = (q) => { for (let t = 0; t <= 1.001; t += 0.1) g.lineTo(...on(t, q)); };
      for (const q of [1, -1]) { g.fillStyle = col(lum * (q > 0 ? 0.86 : 0.7), 96); g.beginPath(); line(q); g.lineTo(...on(0, 0)); line(0); g.fill(); }
      for (const q of [-0.86, -0.56, -0.24, 0.1, 0.42, 0.74]) { g.strokeStyle = col(lum * rnd(1.2, 1.5), 236); g.lineWidth = rnd(1.5, 3); g.beginPath(); for (let t = 0.24; t <= 0.96; t += 0.08) g.lineTo(...on(t, q)); g.stroke(); }
    }
  });
  cell(LEAF.PLUME, () => { // a stand of tall grass as wide as the card, which is twice as wide as high: thin blades, stalks between them that carry pale ears
    g.scale(0.5, 1);
    const blade = (x, a, L, w, lum, hue) => { const nx = Math.sin(a), ny = -Math.cos(a), cx = x + nx * L * 0.35, cy = 254 + ny * L * 0.62, tx = x + nx * L * 1.25, ty = 254 + ny * L; g.fillStyle = col(lum, hue); g.beginPath(); g.moveTo(x - w / 2, 255); g.quadraticCurveTo(cx - w / 2, cy, tx, ty); g.quadraticCurveTo(cx + w / 2, cy, x + w / 2, 255); g.fill(); return [tx, ty, Math.atan2(ty - cy, tx - cx)]; };
    for (let i = 0; i < 430; i++) {
      const s = rnd(-1, 1), t = i / 430, x = 256 + s * 232, top = 1 - 0.38 * s * s; // sparser and lower towards both sides
      if (R() < 0.45 * s * s) continue;
      blade(x, s * 0.1 + rnd(-0.3, 0.3), rnd(96, 186) * top, rnd(2.6, 4.6), 58 + 86 * t + rnd(-22, 22), 128 + rnd(-30, 34));
      if (i % 9 !== 8) continue;
      const [ex, ey, d] = blade(x, s * 0.1 + rnd(-0.2, 0.2), rnd(170, 236) * top, 2.2, 112, 150), E = rnd(26, 42), hue = rnd(136, 166), lum = rnd(150, 196); // an ear: short hairs all round its axis
      for (let q = 0; q < 34; q++) { const f = R(), o = Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * f)) * 2.2, side = R() < 0.5 ? 1 : -1, u = d + side * rnd(0.1, 0.4), hx = ex - Math.cos(d) * E * (1 - f) - Math.sin(d) * side * o * R(), hy = ey - Math.sin(d) * E * (1 - f) + Math.cos(d) * side * o * R(); g.strokeStyle = col(lum + rnd(-30, 26), hue); g.lineWidth = 1.4; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(u) * 6, hy + Math.sin(u) * 6); g.stroke(); }
    }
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
  reflectedLight.directSpecular += directLight.color * saturate(nl) * BRDF_GGX(directLight.direction, geometryViewDir, geometryNormal, material) * vLeaf.x * (vLeaf.y > 0.5 ? 1.0 : mix(1.0, 0.3, smoothstep(0.5, 0.9, material.roughness))); // the leaves of a far crown lie every way, few of them glance
}
#undef RE_Direct
#define RE_Direct RE_Direct_Leaf
`;
/**
 * All plants of the campus stand in one table, written once: where, how they are turned and stretched, in which tone. What is drawn is told by numbers
 * alone, so that it costs next to nothing to say it anew when the view turns. aPlant: number of the plant; radius over distance below which plants of its
 * kind give way one after another (Stand.fill), those that stay growing by as much as is missing.
 */
export const PLANTS = { value: null };
const ROW = 256; // plants in a row of the table
export const FEWEST = 0.4; // share of the bushes that is always left
export class PlantTable {
  constructor() { this.v = []; this.n = 0; }
  /** @param l plants { m: matrix, turned about the upright only, tint, b: bounding sphere } @returns the number of the first */
  add(l) {
    const from = this.n, tone = (x) => Math.round(Math.min(1, Math.max(0, x)) * 4095);
    for (const { m: { elements: e }, tint, b } of l) this.v.push(e[12], e[13], e[14], e[5], e[0], e[8], tone(tint.r) * 4096 + tone(tint.g), Math.round(Math.min(40, b[3]) * 100) * 4096 + tone(tint.b));
    this.n += l.length; return from;
  }
  close() {
    const h = Math.max(1, Math.ceil(this.n / ROW)), d = new Float32Array(ROW * 2 * h * 4); d.set(this.v); this.v = null;
    const t = (PLANTS.value = new THREE.DataTexture(d, ROW * 2, h, THREE.RGBAFormat, THREE.FloatType)); t.needsUpdate = true; return t;
  }
}
const PLANT = /* glsl */`
#ifdef USE_INSTANCING
uniform highp sampler2D uPlants;
attribute vec2 aPlant;
mat4 plantAt;
vec3 plantTint;
#define instanceMatrix plantAt
void findPlant() {
  int k = int(aPlant.x + 0.5); ivec2 p = ivec2((k % ${ROW}) * 2, k / ${ROW});
  vec4 a = texelFetch(uPlants, p, 0), b = texelFetch(uPlants, p + ivec2(1, 0), 0);
  vec3 s = vec3(b.xy, a.w);
  #ifdef CAMPUS_LIT
  if (aPlant.y > 0.0) s /= sqrt(clamp(floor(b.w / 4096.0) * 0.01 / (aPlant.y * distance(cameraPosition, a.xyz)), ${FEWEST}, 1.0));
  #endif
  plantAt = mat4(vec4(s.x, 0.0, -s.y, 0.0), vec4(0.0, s.z, 0.0, 0.0), vec4(s.y, 0.0, s.x, 0.0), vec4(a.xyz, 1.0));
  plantTint = vec3(floor(b.z / 4096.0), mod(b.z, 4096.0), mod(b.w, 4096.0)) / 4095.0;
}
#endif
`;
const FIND = '#ifdef USE_INSTANCING\n  findPlant();\n  #endif\n  #include <uv_vertex>';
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
float grain() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uGrain.x, vec2(0.06711056, 0.00583715)))); }
bool gap(vec4 t, float seen) { return uGrain.y > 0.5 ? t.b * seen < 0.02 + 0.96 * grain() : t.a * seen < 0.5; }
`;
/**
 * A plant passes from one level of detail to the next over a stretch of the way: there both are drawn, one in the pixels that the other leaves free.
 * Swapped in one go, the crowns twitch one after the other before a walker's eyes. The fourth number of aOff tells which level this is: 1 to 4 those
 * of a tree, 5 to 7 those of a bush, 0: there is only one (Stand in campus/trees.js). `uSteps`: how far from the eye one gives way to the next.
 */
export const BAND = 0.12; // half the stretch, as a share of that distance
const PASS = /* glsl */`
  vPass = vec2(2.0, -1.0);
  #ifdef USE_INSTANCING
  int pK = int(aOff.w * 127.0 + 0.5);
  if (pK > 0) {
    vec3 pS = uSteps[pK > 4 ? 1 : 0]; int pL = pK > 4 ? pK - 5 : pK - 1; float pD = distance(cameraPosition, instanceMatrix[3].xyz);
    if (pL > 0) vPass.x = (pD / pS[pL - 1] - ${(1 - BAND).toFixed(3)}) / ${(2 * BAND).toFixed(3)};
    if (pL < 3) vPass.y = (pD / pS[pL] - ${(1 - BAND).toFixed(3)}) / ${(2 * BAND).toFixed(3)};
    if (vPass.x <= 0.0 || vPass.y >= 1.0) transformed = vec3(0.0); // nothing of it is to be seen
  }
  #endif
`;
// A card of leaves that turns its edge to an eye close by shows them drawn out into a sheaf of lines. It fades instead; its neighbours stand at other angles.
const SEEN = /* glsl */`
  float lSeen = 1.0;
  if (vLeaf.y < 0.5 && vViewPosition.z < 90.0) lSeen = max(smoothstep(vLeaf.y > 0.1 ? 0.03 : 0.18, vLeaf.y > 0.1 ? 0.15 : 0.50, abs(dot(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), normalize(vViewPosition)))), smoothstep(50.0, 90.0, vViewPosition.z));
`;

// The corners of a card carry the normals of the crown, the same on both sides, so that it is lit as a whole. Up close every leaf has a way of its own to
// face the sun. Brightness and hue of the drawn leaves were cast by lot, so they serve as the two angles; from afar the atlas averages them out by itself.
const LEAF_TURN = 0.8;
const TURN = /* glsl */`
  normal = normalize(vNormal);
  if (vLeaf.y > 0.1 && vLeaf.y < 0.5 && dot(normal, vViewPosition) < 0.0) normal = -normal; // leaflets of palms are stiff: an upper side and a lower one
  if (vLeaf.y > 0.5) { // relief from the slope of the height across the picture, after M. Mikkelsen, 2010
    vec3 bX = dFdx(-vViewPosition), bY = dFdy(-vViewPosition), r1 = cross(bY, normal), r2 = cross(normal, bX);
    float d = dot(bX, r1);
    normal = normalize(abs(d) * normal - sign(d) * (vLeaf.y < 0.9 && vLeaf.y > 0.7 ? 0.03 : 0.006) * smoothstep(0.012, 0.004, fwidth(vLuv.x)) * (dFdx(lBark) * r1 + dFdy(lBark) * r2)); // none where a pixel holds several cracks
  } else {
    vec3 lA = normalize(cross(normal, vec3(0.31, 0.87, 0.38))), lB = cross(normal, lA);
    float lQ = vLeaf.z * 57.0; vec2 lW = mat2(cos(lQ), sin(lQ), -sin(lQ), cos(lQ)) * vec2(lT.g * 255.0 - 128.0, (lT.r * 255.0 - 118.0) * 0.55) / 34.0;
    normal = normalize(normal + (lA * lW.x + lB * lW.y) * ${LEAF_TURN.toFixed(2)});
    roughnessFactor = mix(0.5, 0.9, smoothstep(2.0, 9.0, length(fwidth(vLuv) * vec2(textureSize(uLeaf, 0))))); // many leaves in a pixel, each with its own way: no sheen of the whole
  }
`;

export function foliageMaterial() {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5, metalness: 0 });
  const uLeaf = { value: leafAtlas() }, uSteps = { value: (m.userData.steps = [new THREE.Vector3(1e9, 1e9, 1e9), new THREE.Vector3(1e9, 1e9, 1e9)]) };
  campusLit(m, {
    key: 'foliage', visOffset: 1.2, thin: true, sink: 'vLeaf.w',
    patch(shader) {
      Object.assign(shader.uniforms, { uLeaf, uSteps, uPlants: PLANTS, uNoise: SHARED.uNoise, uGrain: SHARED.uGrain });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aLeaf;\nattribute vec4 aOff;\nuniform vec3 uSteps[2];\nflat varying vec2 vPass;\nvarying vec2 vLuv;\nvarying vec4 vLeaf;\nvarying vec3 vTint;' + PLANT)
        .replace('#include <begin_vertex>', `#include <begin_vertex>${KEEP}${PASS}`)
        .replace('#include <uv_vertex>', `${FIND}\n  vLuv = uv; vLeaf = aLeaf; vTint = vec3(1.0);\n  #ifdef USE_INSTANCING\n    vTint = plantTint;\n  #endif`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D uLeaf;\nuniform sampler2D uNoise;\nuniform vec2 uGrain;\nflat varying vec2 vPass;\nvarying vec2 vLuv;\nvarying vec4 vLeaf;\nvarying vec3 vTint;${CUT}`)
        .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${LEAF_RE}`)
        .replace('#include <color_fragment>', /* glsl */`
  float lQ0 = grain(); if (lQ0 >= vPass.x || lQ0 < vPass.y) discard;
  if (vLeaf.y < 0.5 && lQ0 > smoothstep(0.3, 1.2, length(vViewPosition))) discard; // leaves that brush past the eye give way
  vec4 lT = texture2D(uLeaf, vLuv);
${SEEN}  if (vLeaf.y < 0.5 && gap(lT, lSeen)) discard;
  float lBark = 0.0; // height of the bark
  {
    vec4 bn = texture2D(uNoise, vLuv * vec2(1.7, 0.33));
    if (vLeaf.y > 0.5) lBark = smoothstep(0.30, 0.62, 0.6 * texture2D(uNoise, vLuv * vec2(4.1, 0.31) + 0.37).y + 0.4 * texture2D(uNoise, vLuv * vec2(8.3, 2.3) + 0.11).x); // long cracks between scales
    vec3 bark = mix(vec3(0.115, 0.098, 0.082), vec3(0.30, 0.275, 0.24), bn.x * 0.7 + bn.z * 0.4) * (0.7 + vLeaf.z * 0.7);
    if (vLeaf.y > 0.7 && vLeaf.y < 0.9) { // stubs of old leaves, wound round the trunk in rhombi, each with its cut end on top
      vec2 st = vec2(vLuv.x * 13.75, vLuv.y * 15.0) + 0.3 * (texture2D(uNoise, vLuv * vec2(1.25, 0.6)).xy - 0.5) + 0.1 * (bn.xz - 0.5), q = vec2(st.x + st.y, st.x - st.y), c = fract(q); float up = 0.5 * (c.x + 1.0 - c.y);
      float fib = texture2D(uNoise, vLuv * vec2(15.0, 2.1)).x, cut = smoothstep(0.70, 0.78, up + 0.1 * (fib - 0.5)); // fibres, and the paler cut
      lBark = mix(0.6, smoothstep(0.0, 0.2, min(min(c.x, 1.0 - c.x), min(c.y, 1.0 - c.y))) * (0.3 + 0.7 * up) * (0.8 + 0.4 * fib), smoothstep(0.03, 0.012, fwidth(vLuv.x)));
      bark = mix(vec3(0.15, 0.122, 0.095), vec3(0.27, 0.235, 0.19), 0.25 + 0.5 * fib + 0.5 * (fract(sin(dot(floor(q), vec2(12.99, 78.23))) * 43758.5) - 0.5)) * (1.0 + 0.4 * cut);
    } else if (vLeaf.y > 0.5 && vLeaf.y < 0.7) { // rings where the leaves have dropped off
      float ring = abs(fract(vLuv.y * 11.0 + 0.3 * bn.x) - 0.5); lBark = 0.7 + 0.3 * smoothstep(0.02, 0.09, ring); bark = vec3(0.265, 0.25, 0.22) * (0.75 + 0.5 * bn.x);
    }
    bark *= 0.62 + 0.5 * lBark;
    float l = lT.r, h = lT.g * 2.0 - 1.0 + (vLeaf.z - 0.5) * 0.5;
    vec3 leaf = vTint * (0.34 + 1.42 * l) * mix(vec3(1.0), h > 0.0 ? vec3(1.32, 1.10, 0.72) : vec3(0.78, 0.96, 1.12), min(abs(h) * 1.3, 1.0));
    leaf *= vec3(0.98, 0.91, 1.08); leaf.r = max(leaf.r, mix(leaf.r, leaf.g, 0.85 * smoothstep(0.35, 0.75, uSunLit.g / max(uSunLit.r, 1e-4)))); // as in the photographs: rather olive than green
    if (vLeaf.y > 0.02 && vLeaf.y < 0.1) { // plants one stands close to: single leaves in the sun beside dark gaps (video of the forecourt: 1 : 12 between the darkest fifth and the brightest)
      leaf = vLeaf.y < 0.04 ? vTint * mix(vec3(1.0), h > 0.0 ? vec3(1.22, 1.06, 0.80) : vec3(0.82, 0.97, 1.14), min(abs(h) * 1.3, 1.0))
        : mix(vec3(0.56, 0.125, 0.225), vec3(0.68, 0.130, 0.120), smoothstep(0.66, 0.70, vTint.r / vTint.g)); // bougainvillea in flower, magenta or red from plant to plant
      leaf *= (0.05 + 2.5 * l * l) * mix(0.3, 1.0, vLeaf.x);
    }
    diffuseColor.rgb = vLeaf.y > 0.5 ? bark : leaf * (0.86 + 0.28 * vLeaf.z);
  }`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>${TURN}`)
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
    shader.uniforms.uLeaf = uLeaf; shader.uniforms.uGrain = SHARED.uGrain; shader.uniforms.uPlants = PLANTS;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aLeaf;\nattribute vec4 aOff;\nvarying vec2 vLuv;\nvarying float vBark;' + PLANT).replace('#include <uv_vertex>', FIND)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n  vLuv = uv; vBark = aLeaf.y;${KEEP}`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uLeaf;\nuniform vec2 uGrain;\nvarying vec2 vLuv;\nvarying float vBark;${CUT}`)
      .replace('#include <map_fragment>', 'if (vBark < 0.5 && gap(texture2D(uLeaf, vLuv), 1.0)) discard;');
  };
  m.customProgramCacheKey = () => 'foliage-depth';
  return m;
}
