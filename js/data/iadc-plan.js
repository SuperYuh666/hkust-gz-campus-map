// Measured plan of the rooms of the Intelligent Autonomous Driving Center (智能自动驾驶技术中心, W1-129) on the ground floor of W1, south of the
// corridor: the office, the way past the meeting room to the laboratory, the laboratory, the workshop with its glass front, what lies before it,
// and the covered bay with a lobby at the south end of the office.
//
// Sources, looked at and measured only (nothing of them ships with this app): three videos and eight photographs taken there in December 2026.
// Method: structure from motion of the videos in pieces (COLMAP), each turned upright and square by the straight edges of walls and doors and
// laid on what it shares with rooms measured before: the door from the corridor, the passage to the south, the glass front, which also shows in the
// 3D Gaussian Splatting tour (https://hkustgz-tour.dreamscrf.com/). Walls, doors and columns were then read by crossing lines of sight from two or
// more places, floors and walls also from pictures of them put together out of many stills. Heights: 0.1 m.
//
// The office was measured in 26 stills of two walks through it, one in the first video and one in the third: their cameras and the places of columns, lamps,
// the cabinet of the fire hose, desks and walls were solved for together (left over: 1 pixel for points, 2 for lamps), scaled by the panels of the ceiling. Rows
// of desks, cabinets, boards and what stands beside them were then read by their edges on the floor, at the height of the desks and below the ceiling, and
// drawn back into the stills, which leaves 0.05 to 0.1 m. Between the first column and the first desks (t 8.4 to 12.2) the building is 0.45 m longer than this
// map, whose corridor follows the outside: that stretch is shortened. The door from the corridor was measured again with the corridor (highbay-plan.js).
// The laboratory was measured in seven of the photographs: their cameras and the places of walls, doors, panes, cabinets and lamps were solved
// for together (edges read to 2 to 3 pixels of 4032; the lamps, all of one length and in one row, tie the views to each other), which leaves about 0.05 m.
//
// The workshop, the meeting room, the glass front, the lane before it and the covered bay follow the third video, of 31 December 2026: a walk from the
// west end of the workshop over the foam mats to the meeting room and back, out by the glass door in the east and along the lane. Four pieces of it, joined by
// what they share (mats, front, the yellow net painted on the lane), scaled by the tiles of the ceiling and a screen of known size, laid on the west wall and the door of
// the laboratory, the north door of the meeting room and the west wall of the office. By it office and workshop share a wall, with a door of two leaves in it: the
// strip that was drawn between them does not exist, and the workshop reaches 2 m further east than the second video had it. Errors: 0.1 m for walls, doors,
// columns and mats, 0.2 m for the vehicles, 0.3 m for the shaft in the north-east corner, the second of the gates and the bay. From the laboratory to the
// front the hall is 0.4 m deeper than here, where the front follows the capture of the outside. What stands west of s 113 was placed by the second video,
// stretched to the columns and cabinets of the third.
//
// Furniture and machines were placed by feet and edges that show in two or more pictures: in the laboratory in the photographs (0.05 to
// 0.1 m), in the workshop in stills of the videos (0.1 to 0.2 m). Views from above, put together from estimated depths of the same pictures
// (Depth Anything 3, https://github.com/ByteDance-Seed/Depth-Anything-3), and views of this map from the same places served to check them. Seen from
// one side only, and so to about 0.3 m: the laboratory west of s 120, the far sides of the vehicles, the corners behind the car and the crane. Things that are
// moved about stand where they stood on 31 December, or in the week before where that walk does not show them.
//
// Outside, the floor of the workshop lies about 0.45 m above the lane at the kerb; this map has all ground floors at 0.1 m, so its ramps are flatter than the real ones.
//
// Estimated: the closed room beside the meeting room, whatever lies behind shut doors, the west and south side of the lobby, the undersides of slab and ducts;
// in the office the south ends of the rows of desks, the far side of the easternmost row, how far the first one goes on behind the boards, how many places each has and
// what lies on them. Doors stand open here where one can walk through, whether they did or not. Furniture, machines and vehicles are generic; screens, posters
// and notices show pictures drawn for this map.
//
// Metres. [s, t] in the frame of W1 (wing-plan.js): s from the garden outwards, t north; heights above the finished floor.
// Outlines run with the room on their right: along the south wall outwards, up the west wall, back along the north wall.

export const IADC = {
  floor: 0.1,
  outline: [[87.6, -5.2], [88.5, -5.2], [88.5, -10], [91.1, -10], [91.1, -5.2], [102.65, -5.2], [102.65, -10.5], [125.95, -10.5], [125.95, 4.35], [124.05, 4.35], [124.05, 6.5], [119.05, 6.5], [119.05, 14.65], [109.1, 14.65], [109.1, 17.7], [95.3, 17.7], [95.3, 15.2], [87.6, 15.2]], // round all of it: to select it by, and for the ring of light on the ground
  // glass door at the back of the recess of dark steel beside the blue panel (corridor.js): its plane, sides, head
  entry: { t: 17.83, s: [96.69, 98.61], head: 2.13 },
  office: {
    ceiling: 3.86,
    // the hall of desks; the place with the round tables; the way to the laboratory with the recess of its door
    ring: [[87.6, -5.2], [102, -5.2], [102, 13], [115.4, 13], [115.4, 12.3], [118.1, 12.3], [118.1, 13], [119, 13], [119, 14.65], [109.1, 14.65], [109.1, 17.7], [95.3, 17.7], [95.3, 15.2], [87.6, 15.2]],
    vinyl: [102.1, 109.1, 14.65, 17.7], // pale floor under the round tables [s0, s1, t0, t1]
    columns: [[92.36, 93.66, 6.93, 8.36], [92.42, 93.48, -3.35, -2.42]], hose: [7.17, 7.87, 0.13, 1.7], // s0, s1, t0, t1; cabinet of a fire hose in the west face of the first one [t0, t1, z0, z1]
    eyes: { z: 2.83, west: 12.74, column: 7.43, south: 89.27, way: 109.7 }, // cameras: how high, where on the west wall, on the first column, on the south wall, on that of the way
    exit: [89.3, 90.7, 2.18], // doors at the south end, to the lobby [s0, s1, head]
    shop: [3.4, 5.1, 2.18], // doors to the workshop, in the west wall [t0, t1, head]; the windows beside them: shop.east
    joint: [8.32, 8.6, 8.72], tile: [0.6, 0.1, 0.52, 0.32], lamp: 1.8, // smooth strip across the ceiling: from, its groove, to; the panels of the ceiling: size, where their joints lie in s, in t south of the strip, north of it; length of the lamps
    // lamps: along s over the desks and the entry [s of the middle, t…]; across the way and the place with the round tables [t of the middle, length, s…]
    lamps: [
      [100.6, 17.1, 15.4, 13.6, 11.85, 10.25, 8.8, 6.39, 4.64, 2.86, 0.66, -1.25, -2.54, -4.35], [97, 17.1, 15.4, 13.6, 11.85, 10.25, 8.8, 5.36, 4.01, 2.2, 0.4, -1.37, -3.18, -4.9],
      [93.4, 13.6, 11.85, 10.25, 8.84, 6.38, 4.58, 2.8, 1.01, -0.81, -4.3], [89.8, 13.6, 11.85, 10.27, 8.82, 5.8, 4.02, 2.17, 0.33, -1.42, -3.22, -4.97],
    ],
    cross: [[13.82, 1.2, 103.95, 105.75, 107.55, 109.15, 110.95, 112.75, 114.5], [16.9, 1.2, 103.95, 105.75, 107.55]], low: 117, // the last one: under the lower ceiling at the end of the way
    // slots for the air, written like the lamps; a grille [s0, s1, t0, t1]; loudspeakers, sprinklers, detectors of smoke [s, t]
    slots: [[100.6, 16.48, 14.78, 12.98, 9.67, 8.13, 4.21, 2.56, -4.75], [97, 16.48, 14.78, 12.98, 10.96, 9.65, 8.11, 5.75, -0.15, -4.45], [93.4, 13.04, 11.29, 9.7, 2.14, 0.4, -1.35, -5], [89.8, 9.7, 8.18, 2.72, -0.8, -4.6]], grille: [99.7, 100.27, -1.15, 0.4],
    drops: {
      disc: [[98.15, 6.76], [98.13, 1.9], [91.59, -1.02], [98.8, -2.71]], sense: [[99.36, 7.27], [96.95, 7.32], [94.54, 7.24], [89.67, 7.23], [94.44, 1.13], [99.35, 1.25], [97.77, 2.53], [91.56, 4.84], [100.12, 9.02], [96.18, 10.0], [92.63, 9.1], [94.54, 12.18], [92.63, 12.22], [98.8, 16.2]],
      rain: [[96.92, 9.42], [93.35, 9.48], [89.78, 9.5], [93.4, 11.67], [96.92, 6.7], [100.57, 6.77], [89.78, 6.74], [96.96, 3.09], [93.34, 3.1], [100.55, 3.22], [96.98, -0.44], [100.6, -0.45], [96.09, -0.86], [89.58, 1.09], [98.17, -3.55], [97, 14.3], [100.6, 14.3]],
    },
    // desks back to back in double rows: across the hall [t of the middle, s0, s1] and along it [s of the middle, t0, t1], each with the width and the depth of one desk; 1: people sit on its west side only. How high they are
    across: [[12.395, 96.95, 100.7, 1.25, 0.625]], high: 0.725,
    along: [[99.68, 5.51, 10.21, 1.2, 0.6], [99.93, -2.98, 3.3, 1.57, 0.775], [96.63, 5.56, 10.25, 1.2, 0.625], [96.8, -2.91, 3.37, 1.57, 0.775], [92.88, 8.52, 13.05, 1.15, 0.625], [93.36, -0.68, 5.6, 1.57, 0.775], [89.38, -1.35, 12.65, 1.25, 0.625, 1]],
    // what stands at the ends of the rows and beside them, written as for the workshop below
    things: [
      // north of the aisle that leads in from the workshop: before the first row, then the second
      ['drawers', 100.4, 5.32, 270, { w: 0.42, d: 0.44, high: 0.57 }], ['heap', 100.35, 5.33, 268, { h: 0.57, w: 0.4, d: 0.34, high: 0.18, fold: 0.5 }], ['mug', 100.565, 5.44, 0, { h: 0.57, r: 0.036, high: 0.13, tone: '#4a3540', lid: '#23262a' }], ['block', 100.56, 5.2, 278, { h: 0.57, w: 0.13, d: 0.07, high: 0.075, tone: '#d8c886' }], ['block', 100.43, 5.15, 264, { h: 0.57, w: 0.07, d: 0.12, high: 0.055, tone: '#e6e8ee', lid: '#34509a' }],
      ['bag', 100.74, 5.3, 268, { w: 0.32, d: 0.17, high: 0.46, tone: '#17181a' }], ['pc', 99.96, 5.38, 180], ['drawers', 99.6, 5.365, 270, { w: 0.37, d: 0.32, high: 0.57 }], ['chair', 98.9, 5.33, 35, { chrome: true }], ['carton', 98.89, 5.35, 35, { h: 0.507, w: 0.4, d: 0.32, high: 0.28, open: 0.55, tone: '#ad9069', fill: '#5d6a78' }],
      ['drawers', 96.97, 5.41, 270, { w: 0.38, d: 0.54, high: 0.57 }], ['bag', 96.98, 5.42, 254, { h: 0.57, w: 0.34, d: 0.2, high: 0.22, tone: '#24262a' }], ['drawers', 96.43, 5.34, 270, { w: 0.32, d: 0.45, high: 0.57 }], ['dolly', 96.38, 5.02, 0, { w: 0.36, d: 0.21, high: 0.15 }],
      // south of it
      ['drawers', 100.355, 3.51, 270, { w: 0.42, d: 0.43, high: 0.57 }], ['heap', 100.37, 3.51, 262, { h: 0.57, w: 0.43, d: 0.4, high: 0.1, tone: '#b3967a', fold: 0.08 }], ['heap', 100.33, 3.42, 292, { h: 0.65, w: 0.3, d: 0.26, high: 0.11, tone: '#a88f6b', fold: 0.15 }], ['drawers', 99.635, 3.52, 270, { w: 0.42, d: 0.47, high: 0.57 }], ['heap', 99.64, 3.51, 270, { h: 0.57, w: 0.44, d: 0.42, high: 0.09, tone: '#232b3a', fold: 0.3 }], ['case', 99.62, 3.5, 276, { h: 0.635, w: 0.38, d: 0.3, high: 0.12 }], ['crate', 99.065, 3.57, 90, { w: 0.38, d: 0.29, high: 0.19, fill: '#cfd8e2' }], ['drawers', 96.48, 3.45, 67, { high: 0.57 }], ['chair', 94.44, 4.82, 94, { rest: true }], ['chair', 94.6, 3.42, 72, { rest: true, shell: '#d6d7d5', mesh: '#c9cccb' }],
      // the north ends
      ['drawers', 99.97, 10.44, 270, { w: 0.36, d: 0.42, high: 0.57 }], ['drawers', 97.6, 9.39, 152, { high: 0.57 }], ['drawers', 93.76, 12.05, 270, { w: 0.4, d: 0.48, high: 0.57 }], ['dolly', 93.65, 13.28, 0],
    ],
    // against the west wall, southwards: cabinets with drawers [s0, s1, t0, t1, height], cartons on the floor and on the second one [s0, s1, t0, t1, z0, z1], a bag of paper [s, t, height],
    // green bags on them [s, t, z0, z1], a low cabinet with papers under the window; over them a grey box for switches [t0, t1, z0, z1, how far it stands out]; bell over the doors, its button beside them [t, t, height of the one, of the other], sign of the way out [t, height]
    chests: [[101.42, 101.9, 10.7, 11.13, 0.57], [101.46, 101.92, 8.2, 8.65, 0.57]], boxes: [[101.54, 101.93, 8.7, 9.1, 0, 0.66], [101.41, 101.81, 8.25, 8.62, 0.57, 0.82], [101.43, 101.93, 6.5, 7, 0, 0.67]],
    sack: [101.87, 10.12, 0.64], bags: [[101.73, 8.9, 0.66, 0.81], [101.9, 8.45, 0.57, 0.96], [101.87, 6.9, 0.67, 1.07]], way: [9.68, 0.47], papers: [101.47, 101.93, -0.55, -0.05, 0.57], switches: [7, 7.6, 2.82, 3.63, 0.2], alarm: [4.25, 5.34, 2.4, 1.39],
    vase: [99.62, 8.91], plate: [100.38, 100.88, 12.25, 12.6], cables: [[100.67, 12.5], [100.9, 12.22]], // dried flowers on the desks; under the first ones a plate that belongs in the floor [s0, s1, t0, t1], and thick cables from the edge of the desk to the floor
    boards: [95.97, 14.17, 4, 0.03], board: [1.19, 0.94, 1.8], // boards on wheels with posters, one beside the other: east end, t of the first, how many, how much further north each next one; width, foot of the posters, top
    cups: [104.5, 109.08, 0.58, 2.12], // pegboard with cups and certificates on the wall of the meeting room [s0, s1, z0, z1]
    small: [103.58, 1.88], // small picture in a blue frame [s, height] on the same wall
    round: [[105.12, 15.92], [107.87, 15.91]], seats: [[104.77, 15.5, -35], [105.35, 16.5, 160], [107.66, 15.42, -20], [107.2, 16.3, -115]], // tables; chairs at them [s, t, bearing]
    portal: { s: 115.05, head: 3.12 }, end: { t: [13.1, 14.52], head: 2.18 }, // where the ceiling of the way gets lower; doors at its end, to the passage in the outer part of W1
    // doors that stay shut [s0, s1, head]: in the south wall of the way, in its north wall, and a grey one of two leaves with notices
    closed: [112.35, 113.4, 2.25], north: [[111.05, 112.15, 2.25], [112.6, 113.75, 2.25]], riser: [116.1, 117.2, 2.1],
  },
  meeting: {
    ring: [[102.3, 7.6], [112.15, 7.6], [112.15, 12.85], [102.3, 12.85]], ceiling: 3.05, door: [110.8, 111.9, 2.25],
    band: [103.41, 110, 1.16, 2.93], out: [110.3, 111.4, 2.22], // long window towards the workshop [s0, s1, sill, head]; door beside it
    table: [104.53, 108.86, 9.83, 11.35], screen: [102.78, 10.62, 1.93, 0.98], // table of three parts; large screen on wheels before the east wall: s, middle, width, foot
    boards: [[111.78, 8.35, 10.05], [111.8, 10.2, 11.85]], // whiteboards on wheels along the west wall [s, t0, t1]
  },
  // laboratory: an arm along the way of the office with a niche at its end, and a wide part before the workshop; bands of glass in two of its walls
  lab: {
    ring: [[115.45, -0.6], [125.95, -0.6], [125.95, 4.35], [124.05, 4.35], [124.05, 6.45], [118.95, 6.45], [118.95, 12.84], [118.2, 12.84], [118.2, 12], [115.45, 12]],
    vinyl: [117.35, 1.83], // sheets of vinyl that run along t: one of their joints, their width
    door: [115.53, 117.04, 2.2], note: [124.4, 125.86, 2.2], // doors to the way of the office and to the passage
    shut: [2.9, 3.7, 2.1], store: [119.28, 120.24, 2.15], // flush doors in the west wall [t0, t1, head] and in the wall north of the wide part
    cloth: [4.6, 6.04, 2.24], // black cloth over the doors to the place under the net [t0, t1, top]
    trunk: [0.84, 1.16, 4.06, 4.28, 123.45], // channel for cables under the glass: foot, top; its upright part beside the glass [t0, t1]; its west end
    cabinets: [115.96, 6.63, 10.22, 1.87], // four, with panes in their doors, along the east wall: s of their face, t0, t1, height
    // tables on white frames, their boards edged in black [s0, s1, t0, t1, height, 1: a green mat lies on it]
    tables: [
      [115.52, 117.16, -0.56, 0.1, 0.85, 1], [117.19, 119.05, -0.56, 0.1, 0.85, 1], [119.78, 121.98, -0.56, 0.1, 0.85, 1], [115.52, 116.2, 0.2, 3.3, 0.85, 0], // under the glass of the south wall, of the east wall
      [117.42, 118.2, 6.68, 7.97, 0.85, 1], [117.44, 118.24, 8, 9.3, 0.77, 1], [117.5, 118.9, 11.2, 11.94, 0.77, 1], // the row in the arm; before its end wall
      [118.27, 118.95, 2.64, 4.02, 0.75, 0], [119.33, 120.83, 2.6, 3.36, 0.76, 0], [119.33, 120.83, 3.4, 4.14, 0.76, 1], [121.2, 122.6, 1.84, 2.5, 0.75, 0], // in the wide part
    ],
    arm: [115.55, 116.5, 3.62, 4.78, 0.73, 115.75, 4.2], table: [115.66, 116.28, 4.88, 6.4, 0.75], // cabinet on castors: its height, where the white arm stands on it; table under a cloth
    grey: [118.76, 4.43, 0.76, 156], // foot of the grey arm, its height, which way the arm reaches
    peg: [120.84, 121.88, 6.26, 1.93], rack: [122.3, 123.6, 5.9, 6.38], // board for tools, its face; black rack
    hung: [[[[120.17, 1.05], [119.98, 1.62], [119.79, 2.2]], 0.34, 1.72, 0.3], [[[122.78, 1.36], [122.82, 2.4], [122.76, 3.5]], 0.04, 2.02, 0]], // black cloths: line, foot, top, how far it rises to a point
    trestle: [122.42, 2.35, 3.3, 1.47, 1.98], // frame of aluminium before the second of them: s, t0, t1, its rail, its post
    lamp: [3.285, 1.76, 0.14], lamps: [[117.18, [0.04, 1.85, 3.66, 5.48, 7.37, 9.25, 11.07]], [120.82, [0.04, 1.85, 3.66, 5.48]], [123.75, [0.02, 2.08]]], // underside, length, width; s of their middle, t of each
    // wide duct along the east wall, which turns back at the end of the arm: underside and top, sides, south end, t where it turns, its outer edge there; outlets beside it [s0, s1, t0, t1, t of the grille]
    duct: { z: [3.94, 4.42], s: [115.5, 117.15], t: [-0.2, 8.9], turn: [[115.5, 8.9], [115.5, 10], [115.5, 10.72], [116.2, 10.78], [116.95, 10.78], [117.55, 10.66], [118.05, 10.25], [118.33, 9.6], [118.4, 8.9]], back: 117.85 },
    outlets: [[117.47, 118.36, 0.25, 2.2, 0.55], [117.47, 118.36, 4.6, 6.6, 6.38], [117.5, 118.3, 7.2, 8.95, 8.66]],
    // what stands about, written as for the workshop below; on: a screen that is lit
    things: [
      // by the door
      ['drawers', 117.14, 11.2, 90, { w: 0.5, d: 0.54, high: 0.75, n: 1, wheels: false }], ['mug', 117.3, 11.32, 0, { h: 0.75, r: 0.065, high: 0.2, tone: '#1b1d1f', lid: '#2a2d30' }], ['flask', 117.0, 11.32, 0, { h: 0.75, r: 0.036, high: 0.25, tone: '#7fb2d8' }], ['flask', 117.08, 11.24, 0, { h: 0.75, r: 0.03, high: 0.2, tone: '#c9d2d4', cap: '#1b1d1f' }], ['packet', 117.12, 11.06, 100, { h: 0.75, w: 0.3, d: 0.2, high: 0.07, tone: '#8cc63f' }],
      ['monitor', 118.56, 11.56, 4, { h: 0.774, foot: '#b9bcbb' }], ['monitor', 117.8, 11.62, 182, { h: 0.774, on: true }], ['strip', 118.2, 11.46, 24, { h: 0.774 }], ['strip', 118.16, 11.66, 96, { h: 0.774, n: 3 }], ['straps', 118.02, 11.34, 40, { h: 0.774 }], ['block', 117.72, 11.36, 24, { h: 0.774, w: 0.21, d: 0.15, high: 0.008, tone: '#e2c52c', lid: '#2f6fc0' }], ['mug', 118.36, 11.8, 0, { h: 0.774 }], ['crate', 118.3, 11.3, 6, { h: 0.774, w: 0.26, d: 0.18, high: 0.07, tone: '#e6e4de' }], ['mug', 118.78, 11.3, 0, { h: 0.774, r: 0.05, high: 0.12, tone: '#e4e7e6', lid: '#d9dcdb' }],
      ['chair', 118.55, 12.36, 176, { rest: true }], ['chair', 117.84, 10.84, 6, 'pale'], ['chair', 118.56, 10.62, 34, 'pale'], ['chair', 115.88, 11.02, 248, { chrome: true }], ['drum', 115.72, 10.44, 0, { r: 0.15, high: 0.95, tone: '#cfd4d8' }],
      // the row; who works there sits to the west
      ['block', 117.9, 8.98, 250, { h: 0.774, w: 0.3, d: 0.2, high: 0.1, tone: '#b98a52' }], ['monitor', 117.9, 8.98, 250, { h: 0.874, on: true }], ['monitor', 117.74, 8.34, 266, { h: 0.774, low: 0.17, on: true }], ['keys', 118.04, 8.42, 266, { h: 0.774 }], ['keys', 118.12, 9.02, 262, { h: 0.774, tone: '#1a1c1e' }], ['flask', 117.88, 8.68, 0, { h: 0.774, r: 0.038, high: 0.26, tone: '#6d6a64', cap: '#a3a29d' }], ['block', 117.72, 9.14, 84, { h: 0.774, w: 0.3, d: 0.21, high: 0.016, tone: '#c3c6c7' }], ['block', 118.04, 9.2, 70, { h: 0.774, w: 0.3, d: 0.21, high: 0.012 }], ['flask', 118.17, 9.2, 0, { h: 0.774, high: 0.23, cap: '#c8352b' }], ['parts', 117.6, 8.72, 60, { h: 0.774, mix: 1 }], ['meter', 117.56, 8.9, 268, { h: 0.774, w: 0.2, d: 0.13, high: 0.06, slots: false }],
      ['jib', 117.5, 7.16, 270, { h: 0.854, high: 0.44 }], ['monitor', 117.76, 7.16, 270, { h: 0.854, low: 0.24, foot: null, on: true }], ['laptop', 117.74, 7.7, 92, { h: 0.854, tone: '#8fd6c4' }], ['laptop', 117.98, 7.3, 84, { h: 0.854, tone: '#3a3d41' }], ['strip', 117.54, 7.52, 88, { h: 0.854, n: 5 }], ['straps', 117.62, 7.36, 30, { h: 0.854 }], ['saddle', 117.72, 6.86, 0, { h: 0.854 }], ['reel', 117.56, 6.78, 0, { h: 0.854, r: 0.078, tone: '#2f9a44' }], ['mug', 118.1, 7.62, 0, { h: 0.854, high: 0.15, tone: '#f2f0ea' }], ['packet', 118.04, 6.84, 20, { h: 0.854, w: 0.2, d: 0.15, high: 0.09, tone: '#e4e6e4' }], ['flask', 117.9, 6.8, 0, { h: 0.854, tone: '#2f7a4c', cap: '#25613c' }], ['keys', 118.06, 7.02, 268, { h: 0.854 }],
      ['chair', 118.66, 8.98, 92, 'pale'], ['chair', 118.68, 8.04, 82, { rest: true, chrome: true, shell: '#dcd9cf', mesh: '#aaa79c' }], ['chair', 118.62, 7.16, 98, { rest: true }], ['chair', 117.06, 8.84, 264, { chrome: true }], ['bag', 117.08, 8.84, 100, { h: 0.51, w: 0.34, d: 0.2, high: 0.36 }],
      ['drawers', 117.76, 6.27, 234, { w: 0.56, d: 0.46, high: 0.72, n: 1 }], ['block', 117.6, 6.26, 40, { h: 0.72, w: 0.22, d: 0.15, high: 0.07, tone: '#b98a52' }], ['carton', 117.8, 6.34, 28, { h: 0.72, w: 0.19, d: 0.15, high: 0.06, tone: '#efeeea', open: 1.3, fill: '#3a3d40' }], ['carton', 117.92, 6.18, 34, { h: 0.72, w: 0.18, d: 0.14, high: 0.06, tone: '#efeeea', open: 1.2, fill: '#3a3d40' }],
      ['drawers', 116.32, 7.7, 0, { w: 0.49, d: 0.46, high: 0.76, n: 3 }], ['case', 116.2, 7.72, 8, { h: 0.76, w: 0.2, d: 0.32, high: 0.08 }], ['case', 116.42, 7.78, -6, { h: 0.76, w: 0.24, d: 0.2, high: 0.06 }], ['block', 116.42, 7.62, 12, { h: 0.76, w: 0.24, d: 0.12, high: 0.28, tone: '#dedbd3', lid: '#cfccc4' }], ['bag', 115.72, 8.3, 90, { h: 1.87, w: 0.5, d: 0.26, high: 0.15 }],
      ['tripod', 116.38, 7.16, 10, { high: 0.92, r: 0.36, top: [0.5, 0.34] }], ['block', 116.33, 7.12, 8, { h: 0.92, w: 0.16, d: 0.12, high: 0.1, tone: '#2456a8' }], ['meter', 116.5, 7.2, 200, { h: 0.92, w: 0.1, d: 0.12, high: 0.16, tone: '#1a1c1e', slots: false }], ['remote', 116.22, 7.22, 160, { h: 0.92 }],
      // before the east wall
      ['brick', 116.55, 5.23, 35], ['block', 116.29, 5.12, 36, { w: 0.1, d: 0.2, high: 0.14, tone: '#b3b2ac' }], ['chair', 116.3, 2.02, 100, { rest: true }], ['shawl', 116.3, 2.02, 100], ['carton', 116.52, 1.44, 43, { w: 0.36, d: 0.28, high: 0.55 }],
      ['monitor', 115.72, 2.1, 296, { h: 0.854, low: 0.17, on: true }], ['laptop', 115.86, 1.42, 86, { h: 0.854 }], ['strip', 115.68, 2.84, 80, { h: 0.854, n: 5 }], ['straps', 115.86, 2.72, 20, { h: 0.854 }], ['block', 115.72, 3.08, 4, { h: 0.854, w: 0.16, d: 0.14, high: 0.08, tone: '#efeeea' }], ['mug', 115.68, 1.2, 0, { h: 0.854, r: 0.05, high: 0.09, tone: '#e6e3da' }], ['block', 115.7, 1.0, 14, { h: 0.854, w: 0.2, d: 0.14, high: 0.11, tone: '#4f6b3a' }], ['parts', 115.9, 0.86, 50, { h: 0.854, mix: 0 }], ['meter', 115.7, 0.42, 300, { h: 0.854, w: 0.17, d: 0.26, high: 0.16 }], ['tripod', 115.98, 0.4, 0, { h: 0.854, high: 0.36, r: 0.12 }],
      // on the channel under the glass: a framed sheet in red, small figures
      ['block', 115.492, 3.5, 90, { h: 1.16, w: 0.33, d: 0.022, high: 0.25, tone: '#b8352b' }], ['block', 115.506, 3.51, 90, { h: 1.2, w: 0.25, d: 0.008, high: 0.18, tone: '#eeece6' }], ['toy', 115.48, 2.86, 90, { h: 1.16 }], ['block', 115.48, 2.74, 70, { h: 1.16, w: 0.045, d: 0.045, high: 0.055, tone: '#e6c21f' }], ['block', 115.48, 2.67, 100, { h: 1.16, w: 0.045, d: 0.045, high: 0.055, tone: '#2f5fb0' }], ['block', 115.48, 2.6, 84, { h: 1.16, w: 0.045, d: 0.045, high: 0.055, tone: '#4d8a3a' }], ['block', 115.48, 2.48, 60, { h: 1.16, w: 0.05, d: 0.045, high: 0.05, tone: '#c8372d' }], ['block', 115.48, 2.4, 95, { h: 1.16, w: 0.045, d: 0.045, high: 0.055, tone: '#e6c21f' }],
      // on the benches of the south wall, under them, before them
      ['block', 116.36, -0.34, 5, { h: 0.854, w: 0.18, d: 0.14, high: 0.1, tone: '#2456b0' }], ['strip', 116.02, -0.36, 12, { h: 0.854, n: 6 }], ['straps', 116.62, -0.2, 0, { h: 0.854 }], ['parts', 116.3, -0.06, 70, { h: 0.854, mix: 1 }], ['meter', 116.86, -0.36, 4, { h: 0.854, w: 0.3, d: 0.18, high: 0.13, tone: '#24272a', slots: false }], ['block', 117.0, -0.06, 12, { h: 0.854, w: 0.3, d: 0.21, high: 0.006, tone: '#f0efe9' }], ['straps', 116.68, 0.0, 60, { h: 0.854 }],
      ['meter', 117.36, -0.36, -4, { h: 0.854, w: 0.32, d: 0.16, high: 0.14, tone: '#1f2224', slots: false }], ['block', 117.56, -0.06, 8, { h: 0.854, w: 0.3, d: 0.2, high: 0.008, tone: '#f2f1ec', lid: '#9aa0a4' }], ['pc', 117.88, -0.26, 4, { h: 0.854 }], ['case', 117.88, -0.18, 90, { h: 1.304, w: 0.2, d: 0.1, high: 0.08 }], ['remote', 118.16, -0.2, 8, { h: 0.854 }], ['block', 118.34, 0.0, 4, { h: 0.854, w: 0.26, d: 0.1, high: 0.05 }], ['packet', 118.46, -0.26, 30, { h: 0.854, w: 0.28, d: 0.22, high: 0.15, tone: '#e5cf2e' }], ['carton', 118.72, -0.3, 12, { h: 0.854, w: 0.2, d: 0.16, high: 0.17, open: 0.9, tone: '#b08a5c' }], ['packet', 118.72, -0.04, 70, { h: 0.854, w: 0.2, d: 0.14, tone: '#dfe3e2' }], ['case', 118.92, -0.16, 10, { h: 0.854, w: 0.2, d: 0.16, high: 0.09 }],
      ['drawers', 119.42, -0.22, 0, { w: 0.68, d: 0.62, high: 0.8, n: 2, wheels: false }], ['printer', 119.4, -0.26, 0, { h: 0.8, tone: '#1f2224' }],
      ['carton', 119.98, -0.12, 6, { h: 0.854, w: 0.2, d: 0.15, high: 0.14, tone: '#c98f3e' }], ['carton', 120.24, -0.3, -10, { h: 0.854, w: 0.24, d: 0.18, high: 0.13, open: 0.5 }], ['block', 120.3, -0.04, 20, { h: 0.854, w: 0.18, d: 0.1, high: 0.05, tone: '#c98f3e', lid: '#2f8f5b' }], ['parts', 120.56, -0.14, 0, { h: 0.854, mix: 0 }], ['parts', 120.78, -0.32, 60, { h: 0.854, mix: 2 }], ['straps', 120.92, -0.08, 20, { h: 0.854 }], ['monitor', 121.32, -0.36, 2, { h: 0.854, w: 0.57, high: 0.34, low: 0.2 }], ['block', 121.18, -0.04, 4, { h: 0.854, w: 0.24, d: 0.16, high: 0.09, tone: '#e9ecee', lid: '#2f74c0' }], ['block', 121.48, 0.0, -8, { h: 0.854, w: 0.16, d: 0.13, high: 0.13, tone: '#26292c' }], ['bag', 121.78, -0.26, 200, { h: 0.854, w: 0.3, d: 0.2, high: 0.2 }],
      ['drawers', 121.76, -0.2, 0, { w: 0.4, d: 0.5, high: 0.6, n: 3 }], ['drawers', 122.4, -0.24, 0, { w: 0.78, d: 0.58, high: 0.52, n: 2, wheels: false }], ['bag', 122.18, -0.24, 4, { h: 0.52, w: 0.32, d: 0.22, high: 0.32 }], ['printer', 122.56, -0.24, 0, { h: 0.52, w: 0.38, d: 0.4, high: 0.44, reel: '#e9e7e1' }],
      ['carton', 116.88, 0.78, 3, { w: 0.46, d: 0.36, high: 0.22, open: 0.1, fill: '#1f2225' }], ['rover', 116.86, 0.7, 88, { h: 0.18, l: 0.42, w: 0.3, r: 0.05, cab: '#eeede8', mast: 0.08 }], ['carton', 117.4, 0.02, 0, { w: 0.14, d: 0.16, high: 0.64 }], ['carton', 118.44, -0.18, 2, { w: 1.0, d: 0.5, high: 0.5, tone: '#b5894f' }], ['carton', 117.92, 0.44, -10, { w: 0.42, d: 0.34, high: 0.24, open: 0.9 }], ['carton', 118.4, 0.5, 4, { w: 0.36, d: 0.32, high: 0.28 }], ['block', 118.48, 0.42, 6, { h: 0.28, w: 0.2, d: 0.09, high: 0.24, tone: '#17191b', lid: '#24282b' }],
      ['case', 120.95, -0.1, 0, { w: 0.48, d: 0.26, high: 0.62 }], ['rover', 120.52, 0.14, 100, { l: 0.44, w: 0.34 }], ['carton', 120.18, 0.34, 20, { w: 0.3, d: 0.22, high: 0.2, tone: '#c98a4c' }], ['chair', 119.62, 0.4, 172, { chrome: true }], ['board', 117.86, 1.6, 68, { l: 0.78, w: 0.2, tone: '#4a4238', wheels: true }],
      // white table, those behind it, the corner with the grey arm
      ['monitor', 118.76, 2.96, 84, { h: 0.754, low: 0.15 }], ['laptop', 118.5, 3.28, 266, { h: 0.754, tone: '#2c2f33' }], ['pc', 118.7, 3.14, 90, { tone: '#1d2022' }], ['packet', 118.42, 3.74, 20, { h: 0.754, w: 0.2, d: 0.16, high: 0.08, tone: '#9a78c8' }], ['block', 118.7, 3.66, 4, { h: 0.754, w: 0.38, d: 0.27, high: 0.006, tone: '#3f9a3c' }], ['block', 118.74, 3.68, 8, { h: 0.76, w: 0.24, d: 0.17, high: 0.008, tone: '#1a1c1e' }], ['flask', 118.4, 2.94, 0, { h: 0.754 }], ['mug', 118.42, 3.5, 0, { h: 0.754, tone: '#f0eee7' }], ['chair', 117.88, 2.86, 288, { chrome: true }], ['chair', 118.0, 4.48, 230, { chrome: true }],
      ['tray', 119.6, 3.92, 6, { h: 0.764 }], ['rings', 119.94, 3.96, 0, { h: 0.764 }], ['rings', 120.02, 3.82, 0, { h: 0.764, n: 5 }], ['monitor', 119.98, 3.62, 350, { h: 0.764, low: 0.15, on: true }], ['monitor', 120.56, 3.62, 344, { h: 0.764, low: 0.15, on: true }], ['keys', 120.42, 3.96, 172, { h: 0.764, tone: '#1a1c1e' }], ['mug', 119.72, 3.66, 0, { h: 0.764, tone: '#e6c83c' }], ['flask', 120.14, 3.98, 0, { h: 0.764, r: 0.04, high: 0.24, tone: '#e4dfcf', cap: '#d9d3c0' }],
      ['block', 119.58, 2.94, 5, { h: 0.764, w: 0.36, d: 0.26, high: 0.15, tone: '#2a63b4' }], ['block', 119.62, 2.92, -4, { h: 0.914, w: 0.3, d: 0.22, high: 0.09, tone: '#2f6cc0' }], ['pc', 119.98, 3.08, 90, { h: 0.764 }], ['packet', 120.3, 2.84, 40, { h: 0.764, w: 0.3, d: 0.24, high: 0.13, tone: '#eceeed' }], ['mug', 119.52, 3.2, 0, { h: 0.764, r: 0.05, high: 0.13, tone: '#e3a3b4', lid: '#d98ea2' }], ['straps', 120.5, 3.1, 10, { h: 0.764 }], ['meter', 120.68, 2.86, 186, { h: 0.764, w: 0.24, d: 0.2, high: 0.1 }],
      ['drawers', 119.62, 3.78, 0, { w: 0.4, d: 0.5, high: 0.6 }], ['chair', 120.5, 4.62, 176, { chrome: true }], ['drawers', 119.5, 4.64, 24, { w: 0.45, d: 0.3, high: 0.45, n: 1, tone: '#a8a59c' }], ['wheelie', 119.1, 6.14, 184, { open: true }], ['bag', 118.72, 6.74, 60, { w: 0.32, d: 0.2, high: 0.46, tone: '#3f6c9a' }], ['carton', 118.94, 5.45, -6, { w: 0.36, d: 0.46, high: 0.33, open: 0.15, fill: '#3a3d40' }], ['carton', 119.74, 5.7, 20, { w: 0.42, d: 0.36, high: 0.36, open: 0.5, fill: '#4a4036' }],
      ['drawers', 120.56, 6.14, 180, { w: 0.5, d: 0.54, high: 0.78, n: 1 }], ['block', 120.44, 6.22, 4, { h: 0.78, w: 0.17, d: 0.14, high: 0.17, tone: '#e6b81f', lid: '#c8352b' }], ['toy', 120.58, 6.06, 196, { h: 0.78 }], ['block', 120.36, 6.02, 0, { h: 0.78, w: 0.05, d: 0.05, high: 0.05, tone: '#2f8f5b' }], ['block', 120.36, 6.02, 14, { h: 0.83, w: 0.05, d: 0.05, high: 0.05, tone: '#2f62b8' }],
      // further west
      ['tripod', 121.2, 0.36, 20, { high: 1.35, r: 0.32 }], ['profile', 121.88, 0.3, 2, { w: 0.9, d: 0.44 }], ['chair', 121.88, 1.36, 180, { rest: true }], ['tripod', 122.06, 2.06, 0, { h: 0.754, high: 0.9, r: 0.16, top: 'lamp' }], ['laptop', 121.62, 2.12, 0, { h: 0.754 }], ['parts', 121.36, 2.26, 30, { h: 0.754, mix: 2 }], ['meter', 122.38, 2.24, 180, { h: 0.754, w: 0.3, d: 0.24, high: 0.12, tone: '#3a3e41' }], ['poles', 119.12, 1.52, 58], ['carton', 123.28, 0.36, 4, { w: 0.7, d: 0.52, high: 0.7, open: 0.4, fill: '#6b6f72' }], ['mats', 123.2, 2.7, 10, { w: 0.6, d: 0.6, n: 3, tone: '#2f62b8', lid: '#e0b92a' }],
      ['firebox', 125.76, 0.5, 90], ['panel', 125.8, 0.98, 90], ['carton', 125.34, 1.0, 4, { w: 0.42, d: 0.34, high: 0.42 }], ['carton', 125.36, 1.02, -8, { h: 0.42, w: 0.34, d: 0.28, high: 0.26, open: 0.3 }], ['drawers', 125.63, 1.57, 90, { w: 0.48, d: 0.55, high: 0.8, n: 2 }], ['carton', 125.62, 1.56, 84, { h: 0.8, w: 0.36, d: 0.3, high: 0.22, open: 0.4 }], ['carton', 125.64, 2.0, 90, { w: 0.32, d: 0.42, high: 0.42 }], ['printer', 125.64, 2.0, 90, { h: 0.42, w: 0.3, d: 0.32, high: 0.3 }], ['printer', 125.6, 2.52, 90, { w: 0.46, d: 0.56, high: 0.66, shut: true, tone: '#26292c' }], ['rover', 125.34, 3.1, 96, { l: 0.5, w: 0.36, r: 0.08, cab: '#eceae4', hub: '#b8352b' }], ['carton', 125.42, 3.72, 8, { w: 0.42, d: 0.36, high: 0.34, open: 0.5 }],
    ],
  },
  shop: {
    slab: 4.9, duct: 3.95, lamp: 3.65, // underside of the floor above and of the ducts, lamps on rods
    s: [102.2, 125.95], wall: -0.75, front: -10.5, nib: [102.65, -5.4], // sides, north wall of the workshop, plane of the panes in the glass front; the east wall is thicker towards the front: its face there, where that begins
    // place under the net, open to the workshop: sides, its north wall. The net lies on rails [s0, s1, t0, t1] and comes down in three places: before the corner of the laboratory, along its glass, and
    // from the north rail in the corner beside the open door, [from s, to s] up there, drawn together on the floor [from s, t to s, t]; cameras on the rails [s, t]
    net: { s: [102.2, 115.3], t: 7.45, top: 3.34, rail: [103.4, 115.72, -1.62, 6.25], hang: [[115.1, 110.67], [112.75, 5.5, 111.42, 6.42]], eyes: [[112.1, 6.25], [109.32, 6.25], [106, 6.25], [103.75, 6.25], [103.4, 2.9], [103.4, -0.2], [105.23, -1.62], [108.6, -1.62], [112, -1.62], [115.72, -1.4]] },
    // mats of foam, dark and pale in turn, the outer row and column pale: size, east and north edge, rows, columns; the southern rows [how many, columns] go on before the laboratory. Missing ones [columns from, to, rows from, to, counted from the south-east corner]; two that lie loose [s, t, turned by, dark]
    foam: { m: [0.57, 0.575], s: 103.39, t: 6.03, rows: 13, cols: 16, long: [7, 19], gone: [7, 9, 4, 5], loose: [[106.52, 1.52, -8, 1], [106.37, 0.96, -8, 0]] },
    door: [124.1, 125.55, 2.2], band: [115.49, 123.2, 1.225, 2.88], side: [-0.46, 4.04, 1.225, 2.88], post: 0.02, pair: [4.3, 6.35, 2.22], // towards the laboratory: door, glass [s0, s1, sill, head] and [t0, t1, …], whose last pane ends at the post; double door
    columns: [[120.95, 122.25, -4.1, -2.87], [111.13, 112.43, -4.24, -2.77]], posts: [[102.2, 102.62, -3.94, -2.58], [102.2, 102.95, 5.75, 7.45], [111.43, 112.7, 6.8, 7.45]], // free ones; those in the walls: in the east wall, shaft in the corner, behind the net
    piers: [[121.24, 121.98, -10.5, -9.9], [104.56, 104.86, -10.5, -9.95]], // behind the glass, between the last gate and the door in the west, between the first gate and the door in the east
    // in the east wall [t0, t1, z0, z1]: windows of the office with blinds, how the large one is divided; a blue banner, a board, benches before it
    east: { windows: [[-2.4, 2.05, 1.2, 2.87], [-4.95, -4.1, 1.2, 2.94]], panes: [0.72, -0.55, -1.72], banner: [-6.5, -6, 0.5, 2.3], board: [-8.5, -6.7, 1.25, 2.05], benches: [-2.55, 3.1, 0.88] },
    lamps: { s: [104.9, 107.9, 110.9, 113.9, 117.45, 120, 123.8], t: [-9, -6.8, -4.6, -1.9], l: 1.8 }, over: { s: [103.9, 107.25, 110.75, 114.2], t: [0.7, 2.6, 4.5, 6.45], h: 3.75 }, // rows of lamps, their length; those over the net, their height
    // two posts of a car lift [s, t]; the crane between them: s of its trestles, t and underside of its beam, where the hoist hangs; a white car, its nose to the north [s, t of its middle]
    lift: [[117.4, -7.08], [120.37, -7.09]], crane: [117.64, 120.07, -7.22, 2.52, 119.72], saloon: [114.72, -7.85],
    // ramp of plywood along the west wall: its sides, foot, upper edge, end, height; planks laid on it [s0, t1, t0, thickness]; a row of blocks under black cloth behind it [t0, t1, height]; black cloth on a pole along the wall [t0, t1, s, height]; low sign, notice, switches [t, height] and a tray [t0, t1] by the wall
    stage: { s: [124.28, 125.85], t: [-1.71, -3.78, -6.1], h: 0.71, deck: [124.6, -5.3, -5.95, 0.09], edge: [-6.5, -6.02, 0.97], cloth: [-8.25, -6.62, 125.85, 1.9] }, west: { exit: [-8.72, 0.65], notice: [-9.55, 1.53], plate: [-9.12, 1.3], tray: [-10.2, -9.42] },
    bench: [120.62, 121.41, -6.6, -5.15, -3.98], box: [117.46, 118.84, -10.2, -8.65, 0.68], // white table of two parts; box of plywood used as a table
    // along the wall of the laboratory, from west to east: yellow cabinet, red trolley, low cabinets, higher ones with black tops [s0, s1, t of their face, height]
    row: { yellow: [122.31, 122.98, -1.33, 1.05], trolley: [121.78, 122.2, -1.28, 0.95], low: [119.8, 121.68, -1.42, 0.8], high: [115.08, 119.76, -1.62, 0.87] },
    unit: [120.33, -7.5], // motor and tank of the lift
    hydrant: [-3.72, -3.02, 0.14, 1.75, 0.76], power: [[111.5, 112.41, -0.2, 1.05, 2.1], [111.4, 112.28, 0.33, 0.98, 2.1]], slip: [-4.05, -3.74, 1.33, 1.52], bell: [112.36, 2.36, 1.45], twins: [[-3.4, 2.93], [-8.81, 3.05]], // on the second column: cabinet in its west face [t0, t1, foot, head, where its two doors meet], grey boxes for current on its south and north face [s0, s1, how far they stand out, foot, head], sheet of paper [t0, t1, foot, head], fire alarm on its north face [s, height of the sounder, of the button]; lamps for an emergency on its west face and on the east wall [t, height]
    // desks with black tops under the window of the meeting room [s0, s1, t0, t1, how many]; small crane a robot hangs from: post [s, t], its feet reach to s, half their distance, tip of the boom [s, height]; strips of black tape on the floor [s, t, along s, along t]; mat inside the glass door in the east [s0, s1, t0, t1]; cable across the mats
    desks: [103.1, 110.1, 6.66, 7.42, 5], hoist: [110.02, 1.47, 109.1, 0.5, 109.42, 1.95], tape: [[117.485, -2.91, 0.17, 0.022], [117.5, -3.015, 0.165, 0.022], [117.52, -3.115, 0.14, 0.022], [117.615, -2.97, 0.02, 0.075], [117.64, -3.175, 0.02, 0.055], [117.3, -2.195, 0.02, 0.07], [117.325, -2.165, 0.05, 0.02], [117.86, -2.585, 0.02, 0.075], [117.82, -2.615, 0.06, 0.02], [118.37, -2.83, 0.06, 0.02], [118.41, -2.86, 0.02, 0.07], [116.065, -2.25, 0.03, 0.02], [116.09, -2.275, 0.02, 0.055], [116.19, -2.905, 0.02, 0.055], [116.16, -2.93, 0.04, 0.02], [115.625, -2.345, 0.02, 0.055], [115.65, -2.32, 0.03, 0.02], [115.66, -2.92, 0.02, 0.05], [115.685, -2.935, 0.03, 0.02], [115.8, -2.565, 0.018, 0.08], [115.6, -2.535, 0.015, 0.035], [115.535, -2.335, 0.015, 0.035]], mat: [102.95, 104.5, -10.42, -9.3], cable: [[113.05, 1.3], [112.9, 1.9], [112.7, 2.44], [112.48, 3.18], [112.21, 3.92], [111.63, 4.43], [110.95, 4.65], [110.76, 4.79], [110.51, 4.82], [110.47, 5], [110.43, 5.21], [110.25, 5.34], [110, 5.55], [109.7, 5.82], [109.5, 6.2], [109.3, 6.85]],
    // what stands about [piece of build/gear.js or build/office.js, s, t, bearing, options]; h: height of what it stands on
    things: [
      ['display', 120.67, -3.42, 90, { w: 1.46, high: 1.77 }], ['tripod', 122.22, -4.62, 12, { high: 0.98, r: 0.42, heavy: true, top: [0.62, 0.48] }], ['reel', 122.05, -4.54, 0, { h: 0.98, r: 0.085, n: 3, tone: '#3a3d40' }], ['reel', 122.29, -4.66, 0, { h: 0.98, r: 0.09 }], ['reel', 122.42, -4.5, 0, { h: 0.98, r: 0.05 }], ['basket', 121.05, -6.32],
      ['chair', 120.06, -4.32, 262], ['chair', 119.94, -5.06, 284], ['chair', 120.05, -6.26, 266], ['tripod', 121.84, -6.93, 40, { high: 1.3 }], ['table', 121.22, -7.93, 6, { w: 1.34, d: 0.76 }], ['monitor', 121.4, -8.02, 188, { h: 0.75, w: 0.57, high: 0.34, low: 0.17 }], ['case', 121.74, -7.86, 14, { h: 0.75, w: 0.34, d: 0.2, high: 0.045 }], ['chair', 121.13, -8.76, 8, { chrome: true }],
      // vehicles without drivers before the front, their noses to the north: the first row from east to west, a white one behind its first; the second row, and a drum of cable, a red cart, a black box between them
      ['courier', 105.96, -6.42, 0, { w: 0.88, l: 1.95, high: 1.46, cols: 4, rows: 3, gap: 0.16, tail: 0.35, dots: false }], ['courier', 106.12, -8.9, 0, { kind: 'plain', high: 1.46, tone: '#e9ebe8' }], ['courier', 107.32, -4.88, 2.5, { kind: 'open', high: 1.44, tone: '#e2932a' }], ['courier', 108.34, -3.77, 355, { kind: 'patrol', w: 0.78, high: 1.18, tone: '#ecebe6' }], ['courier', 109.76, -3.8, 2, { kind: 'cab', w: 0.8, high: 1.36, tone: '#e07c3c' }],
      ['shuttle', 108.95, -7.28, 0], ['courier', 110.77, -7.34, 358, { high: 1.55 }], ['courier', 112.35, -6.86, 1, { high: 1.55 }], ['lifter', 107.12, -8.34, 0], ['spool', 107.72, -3.66, 20], ['case', 110.38, -6.36, 288, { w: 0.29, d: 0.22, high: 0.37 }], ['pail', 108.06, -10.14, 0, { r: 0.16, high: 0.42, tone: '#e8e8e3', fill: '#cfd1cc' }], ['chair', 104.58, -6.25, 290], ['quad', 103.62, -6.35, 60], ['case', 103.5, -7.2, 82, { w: 0.6, d: 0.4, high: 0.26 }],
      // round the second column: slope of three lanes on steps of foam, white wings on a trestle, a yellow one on a grey housing, a round board with a yellow crescent, a small rover before it; a steep slope that leans against its east face
      ['slope', 113.97, -4.57, 270], ['wings', 112.95, -4.65, 270], ['glider', 111.75, -4.7, 0], ['case', 112.02, -5.28, 4, { w: 0.44, d: 0.26, high: 0.3 }], ['target', 113.07, -3.46, 270], ['rover', 113.98, -3.53, 255, { rolls: true, mast: 0 }], ['chute', 110.8, -3.28, 92],
      ['quad', 117.3, -5, 40, { wheels: true }], ['quad', 116.9, -6, 8], ['quad', 118.57, -6.55, 76], ['quad', 120.51, -8.16, 98], ['handcart', 116.75, -7.95, 176], ['tripod', 118.07, -8.1, 0, { high: 0.92, r: 0.4, top: 'disc' }],
      ['drum', 118.08, -9.02, 0, { h: 0.68 }], ['carton', 118.5, -9.06, 18, { h: 0.68, w: 0.42, d: 0.34, high: 0.2, open: 0.35 }], ['carton', 117.79, -9.72, 4, { h: 0.68, w: 0.3, d: 0.26, high: 0.4, tone: '#b9472f' }], ['carton', 118.48, -9.72, -12, { h: 0.68, w: 0.36, d: 0.3, high: 0.3 }],
      ['firebox', 121.04, -9.76], ['pail', 120.7, -10.12], ['crate', 120.5, -9.4, 8], ['carton', 120.74, -9.76, 0, { w: 0.26, d: 0.24, high: 0.26 }], ['mats', 122.22, -9.2, 334, { w: 0.52, d: 0.52, lid: '#b5483f' }], ['walker', 122.61, -9.1, 80, { h: 0.16, chain: 2.92 }], ['wheelie', 122.57, -10.1], ['tripod', 125.69, -8.9, 20, { high: 0.96, r: 0.3, top: null }],
      // on the mats and round them: a cube of foam, a carton, a tripod with a small screen before the door of the office; folded mats and a play house of card behind the net
      ['block', 109.22, 4, 0, { w: 0.57, d: 0.6, high: 0.58, tone: '#e8cbb0' }], ['block', 109.22, 4.306, 0, { w: 0.56, d: 0.012, high: 0.57, tone: '#6a6560' }], ['carton', 108.5, 0.52, 24, { w: 0.38, d: 0.3, high: 0.38, tone: '#a87f52' }], ['tripod', 104.55, 3.55, 20, { high: 1.42, r: 0.5 }], ['mats', 112.95, 5.1, 84, { w: 0.7, d: 0.92, n: 4 }], ['carton', 113.05, 6.1, 4, { w: 0.86, d: 0.56, high: 0.62, tone: '#e3a29a', open: 0.2, fill: '#7fb3b0' }],
      // under the window of the meeting room: small parts in blue bins, screens, chairs
      ['bins', 109.5, 7.16, 180, { h: 0.764 }], ['monitor', 108.5, 7.2, 180, { h: 0.764, low: 0.15 }], ['keys', 108.5, 6.94, 180, { h: 0.764, tone: '#1a1c1e' }], ['monitor', 107.1, 7.22, 184, { h: 0.764, low: 0.13 }], ['laptop', 106.5, 7.02, 172, { h: 0.764, tone: '#2c2f33' }], ['meter', 105.75, 7.12, 180, { h: 0.764, w: 0.34, d: 0.3, high: 0.14 }], ['monitor', 104.95, 7.22, 176, { h: 0.764, low: 0.13 }], ['carton', 104.2, 7.16, 8, { h: 0.764, w: 0.3, d: 0.22, high: 0.2 }], ['case', 103.6, 7.08, 4, { h: 0.764, w: 0.4, d: 0.28, high: 0.13 }],
      ['display', 114.38, -0.77, 90, { w: 1.3, high: 2.05, tall: 1.2 }], ['chair', 109.3, 6.16, 10], ['chair', 107.75, 6.3, 340, { rest: true }], ['chair', 106.12, 6.28, 24], ['chair', 104.9, 6.3, 0], ['firebox', 102.72, 5.56, 180], ['pail', 103.12, 5.05, 0, { fill: '#b9a070' }], ['case', 103.12, 5.62, 176, { w: 0.4, d: 0.32, high: 0.36 }], ['case', 103.32, 6.05, 90, { w: 0.44, d: 0.3, high: 0.3 }], ['drawers', 103.28, 6.94, 180, { w: 0.42, d: 0.5, high: 0.62, n: 3 }],
      // on the benches under the window of the office: robots, boxes, bags, at their south end trays for small parts; a screen on wheels before the column, a desk behind it
      ['quad', 102.5, 2.62, 200, { h: 0.88 }], ['case', 102.5, 1.9, 270, { h: 0.88, w: 0.42, d: 0.3, high: 0.16 }], ['meter', 102.48, 1.34, 268, { h: 0.88, w: 0.34, d: 0.28, high: 0.13, tone: '#2c2f33' }], ['bag', 102.46, 0.78, 260, { h: 0.88, w: 0.36, d: 0.22, high: 0.26 }], ['parts', 102.6, 0.3, 30, { h: 0.88, mix: 1 }], ['quad', 102.5, -0.3, 160, { h: 0.88 }], ['straps', 102.56, -0.82, 20, { h: 0.88 }], ['carton', 102.48, -1.16, 266, { h: 0.88, w: 0.3, d: 0.24, high: 0.18 }],
      ['crate', 102.46, -1.72, 270, { h: 0.88, w: 0.4, d: 0.3, high: 0.16, tone: '#c9622e' }], ['crate', 102.46, -1.72, 270, { h: 1.04, w: 0.4, d: 0.3, high: 0.16, tone: '#c9622e' }], ['crate', 102.46, -2.2, 270, { h: 0.88, w: 0.4, d: 0.3, high: 0.16, tone: '#2a2d30' }], ['crate', 102.46, -2.2, 270, { h: 1.04, w: 0.4, d: 0.3, high: 0.16, tone: '#2a2d30' }],
      ['display', 103.28, -3.1, 270, { w: 1.21, high: 1.75, tall: 0.72 }], ['table', 102.72, -4.62, 90, { w: 1.3, d: 0.68 }], ['pc', 102.62, -4.28, 270], ['pc', 102.62, -4.9, 270], ['monitor', 102.6, -4.62, 270, { h: 0.754, low: 0.14 }], ['firebox', 102.83, -9.62, 270],
      // on the cabinets by the window of the laboratory
      ['case', 121.2, -1.06, 184, { h: 0.8, w: 0.36, d: 0.28, high: 0.13, tone: '#1c6a50' }], ['bag', 120.78, -1.0, 170, { h: 0.8, w: 0.36, d: 0.24, high: 0.36 }], ['bag', 120.2, -1.08, 196, { h: 0.8, w: 0.34, d: 0.22, high: 0.4 }], ['case', 120.5, -0.92, 180, { h: 0.8, w: 0.5, d: 0.2, high: 0.24 }],
      ['case', 119.23, -0.98, 176, { h: 0.87, w: 0.46, d: 0.3, high: 0.16 }], ['carton', 118.63, -0.96, 8, { h: 0.87, w: 0.36, d: 0.3, high: 0.24, tone: '#e6e3da' }], ['meter', 117.95, -1.12, 172, { h: 0.87, w: 0.46, d: 0.4, high: 0.2 }], ['meter', 117.95, -1.1, 176, { h: 1.07, w: 0.4, d: 0.34, high: 0.13 }], ['carton', 117.26, -0.94, 0, { h: 0.87, w: 0.44, d: 0.3, high: 0.28, open: 0.2 }], ['crate', 116.57, -0.98, 4, { h: 0.87, w: 0.4, d: 0.28, high: 0.17, fill: '#5d6a74' }], ['case', 115.97, -1.1, 186, { h: 0.87, w: 0.52, d: 0.36, high: 0.2 }], ['carton', 115.4, -1.02, -8, { h: 0.87, w: 0.32, d: 0.26, high: 0.16, tone: '#c9857a' }],
    ],
  },
  // glass front, from east to west. east: door of two leaves; gate: three panes across, two up; ribs: metal strips; fins: single panes between white fins; door: the way out in the west
  front: {
    t: -10.6, top: 4, bar: [1.98, 2.16], east: [102.83, 104.43, 2.25],
    gates: [[104.86, 107.72], [108.4, 111.25], [113.7, 116.55], [117.7, 120.57]], ribs: [111.25, 113.7], fins: [122.2, 122.7], door: [123.5, 125.05, 2.36], side: [125.05, 125.95],
    steel: [[127.6, 129, 0.12, 2.6], [135, 136.4, 0.12, 2.6]], // doors of white steel in the ribbed wall further west: s0, s1, foot, head
  },
  // before it: ramps [s0, s1, t0, t1], the rubber mats on them, lids of shafts [s, t, radius, colour of the ring]
  ramps: [[104.9, 111.4, -13.05, -10.62], [113.5, 121, -13.05, -10.62]],
  mats: [[105.1, 111, -12.95, -11.2], [113.9, 117.1, -12.95, -11.1], [117.3, 120.7, -12.95, -11.1]],
  lids: [[117.8, -13.45, 0.36, '#d99a2b'], [113.1, -14.2, 0.36, '#2f7fc6'], [121.4, -13.95, 0.36, '#2f7fc6'], [103.85, -13.35, 0.33, '#d9a52b'], [102.7, -14.1, 0.33, '#3b86c8'], [91.9, -13.85, 0.33, '#3b86c8'], [85.3, -13.85, 0.33, '#d07a2c']],
  // covered bay east of the office's south end, open to the lane, where bicycles stand; the lobby beside it. s, t: its sides, back wall and front; floor: its height over the ground
  bay: {
    s: [83.46, 88.41], t: [-5.55, -10.6], floor: 0.06, head: 4, pier: [82.95, 0.6], // pier at the east corner: where it begins, how deep it is
    doors: [[83.65, 85.17], [85.66, 87.2]], steel: 2.17, // doors of steel in the back wall [s0, s1], their head
    way: [-7.4, -5.85, 2.27], // door in the west wall, to the lobby [t0, t1, head]
    hose: [87.64, 88.33, 0.05, 1.8], reader: 87.42, eye: [85.4, 3.7], pipe: 3.86, // cabinet of a fire hose, reader for cards, camera [s, height], pipe round the walls
    bikes: [[84.2, -8.4, 2], [88, -13.15, 247], [87.36, -12.3, 250], [82.83, -13.25, 15, '#2b2e31'], [82.45, -13.55, 8, '#2b2e31']], // one inside, the others before it [s, t, bearing, colour of those that are not for hire]
    sign: [83.74, -7.75], board: [-10.5, -10.26], pot: [83.22, -10.8], // yellow sign on two legs by the east wall; another one folded up against the end of that wall [t0, t1]; plant in a pot at the foot of the pier
  },
  lobby: { s: [88.6, 91], t: [-9.9, -5.4], ceiling: 2.9 },
  // lawn between it and the lane, bed east of the bay: round shrubs [s, t, half width, height]; a low hedge on the lawn: outline, height
  green: { balls: [[95.4, -12.1, 0.86, 1.6], [92.3, -13, 0.9, 1.65], [70.4, -12.35, 1.13, 2.05]], hedge: [[94.6, -12.4], [98.4, -12.3], [99.5, -13.5], [99, -14.7], [95.2, -14.4]], high: 0.7 },
};
