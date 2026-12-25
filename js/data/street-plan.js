// The three ring roads round the academic area: planting strips, cycle lanes, crossings, stopping bays, markings.
//
// Traced (map metres: x east, y north) in registered north-up views of the HKUST(GZ) 3D Gaussian Splatting tour
// (https://hkustgz-tour.dreamscrf.com/) and in the same views straightened along the roads: about 0.2 m across the road
// and 1 m along it. Used as a reference only: nothing from the capture is embedded. The carriageways themselves are in
// data/landscape.js.
//
// Keys are indices into GEO.roads. Distances run along the centre line in its own direction, `right` and `left` as seen
// that way. A side is a list of sections [from, to, profile, stretches with a planted verge]; elsewhere the cycle lane
// runs at the kerb and the pavement is wider by as much.
// profile   widths from the kerb outwards: verge, lane, walk, slot (dark drainage slabs), rest (pavement), track (running track);
//           red: the lane is a red running path
// crossings [x, y, kind, side]: kind 1 = with stop lines, a solid centre line and the speed limit on that side (+1 further along the road)
// bays      stopping bays: [from, to, side (1 right, -1 left), depth]
const CAMPUS = { verge: 1.7, lane: 2.2, walk: 3.4, slot: 0.7, rest: 1.2 }, OUTER = { verge: 2.5, lane: 2.3, walk: 2.6 }, TRACK = { verge: 1.7, lane: 2.4, walk: 1.7, slot: 0.25, rest: 0.95, track: 1.3 };
const PLAIN = { verge: 1.7, lane: 2.3, walk: 2.2, slot: 0.25 }, JOG = { verge: 1.6, lane: 1.3, walk: 2.6, slot: 0.25, red: true };
export const RINGS = {
  64: { // 内五路, south to north
    right: [[4, 512, TRACK, [[16, 34], [54, 80], [108, 306], [328, 351], [362, 397], [430, 497]]]],
    left: [[8, 346, CAMPUS, [[16, 45], [53, 61.5], [66, 74]]], [346, 512, PLAIN, [[362, 397], [404, 410], [430, 497]]]],
    crossings: [[65.5, -229, 0], [88.4, -201.6, 0], [171.1, -100.6, 0], [211.7, -0.5, 0], [234, 70.6, 0]], bays: [],
  },
  69: { // 内四路, south to north
    right: [[14, 384, CAMPUS, [[16, 66]]], [384, 494, PLAIN, [[430, 492]]]],
    left: [[14, 494, OUTER, [[43, 120], [130, 211], [219, 313], [321, 384], [430, 492]]]],
    crossings: [[-253.6, -54, 0], [-224.4, 27.4, 1, -1], [-189.4, 109.4, 1, 1], [-127.4, 189.5, 0]], bays: [[232, 263, 1, 3.4]],
  },
  63: { // 内六路, east to west
    right: [[4, 254, PLAIN, [[30, 95], [104, 121], [129, 146], [194, 206], [212, 234]]], [254, 336, PLAIN, []]],
    left: [[2, 98, PLAIN, [[4, 22], [30, 92]]], [98, 254, JOG, [[106, 121], [129, 204], [234, 250]]], [254, 336, PLAIN, [[268, 325]]]],
    crossings: [[503, -85, 0], [428, -20, 0]], bays: [[160, 191, 1, 4.6], [206, 233, -1, 3.6]],
  },
};
