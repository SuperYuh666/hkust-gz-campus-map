// Measured plan of the way from W1 to W2 on the ground floor: the glass door beside IADC, the passage past the rooms of the court, the corridor along the
// south front of W2 with the wall of the world map and the window of the AI Material Lab, and on to the glass door of the yard.
//
// Source, looked at and measured only (nothing of it ships with this app): a video of one round trip on foot, taken for this map on 31 December 2026, which comes back
// through the yard and the hall under the court (highbay-plan.js, CORRIDOR.under). Method: structure from motion of its stills in four pieces (COLMAP), each turned upright by the
// vertical edges in it and made level by its own floor and ceiling; walls, floors and ceilings were then unrolled from the stills and read. The scale comes from the tiles of the
// ceilings (1.2 x 0.6 m, counted), separately before and after the turn at the world map, where it had slipped by 7 %.
// The pieces were laid on what the map already had: the steel door and the panels of W1's corridor at the start, the doors of W1's yard front and the opening of the hall at the
// end. Both ends meet at the glass door of the yard within 0.2 m, and the door itself stands where the 3D Gaussian Splatting tour (https://hkustgz-tour.dreamscrf.com/)
// shows it from outside. The first stretch runs 4.2 degrees off the square to W1, the second square to W2, as the wings stand to each other; 0.2 m of bare wall were added to
// the second one to reach W2's front. Errors: 0.05 to 0.1 m among neighbours, 0.2 m over the whole; things on the floor 0.1 to 0.2 m.
// Seen only through the glass of the last door or in three quick stills, and so to about 0.5 m: everything west of it. Not seen, so estimated: where W2's corridor goes on to
// in the east, doors in the two bays of the passage, the depth of the laboratory and what stands in it. Furniture, instruments and posters are generic; the screen shows a picture
// drawn for this map. What stood about on that day (cartons, cabinets, pallets) is shown in its place.

export const LINK = {
  floor: 0.1, ceiling: 3.33, low: 2.87, // the passage; the corridor of W2
  // First stretch, in a frame of its own laid on W1: origin [s, t], degrees by which it leans to the east of W1's t. [x, y]: x northwards, y to the west
  frame: { at: [100.24, 21.52], deg: 4.15 },
  door: { t: 22.75, s: [99.7, 102.14], side: 0.2, leaf: 2.62, head: 2.72 }, // glass door across the bay in W1's north wall: panes beside it, leaves, transom over it [W1]
  west: 2.47, east: [[18.35, -0.12], [13.88, -0.12], [13.88, -0.55], [11.8, -0.55], [11.8, -0.12], [7.13, -0.12], [7.13, -0.55], [5.33, -0.55], [5.33, -0.15], [1.2, -0.15]], bend: 18.2,
  // Second stretch and W2's corridor, [s, t] in the frame of W2: walls of the passage, south and north wall, ends; roller shutter in the south wall [s0, s1, depth, head]
  turn: { west: [98.92, -21.66], east: [96.34, -21.31] }, south: -15.55, north: -12.95, ends: [93.4, 127.6], shutter: [102.95, 105.95, 0.57, 2.6],
  cross: { s: 111.75, t: [-15.4, -13.1], leaf: 2.66, head: 2.8 }, // glass door in steel across the corridor
  yard: { s: [113.45, 115.65], out: -15.8, head: 2.5 }, // glass door to the yard
  // west wall of the passage, first stretch by x: doors [x0, x1, head, pane], hydrants [x0, x1, z0, z1, joint], red buttons under bells, signs of the way out [x, height, turned], plates and readers
  doors: [[4.24, 5.14, 2.12, 1]], hydrants: [[5.92, 6.63, 0.15, 1.7, 0.78], [14.95, 15.72, 0.12, 1.71, 0.75]], bells: [7.25, 16.02], signs: [[10.6, 0.53, 0], [18.05, 0.54, 1]], plates: [14.63], reader: 3.96,
  // …second stretch, from the bend by t: door under a warning lamp, lit switch, button, notice, grille
  beyond: { door: [-20.79, -19.86, 2.08], switch: -19.72, button: -19.55, notice: -19.44, grille: -19.02 },
  thermostat: 7.42, tablet: -0.4, // on the corner of the pier: a cream box on its face [x], a dark reader on its side [y]
  // ceilings: joints along and across, lines of lamps [from, to], grilles
  joints: { along: [0.06, 0.66, 1.86], across: [2.1, 17.8], lamp: 1.21, lit: [[2.25, 3.45], [4.65, 5.85], [7.05, 8.25], [9.45, 10.65], [11.85, 13.05], [14.1, 16.55]], line: [1.6, 16.6], grille: [17.1, 17.68, 0.7, 1.24], turned: [97.45, 98.0, -20.75, -20.17], second: [97.72, -20.1, -17.75, -16.9] },
  tiles: { along: [-13.9, -14.5], from: 98.8, lamps: [[-13.35, 98.9, 111.1, 98.95], [-15, 101, 111.1, 104.9]], inner: [[-13.35, 93.8, 98.4, 95.95], [-15, 93.8, 98.4, 0]], outer: [[-15, 112.1, 127, 112.6], [-13.35, 112.1, 127, 0]], beam: 98.7 },
  outlets: [[102.05, -13.86], [110.28, -15.45]], hatch: [98.8, 99.3, -13.4, -12.98], domes: [[106.95, -14.2], [98.1, -14.3], [105.9, -14.2]], camera: 104.8,
  // north wall: white mouldings round a window and a blue panel, both with slanting ends and round corners. Outlines [s, h] over the floor, clockwise from the lower western corner as one stands before them
  window: { ring: [[110.98, 0.92], [110.5, 2.4], [99.62, 2.4], [100.3, 0.92]], round: 0.34, sill: 0.55, posts: [101.65, 104, 106.35, 108.7], name: [103.92, 101.74, 2.08, 2.34], plants: [100.95, 103.2, 104.35, 105.95, 108.35] },
  panel: { ring: [[111.4, 0.2], [111.15, 0.44], [100.15, 0.5], [98.95, 2.32], [95.72, 2.32], [96.72, 0.2]], round: 0.2, deep: 0.1, map: [100.3, 96.1, 0.36, 2.22], screen: [98.15, 96.25, 1.0, 2.07] },
  lab: { back: -6.6, s: [98.6, 111.6], boxes: [[100.45, 101.95], [102, 103.5], [103.55, 105.05], [105.1, 106.6], [106.65, 108.15]], front: -11.35 },
  sign: 106.7, // low on the south wall, behind the second stand: way out to the west [s]
  posters: [[104.07, -15.41, 0.9, 0], [106.57, -15.42, 0.9, 0], [95.15, -14.95, 0.9, 8]], // stands with a printed panel along the south wall: middle [s, t], width, degrees
  // things in the passage, first stretch [x0, x1, y0, y1]: carton on a pallet, a second pallet with cartons, crate, black cases, open frame of a rack, poster leaning, four cabinets with drums on the first, copier with paper before it
  carton: [7.55, 8.65, 0.07, 0.9, 0.98], stack: [8.78, 10.35, 0.1, 0.93], crate: [10.55, 11.3, 0.34, 0.85, 0.52], cases: [10.75, 11.75, -0.52, 0.22, 0.86], rack: [12.05, 12.65, -0.46, -0.06, 1.88], board: [13.48, -0.36, 0.42, 1.12],
  cabinets: { x: [13.9, 18.6], y: [-0.06, 0.42], n: 4, h: 1.83 }, drums: [[14.12, 0.16], [14.56, 0.2], [14.98, 0.14]], copier: [96.42, 97.12, -17.1, -16.4], paper: [96.4, 97.05, -17.5, -17.16], stand: [98.72, -16.45, 0.85, 90],
  // west of the glass door across: sheets of hardboard on the floor; on the north wall sign of the lavatories, hydrant, button and bell, a grey box; a red cabinet; door in the end wall; pallets with boards, cartons
  outer: { sheets: [113.1, 127.4], sign: 113.1, hydrant: [116.1, 116.85, 0.15, 1.7, 0.78], bell: 118.45, box: 119.8, notices: [121, 121.9], cabinet: [123.2, 124, 1.72], door: [-14.35, -13.45, 2.08], pallets: [[117.2, 119.35], [119.75, 121.2]], cartons: [[126.4, -15.1], [127.05, -15]], lean: 122.6 },
};

/** Things in the yard between W1 and W2, [s, t] in the frame of W1: covers in blue rims [radius], a grating, an electric cart, bicycles, pallets at the wall; before W2 two crates of laths, [degrees, length, depth, height], and behind them a
 * heap of film, foam and laths with a bag of film before it [length, depth, height]. Seen on the same day: covers, grating and crates to 0.1 m, read off the ground unrolled from the stills, the rest to 0.3 m; tanks after the capture. */
export const YARD_THINGS = {
  covers: [[115.23, 44.23, 0.37], [118.9, 44.72, 0.37]], grate: [117.64, 34.07, 0.84, 0.76], cart: [125.6, 24.4, 180], bikes: [[123.35, 22.7, 182, '#d6dad9'], [133.85, 23, 180, '#2f86c9']], pallets: [115.05, 23.35],
  crates: [[118.22, 45.59, 36, 1, 0.9, 1.66], [118.15, 47.73, -8.5, 1.1, 0.94, 1.21]], heap: [119.85, 46.55, 2.5, 2.3, 1.25], bag: [118.35, 46.72, 1.1, 0.95, 0.5],
};
