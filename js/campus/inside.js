// The rooms inside W1, W2 and between them as one: where one walks from the open into them and from one into the next, how they are
// picked, and what the cutaway view leaves of the buildings round them: a low grey block, as in an architect's section.
import { Mesher, LAYER } from '../build/mesher.js';
import { BODY } from '../build/indoor.js';
import { difference } from '../build/shape.js';
import { bbox, offsetRing, pointInRing } from '../geo-utils.js';
import { ccw } from './campus.js';

const KEY = 'HIGHBAY', CENTER = 'IADC', ROUND = ['W1', 'court', 'W2', 'LW1'], CUT = 3.1;

export function buildInside(C) {
  const { rooms, storeys, highbay } = C; if (!rooms?.length) return;
  const rings = rooms.flatMap((r) => r.rings), solids = [...ROUND, 'front'].map((k) => C.walkItems.get(k)).filter(Boolean), clear = [...rings, ...(C.recesses || [])]; // `recesses`: under the podium, but outside
  const round = [...solids, C.walkItems.get('HUB'), C.walkItems.get('LW2')].filter(Boolean), SEAM = 0.06, hem = rings.map((r) => { const ring = offsetRing(ccw(r), SEAM + 0.02); return { ring, b: bbox(ring) }; }), ways = [...(C.doorways || []), ...(C.recesses || [])];
  /** On the hem that the outlines below leave free round every room, but not on a way out: behind the walls, where nobody gets through unless a floor goes on there. */
  const behind = (x, y) => hem.some(({ ring, b }) => x > b.minX && x < b.maxX && y > b.minY && y < b.maxY && pointInRing(x, y, ring)) && round.some((s) => pointInRing(x, y, s.ring)) && !ways.some((r) => pointInRing(x, y, r));
  for (const key of [KEY, CENTER]) C.interiors.push({ key, contains: (x, y) => rooms.some((r) => r.contains(x, y)) || behind(x, y), floorAt: (x, y, z) => storeys.at(x, y, z) }); // all of them under either name: who walks in one wants no label of the other
  for (const it of round) it.holes.push(...[...rings, ...(C.doorways || [])].map((r) => offsetRing(ccw(r), BODY + SEAM))); // whoever walks is kept off these outlines by half their width

  // ---- the cutaway view: storeys that have been taken away cannot be picked either
  const M = new Mesher(), outlines = solids.map((s) => s.ring), low = new Mesher({ cap: 1024 }).use(0, '#ffffff').at(0, 0, 1, 0, 0), only = (m) => { m.visible = false; C.cutOnly.push(m); return m; };
  for (const q of difference(outlines, clear)) low.quad(...q.map(([x, y]) => [x, CUT, -y]));
  for (const r of outlines) for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5)), at = (k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
    let from = -1;
    for (let k = 0; k <= n; k++) { const m = at(k + 0.5), free = k < n && !outlines.some((o) => o !== r && pointInRing(m[0], m[1], o)) && !clear.some((o) => pointInRing(m[0], m[1], o)); if (free && from < 0) from = k; else if (!free && from >= 0) { M.use(LAYER.STUCCO, '#b9bec1').walls([at(from), at(k)], 0, CUT, { closed: false }); from = -1; } }
  }
  C.groups.buildings.add(only(M.mesh(C.mats.surface, { cast: false, name: 'cut:walls' })), only(low.mesh(C.cutMaterial, { cast: false, name: 'cut' })));
  for (const m of C.pickables) if ([...ROUND, 'LW2'].includes(m.userData.key)) C.cutaway.push(m);
  const prism = (key, ring, h) => { const P = new Mesher({ cap: 64 }), r = ccw(ring); P.walls(r, 0, h).cap(r, [], h); only(C.pickGeometry(key, P.geometry())); };
  ROUND.forEach((k) => { if (k !== 'court' && C.walkItems.has(k)) prism(k, C.walkItems.get(k).ring, CUT); });
  if (highbay) for (const r of [highbay.ring, highbay.porch]) prism(KEY, r, highbay.upper);
  if (C.iadc) prism(CENTER, C.iadc.ring, CUT + 0.05);
}
