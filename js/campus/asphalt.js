// Tone of the carriageways: as measured in the capture (data/road-tones.js), smooth between the cells of the net. Old and new
// surfaces, patches and the dust round the building sites show; beyond the net the asphalt has its common tone.
import { LAYER } from '../materials/surfaces.js';
import { encodeColor } from '../build/mesher.js';
import * as THREE from 'three';
import { ROAD_TONES } from '../data/road-tones.js';

const CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
let net = null;
function read() {
  const { x0, y0, step, grey: [from, by], warm, rows } = ROAD_TONES, lines = rows.split('|').map((r) => r.match(/\.\d+\.|[^.]/g) || []), len = (t) => (t.length > 1 ? +t.slice(1, -1) : 1);
  const nx = Math.max(...lines.map((l) => l.reduce((n, t) => n + len(t), 0))), ny = lines.length, cell = new Int8Array(nx * ny).fill(-1);
  lines.forEach((l, j) => { let i = 0; for (const t of l) { if (t.length === 1) cell[j * nx + i] = CODE.indexOf(t); i += len(t); } });
  const tones = Array.from({ length: 64 }, (_, c) => { const g = from + by * (c >> 2), w = warm[c & 3] / 2; return encodeColor(new THREE.Color().setRGB((g + w) / 255, g / 255, (g - w) / 255, THREE.SRGBColorSpace)); });
  return { x0, y0, step, nx, ny, cell, tones };
}

/** Colour function for Mesher.tiles(): the measured tone, or `tint` where nothing was measured. */
export function asphalt(tint) {
  const { x0, y0, step, nx, ny, cell, tones } = (net ??= read()), base = encodeColor(tint);
  return (x, y) => {
    const u = (x - x0) / step - 0.5, v = (y - y0) / step - 0.5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, out = [0, 0, 0, LAYER.ASPHALT]; let w = 0;
    for (let q = 0; q < 2; q++) for (let p = 0; p < 2; p++) {
      const a = i + p, b = j + q, c = a >= 0 && b >= 0 && a < nx && b < ny ? cell[b * nx + a] : -1; if (c < 0) continue;
      const e = (p ? f : 1 - f) * (q ? g : 1 - g), t = tones[c]; w += e; for (let k = 0; k < 3; k++) out[k] += t[k] * e;
    }
    for (let k = 0; k < 3; k++) out[k] += base[k] * (1 - w);
    return out;
  };
}
