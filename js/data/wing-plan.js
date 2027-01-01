// Measured plan of the eight academic wings W1-W4 and E1-E4: garden fronts, side boxes, long façades, outer ends,
// podiums, roof plant, the glazed blocks and bridges between them and the raised courts.
//
// Measured by hand from views of the HKUST(GZ) 3D Gaussian Splatting tour (https://hkustgz-tour.dreamscrf.com/), used
// as a reference only: nothing from the capture is embedded. Method: for each wing a north-up orthographic top view was
// turned into the wing's own frame and overlaid with a 1 m grid; outlines were read at the roof and in horizontal cuts
// through each storey, storey heights and window rows from orthographic elevations, roof levels from the height map of
// the capture. Accuracy about 0.3 m for outlines, 0.2 m for levels; items under a roof or behind trees are estimates.
//
// The OpenStreetMap outlines of these wings were traced from oblique aerial images and lie about 6.5 m east of the
// ground, the hub and the paving, which come from the capture. This plan puts the wings where the capture has them.
//
// The glass boxes beside the hub (gap, rear) were refined with KPF's photograph N1473 of W1 from the garden: its camera was fitted
// to 85 points on the uprights and corners of W1 (0.8 pixels of 1440), with the sizes of the boxes as unknowns. That gave boxes of
// eight panes, 6.9 m, the rear pair in line with the front pair. In W4, E1 and E4 the length follows W1, the place the capture.
//
// The two glazed storeys under the white slab, its edge and the ledge in front of them were read from horizontal cuts between 1.4
// and 12.5 m, to about 0.4 m because the capture is blurred there; in W1 the photograph gives them to about 0.1 m, with the joints
// and uprights of the glass that all wings share. The corner of W4 beside the hub follows W1.
//
// The outer ends of W1's north front and W2's south front, which face each other over the yard, the edge of the raised court between them and the
// opening under it come from a walk filmed for this map on 31 December 2026 (method: link-plan.js): smooth white walls with slender ribs, the doors
// flush in them, the court's edge aslant from one wing to the other. To about 0.1 m for doors, ribs and heights, 0.2 to 0.3 m for the width of the yard. The wall with the
// doors of W1 stands 0.35 m back under the band here and the doors 0.15 m nearer to the garden, half way to where the corridor behind them has them (highbay-plan.js).
// The capture is blurred there and had been misread (a front 2.3 m further back, two dark openings that are white tanks standing before the wall);
// cut upright with an offset of its own for each front it agrees with the film. What the film does not show - the windows between slats and the fins west of the doors - is read from it.
//
// The deep opening in the foot of W2 towards the court behind it was measured in a photograph taken in the High Bay, whose camera was fitted to that hall:
// the glass stands at t 13.0 and the shade of the podium ends at 19.5; the walk of 31 December 2026 through the lounge behind that glass has both again (highbay-plan.js, FOYER). Through its panes and through the gap
// of the door beside it one sees the podium of W3 across the court: a front of glass from the floor up, and no corner wall between the opening and the door. How deep the covered bay before the south door of the High Bay goes comes from
// another one of them.
//
// The two courts that are open to the yard, W2-W3 and E2-E3, were read from horizontal cuts, elevations and top views of the capture at
// full detail, to about 0.4 m: deck, stairs, parapets, beds, paving. One of the dark bands and the near edge of the lawn between W2 and W3
// come from a photograph of December 2026, the other bands go on with the rhythm of the yard. The piers, the walled-up feet of the stairs
// and what lies behind the glass under the decks are estimates.
//
// The bays of the long sides (wing-bays.js) were measured on E1 in upright elevations of the capture, level cuts at window height and top
// views of the roof edge, and compared with KPF's photograph N1101, whose camera was solved: walls between the bays, windows, blades, green
// glass, boxes, to about 0.15 m; samples of the other wings show the same axes and heights. What the podiums have at their foot (`base`)
// comes from upright elevations taken half a metre in front of them: the outer ends, the side of E1 towards the activity centre and the open side
// of E4 to about 0.3 m; in the narrow courts, where the capture is blurred, only the darker openings can be told from the ribbed wall (E1's
// north side, E2, E3, W2, W3), and whether glass or doors stand in them is an estimate.
//
// Wing frame: `at` is the origin, `dir` the direction of s, from the garden end outwards; t points to the right of s
// (W wings: north, E wings: south). Metres. In lists the storeys run from the lowest to the top one.

/** Levels common to all wings (metres above the ground around them). */
export const LEVEL = {
  floors: [11, 16, 21, 26], roof: 31, storey: 5, // white upper storeys; window head and sun blade 3.6 m above each floor
  first: 5.4, soffit: 9.6, slab: 11.1, // terrace of the podium, underside and top edge of the white slab under the garden boxes
  parapet: 32.6, end: 31.6, pier: 34.4, tower: 40, podium: 6.2,
};

/** Bays of the mixed façades from the garden end outwards: n narrow and recessed, w wide with fins, c dark curtain wall. */
export const BAYS = [['n', 5.3], ['w', 12.8], ['n', 6.4], ['w', 12.8], ['c', 17.7], ['w', 12.8], ['n', 6.4], ['w', 12.7], ['n', 3.2]];

// front   s of the glass of each storey at t = 0; bend: how much further out the front lies at its -t and +t end;
//         even/odd: t-range of storeys 2 and 4 / 1 and 3; ledge: edge of the white slab, lip: its own bend where it is
//         straighter than the storeys; mid: ledge below it [s, t0, t1]; glass: how far the glass of the two lower storeys
//         stands behind the slab's edge; nook: beside the hub it stands further back, at s, up to t [s, t];
//         porch: at the other end too, from t on; green: planting
//         along the edges, 1 dense, less where the capture shows it thin
// hub     the side with the two pairs of glass boxes: gap between them [s0, s1, t], rear box [s0, s1, t], white pier
//         [s0, s1, t], small blades [s0, s1, t0, t1], covered walkway leaving under the rear box [s0, s1]; foot: how far out the
//         glass of the lower storeys goes there, with doors to the ground under a canopy, a white pier and the door of the walkway
// sides   long façades: kind A (mixed) or B (straight), t of the face, s-range; pre: a recessed first stretch [s0, s1, t];
//         edge: outer face of the podium, pod: where it begins; base: openings of the podium [kind, s0, s1], ribbed wall between
//         them (without a list they are arranged like the others; 'rest': so is this stretch). bay: open bay, { depth, floor: false where the paving of
//         the court goes on into it, wall: with ribbed sides, back: [from, to] of windows in the wall at its back }; flat: [layer, colour] of a smooth wall instead of the ribbed one,
//         ribs: with slender ribs on it, open: head of the openings under the edge of the terrace where they are not 4 m high;
//         panels, slits: white panels, with a row of low windows at their head; slats: louvres instead of glass behind fins; yard: glass doors in the wall [.., [how far their panes stand
//         behind its face, their head, [[s0, s1, open], …], s of a down pipe]], set: how far the wall stands back there under the edge of the deck; corner: length of the windows round the outer corner;
//         glazed: how far the glass of the storey over the podium stands back and the s where it ends (on a side with t > 0; else 2.6 m, up to the end);
//         room: the front is drawn with the room behind it (iadc.js);
//         shaft: how far the white shaft beside the glazed block stands out
// link    s-range in which a glazed block joins this side
// hall    where the High Bay (highbay-plan.js) takes the place of the two lower storeys: s-range, the side of the court it goes on under,
//         where the storey above the podium begins there, with a plain wall before it; back: walls that close it off [side, foot, s0, s1];
//         rooms: beyond the hall the closed part of the ground floor ends at this t, because the corridor beside it is shown (corridor.js)
// end     path: roof edge round the stacked corner balconies; tower [s0, s1, t0, t1]; shafts: walls of the stair core;
//         flights: the open stair; deck and edge: rail and outer face of the podium; open: tower without a wall towards the
//         garden, level of the deck in it; slab: free-standing wall; panes: windows in the outer face [t, sill, head];
//         base: openings of the podium's end wall [kind, t0, t1]; top, core, landing: levels of the tower, the stair core and
//         the last landing where they differ from the other wings
//         Tops of tower and core, open to the sky: walls between their cells [s0, t0, s1, t1]; lids: roofed cells [s0, s1,
//         t0, t1, colour]; gap: stretch of t where the wall towards the garden ends at a deck, or [t0, t1, level] under a lid; pit: colour of the floors;
//         flues: white cabinets on a lid [s, t]
// beds    planted strips on the ground along the garden front [s0, s1, t0, t1], or an outline [[s, t], …]; those before the doors of W1 and W2: FORECOURT in core-plan.js
const WIDE = { step: 0.8, w: 0.3 }; // screens whose fins stand in the rhythm of the ribs
export const WINGS = {
  W1: {
    at: [-79.96, -35.3], dir: [-0.96001, 0.27996],
    front: { s: [6.5, 7.8, 9.1, 10.4], bend: [-1, 0.15], even: [-17.7, 20.4], odd: [-14.5, 22.3], ledge: 4.87, lip: [-0.4, 0.15], mid: [3.94, -7, 17.2], glass: 1.05, nook: [9.55, -4], porch: [10.35, 11.28] },
    hub: { side: -1, gap: [16.3, 19.9, -12.7], rear: [19.9, 26.8, -17.9], pier: [28.2, 34.5, -9.7], blades: [26.9, 28.2, -17.6, -10.2], walk: [19.7, 24.6],
      foot: { s: 26.6, doors: [16, 19.2], canopy: [14.4, 25.65], pier: [20.2, 20.85], gate: [21.7, 24.1, 6.22, 8.92] } },
    hall: { s: [35.3, 54.6], side: 1, from: 50.7, rooms: [8.6, 87.4], back: [[-1, 5.4, 35.3, 54.6], [-1, 0.05, 49.7, 54.6]] },
    sides: [{ kind: 'A', side: -1, t: -7.3, s: [34.9, 121.5], edge: -10.6, pod: 34.5, base: [['bay', 35.4, 49.5, { depth: 6.45 }], ['wall', 49.5, 62.4], ['window', 62.4, 65.1], ['posts', 65.34, 82.56], ['plain', 82.56, 82.95], ['room', 82.95, 88.41], ['plain', 88.41, 89.42], ['posts', 89.42, 90.2], ['plain', 90.2, 93.4], ['posts', 93.4, 99.6], ['plain', 99.6, 102.6], ['room', 102.6, 126], ['room', 127.1, 129.5], ['room', 134.5, 136.9]] }, { kind: 'B', side: 1, t: 21.9, s: [29.8, 132], edge: 22.2, pod: 115.3, corner: 2.3, glazed: [1.3, 130.1], flat: ['PANEL', '#e9e7e1'], ribs: true, open: 4.35, set: 0.35, base: [['yard', 115.3, 122.9, [0.1, 2.42, [[115.42, 117.47, 1], [120.15, 122.2, 0]], 118.2]], ['slits', 122.9, 130.7], ['fins', 132.8, 137.3, { slats: true }]] }],
    link: [1, 20.5, 29.8],
    end: { path: [[121.4, -7.3], [121.5, -5.3], [125.1, -5.2], [125, -2.4], [132.3, -2.5]], tower: [127.5, 136.3, 8.3, 20.4], shafts: [[127, 132.4, 0.2, 4.4], [129.4, 132.4, 4.4, 8.3]], flights: [132.4, 136, 1.9, 8.2], deck: 137.9, edge: 139.3, base: [['passage', 2.25, 7.65], ['gate', -6.2, 1.9]],
      gap: [8.3, 14], walls: [[127.6, 14.1, 136.1, 14.1], [128.9, 14.1, 128.9, 17.5], [128.9, 17.5, 136.1, 17.5], [132.6, 17.5, 132.6, 20.2], [129.7, 0.4, 129.7, 4.4], [127.2, 1.9, 132.2, 1.9]], lids: [[129, 136, 14.2, 17.4, '#6a5347']], pit: '#6d7175', flues: [[130.2, 14.8], [133.5, 14.8], [131.7, 16.8], [135, 16.8]] },
    beds: [[[19.3, -17.6], [18, -17.05], [15.6, -17.1], [9.1, -16.8], [8.7, -19.1], [8.1, -22.3], [10.4, -22.7], [13.5, -22.4], [15.9, -21.2], [17.9, -19.6]]],
  },
  W2: {
    at: [-67.23, 9.64], dir: [-0.90834, 0.41822],
    front: { s: [3.6, 4.95, 6.2, 7.55], bend: [0.1, -0.25], even: [-12.5, 16.1], odd: [-10.3, 18.4], ledge: 2.6, mid: [3.6, -10.4, 16.7], glass: 1.5 },
    sides: [{ kind: 'A', side: 1, t: 16.1, s: [32.4, 119.2], edge: 19.7, pod: 28.5, shaft: 1.2, base: [['bay', 38.9, 64.6, { depth: 6.7, floor: false, nook: 0.2 }], ['fins', 65, 73.3, WIDE], ['fins', 74.2, 82.8, WIDE], ['fins', 84.4, 96.4, WIDE], ['fins', 98.2, 105.6, WIDE], ['niche', 108.4, 109.6], ['niche', 111.3, 112.6], ['gate', 121.3, 126.3], ['gate', 127.4, 133.6]] }, { kind: 'B', side: -1, t: -13.5, s: [29, 130], edge: -15.9, pod: 111.9, corner: 3.4, flat: ['PANEL', '#e9e7e1'], ribs: true, open: 4.35, base: [['yard', 111.9, 116.6, [0.1, 2.5, [[113.45, 115.65, 1]]]], ['slits', 119.4, 127.2]] }],
    link: [1, 15, 28.5], link2: [-1, 17.9, 27.6],
    hall: { s: [23.6, 51], side: -1, from: 50.8, plain: 48.4, back: [[1, 5.2, 23.6, 51]] },
    end: { path: [[119.2, 16.1], [119.2, 14.8], [122, 14.8], [122, 11.6], [130.1, 11.4]], tower: [124.5, 133.7, -11.3, 1.3], shafts: [[126.8, 130, 1.3, 5.2], [124.7, 130, 5.2, 9.5]], flights: [130, 133.9, 1.4, 7.8], deck: 135.3, edge: 136.6, base: [['gate', 9, 13.2], ['passage', 1.65, 7.5], ['gate', -6, -2.4], ['gate', -11.6, -8.1]],
      gap: [-4.5, 1.3], walls: [[124.6, -4.6, 133.4, -4.6], [124.6, -8.2, 133.4, -8.2], [126.2, -8.2, 126.2, -4.6], [129.7, -11.1, 129.7, -8.2], [127.1, 5.2, 127.1, 9.3], [124.9, 7.8, 129.8, 7.8]], lids: [[126.3, 133.3, -8.1, -4.7, '#5d574b']], pit: '#6d7175' },
    beds: [],
  },
  W3: {
    at: [-42.13, 53.99], dir: [-0.81587, 0.57824],
    front: { s: [3.2, 4.5, 5.85, 7.25], bend: [-0.25, -0.05], even: [-18.9, 10], odd: [-21.1, 7.5], ledge: 1.8, mid: [1.45, -21.4, 7.6], glass: 2.1 },
    sides: [{ kind: 'A', side: -1, t: -16.7, s: [31.8, 118.5], edge: -20.3, pod: 28, shaft: 1.9, base: [['fins', 29, 36.6], ['bay', 37.5, 49.7, { depth: 5, wall: true, back: [39, 48.4], front: true }], ['panels', 49.7, 52.8], ['door', 52.8, 59], ['fins', 68.4, 74.6, WIDE], ['fins', 76.2, 79, WIDE], ['niche', 80.6, 84.3, { doors: 2 }], ['fins', 91.2, 98.3, WIDE], ['fins', 100, 111, WIDE], ['niche', 113, 114.1], ['gate', 119.4, 123.4]] }, { kind: 'B', side: 1, t: 12.9, s: [28.5, 130], edge: 14.4, pod: 113.2, corner: 3.4, base: [['gate', 113.6, 118.5, { tone: '#73767a' }]] }],
    link: [1, 17.8, 27.2], link2: [-1, 14, 28],
    end: { path: [[118.5, -16.7], [118.5, -15.2], [122, -15.2], [122, -12.2], [130, -12.3]], tower: [122.3, 133.7, -1.2, 11.2], shafts: [[124.6, 130.1, -9.5, -5.1], [126.8, 130.1, -5.1, -1.2]], flights: [130, 133.7, -7.6, -1.3], deck: 135.2, edge: 136.5, base: [['fins', 4.3, 6.1, WIDE], ['gate', -1.5, 2.3], ['passage', -7.4, -1.9], ['gate', -14.5, -7.7]],
      gap: [-1.2, 6.9], walls: [[122.5, 7, 133.4, 7], [127, -9.3, 127, -5.1], [124.8, -7.8, 129.9, -7.8]], lids: [[122.5, 133.4, 7.1, 11, '#c3bfba']], pit: '#b3b1ae' },
    beds: [[[-3.1, -12.3], [-3.9, 12.6], [5.6, 13.3], [5.4, 9.2], [1.2, 8.6], [1.2, -12.3]]],
  },
  W4: {
    at: [-11.83, 86.94], dir: [-0.71813, 0.69591],
    front: { s: [4.8, 6.15, 7.5, 8.9], bend: [-0.6, -0.9], even: [-21.4, 14.2], odd: [-23.3, 12.2], ledge: 3.6, lip: [-0.15, -0.7], mid: [1.1, -18.5, 5.9], glass: 1.5, nook: [7.6, 2.9] },
    hub: { side: 1, gap: [14.9, 17.7, 12.1], rear: [17.7, 24.6, 18.6], pier: [26.3, 33.3, 9.4], blades: [24.9, 26.6, 10, 18.2], walk: [19.5, 23.5] },
    sides: [{ kind: 'B', side: -1, t: -21.3, s: [28, 131], edge: -22.6, pod: 112.8, corner: 3.4, base: [['garage', 114.8, 117.2], ['small', 131, 132.6]] }, { kind: 'B', side: 1, t: 7.2, s: [37.7, 131.4], pre: [33.3, 37.7, 4.4], edge: 10.9, pod: 33.3, corner: 5.6, base: [['garage', 34, 47.6], ['fins', 47.6, 52.6], ['small', 56, 57.4], ['small', 63, 64.4], ['door', 70.4, 75], ['fins', 77.6, 82.3], ['garage', 83.4, 87.8], ['fins', 97, 108.6], ['door', 108.6, 116.8], ['fins', 116.8, 119.4], ['small', 124, 125.4]] }],
    link: [-1, 18, 28],
    low: { from: 33.3, back: [29, -0.2], roof: 26.4, top: 27.6 }, // the step between the two roofs; back: nearer to the garden [s, on the side of t below]
    end: { tower: [127.9, 135.2, -19.5, -7], open: 31.9, slab: [123.1, 131.6, -0.7, 1.2], shafts: [[128.4, 131.6, -7, -0.7]], flights: [131.6, 135, -6.8, -0.9], deck: 136.7, edge: 138, base: [['gate', 0.6, 4.8], ['passage', -6.6, -1.2], ['fins', -10, -8.1, WIDE]],
      walls: [[128.6, -3, 131.4, -3], [130.8, -3, 130.8, -0.7], [128.7, -0.5, 128.7, 1]], pit: '#8b8f92' },
    beds: [[-3, 1, -12.5, 8]],
  },
  E1: {
    at: [5.32, -84.11], dir: [0.71627, -0.69782], drop: 0.3,
    front: { s: [-8, -6.6, -5.4, -4], bend: [-0.2, -0.7], even: [-14.9, 23.4], odd: [-17, 20.3], ledge: -9.3, mid: [-11.6, -12.3, 11.8], glass: 1.5, nook: [-4.7, 10.6], green: 1 },
    hub: { side: 1, gap: [2.2, 5.5, 18], rear: [5.5, 12.4, 24.6], pier: [13.3, 20.5, 15.4], slits: true, walk: [4.8, 10.3] },
    sides: [{ kind: 'A', side: 1, t: 13.3, s: [20.7, 107.8], edge: 16.5, pod: 20.5, base: [['bay', 21.8, 35, { depth: 5 }], ['fins', 36.4, 42.2, WIDE], ['niche', 43.5, 44.6], ['fins', 46, 47.6, WIDE], ['fins', 62, 64.8, WIDE], ['niche', 65.7, 68.4, { doors: 2 }], ['fins', 69.5, 71.3, WIDE], ['fins', 78, 81.6, WIDE], ['fins', 84.4, 88.2, WIDE], ['niche', 89.3, 90.7], ['fins', 91.8, 97.6, WIDE], ['fins', 100.9, 107.3, WIDE], ['niche', 108.6, 110], ['steel', 111.8, 116.4]] }, { kind: 'B', side: -1, t: -16.5, s: [14.6, 117], edge: -18.3, pod: 54.4, corner: 3.4, base: [['fins', 61.4, 66.4, WIDE], ['niche', 88.7, 90.6], ['fins', 104, 107.6, WIDE]] }],
    link: [-1, 5.8, 15],
    end: { path: [[107.8, 13.3], [108, 12.3], [111.1, 12.2], [111, 8.8], [118.8, 8.7]], tower: [113.1, 122.6, -14.2, -1.5], shafts: [[113.1, 119, -1.5, 6.6]], flights: [118.9, 122.4, -1.2, 4.7], deck: 124.1, edge: 125.4, base: [['passage', -1.6, 3.6], ['gate', -8.6, -3.1, { tone: '#7c96ae', lid: false }]],
      walls: [[113.3, -11, 122.3, -11], [113.3, -8, 122.3, -8], [114.9, -11, 114.9, -5.9], [118.6, -14, 118.6, -11], [114.9, -5.9, 122.3, -5.9], [115.8, -1.4, 115.8, 6.4], [113.3, 2.4, 118.8, 2.4], [113.3, 4.9, 118.8, 4.9]], lids: [[115.1, 122.2, -10.9, -8.1, '#cbc6c1']], pit: '#b9b7b4' },
    beds: [[[-16.5, -19.9], [-14.2, -20.1], [-11.9, -19.9], [-10.9, -19.1], [-11.2, -17.9], [-12, -17.4], [-12, -12.4], [-15.1, -12.5], [-16.1, -13.9], [-16.6, -16.9], [-16.8, -19]], [-15.5, -12, -9.9, 8.9], [[-15.73, 11.82], [-12.13, 12.08], [-12.9, 21.97], [-14.15, 20.47], [-15.12, 18.76], [-15.87, 16.56], [-16.19, 14.5], [-16.17, 12.81]]],
  },
  E2: {
    at: [36.54, -49.6], dir: [0.81848, -0.57454],
    front: { s: [-10, -8.8, -7.5, -6.1], bend: [-0.4, -0.5], even: [-12.8, 15.7], odd: [-15.1, 13.7], ledge: -11.4, lip: [-0.15, -0.15], mid: [-11.4, -14.7, 14.1], glass: 1.3, green: 1 },
    sides: [{ kind: 'A', side: -1, t: -11, s: [18.3, 105.2], edge: -13.5, pod: 14.6, shaft: 2.3, base: [['fins', 37.4, 41.4, WIDE], ['niche', 56.6, 59.9, { doors: 2 }], ['fins', 65.3, 69, WIDE], ['fins', 76.3, 79.6, WIDE], ['niche', 80.8, 82], ['gate', 103.8, 108.2]] }, { kind: 'B', side: 1, t: 18.6, s: [12.5, 115.5], edge: 20.2, pod: 53.6, corner: 3.4, base: [['fins', 62.5, 69.4, WIDE], ['niche', 87.4, 88.6], ['fins', 100.2, 104.2, WIDE], ['niche', 105.5, 106.7]] }],
    link: [1, 3.7, 13.2], link2: [-1, 0.8, 14.6],
    end: { path: [[105.2, -11], [105.2, -9.2], [108.6, -9.3], [108.5, -5.8], [116.2, -6]], tower: [111, 120, 4.5, 17], shafts: [[111, 116.4, -3.4, 4.5]], flights: [116.4, 120, -1.3, 4.4], deck: 121.5, edge: 123, base: [['gate', 4.9, 11.9, { tone: '#b6beb9' }], ['passage', -1.25, 3.9], ['gate', -5.4, -1.6]],
      walls: [[111.2, 10.8, 119.8, 10.8], [111.2, 13.9, 119.8, 13.9], [112.7, 10.8, 112.7, 13.9], [116.3, 13.9, 116.3, 16.8], [113.7, -3.2, 113.7, 4.5], [111.2, -1.8, 116.2, -1.8], [111.2, 0.5, 116.2, 0.5]], lids: [[112.8, 119.7, 10.9, 13.8, '#bcb4ad']], pit: '#b9b7b4' },
    beds: [[[-18.6, -3.6], [-18.2, -1.4], [-17.9, 0.8], [-17.6, 3.1], [-17.4, 5.3], [-17.4, 7.8], [-17.8, 10.5], [-18, 13.2], [-17.6, 15.3], [-16.9, 15.9], [-12.1, 15.8], [-12.1, -6], [-17, -5.9]]],
  },
  E3: {
    at: [60.92, -7.05], dir: [0.91022, -0.41412],
    front: { s: [-10.4, -9.1, -7.7, -6.3], bend: [-0.4, -0.6], even: [-11.1, 17.4], odd: [-9, 19.7], ledge: -11.7, lip: [-0.15, -0.5], mid: [-10.6, -8.8, 17.8], glass: 1.9, green: 0.4 },
    sides: [{ kind: 'A', side: 1, t: 16.8, s: [18, 104.9], edge: 19.9, pod: 13.8, shaft: 1.6, base: [['fins', 53.6, 60.2, WIDE], ['niche', 62.7, 64.9], ['fins', 73.3, 78.5, WIDE], ['fins', 79.8, 84.2, WIDE], ['fins', 95.1, 96.9, WIDE], ['fins', 102.4, 105.4, WIDE]] }, { kind: 'B', side: -1, t: -12.6, s: [12.3, 115], edge: -14, pod: 100.4, corner: 3.4, base: [['garage', 104, 109.2], ['steel', 112.3, 117.4]] }],
    link: [-1, 3.5, 13], link2: [1, 0.8, 13.8],
    end: { path: [[104.9, 16.8], [105, 16.2], [108.2, 16.2], [108, 12.9], [115.7, 13]], tower: [110.5, 119.9, -10.3, 2.5], shafts: [[110.5, 115.9, 2.5, 10.2]], flights: [115.9, 119.9, 2.6, 8.2], deck: 121.2, edge: 122.7, base: [['gate', 8.1, 11.9], ['passage', 2.35, 7.75], ['gate', -5.6, -0.8, { tone: '#b7c3c0' }], ['gate', -12.9, -8.3, { tone: '#c9ced1' }]],
      walls: [[112.5, -6.1, 119.7, -6.1], [112.5, -6.1, 112.5, -3], [110.7, -3, 119.7, -3], [115.7, -6.1, 115.7, 2.3], [110.7, 8.9, 115.7, 8.9]], lids: [[110.7, 119.7, -10.1, -6.2, '#cbc6c1'], [110.7, 112.4, -6.2, -3.1, '#cbc6c1']], pit: '#b9b7b4' },
    beds: [[[-17.3, 10.5], [-17.3, -14.8], [-16.9, -15.5], [-16, -15.8], [-8.6, -16.5], [-8.1, -10.4], [-10.9, -9.9], [-12.3, -9.5], [-12.3, 10.5]]],
  },
  E4: {
    at: [76.62, 36.91], dir: [0.95962, -0.28131],
    front: { s: [-10.4, -9.1, -7.7, -6.3], bend: [-1.1, -0.3], even: [-15.8, 19.3], odd: [-14, 21.4], ledge: -11.8, lip: [-0.3, -0.3], mid: [-12.7, -8.1, 16.7], glass: 0.5, nook: [-8.6, -6.1], green: 0.4 },
    hub: { side: -1, gap: [-0.5, 2.3, -13.8], rear: [2.3, 9.2, -20.2], pier: [9.2, 15.6, -10.9], walk: [3.3, 8] },
    sides: [{ kind: 'B', side: -1, t: -9.2, s: [17, 119.5], edge: -12.2, pod: 15.6, corner: 3.4, base: [['garage', 16.8, 31], ['fins', 31.8, 42.4, WIDE], ['niche', 44.5, 45.9], ['fins', 47.1, 55.5, WIDE], ['niche', 56.5, 60.4, { doors: 2 }], ['fins', 61.7, 76, WIDE], ['niche', 76.8, 78.3], ['fins', 79.5, 89.1, WIDE], ['niche', 90.3, 91.6], ['niche', 100, 101.1], ['gate', 111.2, 115.7], ['gate', 117.8, 121.3]] }, { kind: 'B', side: 1, t: 21.2, s: [14.5, 118], edge: 22.5, pod: 102.4, base: [['fins', 104.6, 107.8, WIDE]] }],
    link: [1, 3.3, 13.5],
    low: { from: 15.6, roof: 29, top: 30.2 },
    end: { tower: [114.1, 121.5, -5.8, 14.9], top: 37.5, core: 30.3, landing: 27.9, shafts: [[113.9, 116.9, 14.9, 21.2]], flights: [116.9, 121, 15, 20.6], deck: 122.5, edge: 123.8,
      walls: [[114.3, 1.9, 121.3, 1.9], [114.3, 5.9, 121.3, 5.9], [114.3, 11.2, 121.3, 11.2], [118.2, 5.9, 118.2, 11.2]], lids: [[111.8, 118.1, 6, 11.1, '#b9b6b3']], gap: [5.9, 11.2, 37.2], pit: '#b9b3ac', panes: [[11.2, 7.3, 9.5], [11.2, 12.3, 14.5], [11.2, 17.1, 18.4], [11.2, 23.1, 24.6]], base: [['passage', 15.8, 21.2], ['fins', 11.3, 15.2, WIDE], ['small', 7.4, 8.5], ['gate', 0.1, 5.6]] },
    beds: [[-17.3, -12.8, -18, -9], [-17.3, -12.8, -6, 15], [-17.3, -12.8, 18, 22]],
  },
};

/**
 * Glazed blocks between neighbouring wings: [wing, side, s0, s1] on both sides. Where the glass towards the court stands
 * between two notches: face [s, t, s, t] of the glass and back [s, s] of the notches, in the frame of the wing on the -t
 * side; well: planted light well in the roof [s0, s1, t0, t1]; deck: outer edge of a planted terrace on the garden side (map).
 */
export const LINKS = {
  LW1: [['W1', 1, 20.5, 29.8], ['W2', -1, 17.9, 27.6], { door: 0.42, lobby: true }], LW2: [['W2', 1, 15, 28.5], ['W3', -1, 14, 28], { door: 0.43, face: [29.3, 20.2, 28.3, 33.8], back: [25.6, 23], well: [18.2, 23.2, 25.1, 33] }], LW3: [['W3', 1, 17.8, 27.2], ['W4', -1, 18, 28], { deck: [[-41.4, 63.4], [-32.6, 74.1]] }],
  LE1: [['E1', -1, 5.8, 15], ['E2', 1, 3.7, 13.2], { door: 0.27 }], LE2: [['E2', -1, 0.8, 14.6], ['E3', 1, 0.8, 13.8], { door: 0.45, face: [14.1, 21.4, 13.6, 34.8], back: [11, 9.5] }], LE3: [['E3', -1, 3.5, 13], ['E4', 1, 3.3, 13.5], { door: 0.38 }],
};

/**
 * Fronts of the entrance lobbies between two wings: glass two storeys high, set back under the terrace over the court. The filmed one of W1 and W2 (LOBBY.front in
 * highbay-plan.js) has the same parts and the same measures. `out` is the distance from the garden face of the glazed block (LINKS) at the flanks of both wings,
 * all other numbers are metres along the front, from the wing on the -t side.
 *   mid     the entrance itself: one storey of glass with the doors, a white beam, glass again above it; on both sides of it tall panes before closed rooms
 *   doors   between the two posts of their frame; open: double door in it (if not in the middle)
 *   band    upper edge of the white band over the doors; beam: height of the beam; top: upper edge of the glass; posts: round columns in the glass [s, radius]
 *   sill    plinth [from, to, height] behind the lawn
 *   stele   sign with the numbers of both buildings: place on the map, direction of its long side in degrees; the same model as the filmed one (FORECOURT in core-plan.js)
 * Method: uprights, posts and door frame intersected from three to five brightened views of the capture (they miss each other by 0.02 to 0.2 m), its local offset (2 m east,
 * 2.3 m south) taken off. W3/W4 is clear in them, heights included. E1/E2 and E3/E4 stand in deep shade: the line of the front and both ends of the entrance are measured,
 * the doors of E1/E2 follow W1 and W2, those of E3/E4 stand where no lawn lies before the glass, their form is an estimate. The steles stand clear in all views (0.01 to 0.4 m,
 * their direction 15 degrees); what is written on them follows that of W1 and W2.
 */
export const ENTRANCES = {
  LW3: { out: [11.08, 10.27], mid: [5.93, 13.78], doors: [9.41, 13.31], band: 4.55, beam: 0.6, top: 9.42, stele: { at: [-34.2, 62.45], deg: 126, text: ['W', '3&4'] } },
  LE1: { out: [11.45, 11.3], mid: [3.53, 11.41], doors: [6.71, 10.61], band: 5.78, top: 9.62, posts: [[11.41, 0.19]], stele: { at: [14.83, -50.34], deg: 136, text: ['E', '1&2'] } },
  LE3: { out: [11.3, 11.3], mid: [0.41, 7.86], doors: [0.85, 3.05], open: [0.94, 2.96], band: 5.78, top: 9.62, posts: [[0.41, 0.16], [7.86, 0.19]], sill: [3.4, 16.64, 0.45], stele: { at: [50.1, 9.15], deg: 150, text: ['E', '3&4'] } },
};

/** Open white bridges across the courts at the second upper floor: frame wing, centre line (s, t) between the two façades, width, wing at the far end. */
export const COURT_BRIDGES = [
  { key: 'W2', of: 'W1', to: 'W2', line: [[80.6, 21.9], [80.2, 45.2]], w: 5 }, { key: 'W3', of: 'W2', to: 'W3', line: [[78, 16.1], [77.4, 49]], w: 5.4 },
  { key: 'E2', of: 'E2', to: 'E1', line: [[63.9, 18.6], [63.6, 41]], w: 4.9 }, { key: 'E3', of: 'E3', to: 'E2', line: [[64.8, 16.8], [61.2, 50]], w: 5.2 },
];

/**
 * Courts between the wings, in the frame of the wing `of` (its +t side) and up to the wing `to`.
 *   under    open space below the raised garden, seen from the yard: [t0, t1], posts between; rim: how far the edge of its floor stands back under the front at t0 and at t1; back: how far the walls beside it stand behind the edge; flat, ribs, open: as for the wings
 *   upper    terrace beside the glazed block, level with the first upper floor: [s0, s1]; hall: the High Bay lies under it, behind a plain wall
 *   decks    raised gardens on the podium: s-range (a third value: where it ends at the other wing), level, and how far their kerbs keep from the two façades
 *   strip    dark timber strip across the garden [s0, s1]
 *   stairs   instead of all that, where the court is open to the yard: a deck before the glazed block (link) at the level of the podiums, open underneath, and two stairs
 *            coming down from it beside the two wings. edge: s of the deck's edge at the first and the second stair; side: how far the deck goes on between the second
 *            stair and its wing; beside: distance of either stair from the podium and its width; heads: s where the three flights begin, the lowest last; posts under the
 *            deck; open: where the podium of the wing `of` stands open: outline of the space under it from one end of the gap in its front round to the other, null where a door leads on into the wing; leaves that stand open there; `raised`: paving and steps before these doors [s0, s1, t0, t1, level]; box: red cabinet [s, distance] before the podium of
 *            the wing `to`; beds, lawns (1: with straight edges; a negative t counts from the podium of the wing `to`); walks: material, tint, width, line; pave: granite, up to the
 *            outline of the yard; bands: tint, width, slant, s at t = 20 (or [s, width])
 *   lawns, paths, patches   outlines and centre lines in the frame wing (top: lawns on the upper terrace); end: wall at the outer edge [s0, s1] (a third value: s1 at the other wing), gates: its garage openings as shares of its length
 *   plots    parts of a lawn with a growth of their own: low cover, hedge, grasses, another green; dense: the outlines under `lawns` are full of shrubs
 *   trees    small trees [s, t, height, crown radius, level they stand on]
 */
export const COURTS = [
  { key: 'W1', of: 'W1', to: 'W2', sharp: true, dense: true, hall: true, upper: [29.8, 50.6], decks: [{ s: [50.6, 88.2], h: 7.4, in: [3.3, 1.6] }, { s: [89.9, 114, 112.3], h: 6.3, in: [3.3, 1] }], strip: [88.2, 89.9], end: [114, 115.3, 113.3], under: { t: [27.7, 44.5], posts: [], rim: [0.29, 0.21], back: 0.45, flat: ['PANEL', '#e9e7e1'], ribs: true, open: 4.45 }, trees: [[53.4, 36.2, 3.8, 2, 7.4], [80.4, 36.2, 3.4, 1.7, 7.4], [66, 32, 3, 1.3, 7.4], [106.2, 42.6, 3, 1.4, 6.3], [106, 27, 2.6, 1.3, 6.3]],
    lawns: [[[94.5, 36], [98, 33], [101.5, 31.4], [101.3, 34.5], [98.5, 39], [95.5, 39]], [[104, 43], [106.4, 40], [107.6, 39], [108, 42], [107, 45], [104.4, 44.6]], [[93.5, 45], [97, 43.5], [100, 44.4], [101, 46], [97, 46.4]], [[104.6, 26], [108, 25.8], [107.6, 28.6], [105.4, 28.4]],
      [[79.4, 35], [82, 34.4], [83, 37], [80.6, 38.4]], [[63, 31], [67, 30.4], [68, 34], [64.4, 35.4]], [[52.2, 33], [56, 31.6], [57.4, 37], [53.4, 39]]] },
  { key: 'W3', of: 'W3', to: 'W4', upper: [27.2, 54], decks: [{ s: [54, 86.5], h: 7.9, in: [4.6, 2.9] }, { s: [89, 112], h: 6.4, in: [2.4, 1.2] }], strip: [86.5, 89], end: [112, 113.2], gates: [[0.3, 0.46], [0.56, 0.72]],
    // gardens of this court on the map: pale paths, lawns between banks of smooth concrete, low kerbs, a lantern, trees, shrubs
    traced: {
      floors: [
        [[-113.35, 141.97], [-112.28, 141.01], [-110.89, 140.31], [-108.44, 139.84], [-106.09, 139.52], [-104.6, 139.24], [-103.53, 138.67], [-102.89, 137.71], [-102.72, 136.53], [-103.11, 135.15], [-103.75, 133.44], [-104.6, 131.84], [-105.45, 130.45], [-105.99, 129.17], [-105.99, 128.11], [-105.45, 127.25], [-104.39, 126.83], [-103.0, 126.66], [-105.35, 123.52], [-106.52, 124.27], [-107.69, 125.23], [-108.23, 126.4], [-108.23, 127.89], [-107.95, 130.03], [-107.95, 131.73], [-108.23, 133.44], [-108.87, 134.61], [-109.93, 135.47], [-110.89, 135.68], [-112.28, 135.57], [-113.77, 135.15], [-115.48, 135.0], [-117.4, 135.08], [-119.0, 135.42]],
        [[-97.92, 119.35], [-94.61, 123.61], [-93.55, 124.15], [-92.37, 123.72], [-91.63, 122.87], [-91.31, 121.91], [-91.63, 120.84], [-92.27, 119.77], [-93.01, 118.49], [-93.23, 117.43], [-92.69, 116.36], [-91.73, 115.46], [-90.13, 115.12], [-88.21, 114.87], [-86.93, 114.44], [-86.19, 113.59], [-85.87, 112.52], [-85.23, 111.45], [-84.37, 110.49], [-83.09, 109.75], [-81.6, 109.21], [-80.11, 109.0], [-78.4, 109.43], [-77.12, 109.43], [-76.27, 108.68], [-76.16, 107.61], [-77.55, 105.8], [-78.83, 106.76], [-80.11, 107.51], [-81.81, 107.72], [-83.52, 107.61], [-84.8, 107.55], [-86.08, 107.93], [-87.15, 108.89], [-87.79, 110.07], [-88.43, 111.67], [-89.28, 112.73], [-90.35, 113.16], [-91.84, 113.16], [-93.33, 112.63], [-94.14, 112.52], [-94.29, 113.8], [-94.51, 115.29], [-95.04, 116.57], [-96.11, 117.85], [-97.17, 118.28], [-98.13, 118.6]],
        [[-69.0, 98.4], [-67.2, 99.0], [-66.6, 97.0], [-65.9, 94.8], [-65.0, 92.8], [-63.8, 91.9], [-62.0, 91.6], [-59.8, 91.7], [-57.4, 90.9], [-55.0, 89.0], [-53.2, 87.2], [-55.0, 85.2], [-56.6, 87.4], [-58.8, 89.3], [-61.0, 90.0], [-63.2, 89.8], [-65.0, 90.1], [-66.2, 91.6], [-67.0, 93.8], [-68.0, 96.2]],
      ],
      beds: [
        ['#6b7444', [[-112.28, 142.61], [-111.21, 144.53], [-110.15, 146.45], [-108.87, 147.41], [-107.8, 146.88], [-106.52, 145.6], [-104.81, 143.89], [-102.89, 141.97], [-100.97, 139.84], [-99.27, 137.92], [-97.13, 136.21], [-96.28, 134.93], [-96.71, 132.8], [-98.63, 131.52], [-99.91, 129.39], [-101.83, 127.68], [-103.11, 128.96], [-103.75, 130.45], [-103.11, 132.59], [-102.04, 135.15], [-102.04, 137.28], [-102.89, 138.99], [-104.39, 140.05], [-106.52, 140.37], [-108.44, 140.8], [-109.93, 141.01], [-111.21, 141.55]]],
        ['#5f6836', [[-121.88, 132.69], [-119.75, 133.12], [-117.4, 133.76], [-115.05, 133.97], [-113.13, 133.91], [-111.64, 133.55], [-110.36, 132.69], [-109.61, 131.52], [-109.08, 130.03], [-108.65, 128.75], [-109.08, 127.47], [-109.29, 126.19], [-108.23, 124.91], [-106.52, 123.63], [-107.8, 121.71], [-110.79, 123.41], [-114.2, 125.33], [-118.47, 127.89], [-122.73, 130.67]]],
        ['#667040', [[-91.84, 127.45], [-90.35, 125.11], [-90.03, 123.61], [-90.13, 121.91], [-90.56, 120.2], [-90.77, 118.07], [-90.35, 116.57], [-88.64, 115.93], [-86.93, 115.29], [-85.65, 114.44], [-85.12, 112.52], [-84.16, 111.45], [-82.67, 110.17], [-80.96, 110.17], [-79.47, 109.85], [-77.33, 110.81], [-75.63, 111.67], [-78.4, 114.44], [-80.75, 115.93], [-82.67, 117.64], [-85.23, 120.2], [-87.79, 122.55], [-89.07, 124.89], [-90.77, 126.81]]],
        ['#6d7448', [[-100.59, 117.0], [-98.88, 118.17], [-96.96, 117.21], [-95.79, 114.87], [-95.89, 113.8], [-97.6, 114.65], [-99.31, 115.83]]],
        ['#78804a', [[-66.2, 99.6], [-64.2, 103.8], [-61.4, 101.6], [-59.0, 99.4], [-56.0, 96.2], [-55.4, 93.8], [-57.4, 93.0], [-61.0, 93.0], [-63.8, 92.3], [-65.0, 93.6], [-65.8, 96.0], [-66.6, 98.2]]],
        ['#5f6a40', [[-63.0, 86.4], [-61.0, 86.6], [-58.6, 86.4], [-57.8, 84.2], [-59.0, 84.4]]],
      ],
      rings: [
        [[-113.35, 125.97], [-115.05, 126.83], [-117.19, 128.32], [-118.47, 129.39], [-119.0, 130.45], [-118.04, 131.52], [-116.12, 132.16], [-114.2, 132.05], [-112.28, 131.52], [-111.0, 130.67], [-110.36, 129.6], [-110.47, 128.32], [-111.0, 127.25]],
        [[-83.09, 116.79], [-85.44, 116.15], [-86.72, 116.47], [-87.57, 117.43], [-88.21, 119.35], [-87.79, 120.84], [-86.93, 121.05], [-85.44, 119.35], [-83.09, 116.79]],
      ],
      lantern: [-83.25, 112.2, 3.2, 2.2, 1.3, -41],
      balls: [[-98.7, 134.9, 2.2, 1.9, '#1f3a1e'], [-102, 130.7, 2, 1.7, '#2f4a22'], [-81.4, 114.7, 2.6, 1.25, '#263c22'], [-80.3, 113.4, 2.5, 1.1, '#2f4a28'], [-79.9, 105, 2.3, 1.35, '#3d5a24'], [-86.2, 118.3, 1, 1.1, '#3a4630'], [-58.8, 95, 1.6, 1.25, '#40233f'], [-60.5, 100, 1.7, 1, '#4a5436'], [-62.5, 101.9, 1.4, 1, '#565e40'], [-58.3, 98, 1.5, 0.9, '#454c34']],
      bushes: [[-98.9, 117.1, 1.1, '#7d8240'], [-90.7, 111.9, 1.2, '#84853c'], [-111.8, 144.4, 0.8, '#6c7c40'], [-109.3, 146.3, 0.9, '#5d7234'], [-104.2, 142.4, 0.9, '#5a5e3a'], [-101.6, 140.2, 0.7, '#6b5a34'], [-100.2, 133, 0.9, '#54682c'], [-84.6, 106.6, 0.6, '#4c5a34'], [-90.2, 122.6, 0.9, '#50702a'], [-89.4, 124.4, 0.7, '#50702a'], [-78, 111.7, 1.1, '#6e8040'], [-62.8, 93, 0.9, '#5d7a2c']],
    } },
  { key: 'E4', of: 'E4', to: 'E3', upper: [13.5, 39.6], top: [[[19, 24], [27, 23.4], [28, 32], [20.6, 33.4]]], decks: [{ s: [39.6, 101], h: 6.4, in: [1.6, 1.2], turf: true }], end: [101, 102.4], gates: [[0.1, 0.42], [0.52, 0.9]],
    // the paths join up, the cross path runs from edge to edge; between them grow shrubs, grasses and lawns of different greens (level cut of the capture; which plants they are is a guess)
    paths: [{ w: 1.05, line: [[41, 27.4], [45, 27.6], [48, 29.4], [51, 32.6], [55, 35], [61.4, 33]] }, { w: 1.05, line: [[60.3, 23.1], [61, 28], [61.9, 34], [62.3, 40.6]] }, { w: 1.05, line: [[61.4, 33], [66, 30.6], [68.4, 29.6], [70.2, 30.7], [73, 33.8], [78.5, 37], [83.6, 39.2], [87.8, 40], [90.4, 41.6], [92.4, 43.6]] },
      { w: 1.05, line: [[80.6, 23.2], [83.2, 25], [86.5, 27.3], [89.6, 28.8], [93.2, 30.2], [94.1, 32.2], [92.6, 34.4], [89.9, 36.8], [88.4, 39.9]] }],
    patches: [[[41, 25.6], [45.6, 26.6], [44.4, 29], [41, 28.6]], [[67, 27.6], [70.6, 26.8], [71.2, 30.6], [68, 30.8]], [[91.6, 29.2], [95.2, 29.6], [94.4, 32.4], [91.8, 31.8]], [[87.4, 39.2], [90.6, 40], [91.6, 42.6], [89.2, 42.2]]],
    plots: [['cover', '#584a30', [[48.5, 23.8], [57.5, 23.6], [58.6, 27], [57.5, 31], [54.5, 33], [51.4, 31], [49.4, 28]]], ['cover', '#656a33', [[43, 30.4], [46, 31.4], [48.6, 34], [52, 36.8], [50, 38], [45, 37.2], [42, 34]]], ['grass', '#83936a', [[62.6, 23.8], [70, 23.6], [70.4, 26], [67.2, 26.4], [66, 28.8], [63.6, 30], [62.6, 27]]],
      ['hedge', '#3d572a', [[71.8, 23.7], [79.4, 23.7], [80, 24.7], [76, 25.4], [72, 25.2]]], ['cover', '#76863a', [[74, 29.2], [76, 29.4], [78, 32.6], [78.6, 34.8], [76.6, 34.2], [74.8, 32]]], ['grass', '#707a45', [[79.6, 27], [82.6, 27.4], [86, 29.6], [89.4, 31], [91.8, 32.2], [90.2, 34], [87.6, 36.2], [84, 36.2], [80.6, 34.8], [79.4, 31]]],
      ['grass', '#a3b163', [[79.8, 35.8], [83.6, 37], [86.6, 37.5], [86.4, 38.5], [83.8, 37.9], [80.8, 36.8]]], ['lawn', '#5b7836', [[84.6, 23.6], [100, 23.6], [100, 30], [96.4, 29], [93.4, 28.6], [88.4, 27], [85.8, 25.4]]], ['cover', '#58753a', [[96.6, 33], [100, 32], [100, 45], [96.8, 44.4], [95.2, 41], [95.4, 36]]],
      ['hedge', '#36491f', [[91.4, 37.4], [93.2, 36.6], [94, 40], [93.6, 41.8], [92.2, 40.4]]], ['hedge', '#30421f', [[73.8, 38], [77, 39.6], [81, 41.2], [86, 42.4], [88.6, 43.6], [87.2, 44.6], [80, 43.3], [74.2, 41]]], ['lawn', '#8b9a72', [[63.8, 35], [68, 32], [70.8, 33.8], [72, 37], [72.4, 41], [66, 40.4], [63.8, 39]]]] },
  { key: 'E2', of: 'E2', to: 'E1', upper: [13.2, 39], top: [[[20, 22], [33, 21.6], [33, 32], [20.6, 30.4]]], trees: [[45.4, 28.2, 4, 2.3, 6.6]], decks: [{ s: [39, 53], h: 6.6, in: [2.4, 2.4] }], end: [53, 53.6], lawns: [[[42, 25], [49, 23.4], [51, 28], [49, 33.4], [43, 33]]] },
  { key: 'W2', of: 'W2', to: 'W3', stairs: { link: 'LW2', edge: [32.3, 31], side: 41.5, beside: [[0.1, 2.35], [3.2, 2.8]], heads: [44.6, 52.2, 59.2], posts: [[31.6, 26.5], [31.4, 22.6], [40.9, 37.6], [36, 36.6]], open: [{ round: [[38.9, 19.7], [38.9, 19.5], [36.2, 19.5], [36.2, 10.2], [36.6, 10.2], null, [38.25, 10.2], [38.76, 10.2], [38.76, 13], [47.36, 13], null, [48.14, 13], [64.6, 13], [64.6, 19.7]], leaves: [[[38.2, 10.23], [38.24, 11]], [[47.39, 13.28], [47.33, 14.05]]], raised: [[36.2, 38.76, 10.2, 13.85, 0.1], [47.36, 48.92, 13, 13.62, 0.1]] }], box: [49.9, 0.2],
      // seen poorly under and beside the bridge: straight strips along both podiums, the walk from the foot of the second stair and the garden are drawn after what the level cuts show and after the court E2–E3
      beds: [['bed', [[33.3, 23.8], [35.4, 23.8], [35.2, 29.8], [32.4, 29.8]]], ['lawn', [[46.5, 26.2], [78.3, 26.2], [77.2, 35.4], [46.5, 30.1]], 1], ['bed', [[64, -2.65], [77.3, -2.65], [77.3, -0.05], [64, -0.05]], 1], ['lawn', [[65.6, 19.6], [83.6, 19.6], [83.6, 22.35], [65.6, 22.35]], 1]],
      walks: [['PAVERS', '#a7a0a7', 2.4, [[43, 24.2], [84.2, 24.2]]], ['PAVERS', '#a7a0a7', 2.7, [[62.9, 37.9], [82.8, 41.3]]], ['CONCRETE', '#e4e3de', 0.18, [[65, 22.55], [84.6, 22.55]]], ['CONCRETE', '#e4e3de', 0.18, [[63.4, -2.85], [81, -2.85]]]],
      pave: ['#dbd9d7', [[88.4, 22.7], [81.9, 25.4], [80.4, 42.7]]], bands: ['#6b6a6d', 1.45, -0.075, [84.6]] },
    trees: [[48.4, 28.3, 3.6, 1.4], [55.8, 30, 3, 1.1], [66.5, 28.8, 3.4, 1.3], [75, 28.6, 3.8, 1.7], [71.6, 32.8, 3, 1.2], [75.8, 43.2, 2.4, 1]] },
  { key: 'E3', of: 'E3', to: 'E2', stairs: { link: 'LE2', edge: [22.7, 22.2], side: 32.7, beside: [[1.15, 2.9], [3.2, 2.8]], heads: [33.6, 41.2, 48.2], posts: [[21.9, 29.6], [22, 25], [32, 41.4], [27, 40.4]],
      // level cuts of the capture 2 to 7 m above the ground show this court without the bridge over it: planted strips with straight kerbs along both podiums, walks beside both stairs, a garden between them
      beds: [['bed', [[24, 25.4], [26, 25.4], [25.6, 33.2], [23.8, 33.2]]], ['bed', [[36, 20.05], [52.2, 20.05], [52.2, 20.9], [36, 20.9]]], ['lawn', [[55.6, 20.05], [67.7, 20.05], [67.7, 25.45], [55.6, 25.45]], 1], ['lawn', [[72.3, 20.05], [83.3, 20.05], [83.3, 25.45], [72.3, 25.45]], 1],
        ['lawn', [[37.4, 28.9], [65.1, 28.9], [63.9, 38.5], [37.4, 34.2]], 1], ['shade', [[44.2, -3], [50.7, -3], [50.7, -0.05], [44.2, -0.05]], 1], ['shade', [[57.4, -4.2], [75.6, -4.2], [75.6, -0.05], [57.4, -0.05]], 1]],
      walks: [['PAVERS', '#a7a0a7', 2.7, [[35, 27.2], [84.3, 27.2]]], ['PAVERS', '#a7a0a7', 2.3, [[53.6, 19.95], [53.5, 25.9]]], ['PAVERS', '#a7a0a7', 3.6, [[70, 19.95], [70, 25.9]]], ['PAVERS', '#a7a0a7', 2.3, [[52.5, 38], [52.2, -0.05]]], ['STONE', '#77787d', 2.3, [[37.4, 35.5], [64.3, 39.85]]], ['CONCRETE', '#e4e3de', 0.18, [[52.3, 25.65], [84.4, 25.65]]], ['CONCRETE', '#e4e3de', 0.18, [[50.9, -4.35], [79.6, -4.35]]]],
      pave: ['#d7d3cf', [[84.6, 25.7], [80.1, 40.6], [79.4, 46]]], bands: ['#77787d', 2.2, -0.13, [67.5, [74.1, 0.9]]] },
    trees: [[57.6, 22.6, 3.2, 1.5], [60.8, 21.9, 3.6, 1.8], [45.2, 30.6, 3.6, 1.35], [58.7, 30.4, 3, 1.1], [62.2, 35.6, 4, 1.7], [38.8, 30.3, 3.2, 1.4], [55.8, 34.6, 2.2, 0.9], [87.6, 22.5, 5, 2.3], [85.6, 24.3, 1.7, 0.75], [91.6, 24.2, 1.6, 0.7]] },
];

/**
 * Forecourts between the outer ends and the ring road, in the frame of each wing.
 *   lawns     planted rectangles [s0, s1, t0, t1]         slats   stone slabs laid across them with open joints
 *   bollards  rows [s, t0, t1, step]. The mouths of the drives and the crossings are in data/street-plan.js.
 *   low       parts of them that grow low dark shrubs instead of grass (side views: 0.5 to 0.7 m)
 *   masses    ground cover in the beds along the walls [tint, height, outline], domes: round shrubs [tint, height, s, t, radius], both after side views
 *   stele     white upright on a pale slab, 1.8 m high in the side view; what it says is not readable
 */
export const FORECOURTS = {
  W1: { lawns: [[136.4, 142.6, -15.6, -10.5], [139.5, 143, -6, -1.7], [138.4, 142.6, 4.1, 8.1], [138.9, 142.9, 11, 24.2]] },
  W2: { lawns: [[136.6, 140.4, -9, 1.7], [136.1, 140.3, 4, 7.4], [136.4, 140.4, 11.3, 24]], stele: [138.8, 6.2] },
  W3: { lawns: [[137.7, 139.9, -25, -18.2], [136.1, 139.6, -7.6, -1.2], [136.9, 140.3, 1.2, 13.6]], slats: [[136.1, 139.6, -5.2, -1.2]] },
  W4: { lawns: [[137.6, 141.4, -24, -18.2], [138.2, 141.8, -15, -0.6], [138.5, 142, 3.6, 9.3]], slats: [[138.2, 141.8, -2.6, -0.6]], bollards: [[131.3, 17.4, 26, 1.4]] },
  E1: { lawns: [[124.6, 128.9, -1.1, 4.5], [124.4, 128.4, 5.6, 12.6], [125.3, 127.4, -16.2, -8.8]],
    masses: [['#4d6a30', 0.6, [[47.9, 16.9], [49.6, 18.8], [54.4, 20.6], [58.1, 20.6], [61, 19.6], [64, 16.9], [63.6, 15.4], [48.4, 15.4]]], ['#8f7c36', 0.6, [[70.2, 16.2], [70.4, 17.4], [71.8, 18.6], [74, 19.4], [75, 17.6], [74.6, 15.4], [71, 15.2]]], ['#7d7a38', 0.6, [[76.8, 17.6], [77.4, 19.8], [80.6, 19.8], [81.6, 17.6], [81, 15.4], [77.4, 15.4]]], ['#6f6a35', 0.45, [[84.4, 15.6], [84.6, 18.2], [86.2, 17.2], [87.8, 15.8]]], ['#5f7148', 0.5, [[98, 15.4], [98.4, 19.8], [101.3, 19.7], [104.6, 18.4], [105.8, 16.6], [105.2, 15.4]]]],
    domes: [['#35482a', 2.9, 51.1, 17.6, 1.6], ['#3c5030', 2.5, 58.7, 17.8, 1.25], ['#5a6532', 2.3, 75.9, 17, 1.3], ['#2f3d27', 2.3, 82.9, 17.2, 1.35], ['#26301f', 2.2, 96.3, 17.6, 1.6]] },
  E2: { lawns: [[124.2, 126.5, -18.6, -14.6], [124, 127, -9.6, 4.5]], slats: [[124, 127, -4.4, -0.3]], low: [[124, 127, -9.6, -4.6], [124, 127, -0.1, 4.5]] },
  E3: { lawns: [[123.4, 127.2, -13.4, 6.6], [123.6, 127.2, 12.7, 16.4]], slats: [[123.4, 127.2, -10, -7], [123.4, 127.2, -3.2, -1.4], [123.4, 127.2, 5, 6.6]], low: [[123.4, 127.2, -13.4, -10.1], [123.4, 127.2, -6.8, -3.4], [123.4, 127.2, -1.2, 4.8], [123.6, 127.2, 12.7, 16.4]] },
  E4: { lawns: [[123.9, 129.2, -9, -2.4], [124.4, 127.6, 5.7, 23]], low: [[124.4, 127.6, 5.7, 23]], bollards: [[121.4, -26.4, -13.6, 1.2]] },
};

/** Painted strips on the podium decks at the outer ends: tint, outline on the map. */
export const DECK_PAINT = { W4: [['#a34a46', [[-105.6, 186.3], [-103.5, 188.2], [-94.8, 179.9], [-95.6, 179.2], [-101, 184], [-102.1, 183.1]]]] };

// ------------------------------------------------------------------ roofs
// rooms    penthouses and lift overruns [s0, s1, t0, t1, top]; open: the same without a roof
// Heights without a level are measured from what the item stands on.
// sky      glass roof over the stair hall [s0, s1, t0, t1, height]   mesh   plant room with a stained flat top or, below 2 m, a flat roof light [s0, s1, t0, t1, height]
// ducts    air ducts [width, height of the top, [s, t], …]           plenum wide dark ducts with pale flanges, same order
// lines    laboratory exhaust on one axis [s0, t0, s1, t1, kind]: a outlet, fan, duct; b tall outlet at the far end; c wide duct in an arc;
//          d, e pair of tall scrubbers under a bend near the first or the last point; f fan and outlet
// runs     ducts with a silencer behind a raised round outlet [[s, t], …]   cabins   white cabinets on steel frames [s, t, top level]
// coolers  square cooling units with one big fan [s0, s1, t0, t1, top]
// primed   big duct of partly painted sheet steel [width, height of the top, [s, t], …]     drops    its upright pieces between two roofs [s0, s1, t0, t1, top]
// silt     dark mud with moss where rain stood on a flat roof [[s, t], …]                 cream    pale coating [s0, s1, t0, t1]
// rust     red-brown steel gangway [width, height of its deck (negative: level, without stairs), [s, t], …]   pipes    [radius, height, colour, [s, t], …]
// racks    covered pipe trunks on legs [width, [s, t], …]                hatches  roof hatches [s0, s1, t0, t1, height]
// units    dark cooling units in a block [s0, s1, t0, t1, top]     fans     condensers [s, t, count, direction: 1 along s, 2 along t, 3 side by side in one white block]
// dark     weathered roofing under the machines [s0, s1, t0, t1]          bays     open bays in a penthouse wall [s0, s1, t, side]
// octo     exhaust collector: tall outlet between two bent arms [s, t, half width, depth, height, radius]     vessels  [s, t, radius, height]
// towers   cooling towers [s0, s1, t0, t1, count, top]            boxes    white cabinets [s0, s1, t0, t1, height, another colour]
export const ROOFS = {
  W1: {
    rooms: [[18, 26.7, 7.9, 16.8, 37.4], [20.4, 26.7, 16.8, 20.4, 37.4], [26.9, 32.6, 7.8, 15, 34.7], [26.9, 30.7, 15, 18, 37.5], [28.4, 30.6, 3.2, 5.6, 33.6], [38.5, 41, 4.4, 18.1, 37.5], [50.3, 62.8, 0.4, 18.3, 37.5], [62.8, 64.9, 0.3, 3.1, 37.5], [62.8, 64.9, 15.7, 18.3, 37.5], [80.2, 85.1, 12.3, 19.9, 35.6], [85.1, 87, 12.3, 18.2, 35.6], [80.2, 87, 10.3, 12.3, 35.6], [102.6, 116.3, 0.9, 17.9, 37.5], [116.3, 121.6, 3.3, 17.9, 37.5], [121.6, 124.3, 5.4, 19.5, 37.5], [25.6, 28, -7.8, -1.5, 34.7], [31.5, 34.5, -9.4, -1, 34.7]],
    sky: [[16.9, 22.9, 2.5, 6.8, 2.9]], mesh: [[17.5, 22.3, -5.7, -2.2, 2.7]],
    ducts: [[1, 4.1, [18.6, -6.8], [13.2, -6.6], [13.2, 16.2], [18, 16.4]], [0.9, 2.6, [19.2, 0.6], [14.7, 0.9], [14.7, 14.4], [18, 14.5]], [0.9, 2.5, [20.5, -0.5], [20.3, 1.7], [16, 2], [16, 12.2], [18, 12.2]], [1, 2.3, [41, 5.6], [50.3, 5.6]], [1, 2.4, [41, 8.7], [47, 8.4], [48.6, 5.2], [50.3, 5.2]], [1.5, 2.6, [41, 13], [50.3, 13]], [1, 2.8, [41, 15.8], [50.3, 15.8]]],
    rust: [[1.2, 3.3, [23.9, -7.5], [23.9, 3], [26, 5.6]]],
    racks: [[0.8, [39.6, 4], [39.6, -1.2], [58, -1.2], [59, -2], [98.8, -2], [98.8, 19.8]]],
    lines: [[75.3, 7.5, 75.3, -1, 'a'], [80.2, 7.5, 80.2, -1, 'a'], [85.6, 7.5, 85.6, -1, 'a']], boxes: [[87.2, 89.4, 15.6, 17.8, 2.9]],
    cabins: [[18.8, 8.7, 41.3], [21.7, 8.6, 41.1]],
    pipes: [[0.09, 0.8, 'red', [35, 20.4], [101, 20.4]], [0.12, 0.45, '', [66, 19.8], [79, 19.8]], [0.12, 0.45, '', [88, 20.2], [101, 20.2]]],
  },
  W2: {
    rooms: [[13.9, 27.9, -9.7, 0, 37.4], [16, 25, -13, -9.7, 37.4], [22.7, 27.6, 0, 6.4, 37.4], [25.2, 27.6, 6.4, 8, 37.4], [35.4, 37.6, -11, 2.6, 37.5], [47, 60.4, -9.5, 8.7, 37.4], [60.4, 62.3, -9.6, -6.6, 37.4], [60.4, 62.3, 5.8, 8.5, 37.4], [77.5, 82.3, -11, -3.3, 35.6], [82.3, 84.5, -9.4, -3.3, 35.6], [100, 115.7, -9.5, 8, 37.4], [115.7, 119, -9.5, 5.7, 37.4], [119, 121.8, -11, 3.3, 37.4], [22.3, 25, 10, 16, 36.4], [28.8, 32, 10.1, 16, 34.6]],
    sky: [[14.2, 19.6, 2.2, 6.7, 2.9]], mesh: [[13.9, 19.4, 7.2, 12.7, 0.6]],
    ducts: [[1, 2.5, [13.6, -8.2], [9.8, -8], [9.8, 13.4]], [1.1, 4.1, [10.6, 13.6], [22, 13.8], [22, 0.4]], [0.9, 2.5, [13.5, -6.2], [11.8, -6], [11.8, 11.6]], [1, 2.9, [37.6, -8], [47, -8]], [1, 2.5, [37.6, -4], [47, -4]], [1.4, 2.0, [37.6, 0.6], [47, 0.6]]],
    rust: [[1.2, 1.7, [20.4, 4], [20.4, 12.6]]],
    lines: [[73.6, 10, 73.6, 2, 'b'], [78.4, 10, 78.4, 2, 'b'], [83.3, 10, 83.3, 2, 'b']], boxes: [[85.8, 87.6, 12.1, 14.3, 3.7]],
    pipes: [[0.3, 0.9, '', [69.6, 1], [69.6, 12.4], [85.5, 12.3]], [0.3, 0.9, '', [86.8, -8], [86.8, 11.7]], [0.3, 1, '', [89.3, 1.4], [89.3, 9.3], [95.5, 9.3], [97, 10.7], [117.5, 10.6], [123.5, 4.5]], [0.3, 1, '', [91.5, 0], [94.3, 0.4], [94.3, 7.7], [97.5, 9.7], [116.5, 9.6], [122.5, 4]], [0.09, 0.8, 'red', [32, -12.4], [122, -12.4]], [0.12, 0.45, '', [62, -11.6], [120, -11.6]], [0.1, 0.4, '', [60, -0.1], [86, 0.3]]],
    stacks: [[64.6, 0.8, 3.7], [69.4, 0.8, 1.8], [88.6, 0.6, 2.3], [91.6, -1.6, 1.7], [94, -1.4, 2.0], [86.4, -9.2, 4.0], [88.6, -9, 5.7]], racks: [[0.7, [38, 10.2], [86, 10.2]]],
  },
  W3: {
    dark: [[52.2, 99.4, -12.6, 10.2]],
    rooms: [[13.5, 27, -2.7, 7, 37.4], [22.2, 27, -9.2, -2.7, 37.4], [15.7, 22.2, 7, 10, 37.4], [35.1, 50, -10, 7.6, 37.5], [34.6, 37.2, -5.3, 0, 37.5], [50, 51.7, 3.9, 7.6, 37.5], [45.9, 50, -12.3, -10, 37.5], [77.5, 84, 1, 10, 35.5], [99.9, 118.7, -8.8, 8.8, 37.5], [118.7, 121.7, -3.5, 10.2, 37.5], [21.7, 24.8, -16.6, -12.5, 36.4], [28.2, 31.3, -16.6, -12.4, 34.6]],
    sky: [[13.5, 19, -9.3, -5.3, 2.8]], mesh: [[13.5, 19, -15.5, -9.9, 0.8]],
    ducts: [[1, 2.4, [22, -14.6], [9.2, -14.6], [9.2, 5], [13.5, 5.3]], [0.9, 2.4, [11.2, -12.6], [11.2, 3.3], [13.5, 3.3]], [0.55, 0.8, [116.9, 0.2], [116.9, -2.2], [121.8, -2.2]]],
    rust: [[1.2, 3.3, [20, -11], [20, -3]]],
    units: [[54, 63.2, -11.4, -8.4, 35.2], [66.9, 74.7, 1.5, 3.8, 34.4], [66.9, 75, 5.9, 8.6, 34.4]],
    cabins: [[117, 1.2, 39.4]], boxes: [[119.4, 120.7, 1.5, 4.2, 1.7]],
    pipes: [[0.2, 1, '', [63.5, -11.5], [71.5, -11.5], [71.5, -5.3], [83.5, -5.2], [86, -7.6], [91.5, -7.6], [98.9, -8.1]], [0.2, 0.9, '', [75.7, -5], [75.7, 8]], [0.09, 0.8, 'red', [52, 11.4], [99, 11.4]], [0.12, 0.45, '', [52, 10.6], [98, 10.6]],
      ...[0, 1, 2].map((i) => [0.1, 0.8 + i * 0.02, '', [54, -7.1 - i * 0.45], [65.4 + i * 0.45, -7.1 - i * 0.45], [65.4 + i * 0.45, 7.8 + i * 0.45], [54.2, 7.8 + i * 0.45]]), [0.18, 1.2, '', [90, -3.2], [95.4, -3.2]], [0.18, 1.2, '', [90.2, 1.4], [95.4, 1.4]], [0.18, 1.2, '', [90, 6.3], [95.4, 6.3]]],
    lines: [[73, -0.8, 73, -12, 'c'], [78, -0.8, 78, -12, 'c'], [83, -0.8, 83, -12, 'c']], racks: [[0.9, [34, -13.7], [96, -13.1], [96.9, 10], [98, 11.4], [121, 11.7]], [0.6, [53, -4.2], [53, 9.8]]],
    stacks: [[55.2, -0.8, 1.6], [63.3, 0.5, 1.4], [63.3, 5.4, 1.5], [55, 4.1, 1], [63.3, -4.6, 1.5], [66.2, -10.1, 1.4], [90, -3.2, 2.9], [88.8, -1.8, 1.9], [90.2, 1.4, 2.6], [89, 2.8, 1.3], [90, 6.3, 2.8], [88.6, 8.4, 1.5], [85, 3, 1.8], [85, 4, 1.8]], fans: [[20.25, 15, 3, 3], [20.25, 17.85, 3, 3]], vessels: [[23.45, 13.4, 0.85, 2.2]],
  },
  W4: {
    dark: [[57.2, 81.8, -19.4, 3.6], [81.8, 92.6, -10, 3.6], [92.6, 111.5, -9, 3]],
    rooms: [[16.3, 24.9, -17.6, -7.8, 37.4], [18.4, 24.8, -21, -17.6, 37.4], [24.8, 28.95, -18, -15, 37.4], [26.7, 28.95, -7.7, -3.5, 33.6], [25.1, 26.7, -7.7, -5.8, 33.6],
      [39.1, 53, -17, -1.5, 32.2], [37.2, 39.1, -17, -14.9, 32.2], [53, 54.9, -17, -7.6, 32.2], [54.9, 56, -17, -12.7, 32.2], [44.6, 54.9, -1.5, 0.8, 32.2], [82.6, 90.8, -17.4, -11.7, 30.5], [82.6, 85.8, -11.7, -10, 30.5], [15.5, 20.5, 1.5, 5.2, 33.6], [23.5, 26, 5.2, 7.1, 34.2], [26.3, 29.9, 0.3, 9.3, 34.5]],
    sky: [[15.2, 20.8, -7.5, -3.3, 2.7]],
    ducts: [[1, 3.6, [16.3, -16.8], [11.2, -16.4], [11.2, 3.3]], [0.9, 2.9, [16.3, -14.8], [12.8, -14.4], [12.8, 7], [13.4, 7.9], [17.3, 7.8], [17.5, 5.2]], [0.9, 2.2, [16.3, -9.5], [14.4, -9], [14.4, -1.2], [18.5, -1]]],
    open: [[25.1, 28.95, -15, -8.3, 33.4]], cream: [[29.1, 32.6, -17.6, -3.3]],
    primed: [[2.1, 2.5, [21.9, 6.3], [21.9, -1.7], [30, -1.7]], [2.1, 2.9, [29.3, -1.8], [33.8, -1.8], [33.8, -19.1], [29.1, -19.1]], [1.9, 2.1, [29.9, -19.1], [26.2, -19.1]]], drops: [[29.15, 30.2, -2.8, -0.65, 33.9], [29.1, 30.1, -20.1, -18.1, 33.5]],
    rust: [[0.8, -3.9, [38.9, -6.9], [31.8, -6.9], [30.4, -8.3], [29.1, -8.5]]],
    silt: [[[39.3, -1.8], [43.5, -1.9], [42.8, -4], [41.5, -6.2], [40.6, -8], [40.7, -11], [41, -14], [42.6, -15.8], [45.6, -16.8], [37.4, -16.8], [37.4, -15.1], [39.3, -15.1]], [[46.4, 0.6], [54.7, 0.6], [54.7, -1.3], [52.8, -1.6], [52.8, -6.6], [51.2, -6], [49.6, -4.6], [48.3, -3], [47.2, -1.6], [46.2, -0.6]]],
    towers: [[87.4, 92, -7.3, 3.3, 3, 31.9]], fans: [[95.9, -5.4, 3, 2], [101, -5.4, 3, 2], [106, -5.4, 3, 2]],
    octo: [[62.7, 1.3, 1.8, 2.3, 3.9, 0.2], [68.7, 1.3, 1.6, 2.9, 4.3, 0.33], [77.7, 1.5, 2.4, 3.4, 5.6, 0.42]], boxes: [[61, 62.4, -4.6, -3.2, 1.5], [61, 62.4, -7, -5.6, 1.5], [72, 79.4, -20.3, -18.7, 1.7], [36.2, 37.4, -14.6, -12.8, 1.5], [25.6, 26.3, -12.6, -9.4, 1.1, '#c07a3c'], [26.9, 28, -13, -10.8, 1.3, '#4a6487'], [120.5, 123.3, -1.7, -0.4, 2.1]],
    vessels: [[75, -6.1, 0.62, 2.5], [76.8, -6.1, 0.62, 2.5], [75, -4, 0.62, 2.3], [76.8, -4, 0.62, 2.3], [68.3, -6.1, 0.42, 2], [69.8, -6.1, 0.42, 2], [68.3, -4.3, 0.42, 1.8], [69.8, -4.3, 0.42, 1.8]],
    pipes: [[0.22, 1.5, '', [61.8, -8], [61.8, -16.3], [73.5, -16.3], [73.5, -18.6]], [0.2, 1.3, '', [63.7, -13.7], [74.5, -13.6], [74.5, -18.5]], [0.2, 1.2, '', [69, -7], [69, -11], [75.4, -11], [76.4, -12], [76.4, -17.8]], [0.14, 1.1, '', [65.4, -13.6], [65.4, -8.8]], [0.14, 1.1, '', [66.9, -13.6], [66.9, -9]],
      [0.1, 0.9, 'blue', [66, -0.6], [81.5, -0.6]], [0.1, 0.9, 'blue', [73, -8.4], [73, -0.6]], [0.13, 0.8, 'blue', [76, -8.6], [111.6, -8.7], [111.6, -6.3]], [0.13, 0.7, '', [106.4, -19.6], [106.4, -6.6]], [0.13, 0.7, '', [107, -19.6], [107, -6.6]], [0.1, 0.5, '', [92.4, -6.4], [112.9, -6.4], [112.9, -1]], [0.1, 0.5, '', [94.2, -6.2], [94.2, 1.5], [108.3, 1.5], [108.6, -5]]],
  },
  E1: {
    rooms: [[2.2, 20, -11.2, -2, 37.5], [20, 26, -12.2, 0.7, 37.6], [4.3, 10.6, -15, -11.2, 37.5], [69.6, 76.3, -12.2, -3.7, 34.6], [100, 107.7, -13.6, 7, 37.5], [10.9, 13.3, 8.2, 13.2, 34.6], [16.9, 20.4, 8.7, 15, 34.4]],
    sky: [[2.6, 7.9, -1.6, 3.1, 3.2]], mesh: [[2.4, 7.7, 7.7, 11.3, 3.5], [8.7, 10.6, 7.7, 11, 3.5]],
    ducts: [[1, 2.1, [2.2, -10.6], [-2.3, -10.3], [-2.3, 8], [-1, 8.9], [2.4, 8.9]], [0.9, 2.1, [2.2, -8.2], [-1.1, -8], [-1, 13.6], [4, 13.7], [4.3, 11.3]], [0.9, 2.1, [2.2, -6], [0, -6], [0, 5.7], [4.7, 5.7], [4.8, 7.7]], [0.9, 2.1, [2.2, -4.5], [1.2, -4], [1.2, 3.7], [6.4, 3.7], [6.7, 7.7]], [1, 4.3, [17, -2], [17, 1.5], [14.6, 4.5], [14.6, 12]], [1, 4.3, [19.2, -2], [19.2, 5.8], [16.3, 6.2]]],
    pipes: [[0.1, 0.9, 'red', [25, -13.1], [100, -13.1]], [0.12, 0.5, '', [66, -14.6], [25, -14.6]], [0.12, 0.5, '', [27, -6.2], [66, -6.2], [66, -14.6]]], boxes: [[108, 111, -2.8, -1.4, 6.3]],
  },
  E2: {
    rooms: [[0.2, 11.2, 3.7, 16.3, 37.5], [8.8, 23.7, -0.9, 7.8, 37.4], [67.3, 73.9, 6.3, 14.8, 34.6], [83.5, 105.5, -2.7, 15.8, 37.4], [92, 105.5, -4.6, -2.7, 37.4], [14.9, 18, -11.4, -7, 34.6]], open: [[11.3, 14.6, -11.4, -6.2, 34.6]],
    sky: [[0.3, 5.9, -3.8, 0.6, 3.2]], mesh: [[0.3, 5.7, -9.6, -4, 0.6]],
    ducts: [[1, 2.6, [7.5, -10], [4, -10.4], [-3.5, -10.2], [-3.3, 11.4], [0.2, 11.6]], [0.9, 2.6, [-1.8, -8.6], [-1.9, 8.9], [0.2, 9.2]]],
    rust: [[1.3, 1.2, [7.1, -8.5], [7.1, -1]]], units: [[62.5, 79, -4, 1.2, 36.9]],
    racks: [[0.8, [9, -4.4], [31.8, -4.3], [32, 2]], [0.6, [35.7, -3], [35.7, 2]]],
    pipes: [[0.14, 0.7, '', [33.9, -2], [34, 16.6]], [0.1, 0.9, 'red', [14.5, 14.5], [83, 14.5]], ...[0, 1, 2, 3].map((i) => [0.16, 0.6, '', [46.8, -3.6 + i], [53.7, -3.6 + i]]), ...[0, 1, 2, 3, 4].map((i) => [0.14, 0.6, '', [45.6, 0.8 + i * 1.5], [52.5, 0.8 + i * 1.5]])],
    boxes: [[104.6, 106.6, 4.4, 5.6, 6.5]],
  },
  E3: {
    dark: [[23.8, 94.8, -10.9, 13]],
    rooms: [[-0.3, 13.4, -9, 1.2, 37.4], [1.8, 8.3, -11.8, -9, 37.4], [8.3, 13.4, 1.2, 8.9, 37.4], [13.4, 15.5, -6, 2.6, 37.4], [16.7, 23.5, -1.2, 2.7, 34.6], [20.8, 23.5, 2.7, 4.2, 34.6], [63.5, 70.5, -8.8, -2.2, 34.7], [61.1, 63.5, -5.1, -2.2, 34.7], [66.6, 70.5, -2.2, -0.3, 34.7], [95.4, 105, -8.3, 6.7, 37.4], [95.4, 100, -10.5, -8.3, 37.4], [95.4, 102, 6.7, 9.2, 37.4], [14.4, 17.9, 9.7, 16.6, 34.6]],
    sky: [[-0.2, 5.2, 3.9, 8, 3.1]], mesh: [[7.2, 10.8, 10.6, 16.4, 3.4], [0, 5, 8.2, 13.8, 0.6]],
    ducts: [[1.8, 2.1, [-0.3, -7], [-3, -7], [-3, 13.5]], [1, 3.5, [26.5, -5], [26.5, 6], [25.5, 7], [17.3, 7], [16.8, 8.4]]],
    plenum: [[1.8, 1.3, [23.5, -7.5], [38.5, -7.5], [38.5, 1]], [1.6, 2.3, [28, -5], [28, 3], [30, 8.6], [40, 8.6]], [1.8, 2.4, [41, -5.5], [40.5, 10], [42, 13], [56, 13], [58, 11], [58, 8]], [1.8, 2.2, [65, 1], [64.5, 11], [66, 14.3], [93, 14.3], [107.5, 14.3], [108, 10]], [1.6, 2.4, [67, 1.4], [70, 9.5], [72, 10.6], [107, 10.7]], [1.6, 2.7, [87, -9], [87, 9]]],
    lines: [[43, -6.3, 54.5, -6.3, 'd'], [43, -2.4, 54.5, -2.4, 'd'], [43, 4.7, 54.5, 4.7, 'd'], [43, 8.6, 54.5, 8.6, 'd'], [72.8, -6.3, 85, -6.3, 'e'], [72.8, -2.4, 85, -2.4, 'e'], [72.8, 4.7, 85, 4.7, 'e'], [29.8, -5.7, 36, -5.7, 'f'], [29.8, -1.8, 36, -1.8, 'f'], [31, 4.5, 36, 4.5, 'f']],
    cabins: [[0.6, -6.6, 41.3], [0.6, -2.9, 41.3], [0.6, 0.2, 41.3], [97, -7, 41.4], [100.8, -7, 41.4], [103.8, -7, 41.5], [97.1, 8.2, 41.4], [99.8, 8.4, 41.5], [102.8, 5.8, 41.5]],
    pipes: [[0.1, 0.9, 'red', [15.5, -11.7], [64, -11.7]]],
  },
  E4: {
    dark: [[58.6, 113, -6.6, 17]],
    rooms: [[1, 9, 5.9, 18.9, 37.4], [9.3, 13.4, -7.3, -2, 34.7], [8.8, 15.6, -10.6, -7.3, 34.7], [15.2, 51.8, 4, 17.7, 34.7], [23.7, 53, -4.7, 4, 34.7], [53.6, 58.3, -2.4, 3.6, 34.7], [91.7, 110.6, -4.9, 18, 34.7]], boxes: [[80.7, 89.8, -0.9, 1.9, 3.1], [111.7, 114.15, 5.9, 11.2, 8.25]], bays: [[92.6, 109.8, 18, 1], [93.4, 97.6, -4.9, -1]],
    sky: [[0.2, 5.4, 1.8, 5.6, 3.1]], mesh: [[0, 5.2, -7.5, -3.2, 2.4]], hatches: [[21.5, 24.7, 9, 13, 1.6], [28, 31.8, 6.9, 8.6], [32.7, 35.3, 6.9, 8.6], [28, 31.8, 9.8, 11.7], [32.7, 35.3, 9.8, 11.7], [28, 31.8, 12.8, 14.7], [32.7, 35.3, 12.8, 14.7], [93, 97.6, 7.5, 10.7, 0.2], [98.2, 104.6, 7.5, 10.7, 0.2], [93, 96.6, 14.1, 16.6, 0.2], [97.7, 101.8, 14.3, 16.3, 0.2]],
    ducts: [[1, 1.7, [57.4, -3.8], [91.6, -3.8]], [1, 2.2, [67.4, 5.6], [91.6, 5.6]], [1.1, 1.9, [66.6, -2.6], [66.6, 4.8]], [1.1, 2.0, [2.7, -8.3], [-3.8, -8.8], [-3.6, 14.9], [1, 15]], [0.9, 2.0, [2.3, -3], [-2.2, -1.2], [-2.2, 10.9], [1, 11.1]], [0.9, 2.0, [4, -2.8], [4, 0], [-0.7, 0.6], [-0.7, 8], [1, 8.6]], [1.2, 1.8, [30.5, -5.5], [30.5, -3.4], [27.3, -1.3], [28, 0.6], [35, 0.6]], [0.9, 1.5, [38.9, -5], [38.9, 3.4], [28.6, 3.6]], [0.9, 1.8, [80, -5.4], [86, -5.3], [88, -6.6], [112.4, -6.6], [113, -5]]],
    rust: [[1.3, 2.5, [6.5, -9.5], [6.5, -1], [12, 4.5], [12, 11.5]]], plenum: [[1.5, 1.7, [23.3, 3], [23.3, -7.2], [118, -7.3]]],
    runs: [[[93.6, -2.7], [104, -2.7], [106, -3.4], [110, -3.4]], [[93.6, 0.5], [101, 0.5], [103, 2], [109, 2.2]], [[93.6, 3.4], [107, 3.6], [107.8, 7.6], [110.4, 8]], [[93.6, 6.4], [106, 6.6], [106, 11]], [[93.6, 12.3], [106, 12.3], [106.2, 17], [109, 17]]], coolers: [[49, 51.7, 13.4, 16.4, 38.4]],
    lines: [[79, -1.3, 68, -1.3, 'e'], [79, 2.4, 68, 2.4, 'e'], [79, 10.3, 68, 10.3, 'e']],
    fans: [[58.6, 6.6, 2, 2], [62.6, 6.6, 2, 2], [74.6, 14.7, 2, 1], [86, 14.9, 1, 1]], pipes: [[0.1, 1.9, 'red', [57.6, -2.9], [91.6, -2.9]]],
  },
};
