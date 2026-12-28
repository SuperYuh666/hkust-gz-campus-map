// Where a walk towards a building or place begins: on open ground, as far off as its height asks for, with its foot in sight and no tree
// right in front of the eye.
import { pointInRing, distToRing, finder } from './geo-utils.js';

const TURNS = 48, REACH = 150;
/** First place (0 … 1) where the way from (x, y) to (u, v) meets an outline, or 2. */
function meets(x, y, u, v, ring) {
  let best = 2;
  const dx = u - x, dy = v - y;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ex = ring[i][0] - ring[j][0], ey = ring[i][1] - ring[j][1], n = dx * ey - dy * ex;
    if (Math.abs(n) < 1e-9) continue;
    const ax = ring[j][0] - x, ay = ring[j][1] - y, t = (ax * ey - ay * ex) / n, s = (ax * dy - ay * dx) / n;
    if (t >= 0 && t < best && s >= 0 && s <= 1) best = t;
  }
  return best;
}

/**
 * `app`: isWalkBlocked, treeClear, builder · (tx, ty): the place to look at · `key`: its feature · `from`: direction from there to where the camera
 * is now, so that one arrives on the side one was looking at · `sun`: direction to the sun, for a lit façade · `gate`: one arrives from outside.
 * Returns { x, y, yaw, pitch } or null.
 */
export function walkSpot(app, tx, ty, { key = null, from = null, sun = null, gate = false } = {}) {
  const C = app.builder, blocks = C.blocks.filter((b) => (key ? b.key === key : pointInRing(tx, ty, b.ring))), own = new Set([key, ...blocks.map((b) => b.key)].filter(Boolean));
  const top = blocks.reduce((m, b) => Math.max(m, b.top), 0) || 6, want = Math.min(46, Math.max(15, 1.25 * top)), walls = blocks.filter((b) => b.h0 < 4).map((b) => b.ring);
  const home = !gate && pointInRing(tx, ty, C.GEO.campus), roofs = (C.roofsAt ||= finder(C.solids.filter((q) => q.h1 > 2))), away = (x, y) => (walls.length ? walls.reduce((m, r) => Math.min(m, distToRing(x, y, r)), 1e9) : Math.hypot(x - tx, y - ty));
  const found = [];
  for (let i = 0; i < TURNS; i++) {
    const a = (i / TURNS) * 2 * Math.PI, ux = Math.sin(a), uy = Math.cos(a), side = (from ? (gate ? 2 : 0.3) * (ux * from[0] + uy * from[1]) : 0) + (sun ? 0.25 * (ux * sun[0] + uy * sun[1]) : 0);
    for (let d = 6; d < REACH; d += 4) {
      const x = tx + ux * d, y = ty + uy * d;
      if ((home && !pointInRing(x, y, C.GEO.campus)) || C.bare.some((r) => pointInRing(x, y, r)) || app.isWalkBlocked(x, y) || !app.treeClear(x, y) || roofs(x, y).some((q) => pointInRing(x, y, q.ring)) || C.GEO.water.some((w) => pointInRing(x, y, w.outer))) continue;
      const w = away(x, y); if (w < (gate ? 11 : 5)) continue;
      const free = C.walkBlockers.query(x, y).reduce((m, it) => (own.has(it.key) ? m : Math.min(m, distToRing(x, y, it.ring))), 10); if (free < 1.5) continue;
      found.push([side + 0.04 * free - 1.2 * Math.abs(Math.log2(w / want)) + (C.onGrass(x, y) ? 0 : 0.3), x, y]);
    }
  }
  found.sort((p, q) => q[0] - p[0]);
  let best = null;
  for (const [score, x, y] of found) {
    if (best && score <= best.score) break; // trees only take away
    const l = Math.hypot(tx - x, ty - y), end = walls.reduce((m, r) => Math.min(m, meets(x, y, tx, ty, r)), 1), seen = new Set();
    let shut = false, trees = 0;
    for (let s = 0; s <= l * end + 20 && !shut; s += 20) {
      const k = Math.min(s / l, end);
      for (const it of C.walkBlockers.query(x + (tx - x) * k, y + (ty - y) * k)) {
        if (seen.has(it)) continue;
        seen.add(it);
        if (it.top > 1.3 && !own.has(it.key) && meets(x, y, tx, ty, it.ring) < end - 0.01) { shut = true; break; }
      }
    }
    if (shut) continue;
    for (let s = 3; s < Math.min(60, l * end); s += 3) if (!app.treeClear(x + ((tx - x) * s) / l, y + ((ty - y) * s) / l, s < 24 ? 3.6 : 2.4)) trees += s < 24 ? 0.35 : 0.06;
    if (!best || score - trees > best.score) best = { score: score - trees, x, y, d: l };
  }
  return best && { x: best.x, y: best.y, yaw: Math.atan2(tx - best.x, ty - best.y), pitch: Math.min(0.16, Math.max(-0.03, 0.5 * Math.atan2(top * 0.4 - 1.7, best.d))) };
}
