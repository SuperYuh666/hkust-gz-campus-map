// Rooftop plant of the academic buildings: penthouses, cooling towers, scrubbers, ducts, pipes, condensers.
// The positions of the big pieces are measured (data/wing-plan.js, ROOFS); the small equipment between them is arranged to look
// like what the capture shows on these roofs, not copied item by item.
//
// Everything is written in a Face laid flat over the roof: s along the wing, t across, h up.
import { Face, LAYER, TONE, FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM, fins, plate, along } from '../build/facade.js';
import { rectUnion } from '../build/shape.js';
import { ccw } from './campus.js';

const GAL = '#cdd2d5', STEEL = '#aab1b6', FAN = '#8f979c';

/** Penthouse with ribbed dark walls, a light roof slab, doors, louvres and vent pipes. */
export function plantRoom(F, s0, s1, t0, t1, h0, h1, { color = TONE.plant, doors = true, lip = 0.3 } = {}) {
  const M = F.M, L = s1 - s0, W = t1 - t0;
  M.use(LAYER.RIB, color, 0.1).box(s0, s1, h0, h1 - 0.35, t0, t1, TOP | BOTTOM);
  M.use(LAYER.POWDER, TONE.plantDark).box(s0 - lip, s1 + lip, h1 - 0.38, h1 + 0.12, t0 - lip, t1 + lip, TOP);
  M.use(LAYER.SCREED, TONE.roof, 0.08).box(s0 - lip + 0.12, s1 + lip - 0.12, h1, h1 + 0.02, t0 - lip + 0.12, t1 + lip - 0.12, FRONT | BACK | LEFT | RIGHT | BOTTOM);
  M.use(LAYER.POWDER, TONE.alu); // upstand around the roof
  for (const [a, b, c, d] of [[s0 - lip, s1 + lip, t1 + lip - 0.12, t1 + lip], [s0 - lip, s1 + lip, t0 - lip, t0 - lip + 0.12], [s0 - lip, s0 - lip + 0.12, t0 - lip, t1 + lip], [s1 + lip - 0.12, s1 + lip, t0 - lip, t1 + lip]]) M.box(a, b, h1 + 0.08, h1 + 0.2, c, d, BOTTOM);
  // vent pipes with caps
  const n = Math.max(1, Math.round((L * W) / 110));
  for (let i = 0; i < n; i++) ventPipe(F, s0 + (0.12 + 0.76 * F.P.M.rand()) * L, t0 + (0.12 + 0.76 * F.P.M.rand()) * W, h1);
  if (!doors) return;
  const H = h1 - h0;
  for (const side of [1, -1]) {
    const G = side > 0 ? new Face(F.P, ...F.pt(s0, t1), F.ux, F.uy) : new Face(F.P, ...F.pt(s1, t0), -F.ux, -F.uy);
    const m = G.M;
    for (let s = 1.6 + 2.5 * m.rand(); s < L - 2.6; s += 5 + 5 * m.rand()) {
      const k = m.rand();
      if (k < 0.4) { m.use(LAYER.POWDER, '#dfe2e2').box(s, s + 1.0, h0, h0 + 2.15, 0, 0.05, BACK | BOTTOM); m.use(LAYER.POWDER, '#8b949b').box(s + 0.82, s + 0.88, h0 + 0.95, h0 + 1.1, 0.05, 0.1, BACK); }
      else if (k < 0.75) { m.use(LAYER.LOUVER, '#828c95').box(s, s + 2.4, h0 + H * 0.38, h0 + H * 0.72, 0, 0.09, BACK); m.use(LAYER.POWDER, TONE.alu); m.box(s - 0.06, s + 2.46, h0 + H * 0.72, h0 + H * 0.72 + 0.07, 0, 0.12, BACK).box(s - 0.06, s + 2.46, h0 + H * 0.38 - 0.07, h0 + H * 0.38, 0, 0.12, BACK); }
      else { m.use(LAYER.POWDER, '#d9dcdc').box(s, s + 1.9, h0 + H * 0.45, h0 + H * 0.75, 0, 0.06, BACK); }
    }
  }
}

export function ventPipe(F, s, t, h, k = 1) {
  const [x, y] = F.pt(s, t), M = F.P.M.use(LAYER.POWDER, '#474d52');
  M.cyl(x, y, h, h + 0.55 * k, 0.07 * k, 0.07 * k, 7, { top: false });
  M.cyl(x, y, h + 0.5 * k, h + 0.7 * k, 0.14 * k, 0.1 * k, 7);
}

/** Lattice-braced cooling towers in a row along s. */
export function coolingTowers(F, s0, s1, t0, t1, h0, h1, n = 4) {
  const w = (s1 - s0) / n;
  for (let i = 0; i < n; i++) {
    const a = s0 + i * w + 0.25, b = s0 + (i + 1) * w - 0.25, M = F.M, hm = h1 - 1.5;
    M.use(LAYER.POWDER, '#2c3136').box(a + 0.15, b - 0.15, h0 + 1.0, hm, t0 + 0.15, t1 - 0.15, TOP | BOTTOM);
    M.use(LAYER.LOUVER, '#c3c9cd').box(a, b, hm, h1, t0, t1, BOTTOM);
    M.use(LAYER.METAL, STEEL);
    for (const s of [a, b - 0.1]) for (const t of [t0, t1 - 0.1]) M.box(s, s + 0.1, h0, hm, t, t + 0.1, TOP | BOTTOM);
    for (const h of [h0 + 0.9, hm - 0.1]) M.box(a, b, h, h + 0.1, t1 - 0.1, t1, 0).box(a, b, h, h + 0.1, t0, t0 + 0.1, 0);
    for (const t of [t0 + 0.02, t1 - 0.02]) { // cross bracing
      const p = [F.pt(a, t), F.pt(b, t)];
      M.tube([[...p[0], h0 + 1], [...p[1], hm]], 0.045, 5, { caps: false }).tube([[...p[1], h0 + 1], [...p[0], hm]], 0.045, 5, { caps: false });
    }
    const [x, y] = F.pt((a + b) / 2, (t0 + t1) / 2), r = Math.min(b - a, t1 - t0) * 0.36;
    M.use(LAYER.GLOSS, '#d3d8db').cyl(x, y, h1, h1 + 0.9, r, r * 0.92, 18, { top: false });
    M.use(LAYER.POWDER, '#3b4146').cyl(x, y, h1 + 0.55, h1 + 0.6, r * 0.93, r * 0.93, 18);
  }
}

/** Fume scrubber: a grey-green vessel with a stack and a bent inlet duct. */
export function scrubber(F, s, t, h, { r = 0.85, H = 4.2, dir = 1 } = {}) {
  const [x, y] = F.pt(s, t), M = F.P.M;
  M.use(LAYER.GLOSS, '#b4bfbd').cyl(x, y, h + 0.35, h + H * 0.62, r, r, 16, { top: false });
  M.cyl(x, y, h + H * 0.62, h + H * 0.76, r, r * 0.42, 16, { top: false }).cyl(x, y, h + H * 0.74, h + H + 0.6, r * 0.42, r * 0.42, 12, { top: false });
  M.use(LAYER.GLOSS, '#8d9997').cyl(x, y, h + H * 0.3, h + H * 0.34, r + 0.07, r + 0.07, 16).cyl(x, y, h + H * 0.6, h + H * 0.64, r + 0.07, r + 0.07, 16);
  M.use(LAYER.CONCRETE, '#bdbbb5').cyl(x, y, h, h + 0.35, r + 0.2, r + 0.2, 12);
  const p = (d, z) => [...F.pt(s + d * dir, t), h + z];
  M.use(LAYER.GALV, GAL).tube([p(r * 0.6, 0.9), p(r + 0.7, 0.9), p(r + 1.15, 1.25), p(r + 1.3, 1.9), p(r + 1.3, 2.6)], 0.32, 8);
}

/** Exhaust fan on a frame with a gooseneck. */
export function gooseneck(F, s, t, h, { r = 0.34, H = 2.6, dir = 1 } = {}) {
  const p = (d, z) => [...F.pt(s, t + d * dir), h + z], M = F.P.M.use(LAYER.GALV, GAL);
  const pts = [p(0, 0.1), p(0, H - 0.7)];
  for (let i = 1; i <= 6; i++) { const a = (i / 6) * Math.PI; pts.push(p(0.75 - 0.75 * Math.cos(a), H - 0.7 + 0.75 * Math.sin(a))); }
  pts.push(p(1.5, H - 1.05));
  M.tube(pts, r, 9);
  M.use(LAYER.POWDER, FAN); F.M.box(s - 0.55, s + 0.55, h, h + 0.9, t - 0.55, t + 0.55, BOTTOM);
}

/** Row of condensing units: louvred boxes on a frame with two fan guards on top, side by side or (deep) one behind the other. */
export function condensers(F, s0, t0, h, n, { along = true, w = 1.7, d = 1.1, H = 1.75, gap = 0.35, stand = 0.25, color = '#8d969b', deep = false } = {}) {
  for (let i = 0; i < n; i++) {
    const s = s0 + (along ? i * (w + gap) : 0), t = t0 + (along ? 0 : i * (d + gap)), M = F.M;
    if (stand > 0.4) { M.use(LAYER.GALV, STEEL); for (const a of [s + 0.05, s + w - 0.13]) for (const b of [t + 0.05, t + d - 0.13]) M.box(a, a + 0.08, h, h + stand, b, b + 0.08, TOP | BOTTOM); M.box(s, s + w, h + stand - 0.1, h + stand, t, t + d, 0); } else M.use(LAYER.CONCRETE, '#b7b5b0').box(s - 0.1, s + w + 0.1, h, h + stand, t - 0.1, t + d + 0.1, BOTTOM);
    M.use(LAYER.LOUVER, color, 0.08).box(s + 0.05, s + w - 0.05, h + stand, h + H - 0.22, t + 0.05, t + d - 0.05, TOP | BOTTOM);
    M.use(LAYER.POWDER, '#d3d8da').box(s, s + w, h + H - 0.22, h + H, t, t + d, 0);
    for (const a of [s, s + w - 0.07]) for (const b of [t, t + d - 0.07]) M.box(a, a + 0.07, h + stand, h + H - 0.22, b, b + 0.07, TOP | BOTTOM);
    for (const q of [0.27, 0.73]) { const [x, y] = deep ? F.pt(s + w / 2, t + d * q) : F.pt(s + w * q, t + d / 2), r = Math.min(0.42, (deep ? d : w) * 0.22); M.use(LAYER.POWDER, '#59626a').cyl(x, y, h + H, h + H + 0.14, r, r, 12, { top: false }); M.use(LAYER.POWDER, '#1f2428').cyl(x, y, h + H + 0.06, h + H + 0.08, r * 0.95, r * 0.95, 12); }
  }
}

/** Air-handling unit: a long panelled box on a plinth with an intake hood. */
export function airHandler(F, s0, s1, t0, t1, h, { H = 2.1, color = '#c9ced1' } = {}) {
  const M = F.M;
  M.use(LAYER.CONCRETE, '#b7b5b0').box(s0 - 0.15, s1 + 0.15, h, h + 0.2, t0 - 0.15, t1 + 0.15, BOTTOM);
  M.use(LAYER.PANEL, color, 0.08).box(s0, s1, h + 0.2, h + H, t0, t1, BOTTOM);
  M.use(LAYER.LOUVER, '#79828a').box(s0 + 0.2, s0 + 1.5, h + 0.6, h + H - 0.3, t1, t1 + 0.04, BACK);
  plate(M.use(LAYER.GALV, STEEL), s0 + 0.1, s0 + 1.6, t1, h + H - 0.15, t1 + 0.7, h + H - 0.45, 0.05);
  M.use(LAYER.POWDER, TONE.alu).box(s0 - 0.04, s1 + 0.04, h + H, h + H + 0.06, t0 - 0.04, t1 + 0.04, BOTTOM);
}

/** Rectangular duct through (s, t, h) points with flanges. */
export function duct(F, pts, w = 0.8, d = 0.6, { flange = 2.4, color = GAL } = {}) {
  const path = pts.map(([s, t, h]) => [...F.pt(s, t), h]), M = F.P.M;
  const prof = (k) => [[w / 2 + k, -k], [w / 2 + k, d + k], [-w / 2 - k, d + k], [-w / 2 - k, -k], [w / 2 + k, -k]];
  M.use(LAYER.POWDER, color, 0.08).sweep(path, prof(0), { caps: false });
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.6) continue;
    M.use(LAYER.POWDER, '#9ba3a8');
    for (let q = Math.min(1, l / 2); q < l; q += flange) { const f = q / l, c = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f], e = [c[0] + ((b[0] - a[0]) / l) * 0.06, c[1] + ((b[1] - a[1]) / l) * 0.06, c[2]]; M.sweep([c, e], prof(0.05), { caps: true }); }
  }
}

/** Round duct or pipe through (s, t, h) points. */
export function pipe(F, pts, r = 0.12, { color = GAL, layer = LAYER.GALV, seg = 8, posts = 0, base = 0 } = {}) {
  const P = pts.map(([s, t, h]) => [...F.pt(s, t), h]);
  F.P.M.use(layer, color).tube(P, r, seg);
  if (!posts) return;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let q = posts / 2; q < l; q += posts) { const f = q / l, s = a[0] + (b[0] - a[0]) * f, t = a[1] + (b[1] - a[1]) * f, h = a[2] + (b[2] - a[2]) * f; F.M.use(LAYER.GALV, STEEL).box(s - 0.03, s + 0.03, base, h, t - 0.03, t + 0.03, TOP | BOTTOM); }
  }
}

/** Square roof hatch or low skylight. */
export function hatch(F, s, t, h, w = 1.6, d = 1.6, glass = false) {
  const M = F.M;
  M.use(LAYER.STUCCO, '#d9d8d3').box(s - w / 2, s + w / 2, h, h + 0.4, t - d / 2, t + d / 2, BOTTOM);
  M.use(glass ? LAYER.SKYLIGHT : LAYER.POWDER, glass ? '#9fb4ba' : '#8d8f8e').box(s - w / 2 - 0.05, s + w / 2 + 0.05, h + 0.4, h + 0.48, t - d / 2 - 0.05, t + d / 2 + 0.05, BOTTOM);
}

/** Cluster of slim white tanks on legs. */
export function tanks(F, s, t, h, n = 4, { r = 0.62, H = 3.4 } = {}) {
  for (let i = 0; i < n; i++) {
    const [x, y] = F.pt(s + (i % 2) * 1.7, t + Math.floor(i / 2) * 1.7), M = F.P.M;
    M.use(LAYER.POWDER, '#eceeee').cyl(x, y, h + 0.7, h + 0.7 + H, r, r, 14);
    M.use(LAYER.GALV, STEEL);
    for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4; M.cyl(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, h, h + 0.72, 0.05, 0.05, 5, { top: false }); }
  }
}

/** Tall white cabinet on a steel frame, as they stand in pairs on penthouses and stair towers; top is its upper edge. */
export function cabinet(F, s, t, h, top, { w = 1.15 } = {}) {
  const M = F.M, z = Math.max(h + 0.5, top - 2.45), k = w / 2, leg = (a, b) => M.box(s + a - 0.045, s + a + 0.045, h, z, t + b - 0.045, t + b + 0.045, TOP | BOTTOM);
  M.use(LAYER.POWDER, '#8b949a'); for (const a of [-k, k]) for (const b of [-k, k]) leg(a, b);
  M.box(s - k - 0.05, s + k + 0.05, z - 0.1, z, t - k - 0.05, t + k + 0.05, 0);
  if (z - h > 1.2) { const A = F.pt(s - k, t - k), B = F.pt(s + k, t - k), C = F.pt(s + k, t + k), D = F.pt(s - k, t + k); for (const [p, q] of [[A, B], [B, C], [C, D], [D, A]]) F.P.M.tube([[...p, h + 0.1], [...q, z - 0.12]], 0.03, 5, { caps: false }); }
  F.M.use(LAYER.POWDER, '#eef1f2').box(s - k, s + k, z, top - 0.1, t - k, t + k, TOP | BOTTOM).use(LAYER.POWDER, '#dfe4e6').box(s - k - 0.05, s + k + 0.05, top - 0.1, top, t - k - 0.05, t + k + 0.05, 0);
  F.M.use(LAYER.LOUVER, '#aeb6ba').box(s - k + 0.14, s + k - 0.14, z + 0.3, z + 1.1, t - k - 0.02, t + k + 0.02, TOP | BOTTOM | LEFT | RIGHT);
}

/** Fill a free roof rectangle with small equipment. `heavy`: laboratory exhaust, otherwise ordinary air conditioning. */
export function equipment(F, s0, s1, t0, t1, h, { heavy = false, free = () => true } = {}) {
  const R = () => F.P.M.rand(), W = t1 - t0;
  const put = (s, t, w, d, fn) => { if (s + w > s1 || t + d > t1 || !free(s, s + w, t, t + d)) return false; fn(); return true; };
  if (heavy) {
    const rows = Math.max(1, Math.floor(W / 5));
    for (let r = 0; r < rows; r++) {
      const t = t0 + 1.2 + (r * (W - 2.4)) / Math.max(1, rows - 0.4);
      for (let s = s0 + 1.5; s < s1 - 2; s += 3.6 + R() * 1.8) {
        const k = R();
        if (k < 0.34) put(s, t - 0.9, 2.6, 1.8, () => scrubber(F, s + 0.95, t, h, { r: 0.6 + R() * 0.35, H: 3 + R() * 1.8, dir: 1 }));
        else if (k < 0.62) put(s, t - 0.6, 1.2, 2.2, () => gooseneck(F, s + 0.6, t, h, { r: 0.24 + R() * 0.14, H: 2 + R() * 1.2, dir: R() < 0.5 ? 1 : -1 }));
        else if (k < 0.82) put(s, t - 0.8, 3.2, 1.6, () => airHandler(F, s, s + 3.0, t - 0.7, t + 0.7, h, { H: 1.4 + R() * 0.8 }));
        else put(s, t - 0.6, 3.9, 1.3, () => condensers(F, s, t - 0.55, h, 2));
      }
      if (r < rows - 1 && free(s0 + 1, s1 - 1, t + 1.6, t + 2.6)) duct(F, [[s0 + 1, t + 2.1, h + 0.5], [s1 - 1, t + 2.1, h + 0.5]], 0.7 + R() * 0.4, 0.55);
    }
  } else {
    for (let s = s0 + 1; s < s1 - 3; s += 4 + R() * 6) {
      const t = t0 + 1 + R() * Math.max(0, W - 4), k = R();
      if (k < 0.3) put(s, t, 5.8, 1.3, () => condensers(F, s, t, h, 3));
      else if (k < 0.52) put(s, t, 4.4, 1.8, () => airHandler(F, s, s + 4.2, t, t + 1.6, h));
      else if (k < 0.7) put(s, t, 1.8, 1.8, () => hatch(F, s + 0.9, t + 0.9, h, 1.5, 1.5));
      else ventPipe(F, s + 0.5, t + 0.5, h, 1 + R() * 0.4);
    }
  }
  for (let i = 0, n = Math.round(((s1 - s0) * W) / 90); i < n; i++) { const s = s0 + 1 + R() * (s1 - s0 - 2), t = t0 + 0.6 + R() * (W - 1.2); if (free(s - 0.2, s + 0.2, t - 0.2, t + 0.2)) ventPipe(F, s, t, h, 0.9 + R() * 0.4); }
}

// ------------------------------------------------------------------ laboratory plant as it stands on the academic wings
const DARK = '#565e64';
const flat = (F, pts, h) => pts.map(([s, t]) => [...F.pt(s, t), h]);

/** Penthouse over touching rectangles [s0, s1, t0, t1]: one outline with smooth grey walls under a roof slab that stands out from them, doors and louvres. */
export function penthouse(F, rects, h0, h1, { color = TONE.plant, lip = 0.28, open = false } = {}) {
  const M = F.P.M, H = h1 - h0;
  for (const r of rectUnion(rects)) {
    const ring = ccw(r.map(([s, t]) => F.pt(s, t)));
    M.use(LAYER.STUCCO, color, 0.06).sweep(ring, [[-0.012, h0], [-0.012, h1 - 0.34]], { closed: true }); // a little behind the walls of the building it may stand flush with
    M.use(LAYER.STUCCO, color).sweep(ring, [[-0.012, h1 - 0.34], [lip, h1 - 0.34], [lip, h1 + 0.08]], { closed: true });
    M.use(LAYER.POWDER, TONE.alu).sweep(ring, [[lip, h1 + 0.08], [lip, h1 + 0.2], [lip - 0.14, h1 + 0.2], [lip - 0.14, h1]], { closed: true });
    if (open) {
      M.use(LAYER.STUCCO, '#8d9498').sweep(ring, [[-0.2, h1 + 0.1], [-0.2, h1 - 2.6]], { closed: true }).use(LAYER.POWDER, TONE.alu).sweep(ring, [[lip - 0.14, h1 + 0.1], [-0.2, h1 + 0.1]], { closed: true });
      M.use(LAYER.SCREED, '#5b6062').cap(ring, [], h1 - 2.6);
      continue;
    }
    M.use(LAYER.SCREED, TONE.roof, 0.05).cap(ring, [], h1 + 0.01, { ang: Math.atan2(F.uy, F.ux) }).sweep(ring, [[lip - 0.12, h1 + 0.01], [0, h1 + 0.01]], { closed: true });
    // doors, wall louvres and pale panels on every longer wall
    for (let i = 0; i < ring.length; i++) {
      const G = Face.between(F.P, ring[i], ring[(i + 1) % ring.length]), L = G.len;
      for (let s = 1.2 + 2.2 * M.rand(); s < L - 2.9; s += 4.6 + 5 * M.rand()) {
        const k = M.rand();
        if (k < 0.42) {
          G.M.use(LAYER.POWDER, '#dfe2e2').box(s, s + 1.05, h0, h0 + 2.15, 0, 0.05, BACK | BOTTOM);
          G.M.use(LAYER.POWDER, '#8b949b').box(s + 0.86, s + 0.92, h0 + 0.95, h0 + 1.1, 0.05, 0.1, BACK);
          G.M.use(LAYER.POWDER, TONE.plantDark).box(s - 0.12, s + 1.17, h0 + 2.2, h0 + 2.28, 0, 0.5, BACK);
        } else if (k < 0.72 && H > 3) {
          G.M.use(LAYER.LOUVER, '#828c95').box(s, s + 2.5, h0 + H * 0.4, h0 + H * 0.74, 0, 0.09, BACK);
          G.M.use(LAYER.POWDER, TONE.alu).box(s - 0.06, s + 2.56, h0 + H * 0.74, h0 + H * 0.74 + 0.07, 0, 0.12, BACK).box(s - 0.06, s + 2.56, h0 + H * 0.4 - 0.07, h0 + H * 0.4, 0, 0.12, BACK);
        } else if (H > 3) G.M.use(LAYER.POWDER, '#ccd1d3').box(s, s + 1.9, h0 + H * 0.45, h0 + H * 0.76, 0, 0.05, BACK);
      }
    }
  }
  if (!open) for (const [a, b, c, d] of rects) for (let i = 0, n = Math.max(1, Math.round(((b - a) * (d - c)) / 150)); i < n; i++) if (b - a > 2 && d - c > 2) ventPipe(F, a + (0.1 + 0.8 * M.rand()) * (b - a), c + (0.1 + 0.8 * M.rand()) * (d - c), h1);
}

/** Raised round outlet with a cap. */
export function outlet(F, s, t, h, { r = 0.38, H = 2.2, color = '#dde1e2' } = {}) {
  const [x, y] = F.pt(s, t), M = F.P.M;
  M.use(LAYER.METAL, color).cyl(x, y, h, h + H, r, r, 12, { top: false }).cyl(x, y, h + H - 0.02, h + H + 0.34, r * 1.36, r * 1.36, 12, { top: false, bottom: true }).cyl(x, y, h + H + 0.34, h + H + 0.52, r * 1.36, r * 0.7, 12);
  M.use(LAYER.POWDER, '#9aa2a7').cyl(x, y, h + H * 0.45, h + H * 0.45 + 0.08, r + 0.05, r + 0.05, 12, { top: false });
}

const DUCT = '#c6cdd1', BAND = '#8f989d';

/** Two tall scrubbers side by side under one inverted-U bend: around distance d on the axis `at`. */
function twin(F, P, at, d, h, top) {
  const M = F.P.M, H = top - 1.75, g = 1.12, r = 0.8;
  for (const e of [-g, g]) {
    const [s, t] = at(d + e), [x, y] = F.pt(s, t);
    M.use(LAYER.CONCRETE, '#a9a8a3').cyl(x, y, h, h + 0.35, r + 0.2, r + 0.2, 12);
    M.use(LAYER.GLOSS, '#b6bec2').cyl(x, y, h + 0.35, h + H, r, r, 18, { top: false }).cyl(x, y, h + H, h + H + 0.45, r, 0.46, 18, { top: false });
    M.use(LAYER.POWDER, BAND); for (const k of [0.2, 0.46, 0.72, 0.98]) M.cyl(x, y, h + H * k - 0.05, h + H * k + 0.05, r + 0.05, r + 0.05, 18);
    M.use(LAYER.POWDER, '#e6e9ea').cyl(x, y, h + H * 0.56, h + H * 0.64, r + 0.03, r + 0.03, 18, { top: false });
  }
  const arc = [P(d - g, H + 0.3)]; for (let i = 0; i <= 8; i++) { const a = Math.PI - (i / 8) * Math.PI; arc.push(P(d + g * Math.cos(a), top - g - 0.42 + (g) * Math.sin(a) - 0.02)); } arc.push(P(d + g, H + 0.3));
  M.use(LAYER.GALV, DUCT).tube(arc, 0.44, 12);
  M.use(LAYER.POWDER, BAND); for (const e of [-g, g]) M.tube([P(d + e, H + 0.42), P(d + e, H + 0.5)], 0.5, 12);
}

/** Exhaust of one laboratory on a straight line from a to b. The kinds are listed in data/wing-plan.js (ROOFS, lines). */
export function exhaustLine(F, a, b, h, kind = 'a') {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), us = (b[0] - a[0]) / L, ut = (b[1] - a[1]) / L, at = (d) => [a[0] + us * d, a[1] + ut * d], P = (d, z) => [...F.pt(...at(d)), h + z], M = F.P.M;
  const run = (d0, d1, z, r) => { // round duct on saddles
    M.use(LAYER.GALV, DUCT).tube([P(d0, z), P(d1, z)], r, 10);
    for (let d = d0 + 0.5; d < d1 - 0.2; d += 1.7) { M.use(LAYER.POWDER, BAND).tube([P(d, z), P(d + 0.08, z)], r + 0.06, 10); const [s, t] = at(d + 0.8); if (d + 0.9 < d1) F.M.use(LAYER.GALV, STEEL).box(s - 0.3, s + 0.3, h, h + z - r + 0.05, t - 0.3, t + 0.3, TOP | BOTTOM); }
  };
  const fan = (d, H = 1.9) => { // square fan housing with an open top
    const [s, t] = at(d), B = F.M.use(LAYER.CONCRETE, '#bdbbb5').box(s - 0.95, s + 0.95, h, h + 0.22, t - 0.95, t + 0.95, BOTTOM);
    B.use(LAYER.PANEL, '#d9dddd').box(s - 0.8, s + 0.8, h + 0.22, h + H - 0.12, t - 0.8, t + 0.8, TOP | BOTTOM);
    for (const [p, q, c, e] of [[-0.86, 0.86, 0.66, 0.86], [-0.86, 0.86, -0.86, -0.66], [-0.86, -0.66, -0.66, 0.66], [0.66, 0.86, -0.66, 0.66]]) B.use(LAYER.POWDER, '#e8eaea').box(s + p, s + q, h + H - 0.18, h + H, t + c, t + e, BOTTOM);
    B.use(LAYER.POWDER, '#3d4449').box(s - 0.66, s + 0.66, h + H - 0.34, h + H - 0.28, t - 0.66, t + 0.66, BOTTOM);
  };
  const stack = (d, H, tone = '#98a1a6') => outlet(F, ...at(d), h, { r: 0.36, H: H - 0.5, color: tone });
  if (kind === 'a') { stack(0.6, 3.1); run(0.6, L - 0.9, 1.35, 0.34); fan(L * 0.4, 1.75); const [s, t] = at(L - 0.6); F.M.use(LAYER.GALV, '#c9cfd2').box(s - 0.7, s + 0.7, h + 0.2, h + 1.7, t - 0.7, t + 0.7, BOTTOM); } else if (kind === 'b') { stack(L - 0.2, 5.3); run(0.4, L - 0.2, 1.42, 0.36); fan(L * 0.72, 2.2); const [s, t] = at(0.5); F.M.use(LAYER.GALV, '#c9cfd2').box(s - 0.62, s + 0.62, h + 0.2, h + 1.8, t - 0.62, t + 0.62, BOTTOM); } else if (kind === 'c') {
    stack(0.7, 4.3); run(0.7, 3.8, 1.75, 0.38);
    const arc = []; for (let i = 0; i <= 9; i++) { const k = i / 9, d = 3.7 + (L - 4) * k; arc.push([...at(d), h + 2.2 * Math.sqrt(Math.max(0, 1 - Math.max(0, (k - 0.5) / 0.5) ** 2.4))]); }
    duct(F, arc, 1.5, 0.9, { flange: 1.25, color: '#c2cacf' });
  } else if (kind === 'f') { stack(L - 0.4, 4); run(0.9, L - 0.4, 1.7, 0.4); fan(1.1, 2.7); } else {
    const flip = kind === 'e', q = (d) => (flip ? L - d : d), D = 3; // measured from the end with the scrubbers
    twin(F, P, at, q(D), h, 7.4);
    const [u0, u1] = [q(D + 1.9), q(L - 0.4)]; run(Math.min(u0, u1), Math.max(u0, u1), 1.8, 0.42);
    fan(q(D + 4.2), 2.7); stack(q(L - 0.5), 2.7, '#dfe3e4');
    const [s, t] = at(q(D + 1.7)); F.M.use(LAYER.GALV, DUCT).box(s - 0.6, s + 0.6, h + 0.3, h + 2.4, t - 0.55, t + 0.55, BOTTOM);
  }
}

/** Scrubber vessel: grey-green cylinder with bands and a cone, on a plinth. */
export function vessel(F, s, t, h, { r = 0.8, H = 3.4 } = {}) {
  const [x, y] = F.pt(s, t), M = F.P.M;
  M.use(LAYER.CONCRETE, '#bdbbb5').cyl(x, y, h, h + 0.3, r + 0.18, r + 0.18, 12);
  M.use(LAYER.GLOSS, '#c6d0ca').cyl(x, y, h + 0.3, h + H, r, r, 18, { top: false }).cyl(x, y, h + H, h + H + 0.4, r, r * 0.4, 18, { top: false }).cyl(x, y, h + H + 0.35, h + H + 1, r * 0.4, r * 0.4, 12);
  M.use(LAYER.POWDER, '#a3aeab');
  for (const k of [0.24, 0.5, 0.76, 1]) M.cyl(x, y, h + H * k - 0.06, h + H * k + 0.04, r + 0.06, r + 0.06, 18);
}

/** Exhaust collector: a tall capped outlet between two fans, from which pale arms bend up and back to a cross pipe. w: half width, d: depth. */
export function collector(F, s, t, h, w, d, H, r) {
  const M = F.P.M, P = (a, b, z) => [...F.pt(s + a, t + b), h + z], pale = '#cbd5ce', z = Math.max(2.2, H * 0.58), k = Math.min(0.9, d * 0.35);
  outlet(F, s, t, h, { r: r + 0.1, H: H - 0.5, color: '#c4cec8' });
  M.use(LAYER.POWDER, pale);
  for (const g of [-1, 1]) {
    const arm = [P(g * w, 0.3, 0.75), P(g * w, 0.3, z - k)];
    for (let i = 1; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; arm.push(P(g * w, 0.3 - k + k * Math.cos(a), z - k + k * Math.sin(a))); }
    M.tube([...arm, P(g * w, -d, z)], r, 10);
    M.tube([P(g * w, 0.3, 0.8), P(g * (r + 0.2), 0.05, 0.8)], r * 1.05, 10); // inlet of the outlet
    M.tube([P(g * (w - 0.28), 0.5, 0.85), P(g * (w + 0.34), 0.5, 0.85)], r + 0.32, 14); // fan housing
    for (const q of [0.35, 0.62]) M.use(LAYER.POWDER, '#a7b2ad').tube([P(g * w, 0.3, z * q), P(g * w, 0.3, z * q + 0.09)], r + 0.05, 10).use(LAYER.POWDER, pale);
  }
  M.tube([P(-w - r * 0.4, -d, z), P(w + r * 0.4, -d, z)], r * 1.1, 10);
  for (const g of [-1, 1]) F.M.use(LAYER.GALV, STEEL).box(s + g * w - 0.05, s + g * w + 0.05, h, h + z - r, t - d - 0.05, t - d + 0.05, TOP | BOTTOM).use(LAYER.CONCRETE, '#b5b3ad').box(s + g * w - 0.6, s + g * w + 0.6, h, h + 0.28, t - 0.35, t + 1.2, BOTTOM);
}

/** Row of open bays in a penthouse wall: dark depth between posts. G lies in the wall. */
export function openBays(G, h0, h1) {
  const n = Math.max(1, Math.round(G.len / 4.2)), w = G.len / n;
  G.M.use(LAYER.POWDER, '#1f2529').rect(0, G.len, h0, h1, 0.015);
  G.M.use(LAYER.LOUVER, '#59646d').rect(0.3, G.len - 0.3, h0, h0 + 1.0, 0.03);
  for (let i = 0; i <= n; i++) G.M.use(LAYER.POWDER, TONE.plantDark).box(i * w - 0.16, i * w + 0.16, h0, h1, 0, 0.12, BACK | TOP | BOTTOM);
  G.M.use(LAYER.POWDER, TONE.plant).box(-0.16, G.len + 0.16, h1, h1 + 0.24, 0, 0.14, BACK);
}

/** Rectangular exhaust duct that starts with a round outlet and a wide silencer. */
export function exhaustRun(F, pts, h) {
  const [a, b] = pts, L = Math.hypot(b[0] - a[0], b[1] - a[1]), us = (b[0] - a[0]) / L, ut = (b[1] - a[1]) / L, at = (d, z) => [a[0] + us * d, a[1] + ut * d, h + z];
  outlet(F, a[0], a[1], h, { r: 0.52, H: 2.4, color: '#cdd7d0' });
  duct(F, [at(0.4, 0.55), at(5.6, 0.55)], 1.15, 1.05, { flange: 1.7, color: '#e2e6e8' });
  duct(F, [at(5.5, 0.72), ...pts.slice(1).map(([s, t]) => [s, t, h + 0.72])], 0.82, 0.68, { flange: 1.5, color: '#d3dadf' });
  const e = pts[pts.length - 1]; F.M.use(LAYER.POWDER, '#aab3b9').box(e[0] - 0.55, e[0] + 0.55, h, h + 1.1, e[1] - 0.55, e[1] + 0.55, BOTTOM);
  for (let d = 1; d < L; d += 2.6) { const p = at(d, 0); F.M.use(LAYER.GALV, STEEL).box(p[0] - 0.04, p[0] + 0.04, h, h + 0.6, p[1] - 0.5, p[1] + 0.5, TOP | BOTTOM); }
}

/** White air duct on legs. */
export function airDuct(F, w, h, pts, base) {
  const d = w * 0.78;
  duct(F, pts.map(([s, t]) => [s, t, base + h - d]), w * 1.12, d, { flange: 1.35, color: '#bdc4c9' });
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = w / 2 - 0.05;
    for (let q = 1.2; q < l - 0.4; q += 2.9) { const s = a[0] + ((b[0] - a[0]) * q) / l, t = a[1] + ((b[1] - a[1]) * q) / l, nx = ((b[1] - a[1]) / l) * k, ny = (-(b[0] - a[0]) / l) * k; for (const g of [-1, 1]) F.M.use(LAYER.GALV, STEEL).box(s + nx * g - 0.035, s + nx * g + 0.035, base, base + h - d + 0.02, t + ny * g - 0.035, t + ny * g + 0.035, TOP | BOTTOM); }
  }
}

const PRIMER = ['#6f4a40', '#c08448', '#67443b', '#c6cacd', '#7d564a', '#9ba2a7', '#bd8a55'];
/** Big duct of sheet steel that is only partly painted: pale sections beside others in red lead and orange, ribbed joints before the bends. */
export function primed(F, w, h, pts, base) {
  const path = flat(F, pts, base), M = F.P.M, k = w / 2, lo = h - 0.6 * w, prof = (e) => [[k + e, lo - e], [k + e, h + e], [-k - e, h + e], [-k - e, lo - e], [k + e, lo - e]];
  M.use(LAYER.POWDER, '#b6bcc0', 0.06).sweep(path, prof(0), { caps: true });
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1], [bx, by] = path[i], l = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / l, uy = (by - ay) / l, part = (q0, q1, tone, e) => M.use(LAYER.POWDER, tone, 0.08).sweep([[ax + ux * q0, ay + uy * q0, base], [ax + ux * q1, ay + uy * q1, base]], prof(e), { caps: true });
    const a = i > 1 ? k + 0.1 : 0.1, b = l - (i < path.length - 1 ? k + 0.1 : 0.1);
    for (let q = a; q < b - 0.4;) { const n = Math.min(b - q, 0.55 + 1.6 * M.rand()), t = M.rand(); if (t < 0.62) part(q + 0.03, q + n - 0.03, PRIMER[Math.floor(M.rand() * PRIMER.length)], 0.012); else if (t > 0.86) for (let z = q + 0.1; z < q + n - 0.1; z += 0.2) part(z, z + 0.08, '#5e3a30', 0.05); q += n; }
    for (let q = a + 0.6; q < b; q += 2.8) for (const g of [-1, 1]) M.at(ax + ux * q, ay + uy * q, ux, uy, base).use(LAYER.GALV, STEEL).box(-0.04, 0.04, 0, lo + 0.02, g * (k - 0.1) - 0.04, g * (k - 0.1) + 0.04, TOP | BOTTOM);
  }
}
/** The upright piece of such a duct between two roofs, with a ribbed bend on top. */
export function primedDrop(F, s0, s1, t0, t1, h0, h1) {
  F.M.use(LAYER.POWDER, '#b6bcc0', 0.06).box(s0, s1, h0, h1, t0, t1, 0).use(LAYER.POWDER, '#7d4233');
  for (let h = h1 - 0.12; h > h1 - 1.5; h -= 0.26) F.M.box(s0 - 0.04, s1 + 0.04, h - 0.09, h, t0 - 0.04, t1 + 0.04, 0);
}

/** Wide dark duct with pale flanges. */
export function plenum(F, w, H, pts, base) {
  const path = flat(F, pts, base), M = F.P.M, k = w / 2, lo = H > 1.6 ? H - 1.25 : 0.1, prof = (e) => [[k + e, lo - e], [k + e, H + e], [-k - e, H + e], [-k - e, lo - e], [k + e, lo - e]];
  M.use(LAYER.RUBBER, '#43494e', 0.06).sweep(path, prof(0), { caps: true });
  M.use(LAYER.POWDER, '#a5adb1');
  for (const p of along(path, 1.18)) {
    M.at(p[0], p[1], p[2], p[3], p[5]).box(-0.045, 0.045, H, H + 0.07, -k - 0.07, k + 0.07, BOTTOM).box(-0.045, 0.045, lo, H, k, k + 0.07, TOP | BOTTOM | BACK).box(-0.045, 0.045, lo, H, -k - 0.07, -k, TOP | BOTTOM | FRONT);
    if (lo > 0.5 && Math.round(p[4] / 1.18) % 3 === 1) M.box(-0.04, 0.04, 0, lo, k - 0.12, k - 0.04, TOP | BOTTOM).box(-0.04, 0.04, 0, lo, -k + 0.04, -k + 0.12, TOP | BOTTOM);
  }
}

/** Glass roof on a white frame over a stair hall: pale plinth, dark glass between white posts, a wide white rim. */
export function skylight(F, [s0, s1, t0, t1, H = 3], h) {
  const M = () => F.M, lo = Math.max(0.5, H - 1.9);
  M().use(LAYER.PANEL, '#dfe3e4').box(s0, s1, h, h + lo, t0, t1, TOP | BOTTOM);
  M().use(LAYER.POWDER, '#3b464c').box(s0 + 0.12, s1 - 0.12, h + lo, h + H - 0.2, t0 + 0.12, t1 - 0.12, TOP | BOTTOM);
  const m = M().use(LAYER.POWDER, TONE.white), n = Math.max(2, Math.round((s1 - s0) / 1.25)), k = Math.max(2, Math.round((t1 - t0) / 1.25));
  for (let i = 0; i <= n; i++) { const s = s0 + 0.06 + ((s1 - s0 - 0.12) * i) / n; for (const t of [t0 + 0.06, t1 - 0.06]) m.box(s - 0.05, s + 0.05, h + lo, h + H, t - 0.05, t + 0.05, TOP | BOTTOM); m.box(s - 0.035, s + 0.035, h + H - 0.06, h + H + 0.06, t0 + 0.1, t1 - 0.1, BOTTOM); }
  for (let i = 0; i <= k; i++) { const t = t0 + 0.06 + ((t1 - t0 - 0.12) * i) / k; for (const s of [s0 + 0.06, s1 - 0.06]) m.box(s - 0.05, s + 0.05, h + lo, h + H, t - 0.05, t + 0.05, TOP | BOTTOM); m.box(s0 + 0.1, s1 - 0.1, h + H - 0.06, h + H + 0.05, t - 0.035, t + 0.035, BOTTOM); }
  for (const [a, b, c, d] of [[s0 - 0.3, s1 + 0.3, t0 - 0.3, t0 + 0.22], [s0 - 0.3, s1 + 0.3, t1 - 0.22, t1 + 0.3], [s0 - 0.3, s0 + 0.22, t0 + 0.22, t1 - 0.22], [s1 - 0.22, s1 + 0.3, t0 + 0.22, t1 - 0.22]]) m.box(a, b, h + H - 0.22, h + H + 0.14, c, d, 0);
  M().use(LAYER.SKYLIGHT, '#647a7f').box(s0 + 0.15, s1 - 0.15, h + H - 0.04, h + H, t0 + 0.15, t1 - 0.15, BOTTOM | FRONT | BACK | LEFT | RIGHT);
}

/** Low roof light: a white kerb round grey-green panes; or, when higher, a plant room with a flat, weathered top. */
export function grille(F, [s0, s1, t0, t1, H = 1], h) {
  const M = () => F.M;
  if (H < 2) {
    M().use(LAYER.PANEL, TONE.white).box(s0, s1, h, h + H - 0.12, t0, t1, TOP | BOTTOM);
    M().use(LAYER.SKYLIGHT, '#71878c').box(s0 + 0.2, s1 - 0.2, h + H - 0.16, h + H - 0.1, t0 + 0.2, t1 - 0.2, BOTTOM | FRONT | BACK | LEFT | RIGHT);
    const m = M().use(LAYER.POWDER, TONE.slab);
    for (const [a, b, c, d] of [[s0 - 0.08, s1 + 0.08, t0 - 0.08, t0 + 0.28], [s0 - 0.08, s1 + 0.08, t1 - 0.28, t1 + 0.08], [s0 - 0.08, s0 + 0.28, t0 + 0.28, t1 - 0.28], [s1 - 0.28, s1 + 0.08, t0 + 0.28, t1 - 0.28]]) m.box(a, b, h + H - 0.12, h + H, c, d, 0);
    for (let s = s0 + 1.5; s < s1 - 0.9; s += 1.4) m.box(s - 0.035, s + 0.035, h + H - 0.12, h + H - 0.04, t0 + 0.25, t1 - 0.25, BOTTOM);
    return;
  }
  M().use(LAYER.LOUVER, '#6d777e').box(s0 + 0.08, s1 - 0.08, h, h + H - 0.35, t0 + 0.08, t1 - 0.08, TOP | BOTTOM);
  const p = M().use(LAYER.POWDER, TONE.plantDark); for (const s of [s0, s1 - 0.16]) for (const t of [t0, t1 - 0.16]) p.box(s, s + 0.16, h, h + H - 0.35, t, t + 0.16, TOP | BOTTOM);
  p.box(s0 - 0.12, s1 + 0.12, h + H - 0.35, h + H - 0.05, t0 - 0.12, t1 + 0.12, 0);
  M().use(LAYER.CONCRETE, '#8f8b84').box(s0 - 0.05, s1 + 0.05, h + H - 0.05, h + H, t0 - 0.05, t1 + 0.05, BOTTOM);
}

/** Red-brown steel gangway over the ducts, with steps at both ends; `deck` is the height of its floor. */
export function rustStair(F, w, deck, pts, base) {
  const level = deck < 0; deck = Math.abs(deck);
  const path = flat(F, pts, 0), all = along(path, 0.31), M = F.P.M, D = all[all.length - 1][4], up = Math.min(deck * 1.5, D * 0.42);
  const z = (d) => base + 0.15 + (deck - 0.15) * (level ? 1 : Math.min(1, Math.max(0, Math.min(d / up, (D - d) / (up * 0.8)))));
  M.use(LAYER.POWDER, '#9a5432');
  for (const p of all) M.at(p[0], p[1], p[2], p[3], 0).box(-0.14, 0.14, z(p[4]) - 0.05, z(p[4]), -w / 2, w / 2, BOTTOM);
  const key = along(path, 0.8);
  for (const g of [-1, 1]) {
    const line = (o) => key.map((p) => [p[0] + p[3] * g * (w / 2), p[1] - p[2] * g * (w / 2), z(p[4]) + o]);
    M.use(LAYER.POWDER, '#7f4529').tube(line(-0.08), 0.09, 5, { caps: false });
    M.use(LAYER.POWDER, '#b06a40').tube(line(1), 0.028, 5, { caps: false }).tube(line(0.52), 0.018, 5, { caps: false });
    for (let i = 0; i < key.length; i += 2) { const p = key[i], q = z(p[4]); M.at(p[0], p[1], p[2], p[3], 0).box(-0.025, 0.025, q > base + 0.9 && i % 4 === 0 ? base : q - 0.05, q + 1, g * (w / 2) - 0.025, g * (w / 2) + 0.025, TOP | BOTTOM); }
  }
}

/** Covered pipe trunk on legs: weathered sheet-metal casing with joints and a thinner pipe beside it. */
export function pipeRack(F, w, pts, base, { h = 1.32 } = {}) {
  const path = flat(F, pts, base), M = F.P.M, k = w * 0.32, o = w / 2 - k;
  for (const p of along(path, 2.7)) M.at(p[0], p[1], p[2], p[3], base).use(LAYER.GALV, STEEL).box(-0.03, 0.03, 0, h, -w / 2, -w / 2 + 0.06, TOP | BOTTOM).box(-0.03, 0.03, 0, h, w / 2 - 0.06, w / 2, TOP | BOTTOM).box(-0.03, 0.03, h - 0.07, h, -w / 2, w / 2, BOTTOM);
  const prof = (t, a, z0, z1) => [[t + a, z0], [t + a, z1 - 0.06], [t + a - 0.06, z1], [t - a + 0.06, z1], [t - a, z1 - 0.06], [t - a, z0], [t + a, z0]];
  M.use(LAYER.STUCCO, '#cbc5ba', 0.06).sweep(path, prof(-o, k, h, h + 0.48), { caps: true });
  M.use(LAYER.POWDER, '#a49d92'); for (const p of along(path, 1.25)) M.at(p[0], p[1], p[2], p[3], base).box(-0.025, 0.025, h + 0.02, h + 0.5, -o - k - 0.02, -o + k + 0.02, BOTTOM);
  M.use(LAYER.GALV, '#d5dadd').sweep(path, [[w / 2 - 0.02, h + 0.14], [w / 2 - 0.08, h + 0.27], [w / 2 - 0.2, h + 0.3], [w / 2 - 0.29, h + 0.2], [w / 2 - 0.27, h + 0.06], [w / 2 - 0.14, h], [w / 2 - 0.02, h + 0.14]]);
}

/** Row of evaporative coolers along s: braced dark frames with a slanted louvred hood. */
export function hoods(F, [s0, s1, t0, t1, top], h) {
  const n = Math.max(1, Math.round((s1 - s0) / 3.1)), w = (s1 - s0) / n;
  for (let i = 0; i < n; i++) {
    const a = s0 + i * w + 0.18, b = s0 + (i + 1) * w - 0.18, M = F.M, hm = h + (top - h) * 0.55, tm = t0 + (t1 - t0) * 0.42;
    M.use(LAYER.LOUVER, '#4d565d').box(a + 0.1, b - 0.1, h + 0.9, hm, t0 + 0.1, t1 - 0.1, TOP | BOTTOM);
    M.use(LAYER.LOUVER, '#474f55').quad([a, hm, t1], [b, hm, t1], [b, top, tm], [a, top, tm]).quad([b, hm, t0], [a, hm, t0], [a, top, tm - 0.6], [b, top, tm - 0.6]);
    M.use(LAYER.POWDER, '#6a747b').quad([a, hm, t0], [a, hm, t1], [a, top, tm], [a, top, tm - 0.6]).quad([b, hm, t1], [b, hm, t0], [b, top, tm - 0.6], [b, top, tm]).box(a, b, top - 0.05, top + 0.05, tm - 0.65, tm + 0.05, 0);
    M.use(LAYER.POWDER, '#8d979d');
    for (const s of [a, b - 0.1]) for (const t of [t0, t1 - 0.1]) M.box(s, s + 0.1, h, hm + 0.05, t, t + 0.1, TOP | BOTTOM);
    for (const z of [h + 0.8, hm - 0.05]) M.box(a, b, z, z + 0.1, t1 - 0.1, t1 + 0.01, 0).box(a, b, z, z + 0.1, t0 - 0.01, t0 + 0.1, 0);
    for (const t of [t0 + 0.03, t1 - 0.03]) { const p = F.pt(a + 0.05, t), q = F.pt(b - 0.05, t); F.P.M.use(LAYER.POWDER, '#8d979d').tube([[...p, h + 0.9], [...q, hm]], 0.045, 5, { caps: false }).tube([[...q, h + 0.9], [...p, hm]], 0.045, 5, { caps: false }); }
  }
}

/** Block of dark cooling units with two rows of fans on a pale deck. */
export function chillers(F, [s0, s1, t0, t1, top], h) {
  const m = F.M, L = s1 - s0, W = t1 - t0, long = L >= W, n = Math.max(1, Math.round((long ? L : W) / 1.55)), rows = Math.max(1, Math.round((long ? W : L) / 1.6));
  m.use(LAYER.GALV, STEEL);
  for (let s = s0 + 0.2; s <= s1; s += (L - 0.4) / Math.max(1, Math.round(L / 2.4))) for (const t of [t0 + 0.1, t1 - 0.2]) m.box(s - 0.06, s + 0.06, h, top - 0.4, t, t + 0.1, TOP | BOTTOM);
  m.use(LAYER.LOUVER, '#3f474d').box(s0 + 0.15, s1 - 0.15, h + 0.7, top - 0.45, t0 + 0.2, t1 - 0.2, TOP | BOTTOM);
  m.use(LAYER.POWDER, '#c6ccd0').box(s0, s1, top - 0.45, top - 0.12, t0, t1, BOTTOM).box(s0, s1, h + 0.55, h + 0.7, t0 + 0.05, t1 - 0.05, 0);
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
    const a = (i + 0.5) / n, b = (j + 0.5) / rows, [x, y] = F.pt(s0 + L * (long ? a : b), t0 + W * (long ? b : a)), r = Math.min(0.62, (Math.min(L, W) / rows) * 0.42);
    F.P.M.use(LAYER.POWDER, '#a9b1b6').cyl(x, y, top - 0.12, top + 0.08, r, r, 14, { top: false }).use(LAYER.POWDER, '#1f2428').cyl(x, y, top - 0.1, top + 0.01, r * 0.94, r * 0.94, 14);
  }
}

/** Square cooling unit with one big fan. */
export function cooler(F, [s0, s1, t0, t1, top], h) {
  const m = F.M, [x, y] = F.pt((s0 + s1) / 2, (t0 + t1) / 2), r = Math.min(s1 - s0, t1 - t0) * 0.4;
  m.use(LAYER.LOUVER, '#848d92').box(s0 + 0.1, s1 - 0.1, h + 0.5, top - 0.7, t0 + 0.1, t1 - 0.1, TOP | BOTTOM);
  m.use(LAYER.POWDER, '#a8b0b4').box(s0, s1, top - 0.7, top - 0.45, t0, t1, BOTTOM).box(s0, s1, h + 0.35, h + 0.5, t0, t1, 0);
  for (const s of [s0, s1 - 0.12]) for (const t of [t0, t1 - 0.12]) m.box(s, s + 0.12, h, top - 0.6, t, t + 0.12, TOP | BOTTOM);
  F.P.M.use(LAYER.POWDER, '#9aa3a8').cyl(x, y, top - 0.45, top, r, r, 20, { top: false }).use(LAYER.POWDER, '#23282c').cyl(x, y, top - 0.3, top - 0.18, r * 0.95, r * 0.95, 20);
  F.P.M.use(LAYER.POWDER, '#b6bec2').tube([[x - r, y, top], [x + r, y, top]], 0.03, 5).tube([[x, y - r, top], [x, y + r, top]], 0.03, 5);
}

export { fins };
