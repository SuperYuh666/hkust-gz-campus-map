// Measured plan of the rooms inside W1: 嗨呗天地 · High Bay, the lobby in front of it and the corridors behind and beside it.
//
// Sources, looked at and measured only (nothing of them ships with this app): photographs and videos taken in the building for this map
// (December 2026); the floor plan on a wall of W2 with the outline of the High Bay on it; the axonometric of the hall that reMIX
// studio published on gooood (red-bird-maker-space-by-remixstudio.htm); horizontal cuts of the 3D Gaussian Splatting tour
// (https://hkustgz-tour.dreamscrf.com/) for the walls that also show outside.
// Method: paths and walls of the videos came from structure from motion (COLMAP) and were laid on the wall plan, the axonometric and the
// columns and wings that they share with the capture. The hall was then solved in one least-squares fit: the cameras of four photographs (from
// its stair, from the first landing towards the south door, two from the pool southwards) and of a walk past its north door, together with some
// fifty points and edges read by hand in two or more of them and about 800 automatic matches; most of them come out within 3 pixels of 4000.
// Colours, the lines on the floor and what stands on it were read with the same cameras. Errors: walls, gallery, column and net about 0.15 m
// across the hall and 0.3 m along it, heights 0.05 m; the stair and the turquoise mouth over it up to 0.7 m along the hall, because the photograph
// taken on the stair disagrees by that much with those from the pool.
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
  ring: [[37.15, 0], [49.55, 0], [49.55, 9.6], [49.55, 16.4], [49.55, 21.5], [49.5, 30.5], [49.33, 35.5], [48.98, 39.8], [45.84, 60.88], [32.94, 58.97], [35.7, 40.3], [29, 40.3], [29.65, 36.4], [29.7, 35.4], [29.7, 22.2], [30.3, 22.2], [30.3, 18.4], [37.15, 18.4]],
  floor: 0.1, upper: 6.02, membrane: 3.72, ceiling: 10.2, beams: 9.75, // finished floors; the luminous ceiling under the gallery; slab and beams above the hall
  lowered: { z: 8.7, s: 37.07 }, // a white ceiling hung lower over the seats, the column and the opening to the lobby: height, its edge towards the void
  fascia: [3.66, 6.12], // the turquoise edge of the gallery
  // edge of the gallery towards the void, from the head of the stair round the balcony and north to the cross gallery
  edge: [[39.05, 12.95], [39.35, 12.72], [39.85, 12.48], [40.45, 12.27], [41.1, 12.09], [41.7, 11.99], [42.35, 11.95], [43, 12], [43.75, 12.25], [44.4, 12.75], [44.95, 13.4], [45.3, 14.2], [45.47, 15.2], [45.54, 16.5], [45.57, 20.9], [45.52, 25], [45.42, 30], [45.08, 36], [44.3, 45], [43.18, 53.48]],
  cross: [33.87, 52.65], // where its edge meets the east wall
  bands: [37.36, 40.4, 43.42], trim: 0.25, // strips of metal between the panels of the luminous ceiling north of it (s at t 53; they run along W2, the last one goes on where the strip under the edge ends); width of the one along the front of the west wall
  joints: [-1, 10.2, 20.4, 30.4, 40.7], // t of the joints between the panels of its long part (those from t 20 on seen on the walk of 31 December 2026, as are the small projectors that hang before the head of the west wall)
  beamers: [20.1, 25.9, 32.7, 38.9, 44.1, 48.3, 52.4, 56.6],
  // upper floor: walls round the galleries, from the south-east corner outwards. The rooms behind the south, the south-west and the north wall are closed
  gallery: [[37.15, 8.6], [45.7, 8.6], [45.7, 9], [54.2, 9], [54.2, 17.6], [50, 17.6], [48.3, 42.2], [52, 42.8], [50.8, 55.7], [46.2, 55.7], [33.62, 54.3]],
  cupboards: [[49.95, 17.8], [48.25, 42.2]], // turquoise cupboards and shelves along the west wall, 0.75 m deep
  // stair along the east wall, 36 steps to the gallery, rising southwards and narrowing on its way: [t of its foot, t of its head, z0, z1, west edge, east edge]
  flights: [
    { t: [24.05, 21.2], z: [0.1, 2.07], n: 12, w: [41.9, 41], e: [40, 39.5] },
    { t: [20.1, 17.1], z: [2.07, 4.05], n: 12, w: [40.7, 39.7], e: [37.15, 37.15] },
    { t: [15.95, 12.95], z: [4.05, 6.02], n: 12, w: [39.45, 39.05], e: [37.15, 37.15] },
  ],
  landings: [{ z: 2.07, ring: [[37.15, 21.2], [41, 21.2], [40.7, 20.1], [37.15, 20.1]] }, { z: 4.05, ring: [[37.15, 17.1], [39.7, 17.1], [39.45, 15.95], [37.15, 15.95]] }],
  // turquoise steps to sit on beside the stair: risers at these t, all of the same height up to the first landing
  bleachers: { s: [30.3, 39.5], t: [23.6, 22.8, 22, 21.2], back: 18.4, z: 2.07 },
  // the turquoise mouth over the stair and the gallery beside it: a wall hangs down from the ceiling (its plane, how far west it goes) in front of a
  // lower, turquoise ceiling, which rounds into the wall beside the stair; four bars of light in it, [s, t0, t1]; behind the head of the stair a
  // room with a glass front at `back`
  mouth: { t: 19.7, s: 37.15, west: 46.2, top: 8.47, r: 1.35, back: 8.6, bars: [[38.88, 10.4, 18.9], [41.1, 10.1, 18.6], [43.6, 10, 18.4], [46.15, 12.3, 18.2]], window: [38.5, 44.8, 6.2, 8.38] },
  // wall behind the topmost step, further back than the mouth: a high screen, a white door, grey panels above
  wall: { t: 18.4, door: [33.75, 34.5, 2.07, 4.17], screen: [30.6, 33.65, 2.25, 8.64], panel: 4.63 },
  column: { at: [36.3, 30.9], r: 0.71, led: 0.77, foot: 0.5, top: 4.93 }, // LED screen round a column, on a foot of brushed steel
  niche: { t: [4.35, 15.7], z: [2.28, 2.8], sheet: 11.76 }, // in the south stretch of the west wall: a dark header over a counter before a sheet with holes, shelves beyond it
  // two LED screens over shelves, both in one front of grey metal: runs of posts with boards between them (`bare`: a bay without any) over the doors of low cupboards (`low`: their joints beside the posts), between the
  // runs a niche with a counter before a sheet with holes or slats, plain panels beside them. After the walk of 31 December 2026, heights 0.03 m. The first one begins over W1's door and runs on over the second door on
  // the header of both; the word stands in its niche [t0, t1, z0, z1]. Six stills, solved together with the bend of this wall, the corner of the gallery, the posts of the north wall and the net: 0.1 m along the wall
  // beside the door, 0.4 m at the far end
  boards: [0.41, 0.93, 1.46], // head of the low cupboards, counter and lower board, upper board above the floor
  strip: { t: [19.18, 41.2], z: [2.22, 3.48], out: 0.5, runs: [[22.1, 23.85, 25.7], [34.2, 37.86]], bare: 34.2, low: [22.62, 23.46, 24.79], sheet: [25.7, 31.2], word: [25.85, 30.3, 1.5, 1.95] },
  // the second one beyond a stretch of grey panels, from six stills beside it (0.2 m; its beginning from afar, 0.5 m; these stills put it up to 2 m nearer to the first one, the hall being longer here than in reality).
  // From its end to the glass of the north wall the front goes on: joints of the doors of cupboards in it, metres before that wall, their head above the floor, how far the last one stands ajar (degrees)
  blank: { t: [43.8, 57.35], z: [2.22, 3.48], out: 0.5, runs: [[43.95, 45.87, 47.52], [53.5, 55.42, 57.2]], low: [], sheet: [47.52, 53.5], slats: 0.053, doors: [2.1, 1.16, 0.22], head: 2.15, ajar: 8 },
  letters: { text: 'HIGHBAY', t: [21.15, 29.2], z: [4.3, 5.48] }, // on the edge of the gallery, read from the lobby side
  // white frame of two rings with a net between them, hung over the void on chain hoists: its outer edge in the frame of W2, whose walls it follows, and the width of its bars. Its south end and
  // both long sides come from two photographs (from the stair, from the pool), its north end from the walk of 31 December 2026: there its corner stands right before the one of gallery and dark wall
  net: { s: [34.34, 42.4], t: [-18.85, 0.25], b: 0.45, low: [6.1, 6.54], high: [7.6, 8.04] },
  // glass pool for underwater robots: its broad steel rim, the head of the rim, the surface of the water, from where on the glass wears a black film and the head of it (torn), from where to where its side along
  // the dark wall is closed, one of the posts and how far they stand apart. Section [metres inwards from the edge of the rim]: posts like fins on the floor, their front and depth, the front of the kerb between them and
  // its height, the glass. West and north side, posts, section and water after the walk of 31 December 2026 through the second door: four stills agree within 0.02 m
  pool: { rim: [[38, 43.05], [38.9, 43], [39.95, 43.25], [40.7, 43.75], [41.65, 44.55], [42.35, 45.35], [42.85, 46.25], [43.08, 47.25], [43.13, 48.2], [43.08, 49.1], [42.95, 50.3], [42.8, 51.5], [42.55, 52.8], [42.25, 53.75], [41.8, 54.6], [41.15, 55.62], [40.34, 56.63], [39.54, 57.52], [38.83, 57.94], [37.99, 58.09], [37.06, 58.02], [36.32, 57.82], [35.55, 57.5], [35.05, 56.9], [34.85, 56], [34.95, 54.6], [35.3, 53.5], [36.05, 52.5], [36.4, 50.7], [36.63, 48.95], [36.9, 46.1], [37.08, 44.45], [37.35, 43.55]], z: 1.48, water: 1.06, film: [52, 1.02], shut: [44, 57], post: [38.83, 57.94], apart: 1.6, fin: [0.12, 0.18, 0.1], kerb: [0.205, 0.105], glass: 0.3 },
  turquoise: [[41.9, 23.6], [42.9, 27.2], [43.8, 33.3], [33.5, 33.3], [31.6, 32], [30.4, 30.6], [29.72, 29.4], [29.72, 22.2], [41, 22.2]], // the floor in front of the stair and round the column
  // white line in a darker band [how far the band reaches inwards and outwards], the course of the driverless vehicles; not seen where it runs
  // past the stair; a field of grey inside it
  track: [[47.2, 24.9], [47.12, 29], [47, 32.5], [46.6, 35.3], [45.4, 37.6], [43.9, 38.7], [42.4, 39.1], [40.6, 38.9], [38.4, 37.9], [36.2, 36.2], [34.9, 33.6], [34.4, 31.2], [34.43, 29.8], [34.73, 28.77], [35.54, 27.82], [36.56, 27.38], [37.6, 27.17], [39.65, 26.9], [41.6, 26.6], [42.89, 25.9], [43.4, 25.05], [43.45, 23.9], [42.8, 21.3], [41.6, 17.4], [40.5, 13.4], [39.8, 9], [39.75, 5.2], [40.4, 3.4], [41.63, 2.74], [43.46, 2.98], [45.26, 4.12], [46.47, 5.66], [47.2, 7.2], [47.53, 9], [47.62, 11.6], [47.5, 16]],
  band: [0.5, 0.55], grey: [[46.1, 7.2], [46.1, 14], [46.1, 15.8], [46, 16.3], [45.83, 16.72], [45.5, 17.14], [45.15, 17.37], [44.7, 17.5], [44.2, 17.52], [43.75, 17.4], [43.35, 17.15], [42.98, 16.76], [41.78, 15.02], [40.85, 12.4], [40.6, 8.6], [40.65, 5.6], [41.7, 4], [43.3, 4.2], [44.8, 5.2]],
  // doors: automatic glass door of the south wall [s0, s1, height, sliding part], double door into the corridor of W1 (west wall); north wall towards the corridor and the lounge of W2 (FOYER): panes of
  // glass over a low kerb, as high as the luminous ceiling, and a double door, both measured along it from its west end. Whiteboards before it [s, t, degrees] and a line of warning tape on the floor
  // [s, t0, t1] in the frame of W2. All of the north end after the walk of 31 December 2026 through the second door (labs-plan.js)
  south: { s: [41.9, 47.3], h: 3.1, slide: [42.85, 46.35], transom: 2.96 }, west: { t: [19.25, 21.05], h: 2.06, second: [38.92, 40.52, 2.06] }, north: { glass: [0.6, 7.38], panes: 6, kerb: 0.13, door: [8.65, 10.47], head: 2.13, boards: [[42.43, 6.89, -9], [42.27, 7.01, -9], [41.5, 6.42, 14], [41.55, 6.57, 13], [41.6, 6.7, 14], [41.65, 6.83, 13], [40.58, 6.68, 0], [40.3, 6.9, 24], [39.33, 7.02, 0], [39.25, 6.89, -3], [39.15, 6.81, -2], [38.99, 6.72, -14]], tape: [44.85, -3.5, 1.3] },
  // opening to the lobby; dark glass above it, through which the first floor of the lobby looks into the hall
  gate: { s: 29.7, t: [23.3, 35.4], h: 3.3, glass: [23.6, 33, 6.42, 8.62] },
  recess: { step: [[29.65, 36.4], [30.6, 36.45], [31.8, 36.85], [32.8, 37.7], [33.5, 38.9], [33.9, 40.3]], h: 4.2 }, // workshop niche beside the lobby: curved edge of its low platform
  // dark wall by the pool: a line of light on it, [metres from its south corner (35.7, 40.3), height], and slanting letters below (from where to where, their heights, how far they lean).
  // Re-measured in seven stills of the second walk of 31 December 2026 through the west door (labs-plan.js): the line does not level out north of the letters, it falls in a bow behind the pool.
  // The stills agree within 0.05 m. Below 1.7 m the pool hides it until it comes out again beyond it, level and 6 cm above the floor (five stills of the walk through the second door): the bow is drawn on as the mirror
  // image of its upper half, which its lowest measured metre already follows within 0.03 m
  dark: { line: [[0, 4.56], [6.9, 4.62], [7.4, 4.59], [7.9, 4.51], [8.3, 4.41], [8.7, 4.28], [9.2, 4.09], [9.7, 3.87], [10.2, 3.58], [10.7, 3.27], [11.2, 2.93], [11.7, 2.6], [12.2, 2.23], [12.9, 1.74], [13.3, 1.49], [13.8, 1.18], [14.3, 0.89], [14.8, 0.67], [15.3, 0.48], [15.7, 0.35], [16.1, 0.25], [16.6, 0.175], [17.1, 0.16], [18.8, 0.16]], text: 'SUBMARINES', at: [0.26, 4.62], z: [3.6, 4.06], lean: 0.27 },
  // seen on the same walk: large screen on two pairs of legs [s, t, degrees], board before the dark wall, sign on the floor inside the west door, folding table at the pool, a robot on a dolly; boats and diving robots on the rim of the pool along its closed side [s, t]
  seen: { screen: [41.5, 43.5, 197], board: [36.25, 41.6, 207], arrow: [47.8, 39.75], table: [43.45, 46.35, 68], cart: [46.95, 43, 35], boats: [[37.53, 43.65], [37.27, 44.45], [37.08, 46.1], [36.81, 48.95], [36.58, 50.7]] },
  // what stands before the shelves of the second screen there (0.1 m beside the path, 0.3 m at the shelves), all [s, t, degrees]: work table and chair, folding wagon, frame of a robot on four wheels, three posters in frames,
  // whiteboard of glass, another one on a platform, orange trolley, cartons
  aisle: { bench: [47.02, 44.95, 97], chair: [46.17, 44.96, -62], wagon: [46.71, 46.82, 35], frame: [45.82, 47.19, 11], posters: [[47, 48.7, 202], [46.4, 48.55, 187], [45.9, 48.28, 128]], glass: [45.22, 48.55, 106.6], board: [44.73, 50.78, 211.4], trolley: [45.8, 50.5, 100], cartons: [45.65, 52.4, 4] },
  // where that walk begins, before the west wall on both sides of W1's door (0.2 m, the far things 0.5 m): sign on the floor, posts for a belt, a pillar of foam blocks and the heap behind it [s, t], large screen on castors
  // [s, t, width, height, lower edge], partition with a poster [s, t, degrees, width, height], boards on stands, seen from the side, chairs [s, t, degrees], stacks of crates [s, t, how many], a flat trolley
  start: { arrow: [47.95, 20.75], belt: [[47.8, 19.35], [47.98, 19.08], [48.08, 19.46], [48.25, 19.18]], foam: [47.65, 17.64], heap: [47.98, 17.32], screen: [48.6, 27.95, 2.05, 1.16, 0.68], partition: [46.55, 29.5, 91.8, 3.2, 2.48], boards: [[46.13, 26.6, 90], [45.62, 33.2, 90]], chairs: [[48.23, 24.6, 95], [48.35, 29.2, -12]], crates: [[47.68, 29.9, 6], [47.3, 31.75, 4]], trolley: [47.08, 28.5, 88] },
  bay: { s: [35.4, 49.5], t: [-10.6, 0], glass: -4.2, h: 4 }, // covered bay in front of the south door, glazed towards the podium
};

// Lobby of W1 and W2 in front of the hall, and the corridor past the lifts, which runs north from it through W2. [s, t] in the frame of W1;
// lists called `w2` and everything of the corridor are [s, t] in the frame of W2.
export const LOBBY = {
  floor: 0.1, ceiling: 4.19, soffit: 3.75, baffle: [3.42, 3.54], void: 4.15, // ground floor: white ceiling, lower one behind the stair, coloured blades before a dark void
  first: 5.6, upper: 9.56, second: 11.1, top: 15.4, // first floor, its ceiling, the floor above, top of the well over the stair
  // front: s of the glass, from W1's base to W2's; the doors between the two lower corners; beyond `t[1]` the glass goes up two storeys before a closed room
  front: { s: 10.35, t: [21.66, 30.7, 38.45], doors: [26, 29.9], open: [26.95, 28.95], leaf: 2.7, head: 3.05, soffit: 3.95, strip: [1.28, 1.42], beam: [22.95, 30.7, 9.7], pane: 1.35 },
  trees: [[-76.6, -2.9, 6.4, 2, 'vase'], [-72.7, -3.7, 7.2, 1.5, 'vase']], // in the lawn beside the doors, on the map: x, y, height, radius, kind (capture; their kinds after a video)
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
    west: 27.1, t: [-14.95, 19.6], east: [[23.9, 19.6], [23.9, 10], [24.4, 10], [24.4, -1.6], [23.8, -1.6], [23.8, -8.5], [24.15, -8.5], [24.15, -10.07], [23.3, -10.07], [23.3, -9.85], [21.1, -9.85], [21.1, -16.5], [20.8, -16.5]],
    // west wall northwards: perforated sheet, lifts (their numbers), plain, dark panels, the way into the corridor north of the hall (FOYER), white door
    wall: [['perf', -14.95, -8.56], [3, -8.56, -7.59], ['perf', -7.59, -6.07], [2, -6.07, -5.05], ['perf', -5.05, -3.49], [1, -3.49, -2.47], ['perf', -2.47, 0.15], ['plain', 0.15, 0.94], ['dark', 0.94, 3.53], ['perf', 3.53, 7.55], ['way', 7.55, 9.9], ['perf', 9.9, 11.3], ['dark', 11.3, 13.4], ['plain', 13.4, 19.6]],
    door: [13.7, 14.9], // white door
    pier: [22.3, 23.65, -15.24, -14.1], // free-standing, with the cabinet of a fire hose
    doors: { white: [21.76, 22.88], timber: [-16.07, -15.14, -14.5] }, // beside the opening of the hall: in the wall across the corridor, in the one along it with a dark pane beside it
    beyond: 3.6, // depth of what shows behind the glass at the far end
  },
};

// Corridor of W1 behind the west door of the hall, as far as the doors to the yard between W1 and W2. [s, t] in the frame of W1.
// Method: the cameras of one walk through all of it, filmed with an ultra-wide lens, came from structure from motion, their focal length and distortion
// solved for with them, with the floor and the ceiling held as planes; both walls, the ceiling and the floor were then unrolled from its stills and read. The
// scale comes from the tiles of the ceiling (1.2 x 0.6 m, counted). Two photographs along the corridor, whose cameras were fitted to its lines (1 to 3 pixels
// of 1600), gave the cross-section (to 3 cm) and heights (to 5 cm). Doors, panels and lamps are good to about 0.2 m among each other; the recess of IADC with
// the lettering beside it comes from a third photograph: to about 3 cm. How deep the rooms and passages beside the corridor go is an estimate.
// By the tiles it is 65 m from the bronze portal to the doors to the yard, which the capture shows from outside; between where the two stand on this map there
// are 62.6 m (the hall most likely lies two metres too far west here). What is missing was taken out of one place, the bare walls between s = 89.7 and 93.4,
// 3.7 m here for 6.8: up to there everything keeps its distance from the hall, beyond it from the yard, and from the rooms of IADC, which were measured from there.
// The outer end from the shutter on, its signs, cameras, labels and leaning boards come from the last stills of the walk of 31 December 2026 (method: link-plan.js), laid out in this
// frame with the height of the ceiling as scale; each thing was found by sweeping a plane through the depth of the scene, to about 0.05 m. The two doors to the yard were seen from both
// sides: the hydrant behind their panes shows that the pictures of the yard and those of the corridor lie 0.35 m apart along s there, and across it the two leave 0.6 m for a wall in
// which the doors are nearly flush with both faces. Here the doors stand half way between the two results, in a wall 0.3 m thick.
export const CORRIDOR = {
  floor: 0.1, ceiling: 2.92, t: [18.8, 21.52], end: 132.1,
  // before the portal, where the corridor beside the hall begins (WESTWAY in labs-plan.js): s from the wall of the hall to the portal, t of the south wall and of the portal's north side; glass door of an office in that wall; door of the hall [t0, t1, head]
  lobby: { s: [49.75, 52.1], t: [18.5, 21.95], door: [51.15, 52.02], hall: [19.25, 21.05, 2.28] },
  // portal of bronze-coloured steel: front, plane of the doors, back; its sides; doors [t0, t1, head]; soffit; lettering
  portal: { s: [52.1, 53.45, 54.05], t: [18.95, 21.35], door: [19.3, 21, 2.3], soffit: 2.72, text: 'W1', names: ['BIO-IERF', 'IADC'] },
  // what stands in the two walls, outwards: [kind, s0, s1, …]; between them plain panels, from the steel door on plain plaster.
  // glass: white glass in a black frame · blue: the same in blue with a name · door, doors: recess with one or two leaves · way: passage [depth; without one it belongs to labs.js]
  // closet: stands out of the wall [by] · leaf: door flush with the wall · steel: recess of dark steel [depth, top of its frame], at its back the glass door of the office in iadc-plan.js · rear: the passage below · turn: bay before the glass door to W2 [t of the door, its ceiling] · hall: opening of the hall under the court · yard: doors to the yard [open]
  north: [['glass', 54.2, 57.2], ['door', 57.2, 59.15], ['glass', 61, 63.8], ['door', 65.48, 67.35], ['glass', 67.35, 70.3], ['door', 70.3, 72.15], ['doors', 73.05, 75.1], ['glass', 77.1, 80.25], ['way', 82.25, 84.6], ['closet', 84.6, 86.55, 0.42], ['turn', 99.7, 102.14, 22.75, 3.33], ['hall', 107.05, 109.1], ['yard', 115.42, 117.47, 1], ['yard', 120.15, 122.2, 0]],
  south: [['mural', 54.35, 59.35], ['glass', 59.42, 61.38], ['blue', 61.38, 62.3, 'BIO-IERF', 'W1-123 OFFICE'], ['way', 63.3, 65.15, 7], ['doors', 82.3, 84.25], ['leaf', 88.75, 89.67], ['blue', 95.69, 96.6, 'IADC', 'W1-129 OFFICE', '智能自动驾驶技术中心', 'Intelligent Autonomous Driving Center'], ['steel', 96.6, 98.7, 0.97, 2.71], ['glass', 98.7, 102.05], ['rear', 119.1, 121]],
  // passage near the outer end, bent like a Z: past the lavatories and the doors at the end of the way behind the office to the door of the laboratory (iadc-plan.js).
  // Outline from the corridor along its east side, the passage on its right; doors in it [piece of the outline, from, to, head]; way into the lavatories in the recess of its west side [t0, t1, head];
  // lamps across it [s, t, half length, along s?]; cabinets of grey and turquoise steel [s0, s1, t0, t1]; red box; hydrant in the west wall [t0, t1]; signs of the way out [s, t]
  rear: { ring: [[119.1, 18.8], [119.1, 9.6], [124.3, 9.6], [124.3, 4.45], [125.95, 4.45], [125.95, 11.2], [121, 11.2], [121, 14.15], [121.32, 14.15], [121.32, 15.35], [121, 15.35], [121, 18.8]], doors: [[0, 13.1, 14.52, 2.18], [3, 124.4, 125.86, 2.2]], wc: [14.27, 15.23, 2.14],
    lamps: [[120.05, 17.5, 0.56, 1], [120.05, 14.2, 0.56, 1], [120.05, 10.9, 0.56, 1], [122.6, 10.4, 0.6, 0], [125.12, 9.2, 0.6, 1], [125.12, 6.3, 0.6, 1]], cabinets: [[119.3, 120.3, 9.68, 10.24], [124.36, 124.92, 5.5, 6.5]], red: [119.3, 11.0], hydrant: [9.2, 10] },
  // outer end, from still 198 of the second video (its camera was found from the edges of the corridor, ±0.1 m): where the wall on the south side ends and how far back the next one stands [s, t];
  // pier on the north side [s, t]; on the south wall hydrant [s0, s1, z0, z1, joint], bell over its button [s], sign of glass between two pale posts [s0, s1, z0, z1], plate, a door of wood and
  // one of sheet metal [s0, s1, head]; in the end wall a door [t0, t1, head] and a grille [t0, t1, z0, z1]; red cabinet [s0, s1, t, height]; ends of the two lines of light;
  // what leans at the north wall: sheets of beige board, a white panel behind them [s0, s1]
  outer: { south: [128.45, 18.3], pier: [130.95, 20.83], hydrant: [121.2, 121.93, 0.13, 1.72, 0.68], bell: 122.36, sign: [122.46, 122.96, 0.82, 1.82], plate: [123.24, 123.43, 1.58, 1.7], wood: [125.02, 125.8, 2.21], metal: [127.25, 128.12, 2.09], door: [19.24, 20.21, 2.08], grille: [19.96, 20.37, 2.41, 2.74], cabinet: [129.55, 130.2, 21, 1.73], light: [130, 131.5], boards: [[122.25, 124.55], [124.42, 125.4]] },
  // on the walls: screens [wall, s0, s1, z0, z1, on], black tablets, green signs, bells over red buttons, flush doors of hydrants
  screens: [['N', 54.67, 56.07, 1.26, 2.05, 1], ['N', 61.74, 63.12, 1.25, 2, 0], ['N', 68.25, 69.63, 1.26, 2.05, 1], ['N', 77.98, 79.37, 1.26, 2.05, 1], ['S', 59.79, 61.14, 1.35, 2.1, 1]],
  tablets: [['N', 59.6], ['N', 65.25], ['N', 70]], signs: [['N', 54.8, 0.55], ['N', 69.45, 0.5], ['N', 76.6, 0.52], ['N', 94.75, 0.53], ['N', 109.75, 0.53]],
  bells: [['S', 59.12], ['S', 68.4], ['N', 94.5], ['S', 108.3]], plates: [['S', 107.8, 1.62]], hydrants: [['S', 71.87, 72.64], ['N', 93.37, 94.32]], hose: 62.5, // the last one: lettering of a third hydrant, without a visible door
  wash: [94.13, 94.55, 0.88, 1.48], shower: [94.6, 19.2, 2.2], outlets: [[61.1, 20.9], [64.4, 21], [83.4, 19.4], [94.9, 18.97], [117.32, 19.77, 1]], switches: [['N', 117.7, 1.52], ['N', 122.45, 1.52]], red: 88.05, plan: [81.12, 82.1], label: 82.09, // niche for rinsing eyes [s0, s1, z0, z1], shower before it [s, t, z]; outlets in the floor [s, t, 1: square]; box of extinguishers; board with the plan of W2; the name of the hall in blue
  // across it: joint in the ceiling; glass door: leaf that is shut, hinge of the open one, fixed panel on the north side, heights of leaf and frame;
  // door in dark steel in a white wall: its sides, heights; roller shutter: front of its case and of its posts, back of the posts; field marked on the floor below it
  joint: 65.28, glass: { s: 86.6, shut: [18.88, 19.95], free: 20.95, panel: 21.1, leaf: 2.72, head: 2.81 }, steel: { s: 102.2, t: [19.09, 21.5], leaf: 2.62, head: 2.8 }, shutter: [118.73, 119.07], field: [118.38, 119.47],
  // ceiling: joints along it; joints across it every 1.2 m between the things that cross it [first, end]; lines of light [t, from, to, first lamp, 1: without gaps]: lamps of 1.25 m
  // every 2.4 m (two tiles) in channels of metal; grilles [s0, s1, t0, t1]; cameras [s, t]; signs of the way out that hang across [s, t, z, 1: with the number of the storey and an arrow to the yard]
  joints: [19.91, 20.5], tiles: [[54.15, 65.28], [66.17, 86.6], [87.83, 102.2], [103.5, 118.9], [120.1, 132]],
  lamps: [[21.03, 54.3, 65.1, 55.8], [19.38, 54.3, 58.4, 54.75, 1], [19.38, 58.4, 59.5, 70], [19.38, 61.42, 63.8, 61.42, 1], [21.03, 65.7, 85.4, 67.24], [19.38, 65.7, 85.4, 66.15], [21.03, 87.6, 100.5, 88.1], [19.38, 87.6, 92.4, 88.1], [19.38, 94.5, 100.5, 95.45], [21.03, 103.5, 118.3, 104.6], [19.38, 103.5, 118.3, 104.6]], lamp: [1.25, 2.4],
  grilles: [[59.6, 61.35, 19.34, 19.88], [69.8, 71.55, 19.95, 20.47], [92.5, 94.35, 19.34, 19.88], [122.4, 122.65, 18.95, 19.22]], domes: [[72.45, 20.2], [83.4, 21.87], [90.4, 20.2], [115.7, 18.97], [121.05, 18.97]], hung: [[65, 20.2, 2.5], [116.18, 20.09, 2.44, 1], [121.07, 20.19, 2.44, 1]],
  // hall under the raised court, open towards the yard: underside of the slab, plane of the glass doors to the yard and their head. Measured in the walk of 31 December 2026 (LINK below), its north end in the
  // video of the 28th, whose camera was found from the corners of the room and the column; walls and doors to about 0.15 m, the north end to 0.5 m. [s, t] in the frame of W1.
  // east: its east wall; room: closed room beside the door [s of its face, t of its north side, s of its end at the yard]; box: outline of the closed rooms before W2, from the yard inwards; north: wall of W2
  // behind it with a roller door [ends of the wall], shutter: from its eastern end [from, to, head]; edge: line of the front over the open side; column [s, t, width]; beams: across the hall at t (they start at the
  // east wall, square to it), along it `spine` from that wall; pipes: main of the sprinklers [s, t] and where its branches leave; trays for cables: distance from the east wall, height, width
  under: {
    t: 21.9, door: 21.75, head: 2.42, h: 5.02, east: [[106.28, 21.9], [104.95, 45.95]], room: [110.05, 27.7, 114.42], box: [[113.12, 44.46], [111.5, 44.22], [111.5, 42.35], [108.45, 41.9], [107.75, 46.35]], north: [[107.75, 46.35], [104.95, 45.95]], shutter: [0, 2.55, 2.75],
    edge: [[114.87, 27.7], [113.55, 44.5]], column: [111.55, 34.8, 0.8], beams: [28.1, 34.9, 41.7], spine: 1.95, main: [[109.65, 22.2], [108.05, 42.9], [105.5, 42.5]], branches: [23.5, 26.3, 28.8, 31, 33.4, 36.7, 39.4], trays: [[0.45, 4.3, 0.3], [0.95, 4.12, 0.22], [1.4, 4.34, 0.16]],
    // on the east wall, by t: doors [t0, t1, head], windows [t0, t1, sill, transom, head, 1: frosted below and open above, 0: a lit room behind it, 2: a dark one; of the third only a corner shows over the cupboard], three outdoor units of air conditioners [middles, height of their foot], grille and switches
    doors: [[35.05, 36, 2.12], [31.8, 32.75, 2.12]], windows: [[29.05, 30.6, 0.98, 1.68, 2.35, 1], [25.95, 27.15, 0.98, 1.62, 2.3, 0], [23.88, 25.03, 0.98, 1.62, 2.3, 2]], units: [[23.45, 24.55, 25.65], 3.5], grille: [33.7, 2.6], switches: [33.3, 1.5],
    // its floor, from a ground picture put together from 49 stills of the video of the 31st (about 0.1 m): rim, which lies 0.2 to 0.3 m behind the front over it; joints; cracks; places by the rim where the top has come off
    rim: [[114.58, 27.7], [113.34, 44.5]], joints: [[[109.95, 27.7], [108.66, 43.5]], [[105.65, 33.81], [114.05, 34.4]], [[105.32, 39.6], [113.6, 40.2]]],
    cracks: [[[107.6, 38.3], [108.4, 38.12], [109.1, 38], [110, 37.97], [110.5, 37.99], [111, 37.96], [111.3, 37.86], [111.6, 37.85], [111.75, 38.25], [112.1, 38.44], [113.2, 38.5]], [[107.6, 28.8], [108, 28.67], [108.4, 28.62], [108.9, 28.66], [109.3, 28.4], [109.7, 28.1]], [[107.87, 35.7], [107.76, 35.35], [107.7, 35]]],
    worn: [[[113.7, 35.6], [113.44, 35], [113, 34.42], [113.25, 34.22], [113.6, 34.05], [114.12, 33.8], [114.06, 34.6], [113.99, 35.5]], [[112.7, 41.02], [112.85, 40.86], [113.2, 40.84], [113.61, 40.78], [113.58, 41.08], [113.1, 41.1]]],
    // what stands there: a fume cupboard on castors, hung with film: its case [s0, s1, t0, t1, height], along its front from the end towards W2 two panes, lower and upper edge of their frames, ports [height, radius, middles], all read off the front as unrolled from the stills; whiteboards on castors, from end to end; a heap under tarpaulins [s, t, length, depth, height]; a bicycle [s, t, degrees]
    hood: { box: [106.59, 107.18, 22.79, 25.92, 2.17], panes: [[0.2, 1.29], [1.79, 2.87]], frame: [1.06, 1.94], ports: [1.33, 0.12, 0.49, 0.99, 2.12, 2.59] }, boards: [[[109.69, 29.16], [110.27, 27.93]], [[110.13, 29.2], [110.71, 27.97]]], heap: [112.2, 29.05, 2.3, 1.3, 1.25], bike: [113.9, 28.35, 178],
  },
};

// Corridor of W2 from the lifts past the north door of the hall to a lounge, which has the glass wall of the hall on one side and on the other a
// glass front under the podium, towards the court between W2 and W3. [s, t] in the frame of W2; heights above the ground like everywhere here.
// Method: the path of a walk through it came from structure from motion, which also holds the steps of the hall's corner; both walls and the floor of the corridor
// were unrolled from its stills and read, to about 0.1 m near the door of the hall. The lounge, its front and the corridor's door to the court opposite the hall were measured
// again in the walk of 31 December 2026 (labs-plan.js): a model of 128 stills, made level by its floor and ceiling, whose scale comes from the slabs of 1.2 x 0.6 m; ceiling, floor,
// front and end wall unrolled and read, each on its own plane, to about 0.05 m. By those slabs the lounge is 11.4 m long, here it is 10.55 m, because the hall and the corridor past
// it stand fixed: what lies across was spread evenly (0.95 of its length, 0.86 behind the line on which both piers and the dark stone end). The glass stands at t = 13.0, where the
// photograph from the gallery had it too. Not seen, so estimated: the recess with the lavatories, the east half of the front (the mirror image of the west one), the corner outside
// before the corridor's door: seen through the gap of its leaf, open towards the court, roofed by the podium, paved as far as 13.85.
export const FOYER = {
  floor: 0.1, ceiling: 3.42,
  ring: [[27.1, 7.55], [29.1, 7.55], [29.1, 6.1], [31.23, 6.1], [31.23, 7.55], [49.2, 7.55], [49.2, 13.21], [47.3, 13.21], [47.3, 13], [38.76, 13], [38.76, 9.9], [27.1, 9.9]], // with the room on its right
  strip: 38.65, band: 47.35, slabs: [43.6, 9.05, 1.2, 0.6], // joint in the floor: poured before it, polished granite beyond, in slabs laid like bricks [a corner, length, depth]; from `band` on dark honed stone as in the corridor past the hall
  // south wall: door of the lavatories in the side of the recess [t0, t1, head], sign beside it; double door of the hall [s0, s1, head] and how far its leaves
  // stand open (degrees); post of steel, sheet of aluminium with a raised board on it [s0, s1, z0, z1]; glass between white fins from a low kerb to the ceiling [s0, s1, panes, kerb, head]; pier
  wc: { door: [6.2, 7.05, 2.1], sign: 7.29 }, door: [36.58, 38.4, 2.13], leaves: [172, 2], post: [38.4, 38.5], sheet: [38.5, 39.6], board: [38.62, 39.46, 0.28, 2.4], glass: [39.65, 46.45, 6, 0.13, 3.32], pier: [46.46, 47.4], way: [47.4, 49.2], // pier, beside it the way into the corridor past the hall, as high as the ceiling
  screen: [7.9, 12.7, 0.45, 3.2], // on the end wall [t0, t1, z0, z1 above the floor]
  // glass front, heights over the floor. An automatic door of eight panes: the widths that show of four of them from the middle outwards, each one `track` further out than the one before; lower and upper edge of their glass, foot and head of their
  // frames, the blue ribbon; over them a beam, dark panes between white ribs from there to the ceiling; pier of brushed metal [s0, s1, how far it stands into the room, joint] with a switch; a glass double door `back` behind the front: its
  // leaves (the first one stands open), their head, the drives over them, where the glass over it ends and the white post beside it. On the outside the front goes on behind other rooms to `on`
  front: {
    mid: 42.93, panes: [0.87, 0.97, 0.7, 0.7], track: 0.06, glass: [0.16, 2.74], foot: 0.012, head: 2.84, ribbon: [1.14, 1.23], beam: [2.87, 3.1], ribs: [39.52, 40.94, 42.36, 43.78, 45.2],
    pier: [46.5, 47.3, 0.05, 1.17], switch: [46.96, 1.29], door: { s: [47.36, 48.92], back: 0.21, head: 2.19, drives: [2.28, 2.39], lite: 48.72, post: 49.06 }, on: 64.5,
  },
  // north wall: double door to the court, opposite that of the hall, its west leaf open [s0, s1, head, depth]; green sign and cream board beside it, hydrant behind a door of aluminium, bell over a button, plate. Outside before it a corner under the podium: its east wall, where
  // the wall of the corridor and that of the podium have their faces, end of the paving
  north: { door: [36.6, 38.25, 2.1, 0.3], sign: [36.36, 36.52, 1.08, 1.32], board: [35.85, 36.27, 0.82, 1.83], hydrant: [32.35, 33.15, 0.25, 1.87], bell: 31.05, plate: 30.7, switch: [38.37, 1.27], corner: { s: 36.2, t: [10.2, 19.5], paved: 13.85 } },
  // ceiling: round lamps [s, t], grilles of loudspeakers, a figure of light: rounded loops on both sides of a luminous disc [s, t, r], on which they end `beside` its middle; a joint across the room, behind it three warm bows before the screen;
  // detectors, sprinklers, a square grille, cameras
  lamps: [[30.85, 9.1], [33.2, 9.1], [35.57, 9.1], [37.9, 9.1], ...[39.81, 42.04, 43.65, 45.95].flatMap((s) => [[s, 8.2], [s, 12.5]]), [47.02, 8.35], [48.88, 9.7], [48.94, 12.3]], speakers: [[40.6, 8.23], [44.38, 8.23], [44.38, 12.48], [40.6, 12.48]],
  loops: { s: [39.48, 46.43], t: [9.06, 11.75], beside: 0.44 }, disc: [42.95, 10.46, 0.97], joint: 47.03,
  bows: [[[48.97, 7.62], [48.68, 7.76], [48.29, 8.1], [47.94, 8.46], [47.62, 8.87], [47.39, 9.33], [47.23, 9.78], [47.14, 10.24], [47.1, 11.1], [47.13, 11.96], [47.19, 12.24], [47.35, 12.55], [47.58, 12.87]],
    [[49.11, 8.26], [48.68, 8.55], [48.32, 8.89], [48.05, 9.24], [47.83, 9.65], [47.66, 10.15], [47.58, 10.69], [47.56, 11.37], [47.62, 12.05], [47.76, 12.42], [47.97, 12.74], [48.25, 12.96]],
    [[49.18, 8.92], [48.83, 9.24], [48.52, 9.65], [48.32, 10], [48.21, 10.42], [48.15, 10.96], [48.19, 11.5], [48.29, 12], [48.48, 12.42], [48.75, 12.78], [49.11, 13.05]]],
  detectors: [[29.6, 9.1], [32.1, 9.1], [34.4, 9.1], [36.8, 9.1], [42.61, 12.2], [45.31, 8.75]], sprinklers: [[41.9, 12.2], [43.89, 12.15], [45.64, 12.1], [43.75, 8.8], [45.69, 8.77]], grille: [44.41, 11.2, 0.2], cameras: [[46.36, 8.15, 0.07], [48.73, 8.05, 0.035]],
  sign: [37.45, 9.08], // sign of the way out hanging across the corridor
};
