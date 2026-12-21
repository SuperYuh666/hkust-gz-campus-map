// Procedurally drawn (original) canvas textures: facades, roofs, sports courts, water ripples.
// Facade textures cover one module (moduleW metres wide) x one storey (floorH metres tall);
// builders.js assigns wall UVs as u = distance / moduleW, v = height / floorH.
import * as THREE from 'three';

let maxAniso = 4;
export function setMaxAnisotropy(a) { maxAniso = a; }

function canvasTexture(w, h, draw, { srgb = true, repeat = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = maxAniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

const glassGrad = (g, x0, y0, x1, y1, top, bottom) => {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, top); gr.addColorStop(1, bottom);
  return gr;
};

// Each facade: { map, moduleW, floorH }
export function makeFacades() {
  const F = {};

  // Lab wings: recessed glass between white slab edges (fins are separate geometry).
  F.lab = {
    moduleW: 3.0, floorH: 4.8,
    map: canvasTexture(128, 256, (g, w, h) => {
      g.fillStyle = glassGrad(g, 0, 0, 0, h, '#86a3b4', '#5d7889');
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.10)';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.55, 0); g.lineTo(0, h * 0.6); g.fill();
      g.fillStyle = '#eef1f2'; g.fillRect(0, h - 34, w, 34);            // slab edge
      g.fillStyle = '#dfe4e6'; g.fillRect(0, 0, 5, h);                   // mullion
      g.fillStyle = 'rgba(230,235,238,0.85)'; g.fillRect(0, h * 0.34, w, 3); // transom
    }),
  };

  // Student residences: white walls, punched windows, balcony rail.
  F.dorm = {
    moduleW: 3.6, floorH: 3.1,
    map: canvasTexture(128, 128, (g, w, h) => {
      g.fillStyle = '#f3f0ea'; g.fillRect(0, 0, w, h);
      g.fillStyle = glassGrad(g, 0, 22, 0, 92, '#6f8796', '#3e5361');
      g.fillRect(26, 22, 76, 70);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(26, 22, 76, 12);
      g.fillStyle = '#d9d4cb'; g.fillRect(62, 22, 4, 70);               // window divider
      g.fillStyle = '#c9c3b8'; g.fillRect(20, 92, 88, 5);               // sill / balcony slab
      g.fillStyle = 'rgba(120,120,120,0.55)'; g.fillRect(22, 76, 84, 2); // rail
      g.fillStyle = '#e6e1d8'; g.fillRect(0, h - 6, w, 6);
    }),
  };

  // Faculty housing: warm white with terracotta fins.
  F.faculty = {
    moduleW: 3.4, floorH: 3.0,
    map: canvasTexture(128, 128, (g, w, h) => {
      g.fillStyle = '#efe7dc'; g.fillRect(0, 0, w, h);
      g.fillStyle = glassGrad(g, 0, 24, 0, 96, '#71889a', '#40566a');
      g.fillRect(22, 24, 78, 72);
      g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(22, 24, 78, 12);
      g.fillStyle = '#b8694c'; g.fillRect(106, 0, 12, h);               // terracotta fin
      g.fillStyle = '#d8cfc2'; g.fillRect(0, h - 8, w, 8);
    }),
  };

  // Library: dark glass with fine vertical mullions.
  F.glass = {
    moduleW: 1.8, floorH: 4.5,
    map: canvasTexture(64, 256, (g, w, h) => {
      g.fillStyle = glassGrad(g, 0, 0, 0, h, '#4f6d7c', '#2c4351');
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, 0, w, h * 0.45);
      g.fillStyle = '#b8c3c9'; g.fillRect(0, 0, 3, h);
      g.fillStyle = '#9aa7ae'; g.fillRect(0, h - 10, w, 10);
    }),
  };

  // Administration building: bamboo-like vertical panels with a glass band.
  F.bamboo = {
    moduleW: 2.4, floorH: 3.6,
    map: canvasTexture(128, 192, (g, w, h) => {
      const tones = ['#ece1c8', '#dcc8a0', '#f4ecda', '#e3d2ae', '#efe5cf'];
      let x = 0, i = 0;
      while (x < w) {
        const sw = 10 + ((i * 7) % 3) * 6;
        g.fillStyle = tones[i % tones.length];
        g.fillRect(x, 0, sw, h);
        g.fillStyle = 'rgba(120,95,60,0.18)'; g.fillRect(x + sw - 2, 0, 2, h);
        for (let y = 18 + (i % 4) * 9; y < h; y += 46) { g.fillStyle = 'rgba(120,95,60,0.25)'; g.fillRect(x, y, sw, 2); } // nodes
        x += sw; i++;
      }
      g.fillStyle = glassGrad(g, 0, 70, 0, 140, '#7d97a6', '#4c6474');
      g.fillRect(0, 74, w, 64);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 74, w, 10);
    }),
  };

  // University Activity Center: jade/cream tile strips with tall slender windows.
  F.uac = {
    moduleW: 2.0, floorH: 5.0,
    map: canvasTexture(96, 240, (g, w, h) => {
      const tones = ['#d6e5cf', '#bcd4b4', '#e9f0e2', '#c9dcc0'];
      for (let i = 0, x = 0; x < w; i++) {
        const sw = 12;
        g.fillStyle = tones[i % tones.length]; g.fillRect(x, 0, sw, h); x += sw;
      }
      g.fillStyle = glassGrad(g, 0, 30, 0, 210, '#6c8a90', '#3f5b63');
      g.fillRect(40, 26, 18, 190);
      g.fillStyle = '#f0f3ec'; g.fillRect(0, h - 10, w, 10);
    }),
  };

  // Utilities: ribbed light metal cladding with a louvre band.
  F.utility = {
    moduleW: 2.0, floorH: 4.0,
    map: canvasTexture(64, 128, (g, w, h) => {
      g.fillStyle = '#cfd3d6'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(80,90,100,0.18)'; g.fillRect(x, 0, 2, h); }
      g.fillStyle = '#8e979e'; g.fillRect(0, 18, w, 16);
      for (let y = 18; y < 34; y += 4) { g.fillStyle = 'rgba(40,45,50,0.35)'; g.fillRect(0, y, w, 1); }
    }),
  };

  // Ground-floor band of residences: open, covered base (dark glazing and columns).
  F.base = {
    moduleW: 3.6, floorH: 4.2,
    map: canvasTexture(128, 128, (g, w, h) => {
      g.fillStyle = glassGrad(g, 0, 0, 0, h, '#56656e', '#2f3a41');
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#d8d3ca'; g.fillRect(0, 0, w, 16); g.fillRect(0, 0, 10, h);
      g.fillStyle = 'rgba(255,240,200,0.18)'; g.fillRect(20, 40, 90, 60);
    }),
  };

  // Central hub podium: white curving band over glass.
  F.podium = {
    moduleW: 3.0, floorH: 4.75,
    map: canvasTexture(128, 256, (g, w, h) => {
      g.fillStyle = glassGrad(g, 0, 90, 0, h, '#7f9aaa', '#53707f');
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#f5f5f2'; g.fillRect(0, 0, w, 92);
      g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(0, 88, w, 4);
      g.fillStyle = '#d9dfe2'; g.fillRect(0, 92, 4, h);
    }),
  };

  // Generic low building.
  F.generic = {
    moduleW: 3.0, floorH: 3.8,
    map: canvasTexture(96, 128, (g, w, h) => {
      g.fillStyle = '#e8e6e1'; g.fillRect(0, 0, w, h);
      g.fillStyle = glassGrad(g, 0, 30, 0, 90, '#73899a', '#4a5f6e');
      g.fillRect(10, 32, 76, 52);
      g.fillStyle = '#d0ccc4'; g.fillRect(0, h - 8, w, 8);
    }),
  };

  // Context (off-campus) buildings: plain and desaturated.
  F.context = {
    moduleW: 3.5, floorH: 3.2,
    map: canvasTexture(64, 64, (g, w, h) => {
      g.fillStyle = '#d9d9d6'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#aab0b4'; g.fillRect(14, 16, 36, 30);
    }),
  };
  return F;
}

export function makeNoiseTexture(base, amp = 14, size = 128, seed = 7) {
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return canvasTexture(size, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const img = g.getImageData(0, 0, w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      const d = (rand() - 0.5) * amp;
      img.data[i] += d; img.data[i + 1] += d; img.data[i + 2] += d;
    }
    g.putImageData(img, 0, 0);
  });
}

/** Tileable ripple normal map for water (sum of sines), linear colour space. */
export function makeWaterNormal(size = 256) {
  const hgt = new Float32Array(size * size);
  const waves = [[1, 2, 0.0, 1.0], [3, -1, 1.3, 0.55], [-2, 3, 2.1, 0.45], [5, 4, 0.7, 0.25], [-6, 2, 4.0, 0.2], [7, -5, 2.6, 0.15]];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let v = 0;
      for (const [kx, ky, ph, a] of waves) v += a * Math.sin(2 * Math.PI * (kx * x + ky * y) / size + ph);
      hgt[y * size + x] = v;
    }
  return canvasTexture(size, size, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const hx = hgt[y * w + ((x + 1) % w)] - hgt[y * w + ((x - 1 + w) % w)];
        const hy = hgt[((y + 1) % h) * w + x] - hgt[((y - 1 + h) % h) * w + x];
        const nx = -hx * 0.9, ny = -hy * 0.9, nz = 1;
        const l = Math.hypot(nx, ny, nz);
        const i = (y * w + x) * 4;
        img.data[i] = ((nx / l) * 0.5 + 0.5) * 255;
        img.data[i + 1] = ((ny / l) * 0.5 + 0.5) * 255;
        img.data[i + 2] = ((nz / l) * 0.5 + 0.5) * 255;
        img.data[i + 3] = 255;
      }
    g.putImageData(img, 0, 0);
  }, { srgb: false });
}

// ------------------------------------------------------------------ sports court markings
// Each returns { map, L, W } where L x W metres is the area the texture covers.
const PX = 16; // pixels per metre

function court(L, W, draw) {
  return { L, W, map: canvasTexture(Math.round(L * PX), Math.round(W * PX), (g) => draw(g), { repeat: false }) };
}
function line(g, x1, y1, x2, y2, wpx = 2) { g.lineWidth = wpx; g.beginPath(); g.moveTo(x1 * PX, y1 * PX); g.lineTo(x2 * PX, y2 * PX); g.stroke(); }
function rect(g, x, y, w, h, wpx = 2) { g.lineWidth = wpx; g.strokeRect(x * PX, y * PX, w * PX, h * PX); }

export function makeCourts() {
  const C = {};
  C.tennis = court(34.8, 17.1, (g) => {
    const L = 34.8, W = 17.1, cl = 23.77, cw = 10.97, sw = 8.23, ox = (L - cl) / 2, oy = (W - cw) / 2;
    g.fillStyle = '#4c8a63'; g.fillRect(0, 0, L * PX, W * PX);
    g.fillStyle = '#3d6fa3'; g.fillRect(ox * PX, oy * PX, cl * PX, cw * PX);
    g.strokeStyle = '#ffffff';
    rect(g, ox, oy, cl, cw);
    const so = (cw - sw) / 2;
    line(g, ox, oy + so, ox + cl, oy + so); line(g, ox, oy + cw - so, ox + cl, oy + cw - so);
    line(g, L / 2 - 6.4, oy + so, L / 2 - 6.4, oy + cw - so); line(g, L / 2 + 6.4, oy + so, L / 2 + 6.4, oy + cw - so);
    line(g, L / 2 - 6.4, W / 2, L / 2 + 6.4, W / 2);
    g.strokeStyle = 'rgba(255,255,255,0.9)'; line(g, L / 2, oy - 0.9, L / 2, oy + cw + 0.9, 3);
  });
  C.basketball = court(32, 19, (g) => {
    const L = 32, W = 19, cl = 28, cw = 15, ox = 2, oy = 2;
    g.fillStyle = '#3f7d6a'; g.fillRect(0, 0, L * PX, W * PX);
    g.fillStyle = '#c98a55'; g.fillRect(ox * PX, oy * PX, cl * PX, cw * PX);
    g.strokeStyle = '#ffffff';
    rect(g, ox, oy, cl, cw); line(g, L / 2, oy, L / 2, oy + cw);
    g.lineWidth = 2; g.beginPath(); g.arc(L / 2 * PX, W / 2 * PX, 1.8 * PX, 0, Math.PI * 2); g.stroke();
    for (const s of [0, 1]) {
      const bx = s ? ox + cl - 1.575 : ox + 1.575, dir = s ? -1 : 1;
      g.fillStyle = 'rgba(160,70,45,0.55)';
      g.fillRect((s ? ox + cl - 5.8 : ox) * PX, (W / 2 - 2.45) * PX, 5.8 * PX, 4.9 * PX);
      rect(g, s ? ox + cl - 5.8 : ox, W / 2 - 2.45, 5.8, 4.9);
      g.beginPath(); g.arc(bx * PX, W / 2 * PX, 6.75 * PX, dir > 0 ? -1.35 : Math.PI - 1.35 + 0.0, dir > 0 ? 1.35 : Math.PI + 1.35); g.stroke();
    }
  });
  C.badminton = court(15.4, 8.1, (g) => {
    const L = 15.4, W = 8.1, cl = 13.4, cw = 6.1, ox = 1, oy = 1;
    g.fillStyle = '#3c7d5e'; g.fillRect(0, 0, L * PX, W * PX);
    g.fillStyle = '#2f8a62'; g.fillRect(ox * PX, oy * PX, cl * PX, cw * PX);
    g.strokeStyle = '#ffffff';
    rect(g, ox, oy, cl, cw);
    line(g, ox, oy + 0.46, ox + cl, oy + 0.46); line(g, ox, oy + cw - 0.46, ox + cl, oy + cw - 0.46);
    line(g, L / 2 - 1.98, oy, L / 2 - 1.98, oy + cw); line(g, L / 2 + 1.98, oy, L / 2 + 1.98, oy + cw);
    line(g, ox, W / 2, L / 2 - 1.98, W / 2); line(g, L / 2 + 1.98, W / 2, ox + cl, W / 2);
    line(g, L / 2, oy - 0.3, L / 2, oy + cw + 0.3, 3);
  });
  C.soccer = court(105, 68, (g) => {
    const L = 105, W = 68;
    for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#5d9f55' : '#549650'; g.fillRect((i * L / 14) * PX, 0, (L / 14) * PX + 1, W * PX); }
    g.strokeStyle = '#ffffff';
    rect(g, 0.3, 0.3, L - 0.6, W - 0.6, 3); line(g, L / 2, 0.3, L / 2, W - 0.3, 3);
    g.lineWidth = 3; g.beginPath(); g.arc(L / 2 * PX, W / 2 * PX, 9.15 * PX, 0, Math.PI * 2); g.stroke();
    for (const s of [0, 1]) {
      const x0 = s ? L - 16.5 - 0.3 : 0.3, x1 = s ? L - 5.5 - 0.3 : 0.3;
      rect(g, x0, W / 2 - 20.16, 16.5, 40.32, 3);
      rect(g, x1, W / 2 - 9.16, 5.5, 18.32, 3);
      g.beginPath(); g.arc((s ? L - 11 : 11) * PX, W / 2 * PX, 9.15 * PX, s ? Math.PI - 0.93 : -0.93, s ? Math.PI + 0.93 : 0.93); g.stroke();
    }
  });
  return C;
}

/** Text sprite canvas for ground labels (e.g. water names); returns texture + aspect. */
export function makeTextTexture(text, { font = '600 44px "PingFang SC","Microsoft YaHei",sans-serif', color = '#2b5f86', stroke = 'rgba(255,255,255,0.85)' } = {}) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + 24, h = 64;
  c.width = w; c.height = h;
  g.font = font; g.textBaseline = 'middle'; g.textAlign = 'center';
  g.lineWidth = 6; g.strokeStyle = stroke; g.strokeText(text, w / 2, h / 2);
  g.fillStyle = color; g.fillText(text, w / 2, h / 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  return { map: t, aspect: w / h };
}
