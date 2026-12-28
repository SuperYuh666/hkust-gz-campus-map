// Measured plan of the rooms of the Intelligent Autonomous Driving Center (智能自动驾驶技术中心, W1-129) on the ground floor of W1, south of the
// corridor: the office, the way past the meeting room to the laboratory, the laboratory, the workshop with its glass front, and what lies before it.
//
// Sources, looked at and measured only (nothing of them ships with this app): two videos and eight photographs taken there in December 2026.
// Method: structure from motion of the videos in eight pieces (COLMAP), each turned upright and square by the straight edges of walls and doors and
// laid on what it shares with rooms measured before: the door from the corridor, the passage to the south, the glass front, which also shows in the
// 3D Gaussian Splatting tour (https://hkustgz-tour.dreamscrf.com/). Scale: the ceiling lamps of 1.8 m in the office, the four glass gates of the
// front (16.8 m in the capture) in the workshop, the passage beside it in the laboratory. Walls, doors and columns were then read by crossing
// lines of sight from two or more places. Errors: about 0.1 m where three walls or more were crossed, 0.2 to 0.4 m elsewhere, heights 0.1 m.
// The laboratory was measured again in seven of the photographs: their cameras and the places of walls, doors, panes, cabinets and lamps were solved
// for together (edges read to 2 to 3 pixels of 4032; the lamps, all of one length and in one row, tie the views to each other), which leaves about 0.05 m.
// By the same views the gates of the front stand 0.8 m further east of it than here, where they follow the capture of the outside: the plan of the
// inside is that much longer over the 115 m from the garden.
//
// Outside, the floor of the workshop lies about 0.3 m above the lane; this map has all ground floors at 0.1 m, so its ramps are flatter than the real ones.
//
// Estimated: the closed room beside the meeting room, whatever lies behind shut doors, the south end of the office, which the videos show from afar
// only, the undersides of slab and ducts. Desks stand in the rows seen in the video, not every single one of them; furniture, machines and vehicles
// are generic, screens, posters and notices show pictures drawn for this map.
//
// Metres. [s, t] in the frame of W1 (wing-plan.js): s from the garden outwards, t north; heights above the finished floor.
// Outlines run with the room on their right: along the south wall outwards, up the west wall, back along the north wall.

export const IADC = {
  floor: 0.1,
  outline: [[89.9, -5.2], [104.2, -5.2], [104.2, -10.5], [125.95, -10.5], [125.95, 4.35], [124.05, 4.35], [124.05, 6.5], [119.05, 6.5], [119.05, 14.65], [108.1, 14.65], [108.1, 17.7], [97.6, 17.7], [97.6, 15.2], [89.9, 15.2]], // round all of it: to select it by, and for the ring of light on the ground
  // glass door at the back of the recess of dark steel beside the blue panel (corridor.js): its plane, sides, head
  entry: { t: 17.83, s: [98.84, 100.76], head: 2.13 },
  office: {
    ceiling: 4.02,
    // the hall of desks; the place with the round tables; the way to the laboratory with the recess of its door
    ring: [[89.9, -5.2], [104.2, -5.2], [104.2, 13], [115.4, 13], [115.4, 12.3], [118.1, 12.3], [118.1, 13], [119, 13], [119, 14.65], [108.1, 14.65], [108.1, 17.7], [97.6, 17.7], [97.6, 15.2], [89.9, 15.2]],
    vinyl: [101, 108.1, 14.65, 17.7], // pale floor under the round tables [s0, s1, t0, t1]
    columns: [[94.4, 95.85, 6.3, 7.7], [94.4, 95.85, -3.7, -2.3]], // s0, s1, t0, t1
    exit: [91.2, 92.8, 2.15], // doors at the south end [s0, s1, head]
    joint: 8.1, tile: 0.6, lamp: 1.8, // joint across the ceiling, its panels, length of the lamps
    lamps: { t: [16.5, 13.7, 11.4, 9, 6.6, 4.2, 1.8, -0.6, -3], s: [91.2, 94, 97.2, 100.2, 102.8] }, // rows, and where the lamps in them have their middle
    way: [106.4, 109.6, 112.4, 116.9], // those over the way to the laboratory
    rows: [[12.05, 91.4, 102.9], [9.25, 91.4, 102.9], [6.45, 96.4, 102.9], [3.65, 91.4, 102.9], [0.85, 91.4, 102.9], [-1.95, 96.4, 102.9]], desk: [1.42, 0.7], // double rows of desks [t of the middle, s0, s1]; width and depth of a desk
    low: [103.72, 104.17, -3.6, 6.2], // low cabinets along the west wall
    boards: [[97.9, 14.05], [99.7, 14.1], [101.5, 14.2]], board: [1.72, 0.92, 2.02], // posters on wheels: left ends, width, foot of the posters, top
    cups: [104.6, 108.3, 0.72, 2.3], // pegboard with cups and certificates on the wall of the meeting room [s0, s1, z0, z1]
    round: [[105.75, 16.25], [102.95, 16.45]], // tables
    portal: { s: 115.05, head: 3.12 }, end: { t: [13.1, 14.52], head: 2.18 }, // where the ceiling of the way gets lower; doors at its end, to the passage in the outer part of W1
    riser: [113.3, 114.2, 2.1], closed: [112.4, 113.35, 2.13], // grey door of a shaft on the north side; door with a frosted pane on the south side
  },
  meeting: {
    ring: [[104.35, 7.1], [111.9, 7.1], [111.9, 12.85], [104.35, 12.85]], door: [109.95, 111.05, 2.13],
    band: [104.75, 109.3, 1.22, 2.98], out: [109.6, 110.7, 2.13], // glass towards the place under the net [s0, s1, sill, head]; door beside it
    table: [104.95, 108.05, 9.26, 10.7],
  },
  // laboratory: an arm along the way of the office with a niche at its end, and a wide part before the workshop; bands of glass in two of its walls
  lab: {
    ring: [[115.45, -0.6], [125.95, -0.6], [125.95, 4.35], [124.05, 4.35], [124.05, 6.45], [118.95, 6.45], [118.95, 12.84], [118.2, 12.84], [118.2, 12], [115.45, 12]],
    door: [115.53, 117.04, 2.2], note: [124.4, 125.86, 2.2], // doors to the way of the office and to the passage
    shut: [2.9, 3.7, 2.1], store: [119.28, 120.24, 2.15], // flush doors in the west wall [t0, t1, head] and in the wall north of the wide part
    cloth: [4.6, 6.04, 2.24], // black cloth over the doors to the place under the net [t0, t1, top]
    trunk: [0.84, 1.16, 4.06, 4.28, 123.45], // channel for cables under the glass: foot, top; its upright part beside the glass [t0, t1]; its west end
    cabinets: [115.96, 6.63, 10.22, 1.87], // four, with panes in their doors, along the east wall: s of their face, t0, t1, height
    benches: [115.52, 123.35, 5, -0.56, 0.16], // along the south wall: s0, s1, how many, t0, t1
    desk: [115.52, 116.16, 0.2, 3.02], arm: [115.6, 116.66, 3.86, 4.9], table: [115.66, 116.32, 4.98, 6.5], // along the east wall: desk, cabinet on castors that carries an arm, table under a cloth
    row: [117.3, 118, 7.7, 10.64], white: [118.28, 119, 2.72, 4.16], green: [119.42, 120.16, 3, 4.52], // desks: in the arm, in the wide part
    lamp: [3.285, 1.76, 0.14], lamps: [[117.18, [0.04, 1.85, 3.66, 5.48, 7.37, 9.25, 11.07]], [120.82, [0.04, 1.85, 3.66, 5.48]], [124.2, [0.04, 1.85, 3.66]]], // underside, length, width; s of their middle, t of each
    // wide duct along the east wall, which turns back at the end of the arm: underside and top, sides, south end, t where it turns, its outer edge there; outlets beside it [s0, s1, t0, t1, t of the grille]
    duct: { z: [3.94, 4.42], s: [115.5, 117.15], t: [-0.2, 8.9], turn: [[115.5, 8.9], [115.5, 10], [115.5, 10.72], [116.2, 10.78], [116.95, 10.78], [117.55, 10.66], [118.05, 10.25], [118.33, 9.6], [118.4, 8.9]], back: 117.85 },
    outlets: [[117.47, 118.36, 0.25, 2.2, 0.55], [117.47, 118.36, 4.6, 6.6, 6.38], [117.5, 118.3, 7.2, 8.95, 8.66]],
  },
  shop: {
    slab: 4.9, duct: 3.95, lamp: 3.65, // underside of the floor above and of the ducts, lamps on rods
    s: [104.25, 125.8], wall: -0.75, front: -10.5, // sides, north wall of the workshop, plane of the panes in the glass front
    net: { s: [104.25, 115.3], t: 6.95, tiles: -1.5, top: 3.75, low: [[104.25, 115.3, -0.45, 6.9]] }, // place under the net, open to the workshop: sides, its north wall; the chequered floor begins at t; the net
    door: [124.1, 125.55, 2.2], band: [115.49, 123.2, 1.225, 2.88], side: [-0.46, 4.04, 1.225, 2.88], post: 0.02, pair: [4.3, 6.35, 2.22], // towards the laboratory: door, glass [s0, s1, sill, head] and [t0, t1, …], whose last pane ends at the post; double door
    columns: [[121.25, 122.65, -4.2, -2.7], [112.3, 113.75, -3.9, -2.5]],
    // in the east wall [t0, t1, z0, z1]: windows of the office with blinds, doors, a blue banner, a board; the wall stands out a little south of the pier
    east: { windows: [[-5.35, -3.8, 1.12, 2.78], [0.46, 1.46, 1.12, 2.75]], door: [2.8, 4.35, 2.1], pier: -5.62, banner: [-6.3, -5.75, 0.36, 2.43], board: [-8.25, -7.1, 1.33, 1.95], cabinets: [0.25, 2.75] },
    lamps: { s: [106.3, 109.4, 111.2, 115, 118.3, 120.3, 124], t: [-9, -6.7, -4.6, -1.9] }, over: { s: [106.3, 109.4, 112.6], t: [0.8, 3, 5.2] },
    // two posts of a car lift, the crane on two trestles beside them [s, t]; a saloon in front of the next gate [s, t of its middle], two vehicles for deliveries further on
    lift: [[117.1, -7.4], [120.75, -7.2]], crane: [117.35, 120.9, -8.15, 2.62], saloon: [115.75, -7.45], carts: [[109.2, -5.6], [106.9, -7.3]],
    stage: [[124.55, 125.75, -5.2, -1.95, 0.58]], // plywood ramp along the west wall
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
