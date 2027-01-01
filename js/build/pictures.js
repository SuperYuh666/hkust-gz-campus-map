// Pictures drawn for the screens, nets and posters indoors. The screens of the High Bay show a collage of cut paper and engravings of tools
// and wheels; these are pictures of the same kind and colours, not copies of it, and they carry no words.
import * as THREE from 'three';
import { rng } from '../geo-utils.js';

export function canvasTexture(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const TAU = Math.PI * 2;
const BLUE = '#2e6bd8', SKY = '#7db4ee', AMBER = '#f7b733', LILAC = '#cdb9ea', CREAM = '#f3eee4', CORAL = '#ef7f4d', INK = '#1d2126';

/** Outline of a scrap of paper: straight cuts, torn a little. */
function scrap(g, x, y, w, h, r, torn = 0.03) {
  const p = [], n = 5 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) { const a = ((i + 0.35 * (r() - 0.5)) / n) * TAU + 0.4; p.push([x + Math.cos(a) * w * (0.5 + 0.16 * r()), y + Math.sin(a) * h * (0.5 + 0.16 * r())]); }
  g.beginPath();
  p.forEach((a, i) => { const b = p[(i + 1) % n], m = 9; for (let k = 0; k < m; k++) { const t = k / m, e = k ? (r() - 0.5) * torn * Math.min(w, h) : 0, q = [a[0] + (b[0] - a[0]) * t + e, a[1] + (b[1] - a[1]) * t - e]; if (i || k) g.lineTo(...q); else g.moveTo(...q); } });
  g.closePath();
}

/** The things on the collage, each in a circle of radius 1 round the origin; `g` is scaled already, lines are given in the same unit. */
const THINGS = {
  gear(g, r) {
    const n = 9 + Math.floor(r() * 6); g.beginPath();
    for (let i = 0; i < n; i++) for (const [a, q] of [[0.05, 0.78], [0.2, 0.98], [0.5, 0.98], [0.65, 0.78]]) g.lineTo(Math.cos(((i + a) / n) * TAU) * q, Math.sin(((i + a) / n) * TAU) * q);
    g.closePath(); g.moveTo(0.28, 0); g.arc(0, 0, 0.28, 0, TAU, true); steel(g); g.fill('evenodd'); g.stroke(); g.beginPath(); g.arc(0, 0, 0.62, 0, TAU); g.moveTo(0.42, 0); g.arc(0, 0, 0.42, 0, TAU); g.stroke();
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.beginPath(); g.arc(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.06, 0, TAU); g.fillStyle = INK; g.fill(); }
  },
  wheel(g) {
    g.fillStyle = '#e8e6e0'; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.lineWidth = 0.12; g.beginPath(); g.arc(0, 0, 0.93, 0, TAU); g.stroke(); g.lineWidth = 0.018; for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; g.beginPath(); g.moveTo(Math.cos(a + 0.5) * 0.12, Math.sin(a + 0.5) * 0.12); g.lineTo(Math.cos(a) * 0.86, Math.sin(a) * 0.86); g.stroke(); }
    g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 0.13, 0, TAU); g.fill();
  },
  bulb(g) {
    g.fillStyle = '#fff6cf'; g.beginPath(); g.arc(0, -0.25, 0.62, 0.75 * Math.PI, 0.25 * Math.PI); g.lineTo(0.28, 0.42); g.lineTo(-0.28, 0.42); g.closePath(); g.fill(); g.stroke();
    steel(g); g.fillRect(-0.27, 0.45, 0.54, 0.42); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-0.3, 0.5 + i * 0.11); g.lineTo(0.3, 0.46 + i * 0.11); g.stroke(); } g.beginPath(); g.moveTo(-0.14, 0.4); g.lineTo(-0.2, -0.15); g.lineTo(-0.07, -0.02); g.lineTo(0, -0.18); g.lineTo(0.07, -0.02); g.lineTo(0.2, -0.15); g.lineTo(0.14, 0.4); g.stroke();
  },
  star(g, r) { const n = 11, c = r() < 0.5 ? AMBER : CORAL; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / n / 2) * TAU, q = i % 2 ? 0.6 : 1; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = c; g.fill(); g.stroke(); mark(g, r() < 0.5 ? '?' : '!', c === AMBER ? BLUE : '#ffffff', 1.1); },
  code(g, r) { mark(g, r() < 0.5 ? '</>' : '{ }', r() < 0.5 ? AMBER : '#ffffff', 0.9); },
  rotor(g) { // a drone from above
    g.lineWidth = 0.13; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-0.6, -0.6 * s); g.lineTo(0.6, 0.6 * s); g.stroke(); } g.lineWidth = 0.03;
    for (const [x, y] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) { g.fillStyle = 'rgba(240,244,248,0.85)'; g.beginPath(); g.arc(x, y, 0.38, 0, TAU); g.fill(); g.stroke(); g.save(); g.translate(x, y); g.rotate(x * 2 + y); g.fillStyle = INK; g.beginPath(); g.ellipse(0, 0, 0.35, 0.045, 0, 0, TAU); g.fill(); g.restore(); }
    steel(g); g.beginPath(); g.ellipse(0, 0, 0.24, 0.36, 0, 0, TAU); g.fill(); g.stroke();
  },
  engine(g) { // cylinders in a row on a shaft
    steel(g); g.fillRect(-0.95, -0.12, 1.9, 0.24); g.strokeRect(-0.95, -0.12, 1.9, 0.24); for (let i = 0; i < 4; i++) { const x = -0.62 + i * 0.42, h = 0.62 - 0.07 * i; g.fillRect(x - 0.16, -h, 0.32, 2 * h); g.strokeRect(x - 0.16, -h, 0.32, 2 * h); for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(x - 0.16, -h + (k * h) / 3); g.lineTo(x + 0.16, -h + (k * h) / 3); g.stroke(); } }
  },
  horn(g) { steel(g); g.beginPath(); g.moveTo(-0.75, -0.16); g.lineTo(0.55, -0.72); g.lineTo(0.55, 0.72); g.lineTo(-0.75, 0.16); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.ellipse(0.55, 0, 0.17, 0.74, 0, 0, TAU); g.fillStyle = '#3b4148'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(-0.4, 0.3); g.lineTo(-0.28, 0.85); g.lineTo(-0.08, 0.85); g.lineTo(-0.16, 0.42); g.closePath(); g.fillStyle = INK; g.fill(); },
  lens(g) { g.fillStyle = 'rgba(214,232,248,0.92)'; g.beginPath(); g.arc(-0.2, -0.2, 0.62, 0, TAU); g.fill(); g.lineWidth = 0.12; g.stroke(); g.lineWidth = 0.2; g.beginPath(); g.moveTo(0.28, 0.28); g.lineTo(0.85, 0.85); g.stroke(); g.lineWidth = 0.05; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(-0.2, -0.2, 0.44, 3.4, 4.6); g.stroke(); },
  arm(g) { // a robot's arm
    g.lineWidth = 0.24; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-0.6, 0.85); g.lineTo(-0.5, 0); g.lineTo(0.2, -0.62); g.lineTo(0.72, -0.3); g.stroke(); g.lineWidth = 0.14; g.strokeStyle = '#dfe3e6'; g.stroke(); g.lineWidth = 0.05; g.strokeStyle = INK;
    for (const [x, y] of [[-0.5, 0], [0.2, -0.62], [0.72, -0.3]]) { g.fillStyle = CORAL; g.beginPath(); g.arc(x, y, 0.15, 0, TAU); g.fill(); g.stroke(); } g.lineWidth = 0.07; g.beginPath(); g.moveTo(0.72, -0.3); g.lineTo(0.95, 0); g.moveTo(0.72, -0.3); g.lineTo(0.62, 0.08); g.stroke(); steel(g); g.fillRect(-0.85, 0.8, 0.5, 0.18);
  },
};
function steel(g) { const f = g.createLinearGradient(-0.8, -0.8, 0.8, 0.8); f.addColorStop(0, '#f1f0ea'); f.addColorStop(0.45, '#aab0b4'); f.addColorStop(0.7, '#d9dad6'); f.addColorStop(1, '#6d757b'); g.fillStyle = f; }
function mark(g, text, color, size) { g.save(); g.scale(size, size); g.font = '800 1px "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 0.12; g.strokeStyle = INK; g.strokeText(text, 0, 0.05); g.fillStyle = color; g.fillText(text, 0, 0.05); g.restore(); }

/** Collage of cut paper and engravings. `size`: diameter of its largest things, pixels; `wrap`: goes on from the right edge to the left one. */
export const collage = (w, h, size, seed, wrap = false) => canvasTexture(w, h, (g) => {
  const r = rng(seed), K = [BLUE, AMBER, LILAC, BLUE, CREAM, CORAL, SKY], twice = (f) => { for (const d of wrap ? [-w, 0, w] : [0]) { g.save(); g.translate(d, 0); f(); g.restore(); } };
  g.fillStyle = BLUE; g.fillRect(0, 0, w, h);
  const cols = Math.max(1, Math.round(w / size / 0.8)), rows = Math.max(1, Math.round(h / size / 0.8)), spots = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) spots.push([(i + 0.5 + 0.35 * (r() - 0.5)) * (w / cols), (j + 0.5 + 0.35 * (r() - 0.5)) * (h / rows), r()]);
  for (const [x, y, q] of [...spots, ...spots]) { // the paper first
    const sw = size * (0.9 + r()), sh = size * (0.7 + 0.8 * r()), k = Math.floor(r() * K.length), e = Math.floor(r() * 1e6), jx = x + (r() - 0.5) * size, jy = y + (r() - 0.5) * size;
    twice(() => {
      g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = size * 0.05; g.shadowOffsetY = size * 0.02; scrap(g, jx, jy, sw, sh, rng(e + 1)); g.fillStyle = K[k]; g.fill(); g.shadowColor = 'transparent';
      if (q > 0.55) { g.save(); g.clip(); g.fillStyle = K[k] === BLUE ? 'rgba(255,255,255,0.22)' : 'rgba(20,40,90,0.2)'; const d = size * 0.055; for (let u = jx - sw; u < jx + sw; u += d) for (let v = jy - sh; v < jy + sh; v += d) { g.beginPath(); g.arc(u + ((v / d) & 1 ? d / 2 : 0), v, Math.max(0.01, d * 0.26 * (1 + (v - jy) / sh)), 0, TAU); g.fill(); } g.restore(); } // printed in dots
    });
  }
  const names = Object.keys(THINGS); let last = '';
  for (const [x, y] of spots) {
    let name = names[Math.floor(r() * names.length)]; if (name === last) name = names[(names.indexOf(name) + 3) % names.length]; last = name;
    const s = size * (0.3 + 0.17 * r()), a = (r() - 0.5) * 0.9, e = Math.floor(r() * 1e6);
    twice(() => { g.translate(x, y); g.rotate(a); g.scale(s, s); g.lineWidth = 0.04; g.strokeStyle = INK; g.lineCap = 'round'; g.shadowColor = '#ffffff'; g.shadowBlur = 2; THINGS[name](g, rng(e + 1)); });
  }
  for (let i = 0; i < spots.length * 2; i++) { // strokes of the pen between them
    const x = r() * w, y = r() * h, s = size * 0.1, k = Math.floor(r() * 3), c = ['#ffffff', AMBER, INK][Math.floor(r() * 3)];
    twice(() => { g.translate(x, y); g.strokeStyle = c; g.lineWidth = size * 0.018; g.lineCap = 'round'; g.beginPath(); if (k === 0) for (let j = 0; j < 5; j++) g.lineTo((j - 2) * s * 0.5, (j % 2 ? 1 : -1) * s * 0.35); else if (k === 1) for (let j = 0; j < 8; j++) { const t = (j / 8) * TAU; g.moveTo(Math.cos(t) * s * 0.45, Math.sin(t) * s * 0.45); g.lineTo(Math.cos(t) * s, Math.sin(t) * s); } else g.arc(0, 0, s * 0.6, 0.4, 5.4); g.stroke(); });
  }
});

/** Poster of a workshop: a picture in two colours, bars for the lines of text. */
export const poster = (w, h, seed, dark = false) => canvasTexture(w, h, (g) => {
  const r = rng(seed), u = Math.min(w, h), names = Object.keys(THINGS), f = g.createLinearGradient(0, 0, w * 0.3, h);
  f.addColorStop(0, dark ? '#1b3f7d' : '#3f9fd6'); f.addColorStop(1, dark ? '#0f2551' : '#2673b8'); g.fillStyle = f; g.fillRect(0, 0, w, h);
  scrap(g, w * 0.62, h * 0.55, w * 0.8, h * 0.8, r); g.fillStyle = dark ? '#2f66b8' : '#f2a9b9'; g.fill(); scrap(g, w * 0.3, h * 0.72, w * 0.6, h * 0.5, r); g.fillStyle = dark ? '#16325f' : AMBER; g.fill();
  for (let i = 0; i < 4; i++) { g.save(); g.translate(w * (0.25 + 0.5 * r()), h * (0.42 + 0.42 * r())); g.rotate(r() - 0.5); const s = u * (0.1 + 0.13 * r()); g.scale(s, s); g.lineWidth = 0.04; g.strokeStyle = INK; THINGS[names[Math.floor(r() * names.length)]](g, r); g.restore(); }
  g.fillStyle = '#ffffff'; g.fillRect(w * 0.08, h * 0.08, w * 0.62, h * 0.075); g.fillRect(w * 0.08, h * 0.18, w * 0.44, h * 0.045); g.globalAlpha = 0.7; for (let i = 0; i < 3; i++) g.fillRect(w * 0.08, h * (0.25 + i * 0.03), w * (0.3 + 0.1 * r()), h * 0.012); g.globalAlpha = 1;
});

/** Poster of a research project: a head in blue, columns of text as grey lines, small pictures beside them. */
export const report = (w, h, seed) => canvasTexture(w, h, (g) => {
  const r = rng(seed), fill = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(w * x, h * y, w * a, h * b); }, TONES = ['#2f6fb8', '#c65b3c', '#5a9b6b', '#d9a441', '#7a8794', '#3b4a5c'];
  fill('#f3f4f5', 0, 0, 1, 1); fill('#1f4e9b', 0, 0, 1, 0.13); fill('#ffffff', 0.08, 0.035, 0.7, 0.016); fill('#ffffff', 0.08, 0.065, 0.54, 0.014); fill('#e0792f', 0.08, 0.099, 0.2, 0.013); fill('#16305f', 0, 0.975, 1, 0.025);
  for (let y = 0.155; y < 0.93;) {
    const tall = Math.min(0.05 + 0.07 * r(), 0.965 - y - 0.018), side = r() < 0.6 ? 0.46 : 0.9; fill('#2a5ea8', 0.05, y, 0.34, 0.009); y += 0.018; for (let q = 0; q < tall; q += 0.011) fill('#9aa1a8', 0.05, y + q, side * (0.78 + 0.2 * r()), 0.0042);
    if (side < 0.6) for (const x of [0.53, 0.76]) { fill(TONES[Math.floor(r() * 6)], x, y, 0.2, tall * 0.92); g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(w * (x + 0.05 + 0.1 * r()), h * (y + tall * (0.3 + 0.3 * r())), w * 0.04, 0, TAU); g.fill(); }
    y += tall + 0.018;
  }
});

/** Many small pictures on one canvas, so that all of them are drawn at once. `add` keeps a field of w x h pixels, draws into it and returns where it lies: [u0, v0, u1, v1]. */
export class Sheet {
  constructor(w = 1024, h = 1024, ground = null) { const c = (this.canvas = document.createElement('canvas')); c.width = w; c.height = h; this.g = c.getContext('2d'); this.x = this.y = this.row = 0; if (ground) { this.g.fillStyle = ground; this.g.fillRect(0, 0, w, h); } }
  add(w, h, draw) {
    const { g, canvas: { width: W, height: H } } = this; if (this.x + w > W) { this.x = 0; this.y += this.row + 4; this.row = 0; }
    const { x, y } = this; this.x += w + 4; this.row = Math.max(this.row, h); if (y + h > H) console.warn('sheet full', W, H, y + h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h); g.restore();
    return [(x + 0.5) / W, 1 - (y + h - 0.5) / H, (x + w - 0.5) / W, 1 - (y + 0.5) / H];
  }
  get texture() { const t = new THREE.CanvasTexture(this.canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
}
export const FONT = '"Helvetica Neue", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", Arial, sans-serif';
/** A line of text that fills a field to `share` of its height, or less if it would grow too wide. */
export function line(g, text, x, y, size, color, { weight = 600, align = 'left', wide = 0 } = {}) {
  g.font = `${weight} ${size}px ${FONT}`; const l = g.measureText(text).width; if (wide && l > wide) g.font = `${weight} ${(size * wide) / l}px ${FONT}`;
  g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(text, x, y);
}
/** Sign of the way out: somebody running through a door, an arrow beside them. `turn`: the arrow points to the right. */
export function exitSign(g, w, h, turn = false, plate = '#0a5a35', light = '#7dffb0') {
  g.fillStyle = plate; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = light; const s = h / 100, X = (v) => (turn ? w * 0.3 : w * 0.7) + v * s;
  g.fillRect(X(-34), 14 * s, 68 * s, 72 * s); g.fillStyle = g.strokeStyle = plate; g.lineWidth = 9 * s; g.lineCap = 'round'; g.lineJoin = 'round';
  const m = turn ? 1 : -1, l = (...p) => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(X(x * m), y * s)); g.stroke(); }; g.beginPath(); g.arc(X(9 * m), 26 * s, 7 * s, 0, 7); g.fill();
  l([4, 38], [-6, 58], [6, 68], [2, 82]); l([-6, 58], [-14, 70], [-26, 70]); l([4, 40], [18, 46], [24, 40]); l([2, 40], [-12, 42], [-16, 52]);
  g.strokeStyle = light; g.lineWidth = 10 * s; const c = turn ? w * 0.74 : w * 0.26, d = turn ? 1 : -1; g.beginPath(); g.moveTo(c - 26 * d * s, 50 * s); g.lineTo(c + 24 * d * s, 50 * s); g.moveTo(c + 6 * d * s, 32 * s); g.lineTo(c + 24 * d * s, 50 * s); g.lineTo(c + 6 * d * s, 68 * s); g.stroke();
}
/** A page of a talk as it might stand on a screen: bars, rings, lines, no words. */
export function slide(g, w, h, seed) {
  const r = rng(seed), K = ['#2f6fd0', '#f0a83c', '#e4603f', '#3fae8c', '#8d6bd1'], pale = seed % 2; g.fillStyle = pale ? '#f3e6e4' : '#0f2338'; g.fillRect(0, 0, w, h); const ink = pale ? '#39424c' : '#c9dcf0', u = Math.min(w, h);
  g.fillStyle = ink; g.fillRect(w * 0.06, h * 0.08, w * 0.42, h * 0.055); g.globalAlpha = 0.5; g.fillRect(w * 0.06, h * 0.17, w * 0.3, h * 0.025); g.globalAlpha = 1;
  for (let i = 0; i < 2; i++) { const x = w * (0.16 + 0.26 * i), y = h * 0.52, k = u * 0.17; let a = r() * 6; g.lineWidth = k * 0.42; for (let j = 0; j < 4; j++) { const b = a + 0.8 + r() * 1.1; g.strokeStyle = K[(i + j) % 5]; g.beginPath(); g.arc(x, y, k, a, b); g.stroke(); a = b + 0.05; } }
  g.fillStyle = pale ? '#ffffff' : '#17324c'; g.fillRect(w * 0.56, h * 0.08, w * 0.38, h * 0.38); g.fillRect(w * 0.56, h * 0.52, w * 0.38, h * 0.4); for (let i = 0; i < 9; i++) { const v = h * (0.06 + 0.26 * r()); g.fillStyle = K[i % 3]; g.fillRect(w * (0.58 + i * 0.039), h * 0.43 - v, w * 0.026, v); }
  g.strokeStyle = K[2]; g.lineWidth = Math.max(1.5, u * 0.012); g.beginPath(); for (let i = 0; i <= 16; i++) g.lineTo(w * (0.58 + i * 0.0212), h * (0.86 - 0.014 * i - 0.09 * r())); g.stroke(); g.fillStyle = ink; g.globalAlpha = 0.45; for (let i = 0; i < 4; i++) g.fillRect(w * 0.06, h * (0.78 + i * 0.045), w * (0.3 + 0.12 * r()), h * 0.018); g.globalAlpha = 1;
}
/** Mural of a whirl of colours: strokes of a broad brush along the arms of a spiral, pale towards its eye. */
export const whirl = (w, h, seed) => canvasTexture(w, h, (g) => {
  const r = rng(seed), cx = w * 0.62, cy = h * 0.45, far = Math.hypot(cx, h * 0.6) * 1.1, TURN = 0.52; // ln(distance) that an arm loses per radian
  const K = [[238, 242, 226], [214, 232, 208], [244, 226, 150], [236, 190, 58], [234, 132, 44], [212, 62, 38], [150, 34, 30], [52, 104, 52], [104, 172, 120], [40, 118, 160], [132, 190, 206]], hue = (p, light) => { const q = (((p % 1) + 1) % 1) * K.length, i = Math.floor(q), f = q - i, a = K[i], b = K[(i + 1) % K.length]; return `rgb(${a.map((v, n) => Math.round(Math.min(255, (v + (b[n] - v) * f) * light))).join(',')})`; };
  g.fillStyle = '#e3e6cf'; g.fillRect(0, 0, w, h);
  const stroke = (d, a, l, wide, alpha, off, light) => { // from the distance d inwards; its colour is that of the arm it runs along
    g.fillStyle = hue(a / TAU + Math.log(d / far) / (TURN * TAU) + off, light); g.globalAlpha = alpha; g.beginPath();
    for (let k = 0; k <= 20; k++) { const u = (k > 10 ? 20 - k : k) / 10, t = a + l * u, e = d * Math.exp(-TURN * l * u) + (k > 10 ? 0.5 : -0.5) * wide * Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.07)) ** 0.7; g.lineTo(cx + Math.cos(t) * e * 1.2, cy + Math.sin(t) * e); } g.fill();
  };
  for (const [n, wide, alpha, spread] of [[900, 0.13, 0.6, 0.05], [2600, 0.03, 0.55, 0.1], [2600, 0.011, 0.6, 0.18]]) for (let i = 0; i < n; i++) { const d = far * Math.max(0.015, Math.sqrt(1 - i / n)) * (0.85 + 0.3 * r()); stroke(d, r() * TAU, 0.35 + 0.75 * r(), Math.max(1, d * wide * (0.4 + r())), alpha * (0.6 + 0.4 * r()), spread * (r() - 0.5), 0.86 + 0.26 * r()); }
  const f = g.createRadialGradient(cx, cy, 0, cx, cy, h * 0.2); f.addColorStop(0, 'rgba(246,250,240,0.75)'); f.addColorStop(1, 'rgba(246,250,240,0)'); g.globalAlpha = 1; g.fillStyle = f; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 240; i++) { const a = r() * TAU, d = far * (0.2 + 0.8 * r()); g.globalAlpha = 0.8; g.fillStyle = hue(a / TAU + Math.log(d / far) / (TURN * TAU) + 0.5 * (r() - 0.5), 1); g.beginPath(); g.arc(cx + Math.cos(a) * d * 1.2, cy + Math.sin(a) * d, 0.8 + 3 * r() * r(), 0, TAU); g.fill(); } g.globalAlpha = 1; // drops
});

/** Net of square meshes: `cells` across the picture, the twine `px` wide; `skew` turns them into the lozenges of woven wire. */
export const netTexture = (cells, px, skew = false) => canvasTexture(256, 256, (g, w) => {
  g.clearRect(0, 0, w, w); g.strokeStyle = '#ffffff'; g.lineWidth = px; g.beginPath();
  const d = w / cells;
  if (skew) for (let i = -cells; i <= 2 * cells; i++) { g.moveTo(i * d, 0); g.lineTo(i * d + w, w); g.moveTo(i * d, 0); g.lineTo(i * d - w, w); } else for (let i = 0; i <= cells; i++) { g.moveTo(i * d, 0); g.lineTo(i * d, w); g.moveTo(0, i * d); g.lineTo(w, i * d); }
  g.stroke();
}, true);
