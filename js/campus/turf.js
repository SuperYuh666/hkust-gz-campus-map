// Measured tone of the grass (data/grass-map.js): a small texture that the surface material mixes into its grass
// layers, and a lookup for the plants that grow there.
import * as THREE from 'three';
import { GRASS_MAP as G } from '../data/grass-map.js';
import { SHARED } from '../render/chunks.js';

const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', LIGHT = 1.18; // brightness of the display against the capture
const [NX, NY] = G.size, W = NX + 2, H = NY + 2; // one empty cell all round
let px = null; // sRGB bytes, alpha = measured

function decode() {
  if (px) return px;
  const code = new Uint8Array(256), mean = new THREE.Color('#5c6240'), tones = G.tones.map((t) => { const c = new THREE.Color('#' + t).lerp(mean, 0.28).multiplyScalar(LIGHT).convertLinearToSRGB(); return [c.r, c.g, c.b].map((v) => Math.round(Math.min(1, v) * 255)); }); // drawn a little together: part of their spread is tufts and clumps, which the model has itself
  for (let i = 0; i < 64; i++) code[A64.charCodeAt(i)] = i;
  px = new Uint8Array(W * H * 4);
  const put = (i, j, k) => { if (k) px.set([...tones[k - 1], 255], ((j + 1) * W + i + 1) * 4); };
  G.rows.split('|').forEach((row, j) => {
    let i = 0;
    for (const m of row.matchAll(/\.(\d+)\.|./g)) {
      if (m[1]) { i += +m[1] * 2; continue; }
      const v = code[m[0].charCodeAt(0)]; put(i, j, v >> 3); put(i + 1, j, v & 7); i += 2;
    }
  });
  // empty cells beside measured ones take their colour, so that the filter does not darken the edges
  for (const src = px.slice(), k = [-4, 4, -W * 4, W * 4, -W * 4 - 4, -W * 4 + 4, W * 4 - 4, W * 4 + 4], q = { i: W * 4 + 4 }; q.i < px.length - W * 4 - 4; q.i += 4) {
    if (src[q.i + 3]) continue;
    let n = 0, r = 0, g = 0, b = 0;
    for (const d of k) if (src[q.i + d + 3]) { n++; r += src[q.i + d]; g += src[q.i + d + 1]; b += src[q.i + d + 2]; }
    if (n) { px[q.i] = r / n; px[q.i + 1] = g / n; px[q.i + 2] = b / n; }
  }
  return px;
}

/** Hand the map to the surface material. */
export function grassTexture() {
  const t = new THREE.DataTexture(decode(), W, H, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.colorSpace = THREE.SRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  SHARED.uTurf.value?.dispose();
  SHARED.uTurf.value = t;
  SHARED.uTurfRect.value.set(G.x0 - G.step, G.y0 - G.step, 1 / (W * G.step), 1 / (H * G.step));
}

const tone = new THREE.Color();
/** Measured colour at a place of the map, or null (the object is reused). */
export function grassTone(x, y) {
  const i = Math.floor((x - G.x0) / G.step), j = Math.floor((y - G.y0) / G.step);
  if (i < 0 || j < 0 || i >= NX || j >= NY) return null;
  const p = decode(), k = ((j + 1) * W + i + 1) * 4;
  return p[k + 3] ? tone.setRGB(p[k] / 255, p[k + 1] / 255, p[k + 2] / 255, THREE.SRGBColorSpace) : null;
}
