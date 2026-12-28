// Measured plan of the rooms inside W1: 嗨呗天地 · High Bay, the lobby in front of it and the corridor behind it.
//
// Sources, looked at and measured only (nothing of them ships with this app): photographs and videos taken in the building for this map
// (December 2026); the floor plan on a wall of W2 with the outline of the High Bay on it; the axonometric of the hall that reMIX
// studio published on gooood (red-bird-maker-space-by-remixstudio.htm); horizontal cuts of the 3D Gaussian Splatting tour
// (https://hkustgz-tour.dreamscrf.com/) for the walls that also show outside.
// Method: the axonometric and the wall plan were turned into the frame of W1 by the columns and wings they share with the capture;
// paths and walls of the videos came from structure from motion (COLMAP) and were laid on them; the cameras of three photographs of
// the hall were fitted to the column, the edge of the gallery, the stair and the pool (a few pixels of 1600), which gave the heights, the
// net, the letters, the screens and the line on the floor. The sources agree to 0.3–0.5 m; heights are good to about 0.2 m.
// The front of the lobby was read from horizontal cuts and thin elevations of the capture between 1.4 and 10 m, laid on the edges of the hub
// and of W2 first (there the capture lies 2.0 m east and 2.4 m south of this map). The corridor with the lifts was measured in the frame of
// W2, whose north front its far end meets.
// Estimated: what lies behind closed doors, the south bay's paving, the far end of the upper floor, the first floor of the lobby but for its
// stair. In the video the way from the front to the opening of the hall is about three metres shorter than on this map; the stair stands
// where the glazed block over it lets its flights go on upwards. Furniture is generic.
//
// Metres. [s, t] in the frame of W1 (wing-plan.js): s from the garden outwards, t north; heights above the ground floor.
// Outlines run with the room on their right: along the south wall outwards, up the west wall, back along the north wall.

export const HALL = {
  // ground floor. The hall runs from W1 under the terrace of the court into W2, whose walls are turned by 8.5°
  ring: [[36.2, -0.9], [49.8, -0.9], [49.8, 9.6], [49.6, 16.4], [49.5, 21.5], [49.05, 30.5], [48.3, 39.6], [47.3, 47.3], [45.4, 60.8], [31.7, 58.8], [34.2, 40.3], [29, 40.3], [29.65, 36.4], [29.7, 35.4], [29.7, 22.2], [30.3, 22.2], [30.3, 17.2], [36.2, 17.2]],
  floor: 0.1, upper: 6.12, membrane: 4.3, ceiling: 9.95, beams: 9.45, // finished floors; the luminous ceiling under the gallery; slab and beams above the hall
  fascia: [3.74, 6.14], // the turquoise edge of the gallery
  // edge of the gallery towards the void, from the head of the stair round the balcony and north to the cross gallery
  edge: [[38.45, 10.35], [38.62, 10.02], [39.1, 9.86], [40.2, 9.82], [41.4, 9.82], [42.4, 9.86], [43.3, 10.05], [44.2, 10.5], [44.85, 11.2], [45.25, 12.1], [45.42, 13.2], [45.4, 14.6], [45.2, 17.2], [44.85, 20.4], [44.6, 23.7], [44.35, 27.8], [44, 35.9], [43.55, 42], [43.1, 47.4], [42.75, 50.8]],
  cross: [33, 49.5], // where its edge meets the east wall
  // upper floor: walls round the galleries, from the south-east corner outwards. The rooms behind the south, the south-west and the north wall are closed
  gallery: [[36.35, 7], [45.7, 7], [45.7, 9], [54.2, 9], [54.2, 17.6], [50, 17.6], [48.3, 42.2], [52, 42.8], [51, 52.9], [46.4, 53], [32.7, 51]],
  cupboards: [[49.95, 17.8], [48.25, 42.2]], // turquoise cupboards and shelves along the west wall, 0.75 m deep
  // stair along the east wall, 36 steps to the gallery, rising southwards and narrowing on its way: [t of its foot, t of its head, z0, z1, west edge, east edge]
  flights: [
    { t: [23.9, 20.6], z: [0.1, 2.04], n: 12, w: [41.5, 40.35], e: [39.5, 38.4] },
    { t: [18.65, 15.2], z: [2.04, 4.08], n: 12, w: [39.95, 39.05], e: [36.35, 36.35] },
    { t: [13.8, 10.35], z: [4.08, 6.12], n: 12, w: [38.85, 38.45], e: [36.35, 36.35] },
  ],
  landings: [{ z: 2.04, ring: [[36.35, 20.6], [40.35, 20.6], [39.95, 18.65], [36.35, 18.65]] }, { z: 4.08, ring: [[36.35, 15.2], [39.05, 15.2], [38.85, 13.8], [36.35, 13.8]] }],
  // turquoise steps to sit on beside the stair: risers at these t, all of the same height up to the first landing
  bleachers: { s: [30.3, 38.4], t: [23, 22.2, 21.4, 20.6], back: 17.2, z: 2.04 },
  // the turquoise mouth over the stair and the gallery beside it: a wall hangs down from the ceiling in front of a lower, turquoise one, which
  // rounds into the wall beside the stair; four bars of light in it, [s, t0, t1]; behind the head of the stair a room with a glass front
  mouth: { t: 17.2, s: 36.35, top: 8.55, r: 1.65, bars: [[38.2, 7.8, 16.5], [40.65, 7.7, 16.5], [43.3, 7.4, 16.2], [45.95, 9.4, 16]], window: [38.3, 45.25, 6.3, 8.45] },
  wall: { door: [33.3, 34.7, 2.04, 4.15], screen: [30.45, 33.2, 2.3, 8.6] }, // white wall at t 17.2 behind the topmost step
  column: { at: [35.5, 29.05], r: 0.71, led: 0.77, foot: 0.5, top: 5.05 }, // LED screen round a column, on a foot of brushed steel
  strip: { t: [18.6, 36.7], z: [2.4, 3.62], out: 0.5 }, // LED screen above the shelves of the west wall, on their header
  letters: { text: 'HIGHBAY', t: [19.5, 27.8], z: [4.28, 5.58] }, // on the edge of the gallery, read from the lobby side
  net: { s: [36.05, 43.5], t: [32.35, 42], low: [6.33, 6.78], high: [7.85, 8.3] }, // white frame of two rings with a net between them, hung over the void
  // rim of the glass pool for underwater robots
  pool: { rim: [[37.8, 42.2], [38.7, 42.25], [40.2, 43.3], [41.5, 44.5], [42.1, 45.6], [42.2, 47.1], [41.95, 49.1], [41.6, 51.2], [41.35, 52.8], [40.6, 54.1], [39.4, 55.5], [37.7, 57.1], [36.9, 57.3], [35.5, 57], [34.4, 56.2], [34.2, 55], [34.6, 51.6], [35.7, 49.5], [36.2, 46.8], [36.8, 43.9], [37.1, 42.8]], z: 1.35 },
  turquoise: [[41.55, 23.9], [42.2, 26.4], [43.1, 31.6], [32.4, 31.6], [31, 31], [30, 30], [29.72, 29.2], [29.72, 22.2]], // the floor in front of the stair and round the column
  // white line in a grey band, the course of the driverless vehicles
  track: [[43.6, 4.4], [42.9, 12], [42.75, 20], [42.5, 24.2], [41.2, 25.7], [38, 26.4], [35, 27], [33.5, 29.2], [33.6, 32.6], [35.4, 35.8], [38.6, 37.6], [42, 37.4], [44.8, 35.9], [46.2, 32.4], [46.75, 27], [47, 20], [47.2, 12], [47.1, 4.4], [45.4, 2.6]],
  // doors: automatic glass door of the south wall [s0, s1, height, sliding part], double door into the corridor of W1 (west wall) and glass
  // wall and door of the north wall, measured along it from its west end
  south: { s: [41.4, 46.7], h: 3.1, slide: [42.3, 45.8], transom: 2.53 }, west: { t: [19.25, 21.05], h: 2.18, glass: [37, 39.2, 2.35] }, north: { glass: [0.5, 6.9], h: 3.4, door: [8.4, 9.9] },
  // opening to the lobby; dark glass above it, through which the first floor of the lobby looks into the hall
  gate: { s: 29.7, t: [23.3, 35.4], h: 3.3, glass: [23.6, 33, 6.45, 8.75] },
  recess: { step: [[29.65, 36.4], [30.6, 36.45], [31.8, 36.85], [32.8, 37.7], [33.5, 38.9], [33.9, 40.3]], h: 4.2 }, // workshop niche beside the lobby: curved edge of its low platform
  // dark wall by the pool: a line of light on it, [metres from its south corner (34.2, 40.3), height], and lettering below
  dark: { line: [[0, 4.22], [5.8, 4.19], [6.7, 4.17], [7.24, 4.12], [7.73, 4.05], [8.11, 3.96], [8.45, 3.87], [9, 3.75], [9.28, 3.71], [9.7, 3.67], [10.6, 3.64], [18.6, 3.64]], text: 'SUBMARINES', at: [0.55, 4.85], z: [3.28, 3.76] },
  bay: { s: [35.4, 49.5], t: [-10.6, -0.9], glass: -6, h: 4 }, // covered bay in front of the south door, glazed towards the podium
};

// Lobby of W1 and W2 in front of the hall, and the corridor past the lifts, which runs north from it through W2. [s, t] in the frame of W1;
// lists called `w2` and everything of the corridor are [s, t] in the frame of W2.
export const LOBBY = {
  floor: 0.1, ceiling: 4.19, soffit: 3.75, baffle: [3.42, 3.54], void: 4.15, // ground floor: white ceiling, lower one behind the stair, coloured blades before a dark void
  first: 5.6, upper: 9.56, second: 11.1, top: 15.4, // first floor, its ceiling, the floor above, top of the well over the stair
  // front: s of the glass, from W1's base to W2's; the doors between the two lower corners; beyond `t[1]` the glass goes up two storeys before a closed room
  front: { s: 10.35, t: [21.66, 30.7, 38.45], doors: [26, 29.9], open: [26.95, 28.95], leaf: 2.7, head: 3.05, soffit: 3.95, strip: [1.28, 1.42], beam: [22.95, 30.7, 9.7], pane: 1.35 },
  trees: [[-76.6, -2.9, 6.4, 2.1, 'dense'], [-72.7, -3.7, 7.2, 1.7, 'open']], // in the lawn beside the doors, on the map: x, y, height, radius, kind (capture; their kinds after a video)
  ends: { south: 21.8, west: 29.5, north: [[23.5, 32.65], [10.45, 30.74]] }, // walls: south, west (beside the opening of the hall), north from its far end
  // stair of three flights side by side, along t: lanes [s0, s1], [foot, head] in t, levels, steps; two landings
  flights: [
    { s: [20.65, 22], t: [29.1, 25.7], z: [0.1, 2], n: 12 },
    { s: [22.05, 23.4], t: [25.7, 29.05], z: [2, 3.8], n: 12 },
    { s: [23.45, 24.7], t: [29.05, 24.65], z: [3.8, 5.6], n: 13 },
  ],
  landings: [{ s: [20.65, 23.4], t: [23.55, 25.7], z: 2 }, { s: [22.05, 24.7], t: [29.05, 30.65], z: 3.8 }],
  // opening of the first floor round it
  well: [[20.3, 23.5], [23.42, 23.5], [23.42, 24.65], [24.75, 24.65], [24.75, 30.7], [22.03, 30.7], [22.03, 29.1], [20.3, 29.1]],
  tray: [[24.95, 25.2], [26.2, 25.6], [26.2, 30.6], [24.95, 31.2]], step: 26.45, // recess in the lower ceiling; where the blades begin
  green: { south: [20.4, 25], pier: [25, 25.35, 22.8], w2: [20.8, -16.5] }, // walls of plants: beside the stair, and s of the one on W2's side with its north end
  kiosk: [[19.35, 27.35, 28.05, 2.2], [19.4, 26.6, 27.1, 2.05]], // touch screen and sign: s of the front, t0, t1, height
  mat: [10.5, 12.7],
  // corridor: s of its west wall, from the opening of the hall to the glass of W2's north front; east side from there back to the corner with the plants
  corridor: {
    west: 27.1, t: [-14.95, 16.1], east: [[24.3, 16.1], [24.3, 8.4], [25, 8.4], [25, -2.2], [24, -2.2], [24, -8.5], [24.15, -8.5], [24.15, -10.07], [23.3, -10.07], [23.3, -9.85], [21.1, -9.85], [21.1, -16.5], [20.8, -16.5]],
    // west wall northwards: perforated sheet, lifts (their numbers), plain, dark panels, the way into W2, white door
    wall: [['perf', -14.95, -9.5], [3, -9.5, -8.4], ['perf', -8.4, -6.95], [2, -6.95, -5.9], ['perf', -5.9, -4.55], [1, -4.55, -3.5], ['perf', -3.5, -0.7], ['plain', -0.7, 0.2], ['dark', 0.2, 2.5], ['perf', 2.5, 5.2], ['way', 5.2, 7.5], ['perf', 7.5, 9.5], ['dark', 9.5, 11], ['plain', 11, 16.1]],
    way: 4.6, door: [11.1, 12.2], // how deep the way into W2 is shown; white door
    pier: [22.3, 23.65, -15.24, -14.1], // free-standing, with the cabinet of a fire hose
    doors: { white: [21.76, 22.88], timber: [-16.07, -15.14, -14.5] }, // beside the opening of the hall: in the wall across the corridor, in the one along it with a dark pane beside it
    beyond: 3.6, // depth of what shows behind the glass at the far end
  },
};

// Corridor of W1 behind the west door of the hall, as far as the doors to the yard between W1 and W2. [s, t] in the frame of W1.
// Method: the path of one walk through it came from structure from motion; both walls, the ceiling and the floor were unrolled from its stills
// and read. The length was set by two pairs of doors which the capture shows from the yard, 4.8 m apart in both, and by the west wall of the hall; the
// tiles of the ceiling (1.2 x 0.6 m) come out 2 % short with it. Two photographs along the corridor, whose cameras were fitted to its lines (1 to 3
// pixels of 1600), then gave the cross-section (to 3 cm), heights (to 5 cm) and the places from s = 62 to 73 and 86 to 98 (to 0.1 to 0.3 m); elsewhere
// they are good to about 0.5 m. The recess of IADC with the lettering beside it comes from a third one: to about 3 cm. How deep the rooms and passages beside the corridor go is an estimate.
export const CORRIDOR = {
  floor: 0.1, ceiling: 2.92, t: [18.8, 21.52], end: 130.4,
  // small lobby behind the door of the hall: s, t; glass door in its south wall, window to an office in its north wall [s0, s1, sill, head]
  lobby: { s: [49.75, 52.1], t: [18.5, 21.95], door: [51.15, 52.02], window: [49.95, 51.55, 1.25, 2.5], hall: [19.25, 21.05, 2.28] },
  // portal of bronze-coloured steel: front, plane of the doors, back; its sides; doors [t0, t1, head]; soffit; lettering
  portal: { s: [52.1, 53.45, 54.05], t: [18.95, 21.35], door: [19.14, 21.16, 2.3], soffit: 2.72, text: 'W1', names: ['BIO-IERF', 'IADC'] },
  // what stands in the two walls, outwards: [kind, s0, s1, …]; between them plain panels, from the steel door on plain plaster.
  // glass: white glass in a black frame · blue: the same in blue with a name · door, doors: recess with one or two leaves · way: passage [depth]
  // closet: stands out of the wall [by] · leaf: door flush with the wall · steel: recess of dark steel [depth, top of its frame] · hall: opening of the unfinished hall · yard: doors to the yard [open]
  north: [['glass', 54.12, 57.05], ['door', 57.05, 58.8], ['glass', 60.75, 63.45], ['door', 65.4, 66.8], ['glass', 66.8, 70], ['door', 70, 71.7], ['doors', 72.45, 74.4], ['glass', 76.65, 79.55], ['way', 81.5, 83.7, 8], ['closet', 83.7, 86.6, 0.42], ['hall', 108.6, 110.5], ['yard', 115.6, 117.8, 1], ['yard', 120.4, 122.4, 0]],
  south: [['mural', 54.5, 59.52], ['glass', 59.6, 61.45], ['blue', 61.45, 62.36, 'BIO-IERF', 'W1-123 OFFICE'], ['way', 63.1, 64.8, 7], ['doors', 81.3, 83.35], ['leaf', 88.3, 89.15], ['blue', 97.84, 98.75, 'IADC', 'W1-129 OFFICE', '智能自动驾驶技术中心', 'Intelligent Autonomous Driving Center'], ['steel', 98.75, 100.85, 0.97, 2.71], ['glass', 100.85, 103.55], ['way', 119.1, 121.4, 9.4]],
  // on the walls: screens [wall, s0, s1, z0, z1, on], black tablets, green signs, bells over red buttons, flush doors of hydrants
  screens: [['N', 54.57, 55.88, 1.26, 1.99, 1], ['N', 61.4, 62.75, 1.25, 2, 0], ['N', 67.45, 68.85, 1.26, 2.1, 1], ['N', 77.42, 78.7, 1.26, 2.05, 1], ['S', 59.86, 61.22, 1.35, 2.1, 1]],
  tablets: [['N', 59.27], ['N', 64.87], ['N', 69.1]], signs: [['N', 54.75, 0.7], ['N', 68.65, 0.5], ['N', 76.15, 0.52], ['N', 97.1, 0.53], ['N', 111.35, 0.53]],
  bells: [['S', 59.2], ['S', 67.7], ['N', 96.8], ['S', 107.2]], hydrants: [['S', 71.3, 72.05], ['N', 95.8, 96.75]],
  wash: [96.6, 97.05, 0.88, 1.48], shower: [96.85, 19.2, 2.2], drain: [97.2, 18.97], red: 87.95, plan: [80.42, 81.36], label: 80.9, // niche for rinsing eyes [s0, s1, z0, z1], shower [s, t, z] and outlet before it; box of extinguishers; board with the plan of W2; the name of the hall in blue
  // across it: joint in the ceiling; glass door: leaf that is shut, hinge of the open one, fixed panel on the north side, heights of leaf and frame;
  // door in dark steel in a white wall: its sides, heights; roller shutter with a marked field before it
  joint: 64.95, glass: { s: 86.65, shut: [18.88, 19.95], free: 20.95, panel: 21.1, leaf: 2.72, head: 2.81 }, steel: { s: 103.8, t: [19.09, 21.5], leaf: 2.62, head: 2.8 }, shutter: 118.95, field: [118.95, 120.05],
  // ceiling: joints along it, lines of light [t, from, to, first lamp]: lamps of 1.5 m every 2.34 m (two tiles) in channels of metal; grilles [s0, s1, t0, t1]
  joints: [19.91, 20.5], lamps: [[21.03, 54.3, 64.5, 55.8], [19.38, 54.3, 59.3, 54.9], [19.38, 61.3, 64.5, 61.5], [21.03, 65.4, 86.1, 67], [19.38, 65.4, 86, 65.9], [21.03, 87.2, 102.8, 88.3], [19.38, 87.2, 94.6, 88.2], [19.38, 97, 102.6, 97.5], [21.03, 104.3, 118.6, 106.1], [19.38, 104.3, 118.5, 105.7]], lamp: [1.5, 2.34],
  grilles: [[59.45, 61.15, 19.34, 19.88], [69.26, 71.02, 19.95, 20.47], [94.9, 96.75, 19.34, 19.88]],
  // unfinished hall under the raised court, open towards the yard between posts: s, t, underside of the deck, rows of columns [s, t…];
  // closed room between it and the yard: s of its face, t of its corner; recess in the wall of W2 [s0, s1, t], its roller door [s0, s1, head]; main water pipe
  under: { s: [97, 113.35], t: [21.9, 45], h: 3.97, columns: [[104.8, 28.4, 36.9, 44.6], [98.2, 28.4, 36.9, 44.6]], room: [111.4, 28.2], recess: [104.3, 110.4, 48.8], shutter: [105.8, 109.1, 2.9], pipe: 109.8 },
};
