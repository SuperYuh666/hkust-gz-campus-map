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

/** Canvas texture drawn by `draw(g, w, h)` (sRGB, repeating, mipmapped). */
export const makeCanvasTexture = canvasTexture;

const glassGrad = (g, x0, y0, x1, y1, top, bottom) => {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, top); gr.addColorStop(1, bottom);
  return gr;
};

// Each facade: { map, moduleW, floorH }
export function makeFacades() {
  const F = {};

  // Lab wings (reference photos): curtain-wall glass recessed behind white sun-shading. The trays and
  // vertical fins are real geometry (builders.js); this tile is only the glass with mullions and the
  // dark ceiling zone under each slab.
  F.labglass = {
    moduleW: 1.5, floorH: 4.8,
    map: canvasTexture(64, 256, (g, w, h) => {
      g.fillStyle = glassGrad(g, 0, 0, 0, h, '#8ba6b5', '#5c7787');
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, 34, w, h * 0.35);
      g.fillStyle = '#3c474f'; g.fillRect(0, 0, w, 34);                  // ceiling zone under the slab
      g.fillStyle = '#d3d9dc'; g.fillRect(0, 0, 3, h);                   // mullion
      g.fillStyle = 'rgba(214,221,225,0.85)'; g.fillRect(0, 96, w, 2);   // transom
    }),
  };

  // Central hub, concourse links and the drum: storey-high glazing between the white bands.
  F.hubglass = {
    moduleW: 1.8, floorH: 4.8,
    map: canvasTexture(64, 256, (g, w, h) => {
      g.fillStyle = glassGrad(g, 0, 0, 0, h, '#7593a3', '#486473');
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.09)'; g.fillRect(0, 0, w * 0.45, h);
      g.fillStyle = '#dde2e4'; g.fillRect(0, 0, 3, h);
      g.fillStyle = 'rgba(222,228,231,0.85)'; g.fillRect(0, 52, w, 2);
    }),
  };

  // Lantern at the centre of the drum: close-set white vertical fins over dark glass.
  F.lantern = {
    moduleW: 0.9, floorH: 4.0,
    map: canvasTexture(64, 128, (g, w, h) => {
      g.fillStyle = '#33424c'; g.fillRect(0, 0, w, h);
      const gr = g.createLinearGradient(0, 0, w * 0.62, 0);
      gr.addColorStop(0, '#f7f7f4'); gr.addColorStop(1, '#d6dad8');
      g.fillStyle = gr; g.fillRect(0, 0, w * 0.62, h);
    }),
  };

  // Library (reference photos): white vertical fins in front of dark glass, and a dark recessed band
  // under every slab, which reads as horizontal stripes from a distance.
  F.libfin = {
    moduleW: 1.2, floorH: 4.4,
    map: canvasTexture(64, 256, (g, w, h) => {
      g.fillStyle = glassGrad(g, 0, 0, 0, h, '#435662', '#2b3a44');
      g.fillRect(0, 0, w, h);
      const band = Math.round(h * 0.3);
      g.fillStyle = '#25313a'; g.fillRect(0, 0, w, band);
      g.fillStyle = '#eceeec'; g.fillRect(0, 0, w, 7);                   // slab edge
      const gr = g.createLinearGradient(4, 0, 4 + w * 0.56, 0);
      gr.addColorStop(0, '#f8f8f5'); gr.addColorStop(1, '#d3d8d7');
      g.fillStyle = gr; g.fillRect(4, band, w * 0.56, h - band);           // fin
    }),
  };

  // Administration building (reference photos): white slab bands, glass and slender mullions.
  F.admin = {
    moduleW: 1.6, floorH: 3.45,
    map: canvasTexture(64, 128, (g, w, h) => {
      g.fillStyle = glassGrad(g, 0, 0, 0, h, '#7e98a7', '#506978');
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(0, 18, w, h * 0.3);
      g.fillStyle = '#f1f1ed'; g.fillRect(0, 0, w, 18);                  // white band under the slab
      g.fillStyle = '#e3e6e5'; g.fillRect(0, 0, 4, h);                   // mullion
    }),
  };

  // Library rooftop volumes: light metal panels with a glazed strip.
  F.pent = {
    moduleW: 1.5, floorH: 4.4,
    map: canvasTexture(64, 128, (g, w, h) => {
      g.fillStyle = '#dadddc'; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(90,100,106,0.22)'; g.fillRect(0, 0, 2, h);
      g.fillStyle = glassGrad(g, 0, 30, 0, 86, '#71899a', '#4b6170');
      g.fillRect(0, 30, w, 56);
    }),
  };

  // Student residences (3DGS capture, campus photos): a white frame of slab bands and wide pilasters at every bay, with
  // dark brown recesses holding the windows and a warm brown panel beside each.
  F.dorm = {
    moduleW: 3.6, floorH: 3.1,
    map: canvasTexture(128, 128, (g, w, h) => {
      g.fillStyle = '#76655a'; g.fillRect(0, 0, w, h);                  // recess
      g.fillStyle = glassGrad(g, 0, 20, 0, 100, '#6b7a83', '#3d4a53');
      g.fillRect(8, 20, 42, 80);                                          // window
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(8, 20, 42, 12);
      const pg = g.createLinearGradient(54, 0, 84, 0);
      pg.addColorStop(0, '#a5826a'); pg.addColorStop(1, '#8f6c55');
      g.fillStyle = pg; g.fillRect(54, 14, 30, 92);                       // brown panel
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, 0, w, 6);         // shadow under the slab
      g.fillStyle = '#efeee9'; g.fillRect(88, 0, 40, h);                // pilaster
      g.fillStyle = '#ebe9e3'; g.fillRect(0, h - 22, w, 22);            // slab band
    }),
  };

  // Faculty housing (3DGS capture): the same white frame, with terracotta-brown panels.
  F.faculty = {
    moduleW: 3.4, floorH: 3.0,
    map: canvasTexture(128, 128, (g, w, h) => {
      g.fillStyle = '#786352'; g.fillRect(0, 0, w, h);
      g.fillStyle = glassGrad(g, 0, 20, 0, 100, '#697a85', '#3d4b58');
      g.fillRect(8, 20, 42, 80);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(8, 20, 42, 12);
      g.fillStyle = '#b0775a'; g.fillRect(54, 14, 30, 92);               // terracotta panel
      g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, 0, w, 6);
      g.fillStyle = '#f0ece5'; g.fillRect(88, 0, 40, h);                // pilaster
      g.fillStyle = '#ebe6de'; g.fillRect(0, h - 22, w, 22);            // slab band
    }),
  };

  // University Activity Center: slender beige-gold fins over glass (KPF: tiles and narrow windows that
  // evoke bamboo; the colour follows the reference photos).
  F.uac = {
    moduleW: 1.1, floorH: 5.0,
    map: canvasTexture(64, 256, (g, w, h) => {
      g.fillStyle = glassGrad(g, 0, 0, 0, h, '#627a85', '#3e535d');
      g.fillRect(0, 0, w, h);
      const gr = g.createLinearGradient(0, 0, w * 0.6, 0);
      gr.addColorStop(0, '#f0e5c9'); gr.addColorStop(1, '#cbb68b');
      g.fillStyle = gr; g.fillRect(0, 0, w * 0.6, h);
      g.fillStyle = '#ebe6da'; g.fillRect(0, h - 10, w, 10);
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

// ------------------------------------------------------------------ night-time window light
// One emissive tile per facade covers COLS x ROWS modules (one module = one window bay x one storey).
// Each window is randomly lit or dark, so lit windows do not repeat in an obvious grid.
// win: glazed area inside one module in canvas coordinates (0..1, y down), matching makeFacades().
const NIGHT = {
  dorm: { win: [0.06, 0.16, 0.39, 0.78], p: 0.58, cool: 0.15 },
  faculty: { win: [0.06, 0.16, 0.39, 0.78], p: 0.5, cool: 0.1 },
  labglass: { win: [0.05, 0.14, 1.0, 1.0], p: 0.4, cool: 0.6, run: [3, 6] },
  hubglass: { win: [0.05, 0.0, 1.0, 1.0], p: 0.62, cool: 0.3, run: [2, 5] },
  lantern: { win: [0.62, 0.0, 1.0, 1.0], p: 0.85, cool: 0.2, run: [4, 8] },
  libfin: { win: [0.6, 0.3, 1.0, 1.0], p: 0.85, cool: 0.25, run: [4, 8] }, // the library opens until late
  admin: { win: [0.07, 0.15, 1.0, 1.0], p: 0.32, cool: 0.45, run: [2, 4] },
  uac: { win: [0.6, 0.0, 1.0, 0.96], p: 0.55, cool: 0.2 },
  base: { win: [0.08, 0.13, 1.0, 1.0], p: 0.72, cool: 0.2 }, // ground-floor shops and lobbies
  podium: { win: [0.03, 0.36, 1.0, 1.0], p: 0.6, cool: 0.35 },
  generic: { win: [0.1, 0.25, 0.9, 0.66], p: 0.4, cool: 0.3 },
  context: { win: [0.22, 0.25, 0.78, 0.72], p: 0.42, cool: 0.3 },
};
const WARM = ['#ffd9a1', '#ffcf8a', '#ffe4bd', '#fff0d4', '#ffc77a'];
const COOL = ['#e4eeff', '#d6e5ff', '#f2f6ff'];

export function makeNightWindows(cols = 8, rows = 8, cell = 32) {
  const out = {};
  let s = 4242;
  const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (const [key, spec] of Object.entries(NIGHT)) {
    const t = canvasTexture(cols * cell, rows * cell, (g) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, cols * cell, rows * cell);
      const [x0, y0, x1, y1] = spec.win;
      const [rMin, rMax] = spec.run || [1, 1]; // narrow curtain-wall bays light up a whole room at a time
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols;) {
          const run = rMin + Math.floor(R() * (rMax - rMin + 1));
          const lit = R() <= spec.p;
          const pal = R() < spec.cool ? COOL : WARM;
          const col = pal[Math.floor(R() * pal.length)];
          const alpha = 0.55 + R() * 0.45, blind = R() < 0.25 ? 0.3 + R() * 0.4 : 0;
          for (let k = 0; k < run && c < cols; k++, c++) {
            if (!lit) continue;
            const cx = c * cell, cy = r * cell;
            g.globalAlpha = alpha;
            const gr = g.createLinearGradient(0, cy + y0 * cell, 0, cy + y1 * cell);
            gr.addColorStop(0, col); gr.addColorStop(1, '#ffffff');
            g.fillStyle = gr;
            g.fillRect(cx + x0 * cell, cy + y0 * cell, (x1 - x0) * cell, (y1 - y0) * cell);
            // a drawn blind on some windows
            if (blind) { g.globalAlpha = 0.55; g.fillStyle = '#000'; g.fillRect(cx + x0 * cell, cy + y0 * cell, (x1 - x0) * cell, (y1 - y0) * cell * blind); }
          }
        }
      }
      g.globalAlpha = 1;
    });
    t.repeat.set(1 / cols, 1 / rows);
    out[key] = t;
  }
  return out;
}

/** Non-repeating canvas texture for a painted plan (e.g. the hub's landscaped roof). */
export function makePlanTexture(w, h, draw) {
  const t = canvasTexture(w, h, draw, { repeat: false });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Soft radial falloff used for lamp glows and light pools. */
export function makeGlowTexture(size = 128, falloff = 2.2) {
  return canvasTexture(size, size, (g, w) => {
    const img = g.createImageData(w, w);
    for (let y = 0; y < w; y++)
      for (let x = 0; x < w; x++) {
        const d = Math.hypot(x + 0.5 - w / 2, y + 0.5 - w / 2) / (w / 2);
        const a = Math.max(0, 1 - d);
        const v = Math.pow(a, falloff) * 255;
        const i = (y * w + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
        img.data[i + 3] = v;
      }
    g.putImageData(img, 0, 0);
  }, { repeat: false });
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

/** Timber battens for a soffit: four slats per tile with dark joints (tint it with the material colour). */
export function makeBattenTexture(size = 64) {
  let s = 11;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return canvasTexture(size, size, (g, w, h) => {
    const n = 4, sh = h / n;
    for (let i = 0; i < n; i++) {
      const l = 232 + Math.round((rand() - 0.5) * 34);
      g.fillStyle = `rgb(${l},${l},${l})`; g.fillRect(0, i * sh, w, sh);
      g.fillStyle = 'rgb(84,76,68)'; g.fillRect(0, i * sh + sh - 3, w, 3);
    }
  });
}

/**
 * Roof garden of a walkway, laid on a ribbon (u along the walkway, v across): planting on both sides of a paved path
 * that takes `path` of the width, with paving joints across it.
 */
export function makeRoofPathTexture(path = 0.36, size = 64) {
  let s = 17;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return canvasTexture(size, size, (g, w, h) => {
    g.fillStyle = '#8eab6b'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { // shrubs and grasses
      const l = rand() < 0.5 ? 'rgba(96,130,74,0.55)' : 'rgba(170,196,128,0.45)';
      g.fillStyle = l; g.beginPath(); g.arc(rand() * w, rand() * h, 1 + rand() * 2.5, 0, Math.PI * 2); g.fill();
    }
    const y0 = Math.round(h * (0.5 - path / 2)), y1 = Math.round(h * (0.5 + path / 2));
    g.fillStyle = '#d7d4cc'; g.fillRect(0, y0, w, y1 - y0);
    g.fillStyle = 'rgba(120,110,95,0.22)';
    for (let x = 0; x < w; x += w / 4) g.fillRect(x, y0, 1, y1 - y0);
    g.fillStyle = '#c9c4b8'; g.fillRect(0, y0, w, 1); g.fillRect(0, y1 - 1, w, 1);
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
