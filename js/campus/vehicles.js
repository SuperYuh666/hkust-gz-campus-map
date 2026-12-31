// Cars, vans, a coach, box trucks, electric scooters and bicycles. Where they stand comes from the capture; the models are generic and mean no particular make.
//
// A body is a net of outlines that lie one over the other: sill, flank, shoulder, bonnet, foot of the windows, roof. All outlines have the
// same stations, so wheel arches, windows and lamps are nothing but patches of the net with a colour of their own, and light runs over it
// without a break. Every model is written once and stamped wherever one stands, its paint filled in on the way. From far away a plainer one takes its
// place (Mesher.away), made of a few of the same points: a thirteenth of the triangles.
import { LAYER, FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM } from '../build/facade.js';
import { Mesher, encodeColor } from '../build/mesher.js';

const PAINT = [LAYER.GLOSS, '#ff00ff'], GLASS = [LAYER.GLOSS, '#12171a'], BLACK = [LAYER.PLAIN, '#17191b'], TRIM = [LAYER.POWDER, '#202326'], TYRE = [LAYER.PLAIN, '#1b1c1e'], LAMP = [LAYER.GLOSS, '#7c878d'], RED = [LAYER.GLOSS, '#8c1512'], RIM = [LAYER.POWDER, '#989da0'];
const mix = (a, b, f) => a + (b - a) * f, step = (a, b, x) => { const f = Math.min(1, Math.max(0, (x - a) / (b - a))); return f * f * (3 - 2 * f); };
/** Height over a line of points [s, height]. */
const along = (list) => (s) => { let i = 1; while (i < list.length - 1 && s > list[i][0]) i++; const [a, b] = [list[i - 1], list[i]]; return mix(a[1], b[1], Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0])))); };

/**
 * Net over rows of points [s, h, t], smooth in both directions; a row that is listed twice makes an edge. A row runs so that the next one lies to
 * its left, seen from outside. paint(k, i): layer and colour of the patch between rows k, k + 1 and points i, i + 1, or null for a hole. `far`: the pairs of rows
 * [[k, l], …] and the points `cols` that are enough for the plainer version, with its own `paint`.
 */
function net(M, rows, paint, { closed = true, width = 1, far = null } = {}) {
  const K = rows.length, N = rows[0].length, seen = new Map(), E = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const at = (k, i) => rows[k][closed ? (i + N) % N : Math.min(N - 1, Math.max(0, i))];
  const vertex = (k, i, [layer, colour]) => {
    i = closed ? (i + N) % N : i; const id = `${k},${i},${layer}${colour}`; if (seen.has(id)) return seen.get(id);
    const a = k && rows[k - 1] !== rows[k] ? k - 1 : k, b = k < K - 1 && rows[k + 1] !== rows[k] ? k + 1 : k, u = E(at(k, i - 1), at(k, i + 1)), v = E(at(a, i), at(b, i)), p = at(k, i);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n); n = l > 1e-9 ? n.map((q) => q / l) : [0, 1, 0]; // where a roof closes
    M.grow(1, 0); const q = M.vert(p[0], p[1], p[2], n[0], n[1], n[2], p[0] + 0.7 * p[2], p[1] + 0.3 * p[2]); seen.set(id, q); return q;
  };
  for (let k = 0; k < K - 1; k++) if (rows[k] !== rows[k + 1]) for (let i = 0; i < N - (closed ? 0 : 1); i++) {
    const c = paint(k, i); if (!c) continue;
    M.use(...c); const a = vertex(k, i, c), b = vertex(k, i + 1, c), d = vertex(k + 1, i + 1, c), e = vertex(k + 1, i, c);
    M.grow(0, 6); M.idx.set([a, b, d, a, d, e], M.ni); M.ni += 6;
  }
  M.mark(width); if (!far) return M;
  M.away();
  for (const [k, l] of far.pairs) far.cols.forEach((i, q) => { const j = far.cols[q + 1] ?? N + far.cols[0], c = far.paint(k, (i + j) >> 1); M.use(...c); const a = vertex(k, i, c), b = vertex(k, j, c), d = vertex(l, j, c), e = vertex(l, i, c); M.grow(0, 6); M.idx.set([a, b, d, a, d, e], M.ni); M.ni += 6; });
  return M.mark(width).close();
}

/** Plain disc for a wheel far away. */
function disc(M, s, h, t, side, r, [layer, colour], n = 8) {
  M.use(layer, colour).grow(n, (n - 2) * 3); const b = M.nv;
  for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * Math.PI * 2; M.vert(s + r * Math.cos(a), h + r * Math.sin(a), t, 0, 0, side, r * Math.cos(a), r * Math.sin(a)); }
  for (let k = 1; k + 1 < n; k++) { M.idx.set(side > 0 ? [b, b + k, b + k + 1] : [b, b + k + 1, b + k], M.ni); M.ni += 3; }
  return M.mark(2 * r);
}

/** Body of rotation about an axle across the car: profile [radius, how far out], from the middle to the rim and back inwards; `side` 1 right, -1 left. */
function turned(M, s, h, t, side, profile, seg, [layer, colour]) {
  M.use(layer, colour).grow(profile.length * (seg + 1) * 2, profile.length * seg * 6);
  for (let j = 0; j + 1 < profile.length; j++) {
    const [r0, o0] = profile[j], [r1, o1] = profile[j + 1], l = Math.hypot(r1 - r0, o1 - o0) || 1, nr = -(o1 - o0) / l, no = (r1 - r0) / l, base = M.nv;
    for (let k = 0; k <= seg; k++) { const a = (k / seg) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); for (const [r, o] of [[r0, o0], [r1, o1]]) M.vert(s + r * c, h + r * q, t + side * o, nr * c, nr * q, no * side, r * c, r * q); }
    for (let k = 0; k < seg; k++) { const a = base + k * 2; M.idx.set(side > 0 ? [a, a + 1, a + 3, a, a + 3, a + 2] : [a, a + 3, a + 1, a, a + 2, a + 3], M.ni); M.ni += 6; }
  }
  return M.mark(2 * Math.max(...profile.map((p) => p[0])));
}

/** Wheel, its outer face at t: tyre, rim with spokes, a dark disc behind them. */
function wheel(M, s, t, side, r, rim, { wide = 0.2, spokes = 5, seg = 14 } = {}) {
  const q = r / 0.335;
  turned(M, s, r, t, side, [[0.232 * q, -0.012], [0.292 * q, 0], [r, -0.035], [r, 0.02 - wide], [0.27 * q, -wide]], seg, TYRE);
  turned(M, s, r, t, side, [[0, -0.09], [0.215 * q, -0.07]], seg, BLACK);
  turned(M, s, r, t, side, [[0.21 * q, -0.05], [0.214 * q, -0.022], [0.236 * q, -0.01]], seg, rim);
  M.use(...rim);
  for (let k = 0; k < spokes; k++) for (const e of [-1, 1]) { // pairs of spokes
    const a = ((k + 0.25) / spokes) * Math.PI * 2, b = a + e * 0.21, P = (g, d, o) => [s + Math.cos(g) * d, r + Math.sin(g) * d, t + side * o], w = 0.115, z = [P(a - 0.36 + e * 0.3, 0.05 * q, -0.02), P(b - w, 0.215 * q, -0.022), P(b + w, 0.215 * q, -0.022), P(a + 0.36 + e * 0.3, 0.05 * q, -0.02)];
    M.quad(...(side > 0 ? z : z.reverse()));
  }
  turned(M, s, r, t, side, [[0, -0.012], [0.055 * q, -0.018]], 8, rim);
}

/**
 * Cars. l, w: length and width; r: wheels; axles: rear, front; sill: height of the lower edge; lines: heights along the car of the rows above it (flank,
 * widest line, crease, shoulder); foot, head: front end, rear end, half width and heights of the windows' lower and upper edge; roof: its crown;
 * glass(i): is the i-th patch of the side, from the rear, a window? skirt: lower edge of black plastic; grille: an opening for the radiator.
 */
const SHAPES = {
  sedan: { l: 4.78, w: 1.86, r: 0.335, axles: [-1.36, 1.47], sill: 0.18, lines: [[[-2.4, 0.42], [2.4, 0.38]], [[-2.4, 0.66], [0, 0.62], [2.4, 0.53]], [[-2.4, 0.83], [0, 0.79], [1.5, 0.77], [2.4, 0.66]], [[-2.4, 0.99], [-2, 1.02], [-1.4, 0.98], [0, 0.94], [1, 0.93], [1.5, 0.89], [2, 0.81], [2.4, 0.73]]],
    foot: [0.98, -1.78, 0.735, [[-1.8, 1.05], [-1.2, 0.99], [0, 0.965], [1, 0.985]]], head: [0.12, -1.06, 0.55, [[-1.1, 1.35], [-0.4, 1.415], [0.12, 1.375]]], roof: 0.05, glass: (i) => i > 3 },
  suv: { l: 4.62, w: 1.88, r: 0.36, axles: [-1.3, 1.42], sill: 0.24, lines: [[[-2.4, 0.5], [2.4, 0.47]], [[-2.4, 0.76], [0, 0.74], [2.4, 0.62]], [[-2.4, 0.95], [0, 0.92], [1.5, 0.9], [2.4, 0.78]], [[-2.4, 1.1], [-1.4, 1.09], [0, 1.05], [1, 1.04], [1.5, 1.01], [2, 0.95], [2.4, 0.87]]],
    foot: [1, -2.12, 0.75, [[-2.2, 1.14], [-1.2, 1.11], [0, 1.075], [1, 1.09]]], head: [0.18, -1.74, 0.59, [[-1.8, 1.56], [-0.8, 1.62], [0.18, 1.57]]], roof: 0.06, glass: (i) => i > 0, skirt: true },
  hatch: { l: 4.22, w: 1.8, r: 0.335, axles: [-1.28, 1.35], sill: 0.19, lines: [[[-2.2, 0.43], [2.2, 0.4]], [[-2.2, 0.7], [0, 0.66], [2.2, 0.56]], [[-2.2, 0.88], [0, 0.84], [1.4, 0.82], [2.2, 0.71]], [[-2.2, 1.04], [-1.2, 1.02], [0, 0.98], [1, 0.97], [1.4, 0.94], [1.8, 0.87], [2.2, 0.79]]],
    foot: [1.02, -1.94, 0.71, [[-2, 1.08], [-1, 1.04], [0, 1], [1, 1.02]]], head: [0.2, -1.5, 0.55, [[-1.6, 1.46], [-0.6, 1.52], [0.2, 1.48]]], roof: 0.05, glass: (i) => i > 1, skirt: true },
  van: { l: 5.1, w: 1.94, r: 0.345, axles: [-1.5, 1.6], sill: 0.2, lines: [[[-2.6, 0.46], [2.6, 0.42]], [[-2.6, 0.76], [0, 0.72], [2.6, 0.62]], [[-2.6, 1], [0, 0.94], [1.6, 0.92], [2.6, 0.8]], [[-2.6, 1.14], [0, 1.1], [1.2, 1.08], [1.8, 1.04], [2.6, 0.93]]],
    foot: [1.62, -2.42, 0.8, [[-2.5, 1.17], [0, 1.12], [1.62, 1.13]]], head: [0.86, -2.24, 0.68, [[-2.3, 1.82], [-0.8, 1.87], [0.86, 1.82]]], roof: 0.05, glass: (i) => i > 1 },
  coach: { l: 12, w: 2.52, r: 0.5, axles: [-3.5, 3.6], sill: 0.32, lines: [[[-6, 0.6], [6, 0.56]], [[-6, 0.95], [6, 0.8]], [[-6, 1.2], [6, 0.98]], [[-6, 1.46], [6, 1.2]]],
    foot: [5.93, -5.9, 1.22, [[-6, 1.5], [5, 1.5], [5.9, 1.24]]], head: [5.62, -5.86, 1.17, [[-6, 2.96], [5.6, 2.98]]], roof: 0.34, glass: () => true, bent: 11 },
};


function model(type, { grille = true, rim = RIM, rails = false, dark = false } = {}) {
  const S = SHAPES[type], k = S.bent || 4.2, bow = (v) => (1 - Math.min(1, Math.abs(v)) ** k) ** (1 / k), M = new Mesher({ cap: 1600 }).close(), // k: how square the plan is
    L = S.l / 2, W = S.w / 2, open = S.r + 0.035, [rear, front] = S.axles;
  // stations: along the right side from the rear, across the front, back along the left side, across the rear
  const arch = [-0.96, -0.92, -0.6, 0, 0.6, 0.92, 0.96].map((q) => q * open), span = front - rear, mids = [0.12, 0.29, 0.325, 0.5, 0.68].map((q) => rear + open + q * (span - 2 * open));
  const side = [-0.87 * L, ...arch.map((q) => rear + q), ...mids, ...arch.map((q) => front + q), 0.87 * L], ends = [0.73, 0.45, 0, -0.45, -0.73], n = side.length;
  const stations = [...side.map((s) => ({ s, q: 1 })), ...ends.map((v) => ({ v, q: 1 })), ...side.slice().reverse().map((s) => ({ s, q: -1 })), ...ends.map((v) => ({ v: -v, q: -1 }))];
  /** An outline of the body: how far it stays behind the ends and the sides; h(s, right-hand station). */
  const ring = (f, b, w, h) => stations.map((o) => {
    if (o.v !== undefined) { const s = o.q * bow(o.v) * (L - (o.q > 0 ? f : b)); return [s, h(s), o.v * (W - w)]; }
    const u = Math.abs(o.s) / L, s = Math.sign(o.s) * (Math.abs(o.s) - (o.s > 0 ? f : b) * step(0.8, 0.87, u)); return [s, h(s), o.q * (W - w) * bow(u)];
  });
  /** An outline of the cabin. */
  const cabin = ([f, b, w], h, grow = 0) => stations.map((o) => {
    if (o.v !== undefined) { const s = bow(o.v) * (o.q > 0 ? f + grow : b - grow); return [s, h(s), o.v * (w + grow)]; }
    const u = o.s / L, s = u > 0 ? u * f : -u * b; return [s, h(s), o.q * (w + grow) * bow(u)];
  });
  const [flank, widest, crease, shoulder] = S.lines.map(along), foot = along(S.foot[3]), head = along(S.head[3]);
  const edge = (s) => { let h = S.sill; for (const a of S.axles) { const d = Math.abs(s - a); if (d < open * 0.95) h = Math.max(h, S.r + Math.sqrt(open * open - d * d)); } return h; }, over = (h, e) => (s) => Math.max(h(s), edge(s) + e);
  const r0 = ring(0.12, 0.14, 0.05, edge), r1 = ring(0, 0, 0.008, over(flank, 0.02)), r2 = ring(0.01, 0.02, 0, over(widest, 0.035)), slit = (s) => mix(widest(s), crease(s), s > 0 ? 0.52 : 0.4), rl = ring(0.022, 0.03, 0.005, over(slit, 0.042)), r3 = ring(0.05, 0.05, 0.016, over(crease, 0.05)), r4 = ring(0.17, 0.12, 0.1, shoulder), r5 = ring(0.32, 0.24, 0.165, (s) => shoulder(s) + 0.028);
  const g0 = cabin(S.foot, foot), g2 = cabin(S.head, head), g1 = g0.map((p, i) => { const q = g2[i], f = 0.52, d = Math.hypot(p[0], p[2] * 2) || 1; return [mix(p[0], q[0], f) + (0.045 * p[0]) / d, mix(p[1], q[1], f) + 0.012, mix(p[2], q[2], f) + (0.07 * p[2]) / d]; });
  const bonnet = r5.map((p, i) => { const q = g0[i]; return [mix(p[0], q[0], 0.5), mix(p[1], q[1], 0.5) + (Math.abs(stations[i].v ?? 1) < 0.8 && stations[i].q > 0 ? 0.025 : 0.004), mix(p[2], q[2], 0.5)]; });
  const g3 = g2.map(([s, h, t]) => [mix(s, -0.45, 0.14), h + S.roof * 0.7, t * 0.7]), g4 = g2.map(([s, h]) => [mix(s, -0.45, 0.35), h + S.roof, 0]);
  const rows = [r0, r1, r2, rl, r3, r4, r5, bonnet, g0, g0, g1, g2, g3, g4], skirt = S.skirt ? BLACK : PAINT, count = stations.length, plate = grille ? '#2a5ca8' : '#7fc79b';
  const place = (i) => (i < n - 1 ? ['side', i] : i < n + 4 ? (i === n - 1 ? ['front', 5] : ['front', Math.abs(i - n - 1.5)]) : i === n + 4 ? ['front', 5] : i < 2 * n + 4 ? ['side', 2 * n + 3 - i] : i === 2 * n + 4 || i === count - 1 ? ['rear', 5] : ['rear', Math.abs(i - 2 * n - 6.5)]);
  const corner = (i) => { const [where, j] = place(i); return where !== 'side' && j === 5; };
  net(M, rows, (k, i) => {
    const [where, j] = place(i);
    if (k > 8 && k < 11) return where !== 'side' ? (j === 5 && !S.bent ? PAINT : GLASS) : j === 9 || (type !== 'sedan' && j === 4) ? BLACK : S.glass(j) ? GLASS : PAINT; // pillars between the windows
    if (k > 10) return dark ? GLASS : PAINT;
    if (where === 'front') {
      if (k === 0) return j < 1 ? BLACK : skirt; // j: distance from the middle, 5 at the corners
      if (k === 1) return j < 2 && grille ? BLACK : PAINT;
      if (k === 3 && j > 1) return LAMP;
      return PAINT;
    }
    if (where === 'rear') return k === 0 ? BLACK : k === 3 && (j > 1 || !grille) ? RED : PAINT;
    if (k === 3 && j === n - 2 && !S.bent) return LAMP; if (k === 3 && j === 0) return RED;
    return k === 0 ? skirt : PAINT;
  }, { width: 1.4, far: { pairs: [...(S.skirt ? [[0, 1], [1, 2]] : [[0, 2]]), [2, 5], [5, 8], [9, 11], [11, 13]], cols: [0, 8, 10, 12, n - 1, n, n + 2, n + 4, n + 5, n + 13, n + 15, n + 17, 2 * n + 4, 2 * n + 5, 2 * n + 7, 2 * n + 9], paint: (k, i) => (k === 9 ? (corner(i) && !S.bent ? PAINT : GLASS) : k > 9 && dark ? GLASS : k ? PAINT : skirt) } });
  M.at(0, 0, 1, 0, 0);
  M.away().use(...BLACK).box(0.35 - L, L - 0.35, S.sill, S.sill + 0.1, 0.1 - W, W - 0.1, FRONT | BACK | LEFT | RIGHT | TOP); // (without a floor the light would fall through)
  for (const [c, l] of [[LAMP, [n - 1, n, n + 3, n + 4]], [RED, [2 * n + 4, 2 * n + 5, 2 * n + 8, 2 * n + 9]]]) { M.use(...c); for (const i of l) { const j = (i + 1) % count; M.quad(rows[3][i], rows[3][j], rows[4][j], rows[4][i]); } } // a hand's breadth before the plain flank
  M.use(LAYER.GLOSS, plate).box(L - 0.02, L + 0.012, flank(L) - 0.03, flank(L) + 0.1, -0.22, 0.22, FRONT | BACK | LEFT | TOP | BOTTOM).box(-L - 0.012, -L + 0.02, widest(-L) - 0.02, widest(-L) + 0.11, -0.22, 0.22, FRONT | BACK | RIGHT | TOP | BOTTOM);
  for (const t of [1, -1]) for (const a of S.axles) disc(M, a, S.r, t * (W * bow(a / L) + 0.01), t, S.r * 0.97, TYRE);
  M.close();
  for (const t of [1, -1]) {
    for (const a of S.axles) { // wheel and its housing
      const lip = r0.slice(a === rear ? 1 : n - 8, a === rear ? 8 : n - 1).map(([s, h, z]) => [s, h, z * t]), deep = lip.map(([s, h, z]) => [s, h, z - 0.3 * t]), z = deep[3][2], wall = [[a - open, 0.16, z], [a + open, 0.16, z], [a + open, S.r + open, z], [a - open, S.r + open, z]];
      net(M, t > 0 ? [deep, lip] : [lip, deep], () => BLACK, { closed: false, width: 0.4 }); M.use(...BLACK).quad(...(t > 0 ? wall : [wall[1], wall[0], wall[3], wall[2]]));
      wheel(M, a, t * (W * bow(a / L) - 0.022), t, S.r, rim);
    }
    // door joints and handles, drawn on the flank
    const flankAt = (s, k) => { const R = rows[k], q = R.slice(0, n), i = Math.max(1, q.findIndex((p) => p[0] >= s)), a = q[i - 1], b = q[i], f = (s - a[0]) / (b[0] - a[0] || 1); return [s, mix(a[1], b[1], f), t * (mix(a[2], b[2], f) + 0.004)]; };
    const doors = [mids[1] + 0.03, front - open - 0.07, rear + open + 0.06];
    M.use(LAYER.PLAIN, '#0c0d0e');
    for (const s of doors) for (let k = s === doors[2] ? 2 : 0; k < 5; k++) { const a = flankAt(s - 0.005, k), b = flankAt(s + 0.005, k), c = flankAt(s + 0.005, k + 1), d = flankAt(s - 0.005, k + 1); M.quad(...(t > 0 ? [a, b, c, d] : [b, a, d, c])); }
    M.use(...PAINT); for (const s of [doors[0] + 0.14, doors[2] + 0.16]) { const [, h, z] = flankAt(s, 4); M.box(s - 0.1, s + 0.1, h + 0.012, h + 0.036, Math.min(z, z + t * 0.022), Math.max(z, z + t * 0.022), 0); }
    { // mirrors on short arms
      const s = S.foot[0] * (S.bent ? 0.98 : 0.72), h = foot(s) + (S.bent ? 0.5 : 0.03), z = W + 0.03, from = M.nv;
      skin(M, [[s - 0.06, h + 0.005, h + 0.12, 0.085], [s, h - 0.005, h + 0.13, 0.095], [s + 0.07, h + 0.02, h + 0.105, 0.07]], (k) => (k ? PAINT : GLASS), { n: 8, flat: 3, width: 0.14, shut: true });
      for (let i = from; i < M.nv; i++) M.pos[i * 3 + 2] += t * z;
      M.use(...BLACK).box(s - 0.02, s + 0.04, h - 0.02, h + 0.02, Math.min(t * (W - 0.24), t * z), Math.max(t * (W - 0.24), t * z), 0);
    }
    if (rails) { M.use(...RIM).box(S.head[1] * 0.86, S.head[0] - 0.1, head(-0.5) + 0.02, head(-0.5) + 0.045, t * S.head[2] * 0.9 - 0.015, t * S.head[2] * 0.9 + 0.015, 0); }
  }
  M.use(...BLACK).box(-L + 0.5, L - 0.55, 0.15, S.sill + 0.12, -W + 0.32, W - 0.32, TOP);
  // number plates, left blank
  M.use(LAYER.GLOSS, plate).box(L - 0.02, L + 0.012, flank(L) - 0.03, flank(L) + 0.1, -0.22, 0.22, 0).box(-L - 0.012, -L + 0.02, widest(-L) - 0.02, widest(-L) + 0.11, -0.22, 0.22, 0);
  return pack(M.always());
}

/** Note which vertices wear the paint of the single car. */
function pack(M) {
  const mark = encodeColor(PAINT[1]), list = []; for (let i = 0; i < M.nv; i++) if (M.surf[i * 4] === mark[0] && M.surf[i * 4 + 1] === mark[1] && M.surf[i * 4 + 2] === mark[2]) list.push(i * 4);
  return { M, list: new Uint32Array(list) };
}
function stamp(M, { M: T, list }, paint) {
  const base = M.nv * 4, [r, g, b] = encodeColor(paint); M.stamp(T);
  for (const i of list) { M.surf[base + i] = r; M.surf[base + i + 1] = g; M.surf[base + i + 2] = b; }
}

const made = new Map(), once = (key, make) => { if (!made.has(key)) made.set(key, make()); return made.get(key); };
const hash = (a, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

const COATS = [ // dark, middle and light cars
  ['#16181a', '#101214', '#24282c', '#1c2d52', '#5a1218'], ['#7d8388', '#9da3a7', '#5c6367', '#2c4d86', '#7b705c', '#8d2024'], ['#eceeee', '#e8eaea', '#dfe2e2', '#c9cdcf'],
];
/** A car at (x, y) heading along `a`. `tone`: 0 dark, 1 middle, 2 light; `tint`: its measured colour. */
export function car(M, x, y, a, seed, { type = null, tone = 1, tint = null, z = 0 } = {}) {
  const u = hash(seed, 1), k = type || (u < 0.4 ? 'suv' : u < 0.56 ? 'hatch' : 'sedan'), electric = k !== 'van' && hash(seed, 9) < 0.45, dark = electric && hash(seed, 11) < 0.5, rim = hash(seed, 13) < 0.4 ? 1 : 0;
  const T = once(`${k}${electric}${dark}${rim}`, () => model(k, { grille: !electric, dark, rails: k === 'suv' && !electric, rim: rim ? [LAYER.POWDER, '#4b5054'] : RIM }));
  stamp(M.at(x, y, Math.cos(a), Math.sin(a), z), T, tint || COATS[tone][Math.floor(hash(seed, 2) * COATS[tone].length)]);
}

/** Coach of 12 m. */
export function coach(M, x, y, a, tint) { stamp(M.at(x, y, Math.cos(a), Math.sin(a), 0), once('coach', () => model('coach')), tint); }

/** Box truck: a panelled box behind a short cab. */
export function truck(M, x, y, a, paint = '#e4e7e7') {
  stamp(M.at(x, y, Math.cos(a), Math.sin(a), 0), once('truck', () => {
    const T = new Mesher({ cap: 700 }), W = 0.98; T.at(0, 0, 1, 0, 0);
    T.use(LAYER.PANEL, '#e9ebea').box(-3.1, 1.3, 0.92, 3.1, -1.08, 1.08, 0).use(...TRIM).box(-3.05, 2.7, 0.52, 0.92, -0.42, 0.42, TOP).box(-3.14, -3.08, 0.42, 0.56, -1.02, 1.02, 0);
    skin(T, [[1.42, 0.5, 2.12, W - 0.02], [1.72, 0.46, 2.2, W], [2.3, 0.46, 2.16, W], [2.86, 0.48, 1.3, W], [3.0, 0.52, 1.06, W - 0.05]], (k, i) => ((k === 4 && (i < 2 || i > 9)) || (k === 3 && (i === 2 || i === 9)) ? GLASS : i > 4 && i < 7 && k < 6 ? BLACK : PAINT), { n: 12, flat: 9, width: 1.4, shut: true });
    T.use(...BLACK).box(2.99, 3.05, 0.42, 0.62, -0.9, 0.9, 0).use(...LAMP); for (const t of [-1, 1]) T.box(2.98, 3.03, 0.68, 0.84, Math.min(t * 0.55, t * 0.86), Math.max(t * 0.55, t * 0.86), 0);
    T.use(LAYER.GLOSS, '#d9b23c').box(3.05, 3.062, 0.46, 0.6, -0.22, 0.22, 0);
    for (const s of [-2.05, 2.12]) for (const t of [1, -1]) wheel(T, s, t * 1.0, t, 0.41, [LAYER.POWDER, '#c9cccd'], { wide: s < 0 ? 0.5 : 0.25, spokes: 6 });
    return pack(T);
  }), paint);
}

/** Open electric cart: two benches one behind the other under a roof on thin posts, a wide windscreen, behind them a low bed with rails. */
export function buggy(M, x, y, a, paint = '#eef0ee') {
  stamp(M.at(x, y, Math.cos(a), Math.sin(a), 0), once('buggy', () => {
    const T = new Mesher({ cap: 900 }), W = 0.62; T.at(0, 0, 1, 0, 0); T.use(...TRIM).box(-1.8, 1.62, 0.26, 0.36, -0.5, 0.5, TOP);
    skin(T, [[0.98, 0.3, 0.46, W], [1.15, 0.3, 0.92, W], [1.42, 0.3, 0.86, W], [1.66, 0.32, 0.72, W - 0.05], [1.8, 0.4, 0.62, W - 0.14]], (k, i) => (i > 4 && i < 7 ? BLACK : PAINT), { n: 12, flat: 7, width: 0.9, shut: true });
    T.use(...PAINT).box(-0.62, 0.98, 0.34, 0.44, -W, W, BOTTOM).box(-1.82, -0.62, 0.34, 0.66, -W, W, BOTTOM).box(-0.62, -0.18, 0.44, 0.66, -W + 0.03, W - 0.03, BOTTOM).box(0.2, 0.62, 0.44, 0.66, -W + 0.03, W - 0.03, BOTTOM).use(LAYER.POWDER, '#b9bdbb').box(-1.78, -0.68, 0.66, 0.665, -W + 0.04, W - 0.04, BOTTOM);
    T.use(LAYER.FABRIC, '#3a3d40'); for (const s of [-0.6, 0.22]) T.box(s + 0.04, s + 0.44, 0.66, 0.76, -W + 0.06, W - 0.06, BOTTOM).box(s - 0.05, s + 0.06, 0.78, 1.16, -W + 0.06, W - 0.06, 0);
    T.use(...PAINT); const post = (l, r) => { for (const t of [-1, 1]) T.tube(l.map(([s, h, u]) => [s, -t * u, h]), r, 6); }; post([[1.3, 0.86, 0.57], [0.98, 1.84, 0.56]], 0.022); post([[-0.66, 0.6, 0.57], [-0.66, 1.84, 0.56]], 0.02); post([[0.16, 0.66, 0.58], [0.16, 1.84, 0.57]], 0.016);
    T.at(0, 0, 1, 0, 0).box(-0.82, 1.16, 1.84, 1.92, -0.64, 0.64, 0).use(...GLASS).quad([1.29, 0.88, 0.55], [1.29, 0.88, -0.55], [1.0, 1.8, -0.54], [1.0, 1.8, 0.54]).quad([1.27, 0.88, -0.55], [1.27, 0.88, 0.55], [0.98, 1.8, 0.54], [0.98, 1.8, -0.54]).use(...LAMP); for (const t of [-1, 1]) T.box(1.68, 1.77, 0.56, 0.66, Math.min(t * 0.3, t * 0.5), Math.max(t * 0.3, t * 0.5), 0);
    T.use(LAYER.POWDER, '#d6d9d7'); for (const h of [0.8, 0.94]) T.tube([[-0.7, 0.58, h], [-1.8, 0.58, h], [-1.8, -0.58, h], [-0.7, -0.58, h]], 0.014, 6); for (const [s, u] of [[-1.8, 0.58], [-1.25, 0.58], [-0.7, 0.58], [-1.8, -0.58], [-1.25, -0.58], [-0.7, -0.58], [-1.8, 0]]) T.tube([[s, u, 0.64], [s, u, 0.95]], 0.012, 5);
    T.use(...BLACK).tube([[0.98, 0.26, 0.8], [0.78, 0.26, 0.98]], 0.016, 6).tube(Array.from({ length: 15 }, (_, i) => { const g = (i / 14) * Math.PI * 2; return [0.76 + Math.sin(g) * 0.1, 0.26 + Math.cos(g) * 0.16, 1.0 + Math.sin(g) * 0.1]; }), 0.012, 5, { caps: false });
    for (const s of [-1.2, 1.32]) for (const t of [1, -1]) wheel(T, s, t * 0.56, t, 0.25, [LAYER.POWDER, '#c9cccd'], { wide: 0.17, spokes: 5 });
    return pack(T);
  }), paint);
}

// ------------------------------------------------------------------ electric scooters
/** Closed skin over cross-sections along s: [s, lower edge, upper edge, half width], `flat`: squareness. */
function skin(M, list, paint, { n = 10, flat = 2.6, width = 0.25, shut = false } = {}) {
  const row = ([s, a, b, w]) => Array.from({ length: n }, (_, i) => { const g = (i / n) * Math.PI * 2, c = Math.cos(g), q = Math.sin(g), e = 2 / flat; return [s, (a + b) / 2 + ((b - a) / 2) * Math.sign(c) * Math.abs(c) ** e, w * Math.sign(q) * Math.abs(q) ** e]; });
  if (shut) { const [a, b] = [list[0], list[list.length - 1]].map(([s, lo, hi, w]) => row([s, mix(lo, hi, 0.48), mix(lo, hi, 0.52), w * 0.04])), rows = list.map(row); return net(M, [a, rows[0], ...rows, rows[rows.length - 1], b], paint, { n, width }); }
  return net(M, list.map(row), paint, { width });
}
/** Bent sheet round the axle at (s, h): from angle a to b, `r` its radius. */
function guard(M, s, h, r, a, b, w, c) {
  const line = (t, q) => Array.from({ length: 7 }, (_, i) => { const g = mix(a, b, i / 6); return [s + (r - q) * Math.cos(g), h + (r - q) * Math.sin(g), t]; });
  net(M, [line(-w, 0.03), line(-w * 0.7, 0), line(w * 0.7, 0), line(w, 0.03)], () => c, { closed: false, width: 0.12 });
}

function rider({ box = false, lean = 0, steer = 0 } = {}) {
  const M = new Mesher({ cap: 900 }), R = 0.225, back = -0.6, fore = 0.63, SEAT = [LAYER.PLAIN, '#1a1b1c'];
  M.at(0, 0, 1, 0, 0).away(); // as it is seen from far away
  skin(M, [[-0.86, 0.52, 0.78, 0.07], [-0.55, 0.42, 0.83, 0.15], [-0.04, 0.27, 0.75, 0.15], [0.03, 0.23, 0.33, 0.15], [0.4, 0.23, 0.32, 0.14]], (k, i) => (i === 0 || i === 5 ? (k < 2 ? SEAT : TRIM) : PAINT), { n: 6 });
  M.use(...PAINT).box(0.34, 0.5, 0.28, 0.62, -0.17, 0.17, TOP).box(0.28, 0.42, 0.6, 1, -0.15, 0.15, 0).use(...TRIM).box(0.24, 0.3, 0.98, 1.03, -0.34, 0.34, 0);
  for (const s of [back, fore]) for (const t of [1, -1]) disc(M, s, R, t * 0.05, t, R, TYRE, 6);
  if (box) M.use(LAYER.POWDER, '#232628').box(-1.09, -0.76, 0.84, 1.14, -0.17, 0.17, 0);
  M.close();
  const tyre = [[0.12, -0.01], [0.17, 0], [R, -0.025], [R, -0.065], [0.17, -0.09], [0.12, -0.08]];
  for (const s of [back, fore]) { turned(M, s, R, 0.045, 1, tyre, 12, TYRE); for (const t of [1, -1]) turned(M, s, R, t * 0.045, t, [[0, 0.005], [0.075, -0.004], [0.123, -0.012]], 12, s === back ? [LAYER.POWDER, '#3c4043'] : RIM); }
  // carcass, running board, tail, seat
  M.use(...TRIM).box(-0.62, 0.02, 0.21, 0.34, -0.055, 0.055, TOP).box(-0.08, 0.42, 0.25, 0.3, -0.155, 0.155, 0);
  skin(M, [[-0.83, 0.6, 0.66, 0.03], [-0.77, 0.52, 0.735, 0.1], [-0.56, 0.45, 0.76, 0.145], [-0.3, 0.35, 0.73, 0.165], [-0.1, 0.29, 0.69, 0.155], [0.0, 0.29, 0.62, 0.12]], (k, i) => (i > 3 && i < 6 && k < 2 ? TRIM : PAINT));
  skin(M, [[-0.76, 0.75, 0.78, 0.05], [-0.68, 0.735, 0.845, 0.115], [-0.42, 0.72, 0.825, 0.15], [-0.14, 0.685, 0.775, 0.145], [0.03, 0.66, 0.72, 0.06]], () => SEAT, { flat: 3 });
  M.use(...RED).box(-0.835, -0.8, 0.6, 0.66, -0.07, 0.07, 0).use(LAYER.GLOSS, '#e6ebe7').box(-0.88, -0.87, 0.4, 0.54, -0.09, 0.09, 0).use(...TRIM).box(-0.87, -0.72, 0.5, 0.52, -0.03, 0.03, 0);
  M.use(LAYER.POWDER, '#5b6064'); for (const t of [-0.09, 0.09]) M.box(-0.93, -0.6, 0.775, 0.79, t - 0.008, t + 0.008, 0); M.box(-0.94, -0.925, 0.775, 0.79, -0.098, 0.098, 0);
  if (box) skin(M, [[-1.1, 0.88, 1.08, 0.13], [-1.07, 0.83, 1.14, 0.175], [-0.78, 0.83, 1.16, 0.185], [-0.74, 0.87, 1.11, 0.14]], () => [LAYER.POWDER, '#232628'], { flat: 5, shut: true });
  guard(M, back, R, 0.275, 1.2, 3.1, 0.065, TRIM);
  // leg shield: sections one over the other, lacquered in front, dark towards the rider
  const shield = [[0.3, 0.45, 0.1, 0.12], [0.42, 0.445, 0.115, 0.185], [0.62, 0.395, 0.12, 0.2], [0.83, 0.33, 0.106, 0.164], [0.905, 0.303, 0.097, 0.138], [0.95, 0.29, 0.085, 0.11], [0.99, 0.28, 0.02, 0.03]];
  net(M, shield.map(([h, s, d, w]) => Array.from({ length: 10 }, (_, i) => { const g = -Math.PI / 2 + (i / 10) * Math.PI * 2 + 0.3142, c = Math.cos(g), q = -Math.sin(g); return [s + (c > 0 ? d : 0.035) * c, h, w * Math.sign(q) * Math.abs(q) ** 0.75]; })), (k, i) => (k === 3 && (i === 1 || i === 2) ? LAMP : i < 5 || i === 9 ? PAINT : TRIM), { width: 0.3 });
  // what turns with the handlebar: written straight, then turned about the steering axis
  const from = M.nv;
  guard(M, fore, R, 0.27, 0.35, 2.5, 0.06, PAINT);
  const at = (s, h, t) => [s, -t, h];
  M.use(...RIM); for (const t of [-0.07, 0.07]) M.tube([at(fore, R, t), at(0.47, 0.56, t * 0.8)], 0.017, 5, { caps: false });
  M.use(...TRIM).tube([at(0.24, 1.0, -0.33), at(0.3, 1.03, -0.16), at(0.31, 1.0, 0), at(0.3, 1.03, 0.16), at(0.24, 1.0, 0.33)], 0.014, 5);
  M.use(LAYER.PLAIN, '#141516'); for (const t of [-1, 1]) M.tube([at(0.24, 1.0, t * 0.34), at(0.265, 1.012, t * 0.22)], 0.02, 6);
  for (const t of [-1, 1]) { // mirrors
    M.use(...TRIM).tube([at(0.29, 1.03, t * 0.17), at(0.25, 1.2, t * 0.25)], 0.007, 4, { caps: false }); M.at(0, 0, 1, 0, 0); const from2 = M.nv;
    skin(M, [[0.225, 1.17, 1.25, 0.05], [0.235, 1.155, 1.265, 0.065], [0.26, 1.18, 1.24, 0.04]].map(([s, a, b, w]) => [s, a, b, w]), () => TRIM, { n: 6, shut: true });
    for (let i = from2; i < M.nv; i++) M.pos[i * 3 + 2] += t * 0.26;
  }
  turn(M, from, steer, 0.31, 1);
  turn(M, 0, lean, 0, 0);
  return pack(M.always());
}
/** Turn everything written since vertex `from`: about an upright axis at s, or about the line the wheels stand on. */
function turn(M, from, a, s, upright) {
  const c = Math.cos(a), n = Math.sin(a), [i, j, o] = upright ? [0, 2, s] : [1, 2, 0];
  for (let q = from; q < M.nv; q++) for (const [A, w, z] of [[M.pos, 3, o], [M.nor, 4, 0]]) { const u = A[q * w + i] - z, v = A[q * w + j]; A[q * w + i] = z + u * c - v * n; A[q * w + j] = u * n + v * c; }
}

const LACQUER = ['#26292c', '#8c1d1f', '#dfe2e2', '#24507a', '#5f666b', '#c99a2e', '#dfe2e2', '#2c5a4c', '#c9b9a6'];
/** Electric scooter, as they stand in rows by the thousand: on its side stand or upright, some with a box behind. */
export function scooter(M, x, y, a, seed) {
  const box = hash(seed, 7) < 0.3, lean = Math.floor(hash(seed, 3) * 3);
  stamp(M.at(x, y, Math.cos(a), Math.sin(a), 0), once(`ride${box}${lean}`, () => rider({ box, lean: [0, -0.12, -0.14][lean], steer: [0, 0.45, -0.3][lean] })), LACQUER[Math.floor(hash(seed, 5) * LACQUER.length)]);
}

// ------------------------------------------------------------------ bicycles
/** Bicycle on its side stand, front to +s: one for hire, with a step-through frame, mudguards and a basket, or a mountain bike. */
function cycle({ hire = true, lean = 0.1, steer = 0, basket = '#17191b', white = false } = {}) {
  const M = new Mesher({ cap: 1500 }), R = hire ? 0.325 : 0.34, w = hire ? 0.019 : 0.027, back = -0.52, fore = 0.55, at = ([s, h, t = 0]) => [s, -t, h], tube = (c, r, l, n = 5) => M.use(...c).tube(l.map(at), r, n, { caps: false });
  const METAL = [LAYER.POWDER, '#a9aeb0'], DARK = [LAYER.PLAIN, '#17191b'], BODY = white ? [LAYER.GLOSS, '#e6e8e6'] : PAINT, both = (f) => { f(1); f(-1); };
  M.at(0, 0, 1, 0, 0);
  const hoop = (s) => { // tyre, rim, spokes, hub
    turned(M, s, R, w, 1, [[R - 0.04, -0.6 * w], [R - 0.018, 0], [R, -0.7 * w], [R, -1.3 * w], [R - 0.018, -2 * w], [R - 0.04, -1.4 * w]], 18, TYRE);
    turned(M, s, R, w, 1, [[R - 0.06, -0.8 * w], [R - 0.038, -0.5 * w]], 18, hire ? PAINT : METAL); turned(M, s, R, -w, -1, [[R - 0.06, -0.8 * w], [R - 0.038, -0.5 * w]], 18, hire ? PAINT : METAL); turned(M, s, R, 0, 1, [[R - 0.06, -0.012], [R - 0.06, 0.012]].reverse(), 18, hire ? PAINT : METAL);
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2, b = a + (k % 2 ? 0.5 : -0.5); tube(METAL, 0.0022, [[s + 0.02 * Math.cos(b), R + 0.02 * Math.sin(b), k % 2 ? 0.02 : -0.02], [s + (R - 0.055) * Math.cos(a), R + (R - 0.055) * Math.sin(a), 0]], 3); }
    M.at(0, 0, 1, 0, 0); both((t) => turned(M, s, R, 0.045 * t, t, [[0, 0.002], [0.022, 0], [0.026, -0.05]], 7, METAL));
  };
  hoop(back);
  // frame
  if (hire) { tube(BODY, 0.029, [[0.405, 0.84], [0.35, 0.64], [0.2, 0.44], [0.05, 0.36], [-0.06, 0.33]], 7); tube(BODY, 0.02, [[-0.05, 0.3], [-0.175, 0.76]], 6); if (white) tube(PAINT, 0.034, [[0.34, 0.62], [0.2, 0.445], [0.1, 0.39]], 7); }
  else { tube(PAINT, 0.02, [[0.4, 0.8], [-0.17, 0.75]], 6); tube(PAINT, 0.024, [[0.415, 0.75], [-0.05, 0.3]], 6); tube(PAINT, 0.018, [[-0.05, 0.3], [-0.19, 0.8]], 6); }
  both((t) => { tube(BODY, 0.01, [[-0.06, 0.31, 0.03 * t], [back, R, 0.055 * t]], 4); tube(BODY, 0.009, [[-0.165, hire ? 0.66 : 0.72, 0.02 * t], [back, R, 0.055 * t]], 4); });
  tube(METAL, 0.013, [[-0.17, 0.74], [-0.222, 0.9]], 5);
  skin(M, [[-0.375, 0.905, 0.945, 0.05], [-0.34, 0.9, 0.97, 0.088], [-0.22, 0.905, 0.955, 0.06], [-0.1, 0.905, 0.95, 0.022]], () => DARK, { n: 8, shut: true });
  // cranks, chain, stand
  M.use(...(hire ? PAINT : DARK)).box(-0.5, 0.03, 0.29, 0.355, 0.05, 0.062, 0).use(...METAL).box(-0.065, -0.035, 0.16, 0.33, 0.07, 0.085, 0).box(-0.065, -0.035, 0.31, 0.48, -0.085, -0.07, 0).use(...DARK).box(-0.1, 0, 0.145, 0.17, 0.085, 0.17, 0).box(-0.1, 0, 0.47, 0.495, -0.17, -0.085, 0);
  tube(METAL, 0.008, [[-0.4, 0.31, -0.05], [-0.46, 0.012, -0.2]], 4);
  if (hire) { guard(M, back, R, R + 0.028, 0.35, 3.0, 0.028, PAINT); M.use(...RED).box(back - R - 0.03, back - R - 0.005, R + 0.14, R + 0.2, -0.022, 0.022, 0).use(LAYER.GLOSS, '#dfe3e4').box(-0.5, -0.26, 0.335, 0.43, -0.075, -0.055, 0); } else M.use(LAYER.GLOSS, '#c9ced0').box(0.1, 0.27, 0.51, 0.57, -0.035, 0.035, 0);
  // what turns with the handlebar
  const from = M.nv; hoop(fore);
  if (hire) guard(M, fore, R, R + 0.028, 0.5, 2.75, 0.028, PAINT);
  both((t) => tube(hire ? BODY : METAL, hire ? 0.011 : 0.017, [[0.425, 0.74, 0.03 * t], [0.45, 0.68, 0.05 * t], [fore, R, 0.055 * t]], 5));
  tube(hire ? BODY : DARK, 0.018, [[0.43, 0.72], [0.385, 0.9]], 6); tube(METAL, 0.012, [[0.385, 0.9], [0.355, hire ? 1.03 : 0.98]], 5);
  tube(DARK, 0.011, hire ? [[0.2, 1.05, -0.28], [0.29, 1.07, -0.19], [0.36, 1.03, 0], [0.29, 1.07, 0.19], [0.2, 1.05, 0.28]] : [[0.32, 1, -0.33], [0.37, 0.99, -0.1], [0.37, 0.99, 0.1], [0.32, 1, 0.33]], 5);
  both((t) => tube(DARK, 0.017, hire ? [[0.19, 1.049, 0.29 * t], [0.255, 1.062, 0.22 * t]] : [[0.318, 1, 0.34 * t], [0.338, 0.996, 0.22 * t]], 6));
  if (hire) { // basket of bars
    const c = [LAYER.POWDER, basket], ring = (h, a, b, q) => [[a, h, -q], [b, h, -q], [b, h, q], [a, h, q], [a, h, -q]], lo = ring(0.72, 0.46, 0.68, 0.125), hi = ring(0.95, 0.42, 0.75, 0.17), mid = ring(0.84, 0.44, 0.715, 0.148);
    tube(c, 0.009, hi, 4); tube(c, 0.006, mid, 4); tube(c, 0.007, lo, 4); for (let k = 0; k < 4; k++) for (const f of [0, 0.25, 0.5, 0.75]) { const e = (l) => l[k].map((v, i) => mix(v, l[k + 1][i], f)); tube(c, 0.004, [e(lo), e(hi)], 3); }
    M.at(0, 0, 1, 0, 0).use(...c).box(0.46, 0.68, 0.716, 0.724, -0.125, 0.125, 0);
  }
  turn(M, from, steer, 0.44, 1); turn(M, 0, lean, 0, 0);
  return pack(M);
}
/** A bicycle as they stand about, its front to the direction `a`; `tint`: a mountain bike of that colour, otherwise one for hire in blue. */
export function bicycle(M, x, y, a, seed, tint = null, z = 0) {
  const steer = Math.floor(hash(seed, 11) * 3), blue = hash(seed, 13) < 0.4, white = !tint && hash(seed, 17) < 0.45;
  stamp(M.at(x, y, Math.cos(a), Math.sin(a), z), once(`cycle${tint ? 'm' : 'h'}${steer}${blue}${white}`, () => cycle({ hire: !tint, steer: [0, 0.4, -0.32][steer], basket: blue && !tint ? '#2b7fc6' : '#17191b', white })), tint || '#2b7fc6');
}
