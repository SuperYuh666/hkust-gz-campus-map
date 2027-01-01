// Measured plan of the ways that close the rounds on the ground floor beside the High Bay: the corridor along the west wall of the hall, from the door before W1's portal past a glass door
// and W2's portal to the lounge of W2 (WESTWAY); W2's corridor with the laboratories behind that portal, and the passage from it back to the corridor of W1 (LABS).
//
// Source, looked at and measured only (nothing of it ships with this app): a video of one walk through all of them, taken for this map on 31 December 2026. Method: structure from
// motion of its stills with a fixed lens (COLMAP) in six pieces, each turned upright by the vertical edges in it and made level by its own floor and ceiling; floors, ceilings and walls
// were then unrolled from the stills and read. The scale comes from what repeats: slabs of 0.6 m in the floor of the corridor beside the hall, tiles of 1.2 m in the other ceilings.
// The pieces were laid on what the map had already: both portals, the doors of the hall, the lounge, the bay before the laboratory of materials (highbay-plan.js, link-plan.js).
// What is not as measured: the corridor beside the hall is 38.6 m long by its slabs and 40.4 m here, spread evenly, because the fronts of both wings stand fixed; its slight bends follow
// the wall of the hall instead of its own (at most 0.5 m aside); W2's corridor lost about 2 m between the shutter and the wall with the map, where it was seen from afar only. Among
// neighbours the error is about 0.1 m. Not seen, so estimated: doors in recesses that were passed too close, everything behind doors and most windows, the east end of the recess at the map.
// All places are [s, t] in the frame of W2 (s outwards, t north) and heights over the floor, if nothing else is said.

export const WESTWAY = {
  floor: 0.1, ceiling: 3.42,
  // walls from south to north: towards the closed rooms between the wings, from the corner of W1's portal; towards the hall, `thick` from its face. The door across stands at the first bend, that of the lounge at the end
  west: [[47.44, -32.7], [48.64, -24], [49.38, -15.42], [49.38, 6.49]], east: [[44.7, -35.17], [46.47, -23.3], [47.03, -18.33], [47.25, -14.95], [47.28, -12.36], [47.39, -12.36], [47.41, 6.49]], thick: 0.25,
  // before the front of W2's portal the panels of the west wall stand 0.14 m out, north of the hall's second door those of the east wall 0.11 m: both ends are closed by a pale sheet
  joint: 1.24, // of the panels, as high as the sills of the windows
  doors: [[-34.43, -32.65, 2.18], [-14.9, -13.25, 2.16]], // of the hall [t0, t1, head]
  // windows in the west wall [t0, t1, sill, head, posts, blind close behind it]
  windows: [[-32.1, -28.47, 1.24, 3.03, [-30.77, -29.58], 0], [-20.7, -15.8, 1.24, 3.03, [-19.75, -18.5, -17.18], 1]],
  across: { leaf: 2.46, head: 2.55, post: 0.07 }, // white glass door between the two parts, a pane over it: its east leaf stands open towards the south
  end: { s: [47.42, 49.36], to: [47.4, 49.42], leaf: 2.4, head: 2.5 }, // glass door of the lounge: its frame, the sides of the short way behind it; both leaves stand open towards the lounge
  hydrants: [[-26.86, -25.98], [0.6, 1.38]], bells: [-25.66, 1.47], handles: [-26, 0.64], // on the west wall
  signs: [['E', -20.2], ['E', -12.76], ['E', -4.5], ['E', 2.74]], switch: [-12.95, 1.42], box: [-15.26, 2.11], // low signs of the way out; switch and a small box beside the door of the hall
  // two eight-sided recesses in the west wall, lined with dark metal, a line of warm light round behind their edge; in them stand white framed panels [t0, t1] whose fronts stay `front` behind the wall. How far the
  // corners are cut, along and up. That they go in and do not stand out shows where the sight lines from the south and from the north to the same edge meet: on the wall itself (0.05 m)
  displays: [{ t: [1.71, 6.05], z: [0.61, 2.7], panels: [[2.13, 5.68]] }, { t: [-11.46, 0.12], z: [0.61, 2.7], panels: [[-11.03, -5.55], [-5.12, -0.27]] }], cut: [0.96, 0.6], deep: 0.21, front: 0.11,
  plan: [-12.72, -12.03, 1.25, 2.24], // board with a plan of the building
  // white tubs with facets in a row along the wall: place, foot, widest part and its height towards the corridor and the wall, opening and its height, plants [sort, aside, along]
  planters: [
    { at: [49.19, -12.21], foot: [0.31, 0.42], belly: [0.43, 0.54, 0.17, 0.25], rim: [0.32, 0.42, 0.34], plants: [[0, 0, 0]] }, { at: [49.19, -11.81], foot: [0.3, 0.3], belly: [0.42, 0.4, 0.61, 0.68], rim: [0.29, 0.29, 1], plants: [[1, 0, 0]] },
    { at: [49.17, -11.4], foot: [0.36, 0.36], belly: [0.46, 0.46, 0.39, 0.58], rim: [0.31, 0.32, 0.63], plants: [[2, -0.09, 0.02], [3, 0.06, 0.02]] },
  ],
  mural: [-12.35, 6.49], // printed film on the east wall, dark blue in the south
  showcase: { t: [-10.7, -6.5], z: [0.03, 3.02], deep: 0.21, board: [-10.66, -8.62], lamp: [-8.5, -8.22], shelves: [-8.58, 0.64, 1.24, 1.88] }, // recess in the east wall framed in light: a board with small cards, a lit post, before it the ends of three shelves
  // lines of light [t, distance from the middle], the same on both sides; from `cut` on they run on behind the door across; the western one bends to the door of the hall in the south
  light: [[-32.2, 0.62], [-17.62, 0.62], [-17.07, 0.29], [-15.58, 0.29], [-15.1, 0.61], [-13.8, 0.61], [-13.2, 0.29], [-10.65, 0.29], [-10.2, 0.63], [-3.73, 0.63], [-3.28, 0.87], [-2.49, 0.87], [-1.93, 0.63], [6.2, 0.63]],
  lamps: [-29.2, -25.5, -21.8, -18.3, -10.96, -7.23, -3.5, 0.33, 4], domes: [-24.9, -13.53, -13.1], grilles: [-3.06, -2.6], // round lamps, cameras; three grilles between the lines where they swing out
};

export const LABS = {
  floor: 0.1, ceiling: 2.92, south: -15.55, north: -12.75, end: 95.7, // where it goes on as LINK, whose north wall stands 0.2 m further in
  // W2's portal of bronze-coloured steel: front, plane of the doors, back; its sides; doors [t0, t1, head]; soffit. Both leaves stand open
  portal: { s: [49.52, 50.45, 50.72], t: [-15.42, -12.75], door: [-14.95, -13.22, 2.2], soffit: 2.62, both: true },
  // in the two walls, outwards: glass: white glass, standing out of the wall as a box with dark sides · door: recess with flush leaves [how many; their look: 0 as high as the recess, 1 with a panel over them,
  // narrow panes and a plate of steel, 2 the same with light behind the panes and papers on them, 3 without panes; place of a sign over it, 0: none; depth] · way: passage · leaf: flush door · bay: recess [depth].
  // Read a second time from both walls and the ceiling unrolled out of all stills of the third video, each thing on the plane it lies in: the glass stands 0.09 m before the wall
  walls: {
    S: [['glass', 50.78, 53.78], ['door', 53.78, 54.87, 1, 0, 0, 0.32], ['glass', 56.76, 60.48], ['door', 62.37, 64.43, 2, 0, 0, 0.46], ['door', 65.19, 67.27, 2, 0, 0, 0.42], ['glass', 67.27, 70.1], ['door', 70.1, 72.19, 2, 1, 0, 0.24], ['glass', 74.2, 77.12], ['way', 78.97, 81.27]],
    N: [['door', 51.6, 53.65, 2, 0, 0, 0.28], ['door', 60.6, 62.63, 2, 3, 61.63, 0.22], ['door', 66.48, 68.57, 2, 2, 0, 0.26], ['door', 75.4, 77.41, 2, 2, 0, 0.32], ['door', 79.1, 81.08, 2, 1, 79.9, 0.32], ['leaf', 86.05, 86.85], ['bay', 93.5, 95.7, 0.95]],
  },
  screens: [['S', 51.35, 52.71, 1], ['S', 57.88, 59.27, 0], ['S', 67.91, 69.28, 1], ['S', 74.91, 76.28, 1]], screen: [1.19, 2.04], // each as wide as the pane it is let into
  tablets: [['S', 62], ['N', 53.83], ['N', 66.04], ['N', 74.95]], readers: [['S', 55.07], ['S', 69.71], ['N', 62.78]], keys: ['N', 78.75, 1.57], signs: [['S', 56.33], ['S', 68.17], ['S', 76.36], ['S', 85.6]], bells: [['N', 54.24], ['N', 69.06], ['N', 91.9]], hydrants: [['N', 69.72, 70.49], ['S', 90.2, 91.05]],
  name: ['N', 78.92], // the name of the hall in blue, beside the door opposite the passage
  shutter: { s: [81.46, 81.81], face: 81.27, field: [80.99, 82.14] }, hung: [79.93, -14.2, 2.43], amber: [76.28, -12.98], // roller shutter: its posts, the front of its case, the field to keep clear; sign of the way out; a small amber lamp under the ceiling
  // box that stands out of the south wall; lid in the floor before it; two small lids at the wall; joint across the floor and three outlets in it
  pier: [86.45, 88.45, 0.4], hatch: [86.65, 88.4, -15.14, -14.65], lids: [[78.58, -15.47], [84.5, -15.47]], seam: 59.5, outlets: [[56.1, -12.86], [57.5, -12.97], [65.3, -12.82]],
  stand: [95.15, -14.95, 0.9, 8], // stand with a poster [s, t, width, degrees]
  // ceiling. Joints along it, the outer ones beside the lines of light; across it from the first one every so many metres, and where they begin again behind the shutter; in the middle row a tile of half the length across two of them; strip of metal at the joint of the building
  joints: [-13.317, -13.9, -14.5, -15.078], tiles: [51.71, 1.194, 83.08], narrow: [[66.05, -14.5, -13.9], [69.65, -14.5, -13.9]], joint: 78.66,
  // lines of light [t, from, to, its lit stretches, or the first lamp where they follow each other evenly]: the northern one is broken by the grilles, both at the joint and before the shutter
  lamps: [
    [-13.385, 50.95, 67.3, [[50.95, 51.8], [52.76, 54.17], [55.14, 56.56], [57.55, 58.91], [59.89, 61.31], [62.27, 63.69], [64.67, 66.06]]], [-13.385, 69.7, 77.96, [[69.71, 70.97], [71.95, 73.3], [74.28, 75.66], [76.62, 77.91]]], [-13.385, 78.86, 80.04, []], [-13.385, 81.9, 95.5, 81.9],
    [-15.01, 50.95, 77.96, [[51.5, 55.3], [56.3, 60.16], [61.14, 64.91], [65.86, 69.69], [70.58, 71.95], [72.93, 76.68]]], [-15.01, 78.86, 80.03, [[78.86, 80.03]]], [-15.01, 81.94, 95.5, 82.97],
  ], lamp: [1.35, 2.39], grilles: [[67.91, 68.49, -13.9, -13.36], [68.51, 69.09, -13.9, -13.36], [69.11, 69.69, -13.9, -13.36]],
  // in the middle row: detectors, flat discs [s, radius], sprinklers, cameras; beyond the shutter continued at the same distances
  above: { t: -14.19, smoke: [57.05, 72.55, 82.8, 92.5], discs: [[56.15, 0.05], [56.66, 0.04], [58.28, 0.09], [61.91, 0.05], [63.45, 0.06], [65.45, 0.05], [67.89, 0.05], [69.05, 0.09], [71.8, 0.05], [73.8, 0.05], [75.05, 0.05], [79.56, 0.055], [79.76, 0.04], [82.08, 0.05]], heads: [52, 55.54, 59.11, 62.67, 66.14, 69.68, 73.2, 76.7, 80.37, 83.4, 86.9, 90.4, 93.9], domes: [79.05, 80, 83.8, 90.1] },
  // passage to W1: the northern part is square to W2, the southern one runs along W1 (0.4 degrees off), and places in it are given in W1's frame. Measured a second time from the walk back through it (a third
  // video of the same day): all its stills in one scale, its walls and its ceiling unrolled from them; both videos agree along the east wall within 0.05 m, while the first had put what stands in the west wall 1.1 m too
  // far south. Sides [s in W2, s in W1 where it ends]; bends, t in W1: the east wall turns in a curve between two places, the west wall in an edge; where it ends [t in W1]; glass front from here on [t in W2]
  passage: {
    east: [78.97, 82.25], west: [81.27, 84.6], bend: { east: 32.6, round: [33.16, 32.06], west: 32.23 }, end: 21.52, glass: -24.3,
    name: ['MCPF', '材料表征与制备中央实验室', 'Materials Characterization and Preparation Facility'], // as it stands on the blue panel
    // northern part, by t of W2. East wall: recess with a door [t0, t1, depth], hidden hydrant, bell, door in a recess with its head, tablet; west wall: deep recess with beige sides, double door of steel [t0, t1, head], tablet, board of
    // clear acrylic with a heading in gold, sign of the rooms [foot of its line] and the keys over it [t, height]
    north: { recess: [-19.82, -18.2, 0.4], hydrant: [-20.99, -20.21], bell: -21.96, door: [-23.34, -22.25, 2.54], tablet: -23.58, back: [-20.71, -18.72, 1.1], steel: [-22.75, -21.15, 2.16], pad: -22.98, board: -23.93, rooms: -15.77, keys: [-15.79, 1.54] },
    // southern part, by t of W1. West wall: glass front, blue panel in it, bronze-coloured entrance as far as the bend; east wall: recess with a door [t0, t1, depth], red button, siren over the recess with a lamp beside it,
    // white glass door across (its east leaf open towards the south), hydrant, door in a recess, tablet, bell; low signs of the way out in both walls
    south: { front: 27.75, blue: 29.57, entrance: [30.35, 32.23], recess: [28.3, 29.97, 0.4], button: 30.21, siren: [29.25, 29.02], bell: 23.07, sign: 31.72, switch: [27.99, 1.44], across: 27.69, hydrant: [26.09, 26.87], door: [23.66, 25.79], tablet: 23.41, west: 22.4 },
    // ceiling: line of light in both parts [distance from the east wall], where it bends [t in W1], its lit stretches; joints along it [distances from the east wall], across it from the bend on, every so many metres to the
    // north [step, last one, t in W2], to the south [t in W1]; grilles [s0, s1, t0, t1 in W2]; detectors, small discs, sprinklers and a camera, [s, t] in W2 up to the bend and in W1 behind it
    light: { off: [1.24, 1.51], bend: 30.88, north: [[-18.32, -17.15], [-20.71, -19.26], [-25.54, -21.7], [null, -26.55]], south: [[null, 28.45], [26.91, 21.7]] },
    joints: { north: [0.56, 1.8], south: [0.23, 0.85, 2.1], step: 1.2275, last: -16.8, cross: [29.75, 28.52, 26.56, 25.35, 24.17, 22.99, 21.79] }, grilles: [[79.55, 80.13, -18.12, -17.5], [79.55, 80.13, -18.76, -18.17]],
    smoke: { north: [[79.82, -19.05], [79.83, -26.1]], south: [[83.38, 23.2]] }, discs: { north: [[79.83, -23.7, 0.1], [79.89, -22.55, 0.045], [79.83, -24.65, 0.05], [79.83, -20.05, 0.045], [79.83, -20.25, 0.05]], south: [[83.49, 30.24, 0.05], [83.45, 28.1, 0.045], [83.44, 25.92, 0.05], [83.4, 24.3, 0.05]] },
    heads: { north: [[80.44, -17.85], [80.4, -21.45], [80.4, -25.1]], south: [[83.455, 29.47], [83.53, 23.7]] }, dome: [82.62, 30.73],
    cart: [80.55, 81.05, -25.8, -24.8], // cleaner's cart before the glass, its sides and ends in W2
  },
};
