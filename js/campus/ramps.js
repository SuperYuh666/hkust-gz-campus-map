// Open ramps that lead down to garages: a carriageway between two walls with a coping, a dark opening at its foot.
// Plans: DESCENT in data/boulevard-plan.js, RAMPS in data/site-plan.js. The straight ramp beside W4 is in garage.js.
import { LAYER, BACK, TOP, BOTTOM, Face, along } from '../build/facade.js';
import { spline, shift, strip, pathLength, place } from '../build/shape.js';
import { bbox, offsetRing, pointInRing } from '../geo-utils.js';
import { ccw } from './campus.js';
import { arrowShape } from './avenues.js';

const edge = (l, step) => spline(l, { step, straight: 99 });
const outline = (R) => ccw([...edge(R.left, 1.2), ...edge(R.right, 1.2).reverse()]);
/** What a ramp cuts out of the ground: up to the middle of its walls. */
export const rampHole = (R) => offsetRing(outline(R), 0.15);
/** Height of the carriageway s metres down its centre line. */
const levelAt = (L, s) => { for (let i = 1; i < L.length; i++) if (s <= L[i][0]) { const [a, x] = L[i - 1], [b, y] = L[i]; return x + ((y - x) * Math.max(0, s - a)) / (b - a); } return L[L.length - 1][1]; };
/** Nearest point of a line. */
function closest(l, p) {
  let best = [1e9, p];
  for (let i = 1; i < l.length; i++) { const [ax, ay] = l[i - 1], dx = l[i][0] - ax, dy = l[i][1] - ay, t = Math.min(1, Math.max(0, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy || 1))), q = [ax + dx * t, ay + dy * t], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < best[0]) best = [d, q]; }
  return best[1];
}

/**
 * line: centre line on the way down, left and right: inner edges of the walls, level: [metres, height] along the line,
 * wall: top of the walls, beam: [underside, top] of the beam over the opening, stripe: warning colours ('line': a yellow line) on it, arrows:
 * [metres, metres to the right, 1 down or -1 up, turn], wet: [from, to] darker stretch, sides: yellow lines along the
 * kerbs, lines: other yellow lines, columns: [x, y, height, width] of pillars that stand on the carriageway, dots: line
 * where the barriers open, roof: beams that lie on the walls [left end, right end, width], glass between them.
 */
export function openRamp(C, key, R) {
  const { wall, tint = '#7b787d', arrows = [], wet = [0, 0], columns = [], lines = [] } = R, P = C.part('', key), M = P.M, axis = spline(R.line, { step: 1, straight: 1e9 }), level = (s) => levelAt(R.level, s), len = pathLength(axis), DEEP = level(len);
  P.group = 'ground';
  const N = edge(R.left, 0.7), S = edge(R.right, 0.7), at = along(axis, 1), n = at.length - 1;
  const rows = at.map((p, i) => ({ p, h: level(p[4]), s: p[4], n: i === 0 ? N[0] : i === n ? N[N.length - 1] : closest(N, p), r: i === 0 ? S[0] : i === n ? S[S.length - 1] : closest(S, p) }));
  const v = (q, h) => [q[0], h, -q[1]];
  for (let i = 1; i <= n; i++) {
    const a = rows[i - 1], b = rows[i], w = Math.hypot(b.r[0] - b.n[0], b.r[1] - b.n[1]);
    M.use(LAYER.SCREED, a.s > wet[0] && a.s < wet[1] ? '#5d5b5f' : tint).at(0, 0, 1, 0, 0).quad(v(a.r, a.h), v(b.r, b.h), v(b.p, b.h), v(a.p, a.h), [[a.s, 0], [b.s, 0], [b.s, w / 2], [a.s, w / 2]]).quad(v(a.p, a.h), v(b.p, b.h), v(b.n, b.h), v(a.n, a.h), [[a.s, w / 2], [b.s, w / 2], [b.s, w], [a.s, w]]);
  }
  const line = (l, w, h = 0.014) => M.sweep(l, [[w / 2, h], [-w / 2, h]], { smooth: true });
  M.use(LAYER.MARK, '#e6c98c'); line(rows.slice(R.from || 1, -2).map((q) => [q.p[0], q.p[1], q.h]), 0.15);
  if (R.sides) for (const k of ['n', 'r']) line(rows.slice(1, -2).map((q) => { const d = Math.hypot(q[k][0] - q.p[0], q[k][1] - q.p[1]), f = (d - 0.5) / d; return [q.p[0] + (q[k][0] - q.p[0]) * f, q.p[1] + (q[k][1] - q.p[1]) * f, q.h]; }), 0.11);
  M.use(LAYER.MARK, '#e6c98c'); for (const l of lines) line(spline(l, { step: 0.5, straight: 1e9 }).map((p) => [p[0], p[1], level(place(axis, p))]), 0.15, 0.018);
  // arrows on both lanes, tilted with the slope
  for (const [s, t, dir, turn] of arrows) {
    const q = rows[s | 0].p, F = M.use(LAYER.MARK, '#e9e9e4').at(q[0] + q[3] * t, q[1] - q[2] * t, q[2] * dir, q[3] * dir, 0);
    for (const o of arrowShape(turn)) F.quad(...o.map(([a, b]) => [a, level(q[4] + a * dir) + 0.02, b]));
  }
  // walls with a coping, a low kerb at their foot; the inner side is to the right of both paths
  for (const [side, path] of [['n', N], ['r', S.slice().reverse()]]) {
    M.use(LAYER.CONCRETE, '#cfcdc7').sweep(path, [[0, DEEP - 0.6], [0, wall - 0.1]], { smooth: true }).sweep(path, [[-0.34, wall - 0.1], [-0.34, -0.12]], { smooth: true });
    M.use(LAYER.GRC, '#e4e2dc').sweep(path, [[0.05, wall - 0.1], [0.05, wall], [-0.39, wall], [-0.39, wall - 0.1]], { smooth: true, caps: true });
    const foot = rows.map((q) => [...q[side], q.h]); if (side === 'r') foot.reverse();
    M.use(LAYER.CONCRETE, '#d9d6cf').sweep(foot, [[0.32, -0.02], [0.32, 0.13], [0, 0.13]], { smooth: true });
    if (R.rail) { M.use(LAYER.POWDER, '#3c4144').sweep(path.map((p) => [...p, 0]), [[-0.14, wall + 0.24], [-0.14, wall + 0.3], [-0.2, wall + 0.3], [-0.2, wall + 0.24]], { closed: false, caps: true }); for (const p of along(path, 1.6, { inset: 0.2 })) M.at(p[0] - p[3] * 0.17, p[1] + p[2] * 0.17, p[2], p[3], 0).box(-0.03, 0.03, wall, wall + 0.24, -0.03, 0.03, TOP | BOTTOM); }
    if (R.lamps) for (const q of rows) if (q.s % 4 < 1 && q.s > 5 && q.s < len - 2) { const [x, y] = q[side], a = Math.atan2(q.p[1] - y, q.p[0] - x), F = M.at(x, y, Math.cos(a), Math.sin(a), 0), h = q.h + 0.75; F.use(LAYER.POWDER, '#55595b').box(0, 0.04, h - 0.13, h + 0.13, -0.13, 0.13, 0).use(LAYER.GLOW, '#ffe9c4').box(0.03, 0.055, h - 0.08, h + 0.08, -0.08, 0.08, 0); }
    C.addBlocker(ccw([...path, ...shift(path, -0.34).reverse()]), 0, C.walkBlockers, [], { top: wall });
  }
  for (const [p, q] of [[N[0], N[1]], [S[0], S[1]]]) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), k = p === N[0] ? -0.17 : 0.17, u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; M.use(LAYER.CONCRETE, '#cfcdc7').at(p[0] + u[1] * k, p[1] - u[0] * k, u[0], u[1], 0).box(-0.02, 0.02, -0.1, wall - 0.1, -0.17, 0.17, TOP | BOTTOM); }
  // grating across the mouth
  { const F = Face.between(P, N[0], S[0]); F.M.use(LAYER.GALV, '#8b8f92').box(0, F.len, 0, 0.045, -0.25, 0.25, BOTTOM).use(LAYER.POWDER, '#3a3c3e').box(0.1, F.len - 0.1, 0.04, 0.05, -0.15, 0.15, BOTTOM); }
  if (R.dots) { const [[ax, ay], [bx, by]] = R.dots, d = Math.hypot(bx - ax, by - ay); M.use(LAYER.MARK, '#e9e9e4'); for (let t = 0.15; t < d; t += 0.45) { const x = ax + ((bx - ax) * t) / d, y = ay + ((by - ay) * t) / d; M.at(x, y, (bx - ax) / d, (by - ay) / d, level(place(axis, [x, y]))).box(-0.13, 0.13, 0, 0.018, -0.13, 0.13, BOTTOM); } }
  if (R.roof) {
    for (const [a, b, w] of R.roof) { const F = Face.between(P, a, b); F.M.use(LAYER.POWDER, '#eceeed').box(-0.1, F.len + 0.1, wall - 0.12, wall + 0.2, -w / 2, w / 2, 0); }
    strip(P.T.use(0, '#c9d8d6'), [N[N.length - 1], ...R.roof.map((q) => q[0])], [S[S.length - 1], ...R.roof.map((q) => q[1])], wall + 0.09);
  }
  // opening: a beam, darkness behind
  const E = Face.between(P, N[N.length - 1], S[S.length - 1]), L = E.len, [low, top] = R.beam;
  E.M.use(LAYER.CONCRETE, '#c9c7c1').box(-0.34, L + 0.34, low, top - 0.05, -0.4, 0, BOTTOM | TOP).use(LAYER.GRC, '#e4e2dc').box(-0.4, L + 0.4, top - 0.1, top, -0.45, 0.05).use(LAYER.POWDER, '#0f1113').rect(0, L, DEEP, low, -0.3).use(LAYER.POWDER, '#1a1c1e').rect(0, L, low - 0.01, low, -0.2);
  if (R.stripe === 'line') E.M.use(LAYER.POWDER, '#d9ae4c').box(0, L, low + 0.05, low + 0.14, 0, 0.02, BACK);
  else if (R.stripe) for (let u = 0, i = 0; u < L; u += 0.5, i++) E.M.use(LAYER.POWDER, i % 2 ? '#26282a' : '#dcae42').box(u, Math.min(L, u + 0.5), low, low + 0.22, 0, 0.03, BACK);
  C.addBlocker(ccw([E.pt(0, 0.3), E.pt(L, 0.3), E.pt(L, -0.4), E.pt(0, -0.4)]), 0, C.walkBlockers, [], { top });
  for (const [x, y, h, w] of columns) { M.use(LAYER.STUCCO, '#cbc5ba').at(x, y, 1, 0, 0).box(-w / 2, w / 2, DEEP, h, -w / 2, w / 2, TOP | BOTTOM); C.addBlocker([[x - w / 2, y - w / 2], [x + w / 2, y - w / 2], [x + w / 2, y + w / 2], [x - w / 2, y + w / 2]], 0, C.walkBlockers, [], { top: 3 }); }
  const ring = outline(R), hole = rampHole(R), b = bbox(hole);
  C.interiors.push({ key, contains: (x, y) => pointInRing(x, y, ring), floorAt: (x, y) => level(place(axis, [x, y])) });
  C.noTrees.insertBox(b.minX, b.minY, b.maxX, b.maxY, { ring: hole });
  C.paved.push({ ring: hole, holes: [] });
}
