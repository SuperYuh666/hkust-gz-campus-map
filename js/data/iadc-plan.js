// Measured plan of the rooms of the Intelligent Autonomous Driving Center (智能自动驾驶技术中心, W1-129) on the ground floor of W1, south of the
// corridor: the office, the way past the meeting room to the laboratory, the laboratory, the workshop with its glass front, and what lies before it.
//
// Sources, looked at and measured only (nothing of them ships with this app): two videos and eight photographs taken there in December 2026.
// Method: structure from motion of the videos in eight pieces (COLMAP), each turned upright and square by the straight edges of walls and doors and
// laid on what it shares with rooms measured before: the door from the corridor, the passage to the south, the glass front, which also shows in the
// 3D Gaussian Splatting tour (https://hkustgz-tour.dreamscrf.com/). Scale: the ceiling lamps of 1.8 m in the office, the four glass gates of the
// front (16.8 m in the capture) in the workshop, the passage beside it in the laboratory. Walls, doors and columns were then read by crossing
// lines of sight from two or more places. Errors: about 0.1 m where three walls or more were crossed, 0.2 to 0.4 m elsewhere, heights 0.1 m.
// The office was then drawn into the stills of the first video from the cameras found for them, edges of floor and ceiling, columns, lamps and rows of
// desks, and moved until all of it lay on what they show; cabinets, boards, tables and what stands on them were placed one by one where lines of sight
// from two to four stills cross. That leaves 0.1 to 0.2 m around the entry, the way and the round tables, and up to 0.4 m towards the south end. The door from
// the corridor was measured again with the corridor (highbay-plan.js) and lies 2.2 m further east than the first survey had it, and the office with it:
// the strip that is left between the office and the workshop, 2.2 m deep, belongs to rooms no picture shows. From the corridor to the way it is about
// 0.45 m further in the building than here; the walls of the workshop, laid on the front, leave no more.
// The laboratory was measured again in seven of the photographs: their cameras and the places of walls, doors, panes, cabinets and lamps were solved
// for together (edges read to 2 to 3 pixels of 4032; the lamps, all of one length and in one row, tie the views to each other), which leaves about 0.05 m.
// By the same views the gates of the front stand 0.8 m further east of it than here, where they follow the capture of the outside: the plan of the
// inside is that much longer over the 115 m from the garden.
//
// Furniture and machines were placed the same way, by feet and edges that show in two or more pictures: in the laboratory in the photographs (0.05 to
// 0.1 m), in the workshop in stills of the second video (0.1 to 0.2 m). Views from above, put together from estimated depths of the same pictures
// (Depth Anything 3, https://github.com/ByteDance-Seed/Depth-Anything-3), and views of this map from the same places served to check them. Seen from
// one side only, and so to about 0.3 m: the laboratory west of s 120, the far sides of the vehicles, the corners behind the car and the crane. The video
// was taken at noon and most of the photographs in the evening; what had been moved in between stands where it was at one of the two times.
//
// Outside, the floor of the workshop lies about 0.3 m above the lane; this map has all ground floors at 0.1 m, so its ramps are flatter than the real ones.
//
// Estimated: the closed room beside the meeting room, whatever lies behind shut doors, the south end of the office, which the videos show from afar
// only, the undersides of slab and ducts. The rows of desks in the office stand where they are, with their aisles; how many places each one has, what lies on
// them, how far the first row goes on behind the boards and the far side of the easternmost row are not certain. Furniture, machines and vehicles are
// generic; screens, posters and notices show pictures drawn for this map.
//
// Metres. [s, t] in the frame of W1 (wing-plan.js): s from the garden outwards, t north; heights above the finished floor.
// Outlines run with the room on their right: along the south wall outwards, up the west wall, back along the north wall.

export const IADC = {
  floor: 0.1,
  outline: [[87.6, -5.2], [104.2, -5.2], [104.2, -10.5], [125.95, -10.5], [125.95, 4.35], [124.05, 4.35], [124.05, 6.5], [119.05, 6.5], [119.05, 14.65], [109.1, 14.65], [109.1, 17.7], [95.3, 17.7], [95.3, 15.2], [87.6, 15.2]], // round all of it: to select it by, and for the ring of light on the ground
  // glass door at the back of the recess of dark steel beside the blue panel (corridor.js): its plane, sides, head
  entry: { t: 17.83, s: [96.69, 98.61], head: 2.13 },
  office: {
    ceiling: 4.02,
    // the hall of desks; the place with the round tables; the way to the laboratory with the recess of its door
    ring: [[87.6, -5.2], [102, -5.2], [102, 13], [115.4, 13], [115.4, 12.3], [118.1, 12.3], [118.1, 13], [119, 13], [119, 14.65], [109.1, 14.65], [109.1, 17.7], [95.3, 17.7], [95.3, 15.2], [87.6, 15.2]],
    vinyl: [102.1, 109.1, 14.65, 17.7], // pale floor under the round tables [s0, s1, t0, t1]
    columns: [[92.2, 93.55, 6.6, 7.95], [92.55, 93.5, -2.65, -1.7]], hose: [7, 7.62, 0.13, 1.88], // s0, s1, t0, t1; cabinet of a fire hose in the west face of the first one [t0, t1, z0, z1]
    exit: [89.05, 90.6, 2.3], // doors at the south end [s0, s1, head]
    joint: 8.1, tile: 0.6, lamp: 1.8, // joint across the ceiling, its panels, length of the lamps
    // lamps: along s over the desks and the entry [s of the middle, t…]; across the way and the place with the round tables [t of the middle, length, s…]
    lamps: [
      [100.55, 17.1, 15.4, 13.65, 11.9, 10.15, 8.6, 6.25, 4.5, 2.7, 0.6, -1.35, -2.6, -4.4], [96.95, 17.1, 15.4, 13.65, 11.9, 10.1, 8.65, 5.2, 3.9, 2.1, 0.35, -1.35, -3.1, -4.75],
      [93.4, 13.65, 11.9, 10, 8.4, 6.2, 4.5, 2.75, 1, -0.7, -4.2], [89.7, 13.65, 11.9, 10, 8.4, 5.4, 3.65, 2.2, 0.5, -1.15, -2.85, -4.6],
    ],
    cross: [[13.82, 1.2, 103.95, 105.75, 107.55, 109.15, 110.95, 112.75, 114.5], [16.9, 1.2, 103.95, 105.75, 107.55]], low: 117, // the last one: under the lower ceiling at the end of the way
    // desks back to back in double rows: along s [t of the middle, s0, s1], along t [s of the middle, t0, t1, 1: people sit on its west side only]; width and depth of a desk
    across: [[12.12, 96.4, 100.6]], along: [[99.35, -3.2, 9.4], [95.6, -3.9, 7.3], [92.25, 8.45, 12.65], [92.25, -0.65, 6.35], [88.6, -1.35, 12.65, 1]], desk: [1.4, 0.7],
    // against the west wall, southwards: cabinets with drawers [s0, s1, t0, t1, height], cartons on the floor and on the second one [s0, s1, t0, t1, z0, z1], a bag of paper [s, t, height],
    // green bags on them [s, t, z0, z1], a low cabinet with papers; over them a grey box for switches, a board full of sheets [t0, t1, z0, z1]; bell, sign of the way out [t, height]
    chests: [[101.44, 101.9, 10.65, 11.08, 0.67], [101.42, 101.9, 7.93, 8.42, 0.7]], boxes: [[101.52, 101.92, 8.76, 9.22, 0, 0.81], [101.4, 101.8, 8.04, 8.4, 0.7, 0.96], [101.35, 101.93, 6.6, 7.1, 0, 0.67]],
    sack: [101.85, 9.44, 0.64], bags: [[101.7, 8.97, 0.81, 0.96], [101.86, 8.5, 0.7, 1.11], [101.83, 6.98, 0.67, 1.2]], way: [9.97, 0.66], papers: [101.33, 101.93, -4.1, -3.1, 0.72], switches: [6.4, 7, 2.94, 3.84], sheets: [-1.4, 2.05, 1.2, 3.15], alarm: 4.35,
    vase: [99.3, 7.95], plate: [100.2, 100.82, 12.13, 12.49], cables: [[100.57, 12.38], [100.84, 12.12]], // dried flowers on the desks; under the first ones a plate that belongs in the floor [s0, s1, t0, t1], and thick cables from the edge of the desk to the floor
    boards: [95.61, 13.97, 4, 0.05], board: [1.28, 1.01, 1.92], // boards on wheels with posters, one beside the other: east end, t of the first, how many, how much further north each next one; width, foot of the posters, top
    cups: [104.5, 109.08, 0.58, 2.12], // pegboard with cups and certificates on the wall of the meeting room [s0, s1, z0, z1]
    small: [103.58, 1.88], // small picture in a blue frame [s, height] on the same wall
    round: [[105.12, 15.92], [107.87, 15.91]], seats: [[104.77, 15.5, -35], [105.35, 16.5, 160], [107.66, 15.42, -20], [107.2, 16.3, -115]], // tables; chairs at them [s, t, bearing]
    portal: { s: 115.05, head: 3.12 }, end: { t: [13.1, 14.52], head: 2.18 }, // where the ceiling of the way gets lower; doors at its end, to the passage in the outer part of W1
    // doors that stay shut [s0, s1, head]: in the south wall of the way, in its north wall, and a grey one of two leaves with notices
    closed: [112.35, 113.4, 2.25], north: [[111.05, 112.15, 2.25], [112.6, 113.75, 2.25]], riser: [116.1, 117.2, 2.1],
  },
  meeting: {
    ring: [[104.35, 7.1], [112.15, 7.1], [112.15, 12.85], [104.35, 12.85]], door: [110.8, 111.9, 2.25],
    band: [104.75, 109.3, 1.22, 2.98], out: [109.6, 110.7, 2.13], // glass towards the place under the net [s0, s1, sill, head]; door beside it
    table: [104.95, 108.05, 9.26, 10.7],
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
    s: [104.25, 125.95], wall: -0.75, front: -10.5, // sides, north wall of the workshop, plane of the panes in the glass front
    // place under the net, open to the workshop: sides, its north wall; the chequered floor begins at t; the net, whose rails stand out west and south of it, where it hangs down before the corner of the laboratory
    net: { s: [104.25, 115.3], t: 6.95, tiles: -1.5, top: 3.75, rail: [115.72, -1.62] },
    door: [124.1, 125.55, 2.2], band: [115.49, 123.2, 1.225, 2.88], side: [-0.46, 4.04, 1.225, 2.88], post: 0.02, pair: [4.3, 6.35, 2.22], // towards the laboratory: door, glass [s0, s1, sill, head] and [t0, t1, …], whose last pane ends at the post; double door
    columns: [[121.45, 122.6, -3.9, -2.75], [112.8, 114.1, -4.17, -2.87]], pier: [121.95, 122.65, -10.4, -9.58], // the pier stands behind the glass, between the last gate and the door
    // in the east wall [t0, t1, z0, z1]: windows of the office with blinds, doors, a blue banner, a board, cabinets before it; the wall stands out a little south of the pier
    east: { windows: [[-5.35, -3.8, 1.12, 2.78], [-2.72, -1.15, 1.12, 2.75], [0.46, 1.46, 1.12, 2.75]], door: [2.8, 4.35, 2.1], pier: -5.62, banner: [-6.3, -5.75, 0.36, 2.43], board: [-8.25, -7.1, 1.33, 1.95], cabinets: [[0.25, 2.75], [-2.7, -1.3]] },
    lamps: { s: [106.3, 109.4, 111.2, 115, 118.3, 120.3, 124], t: [-9, -6.7, -4.6, -1.9] }, over: { s: [106.3, 109.4, 112.6], t: [0.8, 3, 5.2] },
    // two posts of a car lift [s, t]; the crane between them: s of its trestles, t and underside of its beam, where the hoist hangs; a white saloon, its nose to the north [s, t of its middle]
    lift: [[118.25, -7.08], [120.93, -7.09]], crane: [118.46, 120.66, -7.22, 2.52, 120.34], saloon: [116.1, -7.4],
    // ramp of plywood along the west wall: its sides, foot, upper edge, end, height; planks laid on it [s0, t1, t0, thickness]; a row of blocks under black cloth behind it [t0, t1, height]; black cloth on a pole along the wall [t0, t1, s, height]; low sign, notice, switches [t, height] and a tray [t0, t1] by the wall
    stage: { s: [124.65, 125.95], t: [-1.55, -3.7, -5.85], h: 0.73, deck: [124.95, -4.87, -5.64, 0.12], edge: [-6.12, -5.73, 1.03], cloth: [-8.25, -6, 125.85, 1.9] }, west: { exit: [-8.72, 0.65], notice: [-9.55, 1.53], plate: [-9.12, 1.3], tray: [-10.2, -9.42] },
    bench: [121.15, 121.87, -6.6, -5.15, -3.98], box: [118.3, 119.55, -10.2, -8.65, 0.68], dark: [115.46, 115.7, -1.55, -0.82, 2.05], // white table of two parts; box of plywood used as a table; black housing under the net
    // along the wall of the laboratory, from west to east: yellow cabinet, red trolley, low cabinets, higher ones with black tops [s0, s1, t of their face, height]
    row: { yellow: [122.7, 123.3, -1.33, 1.05], trolley: [122.2, 122.62, -1.28, 0.95], low: [120.45, 122.12, -1.32, 0.8], high: [116.1, 120.4, -1.54, 0.87] },
    unit: [120.89, -7.5], hydrant: [-3.72, -3.02], // motor and tank of the lift; cabinet in the west face of the second column [t0, t1]
    // what stands about [piece of build/gear.js or build/office.js, s, t, bearing, options]; h: height of what it stands on
    things: [
      ['display', 121.2, -3.42, 90, { w: 1.46, high: 1.77 }], ['tripod', 122.62, -4.22, 12, { high: 0.98, r: 0.42, heavy: true, top: [0.62, 0.48] }], ['reel', 122.46, -4.14, 0, { h: 0.98, r: 0.085, n: 3, tone: '#3a3d40' }], ['reel', 122.68, -4.26, 0, { h: 0.98, r: 0.09 }], ['reel', 122.8, -4.1, 0, { h: 0.98, r: 0.05 }], ['basket', 121.54, -6.32],
      ['chair', 120.42, -4.32, 262], ['chair', 120.24, -5.06, 284], ['chair', 120.38, -6.26, 266], ['tripod', 122.27, -6.93, 40, { high: 1.3 }], ['table', 121.7, -7.93, 6, { w: 1.34, d: 0.76 }], ['monitor', 121.86, -8.02, 188, { h: 0.75, w: 0.57, high: 0.34, low: 0.17 }], ['case', 122.18, -7.86, 14, { h: 0.75, w: 0.34, d: 0.2, high: 0.045 }], ['chair', 121.62, -8.76, 8, { chrome: true }],
      ['van', 113.95, -7.1], ['shuttle', 110.65, -7.1], ['stacker', 111.68, -4.1, 90], ['skate', 109.1, -4.6, 75], ['display', 107.8, -4.75, 57, { w: 1.4, high: 1.76 }], ['cone', 113, -5.2],
      ['slope', 115.28, -4.37, 285], ['wings', 114.46, -4.6, 285], ['rover', 115.25, -3.42, 330, { rolls: true, mast: 0 }], ['board', 115.16, -3.32, 333, { h: 0.19 }], ['board', 114.7, -3.22, 342, { oval: true, l: 1.2, w: 0.42, tone: '#ecebe6' }],
      ['quad', 118.6, -5, 40, { wheels: true }], ['quad', 118.3, -6, 8], ['quad', 119.3, -6.55, 76], ['quad', 121.05, -8.16, 98], ['handcart', 117.66, -7.95, 176], ['tripod', 118.85, -8.1, 0, { high: 0.92, r: 0.4, top: 'disc' }],
      ['drum', 118.86, -9.02, 0, { h: 0.68 }], ['carton', 119.24, -9.06, 18, { h: 0.68, w: 0.42, d: 0.34, high: 0.2, open: 0.35 }], ['carton', 118.6, -9.72, 4, { h: 0.68, w: 0.3, d: 0.26, high: 0.4, tone: '#b9472f' }], ['carton', 119.22, -9.72, -12, { h: 0.68, w: 0.36, d: 0.3, high: 0.3 }],
      ['firebox', 121.76, -9.76], ['pail', 121.4, -10.12], ['crate', 121.18, -9.4, 8], ['carton', 121.44, -9.76, 0, { w: 0.26, d: 0.24, high: 0.26 }], ['mats', 122.62, -9.2, 334, { w: 0.52, d: 0.52, lid: '#b5483f' }], ['walker', 122.97, -9.1, 80, { h: 0.16, chain: 2.92 }], ['wheelie', 122.93, -10.1], ['tripod', 125.72, -8.9, 20, { high: 0.96, r: 0.3, top: null }],
      // on the cabinets by the window
      ['case', 121.86, -1.06, 184, { h: 0.8, w: 0.36, d: 0.28, high: 0.13, tone: '#1c6a50' }], ['bag', 121.4, -1.0, 170, { h: 0.8, w: 0.36, d: 0.24, high: 0.36 }], ['bag', 120.86, -1.08, 196, { h: 0.8, w: 0.34, d: 0.22, high: 0.4 }], ['case', 121.12, -0.92, 180, { h: 0.8, w: 0.5, d: 0.2, high: 0.24 }],
      ['case', 119.9, -0.98, 176, { h: 0.87, w: 0.46, d: 0.3, high: 0.16 }], ['carton', 119.36, -0.96, 8, { h: 0.87, w: 0.36, d: 0.3, high: 0.24, tone: '#e6e3da' }], ['meter', 118.74, -1.12, 172, { h: 0.87, w: 0.46, d: 0.4, high: 0.2 }], ['meter', 118.74, -1.1, 176, { h: 1.07, w: 0.4, d: 0.34, high: 0.13 }], ['carton', 118.12, -0.94, 0, { h: 0.87, w: 0.44, d: 0.3, high: 0.28, open: 0.2 }], ['crate', 117.5, -0.98, 4, { h: 0.87, w: 0.4, d: 0.28, high: 0.17, fill: '#5d6a74' }], ['case', 116.96, -1.1, 186, { h: 0.87, w: 0.52, d: 0.36, high: 0.2 }], ['carton', 116.42, -1.02, -8, { h: 0.87, w: 0.32, d: 0.26, high: 0.16, tone: '#c9857a' }],
    ],
  },
  // glass front, from east to west. gate: three panes across, two up; ribs: metal strips; fins: single panes between white fins; door: the way out
  front: {
    t: -10.6, top: 4, bar: [1.98, 2.16],
    gates: [[104.2, 107.35], [108.05, 111.2], [113.9, 117.1], [117.85, 121]], ribs: [111.2, 113.9], fins: [121.5, 122.3, 123.1], door: [123.8, 125.4, 2.36], side: [125.4, 125.95],
    small: [103, 104.2, 2.4], steel: [[127.6, 129, 0.12, 2.6], [135, 136.4, 0.12, 2.6]], // glass door beside the first gate; doors of white steel in the ribbed wall further west: s0, s1, foot, head
  },
  // before it: ramps [s0, s1, t0, t1], the rubber mats on them, lids of shafts [s, t, radius, colour of the ring]
  ramps: [[103.9, 111.4, -13.05, -10.62], [113.5, 121.4, -13.05, -10.62]],
  mats: [[104.6, 110.9, -12.95, -11.2], [114.2, 117.45, -12.95, -11.1], [117.6, 120.9, -12.95, -11.1]],
  lids: [[117.8, -13.45, 0.36, '#d99a2b'], [113.1, -14.2, 0.36, '#2f7fc6'], [121.4, -13.95, 0.36, '#2f7fc6']],
  // lawn between it and the lane: two round shrubs [s, t, half width, height], a low hedge before them: outline, height
  green: { balls: [[95.4, -12.1, 0.86, 1.6], [92.3, -13, 0.9, 1.65]], hedge: [[94.6, -12.4], [98.4, -12.3], [99.5, -13.5], [99, -14.7], [95.2, -14.4]], high: 0.7 },
};
