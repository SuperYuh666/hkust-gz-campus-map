// What stands in the way of somebody walking outdoors, taken from what is drawn: whatever reaches into the space between knee and chest and is
// not a plant. Cars, posts, fences, tables, statues need not be told of one by one.
//
// The triangles of a piece of the campus are gone through once, when the walker comes near it: where one crosses that space, points every 12 cm
// along its edges go into a grid of squares. A round body comes no closer to any of them than half its width; between two points it dips
// by less than a centimetre, so it slides along a wall as if it were plain. (Buildings and beds have outlines besides, which know how high they
// are and where a door stands open: Campus.addBlocker. Rooms have a plan of their own: build/indoor.js.)
import { LAYER } from './materials/surfaces.js';
import { whole } from './build/divide.js';

const LOW = 0.5, HIGH = 1.55; // metres over the ground
const APART = 0.12, SQUARE = 0.5, NEAR = 60;
const SOFT = new Set(['GRASS', 'MEADOW', 'SHRUB', 'SOIL', 'TURF', 'FIELD'].map((k) => LAYER[k])); // one wades through a bed of shrubs

export class Bodies {
  /** `pieces`: the meshes of the campus in their cells (build/divide.js); their vertices are in its own coordinates. */
  constructor(pieces) {
    this.squares = new Map(); // points [x, y, x, y, …] of each square
    this.waiting = pieces.flatMap(({ geometry, cells }) => cells.filter(({ box }) => box.max.y > LOW && box.min.y < HIGH).map((c) => ({ geometry, box: c.box, runs: whole(c) })));
  }

  /** Metres from a place to the box round a piece. */
  away({ box: { min, max } }, x, y) { return Math.max(min.x - x, x - max.x, -max.z - y, y + min.z, 0); }

  /** Is something closer to (x, y) than r? */
  touch(x, y, r) {
    for (let i = this.waiting.length - 1; i >= 0; i--) if (this.away(this.waiting[i], x, y) < 1) this.read(this.waiting.splice(i, 1)[0]);
    const q = r * r;
    for (let i = Math.floor((x - r) / SQUARE), n = Math.floor((x + r) / SQUARE); i <= n; i++) for (let j = Math.floor((y - r) / SQUARE), m = Math.floor((y + r) / SQUARE); j <= m; j++) {
      const l = this.squares.get(i * 65536 + j); if (!l) continue;
      for (let k = 0; k < l.length; k += 2) { const u = l[k] - x, v = l[k + 1] - y; if (u * u + v * v < q) return true; }
    }
    return false;
  }

  /** Read ahead for a walker at (x, y), for `ms` milliseconds at most: the closest pieces first. */
  look(x, y, ms = 1.5) {
    const end = performance.now() + ms;
    while (this.waiting.length && performance.now() < end) {
      let best = -1, d = NEAR; for (let i = 0; i < this.waiting.length; i++) { const e = this.away(this.waiting[i], x, y); if (e < d) { d = e; best = i; } }
      if (best < 0) return;
      this.read(this.waiting.splice(best, 1)[0]);
    }
  }

  read({ geometry: g, runs }) {
    const pos = g.attributes.position.array, idx = g.index.array, surf = g.attributes.aSurf?.array, P = new Float64Array(16), Q = new Float64Array(16);
    for (const [from, to] of runs) for (let i = from; i < to; i += 3) {
      const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ha = pos[a + 1], hb = pos[b + 1], hc = pos[c + 1];
      if ((ha <= LOW && hb <= LOW && hc <= LOW) || (ha >= HIGH && hb >= HIGH && hc >= HIGH) || (surf && SOFT.has(surf[idx[i] * 4 + 3]))) continue;
      // the part of it between the two heights: corners [x, y, h]
      let n = 3; P[0] = pos[a]; P[1] = -pos[a + 2]; P[2] = ha; P[3] = pos[b]; P[4] = -pos[b + 2]; P[5] = hb; P[6] = pos[c]; P[7] = -pos[c + 2]; P[8] = hc;
      let p = P, q = Q;
      for (const [h, s] of [[LOW, 1], [HIGH, -1]]) {
        let m = 0;
        for (let k = 0; k < n; k++) {
          const u = k * 3, v = ((k + 1) % n) * 3, du = (p[u + 2] - h) * s, dv = (p[v + 2] - h) * s;
          if (du >= 0) { q[m++] = p[u]; q[m++] = p[u + 1]; q[m++] = p[u + 2]; }
          if (du * dv < 0) { const t = du / (du - dv); q[m++] = p[u] + (p[v] - p[u]) * t; q[m++] = p[u + 1] + (p[v + 1] - p[u + 1]) * t; q[m++] = h; }
        }
        n = m / 3; [p, q] = [q, p];
      }
      for (let k = 0; k < n; k++) { const u = k * 3, v = ((k + 1) % n) * 3, dx = p[v] - p[u], dy = p[v + 1] - p[u + 1], e = Math.max(1, Math.ceil(Math.hypot(dx, dy) / APART)); for (let j = 0; j < e; j++) this.put(p[u] + (dx * j) / e, p[u + 1] + (dy * j) / e); }
    }
  }

  put(x, y) {
    const k = Math.floor(x / SQUARE) * 65536 + Math.floor(y / SQUARE), l = this.squares.get(k); if (!l) { this.squares.set(k, [x, y]); return; }
    for (let i = 0; i < l.length; i += 2) if (Math.abs(l[i] - x) < 0.05 && Math.abs(l[i + 1] - y) < 0.05) return;
    l.push(x, y);
  }
}
