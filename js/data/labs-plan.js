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
  // in the two walls, outwards: glass: white glass in a black frame · door: recess with a door [leaves, its look: 1 with a pane, 2 with a yellow edge; sign over it] · way: passage · leaf: flush door · bay: recess [depth]
  walls: {
    S: [['glass', 50.78, 53.8], ['door', 53.8, 54.75, 1, 0], ['glass', 56.55, 60.45], ['door', 62.15, 63.9, 2, 0], ['door', 64.95, 66.65, 2, 0], ['glass', 66.65, 70.1], ['door', 70.1, 71.8, 2, 1], ['glass', 74, 77.15], ['way', 78.97, 81.27]],
    N: [['door', 51.6, 53.4, 2, 0], ['door', 60.35, 62.3, 2, 0, 1], ['door', 66.25, 68.1, 2, 2], ['door', 75.2, 77.1, 2, 1], ['door', 78.9, 80.6, 2, 1, 1], ['leaf', 86.4, 87.4], ['bay', 93.5, 95.7, 0.95]],
  },
  screens: [['S', 51.37, 52.75, 1], ['S', 57.95, 59.35, 0], ['S', 68, 69.4, 1], ['S', 75, 76.4, 1]], screen: [1.17, 2.05],
  tablets: [['S', 61.92], ['N', 53.82], ['N', 65.98], ['N', 74.9]], readers: [['S', 55], ['S', 69.75], ['N', 62.6], ['N', 78.55]], signs: [['S', 56.1], ['S', 68.25], ['S', 76.75], ['S', 85.6]], bells: [['N', 54.25], ['N', 69.05], ['N', 91.9]], hydrants: [['N', 69.5, 70.5], ['S', 90.2, 91.05]],
  name: ['N', 78.72], // the name of the hall in blue, beside the door opposite the passage
  joint: 78.7, shutter: { s: [81.55, 82.05], field: [81.2, 82.45] }, hung: [80.75, -14.2, 2.45], // strip of aluminium in the ceiling; roller shutter: its case, the field to keep clear; sign of the way out
  pier: [86.35, 88.55, 0.4], hatch: [88.8, 89.75, -15.5, -14.6], // box that stands out of the south wall; lid in the floor behind it
  stand: [95.15, -14.95, 0.9, 8], // stand with a poster [s, t, width, degrees]
  // ceiling as in W1: joints along, joints across every 1.2 m from the first, lines of light [t, from, to, first lamp, 1: without gaps], grille, cameras
  joints: [-13.9, -14.5], tiles: 50.96, lamps: [[-13.35, 50.95, 81.4, 52.2, 0], [-15, 50.95, 78.5, 51, 1], [-15, 78.9, 81.4, 79.1, 0], [-13.35, 82.2, 95.5, 82.5, 0], [-15, 82.2, 95.5, 83.7, 0]], lamp: [1.35, 2.4], grilles: [[67.8, 69.6, -13.87, -13.42]], domes: [[59.4, -14.2], [77.6, -14.2], [90.1, -14.2]],
  // passage to W1, square to W2 in its northern part and to W1 in the southern one, where places are given in W1's frame. Sides [s in W2, s in W1]; where it ends [t in W1]
  passage: {
    east: [78.97, 82.25], west: [81.27, 84.6], end: 21.52, glass: -24.86, // where the glass front begins, t in W2
    name: ['MCPF', '材料表征与制备中央实验室', 'Materials Characterization and Preparation Facility'], // as it stands on the blue panel
    // northern part, by t of W2: recess in the east wall [t0, t1, depth], hidden hydrant, bell, door in a recess, tablet; in the west wall the wall steps back [t0, t1, by], double door of steel, tablet, name plates
    north: { recess: [-19.82, -18.2, 0.45], hydrant: [-20.99, -20.21], bell: -21.96, door: [-23.37, -22.29], tablet: -23.63, back: [-21.87, -19.89, 1.1], steel: [-23.81, -22.25, 2.13], pad: -24.06, plates: -24.86 },
    // southern part, by t of W1. West: glass front, its bronze-coloured entrance, blue panel beside it, end of the glass, bay [t0, t1, depth]; east: recess, white glass door across (its east leaf open towards the south), hydrant, door in a recess, tablet, bells
    south: { front: [27.8, 34.1], entrance: [30.4, 31.99], blue: 29.55, bay: [22.78, 23.91, 0.5], recess: [28.36, 29.81, 0.5], sign: 31.59, bells: [30.24, 23.2], switch: 27.93, across: 27.7, hydrant: [26.2, 26.95], door: [23.91, 25.92], tablet: 23.53, west: 22.68 },
    lamps: { n: 80.19, s: 83.69, lit: [[-18.7, -17.4], [-21.1, -19.4], [-25.4, -21.9]], turned: [[32.6, 28.5], [27, 26.1], [25.7, 22]] }, cart: [33.15, 31.95], // line of light in both parts, its lit stretches; cleaner's cart before the glass
  },
};
