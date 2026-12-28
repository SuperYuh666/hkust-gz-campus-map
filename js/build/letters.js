// Lettering on buildings, roofs and sports grounds: every glyph is one quad (a few stacked ones for raised letters)
// cut out of a canvas atlas. Text only; no logo or emblem of the university is drawn.
import * as THREE from 'three';
import { campusLit, SHARED } from '../render/chunks.js';
import { encodeColor } from './mesher.js';
import { pathLength } from './shape.js';

const CELL = 128, FONT = { sans: '700 92px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC","Helvetica Neue",Arial,sans-serif', light: '500 92px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC","Helvetica Neue",Arial,sans-serif' };
let measure = null;
const widthOf = (ch, font) => { if (ch >= '\u2e80') return 1; measure ||= document.createElement('canvas').getContext('2d'); measure.font = FONT[font]; return Math.min(1.1, measure.measureText(ch).width / 92); };

export class Lettering {
  constructor(C) { this.C = C; this.glyphs = []; }

  /** Straight text. `p`: centre of the line [x, y, h]; r, u: directions of writing and of "up" as [x, y, h] unit vectors; size: height of a Chinese character in metres;
   * bars: distance from one to the next where the letters are cut as rows of upright slots. */
  line(text, { p, r, u, size, color = '#ffffff', depth = 0, glow = 0, key = '', font = 'sans', gap = 0.08, vertical = false, bars = 0 }) {
    const ch = [...text], w = ch.map((c) => (vertical ? 1 : widthOf(c, font)) + gap), L = w.reduce((a, b) => a + b, 0) - gap;
    let s = -L / 2;
    ch.forEach((c, i) => {
      const m = (s + (w[i] - gap) / 2) * size; s += w[i];
      if (c === ' ') return;
      const at = vertical ? p.map((v, k) => v - u[k] * m) : p.map((v, k) => v + r[k] * m);
      this.glyphs.push({ c, p: at, r, u, size, color, depth, glow, key, font, bars });
    });
    return this;
  }

  /** Text along a path of map points; `side` 1: letters stand to the left of the path (flat), 0: upright on a wall whose outside is to the right. */
  path(text, path, { h, size, start = null, flat = false, lift = 0, ...o }) {
    const ch = [...text], font = o.font || 'sans', gap = o.gap ?? 0.08, w = ch.map((c) => widthOf(c, font) + gap), L = (w.reduce((a, b) => a + b, 0) - gap) * size, total = pathLength(path);
    let s = start === null ? (total - L) / 2 : start;
    const at = (d) => { let k = 0; for (let i = 1; i < path.length; i++) { const l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); if (k + l >= d || i === path.length - 1) { const f = (d - k) / (l || 1), ux = (path[i][0] - path[i - 1][0]) / l, uy = (path[i][1] - path[i - 1][1]) / l; return [path[i - 1][0] + ux * f * l, path[i - 1][1] + uy * f * l, ux, uy]; } k += l; } return null; };
    ch.forEach((c, i) => {
      const [x, y, ux, uy] = at(s + ((w[i] - gap) * size) / 2); s += w[i] * size;
      if (c === ' ') return;
      const z = typeof h === 'function' ? h(x, y) : h;
      this.glyphs.push({ c, p: flat ? [x, y, z] : [x + uy * lift, y - ux * lift, z], r: [ux, uy, 0], u: flat ? [-uy, ux, 0] : [0, 0, 1], size, color: o.color || '#ffffff', depth: o.depth || 0, glow: o.glow || 0, key: o.key || '', font });
    });
    return this;
  }

  build() {
    const G = this.glyphs; if (!G.length) return null;
    const cells = new Map(); for (const g of G) { const k = `${g.font}|${g.c}`; if (!cells.has(k)) cells.set(k, cells.size); }
    const cols = 16, rows = Math.ceil(cells.size / cols), cv = document.createElement('canvas'); cv.width = cols * CELL; cv.height = Math.max(1, 2 ** Math.ceil(Math.log2(rows))) * CELL;
    const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const [k, i] of cells) { const [f, ch] = [k.slice(0, k.indexOf('|')), k.slice(k.indexOf('|') + 1)]; c.font = FONT[f]; c.fillText(ch, (i % cols) * CELL + CELL / 2, Math.floor(i / cols) * CELL + CELL / 2 + 5); }
    const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
    const layers = (g) => (g.depth > 0 ? Math.min(5, Math.max(2, Math.round(g.depth / 0.04))) : 1), n = G.reduce((a, g) => a + layers(g), 0);
    const pos = new Float32Array(n * 12), nor = new Int8Array(n * 16), uv = new Float32Array(n * 8), sf = new Uint8Array(n * 16), br = new Float32Array(n * 4), idx = new Uint32Array(n * 6);
    let q = 0;
    for (const g of G) {
      const i = cells.get(`${g.font}|${g.c}`), u0 = (i % cols) / cols, v1 = 1 - Math.floor(i / cols) / (cv.height / CELL), du = 1 / cols, dv = CELL / cv.height, [rx, ry, rz] = g.r, [ux, uy, uz] = g.u;
      const nl = Math.hypot(ux, uy, uz) || 1, nx = (ry * uz - rz * uy) / nl, ny = (rz * ux - rx * uz) / nl, nz = (rx * uy - ry * ux) / nl, e = (g.size * CELL) / 92 / 2, L = layers(g), col = encodeColor(g.color);
      for (let k = 0; k < L; k++, q++) {
        const d = L > 1 ? (g.depth * k) / (L - 1) : 0, dim = L > 1 && k < L - 1 ? 0.78 : 1;
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], j) => {
          const v = q * 4 + j, x = g.p[0] + (rx * a + ux * b) * e + nx * d, y = g.p[1] + (ry * a + uy * b) * e + ny * d, z = g.p[2] + (rz * a + uz * b) * e + nz * d;
          pos.set([x, z, -y], v * 3); nor.set([nx * 127, nz * 127, -ny * 127, 0], v * 4); uv.set([u0 + ((a + 1) / 2) * du, v1 - dv + ((b + 1) / 2) * dv], v * 2); sf.set([col[0] * dim, col[1] * dim, col[2] * dim, g.glow * 255], v * 4); br[v] = g.bars ? ((1 + 0.5 * (a + 1)) * 2 * e) / g.bars : 0;
        });
        idx.set([0, 1, 2, 0, 2, 3].map((t) => q * 4 + t), q * 6);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('aSurf', new THREE.BufferAttribute(sf, 4, true)); geo.setAttribute('aBars', new THREE.BufferAttribute(br, 1)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    campusLit(m, { key: 'letters', patch(sh) {
      Object.assign(sh.uniforms, { uGlyph: { value: tex }, uNight: SHARED.uNight });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSurf;\nattribute float aBars;\nvarying vec2 vGuv;\nvarying float vBars;\nvarying vec4 vTint;').replace('#include <uv_vertex>', '#include <uv_vertex>\n  vGuv = uv; vBars = aBars; vTint = vec4(aSurf.rgb * aSurf.rgb, aSurf.a);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uGlyph;\nuniform float uNight;\nvarying vec2 vGuv;\nvarying float vBars;\nvarying vec4 vTint;')
        .replace('#include <color_fragment>', 'float bW = fwidth(vBars); if (texture2D(uGlyph, vGuv).r < 0.5 || (vBars > 0.0 && bW < 0.6 && fract(vBars) > 0.5)) discard;\n  diffuseColor = vec4(vBars > 0.0 && bW >= 0.6 ? 0.5 * vTint.rgb + 0.22 : vTint.rgb, 1.0); // slots too fine for the picture: half slot, half sheet')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vTint.rgb * vTint.a * uNight * 4.0;');
    } });
    const mesh = new THREE.Mesh(geo, m); mesh.name = 'lettering'; mesh.receiveShadow = true; mesh.castShadow = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = 1;
    this.C.groups.details.add(mesh);
    return mesh;
  }
}
